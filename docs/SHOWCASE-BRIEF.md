# The showcase brief — twelve real examples, one per style

**This is the source of truth for the work. Read it, then follow it exactly.**

Motion Master is a house. The house renders films from code, and every film
that ships passes a gate. This brief is for the **showcase compositions**: the
real, rendered examples that will sit on the public home page, one for each
style of video the house claims to make. No text descriptions pretending to be
examples. Real files, rendered, gated, playable.

## Where things go

- Composition source: `studio/compositions/showcase/<id>/index.html`
- Rendered film: `studio/compositions/showcase/<id>/film.mp4`
- Poster (a still from the film): `studio/compositions/showcase/<id>/poster.jpg`

One directory per composition. `index.html`, `film.mp4`, `poster.jpg`. Nothing
else. Do not touch any other file in the repository.

## The house rules — these are not negotiable

Read `studio/compositions/motion-library/AGENT_GUIDE.md` and
`studio/compositions/motion-library/SYSTEM.md` before you write a line, and
read one finished composition in full as your pattern:
`studio/compositions/motion-library/quote-card/index.html`.

1. **One file.** `index.html` is a complete HyperFrames composition: a
   `<html>` element carrying `data-composition-variables`, a `#root` element
   with `data-composition-id="main"`, `data-start`, `data-duration`,
   `data-width`, `data-height`, and GSAP driving a paused timeline that is
   seeked to 0.
2. **Deterministic and seekable.** No `Math.random()`, no `Date.now()`, no
   `setTimeout` to build the timeline, no infinite loops, no async asset
   loading. The render must be able to ask for frame 0 and frame 47 and get
   the same picture every time.
3. **Black canvas, one accent.** Background `#0D0D0D`. Foreground `#F5F5F2`.
   Accent `#FF5A1C` — **the accent is never a surface**: it is a rule, a
   number, an active word, a marker. Not a filled panel, not a background.
   Muted text `#8A8A85`. **No blue, no teal, no green, no purple, no indigo.**
   No gradients that fight the accent. No glassmorphism.
4. **Type.** House sans (the system stack the other compositions use) for
   everything; a monospace face only for values. Every piece of type must be
   at least **2.6 % of the short side** — on 1080 that is 28 px, on 1920 it is
   50 px. Most of your type will be far larger than the floor; small labels
   are the exception and must still clear it.
5. **Variables.** Every piece of content that changes from client to client is
   a variable on `data-composition-variables`: the headline, the numbers, the
   labels, the accent colour, the product name. Each one has a sensible
   default so that opening the file gives a finished piece, not a blank.
   Do **not** expose coordinates, easing curves or internal layout as
   variables — that is internal structure.
6. **Layout markers.** Elements that the layout gate must ignore carry
   `data-layout-ignore`. Two things that are genuinely meant to sit on top of
   each other carry `data-layout-allow-overlap`. The gate reads these and
   fails a composition that clips its own text or overlaps what it should not.
7. **One idea per film.** A showcase example exists to show one style well.
   It is not a summary of everything the house can do.
8. **No slop.** No numbered list of three things in a row. No eyebrow or
   kicker label above a headline. No "trusted by". No fake logos, no fake
   testimonials, no fake statistics, no fake user counts. If a number appears,
   it is a made-up placeholder for a demo — keep it obviously a placeholder
   (a product name, a duration, a percentage that is a demo value) and never
   dress it up as a real claim.
9. **Frame zero carries the claim.** The first frame must already carry the
   film's claim. The film may *build* on it, but it may not fade up from
   nothing. This is a hard rule: a film whose frame zero is blank does not ship.
10. **Motion explains.** Every movement must orient, confirm or delight. A
    scale that grows for no reason is decoration; a bar that grows to its
    value explains the value.

## The twelve styles

Each row is: id, canvas, length, what it must show, and the beats. The copy
below is the **default variable content** — write it into the variables as the
defaults, and you may vary the wording inside the composition if a beat needs
it, but keep the voice: plain, specific, no marketing adjectives.

### Family 1 — Motion graphics (16:9, 1920×1080)

1. **`title-card`** — 5.0 s. A title card.
   - Copy: headline "Make the film", sub "A launch title, built from code", accent rule.
   - Beats: the headline mask-reveals from the baseline (0.0–0.5); an accent
     rule draws left to right beneath it (0.35–0.75); the sub-line fades up
     (0.7–1.1); hold; at 4.2 the whole card lifts and fades (4.2–5.0).
2. **`product-reveal`** — 6.0 s. A product block assembles.
   - Copy: product "ACME coffee", descriptor "Slow mornings, delivered", three
     attribute labels (the kind of thing a product page states).
   - Beats: a masked panel wipes open to reveal the product block (0.0–0.8);
     the block settles with a short scale settle (0.6–1.1); each attribute
     label arrives in turn with its own small accent tick (1.4, 2.0, 2.6);
     the descriptor draws in as a mask reveal (3.2–3.9); hold; exit (5.4–6.0).
3. **`data-story`** — 6.5 s. A chart tells a story.
   - Copy: one headline, three bars with values and labels, one closing line.
   - Beats: the headline mask-reveals (0.0–0.5); the axis draws in (0.4–0.9);
     each bar grows to its value in turn, and the number on top counts up
     with it (1.0–3.2, stagger 0.35); the closing line fades up under a
     drawn accent rule (3.6–4.3); hold; exit.
4. **`explainer-ui`** — 7.0 s. A screen assembles.
   - Copy: a product screen drawn from shapes — a title bar, a row, a chart
     well, a button — with a callout line pointing at one element.
   - Beats: the frame draws in as a stroke (0.0–0.7); the title bar fills
     (0.6–1.0); the rows fade up in sequence (1.1–2.3); the chart well's
     bars grow (2.4–3.4); the callout line draws to its target and the
     callout text fades up (3.6–4.4); the button presses once (4.8); hold;
     exit.
5. **`quote-card`** — 5.0 s. A pull quote.
   - Copy: a quote of two short lines, an attribution line.
   - Beats: the accent rule draws across (0.0–0.6); the quote mask-reveals
     line by line (0.5–1.6); the attribution fades up (1.9–2.4); hold; exit.
6. **`manifesto`** — 5.5 s. A brand statement.
   - Copy: three short statements, one at a time.
   - Beats: each statement mask-reveals in turn, the previous one shrinking
     and fading as the next arrives (0.0, 1.6, 3.2); the accent rule grows
     behind the current line; hold; exit.

### Family 2 — UGC (9:16, 1080×1920)

These imitate the *shape* of a UGC ad — big burned-in captions, a hook in the
first second, jump cuts, a product in frame. They are code-drawn, so there is
no real person in them; **say so in the copy**: the captions carry it, and the
description on the page will say "code-drawn UGC-style". Never claim real
footage.

7. **`ugc-caption-ad`** — 6.0 s. A talking-head style caption ad.
   - Copy: a hook caption "I was tired of bad coffee", then "so I made a better
     one", then "ACME coffee". Big captions, bottom third, one word at a time
     highlighted in the accent.
   - Beats: caption one types on word by word (0.0–1.2), the highlighted word
     in accent; a hard cut on the beat (1.2); caption two (1.3–2.6); a cut
     (2.6); caption three (2.7–4.0); a product pack shape drops in (3.4–4.2);
     hold; exit.
8. **`ugc-slomo`** — 5.0 s. A slow-motion product moment.
   - Copy: a caption "wait for it", then a value line, then the product name.
   - Beats: a soft radial focus pull (0.0–1.0) as the caption lands (0.3–1.0);
     the product shape scales up in slow motion with the accent rule tracking
     its edge (1.2–3.0); the value line counts up (2.4–3.2); the caption
     clears; hold; exit.
9. **`ugc-pov`** — 5.5 s. A POV caption ad.
   - Copy: "POV: you finally found coffee that tastes like coffee" then
     "ACME coffee" then a short line.
   - Beats: caption in, big, one word highlighted (0.0–1.4); a quick zoom
     scale pulse on the product (1.5–2.0); the second caption replaces it
     (2.1–3.2); the third line fades up small (3.4–4.0); hold; exit.

### Family 3 — Meta ads

10. **`meta-ad-vertical`** — 6.0 s, 1080×1920. A Meta ad.
    - Copy: hook "Slow mornings, delivered", product "ACME coffee", price
      line, a CTA pill reading "Shop now".
    - Beats: the hook slams in (0.0–0.5) with a short shake settle; the
      product block rises (0.6–1.4); the price line mask-reveals (1.8–2.4);
      the CTA pill draws its outline then fills (2.8–3.6); hold; exit.
11. **`meta-ad-square`** — 5.0 s, 1080×1080. A Meta feed ad.
    - Copy: a headline, two lines of copy, a CTA pill, the product shape.
    - Beats: the product shape enters with a wipe (0.0–0.8); the headline
      mask-reveals (0.7–1.3); the copy lines fade up (1.5–2.3); the CTA pill
      fills (2.6–3.2); hold; exit.

### Family 4 — Google ads

12. **`google-display`** — 4.0 s, 1200×1200. A Google display ad.
    - Copy: a small logo lockup, a headline, two short lines of copy, a CTA
      button.
    - Beats: the lockup fades up (0.0–0.6); the headline mask-reveals
      (0.5–1.1); the copy lines fade up (1.2–1.9); the CTA button fills and
      settles (2.0–2.6); hold; exit.

## How to render

```bash
cd /workspace/motion-master
export HYPERFRAMES_BROWSER_PATH=/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell
generator/render.sh studio/compositions/showcase/<id> studio/compositions/showcase/<id>/film.mp4 -f 30
```

Then the poster — a still from the middle of the film, so the card shows the
piece rather than a black frame:

```bash
ffmpeg -nostdin -v error -ss <half the duration> -i studio/compositions/showcase/<id>/film.mp4 \
  -frames:v 1 -q:v 3 studio/compositions/showcase/<id>/poster.jpg
```

Render at the composition's own frame rate (30 fps) and its own canvas size.
**Every film is 16:9 or vertical or square as specified above — never crop a
frame of our own work.**

## Then check it, properly

```bash
node scripts/house-gate-probe.mjs studio/compositions/showcase/<id>
```

The probe prints what the house will not publish. **Zero errors is the bar.**
If the probe reports an error, fix the composition and re-render — do not
report a render that fails.

Then look at the film yourself: extract a frame at 0.0 s and one near the end
and read them as pictures. Frame zero must already carry the claim. If the
frame is empty, dark, or the text is clipped, the film is not done.

## What to report back

For each composition: the id, the canvas and duration, the render time, the
probe result (errors and warnings), the variable list with its defaults, and a
one-sentence description of what the film does — written as a caption a
visitor would read, no adjectives ("A bar grows to its value and the number
counts up with it", not "a beautiful data story").

If you had to break a rule above to make it work, say so plainly and explain
why. Do not silently soften a rule.
