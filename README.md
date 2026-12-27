# futbol-page: NFL fantasy stats chat

A clickable prototype of a fantasy football site. The main screen is a chat that breaks a player down one stat at a time. Each stat moves a ball along a field toward Start or Sit. "Downfield" is a placeholder name.

Everything runs on **sample data**. Players, stats, schedules and scores are invented, and live plays are simulated.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Typed open questions are answered by Claude only when the page is opened as a Claude artifact.

## Files

- `js/data.js`: the name, scoring rules, stat explanations and sample players. Replace this with a licensed data feed.
- `js/app.js`: rankings, the start or sit call, the field and charts, the chat, the lineup and the live screen.
- `css/site.css`: the design, with colours and fonts at the top.

## Before real use

The yards each stat is worth (`weight` in `data.js`) are a first draft and need testing against past seasons. Accounts, league sync, real data, and rights to team logos and player photos are not included.
