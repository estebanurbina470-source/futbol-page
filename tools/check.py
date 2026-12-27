"""Test the score on Weeks 7 to 18 of a season against recent scoring alone.

python3 tools/check.py <folder with that season's nflverse files> <year>
The weights in stats.py were fitted on 2022 to 2024. 2025 was kept out of the fit and is the fair test.
"""
import sys
import numpy as np
import pandas as pd
import stats

s, _ = stats.load(sys.argv[1], int(sys.argv[2]))
out = []
for week in range(7, 19):
    d = stats.before(s, week)
    d['six_games'], d['season'] = [r.ppr.mean() for r in d.six], [r.ppr.mean() for r in d.h]
    d['actual'], d['week'] = d.player_id.map(s[s.week == week].set_index('player_id').ppr), week
    d.attrs = {}
    out.append(d.drop(columns=['six', 'h']))
o = pd.concat(out).dropna(subset=['actual'])
o['score'] = o.end


def right(g, col):
    """Share of pairs at a position where the player ranked higher scored more. Ties in the ranking count half."""
    v, a = g[col].values, g.actual.values
    i, j = np.triu_indices(len(g), 1)
    k = a[i] != a[j]
    i, j = i[k], j[k]
    return np.where(v[i] == v[j], .5, (v[i] > v[j]) == (a[i] > a[j])).mean()


cols = ['score', 'form', 'six_games', 'season']
t = pd.DataFrame({c: o.groupby(['pos', 'week']).apply(right, c, include_groups=False) for c in cols})
c = pd.DataFrame({c: o.groupby(['pos', 'week']).apply(lambda g: g[c].rank().corr(g.actual.rank()), include_groups=False) for c in cols})
print(len(o), 'player games')
print('Pairs ranked right, %\n', (100 * t.groupby('pos').mean()).round(1), '\nAll', (100 * t.mean()).round(1).to_dict())
print('Rank correlation\n', c.groupby('pos').mean().round(3), '\nAll', c.mean().round(3).to_dict())
rng = np.random.default_rng(0)
for col in cols[1:]:
    w = (c.score - c[col]).groupby('week').mean().values
    print('score minus', col, w.mean().round(3), '95% range', np.percentile(rng.choice(w, (5000, len(w))).mean(1), [2.5, 97.5]).round(3), 'better in', (w > 0).sum(), 'of', len(w), 'weeks')
o['call'] = np.where(o.score >= 60, 'Start', np.where(o.score < 40, 'Sit', 'Toss-up'))
print(o.groupby(['pos', 'call']).actual.agg(['mean', 'size']).round(1).unstack())
o.to_pickle('/tmp/check.pkl') if len(sys.argv) > 3 else None
