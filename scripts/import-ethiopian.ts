/**
 * The Ethiopian Orthodox canon, batch 1 (roadmap, approved on the hub fcddac99): four public-domain English
 * translations of books in the Ethiopian "broader canon" that the site did not have yet.
 *
 *   Jubilees              R. H. Charles (SPCK 1917), Internet Sacred Text Archive (archive.sacred-texts.com/bib/jub/)
 *   Testament of Our Lord  James Cooper & A. J. Maclean (T. & T. Clark 1902), archive.org cu31924029296170 (OCR text)
 *   Epistle of the Apostles M. R. James, The Apocryphal New Testament (1924), earlychristianwritings.com
 *   Ethiopic Didascalia    J. M. Harden (SPCK 1920), archive.org cu31924096083336 (OCR text)
 *
 * The downloads are kept in data/raw/ethiopian/<name>/ (git-ignored) and are only read as text here.
 * Fetch them once by hand (≤ 1 request a second); this script does not download:
 *   data/raw/ethiopian/jubilees/jub00.htm … jub87.htm   (archive.sacred-texts.com/bib/jub/)
 *   data/raw/ethiopian/testament-our-lord/cu31924029296170_djvu.txt
 *   data/raw/ethiopian/epistle-apostles/apostolorum.html
 *   data/raw/ethiopian/didascalia/cu31924096083336_djvu.txt
 *
 *   npx tsx scripts/import-ethiopian.ts [jubilees|epistle|didascalia|testament]   (no argument: all four)
 *
 * The OCR texts lose their page headers, page numbers, footnotes (and footnote markers), line-break hyphens and the
 * editors' introductions, notes and indexes; the translators' chapter headings are kept as chapter titles.
 * scripts/check-ethiopian.ts compares the result with the OCR text and lists anything doubtful.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";
import { namedEntity } from "./lib/sacred-texts";
import { RETYPED } from "./lib/didascalia-retyped";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "ethiopian");
const OUT = path.join(ROOT, "data", "texts");

type Verse = { v: string; t: string };
type Chap = { chapter: number; verses: Verse[]; title?: string; note?: string };

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const roman = (r: string) => [...r.toUpperCase()].reduce((acc, c, i, a) => (ROMAN[c] < (ROMAN[a[i + 1]] ?? 0) ? acc - ROMAN[c] : acc + ROMAN[c]), 0);

const tidy = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?)\]])/g, "$1")
    .replace(/([([])\s+/g, "$1")
    .trim();

async function writeBook(work: string, version: string, book: string, chapters: Chap[]) {
  const dir = path.join(OUT, work, version, book);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  let verses = 0;
  for (const c of chapters) {
    const data = chapterSchema.parse({ work, version, book, chapter: c.chapter, ...(c.title ? { title: c.title } : {}), ...(c.note ? { note: c.note } : {}), verses: c.verses });
    const head = { work, version, book, chapter: c.chapter, ...(data.title ? { title: data.title } : {}), ...(data.note ? { note: data.note } : {}) };
    const json = JSON.stringify(head).slice(0, -1);
    await writeFile(path.join(dir, `${c.chapter}.json`), `${json},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
    verses += c.verses.length;
  }
  console.log(`${work}/${version}/${book}: ${chapters.length} chapters, ${verses} verses`);
}

// ─────────────────────────────────────────── Jubilees (sacred-texts HTML) ───────────────────────────────────────────

const ENT: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
const CP1252: Record<number, string> = { 145: "‘", 146: "’", 147: "“", 148: "”", 150: "–", 151: "—" };
const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => CP1252[Number(n)] ?? String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n: string) => ENT[n] ?? namedEntity(n) ?? m);

/** Title-case words of a heading only where needed: Charles' headings are already in normal case. */
async function jubilees() {
  const dir = path.join(RAW, "jubilees");
  // jub11 = Prologue, jub12 … jub87 = the text (sections; a chapter may span pages and a page several chapters).
  let text = "";
  for (let n = 11; n <= 87; n++) {
    let h = await readFile(path.join(dir, `jub${String(n).padStart(2, "0")}.htm`), "utf8");
    h = h.slice(h.indexOf("<HR>") + 4); // after the page header
    const end = h.search(/<HR>\s*<H3 ALIGN="CENTER">Footnotes<\/H3>|<p><HR>\s*<CENTER>|<HR>\s*<CENTER>|<\/div>\s*<script|<HR>\s*<nav/i);
    if (end < 0) throw new Error(`jub${n}: end of text not found`);
    h = h.slice(0, end);
    h = h.replace(/<script[\s\S]*?<\/script>/gi, " ");
    h = h.replace(/<TABLE[\s\S]*?<\/TABLE>/gi, " "); // the margin dates (Anno Mundi)
    h = h.replace(/<A NAME="page_[^"]*">[\s\S]*?<\/A>/gi, " "); // page numbers
    h = h.replace(/<A NAME="fr_\d+"><\/A><A HREF="[^"#]*#fn_\d+">[\s\S]*?<\/A>/gi, " "); // footnote markers
    h = h.replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, " "); // the book title
    // Section headings ("Paradise and the Fall (iii. 1-35; cf. Gen. ii. 4-iii.)."), with their range line if separate.
    h = h.replace(/<h3[^>]*>([\s\S]*?)<\/h3>(\s*<p align="center">([\s\S]*?)<\/p>)?/gi, (_, a: string, _b, c?: string) => ` \u0002${a}${c ? ` ${c}` : ""}\u0002 `);
    h = h.replace(/<br\s*\/?>/gi, " ").replace(/<\/p>/gi, " \u0003 ").replace(/<[^>]+>/g, " ");
    text += " " + decode(h);
  }
  text = text
    .replace(/†/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/\[paragraph continues\]/gi, " ") // sacred-texts' page-break marker
    .replace(/\b\d{3,4}(?: \(\?\d{3,4}\))? I? ?A\.M\./g, " ") // a margin date outside its table
    // Slips in the transcription: chapter 6 ("V1."), 13:3 (its number lost), 22:26 ("26:"), 25:10 ("19.").
    .replace(/(?<=\s)V1\.(?=\s)/, "VI.")
    .replace(/to the lofty oak\.\s+\. And the Lord said/, "to the lofty oak. 3. And the Lord said")
    .replace("blessing him. 26: And the two", "blessing him. 26. And the two")
    .replace("unto the mountain . . . 3 Bethel", "unto the mountain . . . Bethel") // 13:5, a footnote number in the text
    .replace(/after Hebron\.\s+11 And it came to pass/, "after Hebron. 13. And it came to pass") // 13:13 printed "11"
    .replace(/seen his sons 3 and had not died childless\.\s+\. And he remembered/, "seen his sons and had not died childless. 3. And he remembered") // 17:3
    .replace("as my brother hath done. 19. Fear not, mother", "as my brother hath done. 10. Fear not, mother")
    .replace(/(?<=\s)(\d{1,2}) \.(?=\s)/g, "$1."); // "20 . And"

  // Headings: "Title (i. 27-29)." → title + the chapter the section starts in.
  const headings: { title: string; ch: number; at: number }[] = [];
  text = text.replace(/\u0002([\s\S]*?)\u0002/g, (_, raw: string, at: number) => {
    const s = tidy(raw);
    const m = /^(.*?)\s*\(\s*([ivxl]+)\.\s*\d/i.exec(s);
    const title = tidy(
      (m ? m[1] : s)
        .replace(/\s*\(cf\.[^)]*\)/g, "")
        .replace(/[.:;]+$/, "")
        .replace("Death of Adam and Gain", "Death of Adam and Cain"), // a typo in the transcription
    );
    // "(xvi. 15-18)" in the transcription for the section that is xvii. 15-18.
    headings.push({ title, ch: /^Mastêmâ proposes/.test(title) ? 17 : m ? roman(m[2]) : 0, at });
    return " \u0004 ";
  });

  // [before the first heading] [Prologue] [the text…]
  if (headings[0]?.title !== "Prologue") throw new Error(`Jubilees: first heading is ${headings[0]?.title}`);
  headings.shift();
  const [, prologueRaw, ...rest] = text.split("\u0004");
  const prologue = tidy(prologueRaw.replace(/\u0003/g, " ")).replace(/^THIS is/, "This is");
  const body = rest
    .join(" ")
    .replace(/\u0003/g, " ")
    // A verse number lost where a footnote mark stood leaves a lone full stop: '… the other.". And for this reason' (4:6).
    // (Not the last dot of a ". . ." gap: "unto the mountain . . . Bethel", 13:5.)
    .replace(/(?<=[^.\s]\.|[!?"”’)])(\s+)\.(?=\s+[A-Z])/g, "$1\u0005")
    .replace(/\bNOW\b/g, "Now") // 13:12, a small-capital word in the transcription
    .replace(/(?<=\s)25\.( \.){3,}/, "25. . . . .") // 13:25 starts with a gap in the text
    .replace(/(?<=\s)21, For, owing/, "21. For, owing"); // 22:21

  // Verses: "1. And it came …", chapter starts "II. And …" (roman numeral) — chapter 1 starts at "1.".
  // A number without its full stop counts only where it is the next verse and a sentence has just ended ("… a sign. 15 And").
  const re = /(?<![\w.])(?:([IVXL]{1,7})\.|(\d{1,2})(\.)?|(\u0005))\s+(?=[A-Z‘“"'(\[]|\. \.)/g;
  const chapters: Chap[] = [];
  let ch = 1;
  let expect = 1;
  let cur: Chap = { chapter: 1, verses: [] };
  let last = 0;
  let lastV = "";
  const flush = (until: number) => {
    if (lastV) cur.verses.push({ v: lastV, t: tidy(body.slice(last, until)) });
  };
  for (const m of body.matchAll(re)) {
    if (m[1]) {
      const n = roman(m[1]);
      if (n !== ch + 1) continue; // "I." inside a sentence ("I. Enoch")
      flush(m.index!);
      chapters.push(cur);
      ch = n;
      cur = { chapter: ch, verses: [] };
      lastV = "1";
      expect = 2;
      last = m.index! + m[0].length;
      continue;
    }
    let n = m[4] ? expect : Number(m[2]);
    const dot = !!m[3] || !!m[4];
    if (!dot && (n !== expect || !/[.:;!?"”’)]\s*$/.test(body.slice(Math.max(0, m.index! - 3), m.index!)))) continue;
    if (dot && n !== expect && n !== expect + 1 && Number(String(n).split("").reverse().join("")) === expect) n = expect; // "32." for 23 (3:23)
    if (n !== expect && n !== expect + 1) continue; // a number in the text ("7. …" in a list), not the next verse
    if (n === expect + 1) console.warn(`  Jubilees ${ch}: verse ${expect} not numbered in the source`);
    flush(m.index!);
    lastV = String(n);
    expect = n + 1;
    last = m.index! + m[0].length;
  }
  flush(body.length);
  chapters.push(cur);

  for (const c of chapters) {
    const hs = headings.filter((h) => h.ch === c.chapter);
    if (hs.length) c.title = hs.map((h) => h.title).join(" · ");
  }
  chapters[0].note = `Prologue: ${prologue}`;
  if (chapters.length !== 50) throw new Error(`Jubilees: ${chapters.length} chapters, expected 50`);
  await writeBook("jubilees", "charles-jub", "jub", chapters);
}

// ─────────────────────────────────────────── Epistle of the Apostles (HTML) ───────────────────────────────────────────

async function epistle() {
  const h = await readFile(path.join(RAW, "epistle-apostles", "apostolorum.html"), "utf8");
  const start = h.search(/<P>\s*1 The book which/);
  const end = h.search(/<p[^>]*>Go to the <a[^>]*>Chronological List/);
  if (start < 0 || end < 0) throw new Error("Epistle: text not found");
  const paras = h
    .slice(start, end)
    .split(/<P>/i)
    .map((p) => tidy(decode(p.replace(/<[^>]+>/g, " "))))
    .filter(Boolean);
  // James's notes on the manuscripts between the paragraphs ("Here begins the Coptic text.", "(Copt. resumes.)").
  const MS_NOTE = /^\(?(Here begins the Coptic text|Copt\. begins again|Six leaves lost in Copt|Copt\. resumes|Copt\. defective)[^)]*\)?\.?\)?$/;
  const chapters: Chap[] = [];
  let expect = 1;
  for (const p of paras) {
    if (MS_NOTE.test(p)) continue;
    // Chapter numbers start a paragraph or stand inside one ("… good words unto you. 21 For verily …").
    const parts: { n?: number; t: string }[] = [];
    let rest = p;
    for (;;) {
      const re = new RegExp(`(^|[.:;?!"”’)] )(${expect}|${expect === 35 ? 85 : expect}) (?=[A-Z(])`); // "85" = 35 (a typo in the source)
      const m = re.exec(rest);
      if (!m) break;
      const at = m.index + m[1].length;
      if (at > 0) parts.push({ t: rest.slice(0, at) });
      rest = rest.slice(at + m[2].length + 1);
      parts.push({ n: expect, t: "" });
      expect++;
    }
    parts.push({ t: rest });
    for (const x of parts) {
      if (x.n) {
        chapters.push({ chapter: x.n, verses: [] });
        continue;
      }
      // The same kind of note inside a paragraph; his variant readings ("(sent me, Eth.)") stay.
      const t = tidy(
        x.t.replace(
          /\s*\((?:Here the Latin omits[^)]*|gap in Copt\.: Eth\. continues|Copt\. resumes[^)]*|In Copt\. and Eth\. the general sense[^)]*)\)/g,
          " ",
        ),
      );
      if (!t) continue;
      const c = chapters[chapters.length - 1];
      if (!c) throw new Error(`Epistle: text before chapter 1: ${t.slice(0, 40)}`);
      // One verse per paragraph of the source (a chapter number inside a paragraph starts a new one).
      c.verses.push({ v: String(c.verses.length + 1), t });
    }
  }
  if (chapters.length !== 51) throw new Error(`Epistle: ${chapters.length} chapters, expected 51`);
  await writeBook("epistle-apostles", "james-epap", "epap", chapters);
}

// ─────────────────────────────────────────── OCR texts (archive.org djvu.txt) ───────────────────────────────────────────

/** Sigla and references that mark a footnote, not the translation ("P adds", "Lit.", "Mt 5, 28", "S.: worlds"). */
const SIGLA =
  /(?:^|[\s(;,])(?:P|Pl|Po|AC|A\.C|Eth|Lit|MS|MSS|Cf|cf|om|omits|omit|adds|inserts|Add|LXX|Arab|Syr|Copt|Lagarde|Codex|Rahmani|Funk|Platt|Gibson|Dillmann)(?=[\s.:,;)]|$)|(?:^|\s)(?:[A-EMS]\.){1,2}:|\b(?:[1-3]\s?)?(?:Gn|Ex|Lv|Nu|Dt|Ps|Prov|Isa|Jer|Ezek|Dn|Si|Job|Mt|Mk|Lk|Jn|Rom|Cor|Gal|Eph|Phil|Col|Heb|Matt|Thess|Tim|Tit|St)\.?\s+[\divxl]+[,.]|\b[ivxl]{1,5}\.\s?\d{1,2}\b|\b\d{1,3},\s?\d{1,3}\b|See Add|in loco|\bsic\b|\bOr:/g;

/** One line of a footnote: a siglum with what it adds or omits, a "Lit." or "Cf." note, a bare Bible reference. */
const FOOT_LINE =
  /^\W{0,3}[\d!?]{0,3}\W{0,2}\s*(?:(?:P|Pl|Po|Pi|[A-E]{1,3}|S|M|(?:[A-EMS]\.\s?){1,2})\.?:?\s+(?:adds|add|omits|omit|omts|reads|read|has|have|inserts|translates|om\.)\b|(?:[A-EMS]\.){1,2}:|Lit\.|Cf\.|See (?:Add|note|p\.)|Or[:,]\s|(?:[1-3]\s?)?[A-Z][a-z]{0,3}\.?\s+[ivxl\d]+[,.]\s*\d)/;

/** Starts like a footnote: its number (read as a digit, *, ®, ', “ …) and then a siglum or a reference. */
const FOOT_START =
  /^[‘“"'(]{0,2}\s?[\d!?*®°%#]{0,3}\s*(?:(?:P|Pl|Po|Pi)\b[.:]?\s|(?:[A-E]{1,2}|S|M)(?:\.:?|:)\s|Lit\b|Cf\.|See (?:Add|note|p\.)|Or[,:]\s|Eth\.|(?:[1-3]\s?)?(?:Ps|Mt|Mk|Lk|Jn|St)\.?\s+[\divxl])/;

/** Is this paragraph a footnote (or several)? `trailing`: it comes after the page's text, where any marker start counts. */
function footnoteLike(lines: string[], trailing: boolean, columns = false): boolean {
  const text = lines.join(" ");
  const alpha = (text.match(/[A-Za-z]/g) ?? []).length;
  if (alpha < 15 && trailing) return true; // stray marks, signatures, "Sa", "pm"
  const first = lines[0] ?? "";
  if (/^C[A-Za-z]{5,6}S?\s+[\dIVXLxivl]/.test(first)) return false; // a chapter heading
  if (/^[[({]\s*(?:AC\.?\s*)?f?[ivxl]{1,4}\b/.test(first)) return false; // Harden's section reference: "[ii., 5.]", "(AC. i.]"
  if (trailing && /^[^A-Za-z\s[({“"‘'—_-]/.test(first)) return true;
  if (FOOT_START.test(first) || FOOT_LINE.test(first)) return true;
  const sig = (text.match(SIGLA) ?? []).length;
  if (/^[^A-Za-z\s[({—_-]/.test(first) && sig >= 1) return true; // "“ In AC the clause …", "?? Obviously … AC …"
  if (/^[®°*%#§¶•]/.test(first)) return true; // a footnote number read as a symbol
  if (/^[‘“"']?\d{1,3}\s?[-–]?\s?[A-Z]/.test(first)) return true; // "“2 Such is the meaning …", "12-The end of this sentence"
  if (sig / lines.length >= (trailing ? 0.4 : 0.6)) return true;
  if (trailing && lines.length <= 2 && sig >= 1) return true;
  // Footnotes set in two columns (Harden): short lines, where the text's lines are full (~50 letters).
  if (columns && /[a-z]/.test(text)) {
    const avg = lines.reduce((n, l) => n + l.length, 0) / lines.length;
    if (trailing && avg < 38 && lines.length <= 8 && (sig >= 1 || footStart(lines[0]))) return true;
    if (avg < 34 && sig >= 1) return true;
  }
  return false;
}

/** Starts like a footnote: a marker (digit, symbol, or a quote with one), a siglum, a reference. */
const footStart = (l: string) =>
  FOOT_LINE.test(l) || FOOT_START.test(l) || /^[^A-Za-z\s[({“"‘'—_-]/.test(l) || /^[‘“"']\s?[\d®°*©™§%#!?]{1,3}\s?\S/.test(l) || /^\W{0,2}\d{1,3}\s+[A-Z]/.test(l);

type Page = { lines: string[]; n: number };

/**
 * Split OCR text into pages at running heads and drop the footnotes: the paragraphs after the page's text (blocks are
 * separated by blank lines), any paragraph elsewhere on the page that is plainly a footnote, and footnote lines run on
 * below a paragraph. Returns the text lines in order, with "" for a paragraph break and "\f" for a page break.
 */
function stripPages(raw: string, isHead: (l: string) => boolean, log: string[], columns = false): string[] {
  const lines = raw.replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+$/, ""));
  const pages: Page[] = [];
  let cur: string[] = [];
  for (const l of lines) {
    if (isHead(l.trim())) {
      pages.push({ lines: cur, n: pages.length });
      cur = [];
    } else cur.push(l);
  }
  pages.push({ lines: cur, n: pages.length });
  const out: string[] = [];
  for (const p of pages) {
    const paras: string[][] = [];
    let b: string[] = [];
    for (const l of p.lines) {
      const t = l.trim();
      if (!t) {
        if (b.length) paras.push(b);
        b = [];
        continue;
      }
      if ((t.match(/[A-Za-z]/g) ?? []).length < 3 && !/^[ivxlIVXL]+\.?$/.test(t)) {
        if (/\S/.test(t)) log.push(`p${p.n} junk line: ${t}`);
        continue; // page numbers, signature marks, specks
      }
      b.push(t);
    }
    if (b.length) paras.push(b);
    let k = paras.length;
    while (k > 0 && footnoteLike(paras[k - 1], true, columns)) k--;
    for (const x of paras.slice(k)) log.push(`p${p.n} dropped: ${x.join(" / ").slice(0, 200)}`);
    for (const x of paras.slice(0, k)) {
      if (footnoteLike(x, false, columns)) {
        log.push(`p${p.n} dropped (mid-page): ${x.join(" / ").slice(0, 200)}`);
        continue;
      }
      // Footnote lines run on below the paragraph's last line (the last paragraph of a page only: a footnote never
      // stands between two paragraphs of text).
      const footLine = (l: string) =>
        FOOT_LINE.test(l) || FOOT_START.test(l) || /^[^A-Za-z\s[({“"‘'—_-]/.test(l) || /^\W{0,2}\d{1,3}\s+[A-Z]/.test(l) || (l.match(SIGLA) ?? []).length > 0;
      if (x === paras[k - 1]) {
        // The page's last paragraph: cut at the first line that starts a footnote, when what follows has sigla.
        const at = x.findIndex((l, i) => i > 0 && footStart(l) && x.slice(i).some((y) => (y.match(SIGLA) ?? []).length > 0));
        if (at > 0) for (const l of x.splice(at)) log.push(`p${p.n} dropped line: ${l}`);
        while (x.length > 1 && footLine(x[x.length - 1])) log.push(`p${p.n} dropped line: ${x.pop()}`);
      }
      else while (x.length > 1 && (FOOT_LINE.test(x[x.length - 1]) || FOOT_START.test(x[x.length - 1]))) log.push(`p${p.n} dropped line: ${x.pop()}`);
      out.push(...x, "");
    }
    out.push("\f");
  }
  return out;
}

/** Words seen in the OCR text, for deciding "com- mandments" → "commandments" but "joint- heirs" → "joint-heirs". */
function wordIndex(text: string) {
  const plain = new Set<string>();
  const hyph = new Set<string>();
  for (const m of text.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)) {
    const w = m[0].toLowerCase();
    if (w.includes("-")) hyph.add(w);
    else plain.add(w);
  }
  return { plain, hyph };
}

/**
 * Join the lines of a paragraph list into paragraphs: line-break hyphens resolved; a paragraph broken by a page
 * (no full stop at the end, or the next starting in lower case) joined again.
 */
function paragraphs(lines: string[], words: ReturnType<typeof wordIndex>): string[] {
  const paras: string[] = [];
  let buf = "";
  let pageBreak = false;
  const push = () => {
    if (!buf.trim()) return;
    const t = buf.trim();
    const prev = paras[paras.length - 1];
    // Continue the paragraph across a page or a blank line when the sentence is not finished.
    if (prev !== undefined && (pageBreak || /^[a-z]/.test(t)) && (!/[.!?:”"’)]$/.test(prev) || /^[a-z]/.test(t))) paras[paras.length - 1] = joinLine(prev, t, words);
    else paras.push(t);
    buf = "";
    pageBreak = false;
  };
  for (const l of lines) {
    if (l === "\f") {
      push();
      pageBreak = true;
      continue;
    }
    if (!l) {
      push();
      continue;
    }
    buf = buf ? joinLine(buf, l, words) : l;
  }
  push();
  return paras;
}

function joinLine(a: string, b: string, words: ReturnType<typeof wordIndex>): string {
  const m = /([A-Za-z]+)-\s*$/.exec(a);
  if (!m) return `${a} ${b}`;
  const n = /^([A-Za-z]+)/.exec(b);
  if (!n) return `${a}${b}`;
  const joined = (m[1] + n[1]).toLowerCase();
  const hy = `${m[1]}-${n[1]}`.toLowerCase();
  // Keep the hyphen only when the text writes it so elsewhere and never as one word ("joint-heirs").
  const keep = words.hyph.has(hy) && !words.plain.has(joined);
  return keep ? `${a.replace(/-\s*$/, "-")}${b}` : `${a.replace(/-\s*$/, "")}${b}`;
}

/**
 * Footnote markers left in the text by the OCR: superscript numbers read as ® ° * ? ! ’ or digits, attached to a word
 * or standing alone ("handled ® by", "city? of", "it?° is", "fulfil 7? the", "heart.’’?4 And"), and other specks.
 * `numbers`: also drop standalone numbers (Harden writes numbers in words, so a bare "7" is a footnote mark).
 */
function stripMarkers(t: string, log: string[], numbers = false): string {
  let s = t
    .replace(/(?<=\s|^)©(?=\s+[a-z])/g, "O") // "why will ye die, © house of Israel"
    .replace(/[®°™*}{|§¢>¥$@#%\=+_«»¶•©]+/g, " ")
    .replace(/(?<=\s)([“‘])\s+(?=[A-Za-z])/g, "$1") // "“ Break thy bread"
    .replace(/(?<=[A-Za-z,.;:!?’”")\]])\d{1,3}(?=[\s,.;:’”"!?]|$)/g, "") // "Deuteronomy,4" → "Deuteronomy,"
    .replace(/(?<=[”’"])[?!]+(?=\s|$)/g, "") // "heart.’’? And" (a real question mark comes before the quote)
    .replace(/\?(?=[\d!'’‘"“”])[\d!'’‘]*/g, "") // "it?° is": a digit or quote after it
    .replace(/(?<=[A-Za-z,])\?(?=\s+[a-z(])/g, "") // "those? generations" (a real question is followed by a capital: "ask for? And")
    .replace(/(?<=\S)\?\d+/g, "") // "?4"
    .replace(/(?<=[a-z,;])‘(?=\s)/g, "") // "For‘ thou"
    .replace(/(?<=[a-z])!’(?=\s+[a-z])/g, "") // "do!’ his"
    .replace(/(?<=[a-rt-z])’(?=\s+[a-z])/g, "") // "staring’ neither" (but "Apostles’ doctrine" stays)
    .replace(/(?<=\s)[!?'‘’"“”\d]{1,3}\.?(?=\s)/g, (m) => (/^\d+$/.test(m) && (!numbers || m.length === 3) ? ` ${m} ` : " ")) // standalone marks ("the year 998" stays)
    // A question or exclamation mark after a word no sentence ends on is a footnote mark: "the Lord our? God", "by? Jesus".
    .replace(/(?<=\b(?:our|the|a|an|my|thy|his|her|its|their|your|by|of|and|to|in|with|from|for|unto|upon|that|this|these|those))[?!]+(?=[\d'’‘"“”])/gi, "")
    // "!" read for a footnote number in the middle of a sentence: "Because! that", "My holy things! to defiled men".
    .replace(/(?<=[A-Za-z,])!+(?=\s+[a-z]|\d)/g, "")
    .replace(/(?<=[,;:.])[!?]+|[!?]+(?=[,;:])/g, "") // "you,! then", "prudent?;"
    .replace(/(?<=[A-Za-z])"(?=\s+[a-z])/g, "") // 'Behold I" say'
    .replace(/,\./g, ",")
    .replace(/\?{2,}/g, "?") // "the end??": a question mark and a footnote mark
    .replace(/(?<=[a-z])!(?=[”’"]?\s+[a-z])/g, "") // "going about!” in this world"
    .replace(/\s+/g, " ");
  for (const m of s.matchAll(/(?<=\s)\d{1,3}(?=\s)/g)) log.push(`number kept: …${s.slice(Math.max(0, m.index! - 40), m.index! + 40)}…`);
  s = s
    .replace(/(?<=\s)[-–—]\s*\.\.?(?=\s)/g, " ")
    .replace(/(?<=\S)\s?['‘’!]\d{1,3}(?=[\]\s,.;:—]|$)/g, "") // "ass '5]", "cross,'4", "on me.!7—"
    .replace(/\s+/g, " ");
  // A footnote number ending or starting the paragraph ("… for it is time.” 3!"), or "3)" inside it.
  if (numbers) s = s.replace(/\s+[\d!?'‘’"“”]{1,3}[.!?)]?$/, "").replace(/^\d{1,2}\s+(?=\S)/, "").replace(/(?<=\s)\d{1,2}\)\s/g, " ");
  return balanceQuotes(s);
}

/**
 * A closing quote with no opening quote before it is a footnote number read as a quote ("babes which speak not.’ But",
 * "the Enemy, the Adversary,” and"); a possessive ("Apostles’ doctrine", "Lord’s") is left alone.
 */
function balanceQuotes(s: string): string {
  let dbl = 0;
  let sgl = 0;
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "“") dbl++;
    else if (c === "”") {
      if (dbl === 0) continue;
      dbl--;
    } else if (c === "‘" && !/\w/.test(s[i - 1] ?? "")) sgl++;
    else if (c === "’" && !/\w/.test(s[i + 1] ?? "")) {
      // An apostrophe at a word's end: a possessive plural ("brethren’s" never ends so; "Apostles’" does) or a quote.
      if (sgl > 0) sgl--;
      else if (!/s$/.test(s.slice(0, i))) continue;
    }
    out += c;
  }
  return out.replace(/\s+([,.;:])/g, "$1");
}

/** Word counts from the KJV (the same English as these translations) and from the text itself, for OCR corrections. */
async function loadVocab(ocr: string): Promise<Map<string, number>> {
  const v = new Map<string, number>();
  const add = (text: string, weight: number) => {
    for (const m of text.matchAll(/[A-Za-z]+/g)) {
      const w = m[0].toLowerCase();
      v.set(w, (v.get(w) ?? 0) + weight);
    }
  };
  const kjv = path.join(OUT, "bible", "kjv");
  for (const book of await readdir(kjv)) {
    if (book.endsWith(".json")) continue;
    for (const f of await readdir(path.join(kjv, book))) {
      const c = JSON.parse(await readFile(path.join(kjv, book, f), "utf8"));
      add(c.verses.map((x: { t: string }) => x.t).join(" "), 1);
    }
  }
  // Words the OCR text itself has three times or more (Church-order words the Bible lacks: presbyter, catechumen),
  // except those one OCR slip away from a KJV word: a slip repeated three times ("lor", "Ict", "dic") is still a slip.
  const own = new Map<string, number>();
  for (const m of ocr.matchAll(/[A-Za-z]+/g)) own.set(m[0], (own.get(m[0]) ?? 0) + 1);
  const kjvOnly = new Map(v);
  const add2 = new Map<string, number>();
  for (const [w, n] of own) {
    if (n < 3 || kjvOnly.has(w.toLowerCase())) continue;
    if (swaps(w).some((c) => (kjvOnly.get(c.toLowerCase()) ?? 0) >= 5)) continue;
    add2.set(w.toLowerCase(), (add2.get(w.toLowerCase()) ?? 0) + n);
  }
  for (const [w, n] of add2) v.set(w, (v.get(w) ?? 0) + n);
  return v;
}

/**
 * Modern English word frequencies (data/words/freq-en.json, Zipf scale): a real word is not "corrected" unless the
 * correction is far more common ("tainted" stays, though "fainted" is in the KJV; "arc" → "are", "dic" → "die").
 */
let english: Map<string, number> | undefined;
async function loadEnglish() {
  english = new Map(Object.entries(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8")) as Record<string, number>));
}

/** Letters the OCR confuses in this type ("shecp", "Isracl", "Ict", "fmd", "dic", "thc"). */
const CONFUSE: [string, string][] = [
  ["c", "e"], ["e", "c"], ["c", "o"], ["o", "c"], ["I", "l"], ["l", "I"], ["l", "i"], ["i", "l"], ["1", "l"], ["1", "I"],
  ["rn", "m"], ["m", "rn"], ["m", "in"], ["li", "h"], ["h", "li"], ["cl", "d"], ["ii", "u"], ["n", "u"], ["u", "n"],
  ["f", "t"], ["t", "f"], ["w", "u"], ["b", "h"], ["h", "b"], ["y", "g"], ["p", "g"], ["v", "y"], ["Ic", "le"], ["lor", "For"],
  ["l’or", "For"], ["Kor", "For"], ["T", "I"], ["[f", "If"], ["tc", "te"], ["0", "o"], ["8", "s"], ["5", "s"],
];

/** The words one OCR slip away from this one ("shecp" → "sheep", "Ict" → "let"). */
function swaps(core: string): string[] {
  const out: string[] = [];
  for (const [a, b] of CONFUSE) {
    if (core.length <= 2 && !["c", "1", "v", "T", "w", "[f", "l", "I"].includes(a)) continue; // "hc" → "he", "T" → "I"; not "ou" → "on"
    for (let i = core.indexOf(a); i >= 0; i = core.indexOf(a, i + 1)) {
      const cand = core.slice(0, i) + b + core.slice(i + a.length);
      if (/^[A-Za-z][a-z]*$/.test(cand)) out.push(cand);
    }
  }
  return out;
}

/** Correct a word the vocabulary doesn't know when one letter swap the OCR is prone to makes a common word of it. */
function ocrWords(t: string, vocab: Map<string, number>, log: string[]): string {
  return t.replace(/(?<![\w’'-])(\[?[A-Za-z0-9’]*[A-Za-z][A-Za-z0-9’]*)(?![\w’'-])/g, (w, _1, at: number) => {
    const core = w.replace(/’$/, "");
    if ((core.length < 2 && core !== "T") || /^[A-Z]{2,}$/.test(core)) return w;
    // Checked by hand against the scans: "a hut" and "(pl.)" are right; "lled" is "[ca]lled", "1o" is "to", "Il or" unclear.
    if (/^(?:hut|pl|Il)$/.test(core)) return w;
    const fixed = ({ lled: "called", "1o": "to" } as Record<string, string>)[core];
    if (fixed) {
      log.push(`ocr word: ${core} → ${fixed}`);
      return fixed;
    }
    if (/^[A-Za-z]+$/.test(core) && (vocab.get(core.toLowerCase()) ?? 0) > 0) return w;
    const before = t.slice(Math.max(0, at - 3), at);
    const sentenceStart = at === 0 || /[.!?:]["”’]?\s*$/.test(before);
    let best = "";
    let bestN = 0;
    for (const cand of swaps(core)) {
      const n = vocab.get(cand.toLowerCase()) ?? 0;
      if (n > bestN) {
        best = cand;
        bestN = n;
      }
    }
    if (bestN < 5) return w;
    // A real English word stays unless the correction is ten times as common (Zipf + 1).
    const z = core.length > 2 ? english?.get(core.toLowerCase()) : undefined;
    if (z !== undefined && z >= 3 && z + 1 >= (english?.get(best.toLowerCase()) ?? 0)) return w;
    // Case: a capital stays a capital unless the slip was in the first letter mid-sentence ("Ict" → "let").
    let out = best;
    if (/^[A-Z]/.test(core) && (sentenceStart || /^[A-Z]/.test(best) || core[0] === best[0])) out = best[0].toUpperCase() + best.slice(1);
    else if (!sentenceStart) out = best[0].toLowerCase() + best.slice(1);
    if (/^[A-Z]/.test(best) && (vocab.get(best.toLowerCase()) ?? 0) > 0 && /^(?:For|If|I)$/.test(best)) out = best;
    log.push(`ocr word: ${core} → ${out}`);
    return out + (w.endsWith("’") && !core.endsWith("’") ? "’" : "");
  });
}

/** Words and phrases always capitalised in these translations' headings (they print them in capitals). */
const TITLE_CAPS = new Set(["god", "lord", "jesus", "christ", "didascalia", "trinity", "church", "scriptures", "scripture", "passover", "sabbath", "satan", "israel", "christian", "christians", "apostles", "paraclete", "gospel", "clement", "easter", "rome"]);
const TITLE_PHRASES: [RegExp, string][] = [
  [/\bholy spirit\b/gi, "Holy Spirit"],
  [/\bholy ghost\b/gi, "Holy Ghost"],
  [/\bthe father almighty\b/gi, "the Father Almighty"],
  [/\bonly-begotten son\b/gi, "only-begotten Son"],
  [/\bhis only-begotten\b/gi, "His only-begotten"],
  [/\bgod the word\b/gi, "God the Word"],
  [/\bdo his will\b/gi, "do His will"],
  [/\bour lord\b/gi, "our Lord"],
];

/** Sentence-case an all-capitals heading, keeping capitals on names and on words the text always capitalises. */
function caseHeading(h: string, caps: Map<string, number>): string {
  const words = h.replace(/^[\s.,;:]+/, "").replace(/[\s,;:]+$/, "").toLowerCase().split(/(\s+)/);
  let first = true;
  let out = words
    .map((w) => {
      if (/^\s+$/.test(w) || !w) return w;
      const core = w.replace(/[^a-z']/g, "");
      const cap = TITLE_CAPS.has(core) || (caps.get(core) ?? 0) > 0.8 || core === "i";
      const o = first || cap ? w.replace(/[a-z]/, (c) => c.toUpperCase()) : w;
      first = /[.?!]$/.test(w);
      return o;
    })
    .join("");
  for (const [re, to] of TITLE_PHRASES) out = out.replace(re, (m) => (m[0] === m[0].toUpperCase() && to[0] !== to[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to));
  return out;
}

/** Share of mid-sentence uses of each word that are capitalised. */
function capitalShare(text: string): Map<string, number> {
  const up = new Map<string, number>();
  const all = new Map<string, number>();
  for (const m of text.matchAll(/(?<=[a-z,;] )([A-Za-z']+)/g)) {
    const w = m[1].toLowerCase();
    all.set(w, (all.get(w) ?? 0) + 1);
    if (/^[A-Z][a-z]/.test(m[1])) up.set(w, (up.get(w) ?? 0) + 1);
  }
  const share = new Map<string, number>();
  for (const [w, n] of all) if (n >= 2) share.set(w, (up.get(w) ?? 0) / n);
  return share;
}

/** The first words of a chapter, set in small capitals, which the OCR reads badly ("BeHoLD", "Benotp", "GaTuER"). */
const OPENINGS: Record<string, string> = {
  bur: "But", ir: "It", ler: "Let", wipow: "widow", benotp: "Behold", bruotp: "Behold", anpb: "And", gatuer: "Gather",
  tou: "Thou", lorp: "Lord", acmicuty: "Almighty", vircins: "Virgins", t: "I", lf: "If",
};
function fixOpening(t: string, vocab?: Map<string, number>): string {
  return t.replace(/^([_(\s]*)((?:[A-Za-z]+\s+){0,2}[A-Za-z]+)/, (_, pre: string, words: string) => {
    const ws = words.split(/\s+/).map((w, i) => {
      const lw = w.toLowerCase();
      if (OPENINGS[lw]) return OPENINGS[lw];
      if (i > 0 && !/[A-Z].*[A-Z]/.test(w)) return w; // only the small-capital words
      if (/[A-Z]/.test(w.slice(1)) || /^[A-Z]{2,}$/.test(w)) return w === "I" ? w : (i === 0 || (vocab?.get(lw) ?? 0) === 0 ? w[0] + lw.slice(1) : lw);
      return w;
    });
    return pre.replace(/_/g, "").trimStart() + ws.join(" ");
  })
    .replace(/^It there be/, "If there be");
}

async function ocrLog(name: string, log: string[]) {
  const dir = path.join(ROOT, ".cache", "ethiopian");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${name}-dropped.txt`), log.join("\n") + "\n");
}

// ─────────────────────────────────────────── Ethiopic Didascalia (Harden) ───────────────────────────────────────────

async function didascalia() {
  const raw = await readFile(path.join(RAW, "didascalia", "cu31924096083336_djvu.txt"), "utf8");
  const start = raw.search(/\nTHE ETHIOPIC DIDASCALIA\s*\n+\s*CHAPTER I\.\s*\n/);
  const end = raw.indexOf("\nADDITIONAL NOTES");
  if (start < 0 || end < 0) throw new Error("Didascalia: text bounds not found");
  const log: string[] = [];
  // "6 THE ETHIOPIC DIDASCALIA", "THE EVTHIOPIC DIDASCALIA 23", "THE ETHIOPIC: DIDASCALIA 149", "go THE ETHIOPIC DIDASCALIA"
  const isHead = (l: string) => /^[\w!?]{0,4}\s*THE\W{0,2}\s*[A-Z]{4,9}\W{0,2}\s*DIDASCALIA.{0,6}$/.test(l);
  // A running head read into the same line as the first words of the page ("THE ETHIOPIC DIDASCALIA 157 not abolish").
  const body = raw.slice(start, end).replace(/^(\d{0,3}\s*THE\W{0,2}\s*E[A-Z]{3,8}\W{0,2}\s*DIDASCALIA\W?\s*\d{1,3}[,.]?)[ \t]+(?=\S)/gm, "$1\n");
  const lines = stripPages(body, isHead, log, true);
  await ocrLog("didascalia", log);
  const flat = lines.join("\n");
  const words = wordIndex(flat);
  const vocab = await loadVocab(flat);

  // Chapters: "CHAPTER XLII." (OCR: "CHAPTER xX.", XXXI read as XXXII) — numbered in order of appearance.
  const chunks = flat.split(/\n\s*CHAPTER [IVXLxivl]+\.\s*\n/).slice(1);
  if (chunks.length !== 43) throw new Error(`Didascalia: ${chunks.length} chapters, expected 43`);
  const caps = capitalShare(flat);
  const chapters: Chap[] = [];
  let retyped = 0;
  for (const [i, chunk] of chunks.entries()) {
    const ls = chunk.split("\n");
    // The title: the capitals lines at the top (up to the first line with lower-case words).
    const title: string[] = [];
    let k = 0;
    while (k < ls.length && (!ls[k].trim() || ls[k] === "\f" || (!/[a-z]{3}/.test(ls[k]) && /[A-Z]{3}/.test(ls[k])))) {
      if (ls[k].trim() && ls[k] !== "\f") title.push(ls[k].trim());
      k++;
    }
    // Chapter I's invocation ("IN THE NAME OF GOD …") is text, not title.
    let invocation = "";
    const inv = title.findIndex((x) => /^IN THE NAME/.test(x));
    if (inv >= 0) invocation = title.splice(inv).join(" ");
    const titleText = tidy(stripMarkers(title.join(" "), log).replace(/[!?'’"“”\d]+(?=\s|$)/g, " ").replace(/\.$/, ""));
    let paras = paragraphs(ls.slice(k), words);
    paras = paras.map((p) =>
      tidy(
        stripMarkers(
          p
            // Harden's references to the Apostolic Constitutions ("[ii., 2.]", "(AC. i.]", "i., 4.)").
            .replace(/[[({]\s*(?:AC\.?\s*)?f?[ivxlt]{1,4}\s*[.,]+\s*[_°]?\s*\d{0,2}[ab]?\s*[.\-–]{0,2}\s*[\])}]/gi, " ")
            .replace(/(?<=^|\s)f?[ivxl]{1,4}\.,\s*_?\d{1,2}[ab]?\s*[.\-–]{0,2}[\])}]/g, " ")
            // Daggers round corrupt names, read as "t", "¢" or "f".
            .replace(/(?<=\s|^)[t¢f](?=\s)/g, " ")
            .replace(/(?<=\w),f(?=\s)/g, ","),
          log,
          true,
        ),
      ),
    );
    paras = paras.map((p) => tidy(ocrWords(p, vocab, log)));
    if (invocation) paras.unshift(caseHeading(tidy(invocation), caps));
    // The scribes' closing colophon ("Here endeth the doctrine …") is garbled in the OCR: dropped here, retyped below.
    paras = paras.filter((p) => !/^Here endeth the doctrine/.test(p));
    paras = paras.filter((p) => /[A-Za-z]{2}/.test(p));
    if (paras.length) paras[0] = fixOpening(paras[0], vocab);
    // Passages the OCR could not read, retyped from the page images (scripts/lib/didascalia-retyped.ts).
    let joined = paras.join("\n");
    for (const r of RETYPED.filter((x) => x.chapter === i + 1)) {
      const a = joined.indexOf(r.from);
      const b = a < 0 ? -1 : joined.indexOf(r.to, a);
      if (a < 0 || b < 0) throw new Error(`Didascalia ${r.chapter} (p. ${r.page}): retyped passage not found: ${a < 0 ? r.from : r.to}`);
      // Guards: the start must be unambiguous, and the span replaced no more than twice the retyped text (so a
      // stale `to` can't swallow good text); for an entry that removes a footnote the OCR read into the text, no more
      // than 300 characters beyond it.
      if (joined.indexOf(r.from, a + 1) >= 0) throw new Error(`Didascalia ${r.chapter} (p. ${r.page}): "${r.from}" occurs more than once`);
      const span = b + r.to.length - a;
      const limit = r.footnote ? r.text.length + 300 : 2 * r.text.length; // a leaked footnote: at most 300 characters more
      if (span > limit) throw new Error(`Didascalia ${r.chapter} (p. ${r.page}): replaces ${span} characters with ${r.text.length}`);
      joined = joined.slice(0, a) + r.text + joined.slice(b + r.to.length);
      retyped++;
    }
    paras = joined.split("\n").map((p) => p.trim()).filter(Boolean);
    chapters.push({ chapter: i + 1, title: caseHeading(titleText, caps) || undefined, verses: paras.map((t, j) => ({ v: String(j + 1), t })) });
  }
  if (retyped !== RETYPED.length) throw new Error(`Didascalia: ${retyped} of ${RETYPED.length} retyped passages applied`);
  console.log(`  ${retyped} passages retyped from the page images`);
  await ocrLog("didascalia", log);
  await writeBook("didascalia", "harden", "didascalia", chapters);
}

// ─────────────────────────────────────────── Testament of Our Lord (Cooper & Maclean) ───────────────────────────────────────────

async function testament() {
  const raw = await readFile(path.join(RAW, "testament-our-lord", "cu31924029296170_djvu.txt"), "utf8");
  const start = raw.indexOf("THE: TESTAMENT, OR WORDS WHICH OUR");
  const end = raw.indexOf("The Second Book of Clement is ended");
  if (start < 0 || end < 0) throw new Error("Testament: text bounds not found");
  const endLine = raw.indexOf("\n\n", raw.indexOf("998 of the Greeks", end));
  const log: string[] = [];
  // Running heads: "50 TESTAMENT OF OUR LORD [I. 1, 2" and "I. 6-8] PROLOGUE 53".
  const ODD = /^[IVXLTil1\d]{0,3}[.,]?\s*[\d,\s-]*\]\s*[A-Z][A-Z ,'’:;.-]{2,}?\s*\d{1,3}\b/;
  const isHead = (l: string) => /^\d{1,3}\s*_?\s*TESTAMENT OF OUR LORD/.test(l) || (ODD.test(l) && l.replace(ODD, "").trim() === "");
  // A running head read into the same line as the first words of the page ("II. 20-23] THE SICK, PSALMS, BURIALS 135 first").
  const body = raw
    .slice(start, endLine)
    .replace(new RegExp(`^(${ODD.source.slice(1)})[ \\t]+(?=\\S)`, "gm"), "$1\n")
    // Footnotes the page layout put where the text goes on (I 20, I 41): out before the pages are read, so the
    // paragraphs they split join up again ("of equal essence with Thee, now | and before all the worlds").
    .replace(/^\s*piddeyaGos, Tit\. i\. 8\.,[^\n]*\n[^\n]*\n[^\n]*a lover of good things\.[^\n]*\n/m, "\n")
    .replace(/^different ; cf\. conjecture on p\. 149 f\.\)\.\s*$/m, "")
    .replace(/^W Sworo\.ds translated \(p\. 40\), 79 duoodoros translated\.\s*$/m, "");
  const lines = stripPages(body, isHead, log);
  await ocrLog("testament", log);
  const flat = lines.join("\n");
  const words = wordIndex(flat);
  const caps = capitalShare(flat);
  const vocab = await loadVocab(flat);
  // "wp" is "up" ("lift wp her neck", "Lift wp your hearts").
  const clean = (p: string) => tidy(ocrWords(tidy(stripMarkers(p, log, true)), vocab, log)).replace(/(?<=\b[Ll]ift )wp\b/g, "up");

  // Two books; each split at "CHAPTER n" (OCR: "CHaprer 5", "Cuarrer 47", "CHAPTER 111" = 11 + a footnote marker).
  const book2 = flat.indexOf("THE SECOND BOOK OF CLEMENT");
  if (book2 < 0) throw new Error("Testament: Book II not found");
  const books = [flat.slice(0, book2), flat.slice(book2)];
  const expected = [47, 27];
  const out: Chap[][] = [];
  for (const [bi, text] of books.entries()) {
    const heads = [...text.matchAll(/\n[(\[]*C[A-Za-z]{5,6}\s+(\d{1,4})\b[^\n]*\n/g)];
    const cuts: { n: number; at: number; end: number }[] = [];
    let expect = 1;
    for (const h of heads) {
      const digits = h[1];
      // The chapter number is the expected one, its footnote marker run on ("111" = 11 + 1).
      if (digits.startsWith(String(expect))) {
        cuts.push({ n: expect, at: h.index!, end: h.index! + h[0].length });
        expect++;
      } else if (digits.startsWith(String(expect + 1))) {
        throw new Error(`Testament book ${bi + 1}: chapter ${expect} heading not found`);
      }
    }
    if (cuts.length !== expected[bi]) throw new Error(`Testament book ${bi + 1}: ${cuts.length} chapters, expected ${expected[bi]}`);
    const chapters: Chap[] = [];
    // Before chapter 1: the book's title and (Book I) its opening paragraphs.
    const pre = text.slice(0, cuts[0].at);
    const preParas = paragraphs(pre.split("\n"), words).map(clean);
    const preTitle = preParas.filter((p) => !/[a-z]{3}/.test(p)).map((p) => caseHeading(p.replace(/[!?'’"“”\d]+(?=\s|$)/g, " ").replace(/^THE:/, "THE"), caps));
    const preText = preParas.filter((p) => /[a-z]{3}/.test(p)).map((p) => fixOpening(p, vocab));
    for (const [ci, c] of cuts.entries()) {
      const ls = text.slice(c.end, cuts[ci + 1]?.at ?? text.length).split("\n");
      const title: string[] = [];
      let k = 0;
      while (k < ls.length && (!ls[k].trim() || ls[k] === "\f" || (!/[a-z]{3}/.test(ls[k]) && /[A-Z]{3}/.test(ls[k]) && ls[k].length < 60))) {
        if (ls[k].trim() && ls[k] !== "\f") title.push(ls[k].trim());
        k++;
      }
      let paras = paragraphs(ls.slice(k), words).map(clean);
      paras = paras.filter((p) => /[A-Za-z]{2}/.test(p));
      if (paras.length) paras[0] = fixOpening(paras[0], vocab);
      const heading = (h: string) => tidy(h.replace(/[!?'’"“”\d®°*&]+(?=\s|$)/g, " ").replace(/[[\]()|]/g, " ").replace(/[.:\s]+$/, ""));
      // Sub-headings in capitals inside a chapter ("PRAYER OF ORDINATION OF A BISHOP") are headings, not verses: they
      // join the chapter's title (the verse format has no headings of its own).
      const subs = paras.filter((p) => !/[a-z]{3}/.test(p)).map(heading).filter(Boolean);
      paras = paras.filter((p) => /[a-z]{3}/.test(p));
      const titles = [heading(title.join(" ")), ...subs].filter(Boolean).map((t) => caseHeading(t, caps));
      chapters.push({ chapter: c.n, title: titles.length ? titles.join(" · ") : undefined, verses: paras.map((t, j) => ({ v: String(j + 1), t })) });
    }
    const note = [...preTitle, ...preText].map(tidy).join("\n\n");
    if (note) chapters[0].note = note;
    out.push(chapters);
  }
  await ocrLog("testament", log);
  await writeBook("testament-of-our-lord", "cooper-maclean", "tdom-1", out[0]);
  await writeBook("testament-of-our-lord", "cooper-maclean", "tdom-2", out[1]);
}

async function main() {
  await loadEnglish();
  const which = process.argv[2];
  const all: Record<string, () => Promise<void>> = { jubilees, epistle, didascalia, testament };
  if (which && !all[which]) throw new Error(`unknown part ${which}`);
  for (const [k, f] of Object.entries(all)) if (!which || which === k) await f();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
