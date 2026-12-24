/**
 * The Tipitaka's note-only chapters: SuttaCentral numbers some suttas as ranges (AN 4.304–783 is one text), and the
 * importer (scripts/import-tipitaka.ts) writes the other numbers of a range as empty chapters with a note ("Part of
 * AN 4.304–783: see chapter 304"), so /read/tipitaka/an4/334 still opens. 7,900+ such pages were in the sitemap as
 * near-identical thin pages (SEO test Dec 23, E1). This lists them with the chapter that holds their text, so the
 * sitemap leaves them out and their pages say noindex with a canonical to it (src/lib/stub-chapters.ts).
 *
 * A chapter counts only when every version of it (English and Pali) is empty and carries the "see chapter N" note.
 *
 *   npx tsx scripts/build-tipitaka-stubs.mts        → data/tipitaka-stubs.json { "<book>": [[from, to, target], ...] } (committed)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "data", "texts", "tipitaka");
const versions = readdirSync(DIR).filter((v) => !v.startsWith("."));
const SEE = /see chapter (\d+)\.?$/;

type Ch = { verses?: unknown[]; note?: string };
const read = (f: string): Ch | null => (existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Ch) : null);

const out: Record<string, [number, number, number][]> = {};
let stubs = 0;
let checked = 0;
const books = new Set(versions.flatMap((v) => readdirSync(path.join(DIR, v))));
for (const book of [...books].sort()) {
  const nums = new Set<number>();
  for (const v of versions) {
    const d = path.join(DIR, v, book);
    if (existsSync(d)) for (const f of readdirSync(d)) if (/^\d+\.json$/.test(f)) nums.add(Number(f.slice(0, -5)));
  }
  const ranges: [number, number, number][] = [];
  for (const n of [...nums].sort((a, b) => a - b)) {
    checked++;
    let target: number | null = null;
    let all = true;
    for (const v of versions) {
      const ch = read(path.join(DIR, v, book, `${n}.json`));
      if (!ch) continue;
      const m = SEE.exec(ch.note ?? "");
      if ((ch.verses?.length ?? 0) > 0 || !m || (target !== null && Number(m[1]) !== target)) {
        all = false;
        break;
      }
      target = Number(m[1]);
    }
    if (!all || target === null || target === n) continue;
    stubs++;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === n - 1 && last[2] === target) last[1] = n;
    else ranges.push([n, n, target]);
  }
  if (ranges.length) out[book] = ranges;
}
writeFileSync(path.join(ROOT, "data", "tipitaka-stubs.json"), `${JSON.stringify(out)}\n`);
console.log(`${stubs} note-only chapters of ${checked} (${versions.join(", ")}) in ${Object.keys(out).length} books → data/tipitaka-stubs.json`);
