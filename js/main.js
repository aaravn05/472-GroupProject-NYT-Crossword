const DECADE_STOPS = [
  { key: "All", label: "1993–2021 (All)" },
  { key: "1990s", label: "1990s (1993–1999)" },
  { key: "2000s", label: "2000s (2000–2009)" },
  { key: "2010s", label: "2010s (2010–2019)" },
  { key: "2020s", label: "2020s (2020–2021)" },
];

let appData = null;
let currentDecade = "All";

// Shared tooltip helpers used by all chart modules
const tooltipEl = d3.select("#tooltip");

window.showTooltip = function (event, html) {
  tooltipEl
    .html(html)
    .style("opacity", 1)
    .style("left", `${Math.min(event.clientX + 14, window.innerWidth - 275)}px`)
    .style("top", `${Math.max(event.clientY - 20, 12)}px`);
};

window.hideTooltip = function () {
  tooltipEl.style("opacity", 0);
};

function updateAllCharts() {
  if (!appData) return;
  if (window.renderHeatmap)
    window.renderHeatmap(appData.heatmap, currentDecade);
  if (window.renderHistogram)
    window.renderHistogram(appData.histogram, currentDecade);
  if (window.renderBubbleChart)
    window.renderBubbleChart(appData.bubbles, currentDecade);
  if (window.renderConnectedScatter)
    window.renderConnectedScatter(appData.yearly, currentDecade);
}

function setDecadeByIndex(idx) {
  const stop = DECADE_STOPS[idx] || DECADE_STOPS[0];
  currentDecade = stop.key;
  d3.select("#decade-slider").property("value", idx);
  d3.select("#decade-label").text(stop.label);
  updateAllCharts();
}

d3.json("data/crossword_summary.json")
  .then((data) => {
    appData = data;
    updateAllCharts();

    d3.select("#decade-slider").on("input", function () {
      setDecadeByIndex(+this.value);
    });

    d3.select("#reset-btn").on("click", () => {
      setDecadeByIndex(0);
    });
  })
  .catch((err) => {
    console.error("Failed to load data/crossword_summary.json:", err);
  });
