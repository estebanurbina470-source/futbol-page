"""Write js/advanced.js, after tools/export.py: python3 tools/advanced.py <folder from tools/fetch.sh> <year>
Play values come from nflverse play-by-play, charting (drops, blitzes, boxes) from FTN Data via nflverse."""
import json
import re
import sys
import numpy as np
import pandas as pd

folder, year = sys.argv[1], int(sys.argv[2])
src = open('js/stats.js').read()
read = lambda name: json.loads(re.search(rf'const {name} = (\{{.*?\}});\n', src, re.S)[1])
INFO, PLAYERS = read('INFO'), read('PLAYERS')

NEED = '''game_id play_id week season_type two_point_attempt play_type posteam qb_dropback qb_kneel sack qb_epa epa success cpoe cp air_yards complete_pass
    yards_gained yards_after_catch xyac_mean_yardage first_down_rush rush_touchdown pass_location run_location run_gap passer_player_id receiver_player_id rusher_player_id'''.split()
b = pd.read_csv(f'{folder}/play_by_play_{year}.csv.gz', usecols=NEED, low_memory=False)
c = pd.read_csv(f'{folder}/ftn_charting_{year}.csv', low_memory=False).rename(columns=dict(nflverse_game_id='game_id', nflverse_play_id='play_id'))
c = c[['game_id', 'play_id', 'n_defense_box', 'is_play_action', 'is_interception_worthy', 'is_catchable_ball', 'is_contested_ball', 'is_drop', 'n_blitzers']]
b = b[(b.week < INFO['week']) & (b.season_type == 'REG') & (b.two_point_attempt != 1)].merge(c, on=['game_id', 'play_id'], how='left', validate='1:1')
FLAGS = ['is_play_action', 'is_interception_worthy', 'is_catchable_ball', 'is_contested_ball', 'is_drop']
b[FLAGS] = b[FLAGS].astype(float)
print('plays with charting:', round(100 * b[b.play_type.isin(['pass', 'run'])].n_blitzers.notna().mean(), 1), '%')

drop_backs = b[(b.qb_dropback == 1) & b.play_type.isin(['pass', 'run'])].assign(id=lambda d: d.passer_player_id.fillna(d.rusher_player_id))
throws = b[(b.play_type == 'pass') & (b.sack != 1) & b.air_yards.notna()]
targets = throws[throws.receiver_player_id.notna()].assign(id=lambda d: d.receiver_player_id, over=lambda d: d.yards_after_catch - d.xyac_mean_yardage, beat=lambda d: 100 * (d.complete_pass - d.cp))
runs = b[(b.play_type == 'run') & (b.qb_kneel != 1) & b.rusher_player_id.notna()].assign(id=lambda d: d.rusher_player_id)

# One row per player for each number, with how many plays it rests on.
def rate(plays, col, scale=1):
    g = plays[plays[col].notna()].groupby('id')[col]
    return pd.DataFrame(dict(v=g.mean() * scale, n=g.size()))
chances = pd.concat([targets, runs])
# A share of the team's air yards in the games where he was thrown to, so a trade or a missed game does not count against him.
team_air = throws.groupby(['game_id', 'posteam']).air_yards.sum().rename('all').reset_index()
air = targets.groupby(['id', 'game_id', 'posteam']).air_yards.agg(['sum', 'size']).reset_index().merge(team_air, on=['game_id', 'posteam']).groupby('id')[['sum', 'size', 'all']].sum()
air = pd.DataFrame(dict(v=100 * air['sum'] / air['all'], n=air['size']))
catchable, caught = targets[targets.is_catchable_ball == 1], targets[targets.complete_pass == 1]
MADE = dict(
    QB=dict(epa=(rate(drop_backs, 'qb_epa'), 150), succ=(rate(drop_backs, 'success', 100), 150), cpoe=(rate(throws.assign(id=throws.passer_player_id), 'cpoe'), 150),
        adot=(rate(throws.assign(id=throws.passer_player_id), 'air_yards'), 150), pa=(rate(drop_backs[drop_backs.is_play_action == 1], 'qb_epa'), 30), blitz=(rate(drop_backs[drop_backs.n_blitzers > 0], 'qb_epa'), 30),
        risk=(rate(throws.assign(id=throws.passer_player_id), 'is_interception_worthy', 100), 150), run=(rate(runs, 'epa'), 20)),
    RB=dict(epa=(rate(chances, 'epa'), 80), succ=(rate(chances, 'success', 100), 80), boom=(rate(runs.assign(x=runs.yards_gained >= 10), 'x', 100), 60), stuff=(rate(runs.assign(x=runs.yards_gained <= 0), 'x', 100), 60),
        first=(rate(runs.assign(x=runs.first_down_rush.fillna(0).clip(lower=runs.rush_touchdown.fillna(0))), 'x', 100), 60), box=(rate(runs.assign(x=(runs.n_defense_box >= 8).where(runs.n_defense_box > 0).astype(float)), 'x', 100), 60)),
    WR={}, TE={})
for pos, least in dict(RB=15, WR=35, TE=25).items():
    MADE[pos].update(croe=(rate(targets, 'beat'), least), yacoe=(rate(caught, 'over'), round(least * .6)), drop=(rate(catchable, 'is_drop', 100), round(least * .6)))
    if pos == 'RB': MADE[pos]['epat'] = (rate(targets, 'epa'), least)
    else: MADE[pos].update(epa=(rate(chances, 'epa'), least), succ=(rate(chances, 'success', 100), least), adot=(rate(targets, 'air_yards'), least), air=(air, least), cont=(rate(targets[targets.is_contested_ball == 1], 'complete_pass', 100), 8))
LOW = {'risk', 'stuff', 'drop'}  # less is better

w = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', low_memory=False)
w = w[w.position.isin(list(MADE))].drop_duplicates('player_id', keep='last').set_index('player_id')
ids = {(r.player_display_name, r.position): i for i, r in w.iterrows()}

# Where the ball goes: four depths by three sides for passes, seven lanes for runs. [plays, average yards]
DEPTH = [-99, 0, 10, 20, 999]
def field(plays):
    cell = pd.cut(plays.air_yards, DEPTH, right=False, labels=False) * 3 + plays.pass_location.map(dict(left=0, middle=1, right=2))
    g = plays.assign(y=plays.yards_gained).groupby(cell).agg(n=('y', 'size'), v=('y', 'mean'))
    return [[int(g.n.get(k, 0)), round(float(g.v.get(k, 0)), 1)] for k in range(12)]
LANES = ['left end', 'left tackle', 'left guard', 'middle', 'right guard', 'right tackle', 'right end']
def lanes(plays):
    lane = np.where(plays.run_location == 'middle', 'middle', plays.run_location.astype(str) + ' ' + plays.run_gap.astype(str))
    g = plays.groupby(lane).yards_gained.agg(['size', 'mean'])
    return [[int(g['size'].get(k, 0)), round(float(g['mean'].get(k, 0)), 1)] for k in LANES]

adv, of = {}, {}
for pos, made in MADE.items():
    here = set(w[w.position == pos].index); of[pos] = {}
    for key, (t, least) in made.items():
        pool = t[t.index.isin(here) & (t.n >= least)]
        of[pos][key] = [len(pool), round(float(np.average(pool.v, weights=pool.n)), 2)]
        for slug, p in PLAYERS.items():
            i = ids.get((p['name'], pos)) if p['pos'] == pos else None
            if i not in t.index: continue
            r = t.loc[i]; rank = None
            if r.n >= least: rank = 1 + int((pool.v < r.v).sum() if key in LOW else (pool.v > r.v).sum())
            adv.setdefault(slug, {})[key] = [round(float(r.v), 2), rank, int(r.n)]
missing = [s for s, p in PLAYERS.items() if s not in adv]
maps = {}
for slug, p in PLAYERS.items():
    i = ids.get((p['name'], p['pos']))
    mine = throws[throws.passer_player_id == i] if p['pos'] == 'QB' else runs[runs.id == i] if p['pos'] == 'RB' else targets[targets.id == i]
    maps[slug] = lanes(mine) if p['pos'] == 'RB' else field(mine)
at = lambda pos: targets[targets.id.isin(w[w.position == pos].index)]
norm = dict(QB=field(throws), WR=field(at('WR')), TE=field(at('TE')), RB=lanes(runs[runs.id.isin(w[w.position == 'RB'].index)]))

js = f'/* Made by tools/advanced.py. Real {year} numbers through Week {INFO["week"] - 1}.\n   Play values: nflverse (CC BY 4.0). Charting: FTN Data via nflverse. This file is shared under CC BY-SA 4.0. */\n'
js += f'const ADV_OF = {json.dumps(of)};\nconst ADV_NORM = {json.dumps(norm)};\nconst ADV = {{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(dict(v, map=maps[k]))}' for k, v in adv.items()) + '\n};\n'
open('js/advanced.js', 'w').write(js)
print(len(adv), 'players, missing', missing, len(js), 'bytes'); print(json.dumps(of))
