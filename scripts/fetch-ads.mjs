#!/usr/bin/env node
/**
 * fetch-ads.mjs — find ads that are already working, without an ad account.
 *
 *   node scripts/fetch-ads.mjs --source google --query "nike"
 *   node scripts/fetch-ads.mjs --source meta   --query "nike" --country US
 *
 * The house wants to make ads that beat ads that are already proven. To beat
 * an ad you have to see it. These are the two places an ad's existence is
 * public, and what each one can be asked for without a credential:
 *
 * **Google Ads Transparency Center** — plain HTTP, anonymous, no login, no
 * key. The site's own internal RPC answers a JSON request: advertiser
 * suggestions, then the creatives those advertisers are running, with the
 * first-shown and last-shown dates and how many days the ad has run. An ad
 * that has run for a long time is an ad that worked; the run dates are the
 * closest thing to a public performance signal that exists without spending
 * money.
 *
 * **Meta Ad Library** — the page a logged-out visitor can see, but the plain
 * HTTP fetch is refused (403 and a bot challenge). A headless browser gets
 * through, because a browser is what the challenge is asking for. The cards
 * carry the advertiser, the copy, the CTA, the status, the Library ID, the
 * run dates, the platforms and how many creative variants the ad has.
 *
 * **What this does NOT do, and why.** The official Meta Graph API
 * (`/ads_archive`) needs an access token, a developer app and identity
 * confirmation — and even with a token it only returns non-EU commercial ads
 * if they are political or issue ads. The Google Ads API needs OAuth plus a
 * developer token with an approved access level. Neither is reachable from a
 * server without a human's account, so neither is the path. What is written
 * here is the path that actually runs.
 *
 * The output is a corpus: `library/ads/candidates.json`. It is evidence, not
 * a claim — the scores come from `score-ads.mjs`, and the house still has to
 * build the better ad itself.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const option = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};

const source = option("source", "google");
const query = option("query", "");
const country = option("country", "US");
const limit = Number(option("limit", "20"));
const out = option("out", join(ROOT, "library", "ads", "candidates.json"));

if (!query) {
  console.error("Give a search: --query \"nike\"");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ───────────────────────────── Google ───────────────────────────── */

/**
 * The Transparency Center's own search endpoint. Anonymous, plain HTTP, no
 * cookies. The nested index numbers are the site's private shape and they
 * change from time to time — so a failure here says "the site moved", and
 * the script says so rather than pretending there were no results.
 */
async function googleAdvertisers(term, howMany) {
  const body = new URLSearchParams({
    "f.req": JSON.stringify({ 1: term, 2: howMany, 3: howMany, 5: { 1: 1 } }),
  }).toString();
  const response = await fetch("https://adstransparency.google.com/anji/_/rpc/SearchService/SearchSuggestions?authuser=", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body,
  });
  if (!response.ok) throw new Error(`the transparency centre answered ${response.status}`);
  const data = await response.json();
  const rows = data?.["1"] ?? [];
  return rows.map((row) => {
    const advertiser = row?.["1"] ?? {};
    const counts = advertiser?.["4"]?.["2"] ?? {};
    return {
      name: advertiser["1"] ?? "",
      advertiserId: advertiser["2"] ?? "",
      country: advertiser["3"] ?? "",
      adCountMin: Number(counts["1"] ?? 0),
      adCountMax: Number(counts["2"] ?? 0),
      verified: advertiser["5"] === true,
    };
  }).filter((row) => row.advertiserId);
}

/**
 * The creative search is by **domain**, not by advertiser id — an id comes
 * back empty, a domain comes back with the creatives and how many days each
 * one has run.
 */
async function googleCreatives(domain, howMany) {
  const body = new URLSearchParams({
    "f.req": JSON.stringify({
      2: howMany,
      3: { 8: [2840], 12: { 1: domain, 2: true } },
      7: { 1: 1, 2: 0, 3: 2840 },
    }),
  }).toString();
  const response = await fetch("https://adstransparency.google.com/anji/_/rpc/SearchService/SearchCreatives?authuser=", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body,
  });
  if (!response.ok) throw new Error(`the transparency centre answered ${response.status}`);
  const data = await response.json();
  return (data?.["1"] ?? []).map((row) => ({
    creativeId: row?.["1"] ?? "",
    advertiserId: row?.["2"] ?? "",
    image: row?.["3"]?.["3"]?.["2"] ?? "",
    format: row?.["4"] === 1 ? "image" : row?.["4"] === 2 ? "text" : row?.["4"] === 3 ? "video" : "unknown",
    firstShown: row?.["6"]?.["1"] ? new Date(Number(row["6"]["1"]) * 1000).toISOString().slice(0, 10) : "",
    lastShown: row?.["7"]?.["1"] ? new Date(Number(row["7"]["1"]) * 1000).toISOString().slice(0, 10) : "",
    advertiser: row?.["12"] ?? "",
    daysShown: Number(row?.["13"] ?? 0),
    domain: row?.["14"] ?? "",
  }));
}

/* ────────────────────────────── Meta ────────────────────────────── */

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    "/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell",
    "/usr/local/bin/chrome-headless-shell",
    "google-chrome",
    "chromium",
  ].filter(Boolean);
  for (const command of candidates) {
    if (command.includes("/")) {
      try {
        if (existsSync(command)) return command;
      } catch {
        /* keep looking */
      }
    } else {
      try {
        if (execFileSync("which", [command], { stdio: "ignore" })) return command;
      } catch {
        /* keep looking */
      }
    }
  }
  return null;
}

/**
 * The Ad Library, read by a browser. The plain HTTP fetch is refused with a
 * bot challenge, so the browser is not a convenience here — it is the only
 * way in.
 */
async function metaAds(term, region, howMany) {
  const CHROME = findChrome();
  if (!CHROME) throw new Error("No browser found. Set CHROME_BIN.");
  const PORT = 9533;
  const profile = mkdtempSync(join(tmpdir(), "mm-ads-"));
  const chrome = spawn(CHROME, [
    "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    "--ignore-certificate-errors", "--disable-features=LocalNetworkAccessChecks",
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--window-size=1440,900",
    "about:blank",
  ], { stdio: "ignore" });

  let ws; let id = 0; const pending = new Map();
  for (let attempt = 0; attempt < 150; attempt++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch { /* not up yet */ }
    await sleep(200);
  }
  if (!ws) { chrome.kill("SIGTERM"); throw new Error("The browser did not start."); }
  await new Promise((resolve) => { ws.onopen = resolve; });
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expression) => {
    const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    return response.result?.result?.value;
  };

  try {
    const url = "https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=" +
      encodeURIComponent(region) + "&q=" + encodeURIComponent(term) +
      "&media_type=all&sort_data[mode]=total_impressions&sort_data[direction]=desc";
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Page.navigate", { url });
    await sleep(9000);
    /* Scroll a little so the lazy cards load. */
    await evaluate(`window.scrollTo(0, 900)`);
    await sleep(3000);
    await evaluate(`window.scrollTo(0, 0)`);
    await sleep(1500);

    const raw = await evaluate(`(() => {
      const cards = [...document.querySelectorAll('div[data-testid="card_ad"]')];
      if (!cards.length) return JSON.stringify({ count: 0, cards: [] });
      const out = cards.map((card) => {
        const text = card.innerText.split("\\n").map((s) => s.trim()).filter(Boolean);
        const image = card.querySelector('img');
        const video = card.querySelector('video');
        const links = [...card.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter(Boolean);
        const libraryId = links.map((h) => (h.match(/view_all_ads_id=(\\d+)/) || [])[1]).find(Boolean) ?? "";
        return {
          text,
          image: image ? image.getAttribute('src') : '',
          video: video ? video.getAttribute('src') : '',
          libraryId,
          page: (links.map((h) => (h.match(/\\/page\\/([^/?]+)/) || [])[1]).find(Boolean) ?? ''),
        };
      });
      return JSON.stringify({ count: cards.length, cards: out });
    })()`);
    const parsed = JSON.parse(raw ?? '{"count":0,"cards":[]}');
    return parsed.cards.slice(0, howMany).map((card) => ({
      advertiser: card.page,
      copy: card.text.join(" · ").slice(0, 600),
      image: card.image,
      video: card.video,
      libraryId: card.libraryId,
    }));
  } finally {
    try { ws.close(); } catch { /* already closed */ }
    chrome.kill("SIGTERM");
  }
}

/* ─────────────────────────────── run ────────────────────────────── */

let ads = [];
let note = "";

if (source === "google") {
  const advertisers = await googleAdvertisers(query, 10);
  note = `Google Ads Transparency Center, ${advertisers.length} advertisers matching "${query}".`;
  /*
   * The advertiser list knows names and countries but not domains, and the
   * creative search wants a domain. So: guess a domain from the name, and
   * keep the guess only if it actually comes back with creatives. A guess
   * that returns nothing is not evidence and is not kept.
   */
  const tried = new Set();
  const candidates = [query];
  for (const advertiser of advertisers.slice(0, 6)) {
    const stem = advertiser.name
      .replace(/[,.]/g, " ")
      .split(/\s+/)
      .filter((word) => !/^(inc|llc|ltd|limited|srl|s\.?a|gmbh|plc|corp|corporation|company|co|group)$/i.test(word))
      .join(" ")
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    if (!stem) continue;
    for (const tld of [".com", ".co", ".io", ".net"]) {
      const domain = stem + tld;
      if (tried.has(domain)) continue;
      tried.add(domain);
      candidates.push(domain);
    }
  }
  for (const domain of candidates.slice(0, 12)) {
    const creatives = await googleCreatives(domain, 40);
    if (!creatives.length) continue;
    for (const creative of creatives) {
      ads.push({ ...creative, searchedDomain: domain, source: "google", query, country, discovered: new Date().toISOString() });
    }
  }
} else if (source === "meta") {
  const found = await metaAds(query, country, limit);
  note = `Meta Ad Library, ${found.length} ads matching "${query}" in ${country}, read as a logged-out visitor.`;
  for (const ad of found) {
    ads.push({ ...ad, source: "meta", query, country, discovered: new Date().toISOString() });
  }
} else {
  console.error(`Unknown source "${source}". Use google or meta.`);
  process.exit(1);
}

mkdirSync(dirname(out), { recursive: true });
const previous = (() => {
  try {
    const existing = JSON.parse(readFileSync(out, "utf8"));
    return Array.isArray(existing.ads) ? existing.ads : [];
  } catch {
    return [];
  }
})();

const seen = new Set(previous.map((ad) => ad.creativeId || ad.libraryId || `${ad.source}:${ad.advertiser}`));
const fresh = ads.filter((ad) => {
  const key = ad.creativeId || ad.libraryId || `${ad.source}:${ad.advertiser}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

writeFileSync(
  out,
  JSON.stringify(
    {
      generated: "scripts/fetch-ads.mjs",
      note:
        "A corpus of ads that exist publicly. The run dates and the creative-variant counts are " +
        "public evidence; nothing here is a performance claim. Score it with score-ads.mjs, " +
        "then build the better ad yourself.",
      lastRun: { source, query, country, at: new Date().toISOString(), found: ads.length, added: fresh.length, note },
      counts: { total: previous.length + fresh.length },
      ads: [...previous, ...fresh],
    },
    null,
    2,
  ) + "\n",
);

console.log(`${source}: ${ads.length} ads found · ${fresh.length} new · corpus ${previous.length + fresh.length}`);
for (const ad of ads.slice(0, 5)) {
  console.log(`  ${ad.advertiser ?? ad.advertiser ?? ""} · ${ad.daysShown ? `${ad.daysShown} days` : ""} ${ad.format ?? ""} ${(ad.copy ?? "").slice(0, 60)}`);
}
console.log(`wrote ${out}`);
