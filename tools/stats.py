"""Work out the six stats per player from nflverse files, as they stood before a given week.

Input files come from nflverse. tools/fetch.sh downloads them.
"""
import numpy as np
import pandas as pd

POOL = {'WR': 64, 'RB': 48, 'TE': 32, 'QB': 32}
KEYS = ['snaps', 'share', 'eff', 'red', 'outlook', 'form']
# The most yards each stat can move the ball. Fitted on Weeks 7 to 18 of 2022 to 2024 only; see tools/check.py.
WEIGHT = {
    'QB': [2, 13, 2, 4, 19, 13], 'RB': [17, 2, 2, 2, 10, 20], 'WR': [5, 9, 11, 6, 6, 16], 'TE': [14, 14, 6, 2, 9, 8]}
HALF = 6  # a game this many games ago counts half as much toward form


def load(folder, year=2025):
    s = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', low_memory=False)
    s = s[(s.season_type == 'REG') & s.position.isin(POOL)].copy()
    b = pd.read_csv(f'{folder}/play_by_play_{year}.csv.gz', low_memory=False)
    b = b[b.season_type == 'REG'].copy()
    plays = b[b.play_type.isin(['pass', 'run']) & (b.two_point_attempt != 1)]
    # Snap counts use Pro Football Reference ids. A team's plays are the most any one player was on the field for.
    ids = pd.read_csv(f'{folder}/players.csv', low_memory=False, usecols=['gsis_id', 'pfr_id']).dropna().rename(columns={'gsis_id': 'player_id'})
    on = pd.read_csv(f'{folder}/snap_counts_{year}.csv.gz').rename(columns={'offense_snaps': 'snaps'})
    on['team_plays'] = on.groupby(['game_id', 'team']).snaps.transform('max')
    on = on.merge(ids, left_on='pfr_player_id', right_on='pfr_id')[['game_id', 'player_id', 'snaps', 'team_plays']].drop_duplicates(['game_id', 'player_id'])
    s = s.merge(on, how='left', on=['game_id', 'player_id']).join(plays.groupby(['game_id', 'posteam']).qb_dropback.sum().rename('team_passes'), on=['game_id', 'team'])
    s = s[s.snaps.fillna(0) > 0].copy()
    # Who was on the field for each pass is not out until after the season, so estimate it from his share of all plays.
    s['pass_snaps'] = s.team_passes * s.snaps / s.team_plays
    # Two-point tries are not targets or carries.
    tgt = plays[(plays.pass_attempt == 1) & plays.receiver_player_id.notna()]
    run = plays[(plays.play_type == 'run') & plays.rusher_player_id.notna() & (plays.qb_kneel != 1)]
    drop = plays[plays.qb_dropback == 1].copy()
    drop['pid'] = drop.passer_player_id.fillna(drop.rusher_player_id)

    def count(df, col, name, how='size', val='play_id'):
        return df.groupby(['game_id', col])[val].agg(how).rename(name).rename_axis(['game_id', 'player_id'])
    thr = plays[(plays.pass_attempt == 1) & (plays.sack != 1)]
    adds = [
        count(tgt[tgt.yardline_100 <= 20], 'receiver_player_id', 'rz_tgt'),
        count(tgt[tgt.yardline_100 <= 20], 'receiver_player_id', 'rz_rec', 'sum', 'complete_pass'),
        count(tgt[tgt.yardline_100 <= 10], 'receiver_player_id', 'in10_tgt'), count(run[run.yardline_100 <= 10], 'rusher_player_id', 'in10_run'),
        count(tgt[tgt.yardline_100 <= 10], 'receiver_player_id', 'in10_ttd', 'sum', 'pass_touchdown'), count(run[run.yardline_100 <= 10], 'rusher_player_id', 'in10_rtd', 'sum', 'rush_touchdown'),
        count(thr[thr.yardline_100 <= 20], 'passer_player_id', 'rz_att'), count(thr[thr.yardline_100 <= 20], 'passer_player_id', 'rz_ptd', 'sum', 'pass_touchdown'),
        count(drop, 'pid', 'dropbacks'), count(run, 'rusher_player_id', 'runs'), count(run, 'rusher_player_id', 'good_runs', 'sum', 'success')]
    for a in adds:
        s = s.join(a, on=['game_id', 'player_id'])
    s[[a.name for a in adds]] = s[[a.name for a in adds]].fillna(0)
    s['touch'] = s.carries + s.targets
    s['ppr'] = s.fantasy_points_ppr
    return s, b, slate(folder, year)


def slate(folder, year):
    """One row per team and week: opponent, game, and the points it was expected to score (betting total and spread before kickoff)."""
    g = pd.read_csv(f'{folder}/games.csv', low_memory=False)
    g = g[(g.season == year) & (g.game_type == 'REG')]
    # spread_line > 0 favors the home team.
    home = g.assign(team=g.home_team, opp=g.away_team, outlook=(g.total_line + g.spread_line) / 2)
    away = g.assign(team=g.away_team, opp=g.home_team, outlook=(g.total_line - g.spread_line) / 2)
    return pd.concat([home, away])[['week', 'team', 'opp', 'game_id', 'outlook']]


def recent(v):
    """Average of every game this season, newer games counting more."""
    k = .5 ** (np.arange(len(v))[::-1] / HALF)
    return (v.values * k).sum() / k.sum()


def before(s, week, slate, teams={}):
    """One row per player: the six values entering `week`, with ranks, for the ranked group.

    teams: current team by player id, for anyone who has moved since his last game.
    """
    h = s[s.week < week].sort_values('week')
    allow = h.groupby(['opponent_team', 'position', 'week']).ppr.sum().reset_index()
    rows = []
    for pid, g in h.groupby('player_id'):
        if len(g) < 4 or g.week.max() < week - 3: continue
        pos, six, four = g.position.iloc[-1], g.tail(6), g.tail(4)
        r = dict(player_id=pid, name=g.player_display_name.iloc[-1], pos=pos, team=teams.get(pid, g.team.iloc[-1]), six=six, h=g, use=0)
        if pos in ('WR', 'TE'):
            t = h.merge(six[['game_id', 'team']], on=['game_id', 'team'])
            r.update(share=100 * six.targets.sum() / max(1, t.targets.sum()), eff=g.receiving_yards.sum() / max(1, g.pass_snaps.sum()), red=six.rz_tgt.sum(), use=six.targets.sum())
        elif pos == 'RB':
            t = h[h.position == 'RB'].merge(six[['game_id', 'team']], on=['game_id', 'team'])
            r.update(share=100 * six.touch.sum() / max(1, t.touch.sum()), eff=100 * g.good_runs.sum() / max(1, g.runs.sum()), red=six.in10_tgt.sum() + six.in10_run.sum(), use=six.touch.sum())
        else:
            r.update(share=g.rushing_yards.mean(), eff=g.passing_yards.sum() / max(1, g.attempts.sum()), red=six.rz_att.sum(), use=six.dropbacks.sum())
        r['snaps'] = six.dropbacks.mean() if pos == 'QB' else 100 * four.snaps.sum() / four.team_plays.sum()
        r['form'] = recent(g.ppr)
        rows.append(r)
    d = pd.DataFrame(rows)
    d = d[d.groupby('pos').use.rank(ascending=False, method='first') <= d.pos.map(POOL)].copy()
    now = slate[slate.week == week].set_index('team')
    d['opp'] = d.team.map(now.opp)
    d = d[d.opp.notna()].copy()
    al = allow.sort_values('week').groupby(['opponent_team', 'position']).ppr.apply(lambda x: x.tail(6).mean()).rename('v').reset_index()
    d['matchup'] = [al[(al.opponent_team == o) & (al.position == p)].v.iloc[0] for o, p in zip(d.opp, d.pos)]
    d['outlook'] = d.team.map(now.outlook)
    d['end'] = 50.0
    for i, k in enumerate(KEYS):
        if k == 'outlook':
            pct = np.array([1 - (now.outlook > v).sum() / (len(now) - 1) for v in d.outlook])
        else:
            c = d.groupby('pos')[k]
            pct = (1 - (c.rank(ascending=False, method='min') - 1) / (c.transform('size') - 1)).values
        d['p_' + k] = pct
        d['y_' + k] = np.round(d.pos.map(lambda p: WEIGHT[p][i]) * (2 * pct - 1))
        d['end'] = (d.end + d['y_' + k]).clip(4, 96)
    d.attrs['allow'] = al
    return d
