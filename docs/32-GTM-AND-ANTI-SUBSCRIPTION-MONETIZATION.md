# 32 — GTM & Anti-Subscription Monetization Strategy

> **Status: 2026-12-06.** `licence.json` currently has `status.onSale = false` (personal / in-house studio mode). This document defines the go-to-market architecture and five non-subscription revenue models so the studio can generate client cash immediately while preparing the public open-source wedge. Do not publish self-serve checkout copy on the site or plugin manifests until `licence.json` is flipped.

---

## 1. Strategic Positioning: Open-Source Core + In-House Client Studio

Two verified market shifts in 2025–2026 create a clean opening for Motion Master:

1. **Creator and SMB subscription fatigue.** On `r/NewTubers` and `r/CapCut` (2025–2026), creators document CapCut's escalating paywalls ("the hook method" — moving formerly free export features into paid tiers and raising Pro prices). On `r/canva` (Oct 2025 – Nov 2026), business users report overnight video-editor rewrites breaking weeks of active projects. Buyers are tired of renting their own video files and losing control of their editor.
2. **Engine license economics favor HyperFrames.** Per `fluos.io` (Nov–Dec 2026), HeyGen's **HyperFrames** is Apache 2.0 with zero per-render fees at any company size and runs on plain HTML, CSS, and GSAP. By contrast, **Remotion** requires a paid Company License once an organization exceeds 3 people ($25/mo per creator seat, or $0.01/render with a $100/mo minimum; Enterprise starts at $500/mo). Motion Master supports both engines, but defaulting commercial client work to HyperFrames keeps our marginal software cost at zero.
3. **AI App Stores are free distribution, not checkouts.** Per Anthony West (*The coming Store, revisited*, Nov 28, 2026), both Anthropic (Claude Plugin Directory + Claude Marketplace, launched March 6, 2026) and OpenAI (ChatGPT Plugin Directory + Sept 2026 enterprise marketplace) built enterprise commitment clearing houses — **neither provides an in-chat billing API for independent creators to sell digital goods or subscriptions.**

### The Two-Engine GTM Model

| Layer | What Ships | Price | Role in GTM |
|---|---|---|---|
| **Layer 1: Public Open-Source Wedge** | GitHub repo + free MCP server + skill bundle submitted to ChatGPT & Claude Plugin Directories, Cursor, Codex, and Antigravity | **$0 (Free / Open-Source Core)** | High-trust distribution, proof of craft, inbound leads from agencies and technical founders |
| **Layer 2: External Non-Subscription Monetization** | Fixed-fee client studio sprints, brand-kit installations, ad-testing packs, one-time commercial agency licenses, and prepaid batch render credits | **Fixed-fee / One-time / Prepaid only (Zero recurring auto-billing)** | Direct cashflow without competing in a $9/mo SaaS race-to-the-bottom against `motionvideo.xyz` |

### Why We Explicitly Reject Monthly Video-SaaS Subscriptions

- **Against CapCut / Canva / Runway / Higgsfield:** "Pay for the finished video or the one-time system. Keep the MP4, the HTML/CSS/GSAP source code, and the brand kit. Zero monthly rent, zero watermarks, zero surprise paywalls."
- **Against `motionvideo.xyz` ($9/mo Pro, $29/mo Business):** `motionvideo-mcp` monetizes prompt lookup via OAuth 2.1 subscriptions. Motion Master gives away the open-source core and monetizes **finished outcomes, custom studio systems, and commercial rights** with one-time or per-project invoices.

---

## 2. The 5 Non-Subscription Revenue Models

> **Execution discipline:** Do not put all five offers on one public pricing table on day one. Launch **Model 1** immediately via direct outreach to fund operations, attach **Model 2** and **Model 3** as upsells to sprint clients, and activate **Model 4** and **Model 5** once inbound volume from the open-source MCP wedge justifies self-serve packaging.

### Model 1 — Done-for-You Client Video Sprints (Fixed-Fee Outcome Packs)

- **What the buyer gets:** A fixed batch of finished, mastered MP4 deliverables (plus the underlying editable source files) delivered in 48–72 hours for one flat fee.
- **Motion Master workflow:** `plan_video` -> `build_hyperframes_composition` (or `talking-head-reels` / `website-to-hyperframes`) -> `check_hyperframes` hard gate -> `compose_film` / `render_film`.
- **Offer structure:** Fixed-fee sprint packs (e.g., Launch Pack: 1 hero 16:9 product film + 3 vertical 9:16 social cutdowns; or Content Sprint: 5 editorial talking-head reels). One invoice, 50% deposit / 50% on final delivery, zero retainer lock-in.
- **Why it beats subscriptions:** Business owners do not want another login or timeline to learn. They want finished files that pass safe-zone and loudness checks by Friday.
- **Target margin driver:** HyperFrames renders locally on studio hardware with zero per-render license fees; reusable house blocks (`library/blocks.json`) cut production time per variant.

### Model 2 — One-Time Custom Brand-Kit + Motion System Installation

- **What the buyer gets:** A permanent, version-controlled motion design system tailored to their brand: a validated `studio/kits/<client-id>.json` token file (palette, typography, easing curves, durations, motion rules), 5–10 custom reusable HyperFrames scene templates locked to their brand, and a local or Git-hosted agent setup so their internal team can generate on-brand videos forever.
- **Motion Master workflow:** `save_brand_kit` -> `get_brand_kit` -> custom house template authoring (`list_house_templates` / `plan_house_template`) -> `check_hyperframes` verification -> handoff repo with README.
- **Offer structure:** One-time installation fee + optional fixed-fee quarterly refresh pack (explicitly ordered by the client, never auto-billed).
- **Why it beats subscriptions:** Solves Canva's "everything looks like a template and broke in an update" pain permanently. The client owns the Git repo and can run it on their own machines under Apache 2.0 HyperFrames with zero ongoing seat fees.

### Model 3 — Pay-Per-Campaign Ad Creative Testing Packs (`ad-intelligence` + `replica-diff`)

- **What the buyer gets:** A complete paid-social creative testing matrix for Meta (Feed 4:5, Reels/Stories 9:16) and Google Ads — researched from live competitors in the Meta Ad Library and Google Ads Transparency Center, scored with the house model, built in the client's brand kit, and verified for visual layout parity and safe-zone compliance.
- **Motion Master workflow:**
  1. `ad-intelligence` skill + `scripts/fetch-ads.mjs` + `scripts/score-ads.mjs` to audit winning competitor ads and identify proven hooks.
  2. `meta-ads` skill + `scripts/build-meta-ad.mjs` + `scripts/preflight-ad.mjs` + `scripts/check-ad-copy.mjs` to compose placement-native variants (not lazy crops) with verified safe zones and sound (`scripts/sound-ad.mjs`).
  3. `vendor/replica-skill/replica-diff` (`parity.py` + `imgdiff.py`) to verify layout structure and frame parity against reference compositions without penalizing brand re-coloring.
- **Offer structure:** Pay-per-campaign pack (e.g., 6–12 hook/CTA video variations across 4:5 and 9:16 placements + ad copy sheet + Meta Ad Library tear-down report). Paid once per campaign launch.
- **Why it beats subscriptions:** Performance marketers buy creative tests in bursts tied to product drops and seasonal pushes, not steady monthly seat subscriptions.

### Model 4 — One-Time Commercial Agency License / White-Label Pack

- **What the buyer gets:** A one-time commercial license for agencies, freelance editors, and design studios to deploy the full 72-skill / 52-tool Motion Master stack across client work, including white-label brand-kit workflows, the 104-direction `style-catalogue`, and the 3,988-item prompt library.
- **Alignment with `licence.json`:** `licence.json` already records the dormant one-time tiers (Solo and Studio, one payment, no subscription, email-delivered licence key with no phone-home). When `onSale` is flipped to `true`, the commercial agency pack maps directly onto the Studio tier (or an agency-scoped white-label addendum) with crystal-clear upstream license boundaries:
  - HyperFrames compositions: Apache 2.0 (commercial use at any headcount, zero per-render fees).
  - Remotion compositions: subject to Remotion's upstream license (free up to 3 people; Company License above 3).
  - Montage bridge (when included): AGPL-3.0, clearly separated from client-delivered MP4s.
- **Offer structure:** One-time purchase per studio, major-version scoped (e.g., v1.x updates included; optional one-time upgrade fee for v2.0 so "lifetime" never becomes an unsustainable support liability).

### Model 5 — Prepaid Batch Render Credits (Zero Recurring Auto-Billing)

- **What the buyer gets:** Optional cloud rendering capacity for teams or solo buyers who want to offload heavy 4K, multi-language, or 50-variant ad batches without installing FFmpeg/Chromium locally.
- **Hard anti-subscription rules (per `licence.json`):**
  - **Zero auto-renewal and zero automatic overage charges.** Nothing is ever charged automatically.
  - **Prepaid packs only:** Buyers purchase a fixed block of render minutes or batch jobs upfront; when the balance hits zero, local rendering still works for free, and cloud rendering simply pauses until the buyer manually buys another pack.
  - **Transparent burn rate:** Show estimated render cost before queuing a batch (`queue_status` + pre-render estimate).
- **When to build:** Do not build hosted render billing infrastructure until local-only clients or Model 4 license holders explicitly request cloud offload.

---

## 3. Funnel Architecture: How Free MCP Drives Paid Cashflow

```
[Free Discovery]
  GitHub Open-Source Repo + ChatGPT Plugin Directory + Claude Plugin Directory
  + Cursor / Codex / Antigravity universal install + Public Film-Lab Contact Sheet
        │
        ▼ (Zero auth, zero paywall — user runs first real HyperFrames composition)
[Activation]
  User sees deterministic HTML/CSS/GSAP output + hard visual gate + 104 styles
        │
        ├──► Technical founder / agency wants full commercial pack + white-label
        │       └──► Model 4 (One-Time Commercial License) + Model 5 (Prepaid Render Packs)
        │
        └──► Marketer / business owner wants results without operating the pipeline
                └──► Model 1 (48h Fixed-Fee Video Sprint)
                        └──► Upsell: Model 2 (One-Time Brand-Kit Install)
                                 or  Model 3 (Pay-Per-Campaign Ad Testing Pack)
```

---

## 4. Sequencing & Guardrails

1. **Cash before checkout engineering.** Run Models 1 and 3 via direct outreach and simple Stripe Payment Links / invoices while `licence.json` stays `onSale = false`.
2. **Never promise undecided numbers.** Do not publish hosted render credit counts or domain URLs with a TLD until recorded in `licence.json` and `plugins/motion-master/assets/brand.json`.
3. **Keep the directory listing 100% compliant.** In ChatGPT and Claude directories, ship the MCP connector as a clean, free, high-utility tool; link externally to documentation and studio inquiry pages without violating OpenAI's ban on in-chat digital-goods/subscription checkout.
4. **Preserve contract sync.** Whenever `licence.json` is flipped to `onSale = true`, run `node scripts/sync-plugin-contract.mjs` and `node scripts/check-plugin-contract.mjs` so every manifest, README, and doc stays in lockstep.
