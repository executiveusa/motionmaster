#!/usr/bin/env node
/**
 * write-showcase-meta.mjs — the metadata for the house's own compositions.
 *
 *   node scripts/write-showcase-meta.mjs
 *
 * A composition without metadata is a file the page cannot describe, so it
 * does not appear. The metadata is the title, the family, the plain
 * sentence that says what the film does, and the prompt that would rebuild
 * it — and it is written **here**, once, so the page and the API and the
 * catalogue all read the same words.
 *
 * A composition with no entry in this table is left alone. It is not given a
 * made-up title, and it is not written to the page.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SHOWCASE = join(ROOT, "studio", "compositions", "showcase");

const META = {
  "title-card": {
    title: "Title card",
    family: "motion-graphics",
    role: "opening",
    description:
      "A headline mask-reveals from the baseline, an accent rule draws under it, and the card lifts away.",
    prompt:
      "A 5s title card on a black canvas. The headline \"Make the film\" mask-reveals from the baseline " +
      "(0.0-0.5s). An accent rule draws left to right beneath it (0.35-0.75s). The sub-line \"A launch title, " +
      "built from code\" fades up (0.7-1.1s). Hold, then the whole card lifts and fades (4.2-5.0s). One accent, " +
      "hairline rules, no decoration.",
  },
  "product-reveal": {
    title: "Product reveal",
    family: "motion-graphics",
    role: "product",
    description:
      "A panel wipes open to the product, the block settles, and each attribute arrives with its own tick.",
    prompt:
      "A 6s product reveal on a black canvas. A masked panel wipes open to reveal the product block " +
      "\"ACME coffee\" (0.0-0.8s). The block settles with a short scale settle (0.6-1.1s). Three attribute labels " +
      "arrive in turn, each with a small accent tick (1.4s, 2.0s, 2.6s). The descriptor \"Slow mornings, delivered\" " +
      "draws in as a mask reveal (3.2-3.9s). Hold, then exit (5.4-6.0s). One accent, no decoration.",
  },
  "data-story": {
    title: "Data story",
    family: "motion-graphics",
    role: "data",
    description: "Three bars grow to their values, and the number on top counts up with each one.",
    prompt:
      "A 6.5s data story on a black canvas. One headline mask-reveals (0.0-0.5s). The axis draws in " +
      "(0.4-0.9s). Three bars grow to their values in turn, and the number on each counts up with it " +
      "(1.0-3.2s, 0.35s stagger). A closing line fades up under a drawn accent rule (3.6-4.3s). Hold, then exit. " +
      "One accent, tabular figures.",
  },
  "explainer-ui": {
    title: "Explainer",
    family: "motion-graphics",
    role: "ui-entrance",
    description:
      "A screen assembles piece by piece, then a callout draws to the one element that matters.",
    prompt:
      "A 7s explainer on a black canvas. A product screen drawn from shapes assembles: the frame strokes in " +
      "(0.0-0.7s), the title bar fills (0.6-1.0s), rows fade up in sequence (1.1-2.3s), the chart well's bars grow " +
      "(2.4-3.4s). A callout line draws to its target and the callout text fades up (3.6-4.4s). The button presses " +
      "once (4.8s). Hold, then exit. One accent.",
  },
  "quote-card": {
    title: "Quote card",
    family: "motion-graphics",
    role: "typography",
    description: "A rule draws across, the quote reveals line by line, and the attribution follows.",
    prompt:
      "A 5s quote card on a black canvas. An accent rule draws across (0.0-0.6s). A two-line quote mask-reveals " +
      "line by line (0.5-1.6s). The attribution fades up beneath it (1.9-2.4s). Hold, then exit. One accent, generous " +
      "margins, no decoration.",
  },
  "manifesto": {
    title: "Manifesto",
    family: "motion-graphics",
    role: "typography",
    description: "One statement at a time: each arrives, and the one before it steps back.",
    prompt:
      "A 5.5s manifesto on a black canvas. Three short statements, one at a time. Each mask-reveals in turn and the " +
      "previous one shrinks and fades as the next arrives (0.0s, 1.6s, 3.2s). An accent rule grows behind the current " +
      "line. Hold, then exit. One accent, no decoration.",
  },
  "ugc-caption-ad": {
    title: "Caption ad",
    family: "ugc",
    role: "ugc",
    description: "Big captions type on word by word, with the hook landing in the first second.",
    prompt:
      "A 6s UGC-style caption ad, 9:16. Burned-in captions, one word highlighted in the accent. Caption one " +
      "\"I was tired of bad coffee\" types on word by word (0.0-1.2s). A hard cut on the beat (1.2s). Caption two " +
      "\"so I made a better one\" (1.3-2.6s). A cut (2.6s). Caption three \"ACME coffee\" (2.7-4.0s). A product pack " +
      "shape drops in (3.4-4.2s). Hold, then exit. Code-drawn, no real person in frame.",
  },
  "ugc-slomo": {
    title: "Slow-motion moment",
    family: "ugc",
    role: "ugc",
    description: "A soft focus pull, then the product scales up in slow motion while a value counts.",
    prompt:
      "A 5s UGC-style slow-motion product moment, 9:16. A soft radial focus pull (0.0-1.0s) as the caption \"wait for " +
      "it\" lands (0.3-1.0s). The product shape scales up in slow motion with the accent rule tracking its edge " +
      "(1.2-3.0s). A value line counts up (2.4-3.2s). The caption clears. Hold, then exit. Code-drawn, no real footage.",
  },
  "ugc-pov": {
    title: "POV caption ad",
    family: "ugc",
    role: "ugc",
    description: "A POV caption lands, the frame pulses in, and the caption names the product.",
    prompt:
      "A 5.5s UGC-style POV caption ad, 9:16. Caption in, big, one word highlighted in the accent: \"POV: you finally " +
      "found coffee that tastes like coffee\" (0.0-1.4s). A quick zoom scale pulse on the product (1.5-2.0s). The " +
      "second caption replaces it, \"ACME coffee\" (2.1-3.2s). A third line fades up small (3.4-4.0s). Hold, then exit. " +
      "Code-drawn, no real footage.",
  },
  "meta-ad-vertical": {
    title: "Meta ad, vertical",
    family: "meta-ads",
    role: "ad",
    description: "The hook slams in, the product rises, the price reveals, and the button fills.",
    prompt:
      "A 6s Meta ad, 9:16. The hook \"Slow mornings, delivered\" slams in with a short shake settle (0.0-0.5s). The " +
      "product block for \"ACME coffee\" rises (0.6-1.4s). The price line mask-reveals (1.8-2.4s). The CTA pill draws its " +
      "outline then fills (2.8-3.6s). Hold, then exit. One accent, no clutter.",
  },
  "meta-ad-square": {
    title: "Meta ad, square",
    family: "meta-ads",
    role: "ad",
    description: "The product wipes in, the headline reveals, the copy fades up, the button fills.",
    prompt:
      "A 5s Meta feed ad, 1:1. The product shape enters with a wipe (0.0-0.8s). The headline mask-reveals " +
      "(0.7-1.3s). Two lines of copy fade up (1.5-2.3s). The CTA pill fills (2.6-3.2s). Hold, then exit. One accent, " +
      "room for the copy to breathe.",
  },
  "google-display": {
    title: "Google display",
    family: "google-ads",
    role: "ad",
    description: "A lockup, a headline, two lines of copy, and a button that fills and settles.",
    prompt:
      "A 4s Google display ad, 1200x1200. A small logo lockup fades up (0.0-0.6s). The headline mask-reveals " +
      "(0.5-1.1s). Two short lines of copy fade up (1.2-1.9s). The CTA button fills and settles (2.0-2.6s). Hold, " +
      "then exit. One accent, legible at small sizes.",
  },
};

/*
 * The styles the house rendered from the recipes.
 *
 * A recipe film has no hand-written entry above — the recipe itself says
 * what the style is, so the metadata is **derived from the recipe**: its own
 * description, its own beats, its own avoid-list. That way the page says
 * the same thing the recipe says, and the two cannot drift.
 */
const cataloguePath = join(ROOT, "studio", "styles.json");
if (existsSync(cataloguePath)) {
  const catalogue = JSON.parse(readFileSync(cataloguePath, "utf8"));
  for (const style of catalogue.styles ?? []) {
    const directory = join(SHOWCASE, style.id);
    if (!existsSync(join(directory, "index.html"))) continue;
    if (!existsSync(join(directory, "film.mp4"))) continue;
    if (existsSync(join(directory, "meta.json"))) continue;
    const beats = (style.motion ?? []).slice(0, 6);
    const prompt = [
      `A ${style.name.toLowerCase()} film, rendered from the house's recipe for that style.`,
      beats.length ? `The beats: ${beats.join(" ")}` : "",
      style.avoid?.length ? `Avoid: ${style.avoid.join(" ")}` : "",
      `The house palette, one accent, type at least 2.6% of the short side, and a claim on frame zero.`,
    ].filter(Boolean).join(" ");
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "meta.json"), JSON.stringify({
      title: style.name,
      family: "motion-graphics",
      role: "typography",
      description: style.description,
      prompt,
      recipe: style.source,
    }, null, 2) + "\n");
  }
}

/*
 * What the house's own render of a recipe film actually shows.
 *
 * The derived description above says what the recipe is *for*. The page
 * needs to say what the film *does*, and where the house's render departs
 * from the recipe, that departure is written down here rather than left
 * for someone to discover. A recipe is a direction; the film is a thing
 * with a frame count, and the two are not the same claim.
 */
const RECIPE_FILMS = {
  "bold-type-poster": {
    description:
      "One word at poster scale, an accent ring cutting through it, then a line of copy and the film's own measurements.",
    prompt:
      "A 5s bold type poster on a black canvas. The word \"CODE\" sets at poster scale and an accent ring draws over it " +
      "(0.0-0.8s). A rule draws under it, then the line \"Every film here is built from one file.\" mask-reveals " +
      "(0.6-1.4s). The film's own measurements land as a value line (1.5-2.2s). Hold, then exit. The accent is a ring " +
      "and a rule, never a panel.",
  },
  "cinematic-logo": {
    description:
      "Light is already in frame at the first frame: rays and dust, a mark drawn in light, then the wordmark resolving.",
    prompt:
      "A 7s cinematic logo on a black canvas. Open with light already in frame — rays and dust visible from frame one " +
      "(0.0s). The mark's outline is drawn in light over 1.2-1.8s, then filled with metal in 0.6s as the outline fades. " +
      "One lens streak fires as the fill lands. The wordmark resolves letter by letter from blur (120 ms stagger) and the " +
      "tagline follows 1s later. The camera eases from 110% to 100% across the whole shot and the final lock-up holds at " +
      "least 2s.",
  },
  "coral-title-cards": {
    description:
      "A coral title card sets the line, the app scene shows the real screen, the logo card lands, and three phones fan in.",
    prompt:
      "An 11s app launch in 9:16. A coral title card raises the line \"Brew it the same way.\" one word at a time " +
      "(0.05-0.8s) and holds. Hard cut to the app scene: the phone rises, the heading sets with one word in the accent " +
      "(1.75-2.6s), and the brew timer screen assembles (2.1-2.9s). A tap ripples on the button and the screen changes to " +
      "Done (3.3-3.9s). The coral logo card slides up over the app scene with the mark, the app name and the store line " +
      "(4.6-7.1s). It slides away and three phones fan in with the caption above (7.65s). The title card is the recipe's " +
      "own coral; the house accent stays on the key word, the check and the ripple.",
  },
  "editorial-poster": {
    description:
      "A magazine spread: a serif word takes the page, the issue marker and rules hold the grid, and a drawn mark closes it.",
    prompt:
      "An 8.5s editorial poster on paper. The issue marker sets at the top right and a hairline rule draws across the " +
      "page. The word \"Slow\" mask-reveals in a large serif (0.0-1.0s) with its standfirst and a rule beneath, then the " +
      "page turns to \"Steady\" with its own standfirst (4.7-6.0s). A small drawn mark and the house line close the spread. " +
      "One accent, used only for the small rules.",
  },
  "flat-lay-product": {
    description:
      "A top-down field of drawn parts: the kit assembles piece by piece, and each piece takes a number and a name.",
    prompt:
      "A 7s flat-lay product film on paper. The title \"ACME brew kit\" sets at the top left with an accent rule under it " +
      "(0.0-0.6s). Drawn parts — coffee bag, grinder, filter box — arrive one at a time (0.6-2.9s), each with a number " +
      "and a name. \"Price on request\" sets last (3.4-4.1s). Hold, then exit. Everything is drawn from shapes: there is no " +
      "photograph of a real product in this film.",
  },
  "isometric-card-flight": {
    description:
      "Cards fly in on a perspective stack and settle into one, and the last card carries the product name.",
    prompt:
      "A 7.4s isometric card flight on a black canvas. Cards fly in from off-frame on a perspective stack, each landing " +
      "with a short settle (0.0-4.3s), and the stack resolves to a single card carrying \"ACME notes\" with its standfirst " +
      "and an accent rule (4.8-5.6s). Hold, then exit. Every card is a drawn shape; no photograph is used.",
  },
  "liquid-blob": {
    description:
      "A shape swells and drifts, splits into three, and resolves into the product card it was hiding.",
    prompt:
      "A 7.4s liquid blob film on paper. A soft blob swells and drifts across the field (0.0-2.5s) under the line \"Shapes " +
      "that move\", splits into three (2.5-3.5s), and the field turns dark as the blob resolves into the product card " +
      "\"ACME planner\" with its standfirst (3.2-5.5s). Hold, then exit. The blob is drawn from shapes, not a 3D render.",
  },
  "monochrome-magazine": {
    description:
      "A black-and-white magazine cover where the one live word is the accent, and everything else stays out of the way.",
    prompt:
      "A 7.8s monochrome magazine cover. The masthead sets at the top left with the issue marker and folio at the top " +
      "right, separated by a hairline. The word \"KEYWORD\" sets enormous in the accent (0.0-1.0s), with \"Words as picture\" " +
      "and the standfirst beneath it. The accent appears once, on the active word. Hold, then exit.",
  },
  "paper-collage-explainer": {
    description:
      "Cut-paper shapes land on a paper field one layer at a time, until the stack is the whole point.",
    prompt:
      "An 8s paper collage explainer on paper. A cut-paper label \"PIECES ON THE BEAT\" and an accent strip land first " +
      "(0.0-0.7s). Cut shapes then arrive one layer at a time — a disc, an arch, a wave, a halftone square (0.7-3.3s) — " +
      "and the headline turns to \"EVERY LAYER SEPARATE\" (4.1-4.7s). The stack is complete and held (5.5-7.4s). Every " +
      "shape is cut from flat colour; nothing is photographed.",
  },
  "retro-print-poster": {
    description:
      "A two-colour riso poster: a halftone field, a black sun, orange rays, and a misregistration ghost under the type.",
    prompt:
      "A 5.5s retro print poster on paper. A halftone dot field grows toward the centre (0.0-1.2s) and a black sun rises " +
      "with accent rays around it (0.6-2.0s). The words \"PRINT\" and \"RUN\" set large with a misregistration ghost " +
      "(1.2-2.6s), and a date label sets at the bottom (2.8-3.4s). Hold, then exit. The halftone is ink, not the accent: a " +
      "riso print is black plus one spot colour, and the spot colour stays on the rays and the ghost.",
  },
  "whiteboard-marker": {
    description:
      "A board, a marker, and three ideas that arrive in order and point at each other.",
    prompt:
      "A 6.8s whiteboard film on paper. The heading \"Three ideas, one board\" sets at the top left (0.0-0.5s). \"Ask first\" " +
      "is written, a hand-drawn arrow points to \"Then build\", and a second arrow points to \"But keep it short\" set in the " +
      "accent on a marker block (1.0-5.2s). Hold, then exit. The arrows are drawn as strokes, not clip art.",
  },
};

for (const [id, film] of Object.entries(RECIPE_FILMS)) {
  const directory = join(SHOWCASE, id);
  if (!existsSync(join(directory, "index.html"))) continue;
  const path = join(directory, "meta.json");
  const existing = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  writeFileSync(path, JSON.stringify({ ...existing, ...film }, null, 2) + "\n");
}

let written = 0;
for (const [id, meta] of Object.entries(META)) {
  const directory = join(SHOWCASE, id);
  if (!existsSync(join(directory, "index.html"))) continue;
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "meta.json"), JSON.stringify(meta, null, 2) + "\n");
  written += 1;
}
console.log(`showcase metadata: ${written} compositions described`);
