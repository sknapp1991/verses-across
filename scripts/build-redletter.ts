/**
 * Red-letter words of Jesus. eBible's USFM marks them with \wj … \wj* for some versions; we turn those
 * into character ranges inside our own verse text (data/texts), so the reader can colour them.
 *
 *   npx tsx scripts/build-redletter.ts --extract [--only bsb]   → data/redletter/<version>.json (committed; needs
 *                                                     the USFM zips in data/raw (SOURCES), git-ignored)
 *   npx tsx scripts/build-redletter.ts             → public/redletter/<version>/<book>.json + index.json
 *                                                     (run by `npm run pack`)
 *
 * Matching ignores spaces, punctuation and brackets (our text comes from eBible's VPL files, which
 * can differ slightly from the USFM), comparing letters only.
 *
 * The Berean Standard Bible's words of Jesus come from its publisher's own USFM (bereanbible.com/bsb_usfm.zip, the
 * same 3rd printing as the bsb.txt our text is from; public domain, LICENSES.md). A \wj span left open at the end of
 * a verse carries on into the next verse(s) until it closes (never into a new chapter).
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data", "redletter");
const OUT = path.join(ROOT, "public", "redletter");
const TEXTS = path.join(ROOT, "data", "texts", "bible");

/** Site version ← a USFM zip (under data/raw) that marks the words of Jesus: eBible's, or the publisher's own. */
const SOURCES: Record<string, string> = {
  kjv: "strongs/probe/eng-kjv.zip",
  web: "strongs/probe/engwebp.zip",
  lsg1910: "strongs/probe/fraLSG.zip",
  bsb: "bsb-official/bsb_usfm.zip",
};
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;
const NT = new Set("mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(" "));

type Ranges = Record<string, Record<string, [number, number][]>>; // book → "ch:v" → [start, end)

const START = "\u0001";
const END = "\u0002";

/** One USFM verse → plain text with START/END around the words of Jesus. */
function plain(raw: string) {
  return raw
    .replace(/\\f\s.*?\\f\*/g, "")
    .replace(/\\x\s.*?\\x\*/g, "")
    .replace(/\\wj\*/g, END)
    .replace(/\\wj\s/g, START)
    .replace(/\|[^\\]*/g, "") // word attributes (strong="…")
    .replace(/\\\+?[a-z]+[0-9]*\*?\s?/g, "") // every other marker
    .replace(/\s+/g, " ")
    .trim();
}

const isLetter = (ch: string) => /[\p{L}\p{N}]/u.test(ch);

/** Letters of `t` (lowercased) and, for each, its offset in `t`. */
function letters(t: string) {
  let s = "";
  const at: number[] = [];
  for (let i = 0; i < t.length; i++)
    if (isLetter(t[i])) {
      s += t[i].toLowerCase();
      at.push(i);
    }
  return { s, at };
}

/**
 * Where a red range starts: at its first letter, or before the opening marks (“ ‘ « ( [ " ') the source puts inside
 * the span (BSB: \wj “Truly, truly ...\wj*), when our text has the same marks right before that letter. Never other
 * punctuation (a narration comma or dash), and never before `floor`.
 */
export function openingMarks(text: string, at: number, seg: string, floor: number) {
  // only opening marks, nearest the word first: never narration punctuation (a comma or dash before the quote)
  const lead = /[“‘«(\["'\s\u00a0\u202f]*$/.exec(/^[^\p{L}\p{N}]*/u.exec(seg)?.[0] ?? "")![0].replace(/[\s\u00a0\u202f]/g, "");
  let k = lead.length;
  let j = at;
  while (k > 0 && j > floor) {
    const ch = text[j - 1];
    if (ch === lead[k - 1]) {
      k--;
      j--;
    } else if (/[\s\u00a0\u202f]/.test(ch) && k === lead.length) j--; // « Je: a space between the mark and the word
    else break;
  }
  return k === 0 ? j : at;
}

/** The next place (in letters) where `want` begins and ends on word edges in `text`; else the next place at all; or -1.
 * (WEB Luke 20:9: the red "A" of "A man" must not land on the "a" inside "began".) */
function wordStart(text: string, L: { s: string; at: number[] }, want: string, from: number) {
  const first = L.s.indexOf(want, from);
  for (let i = first; i >= 0; i = L.s.indexOf(want, i + 1)) {
    const s = L.at[i];
    const e = L.at[i + want.length - 1] + 1;
    if (!isLetter(text.charAt(s - 1) || " ") && !isLetter(text.charAt(e) || " ")) return i;
  }
  return first;
}

async function extract() {
  await mkdir(DATA, { recursive: true });
  for (const [version, src] of Object.entries(SOURCES)) {
    if (only && !only.includes(version)) continue;
    const files = unzipSync(new Uint8Array(await readFile(path.join(ROOT, "data", "raw", src))));
    const out: Ranges = {};
    let found = 0;
    let missed = 0;
    for (const [name, bytes] of Object.entries(files)) {
      if (!name.endsWith(".usfm")) continue;
      const usfm = strFromU8(bytes);
      const code = /\\id\s+(\w+)/.exec(usfm)?.[1];
      if (!code) continue;
      const book = code.toLowerCase();
      if (!NT.has(book) || !usfm.includes("\\wj")) continue;
      let chapter = 0;
      let open = false; // a \wj span still open at the end of the last verse
      // Split into chapters and verses; a verse runs until the next \v or \c.
      for (const part of usfm.split(/(?=\\c\s|\\v\s)/)) {
        const c = /^\\c\s+(\d+)/.exec(part);
        if (c) {
          chapter = Number(c[1]);
          open = false; // a span never runs on into a new chapter
          continue;
        }
        const m = /^\\v\s+(\d+)\S*\s([\s\S]*)$/.exec(part);
        if (!m || !chapter || (!open && !part.includes("\\wj"))) continue;
        const v = m[1];
        // A red span can run on from the previous verse: this verse then starts inside it.
        const p = (open ? START : "") + plain(m[2]);
        const segs: string[] = [];
        let inside = false;
        let cur = "";
        for (const ch of p) {
          if (ch === START) {
            inside = true;
            cur = "";
          } else if (ch === END) {
            if (cur.trim()) segs.push(cur);
            inside = false;
          } else if (inside) cur += ch;
        }
        if (inside && cur.trim()) segs.push(cur); // span continues into the next verse
        open = inside;
        if (!segs.length) continue;
        let verse: { v: string; t: string } | undefined;
        try {
          const j = JSON.parse(await readFile(path.join(TEXTS, version, book, `${chapter}.json`), "utf8")) as { verses: { v: string; t: string }[] };
          verse = j.verses.find((x) => x.v === v);
        } catch {
          /* chapter not in our text */
        }
        if (!verse) {
          missed += segs.length;
          continue;
        }
        const L = letters(verse.t);
        const ranges: [number, number][] = [];
        let from = 0;
        for (const seg of segs) {
          const want = letters(seg).s;
          if (!want) continue;
          const i = wordStart(verse.t, L, want, from);
          if (i < 0) {
            missed++;
            continue;
          }
          from = i + want.length;
          let end = L.at[i + want.length - 1] + 1;
          // Take closing punctuation that belongs to the words (e.g. "heaven." / "me?").
          while (end < verse.t.length && /[.,;:!?'’"”)\]]/.test(verse.t[end])) end++;
          const start = openingMarks(verse.t, L.at[i], seg, ranges.length ? ranges[ranges.length - 1][1] : 0);
          ranges.push([start, end]);
          found++;
        }
        if (ranges.length) ((out[book] ??= {})[`${chapter}:${v}`] = ranges);
      }
    }
    await writeFile(path.join(DATA, `${version}.json`), JSON.stringify(out));
    console.log(`${version}: ${found} red passages${missed ? `, ${missed} not matched` : ""}`);
  }
}

async function pack() {
  await rm(OUT, { recursive: true, force: true });
  const index: Record<string, string[]> = {};
  for (const f of await readdir(DATA)) {
    if (!f.endsWith(".json")) continue;
    const version = f.slice(0, -5);
    const data = JSON.parse(await readFile(path.join(DATA, f), "utf8")) as Ranges;
    await mkdir(path.join(OUT, version), { recursive: true });
    for (const [book, ranges] of Object.entries(data)) await writeFile(path.join(OUT, version, `${book}.json`), JSON.stringify(ranges));
    index[version] = Object.keys(data);
  }
  await writeFile(path.join(OUT, "index.json"), JSON.stringify(index));
  console.log(`build-redletter: ${Object.keys(index).length} versions → public/redletter`);
}

const isMain = !!process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain)
  (process.argv.includes("--extract") ? extract() : pack()).catch((e) => {
    console.error(e);
    process.exit(1);
  });
