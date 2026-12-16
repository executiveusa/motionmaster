# 34 — In-House Operator Playbook: Top 10 Ways to Make Quick Money with Motion Master

> **Internal Studio Tool (2026-12-06).** Motion Master does not need a public SaaS checkout to generate cash today. With 72 bundled skills, 52 MCP tools, 104 style directions, and zero per-render fees on HyperFrames (Apache 2.0), the studio can deliver high-margin, fixed-fee video packs to paying clients in 24–72 hours.
>
> **House rule on pricing:** Every offer below is **fixed-fee, one-time, or per-campaign** — zero monthly retainers required, zero surprise renewals, and the client owns the finished MP4s and editable source files. Prices listed below are operator starting ranges to test against your local market, not published storefront prices (`licence.json` remains `status.onSale = false`).

---

## Play 1 — Competitor Ad Teardown & Meta Paid-Social Creative Pack

- **Target Business Owner:** E-commerce brands, med-spas, local service companies, and DTC founders already spending money on Facebook/Instagram ads.
- **Exact Pain Point:** Their current ads are fatiguing, agencies charge $3,000–$5,000/mo retainers just to refresh hooks, and cropped horizontal videos get their headlines covered by Reels/Stories UI buttons.
- **Motion Master Deliverable & Workflow:**
  1. Pull live competitor winners with `ad-intelligence` + `scripts/fetch-ads.mjs` + `scripts/score-ads.mjs`.
  2. Build 6 placement-native ad variations (4:5 Feed + 9:16 Reels/Stories, composed inside real Meta safe zones — never cropped) using `meta-ads` + `scripts/build-meta-ad.mjs`.
  3. Add mastered sound with `scripts/sound-ad.mjs`, verify copy limits with `scripts/check-ad-copy.mjs`, run `scripts/preflight-ad.mjs`, and check layout parity against top structures using `vendor/replica-skill/replica-diff` (`imgdiff.py`).
- **Turnaround Time:** 48 hours.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$1,200 – $2,500 one-time per campaign pack** (6 finished MP4 ad variations + ad copy sheet + competitor teardown PDF). Pay per campaign, no retainer.
- **2-Sentence Outreach Hook:** "I pulled the longest-running competitor ads in your category from the Meta Ad Library and mapped why their first 3 seconds hold attention. For a flat fee with no monthly retainer, I can deliver 6 placement-native Reels and Feed ad variations in your brand colors by Thursday."

---

## Play 2 — "Paste Your URL" Website-to-Launch-Film Sprint

- **Target Business Owner:** SaaS founders, AI startups, indie makers, and local businesses launching a new site, feature, or Product Hunt drop.
- **Exact Pain Point:** They spent weeks building a great landing page, have zero video for their hero section or launch tweet, and do not want to wait 3 weeks or pay $5,000+ to a motion agency.
- **Motion Master Deliverable & Workflow:**
  1. Capture the live site and extract structure using `website-to-hyperframes`.
  2. Author a 30–45s hero launch film in HTML/CSS/GSAP using `product-launch-motion` + `saas-motion-video` + `build_hyperframes_composition`.
  3. Validate every frame with `check_hyperframes` and render 16:9 (site/YouTube) + 9:16 (social) masters via `render_film`.
- **Turnaround Time:** 24–48 hours.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$750 – $1,500 flat fee** (1 master 16:9 launch film + 1 vertical 9:16 cutdown + the editable HTML/CSS/GSAP project folder).
- **2-Sentence Outreach Hook:** "Your landing page explains the product well, but there is no motion clip at the top to show it working in the first 5 seconds. Send me your URL and I will turn your live site into a 35-second launch film in 48 hours for one flat fee—you keep the MP4 and the editable source files."

---

## Play 3 — Raw Talking-Head to Editorial Reels Batch (5-Pack)

- **Target Business Owner:** Coaches, real-estate agents, attorneys, doctors, founders, and consultants who record vertical clips on their phone but never post them because editing takes hours.
- **Exact Pain Point:** CapCut moved core export and caption features behind escalating Pro paywalls, and hiring a full-time video editor costs $2,000+/month.
- **Motion Master Deliverable & Workflow:**
  1. Strip dead air deterministically with `cut-silences` (Agent 1).
  2. Remove stutters, repeats, and false starts (review-gated) with `cut-mistakes` (Agent 2).
  3. Render bold editorial 9:16 reels (kinetic typography, punch-ins, B-roll inserts, split screens, film grain, -14 LUFS mastered voice) using `talking-head-reels` + `short-form-edit`.
- **Turnaround Time:** 24–48 hours for a 5-reel batch.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$500 – $900 flat per 5-reel batch** (buy a batch whenever you film; zero monthly subscription).
- **2-Sentence Outreach Hook:** "If you have 10 minutes of raw iPhone talking-head clips sitting in your camera roll, I can cut the dead air and retakes and turn them into 5 broadcast-loud, editorial Instagram Reels in 48 hours. One flat fee per batch—no monthly editing retainer and no CapCut subscription."

---

## Play 4 — YouTube Explainer Board Deck & Motion Pack

- **Target Business Owner:** YouTube educators, B2B newsletter operators, finance/tech creators, and course builders producing 16:9 long-form videos.
- **Exact Pain Point:** Slides look like boring PowerPoint decks, while hiring an After Effects animator for custom charts, callouts, and diagrams costs $100+/minute of finished video.
- **Motion Master Deliverable & Workflow:**
  1. Map the script into visual beats using `explainer-board-brief`.
  2. Build 1920×1080 animated explainer boards (charts, comparisons, price breakdowns, end screens with bottom-right camera keep-out zones) using `explainer-board-system`.
  3. Sync visual cues to the voiceover timestamps and render deterministic MP4s via `hyperframes` + `check_hyperframes`.
- **Turnaround Time:** 48–72 hours per episode pack (8–12 animated boards).
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$600 – $1,200 flat per video episode** (8–12 custom 1080p animated boards + reusable HTML board files).
- **2-Sentence Outreach Hook:** "Your YouTube scripts are sharp, but static screen-shares lose viewers halfway through complex breakdowns. I build custom 1080p animated explainer boards synced to your voiceover—with safe zones for your camera box—for a flat per-episode fee."

---

## Play 5 — Animated Technical & Architecture Diagram Videos

- **Target Business Owner:** DevTools startups, cloud/AI infrastructure companies, API platforms, and B2B technical founders writing launch posts or investor updates.
- **Exact Pain Point:** Static PNG architecture diagrams in blog posts and pitch decks get ignored on X/LinkedIn, and engineers hate spending a weekend wrestling with After Effects.
- **Motion Master Deliverable & Workflow:**
  1. Take an existing PNG/SVG diagram or text spec into `animated-diagrams` (`animated-svg`).
  2. Author semantic SVG + GSAP 3 timelines (DrawSVG edge draw-ons, MotionPath data-flow pulses, camera pan/zoom) in one of 12 presets (blueprint, terminal, clean light, wireframe, etc.), with optional SRT voiceover sync.
  3. Deliver MP4 + looping GIF + interactive HTML scrubber + raw SVG.
- **Turnaround Time:** 24 hours.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$400 – $850 flat per animated diagram** (or $1,200 for a 3-diagram launch bundle).
- **2-Sentence Outreach Hook:** "That static architecture diagram in your docs would get 5x more attention on X and LinkedIn if the data packets actually moved through the pipeline. Send me the PNG or Mermaid spec and I will return an animated MP4, looping GIF, and interactive HTML scrubber within 24 hours for one flat price."

---

## Play 6 — One-Time Custom Brand-Kit + Reusable Motion System Install

- **Target Business Owner:** Boutique design studios, marketing teams of 3–15 people, and Canva-frustrated SMBs that produce weekly social/promo videos in-house.
- **Exact Pain Point:** Canva's forced video-editor overhauls broke their workflow, templates make them look identical to competitors, and Remotion requires a paid Company License once a team passes 3 people.
- **Motion Master Deliverable & Workflow:**
  1. Author and validate `studio/kits/<client-id>.json` using `save_brand_kit` and `get_brand_kit` (exact hex palette, font families, easing curves, durations).
  2. Pick 6–8 proven layouts from `style-catalogue` (104 directions) and `list_house_templates` / `plan_house_template`, override with the client's kit, and verify every template with `check_hyperframes`.
  3. Hand over a clean Git repository running on Apache 2.0 HyperFrames (zero per-render fees at any company size) with a 1-page operator guide.
- **Turnaround Time:** 3–5 days.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$2,000 – $4,000 one-time installation fee** (zero ongoing seat fees; client owns the repo forever).
- **2-Sentence Outreach Hook:** "Instead of paying monthly for Canva or CapCut and watching updates break your video templates, I can install a private, code-backed motion system locked to your exact brand fonts and colors. You pay once, own the files forever, and render unlimited videos locally with zero per-render fees."

---

## Play 7 — Local Business "10-Second Storefront & Offer" Reel Pack

- **Target Business Owner:** Restaurants, gyms, dental clinics, coffee shops, salons, and local retail owners who need crisp promotional loops for Instagram, TikTok, and in-store TV screens.
- **Exact Pain Point:** They have great phone photos and a menu/offer, zero time to edit, and cannot justify a $1,500/mo social media agency.
- **Motion Master Deliverable & Workflow:**
  1. Select a high-contrast visual direction from `style-catalogue` (104 house styles) and lock the business's brand colors via `save_brand_kit`.
  2. Build 4 punchy 10–15s motion offer cards (9:16 Reels + 16:9 in-store display loop) using `build_hyperframes_composition` + `compose_film` + `scripts/sound-ad.mjs`.
  3. Run `scripts/check-film.mjs` to verify contrast, legibility, and audio loudness before export.
- **Turnaround Time:** 24 hours.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$350 – $600 flat for a 4-clip seasonal promo pack** (no contract; reorder only when the menu or promotion changes).
- **2-Sentence Outreach Hook:** "I can turn your current menu specials and photos into 4 crisp, high-contrast 15-second promo clips formatted for both Instagram Reels and your in-store TV screens by tomorrow. One flat fee, no monthly agency contract—just reorder when your specials change."

---

## Play 8 — Podcast / Webinar Highlight Clip & Animated Caption Pack

- **Target Business Owner:** B2B podcasters, webinar hosts, conference organizers, and agency founders who record 60-minute Zoom/Riverside sessions that die after one upload.
- **Exact Pain Point:** Auto-clippers dump ugly generic captions with awkward pauses and broken framing, while manual clip editors charge $500–$1,000/mo subscriptions.
- **Motion Master Deliverable & Workflow:**
  1. Trim dead air and stutters on the 5–10 best moments using `cut-silences` + `cut-mistakes`.
  2. Add word-accurate animated captions and branded title cards using `remotion-captions` (or `talking-head-reels` editorial typography) and `short-form-edit`.
  3. Master audio to -14 LUFS and export 9:16 + 1:1 deliverables.
- **Turnaround Time:** 48 hours per episode.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$450 – $800 flat per episode** (8 finished vertical clips + branded intro/outro cards).
- **2-Sentence Outreach Hook:** "Your last 45-minute episode has at least 8 strong clips buried inside it that never made it to LinkedIn or Shorts. Send me the recording and I will cut the filler, master the audio, and deliver 8 clean, branded vertical clips in 48 hours for one flat per-episode fee."

---

## Play 9 — Interactive-Style Map & Location Story Reels (Real Estate / Travel / Logistics)

- **Target Business Owner:** Luxury real-estate brokerages, boutique hotels, tourism boards, logistics companies, and regional franchises expanding to new locations.
- **Exact Pain Point:** Showing a neighborhood radius, travel route, or multi-city expansion in video normally requires expensive custom After Effects map plugins (GEOlayers) and a specialist animator.
- **Motion Master Deliverable & Workflow:**
  1. Generate crisp, animated vector route/location sequences using `vector-map` and `remotion-maps`.
  2. Combine with property/location specs and typography via `compose_film` + `style-catalogue`, and verify visual craft with `scripts/check-film.mjs`.
  3. Export 9:16 Reels and 16:9 listing/pitch-deck MP4s.
- **Turnaround Time:** 48 hours.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$500 – $1,000 flat per listing or expansion video** (or $1,800 for a 3-property brokerage bundle).
- **2-Sentence Outreach Hook:** "Out-of-town buyers rarely understand how close a property is to beaches, schools, or downtown from static listing photos alone. I build custom animated map and neighborhood-highlight videos in 48 hours for a flat per-listing fee—no monthly software or agency retainer."

---

## Play 10 — "Showreel / Case-Study Proof Reel" for Agencies & Freelancers

- **Target Business Owner:** Web agencies, fractional CMOs, branding studios, and software consultancies whose best client work sits unseen in static PDF decks or quiet portfolio pages.
- **Exact Pain Point:** Prospects bounce off long case-study text, and the agency never has spare billable hours to animate its own 45-second proof reel.
- **Motion Master Deliverable & Workflow:**
  1. Capture 3–5 live client websites or dashboards with `website-to-hyperframes`.
  2. Assemble a tight, beat-cut 45-second proof showreel using `motion-showreel` + `shotcraft` + `claude-motion-sound-design` (or `scripts/sound-ad.mjs`).
  3. Gate every cut with `check_hyperframes` and deliver 16:9 hero MP4 + muted lightweight loop for the agency's homepage header.
- **Turnaround Time:** 48–72 hours.
- **Fixed-Fee / Anti-Subscription Offer Structure:** **$1,000 – $1,800 flat fee** (1 full-sound 45s showreel + 1 muted homepage hero loop + source project so they can swap in new client work later).
- **2-Sentence Outreach Hook:** "Your client work is strong, but prospects have to click through 5 static case studies to see what you actually ship. Send me 4 live client URLs and I will cut a beat-synced 45-second agency showreel and homepage hero loop in 72 hours for one flat fee."

---

## Operator Quick-Start Sequence (First 7 Days)

1. **Pick TWO plays only** (recommended fastest cash: **Play 1 — Meta Ad Pack** + **Play 2 — Website-to-Launch-Film**).
2. **Build 1 spec sample in 2 hours** for a real prospect (e.g., run `website-to-hyperframes` on a startup that launched this week, or run `ad-intelligence` on a local e-commerce brand).
3. **Send the 15-second preview + the 2-sentence hook** to 20 decision-makers. Never pitch "AI motion graphics" or "MCP servers"—pitch the finished MP4, the 48-hour turnaround, and zero monthly subscription.
4. **Collect 50% upfront via a single Stripe Payment Link / invoice**, deliver the gated MP4s + source folder, and offer **Play 6 (One-Time Brand-Kit Install)** as the natural upsell after delivery.
