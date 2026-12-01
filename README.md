# **The Evolution of Culture & Complexity in the NYT Crossword (1993–2021)**

**CSE 478 Data Visualization — Final Project**

Team Members: Aarav Neogy, Aman Adhav, Ojas Atkar, Ruchita Alur

An interactive visual data story built with D3.js (v7) exploring nearly three decades of New York Times crossword puzzles. Through a scrollytelling narrative and five coordinated visualizations, the project examines how puzzle structure, recurring "crosswordese," clue phrasing, and cultural references evolved from 1993 to 2021.

## How to Run Locally

No build tools or package installations (npm, etc.) are required.

### **Option 1: VS Code Live Server (Recommended)**

1. Clone or download this repository.

2. Open the project folder in Visual Studio Code.

3. Install the Live Server extension (if not already installed).

4. Right-click index.html and select Open with Live Server (or click Go Live in the bottom-right status bar).

### **Option 2: Python Local Server**

From the project root directory, run:

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in your web browser.

  **Note:** Opening index.html directly via file:// will block d3.json() from loading data/crossword_summary.json due to browser CORS restrictions. Please use a                local server as shown above.

## **Visualizations & Interactive Features**

All five visualizations are implemented in D3.js v7 and synchronized with a sticky Decade Filter slider (All, 1990s, 2000s, 2010s, 2020s) and scroll-based narrative highlighting:

1. **Mean Answer Length by Weekday & Decade (Heatmap):** Illustrates the escalating Monday-to-Saturday difficulty curve across decades.

2. **Distribution of Answer Lengths (Histogram):** Shows the structural dominance of 3-, 4-, and 5-letter grid fill, animating smoothly when filtered by decade.

3. **Most Frequent Crossword Answers (Circle-Packed Bubble Chart):** Visualizes the top 35 recurring answers sized by frequency and colored by word length, with hover tooltips displaying real historical clues.

4. **Clue Length vs. Answer Length, 1993–2021 (Connected Scatterplot):** Tracks the chronological trajectory of yearly averages, highlighting how clues grew +46.8% longer over time while answer lengths remained tightly bounded.

5. **Interactive Era Crossword Explorer (Innovative View):** A custom 10×10 intersecting SVG crossword grid pairing timeless Crossword Staples with each decade's Era Signature words (e.g., RFD, ELIAN, UMAMI, INSTA, RBG, EGOT). Supports clicking intersecting cells to toggle Across/Down, inspecting historical clues and relative era spikes, and toggling Quiz Mode to hide/reveal letters.

## **Repository Structure**
```
.
├── index.html                   # Main scrollytelling page layout
├── css/
│   └── styles.css               # Editorial newsprint styling, tooltips, and grid UI
├── js/
│   ├── main.js                  # Data loading, global decade state, and scroll triggers
│   ├── heatmap.js               # Chart 1: Weekday × Decade Heatmap
│   ├── histogram.js             # Chart 2: Answer Length Distribution Histogram
│   ├── bubbleChart.js           # Chart 3: Recurring Vocabulary Bubble Chart
│   ├── connectedScatter.js      # Chart 4: Yearly Clue vs. Answer Length Scatterplot
│   └── crosswordGrid.js         # Chart 5: Interactive Era Crossword Explorer (Innovative View)
├── data/
│   └── crossword_summary.json   # Pre-processed aggregated dataset loaded by D3
├── preprocess.py                # Python/Pandas script used to generate crossword_summary.json
└── README.md
```

## **Dataset & Pre-processing**

**Original Data Source:** New York Times Crossword Clues & Answers (1993–2021) on Kaggle

**Pre-processing:** Because the raw CSV contains over 780,000 rows (~33 MB), it was pre-processed offline using preprocess.py (Python/Pandas). The script cleans alphabetic answers ($\ge 3$ letters), derives temporal and structural attributes (Year, Decade, Weekday, Word_Len, Clue_Len), computes decade-level aggregations and relative word-frequency spikes, samples historical clues, and generates intersecting 10×10 decade grids—exporting a lightweight data/crossword_summary.json (~124 KB) for fast browser rendering.

To regenerate data/crossword_summary.json from the raw Kaggle CSV (nytcrosswordsdata.csv or nytcrosswords.csv):
```
python3 preprocess.py
```


## **Release Information**

**Final Submission Tag:** ```v1.0-final```
