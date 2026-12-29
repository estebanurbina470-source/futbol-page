"""The order for the weekly power rankings, with the numbers to write from: python3 tools/power.py <folder from tools/fetch.sh> <year>

Run it after tools/league.py. It prints and changes nothing: the words in js/powerlist.js are written by hand and approved before they go live.
Order: 45% team strength (`power` in js/league.js, from betting lines and results), 35% record, 10% EPA per play this season, 10% over the last six weeks.
"""
import json
import re
import sys
import pandas as pd

folder, year = sys.argv[1], int(sys.argv[2])
src = open('js/league.js').read()
power = pd.Series(json.loads(re.search(r'"power": (\{.*?\})', src)[1]))
games = pd.DataFrame([g for g in json.loads(re.search(r'"games": (\[.*?\n  \])', src, re.S)[1]) if len(g) > 6 and g[0] < 19]).iloc[:, [0, 4, 5, 6, 7]]
games.columns = ['week', 'away', 'home', 'a', 'h']
rows = pd.concat([games.set_axis(['week', 't', 'o', 'f', 'g'], axis=1), games[['week', 'home', 'away', 'h', 'a']].set_axis(['week', 't', 'o', 'f', 'g'], axis=1)])
rows['w'] = (rows.f > rows.g) + (rows.f == rows.g) / 2
pct = rows.groupby('t').w.mean()
b = pd.read_csv(f'{folder}/play_by_play_{year}.csv.gz', low_memory=False)
b = b[b.play_type.isin(['pass', 'run']) & (b.two_point_attempt != 1) & (b.week < 19)]
now = int(rows.week.max())
epa = lambda q: (q.groupby('posteam').epa.mean(), q.groupby('defteam').epa.mean())
(o, d), (o6, d6) = epa(b), epa(b[b.week > now - 6])
z = lambda s: (s - s.mean()) / s.std()
score = .45 * z(power) + .35 * z(pct) + .1 * z(o - d) + .1 * z(o6 - d6)
place = lambda s, up: s.rank(ascending=not up).astype(int)
ranks = [place(o, 1), place(d, 0), place(o6, 1), place(d6, 0)]


def rec(v):
    w, l, t = (v.w == 1).sum(), (v.w == 0).sum(), (v.w == .5).sum()
    return f'{w}-{l}' + (f'-{t}' if t else '')


print(f'After Week {now}. EPA ranks: offense, defense, and both since Week {now - 5}')
for i, t in enumerate(score.sort_values(ascending=False).index, 1):
    v = rows[rows.t == t].sort_values('week')
    print(f'{i:2} {t:3} {rec(v):6} {score[t]:5.2f}  EPA {" ".join(str(r[t]) for r in ranks):12} vs winning teams {rec(v[v.o.map(pct) > .5])}, by 8 or fewer {rec(v[(v.f - v.g).abs() <= 8])}, points {v.f.sum() - v.g.sum():+}, last six weeks {rec(v[v.week > now - 6])}')
