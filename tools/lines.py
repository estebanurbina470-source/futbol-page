"""The season numbers on a player's page: eight for each position, ranked among everyone at it.

The names and explanations are in js/nfl.js and js/people.js, in the same order.
"""
import pandas as pd


def rating(t):
    a = t.attempts
    part = [(t.completions / a - .3) * 5, (t.passing_yards / a - 3) * .25, t.passing_tds / a * 20, 2.375 - t.passing_interceptions / a * 25]
    return sum(x.clip(0, 2.375) for x in part) / 6 * 100


def skill(tot, team_games):
    """name: (value, lower is better, the least work needed to be ranked on it)"""
    throws, runs, hands = tot.attempts >= 14 * team_games, tot.carries >= 6.25 * team_games, tot.receptions >= 1.875 * team_games
    out = {
        'QB': [(tot.passing_yards, 0, None), (tot.passing_tds, 0, None), (tot.passing_interceptions, 1, throws), (100 * tot.completions / tot.attempts, 0, throws), (tot.passing_yards / tot.attempts, 0, throws), (rating(tot), 0, throws), (tot.rushing_yards, 0, None), (tot.rushing_tds, 0, None)],
        'RB': [(tot.rushing_yards, 0, None), (tot.rushing_tds, 0, None), (tot.carries, 0, None), (tot.rushing_yards / tot.carries, 0, runs), (tot.rushing_first_downs, 0, None), (tot.receptions, 0, None), (tot.receiving_yards, 0, None), (tot.fumbles_lost_total, 1, runs)],
        'WR': [(tot.receiving_yards, 0, None), (tot.receptions, 0, None), (tot.receiving_tds, 0, None), (tot.targets, 0, None), (100 * tot.receptions / tot.targets, 0, hands), (tot.receiving_yards / tot.receptions, 0, hands), (tot.receiving_yards_after_catch, 0, None), (tot.receiving_first_downs, 0, None)]}
    out['TE'] = out['WR']
    return out


def others(tot, team_games):
    """Defenders, kickers, punters and linemen. `tot` also needs snaps on offense, defense and special teams (off, dfn, st) and the share of the offense's snaps (share)."""
    kicks, punts, regular = tot.fg_att >= .9 * team_games, tot.pt_att >= 2 * team_games, tot.share >= 50
    d = dict(tackles=(tot.tackles, 0, None), sacks=(tot.def_sacks, 0, None), loss=(tot.def_tackles_for_loss, 0, None), hits=(tot.def_qb_hits, 0, None),
             picks=(tot.def_interceptions, 0, None), passes=(tot.def_pass_defended, 0, None), forced=(tot.def_fumbles_forced, 0, None), snaps=(tot.dfn, 0, None))
    return {
        'DL': [d[k] for k in ('sacks', 'hits', 'loss', 'tackles', 'forced', 'passes', 'picks', 'snaps')],
        'LB': [d[k] for k in ('tackles', 'loss', 'sacks', 'hits', 'picks', 'passes', 'forced', 'snaps')],
        'DB': [d[k] for k in ('picks', 'passes', 'tackles', 'loss', 'sacks', 'forced', 'hits', 'snaps')],
        'K': [(tot.fg_made, 0, None), (100 * tot.fg_made / tot.fg_att, 0, kicks), (3 * tot.fg_made + tot.pat_made, 0, None), (tot.fg_far, 0, None), (tot.fg_made_50_59 + tot.fg_made_60_, 0, None), (tot.fg_made_40_49, 0, None), (tot.pat_made, 0, None), (100 * tot.pat_made / tot.pat_att, 0, kicks)],
        'P': [(tot.pt_yards / tot.pt_att, 0, punts), (tot.pt_net_yards / tot.pt_att, 0, punts), (tot.pt_inside_20, 0, None), (100 * tot.pt_inside_20 / tot.pt_att, 0, punts), (tot.pt_att, 0, None), (tot.pt_far, 0, None), (tot.pt_touchback, 1, punts), (tot.pt_return_yards, 1, punts)],
        'OL': [(tot.off, 0, None), (tot.share, 0, None), (tot.penalties, 1, regular), (tot.st, 0, None)],
        'LS': [(tot.st, 0, None), (tot.tackles, 0, None)]}


def ranked(lines, pos):
    """For each position its eight columns, as (value, rank, how many are ranked when not everyone is)."""
    out = {}
    for k, l in lines.items():
        out[k] = []
        for v, low, enough in l:
            v = v[pos == k].round(4)
            v2 = v[enough[v.index]] if enough is not None else v
            out[k].append((v, v2.rank(ascending=bool(low), method='min'), len(v2) if enough is not None else 0))
    return out


cell = lambda i, v, rk, size: [0 if pd.isna(v.get(i)) else round(float(v[i]), 2), int(rk.get(i, 0)), size]
