# Upstream

`openmotion` is imported from **https://github.com/nexu-io/openmotion**.
- Licence: Apache-2.0 (the code and the style skills)
- Author: OpenDesign / nexu-io
- Imported: 2026-11-28

**What it is.** A full-stack agentic video studio — the open-source
alternative to Claude Motion and CapCut. You give it a reference video or a
prompt; it breaks the film into shots, rebuilds them as editable HTML
compositions, and renders an MP4. It ships **Motion.md** (a Markdown format
for shot order, timing and transitions), nine production skills, a catalogue
of **104 style recipes**, a ChatGPT Marketplace plugin, a desktop studio and a
gateway.

**Why the house wants it.** Because it answers the two questions the house
could not answer alone:

- **"Make one like this."** `openmotion-recreate` reads a reference video and
  rebuilds it natively — text, charts, logos and UI as real layers, not a
  flattened MP4. That is the machinery for *taking a proven ad apart and
  rebuilding it better*, which is exactly the ad pipeline the house wants.
- **"What are all the styles?"** Its 104 style recipes are a taxonomy the
  house did not have. Each is a recipe with a palette, a type treatment and a
  beat structure — but **every one of them says "recipe / draft. No
  executable template or rendered comparison yet."** A recipe is not an
  example. The house renders its own.

**What was taken.** The nine production skills (`skills/`), the 104 style
recipes as text (`style-skills/`), the four template packages
(`template-library/`), and the Apache licence.

**What was left, and why.**

| left behind | why |
|---|---|
| `library/` — 111 MB of templates, brand kits and design systems | too heavy to carry; the brand kits carry their own separate licence (`OPENDESIGN-LICENSE.txt`), which is a second thing to keep straight |
| `studio/`, `web/`, `gateway/` — the desktop app, the web UI, the server | a second whole product. The house has its own studio, its own MCP server and its own gate; importing theirs would import their product, not their capability |
| `examples/` media | the *films* are useful as reference; the house makes its own examples, and copying a rendered film would put someone else's render in our collection |
| `docs/`, `deploy/`, `packages/` | not needed for the capability |

**The house's stance.** Vendor, measure, filter — the same rule the house
applies to every other repository it has taken. OpenMotion's compositions are
in the house's exact format (`data-composition-variables`, a GSAP timeline,
`data-width`/`data-height`), so they can be measured by the house's gate like
anything else. **A composition that came from somewhere else is not a house
scene until it has passed the gate.** The four template packages in
`template-library/` are candidates, not scenes.

The upstream licence file is included in this directory and applies to every
file here that came from upstream. Anything written for Motion Master itself
and shipped alongside it is licensed separately — see `../../LICENSE.md`.
