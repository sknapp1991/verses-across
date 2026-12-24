"""Step 1: render PDF pages of the 1914 scan to 300 dpi grey PNGs.

    python -I scripts/ramcharitmanas/render.py FROM TO [--out DIR]

FROM and TO are PDF page numbers counted from 0, both included. The PDF is archive.org's
rmyanaoftuls00tulauoft.pdf, saved as data/raw/ramcharitmanas/scans/growse1914.pdf. Needs PyMuPDF.
(-I because the PDF is downloaded data.)
"""
import argparse
from pathlib import Path

import pymupdf

RAW = Path(__file__).resolve().parents[2] / "data" / "raw" / "ramcharitmanas"

ap = argparse.ArgumentParser()
ap.add_argument("first", type=int)
ap.add_argument("last", type=int)
ap.add_argument("--out", type=Path, default=RAW / "img")
a = ap.parse_args()
a.out.mkdir(parents=True, exist_ok=True)
doc = pymupdf.open(RAW / "scans" / "growse1914.pdf")
for i in range(a.first, a.last + 1):
    doc[i].get_pixmap(dpi=300, colorspace=pymupdf.csGRAY).save(a.out / f"p{i:03d}.png")
print(f"{a.last - a.first + 1} pages in {a.out}")
