import os
import json
import pandas as pd


def find_csv():
    for name in ['nytcrossworddata.csv', 'nytcrosswords.csv']:
        if os.path.exists(name):
            return name
    raise FileNotFoundError("Could not find nytcrosswordsdata.csv or nytcrosswords.csv")

# building a crossword grid from a list of candidate words
def build_crossword_grid(candidates, grid_size=10, max_words=11):
    """Greedily place intersecting words onto a grid_size x grid_size board."""
    board = [['' for _ in range(grid_size)] for _ in range(grid_size)]
    placed = []

    def can_place(word, r, c, direction):
        length = len(word)
        if direction == 'across':
            if c < 0 or c + length > grid_size or r < 0 or r >= grid_size:
                return False, 0
            if c > 0 and board[r][c - 1] != '':
                return False, 0
            if c + length < grid_size and board[r][c + length] != '':
                return False, 0
            intersections = 0
            for i, ch in enumerate(word):
                cur = board[r][c + i]
                if cur != '':
                    if cur != ch:
                        return False, 0
                    intersections += 1
                else:
                    if r > 0 and board[r - 1][c + i] != '':
                        return False, 0
                    if r + 1 < grid_size and board[r + 1][c + i] != '':
                        return False, 0
            return True, intersections
        else:
            if r < 0 or r + length > grid_size or c < 0 or c >= grid_size:
                return False, 0
            if r > 0 and board[r - 1][c] != '':
                return False, 0
            if r + length < grid_size and board[r + length][c] != '':
                return False, 0
            intersections = 0
            for i, ch in enumerate(word):
                cur = board[r + i][c]
                if cur != '':
                    if cur != ch:
                        return False, 0
                    intersections += 1
                else:
                    if c > 0 and board[r + i][c - 1] != '':
                        return False, 0
                    if c + 1 < grid_size and board[r + i][c + 1] != '':
                        return False, 0
            return True, intersections

    def place_word(item, r, c, direction):
        for i, ch in enumerate(item['word']):
            if direction == 'across':
                board[r][c + i] = ch
            else:
                board[r + i][c] = ch
        entry = dict(item)
        entry['row'] = r
        entry['col'] = c
        entry['direction'] = direction
        placed.append(entry)

    pool = [w for w in candidates if 3 <= len(w['word']) <= 7]
    if not pool:
        return {'size': grid_size, 'words': []}

    first = pool[0]
    place_word(first, grid_size // 2, (grid_size - len(first['word'])) // 2, 'across')
    used_words = {first['word']}

    # trying to place remaining words preferring those that are intersecting with existing words
    for item in pool[1:]:
        if len(placed) >= max_words:
            break
        w = item['word']
        if w in used_words:
            continue
        best = None
        best_score = -1
        for r in range(grid_size):
            for c in range(grid_size):
                for direction in ('across', 'down'):
                    ok, inter = can_place(w, r, c, direction)
                    if ok and inter >= 1:
                        center_dist = abs(r - grid_size / 2) + abs(c - grid_size / 2)
                        score = inter * 10 - center_dist * 0.2
                        if score > best_score:
                            best_score = score
                            best = (r, c, direction)
        if best:
            place_word(item, best[0], best[1], best[2])
            used_words.add(w)

    starts = sorted({(p['row'], p['col']) for p in placed})
    num_map = {pos: idx + 1 for idx, pos in enumerate(starts)}
    for p in placed:
        p['number'] = num_map[(p['row'], p['col'])]
    placed.sort(key=lambda x: (x['number'], 0 if x['direction'] == 'across' else 1))

    return {'size': grid_size, 'words': placed}


def main():
    csv_path = find_csv()
    df = pd.read_csv(csv_path, encoding='latin1').dropna(subset=['Date', 'Word', 'Clue'])
    df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
    df = df.dropna(subset=['Date'])
    df['Year'] = df['Date'].dt.year
    df = df[(df['Year'] >= 1993) & (df['Year'] <= 2021)].copy()

    df['Word'] = df['Word'].astype(str).str.strip().str.upper()
    df['Clue'] = df['Clue'].astype(str).str.strip()
    df = df[df['Word'].str.isalpha() & (df['Word'].str.len() >= 3)]

    df['Decade'] = ((df['Year'] // 10) * 10).astype(str) + 's'
    df['Weekday'] = df['Date'].dt.day_name().str[:3]
    df['Word_Len'] = df['Word'].str.len()
    df['Clue_Len'] = df['Clue'].str.len()

    days_order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    decades_order = ['1990s', '2000s', '2010s', '2020s']

    # heatmap for weekday x decade
    hm_grp = df.groupby(['Decade', 'Weekday']).agg(
        wordLen=('Word_Len', 'mean'),
        clueLen=('Clue_Len', 'mean'),
        count=('Word', 'size')
    ).reset_index()

    heatmap = []
    for dec in decades_order:
        for day in days_order:
            row = hm_grp[(hm_grp['Decade'] == dec) & (hm_grp['Weekday'] == day)]
            if not row.empty:
                r = row.iloc[0]
                heatmap.append({
                    'decade': dec,
                    'day': day,
                    'val': round(float(r['wordLen']), 2),
                    'clueLen': round(float(r['clueLen']), 2),
                    'count': int(r['count'])
                })

    # histogram for word length distribution 
    def get_histogram(sub_df):
        bins = [str(i) for i in range(3, 12)] + ['12+']
        counts = {b: 0 for b in bins}
        for length, cnt in sub_df['Word_Len'].value_counts().items():
            if 3 <= length <= 11:
                counts[str(length)] += int(cnt)
            elif length >= 12:
                counts['12+'] += int(cnt)
        total = sum(counts.values())
        return [
            {'len': b, 'count': counts[b], 'pct': round(counts[b] / total * 100, 1) if total else 0}
            for b in bins
        ]

    histogram = {'All': get_histogram(df)}
    for dec in decades_order:
        histogram[dec] = get_histogram(df[df['Decade'] == dec])

    # helper to pull 3 distinct real clues per word
    def sample_clues(sub_df, words):
        sub_w = sub_df[sub_df['Word'].isin(words)]
        clue_map = {}
        for w, grp in sub_w.groupby('Word'):
            clean = grp[~grp['Clue'].str.contains('Across|Down|starred', case=False, na=False)]
            src = clean if len(clean) >= 3 else grp
            dedup = src.drop_duplicates(subset=['Clue']).sort_values('Year', ascending=False).head(3)
            clue_map[w] = [
                {'clue': str(r['Clue']), 'year': int(r['Year'])}
                for _, r in dedup.iterrows()
            ]
        return clue_map

    # bubble chart for top 35 Recurring Words
    overall_rate = df['Word'].value_counts() / len(df) * 100000

    def get_top_words(sub_df, limit=35):
        vc = sub_df['Word'].value_counts().head(limit)
        words = vc.index.tolist()
        c_map = sample_clues(sub_df, words)
        total_n = len(sub_df)
        items = []
        for w, cnt in vc.items():
            rate = cnt / total_n * 100000
            lift = round(float(rate / (overall_rate[w] + 1e-6)), 2)
            items.append({
                'word': w,
                'count': int(cnt),
                'length': len(w),
                'ratePer100k': round(float(rate), 1),
                'lift': lift,
                'group': '3-letter' if len(w) == 3 else ('4-letter' if len(w) == 4 else '5+ letter'),
                'clues': c_map.get(w, [])
            })
        return items

    bubbles = {'All': get_top_words(df, 35)}
    for dec in decades_order:
        bubbles[dec] = get_top_words(df[df['Decade'] == dec], 35)

    # connected Scatterplot for yearly averages
    yearly = []
    for yr, grp in df.groupby('Year'):
        top_w = grp['Word'].value_counts().index[0]
        sample_row = grp[grp['Word'] == top_w].iloc[0]
        yearly.append({
            'year': int(yr),
            'decade': f"{(int(yr) // 10) * 10}s",
            'avgWordLen': round(float(grp['Word_Len'].mean()), 3),
            'avgClueLen': round(float(grp['Clue_Len'].mean()), 2),
            'totalEntries': int(len(grp)),
            'topWord': top_w,
            'sampleClue': str(sample_row['Clue'])
        })

    # interactive crossword grids 
    crossword_grids = {}
    for label in ['All'] + decades_order:
        sub = df if label == 'All' else df[df['Decade'] == label]
        vc = sub['Word'].value_counts()
        top_pool = vc.head(40).index.tolist()
        distinctive_set = set()

        if label != 'All':
            min_c = 15 if label != '2020s' else 6
            vc_filt = vc[vc >= min_c]
            dec_rate = vc_filt / len(sub) * 100000
            lift_series = (dec_rate / (overall_rate[vc_filt.index] + 1e-6)).sort_values(ascending=False)
            dist_words = [w for w in lift_series.head(35).index if 3 <= len(w) <= 6]
            distinctive_set = set(dist_words)
            combined_words = []
            for a, b in zip(dist_words[:20], top_pool[:20]):
                if a not in combined_words:
                    combined_words.append(a)
                if b not in combined_words:
                    combined_words.append(b)
            for w in top_pool:
                if w not in combined_words:
                    combined_words.append(w)
        else:
            combined_words = top_pool

        c_map = sample_clues(sub, combined_words)
        cand_items = []
        for w in combined_words:
            cnt = int(vc[w])
            rate = cnt / len(sub) * 100000
            lift = round(float(rate / (overall_rate[w] + 1e-6)), 2)
            cand_items.append({
                'word': w,
                'count': cnt,
                'lift': lift,
                'tag': 'Era Signature' if w in distinctive_set else 'Crossword Staple',
                'clues': c_map.get(w, [])
            })
        crossword_grids[label] = build_crossword_grid(cand_items, grid_size=10, max_words=11)

    summary = {
        'meta': {
            'totalRecords': int(len(df)),
            'minYear': int(df['Year'].min()),
            'maxYear': int(df['Year'].max()),
            'uniqueWords': int(df['Word'].nunique())
        },
        'heatmap': heatmap,
        'histogram': histogram,
        'bubbles': bubbles,
        'yearly': yearly,
        'crosswordGrids': crossword_grids
    }

    os.makedirs('data', exist_ok=True)
    out_path = os.path.join('data', 'crossword_summary.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(summary, f, indent=2)
    print(f"Generated {out_path} ({os.path.getsize(out_path) / 1024:.1f} KB)")


if __name__ == '__main__':
    main()