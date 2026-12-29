"""The injury report, written to js/injurylist.js. Called by tools/roster.py, which knows every player's page.

For each team: its report for the week being played, or its last one until the new one is in. Once that game is over,
the snap counts say who played. Then everyone on injured reserve or a list like it, with the last injury reported for him.
"""
import json
import pandas as pd

LISTS = {'R01': 'Injured reserve', 'R48': 'Injured reserve', 'R04': 'Physically unable to perform', 'R05': 'Non-football injury'}
PRACTICE = {'Did Not Participate In Practice': 0, 'Limited Participation in Practice': 1, 'Full Participation in Practice': 2}
STATUS = ['Out', 'Doubtful', 'Questionable']
PLAIN = {'Not injury related - resting player': 'Rest', 'Not injury related - personal matter': 'Personal', 'Not injury related - other': 'Not injury related'}


def words(*parts):
    """'Knee' and 'Not injury related - resting player' become 'Knee, rest'."""
    out = []
    for p in parts:
        if pd.isna(p) or not str(p).strip(): continue
        p = PLAIN.get(str(p).strip(), str(p).strip())
        if p.lower() not in (x.lower() for x in out): out.append(p)
    text = ', '.join(x if i == 0 else x[0].lower() + x[1:] for i, x in enumerate(out))
    return text[:1].upper() + text[1:]


def write(folder, year, ros, now, key, week, ended, snap):
    """ros: the rosters of every week, now: the last ones, key: gsis id to page address, week: the one being played, ended: finished games, snap: who had a snap in them."""
    d = pd.read_csv(f'{folder}/injuries_{year}.csv')
    d = d[(d.week <= week) & d.gsis_id.isin(now.gsis_id)].sort_values('week').drop_duplicates(['gsis_id', 'week'], keep='last')
    home = now.set_index('gsis_id')
    d = d[d.gsis_id.map(home.team) == d.team].copy()  # he has since moved: his new team lists him if he is still hurt
    d['injury'] = [words(a, b, c, e) for a, b, c, e in zip(d.report_primary_injury, d.report_secondary_injury, d.practice_primary_injury, d.practice_secondary_injury)]
    counted = {(w, t) for w, t in zip(snap.week, snap.team)}
    over = {(w, t) for g in ended.itertuples() for w, t in ((g.week, g.home_team), (g.week, g.away_team))} & counted
    played = {(w, i) for w, i in zip(snap.week, snap.player_id)}
    off = ros[ros.status != 'RES'].groupby('gsis_id').week.max()
    first = ros.groupby('gsis_id').week.min()
    out = {}
    for t in sorted(now.team.unique()):
        mine = d[d.team == t]
        w = int(mine.week.max()) if len(mine) else 0
        done, rows = (w, t) in over, []
        for r in mine[mine.week == w].itertuples():
            status = r.report_status if r.report_status in STATUS else ''
            # Nobody needs last week's practice list, and a reserve list says more than an old report.
            if done and not status or w < week and home.kind[r.gsis_id] == 1: continue
            rows.append([home.full_name[r.gsis_id].strip(), home.spot[r.gsis_id], key[r.gsis_id], r.injury, PRACTICE.get(r.practice_status, -1), status] + ([int((w, r.gsis_id) in played)] if done else []))
        rows.sort(key=lambda r: ((STATUS + ['']).index(r[5]), r[4] % 4, r[0].split()[-1]))
        lists = []
        for r in now[(now.team == t) & now.status_description_abbr.isin(LISTS)].itertuples():
            since = int(off[r.gsis_id]) + 1 if r.gsis_id in off else int(first[r.gsis_id])
            # An injury from long before he went on the list may not be the reason for it, so it is left out.
            was = mine[(mine.gsis_id == r.gsis_id) & (mine.week >= since - 1) & ~mine.injury.isin(['', 'Rest', 'Personal', 'Not injury related'])]
            lists.append([r.full_name.strip(), r.spot, key[r.gsis_id], LISTS[r.status_description_abbr], since] + ([was.injury.iloc[-1]] if len(was) else []))
        out[t] = dict(week=w, done=int(done), rows=rows, lists=sorted(lists, key=lambda r: (r[3], r[0].split()[-1])))
    line = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
    js = ('/* Made by tools/injuries.py. Data: nflverse (CC BY 4.0). Who played: snap counts from Pro Football Reference via nflverse.\n'
          '   rows: name, position, page, injury, practice (0 missed, 1 limited, 2 full, -1 not given), game status, and 1 or 0 for played once the game is over.\n'
          '   lists: name, position, page, list, the week he went on it (1: all season), then the injury last reported for him around then. */\n'
          f'const INJURIES = {{\n  "week": {week},\n  "teams": {{\n' + ',\n'.join(f'    {json.dumps(t)}: {line(v)}' for t, v in out.items()) + '\n  }\n};\n')
    open('js/injurylist.js', 'w').write(js)
    return f'{sum(len(v["rows"]) for v in out.values())} on the injury report, {sum(v["week"] == week for v in out.values())} teams in for week {week}, {sum(len(v["lists"]) for v in out.values())} on injury lists, {len(js) // 1000} KB'
