/**
 * Quran word by word (docs/quran-word-by-word-plan.md): data/quran-words/<sss>.json (our glosses) → the files the
 * Interlinear panel reads, public/quran-words/<surah>.json, one per surah:
 *   { "credit": "Arabic: Tanzil … CC BY 3.0 … verbatim. English: AI glosses …", "verses": { "<verse>": [[arabic, transliteration, gloss, note?], …] } }
 * plus public/quran-words/index.json: { surahs, by, written, source, license } (the Tanzil credit and its licence).
 * It stops (exit 1) unless every verse's words are exactly Tanzil's words in order (joined with spaces they must
 * give the Tanzil verse back), every verse of the surah is there, and no gloss is empty. A word typed with its marks
 * in another order (shadda then fatha, or fatha then shadda: the same in Unicode normal form NFC) counts as the same
 * word; --sync writes Tanzil's exact characters back into data/quran-words/ so the sources match it byte for byte.
 *   npx tsx scripts/quran-words/build.mts [--sync]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { QURAN_WORDS_BY, QURAN_WORDS_CREDIT, TANZIL, TANZIL_LICENSE } from "../../src/lib/quran-words";
import { GLOSS_DIR, glossSurahs, loadGlosses, loadTanzil, ROOT, serialize, translit, words } from "./lib.mjs";

const sync = process.argv.includes("--sync");
const same = (a: string, b: string) => a.normalize("NFC") === b.normalize("NFC");

const OUT = path.join(ROOT, "public", "quran-words");
mkdirSync(OUT, { recursive: true });
const errors: string[] = [];
const surahs = glossSurahs();
let total = 0;
const synced = new Set<number>();
const unsynced = new Set<number>();
let by = "";
let written = "";
for (const s of surahs) {
  const g = loadGlosses(s);
  by = g.by;
  written = written > g.written ? written : g.written;
  const tanzil = loadTanzil(s);
  const file: Record<string, ([string, string, string] | [string, string, string, string])[]> = {};
  for (const v of Object.keys(tanzil)) {
    const want = words(tanzil[v]);
    const got = g.verses[v];
    if (!got) {
      errors.push(`${s}:${v} has no glosses`);
      continue;
    }
    if (got.length !== want.length || got.some((w, i) => !same(w[0], want[i]))) {
      const at = got.findIndex((w, i) => !same(w[0], want[i]));
      errors.push(`${s}:${v} words differ from Tanzil at word ${at + 1}: "${got[at]?.[0] ?? "(none)"}" vs "${want[at] ?? "(none)"}" (${got.length} vs ${want.length} words)`);
      continue;
    }
    let fixed = 0;
    got.forEach((w, i) => {
      if (w[0] !== want[i]) {
        w[0] = want[i]; // Tanzil's exact characters
        fixed++;
      }
    });
    if (fixed) (sync ? synced : unsynced).add(s);
    if (got.map((w) => w[0]).join(" ") !== tanzil[v]) errors.push(`${s}:${v} doesn't join back to the Tanzil verse`);
    file[v] = got.map((w) => {
      if (!w[1].trim()) errors.push(`${s}:${v} "${w[0]}" has an empty gloss`);
      const row: [string, string, string] = [w[0], translit(w[0]), w[1]];
      return w[2] ? [...row, w[2]] : row;
    });
    total += got.length;
  }
  for (const v of Object.keys(g.verses)) if (!(v in tanzil)) errors.push(`${s}:${v} isn't a verse of surah ${s}`);
  writeFileSync(path.join(OUT, `${s}.json`), JSON.stringify({ credit: QURAN_WORDS_CREDIT, verses: file }));
  if (sync && synced.has(s)) writeFileSync(path.join(GLOSS_DIR, `${String(s).padStart(3, "0")}.json`), serialize(g));
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
if (by !== QURAN_WORDS_BY) console.log(`note: the sources' by-line differs from QURAN_WORDS_BY ("${by}"); the built files use QURAN_WORDS_BY`);
writeFileSync(
  path.join(OUT, "index.json"),
  JSON.stringify({
    surahs,
    by: QURAN_WORDS_BY,
    written,
    source: { name: TANZIL.name, url: TANZIL.url },
    license: { name: TANZIL_LICENSE.name, url: TANZIL_LICENSE.url, note: TANZIL_LICENSE.note },
    credit: QURAN_WORDS_CREDIT,
  }),
);
console.log(`quran-words: ${surahs.length} surahs, ${total} words → public/quran-words/`);
if (synced.size) console.log(`synced to Tanzil's exact characters: surah ${[...synced].join(", ")}`);
if (unsynced.size) console.log(`note: surah ${[...unsynced].join(", ")} typed some marks in another order (same in NFC); --sync fixes the sources`);
