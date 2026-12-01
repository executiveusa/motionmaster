#!/usr/bin/env bash
# Regenerate showcase posters from the rendered film.
# The poster frame is read from the file, never invented: it is a real frame
# of the film, taken at a point where the composition has settled.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD/studio/compositions/showcase"
# Poster offsets (seconds) per composition. A poster must show the claim or
# the subject of the film, not a transition between two states.
declare -A AT=(
  [bold-type-poster]=2.5
  [cinematic-logo]=3.5
  [coral-title-cards]=6.2
  [data-story]=3.8
  [editorial-poster]=7.0
  [explainer-ui]=4.0
  [flat-lay-product]=5.6
  [google-display]=2.4
  [isometric-card-flight]=6.3
  [liquid-blob]=5.5
  [manifesto]=3.2
  [meta-ad-square]=3.0
  [meta-ad-vertical]=3.6
  [monochrome-magazine]=4.4
  [paper-collage-explainer]=7.4
  [product-reveal]=3.4
  [quote-card]=2.8
  [retro-print-poster]=3.2
  [title-card]=2.6
  [ugc-caption-ad]=4.8
  [ugc-pov]=5.0
  [ugc-slomo]=2.8
  [whiteboard-marker]=5.6
)
made=0
kept=0
force=0
for arg in "$@"; do
  [ "$arg" = "--force" ] && force=1
done
for dir in "$ROOT"/*/; do
  id=$(basename "$dir")
  film="$dir/film.mp4"
  poster="$dir/poster.jpg"
  [ -f "$film" ] || continue
  # Only (re)write a poster that is missing, or whose film is newer than the
  # poster it was cut from. An existing poster is left alone. --force cuts
  # every poster again, which is what to do after the offsets change.
  if [ "$force" -eq 0 ] && [ -f "$poster" ] && [ "$poster" -nt "$film" ]; then
    kept=$((kept + 1))
    continue
  fi
  at=${AT[$id]:-3.0}
  ffmpeg -nostdin -v error -y -ss "$at" -i "$film" -frames:v 1 -q:v 3 "$poster"
  echo "poster  $id  @${at}s"
  made=$((made + 1))
done
echo "posters: $made written, $kept kept"
