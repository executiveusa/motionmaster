#!/usr/bin/env node
/**
 * Update the plug-in manifests to say what the package now is.
 *
 *   node scripts/update-manifests.mjs
 *
 * An agent reads the manifest before it reads anything else. A manifest that
 * says "61 skills" when the package holds 64 is not a copy problem — it is a
 * wrong instruction to every agent that loads the package, and the contract
 * gate exists to catch exactly that.
 *
 * The long description is the package's pitch, so it is rewritten here
 * rather than by hand in six files that would drift apart. The JSON is
 * parsed and re-serialised, so the escapes stay correct.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const MANIFESTS = [
  ".agents/plugins/marketplace.json",
  ".claude-plugin/marketplace.json",
  ".cursor-plugin/marketplace.json",
  "plugins/motion-master/.claude-plugin/plugin.json",
  "plugins/motion-master/.codex-plugin/plugin.json",
  "plugins/motion-master/plugin.json",
];

/* The count is read, never typed: the manifest says what the package holds. */
const skills = readdirSync(join(ROOT, "plugins", "motion-master", "skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).length;

const LONG = [
  "Motion Master is an in-house motion-design studio for AI agents.",
  `It ships ${skills} skills: the LottieFiles motion-design doctrine, the official GSAP and Remotion skills, the motionmaxxing craft law with its measured gates, 104 style recipes vendored from openmotion, 124 authored shot cards, 244 reusable motion effects and a 3988-item open-source prompt library, each keeping its own licence and attribution.`,
  "The Motion Master router adds the motion doctrine, the palette and type tokens, the anti-slop rules and the brand kits.",
  "",
  "The MCP server exposes 52 tools. It plans the shot list and writes the animation, then renders the file on your own machine and hands you a video you own.",
  "There is a deterministic prompt enhancer that diagnoses a weak brief and fills only what is missing, 448 installable HyperFrames motion blocks with the lint and layout gate that decides what ships, a render queue that works one job at a time, and a 1470-sound effects shelf. An HTTP API at /api/v1 serves the same tools to scripts and CI.",
  "",
  "Two skills make it a production tool rather than a demo. Style-catalogue is the house's 104 style recipes with the films that render them. Ad-intelligence reads the Meta Ad Library and the Google Ads Transparency Center without an ad account, scores what it finds, and rebuilds the winner better using the recreate method, PROVEN-BETTER-NEW and a weighted parity score.",
  "",
  "Every render passes a hard gate: contrast, text floor, occlusion, overlap and the motion budget. A render that fails the gate is not published.",
  "",
  "Motion Master is not on sale. It is used in-house. The terms it would ship under are recorded in licence.json at the repo root and are not published.",
].join("\n");

const SHORT = [
  "Motion design for AI agents:",
  `${skills} skills,`,
  "the Motion Master doctrine and tokens, a deterministic storyboard planner, a catalogue of 104 style recipes with the films that render them, and an ad-intelligence skill that reads the Meta Ad Library and the Google Ads Transparency Center without an ad account. It is used in-house and is not on sale.",
].join(" ");

for (const name of MANIFESTS) {
  const path = join(ROOT, name);
  const text = readFileSync(path, "utf8");
  const json = JSON.parse(text);
  let touched = 0;

  const walk = (node) => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (key === "longDescription" && typeof value === "string" && value.includes("Motion Master is an in-house")) {
        node[key] = LONG;
        touched += 1;
      } else if (key === "description" && typeof value === "string" && /\d+ skills/.test(value)) {
        node[key] = value.replace(/\d+ skills/, `${skills} skills`).replace(/\d+ motion skills/, `${skills} motion skills`);
        touched += 1;
      } else {
        walk(value);
      }
    }
  };
  walk(json);

  if (touched) {
    writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
    console.log(`updated ${name} (${touched} field${touched === 1 ? "" : "s"})`);
  } else {
    console.log(`no change ${name}`);
  }
}
console.log(`the package ships ${skills} skills`);
