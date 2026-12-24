"""Step 3: find the print's footnote rule on each rendered page; writes the importer's .cuts file.

    python -I scripts/ramcharitmanas/footnote-rules.py BOOK FROM TO [--out FILE]

Writes scripts/data/ramcharitmanas/<BOOK>.cuts: "pdf page<TAB>y of the rule (9999: none)". The rule is thin, often
faint and a little askew, so rows are summed along a range of slopes. Check a few pages with and without a rule
against the images. Needs numpy and Pillow.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]

ap = argparse.ArgumentParser()
ap.add_argument("book")
ap.add_argument("first", type=int)
ap.add_argument("last", type=int)
ap.add_argument("--out", type=Path)
a = ap.parse_args()
out = a.out or ROOT / "scripts" / "data" / "ramcharitmanas" / f"{a.book}.cuts"


def rule(page):
    img = np.array(Image.open(ROOT / "data" / "raw" / "ramcharitmanas" / "img" / f"p{page:03d}.png")).astype(np.int16)
    height, width = img.shape
    # darker than the paper a few pixels above and below
    d = (img[:-12] - img[6:-6] > 14) & (img[12:] - img[6:-6] > 14)
    d = d | np.roll(d, 1, 0) | np.roll(d, -1, 0)
    best = np.zeros(d.shape[0])
    x = np.arange(width)
    for s in np.arange(-0.03, 0.0301, 0.002):
        shift = np.round(s * (x - width // 2)).astype(int)
        rows = (np.arange(d.shape[0])[:, None] + shift[None, :]) % d.shape[0]
        best = np.maximum(best, d[rows, x[None, :]].sum(axis=1))
    groups = []
    for y in np.where(best > width * 0.55)[0]:
        y = int(y) + 6
        if y < 250 or y > height - 60:
            continue
        if not groups or y - groups[-1][-1] > 20:
            groups.append([y])
        else:
            groups[-1].append(y)
    if len(groups) > 1:
        print(f"page {page}: {len(groups)} rules found, the first taken: check the image")
    return int(np.mean(groups[0])) if groups else 9999


lines = ["# pdf page<TAB>y of the footnote rule (9999: none); 300 dpi renders of rmyanaoftuls00tulauoft (PDF page counted from 0)"]
lines += [f"{p}\t{rule(p)}" for p in range(a.first, a.last + 1)]
out.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
print(f"{a.last - a.first + 1} pages in {out}")
