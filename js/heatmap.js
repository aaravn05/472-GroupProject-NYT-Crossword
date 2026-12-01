window.renderHeatmap = function (heatmapData, selectedDecade) {
  const container = d3.select("#heatmap-chart");
  container.selectAll("*").remove();

  const margin = { top: 8, right: 10, bottom: 28, left: 48 };
  const width = 390 - margin.left - margin.right;
  const height = 230 - margin.top - margin.bottom;

  const svg = container
    .append("svg")
    .attr(
      "viewBox",
      `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`,
    )
    .style("width", "100%")
    .style("height", "auto")
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const decades = ["1990s", "2000s", "2010s", "2020s"];

  const x = d3.scaleBand().range([0, width]).domain(days).padding(0.08);
  const y = d3.scaleBand().range([0, height]).domain(decades).padding(0.08);
  const colorScale = d3
    .scaleSequential(d3.interpolateYlOrBr)
    .domain([4.48, 5.32]);

  svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x).tickSize(0))
    .select(".domain")
    .remove();

  svg
    .append("g")
    .attr("class", "axis")
    .call(d3.axisLeft(y).tickSize(0))
    .select(".domain")
    .remove();

  svg
    .selectAll(".cell")
    .data(heatmapData)
    .join("rect")
    .attr("class", "cell")
    .attr("x", (d) => x(d.day))
    .attr("y", (d) => y(d.decade))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .style("fill", (d) => colorScale(d.val))
    .style("stroke", (d) =>
      selectedDecade !== "All" && d.decade === selectedDecade
        ? "#c85a32"
        : "#181818",
    )
    .style("stroke-width", (d) =>
      selectedDecade !== "All" && d.decade === selectedDecade ? "2px" : "0.5px",
    )
    .style("opacity", (d) =>
      selectedDecade === "All" || d.decade === selectedDecade ? 1 : 0.25,
    )
    .style("cursor", "pointer")
    .on("mousemove", (event, d) => {
      window.showTooltip(
        event,
        `<div class="tt-title">${d.day} · ${d.decade}</div>
         Avg Word Length: <strong>${d.val.toFixed(2)} letters</strong><br>
         Avg Clue Length: <strong>${d.clueLen.toFixed(1)} chars</strong><br>
         Total Answers: ${d.count.toLocaleString()}`,
      );
    })
    .on("mouseleave", () => window.hideTooltip());

  svg
    .selectAll(".label")
    .data(heatmapData)
    .join("text")
    .attr("x", (d) => x(d.day) + x.bandwidth() / 2)
    .attr("y", (d) => y(d.decade) + y.bandwidth() / 2 + 4)
    .attr("text-anchor", "middle")
    .style("pointer-events", "none")
    .style("font-family", "'Space Mono', monospace")
    .style("font-size", "10px")
    .style("fill", (d) => (d.val > 4.95 ? "#ffffff" : "#181818"))
    .style("opacity", (d) =>
      selectedDecade === "All" || d.decade === selectedDecade ? 1 : 0.25,
    )
    .text((d) => d.val.toFixed(2));
};
