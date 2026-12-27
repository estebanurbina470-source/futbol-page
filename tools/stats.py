"""Work out the six stats per player from nflverse files, as they stood before a given week.

Input files (2025 season), from https://github.com/nflverse/nflverse-data/releases:
  stats_player_week_2025.csv.gz, play_by_play_2025.csv.gz, pbp_participation_2025.csv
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
    part = pd.read_csv(f'{folder}/pbp_participation_{year}.csv', low_memory=False, usecols=['nflverse_game_id', 'play_id', 'offense_players'])
    m = plays[['game_id', 'play_id', 'posteam', 'qb_dropback']].merge(part, left_on=['game_id', 'play_id'], right_on=['nflverse_game_id', 'play_id']).dropna(subset=['offense_players'])
    team = m.groupby(['game_id', 'posteam']).size().rename('team_plays')
    m['player_id'] = m.offense_players.str.split(';')
    on = m.explode('player_id').groupby(['game_id', 'player_id']).agg(snaps=('play_id', 'size'), pass_snaps=('qb_dropback', 'sum')).reset_index()
    s = s.merge(on, how='left', on=['game_id', 'player_id']).join(team, on=['game_id', 'team'])
    s = s[s.snaps.fillna(0) > 0].copy()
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
    # Points each team was expected to score: the betting total and spread before kickoff (spread_line > 0 favors the home team).
    g = b.drop_duplicates('game_id')
    for side, sign in (('home', 1), ('away', -1)):
        s[side + '_points'] = s.game_id.map(dict(zip(g.game_id, (g.total_line + sign * g.spread_line) / 2)))
    s['outlook'] = np.where(s.team == s.game_id.map(dict(zip(g.game_id, g.home_team))), s.home_points, s.away_points)
    s['ppr'] = s.fantasy_points_ppr
    return s, b


def recent(v):
    """Average of every game this season, newer games counting more."""
    k = .5 ** (np.arange(len(v))[::-1] / HALF)
    return (v.values * k).sum() / k.sum()


def before(s, week):
    """One row per player: the six values entering `week`, with ranks, for the ranked group."""
    h = s[s.week < week].sort_values('week')
    allow = h.groupby(['opponent_team', 'position', 'week']).ppr.sum().reset_index()
    rows = []
    for pid, g in h.groupby('player_id'):
        if len(g) < 4 or g.week.max() < week - 3: continue
        pos, six, four = g.position.iloc[-1], g.tail(6), g.tail(4)
        r = dict(player_id=pid, name=g.player_display_name.iloc[-1], pos=pos, team=g.team.iloc[-1], six=six, h=g, use=0)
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
    now = s[s.week == week].drop_duplicates('team').set_index('team')
    opp = now.opponent_team
    d['opp'] = d.team.map(opp)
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
