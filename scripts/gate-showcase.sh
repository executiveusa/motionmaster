#!/usr/bin/env bash
# Run the house gate over every showcase composition, one at a time.
#
#   bash scripts/gate-showcase.sh
#
# The gate is the product, so the house's own films are gated the same way
# every other film is gated: `hyperframes check` on the composition that is
# actually shipped, with its own copy, not a copy filled with a neutral
# brief. Chrome is killed between films so no film inherits the last one's
# state.
set -uo pipefail
cd "$(dirname "$0")/.."
export HYPERFRAMES_BROWSER_PATH="${HYPERFRAMES_BROWSER_PATH:-/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell}"
ROOT="$PWD/studio/compositions/showcase"

failed=0
for dir in "$ROOT"/*/; do
  id=$(basename "$dir")
  [ -f "$dir/index.html" ] || continue
  pkill -f chrome-headless-shell 2>/dev/null
  sleep 1
  out=$(bash generator/hf.sh check "$dir" 2>&1)
  if printf '%s' "$out" | grep -q "Check passed"; then
    echo "PASS  $id"
  else
    echo "FAIL  $id"
    printf '%s\n' "$out" | grep -E "⚠|✗|error" | head -6
    failed=$((failed + 1))
  fi
done
pkill -f chrome-headless-shell 2>/dev/null
echo "showcase gate: ${failed} failed"
exit $((failed > 0))
