"""Write everyone on the 32 rosters: python3 tools/roster.py <folder from tools/fetch.sh> <year>

js/roster.js is a small list of names for search and the team pages. js/teams/<team>.js has the numbers and the game log
of that team's players, and is only loaded when one of its pages is opened. Run it after tools/league.py.
"""
import hashlib
import json
import os
import re
import sys
import numpy as np
import pandas as pd
import injuries
import lines as line_up
import schedule

folder, year = sys.argv[1], int(sys.argv[2])
slug = lambda n: ''.join(c for c in n.lower().replace(' ', '-') if c.isalnum() or c == '-')
pages = {k: json.loads(v) for k, v in re.findall(r'^  "([^"]+)": (\{"name".*?\}),?$', open('js/stats.js').read(), re.M)}
league = json.loads(re.search(r'const LEAGUE = (\{.*\});', open('js/league.js').read(), re.S)[1])

g = schedule.fixtures(folder, year, playoffs=True)
ended = g[g.home_score.notna()]
regular = ended[ended.week <= schedule.REGULAR].game_id

# ---------- Who is on a team now
ros = pd.read_csv(f'{folder}/roster_weekly_{year}.csv', low_memory=False)
ros = ros[ros.gsis_id.notna()].sort_values('week')
GROUP = {'FB': 'RB', 'DE': 'DL', 'DT': 'DL', 'NT': 'DL', 'OLB': 'LB', 'ILB': 'LB', 'MLB': 'LB', 'CB': 'DB', 'S': 'DB', 'FS': 'DB', 'SS': 'DB', 'SAF': 'DB', 'T': 'OL', 'G': 'OL', 'C': 'OL', 'OT': 'OL', 'OG': 'OL'}
group = lambda p: GROUP.get(p, p)
KIND = {'ACT': 0, 'INA': 0, 'RES': 1, 'EXE': 1, 'DEV': 2}  # on the team, on a reserve list, on the practice squad
now = ros[ros.week == ros.week.max()]
now = now[now.status.isin(KIND) & now.team.isin(league['teams'])].drop_duplicates('gsis_id', keep='last')
pos_of = ros.drop_duplicates('gsis_id', keep='last').set_index('gsis_id').position.map(group)
injury = pd.read_csv(f'{folder}/injuries_{year}.csv')
injury = injury[injury.week == league['week']].drop_duplicates('gsis_id', keep='last').set_index('gsis_id').report_status.dropna()

# ---------- Every game of everyone: the box score, and the snaps from another file
box = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', low_memory=False)
box = box[box.game_id.isin(ended.game_id)]
ids = pd.concat([ros[['pfr_id', 'gsis_id']], pd.read_csv(f'{folder}/players.csv', low_memory=False, usecols=['pfr_id', 'gsis_id'])]).dropna().drop_duplicates('pfr_id').set_index('pfr_id').gsis_id
snap = pd.read_csv(f'{folder}/snap_counts_{year}.csv.gz')
snap = snap[snap.game_id.isin(ended.game_id)].assign(player_id=snap.pfr_player_id.map(ids)).dropna(subset=['player_id'])
snap = snap.rename(columns=dict(offense_snaps='off', defense_snaps='dfn', st_snaps='st', opponent='foe'))
# The snaps of the whole team, to say what share a player had.
whole = snap.groupby(['game_id', 'team']).agg(off_all=('off', 'max'), dfn_all=('dfn', 'max')).reset_index()
snap = snap.merge(whole, on=['game_id', 'team'])
KEEP = ['game_id', 'week', 'team', 'foe', 'player_id', 'off', 'dfn', 'st', 'off_all', 'dfn_all']
box = box.rename(columns=dict(opponent_team='foe'))
all_ = snap[KEEP].drop_duplicates(['game_id', 'player_id']).merge(box.drop(columns=['season', 'headshot_url']), on=['game_id', 'player_id'], how='outer', suffixes=('', '_b')).copy()
for c in ('week', 'team', 'foe'): all_[c] = all_[c].fillna(all_[c + '_b'])
num = all_.select_dtypes('number').columns
all_[num] = all_[num].fillna(0)
all_['tackles'] = all_.def_tackles_solo + all_.def_tackle_assists
all_ = all_[(all_[['off', 'dfn', 'st']].sum(axis=1) > 0) | all_.position.notna()].sort_values('week')
all_['pos'] = all_.player_id.map(pos_of).fillna(all_.position.map(group))

s = all_[all_.game_id.isin(regular)]
tot = s.groupby('player_id').sum(numeric_only=True)
tot['games'] = s.groupby('player_id').game_id.nunique()
tot['pos'] = s.groupby('player_id').pos.last()
tot['fg_far'], tot['pt_far'] = s.groupby('player_id').fg_long.max(), s.groupby('player_id').pt_long.max()
tot['share'] = 100 * tot.off / tot.off_all.replace(0, np.nan)
most = max(sum(t['rec']) for t in league['teams'].values())
table = line_up.ranked({**line_up.skill(tot, most), **line_up.others(tot, most)}, tot.pos)

n = lambda v: int(v) if float(v).is_integer() else round(float(v), 1)
share = lambda a, b: round(100 * a / b) if b else 0
DEF = lambda r: [n(r.dfn), n(r.tackles), n(r.def_sacks), n(r.def_tackles_for_loss), n(r.def_qb_hits), n(r.def_interceptions), n(r.def_pass_defended), n(r.def_fumbles_forced)]
CATCH = lambda r: [share(r.off, r.off_all), n(r.carries), n(r.rushing_yards), n(r.targets), n(r.receptions), n(r.receiving_yards), n(r.rushing_tds + r.receiving_tds)]
GAME = {'QB': lambda r: [n(r.completions), n(r.attempts), n(r.passing_yards), n(r.passing_tds), n(r.passing_interceptions), n(r.rushing_yards), n(r.rushing_tds)],
        'RB': CATCH, 'WR': CATCH, 'TE': CATCH, 'DL': DEF, 'LB': DEF, 'DB': DEF,
        'K': lambda r: [n(r.fg_made), n(r.fg_att), n(r.fg_long), n(r.pat_made), n(r.pat_att)],
        'P': lambda r: [n(r.pt_att), round(r.pt_yards / r.pt_att, 1) if r.pt_att else 0, n(r.pt_long), n(r.pt_inside_20)],
        'OL': lambda r: [n(r.off), share(r.off, r.off_all), n(r.st), n(r.penalties)], 'LS': lambda r: [n(r.st), n(r.tackles)]}
logs = {i: v for i, v in all_[all_.player_id.isin(now.gsis_id)].groupby('player_id')}

# ---------- Names for the addresses. A player who shares his name gets his team added.
name = now.full_name.str.strip()
paged = {i for i, k, t, p in zip(now.gsis_id, name.map(slug), now.team, now.position) if k in pages and pages[k]['team'] == t and pages[k]['pos'] == group(p)}
same = name.map(slug).duplicated(keep=False)
taken, key = set(pages), {}
for i, k, t, twin in zip(now.gsis_id, name.map(slug), now.team, same):
    if i not in paged and (twin or k in taken): k += '-' + t.lower()
    if i not in paged and k in taken: k += '-2'
    assert i in paged or k not in taken, k
    key[i] = k; taken.add(k)
order = ['QB', 'RB', 'FB', 'WR', 'TE', 'T', 'G', 'C', 'OL', 'DE', 'DT', 'NT', 'DL', 'OLB', 'ILB', 'MLB', 'LB', 'CB', 'FS', 'SS', 'S', 'DB', 'K', 'P', 'LS']
now = now.assign(kind=now.status.map(KIND), spot=now.depth_chart_position.fillna(now.position))
now['rank'] = now.spot.map({p: i for i, p in enumerate(order)}).fillna(99)
now['work'] = now.gsis_id.map(tot.off + tot.dfn + tot.st).fillna(0)
now = now.sort_values(['team', 'kind', 'rank', 'work', 'full_name'], ascending=[True, True, True, False, True])

names, detail = {}, {}
whole_number = lambda v: 0 if pd.isna(v) else int(v)
for r in now.itertuples():
    i, k, p = r.gsis_id, key[r.gsis_id], group(r.position)
    hurt = injury.get(i, '')
    names.setdefault(r.team, []).append([r.full_name.strip(), r.spot, whole_number(r.jersey_number), r.kind] + ([k if k != slug(r.full_name.strip()) else '', hurt] if hurt else [k] if k != slug(r.full_name.strip()) else []))
    d = dict(g=p, born=str(r.birth_date)[:10] if pd.notna(r.birth_date) else '', size=[whole_number(r.height), whole_number(r.weight)], school=str(r.college).split(';')[0].strip() if pd.notna(r.college) else '', years=whole_number(r.years_exp),
             pick=[whole_number(r.entry_year), r.draft_club if pd.notna(r.draft_club) else '', whole_number(r.draft_number)])
    if i in tot.index and i in logs:
        t = tot.loc[i]
        d['games'] = int(t.games)
        d['snaps'] = [n(t.off), n(t.dfn), n(t.st)]
        if t.pos in table: d['stats'] = [line_up.cell(i, *c) for c in table[t.pos]]
        back = [n(t[c]) for c in ('kickoff_returns', 'kickoff_return_yards', 'punt_returns', 'punt_return_yards')]
        if back[0] + back[2]: d['back'] = back
    if i not in paged and i in logs and p in GAME:  # the ones with a full page have their games in stats.js
        d['log'] = [[int(x.week), ('at ' if x.game_id.endswith('_' + x.foe) else 'vs ') + x.foe] + GAME[p](x) for x in logs[i].itertuples()]
    detail.setdefault(r.team, {})[k] = d

os.makedirs('js/teams', exist_ok=True)
text = {t: f'/* Made by tools/roster.py. Data: nflverse (CC BY 4.0). Snap counts: Pro Football Reference via nflverse. */\nonTeam({json.dumps(t)}, {{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"), ensure_ascii=False)}' for k, v in v.items()) + '\n});\n' for t, v in sorted(detail.items())}
for t, v in text.items(): open(f'js/teams/{t.lower()}.js', 'w').write(v)
mark = hashlib.sha1(''.join(text.values()).encode()).hexdigest()[:8]
js = f'/* Made by tools/roster.py. Everyone on a roster, as of the Week {int(ros.week.max())} lists. Data: nflverse (CC BY 4.0).\n   name, position, number, 0 on the team, 1 on a reserve list, 2 on the practice squad, then the address if it is not just the name, and the injury report. */\nonRoster({{\n  "mark": "{mark}",\n  "week": {int(ros.week.max())},\n'
js += ',\n'.join(f'  {json.dumps(t)}: [\n' + ',\n'.join('    ' + json.dumps(x, separators=(',', ':'), ensure_ascii=False) for x in v) + '\n  ]' for t, v in sorted(names.items())) + '\n});\n'
open('js/roster.js', 'w').write(js)
kinds = now.kind.value_counts().to_dict()
print(f'{len(now)} on rosters ({kinds.get(0, 0)} on teams, {kinds.get(1, 0)} reserve, {kinds.get(2, 0)} practice), {len(js) // 1000} KB of names, {max(map(len, text.values())) // 1000} KB for the largest team, {len(paged)} of {len(pages)} full pages')

print(injuries.write(folder, year, ros, now, key, league['week'], ended, snap))
