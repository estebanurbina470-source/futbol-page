# futbol-page: NFL fantasy stats chat

A clickable prototype of a fantasy football site. The main screen is a chat that breaks a player down one stat at a time. Each stat moves a ball along a field toward Start or Sit. "Downfield" is a placeholder name.

It replays Sunday, December 21, 2025. The stats are real and stop at that morning, and the live screen steps through real third-quarter plays. The two fantasy teams are made up.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Typed open questions are answered by Claude only when the page is opened as a Claude artifact.

## Files

- `js/data.js`: the name, scoring rules, team colours and stat explanations.
- `js/stats.js`: players, stats and plays, made by `tools/export.py`. A licensed data feed would replace this.
- `tools/`: works out the six stats from nflverse files.
- `js/app.js`: rankings, the start or sit call, the field and charts, the chat, the lineup and the live screen.
- `js/art.js`: the player figures and stadium. Original drawings, coloured by position, with no real uniforms, logos or likenesses.
- `css/site.css`: the design, with colours and fonts at the top.

## Data credit

Stats and plays come from [nflverse](https://github.com/nflverse/nflverse-data) (CC BY 4.0). Snap counts and pass plays on the field come from FTN Data via nflverse (CC BY-SA 4.0), so `js/stats.js` is shared under CC BY-SA 4.0. The figures were combined and summarised from the originals.

## Before real use

Tested on Weeks 7 to 18 of 2025, the start or sit call does about as well as recent scoring alone, so the weights in `data.js` need work. Live data, accounts, league sync, and rights to team logos and player photos are not included.
