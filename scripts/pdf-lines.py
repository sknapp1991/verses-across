"""
The OCR text layer of an archive.org scan PDF, line by line with its place on the page, as JSON on stdout:
[[ [x0, y0, x1, y1, "text", block], ... ], ...]  (one list per PDF page; coordinates in points, rounded;
block = the OCR's text block on that page, 0, 1, 2 ...).

Used by scripts/import-pindar.ts and scripts/import-fasti.ts: the djvu.txt has the same OCR but no page breaks or
line heights, and the line height is what tells a footnote (small type) from the text. The PDF is downloaded data,
so run with `python -I`.

    python -I -W ignore scripts/pdf-lines.py <file.pdf> [first_page last_page]
"""
import json
import sys

import fitz  # PyMuPDF


def main():
    doc = fitz.open(sys.argv[1])
    first = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    last = int(sys.argv[3]) if len(sys.argv) > 3 else len(doc) - 1
    out = []
    for i in range(first, last + 1):
        lines = []
        for k, b in enumerate(doc[i].get_text("dict")["blocks"]):
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"])
                t = " ".join(t.split())
                if t:
                    x0, y0, x1, y1 = l["bbox"]
                    lines.append([round(x0, 1), round(y0, 1), round(x1, 1), round(y1, 1), t, k])
        out.append(lines)
    sys.stdout.reconfigure(encoding="utf-8")
    json.dump(out, sys.stdout, ensure_ascii=False)


main()
