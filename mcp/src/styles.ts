/**
 * The style catalogue and the ad corpus.
 *
 * Two things the house knows and the server can now say out loud:
 *
 *   - **The styles.** 104 directions vendored from openmotion, and the ones
 *     the house has rendered. A style is a palette, a type treatment, a beat
 *     structure and a list of what to avoid. The catalogue is built by
 *     `scripts/build-style-catalogue.mjs` from the vendored recipes and the
 *     films on disk, so it cannot drift from either.
 *
 *   - **The ads.** What is running in a market, and which of them are
 *     working. The corpus is public evidence — the Meta Ad Library and the
 *     Google Ads Transparency Center — and the scores are the house's model
 *     over that evidence. They are not performance claims.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export interface StyleLook {
  [element: string]: string;
}

export interface HouseStyle {
  id: string;
  name: string;
  upstream: string;
  description: string;
  useFor: string;
  look: StyleLook;
  motion: string[];
  avoid: string[];
  review: string;
  licence: string;
  source: string;
  status: "rendered" | "recipe";
  composition?: string;
  film?: string;
  poster?: string;
}

export interface StyleCatalogue {
  generated: string;
  note: string;
  counts: { total: number; byStatus: Record<string, number> };
  styles: HouseStyle[];
}

export interface AdCandidate {
  [key: string]: unknown;
}

export interface ScoredAds {
  generated: string;
  note: string;
  weights: Record<string, number>;
  counts: { corpus: number; scored: number; aboveZero: number };
  ranked: {
    score: number;
    parts: Record<string, number>;
    id: string;
    advertiser: string;
    domain: string;
    daysShown: number | null;
    variants: number | null;
    firstShown: string;
    lastShown: string;
    copy: string;
    image: string;
    video: string;
    source: string;
  }[];
}

/** The catalogue file. It is a build output, so it may not be there yet. */
export function styleCataloguePath(repoRoot: string): string {
  return join(repoRoot, "studio", "styles.json");
}

export function loadStyleCatalogue(repoRoot: string): StyleCatalogue {
  const path = styleCataloguePath(repoRoot);
  if (!existsSync(path)) {
    return {
      generated: "scripts/build-style-catalogue.mjs",
      note: "The style catalogue has not been built. Run: node scripts/build-style-catalogue.mjs",
      counts: { total: 0, byStatus: {} },
      styles: [],
    };
  }
  try {
    return JSON.parse(readFileSync(path, "utf8")) as StyleCatalogue;
  } catch (error) {
    return {
      generated: "scripts/build-style-catalogue.mjs",
      note: `The style catalogue could not be read: ${(error as Error).message}`,
      counts: { total: 0, byStatus: {} },
      styles: [],
    };
  }
}

/** One style, by id. */
export function getHouseStyle(repoRoot: string, id: string): HouseStyle | undefined {
  return loadStyleCatalogue(repoRoot).styles.find((style) => style.id === id);
}

/** The styles, optionally narrowed by status or by a search term. */
export function listHouseStyles(
  repoRoot: string,
  options: { status?: string; query?: string; limit?: number } = {},
): HouseStyle[] {
  let styles = loadStyleCatalogue(repoRoot).styles;
  if (options.status) styles = styles.filter((style) => style.status === options.status);
  const query = options.query?.trim().toLowerCase();
  if (query) {
    styles = styles.filter(
      (style) =>
        style.id.includes(query) ||
        style.name.toLowerCase().includes(query) ||
        style.description.toLowerCase().includes(query) ||
        style.useFor.toLowerCase().includes(query),
    );
  }
  if (options.limit && options.limit > 0) styles = styles.slice(0, options.limit);
  return styles;
}

/** The ad corpus — what is running, as public evidence. */
export function loadAdCorpus(repoRoot: string): { ads: AdCandidate[]; lastRun?: unknown } {
  const path = join(repoRoot, "library", "ads", "candidates.json");
  if (!existsSync(path)) return { ads: [] };
  try {
    const corpus = JSON.parse(readFileSync(path, "utf8"));
    return { ads: Array.isArray(corpus.ads) ? corpus.ads : [], lastRun: corpus.lastRun };
  } catch {
    return { ads: [] };
  }
}

/** The scored ranking — the house's model over that corpus. */
export function loadScoredAds(repoRoot: string): ScoredAds | undefined {
  const path = join(repoRoot, "library", "ads", "scored.json");
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as ScoredAds;
  } catch {
    return undefined;
  }
}
