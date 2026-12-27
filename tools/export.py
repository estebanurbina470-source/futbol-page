"""Write js/stats.js for the Week 16, 2025 replay: python3 tools/export.py <folder with the nflverse files>"""
import json
import sys
import pandas as pd
import stats

WEEK = 16
slug = lambda n: ''.join(c for c in n.lower().replace(' ', '-') if c.isalnum() or c == '-')
MINE = ['ashton-jeanty', 'courtland-sutton', 'trey-mcbride', 'joe-burrow', 'james-cook', 'ceedee-lamb', 'ladd-mcconkey', 'jakobi-meyers', 'kenny-gainwell', 'jared-goff']
RIVALS = ['justin-herbert', 'chase-brown', 'george-pickens', 'harold-fannin-jr']
LIVE = ['2025_16_CIN_MIA', '2025_16_LAC_DAL', '2025_16_BUF_CLE']
folder = sys.argv[1]
s, b = stats.load(folder)
d = stats.before(s, WEEK)
allow = s[s.week < WEEK].groupby(['opponent_team', 'position', 'week']).ppr.sum().reset_index().sort_values('week')
part = pd.read_csv(f'{folder}/pbp_participation_2025.csv', low_memory=False, usecols=['nflverse_game_id', 'offense_players', 'offense_numbers'])
last = lambda n: ' '.join(w for w in n.split()[1:] if w not in ('Jr.', 'Sr.', 'II', 'III'))
r2 = lambda v: round(float(v), 2)

pools = {p: {k: ([r2(v) for v in g[k]] if k != 'matchup' else [r2(v) for v in d.attrs['allow'].query('position == @p').v]) for k in stats.KEYS} for p, g in d.groupby('pos')}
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
    x = part[part.nflverse_game_id.isin(games) & part.offense_players.fillna('').str.contains(r.player_id)].iloc[-1]
    p['num'] = int(x.offense_numbers.split(';')[x.offense_players.split(';').index(r.player_id)])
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
    a = allow[(allow.opponent_team == r.opp) & (allow.position == r.pos)].tail(6)
    p['matchup'] = [r2(v) for v in a.ppr]
    wk = s[(s.week == WEEK) & (s.player_id == r.player_id)]
    p.update(game=next(g for g in b[b.week == WEEK].game_id.unique() if r.team in g.split('_')[2:]), actual=r2(wk.iloc[0].ppr) if len(wk) else None)
    players[r.player_id] = p

slugs = {k: slug(v['name']) for k, v in players.items()}
ids = {k: v for k, v in slugs.items() if v in MINE + RIVALS}
assert len(ids) == len(MINE + RIVALS)
allowed = {p: {t.opponent_team: r2(t.v) for t in g.itertuples()} for p, g in d.attrs['allow'].groupby('position')}


def gains(q):
    """What each followed player gains on one play."""
    out = {}
    def add(pid, **k):
        if pid in ids: out.setdefault(ids[pid], {}).update({a: int(v) for a, v in k.items() if v})
    if q.two_point_attempt == 1 or q.play_type not in ('pass', 'run', 'qb_kneel'): return {}
    if q.pass_attempt == 1 and q.sack != 1:
        add(q.passer_player_id, passYd=q.passing_yards if q.complete_pass == 1 else 0, passTd=q.pass_touchdown, int=q.interception)
        if q.complete_pass == 1: add(q.receiver_player_id, rec=1, recYd=q.receiving_yards, td=q.pass_touchdown)
    if q.play_type in ('run', 'qb_kneel'): add(q.rusher_player_id, rushYd=q.rushing_yards, td=q.rush_touchdown)
    if q.fumble_lost == 1: add(q.fumbled_1_player_id, fum=1)
    return {k: v for k, v in out.items() if v}


names = b[['receiver_player_id', 'receiver_player_name']].dropna().drop_duplicates('receiver_player_id').set_index('receiver_player_id').receiver_player_name
short = lambda n: str(n).split('.', 1)[-1]
yd = lambda n: 'no gain' if n == 0 else f'{abs(int(n))} yard' + ('' if abs(n) == 1 else 's')


def words(q):
    n = q.yards_gained
    if q.play_type == 'field_goal': return f'{short(q.kicker_player_name)} makes a {int(q.kick_distance)}-yard field goal'
    if q.interception == 1: t = f'{short(q.passer_player_name)} is intercepted by {short(q.interception_player_name)}'
    elif q.play_type == 'pass': t = f'{short(q.passer_player_name)} throws to {short(q.receiver_player_name)} for {yd(n)}'
    else: t = f'{short(q.rusher_player_name)} runs for {yd(n)}'
    if n < 0 and q.interception != 1: t = t.replace(' for ', ' and loses ')
    return t + (' and a touchdown' if q.touchdown == 1 and q.interception != 1 else '') + (', but loses the ball' if q.fumble_lost == 1 else '')


SC = dict(passYd=.04, passTd=4, int=-2, rushYd=.1, rec=1, recYd=.1, td=6, fum=-2)
lines, plays, games, full = {}, [], {}, {}
for gid in LIVE:
    x = b[b.game_id == gid].sort_values('order_sequence').reset_index(drop=True)
    half = x[x.qtr <= 2]
    away, home = x.away_team[0], x.home_team[0]
    for q in x.itertuples():
        for k, l in gains(q).items():
            for a, v in l.items():
                full.setdefault(k, {})[a] = full.get(k, {}).get(a, 0) + v
                if q.qtr <= 2: lines.setdefault(k, {})[a] = lines.get(k, {}).get(a, 0) + v
    games[gid] = dict(away=away, home=home, live=True, score=[int(half.total_away_score.iloc[-1]), int(half.total_home_score.iloc[-1])], clock='Halftime', ball=home, spot=50)
    third = x[x.qtr == 3]
    for i, q in third.iterrows():
        g, made = gains(q), q.play_type == 'field_goal' and q.field_goal_result == 'made'
        if not (g or made or (q.touchdown == 1 and q.play_type in ('pass', 'run'))): continue
        after = x[(x.index > i)]
        kick = after[after.play_type.isin(['extra_point']) | (after.two_point_attempt == 1)].head(1) if q.touchdown == 1 else after.head(0)
        end = kick.iloc[0] if len(kick) else q
        y = q.yardline_100 - (0 if made else q.yards_gained)
        plays.append(dict(g=gid, at=q.quarter_seconds_remaining, left=q.quarter_seconds_remaining, clock=f'Q3 {q.time.lstrip("0") if not q.time.startswith("00") else q.time[1:]}', ball=q.posteam, spot=int(100 - y if q.posteam == away else y), text=words(q), score=[int(end.total_away_score), int(end.total_home_score)], add=g))
plays.sort(key=lambda p: -p.pop('at'))
# The play lines must add up to the official weekly points.
for pid, k in ids.items():
    wk = s[(s.week == WEEK) & (s.player_id == pid)].iloc[0]
    if wk.game_id in LIVE:
        got = sum(SC[a] * v for a, v in full.get(k, {}).items())
        print(k, 'from plays', round(got, 2), 'official', round(wk.ppr, 2))
        assert abs(got - wk.ppr) < .01, k
# Every other game that week. The replay stands at the third quarter of the early Sunday games.
week = b[b.week == WEEK].sort_values('order_sequence')
state = lambda x: dict(score=[int(x.total_away_score.iloc[-1]), int(x.total_home_score.iloc[-1])])
early = []
for gid, x in sorted(week.groupby('game_id'), key=lambda g: pd.to_datetime(g[1].start_time.iloc[0], format='%m/%d/%y, %H:%M:%S')):
    if gid in games: continue
    f, when = x.iloc[0], pd.to_datetime(x.start_time.iloc[0], format='%m/%d/%y, %H:%M:%S')
    g = dict(away=f.away_team, home=f.home_team)
    if when.day == 21 and when.hour == 13:
        g.update(early=True, clock='Halftime', **state(x[x.qtr <= 2])); early.append(gid)
    elif when.day < 21:
        g.update(final=True, clock='Final/OT' if x.qtr.max() > 4 else 'Final', day=when.strftime('%a'), score=[int(f.away_score), int(f.home_score)])
    else:
        g.update(time=f"{when.hour - 12}:{when.minute // 5 * 5:02d} PM ET", **({} if when.day == 21 else {'day': when.strftime('%a')}))
    games[gid] = g
for p in plays:
    now = p.pop('left')
    p['also'] = []
    for gid in early:
        x = week[(week.game_id == gid) & ((week.qtr < 3) | ((week.qtr == 3) & (week.quarter_seconds_remaining >= now)))]
        l = x.iloc[-1]
        p['also'].append([gid, *state(x)['score'], f"Q3 {int(l.quarter_seconds_remaining) // 60}:{int(l.quarter_seconds_remaining) % 60:02d}" if l.qtr == 3 else 'Halftime'])
out = dict(POOLS=pools, ALLOWED=allowed, PLAYERS={slugs[k]: v for k, v in players.items()}, MINE=MINE, RIVALS=RIVALS, GAMES=games, LINES={v: lines.get(v, {}) for k, v in ids.items() if players[k]['game'] in LIVE}, PLAYS=plays)
js = '/* Made by tools/export.py. Real 2025 season stats as they stood before Week 16, and real third-quarter plays.\n   Data: nflverse (CC BY 4.0). Snap counts: FTN Data via nflverse (CC BY-SA 4.0). */\n'
for k, v in out.items():
    if k in ('PLAYERS', 'PLAYS', 'GAMES'):
        it = v.items() if isinstance(v, dict) else enumerate(v)
        body = ',\n'.join('  ' + (json.dumps(a) + ': ' if isinstance(v, dict) else '') + json.dumps(c) for a, c in it)
        js += f"const {k} = {'{' if isinstance(v, dict) else '['}\n{body}\n{'}' if isinstance(v, dict) else ']'};\n"
    else: js += f'const {k} = {json.dumps(v)};\n'
open('js/stats.js', 'w').write(js)
print(len(plays), 'plays;', len(js), 'bytes'); print({k: v['score'] for k, v in games.items() if 'score' in v}, lines)

