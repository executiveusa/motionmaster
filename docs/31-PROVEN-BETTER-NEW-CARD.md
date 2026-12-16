# 31 — PROVEN-BETTER-NEW CARD (Market Re-Validation, Dec 2026)

> **Status: 2026-12-06.** Supersedes the Oct 2026 validation card ([`docs/01-VALIDATION-CARD.md`](01-VALIDATION-CARD.md)) with December 2026 market evidence: `motionvideo.xyz` / `motionvideo-mcp` pricing, HyperFrames vs. Remotion licensing (`fluos.io`), CapCut/Canva subscription backlash (`r/NewTubers`, `r/canva`), and the ChatGPT/Claude App Store billing reality (Anthony West, Nov 28, 2026).
>
> `licence.json` remains `status.onSale = false` (personal / in-house studio mode). This card validates the **open-source MCP wedge + non-subscription client/commercial GTM** shape before any public flip.

Mode: **Blunt** (full Pincus — no cushioning). Frameworks: Mark Pincus, *Life at the Speed of Play*.
Pincus's numbers (95%/25%, 9–10 of 10, ~20%) are his heuristics, not measured statistics.

```
PROVEN-BETTER-NEW CARD — Motion Master (Open-Source MCP Wedge + Non-Subscription Studio)
Instinct   : People who need commercial-grade motion video for their business want to get
             the finished, editable file without learning After Effects or renting another
             monthly video SaaS.   [durable — keep]
Primary    : motionvideo.xyz + motionvideo-mcp — audience match: AI-assisted builders,
             indie founders, and solo/small-studio marketers who already use Claude,
             ChatGPT, or Cursor daily and want repeatable, prompt-backed motion graphics
             rather than black-box AI video clips. They browse real examples, pull prompts
             via MCP, and pay for reusable motion recipes ($0 Free / $9/mo Pro / $29/mo
             Business for 3 seats, plus Annual/Lifetime options).

Proven — think about (min 4, spanning the dimension sweep):
  - Free anonymous MCP catalog + GitHub-hosted skill bundle, owned by motionvideo-mcp
    (acquisition / distribution): motionvideo-mcp exposes 4 public catalog tools without
    sign-in and gates only Pro/Business `search-moves` and `get-move-prompt` behind OAuth
    2.1. Motion Master's 72-skill plugin and 52-tool MCP server already ship in one repo
    across Claude, ChatGPT, Cursor, and Codex. Are you keeping the first-run completely
    frictionless (zero auth, zero paywall) so the directory listing actually converts into
    installs, or are you gating too early?
  - Real rendered work printed next to the exact prompt and code, owned by motionvideo.xyz
    (content moat / top of funnel): visitors arrive to inspect real motion clips and copy
    the prompt behind them. Motion Master's Film Lab contact-sheet design
    (docs/03-DESIGN-LOCK.md) copies this cleanly. What Motion Master skips today is a
    live, public, searchable index of rendered clips on a public domain (domain TLD is
    still undecided in licence.json). Shipping the MCP without a public visual gallery
    abandons the highest-converting discovery surface.
  - Directory listing as an acquisition channel, NOT a checkout, owned by ChatGPT Plugin
    Directory & Claude Plugin Directory (distribution / monetization boundary): Anthony
    West's Nov 28, 2026 audit confirms neither OpenAI nor Anthropic provides a self-serve
    digital-goods billing API or in-chat payout route for independent creators (OpenAI
    bars subscriptions, digital content, and credits inside ChatGPT apps; Claude has no
    creator sales route at all; both marketplaces are enterprise commitment clearing
    houses for major vendors). Treating the ChatGPT or Claude directory as a direct store
    is failing for the wrong reasons — it must be treated strictly as free distribution
    into external non-subscription offers.
  - Apache 2.0 HTML/CSS/GSAP rendering with zero per-render fees at any company size,
    owned by HyperFrames (engine / cost floor): per fluos.io (Nov/Dec 2026), HyperFrames
    carries zero headcount or per-render license fees, whereas Remotion requires a paid
    Company License above 3 people ($25/mo/seat or $0.01/render with $100/mo minimum;
    Enterprise $500/mo minimum). Motion Master supports both engines, but defaulting
    agency and commercial client work to HyperFrames eliminates the 4-person licensing
    cliff that surprises growing teams.
  - Persistent project board + edit-by-brand-kit return loop, owned by Jitter / Canva
    (retention — silent omission in pitch): people return to a motion tool to swap copy,
    re-cut ratios, and update prices for next month's campaign — not to start from scratch.
    Motion Master has `studio/kits/<id>.json` and `save_brand_kit`, but no hosted user
    workspace or project history outside local Git. Without a dead-simple "re-open last
    client project and swap the headline" path, non-developer buyers treat it as a
    one-shot utility and never come back.
  - Explicit commercial rights and clear version/update policy, owned by Motion Array /
    Envato (monetization hygiene — silent omission): buyers paying a one-time fee or
    fixed sprint fee immediately ask "can I deliver this to a paying client?" and "what
    happens when HyperFrames or Remotion updates?" Leaving commercial attribution
    (upstream AGPL-3.0 Montage bridge vs. Apache 2.0 HyperFrames vs. Remotion) vague will
    stall agency buyers at checkout.

Better — think about (min 4):
  - "Actually builds and renders the file" vs. motionvideo-mcp's read-only catalog:
    motionvideo-mcp searches videos and returns prompts, but does not compose, gate, or
    render a finished MP4. For an existing motionvideo-mcp user who still has to hand-wire
    every render, a tool that plans, writes HyperFrames/Remotion code, runs a hard visual
    gate (`hyperframes check`), and outputs MP4 is close to a 9/10 — PROVIDED it works on
    the first try without broken dependencies. Evidence to settle: time 10 developers from
    `git clone` / plugin install to first passing MP4; if >50% hit FFmpeg/Chromium setup
    errors, you are at 6/10, not 9/10.
  - Zero subscription paywalls vs. CapCut's escalating "hook method" and Canva's forced
    video-editor overhauls: r/NewTubers (Aug 31, 2026) and r/CapCut (Jan–Sep 2026) show
    creators canceling CapCut over moving formerly free export features behind Pro
    paywalls; r/canva (Oct–Nov 2025, Apr 2026, Nov 2026) shows users furious that
    overnight UI rewrites broke weeks of video work. Owning local HTML/CSS/GSAP/MP4 files
    with zero recurring rent clears 9–10/10 for burned CapCut/Canva business users — IF
    they never have to touch a terminal. If they must run `node` commands, it drops to
    5/10 for that segment. Evidence to settle: show 5 CapCut-frustrated small business
    owners a fixed-fee sprint offer vs. a local CLI install; count which one they pay for.
  - One-time commercial & service pricing vs. $9–$29/mo SaaS seats: motionvideo.xyz
    already offers Annual/Lifetime options alongside $9/mo Pro and $29/mo Business, and
    fluos.io sells a hosted monthly HyperFrames chat editor. Motion Master's anti-
    subscription stance only clears 9/10 if the buyer gets measurable output they cannot
    easily rent for $9/mo — e.g., a custom brand-kit installation, a full Meta/Google ad
    testing pack (`ad-intelligence` + `meta-ads`), or a done-for-you 48-hour sprint.
    Evidence to settle: put two offers in front of 20 agencies — "$399 one-time tool
    license" vs. "$1,500 fixed-fee 5-ad campaign pack" — and measure cash collected in 14
    days.
  - ADJACENT VARIANT surfaced by research: "Reference-Video-to-Brand-Kit Cloning" (seen in
    `nexu-io/openmotion`, Dec 4, 2026, and HeyGen's paid HyperFrames Pro skill). Instead
    of starting from a text prompt or a library template, a business owner drops a
    competitor's winning ad URL or MP4, and the system extracts structure, applies their
    brand kit, and outputs an original, editable HyperFrames composition. Motion Master
    already has `ad-intelligence`, `website-to-hyperframes`, and `vendor/replica-skill/
    replica-diff`, which puts this adjacent variant within reach without building a new
    engine. Evidence to settle: run 5 real competitor-ad remakes for local or e-commerce
    businesses and see if they pay on the spot after seeing the side-by-side preview.

New — think about (min 4):
  - Monetizing a free ChatGPT/Claude directory plugin via external fixed-fee services and
    one-time packs (LOAD-BEARING for the public funnel): Anthony West's Nov 2026 research
    notes that ChatGPT's directory has 4,200+ apps and Claude's has 2,800+ connectors with
    no public install/ranking transparency, slow human review queues (one developer waited
    4 months), and low documented sign-up volume (e.g., Memocore's 27 sign-ups in a
    month). Assuming the directory alone will drive enough inbound leads to fund the
    business is unproven.
    Smallest atomic test: publish the free MCP connector + GitHub repo with a single
    tracked external link for "Book a 48h Fixed-Fee Brand Kit / Ad Pack" and measure
    qualified leads over 30 days before investing in paid-tier checkout infrastructure.
  - Five distinct non-subscription revenue models offered in parallel (studio sprints,
    brand-kit install, ad-testing packs, white-label agency license, prepaid render
    credits): QUARANTINED only if you run them sequentially, LOAD-BEARING confusion if you
    put all five on one landing page. Early studios die by looking like a menu instead of
    an obvious buy.
    Smallest atomic test: sell ONLY #1 (Done-for-You Fixed-Fee Video Sprint) via direct
    outreach to 20 business owners this week; do not build prepaid credit billing until
    at least 5 clients ask to self-serve.
  - Packaging an agent-driven HyperFrames + FFmpeg workflow as a signed Mac App Store
    desktop app (unproven): Apple's Mac App Store sandbox restricts arbitrary subprocess
    execution, dynamic npm/Node package downloads, and external headless Chromium binaries.
    Shipping a notarized direct-download DMG via Tauri/Electron works cleanly, whereas
    Mac App Store sandboxing may break local rendering or trigger rejection.
    Smallest atomic test: build a minimal Tauri proof-of-concept bundling a static FFmpeg
    binary and run Apple's sandbox entitlements check before promising Mac App Store
    distribution.
  - Automated taste-gate (`hyperframes check` + `replica-diff`) replacing a human creative
    director for paying clients (QUARANTINED to ~20% in-house, LOAD-BEARING if sold as
    unsupervised self-serve): deterministic checks catch broken frames, contrast, and
    layout parity, but cannot judge whether an ad hook actually sells.
    Smallest atomic test: run 5 client ad batches where the operator approves the hook and
    copy before render, then measure revision count vs. fully automated runs.

Graveyard  :
  - OpenAI Sora consumer video app (shut down March 2026, ~5 months after Sora 2 launch;
    reported by Creative Bloq / TechCrunch AI Graveyard, 2026): high compute burn and
    unpredictable pixel-generation output failed to sustain a standalone consumer video
    product — reinforcing why deterministic code-to-frame motion graphics (HTML/CSS/GSAP)
    beats generative-pixel lottery for commercial brand work.
  - First-wave GPT Store independent monetizers (2024–2026): an arXiv study cited by
    Anthony West (Nov 2026) tied the GPT Store's slowdown to missing creator monetization,
    with the top 0.36% of GPTs taking ~1/3 of conversations while indie builders earned
    zero inside the platform.
  - Community-only code-to-video repos stalling without revenue (e.g., Revideo showing no
    commits since July 2026; Motion Canvas's last stable release in Dec 2024 per fluos.io,
    Nov–Dec 2026): pure open-source motion frameworks struggle to fund maintenance unless
    paired with commercial cashflow.

Anti-signal:
  - Sunk cost: 72 skills, 52 MCP tools, 104 style directions, and 30 prior docs are already
    built. None of that engineering inventory proves a single stranger will pay for a
    software license or find the plugin in a 2,800-connector directory.
  - Founder/internal love: the system works for the founder's own in-house production.
    Developer-operators tolerate CLI friction and local setup that small-business owners
    will abandon in 90 seconds.
  - "Nothing like it exists" risk: false. `motionvideo.xyz` / `motionvideo-mcp`,
    `fluos.io` (built on HyperFrames), `nexu-io/openmotion` (Dec 2026), and `jitter.video`
    all attack adjacent slices of the exact same instinct.

Sources    :
  - motionvideo.xyz & motionvideohq/motionvideo-mcp — https://github.com/motionvideohq/motionvideo-mcp
  - Fluos, "HyperFrames vs Remotion (2026)" (Nov 2, 2026) — https://www.fluos.io/blog/hyperframes-vs-remotion
  - Fluos, "Is Remotion Free? Remotion License and Pricing Explained (2026)" (Dec 5, 2026) — https://www.fluos.io/blog/is-remotion-free
  - Anthony West, "The coming Store, revisited" (Nov 28, 2026) — https://anthonywest.co.uk/research/the-coming-store-revisited
  - CapCut paywall backlash — r/NewTubers (Aug 31, 2026) https://www.reddit.com/r/NewTubers/comments/1w2keou/warning_to_new_creators_capcut_is_now_getting/ & r/CapCut (Jan 25, 2026) https://www.reddit.com/r/CapCut/comments/1qmowww/pro_price_increase_is_the_death_of_capcut/
  - Canva video editor backlash — r/canva (Oct 22, 2025) https://www.reddit.com/r/canva/comments/1od8a1i/the_new_canva_video_editor_changes_just_destroyed/ & (Nov 18, 2026) https://www.reddit.com/r/canva/comments/1xzcbde/canva_is_driving_me_mad/
  - OpenMotion reference-to-motion repo (Dec 4, 2026) — https://github.com/nexu-io/openmotion
  - OpenAI Sora shutdown (Mar 26, 2026) — https://www.creativebloq.com/ai/ai-art/what-does-openais-sora-shutdown-mean-for-the-future-of-ai-video

Sharpest tensions:
  1. Distribution vs. Buyer Mismatch: The ChatGPT/Claude MCP directories reach technical
     builders (low willingness to pay high ticket, high tolerance for DIY), while the
     fastest anti-subscription cash sits with small businesses and agencies burned by
     CapCut/Canva who will NEVER configure an MCP server — they want a finished MP4
     delivered in 48 hours.
  2. Free Wedge vs. Directory Discovery Reality: Neither OpenAI nor Anthropic pays
     independent creators in-chat, and directory discovery is opaque and crowded. The free
     open-source MCP wedge is great for credibility and inbound agency proof, but relying
     on directory traffic instead of direct outreach will starve cashflow.
  3. One-Time Tool vs. High-Margin Studio Engine: Selling a one-time tool license competes
     directly against $9/mo motionvideo.xyz and free open-source repos (`openmotion`,
     HyperFrames), whereas running Motion Master as an in-house production engine sells
     speed and finished ad outcomes where the buyer never cares what stack rendered it.
```
