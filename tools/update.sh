#!/bin/sh
# Refresh the site's data: sh tools/update.sh [year]
# Nothing on the site changes unless the download, the maths, the checks and every page are fine.
set -e
year=${1:-2026}
work=$(mktemp -d)
mkdir "$work/old"
cp -r js/stats.js js/league.js js/advanced.js js/roster.js js/injurylist.js js/teams js/games index.html "$work/old/"
back() { cp "$work/old/stats.js" "$work/old/league.js" "$work/old/advanced.js" "$work/old/roster.js" "$work/old/injurylist.js" js/; rm -rf js/teams js/games; cp -r "$work/old/teams" "$work/old/games" js/; cp "$work/old/index.html" index.html; rm -rf "$work"; echo 'Kept the old data.'; exit 1; }
trap back EXIT
[ -n "$DATA" ] || { DATA="$work/data"; sh tools/fetch.sh "$DATA" "$year"; }
python3 tools/export.py "$DATA" "$year"
python3 -W ignore tools/league.py "$DATA" "$year"
node tools/clinch.js
python3 tools/advanced.py "$DATA" "$year"
python3 -W ignore tools/roster.py "$DATA" "$year"
python3 tools/gate.py "$work/old"
# Every file gets its own version, so a phone never mixes a new data file with an old page script.
for f in $(grep -oE '(js|css)/[a-z]+\.(js|css)' index.html | sort -u); do sed -i "s|\"$f[^\"]*\"|\"$f?v=$(sha1sum $f | cut -c1-8)\"|" index.html; done
FACTS=js/facts.json node tools/smoke.js .
trap - EXIT
# The morning job commits what is staged. The schedule on the main branch does not know these files, so they are staged here.
[ -z "$GITHUB_ACTIONS" ] || git add js/roster.js js/injurylist.js js/teams js/games
rm -rf "$work"
