# futbol-page: NFL fantasy stats site

A clickable prototype of a fantasy football site: rankings, matchups, scores, a team page, and a page for each of 176 players. On a player's page an analyst chat explains six stats one at a time and builds them into a score. "The Playcaller" is the working name; it has not had a trademark check.

It replays Sunday, December 21, 2025. The stats are real and stop at that morning, and the scores step through real third-quarter plays. The two fantasy teams are made up.

An earlier version with cartoon players and a football field is at commit `37c62c7`. The lighter look before team colours is at `4b3485c`.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Typed open questions are answered by Claude only when the page is opened as a Claude artifact.

## Files

- `js/data.js`: the name, scoring rules, team colours, photo list and stat explanations.
- `tools/stats.py` works out the six stats and the score. `tools/check.py` tests the score on a season. The weights were fitted on 2022 to 2024; on 2025, which was kept out, the score ranked 61.9% of same-position pairs right against 61.3% for a six-game average.
- `js/stats.js`: players, stats and plays, made by `tools/export.py`. A licensed data feed would replace this.
- `tools/`: works out the six stats from nflverse files.
- `js/app.js`: the score, charts, analyst chat, pages and live scores.
- `img/`: the logo, and player photos we may show. To add one, put the file here and add its credit to `PHOTOS` in `data.js`.
- `css/site.css`: the design, with colours and fonts at the top.

## Data credit

Stats and plays come from [nflverse](https://github.com/nflverse/nflverse-data) (CC BY 4.0). Snap counts and pass plays on the field come from FTN Data via nflverse (CC BY-SA 4.0), so `js/stats.js` is shared under CC BY-SA 4.0. The numbers were combined and summarised from the originals.

The photo of Ashton Jeanty is by All-Pro Reels, [from Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ashton_Jeanty_-_2025_Raiders_vs_Commanders_(cropped).jpg), CC BY-SA 4.0, cropped.

## Before real use

Tested on Weeks 7 to 18 of 2025, the start or sit call does about as well as recent scoring alone, so the weights in `data.js` need work. Live data, accounts, league sync, and rights to team logos and player photos are not included.
