#!/usr/bin/env bash
# Re-render the showcase films whose source changed, then cut their posters.
#
#   bash scripts/rerender-showcase.sh [id ...]
#
# The films are rendered one at a time on purpose: this machine has two
# cores, and two Chrome instances at once is slower than one and less
# reliable. Chrome is killed between films so no render inherits the last
# one's state.
set -uo pipefail
cd "$(dirname "$0")/.."
export HYPERFRAMES_BROWSER_PATH="${HYPERFRAMES_BROWSER_PATH:-/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell}"
ROOT="$PWD/studio/compositions/showcase"

ids=("$@")
if [ ${#ids[@]} -eq 0 ]; then
  mapfile -t ids < <(ls "$ROOT")
fi

failed=0
for id in "${ids[@]}"; do
  dir="$ROOT/$id"
  [ -d "$dir" ] || { echo "skip $id (no directory)"; continue; }
  pkill -f chrome-headless-shell 2>/dev/null
  sleep 1
  if generator/render.sh "$dir" "$dir/film.mp4" -f 30 >"/tmp/render-$id.log" 2>&1; then
    echo "rendered $id"
  else
    echo "FAILED  $id — see /tmp/render-$id.log"
    tail -12 "/tmp/render-$id.log"
    failed=$((failed + 1))
    continue
  fi
done
pkill -f chrome-headless-shell 2>/dev/null
echo "rerender done — ${#ids[@]} requested, $failed failed"
exit $((failed > 0))
