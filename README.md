# futbol-page: NFL fantasy stats site

A clickable prototype of a fantasy football site: rankings, matchups, scores, a team page, and a page for each of 176 players. On a player's page an analyst chat explains six stats one at a time and builds them into a score. "The Playcaller" is the working name; it has not had a trademark check.

It covers the week being played in the 2026 season. The six stats run through the last complete week, and scores are final scores only; nothing on the site is live. The two fantasy teams are made up.

An earlier version with cartoon players and a football field is at commit `37c62c7`. The lighter look before team colours is at `4b3485c`. The version that replays Week 16 of 2025 play by play is at `9e7e9d5`.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Typed open questions are answered by Claude only when the page is opened as a Claude artifact.

## Files

- `js/data.js`: the name, scoring rules, team colours and stat explanations.
- `js/leagues.js`: accounts and leagues with friends. On the addresses in `LIVE.hosts` it uses Supabase through `js/vendor/supabase.js` (supabase-js 2.121.0, MIT). Anywhere else it is a preview that saves in the browser only.
- `supabase/migrations/`: the database, with the rules for who can see and change what.
- `js/photos.js` and `img/players/`: player photos and their credits.
- `js/stats.js`: players, stats and scores, made by `tools/export.py`.
- `js/advanced.js`: advanced stats, made by `tools/advanced.py` from nflverse play-by-play and FTN Data charting. Shared under CC BY-SA 4.0. `js/deep.js` explains and draws them.
- `tools/stats.py`: works out the six stats and the score. `tools/check.py` tests the score on a season.
- `js/app.js`: the score, charts, analyst chat and pages.
- `img/`: the logo.
- `css/site.css`: the design, with colours and fonts at the top.

## Update the stats

```
sh tools/fetch.sh data 2026
python3 tools/export.py data 2026
python3 tools/advanced.py data 2026
```

This needs Python with pandas and takes about a minute. It picks the first week that still has a game to play. Run it on Tuesday or later for the new week, and again before Sunday for the latest injury report. Pro Football Reference snap counts and nflverse stats usually arrive the day after a game.

## Data credit

Stats and scores come from [nflverse](https://github.com/nflverse/nflverse-data) (CC BY 4.0), with snap counts from Pro Football Reference via nflverse. The numbers were combined and summarised from the originals.

Player photos come from Wikimedia Commons under Creative Commons licenses or the public domain, cropped to one shape. Each photo's author, license and source page is in `js/photos.js` and on the site's About page. They keep their own licenses.

## Before real use

The weights were fitted on 2022 to 2024. On 2025, which was kept out, the score ranked 61.9% of same-position pairs right, against 61.3% for a six-game average. Live data, accounts, league sync, and rights to team logos and player photos are not included.
