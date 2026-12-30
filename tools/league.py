"""Write js/league.js, the league side of the site: python3 tools/league.py <folder from tools/fetch.sh> <year>

Every game, the standings with playoff seeds, team stats, league leaders and the week's biggest plays.
Run it after tools/export.py, which decides who has a player page.
"""
import json
import re
import sys
from datetime import datetime
from zoneinfo import ZoneInfo
import numpy as np
import pandas as pd
import coaches
import lines as line_up
import schedule
import story

folder, year = sys.argv[1], int(sys.argv[2])
CLUBS = {
    'AFC East': {'BUF': 'Bills', 'MIA': 'Dolphins', 'NE': 'Patriots', 'NYJ': 'Jets'},
    'AFC North': {'BAL': 'Ravens', 'CIN': 'Bengals', 'CLE': 'Browns', 'PIT': 'Steelers'},
    'AFC South': {'HOU': 'Texans', 'IND': 'Colts', 'JAX': 'Jaguars', 'TEN': 'Titans'},
    'AFC West': {'DEN': 'Broncos', 'KC': 'Chiefs', 'LAC': 'Chargers', 'LV': 'Raiders'},
    'NFC East': {'DAL': 'Cowboys', 'NYG': 'Giants', 'PHI': 'Eagles', 'WAS': 'Commanders'},
    'NFC North': {'CHI': 'Bears', 'DET': 'Lions', 'GB': 'Packers', 'MIN': 'Vikings'},
    'NFC South': {'ATL': 'Falcons', 'CAR': 'Panthers', 'NO': 'Saints', 'TB': 'Buccaneers'},
    'NFC West': {'ARI': 'Cardinals', 'LA': 'Rams', 'SEA': 'Seahawks', 'SF': '49ers'}}
DIV = {t: d for d, c in CLUBS.items() for t in c}
slug = lambda n: ''.join(c for c in n.lower().replace(' ', '-') if c.isalnum() or c == '-')
pages = {k: json.loads(v) for k, v in re.findall(r'^  "([^"]+)": (\{"name".*?\}),?$', open('js/stats.js').read(), re.M)}

g = schedule.fixtures(folder, year, playoffs=True)
g = g[g.home_team.isin(DIV) & g.away_team.isin(DIV)]  # a round can be listed before its teams are known
ended = g[g.home_score.notna()]  # with the playoffs
played = g[g.home_raw.notna()].assign(home_score=lambda v: v.home_raw, away_score=lambda v: v.away_raw)  # also the games whose plays are not in yet
done = ended[ended.week <= schedule.REGULAR]  # standings, team stats and season totals count the regular season only
WEEK = schedule.current(g, folder, year)
SHOW = max(w for w in ended.week.unique() if (ended.week == w).sum() >= min(4, (g.week == w).sum()))  # the front page tells the story of the newest week with a few results

# ---------- Standings. One row per team and finished game: opponent, points for and against, at home or not.
rows = [r for x in played[played.week <= schedule.REGULAR].itertuples() for r in (
    (x.home_team, x.away_team, int(x.home_score), int(x.away_score), 1), (x.away_team, x.home_team, int(x.away_score), int(x.home_score), 0))]
PLAYED = {t: [r[1:] for r in rows if r[0] == t] for t in DIV}
pts = lambda f, a: 1 if f > a else .5 if f == a else 0


def pct(t, keep=lambda o: True):
    v = [pts(f, a) for o, f, a, _ in PLAYED[t] if keep(o)]
    return sum(v) / len(v) if v else 0


def wlt(t, keep=lambda o, h: True):
    v = [pts(f, a) for o, f, a, h in PLAYED[t] if keep(o, h)]
    return [v.count(1), v.count(0), v.count(.5)]


conf = lambda t: DIV[t][:3]


def strength(t, won):
    """Combined record of the opponents a team beat (won) or played."""
    w = n = 0
    for o, f, a, _ in PLAYED[t]:
        if won and f <= a: continue
        x = wlt(o)
        w += x[0] + x[2] / 2; n += sum(x)
    return w / n if n else 0


def ranks(t):
    """Combined rank among the conference in points scored and allowed; lower is better."""
    pf = {u: sum(r[1] for r in PLAYED[u]) for u in DIV if conf(u) == conf(t)}
    pa = {u: sum(r[2] for r in PLAYED[u]) for u in pf}
    return -(sum(v > pf[t] for v in pf.values()) + sum(v < pa[t] for v in pa.values()))


def best(tied, wild):
    """The top team of a group with the same record, by the NFL's tiebreakers in order.

    Net points in common games and later steps are not needed often enough to be here. If nothing separates
    the teams, the last resort is points scored minus allowed.
    """
    if len(tied) == 1: return tied[0]
    if wild:  # only the best team of each division takes part
        kept = [best([t for t in tied if DIV[t] == d], False) for d in dict.fromkeys(DIV[t] for t in tied)]
        if len(kept) < len(tied): return best(kept, True)
    s = set(tied)
    met = {t: {o for o, *_ in PLAYED[t] if o in s} for t in tied}
    share = set.intersection(*({o for o, *_ in PLAYED[t]} for t in tied))
    common = lambda t: pct(t, lambda o: o in share)
    if not wild: head = lambda t: pct(t, lambda o: o in s)
    elif len(tied) == 2: head = lambda t: pct(t, lambda o: o in s)
    else:  # with three or more, only a sweep of all the others counts, either way
        head = lambda t: 0 if met[t] != s - {t} else {1: 1, 0: -1}.get(pct(t, lambda o: o in s), 0)
    enough = not wild or min(sum(o in share for o, *_ in PLAYED[t]) for t in tied) >= 4
    inside = lambda t: pct(t, lambda o: conf(o) == conf(t))
    steps = [head] + ([lambda t: pct(t, lambda o: DIV[o] == DIV[t]), common, inside] if not wild else [inside] + ([common] if enough else []))
    steps += [lambda t: strength(t, True), lambda t: strength(t, False), ranks, lambda t: sum(f - a for _, f, a, _ in PLAYED[t])]
    for f in steps:
        v = {t: round(f(t), 9) for t in tied}
        top = [t for t in tied if v[t] == max(v.values())]
        if len(top) < len(tied): return best(top, wild)
    return sorted(tied)[0]


def order(teams, wild):
    left, out = list(teams), []
    while left:
        m = max(pct(t) for t in left)
        out.append(best([t for t in left if pct(t) == m], wild)); left.remove(out[-1])
    return out


divs = {d: order(c, False) for d, c in CLUBS.items()}
seeds = {}
for c in ('AFC', 'NFC'):
    first = [v[0] for d, v in divs.items() if d[:3] == c]
    seeds[c] = order(first, True) + order([t for t in DIV if conf(t) == c and t not in first], True)


def streak(t):
    v = [pts(f, a) for _, f, a, _ in PLAYED[t]]
    n = next((i for i, x in enumerate(reversed(v)) if x != v[-1]), len(v))
    return {1: 'W', 0: 'L', .5: 'T'}[v[-1]] + str(n)



# ---------- How strong each team is, in points against an average one, for the playoff simulator.
# Each game says how much better one side was: 70% the betting line at kickoff, 30% the result, and a game four weeks
# old counts half. These settings predicted the rest of the 2009 to 2021 seasons best. js/sim.js uses the same 1.8 points for home.
sides = list(DIV)
X = np.array([[(x.home_team == t) - (x.away_team == t) for t in sides] for x in ended.itertuples()], float)
margin = ended.home_score - ended.away_score
gap = (.7 * ended.spread_line.fillna(margin) + .3 * margin.clip(-28, 28) - 1.8 * (ended.location != 'Neutral')).to_numpy(float)
fade = .5 ** ((ended.week.max() - ended.week.to_numpy(float)) / 4)
POWER = dict(zip(sides, np.linalg.solve((X.T * fade) @ X + .3 * np.eye(32), (X.T * fade) @ gap).round(2).tolist()))

# ---------- Team stats from the play-by-play
b = pd.read_csv(f'{folder}/play_by_play_{year}.csv.gz', low_memory=False)
every = b[b.game_id.isin(ended.game_id)]
b = b[b.game_id.isin(done.game_id)]
p = b[b.play_type.isin(['pass', 'run']) & (b.two_point_attempt != 1)]
off, dfn = p.groupby('posteam'), p.groupby('defteam')
third = off.third_down_converted.sum() / (off.third_down_converted.sum() + off.third_down_failed.sum()) * 100
near = b[b.drive_inside20 == 1].drop_duplicates(['game_id', 'posteam', 'fixed_drive'])
red = near.groupby('posteam').fixed_drive_result.agg(lambda v: 100 * (v == 'Touchdown').mean())
# Turnovers: interceptions and lost fumbles. On a few plays the first fumble was not the lost one, or it went out of the end zone.
gone = [(x.posteam, x.defteam) for x in b[b.interception == 1].itertuples()]
for x in b[b.fumble_lost == 1].itertuples():
    by = x.fumbled_1_team
    gone.append((by, x.defteam if by == x.posteam else x.posteam))
net = {t: sum(to == t for _, to in gone) - sum(by == t for by, _ in gone) for t in DIV}
n = {t: len(v) for t, v in PLAYED.items()}
per = lambda t, i: sum(r[i] for r in PLAYED[t]) / n[t]
teams = {}
for d, c in CLUBS.items():
    for t, name in c.items():
        teams[t] = dict(name=name, div=d, rec=wlt(t), home=wlt(t, lambda o, h: h == 1), away=wlt(t, lambda o, h: h == 0), indiv=wlt(t, lambda o, h: DIV[o] == d), inconf=wlt(t, lambda o, h: conf(o) == conf(t)),
                        pf=sum(r[1] for r in PLAYED[t]), pa=sum(r[2] for r in PLAYED[t]), run=streak(t),
                        stats=[round(float(v), 2) for v in (per(t, 1), per(t, 2), off.yards_gained.mean()[t], dfn.yards_gained.mean()[t], third[t], red[t], net[t], dfn.sack.sum()[t])])

# ---------- League leaders and the week's best games
s = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', low_memory=False)
box = s[s.game_id.isin(ended.game_id)].sort_values('week')
s = box[box.game_id.isin(done.game_id)]
who = box.groupby('player_id').agg(name=('player_display_name', 'last'), pos=('position', 'last'), team=('team', 'last'))
num = lambda v: int(v) if float(v).is_integer() else round(float(v), 1)
tag = lambda n, pos: slug(n) if pages.get(slug(n), {}).get('pos') == pos else ''  # two players can share a name
roster = pd.read_csv(f'{folder}/roster_weekly_{year}.csv', usecols=['week', 'gsis_id', 'jersey_number'], low_memory=False)
shirt = roster.dropna().sort_values('week').drop_duplicates('gsis_id', keep='last').set_index('gsis_id').jersey_number  # for the drawn jersey
BOARDS = dict(passing_yards='Passing yards', passing_tds='Passing touchdowns', rushing_yards='Rushing yards', rushing_tds='Rushing touchdowns', receiving_yards='Receiving yards',
              receptions='Catches', receiving_tds='Receiving touchdowns', def_sacks='Sacks', def_interceptions='Interceptions caught', fg_made='Field goals made')
leaders = []
for k, title in BOARDS.items():
    v = s.groupby('player_id')[k].sum().sort_values(ascending=False, kind='stable').head(10)
    leaders.append([title, [[who.name[i], who.pos[i], who.team[i], num(x), tag(who.name[i], who.pos[i]), num(shirt.get(i, 0))] for i, x in v.items()]])

# The sortable tables on the stats page: raw counts, and the page works out the averages. Each holds the players who lead in any of its columns.
tot = s.assign(gp=1, tackles=s.def_tackles_solo + s.def_tackle_assists, fg50=s['fg_made_50_59'] + s['fg_made_60_']).groupby('player_id')
TABLES = dict(passing=(40, 'passing_yards completions attempts passing_tds passing_interceptions sacks_suffered passing_first_downs passing_20'),
              rushing=(50, 'rushing_yards carries rushing_tds rushing_first_downs rushing_20 rushing_fumbles_lost'),
              receiving=(50, 'receiving_yards receptions targets receiving_tds receiving_first_downs receiving_20 receiving_yards_after_catch'),
              defense=(40, 'tackles def_sacks def_tackles_for_loss def_qb_hits def_interceptions def_pass_defended def_fumbles_forced'),
              kicking=(40, 'fg_made fg_att fg50 pat_made pat_att fg_long'))
tables = {}
for name, (size, columns) in TABLES.items():
    columns = columns.split(); v = tot[[c for c in columns if c != 'fg_long'] + ['gp']].sum()
    if 'fg_long' in columns: v['fg_long'] = tot.fg_long.max().fillna(0)
    v = v[v[columns].abs().sum(axis=1) > 0].sort_values(columns[0], ascending=False, kind='stable')
    keep = set(v.index[:size])
    if name != 'passing': keep |= {i for c in columns if c not in ('rushing_fumbles_lost', 'fg_long', 'pat_att') for i in v[v[c] > 0].nlargest(15, c).index}
    tables[name] = [[who.name[i], who.pos[i], who.team[i], tag(who.name[i], who.pos[i]), int(r.gp), *[num(r[c]) for c in columns]] for i, r in v.iterrows() if i in keep]

# Each team's own leaders. Only what a player did for that team counts, so someone who changed teams is not credited with all of it.
own = s.assign(tackles=s.def_tackles_solo + s.def_tackle_assists).groupby(['team', 'player_id'])
top = {t: [] for t in DIV}
for columns in ('passing_yards passing_tds passing_interceptions', 'rushing_yards rushing_tds', 'receiving_yards receptions receiving_tds', 'tackles', 'def_sacks', 'def_interceptions'):
    columns = columns.split(); v = own[columns].sum()
    for t in DIV:
        x = v.loc[t].sort_values(columns[0], ascending=False, kind='stable'); i = x.index[0]
        top[t].append([who.name[i], tag(who.name[i], who.pos[i]), *[num(k) for k in x.iloc[0]]] if x.iloc[0, 0] > 0 else None)

plural = lambda n, x: (('an ' if x[0] in 'aeiou' else 'a ') if n == 1 else f'{num(n)} ') + x + ('' if n == 1 else 'es' if x == 'pass' else 's')


def line(r):
    """One sentence on a player's game."""
    run = f'ran for {num(r.rushing_yards)} yards' + (f' and {plural(r.rushing_tds, "touchdown")}' if r.rushing_tds else '')
    if r.position == 'QB':
        t = f'threw for {num(r.passing_yards)} yards' + (f' and {plural(r.passing_tds, "touchdown")}' if r.passing_tds else '')
        return t + (f', and {run}' if r.rushing_yards >= 40 or r.rushing_tds else '')
    if r.position_group in ('DL', 'LB', 'DB', 'DE'):
        v = [plural(x, k) for x, k in ((r.def_sacks, 'sack'), (r.def_interceptions, 'interception')) if x]
        return 'had ' + ' and '.join(v)
    got = f'caught {plural(r.receptions, "pass")} for {num(r.receiving_yards)} yards' + (f' and {plural(r.receiving_tds, "touchdown")}' if r.receiving_tds else '')
    if r.rushing_yards > r.receiving_yards: return run + (f', and {got}' if r.receptions >= 4 else '')
    return got


stars = {}
final = ended.set_index('game_id')
for gid, v in box[box.position.isin(['QB', 'RB', 'WR', 'TE'])].groupby('game_id'):
    x = final.loc[gid]
    win = x.home_team if x.home_score >= x.away_score else x.away_team
    m = v[v.team == win].nlargest(1, 'fantasy_points_ppr')
    stars[gid] = [[r.player_display_name, r.position, r.team, tag(r.player_display_name, r.position), line(r), num(shirt.get(r.player_id, 0))] for r in m.itertuples()]

# ---------- Season lines for everyone with a player page, each number ranked at the position
tot = s.groupby('player_id').sum(numeric_only=True)
tot['games'] = s.groupby('player_id').game_id.nunique()
tot['pos'] = who.pos
team_games = max(n.values())
lines = {}
latest = {t: int(ended[(ended.home_team == t) | (ended.away_team == t)].week.max()) for t in DIV}
recent = min(WEEK, schedule.REGULAR) - 1  # the game log in stats.js stops before this week's games
for pos, cols in line_up.ranked(line_up.skill(tot, team_games), tot.pos).items():
    for i in tot.index[tot.pos == pos]:
        k = tag(who.name[i], pos)
        if not k: continue
        x = box[(box.player_id == i) & (box.week >= recent)]
        assert k not in lines, k
        lines[k] = [int(tot.games[i]), [line_up.cell(i, *c) for c in cols], []]
        for q in x.itertuples():  # his newest games, playoffs included, in the columns of the game log
            opp = ('at ' if q.game_id.endswith('_' + q.opponent_team) else 'vs ') + q.opponent_team
            got = [q.completions, q.attempts, q.passing_yards, q.passing_tds, q.passing_interceptions, q.rushing_yards, q.rushing_tds] if pos == 'QB' else [None, q.carries, q.rushing_yards, q.targets, q.receptions, q.receiving_yards, q.rushing_tds + q.receiving_tds]
            lines[k][2].append([int(q.week), opp] + [None if v is None else int(v) for v in got])
            if q.week == latest[q.team]: lines[k] += [int(q.week), line(q)]  # a word on his team's last game
assert set(lines) == set(pages), set(pages) ^ set(lines)

# ---------- The plays that moved a team's chance of winning the most, one from each game
full = who.name.to_dict()
q = every[(every.week == SHOW) & every.play_type.isin(['pass', 'run', 'field_goal']) & (every.wpa > 0) & (every.fumble_lost != 1)].nlargest(60, 'wpa').drop_duplicates('game_id')
plays = []
for r in q.head(6).itertuples():
    y, td = int(r.yards_gained), r.touchdown == 1 and r.td_team == r.posteam
    end = ' for a touchdown' if td else ''
    if r.play_type == 'field_goal':
        if r.field_goal_result != 'made': continue
        name, text = r.kicker_player_id, f'{full.get(r.kicker_player_id, r.kicker_player_name)} made a {int(r.kick_distance)}-yard field goal'
    elif r.play_type == 'pass' and r.complete_pass == 1:
        name, text = r.receiver_player_id, f'{full.get(r.passer_player_id, r.passer_player_name)} found {full.get(r.receiver_player_id, r.receiver_player_name)} for {y} yards{" and a touchdown" if td else ""}'
    elif r.play_type == 'run' or pd.notna(r.rusher_player_id):
        name, text = r.rusher_player_id, f'{full.get(r.rusher_player_id, r.rusher_player_name)} ran {y} yards{end}'
    else: continue
    nm = full.get(name, '')
    plays.append([r.posteam, r.defteam, text, 'overtime' if r.qtr > 4 else f'{["first", "second", "third", "fourth"][int(r.qtr) - 1]} quarter, {r.time.lstrip("0") if r.time[:2] != "00" else r.time[1:]} left', round(100 * float(r.wpa)), tag(nm, who.pos.get(name)), round(100 * float(r.wp)),
                  [r.play_type, int(r.yardline_100), int(r.kick_distance) if r.play_type == 'field_goal' else y, int(r.air_yards) if r.play_type == 'pass' and pd.notna(r.air_yards) else None, {'left': 0, 'middle': 1, 'right': 2}.get(r.pass_location if r.play_type == 'pass' else r.run_location, 1)]])  # for the drawing: how, yards from the end zone, yards gained, yards in the air, side

utc = lambda x: datetime.fromisoformat(f'{x.gameday}T{x.gametime}').replace(tzinfo=ZoneInfo('America/New_York')).astimezone(ZoneInfo('UTC')).strftime('%Y-%m-%dT%H:%MZ')
games = [[int(x.week), x.gameday, datetime.fromisoformat(f'{x.gameday}T{x.gametime}').strftime('%-I:%M %p'), utc(x), x.away_team, x.home_team]
         + ([int(x.away_raw), int(x.home_raw), int(x.overtime) if pd.notna(x.overtime) else 0, round(float(x.spread_line), 1)] + ([1] if x.late else []) if pd.notna(x.home_raw) else []) for x in g.itertuples()]  # a 1 at the end: final, but the report and the stats are still to come
flow = {}
for gid, d in every[every.home_wp.notna() & every.play_type.notna()].groupby('game_id'):
    # The home team's chance of winning at the end of every second minute, in percent, then each play of overtime. The last number is how it ended.
    r, reg = ended[ended.game_id == gid].iloc[0], d[d.qtr < 5]
    f = [int(round(100 * float((reg[reg.game_seconds_remaining >= 3600 - 120 * k].home_wp if k else reg.home_wp.head(1)).iloc[-1]))) for k in range(30)]
    flow[gid] = f + [int(round(100 * float(v))) for v in d[d.qtr > 4].home_wp.iloc[::3]] + [100 if r.home_score > r.away_score else 0 if r.home_score < r.away_score else 50]
heads, told = story.write(every, box, ended, g, {t: n for c in CLUBS.values() for t, n in c.items()}, folder, year)
day = lambda v: datetime.fromisoformat(v).strftime('%a, %b %-d')
out = dict(week=WEEK, show=int(SHOW), season=year, through=day(played.gameday.max()), counted=day(ended[ended.gameday < played[played.late].gameday.min()].gameday.max() if played.late.any() else ended.gameday.max()), divs=divs, seeds=seeds, power=POWER, stars=stars, heads=heads, told=told, plays=plays, flow=flow, leaders=leaders, tables=tables, best=top, teams=teams, coaches=coaches.staff(folder, g, done, b), duels=coaches.duels(folder, g), lines=lines)
js = f'/* Made by tools/league.py. The {year} season through {out["through"]}. Data: nflverse (CC BY 4.0). Standings and seeds are our own count, with the NFL tiebreakers. */\nconst LEAGUE = {{\n'
js += ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in out.items() if k != 'lines') + '  "lines": {\n' + ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v)}' for k, v in lines.items()) + '\n  },\n' + '  "games": [\n' + ',\n'.join('    ' + json.dumps(x) for x in games) + '\n  ]\n};\n'
open('js/league.js', 'w').write(js)
print(len(js), 'bytes, week', WEEK, 'through', out['through'])
