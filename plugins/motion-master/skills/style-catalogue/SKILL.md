---
name: style-catalogue
description: >
  The house's catalogue of styles — 104 directions and the films that render
  them. Use when asked what styles are available, what a style looks like,
  which style fits a brief, how to make a film in a particular style, how to
  build a title card or a poster or an explainer or a UGC-style video or a
  Meta or Google ad, or when asked to see the house's examples and remixed
  them. Covers the catalogue, the rendered films, the house palette that
  overrides a recipe's palette, and the gate every film passes.
---

# Style catalogue — a direction, and the film that renders it

## The difference that matters

A **recipe** is a direction: a palette, a type treatment, a beat structure,
and a list of what to avoid. A **film** is the rendered result. The house
keeps both, and it says which is which, because a recipe on a page is a
promise and a film is a proof.

```bash
node scripts/build-style-catalogue.mjs   # rebuild the catalogue from disk
```

The catalogue is built from the vendored recipes, never hand-written, so it
cannot drift from what is actually vendored. It lands in `studio/styles.json`,
and the page reads it through `site/public/showcase.json`.

## Where the recipes came from

104 style directions, vendored from **openmotion**
(https://github.com/nexu-io/openmotion, Apache-2.0) into
`vendor/openmotion/style-skills/`. Each one is a `SKILL.md` with a palette,
a beat structure, an **Avoid** list and a **Review** list.

`vendor/openmotion/UPSTREAM.md` says what was taken, what was left behind and
why. Read it before you use anything in there.

## The house palette wins

The recipes come from a different house with a different palette. **Where a
recipe names a colour the house forbids — indigo, violet, blue, teal, green,
or a gradient that fights the accent — use the house's palette and keep the
recipe's structure.** The recipes say their palette values are starting points
and that a supplied brand kit wins. The house's kit is supplied.

| role | value |
|---|---|
| canvas | `#0D0D0D` |
| foreground | `#F5F5F2` |
| accent | `#FF4A1C` — **never a surface**: a rule, a number, an active word, a marker |
| muted | `#8A8A85` |
| paper (paper styles) | `#F2EFE6` with ink `#1A1714` |

The accent is the one thing that never changes. It is not a button, not a
panel, not a gradient — it is the thing that says *this one, here, now*.

## Picking a style for a brief

1. **What is the shot for?** `studio/templates.json` lists every house scene
   with the **shot role** it serves — `opening`, `typography`, `data`,
   `ui-entrance`, `product`, `outro`, `rhythm`, `camera`, `interaction`,
   `transition`, `effects` — and the content variables it exposes.
2. **What does the recipe say it is for?** Every recipe has a `Use for:`
   line. Read it before you choose.
3. **What does it say to avoid?** The avoid-list is part of the style. A
   composition that ignores its own recipe's avoid-list is not that style.

```bash
# the house scenes, by role
curl -s http://127.0.0.1:8787/api/v1/scenes?role=data | head -c 400

# one scene in full, with its variables
curl -s http://127.0.0.1:8787/api/v1/scenes/<id>
```

## Rendering one

A composition is one file: `studio/compositions/showcase/<id>/index.html`,
with `data-composition-variables` on the `<html>` element, a `#root` with
`data-composition-id`, `data-width`, `data-height` and `data-duration`, and
a paused GSAP timeline seeked to zero.

```bash
export HYPERFRAMES_BROWSER_PATH=/path/to/chrome
generator/render.sh studio/compositions/showcase/<id> studio/compositions/showcase/<id>/film.mp4 -f 30
node scripts/house-gate-probe.mjs studio/compositions/showcase/<id>
```

**The house gate is not advice.** Contrast, the type floor, occlusion,
overlap, the motion budget, and a claim on frame zero. A film that fails the
gate is not published, and a film with an empty first frame does not ship:
the first frame is the thumbnail, and the thumbnail has to carry the claim.

## The rules that make it look like the house

- One file, deterministic, seekable. No `Math.random`, no `Date.now`, no
  async timeline building, no infinite loops.
- Everything that changes from client to client is a variable, with a
  sensible default, so opening the file gives a finished piece.
- Type at least **2.6 % of the short side**. On 1080 that is 28 px; on 1920,
  50 px.
- One idea per film. A showcase example exists to show one style well.
- Frame zero carries the claim.
- No slop: no eyebrow labels, no three-things-in-a-row, no fake logos, no
  fake statistics, no fake testimonials, and **no monospace as a costume** —
  monospace is for values.

## The four families the house renders

| family | what it is | canvas |
|---|---|---|
| Motion graphics | title cards, product reveals, data stories, explainers, quote cards, manifestos | 16:9 |
| UGC | caption-led vertical ads: the hook in the first second, jump cuts, a product in frame | 9:16 |
| Meta ads | composed at the placement's own size — hook, proof, CTA, price | 9:16 and 1:1 |
| Google ads | a lockup, a headline, two lines of copy, a button that fills | 1:1 |

The UGC family is code-drawn: there is no real person in those films, and the
copy and the page say so. **Never claim real footage.**

## Remixing

The home page has a **Remix** button on every film. It opens the project
editor with the film's title and its prompt already in the form, so the next
thing the visitor does is make their own version. The compositions are in the
repository, so the remix can start from the code as well as the brief.
