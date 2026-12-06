# 33 — Launch & App Store Submission Guide

> **Status: 2026-12-06.** Concrete operator playbook for shipping Motion Master as a free open-source MCP wedge across GitHub, ChatGPT, Claude, Cursor, Codex, Antigravity, and macOS desktop packaging.
>
> **Domain rule (`licence.json`):** The domain word `motionmaster` is confirmed, while the TLD is not yet locked. All URL placeholders below use `<your-domain>` until the founder sets the TLD in `plugins/motion-master/assets/brand.json`.

---

## 1. Pre-Flight: GitHub Open-Source Release Checklist

Before submitting to any directory, the public GitHub repository is the single source of truth for Claude plugin bundles, Cursor/Codex installs, and developer trust.

### Step 1.1 — Verify Contract & Repo Hygiene
Run the repo's built-in gates from the repository root:

```bash
node scripts/sync-plugin-contract.mjs --check
node scripts/check-plugin-contract.mjs
```

Confirm:
- `licence.json` reflects the exact launch mode (`status.onSale: false` for free open-source wedge + studio services, or `true` only when one-time checkout is live).
- Every manifest counts the exact current skill count (**72 skills**) and MCP tool count (**52 tools**).
- No internal staging credentials, client footage, or `.env` files are tracked (`git status --ignored`).

### Step 1.2 — Separate Open-Source Core vs. Upstream Licenses
Verify clear license documentation at the repo root and in `plugins/motion-master/LICENSE.md`:
- **HyperFrames runtime:** Apache 2.0 (commercial use at any company size, zero per-render fees).
- **Remotion skills/templates:** Clearly note Remotion's upstream source-available license (free up to 3 people; Company License above 3).
- **Montage bridge (if exposed):** AGPL-3.0, isolated so users who only render HyperFrames MP4s do not inherit AGPL obligations.
- **Third-party skills & SFX:** Keep attribution files intact (`vendor/replica-skill/UPSTREAM.md`, Openverse SFX attribution).

### Step 1.3 — Cut a Clean Versioned Release
1. Tag the release cleanly (e.g., `v1.0.0`) so directories and package managers can pin a reproducible commit.
2. Write release notes showing:
   - What ships in the box (72 skills, 52 MCP tools, 104 style directions, HyperFrames + Remotion support).
   - 3 real rendered MP4 previews / GIFs with their exact prompts and source links (matching the Film Lab proof discipline in `docs/03-DESIGN-LOCK.md`).
   - Copy-paste install blocks for Claude, ChatGPT, Cursor, Codex, and Antigravity.
3. Add a clear `CONTRIBUTING.md` and `SECURITY.md` (MCP directory reviewers check for security contact and vulnerability reporting paths).

---

## 2. ChatGPT Plugin Directory & MCP Connector Submission

**Platform reality (verified Nov 2026):** On July 9, 2026, OpenAI migrated the ChatGPT App Directory into a unified **Plugin Directory shared with Codex**. OpenAI's commerce guidelines permit external checkout for **physical goods only** and **bar in-chat subscriptions, digital content, and credits**. Treat ChatGPT strictly as a free acquisition channel.

### Step 2.1 — Stand Up the Public Remote MCP Endpoint
ChatGPT requires a publicly reachable HTTPS MCP server (Streamable HTTP transport):
1. Deploy `mcp/` behind HTTPS at `https://mcp.<your-domain>/mcp` with TLS 1.2+, health check (`/health`), and rate limiting.
2. Expose a **focused, read/plan/preview tool subset** for anonymous first-run (zero sign-in required for browsing styles, planning storyboards, and generating HyperFrames HTML/CSS/GSAP code).
   - *Why trim the public remote tool surface:* Large tool lists (50+ tools) degrade LLM tool selection and draw scrutiny during directory review. Expose the core 8–12 highest-signal tools on the public remote connector (`list_skills`, `get_motion_tokens`, `list_house_templates`, `plan_video`, `build_hyperframes_composition`, `browse_library`, `get_library_item`, `check_hyperframes`) while keeping all 52 tools available in the local full-studio MCP install.
3. Return structured JSON + plain-English instructions so ChatGPT renders clean previews and code blocks without relying on local disk access.

### Step 2.2 — Prepare Submission Assets
- App name (`Motion Master`), concise 1-line description (no hype words, no pricing claims), category (`Design` / `Productivity` / `Developer Tools`).
- 3–5 real screenshots showing: (a) prompt -> storyboard plan, (b) HyperFrames HTML/CSS/GSAP composition output, (c) rendered frame still with timecode.
- Privacy policy URL (`https://<your-domain>/privacy`), Terms URL (`https://<your-domain>/terms`), and Support email.
- Test prompts list (3–5 exact prompts reviewers can run in under 2 minutes without an account).

### Step 2.3 — Submit & Track in OpenAI Developer Platform
1. Open the OpenAI Developer Platform -> Plugin / Apps SDK submission portal.
2. Register the remote MCP endpoint URL and verify domain ownership.
3. Run OpenAI's schema validator; fix any ambiguous parameter descriptions or missing `readOnlyHint` / `destructiveHint` annotations.
4. Submit for review. Do **not** include links to digital-goods checkout inside tool responses; link to your public GitHub repo and documentation site instead.

---

## 3. Claude Plugin Directory & MCP Connector Submission

**Platform reality (verified Sep–Nov 2026):** Anthropic opened its self-serve directory submission portal on September 25, 2026 at **`claude.ai/directory/manage`**.
- **Eligibility:** Requires a paid Claude Pro/Max account, or Team/Enterprise Owner / Directory permission (Free plans cannot submit).
- **Two separate submission types:**
  1. **Plugin Bundle** (GitHub-hosted repo packaging Agent Skills, commands, and manifests — uses `.claude-plugin/marketplace.json` and `plugins/motion-master/.claude-plugin/plugin.json`).
  2. **Remote MCP Connector** (submitted separately if the bundle references a remote HTTPS MCP server).
- **Discovery & review reality:** Every approved directory entry is automatically eligible for Claude's Suggested Connectors (custom URL connectors are never suggested). New listings launch with a **Community** label; Anthropic escalates high-utility listings to **Verified** review internally. Review queues have no guaranteed SLA, slugs are permanent, and delisting requires emailing Anthropic.

### Step 3.1 — Submit the GitHub Plugin Bundle
1. Verify `.claude-plugin/marketplace.json` and `plugins/motion-master/.claude-plugin/plugin.json` pass schema validation and `node scripts/check-plugin-contract.mjs`.
2. Ensure the GitHub repository is public and contains no unpinned remote scripts or obfuscated binaries (Anthropic runs automated validation and security scanning on every version).
3. Go to `claude.ai/directory/manage` -> **Submit Plugin Bundle** -> connect the public GitHub repository and select the release tag (`v1.0.0`).
4. Choose a permanent slug (`motion-master`) carefully — it cannot be renamed later.
5. Upload 3–5 crisp screenshots (if shipping an MCP App interactive preview view) and provide reviewer test prompts.

### Step 3.2 — Submit the Remote MCP Connector (Optional Companion)
1. In `claude.ai/directory/manage` -> **Submit MCP Connector** -> point to `https://mcp.<your-domain>/mcp`.
2. Keep tool descriptions tight and accurate. (Note: Elastic reported cutting ~40% of its tools to clear Anthropic's tool-by-tool review — keep the remote connector lean and deterministic.)
3. Watch automated scan output in the portal; once approved, manually toggle the listing live and monitor install/search analytics in the portal.

---

## 4. Universal Install: Cursor, Codex, Antigravity & Local Agents

Motion Master already carries native manifests for multi-host distribution. Verify and document all four install paths in the root `README.md`:

| Host | Manifest / Config File in Repo | Install Path |
|---|---|---|
| **Claude Code** | `.claude-plugin/marketplace.json` + `plugins/motion-master/.claude-plugin/plugin.json` | `/plugin marketplace add executiveusa/motionmaster` then `/plugin install motion-master` (or install from Claude Plugin Directory once live) |
| **Codex / OpenAI Agents** | `.agents/plugins/marketplace.json` + `plugins/motion-master/.codex-plugin/plugin.json` | Register repo marketplace or point Codex at `plugins/motion-master` |
| **Cursor** | `.cursor-plugin/marketplace.json` + `plugins/motion-master/mcp.json` | Add local or remote MCP server in Cursor Settings -> MCP, and reference `plugins/motion-master/skills/` |
| **Antigravity / Generic MCP Clients** | `plugins/motion-master/plugin.json` + `plugins/motion-master/mcp.json` | Point MCP client to local `node mcp/dist/index.js` (full 52-tool local render mode) or remote HTTPS `https://mcp.<your-domain>/mcp` |

### Local Full-Studio Quickstart (Zero Cloud Fees)
Document the exact 3-command local path so developers reach their first MP4 in under 5 minutes:
1. Clone repo & install dependencies (`npm install`).
2. Verify local render prerequisites (`ffmpeg -version`, Chromium/Playwright check, `node scripts/hyperframes-smoke.mjs`).
3. Start local MCP server (`npm --prefix mcp run build && node mcp/dist/index.js`) and connect your agent host.

---

## 5. macOS Desktop Packaging Path (Tauri / Electron + FFmpeg + Notarization)

Non-technical business owners and CapCut/Canva refugees will not open a terminal. Packaging Motion Master as a native macOS desktop app closes that gap without adding a monthly cloud render bill.

### Architecture Choice: Tauri v2 (Preferred) vs. Electron
- **Tauri v2 (Recommended):** Small binary footprint (~15–25 MB before FFmpeg), native macOS WebView for previewing HTML/CSS/GSAP HyperFrames canvases directly, Rust sidecar management for bundled FFmpeg and the local Node/MCP worker.
- **Electron (Fallback):** Larger bundle (~150+ MB), but bundles Chromium directly — which guarantees deterministic frame-accurate headless capture without relying on the user's installed browser.

### Step 5.1 — Bundle Static FFmpeg & Renderer Sidecars
1. Bundle a universal (`arm64` + `x86_64`) static **FFmpeg** binary compiled with LGPL-compatible flags (avoid GPL-only `libx264` if distributing closed-source commercial binaries; use Apple VideoToolbox hardware encoding `h264_videotoolbox` / `hevc_videotoolbox` on macOS for fast, LGPL-clean exports).
2. Configure Tauri `externalBin` (or Electron `extraResources`) so the app resolves FFmpeg and the HyperFrames render worker inside `Contents/MacOS/` with zero PATH dependencies.
3. Store user brand kits (`kits/*.json`) and rendered MP4s in `~/Library/Application Support/MotionMaster/` and `~/Movies/MotionMaster/`.

### Step 5.2 — Code Signing & Apple Notarization (Direct DMG First)
Ship a **notarized direct-download DMG** before attempting Mac App Store review:
1. Enroll in the Apple Developer Program ($99/year) and create a **Developer ID Application** certificate + **Developer ID Installer** certificate.
2. Enable **Hardened Runtime** (`--options runtime`) and sign every nested binary inside the bundle (main app, FFmpeg sidecar, Node/Chromium helper binaries) from the inside out using `codesign --deep` avoided (sign inner binaries explicitly, then outer `.app`).
3. Package as a `.dmg` (`create-dmg` or Tauri bundler) and submit to Apple's notary service:
   ```bash
   xcrun notarytool submit MotionMaster.dmg --keychain-profile "AC_PASSWORD" --wait
   xcrun stapler staple MotionMaster.dmg
   ```
4. Verify Gatekeeper acceptance on a clean macOS machine (`spctl -a -vvv -t install MotionMaster.app`).

### Step 5.3 — Mac App Store Sandbox Path (Gated Engineering Spike)
Apple's **Mac App Store** enforces App Sandbox (`com.apple.security.app-sandbox = true`), which creates three known friction points for code-to-video apps:
- **Subprocess restrictions:** Sidecar binaries must be signed with matching Team ID and inherit sandbox entitlements (`com.apple.security.inherit`); downloading arbitrary npm packages at runtime is disallowed.
- **File access:** Must use macOS Security-Scoped Bookmarks (`com.apple.security.files.user-selected.read-write`) so the user picks their export folder.
- **Headless browser capture:** Bundling full Chromium inside a Mac App Store sandbox requires stripping unsupported entitlements; using Tauri's WKWebView + `VideoToolbox` frame capture (or shipping Electron with MAS-specific build targets) must be tested in a minimal prototype first.

**Launch rule:** Ship the **Notarized Direct DMG** (sold via one-time license outside Apple's 15–30% cut) as the primary macOS release; pursue Mac App Store listing only after the sandboxed FFmpeg + capture prototype passes TestFlight review.
