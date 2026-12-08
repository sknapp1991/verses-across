/**
 * Manilius, Astronomica, in Thomas Creech's English verse: "The Five Books of M. Manilius, containing a system of the
 * ancient astronomy and astrology, together with the philosophy of the Stoicks" (London: Jacob Tonson, 1697; public
 * domain), for the Verses Across Greek & Roman shelf (Manilius collection), a source for SkiesAcross.
 *
 * Source: the archive.org scan of an Early English Books copy (bim_early-english-books-1641-1700_the-five-books-of-m-
 * man_manilius-marcus_1697), in data/raw/manilius-creech/ (git-ignored): page images (PDF) and OCR text (_djvu.txt).
 * The OCR of this 1697 printing is too rough to clean by rule: most lines have wrong letters ("Heaver's", "Inſtry&t"),
 * long s read as f, margin notes and the facing page's edge run into the verse, and turnovers (the end of a long line
 * set on the line above, "(show") stand on lines of their own. So the verse was typed page by page from the page
 * images at 200–320 dpi, with the OCR as a draft, into scripts/manilius/book-N.txt (one "@pdf <page> printed <page>"
 * block per PDF page). This script reads those files, checks them, and writes the chapters. `--check` also lines every
 * typed verse line up with the OCR and lists the lines the OCR does not have and the words where the OCR reads another
 * real word, for a second look at the page image.
 *
 * Kept as printed: spelling, capitals, punctuation, apostrophes ("stretcht", "awfull", "ne'er"), misprints. Normalized:
 * long s (ſ) is printed as s, and the V-shaped italic capital U ("Vlysses", "Vrn") as U. Also: italics and small capitals are plain text, the 1697 spaces before ; : ? ! are
 * dropped, ligatures (ct, st) are plain letters (æ kept), a turnover is joined back onto its line, and a word broken
 * at a line end is whole.
 * Square brackets: letters lost in the binding gutter of this scan and supplied from the sense ("[I]ntombs",
 * "['T]is"; 8 places, Book III, printed pp. 97 and 111); other cut first or last letters whose remains were clear are
 * typed without brackets (each page's @doubt lines say where). Book V, printed p. 82: the print's row of asterisks
 * marking a gap in Manilius's text is not reproduced (the verse paragraph simply ends there).
 * Left out: the dedication and "An Account of Manilius" (Creech's preface), the prose argument at the head of each book,
 * the marginal notes (side-notes naming the topic), Creech's notes after each book and their reference marks in the
 * verse, the index and errata, running heads, page numbers, catchwords, signatures. The errata are not applied.
 *
 * Chapter = one of Manilius's five books (title as printed, "The First Book."); verse = a verse paragraph (a paragraph
 * starts where the print indents a line; "¶" marks those in the typed files), its lines kept with "\n". A paragraph
 * that runs over a page is one verse.
 *
 *   npx tsx scripts/import-manilius.ts [--check]
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "astronomica";
export const BOOK = "astronomica";
export const VERSION = "creech-man";
const DIR = path.join(ROOT, "scripts", "manilius");
const OCR = path.join(ROOT, "data", "raw", "manilius-creech", "bim_early-english-books-1641-1700_the-five-books-of-m-man_manilius-marcus_1697_djvu.txt");

/**
 * The PDF pages that hold each book's verse (0-based page index of the scan). Each must be in the typed file exactly
 * once, in order. SKIP: scanned pages left out, with the reason.
 */
const BOOKS: { file: string; title: string; pages: [number, number] }[] = [
  { file: "book-1.txt", title: "The First Book.", pages: [72, 107] },
  { file: "book-2.txt", title: "The Second Book.", pages: [118, 169] },
  { file: "book-3.txt", title: "The Third Book.", pages: [176, 207] },
  { file: "book-4.txt", title: "The Fourth Book.", pages: [218, 259] },
  { file: "book-5.txt", title: "The Fifth Book.", pages: [266, 301] },
];
const SKIP: Record<number, string> = {
  // The scan holds two settings of the opening of Book II. PDF 118–119 (printed 47–48: a short argument, then 13 lines
  // starting "In lasting Verse the mighty Homer sings") is the earlier one; PDF 120–122 (printed 47–49, signature E,
  // a 33-head argument, the verse revised: "The mighty Bard in lasting Numbers sings") is the one that runs on into
  // printed page 50, so it is the text. The first setting is typed in book-2.txt but not used.
  118: "first setting of printed p. 47",
  119: "first setting of printed p. 48",
};

type Page = { pdf: number; printed: string; lines: string[] };

function fail(msg: string): never {
  throw new Error(msg);
}

async function pages(file: string): Promise<Page[]> {
  const out: Page[] = [];
  const text = (await readFile(path.join(DIR, file), "utf8")).replace(/\r\n?/g, "\n");
  for (const [i, line] of text.split("\n").entries()) {
    const m = /^@pdf (\d+) printed (\S+)\s*$/.exec(line);
    if (m) out.push({ pdf: Number(m[1]), printed: m[2], lines: [] });
    else if (line.trim()) {
      if (!out.length) fail(`${file}:${i + 1}: text before the first @pdf`);
      out[out.length - 1].lines.push(line.trimEnd());
    }
  }
  return out;
}

/** Things that must not be left in a typed verse line (each throws, with the line). */
const BAD: [RegExp, string][] = [
  [/ſ/, "long s"],
  [/\d/, "a digit (note mark, page number or signature?)"],
  [/\s[,;:?!.]/, "space before punctuation"],
  [/\s{2,}/, "double space"],
  [/\(\w+\s*\??$/, "a turnover left at the line end"],
  [/^\s/, "leading space"],
  [/[@#<>{}|_*]/, "markup"],
];

type Book = { title: string; paras: string[][]; lines: { t: string; pdf: number }[] };

async function readBook(spec: (typeof BOOKS)[number]): Promise<Book> {
  const ps = (await pages(spec.file)).filter((p) => !(p.pdf in SKIP));
  // a page with no verse (a plate, its blank back, a page of argument) is still listed, so nothing is silently missing
  const want: number[] = [];
  for (let p = spec.pages[0]; p <= spec.pages[1]; p++) if (!(p in SKIP)) want.push(p);
  if (ps.map((p) => p.pdf).join() !== want.join()) fail(`${spec.file}: pages ${ps.map((p) => p.pdf).join()} ≠ ${want.join()}`);
  const paras: string[][] = [];
  const lines: Book["lines"] = [];
  let heading = "";
  let ended = false;
  for (const p of ps) {
    for (const raw of p.lines) {
      const at = `${spec.file} pdf ${p.pdf}: "${raw}"`;
      const tag = /^@(\w+)\s?(.*)$/.exec(raw);
      if (tag) {
        const [, name, rest] = tag;
        if (name === "heading") heading = rest.trim();
        else if (name === "end") ended = true;
        else if (!["arg", "margin", "figure", "notes", "doubt"].includes(name)) fail(`${at}: unknown tag`);
        continue;
      }
      if (ended) fail(`${at}: verse after the book's end`);
      const isNew = raw.startsWith("¶");
      let t = isNew ? raw.slice(1) : raw;
      for (const [re, what] of BAD) if (re.test(t)) fail(`${at}: ${what}`);
      // The italic capital U is cut in a V shape in this fount ("Vlysses"); typed as U, like the other books' pages.
      t = t.replace(/V(?=[^aeiouyAEIOUY'\s])/g, "U");
      if (isNew || !paras.length) paras.push([]);
      paras[paras.length - 1].push(t);
      lines.push({ t, pdf: p.pdf });
    }
  }
  if (heading !== spec.title) fail(`${spec.file}: heading "${heading}", expected "${spec.title}"`);
  if (!ended) fail(`${spec.file}: no @end`);
  return { title: heading, paras, lines };
}

// ───────────────────────────── --check: the typed text against the OCR ─────────────────────────────

/** Letters only, lower case, long s and f as one letter (the OCR mixes them up both ways). */
const norm = (s: string) => s.toLowerCase().replace(/ſ/g, "s").replace(/f/g, "s").replace(/[^a-z]/g, "");
function bigrams(s: string) {
  const m = new Map<string, number>();
  for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1);
  return m;
}
function dice(a: string, b: string) {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const A = bigrams(a);
  const B = bigrams(b);
  let n = 0;
  for (const [k, c] of A) n += Math.min(c, B.get(k) ?? 0);
  return (2 * n) / (a.length - 1 + (b.length - 1));
}

async function ocrCheck(books: Book[]) {
  const vocab = new Set([
    ...Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))),
    ...Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "archaic-en.json"), "utf8"))),
  ]);
  const ocrLines = (await readFile(OCR, "utf8"))
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/ſ/g, "s"));
  const ocrNorm = ocrLines.map(norm);
  let ptr = 0;
  for (const [bi, b] of books.entries()) {
    let unmatched = 0;
    const words: string[] = [];
    for (const { t, pdf } of b.lines) {
      const n = norm(t);
      let best = -1;
      let score = 0;
      // the OCR runs a little out of order (turnovers, margins): look 60 lines ahead and 15 back
      for (let j = Math.max(0, ptr - 15); j < Math.min(ocrNorm.length, ptr + 60); j++) {
        // an OCR line may also carry margin junk in front or a turnover word: compare with the best substring
        const d = dice(n, ocrNorm[j]);
        if (d > score) [score, best] = [d, j];
      }
      if (score < 0.55) {
        // lost the thread (start of a book, a long note or plate between): look through the whole OCR once
        for (let j = 0; j < ocrNorm.length; j++) {
          const d = dice(n, ocrNorm[j]);
          if (d > score) [score, best] = [d, j];
        }
      }
      if (score < 0.55) {
        unmatched++;
        console.log(`  book ${bi + 1} pdf ${pdf}: no OCR line (best ${score.toFixed(2)}): ${t}`);
        continue;
      }
      ptr = best + 1;
      // words: where the OCR has a different real word in the same place
      // (only close look-alikes of the same length, both real words: "Fool"/"Foot", "shake"/"sake" is left out as a
      // lost letter; apostrophes and the f/long-s confusion do not count)
      const bare = (w: string) => w.toLowerCase().replace(/'/g, "").replace(/f/g, "s");
      const ow = ocrLines[best].match(/[A-Za-z']+/g) ?? [];
      const tw = t.match(/[A-Za-z']+/g) ?? [];
      const oset = new Set(ow.map(bare));
      for (const w of tw) {
        if (oset.has(bare(w)) || w.length < 3) continue;
        const near = ow.filter((o) => o.length === w.length && vocab.has(o.toLowerCase()) && dice(norm(o), norm(w)) >= 0.5 && bare(o) !== bare(w));
        if (near.length) words.push(`pdf ${pdf}: "${w}" — OCR "${near.join("/")}" — ${t}`);
      }
    }
    console.log(`book ${bi + 1}: ${b.lines.length} lines, ${unmatched} without an OCR line, ${words.length} word differences`);
    for (const w of words) console.log(`  ${w}`);
  }
}

async function main() {
  const books: Book[] = [];
  for (const spec of BOOKS) books.push(await readBook(spec));
  if (process.argv.includes("--check")) await ocrCheck(books);
  await resetVersion(WORK, VERSION);
  let total = 0;
  for (const [i, b] of books.entries()) {
    const vs: Verse[] = b.paras.map((p, k) => ({ v: String(k + 1), t: p.join("\n") }));
    total += vs.length;
    await writeChapter(WORK, VERSION, BOOK, i + 1, vs, undefined, b.title);
    console.log(`${b.title} ${vs.length} paragraphs, ${b.lines.length} lines`);
  }
  console.log(`${WORK}/${VERSION}: ${books.length} chapters, ${total} verses`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
