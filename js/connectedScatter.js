window.renderConnectedScatter = function (yearlyData, selectedDecade) {
  const container = d3.select("#scatter-chart");
  container.selectAll("*").remove();

  const margin = { top: 28, right: 34, bottom: 42, left: 48 };
  const width = 390 - margin.left - margin.right;
  const height = 270 - margin.top - margin.bottom;

  const svgRoot = container
    .append("svg")
    .attr(
      "viewBox",
      `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`,
    )
    .style("width", "100%")
    .style("height", "auto");

  const svg = svgRoot
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const decadeColors = {
    "1990s": "#8c6d53",
    "2000s": "#d48c46",
    "2010s": "#c85a32",
    "2020s": "#181818",
  };

  // Top decade legend
  const legendG = svgRoot
    .append("g")
    .attr("transform", `translate(${margin.left}, 14)`);
  Object.entries(decadeColors).forEach(([dec, col], i) => {
    const g = legendG.append("g").attr("transform", `translate(${i * 74}, 0)`);
    g.append("circle")
      .attr("r", 4)
      .attr("cx", 4)
      .attr("cy", -3)
      .attr("fill", col);
    g.append("text")
      .attr("x", 12)
      .attr("y", 1)
      .style("font-family", "'Space Mono', monospace")
      .style("font-size", "10px")
      .style(
        "fill",
        selectedDecade === "All" || selectedDecade === dec ? "#181818" : "#aaa",
      )
      .style("font-weight", selectedDecade === dec ? "700" : "400")
      .text(dec);
  });

  const x = d3.scaleLinear().domain([4.715, 4.865]).range([0, width]);
  const y = d3.scaleLinear().domain([14.4, 23.4]).range([height, 0]);

  // Subtle horizontal & vertical gridlines
  svg
    .append("g")
    .attr("class", "grid-line")
    .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(""));

  svg
    .append("g")
    .attr("class", "grid-line")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x).ticks(4).tickSize(-height).tickFormat(""));

  // Axes
  svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x).ticks(4).tickFormat(d3.format(".2f")));

  svg.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5));

  // Axis Titles
  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", height + 34)
    .attr("text-anchor", "middle")
    .style("font-family", "'Plus Jakarta Sans', sans-serif")
    .style("font-size", "11px")
    .style("fill", "#5a5751")
    .text("Avg Answer Length (characters)");

  svg
    .append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -35)
    .attr("text-anchor", "middle")
    .style("font-family", "'Plus Jakarta Sans', sans-serif")
    .style("font-size", "11px")
    .style("fill", "#5a5751")
    .text("Avg Clue Length (characters)");

  // Full chronological trajectory line
  const line = d3
    .line()
    .x((d) => x(d.avgWordLen))
    .y((d) => y(d.avgClueLen))
    .curve(d3.curveCatmullRom.alpha(0.5));

  svg
    .append("path")
    .datum(yearlyData)
    .attr("fill", "none")
    .attr("stroke", "#4a4640")
    .attr("stroke-width", selectedDecade === "All" ? 1.75 : 1.2)
    .attr("stroke-opacity", selectedDecade === "All" ? 0.65 : 0.2)
    .attr("d", line);

  // Highlighted decade path overlay when filtered
  if (selectedDecade !== "All") {
    const filtered = yearlyData.filter((d) => d.decade === selectedDecade);
    if (filtered.length > 1) {
      svg
        .append("path")
        .datum(filtered)
        .attr("fill", "none")
        .attr("stroke", decadeColors[selectedDecade] || "#c85a32")
        .attr("stroke-width", 2.5)
        .attr("d", line);
    }
  }

  // Callout annotation for overall trend
  svg
    .append("text")
    .attr("x", x(4.722))
    .attr("y", y(22.6))
    .style("font-family", "'Plus Jakarta Sans', sans-serif")
    .style("font-size", "10px")
    .style("font-weight", "600")
    .style("fill", "#c85a32")
    .text("Clues grew +46.8%");

  svg
    .append("text")
    .attr("x", x(4.722))
    .attr("y", y(21.65))
    .style("font-family", "'Plus Jakarta Sans', sans-serif")
    .style("font-size", "9.5px")
    .style("fill", "#5a5751")
    .text("from 1993 to 2021");

  // Milestone year labels (spaced to avoid overlaps)
  const labelOffsets = {
    1993: { dx: -7, dy: 3, anchor: "end" },
    2000: { dx: 8, dy: 10, anchor: "start" },
    2008: { dx: -8, dy: 3, anchor: "end" },
    2016: { dx: 6, dy: 4, anchor: "start" },
    2021: { dx: 7, dy: 3, anchor: "start" },
  };

  svg
    .selectAll(".year-label")
    .data(yearlyData.filter((d) => labelOffsets[d.year]))
    .join("text")
    .attr("class", "year-label")
    .attr("x", (d) => x(d.avgWordLen) + labelOffsets[d.year].dx)
    .attr("y", (d) => y(d.avgClueLen) + labelOffsets[d.year].dy)
    .attr("text-anchor", (d) => labelOffsets[d.year].anchor)
    .style("font-family", "'Space Mono', monospace")
    .style("font-size", "9.5px")
    .style("font-weight", "700")
    .style("fill", (d) =>
      selectedDecade === "All" || d.decade === selectedDecade
        ? "#181818"
        : "#bbb",
    )
    .text((d) => d.year);

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  // Visible year dots
  const dots = svg
    .selectAll(".year-dot")
    .data(yearlyData)
    .join("circle")
    .attr("class", "year-dot")
    .attr("cx", (d) => x(d.avgWordLen))
    .attr("cy", (d) => y(d.avgClueLen))
    .attr("r", (d) =>
      selectedDecade !== "All" && d.decade === selectedDecade ? 4.8 : 3.6,
    )
    .attr("fill", (d) => decadeColors[d.decade] || "#181818")
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 1)
    .attr("opacity", (d) =>
      selectedDecade === "All" || d.decade === selectedDecade ? 1 : 0.22,
    );

  // Larger invisible hit targets for effortless hovering
  svg
    .selectAll(".hit-dot")
    .data(yearlyData)
    .join("circle")
    .attr("cx", (d) => x(d.avgWordLen))
    .attr("cy", (d) => y(d.avgClueLen))
    .attr("r", 10)
    .attr("fill", "transparent")
    .style("cursor", "pointer")
    .on("mousemove", (event, d) => {
      dots
        .attr("r", (p) =>
          p.year === d.year
            ? 6.5
            : selectedDecade !== "All" && p.decade === selectedDecade
              ? 4.8
              : 3.6,
        )
        .attr("stroke", (p) => (p.year === d.year ? "#181818" : "#ffffff"))
        .attr("stroke-width", (p) => (p.year === d.year ? 2 : 1));

      window.showTooltip(
        event,
        `<div class="tt-title">${d.year} (${d.decade})</div>
         Avg Clue Length: <strong>${d.avgClueLen.toFixed(2)} chars</strong><br>
         Avg Answer Length: <strong>${d.avgWordLen.toFixed(3)} letters</strong><br>
         Top Answer: <strong>${d.topWord}</strong><br>
         <span style="color:#dedad2;">"${escapeHtml(d.sampleClue)}"</span>`,
      );
    })
    .on("mouseleave", () => {
      dots
        .attr("r", (p) =>
          selectedDecade !== "All" && p.decade === selectedDecade ? 4.8 : 3.6,
        )
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1);
      window.hideTooltip();
    });
};
