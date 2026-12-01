#!/usr/bin/env python3
"""Sample frames from a film and tile them, so a poster can be chosen by eye.

Usage: python3 scripts/film-frames.py <composition-id> [count]
"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw

root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                    "studio", "compositions", "showcase")
cid = sys.argv[1]
count = int(sys.argv[2]) if len(sys.argv) > 2 else 8
film = os.path.join(root, cid, "film.mp4")
dur = float(subprocess.check_output(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration",
     "-of", "csv=p=0", film]).decode().strip())

work = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                     ".work", "frames")
os.makedirs(work, exist_ok=True)
tiles = []
for i in range(count):
    t = round(dur * (i + 0.5) / count, 2)
    out = os.path.join(work, f"{cid}-{t:.2f}.jpg")
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", str(t),
                        "-i", film, "-frames:v", "1", "-q:v", "3", out], check=True)
    tiles.append((t, out))

cols = 4
tw, th = 440, 248
pad, label = 8, 18
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (tw + pad) + pad,
                          rows * (th + label + pad) + pad), (24, 24, 24))
draw = ImageDraw.Draw(sheet)
for i, (t, p) in enumerate(tiles):
    im = Image.open(p).convert("RGB")
    im.thumbnail((tw, th))
    x = pad + (i % cols) * (tw + pad)
    y = pad + (i // cols) * (th + label + pad)
    sheet.paste(im, (x, y))
    draw.text((x + 2, y + th + 3), f"{t:.2f}s", fill=(220, 220, 220))
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   ".work", f"frames-{cid}.jpg")
sheet.save(out, quality=88)
print(out, f"dur={dur}")
