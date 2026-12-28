#!/bin/sh
# Refresh the site's data: sh tools/update.sh [year]
# Nothing on the site changes unless the download, the maths, the checks and every page are fine.
set -e
year=${1:-2026}
work=$(mktemp -d)
mkdir "$work/old"
cp js/stats.js js/league.js js/advanced.js index.html "$work/old/"
back() { cp "$work/old/stats.js" "$work/old/league.js" "$work/old/advanced.js" js/; cp "$work/old/index.html" index.html; rm -rf "$work"; echo 'Kept the old data.'; exit 1; }
trap back EXIT
[ -n "$DATA" ] || { DATA="$work/data"; sh tools/fetch.sh "$DATA" "$year"; }
python3 tools/export.py "$DATA" "$year"
python3 -W ignore tools/league.py "$DATA" "$year"
python3 tools/advanced.py "$DATA" "$year"
python3 tools/gate.py "$work/old"
# A new address for each version, so a browser never mixes old and new files.
for f in stats league advanced; do sed -i "s|js/$f\.js[^\"]*\"|js/$f.js?v=$(sha1sum js/$f.js | cut -c1-8)\"|" index.html; done
FACTS=js/facts.json node tools/smoke.js .
trap - EXIT
rm -rf "$work"
