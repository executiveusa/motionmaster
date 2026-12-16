#!/usr/bin/env node
/**
 * sync-showcase.mjs — build the collection the home page shows.
 *
 *   node scripts/sync-showcase.mjs
 *
 * The page used to describe its examples. A paragraph of adjectives is not an
 * example: it proves the house has an opinion about motion graphics, not that
 * the house can make one. So the page now shows **films** — real files this
 * repository rendered — and the words beside them say what the film does.
 *
 * Two collections, and the difference matters:
 *
 *   `items`  — the films. Every one of them is a real MP4 on disk, with a
 *              poster, a duration, a canvas and the prompt that would rebuild
 *              it. The page plays these.
 *   `styles` — 104 style recipes vendored from openmotion. A recipe is a
 *              direction: a palette, a type treatment, a beat structure, and a
 *              list of what to avoid. A recipe is **not** a film, and the page
 *              says so — the styles the house has rendered link to their
 *              film, the rest are marked "recipe — not rendered yet".
 *
 * The index is written to `public/`, not to `src/`, so the page fetches it
 * at runtime the way it fetches the library index. A hundred and four
 * recipes in the JavaScript bundle is a hundred and four recipes of
 * download for every visitor; the films themselves are the media, and the
 * media is already the weight.
 *
 * Nothing here is invented. The films come from `studio/compositions`,
 * the metadata from each composition's `meta.json`, the recipes from
 * `vendor/openmotion/style-skills`, and the styles index from
 * `studio/styles.json`. A film with no metadata file is skipped, not given a
 * made-up title.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = resolve(HERE, "..");
const REPO = resolve(SITE, "..");
const SHOWCASE = join(REPO, "studio", "compositions", "showcase");
const TEMPLATES = join(REPO, "studio", "templates.json");
const STYLES = join(REPO, "studio", "styles.json");
const OUT = join(SITE, "public", "showcase.json");
const MEDIA = join(SITE, "public", "showcase");

const FAMILIES = [
  { id: "motion-graphics", title: "Motion graphics" },
  { id: "ugc", title: "UGC" },
  { id: "meta-ads", title: "Meta ads" },
  { id: "google-ads", title: "Google ads" },
];

const duration = (seconds) => {
  const whole = Math.floor(seconds);
  return `${whole}:${String(Math.round((seconds - whole) * 60)).padStart(2, "0")}`;
};

mkdirSync(MEDIA, { recursive: true });

const items = [];
if (existsSync(SHOWCASE)) {
  for (const id of readdirSync(SHOWCASE).sort()) {
    const directory = join(SHOWCASE, id);
    const composition = join(directory, "index.html");
    const metaPath = join(directory, "meta.json");
    const film = join(directory, "film.mp4");
    if (!existsSync(composition) || !existsSync(metaPath) || !existsSync(film)) continue;

    let meta;
    try {
      meta = JSON.parse(readFileSync(metaPath, "utf8"));
    } catch {
      continue;
    }
    if (!meta || typeof meta.title !== "string" || typeof meta.prompt !== "string") continue;

    const html = readFileSync(composition, "utf8");
    const width = Number(html.match(/data-width="([\d.]+)"/)?.[1] ?? 1920);
    const height = Number(html.match(/data-height="([\d.]+)"/)?.[1] ?? 1080);
    const seconds = Number(html.match(/data-duration="([\d.]+)"/)?.[1] ?? 5);

    copyFileSync(film, join(MEDIA, `${id}.mp4`));
    const poster = join(directory, "poster.jpg");
    if (existsSync(poster)) copyFileSync(poster, join(MEDIA, `${id}.jpg`));

    items.push({
      id,
      title: meta.title,
      family: meta.family ?? "motion-graphics",
      description: meta.description ?? "",
      pain: typeof meta.pain === "string" ? meta.pain : "",
      fix: typeof meta.fix === "string" ? meta.fix : "",
      featured: Boolean(meta.featured || id.startsWith("pain-")),
      prompt: meta.prompt,
      role: meta.role ?? "typography",
      duration: duration(seconds),
      durationSeconds: seconds,
      format: {
        width,
        height,
        aspect: width === height ? "1:1" : width > height ? "16:9" : "9:16",
      },
      stack: "hyperframes",
      src: `/showcase/${id}.mp4`,
      poster: `/showcase/${id}.jpg`,
    });
  }
}

const order = Object.fromEntries(FAMILIES.map((family) => [family.id, 0]));
items.sort(
  (a, b) =>
    Number(b.featured) - Number(a.featured) ||
    (order[a.family] ?? 9) - (order[b.family] ?? 9) ||
    a.id.localeCompare(b.id),
);

/* The recipes. The ones the house has rendered point at their film. */
const styles = [];
if (existsSync(STYLES)) {
  const index = JSON.parse(readFileSync(STYLES, "utf8"));
  for (const style of index.styles ?? []) {
    const rendered = items.find((item) => item.id === style.id);
    styles.push({
      id: style.id,
      name: style.name,
      description: style.description,
      useFor: style.useFor,
      look: style.look,
      motion: style.motion,
      avoid: style.avoid,
      licence: style.licence,
      source: style.source,
      status: rendered ? "rendered" : "recipe",
      film: rendered ? rendered.src : "",
      poster: rendered ? rendered.poster : "",
    });
  }
}

writeFileSync(
  OUT,
  JSON.stringify(
    {
      generated: "site/scripts/sync-showcase.mjs",
      note:
        "The films the house has rendered, and the style recipes it has vendored. " +
        "A recipe is not a film: the page says which is which.",
      counts: { items: items.length, styles: styles.length, rendered: styles.filter((s) => s.status === "rendered").length },
      families: FAMILIES,
      items,
      styles,
    },
    null,
    2,
  ) + "\n",
);

console.log(`showcase: ${items.length} films · ${styles.length} styles · ${styles.filter((s) => s.status === "rendered").length} rendered`);
console.log(`wrote ${OUT}`);
