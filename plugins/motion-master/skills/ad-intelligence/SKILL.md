---
name: ad-intelligence
description: >
  Find ads that are already working, understand why they work, and make a
  better one. Use when asked to beat a competitor's ad, to improve a
  campaign, to find what is running in a market, to research top-performing
  ads, to remake a winning ad, to build ads for Google or Meta from what is
  already proven, or to explain which of a client's ads are working and what
  to do next. Covers the Meta Ad Library and the Google Ads Transparency
  Center, the public evidence about an ad, the house's own scoring model,
  PROVEN-BETTER-NEW applied to the idea, and the house gate that decides
  whether the new ad ships.
---

# Ad intelligence — beat the ads that are already proven

**You cannot beat an ad you have not seen.** So the first thing is to go and
see it, and the second is to work out *what about it is working* — not what
it looks like, which is the part everyone copies and which is usually the
part that was not the reason it worked.

## 1. Go and look

Two places, and what each can be asked for without an ad account:

| source | how | what it gives you |
|---|---|---|
| **Google Ads Transparency Center** | plain HTTP, anonymous | the advertiser, the creative, **the first and last dates it ran**, and how many days it has run |
| **Meta Ad Library** | a headless browser, logged out | the advertiser, the copy, the CTA, the status, the Library ID, the run dates, the platforms, and how many creative variants reuse the idea |

```bash
node scripts/fetch-ads.mjs --source google --query "nike"
node scripts/fetch-ads.mjs --source meta   --query "nike" --country US
```

The corpus lands in `library/ads/candidates.json`. It is evidence, not a
claim.

**What you do not have:** the official Meta Graph API needs an access token,
a developer app and identity confirmation — and even with a token it only
returns non-EU commercial ads if they are political or issue ads. The Google
Ads API needs OAuth plus an approved developer token. Neither is a path a
server can take on its own. The two above are.

**What is not public:** spend, impressions and conversion rates for anything
commercial. There is no honest way to get them without an ad account. Do not
imply otherwise, and do not estimate them from the run dates.

## 2. Work out which ones are actually working

```bash
node scripts/score-ads.mjs              # the ranking, with the parts of each score
node scripts/score-ads.mjs --explain <creative-id>   # one ad, part by part
```

The model, and why: there is no performance data, so the signal is the shape
a winner leaves behind.

| weight | signal | what it says |
|---|---|---|
| 0.35 | longevity | how many days it has run — the strongest public proof of survival |
| 0.25 | variants | how many creatives reuse the idea — a pattern that spread is a pattern that worked |
| 0.20 | breadth | how many ads the advertiser runs — scale behind it |
| 0.10 | velocity | days run ÷ days since it first ran — fast beats slow |
| 0.10 | recency | still running — alive now, not a ghost from 2019 |

A straight copy has no reason to exist. **An ad that has run for a thousand
days is not a good ad; it is a proven *slot*.** Find out what the slot is
for — the offer, the angle, the format, the length — and build your own
thing into it.

## 3. Take it apart

The method is openmotion's `openmotion-recreate`, vendored at
`vendor/openmotion/skills/openmotion-recreate/` (Apache-2.0), and it is worth
reading in full. In short, from the reference video:

- **Rebuild what code can carry.** Text, UI, charts, logos and captions
  become real layers you can edit. Only footage, portraits, product
  photography, narration and music stay media.
- **Keep the craft, not the palette.** The visual density, the camera
  motion, the type scale and character, the background layers. A line that
  was clearly visible in the original must be equally visible in yours.
- **Do not re-cut to beats** unless the reference asks you to. Copying the
  structure is copying the reason it worked; re-cutting it is copying
  nothing.

Read `vendor/openmotion/skills/openmotion-recreate/references/rebuild.md` and
`.../reference-video.md` before rebuilding anything.

## 4. Ask whether the idea is proven, better or new

Run the **PROVEN-BETTER-NEW** frame on the *idea*, not on the ad. The skill
is at `docs/PROVEN-BETTER-NEW.md` in this repository; read it before you
write a single frame of copy.

In short: the **instinct** underneath the ad is the durable asset and the
specific ad is the disposable version. Map the winner's mechanics against
the analog you are copying:

- **Proven** — copy it exactly. The hook, the length, the CTA, the frame
  rate, the structure. Everything that is proven and that you would be
  foolish to rebuild.
- **Better** — an increment. Would nine or ten out of ten people who run
  the original say an emphatic yes to yours? Better is usually small: a
  clearer offer, one less step, the same idea with the friction removed.
- **New** — unproven, so assume it fails. Keep it to roughly a fifth of the
  ad, so the ad still works when it does.

Every item has to trace to something you actually looked at — a named ad, a
run date, a copy line. "Vibes" are not evidence.

## 5. Build it, and compare it

Build with the house. The ad is composed at the placement's own size, not
cropped to it — see the `meta-ads` skill for the placements and the safe
zones. Then:

```bash
node scripts/build-meta-ad.mjs --placement reels-9x16 --claim "…" --brand "…" \
  --primary-text "…" --headline "…" --description "…"
node scripts/preflight-ad.mjs --placement reels-9x16 --file studio/ads/render/ad.mp4
```

The preflight measures the file: the frame, the length, the streams, the safe
zone. Then **give it sound** — an ad with no audio is a slideshow:

```bash
node scripts/sound-ad.mjs --file studio/ads/build/ad.mp4 --out studio/ads/render/ad.mp4
```

The mix is measured, not assumed: it lands at -16 LUFS integrated and -1.5 dB
true peak, and the picture's video stream is copied untouched.

**Then compare.** The comparison method is replica-skill's `replica-diff`
(MIT, vendored under `vendor/replica-skill/`): a weighted feature matrix —
must 3, should 2, could 1, partial counting as half — scored out of 80, plus
a layout diff that ignores colour so a rebrand does not count against you.
A straight copy scores 100 and is worthless. **Aim past the original:**
shippable *and* better.

## 6. The gate decides

Nothing ships because it was clever. It ships because it passed:
contrast, type floor, occlusion, overlap, the motion budget, and — for a
finished film — a claim on frame zero. If the gate refuses it, the gate is
right and the ad is not finished.

```bash
node scripts/house-gate-probe.mjs <the composition directory>
```

## The order, and what each step is for

1. `fetch-ads.mjs` — see the market.
2. `score-ads.mjs` — find the slots that worked.
3. openmotion's recreate method — take the winner apart.
4. PROVEN-BETTER-NEW — decide what to keep, what to improve, what to try.
5. Build it at the placement's size, with sound, with the house tokens.
6. `preflight-ad.mjs` and the house gate — does it ship?
7. replica-diff's parity score — does it beat the original, or merely match it?
