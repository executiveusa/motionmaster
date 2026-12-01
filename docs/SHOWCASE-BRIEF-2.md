# The second wave — twelve style recipes, rendered

**This is the source of truth for this work. Read it, then follow it exactly.**

The home page now shows a **collection**: films the house rendered, and a
catalogue of style recipes vendored from openmotion. The catalogue is the
taxonomy of "styles of video" — but a recipe is a *direction*, and a
direction is not an example. Twelve of the recipes are still only words on
a page.

**This wave renders twelve of them.** After it, the collection has films that
came from the recipes, the recipes that have a film say **Rendered**, and the
rest say **Recipe** — honestly, because they have not been rendered yet.

## The twelve, and where their recipe is

Read each recipe before you write its composition. The recipe is the
direction: the palette, the type treatment, the beat structure, and — most
important — the **Avoid** list. A composition that ignores its own recipe's
avoid-list is not that style.

| id | recipe file |
|---|---|
| `bold-type-poster` | `vendor/openmotion/style-skills/openmotion-bold-type-poster/SKILL.md` |
| `cinematic-logo` | `vendor/openmotion/style-skills/openmotion-cinematic-logo/SKILL.md` |
| `paper-collage-explainer` | `vendor/openmotion/style-skills/openmotion-paper-collage-explainer/SKILL.md` |
| `retro-print-poster` | `vendor/openmotion/style-skills/openmotion-retro-print-poster/SKILL.md` |
| `monochrome-magazine` | `vendor/openmotion/style-skills/openmotion-monochrome-magazine/SKILL.md` |
| `whiteboard-marker` | `vendor/openmotion/style-skills/openmotion-whiteboard-marker/SKILL.md` |
| `isometric-card-flight` | `vendor/openmotion/style-skills/openmotion-isometric-card-flight/SKILL.md` |
| `liquid-blob` | `vendor/openmotion/style-skills/openmotion-liquid-blob/SKILL.md` |
| `flat-lay-product` | `vendor/openmotion/style-skills/openmotion-flat-lay-product/SKILL.md` |
| `editorial-poster` | `vendor/openmotion/style-skills/openmotion-editorial-poster/SKILL.md` |
| `coral-title-cards` | `vendor/openmotion/style-skills/openmotion-coral-title-cards/SKILL.md` |
| `ring-mask-reveal` | `vendor/openmotion/style-skills/openmotion-ring-mask-reveal/SKILL.md` |

## The house rules still apply — and they win

Read `docs/SHOWCASE-BRIEF.md` in full. It is the house's rules: the file
format, the variables, the layout markers, the gate, the render command, the
poster command. **The house's palette beats the recipe's palette.**

The recipes come from a different house with a different palette. Where a
recipe names a colour the house forbids — indigo, violet, blue, teal, green,
or a gradient that fights the accent — **use the house's palette instead and
keep the recipe's structure**. The recipe says its palette values are
"starting points" and that a supplied brand kit wins. The house's kit is
supplied.

The house palette:

| role | value |
|---|---|
| canvas | `#0D0D0D` |
| foreground | `#F5F5F2` |
| accent | `#FF4A1C` — **never a surface**: a rule, a number, an active word, a marker |
| muted | `#8A8A85` |
| paper (where the recipe is a paper style) | `#F2EFE6` with ink `#1A1714` |

Everything else in the house brief holds: one file, `data-composition-variables`
with sensible defaults, deterministic and seekable (no `Math.random`, no
`Date.now`, no async timeline building, no infinite loops), type at least
2.6 % of the short side, frame zero carries the claim, `data-layout-ignore`
and `data-layout-allow-overlap` where the layout gate needs them, and no
slop — no eyebrow labels, no three-things-in-a-row, no fake logos, no fake
statistics, no fake testimonials.

**A recipe that needs an asset the house does not have is a recipe you
cannot render.** Skip the asset: build the shot from shapes and type instead
of importing a photo, a logo or a texture. If the recipe's identity depends
on a specific photo, change the shot so the identity survives without it.

## Where things go

- Composition: `studio/compositions/showcase/<id>/index.html`
- Film: `studio/compositions/showcase/<id>/film.mp4`
- Poster: `studio/compositions/showcase/<id>/poster.jpg`
- **Metadata**: `studio/compositions/showcase/<id>/meta.json` — see below.

`meta.json` is how the page describes the film. The lead writes those, so
**do not write `meta.json`** — but do make sure your composition is
self-describing enough that the metadata can be written from it: put the
title in the `data-composition-variables` as `headline`, and make the
defaults say what the film is about.

```json
{
  "title": "Bold type poster",
  "family": "motion-graphics",
  "role": "typography",
  "description": "One sentence saying what the film does, in plain words.",
  "prompt": "The prompt that would rebuild this film, with the beats and the copy."
}
```

The lead will write those. Your job is the composition, the film, the poster,
and the gate.

## Render and check

```bash
cd /workspace/motion-master
export HYPERFRAMES_BROWSER_PATH=/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell
generator/render.sh studio/compositions/showcase/<id> studio/compositions/showcase/<id>/film.mp4 -f 30

ffmpeg -nostdin -v error -ss <half the duration> -i studio/compositions/showcase/<id>/film.mp4 \
  -frames:v 1 -q:v 3 studio/compositions/showcase/<id>/poster.jpg

node scripts/house-gate-probe.mjs studio/compositions/showcase/<id>
```

**Zero errors from the gate is the bar.** Fix the composition and re-render
until it says so. Then look at the first frame and a late frame yourself and
read them as pictures — frame zero must carry the claim, and no text may be
clipped.

## HARD CONSTRAINTS

- Touch ONLY `studio/compositions/showcase/<your four ids>/` and nothing else
  in the repo. Other agents are working in sibling directories right now.
- Do NOT run git add, git commit, git push, or any git write command.
- Do NOT write `meta.json` — the lead owns it.
- Do NOT modify the brief, the gate script, the house library builder or any
  file outside your four directories.
- Deterministic and seekable. No blue, teal, green, purple or indigo.

## What to report back

For each of your four: id, canvas + duration, render seconds, the gate's
error/warning counts, the variables with their defaults, **the palette you
actually used and which recipe colour you replaced and why**, and one plain
sentence describing what the film does. If you could not render a style
faithfully, say so plainly and explain what you compromised — do not quietly
ship something that is not that style.
