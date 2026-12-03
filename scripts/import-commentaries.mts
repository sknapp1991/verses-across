/**
 * Batch B1 of docs/texts-to-add.md (Skylar's OK in chat, Dec 3 2026): four classic public-domain Bible commentaries from
 * the CrossWire Bible Society's SWORD modules → data/commentary/<id>/<book>.json (the data only: no page shows them yet).
 * These four folders are git-ignored and not committed: ~79 MB, and the MHC and JFB text is CCEL's edition, which a
 * public repo would republish. Re-create them locally with this script.
 *
 *   mhc     Matthew Henry, An Exposition of the Old and New Testament ("Complete Commentary", 1706-21)    MHC.zip
 *   jfb     Jamieson, Fausset & Brown, Commentary Critical and Explanatory on the Whole Bible (1871)     JFB.zip
 *   clarke  Adam Clarke, The Holy Bible ... with a Commentary and Critical Notes (1810-26)                 Clarke.zip
 *   barnes  Albert Barnes, Notes on the New Testament (1834-85; this module has the New Testament only)   Barnes.zip
 *
 * The zips were downloaded by hand into data/raw/batch-b/b1-commentaries/ (git-ignored) and unzipped there into
 * x-<Module>/; this script only reads them. Modules are zCom / zCom4 commentaries in KJV versification: per testament a
 * verse index (.bzv / .czv: block, offset, size, 10 or 12 bytes), a block index (.bzs / .czs) and zlib blocks.
 * Entry 0 is the module header, 1 the testament heading, then per book: the book heading, and per chapter the chapter
 * heading and one entry per verse. A note covering several verses is stored once and linked from each of them.
 *
 * Output per book (the shape of public/commentary/mhc, plus an optional section title per note):
 *   { intro?: string, chapters: { "1": [{ verses: "", text }, { verses: "1-17", text, title? }, …] } }
 * verses "" is the chapter's overview; paragraphs are separated by a blank line. MHC, JFB and Clarke notes take their
 * verse range from the module's own links (consecutive verses sharing one entry); Barnes's older ThML module links each
 * verse to its own entry, so his notes take their range from his own "Verse 4." / "Verses 2-16." labels (the same verse
 * in all but ~60 of 7,700 notes), and a few notes stored in the next chapter's heading go back to the chapter before.
 * Left out: footnotes, the KJV text Matthew Henry prints before each section (the reader shows the verses), the
 * module's milestones and markup. Book prefaces and introductions go to `intro`.
 *
 *   npx tsx scripts/import-commentaries.mts [mhc|jfb|clarke|barnes]   (no argument: all four)
 *   npx tsx scripts/check-commentaries.mts                               (counts, coverage and source spot-check)
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { booksOfWork } from "../src/lib/catalog";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "batch-b", "b1-commentaries");
const OUT = path.join(ROOT, "data", "commentary");

export const MODULES: Record<string, { dir: string; rec: 10 | 12; ext: "bz" | "cz"; nt: boolean; ot: boolean }> = {
  mhc: { dir: "x-MHC/modules/comments/zcom4/mhc", rec: 12, ext: "bz", ot: true, nt: true },
  jfb: { dir: "x-JFB/modules/comments/zcom/jfb", rec: 12, ext: "bz", ot: true, nt: true },
  clarke: { dir: "x-Clarke/modules/comments/zcom/clarke", rec: 10, ext: "bz", ot: true, nt: true },
  barnes: { dir: "x-Barnes/modules/comments/zcom/barnes", rec: 10, ext: "cz", ot: false, nt: true },
};

export type Note = { verses: string; text: string; title?: string };
export type Book = { intro?: string; chapters: Record<string, Note[]> };

const cp1252 = new TextDecoder("windows-1252");
const utf8 = new TextDecoder("utf-8", { fatal: true });
let badUtf8 = 0;
/** Module text is UTF-8; a few old entries hold Windows-1252 bytes (em dashes, curly quotes). */
function decodeBytes(b: Buffer) {
  try {
    return utf8.decode(b);
  } catch {
    badUtf8++;
    return cp1252.decode(b);
  }
}

export async function openTestament(id: string, t: "ot" | "nt") {
  const m = MODULES[id];
  const dir = path.join(RAW, m.dir);
  const [s, v, z] = await Promise.all(["s", "v", "z"].map((x) => readFile(path.join(dir, `${t}.${m.ext}${x}`))));
  const blocks = new Map<number, Buffer>();
  const block = (i: number) => {
    let b = blocks.get(i);
    if (!b) {
      const off = s.readUInt32LE(i * 12), size = s.readUInt32LE(i * 12 + 4);
      b = inflateSync(z.subarray(off, off + size));
      blocks.set(i, b);
    }
    return b;
  };
  const count = v.length / m.rec;
  return {
    count,
    entry(i: number) {
      const b = v.readUInt32LE(i * m.rec), o = v.readUInt32LE(i * m.rec + 4);
      const n = m.rec === 12 ? v.readUInt32LE(i * m.rec + 8) : v.readUInt16LE(i * m.rec + 8);
      return { key: `${b}:${o}:${n}`, raw: n ? decodeBytes(block(b).subarray(o, o + n)) : "" };
    },
  };
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–" };
const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n: string) => ENT[n] ?? m);

/** OSIS or ThML → paragraphs of plain text (blank-line separated); footnotes and titles dropped. */
export function plain(markup: string): string {
  const s = markup
    .replace(/<note\b[^>]*\/>/g, "")
    .replace(/<note\b[\s\S]*?<\/note>/g, "")
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/g, "\n\n")
    .replace(/<\/cell>\s*<cell>/g, " ")
    .replace(/<row>/g, "\n\n")
    .replace(/<div\b[^>]*type="x-p"[^>]*\/>/g, "\n\n")
    .replace(/<div\b[^>]*type="(?:introduction|paragraph|section)"[^>]*\/>/g, "\n\n")
    .replace(/<(?:br|lb)\b[^>]*\/?>\s*<(?:br|lb)\b[^>]*\/?>/gi, "\n\n")
    .replace(/<(?:br|lb)\b[^>]*\/?>/gi, "\n")
    .replace(/<\/?(?:p|P)\b[^>]*>/g, "\n\n")
    .replace(/<[^>]+>/g, "");
  return decode(s)
    .split(/\n{2,}/)
    .map((p) => p.replace(/[ \t\r\n]+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim())
    .filter((p) => p && !/^[\s.,;:-]*$/.test(p))
    .join("\n\n");
}

/** The first section title of a note (MHC's "The Sermon on the Mount.", JFB's "Mt 1:1-17. Genealogy of Christ."). */
function firstTitle(markup: string): string | undefined {
  const m = /<title type="x-s3?"[^>]*>([\s\S]*?)<\/title>/.exec(markup);
  if (!m) return undefined;
  const t = plain(m[1]).replace(/\s*\(\s*=\s*/, " (= ");
  return t && !/^CHAPTER\s+\d+$/i.test(t) ? t : undefined;
}

/** Matthew Henry prints the KJV text of each section first: paragraphs that open with a superscript verse number. */
const dropQuotedKjv = (markup: string) =>
  markup.replace(/<div sID="[^"]*" type="x-p"\/>\s*<hi type="super">\d+<\/hi>[\s\S]*?(?=<div eID="[^"]*" type="x-p"\/>)/g, "");

const INTRO_TITLE = /preface|introduct|^[A-Z][a-z]+ to [A-Z][a-z]+$|^an exposition|general/i;

/**
 * Splits a book's or chapter's first note into what comes before the verses (an introduction or overview) and the
 * verse note itself. MHC and JFB wrap the former in an "x-preverse" milestone; Clarke's comes before his first
 * bold "Verse N" label.
 */
function splitPre(id: string, markup: string): { pre: string; rest: string } {
  const pv = /<div type="x-milestone" subType="x-preverse" eID="[^"]*"\/>/.exec(markup);
  if (pv && (id === "mhc" || id === "jfb")) return { pre: markup.slice(0, pv.index), rest: markup.slice(pv.index + pv[0].length) };
  if (id === "clarke") {
    const lab = /<hi type="bold">\s*Verses?\s+\d/.exec(markup);
    if (lab && lab.index > 0) return { pre: markup.slice(0, lab.index), rest: markup.slice(lab.index) };
  }
  return { pre: "", rest: markup };
}

/** Of a book's or chapter's pre-verse text: the part that introduces the book, and the chapter overview. */
function preParts(id: string, pre: string, firstChapter: boolean): { intro: string; overview: string } {
  if (!pre) return { intro: "", overview: "" };
  if (id === "mhc") {
    // The chapter's own introduction is a div of type "introduction"; before it (chapter 1 only): prefaces, book intro.
    const at = pre.search(/<div sID="[^"]*" type="introduction"\/>/);
    if (at >= 0 && firstChapter) return { intro: plain(pre.slice(0, at)), overview: plain(pre.slice(at)) };
    return firstChapter ? { intro: plain(pre), overview: "" } : { intro: "", overview: plain(pre) };
  }
  if (id === "jfb") {
    const at = pre.search(/<title type="x-s">\s*CHAPTER\s+\d+\s*<\/title>/i);
    if (at >= 0) return { intro: plain(pre.slice(0, at)), overview: plain(pre.slice(at)) };
    return firstChapter ? { intro: plain(pre), overview: "" } : { intro: "", overview: plain(pre) };
  }
  // Clarke: a preface (chapter 1) or an introduction; either way it precedes the verse notes.
  const t = /<title[^>]*>([\s\S]*?)<\/title>/.exec(pre);
  if (firstChapter && t && INTRO_TITLE.test(plain(t[1]))) return { intro: plain(pre), overview: "" };
  return { intro: "", overview: plain(pre) };
}

/** Barnes's own label at the start of a note: "Verse 4." / "Verses 2-16." / "Verse 5:". */
const LABEL_BARNES = /(?:^|<br \/>)\s*Ver(?:se)?s?\.?\s+(\d+(?:\s*[-–,]\s*\d+)*)\s*[.:]/;
/** Barnes: running heads ("Matthew Verses 2-16", "MATTHEW Chapter 2") are not text. */
const BARNES_HEAD = /^[A-Z0-9][A-Za-z0-9 ]{0,30} (?:Verses? [\d-]+|Chapter [A-Za-z0-9]+)$/;
/** Barnes text without running heads. */
const keepBarnes = (s: string) =>
  s
    .split("\n\n")
    .filter((p) => !BARNES_HEAD.test(p) && !/^=+$/.test(p) && !/^CHAPTER [IVXLC\d]+\.?$/i.test(p))
    .join("\n\n")
    .replace(/\s*=====+\s*/g, " ")
    .trim();
/** Barnes's stand-in for a verse he did not comment on ("No specific Barnes text on this verse. Mt 1:3."): only the
 *  cross references after it are kept. */
const noBarnes = (s: string) => s.replace(/No specific Barnes text on this verse[.:]?\s*(?:<scripRef[^>]*>[^<]*<\/scripRef>\s*\.?)?/g, "");
/** A preface or introduction (not a verse note): its first words say so. */
const BARNES_INTRO = /^[A-Z0-9\s,.;:()'’-]{0,80}\b(?:PREFACE|INTRODUCTION)\b/;

async function importModule(id: string) {
  const m = MODULES[id];
  badUtf8 = 0;
  const books = booksOfWork("bible").filter((b) => (b.collection.id === "ot" && m.ot) || (b.collection.id === "nt" && m.nt));
  const tests = {
    ot: m.ot ? await openTestament(id, "ot") : undefined,
    nt: m.nt ? await openTestament(id, "nt") : undefined,
  };
  const index = { ot: 2, nt: 2 }; // 0: module header, 1: testament heading
  await rm(path.join(OUT, id), { recursive: true, force: true });
  await mkdir(path.join(OUT, id), { recursive: true });
  let bytes = 0;
  let notes = 0;
  let crossChapter = 0;
  let strays = 0;
  const empty: string[] = [];
  for (const book of books) {
    const t = book.collection.id as "ot" | "nt";
    const T = tests[t]!;
    const bookHead = T.entry(index[t]++);
    let intro = id === "jfb" ? "" : plain(bookHead.raw); // JFB's book heading is only the title and the author's name
    if (id === "jfb") {
      const by = /Commentary by ([^<]+)/.exec(bookHead.raw);
      if (by) intro = `Commentary by ${by[1].trim()}`;
    }
    const chapters: Record<string, Note[]> = {};
    const usedKeys = new Set<string>();
    for (let c = 1; c <= book.chapters!; c++) {
      const kjv = JSON.parse(await readFile(path.join(ROOT, "data", "texts", "bible", "kjv", book.id, `${c}.json`), "utf8")) as { verses: { v: string }[] };
      const n = kjv.verses.length;
      const head = T.entry(index[t]++);
      const items: Note[] = [];
      let overview = "";
      if (id === "barnes") {
        // A note stored in a chapter's heading belongs to the chapter before (Acts 27:44 sits in Romans 1's heading).
        const lab = LABEL_BARNES.exec(head.raw);
        if (lab && lab.index < 20 && c > 1) {
          chapters[String(c - 1)].push({ verses: lab[1].replace(/\s+/g, "").replace(/–/g, "-"), text: plain(noBarnes(head.raw)) });
          strays++;
        } else if (lab && lab.index < 20) strays++;
        else overview = keepBarnes(plain(head.raw));
      } else overview = plain(head.raw);
      const entries = Array.from({ length: n }, (_, k) => T.entry(index[t] + k));
      index[t] += n;
      {
        for (let v = 1; v <= n; ) {
          const e = entries[v - 1];
          let w = v;
          while (w < n && entries[w].key === e.key) w++;
          if (e.raw && usedKeys.has(e.key)) {
            crossChapter++;
            v = w + 1;
            continue; // the rest of a note that began in the chapter before
          }
          if (e.raw) {
            usedKeys.add(e.key);
            let markup = e.raw;
            let verses = w > v ? `${v}-${w}` : String(v);
            if (id === "barnes") {
              markup = noBarnes(markup.trim());
              const lab = LABEL_BARNES.exec(markup);
              const pre = keepBarnes(plain(lab ? markup.slice(0, lab.index) : markup));
              // Before the first label: the book's prefaces and introductions (Matthew 1:1-2, Romans 1), a chapter's own
              // introduction (Romans 8) or a chapter heading.
              const isIntro = !!pre && BARNES_INTRO.test(pre);
              if (isIntro && c === 1 && v <= 2) intro = [intro, pre].filter(Boolean).join("\n\n");
              else if (pre && (lab || isIntro)) overview = [overview, pre].filter(Boolean).join("\n\n");
              else if (pre) items.push({ verses, text: pre });
              if (lab) {
                const num = lab[1].replace(/\s+/g, "").replace(/–/g, "-");
                const nums = num.split(/[-,]/).map(Number);
                if (nums.every((x, i) => x >= 1 && x <= n && (!i || x > nums[i - 1]))) verses = num;
                markup = markup.slice(lab.index);
              } else markup = "";
            } else if (v === 1) {
              const { pre, rest } = splitPre(id, markup);
              const parts = preParts(id, pre, c === 1);
              if (parts.intro) intro = [intro, parts.intro].filter(Boolean).join("\n\n");
              if (parts.overview) overview = [overview, parts.overview].filter(Boolean).join("\n\n");
              markup = rest;
            }
            const title = firstTitle(markup);
            if (id === "mhc") markup = dropQuotedKjv(markup);
            const text = plain(markup);
            if (text) items.push({ verses, text, ...(title ? { title } : {}) });
          }
          v = w + 1;
        }
      }
      if (overview) items.unshift({ verses: "", text: overview });
      if (!items.some((x) => x.verses)) empty.push(`${book.id} ${c}`);
      notes += items.length;
      chapters[String(c)] = items;
    }
    // JFB's Genesis introduction ends with the 1990s e-text editor's notes on his conventions and his postal and email
    // address: not part of the commentary.
    const cut = intro.search(/(^|\n\n)Expanded Electronic Version\.(\n\n|$)/);
    if (cut >= 0) intro = intro.slice(0, cut).trim();
    const json = JSON.stringify(intro ? { intro, chapters } : { chapters });
    bytes += json.length;
    await writeFile(path.join(OUT, id, `${book.id}.json`), json + "\n");
  }
  for (const t of ["ot", "nt"] as const) if (tests[t] && index[t] !== tests[t]!.count) console.warn(`  ${id} ${t}: read ${index[t]} of ${tests[t]!.count} entries`);
  console.log(
    `${id}: ${books.length} books, ${notes} notes, ${(bytes / 1e6).toFixed(1)} MB; ${crossChapter} notes continue from the chapter before; ${strays} notes moved out of a heading; ` +
      `${badUtf8} entries read as Windows-1252; chapters without verse notes: ${empty.length}${empty.length ? ` (${empty.slice(0, 12).join(", ")}${empty.length > 12 ? ", …" : ""})` : ""}`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv[2];
  for (const id of Object.keys(MODULES)) if (!only || only === id) await importModule(id);
}
