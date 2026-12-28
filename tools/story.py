"""The report on every finished game: a headline, a few paragraphs, the scoring and the box score.

tools/league.py calls write(). Headlines go into js/league.js, the rest into js/games/<week>.js, loaded when a game is opened.
Every sentence comes from the play-by-play or the player stats. Nothing here guesses at reasons, quotes or injuries.
"""
import hashlib
import json
import os
import re
import shutil
import zlib
from datetime import datetime
import pandas as pd

WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', '10th', '11th', '12th', '13th', '14th', '15th', '16th', '17th']
ROUND = {19: 'wild card round', 20: 'divisional round', 21: 'conference championship', 22: 'Super Bowl'}
DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
word = lambda n: WORD[int(n)] if n < 10 else str(int(n))
some = lambda n, one, many=None: f'{word(n)} {one if n == 1 else many or one + "s"}'
a_an = lambda n: ('an ' if str(int(n))[0] == '8' or int(n) in (11, 18) else 'a ') + str(int(n))  # an 8-yard run
own = lambda n: n + ("'" if n.endswith('s') else "'s")
has = lambda v: pd.notna(v) and v != 0
clock = lambda t: re.sub(r'^0(?=\d:)', '', t)
left = lambda t: int(t[:2]) * 60 + int(t[3:])


def last(name):
    p = name.split()
    while len(p) > 2 and p[-1] in ('Jr.', 'Sr.', 'II', 'III', 'IV', 'V'): p.pop()
    return ' '.join(p[-2:]) if len(p) > 2 and p[-2] in ('St.', 'Van', 'Von', 'De') else p[-1] if len(p) == 2 else ' '.join(p[1:])


class Score:
    """One scoring play, with the extra point folded in. a and h are the score after it."""

    def __init__(s, r, team, name, a, h):
        s.q, s.time, s.team, s.a, s.h, s.extra = int(r.qtr), r.time, team, a, h, ''
        s.yards, who = int(r.yards_gained) if pd.notna(r.yards_gained) else 0, lambda i, alt: name.get(i) or (alt if isinstance(alt, str) else '')
        s.by, s.passer, back = who(r.td_player_id, r.td_player_name), '', int(r.return_yards) if has(r.return_yards) else 0
        if r.field_goal_result == 'made': s.kind, s.by, s.yards = 'fg', who(r.kicker_player_id, r.kicker_player_name), int(r.kick_distance)
        elif has(r.touchdown):
            if r.play_type == 'pass' and r.complete_pass == 1 and r.td_player_id == r.receiver_player_id: s.kind, s.passer = 'pass', who(r.passer_player_id, r.passer_player_name)
            elif r.play_type == 'run' and r.td_player_id == r.rusher_player_id: s.kind = 'run'
            elif has(r.interception): s.kind, s.yards = 'interception', back
            elif r.play_type in ('kickoff', 'punt') and not has(r.fumble_lost) and not has(r.punt_blocked): s.kind, s.yards = r.play_type, back
            elif has(r.fumble): s.kind = 'fumble'
            else: s.kind = 'other'
        elif has(r.safety): s.kind = 'safety'
        else: s.kind = 'other'

    td = property(lambda s: s.kind not in ('fg', 'safety') and bool(s.by))

    def row(s):
        """For the scoring table."""
        y = f'{s.yards}-yard '
        t = {'fg': f'{s.by}, {y}field goal', 'pass': f'{s.by}, {y}pass from {s.passer}', 'run': f'{s.by}, {y}run', 'interception': f'{s.by}, {y}interception return', 'kickoff': f'{s.by}, {y}kickoff return',
             'punt': f'{s.by}, {y}punt return', 'fumble': f'{s.by}, fumble recovery', 'safety': 'Safety'}.get(s.kind) or (f'{s.by}, touchdown' if s.by else 'Two points')
        return t + s.extra

    def did(s):
        """A clause: Josh Allen hit DJ Moore for a 46-yard touchdown."""
        y, far = a_an(s.yards) + '-yard', f'{s.yards} yards ' if s.yards > 1 else ''
        return {'fg': f'{s.by} kicked {y} field goal', 'pass': f'{s.passer} hit {s.by} for {y} touchdown', 'run': f'{s.by} scored on {y} run', 'interception': f'{s.by} returned an interception {far}for a touchdown',
                'kickoff': f'{s.by} returned a kickoff {far}for a touchdown', 'punt': f'{s.by} returned a punt {far}for a touchdown', 'fumble': f'{s.by} took a fumble in for a touchdown', 'safety': ''}.get(s.kind) or ''

    def noun(s, short=False):
        """A thing: DJ Moore's 46-yard touchdown catch."""
        n, y, td = own(last(s.by) if short else s.by) if s.by else '', f'{s.yards}-yard', 'TD' if short else 'touchdown'
        return {'fg': f'{n} {y} {"FG" if short else "field goal"}', 'pass': f'{n} {y} {td} catch', 'run': f'{n} {y} {td} run', 'interception': f'{n} interception return', 'kickoff': f'{n} {y} kickoff return', 'punt': f'{n} {y} punt return', 'fumble': f'{n} fumble return', 'safety': 'a safety'}.get(s.kind) or ''

    def when(s):
        return 'in overtime' if s.q > 4 else f'with {some(left(s.time), "second")} left' if s.q == 4 and left(s.time) < 60 else f'with {clock(s.time)} left' if s.q == 4 and left(s.time) <= 300 else f'in the {ORDINAL[s.q]} quarter'


def scoring(plays, home, away, name):
    out, a, h = [], 0, 0
    for r in plays.itertuples():
        if pd.isna(r.total_home_score): continue
        x, y = int(r.total_away_score) - a, int(r.total_home_score) - h
        if x <= 0 and y <= 0: continue
        a, h, team = a + x, h + y, away if x > 0 else home
        tried = r.play_type == 'extra_point' or r.two_point_conv_result == 'success' or pd.notna(r.extra_point_result)
        if tried and out: out[-1].a, out[-1].h, out[-1].extra = a, h, out[-1].extra + (', two-point try good' if r.two_point_conv_result == 'success' else ', kick good' if r.play_type == 'extra_point' else '')
        else: out.append(Score(r, team, name, a, h))
    for s in out:
        if s.td and not s.extra: s.extra = ', extra try no good'
    if out and out[-1].q > 4 and out[-1].td: out[-1].extra = out[-1].extra.replace(', extra try no good', '')
    return out


def passing(r, how):
    plus = ([some(r.passing_tds, 'touchdown') if r.passing_tds > 1 else 'a touchdown'] if r.passing_tds else []) + ([some(r.passing_interceptions, 'interception') if r.passing_interceptions > 1 else 'an interception'] if r.passing_interceptions else [])
    done, yards = f'{int(r.completions)} of {int(r.attempts)}', f'{int(r.passing_yards)} yards'
    if how: return f'went {done} for {yards}' + (f' with {" and ".join(plus)}' if plus else '')
    return f'completed {done} passes for {yards}' + (f', with {" and ".join(plus)}' if plus else '')


def rushing(r): return f'ran {int(r.carries)} times for {int(r.rushing_yards)} yards' + (f' and {some(r.rushing_tds, "touchdown") if r.rushing_tds > 1 else "a touchdown"}' if r.rushing_tds else '')
def catching(r): return f'caught {some(r.receptions, "pass", "passes")} for {int(r.receiving_yards)} yards' + (f' and {some(r.receiving_tds, "touchdown") if r.receiving_tds > 1 else "a touchdown"}' if r.receiving_tds else '')


def records(ended):
    """Each team's record and run of results after every game, in the order played. The playoffs do not count."""
    rec, run, out = {}, {}, {}
    for x in ended[ended.week <= 18].sort_values(['gameday', 'gametime'], kind='stable').itertuples():
        d = x.home_score - x.away_score
        for t, k in ((x.home_team, d), (x.away_team, -d)):
            v, k = rec.setdefault(t, [0, 0, 0]), 'W' if k > 0 else 'L' if k < 0 else 'T'
            v['WLT'.index(k)] += 1
            run[t] = (k, run[t][1] + 1) if run.get(t, ('',))[0] == k else (k, 1)
            out[x.game_id, t] = ('-'.join(map(str, v[:3] if v[2] else v[:2])), *run[t], v[0])
    return out


def report(x, plays, box, name, nick, rec, later):
    """Everything about one game. Returns the headline options, best first, and the page."""
    S, aw, ho = scoring(plays, x.home_team, x.away_team, name), x.away_team, x.home_team
    assert not S or (S[-1].a, S[-1].h) == (int(x.away_score), int(x.home_score)), f'{x.game_id}: the scoring plays do not add up'
    home_won = x.home_score >= x.away_score
    w, l = (ho, aw) if home_won else (aw, ho)
    hi, lo = int(max(x.home_score, x.away_score)), int(min(x.home_score, x.away_score))
    W, L, m, day, tie = nick[w], nick[l], hi - lo, DAY[datetime.fromisoformat(x.gameday).weekday()], hi == lo
    us, them = (lambda s: s.h if w == ho else s.a), (lambda s: s.a if w == ho else s.h)
    pick = lambda n, *v: v[zlib.crc32((x.game_id + n).encode()) % len(v)]
    side = {t: box[box.team == t] for t in (aw, ho)}
    # The score that put the winner ahead for good, and what stood before it.
    i = next((k for k in range(len(S)) if all(us(s) > them(s) for s in S[k:])), None) if not tie else None
    go, prev = (S[i], S[i - 1] if i else None) if i is not None else (None, None)
    late = go and prev and (go.q > 4 or go.q == 4 and left(go.time) <= 300)
    down = max([them(s) - us(s) for s in S] + [0])
    worst = next((s for s in S if them(s) - us(s) == down), None)
    half = next(((us(s), them(s)) for s in reversed(S) if s.q <= 2), (0, 0))
    plays_run = plays[plays.play_type.isin(['pass', 'run']) & (plays.two_point_attempt != 1)]
    gone = {t: 0 for t in (aw, ho)}
    for r in plays[(plays.interception == 1) | (plays.fumble_lost == 1)].itertuples():
        if r.interception == 1: gone[r.posteam] += 1
        if r.fumble_lost == 1:
            by = r.fumbled_1_team
            if by in gone: gone[by] += 1
    qb = {t: v.nlargest(1, 'attempts').iloc[0] if len(v) and v.attempts.max() > 0 else None for t, v in side.items()}
    rb = {t: v.nlargest(1, 'rushing_yards').iloc[0] for t, v in side.items()}
    wr = {t: v.nlargest(1, 'receiving_yards').iloc[0] for t, v in side.items()}
    Q, R, C = qb[w], rb[w], wr[w]
    yards = plays_run.groupby('posteam').yards_gained.sum()
    sacks = plays.groupby('defteam').sack.sum()

    # ---- Headline options: strength, angle, text
    H, beat = [], 'rout' if m >= 21 else 'hold off' if m <= 3 else pick('v', 'beat', 'top', 'get past') if m < 14 else pick('v', 'beat', 'handle')
    if tie: H.append((9, 'tie', f'{nick[aw]}, {nick[ho]} settle for {hi}-{lo} tie'))
    if late and go.noun(True):
        when = 'in overtime' if go.q > 4 else 'in final seconds' if left(go.time) <= 15 else f'with {left(go.time)} seconds left' if left(go.time) < 60 else f'with {clock(go.time)} left'
        H.append((8.5 if go.q > 4 else 8 - left(go.time) / 150, 'late', f'{go.noun(True)} {when} {pick("s", "lifts", "sends")} {W} past {L}'))
    if lo == 0:
        top = max((R.rushing_yards, 0), (C.receiving_yards, 1)); top = None if top[0] < 100 else (R, C)[top[1]]
        H.append((8.2, 'shutout', f'{W} blank {L} {hi}-0' + (f' behind {own(last(top.player_display_name))} {int(top.rushing_yards if top is R else top.receiving_yards)} yards' if top is not None else '')))
    if not tie and down >= 10: H.append((6 + down / 7, 'rally', f'{W} erase {down}-point deficit, beat {L} {hi}-{lo}'))
    if not tie and gone[l] >= 4: H.append((5.5 + gone[l] / 2, 'takeaways', f'{W} force {gone[l]} turnovers in {hi}-{lo} win over {L}'))
    if not tie and R.rushing_yards >= 100: H.append((4 + R.rushing_yards / 50, 'run', f'{last(R.player_display_name)} runs for {int(R.rushing_yards)} yards as {W} {beat} {L}'))
    if not tie and C.receiving_yards >= 100: H.append((3.8 + C.receiving_yards / 50, 'catch', f'{last(C.player_display_name)} piles up {int(C.receiving_yards)} yards as {W} {beat} {L}'))
    if not tie and Q is not None and Q.passing_tds >= 3: H.append((4 + Q.passing_tds * .8, 'td', f'{last(Q.player_display_name)} throws {int(Q.passing_tds)} TDs as {W} {beat} {L}'))
    if not tie and Q is not None and Q.passing_yards >= 300: H.append((3 + Q.passing_yards / 100, 'air', f'{last(Q.player_display_name)} passes for {int(Q.passing_yards)} yards as {W} {beat} {L}'))
    two = max((r for r in side[w].itertuples()), key=lambda r: r.rushing_tds + r.receiving_tds, default=None)
    if not tie and two and two.rushing_tds + two.receiving_tds >= 2: H.append((3.4 + two.rushing_tds + two.receiving_tds, 'scores', f'{last(two.player_display_name)} scores {"twice" if two.rushing_tds + two.receiving_tds == 2 else "three times" if two.rushing_tds + two.receiving_tds == 3 else "four times"} as {W} {beat} {L}'))
    fav = x.spread_line if w == aw else -x.spread_line  # points the winner was expected to lose by
    if not tie and fav >= 6: H.append((5 + fav / 4, 'upset', f'{W} stun {L} {hi}-{lo} as {f"{fav:g}"}-point underdogs'))
    if not tie and 0 < lo <= 10: H.append((5.2 - lo / 10, 'defense', f'{W} hold {L} to {lo} points in {hi}-{lo} win' if lo > 2 else f'{W} beat {L} {hi}-{lo}'))
    if (x.game_id, w) in rec and rec[x.game_id, w][1] == 'W' and rec[x.game_id, w][2] >= 3: H.append((3 + rec[x.game_id, w][2] / 3, 'streak', f'{W} make it {word(rec[x.game_id, w][2])} straight, beat {L} {hi}-{lo}'))
    if not tie: H.append((2, 'plain', f'{W} {"edge" if m <= 3 else "beat"} {L} {hi}-{lo}' + (' in overtime' if x.overtime else '')))
    if x.week == 22: H = [(20, 'title', f'{W} win the Super Bowl, {hi}-{lo} over {L}')]

    # ---- The story
    P, res = [], f'the {W} {"beat" if m > 3 else "held off"} the {L} {hi}-{lo} on {day}'
    if tie: P.append(f'The {nick[aw]} and the {nick[ho]} played to a {hi}-{lo} tie on {day}.')
    elif late and go.did(): P.append(f'{go.did()} {go.when()}, and the {W} beat the {L} {hi}-{lo} on {day}.')
    elif lo == 0: P.append(f'The {W} held the {L} to {int(yards[l])} yards and shut them out {hi}-0 on {day}.')
    elif down >= 10: P.append(f'Down {them(worst)}-{us(worst)} in the {ORDINAL[worst.q]} quarter, the {W} came back to beat the {L} {hi}-{lo} on {day}.')
    elif half[0] > half[1]: P.append(f'The {W} led {half[0]}-{half[1]} at halftime and {"beat" if m > 7 else "held on to beat"} the {L} {hi}-{lo} on {day}.')
    elif half[0] < half[1]: P.append(f'The {W} trailed {half[1]}-{half[0]} at halftime, then outscored the {L} {hi - half[0]}-{lo - half[1]} the rest of the way to win {hi}-{lo} on {day}.')
    else: P.append(f'{"Scoreless" if not half[0] else f"Tied {half[0]}-{half[0]}"} at halftime, {res}.')
    if late:
        level = us(prev) == them(prev)
        if prev.team == l and prev.noun():
            if level: P[0] += f' The {L} had tied it at {them(prev)} on {prev.noun()} {prev.when()}.'
            else: P[0] += f' The {L} had {"taken a" if i < 2 or us(S[i - 2]) >= them(S[i - 2]) else "stretched it to a"} {them(prev)}-{us(prev)} lead on {prev.noun()} {prev.when()}.'
    elif go and go.did() and i > 0 and go.q > 2: P[0] += f' They went ahead for good {go.when()}, when {go.did()}.'
    one, who = lambda r: r.player_display_name, []
    if C.receiving_yards >= 60 or C.receiving_yards >= R.rushing_yards: who.append((C.receiving_yards + 20 * C.receiving_tds, f'{one(C)} {catching(C)}.'))
    if R.rushing_yards >= 60 and (Q is None or one(R) != one(Q)): who.append((1.1 * R.rushing_yards + 20 * R.rushing_tds, f'{one(R)} {rushing(R)}.'))
    if Q is not None: who.append((Q.passing_yards / 2.6 + 22 * Q.passing_tds - 15 * Q.passing_interceptions, f'{one(Q)} {passing(Q, pick("q", 0, 1))}' + (f' and ran for {int(Q.rushing_yards)} more' if Q.rushing_yards >= 40 else '') + '.'))
    P.append(' '.join(t for _, t in sorted(who, key=lambda v: -v[0])))  # the best game first
    q, r, c, lose = qb[l], rb[l], wr[l], []
    if q is not None: lose.append(f'{one(q)} was intercepted {word(q.passing_interceptions)} times and finished {int(q.completions)} of {int(q.attempts)} for {int(q.passing_yards)} yards for the {L}.' if q.passing_interceptions >= 3 else f'For the {L}, {one(q)} {passing(q, pick("p", 0, 1))}.')
    top = r if r.rushing_yards >= max(75, c.receiving_yards) else c
    if (r.rushing_yards if top is r else c.receiving_yards) >= 60 and (q is None or one(top) != one(q)): lose.append(f'{one(top)} {rushing(top) if top is r else catching(top)}.')
    did = ([f'had {some(sacks.get(w, 0), "sack")}'] if sacks.get(w, 0) >= 4 else []) + ([f'forced {some(gone[l], "turnover")}'] if gone[l] >= 3 else [])
    if did: lose.append(f'The {W} defense {" and ".join(did)}.')
    P.append(' '.join(lose))
    if x.week > 18: P.append(f'The {W} are the champions.' if x.week == 22 else f'The {W} advance to the {ROUND[x.week + 1]}. The season is over for the {L}.')
    else:
        end = []
        for t, v in ((w, 'improve'), (l, 'fall')):
            r3, k, n, wins = rec[x.game_id, t]
            end.append(f'The {nick[t]} ({r3}) have {"won" if k == "W" else "lost"} {word(n)} straight.' if n >= 3 and k != 'T' else f'The {nick[t]} {"are now" if tie else "improve to" if v == "improve" else "fall to"} {r3}.')
        nxt = [f'{"host" if y.home_team == t else "visit"} the {nick[y.away_team if y.home_team == t else y.home_team]} in Week {int(y.week)}' for t in (w, l) for y in [later(t, x)] if y is not None]
        if len(nxt) == 2: end.append(f'Next, the {W} {nxt[0]} and the {L} {nxt[1]}.' if nxt[0].split()[-1] != nxt[1].split()[-1] else f'In Week {nxt[0].split()[-1]} the {W} {nxt[0].rsplit(" in ", 1)[0]} and the {L} {nxt[1].rsplit(" in ", 1)[0]}.')
        P.append(' '.join(end))
    # A full name once, then the last name, unless two people in the report share it.
    cast = {n for v in side.values() for n in v.player_display_name} | {n for s in S for n in (s.by, s.passer) if n}
    cast = sorted((n for n in cast if any(n in p for p in P)), key=len, reverse=True)
    alone = [n for n in cast if sum(last(n) == last(m) for m in cast) == 1]
    def short(text):
        for n in alone:
            k = text.find(n)
            if k >= 0: text = text[:k + len(n)] + re.sub(re.escape(n) + r'(?![\w-])', last(n), text[k + len(n):])
        return text
    told = short('\n'.join(P)).split('\n')
    dek = {'late': P[1], 'shutout': P[1], 'run': P[0], 'catch': P[0]}
    H.sort(key=lambda v: -v[0])

    worth = sum(rec[x.game_id, t][3] / 17 for t in (w, l)) * 2.4 if x.week <= 18 else 5  # how much the game matters, by the wins of both teams

    # ---- The box score
    marks, quarters = [(0, 0)], max(4, max([s.q for s in S] + [4]))
    for n in range(1, quarters + 1): marks.append(next(((s.a, s.h) for s in reversed(S) if s.q <= n), (0, 0)))
    line = [[marks[n][k] - marks[n - 1][k] for n in range(1, quarters + 1)] for k in (0, 1)]
    held = plays.drop_duplicates(['posteam', 'fixed_drive']).dropna(subset=['posteam', 'drive_time_of_possession'])
    secs = {t: sum(int(v.split(':')[0]) * 60 + int(v.split(':')[1]) for v in held[held.posteam == t].drive_time_of_possession) for t in (aw, ho)}
    def team(t):
        v, r = plays_run[plays_run.posteam == t], side[t]
        runs, made, tries = int(r.rushing_yards.sum()), int(v.third_down_converted.sum()), int(v.third_down_converted.sum() + v.third_down_failed.sum())
        net = int(r.passing_yards.sum() - r.sack_yards_lost.abs().sum())
        return [runs + net, net, runs, f'{made} of {tries}', gone[t], int(sacks.get(t, 0)), f'{int(r.penalties.sum())} for {int(r.penalty_yards.sum())}', f'{secs[t] // 60}:{secs[t] % 60:02d}']
    def men(t):
        v, short = side[t], lambda n, k: f', {int(n)} {k}' if n else ''
        return [[[one(r), f'{int(r.completions)}-{int(r.attempts)}, {int(r.passing_yards)} yards{short(r.passing_tds, "TD")}{short(r.passing_interceptions, "INT")}'] for r in v[v.attempts > 4].nlargest(2, 'attempts').itertuples() for r in [r._asdict()] for r in [pd.Series(r)]],
                [[one(r), f'{int(r.carries)} for {int(r.rushing_yards)} yards{short(r.rushing_tds, "TD")}'] for _, r in v[v.carries > 0].nlargest(3, 'rushing_yards').iterrows()],
                [[one(r), f'{int(r.receptions)} for {int(r.receiving_yards)} yards{short(r.receiving_tds, "TD")}'] for _, r in v[v.receptions > 0].nlargest(4, 'receiving_yards').iterrows()]]
    place = [x.stadium] + ([f'{int(x.temp)}°F at kickoff'] if x.roof == 'outdoors' and pd.notna(x.temp) else [])
    page = dict(story=[p for p in told if p], line=line, scoring=[[s.q, clock(s.time) if s.time[:2] != '00' else s.time[1:], s.team, s.row(), s.a, s.h] for s in S], teams=[team(aw), team(ho)], men=[men(aw), men(ho)], place=', '.join(place),
                rec=[rec.get((x.game_id, t), ('',))[0] for t in (aw, ho)])
    return H, dek, page, worth


def write(every, box, ended, fixtures, nick, folder, year):
    names = pd.read_csv(f'{folder}/roster_weekly_{year}.csv', usecols=['gsis_id', 'full_name'], low_memory=False).dropna().drop_duplicates('gsis_id', keep='last').set_index('gsis_id').full_name.to_dict()
    names.update(box.drop_duplicates('player_id', keep='last').set_index('player_id').player_display_name.to_dict())
    rec, weeks, heads = records(ended), {}, {}
    sked = fixtures[fixtures.week <= 18].sort_values(['gameday', 'gametime'])
    later = lambda t, x: next(iter(sked[((sked.home_team == t) | (sked.away_team == t)) & (sked.week > x.week)].itertuples()), None)
    every = every[['game_id', 'qtr', 'time', 'posteam', 'defteam', 'play_type', 'touchdown', 'td_player_id', 'td_player_name', 'receiver_player_id', 'rusher_player_id', 'passer_player_id', 'passer_player_name', 'kicker_player_id', 'kicker_player_name', 'field_goal_result', 'kick_distance', 'yards_gained', 'return_yards', 'complete_pass', 'interception', 'fumble', 'fumble_lost', 'fumbled_1_team', 'punt_blocked', 'safety',
                   'extra_point_result', 'two_point_conv_result', 'two_point_attempt', 'total_away_score', 'total_home_score', 'sack', 'third_down_converted', 'third_down_failed', 'fixed_drive', 'drive_time_of_possession']]
    P, B, used = dict(list(every.groupby('game_id'))), dict(list(box.groupby('game_id'))), {}
    todo = []
    for x in ended.itertuples():
        H, dek, page, worth = report(x, P[x.game_id], B[x.game_id], names, nick, rec, later)
        todo.append((x, H, dek, page, worth))
    # The strongest story of a week gets its angle first. The others lose a little for an angle already taken, so a week does not read as one headline written 16 times.
    for x, H, dek, page, worth in sorted(todo, key=lambda v: (v[0].week, -v[1][0][0] - v[4], v[0].game_id)):
        seen = used.setdefault(x.week, {})
        s, k, text = max(H, key=lambda h: h[0] - (.5 if h[1] == 'late' else 1.6) * seen.get(h[1], 0))
        seen[k] = seen.get(k, 0) + 1
        heads[x.game_id] = [text, dek.get(k) or page['story'][0], round(H[0][0] + worth, 1)]
        weeks.setdefault(int(x.week), {})[x.game_id] = page
    shutil.rmtree('js/games', ignore_errors=True); os.makedirs('js/games')
    for w, v in weeks.items():
        open(f'js/games/{w}.js', 'w').write(f'/* Made by tools/story.py. Data: nflverse (CC BY 4.0). */\nonGames({w}, {{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(p, ensure_ascii=False)}' for k, p in sorted(v.items())) + '\n});\n')
    return heads, hashlib.sha1(''.join(open(f'js/games/{w}.js').read() for w in sorted(weeks)).encode()).hexdigest()[:8]
