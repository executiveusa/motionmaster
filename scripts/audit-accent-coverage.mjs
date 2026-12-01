#!/usr/bin/env node
/**
 * How much of each film is the accent?
 *
 *   node scripts/audit-accent-coverage.mjs [composition-dir ...]
 *
 * The house says the accent #FF4A1C is never a surface: it is a rule, a
 * number, an active word, a marker. A rule is thin. A panel is not. The
 * only honest way to tell them apart is to look at the pixels of the
 * finished film, so this measures the rendered frames rather than the CSS.
 *
 * A frame is counted as accent when its colour sits in the accent's own
 * hue and saturation family, which means a near-miss orange cannot hide
 * behind a slightly different hex.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const showcase = join(root, "studio", "compositions", "showcase");
const work = join(root, ".work", "accent");
mkdirSync(work, { recursive: true });

const ACCENT = { r: 255, g: 74, b: 28 };

/**
 * Is this pixel in the accent's family? Hue within 22 degrees of the
 * accent's hue, saturation high enough to be a real colour rather than a
 * warm grey, and a value that is not a pale tint of it.
 */
function isAccent(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 40) return false; /* grey */
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  /* The accent sits near 14 degrees. Orange family: 0 to 40. */
  if (h > 40) return false;
  if (max < 90) return false; /* a dark shadow of the accent is not the accent */
  const dAccent = Math.abs(ACCENT.r - r) + Math.abs(ACCENT.g - g) + Math.abs(ACCENT.b - b);
  return dAccent <= 190 || h <= 30;
}

const ids = process.argv.slice(2).length
  ? process.argv.slice(2).map((d) => d.replace(/.*\//, ""))
  : readdirSync(showcase).filter((d) => existsSync(join(showcase, d, "film.mp4"))).sort();

const BUDGET = 0.08; /* the design lock's accent budget for a viewport */
const rows = [];
let failures = 0;

for (const id of ids) {
  const film = join(showcase, id, "film.mp4");
  if (!existsSync(film)) continue;
  const frames = [];
  const count = 12;
  const dur = parseFloat(execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", film,
  ]).toString().trim());
  for (let i = 0; i < count; i++) {
    const t = (dur * (i + 0.5)) / count;
    const out = join(work, `${id}-${i}.png`);
    if (!existsSync(out)) {
      execFileSync("ffmpeg", [
        "-nostdin", "-v", "error", "-y", "-ss", String(t), "-i", film,
        "-frames:v", "1", "-vf", "scale=480:-1", out,
      ]);
    }
    frames.push(out);
  }
  /* Count accent pixels over the sampled frames with a small Python
     helper: PIL is present, and it is the fastest way to walk the pixels. */
  const py = `
import sys
from PIL import Image
tot = 0; acc = 0
for p in sys.argv[1:]:
    im = Image.open(p).convert("RGB")
    for r, g, b in im.getdata():
        tot += 1
        mx = max(r, g, b); mn = min(r, g, b); d = mx - mn
        if d < 40 or mx < 90:
            continue
        if mx == r: h = ((g - b) / d) % 6
        elif mx == g: h = (b - r) / d + 2
        else: h = (r - g) / d + 4
        h = round(h * 60) % 360
        if h > 40: continue
        if abs(255 - r) + abs(74 - g) + abs(28 - b) <= 190 or h <= 30:
            acc += 1
print(acc, tot)
`;
  const pyFile = join(work, "count.py");
  writeFileSync(pyFile, py);
  const [acc, tot] = execFileSync("python3", [pyFile, ...frames]).toString().trim().split(/\s+/).map(Number);
  const share = acc / tot;
  const worst = share > BUDGET;
  if (worst) failures++;
  rows.push({ id, share, worst });
}

rows.sort((a, b) => b.share - a.share);
for (const r of rows) {
  const pct = (r.share * 100).toFixed(2).padStart(6);
  console.log(`${r.worst ? "OVER " : "     "} ${pct}%  ${r.id}`);
}
console.log(`accent budget ${(BUDGET * 100).toFixed(0)}% · ${rows.length} films · ${failures} over`);
process.exit(failures ? 1 : 0);
