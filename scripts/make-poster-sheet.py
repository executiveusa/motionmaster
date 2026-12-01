#!/usr/bin/env python3
"""Contact sheet for the showcase posters, for a human eye check.

Every tile is a real poster file from disk. The sheet is a review aid: it is
written under .work/ and is never shipped.
"""
import glob
import os
import sys
from PIL import Image, ImageDraw

root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                    "studio", "compositions", "showcase")
ids = sorted(os.path.basename(os.path.dirname(p))
             for p in glob.glob(os.path.join(root, "*", "poster.jpg")))
cols = 4
tw, th = 440, 248
pad = 8
label = 18
rows = (len(ids) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (tw + pad) + pad,
                          rows * (th + label + pad) + pad), (24, 24, 24))
draw = ImageDraw.Draw(sheet)
for i, cid in enumerate(ids):
    im = Image.open(os.path.join(root, cid, "poster.jpg")).convert("RGB")
    im.thumbnail((tw, th))
    x = pad + (i % cols) * (tw + pad)
    y = pad + (i // cols) * (th + label + pad)
    sheet.paste(im, (x, y))
    draw.text((x + 2, y + th + 3), cid, fill=(220, 220, 220))
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   ".work", "poster-sheet.jpg")
sheet.save(out, quality=88)
print(out, sheet.size, len(ids))
