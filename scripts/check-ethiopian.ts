/**
 * Spot-check the two OCR imports of scripts/import-ethiopian.ts (the Ethiopic Didascalia and the Testament of Our Lord)
 * against the archive.org OCR text they came from (data/raw/ethiopian/, git-ignored).
 *
 *   npx tsx scripts/check-ethiopian.ts
 *
 * 1. Every text line of the scan's OCR that is not in the import: lines that look like footnotes are expected; lines that
 *    look like the translation are listed as possibly lost.
 * 2. Every verse is cut into pieces of 40 letters, each looked up in the OCR text: a piece not found means the import
 *    changed or joined something (a footnote left in, a bad join, a word the clean-up altered).
 * 3. Words left in the text that look like OCR slips or apparatus ("P adds", sigla, stray numbers, odd characters).
 * Comparisons use letters only (lower case), so punctuation, footnote numbers and line breaks don't count.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
// Letters only, with the letter pairs the OCR confuses (and the import corrects: "shecp" → "sheep") counted as one.
const letters = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/rn/g, "m")
    .replace(/[ceo]/g, "e")
    .replace(/[lit]/g, "i")
    .replace(/[ygp]/g, "g")
    .replace(/[unw]/g, "n")
    .replace(/[hb]/g, "h");

type Src = { name: string; raw: string; from: RegExp | string; to: string; dirs: string[] };
const SOURCES: Src[] = [
  {
    name: "Didascalia",
    raw: "data/raw/ethiopian/didascalia/cu31924096083336_djvu.txt",
    from: /\nTHE ETHIOPIC DIDASCALIA\s*\n+\s*CHAPTER I\.\s*\n/,
    to: "\nADDITIONAL NOTES",
    dirs: ["data/texts/didascalia/harden/didascalia"],
  },
  {
    name: "Testament of Our Lord",
    raw: "data/raw/ethiopian/testament-our-lord/cu31924029296170_djvu.txt",
    from: "THE: TESTAMENT, OR WORDS WHICH OUR",
    to: "998 of the Greeks",
    dirs: ["data/texts/testament-of-our-lord/cooper-maclean/tdom-1", "data/texts/testament-of-our-lord/cooper-maclean/tdom-2"],
  },
];

const FOOTNOTE = /\b(?:P|Pl|Po|AC|Eth|Lit|MSS?|Cf|LXX|Lagarde|Codex|Platt|Funk|Dillmann)\b|\b(?:adds|omits?|reads|inserts):|^\W{0,3}\d{1,3}\s|\b\d{1,3},\s?\d{1,3}\b|\b[ivxl]+\.\s?\d+|(?:^|\s)(?:[A-EMS]\.){1,2}:?\s/;

async function main() {
  for (const src of SOURCES) {
    const raw = await readFile(path.join(ROOT, src.raw), "utf8");
    const a = typeof src.from === "string" ? raw.indexOf(src.from) : raw.search(src.from);
    const b = raw.indexOf(src.to, a);
    const region = raw.slice(a, b + src.to.length);
    // The OCR with line-break hyphens joined, as one letters-only string.
    const rawLetters = letters(region.replace(/-\s*\n\s*/g, ""));

    const verses: { ref: string; t: string }[] = [];
    let outText = "";
    for (const dir of src.dirs) {
      const files = (await readdir(path.join(ROOT, dir))).filter((f) => f.endsWith(".json")).sort((x, y) => parseInt(x) - parseInt(y));
      for (const f of files) {
        const c = JSON.parse(await readFile(path.join(ROOT, dir, f), "utf8"));
        outText += ` ${c.title ?? ""} ${c.note ?? ""}`;
        for (const v of c.verses) {
          verses.push({ ref: `${path.basename(dir)} ${c.chapter}:${v.v}`, t: v.t });
          outText += ` ${v.t}`;
        }
      }
    }
    const outLetters = letters(outText);

    // 1. OCR lines not in the import.
    const lost: string[] = [];
    let notes = 0;
    let shortLines = 0;
    for (const line of region.split("\n")) {
      const l = line.trim();
      const key = letters(l.replace(/-$/, ""));
      if (key.length < 25) {
        shortLines++;
        continue;
      }
      // Lines are compared without their first and last word (a hyphen join or a marker can change those).
      const inner = letters(l.split(/\s+/).slice(1, -1).join(" "));
      if (inner.length < 15 || outLetters.includes(inner)) continue;
      if (FOOTNOTE.test(l) || /DIDASCALIA|TESTAMENT OF OUR LORD|^[A-Z\s.,'’]+$/.test(l)) {
        notes++;
        continue;
      }
      lost.push(l);
    }

    // 2. Verse pieces not in the OCR.
    let pieces = 0;
    let missed = 0;
    const changed: string[] = [];
    for (const v of verses) {
      const L = letters(v.t);
      for (let i = 0; i + 40 <= L.length; i += 40) {
        pieces++;
        if (!rawLetters.includes(L.slice(i, i + 40))) {
          missed++;
          if (changed.length < 40) changed.push(`${v.ref}: …${L.slice(i, i + 40)}…`);
        }
      }
    }

    // 3. Leftovers.
    const odd: string[] = [];
    for (const v of verses) {
      for (const m of v.t.matchAll(/\bP (?:adds|omits|reads)\b|\b(?:adds|omits):|\bLit\.|\bAC\b|\bEth\.|(?<![\w,])\d{1,3}(?![\w,])|[^\x20-\x7E‘’“”—–æœéèêëïîôûüçàâ]/g))
        odd.push(`${v.ref}: …${v.t.slice(Math.max(0, m.index! - 30), m.index! + 30)}…`);
    }

    console.log(`\n== ${src.name}: ${verses.length} verses`);
    console.log(`OCR lines not in the import: ${notes} footnote-like (expected), ${lost.length} text-like (check):`);
    for (const l of lost.slice(0, process.argv.includes("--all") ? Infinity : 60)) console.log(`  ${l}`);
    console.log(`Verse pieces found in the OCR: ${pieces - missed} of ${pieces} (${((100 * (pieces - missed)) / pieces).toFixed(1)}%). Not found (first 40):`);
    for (const c of changed) console.log(`  ${c}`);
    console.log(`Leftovers to look at: ${odd.length}`);
    for (const o of odd.slice(0, 60)) console.log(`  ${o}`);
    void shortLines;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
