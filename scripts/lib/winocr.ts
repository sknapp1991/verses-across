/**
 * A second OCR of a scan: its pages rendered to images (PyMuPDF, 300 dpi, grey; python -I, the PDF is downloaded
 * data) and read by Windows' own OCR engine (scripts/winocr-lines.ps1). Lines come back in PDF points, like
 * scripts/lib/pdf-lines.ts, so the two readings can be laid side by side. Images and results are kept in the temp
 * folder (the first run takes a few minutes).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Line } from "./pdf-lines";
import { ROOT } from "./world";

const DPI = 300;

/** The given 0-based PDF pages → each page's Windows-OCR lines (in points), in page order. */
export function winOcrPages(pdf: string, pages: number[]): Map<number, Line[]> {
  const name = path.basename(pdf, ".pdf");
  const dir = path.join(os.tmpdir(), `winocr-${name}`);
  mkdirSync(dir, { recursive: true });
  const out = new Map<number, Line[]>();
  const todo: number[] = [];
  const jsonOf = (p: number) => path.join(dir, `p${p}.json`);
  const pngOf = (p: number) => path.join(dir, `p${p}.png`);
  for (const p of pages) {
    const j = jsonOf(p);
    if (existsSync(j) && statSync(j).mtimeMs > statSync(pdf).mtimeMs) out.set(p, JSON.parse(readFileSync(j, "utf8")) as Line[]);
    else todo.push(p);
  }
  for (let i = 0; i < todo.length; i += 40) {
    const batch = todo.slice(i, i + 40);
    const need = batch.filter((p) => !existsSync(pngOf(p)));
    if (need.length) {
      const py = [
        "import fitz, sys",
        "d = fitz.open(sys.argv[1])",
        "for a in sys.argv[3:]:",
        "    d[int(a)].get_pixmap(dpi=int(sys.argv[2]), colorspace=fitz.csGRAY).save(a + '.png')",
      ].join("\n");
      // run in the image folder so "<page>.png" lands there; then name them p<page>.png
      execFileSync("python", ["-I", "-W", "ignore", "-c", py, pdf, String(DPI), ...need.map(String)], { cwd: dir });
      for (const p of need) writeFileSync(pngOf(p), readFileSync(path.join(dir, `${p}.png`)));
    }
    const list = path.join(dir, "list.txt");
    writeFileSync(list, batch.map(pngOf).join("\n"), "utf8");
    const raw = execFileSync(
      "powershell",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(ROOT, "scripts", "winocr-lines.ps1"), "-List", list],
      { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
    ).replace(/^﻿/, "");
    const res = JSON.parse(raw) as { img: string; lines: [number, number, number, number, string][] }[];
    const arr = Array.isArray(res) ? res : [res];
    batch.forEach((p, k) => {
      const k2 = 72 / DPI;
      const ls = (arr[k]?.lines ?? []).map(([x0, y0, x1, y1, t]) => ({ x0: x0 * k2, y0: y0 * k2, x1: x1 * k2, y1: y1 * k2, t }));
      writeFileSync(jsonOf(p), JSON.stringify(ls));
      out.set(p, ls);
    });
    process.stderr.write(`winocr: ${Math.min(i + 40, todo.length)}/${todo.length} pages\r`);
  }
  return out;
}
