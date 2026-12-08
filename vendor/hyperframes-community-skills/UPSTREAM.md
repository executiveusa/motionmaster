# Upstream

`hyperframes-community-skills` is imported from **https://github.com/heygen-com/hyperframes-community-skills**.
- Licence: Apache-2.0
- Author: HeyGen / HyperFrames community contributors
- Upstream commit: `ba7a0bb6d3567d124c51f6074625043bfe0b32eb` (2026-09-24, "Add day-in-my-life community skill (#13)")
- Imported: 2026-12-06

**What it is.** A community-maintained collection of self-contained, specialized workflow skills for [HyperFrames](https://github.com/heygen-com/hyperframes) (the Apache-2.0 HTML/GSAP-to-video renderer). Each directory under `skills/` is independent and ships its own `SKILL.md`, readable helper scripts, references, and lightweight assets.

**What was taken and integrated.** All 8 skills were vendored into `vendor/hyperframes-community-skills/skills/` and integrated (zero name collisions) into `plugins/motion-master/skills/`:

| Skill | Workflow |
| --- | --- |
| `camera-3d-captions` | 3D camera captions around a talking head (depth planes, alpha matte occlusion behind speaker, focus racks, 15 fps posterize + motion blur) |
| `day-in-my-life` | Hand-drawn two-tone `p5.brush` ink film of an agent's day with its user, scored for strings |
| `duo` | Dual-screen foldable phone plate composite for side-by-side app/feed comparison and meme videos |
| `p5-paint-animation` | Deterministic `p5.js` / `p5.brush` handwriting, paint-on photo, and living-painting video animations |
| `prod-by-claude` | 1080x1080 Strudel live-coding music video synced to note events with theme switches and ASCII drops |
| `session-story` | Watercolour `p5.brush` animated film of an agent session with custom orchestral score |
| `vox-explainer` | 60-90s collage-style Vox plain-sight explainer with numeric quality gates |
| `x-posting-license` | 10.3s animated X (Twitter) "POSTING LICENSE" 3D card flip video template |

**What was left behind.** Repository governance files (`.github/`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`) and `.git/`.

**Licence & attribution.** The upstream Apache-2.0 `LICENSE` file is included in this directory and applies to every upstream file vendored here and copied into `plugins/motion-master/skills/`. Anything written for Motion Master itself and shipped alongside it is licensed separately — see `../../plugins/motion-master/LICENSE.md`.
