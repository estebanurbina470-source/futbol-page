"""Head coaches: their records since 1999, how they call a game this season, and what they are worth in a fantasy draft.

The records come from the nflverse schedule, which names both head coaches of every game since 1999. No head coach working today started before that.
"""
import pandas as pd

# Since 2024 the schedule file keeps the first coach's name after a team changed coaches during a season. These took over in that week.
# Add a line when it happens again, or the new coach gets no page and the old one keeps losing.
INTERIM = {('NYJ', 2024): (6, 'Jeff Ulbrich'), ('NO', 2024): (10, 'Darren Rizzi'), ('CHI', 2024): (14, 'Thomas Brown'), ('TEN', 2025): (7, 'Mike McCoy'), ('NYG', 2025): (11, 'Mike Kafka')}


def named(g):
    """The schedule with the coaches who really were there."""
    g = g.copy()
    for (t, s), (week, name) in INTERIM.items():
        for side in ('home', 'away'): g.loc[(g.season == s) & (g.week >= week) & (g[f'{side}_team'] == t), f'{side}_coach'] = name
    return g


def games(folder):
    """One row for each coach and finished game: season, week, type, team, coach, points for and against, and the line from his side."""
    g = pd.read_csv(f'{folder}/games.csv', low_memory=False)
    g = named(g[g.home_score.notna()])
    side = lambda me, it, sign: pd.DataFrame(dict(game_id=g.game_id, season=g.season, week=g.week, type=g.game_type, team=g[f'{me}_team'], coach=g[f'{me}_coach'], other=g[f'{it}_coach'], pf=g[f'{me}_score'], pa=g[f'{it}_score'], line=sign * g.spread_line))
    x = pd.concat([side('home', 'away', 1), side('away', 'home', -1)]).sort_values(['season', 'week', 'game_id'])
    x['won'] = (x.pf > x.pa) + .5 * (x.pf == x.pa)
    return x


wlt = lambda x: [int((x.won == 1).sum()), int((x.won == 0).sum()), int((x.won == .5).sum())]


def now(g):
    """Who coaches each team: the coach named for its next game, or for its last one."""
    g, out = named(g), {}
    for t in sorted(set(g.home_team)):
        x = g[(g.home_team == t) | (g.away_team == t)]
        left = x[x.home_score.isna()]
        r = (left.iloc[0] if len(left) else x.iloc[-1])
        out[t] = r.home_coach if r.home_team == t else r.away_coach
    return out


def points(x):
    """Fantasy points of a coach, game by game: 6 for a win, 3 for a tie, 2 more for winning by ten or more, 2 more for winning as the underdog."""
    return 6 * x.won + 2 * ((x.won == 1) & (x.pf - x.pa >= 10)) + 2 * ((x.won == 1) & (x.line < 0))


def staff(folder, g, done, b):
    """Everything the pages show. `g` is the season, `done` its finished regular games and `b` their plays."""
    x = games(folder)
    year = int(g.season.max())
    x = x[(x.season < year) | x.game_id.isin(g[g.home_score.notna()].game_id)]  # this season only what the rest of the site counts as finished
    team = lambda col: b.groupby(['game_id', col])
    plays = b[b.play_type.isin(['pass', 'run']) & (b.two_point_attempt != 1)]
    short = b[(b.down == 4) & (b.ydstogo <= 2) & b.wp.between(.1, .9) & b.play_type.isin(['pass', 'run', 'punt', 'field_goal'])]
    first = b[b.posteam.notna() & b.fixed_drive.notna()].sort_values(['game_id', 'fixed_drive', 'play_id'])
    first = first[first.fixed_drive == first.groupby(['game_id', 'posteam']).fixed_drive.transform('min')].drop_duplicates(['game_id', 'posteam']).set_index(['game_id', 'posteam']).fixed_drive_result
    early = plays[plays.down.isin([1, 2]) & (plays.qtr <= 3) & plays.wp.between(.2, .8)]
    half = b[b.qtr <= 2].groupby('game_id')[['total_home_score', 'total_away_score']].max()
    flags = b[b.penalty == 1].groupby(['game_id', 'penalty_team']).size()
    home = g.set_index('game_id').home_team
    out = {}
    for t, name in now(g).items():
        me = x[x.coach == name]
        reg, post, cur = me[me.type == 'REG'], me[me.type != 'REG'], me[(me.type == 'REG') & (me.season == year) & (me.team == t)]
        ids, n = set(cur.game_id), max(1, len(cur))
        mine = lambda q, col='posteam': q[q.game_id.isin(ids) & (q[col] == t)]
        opened = [first.get((i, t)) for i in ids]
        led = [(r.pf - r.pa) - (1 if home[r.game_id] == t else -1) * (half.total_home_score[r.game_id] - half.total_away_score[r.game_id]) for r in cur.itertuples()]
        close, dog = cur[(cur.pf - cur.pa).abs() <= 8], cur[cur.line < 0]
        go = mine(short)
        years = []
        for (s, u), v in me.groupby(['season', 'team'], sort=True):
            p = v[v.type != 'REG'].sort_values('week')
            end = '' if p.empty else 'champion' if p.type.iloc[-1] == 'SB' and p.won.iloc[-1] == 1 else p.type.iloc[-1]
            years.append([int(s), u, *wlt(v[v.type == 'REG']), end])
        out[t] = dict(
            name=name, rec=wlt(cur), career=wlt(reg), here=wlt(reg[reg.team == t]), post=wlt(post)[:2], since=int(me[me.team == t].season.min()) if (me.team == t).any() else year, years=years[::-1],
            fantasy=round(float(points(cur).sum() / n), 2),
            stats=[round(float((cur.pf - cur.pa - cur.line).mean()), 1), wlt(close), wlt(dog), [int(go.play_type.isin(['pass', 'run']).sum()), len(go)],
                   round(sum({'Touchdown': 7, 'Field goal': 3}.get(o, 0) for o in opened) / n, 1), round(sum(led) / n, 1), round(float(mine(early).pass_oe.mean()), 1), round(sum(flags.get((i, t), 0) for i in ids) / n, 1)] if len(cur) else None)
    return out


def duels(folder, g):
    """How the coaches of each game still to play have done against each other: wins of the away coach, of the home coach, ties."""
    x = games(folder)
    g, out = named(g), {}
    for r in g[g.home_score.isna()].itertuples():
        w = wlt(x[(x.coach == r.away_coach) & (x.other == r.home_coach)])
        if sum(w): out[r.game_id] = w
    return out
