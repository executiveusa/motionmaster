#!/usr/bin/env node
/**
 * score-ads.mjs — say which of the ads you found are actually working, and
 * what the house has to beat.
 *
 *   node scripts/score-ads.mjs
 *   node scripts/score-ads.mjs --explain <creative-id>
 *
 * A corpus of ads is not a shortlist. The Meta Ad Library and the Google
 * Transparency Center both show you thousands of ads, and most of them are
 * noise: a test that ran three days, a duplicate of something that already
 * worked, an advertiser with one ad and no budget behind it.
 *
 * **The model, and why these weights.** The public evidence about an ad is
 * thin: there is no spend, no impressions, no conversion rate for anything
 * commercial. What there is is *how long it ran*, *how many variants of it
 * exist*, *how much the advertiser runs in total*, *how fast it got there*
 * and *whether it is still running*. Those are not performance numbers.
 * They are the shape a winner leaves behind, and they are the best signal
 * that exists without an ad account.
 *
 * | weight | signal | what it says |
 * |---|---|---|
 * | 0.35 | longevity | how many days the ad has run — the strongest public proof of survival |
 * | 0.25 | variants | how many creatives reuse the same idea — a pattern that spread is a pattern that worked |
 * | 0.20 | breadth | how many ads the advertiser runs at all — scale behind the ad |
 * | 0.10 | velocity | days run ÷ days since it first ran — fast is better than slow |
 * | 0.10 | recency | still running — alive now, not a ghost from 2019 |
 *
 * The weights follow the "winner score" published with the
 * competitor-ad-intelligence skill (longevity / variants / geo / velocity /
 * recency); the house keeps the shape and replaces *geo* with *breadth*,
 * because the corpus carries advertiser scale rather than geography. The
 * model is documented so it can be argued with, and every score is printed
 * with the parts that made it — a number with no reasons is a number nobody
 * can check.
 *
 * **What this is not.** It is not a performance claim and not a spend
 * estimate. It says: *of the ads you could see, these are the ones that
 * survived longest and spread widest*. The house still has to build the
 * better ad itself, and the gate still decides whether it ships.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const argv = process.argv.slice(2);
const option = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};

const corpusPath = option("corpus", join(ROOT, "library", "ads", "candidates.json"));
const explainId = option("explain", "");
const top = Number(option("top", "10"));

if (!existsSync(corpusPath)) {
  console.error("There is no ad corpus. Run: node scripts/fetch-ads.mjs --source google --query <brand>");
  process.exit(1);
}

const corpus = JSON.parse(readFileSync(corpusPath, "utf8"));
const ads = Array.isArray(corpus.ads) ? corpus.ads : [];

/** A 0–1 curve over the days an ad has run. 1,800 days is full marks. */
function longevity(days) {
  const value = Math.max(0, Number(days) || 0);
  if (value <= 0) return 0;
  return Math.min(1, Math.log10(1 + value) / Math.log10(1 + 1800));
}

/** A 0–1 curve over the creative variants that reuse one idea. */
function variants(count) {
  const value = Math.max(0, Number(count) || 0);
  return Math.min(1, Math.log10(1 + value) / Math.log10(1 + 12));
}

/** A 0–1 curve over the advertiser's total ad count. */
function breadth(count) {
  const value = Math.max(0, Number(count) || 0);
  return Math.min(1, Math.log10(1 + value) / Math.log10(1 + 60));
}

/** Days run ÷ days since it first ran — how fast it got going. */
function velocity(ad) {
  const days = Number(ad.daysShown) || 0;
  if (!days || !ad.firstShown) return 0;
  const since = (Date.now() - Date.parse(ad.firstShown)) / 86400000;
  if (since <= 0) return 0;
  return Math.min(1, days / since);
}

/** Still running: the last time it was seen, against the whole corpus age. */
function recency(ad, newest) {
  if (!ad.lastShown || !newest) return 0;
  const last = Date.parse(ad.lastShown);
  const span = newest - Date.parse(ad.firstShown || ad.lastShown);
  if (!Number.isFinite(last) || span <= 0) return 0;
  return Math.max(0, Math.min(1, (newest - last) / span));
}

const WEIGHTS = { longevity: 0.35, variants: 0.25, breadth: 0.2, velocity: 0.1, recency: 0.1 };

const firstShown = ads.map((ad) => ad.firstShown).filter(Boolean).sort();
const newest = firstShown.length ? Date.parse(firstShown.at(-1)) : 0;

const scored = ads.map((ad) => {
  const parts = {
    longevity: longevity(ad.daysShown),
    variants: variants(ad.variants ?? ad.creativeVariants ?? 0),
    breadth: breadth(ad.adCountMax ?? ad.advertiserAdCount ?? 0),
    velocity: velocity(ad),
    recency: recency(ad, newest),
  };
  const score = Object.entries(WEIGHTS).reduce((sum, [key, weight]) => sum + weight * parts[key], 0);
  return { ad, parts, score: Math.round(score * 1000) / 10 };
});

scored.sort((a, b) => b.score - a.score);

if (explainId) {
  const found = scored.find((row) => (row.ad.creativeId ?? row.ad.libraryId) === explainId);
  if (!found) {
    console.error(`No ad in the corpus with the id "${explainId}".`);
    process.exit(1);
  }
  console.log(`\n${found.ad.advertiser ?? found.ad.advertiserId ?? "unknown"} — ${found.ad.creativeId ?? found.ad.libraryId}`);
  console.log(`score: ${found.score}/100`);
  for (const [key, weight] of Object.entries(WEIGHTS)) {
    console.log(`  ${key.padEnd(10)} ${(found.parts[key] * 100).toFixed(1).padStart(5)} × ${weight}  = ${(found.parts[key] * weight * 100).toFixed(1)}`);
  }
  console.log(`\n${JSON.stringify(found.ad, null, 2)}`);
  process.exit(0);
}

const winners = scored.filter((row) => row.score > 0);
const outPath = join(ROOT, "library", "ads", "scored.json");
writeFileSync(
  outPath,
  JSON.stringify(
    {
      generated: "scripts/score-ads.mjs",
      note:
        "A ranking of the ads in the corpus by the public shape of a winner. " +
        "This is not a performance claim and not a spend estimate: it says which ads " +
        "survived longest and spread widest, and every score carries its parts.",
      weights: WEIGHTS,
      corpus: corpusPath.replace(`${ROOT}/`, ""),
      counts: { corpus: ads.length, scored: scored.length, aboveZero: winners.length },
      ranked: winners.map((row) => ({
        score: row.score,
        parts: Object.fromEntries(Object.entries(row.parts).map(([k, v]) => [k, Math.round(v * 1000) / 1000])),
        id: row.ad.creativeId ?? row.ad.libraryId ?? "",
        advertiser: row.ad.advertiser ?? row.ad.advertiserName ?? "",
        domain: row.ad.domain ?? "",
        daysShown: row.ad.daysShown ?? null,
        variants: row.ad.variants ?? null,
        firstShown: row.ad.firstShown ?? "",
        lastShown: row.ad.lastShown ?? "",
        copy: (row.ad.copy ?? "").slice(0, 400),
        image: row.ad.image ?? "",
        video: row.ad.video ?? "",
        source: row.ad.source ?? "",
      })),
    },
    null,
    2,
  ) + "\n",
);

console.log(`scored ${scored.length} ads · ${winners.length} above zero · top ${Math.min(top, winners.length)}:`);
for (const row of winners.slice(0, top)) {
  const ad = row.ad;
  console.log(
    `  ${String(row.score).padStart(5)}  ${(ad.advertiser ?? ad.advertiserName ?? "—").slice(0, 26).padEnd(26)} ` +
    `${String(ad.daysShown ?? "—").padStart(5)}d  ${(ad.format ?? "").padEnd(6)} ${(ad.domain ?? ad.source ?? "").slice(0, 18)}`,
  );
}
console.log(`wrote ${outPath}`);
