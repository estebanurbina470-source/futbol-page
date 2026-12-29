# futbol-page: NFL fantasy stats site

A clickable prototype of a fantasy football site: rankings, matchups, scores, a team page, and a page for each of 176 players. On a player's page an analyst chat explains six stats one at a time and builds them into a score. "The Playcaller" is the working name; it has not had a trademark check.

It covers the week being played in the 2026 season. The six stats run through the last complete week, and scores are final scores only; nothing on the site is live. The two fantasy teams are made up. A visitor can pick a favorite team, which is kept in their browser, and the front page then opens with it.

An earlier version with cartoon players and a football field is at commit `37c62c7`. The lighter look before team colours is at `4b3485c`. The version that replays Week 16 of 2025 play by play is at `9e7e9d5`.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Typed open questions are answered by Claude only when the page is opened as a Claude artifact.

## Files

- `js/data.js`: the name, scoring rules, team colours and stat explanations.
- `js/leagues.js`: accounts and leagues with friends. On the addresses in `LIVE.hosts` it uses Supabase through `js/vendor/supabase.js` (supabase-js 2.121.0, MIT). Anywhere else it is a preview that saves in the browser only.
- `supabase/migrations/`: the database, with the rules for who can see and change what.
- `js/photos.js` and `img/players/`: player photos and their credits.
- `js/stats.js`: players, stats and scores, made by `tools/export.py`.
- `js/roster.js` and `js/teams/`: everyone on the 32 rosters, made by `tools/roster.py`. The first holds only names and loads after the page. A team's numbers and game logs load when one of its pages is opened. `js/people.js` draws the players and the coaches.
- `tools/coaches.py`: the head coaches, for `js/league.js` and the draft. The schedule file has not named interim coaches since 2024, so a change during a season needs a line in `INTERIM` there.
- `js/pool.js` and `supabase/players.sql`: who can be drafted, coaches included, made by `tools/pool.py`. Coaches are in every practice draft. For real leagues run `supabase/migrations/0004_coaches.sql` and then `supabase/players.sql` in the SQL editor, and set `COACHES_LIVE` in `js/leagues.js` to true.
- `js/advanced.js`: advanced stats, made by `tools/advanced.py` from nflverse play-by-play and FTN Data charting. Shared under CC BY-SA 4.0. `js/deep.js` explains and draws them.
- `tools/stats.py`: works out the six stats and the score. `tools/check.py` tests the score on a season.
- `js/bigplay.js`: the big play alert over the scores and the page of the play. `js/replay.js`: the 3D field, the lens and the cameras, with the routes of each play in `PLAYS`. `js/players.js`: the player's body, uniforms and poses; its shapes and recorded movement are in `js/vendor/player-1.js`, built by `tools/player/` (MakeHuman base mesh, CC0; CMU motion capture, free for commercial use with the acknowledgement on the play's page). They load `js/vendor/three-188.js` (three.js r188, MIT, only the parts used) when a play is opened. The alert hides by itself once its week is no longer the last finished one.
- `js/app.js`: the score, charts, analyst chat and pages. `SECTIONS` in it is the map of the site: the menus, the links on top of each section, the More page and the footer are all made from it, so a new page needs one line there.
- `js/injurylist.js`: the injury report and reserve lists, made by `tools/injuries.py` (called by `tools/roster.py`) from the nflverse injury and roster files. `js/injuries.js` draws them, and `injuriesOf(team)` gives the rows of one team.
- `img/`: the logo.
- `css/site.css`: the design, with colours and fonts at the top.

## Update the stats

`.github/workflows/update.yml` does this every morning. It runs `tools/update.sh`, which downloads the files, builds the data files, compares them with the ones on the site and opens every page. If anything fails, nothing is committed and the site keeps the data it has. GitHub runs the schedule only from the default branch, so the file has to be on `main` too.

To run it by hand: `sh tools/update.sh 2026`. It needs Python with pandas, and Node with Playwright.

- `tools/schedule.py` decides which games count as finished and when the site moves to the next week. A game counts once its score, plays and player stats all agree. The week changes once the snap counts and betting lines are in.
- `tools/gate.py` holds the checks on the numbers, `tools/smoke.js` the check on the pages.
- The year is set in `tools/update.sh`. The site covers the regular season only.

## Open questions with AI (off)

`supabase/functions/ask` answers typed questions with Claude. It is not deployed, and `ASK.on` in `js/app.js` is false. To switch it on: run `supabase/migrations/0003_ask.sql` in the SQL editor, deploy the function with JWT checks off, set the secrets named at the top of `index.ts` in Supabase, then set `ASK.on` to true. Limits: 4 questions a minute and 20 a day for each visitor, $5 a day and $80 a month for everyone. Past those, the site points people to the player and team pages.

## Data credit

Stats and scores come from [nflverse](https://github.com/nflverse/nflverse-data) (CC BY 4.0), with snap counts from Pro Football Reference via nflverse. The numbers were combined and summarised from the originals.

Player photos come from Wikimedia Commons under Creative Commons licenses or the public domain, cropped to one shape. Each photo's author, license and source page is in `js/photos.js` and on the site's About page. They keep their own licenses.

## Official logos and headshots (off)

The site can show licensed team logos and player headshots everywhere, but none are in this repository. To switch them on once the licenses are in place, add the `official/` folder and put `<script src="official/official.js"></script>` before `js/data.js` in `index.html`. Without it, `window.OFFICIAL` is empty and the site shows letter tags and the free photos.

## Before real use

The weights were fitted on 2022 to 2024. On 2025, which was kept out, the score ranked 61.9% of same-position pairs right, against 61.3% for a six-game average. Live data, accounts, league sync, and rights to team logos and player photos are not included.
