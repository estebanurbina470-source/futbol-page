"""Write js/stats.js for the week being played: python3 tools/export.py <folder from tools/fetch.sh> <year>"""
import json
import sys
from datetime import datetime
from zoneinfo import ZoneInfo
import pandas as pd
import check
import stats

folder, year = sys.argv[1], int(sys.argv[2])
slug = lambda n: ''.join(c for c in n.lower().replace(' ', '-') if c.isalnum() or c == '-')
last = lambda n: ' '.join(w for w in n.split()[1:] if w not in ('Jr.', 'Sr.', 'II', 'III'))
r2 = lambda v: round(float(v), 2)

fixtures = pd.read_csv(f'{folder}/games.csv', low_memory=False)
fixtures = fixtures[(fixtures.season == year) & (fixtures.game_type == 'REG')]
WEEK = int(fixtures[fixtures.home_score.isna()].week.min())  # the first week with a game still to play
s, b, slate = stats.load(folder, year)
# Snap counts come out a day or so after the box scores, so this week's points are read from the box scores.
box = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', low_memory=False)
box = box[box.week == WEEK].set_index('player_id').fantasy_points_ppr
counted = set(pd.read_csv(f'{folder}/snap_counts_{year}.csv.gz').game_id)
assert s.week.max() >= WEEK - 1, 'the stats files are behind the schedule'
roster = pd.read_csv(f'{folder}/roster_weekly_{year}.csv', low_memory=False)
roster = roster[roster.week == min(WEEK, roster.week.max())].drop_duplicates('gsis_id').set_index('gsis_id')
injury = pd.read_csv(f'{folder}/injuries_{year}.csv')
injury = injury[injury.week == WEEK].drop_duplicates('gsis_id').set_index('gsis_id').report_status.dropna()
d = stats.before(s, WEEK, slate, roster.team.to_dict())

outlook = [r2(v) for v in slate[slate.week == WEEK].outlook]
pools = {p: {k: ([r2(v) for v in g[k]] if k != 'outlook' else outlook) for k in stats.KEYS} for p, g in d.groupby('pos')}
throws = b[b.play_type.isin(['pass', 'run']) & (b.pass_attempt == 1) & (b.sack != 1) & (b.two_point_attempt != 1)]
runs = b[(b.play_type == 'run') & (b.qb_kneel != 1) & (b.two_point_attempt != 1)]
side = lambda v: {'left': 0, 'middle': 1, 'right': 2}.get(v, 1)

players = {}
for r in d.sort_values(['pos', 'end'], ascending=[True, False]).itertuples():
    name = r.name
    six, four, games = r.six, r.six.tail(4), set(r.six.game_id)
    p = dict(name=name, pos=r.pos, team=r.team, eff=r2(r.eff), form=[r2(v) for v in six.ppr], log=[
        [int(g.week), ('at ' if g.game_id.endswith('_' + g.opponent_team) else 'vs ') + g.opponent_team, *([int(g.completions), int(g.attempts), int(g.passing_yards), int(g.passing_tds), int(g.passing_interceptions), int(g.rushing_yards), int(g.rushing_tds)] if r.pos == 'QB'
         else [round(100 * g.snaps / g.team_plays), int(g.carries), int(g.rushing_yards), int(g.targets), int(g.receptions), int(g.receiving_yards), int(g.rushing_tds + g.receiving_tds)]), r2(g.ppr)] for g in r.h.itertuples()])
    p['num'] = int(roster.jersey_number.get(r.player_id, r.h.jersey_number.iloc[-1] if 'jersey_number' in r.h else 0))
    if r.pos == 'QB':
        p.update(snaps=[int(v) for v in six.dropbacks], share=r2(r.share))
        z = throws[throws.game_id.isin(games) & (throws.passer_player_id == r.player_id) & (throws.yardline_100 <= 20)]
        red = [[int(q.yardline_100), side(q.pass_location), int(q.pass_touchdown)] for q in z.itertuples()]
    else:
        p['snaps'] = [int(four.snaps.sum()), int(four.team_plays.sum())]
        col = 'touch' if r.pos == 'RB' else 'targets'
        t = s[s.week < WEEK].merge(six[['game_id', 'team']], on=['game_id', 'team'])
        if r.pos == 'RB': t = t[t.position == 'RB']
        c = t.groupby(['player_id', 'player_display_name'])[col].sum().sort_values(ascending=False).reset_index()
        rest = c[c.player_id != r.player_id]
        p['share'] = [int(six[col].sum())] + [[last(q.player_display_name), int(getattr(q, col))] for q in rest.head(3).itertuples() if getattr(q, col) > 0] + ([['Others', int(rest[col][3:].sum())]] if rest[col][3:].sum() else [])
        lim = 10 if r.pos == 'RB' else 20
        z = throws[throws.game_id.isin(games) & (throws.receiver_player_id == r.player_id) & (throws.yardline_100 <= lim)]
        red = [[int(q.yardline_100), side(q.pass_location), int(q.pass_touchdown if r.pos == 'RB' else q.complete_pass)] for q in z.itertuples()]
        if r.pos == 'RB':
            z = runs[runs.game_id.isin(games) & (runs.rusher_player_id == r.player_id) & (runs.yardline_100 <= lim)]
            red += [[int(q.yardline_100), side(q.run_location), int(q.rush_touchdown)] for q in z.itertuples()]
    assert len(red) == r.red, (name, len(red), r.red)
    p['red'] = red
    p['outlook'] = r2(r.outlook)
    p['game'] = slate[(slate.week == WEEK) & (slate.team == r.team)].game_id.iloc[0]
    if r.player_id in box.index: p['actual'] = r2(box[r.player_id])
    # Why he won't play, or a warning that he might not.
    status, report = roster.status.get(r.player_id), injury.get(r.player_id)
    done = fixtures.set_index('game_id').home_score.notna()[p['game']]
    if done: p['out'] = '' if 'actual' in p else 'Did not play' if p['game'] in counted else 'No stats this week'
    else: p['out'] = {'RES': 'Injured reserve', 'ACT': ''}.get(status, 'Not on the active roster') or ('Out' if report == 'Out' else '')
    if not p['out']: del p['out']
    if not done and 'out' not in p and report in ('Questionable', 'Doubtful'): p['injury'] = report
    players[r.player_id] = p

allowed = {p: {t.opponent_team: r2(t.v) for t in g.itertuples()} for p, g in d.attrs['allow'].groupby('position')}
games = {}
for g in fixtures[fixtures.week == WEEK].sort_values(['gameday', 'gametime']).itertuples():
    when = datetime.fromisoformat(f'{g.gameday}T{g.gametime}').replace(tzinfo=ZoneInfo('America/New_York'))
    x = dict(away=g.away_team, home=g.home_team, day=when.strftime('%a'), time=when.strftime('%-I:%M %p ET'), kick=when.astimezone(ZoneInfo('UTC')).strftime('%Y-%m-%dT%H:%MZ'))
    if pd.notna(g.home_score): x.update(score=[int(g.away_score), int(g.home_score)], final='Final/OT' if g.overtime == 1 else 'Final')
    games[g.game_id] = x
done = fixtures[(fixtures.week <= WEEK) & fixtures.home_score.notna()].gameday.max()
# How the score has done this season, over the weeks that are complete.
o = check.results(s, slate, WEEK - 1)
t, m = 100 * check.pairs(o).mean(), o.groupby(['pos', 'call']).actual.mean()
info = dict(week=WEEK, season=year, scores=datetime.fromisoformat(done).strftime('%a, %b %-d'), right=round(t.score), plain=round(t.six_games), calls={p: [round(m[p, 'Start'], 1), round(m[p, 'Sit'], 1)] for p in stats.POOL})
out = dict(INFO=info, POOLS=pools, ALLOWED=allowed, PLAYERS={slug(v['name']): v for v in players.values()}, GAMES=games)
assert len(out['PLAYERS']) == len(players), 'two players share a name'
js = f'/* Made by tools/export.py. Real {year} season stats as they stood before Week {WEEK}, and that week\'s final scores so far.\n   Data: nflverse (CC BY 4.0). Snap counts: Pro Football Reference via nflverse. */\n'
for k, v in out.items():
    if k in ('PLAYERS', 'GAMES'): js += f'const {k} = {{\n' + ',\n'.join(f'  {json.dumps(a)}: {json.dumps(c)}' for a, c in v.items()) + '\n};\n'
    else: js += f'const {k} = {json.dumps(v)};\n'
open('js/stats.js', 'w').write(js)
print(info, len(players), 'players', sum('out' in p for p in players.values()), 'out', len(js), 'bytes')
