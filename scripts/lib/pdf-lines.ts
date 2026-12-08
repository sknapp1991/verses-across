/**
 * Lines of an archive.org scan's OCR, read from the PDF's text layer by scripts/pdf-lines.py (PyMuPDF), for the
 * importers that need to know where on the page a line sits (scripts/import-pindar.ts, scripts/import-fasti.ts):
 * small type (footnotes) vs text, indents (paragraphs), running heads and page numbers.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT } from "./world";

export type Line = { x0: number; y0: number; x1: number; y1: number; t: string };

/** Pages first..last (0-based PDF pages) → each page's raw OCR lines. Kept in the temp folder (about a minute to read). */
export function pdfPages(pdf: string, first: number, last: number): Line[][] {
  const cache = path.join(os.tmpdir(), `pdf-lines-${path.basename(pdf, ".pdf")}-${first}-${last}.json`);
  const fresh = existsSync(cache) && statSync(cache).mtimeMs > statSync(pdf).mtimeMs && statSync(cache).mtimeMs > statSync(path.join(ROOT, "scripts", "pdf-lines.py")).mtimeMs;
  const out = fresh ? readFileSync(cache, "utf8") : execFileSync("python", ["-I", "-W", "ignore", path.join(ROOT, "scripts", "pdf-lines.py"), pdf, String(first), String(last)], {
    maxBuffer: 512 * 1024 * 1024,
    encoding: "utf8",
  });
  if (!fresh) writeFileSync(cache, out);
  const pages = JSON.parse(out) as [number, number, number, number, string, number][][];
  return pages.map((p) => p.map(([x0, y0, x1, y1, t]) => ({ x0, y0, x1, y1, t })));
}

/**
 * A page's lines top to bottom; pieces the OCR split at a wide gap on the same printed line ("astray." | "But the
 * Grace …") joined again, left to right.
 */
export function pageLines(raw: Line[]): Line[] {
  const ls = [...raw].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const out: Line[] = [];
  for (const l of ls) {
    const o = out.find((x) => Math.abs(x.y0 - l.y0) < 3.5 && (l.x0 >= x.x1 - 2 || l.x1 <= x.x0 + 2));
    if (!o) {
      out.push({ ...l });
      continue;
    }
    o.t = l.x0 >= o.x1 - 2 ? `${o.t} ${l.t}` : `${l.t} ${o.t}`;
    o.x0 = Math.min(o.x0, l.x0);
    o.x1 = Math.max(o.x1, l.x1);
    o.y1 = Math.max(o.y1, l.y1);
  }
  return out.sort((a, b) => a.y0 - b.y0);
}

/** The most common value (rounded) of xs: a page's left margin, right edge … */
export function mode(xs: number[]): number {
  const n = new Map<number, number>();
  for (const x of xs) n.set(Math.round(x), (n.get(Math.round(x)) ?? 0) + 1);
  let best = 0;
  let at = 0;
  for (const [x, c] of n) if (c > best || (c === best && x < at)) [best, at] = [c, x];
  return at;
}

/**
 * Joins a paragraph's lines. A line-end hyphen before a lower-case letter is the printer's ("con-|secrated") and
 * goes, unless the word is printed with its hyphen elsewhere in the book and never without it ("horse-|man" stays
 * "horseman" only if "horseman" is the book's own spelling): `vocab` = every word of the book with its count.
 */
export function joinLines(lines: string[], vocab: Map<string, number>, kept?: string[]): string {
  let s = "";
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) continue;
    if (!s) {
      s = l;
      continue;
    }
    const m = /([A-Za-z]+)-$/.exec(s);
    const n = /^([a-z]+)/.exec(l);
    if (m && n && !/--$/.test(s)) {
      const whole = (m[1] + n[1]).toLowerCase();
      const hyph = `${m[1]}-${n[1]}`.toLowerCase();
      if ((vocab.get(hyph) ?? 0) > 0 && !(vocab.get(whole) ?? 0)) {
        s += l;
        kept?.push(`${m[1]}-${n[1]}`);
      } else s = s.slice(0, -1) + l;
    } else s += ` ${l}`;
  }
  return s;
}

/** Word counts over lines, counting only words inside a line (a word split by a line-end hyphen is not counted). */
export function vocabulary(lines: string[]): Map<string, number> {
  const v = new Map<string, number>();
  for (const l of lines) {
    const ws = l.trim().split(/\s+/);
    ws.forEach((w, i) => {
      if (i === ws.length - 1 && /-$/.test(w)) return;
      const k = w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "").toLowerCase();
      if (k) v.set(k, (v.get(k) ?? 0) + 1);
    });
  }
  return v;
}
