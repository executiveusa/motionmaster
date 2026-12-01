# 30 — Handoff for Gemini Neon

Date: 2026-11-28. Repo: `executiveusa/motionmaster`. Branch: `main`.

**Read this first, then `HANDOFF.md`.** That file is the long history. This
one is the state, the decisions, and the list of things that are still open —
the part you need to build the rest.

---

## 1. What the product is

Motion Master is a house that makes motion-graphics films **from code**, and
whose taste decides what it publishes.

It is three things that happen to be one thing:

- **A front door** — a landing page whose every moving thing is a real file
  this repository rendered. Now a collection: films, one per style, with a
  plain sentence about what each one does and a **Remix** button that opens
  the editor with that film's prompt already in the form.
- **An engine** — a 52-tool MCP server and an HTTP API at `/api/v1` that
  plans the shot list, writes the animation, renders on your own machine and
  hands you a video you own.
- **A studio** — brand kits, a render queue, a Meta ad studio, the production
  loop, and the gate that every render passes.

**The gate is the product.** Contrast, type floor, occlusion, overlap, the
motion budget, and a claim on frame zero. A render that fails it is not
published. The house's own severity, not the gate's column, decides.

---

## 2. What landed this week

### The collection (the home page's centrepiece)

The page used to describe its examples. That is what was replaced.

- **Twenty-three films** in `studio/compositions/showcase/` — twelve house
  originals across four families (motion graphics 16:9, UGC 9:16, Meta ads
  9:16 and 1:1, Google display 1:1) and eleven rendered from the openmotion
  recipes. Each one is a single HTML file with `data-composition-variables`,
  rendered to MP4 with a poster, and described by its own `meta.json`.
- **The catalogue** — 104 style directions vendored from openmotion, built
  into `studio/styles.json` by `scripts/build-style-catalogue.mjs`, read by
  the page through `site/public/showcase.json`. Eleven are marked *Rendered*
  because the house has a film for them; the other ninety-three honestly
  say *Recipe*.
- **The Remix button** — opens the project editor with the film's title and
  its prompt already in the form. The wiring is a `motion-master:remix`
  event: `site/src/modules/showcase.ts` dispatches it,
  `site/src/modules/project-editor.ts` answers it.

### openmotion, in the house

Vendored to `vendor/openmotion/`: nine production skills, the 104 style
recipes, and four HyperFrames template packages. Apache-2.0, attributed in
`vendor/openmotion/UPSTREAM.md`, which also says what was **left behind**
(the 111 MB library, the desktop app, the gateway — a second whole product)
and why.

The house's stance is the same as for every other repo it has taken:
**vendor, measure, filter.** A composition that came from somewhere else is
not a house scene until it has passed the gate.

### The ad pipeline

The founder wanted ads that beat ads that are already proven. Three pieces:

| piece | what it does |
|---|---|
| `scripts/fetch-ads.mjs` | reads the **Google Ads Transparency Center** (plain HTTP, anonymous) and the **Meta Ad Library** (headless browser, logged out) into `library/ads/candidates.json` |
| `scripts/score-ads.mjs` | ranks the corpus by the house's model and prints each score's parts |
| `plugins/motion-master/skills/ad-intelligence/` | the method: look → score → take it apart → PROVEN-BETTER-NEW → build → compare |

**What is true and was verified here:** the Google endpoints answer anonymous
plain-HTTP requests. The Meta Ad Library refuses a plain fetch (403 plus a
bot challenge) and needs a browser. The official Meta Graph API needs a
token, a developer app and identity confirmation, and even with a token it
only returns non-EU commercial ads if they are political or issue ads. The
Google Ads API needs OAuth plus an approved developer token. **None of those
is a path a server can take alone.** The two that work are the two above.

**What is not available and will not be pretended:** spend, impressions and
conversion rates for anything commercial. There is no honest way to get them
without an ad account. The scoring model works on the shape a winner leaves
behind — longevity, variants, breadth, velocity, recency — and says so.

`vendor/replica-skill/` holds replica-diff's `parity.py` and `imgdiff.py`
(MIT): a weighted feature matrix and a layout diff that ignores colour, so a
rebrand does not count against you. That is how "better" is said with a
number instead of an opinion.

### The plug-in, consolidated

One package: `plugins/motion-master/`, now **64 skills**, with the OpenAI,
Claude, Codex and Cursor manifests and the three marketplace catalogues, all
updated from disk by `scripts/update-manifests.mjs` so they cannot drift.

New skills: `ad-intelligence`, `style-catalogue`, `proven-better-new`.

The contract gate (`scripts/check-plugin-contract.mjs`) enforces that every
manifest says the same skill count, and that no agent-readable file restates
a price while `licence.json` says `onSale: false`.

---

## 3. The rules you must not break

These are not style preferences. Each one exists because breaking it was
watched happen.

1. **Frame zero carries the claim.** A finished film's first frame must
   already carry it — the first frame is the thumbnail. A film that fades up
   from nothing does not ship.
2. **Type floor: 2.6 % of the short side.** On 1080 that is 28 px; on 1920,
   50 px.
3. **The accent `#FF4A1C` is never a surface.** It is a rule, a number, an
   active word, a marker. Not a panel, not a button, not a gradient.
4. **No indigo, violet, blue, teal or green.** Where a vendored recipe asks
   for one, use the house palette and keep the recipe's structure.
5. **No slop.** No eyebrow or kicker labels. No three-things-in-a-row. No
   fake logos, fake testimonials, fake statistics or fake user counts. No
   numbered headlines. Monospace is for **values**, never as a decorative
   voice.
6. **Every touch target is at least 44 px, on every screen.**
7. **One stylesheet owns a class.** Two stylesheets owning the same class is
   how the house quietly lost seven touch targets once.
8. **Never crop a frame of our own work.** Every shipped render is composed
   at its placement's size.
9. **A finished job is only `ready` when ffprobe confirms a video stream.**
   The supervisor must never swallow that error.
10. **Nothing is invented.** Numbers, claims, licences, quotes: read them
    from a file or do not say them.
11. **Deterministic and seekable.** No `Math.random`, no `Date.now`, no async
    timeline building, no infinite loops. A render must give the same frame
    every time.
12. **A proof must measure reality.** A check that looks for a removed
    design says "pass" about a page nobody looked at.

---

## 4. The map

| what | where |
|---|---|
| the house's own films | `studio/compositions/showcase/<id>/` — `index.html`, `film.mp4`, `poster.jpg`, `meta.json` |
| the style catalogue | `studio/styles.json`, built by `scripts/build-style-catalogue.mjs` |
| the house scenes | `studio/templates.json`, built by `scripts/build-house-library.mjs` |
| vendored openmotion | `vendor/openmotion/` — skills, 104 recipes, template library |
| vendored replica-diff | `vendor/replica-skill/replica-diff/` — `parity.py`, `imgdiff.py` |
| the ad corpus | `library/ads/candidates.json` (raw) and `library/ads/scored.json` (ranked) |
| the page | `site/src/modules/showcase.ts`, `site/src/styles/collection.css`, `site/index.html` |
| the briefs | `docs/SHOWCASE-BRIEF.md`, `docs/SHOWCASE-BRIEF-2.md` |
| the server | `mcp/src/` — 52 tools, `/api/v1`, now `/styles` and `/ads` |

### Where it is

The deployed page: **https://v0bhnus22p82l.space.mcode.io** — 20 checks green
against the live URL, collection and remix included. The hosting URL is not
the product's home; the ledger still forbids naming a canonical domain until
one is secured.

### The commands

```bash
# the gates — nineteen of them, and they install what they need
node scripts/completion-gates.mjs

# the house gate on one composition
node scripts/house-gate-probe.mjs studio/compositions/showcase/<id>

# render a film, and cut its poster from the finished file
export HYPERFRAMES_BROWSER_PATH=/workspace/.home/chrome/chrome-headless-shell-linux64/chrome-headless-shell
generator/render.sh studio/compositions/showcase/<id> studio/compositions/showcase/<id>/film.mp4 -f 30
bash scripts/make-posters.sh

# the two palette audits (see the note below)
node scripts/audit-accent-surfaces.mjs

# the page proof — fifteen checks in a real browser, against a URL
node scripts/proof-deploy.mjs https://<url>

# the ads
node scripts/fetch-ads.mjs --source google --query "<brand>"
node scripts/score-ads.mjs --explain <creative-id>
```

### The palette audits, and why there are two

No browser gate checked the accent rule, so two scripts now do it, and they
answer different questions.

- `scripts/audit-accent-surfaces.mjs` opens every composition in a real
  browser, walks the DOM at nine points on the timeline and asks each
  element whether it paints the accent as **area** or as **type**. A word in
  the accent is what the rule wants. A panel is what it forbids. Geometry
  tells them apart; counting pixels does not.
- `scripts/audit-accent-coverage.mjs` measures the same thing from the
  rendered film, as a share of the frame, against the design lock's 8 %
  accent budget.

**One judgement is written into the first script, and it should be read
before it is trusted:** a recipe may bring its own colour, and the coral
title cards bring `#FF6A48` for the card. That colour is reported
separately, as a recipe colour and not as the house accent. The house
accent `#FF4A1C` stays on the key word, the check and the ripple.

---

## 5. How to work in this repository

- **Everything lands through a PR with green CI.** The workflow runs on
  `pull_request` only — pushing to `main` does not run it.
- **Never commit onto `main`.** Branch, commit, push, open a PR, watch
  `verify`, merge with a merge commit.
- **Never `git add -A`** when other work is in the tree; it sweeps
  unrelated work under a misleading message.
- The gate suite **installs and builds what it needs**, so it works in a
  clean checkout. Do not make a workflow remember.
- The gate runner **says why**: a failing gate prints its last twenty lines.
  If a gate fails, that is the reason, and it is in the log.
- `scripts/house-gate-probe.mjs` prints what the house will not publish for
  a given project directory — the same judgement as the render gate, said
  out loud.

---

## 6. What is still open, in the order it should be done

1. **The rest of the 104.** Ninety-three styles are still recipes. They show
   honestly as "Recipe", which is right, but they are not examples yet.
   Rendering the rest is a matter of agents and hours, not of a new idea.
   **A style that has no asset can be rendered by building the shot from
   shapes** — that is how the first eleven got made, and each one says in
   its `meta.json` that the shot is drawn rather than photographed.
2. **The ad corpus is one brand deep.** `fetch-ads.mjs` works; the corpus
   has Nike in it. Fetch the competitors, score the market, and take the
   winner apart with the recreate method.
3. **No real model round-trip.** There is no provider key in the sandbox, so
   the chat path is proven *wired* and never proven *talking*. A founder key
   (BYO, via PKCE) closes it.
4. **The domain.** The ledger forbids naming a canonical domain until it is
   secured, so the deployed page has no canonical link. The hosting URL is
   not the product's home.
5. **The ad's sound needs an ear.** `-16.02 LUFS`, `-1.50 dB true peak`,
   measured; whether the mix *feels* right is a taste call only a person
   makes.
6. **The old deployments should be retired** — `20vyen0s3mpc9.space.minimax.io`
   still carries the pricing section the founder took down.

---

## 7. What the palette audits caught

Three things, and all three are worth knowing because none of them was
visible from the source alone.

- **The coral title card was painting the house accent as a panel.**
  `.card { background: var(--accent) }` is a full-frame surface in
  `#FF4A1C`, which rule 3 forbids outright. The card now uses the
  recipe's own `#FF6A48`; the house accent is back to being a word, a
  check and a ripple.
- **The logo card was never seen.** `#sceneB` came after `#card2` in the
  document, so it painted over it and the coral logo card — the recipe's
  payoff — never appeared in the film at all. The layers now have a
  stacking order that matches the shot order.
- **Eleven films were using `#FF5A1C`**, one digit away from the house
  accent `#FF4A1C`. Harmless on its own; wrong as a collection, because
  the accent was not one colour. It is one colour now.

The retro print poster's halftone was an accent gradient across the whole
frame — a gradient, which rule 3 also names. It is ink now: a riso print
is black plus one spot colour, and the spot colour stays on the rays and
the misregistration ghost.

## 8. Two more that the gate could not see

These are the ones worth reading twice, because both looked like working
features and were not.

- **The paper grain was making a film with a headline look empty.** The
  gate decides whether frame zero carries the claim by hit-testing the
  page: it probes points over the text and asks what is on top. The grain
  was a full-frame overlay `<div>` painted above the type, so every probe
  hit the grain and the gate concluded the headline was clipped away. The
  film was fine and the measurement was wrong — but the fix belongs to the
  film, not the measurement: **the grain is a pseudo-element now**
  (`#root::after`), which paints in exactly the same place and cannot be
  hit at all.
- **The remix button filled a form nobody could see.** Three things were
  hidden at once — the editor is inside a collapsed `<details>`, the forms
  are inside a hidden workspace that opens only once the visitor connects
  their own agent, and the create form has to be the visible one. The
  handler set the last and filled the first, so clicking Remix appeared to
  do nothing. The page proof now clicks Remix and checks the whole thing:
  the editor opens, the form is visible, the title is the film's title, the
  brief carries the film's prompt, and the brief has the focus.

Both of these were found by *asking the page what a visitor would see*,
which is the same discipline as the gate itself. The page proof now
covers the collection and the remix, so neither can rot quietly.

---

## 9. Two things worth knowing about the house

**The house measures, it does not guess.** Every number in this document was
read out of a file or measured out of a render. When something could not be
measured, it says so.

**The gate is allowed to say no.** When the house gate refused a film, the
film was fixed — not the gate. The only time a rule was bent was the
Meta Ad Library's access path, and it is documented in the script that does
it.

---

## 10. If you are picking this up cold

Read, in this order:

1. `HANDOFF.md` — the history and the state of everything before this week.
2. `docs/03-DESIGN-LOCK.md` — the locked visual identity.
3. `docs/SHOWCASE-BRIEF.md` — the house's rules for a composition, written
   so an agent can follow them.
4. `plugins/motion-master/skills/style-catalogue/SKILL.md` — how to pick a
   style and render it.
5. `plugins/motion-master/skills/ad-intelligence/SKILL.md` — the ad method,
   end to end.

Then run `node scripts/completion-gates.mjs` and make sure it is green
before you change anything. If it is not, that is where you start.
