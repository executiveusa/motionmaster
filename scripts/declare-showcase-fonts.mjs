#!/usr/bin/env node
/**
 * Declare the fonts the showcase compositions name.
 *
 *   node scripts/declare-showcase-fonts.mjs [--check]
 *
 * The renderer resolves a family from its own list. Anything else falls back
 * to a generic font and the typography is quietly wrong. The gate catches
 * this, and so does this script: it declares every family a composition
 * names but does not declare, using `src: local(...)`, which is the honest
 * declaration for a system font — it tells the renderer where the family is
 * without pretending to ship a file the house does not have.
 *
 * It is idempotent. A family that is already declared is left alone, so
 * running it twice changes nothing the second time.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { declareFonts, undeclaredFamilies } from "./lib/declare-fonts.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SHOWCASE = join(ROOT, "studio", "compositions", "showcase");
const check = process.argv.includes("--check");

let changed = 0;
let pending = 0;

for (const id of readdirSync(SHOWCASE).sort()) {
  const file = join(SHOWCASE, id, "index.html");
  if (!existsSync(file)) continue;
  const html = readFileSync(file, "utf8");
  const missing = undeclaredFamilies(html);
  if (!missing.length) continue;
  if (check) {
    console.log(`undeclared  ${id}: ${missing.join(", ")}`);
    pending += 1;
    continue;
  }
  const { html: patched } = declareFonts(html);
  writeFileSync(file, patched);
  console.log(`declared    ${id}: ${missing.join(", ")}`);
  changed += 1;
}

console.log(check ? `${pending} composition(s) still have undeclared fonts` : `${changed} composition(s) updated`);
process.exit(check && pending > 0 ? 1 : 0);
