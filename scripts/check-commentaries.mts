/**
 * Check for scripts/import-commentaries.mts (data/commentary/<id>/<book>.json):
 *   - per commentary: books, chapters, notes, size, the share of KJV verses a note covers, empty or odd verse ranges,
 *     notes that are very short or still hold markup;
 *   - a source spot-check: every word of a random sample of notes must appear, in order, in the module's own text
 *     (8-word windows over the decompressed module, letters and digits only).
 *
 *   npx tsx scripts/check-commentaries.mts [notes sampled per commentary, default 400]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { MODULES, openTestament, type Book } from "./import-commentaries.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "data", "commentary");
const norm = (s: string) =>
  s
    .replace(/<note\b[\s\S]*?<\/note>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&\w+;|&#\d+;/g, " ")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

async function main() {
  const sample = Number(process.argv[2] ?? 400);
  let failed = false;
  for (const id of Object.keys(MODULES)) {
    // The module's whole text, normalised, as one string.
    let raw = " ";
    for (const t of ["ot", "nt"] as const) {
      if (!MODULES[id][t]) continue;
      const T = await openTestament(id, t);
      const seen = new Set<string>();
      for (let i = 0; i < T.count; i++) {
        const e = T.entry(i);
        if (e.raw && !seen.has(e.key)) {
          seen.add(e.key);
          raw += norm(e.raw) + " ";
        }
      }
    }
    const files = (await readdir(path.join(DIR, id))).filter((f) => f.endsWith(".json"));
    let chapters = 0, notes = 0, bytes = 0, covered = 0, verses = 0, short = 0, markup = 0, badRange = 0;
    const all: { ref: string; text: string }[] = [];
    for (const f of files) {
      const txt = await readFile(path.join(DIR, id, f), "utf8");
      bytes += txt.length;
      const book = JSON.parse(txt) as Book;
      const bid = f.replace(/\.json$/, "");
      if (book.intro) all.push({ ref: `${bid} intro`, text: book.intro });
      for (const [c, list] of Object.entries(book.chapters)) {
        chapters++;
        const kjv = JSON.parse(await readFile(path.join(ROOT, "data", "texts", "bible", "kjv", bid, `${c}.json`), "utf8")) as { verses: unknown[] };
        const n = kjv.verses.length;
        const cov = new Set<number>();
        for (const note of list) {
          notes++;
          if (/<[a-z][^>]*>/i.test(note.text)) markup++;
          if (note.verses && note.text.length < 25) short++;
          if (note.verses) {
            const parts = note.verses.split(",");
            for (const p of parts) {
              const [a, b] = p.split("-").map(Number);
              if (!(a >= 1 && a <= n && (b === undefined || (b >= a && b <= n)))) badRange++;
              else for (let v = a; v <= (b ?? a); v++) cov.add(v);
            }
          }
          all.push({ ref: `${bid} ${c}:${note.verses || "overview"}`, text: note.text });
        }
        covered += cov.size;
        verses += n;
      }
    }
    // Spot-check a sample of notes against the module text.
    let found = 0, windows = 0;
    const worst: { ref: string; share: number; miss: string }[] = [];
    for (let k = 0; k < sample; k++) {
      const x = all[Math.floor(Math.random() * all.length)];
      const w = norm(x.text).split(" ").filter(Boolean);
      let f = 0, m = 0, miss = "";
      for (let i = 0; i + 8 <= w.length || (i === 0 && w.length); i += 8) {
        const win = ` ${w.slice(i, i + 8).join(" ")} `;
        m++;
        if (raw.includes(win)) f++;
        else if (!miss) miss = win.trim();
      }
      found += f;
      windows += m;
      if (f < m) worst.push({ ref: x.ref, share: f / m, miss });
    }
    worst.sort((a, b) => a.share - b.share);
    const share = (100 * found) / (windows || 1);
    console.log(
      `\n${id}: ${files.length} books, ${chapters} chapters, ${notes} notes, ${(bytes / 1e6).toFixed(1)} MB; ` +
        `${((100 * covered) / verses).toFixed(1)}% of KJV verses have a note; ${badRange} bad ranges, ${short} very short notes, ${markup} with markup left; ` +
        `source check: ${share.toFixed(2)}% of 8-word windows found (${sample} notes)`,
    );
    for (const w of worst.slice(0, 5)) console.log(`  ${w.ref} ${(100 * w.share).toFixed(0)}%  first miss: "${w.miss}"`);
    for (let k = 0; k < 2; k++) {
      const x = all[Math.floor(Math.random() * all.length)];
      console.log(`  sample ${x.ref}: ${x.text.slice(0, 160).replace(/\n/g, " / ")}…`);
    }
    if (badRange || markup || share < 99) failed = true;
  }
  if (failed) process.exitCode = 1;
}

await main();
