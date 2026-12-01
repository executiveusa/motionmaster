#!/usr/bin/env node
/**
 * Is the accent ever a surface?
 *
 *   node scripts/audit-accent-surfaces.mjs [composition-dir ...]
 *
 * The house rule: the accent #FF4A1C is never a surface. It is a rule, a
 * number, an active word, a marker. Not a panel, not a button, not a
 * gradient.
 *
 * Counting coloured pixels cannot tell a panel from a headline: both are
 * "a lot of orange". Only geometry can. So this opens each composition in
 * a real browser, walks the DOM at several points on the timeline, and asks
 * each element two questions:
 *
 *   1. Does it paint the accent at all?
 *   2. Is the thing it paints **area** or **type**?
 *
 * An element whose box covers real area and carries no text of its own is a
 * surface. An element that carries text is type — a word in the accent is
 * exactly what the rule allows. A thin box is a rule or a marker.
 *
 * The rule is about the house accent token. A recipe that brings its own
 * colour (the coral title cards bring #FF6A48) is reported separately, so
 * the decision about it is written down rather than smuggled.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const showcase = join(root, "studio", "compositions", "showcase");

/* A surface is an area, not a word. Below this share of the frame it is a rule. */
const AREA_FLOOR = 0.02;
const PORT = 9427;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Find a browser. `which` only searches PATH, so an absolute path in
    CHROME_BIN has to be checked on its own. */
function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.HYPERFRAMES_BROWSER_PATH,
    "/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell",
    "/usr/local/bin/chrome-headless-shell",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "google-chrome",
    "chromium",
    "chromium-browser",
    "chrome-headless-shell",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (candidate.includes("/")) {
      if (existsSync(candidate)) return candidate;
      continue;
    }
    const found = spawn("which", [candidate]).status === 0 ? candidate : null;
    if (found) return found;
  }
  return null;
}

const CHROME = findChrome();
if (!CHROME) {
  console.error("No browser found. Set CHROME_BIN.");
  process.exit(1);
}

const ids = process.argv.slice(2).length
  ? process.argv.slice(2).map((d) => d.replace(/.*\//, ""))
  : readdirSync(showcase)
      .filter((d) => existsSync(join(showcase, d, "index.html")))
      .sort();

const profile = mkdtempSync(join(tmpdir(), "mm-accent-"));
const chrome = spawn(
  CHROME,
  [
    "--headless",
    "--no-sandbox",
    "--disable-gpu",
    "--hide-scrollbars",
    "--ignore-certificate-errors",
    "--disable-features=LocalNetworkAccessChecks",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--window-size=1920,1080",
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function cdpUrl() {
  for (let i = 0; i < 150; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      if (list.length) return list[0].webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(400);
  }
  throw new Error("chrome never came up");
}

const ws = new WebSocket(await cdpUrl());
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const i = ++id;
    pending.set(i, resolve);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const evaluate = async (expression) => {
  const response = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.result?.exceptionDetails) {
    throw new Error(response.result.exceptionDetails.text ?? "evaluate failed");
  }
  return response.result?.result?.value;
};

await send("Page.enable");
await send("Runtime.enable");

/**
 * The measurement itself. It runs inside the page, where the composition's
 * own timeline can be seeked to each point.
 */
const PROBE = `(function () {
  var root = document.getElementById('root');
  var frame = {
    width: Number(root && root.dataset.width) || 1920,
    height: Number(root && root.dataset.height) || 1080,
    duration: Number(root && root.dataset.duration) || 5
  };
  var timeline = (window.__timelines && window.__timelines.main) || null;
  var rows = [];
  var times = [];
  for (var i = 0; i < 9; i++) times.push(frame.duration * (i + 0.5) / 9);
  for (var k = 0; k < times.length; k++) {
    var t = times[k];
    if (timeline) { timeline.pause(); timeline.seek(t); }
    var els = document.querySelectorAll('#root *');
    for (var j = 0; j < els.length; j++) {
      var el = els[j];
      var cs = getComputedStyle(el);
      var bg = cs.backgroundColor;
      var bgi = cs.backgroundImage || '';
      var isAccent = bg === 'rgb(255, 74, 28)';
      var isAccentGrad = /rgba?\\(255,\\s*74,\\s*28/.test(bgi);
      /* A recipe colour near the accent, but not the accent. */
      var isNeighbour = bg === 'rgb(255, 106, 72)' || bg === 'rgb(255, 90, 28)' || bg === 'rgb(255, 90, 60)';
      if (!isAccent && !isAccentGrad && !isNeighbour) continue;
      var rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (Number(cs.opacity) <= 0.05) continue;
      var hasText = false;
      for (var n = 0; n < el.childNodes.length; n++) {
        var node = el.childNodes[n];
        if (node.nodeType === 3 && node.textContent.trim().length > 0) { hasText = true; break; }
      }
      rows.push({
        t: Math.round(t * 100) / 100,
        tag: el.tagName.toLowerCase(),
        id: el.id || '',
        cls: (typeof el.className === 'string' ? el.className : '') || '',
        isAccent: isAccent,
        isAccentGrad: isAccentGrad,
        isNeighbour: isNeighbour,
        hasText: hasText,
        share: (rect.width * rect.height) / (frame.width * frame.height),
        w: Math.round(rect.width),
        h: Math.round(rect.height)
      });
    }
  }
  return { frame: frame, rows: rows };
})()`;

const surfaces = [];
const neighbours = [];
const seen = new Set();

for (const id of ids) {
  const file = join(showcase, id, "index.html");
  const url = pathToFileURL(file).href;
  await send("Page.navigate", { url });
  await sleep(700);
  const probe = await evaluate(PROBE);
  for (const row of probe.rows ?? []) {
    const key = `${row.tag}#${row.id}.${row.cls}|${row.isAccent}|${row.isAccentGrad}|${row.isNeighbour}|${row.hasText}|${row.share.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const label = `${id}: ${row.tag}${row.id ? "#" + row.id : row.cls ? "." + row.cls.split(/\\s+/).join(".") : ""}`;
    if (row.isNeighbour && !row.isAccent && !row.isAccentGrad) {
      neighbours.push({ label, share: row.share, hasText: row.hasText });
      continue;
    }
    if (row.hasText) continue; /* a word in the accent is what the rule wants */
    if (row.share < AREA_FLOOR) continue; /* a rule or a marker */
    surfaces.push({ label, share: row.share, w: row.w, h: row.h, gradient: row.isAccentGrad });
  }
}

ws.close();
chrome.kill("SIGKILL");

console.log(`accent-as-surface audit · ${ids.length} compositions`);
console.log("");
if (neighbours.length) {
  console.log("Recipe colours that are not the house accent (reported, not failed):");
  for (const n of neighbours) {
    console.log(`   ${(n.share * 100).toFixed(1)}%  ${n.label}  ${n.hasText ? "type" : "area"}`);
  }
  console.log("");
}
if (!surfaces.length) {
  console.log("No composition paints the house accent as a surface. All good.");
  process.exit(0);
}
console.log(`FAIL: ${surfaces.length} place(s) paint the accent as a surface`);
for (const s of surfaces) {
  console.log(
    `   ${(s.share * 100).toFixed(1)}%  ${s.label}  ${s.w}x${s.h}px${s.gradient ? "  (gradient)" : ""}`,
  );
}
process.exit(1);
