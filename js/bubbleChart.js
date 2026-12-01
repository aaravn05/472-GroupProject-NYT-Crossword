window.renderBubbleChart = function (bubblesByDecade, selectedDecade) {
  const container = d3.select("#bubble-chart");
  container.selectAll("*").remove();

  const data = bubblesByDecade[selectedDecade] || bubblesByDecade["All"];
  const width = 390;
  const height = 270;
  const legendHeight = 24;

  const svg = container
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .style("width", "100%")
    .style("height", "auto");

  const colorMap = {
    "3-letter": "#c85a32",
    "4-letter": "#2c2623",
    "5+ letter": "#6f7d6e",
  };

  // Compact inline legend
  const legendItems = ["3-letter", "4-letter"];
  const legendG = svg.append("g").attr("transform", "translate(8, 12)");

  legendItems.forEach((grp, i) => {
    const item = legendG
      .append("g")
      .attr("transform", `translate(${i * 96}, 0)`);
    item
      .append("circle")
      .attr("r", 5)
      .attr("cx", 5)
      .attr("cy", 0)
      .attr("fill", colorMap[grp]);
    item
      .append("text")
      .attr("x", 15)
      .attr("y", 4)
      .style("font-family", "'Plus Jakarta Sans', sans-serif")
      .style("font-size", "11px")
      .style("fill", "#5a5751")
      .text(`${grp} fill`);
  });

  // Pack layout
  const root = d3
    .hierarchy({ children: data })
    .sum((d) => d.count)
    .sort((a, b) => b.value - a.value);

  const pack = d3
    .pack()
    .size([width - 8, height - legendHeight - 8])
    .padding(3);

  const nodes = pack(root).leaves();

  const packG = svg
    .append("g")
    .attr("transform", `translate(4, ${legendHeight + 4})`);

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const nodeG = packG
    .selectAll(".bubble-node")
    .data(nodes, (d) => d.data.word)
    .join("g")
    .attr("class", "bubble-node")
    .attr("transform", (d) => `translate(${d.x},${d.y})`)
    .style("cursor", "pointer");

  nodeG
    .append("circle")
    .attr("r", 0)
    .attr("fill", (d) => colorMap[d.data.group] || "#5a5751")
    .attr("fill-opacity", 0.9)
    .attr("stroke", "#f6f4f0")
    .attr("stroke-width", 1)
    .transition()
    .duration(450)
    .attr("r", (d) => d.r);

  // Word label inside bubbles large enough to read cleanly
  nodeG
    .append("text")
    .attr("text-anchor", "middle")
    .attr("dy", (d) => (d.r >= 23 ? "-0.1em" : "0.35em"))
    .style("pointer-events", "none")
    .style("font-family", "'Space Mono', monospace")
    .style("font-weight", "700")
    .style("fill", "#ffffff")
    .style("font-size", (d) => `${Math.max(8, Math.min(12.5, d.r * 0.44))}px`)
    .text((d) => (d.r >= 15 ? d.data.word : ""));

  // Secondary count label on the largest bubbles
  nodeG
    .filter((d) => d.r >= 23)
    .append("text")
    .attr("text-anchor", "middle")
    .attr("dy", "1.1em")
    .style("pointer-events", "none")
    .style("font-family", "'Plus Jakarta Sans', sans-serif")
    .style("font-size", "9px")
    .style("fill", "#f6f4f0")
    .style("opacity", 0.88)
    .text((d) => d.data.count);

  // Highlight + Tooltip interaction
  nodeG
    .on("mousemove", function (event, d) {
      nodeG
        .select("circle")
        .attr("fill-opacity", (n) => (n.data.word === d.data.word ? 1 : 0.35))
        .attr("stroke", (n) =>
          n.data.word === d.data.word ? "#181818" : "#f6f4f0",
        )
        .attr("stroke-width", (n) => (n.data.word === d.data.word ? 2 : 1));

      const clueHtml = (d.data.clues || [])
        .slice(0, 2)
        .map(
          (c) =>
            `<div style="margin-top:3px;color:#dedad2;">• "${escapeHtml(c.clue)}" (${c.year})</div>`,
        )
        .join("");

      window.showTooltip(
        event,
        `<div class="tt-title">${d.data.word} · ${selectedDecade}</div>
         Appearances: <strong>${d.data.count.toLocaleString()}</strong> (${d.data.ratePer100k}/100k)<br>
         Length: ${d.data.length} letters
         ${clueHtml ? `<div style="margin-top:5px;border-top:1px solid #444;padding-top:4px;"><strong>Sample Clues:</strong>${clueHtml}</div>` : ""}`,
      );
    })
    .on("mouseleave", function () {
      nodeG
        .select("circle")
        .attr("fill-opacity", 0.9)
        .attr("stroke", "#f6f4f0")
        .attr("stroke-width", 1);
      window.hideTooltip();
    });
};
