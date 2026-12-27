#!/bin/sh
# Download one season's nflverse files: sh tools/fetch.sh <folder> <year>
set -e
base=https://github.com/nflverse/nflverse-data/releases/download
mkdir -p "$1"
get() { curl -sSfL --retry 3 -o "$1" "$2"; }
get "$1/stats_player_week_$2.csv.gz" "$base/stats_player/stats_player_week_$2.csv.gz"
get "$1/play_by_play_$2.csv.gz" "$base/pbp/play_by_play_$2.csv.gz"
get "$1/snap_counts_$2.csv.gz" "$base/snap_counts/snap_counts_$2.csv.gz"
get "$1/injuries_$2.csv" "$base/injuries/injuries_$2.csv"
get "$1/roster_weekly_$2.csv" "$base/weekly_rosters/roster_weekly_$2.csv"
get "$1/ftn_charting_$2.csv" "$base/ftn_charting/ftn_charting_$2.csv"
get "$1/players.csv" "$base/players/players.csv"
get "$1/games.csv" https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
