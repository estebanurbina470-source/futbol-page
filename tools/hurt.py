"""What a fantasy reader has to know about a player's health before the game. Used by tools/export.py.

In this order: this week's official report, then a note from tools/news.json, then whether he missed last week's game.
"""
import json
import pathlib
import pandas as pd
import injuries

REST = ('Rest', 'Personal', 'Not injury related')


def injury_only(text):
    """'Ankle, personal' becomes 'Ankle'. A day of rest alone stays as it is."""
    return ', '.join(x for x in text.split(', ') if x.capitalize() not in REST) or text


class Notes:
    def __init__(self, folder, year, week, fixtures):
        d = pd.read_csv(f'{folder}/injuries_{year}.csv')
        d['what'] = [injury_only(injuries.words(a, b, c, e)) for a, b, c, e in zip(d.report_primary_injury, d.report_secondary_injury, d.practice_primary_injury, d.practice_secondary_injury)]
        at = lambda w: d[d.week == w].drop_duplicates('gsis_id', keep='last').set_index('gsis_id')
        self.week, self.now, self.before = week, at(week), at(week - 1)
        self.listed = set(self.now.team)
        s = pd.read_csv(f'{folder}/snap_counts_{year}.csv.gz')
        ids = pd.read_csv(f'{folder}/players.csv', usecols=['gsis_id', 'pfr_id'], low_memory=False).dropna().set_index('pfr_id').gsis_id
        s = s[s.week == week - 1]
        self.counted, self.played = set(s.team), set(s[s[['offense_snaps', 'defense_snaps', 'st_snaps']].sum(axis=1) > 0].pfr_player_id.map(ids).dropna())
        f = pathlib.Path(__file__).with_name('news.json')
        self.news = {n['player']: n for n in json.loads(f.read_text())['notes'] if n['season'] == year and n['week'] == week}

    def of(self, i, page, team):
        """(why he is out, or '' and a short warning, or '')"""
        small = lambda v: v if v.startswith('Achilles') else v[0].lower() + v[1:]
        plus = lambda text, what: f'{text}, {small(what)}' if what and what not in REST else text
        if i in self.now.index:
            r = self.now.loc[i]
            if r.report_status == 'Out': return 'Out', ''
            if r.report_status in ('Questionable', 'Doubtful'): return '', plus(r.report_status, r.what)
            if r.what in REST: return '', ''
            return '', {0: plus('Missed practice', r.what), 1: plus('Limited in practice', r.what)}.get(injuries.PRACTICE.get(r.practice_status), '')
        if page in self.news:
            n = self.news[page]
            return ('Out', '') if n['status'] == 'Out' else ('', n['note'])
        if team not in self.listed and team in self.counted and i in self.before.index and i not in self.played and self.before.loc[i].what not in REST:
            return '', plus(f'Missed Week {self.week - 1}', self.before.loc[i].what)
        return '', ''
