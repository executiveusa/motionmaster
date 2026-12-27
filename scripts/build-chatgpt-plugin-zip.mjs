#!/usr/bin/env node
/**
 * Build an upload-ready ChatGPT / Codex Plugin ZIP from plugins/motion-master/.
 *
 * Validates required manifests, 512x512 light/dark PNG icons, and skills
 * directory, then writes dist/motion-master-chatgpt-plugin.zip excluding
 * development junk and secrets.
 *
 * Usage:
 *   node scripts/build-chatgpt-plugin-zip.mjs
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const pluginDir = join(repoRoot, "plugins", "motion-master");
const distDir = join(repoRoot, "dist");
const outZip = join(distDir, "motion-master-chatgpt-plugin.zip");

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function validateJsonFile(relPath, requiredKeys = []) {
  const fullPath = join(pluginDir, relPath);
  if (!existsSync(fullPath)) {
    fail(`Missing required file: plugins/motion-master/${relPath}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(fullPath, "utf8"));
  } catch (err) {
    fail(`Invalid JSON in plugins/motion-master/${relPath}: ${err.message}`);
  }
  for (const key of requiredKeys) {
    if (!(key in parsed)) {
      fail(`plugins/motion-master/${relPath} is missing required key "${key}"`);
    }
  }
  return parsed;
}

function validatePngIcon(relPath, expectedWidth = 512, expectedHeight = 512) {
  const fullPath = join(pluginDir, relPath);
  if (!existsSync(fullPath)) {
    fail(`Missing required icon: plugins/motion-master/${relPath}`);
  }
  const buf = readFileSync(fullPath);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    fail(`plugins/motion-master/${relPath} is not a valid PNG file`);
  }
  const chunkType = buf.subarray(12, 16).toString("ascii");
  if (chunkType !== "IHDR") {
    fail(`plugins/motion-master/${relPath} has unexpected PNG header chunk "${chunkType}"`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== expectedWidth || height !== expectedHeight) {
    fail(
      `plugins/motion-master/${relPath} must be ${expectedWidth}x${expectedHeight}, got ${width}x${height}`
    );
  }
}

/* ---- 1. Validate required plugin files ---------------------------------- */

if (!existsSync(pluginDir)) {
  fail(`Plugin directory not found: ${pluginDir}`);
}

validateJsonFile(".codex-plugin/plugin.json", ["name", "version", "interface"]);
validateJsonFile("plugin.json", ["name", "version"]);
validateJsonFile("mcp.json", ["mcpServers"]);
validatePngIcon("assets/icon-light.png", 512, 512);
validatePngIcon("assets/icon-dark.png", 512, 512);

const skillsDir = join(pluginDir, "skills");
if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
  fail("Missing required directory: plugins/motion-master/skills/");
}
const skillEntries = readdirSync(skillsDir, { withFileTypes: true }).filter((e) =>
  e.isDirectory()
);
if (skillEntries.length === 0) {
  fail("plugins/motion-master/skills/ contains no skill directories");
}

/* ---- 2. Collect clean package file list --------------------------------- */

const EXCLUDED_DIRS = new Set([
  "node_modules",
  ".git",
  "__pycache__",
  ".chrome-profile",
  ".hyperframes",
  ".cache",
]);

const EXCLUDED_FILE_PATTERNS = [
  /^\.DS_Store$/,
  /^Thumbs\.db$/,
  /^\.env(\..+)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /\.pyc$/,
  /\.log$/i,
  /^secrets?\./i,
];

const filesToPack = [];

function walk(currentDir) {
  const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const entry of entries) {
    const absPath = join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      walk(absPath);
    } else if (entry.isFile()) {
      if (EXCLUDED_FILE_PATTERNS.some((re) => re.test(entry.name))) continue;
      filesToPack.push(relative(pluginDir, absPath).split("\\").join("/"));
    }
  }
}

walk(pluginDir);

if (filesToPack.length === 0) {
  fail("No files collected to package");
}

/* ---- 3. Build ZIP archive ----------------------------------------------- */

mkdirSync(distDir, { recursive: true });
if (existsSync(outZip)) {
  rmSync(outZip, { force: true });
}

const pyScript = `
import os, sys, zipfile
root = sys.argv[1]
out_zip = sys.argv[2]
files = [line.strip() for line in sys.stdin if line.strip()]
with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for rel in files:
        zf.write(os.path.join(root, rel), arcname=rel)
`;

const pyResult = spawnSync("python3", ["-c", pyScript, pluginDir, outZip], {
  input: filesToPack.join("\n") + "\n",
  encoding: "utf8",
});

if (pyResult.status !== 0) {
  // Fallback to system zip CLI if python3 is unavailable
  const zipResult = spawnSync(
    "zip",
    [
      "-q",
      "-r",
      outZip,
      ".",
      "-x",
      "*.DS_Store",
      "*/.DS_Store",
      "node_modules/*",
      "*/node_modules/*",
      ".git/*",
      "*/.git/*",
      "*.env",
      "*.env.*",
      "*.pem",
      "*.key",
      "*.pyc",
      "__pycache__/*",
    ],
    { cwd: pluginDir, encoding: "utf8" }
  );
  if (zipResult.status !== 0) {
    fail(
      `Failed to create ZIP archive:\npython3: ${pyResult.stderr || pyResult.error}\nzip: ${zipResult.stderr || zipResult.error}`
    );
  }
}

/* ---- 4. Report summary -------------------------------------------------- */

const zipBytes = readFileSync(outZip);
const sha256 = createHash("sha256").update(zipBytes).digest("hex");
const sizeKB = (zipBytes.length / 1024).toFixed(1);

console.log(`PASS  Validated manifests, 512x512 light/dark icons, and ${skillEntries.length} skills`);
console.log(`PASS  Built ${relative(repoRoot, outZip)}`);
console.log(`      Files:  ${filesToPack.length}`);
console.log(`      Size:   ${zipBytes.length} bytes (${sizeKB} KiB)`);
console.log(`      SHA256: ${sha256}`);
