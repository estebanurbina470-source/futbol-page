"""Test the score against recent scoring alone: python3 tools/check.py <folder> <year> [last week]

The weights in stats.py were fitted on 2022 to 2024, so those seasons flatter the score. 2025 and later are fair tests.
"""
import sys
import numpy as np
import pandas as pd
import stats

COLS = ['score', 'form', 'six_games', 'season']


def results(s, slate, last=18):
    """Every ranked player who played in Weeks 7 to `last`, with his score going in and the points he then made."""
    out = []
    for week in range(7, last + 1):
        d = stats.before(s, week, slate)
        d['six_games'], d['season'] = [r.ppr.mean() for r in d.six], [r.ppr.mean() for r in d.h]
        d['actual'], d['week'], d['score'] = d.player_id.map(s[s.week == week].set_index('player_id').ppr), week, d.end
        d.attrs = {}
        out.append(d.drop(columns=['six', 'h']))
    o = pd.concat(out).dropna(subset=['actual'])
    o['call'] = np.where(o.score >= 60, 'Start', np.where(o.score < 40, 'Sit', 'Toss-up'))
    return o


def right(g, col):
    """Share of pairs at a position where the player ranked higher scored more. Ties in the ranking count half."""
    v, a = g[col].values, g.actual.values
    i, j = np.triu_indices(len(g), 1)
    k = a[i] != a[j]
    i, j = i[k], j[k]
    return np.where(v[i] == v[j], .5, (v[i] > v[j]) == (a[i] > a[j])).mean()


def pairs(o):
    """Pairs ranked right, by position and week."""
    return pd.DataFrame({c: o.groupby(['pos', 'week']).apply(right, c, include_groups=False) for c in COLS})


if __name__ == '__main__':
    s, _, slate = stats.load(sys.argv[1], int(sys.argv[2]))
    o = results(s, slate, int(sys.argv[3]) if len(sys.argv) > 3 else s.week.max())
    t = 100 * pairs(o)
    print(len(o), 'player games\nPairs ranked right, %\n', t.groupby('pos').mean().round(1), '\nAll', t.mean().round(1).to_dict())
    rng = np.random.default_rng(0)
    for col in COLS[1:]:
        w = (t.score - t[col]).groupby('week').mean().values
        print('score minus', col, w.mean().round(2), '95% range', np.percentile(rng.choice(w, (5000, len(w))).mean(1), [2.5, 97.5]).round(2), 'better in', (w > 0).sum(), 'of', len(w), 'weeks')
    print(o.groupby(['pos', 'call']).actual.agg(['mean', 'size']).round(1).unstack())
