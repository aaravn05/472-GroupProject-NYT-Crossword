(function () {
  let svg, x, y, yAxisG, width, height;

  function initHistogram(histData) {
    const container = d3.select("#histogram-chart");
    container.selectAll("*").remove();

    const margin = { top: 8, right: 10, bottom: 28, left: 46 };
    width = 390 - margin.left - margin.right;
    height = 230 - margin.top - margin.bottom;

    svg = container
      .append("svg")
      .attr(
        "viewBox",
        `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`,
      )
      .style("width", "100%")
      .style("height", "auto")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    x = d3
      .scaleBand()
      .range([0, width])
      .domain(histData.map((d) => d.len))
      .padding(0.22);

    y = d3.scaleLinear().range([height, 0]);

    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x));

    yAxisG = svg.append("g").attr("class", "axis");
  }

  window.renderHistogram = function (histogramByDecade, selectedDecade) {
    const data = histogramByDecade[selectedDecade] || histogramByDecade["All"];
    if (!svg) initHistogram(data);

    const maxCount = d3.max(data, (d) => d.count) || 1;
    y.domain([0, maxCount * 1.08]);

    yAxisG
      .transition()
      .duration(450)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format("~s")));

    svg
      .selectAll(".bar")
      .data(data, (d) => d.len)
      .join("rect")
      .attr("class", "bar")
      .attr("x", (d) => x(d.len))
      .attr("width", x.bandwidth())
      .attr("fill", (d) => (d.len === "4" ? "#c85a32" : "#3a3532"))
      .style("cursor", "pointer")
      .on("mousemove", (event, d) => {
        window.showTooltip(
          event,
          `<div class="tt-title">${d.len}-Letter Answers (${selectedDecade})</div>
           Occurrences: <strong>${d.count.toLocaleString()}</strong><br>
           Share of Period: <strong>${d.pct}%</strong>`,
        );
      })
      .on("mouseleave", () => window.hideTooltip())
      .transition()
      .duration(450)
      .attr("y", (d) => y(d.count))
      .attr("height", (d) => height - y(d.count));
  };
})();
