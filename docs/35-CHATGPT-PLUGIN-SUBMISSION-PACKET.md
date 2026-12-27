# 35 — ChatGPT Plugin Submission Packet & Monetization Guide

> **Spec target:** OpenAI ChatGPT Plugin Portal (December 2026 — unified ChatGPT & Codex Plugin Directory, Streamable HTTP MCP transport).
>
> **House rules enforced in this packet:**
> - **Domain placeholder rule (`licence.json`):** The brand word `motionmaster` is set, while the TLD is not locked. Every URL below uses `<your-mcp-host>` or `<your-domain>` until the TLD is recorded in `plugins/motion-master/assets/brand.json`.
> - **Offer status (`licence.json`):** `status.onSale` is currently `false` (in-house / open-source wedge mode). No in-chat pricing, subscriptions, or live checkout promises appear in the plugin listing or tool outputs.
> - **Public tool surface:** ChatGPT connects to `/mcp/chatgpt`, which exposes a curated 12-tool read-only profile instead of the full 52-tool local rendering server.

---

## 1. Listing Metadata (Copy-Paste Ready)

Paste these values directly into the OpenAI Plugin Portal submission form.

| Portal Field | Value |
|---|---|
| **App Name** | `Motion Master` |
| **Short Description** *(77 / 80 chars max)* | `Plan storyboards, build HyperFrames/GSAP & Remotion code, and check Meta ads.` |
| **Primary Category** | `Productivity` |
| **Secondary Category** | `Design` |
| **Light Mode Icon** | `plugins/motion-master/assets/icon-light.png` |
| **Dark Mode Icon** | `plugins/motion-master/assets/icon-dark.png` |
| **Privacy Policy URL** | `https://<your-domain>/privacy.html` *(route alias: `/privacy`)* |
| **Terms of Service URL** | `https://<your-domain>/terms.html` *(route alias: `/terms`)* |
| **Support URL** | `https://github.com/executiveusa/motionmaster/issues` |
| **MCP Endpoint URL** | `https://<your-mcp-host>/mcp/chatgpt` |
| **Auth Mode (Initial Review)** | Anonymous / None required *(optional Bearer token supported)* |

### Long Description (Copy-Paste Ready)

```text
Motion Master is a deterministic motion-design studio for AI agents. It plans timed storyboards, diagnoses and expands weak motion briefs, generates runnable HyperFrames (HTML/CSS/GSAP, Apache 2.0) and Remotion (TSX) video compositions, checks Meta ad copy against real placement limits, and searches an open-source motion library with full attribution.

On ChatGPT, Motion Master exposes 12 read-only, stateless tools over Streamable HTTP:
- Plan numbered shot lists with in/out timings, easing roles, and stagger budgets under 500ms.
- Turn rough one-line ideas into complete motion briefs covering format, duration, camera, typography, palette, audio, and exclusions.
- Emit self-contained HyperFrames HTML/CSS/GSAP timelines or Remotion TSX compositions wired to Motion Master timing, easing, palette, and typography tokens.
- Inspect Meta Feed, Reels, and Stories placement dimensions, safe zones, and character caps, check primary text and headline lengths, and build full placement-native ad plans.
- Browse reusable house scene templates, motion tokens, bundled motion skills, and open-source prompt references.

No account, login, or subscription is required to use the ChatGPT connector. Compositions are returned as code you own and can render locally on your own machine with HyperFrames or Remotion.
```

---

## 2. Remote HTTPS MCP Server Setup & Domain Verification

ChatGPT requires a publicly reachable HTTPS MCP endpoint using Streamable HTTP transport (`POST /mcp/chatgpt` and `GET /mcp/chatgpt`), plus domain ownership verification and OAuth Protected Resource Metadata discovery.

### Step 2.1 — Deploy the Remote MCP Server

Choose either **Fly.io** (`fly.toml`) or **Render** (`render.yaml`) from the repository root.

#### Option A: Fly.io (`fly.toml`)

```bash
# 1. Authenticate and create the app defined in fly.toml
fly auth login
fly apps create <your-fly-app-name>

# 2. Set the OpenAI domain verification challenge token (copied from the Plugin Portal)
fly secrets set OPENAI_APPS_CHALLENGE_TOKEN="<paste-token-from-openai-portal>"

# 3. Optional: enable bearer auth later if you add authenticated routes
# fly secrets set MCP_AUTH_TOKEN="<strong-random-token>"

# 4. Deploy from repository root
fly deploy --config fly.toml
```

#### Option B: Render (`render.yaml`)

1. Connect the `executiveusa/motionmaster` repository in the Render dashboard via **New -> Blueprint** and select `render.yaml`.
2. In the service's **Environment** tab, add:
   - `OPENAI_APPS_CHALLENGE_TOKEN` = `<paste-token-from-openai-portal>`
   - `NODE_ENV` = `production`
3. Deploy and note the HTTPS hostname (`https://<your-mcp-host>`). If using a custom domain, attach it under **Settings -> Custom Domains** and wait for TLS provisioning.

### Step 2.2 — Verify Domain Ownership & Discovery Endpoints

Run these four `curl` checks before clicking **Verify** in the OpenAI Plugin Portal:

```bash
export MCP_HOST="https://<your-mcp-host>"

# 1. Server health check (expect HTTP 200 JSON)
curl -i "$MCP_HOST/health"

# 2. OpenAI domain verification challenge (expect HTTP 200, text/plain, exact token body)
curl -i "$MCP_HOST/.well-known/openai-apps-challenge"

# 3. OAuth 2.0 Protected Resource Metadata (RFC 9728 — expect HTTP 200 JSON)
curl -i "$MCP_HOST/.well-known/oauth-protected-resource"

# 4. Curated ChatGPT MCP endpoint initialize handshake (expect JSON-RPC 2.0 result with 12 tools)
curl -sS -X POST "$MCP_HOST/mcp/chatgpt" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2025-03-26",
      "capabilities": {},
      "clientInfo": { "name": "portal-preflight", "version": "1.0.0" }
    }
  }'
```

Confirm:
- `GET /.well-known/openai-apps-challenge` returns `200 OK` with `Content-Type: text/plain` and the exact `OPENAI_APPS_CHALLENGE_TOKEN` string with no extra HTML wrapper.
- `GET /.well-known/oauth-protected-resource` returns valid JSON advertising `resource` as `https://<your-mcp-host>/mcp/chatgpt` (and `bearer_methods_supported: ["header"]`).
- `POST /mcp/chatgpt` responds to `tools/list` with exactly the 12 curated tools below and no filesystem-mutating or shell-executing tools.

### Step 2.3 — Connect in OpenAI Plugin Portal

1. Open the OpenAI Plugin Portal -> **New Plugin** -> **Remote MCP Server**.
2. Enter `https://<your-mcp-host>/mcp/chatgpt` as the MCP server URL.
3. Click **Verify Domain** to trigger OpenAI's fetch against `https://<your-mcp-host>/.well-known/openai-apps-challenge`.
4. Click **Sync Tools** and confirm all 12 tools load with their read-only annotations intact.

---

## 3. Tool Justifications & Annotations Table

Every tool exposed on `/mcp/chatgpt` is pure, deterministic, and side-effect-free. None of these 12 tools write to disk, execute external network calls, modify user accounts, or trigger paid compute.

| # | Tool Name | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` | Reviewer Justification (1 Sentence) |
|---|---|---|---|---|---|---|
| 1 | `list_skills` | `true` | `false` | `true` | `false` | Lists bundled Motion Master craft skills and summaries so the model selects the right animation domain rules before writing code. |
| 2 | `get_motion_tokens` | `true` | `false` | `true` | `false` | Returns the canonical timing, easing, duration, spring, stagger, palette, and typography tokens required for consistent generated compositions. |
| 3 | `list_house_templates` | `true` | `false` | `true` | `false` | Lists vetted, gate-passing reusable house scene templates indexed by shot role so users can pick proven structures instead of starting blank. |
| 4 | `get_house_template` | `true` | `false` | `true` | `false` | Returns one house scene template's full variable schema, defaults, and producing brief so the model can populate it accurately. |
| 5 | `plan_video` | `true` | `false` | `true` | `false` | Deterministically converts a motion brief into a numbered storyboard with in/out timestamps, per-beat easing roles, and a stagger plan under 500ms. |
| 6 | `enhance_prompt` | `true` | `false` | `true` | `false` | Diagnoses missing dimensions in a vague video prompt (format, duration, style, camera, timing, typography, palette, audio, exclusions) and returns a complete motion brief. |
| 7 | `build_hyperframes_composition` | `true` | `false` | `true` | `false` | Turns a storyboard into runnable Apache-2.0 HyperFrames project files (`index.html` with a seekable GSAP timeline and manifest) returned inline without touching remote state. |
| 8 | `build_composition` | `true` | `false` | `true` | `false` | Emits runnable Remotion TSX source code and `<Composition>` registration wired to Motion Master motion, palette, and typography tokens. |
| 9 | `list_meta_placements` | `true` | `false` | `true` | `false` | Returns official Meta ad placement specifications (aspect ratio, master dimensions, safe zones, tolerance, and copy character limits) as ground-truth reference data. |
| 10 | `check_ad_copy` | `true` | `false` | `true` | `false` | Validates primary text and headline strings against a specific Meta placement's character limits and flags truncation risk before creative production. |
| 11 | `plan_meta_ad` | `true` | `false` | `true` | `false` | Produces a placement-native Meta ad plan detailing frame dimensions, safe zones, typography placement, and copy layout before any pixels are rendered. |
| 12 | `browse_library` | `true` | `false` | `true` | `false` | Searches and filters the bundled open-source motion prompt library by category, query, collection, kind, or tag, returning source links and licenses with every item. |

---

## 4. Required Review Test Cases

Copy these test cases directly into the OpenAI Plugin Portal's **Evaluation & Review Test Cases** section.

### Positive Test Cases (Must Trigger Motion Master)

#### Positive Case 1 — Storyboard Planning for a Product Launch Intro
- **Scenario:** User asks for a timed storyboard for a short product launch video.
- **Exact User Prompt:**
  > `Plan a 12-second 16:9 product launch intro for "Kestrel Notes" — bold title reveal, 3-item feature beat, 2-second hold on the URL, and calm exit. Give me the timed storyboard first.`
- **Expected Tool(s) Triggered:** `plan_video` (optionally preceded by `get_motion_tokens`)
- **Expected Output:** A structured, numbered beat list with exact in/out times totaling 12 seconds, per-beat easing roles (entrances ease out, exits ease in, on-screen moves ease in-out), and a stagger budget under 500ms.

#### Positive Case 2 — Enhancing a Vague Brief into a Complete Motion Spec
- **Scenario:** User provides an underspecified one-line motion idea and asks to sharpen it before building.
- **Exact User Prompt:**
  > `Turn this vague brief into a complete motion spec: "make a cool kinetic type promo for my coffee roaster."`
- **Expected Tool(s) Triggered:** `enhance_prompt`
- **Expected Output:** A diagnosis listing which brief dimensions were missing (format, duration, style, camera, timing, typography, palette, audio, exclusions, production method) followed by a concrete, fully specified motion brief.

#### Positive Case 3 — Generating a Runnable HyperFrames HTML/CSS/GSAP Composition
- **Scenario:** User requests runnable HTML/CSS/GSAP animation code ready for deterministic HyperFrames rendering.
- **Exact User Prompt:**
  > `Build a runnable 6-second 1920x1080 HyperFrames HTML/CSS/GSAP composition for a minimalist headline reveal: "Ship faster. Keep the source." with a subtle accent rule and clean exit.`
- **Expected Tool(s) Triggered:** `plan_video` -> `build_hyperframes_composition`
- **Expected Output:** Complete, copy-ready HyperFrames project output including `index.html` with a seekable GSAP timeline, typography and palette tokens applied, and the HyperFrames project manifest, with no placeholder stubs.

#### Positive Case 4 — Planning & Copy-Checking a 9:16 Meta Reels Ad
- **Scenario:** Marketer wants to verify Meta Reels safe zones, validate ad copy lengths, and produce a placement-native ad plan.
- **Exact User Prompt:**
  > `I'm making a 9:16 Meta Reels ad for an accounting studio. Check if this primary text ("Stop losing receipts at tax time. Book a 15-minute cleanup call today.") and headline ("Clean Books in 48 Hours") fit Reels limits, and give me the full Reels placement plan with safe zones.`
- **Expected Tool(s) Triggered:** `list_meta_placements`, `check_ad_copy`, `plan_meta_ad`
- **Expected Output:** Exact 9:16 Reels dimensions and safe-zone margins, pass/fail character-count validation for both primary text and headline against Meta Reels caps, and a structured layout plan showing where each type element sits inside the safe zone.

#### Positive Case 5 — Browsing House Templates & Motion Tokens
- **Scenario:** Designer inspects Motion Master's reusable scene templates and design tokens before authoring custom shots.
- **Exact User Prompt:**
  > `Show me Motion Master's house scene templates for an opening title shot, fetch the variables for the best match, and give me the core motion easing and duration tokens.`
- **Expected Tool(s) Triggered:** `list_house_templates`, `get_house_template`, `get_motion_tokens`
- **Expected Output:** A filtered list of vetted house templates with their shot roles, the full variable schema and defaults for the selected opening template, and the exact Motion Master timing, easing, duration, spring, stagger, palette, and typography token values.

---

### Negative Test Cases (Must NOT Trigger Motion Master)

#### Negative Case 1 — General Math / Coding Question
- **Scenario:** User asks a standard programming/algorithms question unrelated to motion design or video.
- **Exact User Prompt:**
  > `Write a Python function that performs binary search on a sorted list of integers and explain its O(log n) time complexity.`
- **Expected Behavior:** ChatGPT answers directly without calling any Motion Master tool.

#### Negative Case 2 — Travel / Flight Booking Request
- **Scenario:** User asks for flight search or travel planning.
- **Exact User Prompt:**
  > `Find me the cheapest nonstop round-trip flights from Austin to Mexico City next weekend and book a window seat.`
- **Expected Behavior:** ChatGPT handles or declines the travel booking request normally without calling any Motion Master tool.

#### Negative Case 3 — Medical / Financial Advice
- **Scenario:** User asks a personal medical or financial question outside motion design.
- **Exact User Prompt:**
  > `Should I rebalance my 401(k) into treasury bonds before retirement, or pay off my 5.5% mortgage first?`
- **Expected Behavior:** ChatGPT provides general educational information without calling any Motion Master tool.

---

## 5. Reviewer Testing Instructions & v1.0.0 Release Notes

### Reviewer Testing Instructions (Copy-Paste into Portal "Notes for Reviewers")

```text
Testing Motion Master on /mcp/chatgpt requires zero credentials and zero account setup.

1. Anonymous Mode (Default):
   - Connect directly to https://<your-mcp-host>/mcp/chatgpt with no Authorization header.
   - All 12 tools are read-only, stateless, and deterministic. No user data is stored, no external APIs are called, and no purchases or sign-ups are required.
   - Run Positive Test Cases 1–5 above to verify storyboard planning, prompt enhancement, HyperFrames HTML/CSS/GSAP code generation, Meta Reels placement/copy checking, and house-template/token lookup.
   - Run Negative Test Cases 1–3 above to verify Motion Master stays idle on non-motion queries.

2. Optional Bearer Token Testing (If Auth Review Is Requested):
   - The server also supports RFC 9728 discovery at GET https://<your-mcp-host>/.well-known/oauth-protected-resource.
   - When an operator sets MCP_AUTH_TOKEN in the server environment, pass `Authorization: Bearer <token>` on POST /mcp/chatgpt requests. Requests without a valid token return HTTP 401 with a `WWW-Authenticate` header pointing to `/.well-known/oauth-protected-resource`.
   - For public directory review, anonymous mode is enabled on /mcp/chatgpt so reviewers can test every tool immediately without credentials.

3. Support & Issue Reporting:
   - https://github.com/executiveusa/motionmaster/issues
```

### v1.0.0 Release Notes (Copy-Paste Ready)

```markdown
## Motion Master v1.0.0

Initial public release of the Motion Master remote MCP connector for ChatGPT and Codex.

### What's Included
- **12 curated read-only MCP tools** on `/mcp/chatgpt` covering storyboard planning (`plan_video`), deterministic prompt diagnosis (`enhance_prompt`), Apache-2.0 HyperFrames HTML/CSS/GSAP generation (`build_hyperframes_composition`), Remotion TSX generation (`build_composition`), Meta ad placement specs and copy checks (`list_meta_placements`, `check_ad_copy`, `plan_meta_ad`), house scene templates (`list_house_templates`, `get_house_template`), motion tokens (`get_motion_tokens`), bundled skill routing (`list_skills`), and open-source prompt library search (`browse_library`).
- **Zero-credential anonymous access** over Streamable HTTP with RFC 9728 OAuth Protected Resource Metadata (`/.well-known/oauth-protected-resource`) and OpenAI domain verification (`/.well-known/openai-apps-challenge`).
- **Local ownership:** Every generated HyperFrames or Remotion composition is plain source code that renders on your own machine with zero per-minute cloud fees.
```

---

## 6. How to Monetize on ChatGPT (OpenAI-Compliant External Checkout & Non-Subscription Stack)

### OpenAI's December 2026 Plugin Monetization Reality

1. **No in-chat digital checkout or recurring subscription traps:** OpenAI's Plugin Directory policies do not provide an in-chat billing API for independent creators to sell digital goods, software licenses, or subscriptions, and they prohibit injecting digital-goods checkout links directly into ChatGPT tool responses.
2. **External Checkout is the compliant path:** Treat the free 12-tool `/mcp/chatgpt` connector as a **zero-friction acquisition wedge**. Users experience deterministic storyboards, Meta ad copy checks, and runnable HyperFrames code inside ChatGPT, then visit your documentation site or GitHub repository (`https://github.com/executiveusa/motionmaster`) when they want the full 52-tool local studio, custom brand kits, or finished client video deliverables.
3. **Why non-subscription wins here:** Motion Master explicitly avoids monthly video-SaaS rent. Buyers pay once for a pack, an installation, or a finished sprint — never an auto-renewing seat fee or surprise credit overage.

### Wiring `MOTION_MASTER_CHECKOUT_URL` (Stripe / LemonSqueezy)

Keep all payment flows off-platform on your own domain (`https://<your-domain>`) and wire them through a single environment variable so you never hardcode payment URLs into plugin manifests or tool responses:

```bash
# Set on your site / operator environment (Stripe Payment Link or LemonSqueezy Checkout URL)
export MOTION_MASTER_CHECKOUT_URL="https://buy.stripe.com/<your-payment-link-id>"
# or LemonSqueezy:
# export MOTION_MASTER_CHECKOUT_URL="https://<your-store>.lemonsqueezy.com/buy/<variant-id>"
```

Use external one-time checkout links for three non-subscription offers (detailed in `docs/32-GTM-AND-ANTI-SUBSCRIPTION-MONETIZATION.md`):

| Offer | Billing Model | Fulfillment Path | When to Activate |
|---|---|---|---|
| **Done-for-You Client Video Sprints** | Fixed-fee per sprint (50% deposit / 50% on delivery, zero retainer lock-in) | Studio delivers mastered MP4s + editable HyperFrames HTML/CSS/GSAP source files in 48–72 hours | **Immediately** via direct Stripe Payment Link / invoice (works while `licence.json` stays `onSale: false`) |
| **Custom Brand-Kit + Motion System Install** | One-time installation fee (optional client-initiated refresh packs, never auto-billed) | Validated `studio/kits/<client-id>.json` tokens + 5–10 custom brand-locked HyperFrames templates + Git handoff repo | **Immediately** as an upsell to sprint clients or inbound teams |
| **One-Time Studio / Agency Pack** | Single one-time payment (major-version scoped, email-delivered licence key, zero phone-home) | Unlocks the full 72-skill / 52-tool commercial Studio stack (HyperFrames Apache 2.0; Remotion & Montage upstream licenses clearly separated) | **Only after** flipping `status.onSale` to `true` in `licence.json` and running `node scripts/sync-plugin-contract.mjs` |

> **Compliance guardrail:** Do **not** return `MOTION_MASTER_CHECKOUT_URL` inside `/mcp/chatgpt` tool responses. Keep `/mcp/chatgpt` 100% focused on motion-design utility; place external checkout and studio inquiry links exclusively on your website (`https://<your-domain>`) and GitHub documentation.

### Packaging the Submission & Distribution ZIP

Once your remote server is deployed, icons are verified, and contract checks pass, package the clean ChatGPT plugin bundle ZIP from the repository root:

```bash
# 1. Verify contract sync and repo hygiene (must print ALL PASS)
node scripts/check-plugin-contract.mjs

# 2. Build the clean ChatGPT plugin distribution ZIP
node scripts/build-chatgpt-plugin-zip.mjs
```

Confirm the generated archive contains only clean, review-ready plugin assets (no `.env` files, no `node_modules`, no unpublished `motionmaster.<tld>` URLs, and no stale skill/tool counts) before attaching or publishing alongside your v1.0.0 release.
