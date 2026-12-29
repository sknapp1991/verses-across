/**
 * Import a Bible from eBible.org (VPL format) into public/texts/bible/<version>/<book>/<chapter>.json
 *
 *   npx tsx scripts/import-ebible.ts <versionId> [--force]
 *
 * The version must exist in data/catalog.json with an `import` block ({ provider: "ebible", id }).
 * Downloads are cached in data/raw/ (git-ignored); --force re-downloads.
 * Verify the licence on the eBible details page BEFORE adding a version to the catalog.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { catalogSchema, chapterSchema, type Chapter } from "../src/lib/schema";
import { VPL_CUTS_VERSES, VPL_MENDED } from "./ebible-cuts";

const ROOT = path.resolve(__dirname, "..");
const RAW_DIR = path.join(ROOT, "data", "raw");
// Source of truth (per chapter). scripts/pack-texts.ts bundles them per book into public/texts for the site.
const TEXT_DIR = path.join(ROOT, "data", "texts");

/** eBible VPL book codes that differ from our (USFM, lowercase) book ids. */
const VPL_TO_BOOK: Record<string, string> = {
  SOL: "sng",
  EZE: "ezk",
  JOE: "jol",
  NAH: "nam",
  MAR: "mrk",
  JOH: "jhn",
  PHI: "php",
  JAM: "jas",
  "1JO": "1jn",
  "2JO": "2jn",
  "3JO": "3jn",
  "4ES": "2es", // 2 Esdras (= 4 Ezra), eng-web
  PRM: "man", // Prayer of Manasseh, eng-web
};

async function exists(p: string) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

/** Typos in the eBible source files: version → [source verse, as printed, corrected]. Verse numbers never move. */
const FIXES: Record<string, [string, string, string][]> = {
  luther1912: [["JDG 11:25", "gerechtet 518heeft oder", "gerechtet oder"]], // stray digits and a Dutch word
  leeser: [["PSA 5:3", "1ook up", "look up"]],
  // Judson's file types a gloss on "Hallelujah" (a footnote: the word = "great is God's glory") after the psalm.
  "mya-judson": [["PSA 113:9", " ဟာလေလုယ=ဘုရားသခင် ဘုန်းကြီး ပါပေ ၏", ""]],
  // The source types a verse number into the words at the start of two verses (eBible's USFM too: "\v 12 12 जव…").
  "dhn-twftw": [
    ["ACT 1:12", "12 जव", "जव"],
    ["LUK 15:32", "1 पुन", "पुन"],
    ["GEN 7:2", " (लेव्यव्यवस्ता 11)", ""], // the one cross-reference that names only a chapter
    ["EZE 15:4", "``````", ""], // six stray backticks
  ],
  // Holiya gives Romans 16:23-24 as one verse, typing the second number into the words ("23 (२४) गयुस…") and leaving 24 empty.
  "hoy-twftw": [["ROM 16:23", "(२४) ", ""]],
  // The Wolio VPL types a section's verse range (the USFM's \sr line) into the verse before the heading.
  "wlo-wbt": [["GEN 35:22", " 35:22-29", ""]],
  // Typing debris, the words themselves untouched: a run of "@" (asg), two stray USFM-like slashes (eka), "***" (bsp).
  "asg-ldti": [["JER 8:2", "@@@@@@@", ""]],
  "eka-list": [
    ["1SA 25:1", "/s ", ""],
    ["1SA 30:13", "/ ", ""],
  ],
  "bsp-pbt": [["MAT 21:41", " ***", ""]],
  // Underserved languages, wave 2.
  // Juray: the publisher's USFM puts the first sentence of Acts 8:1 (Saul's consent) before the verse number, where the
  // VPL loses it.
  "juy-twftw": [["ACT 8:1", "ତିଆଡିଡ୍‌", "ତିପାନନ୍‌ ଆରନବ୍ବୁ ଆସନ୍‌ ସାଓଲନ୍‌ ନିୟ୍‌ ଅଡ଼େଏନ୍‌ । ତିଆଡିଡ୍‌"]],
  // Etulo: the VPL loses the "[" that opens John 8:1-11 (its "]" at 8:11 stays).
  "utr-itdal": [["JOH 8:1", "Ta iYesu", "[Ta iYesu"]],
  // Dieri: three notes naming the church day a passage is read on, typed into the words. The USFM marks
  // them as \lit, like its 166 others, which the VPL leaves out.
  "dif-reuther": [
    ["ROM 10:8", " (Dakani jaura Andreas ditjini.)", ""],
    ["JOH 16:23", " (Ngantjani‐jaura Rogate ditjini.)", ""],
    ["1JO 4:16", " (Dakani jaura G. D. 1 Trinitatis.)", ""],
  ],
  // Picture captions, verse numbers and cross-references typed into the words.
  "dne-twftw": [
    ["MAT 18:6", " Millstonejpgcol Bhando bhabhele bhiyagha kwa lwalwa 18:6 Millstone. jpgcol Bhando bhabhele bhiyagha kwa lwalwa", ""],
    ["MAR 15:12", "14 Pilatu", "Pilatu"],
  ],
  "mwe-pbt": [
    ["JOH 2:14", "v 14 Bhai", "Bhai"],
    ["LUK 5:18", " 5:18", ""],
  ],
  "poy-pbt": [
    ["JOH 2:14", " 14", ""],
    ["MAR 8:34", " Luka 14.27.", ""],
    ["REV 22:21", "7 Manemu", "Manemu"],
  ],
  "goj-twftw": [
    ["HEB 2:7", " भजन 8.6", ""],
    ["HEB 12:27", " हाग्गै 2.6", ""],
    ["JOH 18:37", " 1 यूह. 4:6", ""],
  ],
  "tgl-ulb": [
    ["2CH 3:16", " *", ""], // a stray asterisk
    // Headings of the five books of Psalms that the source types into the verse beside them.
    ["PSA 41:13", " Ikalawang Aklat", ""],
    ["PSA 72:20", " Ikatlong Libro", ""],
    ["PSA 90:1", "Ika-apat na aklat. ", ""],
    ["PSA 106:48", " Ikalimang Aklat", ""],
  ],
};

/**
 * Verse breaks a source file has lost: version → [book code, source verse, the words that open the lost verse]. The verse
 * is split there and the rest of its chapter renumbered, before anything else reads the lines.
 */
const SPLITS: Record<string, [string, string, string][]> = {
  // eBible's Kralice file runs Exodus 2:11-12 and Acts 19:40-41 together (the printed Bible has 25 and 41 verses there,
  // as does the copy at getbible.net, translation "bkr", compared on 2026-12-28).
  "ces-kr": [
    ["EXO", "2:11", "A sem i tam"],
    ["ACT", "19:40", "A to pověděv"],
  ],
};

function resplit(lines: string[], splits: [string, string, string][]) {
  for (const [code, ref, opens] of splits) {
    const [ch, v] = ref.split(":").map(Number);
    const i = lines.findIndex((l) => l.startsWith(`${code} ${ref} `));
    const at = i < 0 ? -1 : lines[i].indexOf(opens);
    if (at < 0) throw new Error(`split ${code} ${ref}: "${opens}" not found`);
    const head = `${code} ${ch}:`;
    for (let j = i + 1; j < lines.length && lines[j].startsWith(head); j++)
      lines[j] = lines[j].replace(/^(\S+ \d+:)(\d+)/, (_, a, n) => `${a}${Number(n) + 1}`);
    lines.splice(i, 1, lines[i].slice(0, at).trimEnd(), `${head}${v + 1} ${lines[i].slice(at)}`);
  }
}

/**
 * Source apparatus that is not Scripture text, removed BEFORE cleanText (each version's licenceNote says so):
 * version → [pattern, replacement]. Words of the translation are never touched.
 */
const SOURCE_CLEAN: Record<string, [RegExp, string | ((m: string, ...g: string[]) => string)][]> = {
  // Hindi IRV prints cross-references in bold italic after verses: "… सृष्टि की। (इब्रा. 1:10, इब्रा. 11:3)".
  // Only parentheses holding nothing but Devanagari book abbreviations and chapter:verse numbers go.
  "hin-irv": [
    [
      /\s*\(([^()]*)\)/gu,
      (m, inner) => (/\d+\s?:\s?\d+/.test(inner) && /^[\p{Script=Devanagari}\p{M}.\s\d:,;\-–]+$/u.test(inner) ? "" : m),
    ],
  ],
  // The Dhanki text types cross-references into about 90 verses the same way, in parentheses at the end ("… (इब्रा 12:24)").
  "dhn-twftw": [
    [
      /\s*\(([^()]*)\)/gu,
      (m, inner) => (/\d+\s?:\s?\d+/.test(inner) && /^[\p{Script=Devanagari}\p{M}.\s\d:,;\-–]+$/u.test(inner) ? "" : m),
    ],
  ],
  // The Tarok text puts "*" before words its glossary explains; the glossary is not part of the download.
  "yer-list": [[/\*/g, ""]],
  // Vietnamese 1923 notes the Hebrew verse number in parentheses where it differs: "(030-1) Môi-se nói…".
  "vie1923": [[/\(\d{1,3}[-:]\d+\)\s*/g, ""]],
  // Open Urdu Contemporary Version: stray left-to-right and right-to-left marks, at the start of verses and inside words.
  "urd-oucv": [[/[\u200e\u200f]/g, ""]],
  // Marathi IRV has one stray C1 control character inside Zechariah 8:3.
  "mar-irv": [[/\u0090/g, ""]],
  // The Swahili Neno leaves USFM's line-break mark "//" in three verses of 1 Chronicles 25.
  "swh-onen": [[/\s*\/\/\s*/g, " "]],
  // Tagalog ULB prints a lone "-" where it gave a verse's words together with its neighbour (see its versification map).
  "tgl-ulb": [[/^\s*-\s*$/, ""]],
  // The Dutch 1917 file prints the other numbering beside a verse where they differ: "(5:24) Toen zeide de HEERE…".
  "nld-sv": [[/\(\d{1,3}:\d{1,3}\)\s*/g, ""]],
  // The Kralice file has a stray "#" before three words.
  "ces-kr": [[/#/g, ""]],
  // The Danish New Testament types its footnotes into the verse, "{ [*…] }", and marks their places with * or +.
  "dan-1907": [
    [/\{\s*\[Dansk31: \d+\]([^{}]*)\}/g, "$1"], // not a note: the 1931 verse numbering marked, with the verse's words
    [/\s*\{[^{}]*\}/g, ""],
    [/\[Dansk31: \d+\]\s*/g, ""], // the other numbering's verse numbers, left in front of a verse
    [/[*+]+/g, ""],
  ],
  // The Norwegian Living New Testament has leftovers of a footnote conversion: "dedup$1", "$1" and a few backticks.
  "nob-levende": [[/(dedup)?\$1|`/g, ""]],
  // Judson's text types some verse numbers, in Western digits, into the words ("…ကြ၏။8တဖန်"); Burmese has its own digits,
  // so no Western digit is the translation's.
  "mya-judson": [[/\d+/g, ""]],
};

/**
 * Versions whose Song of Songs types the speaker labels (a heading, not Scripture) into the verses in the VPL; the USFM
 * marks them apart (\sp), so that book is read from it. Each must also be in VPL_CUTS_VERSES, which loads the USFM.
 */
const SONG_FROM_USFM = new Set(["npi-samakalin", "asg-ldti"]);

/** "book c:v" -> verse text, for every verse of the USFM zip, without notes, headings and speaker labels. */
function usfmVerses(files: Record<string, Uint8Array>) {
  const out = new Map<string, string>();
  for (const [name, data] of Object.entries(files)) {
    if (!name.endsWith(".usfm")) continue;
    // Direction marks sit inside some verse ranges ("38\u200f-39"), and "//" is USFM's optional line break: the VPL drops both.
    const src = strFromU8(data).replace(/[\u200e\u200f]/g, "").replace(/[ \t]*\/\/[ \t]*/g, " ");
    const code = /\\id (\S+)/.exec(src)?.[1].toLowerCase();
    const body = src
      .replace(/\\(f|x|fe|fm)\s[\s\S]*?\\\1\*/g, "") // footnotes, their marks, cross-references
      .replace(/\\fig\s[\s\S]*?\\fig\*/g, "") // pictures and their captions
      .split(/\r?\n/)
      .filter((l) => !/^\\(ms\d?|mr|s\d?|sr|r|sp|qa|cl|iex)(?![a-z0-9])/.test(l)) // headings and editors' notes
      .join("\n");
    const unmark = (s: string) => s.replace(/\\\+?[a-z]+\d*\*/g, "").replace(/\\\+?[a-z]+\d* ?/g, "");
    let ch = "";
    let v = "";
    let title = ""; // \d lines before verse 1: the VPL prints them as part of that verse
    for (const part of body.split(/(\\c \d+|\\v \d+(?:-\d+)?)/)) {
      if (part.startsWith("\\c ")) {
        ch = part.slice(3);
        v = "";
        title = "";
      } else if (part.startsWith("\\v ")) v = part.slice(3).split("-")[0];
      else if (v) out.set(`${code} ${ch}:${v}`, unmark((v === "1" ? title : "") + part));
      else title = part.split(/\r?\n/).filter((l) => l.startsWith("\\d ")).join(" ") + " ";
    }
  }
  return out;
}

/**
 * The Berean Standard Bible comes from its publisher, not eBible.org: eBible's engbsb was still an older edition on
 * 2026-12-28 (about 1,400 verses worded differently). One verse per line, "Genesis 1:1<tab>text"; a verse the
 * translation leaves out has no text and shows as a gap. Returned as VPL lines ("GEN 1:1 text").
 */
const BSB_URL = "https://bereanbible.com/bsb.txt";
/** The file as checked on 2026-12-28 (3rd printing). The file names no printing, so its hash stands for one. */
const BSB_SHA256 = "2ac3af1de52d4e68261cba91d85c320b7eadc6560e830d99e591767b8ff5ca96";
const BSB_BOOKS = (
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos " +
  "jol amo oba jon mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit " +
  "phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev"
).split(" ");

/** VPL lines from the publisher's text; throws unless it has the expected header and all 66 books. */
function parseBsb(text: string) {
  const rows = text.split(/\r?\n/);
  const first = rows.findIndex((r) => r.startsWith("Genesis 1:1\t"));
  if (first < 0) throw new Error("bsb.txt: Genesis 1:1 not found (has the file's layout changed?)");
  if (!rows[first - 1]?.startsWith("Verse\tBerean Standard Bible")) throw new Error("bsb.txt: column header not found");
  const names: string[] = [];
  const lines: string[] = [];
  for (const row of rows.slice(first)) {
    if (!row) continue;
    const m = /^(.+) (\d+:\d+)\t([^\t]*)$/.exec(row);
    if (!m) throw new Error(`bsb.txt: unparseable line: ${row.slice(0, 80)}`);
    if (names[names.length - 1] !== m[1]) names.push(m[1]);
    lines.push(`${(BSB_BOOKS[names.length - 1] ?? "?").toUpperCase()} ${m[2]} ${m[3]}`);
  }
  if (names.length !== BSB_BOOKS.length) throw new Error(`bsb.txt: ${names.length} books, expected ${BSB_BOOKS.length}`);
  if (names[0] !== "Genesis" || names[names.length - 1] !== "Revelation")
    throw new Error(`bsb.txt: runs ${names[0]} to ${names[names.length - 1]}, expected Genesis to Revelation`);
  return lines;
}

/** Downloads (or reads the cached) bsb.txt. A changed file is refused, and not cached, without --new-printing. */
async function bsbLines(force: boolean, newPrinting: boolean) {
  const file = path.join(RAW_DIR, "bsb.txt");
  const download = force || !(await exists(file));
  let bytes: Buffer;
  if (download) {
    console.log(`Downloading ${BSB_URL}`);
    const res = await fetch(BSB_URL);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${BSB_URL}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } else {
    console.log(`Using cached ${path.relative(ROOT, file)}`);
    bytes = await readFile(file);
  }
  const lines = parseBsb(bytes.toString("utf8"));
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== BSB_SHA256) {
    if (!newPrinting)
      throw new Error(`bsb.txt has changed (sha256 ${sha}). Check the printing on berean.bible, then rerun with --new-printing`);
    console.warn(`  bsb.txt is new (sha256 ${sha}): update BSB_SHA256, the printing in the catalog and LICENSES.md, and the tests`);
  }
  if (download) await writeFile(file, bytes);
  return lines;
}

/** Light, meaning-preserving cleanup. Never changes words. */
function cleanText(raw: string, stripBrackets: boolean) {
  let t = raw;
  // KJV / RVR mark translator-supplied words with [brackets] (italics in print).
  if (stripBrackets) t = t.replace(/\[([^\]]*)\]/g, "$1").replace(/[[\]]/g, ""); // also brackets that span verses
  t = t.replace(/[¶]/g, "");
  // Collapse whitespace, but keep the ideographic space (U+3000): the Chinese Union Version puts one before 神 as a mark
  // of reverence ("起初，　神创造天地").
  return t.replace(/[^\S\u3000]+/g, " ").trim();
}

async function main() {
  const [versionId, ...flags] = process.argv.slice(2);
  if (!versionId) throw new Error("usage: tsx scripts/import-ebible.ts <versionId> [--force]");
  const force = flags.includes("--force");

  const catalog = catalogSchema.parse(JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8")));
  const version = catalog.versions.find((v) => v.id === versionId);
  if (!version) throw new Error(`version "${versionId}" not in data/catalog.json`);
  if (!version.import) throw new Error(`version "${versionId}" has no import block`);
  const imp = version.import;
  // One eBible source for the whole Bible, or one per testament (e.g. Greek: LXX OT + TR NT).
  const parts = imp.parts ?? (imp.id ? [{ id: imp.id, collection: undefined }] : []);
  if (!parts.length && imp.provider === "ebible") throw new Error(`version "${versionId}": import needs "id" or "parts"`);

  // Books that belong to this work, with their expected chapter counts and collection (ot/nt/...).
  const books = new Map<string, number>();
  const collectionOf = new Map<string, string>();
  for (const r of catalog.religions)
    for (const c of r.collections)
      for (const it of c.items)
        if (it.work === version.work && it.chapters && !collectionOf.has(it.id)) {
          // A book listed on two shelves (1 Esdras also under the Ethiopian Orthodox canon) keeps its first one.
          books.set(it.id, it.chapters);
          collectionOf.set(it.id, c.id);
        }

  // 1–2. Download (cached), unzip, read each source's VPL lines
  await mkdir(RAW_DIR, { recursive: true });
  const lines: string[] = imp.provider === "bsb" ? await bsbLines(force, flags.includes("--new-printing")) : [];
  for (const part of parts) {
    const zipPath = path.join(RAW_DIR, `${part.id}_vpl.zip`);
    const mended = VPL_MENDED[part.id];
    const stale = !!mended && (await exists(zipPath)) && (await stat(zipPath)).mtime < new Date(mended);
    if (force || stale || !(await exists(zipPath))) {
      const url = `https://ebible.org/Scriptures/${part.id}_vpl.zip`;
      console.log(`Downloading ${url}`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
      await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
    } else {
      console.log(`Using cached ${path.relative(ROOT, zipPath)}`);
    }
    const files = unzipSync(new Uint8Array(await readFile(zipPath)));
    const txtName = Object.keys(files).find((n) => n.endsWith("_vpl.txt"));
    if (!txtName) throw new Error(`no *_vpl.txt in ${part.id}`);
    for (const line of strFromU8(files[txtName]).replace(/^﻿/, "").split(/\r?\n/)) {
      if (part.collection) {
        const code = line.split(" ", 1)[0];
        const book = imp.bookAliases?.[code] ?? VPL_TO_BOOK[code] ?? code.toLowerCase();
        if (collectionOf.get(book) !== part.collection) continue; // take only this part's testament
      }
      lines.push(line);
    }
  }

  resplit(lines, SPLITS[version.id] ?? []);

  // 2b. Verses the VPL cuts short (see VPL_CUTS_VERSES)
  let usfm = new Map<string, string>();
  if (VPL_CUTS_VERSES.has(version.id)) {
    const id = parts[0].id;
    const zipPath = path.join(RAW_DIR, `${id}_usfm.zip`);
    if (force || !(await exists(zipPath))) {
      const url = `https://ebible.org/Scriptures/${id}_usfm.zip`;
      console.log(`Downloading ${url}`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
      await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
    }
    usfm = usfmVerses(unzipSync(new Uint8Array(await readFile(zipPath))));
  }
  let restored = 0;
  const unmatched: string[] = []; // USFM has more than the VPL, but not as "the same words and then more"

  // 3. Parse "GEN 1:1 text"
  type Raw = { book: string; ch: number; v: string; t: string };
  const raws: Raw[] = [];
  const maxSlot = new Map<string, number>(); // "book ch" -> highest verse slot in the source (incl. empty)
  const skippedBooks = new Map<string, number>();
  let emptySlots = 0;
  let skippedRanges = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const m = /^(\S+) (\d+):(\d+[a-z]?) ?(.*)$/.exec(line);
    if (!m) throw new Error(`unparseable line: ${line.slice(0, 80)}`);
    const [, code, chS, v, rawText] = m;
    let book = imp.bookAliases?.[code] ?? VPL_TO_BOOK[code] ?? code.toLowerCase();
    let ch = Number(chS);
    for (const mv of imp.chapterMoves ?? [])
      if (mv.book === book && ch >= mv.fromChapter) {
        book = mv.toBook;
        ch += mv.offset;
      }
    if (!books.has(book)) {
      skippedBooks.set(code, (skippedBooks.get(code) ?? 0) + 1);
      continue;
    }
    if ((imp.skipChapters ?? []).some((r) => r.book === book && ch >= r.from && ch <= (r.to ?? 999))) {
      skippedRanges++; // reordered relative to the reference grid; shown as a gap until a reorder table exists
      continue;
    }
    const k = `${book} ${ch}`;
    maxSlot.set(k, Math.max(maxSlot.get(k) ?? 0, parseInt(v)));
    let src = rawText;
    const whole = usfm.get(`${VPL_TO_BOOK[code] ?? code.toLowerCase()} ${chS}:${v}`); // USFM ids match ours
    if (whole !== undefined) {
      // Only ever adds to the end of the VPL's words; any other difference keeps the VPL.
      const bare = (s: string) => s.replace(/[\s¶\u200e\u200f]/g, "");
      if (bare(whole).startsWith(bare(src)) && bare(whole) !== bare(src)) {
        src = whole;
        restored++;
      } else if (bare(whole).length > bare(src).length) unmatched.push(`${code} ${chS}:${v}`);
    }
    if (SONG_FROM_USFM.has(version.id) && code === "SOL" && whole !== undefined) src = whole;
    for (const [re, to] of SOURCE_CLEAN[version.id] ?? []) src = typeof to === "string" ? src.replace(re, to) : src.replace(re, to);
    let t = cleanText(src, !!version.import.stripBrackets);
    for (const [ref, from, to] of FIXES[version.id] ?? [])
      if (ref === `${code} ${chS}:${v}`) {
        if (!t.includes(from)) throw new Error(`${version.id} ${ref}: fix not found: ${from}`);
        t = t.replace(from, to);
      }
    if (!t) {
      emptySlots++; // source omits this verse (or moved it) — the reader shows a gap
      continue;
    }
    raws.push({ book, ch, v, t });
  }

  // 3b. Apply the reviewed versification mapping (data/versification/<version>.json), if any.
  //     Source verse slot -> canonical "book c:v" or "book c:v-w" / "book c:v-c2:w" (one cell spanning several).
  const mapFile = path.join(ROOT, "data", "versification", `${version.id}.json`);
  let vmap: Record<string, string> = {};
  if (!flags.includes("--no-map") && (await exists(mapFile))) {
    vmap = JSON.parse(await readFile(mapFile, "utf8")).map;
    console.log(`Applying versification map (${Object.keys(vmap).length} slots) from ${path.relative(ROOT, mapFile)}`);
  }
  type Cell = { book: string; ch: number; v: string; toCh?: number; toV?: string; texts: string[]; src: { ch: number; v: string }[] };
  const cells = new Map<string, Cell>();
  const mapped = Object.keys(vmap).length > 0;
  const setAside = new Map<string, number>(); // "book ch" -> verses set aside for the Apocrypha section
  const extrasAfter = new Map<string, number>(); // anchor -> number of extra verses already placed after it
  for (const r of raws) {
    let target = vmap[`${r.book} ${r.ch}:${r.v}`] ?? `${r.book} ${r.ch}:${r.v}`;
    if (target === "(apocrypha)" || (mapped && r.ch > (books.get(r.book) ?? 0) && !vmap[`${r.book} ${r.ch}:${r.v}`])) {
      // Whole chapters with no counterpart in the canonical grid (Psalm 151, Greek additions to Esther/Daniel…):
      // kept out of the book view; they belong in the Apocrypha & Deuterocanon collection (Phase 4).
      const k = `${r.book} ${r.ch}`;
      setAside.set(k, (setAside.get(k) ?? 0) + 1);
      continue;
    }
    // "book c:v+" = a verse with no canonical counterpart, shown as an extra row after canonical c:v (v "17a", "17b"…)
    const extra = /^(\S+) (\d+):(\d+)\+$/.exec(target);
    if (extra) {
      const n = extrasAfter.get(target) ?? 0;
      extrasAfter.set(target, n + 1);
      const suffix = n < 26 ? String.fromCharCode(97 + n) : String.fromCharCode(97 + Math.floor(n / 26) - 1) + String.fromCharCode(97 + (n % 26));
      target = `${extra[1]} ${extra[2]}:${extra[3]}${suffix}`;
    }
    const m = /^(\S+) (\d+):(\d+[a-z]{0,2})(?:-(?:(\d+):)?(\d+[a-z]?))?$/.exec(target);
    if (!m) throw new Error(`bad mapping target "${target}" for ${r.book} ${r.ch}:${r.v}`);
    const [, book, ch, v, toCh, toV] = m;
    let cell = cells.get(target);
    if (!cell) {
      cell = { book, ch: Number(ch), v, texts: [], src: [] };
      if (toV) {
        cell.toV = toV;
        cell.toCh = toCh ? Number(toCh) : Number(ch);
      }
      cells.set(target, cell);
    }
    cell.texts.push(r.t);
    cell.src.push({ ch: r.ch, v: r.v });
  }

  let merged = 0;
  const chapters = new Map<string, Map<number, Chapter["verses"]>>();
  const put = (book: string, ch: number, verse: Chapter["verses"][number]) => {
    const byCh = chapters.get(book) ?? new Map();
    chapters.set(book, byCh);
    const list = byCh.get(ch) ?? [];
    byCh.set(ch, list);
    const existing = list.find((x: { v: string }) => x.v === verse.v);
    if (existing) {
      // Two source verses landed on one canonical slot (mixed shifted/identity mapping): keep both texts in one cell.
      // A real verse always wins over a continuation marker ("↑ see v. X") from an overlapping span.
      if (verse.cont) return;
      if (existing.cont) {
        Object.assign(existing, verse);
        delete existing.cont;
        return;
      }
      existing.t = `${existing.t} ${verse.t}`;
      existing.n = `${existing.n ?? existing.v}+${verse.n ?? verse.v}`;
      merged++;
      return;
    }
    list.push(verse);
  };
  let verseCount = 0;
  for (const c of cells.values()) {
    const canonLabel = c.toV ? `${c.v}–${c.toCh !== c.ch ? `${c.toCh}:` : ""}${c.toV}` : c.v;
    // Source label: consecutive verses as a range ("3–5"), non-adjacent ones listed ("34, 37").
    const runs: { a: { ch: number; v: string }; b: { ch: number; v: string } }[] = [];
    for (const s of c.src) {
      const last = runs[runs.length - 1];
      const next = last && /^\d+$/.test(last.b.v) && /^\d+$/.test(s.v) &&
        ((s.ch === last.b.ch && parseInt(s.v) === parseInt(last.b.v) + 1) || (s.ch === last.b.ch + 1 && s.v === "1"));
      if (next) last.b = s;
      else runs.push({ a: s, b: s });
    }
    let prevCh = c.ch;
    const ref = (s: { ch: number; v: string }) => {
      const out = s.ch === prevCh ? s.v : `${s.ch}:${s.v}`;
      prevCh = s.ch;
      return out;
    };
    const srcLabel = runs.map((r) => (r.a === r.b ? ref(r.a) : `${ref(r.a)}–${ref(r.b)}`)).join(", ");
    put(c.book, c.ch, {
      v: c.v,
      t: c.texts.join(" "),
      ...(c.toV ? { to: c.toCh !== c.ch ? `${c.toCh}:${c.toV}` : c.toV } : {}),
      ...(srcLabel !== canonLabel ? { n: srcLabel } : {}),
    });
    verseCount += c.src.length;
    // Continuation slots for the other canonical verses this cell covers.
    if (c.toV) {
      const cont = `${c.ch}:${c.v}`;
      const start = parseInt(c.v) + 1;
      if (c.toCh === c.ch) {
        for (let i = start; i <= parseInt(c.toV); i++) put(c.book, c.ch, { v: String(i), t: "", cont });
      } else {
        if (c.toCh !== c.ch + 1) throw new Error(`span ${c.book} ${cont}-${c.toCh}:${c.toV} crosses more than one chapter`);
        const last = maxSlot.get(`${c.book} ${c.ch}`) ?? start - 1;
        for (let i = start; i <= last; i++) put(c.book, c.ch, { v: String(i), t: "", cont });
        for (let i = 1; i <= parseInt(c.toV); i++) put(c.book, c.toCh!, { v: String(i), t: "", cont });
      }
    }
  }
  for (const byCh of chapters.values())
    for (const list of byCh.values()) list.sort((a, b) => parseInt(a.v) - parseInt(b.v) || a.v.localeCompare(b.v));
  if (skippedRanges) console.log(`  ${skippedRanges} verse(s) in reordered sections left out (see import.skipChapters)`);
  if (restored) console.log(`  ${restored} verse(s) the VPL cut short, read whole from the USFM`);
  if (unmatched.length)
    console.warn(`  CHECK ${unmatched.length} verse(s) longer in the USFM but not matching the VPL (VPL kept): ${unmatched.slice(0, 8).join(", ")}`);
  if (merged) console.log(`  ${merged} slot(s) shared by two source verses (combined in one cell)`);
  if (emptySlots) console.log(`  ${emptySlots} empty verse slot(s) in source (shown as gaps)`);
  if (setAside.size)
    console.log(`  set aside for the Apocrypha section: ${[...setAside].map(([k, n]) => `${k} (${n} v.)`).join(", ")}`);
  if (extrasAfter.size) console.log(`  ${[...extrasAfter.values()].reduce((a, b) => a + b, 0)} extra verse(s) with no KJV counterpart shown as extra rows`);

  // 4. Write chapter files (wipe old output first so removed chapters don't linger)
  const outDir = path.join(TEXT_DIR, version.work, version.id);
  await rm(outDir, { recursive: true, force: true });
  const index: Record<string, number[]> = {};
  let chapterCount = 0;
  for (const [book, byCh] of chapters) {
    await mkdir(path.join(outDir, book), { recursive: true });
    const nums = [...byCh.keys()].sort((a, b) => a - b);
    index[book] = [];
    for (const n of nums) {
      const chapter: Chapter = chapterSchema.parse({
        work: version.work,
        version: version.id,
        book,
        chapter: n,
        verses: byCh.get(n),
      });
      // One verse per line keeps git diffs readable.
      const body =
        `{"work":${JSON.stringify(chapter.work)},"version":${JSON.stringify(chapter.version)},` +
        `"book":${JSON.stringify(book)},"chapter":${n},"verses":[\n` +
        chapter.verses.map((x) => JSON.stringify(x)).join(",\n") +
        "\n]}\n";
      await writeFile(path.join(outDir, book, `${n}.json`), body);
      index[book].push(chapter.verses.length);
      chapterCount++;
    }
  }
  // Chapters with no verses because the source section was left out: write an explanatory placeholder.
  for (const r of imp.skipChapters ?? []) {
    const n = books.get(r.book) ?? 0;
    for (let ch = 1; ch <= n; ch++) {
      if (chapters.get(r.book)?.has(ch)) continue;
      await mkdir(path.join(outDir, r.book), { recursive: true });
      const empty = chapterSchema.parse({ work: version.work, version: version.id, book: r.book, chapter: ch, verses: [], note: r.reason });
      await writeFile(path.join(outDir, r.book, `${ch}.json`), JSON.stringify(empty) + "\n");
      chapterCount++;
    }
  }
  await writeFile(path.join(outDir, "index.json"), JSON.stringify({ version: version.id, verseCounts: index }) + "\n");

  console.log(`${version.abbr}: ${chapters.size} books, ${chapterCount} chapters, ${verseCount} verses → ${path.relative(ROOT, outDir)}`);
  if (skippedBooks.size)
    console.log(`  skipped (not in catalog yet): ${[...skippedBooks.keys()].join(" ")}`);
  const missing = [...books.keys()].filter((b) => !chapters.has(b));
  if (missing.length) console.warn(`  MISSING books: ${missing.join(" ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
