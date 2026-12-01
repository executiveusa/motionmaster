# Upstream

`replica-diff` is imported from **https://github.com/Jakeschincariol/replica-skill**.
- Licence: MIT
- Author: Jake Schincariol
- Imported: 2026-11-28

**What it is.** Two offline tools and the method around them:

- `parity.py` — a weighted feature-matrix score. Must-haves count 3,
  shoulds 2, coulds 1; a partial counts half; a `skip` and a row the
  original does not have are left out of the score, so the number only ever
  measures parity. It prints the score, the must-haves done of total, the
  weakest areas first, and the missing list in build order.
- `imgdiff.py` — a layout diff between two screenshots at the same viewport.
  Both become edge maps, cut into a grid, and only cells with something in
  them are scored. It deliberately ignores colour, so a rebrand does not
  count against you.

**Why the house wants it.** Because "make a better version of this" needs a
way to say *better* rather than *different*. The house already has a taste
gate; this is the other half — a way to compare the new thing against the
thing it is meant to beat, honestly, with the parts of the score visible.

**How the house uses it.** On ads: score the house's remake against the
original's mechanic matrix and against a frame of each, so the question is
answered with a number instead of an opinion. A straight copy scores 100 and
is worthless; the goal is past the original.

The upstream licence file is included and applies to every file here that
came from upstream.
