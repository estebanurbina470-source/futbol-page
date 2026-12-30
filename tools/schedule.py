"""The season's games as the site may show them, and the week it is on.

nflverse files are refreshed at different hours. A score can be out before the plays and the player stats of that
game are, so a game counts as finished here only when all of them agree. Until then it stays "not in yet".
"""
import pandas as pd

REGULAR = 18  # weeks in the regular season; 19 to 22 are the playoff rounds


def fixtures(folder, year, playoffs=False):
    """Regular season games, and the playoffs if asked. A finished game that is still missing from another file has its score taken out."""
    g = pd.read_csv(f'{folder}/games.csv', low_memory=False)
    g = g[(g.season == year) & (playoffs | (g.game_type == 'REG'))].sort_values(['week', 'gameday', 'gametime']).reset_index(drop=True)
    p = pd.read_csv(f'{folder}/play_by_play_{year}.csv.gz', usecols=['game_id', 'total_home_score', 'total_away_score'], low_memory=False).groupby('game_id').max()
    teams = pd.read_csv(f'{folder}/stats_player_week_{year}.csv.gz', usecols=['game_id', 'team'], low_memory=False).groupby('game_id').team.nunique()
    whole = (g.game_id.map(p.total_home_score) == g.home_score) & (g.game_id.map(p.total_away_score) == g.away_score) & (g.game_id.map(teams) == 2)
    g['late'] = g.home_score.notna() & ~whole
    g['home_raw'], g['away_raw'] = g.home_score, g.away_score  # the score as given, for the standings, which need nothing else
    g.loc[g.late, ['home_score', 'away_score']] = None
    return g


def current(g, folder, year):
    """The first week with a game to play. It stays on the week before until that week's snap counts and the new betting lines are out."""
    after = g[g.week > REGULAR]
    g = g[g.week <= REGULAR]
    left = g[g.home_score.isna()]
    if left.empty and len(after):  # playoff rounds follow the calendar
        left = after[after.home_score.isna()]
        return int(left.week.min() if len(left) else after.week.max())
    if left.empty: return int(g.week.max())
    week = int(left.week.min())
    before, now = g[g.week == week - 1], g[g.week == week]
    counted = set(pd.read_csv(f'{folder}/snap_counts_{year}.csv.gz', usecols=['game_id']).game_id)
    ready = before.game_id.isin(counted).all() and now[['total_line', 'spread_line']].notna().all().all()
    return week if week == 1 or ready else week - 1
