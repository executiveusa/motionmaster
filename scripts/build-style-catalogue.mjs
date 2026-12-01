#!/usr/bin/env node
/**
 * Build the style catalogue.
 *
 *   node scripts/build-style-catalogue.mjs
 *
 * The house shows "styles of video" on its home page. A style used to be a
 * paragraph of adjectives — the kind of thing that reads like a brochure and
 * proves nothing. Now a style is a **recipe**: a palette, a type treatment, a
 * beat structure and a list of what to avoid. That is a thing you can render.
 *
 * The recipes come from the vendored openmotion style skills. The catalogue is
 * **built from them**, never hand-written, so it cannot drift from what is
 * actually vendored. Each style also carries the house's own status:
 *
 *   - `rendered` — the house has a composition and a real film for it. The
 *     page shows the film.
 *   - `recipe`   — the direction exists, the house has not rendered it yet.
 *     The page says so honestly rather than pretending.
 *
 * Nothing here is invented. The words are upstream's, the status is the
 * house's own, and the render record is read off disk.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const SKILLS = join(ROOT, "vendor", "openmotion", "style-skills");
const SHOWCASE = join(ROOT, "studio", "compositions", "showcase");
const OUT = join(ROOT, "studio", "styles.json");

/** Front matter: the YAML block between the first two `---` lines. */
function frontMatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const body = match[1];
  const name = body.match(/^name:\s*(.+)$/m)?.[1]?.trim();
  const description = body
    .match(/description:\s*>-\n([\s\S]*?)(?=\n[a-z-]+:|$)/m)?.[1]
    ?.split("\n")
    .map((line) => line.trim())
    .join(" ")
    .trim();
  return { name: name ?? "", description: description ?? "" };
}

/** A labelled block from the body: `**Use for:** …` */
function labelled(text, label) {
  const match = text.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*([\\s\\S]*?)(?=\\n\\*\\*|\\n##|$)`));
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
}

/** A markdown table, as rows of cells. */
function table(text, heading) {
  const section = text.match(new RegExp(`## ${heading}\\n([\\s\\S]*?)(?=\\n## |$)`));
  if (!section) return [];
  const rows = [];
  for (const line of section[1].split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 2) continue;
    if (/^-+$/.test(cells[0].replace(/\s/g, ""))) continue;
    /* The first row of a markdown table is its header, not a value. */
    if (rows.length === 0 && cells[0].toLowerCase() === "element") continue;
    rows.push(cells);
  }
  return rows;
}

/** The styles the house has actually rendered. */
function houseRenders() {
  const rendered = new Map();
  if (!existsSync(SHOWCASE)) return rendered;
  for (const id of readdirSync(SHOWCASE)) {
    const film = join(SHOWCASE, id, "film.mp4");
    if (!existsSync(film)) continue;
    rendered.set(id, {
      composition: `studio/compositions/showcase/${id}/index.html`,
      film: `studio/compositions/showcase/${id}/film.mp4`,
      poster: `studio/compositions/showcase/${id}/poster.jpg`,
    });
  }
  return rendered;
}

if (!existsSync(SKILLS)) {
  console.error("The openmotion style skills are not vendored. Nothing to build.");
  process.exit(1);
}

const renders = houseRenders();
const styles = [];

for (const dir of readdirSync(SKILLS).sort()) {
  const skillPath = join(SKILLS, dir, "SKILL.md");
  if (!existsSync(skillPath)) continue;
  const text = readFileSync(skillPath, "utf8");
  const meta = frontMatter(text);
  const look = table(text, "Look");
  const id = dir.replace(/^openmotion-/, "");
  const render = renders.get(id);

  styles.push({
    id,
    name: (text.match(/^# OpenMotion · (.+)$/m)?.[1] ?? meta.name.replace(/^openmotion-/, "").replace(/-/g, " ")).trim(),
    upstream: dir,
    description: meta.description.replace(/^OpenMotion —\s*/, ""),
    useFor: labelled(text, "Use for"),
    look: Object.fromEntries(look.map(([element, value]) => [element.toLowerCase(), value])),
    motion: (text.match(/## Motion\n([\s\S]*?)(?=\n## )/)?.[1] ?? "")
      .split("\n")
      .map((line) => line.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean),
    avoid: (text.match(/## Avoid\n([\s\S]*?)(?=\n## )/)?.[1] ?? "")
      .split("\n")
      .map((line) => line.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean),
    review: labelled(text, "Review"),
    licence: existsSync(join(SKILLS, dir, "LICENSE")) ? "Apache-2.0" : "Apache-2.0 (upstream repository)",
    source: `vendor/openmotion/style-skills/${dir}/SKILL.md`,
    status: render ? "rendered" : "recipe",
    ...(render ?? {}),
  });
}

const byStatus = styles.reduce((counts, style) => {
  counts[style.status] = (counts[style.status] ?? 0) + 1;
  return counts;
}, {});

writeFileSync(
  OUT,
  JSON.stringify(
    {
      generated: "scripts/build-style-catalogue.mjs",
      note:
        "One entry per vendored style recipe. A recipe is a direction the house can render; " +
        "a rendered style has a real film on disk and the page shows it. Nothing here is invented.",
      counts: { total: styles.length, byStatus },
      styles,
    },
    null,
    2,
  ) + "\n",
);

console.log(`styles: ${styles.length} · rendered ${byStatus.rendered ?? 0} · recipe ${byStatus.recipe ?? 0}`);
console.log(`wrote ${OUT}`);
