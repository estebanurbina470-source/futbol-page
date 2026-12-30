"""Decide whether freshly made data may replace the data on the site: python3 tools/gate.py <folder with the old js files>

Prints what is wrong and exits with 1 when anything looks incomplete or damaged. The old data then stays.
"""
import hashlib
import json
import math
import os
import re
import sys

NAMES = {'stats.js': ['INFO', 'POOLS', 'ALLOWED', 'PLAYERS', 'GAMES'], 'league.js': ['LEAGUE'], 'advanced.js': ['ADV_OF', 'ADV_NORM', 'ADV'], 'injurylist.js': ['INJURIES']}


def read(folder):
    out = {}
    for f, names in NAMES.items():
        src = open(f'{folder}/{f}').read()
        for n in names:
            out[n] = json.loads(re.search(rf'^const {n} = (\{{.*?\}});$', src, re.S | re.M)[1])
        out[f] = os.path.getsize(f'{folder}/{f}')
    call = lambda f: re.search(r'^on(?:Roster|Team)\((?:"\w+", )?(\{.*\})\);$', open(f).read(), re.S | re.M)[1]
    out['ROSTER'] = json.loads(call(f'{folder}/roster.js'))
    files = {f[:-3].upper(): f'{folder}/teams/{f}' for f in sorted(os.listdir(f'{folder}/teams'))}
    out['SQUADS'] = {t: json.loads(call(f)) for t, f in files.items()}
    out['mark'] = hashlib.sha1(''.join(open(f).read() for f in files.values()).encode()).hexdigest()[:8]
    return out


def holes(v, path=''):
    """Where a value is not a number."""
    if isinstance(v, float) and not math.isfinite(v): yield path
    for k, x in v.items() if isinstance(v, dict) else enumerate(v) if isinstance(v, list) else (): yield from holes(x, f'{path}.{k}')


def problems(new, old):
    L, O, bad = new['LEAGUE'], old['LEAGUE'], []
    need = lambda ok, why: ok or bad.append(why)
    gaps = [p for k in new if k.isupper() for p in holes(new[k], k)]
    need(not gaps, f'{len(gaps)} values are not numbers, first {gaps[:3]}')
    for f in NAMES: need(new[f] > (.3 if f == 'injurylist.js' else .6) * old[f], f'{f} shrank from {old[f]} to {new[f]} bytes')
    final = lambda x: {(g[0], g[4], g[5]): g[6:8] for g in x['games'] if len(g) > 6}
    a, b = final(O), final(L)
    need(new['INFO']['season'] == L['season'] == O['season'], 'the season changed')
    need(sum(g[0] <= 18 for g in L['games']) == 272, f'{len(L["games"])} games, but a regular season has 272')
    need(not a.keys() - b.keys(), f'finished games went missing: {sorted(a.keys() - b.keys())[:4]}')
    changed = [k for k in a if k in b and a[k] != b[k]]
    need(len(changed) <= 1, f'{len(changed)} final scores changed: {changed[:4]}')
    need(new['INFO']['week'] == min(L['week'], 18) and L['week'] >= O['week'], f'the week went from {O["week"]} to {L["week"]} and {new["INFO"]["week"]}')
    need(len(L['teams']) == 32 and all(len(t['stats']) == 8 for t in L['teams'].values()), 'a team is missing')
    need(sum(sum(t['rec']) for t in L['teams'].values()) == 2 * sum(k[0] <= 18 for k in b), 'the records do not add up to the finished games')
    need(sum(t['pf'] - t['pa'] for t in L['teams'].values()) == 0, 'points for and against do not match')
    need(all(sorted(x for d in L['divs'] if d.startswith(c) for x in L['divs'][d]) == sorted(s) and len(s) == 16 for c, s in L['seeds'].items()), 'the seeds do not hold every team')
    for c, s in L['seeds'].items():  # the opening playoff games have to fit our own seeds: 2 plays 7, 3 plays 6, 4 plays 5
        first = {(s.index(g[5]) + 1, s.index(g[4]) + 1) for g in L['games'] if g[0] == 19 and g[5] in s and g[4] in s}
        need(first <= {(2, 7), (3, 6), (4, 5)}, f'the {c} playoff games do not fit the seeds: {sorted(first)}')
    need(all(sum(g[0] == w for g in L['games']) <= n for w, n in ((19, 6), (20, 4), (21, 2), (22, 1))), 'too many games in a playoff round')
    old_, new_ = O.get('marks', {}), L.get('marks', {})  # a team that has clinched or is out stays that way
    need(all(new_.get(t) == m or m == 'x' and new_.get(t) == 'z' for t, m in old_.items()), 'a clinched or eliminated team lost its mark')
    need(sum(m != 'e' and L['teams'][t]['div'][0] == 'A' for t, m in new_.items()) <= 7 and sum(m != 'e' and L['teams'][t]['div'][0] == 'N' for t, m in new_.items()) <= 7, 'too many teams have clinched')
    need(len(L['power']) == 32 and all(abs(v) < 25 for v in L['power'].values()), 'a team strength is missing or makes no sense')
    need(len(L['leaders']) == 10 and all(len(r) == 10 for _, r in L['leaders']), 'a leader list is short')
    need({k: len(r) >= 32 for k, r in L['tables'].items()} == dict.fromkeys(('passing', 'rushing', 'receiving', 'defense', 'kicking'), True), 'a stats table is short')
    need(len(L['best']) == 32 and all(len(r) == 6 for r in L['best'].values()), 'a team has no leaders')
    need(L['tables']['passing'][0][5] == L['leaders'][0][1][0][3] and L['tables']['rushing'][0][5] == L['leaders'][2][1][0][3], 'the stats tables and the leader lists disagree')
    drops = [t for (t, r), (_, q) in zip(L['leaders'], O['leaders']) if r[0][3] < q[0][3] * .97]
    need(not drops, f'the leader went down in {drops}')
    P, Q = new['PLAYERS'], old['PLAYERS']
    need(set(P) == set(L['lines']), 'players and season lines do not match')
    for pos, least in dict(QB=22, RB=34, WR=46, TE=22).items():  # with six teams on a bye, a few less than usual
        n = sum(p['pos'] == pos for p in P.values()); need(n >= least, f'only {n} players at {pos}')
    kept = len(P.keys() & Q.keys()) / len(Q)
    need(kept >= .6, f'only {kept:.0%} of the players are still there')
    fewer = [k for k in L['lines'] if k in O['lines'] and L['lines'][k][0] < O['lines'][k][0]]
    need(len(fewer) <= 2, f'{len(fewer)} players lost games: {fewer[:4]}')
    need(len(new['ADV']) >= .9 * len(P), f'advanced stats for only {len(new["ADV"])} of {len(P)} players')
    both = new['ADV'].keys() & old['ADV'].keys()
    for k in ('pa', 'blitz', 'box', 'drop', 'epa'):  # how many plays each advanced number rests on, among players in both
        n, o = (sum(x['ADV'][p][k][2] for p in both if k in new['ADV'][p] and k in old['ADV'][p]) for x in (new, old))
        need(n >= .97 * o, f'advanced stat {k} rests on {n} plays, down from {o}')
    # The injury report. It empties out between the last game of a week and the first reports of the next, so only the season's shape is checked.
    H = new['INJURIES']
    need(H['week'] == L['week'] and set(H['teams']) == set(L['teams']), 'the injury report is for another week or misses a team')
    need(sum(L['week'] - t['week'] <= 2 for t in H['teams'].values()) >= (28 if L['week'] <= 18 else 0), 'the injury reports are weeks old')
    need(all(r[4] in (-1, 0, 1, 2) and r[5] in ('', 'Out', 'Doubtful', 'Questionable') for t in H['teams'].values() for r in t['rows']), 'an injury report has a word the site does not know')
    need(sum(bool(r[3]) for t in H['teams'].values() for r in t['rows']) >= .8 * sum(len(t['rows']) for t in H['teams'].values()), 'most injuries are missing from the injury report')
    pages_ = {k for t in new['SQUADS'].values() for k in t}
    need(all(r[2] in pages_ for t in H['teams'].values() for r in t['rows'] + t['lists']), 'an injured player has no page')
    # The full rosters and the coaches
    R, S, clubs = new['ROSTER'], new['SQUADS'], set(L['teams'])
    need(R['mark'] == new['mark'], 'the roster list and the team files are not from the same run')
    need(clubs == set(S) == {k for k in R if k.isupper()}, 'a roster is missing')
    size = {t: sum(p[3] == 0 for p in R.get(t, [])) for t in clubs}
    need(all(44 <= n <= 95 for n in size.values()), f'a roster has an odd size: {sorted(size.items(), key=lambda x: x[1])[:2]} to {max(size.values())}')
    need(all(len(R.get(t, [])) == len(S.get(t, {})) for t in clubs), 'some players have no numbers file')
    count = lambda x: sum('stats' in p for t in x['SQUADS'].values() for p in t.values())
    need(count(new) >= .85 * count(old), f'only {count(new)} players have stats, there were {count(old)}')
    addresses = [k for t in S.values() for k in t]
    need(len(addresses) == len(set(addresses)), 'two players share an address')
    need(set(L['coaches']) == clubs and all(c['name'] and len(c['name'].split()) > 1 for c in L['coaches'].values()), 'a coach is missing')
    need(all(sum(c['rec']) <= sum(L['teams'][t]['rec']) for t, c in L['coaches'].items()), 'a coach has more games than his team')
    return bad


if __name__ == '__main__':
    new, old = read('js'), read(sys.argv[1])
    bad = problems(new, old)
    print('\n'.join(['Not good enough to go on the site:'] + bad) if bad else f'Good: week {new["INFO"]["week"]}, scores through {new["INFO"]["scores"]}, {len(new["PLAYERS"])} full player pages, {sum(map(len, new["SQUADS"].values()))} on rosters')
    sys.exit(bool(bad))
