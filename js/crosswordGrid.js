(function () {
  let activeWordKey = null;
  let quizMode = false;
  let revealedWords = new Set();

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const getWordKey = (w) => `${w.number}-${w.direction}-${w.word}`;

  window.renderCrosswordGrid = function (gridsByDecade, selectedDecade) {
    const gridData = gridsByDecade[selectedDecade] || gridsByDecade["All"];
    if (!gridData) return;

    const size = gridData.size || 10;
    const words = gridData.words || [];

    // Sync decade quick-tabs inside the explorer card
    d3.selectAll(".era-tab").classed("active", function () {
      return d3.select(this).attr("data-decade") === selectedDecade;
    });

    // Reset revealed answers when switching decades
    revealedWords = new Set();

    // Pick default active word: prefer first Era Signature word, else first word
    const defaultWord =
      words.find((w) => w.tag === "Era Signature") || words[0] || null;
    if (!activeWordKey || !words.some((w) => getWordKey(w) === activeWordKey)) {
      activeWordKey = defaultWord ? getWordKey(defaultWord) : null;
    }

    // Build 10x10 cell matrix mapping every (row, col) to its letter and occupying words
    const cells = [];
    const cellMap = new Map();

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = {
          row: r,
          col: c,
          letter: "",
          number: null,
          words: [],
          isSignature: false,
        };
        cells.push(cell);
        cellMap.set(`${r},${c}`, cell);
      }
    }

    words.forEach((w) => {
      const chars = w.word.split("");
      chars.forEach((ch, idx) => {
        const r = w.direction === "across" ? w.row : w.row + idx;
        const c = w.direction === "across" ? w.col + idx : w.col;
        const cell = cellMap.get(`${r},${c}`);
        if (!cell) return;
        cell.letter = ch;
        cell.words.push(w);
        if (w.tag === "Era Signature") cell.isSignature = true;
        if (idx === 0) cell.number = w.number;
      });
    });

    // Render SVG Grid
    const svgContainer = d3.select("#crossword-grid-svg");
    svgContainer.selectAll("*").remove();

    const cellPx = 38;
    const pad = 2;
    const boardPx = size * cellPx + pad * 2;

    const svg = svgContainer
      .append("svg")
      .attr("viewBox", `0 0 ${boardPx} ${boardPx}`)
      .style("width", "100%")
      .style("max-width", "390px")
      .style("height", "auto")
      .style("display", "block");

    // Crisp outer frame
    svg
      .append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", boardPx)
      .attr("height", boardPx)
      .attr("fill", "#181818");

    const cellG = svg
      .selectAll(".cw-cell")
      .data(cells)
      .join("g")
      .attr("class", "cw-cell")
      .attr(
        "transform",
        (d) => `translate(${pad + d.col * cellPx},${pad + d.row * cellPx})`,
      )
      .style("cursor", (d) => (d.words.length ? "pointer" : "default"));

    const rects = cellG
      .append("rect")
      .attr("width", cellPx - 1)
      .attr("height", cellPx - 1)
      .attr("stroke", "#181818")
      .attr("stroke-width", 0.75);

    // Subtle corner triangle on Era Signature cells for pre-attentive popout
    cellG
      .filter((d) => d.isSignature)
      .append("polygon")
      .attr("points", `${cellPx - 9},1 ${cellPx - 2},1 ${cellPx - 2},8`)
      .attr("fill", "#c85a32")
      .style("pointer-events", "none");

    // Clue number in top-left of starting cells
    cellG
      .filter((d) => d.number !== null)
      .append("text")
      .attr("x", 3.5)
      .attr("y", 10.5)
      .style("font-family", "'Space Mono', monospace")
      .style("font-size", "8.5px")
      .style("font-weight", "700")
      .style("fill", "#5a5751")
      .style("pointer-events", "none")
      .text((d) => d.number);

    // Letter mark
    const letters = cellG
      .filter((d) => d.letter !== "")
      .append("text")
      .attr("class", "cw-letter")
      .attr("x", (cellPx - 1) / 2)
      .attr("y", (cellPx - 1) / 2 + 7)
      .attr("text-anchor", "middle")
      .style("font-family", "'Libre Baskerville', serif")
      .style("font-size", "17px")
      .style("font-weight", "700")
      .style("pointer-events", "none")
      .style("opacity", 0)
      .text((d) => d.letter);

    // Animate letters popping in when decade changes
    letters
      .transition()
      .duration(380)
      .delay((d) => (d.row + d.col) * 18)
      .style("opacity", (d) => (shouldShowLetter(d) ? 1 : 0));

    function shouldShowLetter(cell) {
      if (!quizMode) return true;
      return cell.words.some((w) => revealedWords.has(getWordKey(w)));
    }

    function updateVisualState() {
      const activeWord =
        words.find((w) => getWordKey(w) === activeWordKey) || words[0];

      // Update grid cells
      rects
        .transition()
        .duration(150)
        .attr("fill", (d) => {
          if (!d.words.length) return "#181818";
          const isActive =
            activeWord &&
            d.words.some((w) => getWordKey(w) === getWordKey(activeWord));
          if (isActive) {
            return activeWord.tag === "Era Signature" ? "#f4c7b3" : "#efe3c8";
          }
          return d.isSignature ? "#fdf3ee" : "#ffffff";
        })
        .attr("stroke", (d) => {
          const isActive =
            activeWord &&
            d.words.some((w) => getWordKey(w) === getWordKey(activeWord));
          return isActive ? "#c85a32" : "#181818";
        })
        .attr("stroke-width", (d) => {
          const isActive =
            activeWord &&
            d.words.some((w) => getWordKey(w) === getWordKey(activeWord));
          return isActive ? 1.8 : 0.75;
        });

      letters
        .style("fill", (d) => {
          const isActive =
            activeWord &&
            d.words.some((w) => getWordKey(w) === getWordKey(activeWord));
          return isActive ? "#181818" : "#2c2623";
        })
        .style("opacity", (d) => (shouldShowLetter(d) ? 1 : 0));

      // Sync Across / Down clue list highlight
      d3.selectAll(".cw-clue-item").classed("active", function () {
        return d3.select(this).attr("data-key") === activeWordKey;
      });

      renderInspector(activeWord);
    }

    function renderInspector(w) {
      const panel = d3.select("#crossword-inspector");
      if (!w) {
        panel.html(
          "<p>Select any word on the grid to inspect its historical clues.</p>",
        );
        return;
      }

      const isSig = w.tag === "Era Signature";
      const isHidden = quizMode && !revealedWords.has(getWordKey(w));
      const displayWord = isHidden ? w.word.replace(/./g, "• ") : w.word;
      const liftPct = Math.min(100, Math.round((w.lift / 13.5) * 100));

      const cluesHtml = (w.clues || [])
        .map(
          (c) =>
            `<li><span class="clue-year">${c.year}</span> "${escapeHtml(c.clue)}"</li>`,
        )
        .join("");

      panel.html(`
        <div class="inspector-header">
          <div>
            <div class="inspector-pos">${w.number}-${w.direction.toUpperCase()} · ${selectedDecade}</div>
            <div class="inspector-word">${displayWord}</div>
          </div>
          <span class="inspector-tag ${isSig ? "sig" : "staple"}">${w.tag}</span>
        </div>

        <div class="inspector-metrics">
          <div class="metric-box">
            <span class="metric-label">Appearances</span>
            <span class="metric-val">${w.count.toLocaleString()}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">Length</span>
            <span class="metric-val">${w.word.length} letters</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">Era Distinctiveness</span>
            <span class="metric-val">${w.lift.toFixed(2)}×</span>
          </div>
        </div>

        <div class="lift-bar-wrap">
          <div class="lift-bar-label">
            <span>Relative Era Spike (vs. 1993–2021 avg)</span>
            <span>${w.lift.toFixed(2)}×</span>
          </div>
          <div class="lift-bar-track">
            <div class="lift-bar-fill ${isSig ? "sig" : ""}" style="width:${Math.max(8, liftPct)}%"></div>
          </div>
        </div>

        <div class="inspector-clues">
          <div class="clues-heading">Historical NYT Clues</div>
          <ul>${cluesHtml}</ul>
        </div>

        ${
          isHidden
            ? `<button class="btn-reveal" id="reveal-word-btn">Reveal Answer</button>`
            : ""
        }
      `);

      d3.select("#reveal-word-btn").on("click", () => {
        revealedWords.add(getWordKey(w));
        updateVisualState();
      });
    }

    // Cell interactions: click toggles across/down on intersections; hover previews tooltip
    cellG
      .filter((d) => d.words.length > 0)
      .on("click", (event, d) => {
        if (d.words.length === 2) {
          const k0 = getWordKey(d.words[0]);
          const k1 = getWordKey(d.words[1]);
          activeWordKey = activeWordKey === k0 ? k1 : k0;
        } else {
          activeWordKey = getWordKey(d.words[0]);
        }
        updateVisualState();
      })
      .on("mousemove", (event, d) => {
        const wList = d.words
          .map((w) => {
            const label =
              quizMode && !revealedWords.has(getWordKey(w))
                ? `${w.word.length}-letter answer`
                : w.word;
            const cluePreview =
              w.clues && w.clues[0] ? `"${escapeHtml(w.clues[0].clue)}"` : "";
            return `<div><strong>${w.number}-${w.direction.toUpperCase()} (${label})</strong><br><span style="color:#dedad2;">${cluePreview}</span></div>`;
          })
          .join('<div style="margin:4px 0;border-top:1px solid #444;"></div>');

        window.showTooltip(
          event,
          `<div class="tt-title">${d.words.length > 1 ? "Intersecting Cell (Click to toggle)" : "Crossword Entry"}</div>${wList}`,
        );
      })
      .on("mouseleave", () => window.hideTooltip());

    // Render Across & Down clickable clue directories
    function renderClueList(selector, dir) {
      const list = d3.select(selector);
      list.selectAll("*").remove();

      const filtered = words.filter((w) => w.direction === dir);
      filtered.forEach((w) => {
        const key = getWordKey(w);
        const clueText = w.clues && w.clues[0] ? w.clues[0].clue : "";
        const item = list
          .append("li")
          .attr("class", "cw-clue-item")
          .attr("data-key", key)
          .on("click", () => {
            activeWordKey = key;
            updateVisualState();
          });

        item.html(`
          <span class="cw-num">${w.number}.</span>
          <span class="cw-text">${escapeHtml(clueText)}</span>
          ${w.tag === "Era Signature" ? '<span class="cw-dot" title="Era Signature"></span>' : ""}
        `);
      });
    }

    renderClueList("#crossword-clues-across", "across");
    renderClueList("#crossword-clues-down", "down");

    // Wire Quiz Mode button
    const quizBtn = d3.select("#grid-quiz-toggle");
    quizBtn
      .text(quizMode ? "Show Answers" : "Quiz Mode (Hide Letters)")
      .classed("active", quizMode)
      .on("click", () => {
        quizMode = !quizMode;
        revealedWords = new Set();
        quizBtn
          .text(quizMode ? "Show Answers" : "Quiz Mode (Hide Letters)")
          .classed("active", quizMode);
        updateVisualState();
      });

    updateVisualState();
  };
})();
