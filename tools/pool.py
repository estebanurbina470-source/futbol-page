"""Write the players a league can draft: python3 tools/pool.py <folder from tools/fetch.sh> <year>
js/pool.js is what the draft page shows. supabase/players.sql puts the same players in the database, which picks for people who run out of time."""
import json
import re
import sys
import pandas as pd
import coaches
import schedule

folder, year = sys.argv[1], int(sys.argv[2])
# The fewest players to list, and who counts as freely available: the first one left over once ten teams have their starters and a share of the flex.
SIZE = {'QB': 45, 'RB': 110, 'WR': 110, 'TE': 45}
SPARE = {'QB': 11, 'RB': 27, 'WR': 28, 'TE': 11}
slug = lambda n: ''.join(c for c in n.lower().replace(' ', '-') if c.isalnum() or c == '-')

s = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', low_memory=False)
site = open('js/stats.js').read()
week = json.loads(site.split('const INFO = ')[1].split(';\n')[0])['week']
s = s[(s.season_type == 'REG') & (s.week < week) & s.position.isin(SIZE)].sort_values('week')
g = s.groupby('player_id').agg(name=('player_display_name', 'last'), pos=('position', 'last'), team=('team', 'last'), games=('week', 'nunique'), ppr=('fantasy_points_ppr', 'sum'), catches=('receptions', 'sum')).reset_index()
SCORING = {'ppr': 0, 'half': .5, 'standard': 1}
value = {}
for k, off in SCORING.items():
    points = g.ppr - off * g.catches
    each = points / g.games
    # A few games say little, so each player is pulled toward the freely available one, as if he had played three more games at that level.
    spare = g.pos.map({p: each[(g.pos == p) & (g.games >= 5)].nlargest(n).min() for p, n in SPARE.items()})
    value[k] = ((points + 3 * spare) / (g.games + 3) - spare).round(2)
v = pd.DataFrame(value)
g = g.assign(best=v.ppr)
g['id'] = g.name.map(slug)
# Everyone with a page on the site is in, whatever his numbers.
here = set(re.findall(r'^  "([^"]+)": \{"name"', site, re.M))
g = pd.concat([x[x.id.isin(here) | (x.best.rank(ascending=False, method='first') <= SIZE[p])] for p, x in g.groupby('pos')])
g.loc[g.id.duplicated(keep=False), 'id'] += '-' + g.pos.str.lower()
assert g.id.is_unique and here <= set(g.id)
v = v.loc[g.index]
rank = {k: {i: n + 1 for n, i in enumerate(sorted(g.index, key=lambda i: (-v[k][i], g.id[i])))} for k in SCORING}
g = g.sort_index(key=lambda x: x.map(rank['ppr']))

# The head coaches, compared the same way with the eleventh best.
x = coaches.games(folder)
x = x[(x.season == year) & (x.type == 'REG') & (x.week < week)]
boss = []
for t, who in coaches.now(schedule.fixtures(folder, year)).items():
    each = coaches.points(x[(x.coach == who) & (x.team == t)])
    boss.append(dict(id='coach-' + slug(who), name=who, pos='HC', team=t, games=len(each), ppr=float(each.sum()), catches=0.0))
boss = pd.DataFrame(boss, index=range(int(g.index.max()) + 1, int(g.index.max()) + 33))
spare = (boss.ppr / boss.games.clip(lower=1)).nlargest(11).min()
gain = ((boss.ppr + 3 * spare) / (boss.games + 3) - spare).round(2)
g, v = pd.concat([g, boss.assign(best=gain)]), pd.concat([v, pd.DataFrame({k: gain for k in SCORING})])
assert g.id.is_unique
rank = {k: {i: n + 1 for n, i in enumerate(sorted(g.index, key=lambda i: (-v[k][i], g.id[i])))} for k in SCORING}
g = g.sort_index(key=lambda x: x.map(rank['ppr']))

rows = [[r['id'], r['name'], r.pos, r.team, int(r.games), round(float(r.ppr / r.games), 2), round(float(r.catches / r.games), 2), *(float(v[k][i]) for k in SCORING)] for i, r in g.iterrows()]
open('js/pool.js', 'w').write(f'/* Made by tools/pool.py. Players and head coaches a league can draft, with {year} stats through Week {week - 1}. Data: nflverse (CC BY 4.0).\n   id, name, position, team, games, PPR points a game, catches a game, then points a game above a freely available player in PPR, half PPR and standard scoring. */\nconst POOL = [\n' + ',\n'.join(json.dumps(r) for r in rows) + '\n];\n')
q = lambda t: "'" + t.replace("'", "''") + "'"
open('supabase/players.sql', 'w').write(f'-- Made by tools/pool.py from {year} stats through Week {week - 1}. Safe to run again after a refresh.\n-- A player who drops off the list keeps his row, because past drafts point to it, but can no longer be picked.\nupdate public.players set ranks = null;\ninsert into public.players (id, name, pos, team, ranks) values\n' + ',\n'.join(f"({q(r['id'])}, {q(r['name'])}, '{r.pos}', '{r.team}', '{{{','.join(str(rank[k][i]) for k in SCORING)}}}')" for i, r in g.iterrows()) + '\non conflict (id) do update set name = excluded.name, pos = excluded.pos, team = excluded.team, ranks = excluded.ranks;\n')
print(len(g), 'players', g.groupby('pos').size().to_dict())
print(g.head(24)[['name', 'pos', 'games', 'best']].to_string(index=False))
