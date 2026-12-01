/**
 * api.ts — the HTTP API.
 *
 * The MCP server is the agent surface; this is the same product over plain
 * HTTP, for anything that is not an MCP client: a script, a CI job, a web
 * app, another agent's tool belt.
 *
 * Every endpoint returns JSON. Every endpoint reads the same files the MCP
 * tools read, so the two can never disagree.
 *
 *   GET  /api/v1                     the index of everything below
 *   GET  /api/v1/openapi.json        the OpenAPI description of this API
 *   GET  /api/v1/skills              the motion skills in the pack
 *   GET  /api/v1/tokens              the motion tokens
 *   GET  /api/v1/clips               the gallery clips and their prompts
 *   GET  /api/v1/licence             the terms, as recorded
 *   GET  /api/v1/library/collections
 *   GET  /api/v1/library/categories
 *   GET  /api/v1/library/items       ?query=&collection=&category=&kind=&limit=&offset=
 *   GET  /api/v1/library/items/:id
 *   GET  /api/v1/shots               ?role=&query=&limit=
 *   GET  /api/v1/shots/:id
 *   POST /api/v1/shots/plan          { brief, durationSeconds?, maxShots? }
 *   GET  /api/v1/effects             ?category=&query=&limit=
 *   GET  /api/v1/effects/:id
 *   GET  /api/v1/blocks              ?tag=&query=&type=&limit=&offset=
 *   GET  /api/v1/blocks/:id
 *   POST /api/v1/blocks/fill         { brief, block?, values?, headline? }
 *   POST /api/v1/compositions/hyperframes  { storyboard }
 *   GET  /api/v1/sfx/kinds
 *   GET  /api/v1/sfx                 ?kind=&query=&source=&limit=&offset=
 *   GET  /api/v1/sfx/:id
 *   POST /api/v1/sound/plan          { brief, beats? }
 *   GET  /api/v1/films
 *   POST /api/v1/films               { brief, shots?, tags?, title?, sound? }
 *   GET  /api/v1/films/:id
 *
 * Authentication is optional. Set MOTION_MASTER_API_KEY and every /api/v1
 * route needs `Authorization: Bearer <key>`; leave it unset and the API is
 * open, which is the right thing for a server running on your own machine.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { appendFileSync, createReadStream, existsSync, lstatSync, mkdirSync, realpathSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import type { Config } from "./config.js";
import { listSkills } from "./skills.js";
import { loadTokens, tokenSource } from "./tokens.js";
import { readGallery } from "./clips.js";
import { LICENCE, licenceSentence } from "./licence.js";
import {
  browse,
  getItem,
  listCategories,
  loadBlocks,
  loadCatalogue,
} from "./library.js";
import { fillBlock, headlineFrom, matchBlocks, type MotionBlock } from "./blocks.js";
import {
  getHouseStyle,
  listHouseStyles,
  loadAdCorpus,
  loadScoredAds,
  loadStyleCatalogue,
  styleCataloguePath,
} from "./styles.js";
import { enhance, type TokenShape } from "./enhancer.js";
import { requestHunyuanVisual } from "./hunyuan-prompt.js";
import { buildHyperFramesProject } from "./hyperframes-composer.js";
import { buildComposition, normalizeStoryboard } from "./composer.js";
import { browseSfx, getSfx, loadSfx, planSound, sfxKinds } from "./sfx.js";
import { isQualified, loadVerdicts } from "./verdicts.js";
import { loadBlockRoles } from "./roles.js";
import {
  copyKitFiles,
  buildFilmProject,
  planFilm,
  writeHostComposition,
  type KitTake,
} from "./film.js";
import {
  filmSlug,
  filmsDir,
  listFilms,
  readJob,
  writeJob,
  type RenderJob,
} from "./render.js";
import { readFileSync, writeFileSync } from "node:fs";
import { createProject, createProjectJob, listProjectJobs, listProjects, projectsRoot, readProject, readProjectJob, readRevision, saveRevision, transitionProjectJob } from "./projects.js";
import { cancelRunningProjectJob, processProjectQueue, projectWorkerEnabled } from "./project-worker.js";
import {
  BoardSyncError, boardSyncArtifactPath, cancelBoardSyncJob, checkReadiness, listBoardSyncJobs, readBoardSyncJob, startBoardSyncJob,
} from "./board-sync.js";
import { exportProjectSource, importProjectSource } from "./project-source-bundle.js";
import { getShot, loadShots, matchShots, planShots, SHOT_ROLES, type ShotRole } from "./shots.js";
import { getEffect, loadEffectCategories, loadEffects, matchEffects } from "./effects.js";
import { getBrandKit, listBrandKits, resolveTokens, saveBrandKit } from "./brandkit.js";
import {
  PLACEMENTS,
  placement,
  checkCopy,
  cropLoss,
  safeAreaOf,
  safeZoneFractions,
  preflight,
  type PlacementId,
} from "./meta.js";
import { execFileSync } from "node:child_process";
import { Supervisor, defaultLedgerPath, readLedger } from "./supervisor.js";
import { inboxDir, submitBrief } from "./inbox.js";
import { readMetrics } from "./metrics.js";
import { loadTenants, tenantForKey, withinQuota, type Tenant } from "./tenants.js";
import { getHouseTemplate, houseLibraryPath, houseLibraryProblems, listHouseTemplates, loadHouseLibrary, planHouseTemplate } from "./houselibrary.js";
import { queueState, reconcileJobs } from "./queue.js";

export const API_PREFIX = "/api/v1";

function writeJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
    // Preserve the exact allowlisted CORS origin set by createHttpHandler.
    // A wildcard here silently overrides the private-route origin policy.
  });
  res.end(payload);
}

function fail(res: ServerResponse, status: number, error: string, extra: Record<string, unknown> = {}): void {
  writeJson(res, status, { error, ...extra });
}

function num(value: string | null, fallback: number): number {
  const parsed = Number(value ?? "");
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Read a JSON request body, up to a sane size. */
async function readJson(req: IncomingMessage, limit = 4_000_000): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = chunk as Buffer;
    size += buf.length;
    if (size > limit) throw new Error("Request body too large.");
    chunks.push(buf);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

/** Read an uploaded gzip source archive as bytes; never decode it as JSON. */
async function readSourceArchive(req: IncomingMessage): Promise<Buffer> {
  const limit = 64 * 1024 * 1024;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = chunk as Buffer;
    size += bytes.length;
    if (size > limit) throw new Error("Source archive exceeds upload limit.");
    chunks.push(bytes);
  }
  return Buffer.concat(chunks);
}

/**
 * Is this request allowed? An unset key means the API is open, which is the
 * right default for a server on somebody's own machine.
 */
/**
 * Who is making this request?
 *
 * Three modes, and which one is in force is decided by configuration rather
 * than by a default:
 *
 *   - **No tenants file and no API key** — one studio, open. That is
 *     development, and it is honest about being development.
 *   - **An API key** — one studio, one key. The key is compared and never
 *     logged.
 *   - **A tenants file** — several studios, one key each, and a key is
 *     **required**. A tenants file that exists and the studio still lets
 *     anybody in would be a mistake, not a convenience.
 */
export interface RequestIdentity {
  authorised: boolean;
  /** The tenant, when there is one. */
  tenant?: Tenant;
  /** The reason it was refused, when it was. */
  reason?: string;
}

export function identify(req: IncomingMessage, repoRoot: string): RequestIdentity {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  const { tenants, error } = loadTenants(repoRoot);
  if (error) {
    return { authorised: false, reason: error };
  }

  if (tenants.length > 0) {
    if (!token) {
      return { authorised: false, reason: "A bearer key is required: this studio has tenants." };
    }
    const tenant = tenantForKey(repoRoot, token);
    if (!tenant) {
      return { authorised: false, reason: "That key does not belong to a tenant." };
    }
    return { authorised: true, tenant };
  }

  const key = process.env.MOTION_MASTER_API_KEY?.trim();
  if (!key) return { authorised: true };
  if (token.length > 0 && token === key) return { authorised: true };
  return { authorised: false, reason: "A valid bearer key is required." };
}

/** The old boolean check, kept for the one place that only needs a yes. */
export function authorised(req: IncomingMessage): boolean {
  const key = process.env.MOTION_MASTER_API_KEY?.trim();
  if (!key) return true;
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  return token.length > 0 && token === key;
}

/** The OpenAPI description, generated from the same tables the routes use. */
export function openApiDocument(config: Config): Record<string, unknown> {
  const json = (schema: unknown) => ({ "application/json": { schema } });
  const str = { type: "string" };
  const num = { type: "number" };
  const bool = { type: "boolean" };
  const obj = { type: "object" };
  const arr = (items: unknown) => ({ type: "array", items });

  return {
    openapi: "3.1.0",
    info: {
      title: "Motion Master API",
      version: "1.0.0",
      summary: "Motion design over HTTP: a library of prompts and motion blocks, sound, and a renderer.",
      description:
        "The same product the MCP server exposes, over plain HTTP. Every route reads the files in the " +
        "repository, so an API response and an MCP tool result can never disagree. " +
        licenceSentence(),
      license: { name: LICENCE.type },
    },
    // Relative root keeps the declared /api/v1 paths from acquiring a second
    // /api/v1 prefix, and works when the API is behind a same-origin proxy.
    servers: [{ url: "/" }],
    security: process.env.MOTION_MASTER_API_KEY
      ? [{ bearerAuth: [] }]
      : [],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer" },
      },
      schemas: {
        Error: {
          type: "object",
          properties: { error: str },
          required: ["error"],
        },
      },
    },
    paths: {
      [`${API_PREFIX}/skills`]: {
        get: { summary: "The motion skills in the pack.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/tokens`]: {
        get: { summary: "The motion tokens.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/kits`]: {
        get: { summary: "The brand kits: per-project overrides of the tokens.", responses: { 200: { description: "ok", content: json(obj) } } },
        post: {
          summary: "Write a brand kit. It is validated first and a kit with problems is not written.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 201: { description: "written", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/kits/{id}`]: {
        get: {
          summary: "One brand kit, with the tokens it overrides and the resolved result.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/queue`]: {
        get: { summary: "What the render queue is doing.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/scenes`]: {
        get: { summary: "The house scenes: the reusable shots the studio renders from.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/scenes/{id}`]: {
        get: {
          summary: "One house scene, in full.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/scenes/plan`]: {
        post: {
          summary: "Fill a house scene from a brief.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/clips`]: {
        get: { summary: "The gallery clips and the exact prompt behind each.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/prompts/enhance`]: {
        post: {
          summary: "Preview an improved motion brief without rendering or changing the original.",
          requestBody: { required: true, content: json({ type: "object", properties: { prompt: str }, required: ["prompt"] }) },
          responses: { 200: { description: "Enhanced brief and original for review", content: json(obj) }, 400: { description: "Invalid brief", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/licence`]: {
        get: { summary: "The terms, as recorded.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/library/collections`]: {
        get: { summary: "The nine collections, with their licences.", responses: { 200: { description: "ok", content: json(arr(obj)) } } },
      },
      [`${API_PREFIX}/library/categories`]: {
        get: {
          summary: "Every category, with its count.",
          parameters: [{ name: "collection", in: "query", schema: str }],
          responses: { 200: { description: "ok", content: json(arr(obj)) } },
        },
      },
      [`${API_PREFIX}/library/items`]: {
        get: {
          summary: "Browse the library.",
          parameters: [
            { name: "query", in: "query", schema: str },
            { name: "collection", in: "query", schema: str },
            { name: "category", in: "query", schema: str },
            { name: "kind", in: "query", schema: str },
            { name: "limit", in: "query", schema: num },
            { name: "offset", in: "query", schema: num },
          ],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/library/items/{id}`]: {
        get: {
          summary: "One library item, with its licence.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/blocks`]: {
        get: {
          summary: "The HyperFrames motion blocks.",
          parameters: [
            { name: "tag", in: "query", schema: str },
            { name: "query", in: "query", schema: str },
            { name: "type", in: "query", schema: str },
            { name: "limit", in: "query", schema: num },
            { name: "offset", in: "query", schema: num },
          ],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/blocks/{id}`]: {
        get: {
          summary: "One motion block, in full: its variables, its files, its defaults.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/shots`]: {
        get: {
          summary: "The shot cards: the vocabulary a film is built from.",
          parameters: [
            { name: "role", in: "query", schema: str },
            { name: "query", in: "query", schema: str },
            { name: "limit", in: "query", schema: num },
          ],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/shots/{id}`]: {
        get: {
          summary: "One shot card in full.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/shots/plan`]: {
        post: {
          summary: "Plan the shots of a film from a brief.",
          requestBody: {
            required: true,
            content: json({
              type: "object",
              properties: { brief: str, durationSeconds: num, maxShots: num },
              required: ["brief"],
            }),
          },
          responses: { 200: { description: "ok", content: json(obj) }, 400: { description: "no brief", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/effects`]: {
        get: {
          summary: "The effect shelf: small reusable pieces of craft, each one a file of code.",
          parameters: [
            { name: "category", in: "query", schema: str },
            { name: "query", in: "query", schema: str },
            { name: "limit", in: "query", schema: num },
          ],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/effects/{id}`]: {
        get: {
          summary: "One effect, with the path to its source.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/blocks/fill`]: {
        post: {
          summary: "Fill a motion block from a brief.",
          requestBody: {
            required: true,
            content: json({
              type: "object",
              properties: { brief: str, block: str, values: obj, headline: str },
              required: ["brief"],
            }),
          },
          responses: { 200: { description: "ok", content: json(obj) }, 400: { description: "no match", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/compositions/hyperframes`]: {
        post: {
          summary: "Build a HyperFrames project from a storyboard.",
          requestBody: { required: true, content: json(obj) },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/compositions/remotion`]: {
        post: {
          summary: "Build a Remotion composition from a storyboard.",
          requestBody: { required: true, content: json(obj) },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/supervisor/status`]: {
        get: { summary: "The queue, the interrupted jobs and the ledger's counts.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/supervisor/ledger`]: {
        get: { summary: "The ledger: one line per event, append-only.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/supervisor/metrics`]: {
        get: {
          summary: "The loop's counters, counted from the ledger. Every number traces back to a line in it.",
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/supervisor/brief`]: {
        post: {
          summary: "Put a brief in the inbox. The loop takes it on its next tick.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 201: { description: "queued", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/supervisor/tick`]: {
        post: {
          summary: "Run the loop: take the oldest queued job, gate it, repair it, render it, publish it.",
          requestBody: { required: false, content: { "application/json": { schema: obj } } },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/meta/placements`]: {
        get: { summary: "Meta's placements: the sizes, the safe zones and the text limits.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/meta/copy/check`]: {
        post: {
          summary: "Check a primary text and a headline against a placement's character limits.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/meta/plan`]: {
        post: {
          summary: "Plan an ad for a placement: the frame, the safe area and where the type goes.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/meta/build`]: {
        post: {
          summary: "Build the ad: a composition authored at the placement's own size.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/meta/preflight`]: {
        post: {
          summary: "Measure a rendered file against its placement.",
          requestBody: { required: true, content: { "application/json": { schema: obj } } },
          responses: { 200: { description: "ok", content: json(obj) }, 422: { description: "outside the contract", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/sfx/kinds`]: {
        get: { summary: "The sound vocabulary.", responses: { 200: { description: "ok", content: json(arr(obj)) } } },
      },
      [`${API_PREFIX}/sfx`]: {
        get: {
          summary: "Search the sound library.",
          parameters: [
            { name: "kind", in: "query", schema: str },
            { name: "query", in: "query", schema: str },
            { name: "source", in: "query", schema: str },
            { name: "limit", in: "query", schema: num },
            { name: "offset", in: "query", schema: num },
          ],
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/sfx/{id}`]: {
        get: {
          summary: "One sound, with its licence and its measured level.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/sound/plan`]: {
        post: {
          summary: "Plan the sound for a set of beats.",
          requestBody: { required: true, content: json(obj) },
          responses: { 200: { description: "ok", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/projects`]: {
        get: { summary: "List private local projects.", responses: { 200: { description: "ok", content: json(arr(obj)) } } },
        post: {
          summary: "Create a private local project and its first immutable revision.",
          requestBody: { required: true, content: json({
            type: "object", properties: { title: str, brief: str, shots: arr(obj) },
            required: ["title", "brief"],
          }) },
          responses: { 201: { description: "created", content: json(obj) }, 400: { description: "invalid input", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/projects/import`]: {
        post: { summary: "Import a validated source archive as a new private project; imported code is never executed.",
          requestBody: { required: true, content: { "application/gzip": { schema: { type: "string", format: "binary" } } } },
          responses: { 201: { description: "new project", content: json(obj) }, 400: { description: "invalid archive", content: json(obj) }, 401: { description: "unauthorized" } } },
      },
      [`${API_PREFIX}/projects/{id}`]: {
        get: { summary: "Reopen the current project revision.", responses: {
          200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) },
        } },
      },
      [`${API_PREFIX}/projects/{id}/revisions`]: {
        post: {
          summary: "Save a new immutable revision with optimistic concurrency.",
          requestBody: { required: true, content: json({
            type: "object", properties: { expectedRevision: num, title: str, brief: str, shots: arr(obj) },
            required: ["expectedRevision", "title", "brief", "shots"],
          }) },
          responses: { 201: { description: "created", content: json(obj) }, 409: { description: "revision conflict", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/projects/{id}/revisions/{number}`]: {
        get: { summary: "Read an immutable project revision.", responses: {
          200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) },
        } },
      },
      [`${API_PREFIX}/projects/{id}/jobs`]: {
        get: { summary: "List durable render jobs for a private project.", responses: { 200: { description: "ok", content: json(arr(obj)) } } },
        post: { summary: "Queue a project revision for rendering (does not start the worker).",
          requestBody: { required: true, content: json({ type: "object", properties: { revision: num }, required: ["revision"] }) },
          responses: { 201: { description: "queued", content: json(obj) } } },
      },
      [`${API_PREFIX}/projects/{id}/jobs/{jobId}`]: {
        get: { summary: "Read a durable job's current status.", responses: { 200: { description: "ok", content: json(obj) } } },
      },
      [`${API_PREFIX}/projects/{id}/jobs/{jobId}/artifact`]: {
        get: { summary: "Download an authenticated completed MP4.", responses: { 200: { description: "video/mp4" }, 401: { description: "unauthorized" }, 409: { description: "not ready" } } },
        head: { summary: "Inspect an authenticated completed MP4.", responses: { 200: { description: "video/mp4" } } },
      },
      [`${API_PREFIX}/projects/{id}/jobs/{jobId}/source`]: {
        get: { summary: "Download a private, checksum-verified editable source archive (gzip JSON; not MP4).", responses: { 200: { description: "application/gzip" }, 401: { description: "unauthorized" }, 409: { description: "source unavailable" } } },
      },
      [`${API_PREFIX}/board-sync/readiness`]: {
        get: { summary: "Is board-sync ready on this machine (python, ffmpeg, browser, packages, GSAP, input root)? Nothing is installed.", responses: { 200: { description: "readiness", content: json(obj) } } },
      },
      [`${API_PREFIX}/board-sync/jobs`]: {
        get: { summary: "Recent board-sync jobs.", responses: { 200: { description: "jobs", content: json(obj) } } },
        post: { summary: "Start a local board-sync job for a folder under the input root: body { input, only? }. .m-root boards, one WAV and a words.tsv are required.", responses: { 202: { description: "started", content: json(obj) }, 400: { description: "invalid input" }, 409: { description: "not ready or a job is running" } } },
      },
      [`${API_PREFIX}/board-sync/jobs/{id}`]: {
        get: { summary: "One board-sync job: status, log tail, artifacts.", responses: { 200: { description: "job", content: json(obj) } } },
      },
      [`${API_PREFIX}/board-sync/jobs/{id}/cancel`]: {
        post: { summary: "Cancel a running board-sync job.", responses: { 200: { description: "cancelling", content: json(obj) } } },
      },
      [`${API_PREFIX}/board-sync/jobs/{id}/artifacts/{name}`]: {
        get: { summary: "Download one allow-listed artifact of a ready job.", responses: { 200: { description: "file" } } },
      },
      [`${API_PREFIX}/projects/{id}/jobs/{jobId}/cancel`]: {
        post: { summary: "Cancel a queued job or abort a running HyperFrames render.", responses: { 200: { description: "cancelled", content: json(obj) } } },
      },
      [`${API_PREFIX}/projects/{id}/jobs/{jobId}/retry`]: {
        post: { summary: "Requeue a failed job; execution requires a worker.", responses: { 200: { description: "queued", content: json(obj) } } },
      },
      [`${API_PREFIX}/films`]: {
        get: { summary: "The films rendered here.", responses: { 200: { description: "ok", content: json(arr(obj)) } } },
        post: {
          summary: "Plan, build and render a film from a brief.",
          requestBody: {
            required: true,
            content: json({ type: "object", properties: { brief: str, shots: num, tags: arr(str), title: str, sound: bool }, required: ["brief"] }),
          },
          responses: { 200: { description: "the job", content: json(obj) }, 400: { description: "no block matched", content: json(obj) } },
        },
      },
      [`${API_PREFIX}/films/{id}`]: {
        get: {
          summary: "One film, or the state of its render.",
          parameters: [{ name: "id", in: "path", required: true, schema: str }],
          responses: { 200: { description: "ok", content: json(obj) }, 404: { description: "not found", content: json(obj) } },
        },
      },
    },
  };
}

/**
 * Handle an API request. Returns true when the request was an API request and
 * has been answered.
 */
export async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
  path: string,
  config: Config,
): Promise<boolean> {
  if (!path.startsWith(API_PREFIX)) return false;

  const method = req.method ?? "GET";
  const query = new URL(req.url ?? "/", "http://localhost").searchParams;

  const identity = identify(req, config.repoRoot);
  if (!identity.authorised) {
    fail(res, 401, identity.reason ?? "This API needs a bearer token.", {
      hint:
        "Send Authorization: Bearer <key>. With tenants configured the key decides which tenant you " +
        "are; with a single API key it decides whether you may be here at all.",
    });
    return true;
  }
  const tenantId = identity.tenant?.id;

  /**
   * The audit trail.
   *
   * One line per mutating request: who, what, and when. The key is never
   * written down — only the tenant it belongs to — because an audit log
   * that holds secrets is a place to leak them from.
   */
  const audit = (action: string, detail?: string): void => {
    if (method === "GET" || method === "HEAD") return;
    try {
      const dir = join(config.repoRoot, "workspace", "audit");
      mkdirSync(dir, { recursive: true });
      appendFileSync(
        join(dir, "audit.jsonl"),
        `${JSON.stringify({ at: new Date().toISOString(), action, tenant: tenantId ?? null, detail: detail ?? null, route })}\n`,
        "utf8",
      );
    } catch {
      /* An audit that cannot be written must not take the request down. */
    }
  };

  const route = path.slice(API_PREFIX.length) || "/";

  // ── the index ─────────────────────────────────────────────────────────────
  if (route === "/" && method === "GET") {
    writeJson(res, 200, {
      name: "Motion Master API",
      version: "1.0.0",
      openapi: `${API_PREFIX}/openapi.json`,
      licence: licenceSentence(),
      endpoints: [
        "GET  /skills",
        "GET  /tokens",
        "GET  /kits",
        "GET  /kits/{id}",
        "POST /kits",
        "GET  /queue",
        "GET  /scenes",
        "GET  /scenes/{id}",
        "POST /scenes/plan",
        "GET  /clips",
        "GET  /licence",
        "POST /prompts/enhance",
        "GET  /board-sync/readiness",
        "GET  /board-sync/jobs",
        "POST /board-sync/jobs",
        "GET  /board-sync/jobs/{id}",
        "POST /board-sync/jobs/{id}/cancel",
        "GET  /board-sync/jobs/{id}/artifacts/{name}",
        "GET  /library/collections",
        "GET  /library/categories",
        "GET  /library/items",
        "GET  /library/items/{id}",
        "GET  /shots",
        "GET  /shots/{id}",
        "POST /shots/plan",
        "GET  /effects",
        "GET  /effects/{id}",
        "GET  /blocks",
        "GET  /blocks/{id}",
        "POST /blocks/fill",
        "POST /compositions/hyperframes",
        "POST /compositions/remotion",
        "GET  /sfx/kinds",
        "GET  /sfx",
        "GET  /sfx/{id}",
        "POST /sound/plan",
        "GET  /projects",
        "POST /projects",
        "POST /projects/import",
        "GET  /projects/{id}",
        "POST /projects/{id}/revisions",
        "GET  /projects/{id}/revisions/{number}",
        "GET  /projects/{id}/jobs",
        "POST /projects/{id}/jobs",
        "GET  /projects/{id}/jobs/{jobId}",
        "GET  /projects/{id}/jobs/{jobId}/artifact",
        "GET  /projects/{id}/jobs/{jobId}/source",
        "POST /projects/{id}/jobs/{jobId}/cancel",
        "POST /projects/{id}/jobs/{jobId}/retry",
        "GET  /films",
        "POST /films",
        "GET  /films/{id}",
      ],
      mcp: config.publicUrl,
    });
    return true;
  }

  // A preview-only operation: uses the SAME deterministic enhancer as MCP.
  // The UI never automatically substitutes the result or starts rendering.
  if (route === "/prompts/enhance" && method === "POST") {
    let body: unknown;
    try { body = await readJson(req, 16384); }
    catch { fail(res, 400, "A valid JSON brief is required."); return true; }
    const raw = body && typeof body === "object" && "prompt" in body
      ? (body as { prompt: unknown }).prompt : undefined;
    if (typeof raw !== "string" || !raw.trim() || raw.length > 6000) {
      fail(res, 400, "prompt must contain 1–6000 characters.");
      return true;
    }
    const result = enhance(raw, loadCatalogue(config.libraryPath), loadTokens(config.tokensPath) as unknown as TokenShape, {});
    const useHunyuan = body && typeof body === "object" && "provider" in body &&
      (body as { provider?: unknown }).provider === "hunyuan";
    // Hunyuan is trained for image prompts. Preserve the deterministic motion
    // contract and append only a user-reviewable visual note if requested.
    if (useHunyuan) {
      const suggestion = await requestHunyuanVisual(raw);
      if (suggestion.visual) {
        writeJson(res, 200, {
          ...result,
          enhanced: result.enhanced + "\n\nOPTIONAL VISUAL DIRECTION (HUNYUAN — REVIEW BEFORE USE)\n" + suggestion.visual,
          provider: "hunyuan + motion-master",
          applied: false,
          warning: "Image-prompt visual direction only; it does not render or override the original brief.",
        });
      } else {
        writeJson(res, 200, { ...result, provider: "motion-master", applied: false, warning: suggestion.warning });
      }
    } else {
      writeJson(res, 200, { ...result, provider: "motion-master", applied: false });
    }
    return true;
  }

  if (route === "/openapi.json" && method === "GET") {
    writeJson(res, 200, openApiDocument(config));
    return true;
  }

  // ── the pack ──────────────────────────────────────────────────────────────
  if (route === "/skills" && method === "GET") {
    const skills = listSkills(config.skillsDir);
    writeJson(res, 200, { total: skills.length, skills });
    return true;
  }

  if (route === "/tokens" && method === "GET") {
    writeJson(res, 200, { source: tokenSource(config.tokensPath), tokens: loadTokens(config.tokensPath) });
    return true;
  }

  /* ── brand kits ────────────────────────────────────────────────────────── */
  if (route === "/kits" && method === "GET") {
    const kits = listBrandKits(config.repoRoot);
    writeJson(res, 200, {
      path: config.brandKitsPath,
      total: kits.length,
      note:
        "A kit overrides the canonical tokens for one brand. It may not remove a token and it may not " +
        "change the system identity.",
      kits,
    });
    return true;
  }

  if (route.startsWith("/kits/") && method === "GET") {
    const id = decodeURIComponent(route.slice("/kits/".length));
    const base = loadTokens(config.tokensPath);
    const { kit, problems } = getBrandKit(config.repoRoot, id, base);
    if (!kit) {
      writeJson(res, 404, { error: `There is no usable kit called "${id}".`, problems });
      return true;
    }
    writeJson(res, 200, {
      id: kit.id,
      name: kit.name,
      notes: kit.notes,
      problems,
      overrides: kit,
      resolved: resolveTokens(base, kit),
    });
    return true;
  }

  if (route === "/kits" && method === "POST") {
    const body = (await readJson(req)) as Record<string, unknown>;
    const base = loadTokens(config.tokensPath);
    const result = saveBrandKit(config.repoRoot, body, base);
    if (!result.saved) {
      writeJson(res, 400, { error: "The kit was not written because it has problems.", problems: result.problems });
      return true;
    }
    writeJson(res, 201, { saved: true, id: body.id, path: result.path });
    return true;
  }

  /* ── the render queue ─────────────────────────────────────────────────── */
  if (route === "/queue" && method === "GET") {
    const interrupted = reconcileJobs(config.repoRoot);
    writeJson(res, 200, {
      ...queueState(config.repoRoot, {
        concurrency: Math.max(1, config.renderConcurrency),
        target: config.renderTarget,
        remoteUrl: config.renderRemoteUrl,
      }),
      remoteConfigured: Boolean(config.renderRemoteUrl),
      remoteUrl: config.renderRemoteUrl ?? null,
      interrupted,
    });
    return true;
  }

  /* ── the house library ────────────────────────────────────────────────── */
  if (route === "/scenes" && method === "GET") {
    const library = loadHouseLibrary(config.repoRoot);
    const url = new URL(req.url ?? "/", "http://localhost");
    const role = url.searchParams.get("role") ?? undefined;
    const query = url.searchParams.get("query") ?? undefined;
    const limit = num(url.searchParams.get("limit"), 0);
    const templates = listHouseTemplates(config.repoRoot, { role, query, limit: limit || undefined });
    writeJson(res, 200, {
      source: houseLibraryPath(config.repoRoot),
      total: library.counts.total,
      matched: templates.length,
      byRole: library.counts.byRole,
      problems: houseLibraryProblems(config.repoRoot),
      templates,
    });
    return true;
  }

  if (route.startsWith("/scenes/") && method === "GET" && !route.endsWith("/plan")) {
    const id = decodeURIComponent(route.slice("/scenes/".length));
    const template = getHouseTemplate(config.repoRoot, id);
    if (!template) {
      writeJson(res, 404, { error: `There is no house scene called "${id}".` });
      return true;
    }
    writeJson(res, 200, { source: houseLibraryPath(config.repoRoot), template, problems: houseLibraryProblems(config.repoRoot) });
    return true;
  }

  if (route === "/scenes/plan" && method === "POST") {
    const body = (await readJson(req)) as {
      id?: string;
      brief?: string;
      values?: Record<string, unknown>;
      headline?: string;
      brand_kit?: string;
    };
    if (!body.id || !body.brief) {
      writeJson(res, 400, { error: "A scene plan needs a scene id and a brief." });
      return true;
    }
    const base = loadTokens(config.tokensPath);
    let tokens = base;
    let kit: { id: string; name: string } | undefined;
    const problems: unknown[] = [];
    if (body.brand_kit) {
      const found = getBrandKit(config.repoRoot, body.brand_kit, base);
      if (found.kit) {
        tokens = resolveTokens(base, found.kit);
        kit = { id: found.kit.id, name: found.kit.name };
      }
      problems.push(...found.problems);
    }
    const planned = planHouseTemplate(config.repoRoot, body.id, {
      brief: body.brief,
      tokens,
      values: body.values,
      headline: body.headline,
    });
    if (!planned.template || !planned.filled) {
      writeJson(res, 404, { error: `There is no house scene called "${body.id}".`, problems: planned.problems });
      return true;
    }
    writeJson(res, 200, { template: planned.template, filled: planned.filled, brandKit: kit, problems });
    return true;
  }

  /* ── the styles and the ads ─────────────────────────────────────────────── */

  if (route === "/styles" && method === "GET") {
    const catalogue = loadStyleCatalogue(config.repoRoot);
    const url = new URL(req.url ?? "/", "http://localhost");
    const status = url.searchParams.get("status") ?? undefined;
    const query = url.searchParams.get("query") ?? undefined;
    const limit = num(url.searchParams.get("limit"), 0);
    writeJson(res, 200, {
      source: styleCataloguePath(config.repoRoot),
      total: catalogue.counts.total,
      byStatus: catalogue.counts.byStatus,
      matched: listHouseStyles(config.repoRoot, { status, query, limit: limit || undefined }).length,
      styles: listHouseStyles(config.repoRoot, { status, query, limit: limit || undefined }),
    });
    return true;
  }

  if (route.startsWith("/styles/") && method === "GET") {
    const id = decodeURIComponent(route.slice("/styles/".length));
    const style = getHouseStyle(config.repoRoot, id);
    if (!style) {
      fail(res, 404, `There is no style called "${id}".`);
      return true;
    }
    writeJson(res, 200, style);
    return true;
  }

  if (route === "/ads" && method === "GET") {
    const corpus = loadAdCorpus(config.repoRoot);
    const scored = loadScoredAds(config.repoRoot);
    const url = new URL(req.url ?? "/", "http://localhost");
    const limit = num(url.searchParams.get("limit"), 0);
    writeJson(res, 200, {
      note:
        "Public evidence about ads that are running. The scores are the house's model over " +
        "the run dates and the creative-variant counts — they are not spend, not impressions " +
        "and not a performance claim.",
      lastRun: corpus.lastRun ?? null,
      counts: { corpus: corpus.ads.length, ranked: scored?.ranked.length ?? 0 },
      weights: scored?.weights ?? null,
      ranked: scored?.ranked.slice(0, limit || undefined) ?? [],
      ads: corpus.ads.slice(0, limit || undefined),
    });
    return true;
  }

  if (route === "/clips" && method === "GET") {
    writeJson(res, 200, readGallery(config.clipsPath));
    return true;
  }

  if (route === "/licence" && method === "GET") {
    writeJson(res, 200, LICENCE);
    return true;
  }

  // ── the library ───────────────────────────────────────────────────────────
  if (route === "/library/collections" && method === "GET") {
    const catalogue = loadCatalogue(config.libraryPath);
    writeJson(res, 200, catalogue.collections);
    return true;
  }

  if (route === "/library/categories" && method === "GET") {
    const catalogue = loadCatalogue(config.libraryPath);
    const collection = query.get("collection") ?? undefined;
    writeJson(res, 200, listCategories(catalogue, { collection }));
    return true;
  }

  if (route === "/library/items" && method === "GET") {
    const catalogue = loadCatalogue(config.libraryPath);
    const result = browse(catalogue, {
      query: query.get("query") ?? undefined,
      collection: query.get("collection") ?? undefined,
      category: query.get("category") ?? undefined,
      kind: (query.get("kind") as never) ?? undefined,
      tag: query.get("tag") ?? undefined,
      license: query.get("license") ?? undefined,
      limit: num(query.get("limit"), 20),
      offset: num(query.get("offset"), 0),
    });
    writeJson(res, 200, result);
    return true;
  }

  if (route.startsWith("/library/items/") && method === "GET") {
    const id = decodeURIComponent(route.slice("/library/items/".length));
    const catalogue = loadCatalogue(config.libraryPath);
    const item = getItem(catalogue, id);
    if (!item) {
      fail(res, 404, `No library item with id "${id}".`);
      return true;
    }
    writeJson(res, 200, item);
    return true;
  }

  // ── the motion blocks ─────────────────────────────────────────────────────
  if (route === "/blocks" && method === "GET") {
    const file = loadBlocks(config.blocksPath);
    const q = query.get("query")?.trim().toLowerCase();
    const tag = query.get("tag");
    const type = query.get("type");
    const filtered = file.blocks.filter((b) => {
      if (tag && !b.tags.includes(tag)) return false;
      if (type && b.type !== type) return false;
      if (q) {
        const hay = `${b.id} ${b.title} ${b.description} ${b.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const limit = Math.min(num(query.get("limit"), 40), 200);
    const offset = Math.max(num(query.get("offset"), 0), 0);
    writeJson(res, 200, {
      source: config.blocksPath,
      generator: file.generated,
      upstream: file.source,
      total: filtered.length,
      libraryTotal: file.count,
      tags: file.tags,
      blocks: filtered.slice(offset, offset + limit),
    });
    return true;
  }

  if (route.startsWith("/blocks/") && method === "GET" && !route.includes("/fill")) {
    const id = decodeURIComponent(route.slice("/blocks/".length));
    const file = loadBlocks(config.blocksPath);
    const found = file.blocks.find((b) => b.id === id);
    if (!found) {
      fail(res, 404, `No motion block with id "${id}".`);
      return true;
    }
    writeJson(res, 200, found);
    return true;
  }

  if (route === "/blocks/fill" && method === "POST") {
    const body = (await readJson(req)) as {
      brief?: string;
      block?: string;
      values?: Record<string, unknown>;
      headline?: string;
    };
    if (!body?.brief) {
      fail(res, 400, "A brief is required.");
      return true;
    }
    const file = loadBlocks(config.blocksPath);
    const tokenFile = loadTokens(config.tokensPath) as never;

    let chosen: MotionBlock | undefined;
    let matched: { block: MotionBlock; score: number }[] = [];
    const verdicts = loadVerdicts(config.repoRoot);
    if (body.block) {
      chosen = file.blocks.find((b) => b.id === body.block);
      if (!chosen) {
        fail(res, 404, `No motion block with id "${body.block}".`);
        return true;
      }
      /*
       * Naming a block does not excuse it.
       *
       * The matcher refuses a block the gate rejected, but this path used to
       * take the name at face value — so a disqualified block could be
       * filled and handed to a render that would then refuse it. The gate
       * is the same gate either way.
       */
      const verdict = verdicts[chosen.id];
      if (verdict && !isQualified(verdict)) {
        fail(res, 400, `The block "${chosen.id}" did not pass the house gate on this machine.`, {
          reasons: verdict.reasons,
          hint: "Ask for a block by brief instead of by name, and the matcher will pick a qualified one.",
        });
        return true;
      }
    } else {
      matched = matchBlocks(file, body.brief, {
        limit: 5,
        requireVariables: true,
        verdicts,
      });
      if (matched.length === 0) {
        fail(res, 400, "No motion block matched that brief.", {
          hint: "Name a look: title card, kinetic type, transition, product demo, data.",
        });
        return true;
      }
      chosen = matched[0].block;
    }

    const filled = fillBlock(chosen, {
      brief: body.brief,
      values: body.values,
      tokens: tokenFile,
      headline: body.headline ?? headlineFrom(body.brief),
    });
    writeJson(res, 200, {
      block: { id: chosen.id, title: chosen.title, tags: chosen.tags, duration: chosen.duration },
      matched: matched.map((m) => ({ id: m.block.id, title: m.block.title, score: m.score })),
      ...filled,
    });
    return true;
  }

  // ── the generators ────────────────────────────────────────────────────────
  if (route === "/compositions/hyperframes" && method === "POST") {
    const body = (await readJson(req)) as { storyboard?: unknown };
    const storyboard = normalizeStoryboard((body?.storyboard ?? body ?? {}) as never);
    const tokenFile = loadTokens(config.tokensPath) as never;
    const result = buildHyperFramesProject(storyboard as never, tokenFile as never, {});
    writeJson(res, 200, result);
    return true;
  }

  if (route === "/compositions/remotion" && method === "POST") {
    const body = (await readJson(req)) as { storyboard?: unknown };
    const storyboard = normalizeStoryboard((body?.storyboard ?? body ?? {}) as never);
    const tokenFile = loadTokens(config.tokensPath) as never;
    const result = buildComposition(storyboard as never, tokenFile as never);
    writeJson(res, 200, result);
    return true;
  }

  // ── the sound ─────────────────────────────────────────────────────────────
  if (route === "/shots" && method === "GET") {
    const shots = loadShots(config.skillsDir);
    const role = query.get("role");
    const q = query.get("query")?.trim();
    const limit = Math.min(num(query.get("limit"), 12), 200);
    const matched = q
      ? matchShots(shots, q, { limit }).map((m) => m.shot)
      : shots.filter((s) => !role || s.role === role).slice(0, limit);
    writeJson(res, 200, {
      source: "plugins/motion-master/skills/shotcraft/references/shots",
      upstream: "github.com/Vincentwei1021/video-shotcraft",
      licence: "Apache-2.0",
      total: shots.length,
      roles: SHOT_ROLES,
      shots: matched,
    });
    return true;
  }

  if (route.startsWith("/shots/") && method === "GET" && !route.endsWith("/plan")) {
    const id = decodeURIComponent(route.slice("/shots/".length));
    const found = getShot(loadShots(config.skillsDir), id);
    if (!found) {
      fail(res, 404, `No shot card with id "${id}".`);
      return true;
    }
    writeJson(res, 200, found);
    return true;
  }

  if (route === "/shots/plan" && method === "POST") {
    const body = (await readJson(req)) as {
      brief?: string;
      durationSeconds?: number;
      maxShots?: number;
    };
    if (!body?.brief) {
      fail(res, 400, "A brief is required.");
      return true;
    }
    const shots = loadShots(config.skillsDir);
    if (shots.length === 0) {
      fail(res, 500, "No shot cards are installed.");
      return true;
    }
    writeJson(res, 200, planShots(shots, body.brief, {
      durationSeconds: body.durationSeconds,
      maxShots: body.maxShots,
    }));
    return true;
  }

  if (route === "/effects" && method === "GET") {
    const effects = loadEffects(config.skillsDir);
    const category = query.get("category");
    const q = query.get("query")?.trim();
    const limit = Math.min(num(query.get("limit"), 12), 250);
    const matched = q
      ? matchEffects(effects, q, { limit }).map((m) => m.effect)
      : effects.filter((e) => !category || e.category === category).slice(0, limit);
    writeJson(res, 200, {
      source: "plugins/motion-master/skills/pixelfx/src",
      upstream: "github.com/patch-gg/pixelfx",
      licence: "MIT",
      total: effects.length,
      categories: loadEffectCategories(config.skillsDir),
      effects: matched,
    });
    return true;
  }

  if (route.startsWith("/effects/") && method === "GET") {
    const id = decodeURIComponent(route.slice("/effects/".length));
    const found = getEffect(loadEffects(config.skillsDir), id);
    if (!found) {
      fail(res, 404, `No effect with id "${id}".`);
      return true;
    }
    writeJson(res, 200, found);
    return true;
  }

  /* --------------------------------------------------------- the loop -- */

  if (route === "/supervisor/status" && method === "GET") {
    const supervisor = new Supervisor({ repoRoot: config.repoRoot, tenantId });
    const ledgerPath = defaultLedgerPath(config.repoRoot, tenantId);
    const ledger = readLedger(ledgerPath);
    writeJson(res, 200, {
      ledgerPath,
      totalEvents: ledger.length,
      byEvent: ledger.reduce<Record<string, number>>((counts, entry) => {
        counts[entry.event] = (counts[entry.event] ?? 0) + 1;
        return counts;
      }, {}),
      events: ledger.slice(-num(query.get("limit"), 20)),
      queued: supervisor.queuedJobs().map((job) => ({
        jobId: job.id, projectId: job.projectId, revision: job.revision, createdAt: job.createdAt,
      })),
      interrupted: supervisor.interruptedJobs().map((job) => ({
        jobId: job.id, projectId: job.projectId,
      })),
    });
    return true;
  }

  if (route === "/supervisor/ledger" && method === "GET") {
    const ledgerPath = defaultLedgerPath(config.repoRoot, tenantId);
    const ledger = readLedger(ledgerPath);
    const limit = num(query.get("limit"), 50);
    writeJson(res, 200, { ledgerPath, total: ledger.length, events: ledger.slice(-limit) });
    return true;
  }

  if (route === "/supervisor/metrics" && method === "GET") {
    writeJson(res, 200, readMetrics(config.repoRoot, tenantId));
    return true;
  }

  if (route === "/supervisor/brief" && method === "POST") {
    const body = (await readJson(req)) as { title?: string; brief?: string; name?: string };
    if (!body.title || !body.brief) {
      fail(res, 400, "A brief needs a title and a brief.");
      return true;
    }
    const path = submitBrief(config.repoRoot, { title: body.title, brief: body.brief }, body.name, tenantId);
    audit("brief.submitted", body.title);
    writeJson(res, 201, { path, inbox: inboxDir(config.repoRoot, tenantId), tenant: tenantId ?? null });
    return true;
  }

  if (route === "/supervisor/tick" && method === "POST") {
    const body = (await readJson(req)) as { ticks?: number; dryRun?: boolean; budget?: number };
    /* A tenant's quota is checked before the work is queued, not after. */
    if (identity.tenant) {
      const quota = withinQuota(config.repoRoot, identity.tenant);
      if (!quota.ok) {
        fail(res, 429, `The daily quota is spent: ${quota.used} of ${quota.limit} publishes today.`, {
          resetsAt: "midnight, local time",
        });
        return true;
      }
    }
    const supervisor = new Supervisor({
      repoRoot: config.repoRoot,
      tenantId,
      dryRun: body.dryRun ?? false,
      budget: body.budget ?? 3,
    });
    const results = [];
    for (let i = 0; i < (body.ticks ?? 1); i += 1) {
      const result = await supervisor.tick();
      results.push({
        action: result.action,
        jobId: result.jobId,
        state: result.state,
        ok: result.outcome?.ok,
        error: result.outcome?.error,
        findings: result.outcome?.findings,
        artifact: result.outcome?.artifact,
      });
      if (result.action === "idle") break;
    }
    audit("supervisor.tick", `${results.length} tick(s)`);
    writeJson(res, 200, {
      ran: results.length,
      results,
      tenant: tenantId ?? null,
      ledger: defaultLedgerPath(config.repoRoot, tenantId),
    });
    return true;
  }

  /* ------------------------------------------------------------- the ads */

  if (route === "/meta/placements" && method === "GET") {
    writeJson(res, 200, {
      placements: PLACEMENTS.map((p) => ({
        id: p.id,
        name: p.name,
        aspect: p.aspect,
        master: { width: p.width, height: p.height },
        where: p.placements,
        aspectTolerance: `${p.aspectTolerance * 100}%`,
        safeZone: safeZoneFractions(p),
        safeArea: safeAreaOf(p),
        text: p.text,
        duration: p.duration,
        minWidth: p.minWidth,
        encoding: p.encoding,
        maxFileBytes: p.maxFileBytes,
        source: p.source,
        readOn: p.readOn,
        cropLoss: cropLoss(p),
      })),
      source: "Meta Ads Guide, read 2026-11-13",
    });
    return true;
  }

  if (route === "/meta/copy/check" && method === "POST") {
    const body = (await readJson(req)) as {
      placement?: string;
      primaryText?: string;
      headline?: string;
      description?: string;
      label?: string;
    };
    const p = placement(body.placement ?? "");
    if (!p) {
      fail(res, 404, `There is no placement called "${body.placement ?? ""}".`, { placements: PLACEMENTS.map((x) => x.id) });
      return true;
    }
    const copy = {
      primaryText: body.primaryText ?? "",
      headline: body.headline ?? "",
      description: body.description ?? "",
      label: body.label ?? "",
    };
    const problems = checkCopy(copy, p);
    writeJson(res, 200, {
      ok: problems.length === 0,
      placement: { id: p.id, name: p.name, aspect: p.aspect, master: { width: p.width, height: p.height } },
      measured: {
        primaryText: { length: copy.primaryText.length, min: p.text.primaryMin, max: p.text.primaryMax },
        headline: { length: copy.headline.length, max: p.text.headlineMax },
      },
      problems,
    });
    return true;
  }

  if (route === "/meta/plan" && method === "POST") {
    const body = (await readJson(req)) as {
      placement?: string;
      claim?: string;
      eyebrow?: string;
      brand?: string;
      primaryText?: string;
      headline?: string;
      durationSeconds?: number;
    };
    const p = placement(body.placement ?? "");
    if (!p) {
      fail(res, 404, `There is no placement called "${body.placement ?? ""}".`, { placements: PLACEMENTS.map((x) => x.id) });
      return true;
    }
    const safe = safeAreaOf(p);
    const problems = checkCopy(
      { primaryText: body.primaryText ?? "", headline: body.headline ?? "", description: "", label: "" },
      p,
    );
    writeJson(res, 200, {
      ok: true,
      placement: { id: p.id, name: p.name, aspect: p.aspect, master: { width: p.width, height: p.height }, where: p.placements },
      frame: {
        safeArea: safe,
        safeZone: safeZoneFractions(p),
        typeFloorPx: Math.round(Math.min(p.width, p.height) * 0.026),
      },
      content: {
        claim: body.claim ?? "",
        eyebrow: body.eyebrow ?? null,
        brand: body.brand ?? "",
        primaryText: body.primaryText ?? "",
        headline: body.headline ?? "",
      },
      durationSeconds: body.durationSeconds ?? 6,
      copyProblems: problems,
      theAlternative: { cropLoss: cropLoss(p) },
    });
    return true;
  }

  if (route === "/meta/build" && method === "POST") {
    const body = (await readJson(req)) as {
      placement?: string;
      claim?: string;
      eyebrow?: string;
      brand?: string;
      primaryText?: string;
      headline?: string;
      accent?: string;
      out?: string;
      durationSeconds?: number;
    };
    const p = placement(body.placement ?? "");
    if (!p) {
      fail(res, 404, `There is no placement called "${body.placement ?? ""}".`, { placements: PLACEMENTS.map((x) => x.id) });
      return true;
    }
    const outDir = body.out ?? join(config.repoRoot, "studio", "ads", "build");
    const args = [
      join(config.repoRoot, "scripts", "build-meta-ad.mjs"),
      "--placement", p.id,
      "--claim", body.claim ?? "",
      "--brand", body.brand ?? "",
      "--out", outDir,
      "--primary-text", body.primaryText ?? "",
      "--headline", body.headline ?? "",
      "--duration", String(body.durationSeconds ?? 6),
    ];
    if (body.eyebrow) args.push("--eyebrow", body.eyebrow);
    if (body.accent) args.push("--accent", body.accent);
    let stdout = "";
    try {
      stdout = execFileSync("node", args, { cwd: config.repoRoot, encoding: "utf8" });
    } catch (error) {
      const e = error as { stdout?: string; stderr?: string };
      fail(res, 500, "The build failed.", { stdout: e.stdout ?? "", stderr: e.stderr ?? "" });
      return true;
    }
    writeJson(res, 200, {
      ok: true,
      placement: { id: p.id, name: p.name, aspect: p.aspect, master: { width: p.width, height: p.height } },
      outDir,
      adJson: join(outDir, "ad.json"),
      report: stdout.trim().split("\n").slice(-20).join("\n"),
    });
    return true;
  }

  if (route === "/meta/preflight" && method === "POST") {
    const body = (await readJson(req)) as { placement?: string; file?: string };
    const p = placement(body.placement ?? "");
    if (!p) {
      fail(res, 404, `There is no placement called "${body.placement ?? ""}".`, { placements: PLACEMENTS.map((x) => x.id) });
      return true;
    }
    if (!body.file) {
      fail(res, 400, "Give the file to check.");
      return true;
    }
    const path = body.file.startsWith("/") ? body.file : join(config.repoRoot, body.file);
    if (!existsSync(path)) {
      fail(res, 404, `There is no file at ${body.file}.`);
      return true;
    }
    const raw = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate:format=duration,size", "-of", "json", path],
      { encoding: "utf8" },
    );
    const probed = JSON.parse(raw) as {
      streams?: { codec_type?: string; codec_name?: string; width?: number; height?: number; r_frame_rate?: string }[];
      format?: { duration?: string; size?: string };
    };
    const video = (probed.streams ?? []).find((s) => s.codec_type === "video");
    const audio = (probed.streams ?? []).find((s) => s.codec_type === "audio");
    if (!video) {
      fail(res, 400, "That file has no video stream.");
      return true;
    }
    const [num, den] = String(video.r_frame_rate ?? "0/1").split("/").map(Number);
    const result = preflight(body.placement as PlacementId, {
      file: body.file,
      width: video.width,
      height: video.height,
      durationSeconds: probed.format?.duration ? Number(probed.format.duration) : undefined,
      bytes: statSync(path).size,
      codec: video.codec_name,
      audioCodec: audio?.codec_name,
      fps: den ? num / den : undefined,
      hasAudio: Boolean(audio),
    });
    writeJson(res, result.ok ? 200 : 422, result);
    return true;
  }

  if (route === "/sfx/kinds" && method === "GET") {
    const catalogue = loadSfx(config.sfxPath);
    writeJson(res, 200, sfxKinds(catalogue));
    return true;
  }

  if (route === "/sfx" && method === "GET") {
    const catalogue = loadSfx(config.sfxPath);
    const result = browseSfx(catalogue, {
      kind: query.get("kind") ?? undefined,
      source: query.get("source") ?? undefined,
      query: query.get("query") ?? undefined,
      limit: num(query.get("limit"), 20),
      offset: num(query.get("offset"), 0),
    });
    writeJson(res, 200, { total: result.total, items: result.items, scores: result.scores });
    return true;
  }

  if (route.startsWith("/sfx/") && method === "GET") {
    const id = decodeURIComponent(route.slice("/sfx/".length));
    const catalogue = loadSfx(config.sfxPath);
    const item = getSfx(catalogue, id);
    if (!item) {
      fail(res, 404, `No sound with id "${id}".`);
      return true;
    }
    writeJson(res, 200, item);
    return true;
  }

  if (route === "/sound/plan" && method === "POST") {
    const body = (await readJson(req)) as {
      beats?: { index?: number; label?: string; role?: string; inSeconds?: number }[];
    };
    const catalogue = loadSfx(config.sfxPath);
    const beats = (body?.beats ?? []).map((b, index) => ({
      index: b.index ?? index,
      label: b.label ?? `Beat ${index + 1}`,
      role: (b.role ?? "reveal") as never,
      inSeconds: b.inSeconds ?? index,
    }));
    const kit = planSound(catalogue, beats as never);
    writeJson(res, 200, { beats, takes: kit.takes });
    return true;
  }

  // ── board-sync (local, .m-root boards + WAV + word timings) ───────────────
  if (route === "/board-sync" || route.startsWith("/board-sync/")) {
    if (!process.env.MOTION_MASTER_API_KEY?.trim() &&
        !["127.0.0.1", "::1", "localhost"].includes(config.host)) {
      fail(res, 403, "Board-sync requires a configured API key outside loopback.");
      return true;
    }
    try {
      if (route === "/board-sync/readiness" && method === "GET") {
        writeJson(res, 200, checkReadiness(config));
        return true;
      }
      if (route === "/board-sync/jobs" && method === "GET") {
        writeJson(res, 200, { jobs: listBoardSyncJobs(config) });
        return true;
      }
      if (route === "/board-sync/jobs" && method === "POST") {
        const body = (await readJson(req, 10_000)) as { input?: unknown; only?: unknown };
        if (typeof body?.input !== "string") throw new BoardSyncError("input (a folder name under the input root) is required.");
        if (body.only !== undefined && typeof body.only !== "string") throw new BoardSyncError("only must be a string like 4,5.");
        writeJson(res, 202, startBoardSyncJob(config, body.input, body.only as string | undefined));
        return true;
      }
      const m = /^\/board-sync\/jobs\/(bs_[a-f0-9]{16})(?:\/(cancel)|\/artifacts\/([A-Za-z0-9._-]+))?$/.exec(route);
      if (m) {
        const [, id, cancel, artifact] = m;
        if (cancel && method === "POST") { cancelBoardSyncJob(config, id); writeJson(res, 200, { id, status: "cancelling" }); return true; }
        if (artifact && method === "GET") {
          const file = boardSyncArtifactPath(config, id, artifact);
          const type = file.endsWith(".mp4") ? "video/mp4" : file.endsWith(".xml") || file.endsWith(".fcpxml") ? "application/xml" : "text/markdown; charset=utf-8";
          res.writeHead(200, { "content-type": type, "content-length": statSync(file).size, "x-content-type-options": "nosniff", "content-disposition": `attachment; filename="${artifact}"` });
          createReadStream(file).pipe(res);
          return true;
        }
        if (!cancel && !artifact && method === "GET") {
          const job = readBoardSyncJob(config, id);
          if (!job) throw new BoardSyncError("Unknown job id.", 404);
          writeJson(res, 200, job);
          return true;
        }
      }
      fail(res, 404, "Unknown board-sync route.");
    } catch (error) {
      if (error instanceof BoardSyncError) fail(res, error.status, error.message);
      else fail(res, 400, error instanceof Error ? error.message : "Board-sync request failed.");
    }
    return true;
  }

  // ── private project drafts (MM-03) ─────────────────────────────────────────
  // No anonymous project storage when bound beyond loopback. Hosted auth,
  // tenant isolation and worker job execution are separate MM-05/MM-06 gates.
  if (route === "/projects" || route.startsWith("/projects/")) {
    if (!process.env.MOTION_MASTER_API_KEY?.trim() &&
        !["127.0.0.1", "::1", "localhost"].includes(config.host)) {
      fail(res, 403, "Private project storage requires a configured API key outside loopback.");
      return true;
    }

    if (route === "/projects/import" && method === "POST") {
      const mediaType = (req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
      if (mediaType !== "application/gzip" && mediaType !== "application/octet-stream") {
        fail(res, 415, "Upload a gzip JSON source archive.");
        return true;
      }
      try {
        const archive = await readSourceArchive(req);
        const imported = importProjectSource(config.repoRoot, archive);
        writeJson(res, 201, imported);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Source import failed.";
        fail(res, message.includes("upload limit") ? 413 : 400, message);
      }
      return true;
    }

    if (route === "/projects" && method === "GET") {
      writeJson(res, 200, listProjects(config.repoRoot));
      return true;
    }

    if (route === "/projects" && method === "POST") {
      const body = (await readJson(req)) as Record<string, unknown>;
      if (!body || typeof body.title !== "string" || typeof body.brief !== "string" ||
          (body.shots !== undefined && !Array.isArray(body.shots))) {
        fail(res, 400, "Project title and brief are required.");
        return true;
      }
      try {
        const created = createProject(config.repoRoot, {
          title: body.title, brief: body.brief, shots: body.shots as never,
        });
        writeJson(res, 201, created);
      } catch (error) {
        fail(res, 400, error instanceof Error ? error.message : "Invalid project.");
      }
      return true;
    }

    // A client can queue, inspect, cancel or retry a job. Only the trusted
    // worker may transition it to rendering/ready/failed.
    const jobMatch = /^\/projects\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,79})\/jobs(?:\/(j_[a-zA-Z0-9_-]+)(?:\/(cancel|retry|artifact|source))?)?$/.exec(route);
    if (jobMatch) {
      const [, projectId, jobId, action] = jobMatch;
      if (!readProject(config.repoRoot, projectId)) {
        fail(res, 404, "Project not found.");
        return true;
      }
      if (!jobId && method === "GET") {
        writeJson(res, 200, listProjectJobs(config.repoRoot, projectId));
        return true;
      }
      if (!jobId && method === "POST") {
        const body = (await readJson(req)) as { revision?: unknown };
        if (!body || !Number.isSafeInteger(body.revision) || (body.revision as number) < 1) {
          fail(res, 400, "A valid project revision is required.");
          return true;
        }
        try {
          const job = createProjectJob(config.repoRoot, projectId, body.revision as number);
          writeJson(res, 201, job);
          if (projectWorkerEnabled()) void processProjectQueue(config);
        } catch (error) {
          fail(res, 404, error instanceof Error ? error.message : "Revision not found.");
        }
        return true;
      }
      // MM-09: source archives are private, bounded and independently hashed.
      if (jobId && action === "source" && method === "GET") {
        try {
          const archive = exportProjectSource(config.repoRoot, projectId, jobId);
          res.writeHead(200, {
            "content-type": "application/gzip",
            "content-length": archive.length,
            "content-disposition": `attachment; filename="motion-master-${projectId}-${jobId}.json.gz"`,
            "cache-control": "private, no-store",
            "x-content-type-options": "nosniff",
          });
          res.end(archive);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Source export unavailable.";
          fail(res, message.includes("not found") ? 404 : 409, message);
        }
        return true;
      }
      // MM-09: never trust an artifact path supplied by the client.
      if (jobId && action === "artifact" && (method === "GET" || method === "HEAD")) {
        const job = readProjectJob(config.repoRoot, projectId, jobId);
        if (!job) {
          fail(res, 404, "Project job not found.");
          return true;
        }
        if (job.status !== "ready" || job.artifact !== `artifacts/${jobId}.mp4`) {
          fail(res, 409, "This job has no completed MP4 to download.");
          return true;
        }
        const projectDir = join(projectsRoot(config.repoRoot), projectId);
        const artifactDir = join(projectDir, "artifacts");
        const path = join(artifactDir, `${jobId}.mp4`);
        let size: number;
        try {
          const dir = lstatSync(artifactDir);
          const file = lstatSync(path);
          if (!dir.isDirectory() || dir.isSymbolicLink() ||
              !file.isFile() || file.isSymbolicLink() || file.size <= 0 ||
              !realpathSync(path).startsWith(realpathSync(projectDir) + sep)) {
            fail(res, 403, "Artifact access denied.");
            return true;
          }
          size = statSync(path).size;
        } catch {
          fail(res, 404, "The completed MP4 is missing.");
          return true;
        }
        res.writeHead(200, {
          "content-type": "video/mp4",
          "content-length": size,
          "content-disposition": `attachment; filename="${jobId}.mp4"`,
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        });
        if (method === "HEAD") {
          res.end();
        } else {
          const stream = createReadStream(path);
          stream.on("error", () => res.destroy());
          stream.pipe(res);
        }
        return true;
      }
      if (jobId && !action && method === "GET") {
        const job = readProjectJob(config.repoRoot, projectId, jobId);
        if (!job) fail(res, 404, "Project job not found.");
        else writeJson(res, 200, { ...job, ...(job.status === "ready" ? { downloadUrl: `${API_PREFIX}/projects/${projectId}/jobs/${jobId}/artifact` } : {}) });
        return true;
      }
      if (jobId && (action === "cancel" || action === "retry") && method === "POST") {
        try {
          const job = transitionProjectJob(config.repoRoot, projectId, jobId, action as "cancel" | "retry");
          if (action === "cancel") cancelRunningProjectJob(config.repoRoot, projectId, jobId);
          writeJson(res, 200, job);
          if (action === "retry" && projectWorkerEnabled()) void processProjectQueue(config);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Job transition failed.";
          fail(res, message.includes("not found") ? 404 : 409, message);
        }
        return true;
      }
      fail(res, 405, "Unsupported job method.");
      return true;
    }

    const match = /^\/projects\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,79})(?:\/revisions(?:\/([0-9]+))?)?$/.exec(route);
    if (!match) {
      fail(res, 400, "Invalid project route or id.");
      return true;
    }
    const id = match[1];
    if (match[2] && method === "GET") {
      const number = Number(match[2]);
      const revision = Number.isSafeInteger(number) ? readRevision(config.repoRoot, id, number) : undefined;
      if (!revision) fail(res, 404, "Project revision not found.");
      else writeJson(res, 200, revision);
      return true;
    }
    if (route.endsWith("/revisions") && method === "POST") {
      const body = (await readJson(req)) as Record<string, unknown>;
      if (!body || !Number.isSafeInteger(body.expectedRevision) ||
          typeof body.title !== "string" || typeof body.brief !== "string" ||
          !Array.isArray(body.shots)) {
        fail(res, 400, "expectedRevision, title, brief and shots are required.");
        return true;
      }
      try {
        const saved = saveRevision(config.repoRoot, id, body.expectedRevision as number, {
          title: body.title, brief: body.brief, shots: body.shots as never,
        });
        writeJson(res, 201, saved);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Invalid revision.";
        fail(res, message.includes("conflict") ? 409 : message.includes("not found") ? 404 : 400, message);
      }
      return true;
    }
    if (route === `/projects/${id}` && method === "GET") {
      const project = readProject(config.repoRoot, id);
      if (!project) fail(res, 404, "Project not found.");
      else writeJson(res, 200, project);
      return true;
    }
    fail(res, 405, "Unsupported project method.");
    return true;
  }

  // ── the films ─────────────────────────────────────────────────────────────
  if (route === "/films" && method === "GET") {
    writeJson(res, 200, listFilms(config.repoRoot));
    return true;
  }

  if (route === "/films" && method === "POST") {
    const body = (await readJson(req)) as {
      brief?: string;
      shots?: number;
      tags?: string[];
      title?: string;
      sound?: boolean;
    };
    if (!body?.brief) {
      fail(res, 400, "A brief is required.");
      return true;
    }
    const file = loadBlocks(config.blocksPath);
    const tokenFile = loadTokens(config.tokensPath) as never;
    const known = loadVerdicts(config.repoRoot);
    const plan = planFilm(body.brief, {
      blocks: file,
      tokens: tokenFile,
      count: body.shots ?? 3,
      tags: body.tags,
      verdicts: known,
      roles: loadBlockRoles(config.blockRolesPath),
      exclude: Object.entries(known)
        .filter(([, verdict]) => !verdict.ok)
        .map(([id]) => id),
    });
    if (plan.shots.length === 0) {
      fail(res, 400, "No motion block matched that brief.", {
        hint: "Name a look instead: title card, kinetic type, transition, product demo, data, brand.",
      });
      return true;
    }

    const id = filmSlug(body.title ?? plan.headline);
    const directory = join(filmsDir(config.repoRoot), id);

    let kit: KitTake[] = [];
    let built: { plan: typeof plan; skipped: { id: string; reason: string }[] };
    try {
      built = buildFilmProject(config.repoRoot, directory, plan, tokenFile, kit);
    } catch (error) {
      fail(res, 500, "The film project could not be built.", {
        detail: error instanceof Error ? error.message : String(error),
        hint: "The blocks are installed from the HyperFrames registry, which needs the network.",
      });
      return true;
    }

    if (body.sound !== false) {
      const catalogue = loadSfx(config.sfxPath);
      let cursor = 0;
      const beats = built.plan.shots.map((shot, index) => {
        const beat = {
          index,
          label: shot.title,
          role:
            index === 0
              ? "setup"
              : index === built.plan.shots.length - 1
                ? "exit"
                : "reveal",
          inSeconds: cursor,
        };
        cursor += shot.duration;
        return beat;
      });
      kit = planSound(catalogue, beats as never).takes.map((take) => ({
        id: take.id,
        atSeconds: take.atSeconds,
        level: take.level,
        file: take.file,
        durationMs: take.durationMs,
        title: take.title,
        role: take.role,
      }));
      if (kit.length > 0) {
        copyKitFiles(config.repoRoot, directory, kit);
        writeHostComposition(built.plan, directory, tokenFile, kit);
      }
    }

    const job: RenderJob = {
      id,
      status: "rendering",
      startedAt: new Date().toISOString(),
      shots: built.plan.shots.map((s) => ({ id: s.id, title: s.title, duration: s.duration })),
    };
    writeJob(config.repoRoot, job);

    // The render runs in the background: it takes minutes, and the caller's
    // request should not hang on it.
    void (async () => {
      try {
        const { renderProject } = await import("./render.js");
        const result = await renderProject(config.repoRoot, directory, {});
        job.status = result.ok ? "ready" : "failed";
        job.error = result.ok ? undefined : result.log.slice(-2000);
        job.finishedAt = new Date().toISOString();
        job.seconds = result.video ? undefined : undefined;
      } catch (error) {
        job.status = "failed";
        job.error = error instanceof Error ? error.message : String(error);
      }
      writeJob(config.repoRoot, job);
    })();

    writeJson(res, 202, {
      job,
      statusUrl: `${API_PREFIX}/films/${id}`,
      videoUrl: `/films/${id}/video`,
      posterUrl: `/films/${id}/poster`,
      note: "The render runs in the background. Poll the status URL, or use the MCP tool film_status.",
    });
    return true;
  }

  if (route.startsWith("/films/") && method === "GET") {
    const id = decodeURIComponent(route.slice("/films/".length));
    const job = readJob(config.repoRoot, id);
    const directory = join(filmsDir(config.repoRoot), id);
    if (!job && !existsSync(directory)) {
      fail(res, 404, `No film with id "${id}".`);
      return true;
    }
    writeJson(res, 200, {
      job: job ?? null,
      id,
      statusUrl: `${API_PREFIX}/films/${id}`,
      videoUrl: `/films/${id}/video`,
      posterUrl: `/films/${id}/poster`,
      sheetUrl: `/films/${id}/sheet`,
    });
    return true;
  }

  fail(res, 404, `No API route for ${method} ${path}.`, {
    index: `${API_PREFIX}`,
    openapi: `${API_PREFIX}/openapi.json`,
  });
  return true;
}

/** Write a small file the API can serve. Used by the tests and the films. */
export function writeApiNote(repoRoot: string, name: string, body: string): string {
  const dir = join(repoRoot, "workspace");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, name);
  writeFileSync(path, body, "utf8");
  return path;
}

/** Read a file the API wrote. */
export function readApiNote(path: string): string {
  return readFileSync(path, "utf8");
}
