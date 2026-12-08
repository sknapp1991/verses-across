/**
 * Ptolemy's Tetrabiblos, or Quadripartite, translated by J. M. Ashmand from the Greek paraphrase of Proclus
 * (London: Davis and Dickson, 1822; public domain in the US), for Library Across (Non-fiction › Science). Asked for by
 * the Astro Claude (the root book of the named-star traditions SkiesAcross cites); Skylar's OK in chat, Dec 8 2026.
 *
 * Text: sacred-texts.com's transcription (fetched in Chrome Dec 8 2026, saved to data/raw/tetrabiblos/sacred-texts/,
 * git-ignored): tetrabiblos-ashmand-sacred-texts.json = each page's text; footnote-marks.json = for each page, its
 * footnote marks (number + the text just before it), so the marks can be taken out of the sentences without touching
 * real numbers. Checked against the archive.org scan of the 1822 printing (ptolemystetrabi00procgoog), also in
 * data/raw/tetrabiblos/.
 *
 * Chapter = Ashmand's Preface, then Books I–IV chapter by chapter, then his four appendices (Almagest extracts, the
 * Centiloquy, the zodiacal planisphere). Left out: title page, advertisement, contents, errata page, page numbers.
 * Verse = paragraph; Ashmand's footnotes are gathered under "Notes" at the end of each chapter ("Note (p. 35)." keeps
 * the page of the reprint sacred-texts transcribed, which Ashmand's cross-references ("Vide p. 95") also follow).
 *
 *   npx tsx scripts/import-tetrabiblos.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "tetrabiblos";
export const BOOK = "tetrabiblos";
export const VERSION = "ashmand-tb";
const RAW = path.join(ROOT, "data", "raw", "tetrabiblos", "sacred-texts");

type Page = { slug: string; title: string; text: string };
const SKIP = new Set(["title-page", "advertisement", "table-of-contents", "special-pages-errata"]);
const BOOKS = ["I", "II", "III", "IV"];

/** "_italic_" → italic marks out; tidy spaces. */
const plain = (s: string) =>
  s
    .replace(/_([^_\n]+)_/g, "$1")
    .replace(/\^([^^\n]+)\^/g, "$1")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .trim();

/**
 * Appendix II tables. "130" and "251" are footnote marks run into the cell (marks 1 and 2: Alexandria and Southern
 * Britain, the two notes under that table), so they come out. Two slips: "I" for the minute 1, and Sagittarius 20°'s
 * aggregate "269.5", which must be 259.5 (248.18 + 10.47; the next row, 259.5 + 10.55 = 270.0, confirms it).
 */
const TABLE_FIXES: [string, string][] = [
  ["16  |  30  |  251  |  35", "16  |  30  |  51  |  35"],
  ["17  |  0  |  54  |  I", "17  |  0  |  54  |  1"],
  ["14  |  0  |  130  |  22", "14  |  0  |  30  |  22"],
  ["10.47  |  269.5  |", "10.47  |  259.5  |"],
];

/**
 * Corrections to the transcription, each checked against the 1822 printing (archive.org scan, page images). Four are
 * lines the transcription skipped (the eye jumped between two like words), restored in Ashmand's words; the rest are
 * slips. [page slug, as transcribed, as printed]. Applied after the footnote marks are out. Each must match once.
 */
const TEXT_FIXES: [string, string, string][] = [
  // skipped lines (found by aligning the whole text with the 1822 scan's OCR)
  ["chapter-iii-that-prescience-is-useful", "in connection with his and his rank", "in connection with his body they are applicable to his estate, and his conjugal cohabitations; in connection with his spirit, they relate to his offspring and his rank"],
  ["chapter-i-proem-2", "may be obtained by the several creatures", "may be obtained by the same accurate observation of the distinct natures of the several creatures"],
  ["chapter-xv-exemplification", "(being the amount of the times of ascension", "(being the amount of the said excess, and also, as near as possible, the amount of the times of ascension"],
  ["chapter-xix-the-diseases-of-the-mind", "should be governed by Saturn when operating", "should be governed by the malefics; that is to say, if she be governed by Saturn when operating"],
  // slips
  ["chapter-xvi-mutual-configurations-of-the-signs", "degrees These several", "degrees. These several"],
  ["chapter-xvi-mutual-configurations-of-the-signs", "the Lath Chapter", "the 12th Chapter"],
  ["chapter-iii-that-prescience-is-useful", "medicine and. astrology", "medicine and astrology"],
  ["chapter-iii-that-prescience-is-useful", "fore-knowledge", "foreknowledge"],
  ["chapter-xxiii-the-disposition-of-the-terms", "first triplicity. (which", "first triplicity, (which"],
  ["no-ii-almagest-book-ii-extract-from-chap-ix-of-circumstances-regulated-by-ascensions", "Gemini are S7° 44'", "Gemini are 57° 44'"],
  // a table heading the transcription broke over two paragraphs
  ["no-ii-almagest-book-ii-extract-from-chap-ix-of-circumstances-regulated-by-ascensions", "DURATION OF\n\nTHE LONGEST DAY", "DURATION OF THE LONGEST DAY"],
  // the planisphere: sign glyphs the transcription lost, read from the plate pages (237–239)
  ["no-iv-the-zodiacal-planisphere", "and 6° ♊, in passing", "and 0° ♊, in passing"],
  ["no-iv-the-zodiacal-planisphere", "between 0° ♈ and 0° , when", "between 0° ♈ and 0° ♊, when"],
  ["no-iv-the-zodiacal-planisphere", "between 0° and 0° ♊, when", "between 0° ♈ and 0° ♊, when"],
  ["no-iv-the-zodiacal-planisphere", "semi-diurnal arc of 0° being", "semi-diurnal arc of 0° ♊ being"],
  ["no-iv-the-zodiacal-planisphere", "at I, 0° would be", "at I, 0° ♊ would be"],
];
const textFixUsed = new Set<string>();
function textFixes(slug: string, s: string): string {
  for (const [at, a, b] of TEXT_FIXES) {
    if (at !== slug || !s.includes(a)) continue;
    s = s.replace(a, b);
    textFixUsed.add(at + a);
  }
  return s;
}

/** Line-break hyphens the transcription kept ("re-marked"); the 1822 printing has the word whole elsewhere. */
const HYPHENS: [RegExp, string][] = [[/re-marked/g, "remarked"], [/under-standing/g, "understanding"]];

/**
 * Appendix II, note on p. 149: a worked sum (multiply, then divide by 15) set out in columns; the transcription has one
 * figure per paragraph. Set out here line by line, figures as printed.
 */
const WORKED_SUM = [
  "For example,",
  "Diurnal horary times of the first point of Gemini, in the latitude of Alexandria  |  17° 6' 30\"",
  "Number of temporal hours  |  12",
  "15)205  18  0",
  "Diurnal equatorial hours of the first point of Gemini in the latitude of Alexandria  |  13  41  12",
  "Diurnal horary times of the first point of Gemini in the latitude of Southern Britain  |  19° 40' 10\"",
  "Number of temporal hours  |  12",
  "15)236  2  0",
  "Diurnal equatorial hours of the first point of Gemini in the latitude of Southern Britain  |  15  44  8",
].join("\n");
const tableFixUsed = new Set<string>();

/**
 * Page markers ("p. 47") that sacred-texts left inside a sentence come out; Ashmand's own cross-references
 * ("Vide p. 95", "at p. 152", "Cooper's Translation, p. 87.") stay: a marker is a "p. N" between two words, not after
 * a pointing word, and followed by a lower-case word.
 */
const REF_WORD = /(?:^|\s)(?:vide|at|in|from|to|see|and|or|cf\.|page|pages)$/i;
const pageMarksDropped: string[] = [];
function dropPageMarks(s: string, slug: string): string {
  return s.replace(/(\S+)\s+p\. (\d+)\s+(?=[a-z[])(?!ad )/g, (m: string, before: string, _n: string, at: number) => {
    if (REF_WORD.test(` ${before}`) || /^\(/.test(before)) return m;
    pageMarksDropped.push(`${slug.slice(0, 30)}: …${s.slice(Math.max(0, at - 20), at + m.length + 15).replace(/\s+/g, " ")}`);
    return `${before} `;
  });
}

const TERMINAL = /[.!?:;"'”’)\]—-]$/;

const words = (s: string) => plain(s).replace(/[|]/g, " ").split(/\s+/).filter(Boolean);

/** Where the run of paragraphs from `start` spells out `want` word for word (blank and page-number paragraphs
 *  skipped): the index after it, or -1. */
function matchRun(pieces: string[], start: number, want: string[]): number {
  let k = 0;
  let end = start;
  while (end < pieces.length && k < want.length) {
    const w = words(pieces[end]);
    if (/^p\. \d+$/.test(pieces[end]) || !w.length) {
      end++;
      continue;
    }
    if (w.join(" ") !== want.slice(k, k + w.length).join(" ")) return -1;
    k += w.length;
    end++;
  }
  return k === want.length ? end : -1;
}

/** For an error message: how far the best run got, and the word where it stopped. */
function bestMatch(text: string, rows: string[]): string {
  const pieces = text.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^p\. \d+$/.test(p));
  const want = rows.flatMap(words);
  let best = [0, ""] as [number, string];
  for (let s = 0; s < pieces.length; s++) {
    let k = 0;
    for (let e = s; e < pieces.length && k < want.length; e++) {
      const w = words(pieces[e]);
      if (w.join(" ") !== want.slice(k, k + w.length).join(" ")) {
        if (k > best[0]) best = [k, `got "${w.join(" ").slice(0, 30)}", want "${want.slice(k, k + 4).join(" ")}"`];
        break;
      }
      k += w.length;
    }
  }
  return `best ${best[0]}/${want.length} words, ${best[1]}`;
}

/**
 * A table: the page text has one cell per paragraph (and the page shows each table twice); the rows from the page's
 * table markup replace the first run, marked "\u0001", and the repeat is dropped. null when the table isn't here.
 */
function tableify(pieces: string[], rows: string[]): string[] | null {
  const want = rows.flatMap(words);
  for (let start = 0; start < pieces.length; start++) {
    const end = matchRun(pieces, start, want);
    if (end < 0) continue;
    let table = rows.map((r) => plain(r.replace(/\n/g, ", ")).replace(/ \| /g, "  |  ")).join("\n");
    for (const [a, b] of TABLE_FIXES) {
      if (!table.includes(a)) continue;
      table = table.replace(a, b);
      tableFixUsed.add(a);
    }
    let rest = pieces.slice(end);
    for (let s = 0; s < Math.min(rest.length, 4); s++) {
      const e = matchRun(rest, s, want);
      if (e >= 0) {
        rest = [...rest.slice(0, s), ...rest.slice(e)];
        break;
      }
    }
    return [...pieces.slice(0, start), `\u0001${table}`, ...rest];
  }
  return null;
}

async function main() {
  const pages = JSON.parse(await readFile(path.join(RAW, "tetrabiblos-ashmand-sacred-texts.json"), "utf8")) as Page[];
  const side = JSON.parse(await readFile(path.join(RAW, "footnote-marks.json"), "utf8")) as {
    marks: Record<string, [string, string][]>;
    tables: Record<string, string[]>;
  };
  const marks = side.marks;
  // Each page's tables, each a list of rows. footnote-marks.json has one table per page (a list of rows);
  // tables-appendix-ii.json has Appendix II's two number tables (whole tables, rows split by "\n").
  const tableSets: Record<string, string[][]> = {};
  for (const [slug, rows] of Object.entries(side.tables)) tableSets[slug] = [rows];
  const extra = JSON.parse(await readFile(path.join(RAW, "tables-appendix-ii.json"), "utf8")) as Record<string, string[]>;
  for (const [slug, tables] of Object.entries(extra)) tableSets[slug] = tables.map((t) => t.split("\n"));
  await resetVersion(WORK, VERSION);

  let book = -1; // -1 = preface; 0..3 = Books I–IV; 4 = appendices
  let chapterNo = 0;
  let total = 0;
  let marksLeft = 0;
  for (const pg of pages) {
    if (SKIP.has(pg.slug)) continue;
    let text = pg.text.replace(/\r/g, "");
    const bookHead = /^# BOOK THE (FIRST|SECOND|THIRD|FOURTH)\s*$/m.exec(text) ?? /^BOOK THE (FIRST|SECOND|THIRD|FOURTH)\s*$/m.exec(text);
    if (bookHead) book = ["FIRST", "SECOND", "THIRD", "FOURTH"].indexOf(bookHead[1]);
    if (pg.slug.startsWith("no-")) book = 4;

    // Footnotes: "# Footnotes" (or "notes"), then entries "35:1" + text, numbered per printed page.
    const fnAt = text.search(/\n# Footnotes\n|\nnotes\n/);
    let notesRaw = fnAt >= 0 ? text.slice(fnAt) : "";
    if (fnAt >= 0) text = text.slice(0, fnAt);
    // A table can sit in the text or in a note (Book I ch. XX); the page also repeats each table once more.
    for (const rows of tableSets[pg.slug] ?? []) {
      const t = tableify(text.split(/\n\s*\n/).map((p) => p.trim()), rows);
      if (t) text = t.join("\n\n");
      else {
        const n = tableify(notesRaw.split(/\n\s*\n/).map((p) => p.trim()), rows);
        if (!n) throw new Error(`tetrabiblos: table not found in ${pg.slug}: ${rows[0].slice(0, 40)} (${bestMatch(text, rows)})`);
        notesRaw = n.join("\n\n");
      }
    }
    const notes: string[] = [];
    const heads = [...notesRaw.matchAll(/^([\divxlc]+):(\d+)\b[ \t]*/gim)];
    heads.forEach((h, k) => {
      const body = notesRaw.slice(h.index! + h[0].length, k + 1 < heads.length ? heads[k + 1].index : undefined);
      const t = body
        .split(/\n\s*\n/)
        .map((x) => x.replace(/^\s*\[paragraph continues\]\s*/, ""))
        .map((x) => (x.trim().startsWith("\u0001") ? `\n${x.trim().slice(1)}\n` : plain(dropPageMarks(x, pg.slug))))
        .filter((x) => x && !/^\d+\s*(\n\s*)?notes?$/i.test(x) && !/^\d+$/.test(x))
        .join(" ")
        .replace(/ ?\n ?/g, "\n")
        .trim();
      const fixed = /^For example, Diurnal horary times/.test(t) ? WORKED_SUM : textFixes(pg.slug, t);
      if (t) notes.push(`Note (p. ${h[1]}). ${fixed}`);
    });

    // Footnote marks out: each is "…text before" + "N" in the page text (sacred-texts printed it as " N").
    for (const [n, before] of marks[pg.slug] ?? []) {
      if (!before.trim()) continue; // a mark inside a table cell (Appendix II): TABLE_FIXES
      const tail = before.replace(/\s+/g, " ").trim().slice(-14);
      const esc = tail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
      const re = new RegExp(`(${esc})\\s*${n}(?![0-9])`);
      if (re.test(text)) text = text.replace(re, "$1");
      else {
        marksLeft++;
        console.warn(`  mark ${n} not found in ${pg.slug}: …${tail}`);
      }
    }

    text = textFixes(pg.slug, text);
    for (const [re, to] of HYPHENS) text = text.replace(re, to);
    for (const [re, to] of HYPHENS) notes.forEach((n, k) => (notes[k] = n.replace(re, to)));

    // Paragraphs: headings ("# …"), the "BOOK THE FIRST" line and page numbers out; a paragraph split by a page
    // break (no closing stop, next one lower case) joined again.
    const pieces = text.split(/\n\s*\n/).map((p) => p.trim());
    const paras: string[] = [];
    for (let p of pieces) {
      if (p.startsWith("\u0001")) {
        paras.push(p.slice(1));
        continue;
      }
      // The site's caption under the planisphere plate ("Click to enlarge", "Figures 1-3"); the plate itself is an image.
      if (/^Click to enlarge\b/.test(p.trim())) continue;
      if (!p || /^#\s/.test(p) || /^BOOK THE \w+$/.test(p) || /^p\. [\divxlc]+$/i.test(p)) continue;
      p = plain(dropPageMarks(p, pg.slug));
      if (!p) continue;
      // "[paragraph continues]": the site's mark for a paragraph running on past a page break.
      const cont = /^\[paragraph continues\]\s*/.test(p);
      p = p.replace(/^\[paragraph continues\]\s*/, "");
      const prev = paras[paras.length - 1];
      if (prev && cont) {
        paras[paras.length - 1] = `${prev} ${p}`;
        continue;
      }
      if (prev && !TERMINAL.test(prev) && /^[a-z]/.test(p)) paras[paras.length - 1] = `${prev} ${p}`;
      else paras.push(p);
    }
    if (!paras.length) throw new Error(`tetrabiblos: no text in ${pg.slug}`);

    chapterNo++;
    const full = /^# (.+)$/m.exec(pg.text)?.[1].trim();
    const head = (pg.title.includes("…") && full ? full : pg.title).replace(/\s*[|·–-]\s*(Sacred Texts|Ptolemy's Tetrabiblos).*$/i, "").replace(/^Chapter\s+/i, "Chapter ");
    const title =
      book === -1 ? "Translator's Preface" : book === 4 ? `Appendix: ${head}` : `Book ${BOOKS[book]}, ${head}`;
    const verses: Verse[] = [...paras, ...(notes.length ? ["Notes", ...notes] : [])].map((t, k) => ({ v: String(k + 1), t }));
    await writeChapter(WORK, VERSION, BOOK, chapterNo, verses, undefined, title);
    total += verses.length;
    console.log(`${String(chapterNo).padStart(3)} ${title.slice(0, 60).padEnd(60)} ${String(paras.length).padStart(3)} paras ${String(notes.length).padStart(2)} notes`);
  }
  console.log(`tetrabiblos: ${chapterNo} chapters, ${total} units, ${marksLeft} footnote marks not placed`);
  for (const [at, a] of TEXT_FIXES) if (!textFixUsed.has(at + a)) throw new Error(`tetrabiblos: text fix not found in ${at}: ${a}`);
  for (const [a] of TABLE_FIXES) if (!tableFixUsed.has(a)) throw new Error(`tetrabiblos: table fix not found: ${a}`);
  console.log(`page markers dropped (${pageMarksDropped.length}):\n  ${pageMarksDropped.join("\n  ")}`);
  if (marksLeft) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("import-tetrabiblos.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
