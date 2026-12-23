/**
 * Christian mystics, Protestant confessions and prayer, and Augustine's City of God (all public domain).
 *
 *   npx tsx scripts/import-christian.ts                 (all)
 *   npx tsx scripts/import-christian.ts julian calvin   (some)
 *
 *   julian     Julian of Norwich, Revelations of Divine Love (Grace Warrack, 1901), Gutenberg #52958
 *   lawrence   Brother Lawrence, The Practice of the Presence of God (Fleming H. Revell), Gutenberg #13871
 *              (NOT #5657, which is a copyrighted 2002 edition)
 *   city       Augustine, The City of God (ed. Marcus Dods, 1871), Gutenberg #45304-45305
 *   calvin     Calvin, Institutes of the Christian Religion (John Allen, 1813), Gutenberg #45001, #64392
 *   concord    Augsburg Confession, Apology, Smalcald Articles, Large Catechism (Triglot Concordia, 1921),
 *              Gutenberg #275, #6744, #273, #1722; the Small Catechism and the Three Creeds from Wikisource; the
 *              Treatise on the Power and Primacy of the Pope and the Formula of Concord from four archive.org scans
 *              of the 1921 printing, with Project Wittenberg's e-texts as a witness (see "The rest of the Book of Concord")
 *   westminster  Westminster Confession and Shorter Catechism (1646-47), Wikisource
 *   heidelberg Heidelberg Catechism (English, Tiffin, Ohio, 1879), Wikisource
 *   theologia  Theologia Germanica (Susanna Winkworth, 1893 printing), archive.org scan, three more scans of the setting
 *   teresa     Teresa of Avila, The Interior Castle (Stanbrook, 3rd ed. 1921), archive.org scan
 *   darkNight  John of the Cross, The Dark Night of the Soul (Lewis and Zimmerman, 1916), archive.org scans
 *              (these three: each also needs Windows OCR of its scan's pages, data/raw/christian/ocr/winocr-*.txt, and
 *              is proofread against the page images; see "Three books from scans alone" below)
 *              (needs scripts/dark-night-lines.py; bcp needs scripts/bcp-propers.py with PyMuPDF)
 *
 *   bcp        The Book of Common Prayer (Episcopal Church, 1928): services, Collects, Catechism, Articles;
 *              transcription by Charles Wohlers, justus.anglican.org (the Psalter, Epistles and Gospels are left out),
 *              corrected against six scans of 1929 printings on archive.org (scripts/bcp-fixes.json)
 *
 * Verses are paragraphs, except where the book numbers its own units (Calvin's sections). Footnotes and
 * note marks are left out. → data/texts/<work>/<version>/<book>/<n>.json
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { alignTokens, englishVocab, keyOf, lev } from "./lib/ocr-merge";
import { cached, decodeEntities, gutenbergBody, resetVersion, ROOT, roman, writeChapter, type Verse } from "./lib/world";

const GUT = (id: number) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
const pg = async (id: number) => gutenbergBody(await cached("christian", `pg${id}.txt`, GUT(id)));

const paras = (s: string) => s.split(/\n[ \t]*\n/).map((p) => p.replace(/^\n+|\s+$/g, "")).filter((p) => p.trim());
/** Lines of one paragraph → one line; italics underscores, double hyphens and note marks tidied. */
const tidy = (s: string) =>
  s
    .replace(/‐/g, "-")
    .replace(/(\w)--\n\s*/g, "$1--")
    .replace(/(\w)-\n(\w)/g, "$1-$2")
    .replace(/\[\d+\]/g, "")
    .replace(/_/g, "")
    .replace(/--/g, "—")
    .replace(/\s*\n\s*/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
/** A quotation set as verse keeps its lines. */
const lines = (p: string) => p.split("\n").map(tidy).filter(Boolean).join("\n");
const indented = (p: string, n = 2) => p.split("\n").every((l) => l.startsWith(" ".repeat(n)));

const numbered = (texts: string[]): Verse[] => texts.filter(Boolean).map((t, i) => ({ v: String(i + 1), t }));

/** Paragraphs → texts, with indented quotations (and the prose that runs on after them) kept inside the paragraph. */
function flow(ps: string[]) {
  const out: string[] = [];
  let afterQuote = false;
  for (const p of ps) {
    if (indented(p) && out.length) {
      out[out.length - 1] += `\n${lines(p)}`;
      afterQuote = true;
      continue;
    }
    const t = indented(p) ? lines(p) : tidy(p);
    if (afterQuote && /^[a-z]/.test(t)) out[out.length - 1] += `\n${t}`;
    else out.push(t);
    afterQuote = false;
  }
  return out;
}

type Chapter = { title: string; verses: Verse[]; note?: string };
async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  }
  console.log(`${work.padEnd(28)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses`);
}

// ── Julian of Norwich ──

async function julian() {
  const txt = await pg(52958);
  const start = txt.search(/^ {20,}CHAPTER I\n\n +"A Revelation of Love/m);
  const end = txt.search(/^ +POSTSCRIPT BY A SCRIBE/m);
  if (start < 0 || end < 0) throw new Error("julian: bounds");
  const parts = `\n${txt.slice(start, end)}`.split(/\n +CHAPTER ([IVXL]+)\n/);
  const chapters: Chapter[] = [];
  let heading = "";
  const sectionHead = /^\s+_(THE [A-Z]+ REVELATION|ANENT [^_]+?)\.?_\s*$/;
  for (let k = 1; k < parts.length; k += 2) {
    if (roman(parts[k]) !== chapters.length + 1) throw new Error(`julian: chapter ${parts[k]} out of order`);
    const ps = paras(parts[k + 1]);
    const next = ps.map((p) => sectionHead.exec(p)?.[1]).find(Boolean);
    const notes = ps.findIndex((p) => /^\[\d+\] /.test(p));
    const body = (notes >= 0 ? ps.slice(0, notes) : ps).filter((p) => !sectionHead.test(p));
    // The headline is one or more quoted sentences: the quotation marks go and the sentences run on.
    const head = tidy(body.shift()!)
      .replace(/([.?!])" ?"/g, "$1 ")
      .replace(/" "/g, ". ")
      .replace(/"/g, "")
      .replace("so verily it it most", "so verily it is most")
      .replace(/(?<!\.)\.$/, "")
      .trim();
    const nice = heading ? `${heading.toLowerCase().replace(/(^| )[a-z]/g, (c) => c.toUpperCase())}: ` : "";
    chapters.push({ title: nice + head, verses: numbered(body.map((p) => (indented(p, 4) ? lines(p) : tidy(p)))) });
    heading = next ?? "";
  }
  await resetVersion("revelations-of-divine-love", "warrack");
  await writeBook("revelations-of-divine-love", "warrack", "revelations", chapters, 86);
}

// ── Brother Lawrence ──

async function lawrence() {
  const txt = await pg(13871);
  const body = txt.slice(txt.search(/^CONVERSATIONS\.$/m), txt.search(/^NOTES:$/m));
  // Small capitals in the print are all capitals in the e-text.
  const caps = (s: string) =>
    s.replace(/\b(GOD|LORD|FATHER|JESUS|CHRIST|HOLY|SPIRIT)(?![A-Z])/g, (w) => w[0] + w.slice(1).toLowerCase()).replace(/\b(God|Lord|Father)(['’])S\b/g, "$1$2s").replace(/\[\d\]/g, "");
  // slips of the e-text's typing, not of the print
  const slips: [string, string][] = [
    ["hut also", "but also"], ["would lie equal", "would be equal"], ["my sins, Thus", "my sins. Thus"], ["to us Give", "to us. Give"],
    ["For my part. I keep", "For my part, I keep"], ["vouch-safe", "vouchsafe"], ["holy-will", "holy will"],
  ];
  const mended = new Set<string>();
  const mend = (s: string) => slips.reduce((t, [bad, good]) => (t.includes(bad) ? (mended.add(bad), t.replace(bad, good)) : t), s);
  const split = body.split(/^([A-Z]+ (?:CONVERSATION|LETTER))\.$/m);
  const books: Record<string, Chapter[]> = { conversations: [], letters: [] };
  for (let k = 1; k < split.length; k += 2) {
    const letter = split[k].endsWith("LETTER");
    let title = split[k].toLowerCase().replace(/(^| )[a-z]/g, (c) => c.toUpperCase());
    const ps = paras(split[k + 1]).filter((p) => !/^LETTERS\.$/.test(p));
    // "To the Same." / "(Concerning wandering thoughts in Prayer.)" under a letter's heading belongs to its title.
    if (/^_[\s\S]*_(\.|--)?$/.test(ps[0])) title += `: ${tidy(ps.shift()!).replace(/^\(|\.?\)$|\.$|—$/g, "")}`;
    books[letter ? "letters" : "conversations"].push({ title: caps(title), verses: numbered(ps.map((p) => mend(caps(tidy(p))))) });
  }
  if (mended.size !== slips.length) throw new Error(`lawrence: ${slips.length - mended.size} slips are gone from the source`);
  await resetVersion("practice-of-the-presence", "revell");
  await writeBook("practice-of-the-presence", "revell", "conversations", books.conversations, 4);
  await writeBook("practice-of-the-presence", "revell", "letters", books.letters, 15);
}

// ── Augustine, The City of God ──

const ORDINALS = "FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH NINTH TENTH ELEVENTH TWELFTH THIRTEENTH FOURTEENTH FIFTEENTH SIXTEENTH SEVENTEENTH EIGHTEENTH NINETEENTH TWENTIETH TWENTY-FIRST TWENTY-SECOND".split(" ");
/** Chapters in each of the 22 books, as this edition numbers them. */
const CITY_CHAPTERS = [36, 29, 31, 34, 26, 12, 35, 27, 23, 32, 34, 27, 24, 28, 27, 43, 24, 54, 28, 30, 27, 30];

async function city() {
  const vols = [await pg(45304), await pg(45305)];
  await resetVersion("city-of-god", "dods");
  let book = 0;
  for (const txt of vols) {
    const heads = [...txt.matchAll(/^ +BOOK ((?:TWENTY-)?[A-Z]+(?:TH|ST|ND|RD))\.(?:\[\d+\])?$/gm)];
    for (const h of heads) {
      if (h[1] !== ORDINALS[book]) throw new Error(`city: expected ${ORDINALS[book]}, found ${h[1]}`);
      book++;
      let seg = txt.slice(h.index! + h[0].length);
      seg = seg.slice(0, seg.search(/^FOOTNOTES:$/m));
      seg = seg.replace(/\n\s*MURRAY AND GIBB[\s\S]*?STATIONERY OFFICE\./, ""); // the printer's colophon at the end of volume 1
      const chapters: Chapter[] = [];
      let cur: string[] = [];
      let title = "";
      let preface: string[] = [];
      let inPreface = false;
      const close = () => {
        if (!title) return;
        const verses = [...flow(preface), ...flow(cur)];
        chapters.push({ title: (preface.length ? "Preface, and 1. " : `${chapters.length + 1}. `) + title, verses: numbered(verses) });
        preface = [];
      };
      for (const p of paras(seg)) {
        const one = tidy(p.replace(/_/g, "§"));
        const m = /^(\d+)\. §(.+?)§\.?$/.exec(one);
        if (m) {
          close();
          if (Number(m[1]) !== chapters.length + 1) throw new Error(`city ${book}: chapter ${m[1]} after ${chapters.length}`);
          title = m[2].replace(/§/g, "").replace(/\.$/, "");
          cur = [];
          inPreface = false;
        } else if (title) cur.push(p);
        else if (/^PREFACE[.,]/.test(one)) inPreface = true;
        else if (inPreface) preface.push(p);
        // else: the edition's own "Argument" (a summary of the book), in capitals.
      }
      close();
      await writeBook("city-of-god", "dods", `city-of-god-${book}`, chapters, CITY_CHAPTERS[book - 1]);
    }
  }
  if (book !== 22) throw new Error(`city: ${book} books`);
}

// ── Calvin, Institutes ──

const CALVIN_CHAPTERS = [18, 17, 25, 20];
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s(“‘—-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/(?<=[a-z,;] )(The|And|Of|A|An|In|To|On|At|By|With|From|For|As|Or|Is|Its)\b/g, (w) => w.toLowerCase());

async function calvin() {
  const v1 = await pg(45001);
  const v2 = await pg(64392);
  // Note marks: "(61)" in volume 1 (its notes are at the end), "[1]" in volume 2 (notes after each chapter).
  const clean = (s: string) => s.replace(/\(\d+\)/g, "").replace(/\[\d+\]/g, "").replace(/\s*END OF THE INSTITUTES\./, "");
  const first = v1.search(/^BOOK I\. ON THE KNOWLEDGE OF GOD THE CREATOR\.\n\n\n/m);
  const notes1 = v1.search(/^FOOTNOTES$/m);
  if (first < 0 || notes1 < 0) throw new Error("calvin: volume 1 bounds");
  const body2 = v2.slice(v2.search(/^ +CHAPTER XIV\.$/m), v2.search(/^ +INDEX OF THE PRINCIPAL MATTERS/m))
    // each chapter's notes: from "Footnote 1:" to the next chapter or book heading
    .replace(/^Footnote \d+:[\s\S]*?(?=^ +(?:CHAPTER|BOOK) [IVXL]+\.$|(?![\s\S]))/gm, "");

  type Ch = { book: number; num: number; title: string; sections: string[][] };
  const chapters: Ch[] = [];
  let book = 0;
  let ch: Ch | null = null;
  // a commandment's heading and words, set between two sections of II.viii, open the section that follows them
  let held = "";
  const take = (text: string, vol2: boolean) => {
    const ps = paras(text);
    for (let i = 0; i < ps.length; i++) {
      const one = tidy(ps[i]);
      const bk = /^BOOK ([IVX]+)\./.exec(one);
      if (bk && ps[i].trim().startsWith("BOOK")) {
        book = roman(bk[1]);
        ch = null; // the book's "Argument" (the edition's summary) follows: skipped
        continue;
      }
      const m = /^(?:CHAPTER|Chapter) ([IVXL]+)\.\s*(.*)$/.exec(one);
      if (m && (vol2 ? /^ +CHAPTER /.test(ps[i]) : /^Chapter /.test(ps[i]))) {
        // Volume 2 sets the title in capitals under "CHAPTER XIV.", usually after a blank line.
        const title = vol2 ? titleCase(m[2] || tidy(ps[++i])) : m[2];
        ch = { book, num: roman(m[1]), title: titleCase(clean(title).replace(/\.$/, "")), sections: [[]] };
        chapters.push(ch);
        continue;
      }
      if (!ch) continue;
      const s = /^([IVXL]+)\. /.exec(one);
      if (/^The \w+ Commandment\.$/.test(one) && !indented(ps[i])) held = `${one}\n`;
      else if (held && indented(ps[i])) held += `${one}\n`;
      else if (s && roman(s[1]) === ch.sections.length + 1) {
        ch.sections.push([held + one.slice(s[0].length)]);
        held = "";
      } else if (held) throw new Error(`calvin: ${held} is not followed by a section`);
      else ch.sections[ch.sections.length - 1].push(indented(ps[i]) ? lines(ps[i]) : one);
    }
  };
  take(v1.slice(first, notes1), false);
  book = 3;
  ch = null;
  take(body2, true);

  await resetVersion("calvin-institutes", "allen");

  // Calvin's own front matter in volume 1: his preface to the reader (1559) and his address to Francis I.
  const front = v1.slice(0, first);
  const toReader = front.search(/^THE AUTHOR[’']S PREFACE/m); // (capitals: the Contents has the same words in title case)
  const francis = front.search(/^DEDICATION\.?$/m);
  const syllabus = front.search(/^GENERAL SYLLABUS\.?$/m);
  if (toReader < 0 || francis < 0 || syllabus < 0) throw new Error(`calvin: front matter ${toReader} ${francis} ${syllabus}`);
  const piece = (from: number, to: number) => {
    const ps = paras(clean(front.slice(from, to))).slice(1).filter((p) => !/^\[Transcriber/.test(p));
    return numbered(flow(ps));
  };
  const address = piece(francis, syllabus);
  address[0].t = address[0].t.replace(/\n/g, " "); // the salutation
  await writeBook("calvin-institutes", "allen", "institutes-preface", [
    { title: "The Author’s Preface to the Edition of 1559", verses: piece(toReader, francis) },
    { title: "Prefatory Address to King Francis I of France", verses: address },
  ]);

  for (let b = 1; b <= 4; b++) {
    const list = chapters.filter((c) => c.book === b).map((c, i) => {
      if (c.num !== i + 1) throw new Error(`calvin ${b}: chapter ${c.num} at ${i + 1}`);
      // verse = the section's own number
      const verses = c.sections.map((s, k) => ({ v: String(k + 1), t: clean(s.join("\n")).trim() }));
      return { title: c.title, verses };
    });
    await writeBook("calvin-institutes", "allen", `institutes-${b}`, list, CALVIN_CHAPTERS[b - 1]);
  }
}

// ── The Book of Concord (Triglot Concordia, 1921) ──

/** A paragraph of the confessions: lists of signatures keep their lines. */
const concordPara = (p: string) => (indented(p, 4) ? lines(p) : tidy(p));
/** The e-texts have a few blank lines in mid-sentence (the print's page breaks): a lower-case start joins back on. */
const concordParas = async (id: number) =>
  paras(await pg(id)).reduce<string[]>((out, p) => {
    if (/^[a-z]/.test(p) && out.length) out[out.length - 1] += `\n${p}`;
    else out.push(p.replace(/\bLet4this\b/, "Let this").replace(/with all shine heart/, "with all thine heart").replace(/on either aide\b/, "on either side").replace(/\bchurch(discipline|customs)\b/g, "church $1")
      .replace(/\bLueneberg\b/, "Lueneburg").replace(/(Dan\.\s+8,\s+)ll(\s+f\.),(?=\s+12,\s+11\))/, "$111$2;").replace(/\bl(?=\s+know\s+that\s+in\s+me)/, "I").replace(/(name\s+of\s+the\s+|blood\s+of\s+the\s+)lord\b/g, "$1Lord"));
    return out;
  }, []);

/** Splits paragraphs into chapters: `head` returns a chapter title for a heading paragraph, else nothing. */
function split(ps: string[], head: (p: string) => string | undefined, first?: string) {
  const out: { title: string; ps: string[] }[] = first ? [{ title: first, ps: [] }] : [];
  for (const p of ps) {
    const t = head(p);
    if (t !== undefined) out.push({ title: t, ps: [] });
    else if (out.length) out[out.length - 1].ps.push(p);
  }
  return out;
}
/** A sub-heading paragraph is set on its own line above the text under it. */
function withSubheads(ps: string[], isHead: (p: string) => boolean): Verse[] {
  const out: string[] = [];
  let held = "";
  for (const p of ps) {
    if (isHead(p)) held += `${tidy(p)}\n`;
    else {
      out.push(held + concordPara(p));
      held = "";
    }
  }
  if (held) out.push(held.trim());
  return numbered(out);
}
const between = (ps: string[], from: RegExp, to?: RegExp) => {
  const a = ps.findIndex((p) => from.test(p.trim()));
  const b = to ? ps.findIndex((p, i) => i > a && to.test(p.trim())) : ps.length;
  if (a < 0 || b < 0) throw new Error(`concord: ${from} / ${to}`);
  return ps.slice(a, b);
};

/** Scanning slips left in Wikisource's Small Catechism (the page is not yet proofread). */
const SC_SLIPS: [string, string][] = [
  ["de ceive", "deceive"], ["holy-day..", "holy-day."], ["and he of service", "and be of service"], ["hut urge", "but urge"], ["hegotten", "begotten"],
  ["baptiam", "baptism"], ["Whhat", "What"], ["is My hody", "is My body"], ["he that helieves", "he that believes"], ["cross and Bay:", "cross and say:"],
  ["Wicked Foc ", "Wicked Foe "], ["Ask a. Blessing", "Ask a Blessing"], ["ani mals", "animals"], ["hountiful", "bountiful"], ["which ery.", "which cry."],
  ["is tanght", "is taught"], ['ordained "of God', "ordained of God"], ["pay ye trihute", "pay ye tribute"], ["whether it he to", "whether it be to"],
  ["And he not bitter", "And be not bitter"], ["this —understanding", "this understanding"], ["'no death", "no death"],
  ["believing hearts,", "believing hearts."], ["inculeates", "inculcates"], ["how. ever,", "however,"], ["Tord's Prayer", "Lord's Prayer"],
];

/** Luther's Small Catechism, from Wikisource's Concordia Triglotta: chapters are its parts; a verse is one commandment, article, petition or question. */
async function smallCatechism(): Promise<Chapter[]> {
  const url = "https://en.wikisource.org/w/api.php?action=parse&page=Concordia_Triglotta%2FThe_Small_Catechism&prop=text&format=json&formatversion=2";
  const html = JSON.parse(await cached("christian", "ws-small-catechism.json", url)).parse.text as string;
  let text = decodeEntities(html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<(p|div|h\d|li|dt|dd|tr|br)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, "")).replace(/\u200b/g, "");
  for (const [a, b] of SC_SLIPS) {
    if (!text.includes(a)) throw new Error(`small catechism: "${a}" is gone from the source`);
    text = text.replace(a, b);
  }
  const all = text.split("\n").map((l) => l.replace(/[\s\u00a0]+/g, " ").trim()).filter(Boolean);
  const from = all.indexOf("Preface of Dr. Martin Luther.");
  const to = all.findIndex((l) => l.startsWith("Layout "));
  if (from < 0 || to < 0) throw new Error("small catechism: bounds");
  const parts: [RegExp, string][] = [
    [/^Preface of Dr\. Martin Luther\.$/, "Preface of Dr. Martin Luther"],
    [/^I\. THE TEN COMMANDMENTS,$/, "The Ten Commandments"],
    [/^II\. THE CREED,$/, "The Creed"],
    [/^III\. THE LORD'S PRAYER,$/, "The Lord’s Prayer"],
    [/^IV\. THE SACRAMENT OF HOLY BAPTISM,$/, "The Sacrament of Holy Baptism"],
    [/^V\. HOW THE UNLEARNED/, "Confession"],
    [/^VI\. THE SACRAMENT OF THE ALTAR,$/, "The Sacrament of the Altar"],
    [/^\[Appendix I\.\]$/, "Daily Prayers"],
    [/^\[Appendix II\.\]$/, "Table of Duties"],
  ];
  const chapters: { title: string; ls: string[] }[] = [];
  for (const l of all.slice(from, to)) {
    const next = parts[chapters.length];
    if (next && next[0].test(l)) chapters.push({ title: next[1], ls: [] });
    else if (!/^as the Head of (the|a) Family Should Teach/.test(l)) chapters.at(-1)!.ls.push(l);
  }
  if (chapters.length !== parts.length) throw new Error(`small catechism: ${chapters.length} parts`);
  return chapters.map(({ title, ls }, n) => {
    const out: string[] = [];
    if (n >= 1 && n <= 4) {
      // a verse begins at each commandment, article, petition or step
      const head = /^(The \w+ (Commandment|Article|Petition)\.|Our Father who art in heaven\.|What Does God Say of All These Commandments\?|Amen\.|First\.|Secondly\.|Thirdly\.|Fourthly\.)$/;
      for (const l of ls) if (head.test(l) || !out.length) out.push(l); else out[out.length - 1] += `\n${l}`;
    } else if (n === 0) out.push(...ls);
    else {
      let held = "";
      if (ls[0] === "TABLE OF DUTIES,") ls.shift();
      for (const l of ls) {
        const lead = /(Answer\.\]?|[:?]|Proceed!)$/.test(l) || /^(Pray, Propose|\[What the Hearers|HOW THE HEAD|Should Teach|Morning Prayer\.|Evening Prayer\.|For |Concerning |\[What Subjects|Returning Thanks|\[Asking a Blessing|Note\.)/.test(l) && l.length < 130;
        const t = l === "HOW THE HEAD OF THE FAMILY" ? "How the Head of the Family" : l;
        if (lead) held += `${t}\n`;
        else {
          out.push(held + t);
          held = "";
        }
      }
      if (held) out.push(held.trim());
      // the closing couplet
      if (n === 8) out.splice(-2, 2, out.slice(-2).join("\n"));
      // two answers printed in two paragraphs each: the words of institution, and who receives worthily
      for (const second of n === 6 ? ["After the same manner", "But he that does not believe"] : []) {
        const k = out.findIndex((t) => t.startsWith(second));
        if (k < 1) throw new Error(`small catechism: ${second}`);
        out.splice(k - 1, 2, `${out[k - 1]}\n${out[k]}`);
      }
    }
    return { title, verses: numbered(out) };
  });
}

async function concord() {
  await resetVersion("book-of-concord", "triglotta");
  const W = ["book-of-concord", "triglotta"] as const;

  // Augsburg Confession
  const ac = await concordParas(275);
  const acPreface = between(ac, /^PREFACE TO THE EMPEROR/, /^Article I: /).slice(1);
  await writeBook(...W, "augsburg-preface", [{ title: "Preface to the Emperor Charles V", verses: numbered(acPreface.map(concordPara)) }]);
  const acBody = between(ac, /^Article I: /);
  const acChapters = split(acBody, (p) => {
    const m = /^(Article [IVXL]+: .+?)\.?$/.exec(tidy(p));
    return m && p.length < 90 ? m[1] : /^CONCLUSION\.$/.test(p) ? "Conclusion" : undefined;
  });
  // The second part's opening (after its heading, which is left out) belongs to Article XXII, not XXI.
  const i = acChapters[20].ps.findIndex((p) => /^ARTICLES IN WHICH/.test(p));
  if (i < 0) throw new Error("augsburg: second part heading");
  const [, ...part2] = acChapters[20].ps.splice(i);
  acChapters[21].ps.unshift(...part2);
  await writeBook(...W, "augsburg", acChapters.map((c) => ({ title: c.title, verses: numbered(c.ps.map(concordPara)) })), 29);

  // Apology
  const ap = between(await concordParas(6744), /^THE APOLOGY OF THE CONFESSION\.$/).slice(1)
    // "Part 1", "PART 2"… are the e-text's own divisions
    .flatMap((p) => (/^part 26$/i.test(p.trim()) ? ["Article XXI (IX): Of the Invocation of Saints."] : /^part \d+$/i.test(p.trim()) || /^_THE END\._$/.test(p.trim()) ? [] : [p]));
  const apChapters = split(ap, (p) => (/^Articles? [IVXL]+[^\n]{0,80}$/.test(p.trim()) ? tidy(p).replace(/\.$/, "") : undefined), "Melanchthon’s Greeting to the Reader");
  // (the greeting's heading is the chapter's title; the e-text starts partway into the greeting)
  apChapters[0].ps[0] = apChapters[0].ps[0].replace(/^Philip Melanchthon Presents His Greeting to the Reader\.\s+/, "");
  await writeBook(...W, "apology", apChapters.map((c) => ({ title: c.title, verses: withSubheads(c.ps, (p) => /^_[^_]+_$/.test(p.trim()) && p.length < 120) })));

  // Smalcald Articles
  const sa = between(await concordParas(273), /^Preface of Dr\. Martin Luther\.$/);
  let part = 0;
  const saChapters: { title: string; ps: string[] }[] = [];
  const open = (title: string) => saChapters.push({ title, ps: [] });
  for (const p of sa) {
    const t = p.trim();
    const one = tidy(p);
    if (t === "Preface of Dr. Martin Luther.") open("Preface of Dr. Martin Luther");
    else if (t === "THE FIRST PART") (open("The First Part: Of the Divine Majesty"), (part = 1));
    else if (t === "THE SECOND PART") (open("The Second Part, Article I: The First and Chief Article"), (part = 2));
    else if (/^THE THIRD PART OF THE ARTICLES\.$/.test(t)) (open("The Third Part"), (part = 3));
    else if (part === 2 && /^Article (II|III|IV): /.test(one) && t.length < 80) open(`The Second Part, ${one.replace(/\.$/, "")}`);
    else if (part === 3 && /^[IVX]+\. [^\n]+$/.test(t) && t.length < 90) open(`The Third Part, ${one.replace(/\.$/, "")}`);
    else if (/^Dr\. Martin Luther subscribed\.$/.test(t)) (open("The Subscriptions"), saChapters.at(-1)!.ps.push(p), (part = 4));
    else saChapters.at(-1)!.ps.push(p);
  }
  // the signatures wrap at the page's width; a new line stays only after a full stop or colon, or before the next "Reverend"
  const unwrap = (title: string, verses: Verse[]) => (title === "The Subscriptions" ? verses.map((x) => ({ ...x, t: x.t.replace(/(?<![.:])\n(?!The Reverend)/g, " ") })) : verses);
  await writeBook(...W, "smalcald", saChapters.map((c) => ({ title: c.title, verses: unwrap(c.title, withSubheads(c.ps, (p) => /^Of the False Repentance|^Of the Invocation/.test(p))) })), 23);

  // Large Catechism
  const lcAll = await concordParas(1722);
  const lc = between(lcAll, /^Preface$/, /^(This text was converted|Project Gutenberg Etext)/);
  const heads: [RegExp, string][] = [
    [/^Preface$/, "Preface"],
    [/^SHORT PREFACE OF DR\. MARTIN LUTHER\.$/, "Short Preface"],
    [/^The First Commandment\.$/, "The First Commandment"],
    [/^The Second Commandment\.$/, "The Second Commandment"],
    [/^The Third Commandment\.$/, "The Third Commandment"],
    [/^The Fourth Commandment\.$/, "The Fourth Commandment"],
    [/^The Fifth Commandment\.$/, "The Fifth Commandment"],
    [/^The Sixth Commandment\.$/, "The Sixth Commandment"],
    [/^The Seventh Commandment\.$/, "The Seventh Commandment"],
    [/^The Eighth Commandment\.$/, "The Eighth Commandment"],
    [/^The Ninth and Tenth Commandments$/, "The Ninth and Tenth Commandments"],
    [/^Conclusion of the Ten Commandments\.$/, "Conclusion of the Ten Commandments"],
    [/^Part Second\. OF THE CREED\.$/, "Of the Creed"],
    [/^Article I\.$/, "The Creed, Article I"],
    [/^Article II\.$/, "The Creed, Article II"],
    [/^Article III\.$/, "The Creed, Article III"],
    [/^Part Third\. OF PRAYER\.$/, "Of Prayer: the Lord’s Prayer"],
    [/^The First Petition\.$/, "The First Petition"],
    [/^The Second Petition\.$/, "The Second Petition"],
    [/^The Third Petition\.$/, "The Third Petition"],
    [/^The Fourth Petition\.$/, "The Fourth Petition"],
    [/^The Fifth Petition\.$/, "The Fifth Petition"],
    [/^The Sixth Petition\.$/, "The Sixth Petition"],
    [/^The Seventh and Last Petition\.$/, "The Seventh and Last Petition"],
    [/^Part Fourth\.$/, "Of Baptism"],
    [/^\[Part Fifth\.\]$/, "Of the Sacrament of the Altar"],
    [/^Conclusion$/, "Conclusion"],
  ];
  let at = 0;
  const lcChapters = split(lc, (p) => {
    if (at < heads.length && heads[at][0].test(p.trim())) return heads[at++][1];
    return undefined;
  });
  const drop = /^(Part First\. The Ten Commandments\.|OF BAPTISM\.|OF THE SACRAMENT OF THE ALTAR\.|The Lord's Prayer\.)$/;
  await writeBook(...W, "small-catechism", await smallCatechism(), 9);
  await writeBook(...W, "large-catechism", lcChapters.map((c) => ({ title: c.title, verses: numbered(c.ps.filter((p) => !drop.test(p.trim())).map(concordPara)) })), heads.length);

  await concordCreeds();
  await concordScans();
}

// ── The rest of the Book of Concord: the Three Creeds, the Treatise on the Power and Primacy of the Pope, the Formula of Concord ──
//
// The Creeds: Wikisource's proofread transcription of the Triglotta's page (its slips put right against the scans, CREED_SLIPS).
// The Treatise and the Formula of Concord (Epitome and Solid Declaration), by the method of the three books from scans
// below: archive.org's OCR of the English pages of one scan of the 1921 Triglotta is the base (its layout gives the
// paragraphs and headings); each word is settled by a vote of archive.org's OCR of three more scans of the same printing
// and, where it has the text, Project Wittenberg's e-text of the Triglotta's English (the Treatise, the Epitome and the
// Solid Declaration's first three articles; it has no more of the Solid Declaration). What the vote leaves unsettled is
// listed in data/raw/christian/concord-doubts.txt; readings settled from the page images are rows in CONCORD_READ.
// (The Triglotta's paragraph numbers stand in the Latin and German columns only; footnotes are left out.)

/** Wikisource's slips (pages marked proofread), against three of the scans and Project Wittenberg. */
const CREED_SLIPS: [string, string][] = [["hegotten", "begotten"], ["human flesh subsisting,", "human flesh subsisting."]];

async function concordCreeds() {
  const url = "https://en.wikisource.org/w/api.php?action=parse&page=Concordia_Triglotta%2FThe_Three_Creeds&prop=text&format=json&formatversion=2";
  const all = wikiLines(JSON.parse(await cached("christian", "ws-three-creeds.json", url)).parse.text as string);
  const heads: [RegExp, string][] = [
    [/^The Apostles' Creed\.$/, "The Apostles’ Creed"],
    [/^The Nicene Creed\.$/, "The Nicene Creed"],
    [/^The Creed of Athanasius\.$/, "The Creed of Athanasius"],
  ];
  const chapters: { title: string; note?: string; ls: string[] }[] = [];
  for (const l0 of all.slice(all.indexOf("THE THREE UNIVERSAL OR ECUMENICAL CREEDS."), all.indexOf("Layout 2"))) {
    const l = CREED_SLIPS.reduce((t, [a, b]) => t.replace(a, b), l0);
    const h = heads.find(([re]) => re.test(l));
    if (h) chapters.push({ title: h[1], ls: [] });
    else if (l === "Written against the Arians.") chapters.at(-1)!.note = l;
    else if (chapters.length) chapters.at(-1)!.ls.push(l);
  }
  const text = chapters.flatMap((c) => c.ls).join("\n");
  for (const [a] of CREED_SLIPS) if (!all.some((l) => l.includes(a))) throw new Error(`creeds: "${a}" is gone from the source`);
  if (/[^\x20-\x7e\n]/.test(text)) throw new Error("creeds: a stray mark");
  await writeBook("book-of-concord", "triglotta", "creeds", chapters.map((c) => ({ title: c.title, note: c.note, verses: numbered(c.ls) })), 3);
}

/** Four scans of the 1921 printing on archive.org; the first is the base. */
const TRIGLOT = ["concordiatriglot0000facu", "triglottaconcord0000unse", "concordiatriglot00unse", "concordiatriglot0000unse"];
type TLine = { page: number; col: number; x: number; top: number; right: number; h: number; t: string };
type TPart = "treatise" | "epitome" | "solid";
const ENGLISH_WORD = /^(the|and|of|that|which|is|to|not|this|be|with|by|it|are|we|they|he|his|for|as|have|shall)$/i;

/**
 * One scan's English pages of the Treatise and of the Formula's two parts, as lines, cached as <scan>-english.json: the running
 * head and the signature line at the foot left out, a line's words beyond the middle of the page (a second column, or
 * a reader's notes in the margin) set apart as column 1.
 */
async function triglotEnglish(id: string): Promise<Record<TPart, TLine[][]>> {
  const file = path.join(ROOT, "data", "raw", "christian", "ocr", `${id}-english.json`);
  if (existsSync(file)) return JSON.parse(await readFile(file, "utf8"));
  const xml = await IA_XML(id);
  const widths = [...xml.matchAll(/<OBJECT\b[^>]*?\bwidth="(\d+)"/g)].map((m) => Number(m[1]));
  const pages = djvuLines(xml);
  if (widths.length !== pages.length) throw new Error(`${id}: ${widths.length} page sizes for ${pages.length} pages`);
  const find = (re: RegExp, from = 0) => {
    const i = pages.findIndex((ls, k) => k >= from && ls.some((l) => re.test(l.t)));
    if (i < 0) throw new Error(`${id}: no page with ${re}`);
    return i;
  };
  // (each part's first English page holds the end of what goes before it, above the part's heading)
  // (the Solid Declaration's English begins on the page after its title page)
  const heads: Record<TPart, RegExp | null> = { treatise: /^OF THE POWER AND PRIMACY$/, epitome: /^OF THE SUMMARY CONTENT/, solid: null };
  const t0 = find(heads.treatise!);
  const f0 = find(/^SUMMARY CONTENT \[EPITOME\]/);
  const s0 = find(/^Thorough, Pure, Correct, and Final/, f0);
  const ranges: Record<TPart, [number, number]> = { treatise: [t0, find(/^ENCHIRIDION\.?$/i, t0)], epitome: [f0, s0], solid: [s0 + 1, find(/CATALOGU[SE] /, s0)] };
  const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
  const out = { treatise: [], epitome: [], solid: [] } as Record<TPart, TLine[][]>;
  for (const part of ["treatise", "epitome", "solid"] as TPart[]) {
    let started = !heads[part];
    for (let p = ranges[part][0]; p < ranges[part][1]; p++) {
      const words = pages[p].flatMap((l) => l.t.split(" "));
      if (words.filter((w) => ENGLISH_WORD.test(w)).length < 0.12 * words.length || words.length < 20) continue;
      let ls = [...pages[p]].sort((a, b) => a.top - b.top);
      if (!started) {
        const h = ls.find((l) => heads[part]!.test(l.t));
        if (!h) continue;
        ls = ls.filter((l) => l.top >= h.top);
        started = true;
      }
      const pitch = median(ls.slice(1).map((l, k) => l.top - ls[k].top).filter((d) => d > 0.5 * median(ls.map((x) => x.h))));
      // the running head (with the page's number), set well above the text
      const row = ls.filter((l) => l.top < ls[0].top + 0.6 * pitch);
      const next = ls.find((l) => l.top >= ls[0].top + 0.6 * pitch);
      if (next && next.top - ls[0].top > 1.8 * pitch && /\d{3}|Formula|Concord|Smal|Decl|Epit|Pope|Bishops/i.test(row.map((l) => l.t).join(" "))) ls = ls.filter((l) => !row.includes(l));
      // the signature line at the foot ("Concordia Triglotta. 33")
      const foot = ls.filter((l) => l.top > ls.at(-1)!.top - 0.6 * pitch);
      const above = ls.filter((l) => !foot.includes(l)).at(-1);
      if (above && /Concordia|Triglot|^\W*\d{1,3}\W*$/.test(foot.map((l) => l.t).join(" ")) && foot[0].top - above.top > 1.15 * pitch) ls = ls.filter((l) => !foot.includes(l));
      // a line set in the right half of the page, and the words after a wide space, belong to the second column
      const half = 0.46 * widths[p];
      out[part].push(
        ls.flatMap((l) => {
          const ws = l.t.split(" ").map((t, k) => ({ t, b: l.boxes[k], col: 0 }));
          for (const [k, w] of ws.entries()) w.col = l.x >= half || (k > 0 && (ws[k - 1].col === 1 || w.b[0] - ws[k - 1].b[2] > 2 * l.h)) ? 1 : 0;
          return [0, 1].flatMap((col) => {
            const c = ws.filter((w) => w.col === col);
            if (!c.length) return [];
            // (where the line is set from: its first word, not a speck before it)
            const from = c.find((w) => !/^[^A-Za-z0-9"“‘'(\[]+$/.test(w.t)) ?? c[0];
            return [{ page: p, col, x: from.b[0], top: l.top, right: Math.max(...c.map((w) => w.b[2])), h: l.h, t: c.map((w) => w.t).join(" ") }];
          });
        }),
      );
    }
  }
  await writeFile(file, JSON.stringify(out));
  return out;
}

type BLine = TLine & { indent: number; centred: boolean };
/**
 * English pages → the lines in reading order (the left column, then the right), each with how far it is set in from
 * the column's edge (a share of the column's width) and whether it is set in the middle; marks in the margin left out.
 */
function triglotBody(pages: TLine[][]): BLine[] {
  const pct = (xs: number[], q: number) => xs.sort((a, b) => a - b)[Math.floor(xs.length * q)] ?? 0;
  const out: BLine[] = [];
  for (const ls of pages) {
    let w0 = 0;
    for (const col of [0, 1]) {
      let cl = ls.filter((l) => l.col === col).sort((a, b) => a.top - b.top);
      const long = cl.filter((l) => l.right - l.x > 0.5 * Math.max(0, ...cl.map((x) => x.right - x.x)));
      // (a line or two run over into the second column: words, not the page's number or specks)
      const few = long.length < 3;
      if (few) cl = cl.filter((l) => /[A-Za-z]{4}/.test(l.t));
      if (!cl.length) continue;
      const left = few ? Math.min(...cl.map((l) => l.x)) : pct(long.map((l) => l.x), 0.25);
      const right = few ? left + (w0 || Math.max(...cl.map((l) => l.right)) - left) : pct(long.map((l) => l.right), 0.75);
      const w = right - left;
      if (col === 0) w0 = w;
      for (const l of cl) {
        if (l.x < left - 0.04 * w && l.right - l.x < 0.3 * w) continue;
        out.push({ ...l, indent: (l.x - left) / w, centred: l.x - left > 0.1 * w && right - l.right > 0.1 * w });
      }
    }
  }
  return out;
}

const PW = "https://www.projectwittenberg.org/etext/boc/";
/** A Project Wittenberg e-text of the Triglotta's English: its text, without the header, the footer and the paragraph numbers ("12]"). */
async function wittenberg(file: string) {
  const raw = (await cached("christian", `pw-${file.replace("/", "-")}`, PW + file)).replace(/\r/g, "");
  // (some files hold a broken first copy of the text before the whole one: the last header starts it)
  const head = [...raw.matchAll(/\(St\. Louis: Concordia Publishing House, 1921\)[^\n]*\n/g)].at(-1);
  const end = raw.search(/\n\s*_{20,}\s*\n\s*This text was converted/);
  if (!head || end < 0) throw new Error(`wittenberg ${file}: header or footer`);
  let depth = 0;
  return raw.slice(head.index! + head[0].length, end).replace(/\[|\](?:\s)?|\b\d+\] ?/g, (m) => {
    if (m === "[") return depth++, m;
    // (a "]" closes an open bracket, after a figure too: "[Gal. 1, 8]")
    if (depth) return depth--, m;
    return "";
  });
}

/** A heading, by the first letters of its first line: with a title, it opens a chapter (lines it runs on to, `tail`, are part of it). */
type CHead = { key: string; title?: string; tail?: string[]; whole?: boolean; lead?: boolean };
/** The articles' headings as each part prints them: [first letters, Epitome, Solid Declaration]. */
const ARTICLES: [string, string, string?][] = [
  ["oforiginalsin", "Article I: Of Original Sin"],
  ["offreewill", "Article II: Of Free Will", "Article II: Of Free Will, or Human Powers"],
  ["oftherighteousnessoffaith", "Article III: Of the Righteousness of Faith before God"],
  ["ofgoodworks", "Article IV: Of Good Works"],
  ["ofthelawandthegospel", "Article V: Of the Law and the Gospel"],
  ["ofthethirduse", "Article VI: Of the Third Use of the Law", "Article VI: Of the Third Use of God’s Law"],
  ["ofthe(lords|holy)supper", "Article VII: Of the Lord’s Supper", "Article VII: Of the Holy Supper"],
  ["ofthepersonofchrist", "Article VIII: Of the Person of Christ"],
  ["ofthedescentofchrist", "Article IX: Of the Descent of Christ to Hell"],
  ["ofchurchrites", "Article X: Of Church Rites Which are [Commonly] Called Adiaphora or Matters of Indifference", "Article X: Of Church Rites, Which are [Commonly] Called Adiaphora, or Matters of Indifference"],
  ["ofgodseternalforeknowledge", "Article XI: Of God’s Eternal Foreknowledge [Predestination] and Election"],
  ["ofotherfactions", "Article XII: Of Other Factions [Heresies] and Sects, Which Never Embraced the Augsburg Confession", "Article XII: Of Other Factions [Heretics] and Sects, Which Never Embraced the Augsburg Confession"],
];
const SUBHEADS = ["statuscontroversiae", "affirmativa", "negativa", "antithesis"];
/** Sub-headings in italics, as wide as a line of text: known by their words, after a finished sentence. */
const ITALIC_HEADS = ["erroneousarticlesof", "articlesthatcannotbetolerated", "errorofthe", "errorsofthe"];
const CONCORD_HEADS: Record<TPart, CHead[]> = {
  treatise: [
    { key: "ofthepowerandprimacy", title: "Of the Power and Primacy of the Pope", tail: ["ofthepope", "treatisecompiled", "assembledatsmalcald", "year"] },
    { key: "ofthepowerandjurisdictionofbishops", title: "Of the Power and Jurisdiction of Bishops", whole: true },
    { key: "doctorsandpreachers", title: "Doctors and Preachers Who Subscribed", tail: ["whosubscribed", "andapology"] },
  ],
  epitome: [{ key: "ofthesummarycontent", title: "Of the Summary Content, Rule, and Standard" }, ...ARTICLES.map(([key, title]) => ({ key, title })), ...SUBHEADS.map((key) => ({ key })), ...ITALIC_HEADS.map((key) => ({ key, lead: true }))],
  solid: [{ key: "ofthecomprehensivesummary", title: "Of the Comprehensive Summary, Foundation, Rule, and Standard" }, ...ARTICLES.map(([key, title, solid]) => ({ key, title: solid ?? title })), ...SUBHEADS.map((key) => ({ key })), ...ITALIC_HEADS.map((key) => ({ key, lead: true }))],
};
const CONCORD_BOOKS: Record<TPart, [string, number, string?]> = { treatise: ["treatise", 3], epitome: ["formula-epitome", 13], solid: ["formula-solid", 14, "Preface"] };

/**
 * Words a scan's OCR lost (a whole line, or most of one), or read as specks: between two of the base's words that two
 * witnesses or more find, where two of the witnesses have the same run of words and the base has none of four words or
 * more, or only words no witness has, the run is put in the base in their place (the vote then settles its words as any
 * other's); never across a page turn. Returns the base with the runs, and the list of them.
 */
function fillLost(base: { w: string; line: number }[], pageOf: (line: number) => number, witnesses: Witness[]) {
  const keys = base.map((x) => digitKey(x.w));
  const maps = witnesses.map((w) => fill(alignTokens(keys, w.words.map(digitKey))));
  const found = base.map((_, i) => maps.filter((m) => m[i] >= 0).length);
  const out: { w: string; line: number }[] = [];
  const log: string[] = [];
  const runKey = (ws: string[]) => ws.map(digitKey).join("");
  const same = (x: string[], y: string[]) => {
    const kx = runKey(x);
    const ky = runKey(y);
    return kx.length >= 12 ? lev(kx, ky, Math.ceil(kx.length / 6)) <= kx.length / 8 : kx.length > 0 && kx === ky;
  };
  let a = -1;
  for (let b = 0; b <= base.length; b++) {
    if (b < base.length && found[b] < 2) continue;
    const between = base.slice(a + 1, b);
    let best: string[] | null = null;
    if (a >= 0 && b < base.length && pageOf(base[a].line) === pageOf(base[b].line) && between.every((_, k) => found[a + 1 + k] === 0)) {
      const runs = maps.map((m, k) => (m[a] >= 0 && m[b] > m[a] + 1 && m[b] - m[a] <= 40 ? witnesses[k].words.slice(m[a] + 1, m[b]) : null));
      for (let x = 0; x < runs.length && !best; x++) for (let y = x + 1; y < runs.length && !best; y++) if (runs[x] && runs[y] && same(runs[x]!, runs[y]!)) best = runs[x];
      if (best && !between.length && best.length < 4) best = null;
    }
    if (best) {
      log.push(`lost\tpdf page ${pageOf(base[a].line)}: ${base.slice(Math.max(0, a - 3), a + 1).map((x) => x.w).join(" ")} ${between.length ? `{${between.map((x) => x.w).join(" ")}} ` : ""}[${best.join(" ")}] ${base.slice(b, b + 3).map((x) => x.w).join(" ")}`);
      for (const w of best) out.push({ w, line: between[0]?.line ?? base[a].line });
    } else out.push(...between);
    if (b < base.length) out.push(base[b]);
    a = b;
  }
  return { words: out, log };
}

/**
 * Paragraphs as the page images set them, where the scans' layout misled: "book c|split|first words" opens a paragraph
 * at those words (a line OCR lost, put back, opened one); "book c|run|first words" runs the paragraph that opens with
 * them on from the one before.
 */
const CONCORD_PARAS = `
treatise 3|split|Philip Melanchthon subscribes with his own hand.
treatise 3|split|John Brentz, Minister of Hall.
treatise 2|split|From all these things it is clear
formula-epitome 8|split|21. Hence we hereby utterly
formula-solid 12|run|10, 32.
`;

/** Readings settled from the page images of the first scan (concordiatriglot0000facu): "book c|as the vote left it|as printed", the old text standing once in the chapter ("\\n": a new line, "¦": a "|"). */
const CONCORD_READ = `
treatise 2|to re store this jurisdiction|to restore this jurisdiction
formula-solid 13|But thow hast played|But thou hast played
formula-solid 1|unrefuted and un-overthrown.|unrefuted and unoverthrown.
formula-solid 4|quid esset: ,,Deponite veterem hominem et induite novum ", cum dicit in consequentibus: »Quapropter|quid esset: „Deponite veterem hominem et induite novum“, cum dicit in consequentibus: „Quapropter
formula-solid 4|loquimini veritatem. Ecce,|loquimini veritatem.“ Ecce,
formula-solid 4|succeeding words:" Putting away lying, speak the truth. "Behold,|succeeding words: "Putting away lying, speak the truth." Behold,
formula-solid 9|(quod est ecclesia), sew est medium|(quod est ecclesia), seu est medium
formula-solid 9|sacramentaliter sew modo|sacramentaliter seu modo
formula-solid 10|of the ALLOEO- SIs!|of the ALLOEOSIS!
treatise 1|Hugubiwm,|Eugubium,
treatise 1|he that as chief|he that is chief
treatise 1|Tell it unto the Church.)|Tell it unto the Church.]
treatise 2|ordaining]: J give|ordaining]: I give
formula-epitome 2|139, 14; Eccl.|139, 14; Eccl. 12, 1.
formula-epitome 7|2, UB ff.|2, 16 ff.
formula-epitome 12|2 Pet. 3, 9; I. John|2 Pet. 3, 9; 1 John
formula-solid 10|writings {and we wish|writings [and we wish
formula-solid 13|Phil. 1, 6-[1 Pet 5, 10;|Phil. 1, 6 [1 Pet. 5, 10];
formula-solid 2|three Ecumemcal Oreeds|three Ecumenical Creeds
formula-solid 2|received at Smailcald|received at Smalcald
formula-solid 4|decide it, oe. doctrine|decide it, our doctrine
formula-solid 4|Dvveoyovrtes magaxahoduev:|Συνεργοῦντες παρακαλοῦμεν:
formula-solid 4|than subiectwm convertendum|than subiectum convertendum
formula-solid 5|written: Justificatio est|written: Iustificatio est
formula-solid 5|articulo tustificationis|articulo iustificationis
formula-solid 5|forma aut [are aut causa|forma aut pars aut causa
formula-solid 5|Holy Ghost we are anew|Holy Ghost we are born anew
formula-epitome 13|celebrated and said. Church.|celebrated and said.
formula-solid 5|non eacludantur.|non excludantur.
formula-solid 5|Hab. 2, 4; Rom. paul|Hab. 2, 4; Rom. 1, 17.
formula-solid 7|God will me punish|God will not punish
formula-solid 9|churches, and\\nconfess that|churches, and confess that
formula-solid 9|4, That they are only figures|4. That they are only figures
formula-solid 10|ddo0 voces axowwrytous moos éavtas navtdnaocw,|δύο φύσεις ἀκοινωνήτους πρὸς ἑαυτὰς παντάπασιν,
formula-solid 10|both words, xowwvia and év@ois,|both words, κοινωνία and ἕνωσις,
formula-solid 10|Eph. 1, 22; Heb. ONS Cor. 15, 27; John 1513;- La, 51.|Eph. 1, 22; Heb. 2, 8; 1 Cor. 15, 27; John 1, 3; 14, 51.
formula-solid 10|in heaven and in earth.' To which|in heaven and in earth." To which
formula-solid 12|[and for evraéia worthy|[and for εὐταξία worthy
formula-solid 12|Acts L6xSs7. 21, 26. 572: Cor: 9; 19.|Acts 16, 3; 21, 26; 1 Cor. 9, 19.
formula-solid 12|of an christian nature|of an unchristian nature
formula-solid 12|a sin that "deserves to be rebuked|a sin that deserves to be rebuked
formula-solid 13|the WHOLE WORLD,¦ 1 John|the WHOLE WORLD, 1 John
formula-solid 13|children of God :His own glory|children of God His own glory
formula-solid 13|Mal. 102 f:|Mal. 1, 2 f.
formula-solid 14|what is the Augs- burg Confession|what is the Augsburg Confession
formula-solid 14|is the chief cause" '],—which|is the chief cause"],—which
formula-solid 12|its artieles,|its articles,
formula-solid 9|taken, conseerated,|taken, consecrated,
formula-solid 10|have eraftily|have craftily
formula-solid 9|He neither ean nor|He neither can nor
formula-solid 9|corpus mewm,|corpus meum,
formula-solid 4|coactum omma facere|coactum omnia facere
formula-solid 9|condemnable opiniomes|condemnable opiniones
formula-solid 9|account of owr salvation|account of our salvation
formula-solid 6|this propo- sition|this proposition
formula-solid 10|Rom. 1, 4:" He is declared and proved to be a Son of God with power. "John [17, 10] calls it" glorified. "Vol. 5|Rom. 1, 4: "He is declared and proved to be a Son of God with power." John [17, 10] calls it "glorified." Vol. 5
formula-solid 6|4, Also in some others|4. Also in some others
formula-solid 10|Paulus quidam tisdem,|Paulus quidam iisdem,
formula-solid 13|God loved the wortp and|God loved the WORLD and
formula-solid 12|1, Therefore we reject and condemn as wrong|1. Therefore we reject and condemn as wrong
formula-solid 4|l. First, the folly of the Stoics|1. First, the folly of the Stoics
formula-solid 9|l. The first is this article of our faith|1. The first is this article of our faith
`;

const concordRows = (table: string) =>
  table
    .split("\n")
    .filter((r) => r.trim() && !r.startsWith("#"))
    .map((r) => {
      const [ref, a, b] = r.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
      const [book, c] = ref.split(" ");
      return { ref, book, c: Number(c), a, b };
    });

/** The form words are lined up by: letters, or the figures of a number ("54, 5;"). */
const digitKey = (w: string) => keyOf(w) || w.replace(/[^0-9]/g, "");
/**
 * A line of OCR (or of the e-text) put in the form the readings are compared in: "i. e.," as OCR reads the italic
 * letters ("7. ¢.,", "%.e.,", "i.é.)") written as this version writes it elsewhere; a chapter and verse as the
 * Triglotta sets them ("10, 8", "2, 1. 5", "Cor. 2", "9 ff."); "@" (OCR's "a"); a space OCR read as a stop between two words ("which.no"),
 * or as a hyphen before a short word ("reject-the"), given back; specks before the rest of a broken word ("‘tended").
 */
const idEst = (t: string) =>
  idEst0(t)
    .replace(/^[‘'’_,.\s]+(?=[a-z])/, "")
    .replace(/\bete([.,;:\]])/g, "etc$1")
    .replace(/\bwpon\b/g, "upon")
    .replace(/(?<![\w-])im(?![\w-])/g, "in")
    .replace(/(\d),(?=\d)/g, "$1, ")
    .replace(/(\d)\.(?=\d)/g, "$1. ")
    .replace(/(\d)(?=ff?\.)/g, "$1 ")
    .replace(/([A-Za-z]\.)(?=\d)/g, "$1 ")
    .replace(/(\w)\.\.(?=\w)/g, "$1 ")
    .replace(/(\w)@(?=\s|$)/g, "$1 a")
    .replace(/(^|\s)@(?=\s|$)/g, "$1a")
    .replace(/\b([a-z]{2,}[.,])(?=[a-z]{2,}\b)/g, "$1 ")
    .replace(/\b([a-z]{2,})-(?=(the|and|of|a|to|in|with|for|is|be|as|by|that|it)\b)/g, "$1- ");
const idEst0 = (t: string) => t.replace(/(^|[\s(\[])[%iíl1I47|]\s?[.,]\s?[eéèê€¢@c]\s?([.,]{1,2}|[.,]?\))(?=\s|$)/g, (_, a: string, p: string) => `${a}IDEST.${p.includes(",") || p.includes(")") ? "," : ""}`);
/** ("i.e." stands as IDEST while the words are compared: the vote would take a short common word for it) */
const unIdEst = (t: string) => t.replace(/IDEST\./g, "i.e.");

async function concordScans() {
  const W = ["book-of-concord", "triglotta"] as const;
  const vocab = await englishVocab();
  const scans: Record<TPart, TLine[][]>[] = [];
  for (const id of TRIGLOT) scans.push(await triglotEnglish(id));
  const fe = [...Array(13).keys()].map((k) => `fc/fce${String(k).padStart(2, "0")}.asc`);
  const pw: Record<TPart, string> = {
    treatise: await wittenberg("tr/primacy.asc"),
    epitome: (await Promise.all(fe.map(wittenberg))).join("\n\n"),
    solid: (await Promise.all(["fc/fcsd01.asc", "fc/fcsd02.asc", "fc/fcsd03.asc"].map(wittenberg))).join("\n\n"),
  };
  const doubts: string[] = [];
  const books: Record<string, Chapter[]> = {};
  for (const part of ["treatise", "epitome", "solid"] as TPart[]) {
    const [book, count, first] = CONCORD_BOOKS[part];
    // every scan's lines (the first is the base), and their words; a paragraph opens where a line is set in from the
    // column's edge in two of the four scans (OCR loses or misplaces a line's first letters now and then)
    const bodies = scans.map((s) => triglotBody(s[part]).map((l) => ({ ...l, t: idEst(l.t) })));
    const L = bodies[0];
    const join = hyphenRule(L.map((l) => l.t).join("\n"), [...bodies.slice(1).map((b) => b.map((l) => l.t).join("\n")), pw[part]], vocab);
    const setIn = (l: BLine) => l.indent > 0.03 && l.indent < 0.105;
    const scanWords = bodies.map((b) => lineWords(b.map((l) => ({ ...l, kind: "t" })), join));
    const opens = new Array<number>(L.length).fill(0);
    {
      // (a line's first word: the first with a letter or figure, not a speck before it)
      const firstOf = scanWords.map((ws) => {
        const seen = new Set<number>();
        return ws.map((x) => digitKey(x.w) !== "" && !seen.has(x.line) && !!seen.add(x.line));
      });
      const keys0 = scanWords[0].map((x) => digitKey(x.w));
      const maps = scanWords.slice(1).map((ws) => fill(alignTokens(keys0, ws.map((x) => digitKey(x.w)))));
      for (const [i, x] of scanWords[0].entries()) {
        if (!firstOf[0][i]) continue;
        opens[x.line] = (setIn(L[x.line]) ? 1 : 0) + maps.reduce((n, m, k) => n + (m[i] >= 0 && firstOf[k + 1][m[i]] && setIn(bodies[k + 1][scanWords[k + 1][m[i]].line]) ? 1 : 0), 0);
      }
    }

    // what each line is: a chapter's heading (or a line of it), a sub-heading, text opening a paragraph, text, a line of
    // verse; a lone figure or mark just above a chapter's heading (the article's number, as OCR reads it) is let go
    type Kind = "chapter" | "ctail" | "sub" | "para" | "text" | "verse" | "drop";
    const heads = CONCORD_HEADS[part];
    const match = (t: string, key: string) => {
      const k = keyOf(t);
      return new RegExp(`^${key}`).test(k) || (!/[(|]/.test(key) && key.length >= 8 && lev(k.slice(0, key.length), key, 2) <= 2);
    };
    const kinds: Kind[] = [];
    const chapterOf: (CHead | undefined)[] = [];
    let mode: "text" | "chead" | "sub" = "text";
    let cur: CHead | undefined;
    let hanging = false;
    for (const [i, l] of L.entries()) {
      // (headings are set in capitals, or stand alone on their line; under the subscriptions' heading the lines after
      // a name's first are set in further, as lines of verse elsewhere)
      const letters = l.t.replace(/[^A-Za-z]/g, "");
      const caps = letters.length >= 4 && letters.replace(/[A-Z]/g, "").length < 0.25 * letters.length;
      const ended = i === 0 || /[.:;?!)\]"'”’]$/.test(L[i - 1].t) || !["para", "verse", "text"].includes(kinds[i - 1]);
      const h = heads.find((x) => match(l.t, x.key) && (x.whole ? keyOf(l.t).length <= x.key.length + 2 : x.lead ? ended && l.t.length < 60 : caps));
      // (not after a line of text that stops in the middle of a word or sentence)
      const opening = opens[i] >= 2 && !(i > 0 && /[A-Za-z-]$/.test(L[i - 1].t) && L[i - 1].t.length > 20 && ["para", "text"].includes(kinds[i - 1]));
      let kind: Kind;
      if (h?.title) {
        kind = "chapter";
        mode = "chead";
        cur = h;
        hanging = h.key === "doctorsandpreachers";
        const j = kinds.length - 1;
        if (j >= 0 && L[j].page === l.page && keyOf(L[j].t).length <= 5 && kinds[j] !== "chapter") kinds[j] = "drop";
      } else if (h) {
        kind = "sub";
        mode = "sub";
      } else if (/^Concordia Triglotta\.?$/.test(l.t) || (/^\W*\d{1,4}\W*$/.test(l.t) && l.indent > 0.5)) kind = "drop";
      else if (mode === "chead" && (caps || cur?.tail?.some((t) => match(l.t, t)))) kind = "ctail";
      else if (mode !== "text" && !opening) kind = mode === "chead" ? "ctail" : "sub";
      else {
        kind = mode !== "text" || opening ? "para" : !hanging && l.indent >= 0.105 ? "verse" : "text";
        mode = "text";
      }
      kinds.push(kind);
      chapterOf.push(cur);
    }
    // a sub-heading set in italics: up to three lines, the first opening a paragraph (or set in the middle, after a
    // finished sentence), the last set in the middle, and a paragraph opening after them
    if (!hanging)
      for (let i = 1; i < L.length; i++) {
        if (!["para", "verse", "text"].includes(kinds[i])) continue;
        const ended = /[.:;?!)\]"'”’]$/.test(L[i - 1].t) || !["para", "verse", "text"].includes(kinds[i - 1]);
        if (!(kinds[i] === "para" || (L[i].centred && ended))) continue;
        for (let n = 1; n <= 3 && i + n < L.length; n++) {
          const last = L[i + n - 1];
          if (last.page !== L[i].page || (n > 1 && kinds[i + n - 1] === "para")) break;
          if (last.centred && (kinds[i + n] === "para" || kinds[i + n] === "sub" || kinds[i + n] === "chapter")) {
            for (let k = i; k < i + n; k++) kinds[k] = "sub";
            break;
          }
        }
      }
    if (process.env.CONCORD_LINES) await writeFile(path.join(ROOT, "data", "raw", "christian", `concord-lines-${part}.txt`), L.map((l, i) => `${l.page}\t${kinds[i]}\t${opens[i]}\t${l.indent.toFixed(3)}${l.centred ? "c" : ""}\t${l.t}`).join("\n"));

    const witnesses: Witness[] = [
      ...TRIGLOT.slice(1).map((id, k) => ({ name: id, words: scanWords[k + 1].map((x) => x.w) })),
      { name: "Project Wittenberg", words: tokens(idEst(pw[part].replace(/_/g, "")), join) },
    ];
    const lost = fillLost(scanWords[0], (line) => L[line].page, witnesses);
    const words = lost.words;
    const r = settle(words.map((x) => x.w), words.map((x) => L[x.line].page), witnesses, vocab, digitKey);
    console.log(`${book}: ${lost.log.filter((x) => x.startsWith("lost\t")).length} lost runs put in, ${r.changed} readings settled by the vote, ${r.added} words put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
    // (not in what is left out: the chapters' headings, whose titles are set here, and the specks let go)
    const kept = { ...r, doubts: r.doubts.filter((d) => !["chapter", "ctail", "drop"].includes(kinds[words[d.at].line])) };
    doubts.push(`## ${book}`, ...lost.log, doubtList(kept, words.map((x) => x.w), (i) => L[words[i].line].page));

    // chapters and verses
    const chapters: { title: string; verses: { sub: string[][]; ts: string[] }[] }[] = first ? [{ title: first, verses: [] }] : [];
    let subs: string[][] = [];
    for (const [i, x] of words.entries()) {
      const kind = kinds[x.line];
      const starts = i === 0 || words[i - 1].line !== x.line;
      if (kind === "chapter") {
        if (starts && kinds[x.line - 1] !== "chapter") chapters.push({ title: chapterOf[x.line]!.title!, verses: [] });
        continue;
      }
      if (kind === "ctail" || kind === "drop") continue;
      const toks = r.out[i];
      if (kind === "sub") {
        const prev = subs.at(-1);
        if (starts && (!prev || /[.:]["']*$/.test(prev.filter((t) => t !== '"').at(-1) ?? ""))) subs.push([]);
        subs.at(-1)!.push(...toks);
        continue;
      }
      const c = chapters.at(-1)!;
      if ((kind === "para" && starts) || !c.verses.length || subs.length) {
        c.verses.push({ sub: subs, ts: [] });
        subs = [];
      }
      const v = c.verses.at(-1)!;
      if (kind === "verse" && starts && v.ts.length) v.ts.push("\n");
      v.ts.push(...toks);
    }
    // (specks: underscores; a stop OCR set apart from its word; a hyphen at a line's end before a capital: "Anti-Trinitarians")
    const text = (ts: string[]) =>
      unIdEst(quotes(ts.join(" ")).replace(/ ?— ?/g, "—").replace(/_/g, "").replace(/([A-Za-z])- (?=[A-Z][a-z])/g, "$1-").replace(/ +/g, " ").replace(/ ([!?;:,.])(?=[\s"\])]|$)/g, "$1").replace(/ ?\n ?/g, "\n").trim());
    const texts = chapters.map((c) => {
      const vs = c.verses.map((v) => v.ts);
      balance(vs, (t) => t);
      return c.verses.map((v, k) => [...v.sub.map(text), text(vs[k])].filter(Boolean).join("\n"));
    });
    for (const { ref, c, a, b } of concordRows(CONCORD_PARAS).filter((r) => r.book === book)) {
      const vs = texts[c - 1];
      const at = (vs ?? []).flatMap((t, k) => (a === "split" ? (t.split(` ${b}`).length === 2 ? [k] : []) : t.startsWith(b) ? [k] : []));
      if (at.length !== 1 || (a === "run" && at[0] === 0)) throw new Error(`concord paragraphs ${ref} ${a} "${b}": found ${at.length} times`);
      const k = at[0];
      if (a === "split") vs.splice(k, 1, vs[k].slice(0, vs[k].indexOf(` ${b}`)), vs[k].slice(vs[k].indexOf(` ${b}`) + 1));
      else vs.splice(k - 1, 2, `${vs[k - 1]} ${vs[k]}`);
    }
    if (texts.length !== count) throw new Error(`${book}: ${texts.length} chapters, expected ${count}`);
    books[book] = chapters.map((c, k) => ({ title: c.title, verses: numbered(texts[k]) }));
  }
  await writeFile(path.join(ROOT, "data", "raw", "christian", "concord-doubts.txt"), doubts.join("\n"));
  let read = 0;
  for (const { ref, book, c, a, b } of concordRows(CONCORD_READ)) {
    const vs = books[book]?.[c - 1]?.verses ?? [];
    const hits = vs.filter((v) => v.t.includes(a));
    if (hits.length !== 1 || hits[0].t.split(a).length !== 2) throw new Error(`concord ${ref}: "${a}" ${hits.length ? "found twice" : "not found"}`);
    hits[0].t = hits[0].t.replace(a, () => b);
    read++;
  }
  console.log(`concord: ${read} readings from the page images`);
  for (const [book, chapters] of Object.entries(books)) await writeBook(...W, book, chapters);
}

// ── The Westminster Confession (1646) and Shorter Catechism (1647), from Wikisource ──

async function wikisource(file: string, page: string, prop: "text" | "wikitext") {
  const url = `https://en.wikisource.org/w/api.php?action=parse&page=${page}&prop=${prop}&format=json&formatversion=2`;
  return JSON.parse(await cached("christian", file, url)).parse[prop] as string;
}

/** A rendered Wikisource page → its lines. */
const wikiLines = (html: string) =>
  decodeEntities(html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<(p|div|h\d|li|dt|dd|tr|br)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, ""))
    .replace(/\u200b/g, "")
    .split("\n")
    .map((l) => l.replace(/[\s\u00a0]+/g, " ").trim())
    .filter(Boolean);

async function westminster() {
  const W = ["westminster-standards", "assembly"] as const;
  await resetVersion(...W);

  // the Confession: S. W. Carruthers' transcription (1946) of Cornelius Burges's 1646 manuscript
  const all = wikiLines(await wikisource("ws-wcf.json", "The_Confession_of_Faith_of_the_Assembly_of_Divines_at_Westminster", "text"));
  const from = all.indexOf("CHAPTER I.");
  const to = all.findIndex((l) => l.startsWith("Charles Herle, Prolocutor"));
  if (from < 0 || to < 0) throw new Error("westminster: bounds");
  const chapters: { title: string; texts: string[] }[] = [];
  for (let i = from; i < to; i++) {
    const l = all[i];
    const head = /^CHAP(?:TER)?\.? ([IVXL]+)\.?$/.exec(l);
    if (head) {
      if (roman(head[1]) !== chapters.length + 1) throw new Error(`westminster: chapter ${l}`);
      chapters.push({ title: all[++i].replace(/^—/, "").replace(/\.$/, ""), texts: [] });
      continue;
    }
    const texts = chapters.at(-1)!.texts;
    const section = /^([IVXL]+)\. (.+)$/.exec(l);
    // (the list of Bible books in chapter I has "I. Samuel", "II. Kings"… : only the next number in order opens a section)
    if (!texts.length) texts.push(l);
    else if (section && roman(section[1]) === texts.length + 1) texts.push(section[2]);
    else texts[texts.length - 1] += /^[a-z]/.test(l) ? ` ${l}` : `\n${l}`;
    texts[texts.length - 1] = texts[texts.length - 1].replace("judical laws", "judicial laws"); // a slip in the transcription
  }
  const stray = chapters.flatMap((c, n) => c.texts.flatMap((t) => (/\n(?:[IVXL]+\.|CHAP)/.test(t.replace(/\nI{1,2}\. (Samuel|Kings|Chronicles)/g, "")) ? [n + 1] : [])));
  if (stray.length) throw new Error(`westminster: unsplit sections in chapters ${stray}`);
  await writeBook(...W, "confession", chapters.map((c) => ({ title: c.title, verses: numbered(c.texts) })), 33);

  // the Shorter Catechism: one verse per question; the proof texts and their letters are left out
  const src = (await wikisource("ws-wsc.json", "Westminster_Shorter_Catechism", "wikitext")).replace(/\r/g, "");
  const qa: string[] = [];
  let answering = false;
  for (const raw of src.slice(src.indexOf("Q. 1. "), src.indexOf("{{PD-old}}")).split("\n")) {
    if (/^\s/.test(raw) || !raw.trim()) continue;
    const l = raw.replace(/\{\{[^{}]*\}\}/g, "").replace(/\s*\[[a-z](\]|(?=,))/g, "").replace(/\]/g, "").replace(/ +/g, " ").replace("wherein thy were", "wherein they were").trim();
    const q = /^Q\. (\d+)\. (.+)$/.exec(l);
    if (q) {
      if (Number(q[1]) !== qa.length + 1) throw new Error(`shorter catechism: ${l}`);
      qa.push(q[2]);
      answering = false;
    } else if (l.startsWith("A. ")) {
      qa[qa.length - 1] += `\n${l.slice(3)}`;
      answering = true;
    } else qa[qa.length - 1] += answering ? ` ${l}` : `\n${l}`;
  }
  if (qa.length !== 107 || qa.some((t) => !t.includes("\n"))) throw new Error(`shorter catechism: ${qa.length}`);
  await writeBook(...W, "shorter-catechism", [{ title: "The Shorter Catechism", verses: numbered(qa) }]);
}

// ── The Heidelberg Catechism (1563), in the English printed at Tiffin, Ohio, 1879, from Wikisource ──

/** A proof text begins with its reference ("1 Cor. 6;20.—Ye are not your own…"). */
const PROOF = /^\W{0,2}(?:[123] )?[A-Z][a-z]+\.? ?\d+[;:,.] ?\d/;
/** The references set in brackets inside questions and answers, like footnote marks. */
const INLINE_REF = /\s*\((?:in )?(?:[123] )?[A-Z][a-z]*[.;]? ?\d[^()]*\)/g;

/** The question each of the 52 Lord's Days begins with (the printing misnumbers three of its day headings and drops the seventh). */
const LORDS_DAYS = [1, 3, 6, 9, 12, 16, 20, 24, 26, 27, 29, 31, 33, 35, 37, 40, 45, 46, 50, 53, 54, 57, 59, 62, 65, 69, 72, 75, 78, 80, 83, 86, 88, 92, 96, 99, 101, 103, 104, 105, 108, 110, 112, 113, 116, 120, 122, 123, 124, 125, 126, 127];

/** Chapters are the Lord's Days; a verse is one question with its answer, numbered as the catechism numbers it. */
async function heidelberg() {
  const W = ["heidelberg-catechism", "tiffin-1879"] as const;
  await resetVersion(...W);
  const all = wikiLines(await wikisource("ws-heidelberg.json", "The_Heidelberg_Catechism", "text"));
  const days: Verse[][] = [];
  let q = 0;
  let headed = false;
  let parts: string[] | null = null;
  const flush = () => {
    if (!parts) return;
    const t = parts.map((l) => l.replace(INLINE_REF, "").replace(/ \(1 Cor\. 1;30\..*$/, ".") // (one bracket, in question 18, is never closed)
.replace(/\?—\.?$/, "?").replace(/(?<!\.)\.\.(?!\.)/g, ".").replace(/ +([.,;:?!])/g, "$1")
      // words lost or doubled in the transcription
      .replace("partaker Christ", "partaker of Christ").replace("appointment Christ", "appointment of Christ").replace("willing willing", "willing").trim()).join("\n");
    // a full stop that stood inside (or was lost after) a bracketed reference
    days.at(-1)!.push({ v: String(q), t: /[.?!”]$/.test(t) ? t : `${t.replace(/,$/, "")}.` });
    parts = null;
  };
  for (const l of all.slice(all.findIndex((x) => /^1\. LORD.S DAY/.test(x)))) {
    // "*Question 1.—…", "*2. …", and once "*35 …"
    const head = /^(?:\*?(?:Question )?(\d+)[.—]+ ?|\*(\d+) )(.+)$/.exec(l);
    const n = head ? Number(head[1] ?? head[2]) : 0;
    if (/^\d+\. LORD.S DAY/.test(l)) {
      flush();
      headed = true;
    } else if (head && (n === q + 1 || (q === 73 && n === 73))) {
      // (question 74 is printed as a second "73")
      flush();
      q++;
      if (headed && !LORDS_DAYS.includes(q)) throw new Error(`heidelberg: a Lord's Day heading before question ${q}`);
      headed = false;
      if (LORDS_DAYS.includes(q)) days.push([]);
      parts = [head[3]];
    } else if (!parts) continue;
    else if (PROOF.test(l) || (!/[a-z]/.test(l) && /[A-Z]{4}/.test(l) && !/COMMANDMENT/.test(l)) || /^This work was published/.test(l)) flush();
    else if (!/^\(For the history/.test(l)) parts.push(l.replace(/^Answer\.— ?/, "").replace(/^(\d+)\. COMMANDMENT\.$/, "$1. Commandment."));
  }
  flush();
  if (q !== 129 || days.length !== 52) throw new Error(`heidelberg: ${q} questions, ${days.length} Lord's Days`);
  await writeBook(...W, "catechism", days.map((verses, i) => ({ title: `Lord’s Day ${i + 1}`, verses })), 52);
}

// ── Three books from scans alone (Theologia Germanica, The Interior Castle, The Dark Night of the Soul) ──
//
// The method (as for the Bundahishn and the Markandeya): archive.org's OCR of the scan is the base; each word is settled
// by a vote of independent readings — Windows' own OCR of the same page images (scripts/windows-ocr.ps1, run on the
// pages of archive.org's PDF rendered at 300 dpi grey, kept as data/raw/christian/ocr/winocr-<id>.txt), other scans of
// the same printing, and (to break ties only) other editions; what no vote settles is listed in
// data/raw/christian/<work>-doubts.txt, and every reading settled from the page images is a row in the table at the
// end of this part (TG_READ, IC_READ, DN_READ). No other transcription is used.

const scanFile = async (name: string) => {
  const file = path.join(ROOT, "data", "raw", "christian", "ocr", name);
  if (!existsSync(file)) throw new Error(`${name}: missing (Windows OCR of the scan's pages: see scripts/windows-ocr.ps1)`);
  return (await readFile(file, "utf8")).replace(/\r/g, "");
};


type DLine = { page: number; x: number; top: number; h: number; t: string; boxes: number[][] };

/** archive.org's djvu.xml → its lines, page by page (page = place in the book's PDF, from 0). */
function djvuLines(xml: string): DLine[][] {
  const ent = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return xml
    .split("<OBJECT")
    .slice(1)
    .map((o, page) =>
      [...o.matchAll(/<LINE>([\s\S]*?)<\/LINE>/g)].flatMap((m) => {
        const ws = [...m[1].matchAll(/coords="(\d+),(\d+),(\d+),(\d+)[^"]*"[^>]*>([^<]*)</g)].map((w) => ({ b: [+w[1], +w[4], +w[3], +w[2]], t: ent(w[5]).trim() })).filter((w) => w.t);
        if (!ws.length) return [];
        const top = Math.min(...ws.map((w) => w.b[1]));
        return [{ page, x: Math.min(...ws.map((w) => w.b[0])), top, h: Math.max(...ws.map((w) => w.b[3])) - top, t: ws.map((w) => w.t).join(" "), boxes: ws.map((w) => w.b) }];
      }),
    );
}

/** Windows OCR output (scripts/windows-ocr.ps1) → the text of each page. */
function winPages(txt: string): Map<number, string> {
  const out = new Map<number, string>();
  for (const part of txt.replace(/\r/g, "").split(/^### pdf page /m).slice(1)) {
    const n = Number(/^\d+/.exec(part)![0]);
    out.set(n, part.split("\n").slice(1).map((l) => l.split("\t").slice(1).join("\t")).join("\n"));
  }
  return out;
}

const OPEN = /^["“‘'`(\[]+$/;
/** Text → words, a line's broken word joined again, lone stops and marks attached to their word. */
function tokens(text: string, join: (a: string, b: string) => string): string[] {
  const t = text.replace(/([A-Za-z]+) ?[-‐¬]\s*\n\s*([a-z]+)/g, (_, a: string, b: string) => join(a, b));
  return attach(midHyphens(t).replace(/—(?=\S)/g, "— ").split(/\s+/).filter(Boolean));
}
function attach(ws: string[]): string[] {
  const out: string[] = [];
  let pending = "";
  for (const w of ws) {
    if (OPEN.test(w)) pending += w;
    else if (keyOf(w) === "" && !/\d/.test(w) && out.length && !pending) out[out.length - 1] += w;
    else {
      out.push(pending + w);
      pending = "";
    }
  }
  if (pending) out.push(pending);
  return out;
}

/** The form a reading is compared in: one kind of quotation mark, no space. */
const norm = (w: string) =>
  w
    .replace(/[“”″]/g, '"')
    .replace(/[‘’`]/g, "'")
    .replace(/''/g, '"')
    // footnote marks: raised signs, and figures after a stop
    .replace(/[\^*■•®°¹²³†‡]+/g, "")
    .replace(/([.,;:!?'"\])])\d{1,2}(?=['"\])]*$)/, "$1")
    .replace(/([.,;:!?]['"]+)[?!.]+$/, "$1");

/** A witness: another reading of the same page images or printing (weight 1), or of another edition (weight 0.5, which only breaks ties). */
type Witness = { name: string; words: string[]; weight?: number };
type Doubt = { at: number; base: string; readings: string[]; kind: "word" | "extra" | "missing" | "dropped"; chosen: string };

/**
 * The base reading's words settled by the witnesses. Each word: the reading with the most weight (the base's own
 * weighs 1 and wins ties); a base word no witness has, where the witnesses go straight from the word before to the
 * word after, is dropped (margin marks, stains, footnote figures); words the witnesses have between two of the base's
 * are put in when witnesses of weight 2 or more have them and none says otherwise — but never across a page turn,
 * where running heads and footnotes stand. Double quotation marks are counted in the gaps between words and voted on
 * there. Every place where the reading taken is not plainly supported is listed. (`key`: the form words are lined up
 * by; the default, letters only.)
 */
function settle(base0: string[], pageOf: number[], witnesses0: Witness[], vocab: Map<string, number>, key: (w: string) => string = keyOf) {
  const B = unquote(base0, true);
  const base = B.words;
  const Ws = witnesses0.map((w) => unquote(w.words));
  const wt = witnesses0.map((w) => w.weight ?? 1);
  const witnesses = witnesses0.map((w, k) => ({ name: w.name, words: Ws[k].words }));
  const maps = witnesses.map((w) => fill(alignTokens(base.map(key), w.words.map(key))));
  const gapVote = (g: number) => {
    // g: the gap before base word g (0..base.length)
    const c = new Map<number, number>([[B.q[g], 1]]);
    for (const [k, m] of maps.entries()) {
      const a = g > 0 ? m[g - 1] : -1;
      const b = g < base.length ? m[g] : -1;
      if ((g === 0 || a >= 0) && (g === base.length || b >= 0) && (g === 0 || g === base.length || b === a + 1)) {
        const x = Ws[k].q[g === 0 ? b : a + 1];
        c.set(x, (c.get(x) ?? 0) + wt[k]);
      }
    }
    let best = B.q[g];
    for (const [x, n] of c) if (n > c.get(best)!) best = x;
    return best;
  };
  const Q = (n: number) => Array<string>(n).fill('"');
  const known = (w: string) => keyOf(w.replace(/['’]s\b/g, "")) !== "" && vocab.has(keyOf(w.replace(/['’]s\b/g, "")));
  const doubts: Doubt[] = [];
  const out: string[][] = base.map(() => []);
  let changed = 0;
  let added = 0;
  let dropped = 0;
  for (let i = 0; i < base.length; i++) {
    const b = norm(base[i]);
    if (i === 0) out[i].push(...Q(gapVote(0)));
    // (half a word broken at a page's end, in a witness, says nothing; nor does the other half, after the page turn)
    const half = (r: string) => keyOf(r).length < keyOf(b).length && (keyOf(b).startsWith(keyOf(r)) || keyOf(b).endsWith(keyOf(r))) && vocab.has(keyOf(b)) && (pageOf[i] !== pageOf[i + 1] || pageOf[i] !== pageOf[i - 1]);
    const rs = maps.map((m, k) => (m[i] >= 0 ? norm(witnesses[k].words[m[i]]) : "")).map((r) => ((/[A-Za-z]-$/.test(r) && !/-$/.test(b)) || (r && half(r)) ? "" : r));
    if (!rs.some(Boolean)) {
      // nothing to stand against: is the place empty in the witnesses?
      const empty = maps.reduce((n, m, k) => {
        let a = i - 1;
        while (a >= 0 && m[a] < 0) a--;
        let c = i + 1;
        while (c < base.length && m[c] < 0) c++;
        return n + (a >= 0 && c < base.length && m[c] - m[a] === 1 && pageOf[a] === pageOf[i] ? wt[k] : 0);
      }, 0);
      if ((keyOf(b) === "" && !/\d/.test(b)) || empty >= 1.5) {
        if (keyOf(b) !== "") {
          dropped++;
          doubts.push({ at: i, base: b, readings: rs, kind: "dropped", chosen: "" });
        }
      } else {
        doubts.push({ at: i, base: b, readings: rs, kind: "extra", chosen: b });
        out[i].push(b);
      }
    } else {
      const votes = new Map<string, number>([[b, 1]]);
      rs.forEach((r, k) => r && votes.set(r, (votes.get(r) ?? 0) + wt[k]));
      let best = b;
      for (const [r, n] of votes) if (n > votes.get(best)! || (n === votes.get(best)! && r !== best && !known(best) && known(r) && keyOf(best) !== keyOf(r))) best = r;
      // a base reading that is not a word, against one that is
      if (best === b && votes.get(b)! < 2 && !known(b) && keyOf(b) !== "") {
        const w = rs.find((r) => r && known(r));
        if (w) best = w;
      }
      // a reading that is no word (or a rare one), which the OCRs share, against a witness's common word a letter or two away ("thev", "bv")
      const count = (w: string) => vocab.get(keyOf(w.replace(/['’]s\b/g, ""))) ?? 0;
      if (keyOf(best).length > 1 && count(best) < 50) {
        const w = rs.find((r) => r && count(r) > 100 * Math.max(1, count(best)) && lev(keyOf(r), keyOf(best), 2) <= (keyOf(best).length > 3 ? 2 : 1) && /^[A-Z]/.test(r) === /^[A-Z]/.test(best));
        if (w) best = w;
      }
      if (best !== b) changed++;
      const support = rs.reduce((n, r, k) => n + (r === best ? wt[k] : 0), 0);
      const rival = [...votes].some(([r, n]) => r !== best && n >= votes.get(best)!);
      const misread = !known(b) && known(best) && keyOf(best) !== "";
      if (support === 0 || rival || (best !== b && support < 2 && !misread)) doubts.push({ at: i, base: b, readings: rs, kind: "word", chosen: best });
      out[i].push(best);
    }
    // words the witnesses have after this one which the base lacks
    if (i + 1 < base.length && pageOf[i] === pageOf[i + 1]) {
      const runs = maps.map((m, k) => (m[i] >= 0 && m[i + 1] > m[i] + 1 && m[i + 1] - m[i] <= 4 ? witnesses[k].words.slice(m[i] + 1, m[i + 1]).map(norm).join(" ") : m[i] >= 0 && m[i + 1] === m[i] + 1 ? "" : null));
      const weight = new Map<string, number>();
      runs.forEach((r, k) => r !== null && weight.set(r, (weight.get(r) ?? 0) + wt[k]));
      for (const [r, n] of weight) {
        if (!r || !r.split(" ").some((w) => /[A-Za-z0-9]/.test(w))) continue;
        const against = weight.get("") ?? 0;
        if (n >= 2 && against < 1) {
          out[i].push(...r.split(" "));
          added++;
          doubts.push({ at: i, base: "", readings: runs.map((x) => x ?? ""), kind: "missing", chosen: r });
        } else if (n >= 1.5) {
          doubts.push({ at: i, base: "", readings: runs.map((x) => x ?? ""), kind: "missing", chosen: "" });
        }
      }
    }
    out[i].push(...Q(gapVote(i + 1)));
  }
  return { out, doubts, changed, added, dropped };
}

/** Words left unpaired between two paired ones, as many on each side: paired in order (a misread word is still that word). */
function fill(map: Int32Array) {
  let prev = -1;
  for (let i = 0; i <= map.length; i++) {
    if (i < map.length && map[i] < 0) continue;
    const a = prev;
    const b = i;
    if (b - a > 1) {
      const from = a >= 0 ? map[a] : -1;
      const to = b < map.length ? map[b] : -1;
      if (from >= -1 && to > from && to - from === b - a) for (let k = a + 1; k < b; k++) map[k] = from + (k - a);
    }
    prev = i;
  }
  return map;
}

/**
 * How to close a word broken at a line's end: as the same word is written where it is not broken — in this book,
 * or in other printings (`refs`) — else by the dictionary (closed up if that is a word, or the halves are not).
 */
function hyphenRule(own: string, refs: string[], vocab: Map<string, number>) {
  const k = (w: string) => keyOf(w).replace(/f/g, "s");
  const hyph = new Map<string, number>();
  const closed = new Map<string, number>();
  for (const r of [own, ...refs]) {
    const body = r.replace(/[A-Za-z]+[-‐¬]\s*\n\s*[a-z]+/g, " ");
    for (const m of body.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)) {
      const parts = m[0].split("-");
      if (parts.length === 2) hyph.set(k(parts[0]) + "|" + k(parts[1]), (hyph.get(k(parts[0]) + "|" + k(parts[1])) ?? 0) + 1);
      else if (parts.length === 1) closed.set(k(m[0]), (closed.get(k(m[0])) ?? 0) + 1);
    }
  }
  return (a: string, b: string) => {
    const h = hyph.get(k(a) + "|" + k(b)) ?? 0;
    const c = closed.get(k(a + b)) ?? 0;
    if (h > c) return `${a}-${b}`;
    if (c > h) return a + b;
    return vocab.has(keyOf(a + b)) || !(vocab.has(keyOf(a)) && vocab.has(keyOf(b))) ? a + b : `${a}-${b}`;
  };
}

/** A hyphen in the middle of a line that OCR set apart from its word ("well -pleasing", "creature- nature"). */
const midHyphens = (t: string) => t.replace(/([A-Za-z]) ?- (?=[a-z])/g, "$1-").replace(/([A-Za-z]) -(?=[a-z])/g, "$1-");

/** Double quotation marks set by their order in the paragraph: odd ones open (close up to the next word), even ones close. */
function quotes(t: string) {
  let open = false;
  return t
    .replace(/ ?" ?/g, (m, at: number, all: string) => {
      open = !open;
      const start = at === 0;
      const end = at + m.length === all.length;
      return open ? `${start ? "" : " "}"` : `"${end ? "" : " "}`;
    })
    .replace(/" ([.,;:?!)\]])/g, '"$1')
    .replace(/([(\[]) "/g, '$1"')
    .replace(/([—-]) "/g, '$1"')
    .replace(/" ([—])/g, '"$1');
}

/** Words without their double quotation marks, and how many marks stand in each gap (q[g]: before word g). */
function unquote(ws: string[], keep = false) {
  const words: string[] = [];
  const q: number[] = [0];
  for (const w0 of ws) {
    const w = norm(w0);
    const lead = /^"*/.exec(w)![0].length;
    const core = w.replace(/^"+/, "");
    const inner = core.replace(/"+$/, "");
    const trail = core.length - inner.length;
    if (!inner.replace(/"/g, "") && !keep) {
      q[q.length - 1] += lead + trail;
      continue;
    }
    q[q.length - 1] += lead;
    words.push(inner);
    q.push(trail);
  }
  return { words, q };
}

/** Verses as tokens (a double quotation mark is a token "\""): marks a verse ends with that close nothing are moved to the next one. */
function balance<T>(verses: T[][], str: (t: T) => string) {
  const count = (ts: T[]) => ts.reduce((a, x) => a + str(x).split('"').length - 1, 0);
  for (let v = 0; v + 1 < verses.length; v++) {
    const t = verses[v];
    let k = t.length;
    while (k > 0 && str(t[k - 1]) === '"') k--;
    const keep = count(t.slice(0, k)) % 2;
    const moved = t.splice(k + keep);
    verses[v + 1].unshift(...moved);
  }
  return verses;
}

/** Lines → words, each with its line: words broken at a line's end joined, lone stops and marks put with their word. */
function lineWords(lines: { t: string; kind: string }[], join: (a: string, b: string) => string, fix: (w: string) => string = (w) => w) {
  const words: string[] = [];
  const lineOf: number[] = [];
  for (const [i, l] of lines.entries()) {
    for (const x of midHyphens(l.t).replace(/—(?=\S)/g, "— ").replace(/ +([-‐¬])$/, "$1").split(/\s+/).filter(Boolean)) {
      words.push(fix(x));
      lineOf.push(i);
    }
  }
  const W: { w: string; line: number }[] = [];
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    const l = lineOf[i];
    if (/[A-Za-z][-‐¬]$/.test(w) && i + 1 < words.length && lineOf[i + 1] !== l && /^[a-z]/.test(words[i + 1]) && lines[lineOf[i + 1]].kind === lines[l].kind) {
      w = fix(join(w.slice(0, -1), words[i + 1]));
      i++;
    }
    if (/^["“‘'`(\[]+$/.test(w) && i + 1 < words.length) {
      words[i + 1] = w + words[i + 1];
      continue;
    }
    if (keyOf(w) === "" && !/\d/.test(w) && W.length && lineOf[i] === W.at(-1)!.line) {
      W.at(-1)!.w += w;
      continue;
    }
    W.push({ w, line: l });
  }
  return W;
}

/**
 * The 1921 Interior Castle's joined "ct", which both OCRs misread ("fa6t", "refled:", "effe&s", "intelleAs"): an unknown
 * word that becomes a known one with "ct" in the misread's place.
 */
function ctLigature(vocab: Map<string, number>) {
  const MIS = /(?:[(<]5[tl]|6[tl]|\(f[lt]|cft|cfl|dt|d:|ft|fl|&|A|di|dl|ds|d|é|ét|@t|a)/g;
  const n = (x: string) => vocab.get(keyOf(x)) ?? 0;
  return (w: string) => {
    if (!/[A-Za-z]/.test(w)) return w;
    // (marks no word has: tried even when the misread spells a word, "ad:" for "act")
    if (/[&6]|d:|[(<]5|\(f|cf[tl]|[éè]t?|@t/.test(w)) {
      const x = w.replace(/(?:[(<]5[tl]|6[tl]|\(f[lt]|cf[tl]s?|d:|&|ét|é|@t)/, "ct");
      if (n(x) > n(w)) return x;
    }
    if (vocab.has(keyOf(w))) return w;
    for (const m of w.matchAll(MIS)) {
      for (const len of [m[0].length]) {
        const x = w.slice(0, m.index) + "ct" + w.slice(m.index! + len);
        if (vocab.has(keyOf(x)) && keyOf(x).length > 2) return x;
        const y = w.slice(0, m.index) + "c" + w.slice(m.index! + len);
        if (/^[&é]/.test(m[0]) && /^t/.test(w.slice(m.index! + len)) && vocab.has(keyOf(y))) return y;
      }
    }
    return w;
  };
}

/** The list of what the vote left unsettled, one line each: kind, PDF page, the base's word, the witnesses', the reading kept. */
function doubtList(r: ReturnType<typeof settle>, words: string[], pageOf: (i: number) => number) {
  const around = (i: number) => words.slice(Math.max(0, i - 4), i + 5).map((x, k) => (k === Math.min(4, i) ? `[${x}]` : x)).join(" ");
  return r.doubts.map((d) => `${d.kind}\tpdf page ${pageOf(d.at)}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n");
}

/**
 * A table of readings settled from the page images: "ref|as the vote left it|as printed", one per line ("#" lines are
 * notes). The old text must stand exactly once in the verse (ref "c:v"; v 0 is the chapter's title or note).
 */
function applyRead(name: string, table: string, get: (ref: string) => { t: string; set: (t: string) => void } | undefined) {
  let n = 0;
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    // ("\n" stands for a paragraph break inside a verse, "¦" for a "|" in the text)
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/¦/g, "|").replace(/\\n/g, "\n"));
    const v = get(ref);
    if (!v) throw new Error(`${name}: no verse ${ref}`);
    const at = v.t.indexOf(bad);
    if (at < 0 || v.t.indexOf(bad, at + 1) >= 0) throw new Error(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
    v.set(v.t.slice(0, at) + good + v.t.slice(at + bad.length));
    n++;
  }
  console.log(`${name}: ${n} readings from the page images`);
}

// ── Theologia Germanica, tr. Susanna Winkworth: the Golden Treasury edition of 1893, from archive.org's scan ──

const IA = async (id: string) => (await cached("christian/ocr", `${id}.txt`, `https://archive.org/download/${id}/${id}_djvu.txt`)).replace(/\r/g, "");
const IA_XML = async (id: string) => cached("christian/ocr", `${id}_djvu.xml`, `https://archive.org/download/${id}/${id}_djvu.xml`);

// each chapter opens with a large initial and small capitals: its first word, as the page images show it
const TG_OPENINGS = "St. The What God Certain A_Master Let It We Now Christ's Many Tauler Now All Again, Behold! Of Let Now, Now, It There Moreover Now, But Now, Now, There Some But In Hence Some Moreover, Further In Now, It Now Some Here Further Now, He It Some Christ It What Now Christ Christ If".split(" ");

async function theologia() {
  const W = ["theologia-germanica", "winkworth"] as const;
  await resetVersion(...W);
  const vocab = await englishVocab();
  const pages = djvuLines(await IA_XML("theologiagermani00winkuoft"));
  const first = pages.findIndex((ls) => ls.some((l) => /^CHAPTER I$/.test(l.t)));
  const last = pages.findIndex((ls, i) => i > first && ls.some((l) => /^THE END/.test(l.t)));
  if (first < 0 || last < 0) throw new Error("theologia: bounds of the scan");

  // body lines: running head, page number, signature letters and footnotes (smaller type after a wider space) left out
  type Line = DLine & { kind: "head" | "summary" | "text"; para: boolean; chapter: number };
  const L: Line[] = [];
  let chapter = -1;
  let state: "text" | "summary" = "text";
  for (let p = first; p <= last; p++) {
    let ls = pages[p].filter((l) => !/^THE END/.test(l.t));
    while (ls.length && (/Theolog|Germani|^\W*\d+\W*$/.test(ls[0].t) || ls[0].t.replace(/[^A-Za-z]/g, "").length <= 2) && !/CHAPTER/.test(ls[0].t)) ls = ls.slice(1);
    while (ls.length && ls.at(-1)!.t.replace(/[^A-Za-z0-9]/g, "").length <= 2) ls = ls.slice(0, -1);
    for (let k = 1; k < ls.length; k++) {
      if (state !== "summary" && ls[k].top - ls[k - 1].top > 90 && ls.slice(k).every((l) => l.h < 50 && !/CHAPTER/.test(l.t))) {
        ls = ls.slice(0, k);
        break;
      }
    }
    const xs = ls.filter((l) => l.t.length > 25).map((l) => l.x).sort((a, b) => a - b);
    const margin = xs[Math.floor(xs.length / 4)] ?? 0;
    for (const l of ls) {
      const prev = L.at(-1);
      if (/^CHAPTER\b/.test(l.t)) {
        chapter++;
        state = "summary";
        L.push({ ...l, kind: "head", para: true, chapter });
        continue;
      }
      // the summary (smaller type, set close) ends at a wider space, or with the page
      if (state === "summary" && prev?.kind === "summary" && (prev.page === l.page ? l.top - prev.top > 90 : l.h >= 58)) state = "text";
      // a paragraph is set in (but not the lines beside the large initial)
      const since = L.filter((x) => x.chapter === chapter && x.kind === "text").length;
      const para = state === "summary" ? prev?.kind === "head" : since === 0 || (since >= 3 && l.x - margin > 40 && !/-$/.test(prev?.t ?? ""));
      L.push({ ...l, kind: state, para, chapter });
    }
  }
  if (chapter !== 53) throw new Error(`theologia: ${chapter + 1} chapters in the scan`);

  // the words, settled by Windows' OCR of the same pages and archive.org's OCR of three more copies of this setting
  // (1893, 1907, 1913); a word broken at a line's end is closed as the 1854-74 printings write it
  const join = hyphenRule(L.map((l) => l.t).join("\n"), [await IA("theologigermanic00theouoft"), await IA("theologiagermani00franiala"), await IA("cu31924029349002")], vocab);
  const words = lineWords(L, join);
  const win = winPages(await scanFile("winocr-theologiagermani00winkuoft.txt"));
  const witnesses: Witness[] = [
    { name: "Windows OCR", words: tokens([...Array(last - first + 1).keys()].map((k) => win.get(first + k) ?? "").join("\n"), join) },
    { name: "1893 (DLI)", words: tokens((await cached("christian/ocr", "in.ernet.dli.2015.205085.txt", "https://archive.org/download/in.ernet.dli.2015.205085/2015.205085.Theologia-Germanica_djvu.txt")).replace(/\r/g, ""), join) },
    { name: "1907", words: tokens(await IA("theologiagermani01fran_0"), join) },
    { name: "1913", words: tokens(await IA("bwb_W9-DCF-679"), join) },
  ];
  const r = settle(words.map((x) => x.w), words.map((x) => L[x.line].page), witnesses, vocab);
  console.log(`theologia: ${r.changed} readings settled by the vote, ${r.added} words put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  await writeFile(path.join(ROOT, "data", "raw", "christian", "theologia-doubts.txt"), doubtList(r, words.map((x) => x.w), (i) => L[words[i].line].page));

  const chapters: { title: string[]; verses: string[][] }[] = [];
  for (const [i, x] of words.entries()) {
    const l = L[x.line];
    const starts = i === 0 || words[i - 1].line !== x.line;
    if (l.kind === "head") {
      if (starts && words.findIndex((y) => L[y.line].chapter === l.chapter && L[y.line].kind === "head") === i) chapters.push({ title: [], verses: [] });
      continue;
    }
    const c = chapters.at(-1)!;
    if (l.kind === "summary") c.title.push(...r.out[i]);
    else {
      if ((l.para && starts) || !c.verses.length) c.verses.push([]);
      c.verses.at(-1)!.push(...r.out[i]);
    }
  }
  // the large initial and the small capitals of each chapter's first line
  for (const [n, c] of chapters.entries()) {
    const v = c.verses[0];
    const want = TG_OPENINGS[n].replace("_", " ");
    const key = keyOf(want);
    let k = 0;
    while (k < 4 && !(keyOf(v[k]) && (key.endsWith(keyOf(v[k])) || (keyOf(v[k]).length > 2 && key.endsWith(keyOf(v[k]).slice(1)))))) k++;
    if (k === 4) throw new Error(`theologia ${n + 1}: the opening word`);
    v.splice(0, k + 1, ...want.split(" "));
    for (let j = want.split(" ").length; j < Math.min(v.length, 8); j++) if (/^[A-Z][A-Z'’]+[.,;:!?]*$/.test(v[j]) && v[j] !== "I") v[j] = v[j][0] + v[j].slice(1).toLowerCase();
  }
  // double quotation marks are words of their own here, set open or shut by their order; those the OCRs lost or
  // invented are put right first (TG_QUOTES, rows against this form of the text)
  const raw = chapters.map((c) => {
    balance(c.verses, (t) => t);
    return { title: c.title.join(" "), verses: c.verses.map((v) => v.join(" ")) };
  });
  // paragraphs as the page images set them, first: "c:v|run" runs verse v on from the one before, "c:v|line" the same
  // on a new line (a line of verse), "c:v|split|first words" starts a new paragraph at those words. Refs here are as
  // the vote leaves the text; the tables after this one count the verses as they stand after it.
  const rows = TG_PARAS.split("\n").filter((r) => r.trim() && !r.startsWith("#")).map((r) => r.split("|"));
  for (const [ref, what, words] of rows.sort((a, b) => b[0].localeCompare(a[0], undefined, { numeric: true }))) {
    const [c, v] = ref.split(":").map(Number);
    const vs = raw[c - 1]?.verses;
    if (!vs?.[v - 1] || (what !== "split" && v < 2)) throw new Error(`theologia paragraphs: no verse ${ref}`);
    if (what === "run" || what === "line") vs.splice(v - 2, 2, `${vs[v - 2]}${what === "run" ? " " : " \n "}${vs[v - 1]}`);
    else {
      const at = vs[v - 1].indexOf(` ${words}`);
      if (at < 0 || vs[v - 1].indexOf(` ${words}`, at + 1) >= 0) throw new Error(`theologia paragraphs ${ref}: "${words}"`);
      vs.splice(v - 1, 1, vs[v - 1].slice(0, at), vs[v - 1].slice(at + 1));
    }
  }
  applyRead("theologia (quotation marks)", TG_QUOTES, (ref) => {
    const [c, v] = ref.split(":").map(Number);
    const ch = raw[c - 1];
    if (!ch || v < 1 || v > ch.verses.length) return undefined;
    return { t: ch.verses[v - 1], set: (t) => (ch.verses[v - 1] = t) };
  });
  const text = (t: string) => quotes(t).replace(/ ?— ?/g, "—").replace(/ +/g, " ").replace(/ ?\n ?/g, "\n").trim();
  const book = raw.map((c) => ({ title: text(c.title).replace(/\.$/, ""), verses: numbered(c.verses.map(text)) }));
  applyRead("theologia", TG_READ, (ref) => {
    const [c, v] = ref.split(":").map(Number);
    const ch = book[c - 1];
    if (!ch) return undefined;
    if (v === 0) return { t: ch.title, set: (t) => (ch.title = t) };
    const verse = ch.verses[v - 1];
    return verse && { t: verse.t, set: (t) => (verse.t = t) };
  });
  await writeBook(...W, "theologia", book, 54);
}

// ── Teresa of Ávila, The Interior Castle (Benedictines of Stanbrook, ed. Zimmerman, 3rd ed. 1921), from archive.org's scan ──

const MANSIONS = [2, 1, 2, 3, 4, 11, 4];

/** A summary set in capitals → ordinary sentences. */
const sentences = (t: string) =>
  t
    .toLowerCase()
    .replace(/(^|[.?!] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\b(god|lord|majesty|christ|jesus|saviour|holy ghost|holy spirit|teresa|mary|martha|magdalen|peter|paul|blessed sacrament|his majesty|st)\b/g, (w) => w.replace(/\b[a-z]/g, (c) => c.toUpperCase()))
    .replace(/\bi\b/g, "I");

// sections whose number the OCR lost, found on the page images: [chapter (from 0, in book order), number, first words]
const IC_SECTIONS: [number, number, string][] = [
  [1, 15, "You must notice that the light"], [1, 21, "Indiscreet zeal about others"], [2, 2, "In this part of the castle"], [3, 11, "Do not ask for what"],
  [4, 11, "All things obstruct us while"], [15, 10, "Something of this sort occurs"], [25, 2, "Thus she recks nothing"], [25, 10, "I, too, am astonished"],
];

async function teresa() {
  const W = ["interior-castle", "stanbrook"] as const;
  await resetVersion(...W);
  const vocab = await englishVocab();
  const pages = djvuLines(await IA_XML("interiorcastleor00tere"));
  const first = pages.findIndex((ls, i) => i > 40 && ls.some((l) => /^THE FIRST MANSIONS/.test(l.t)));
  const last = pages.findIndex((ls, i) => i > first && ls.some((l) => /^IHS$/.test(l.t)));
  if (first < 0 || last < 0) throw new Error("interior castle: bounds of the scan");

  /** Footnotes from line k to the foot: smaller type (lines about 55 apart, the body's 75), after some space. */
  const isFoot = (ls: DLine[], k: number) => {
    const tail = ls.slice(k);
    // (wider space, or a note's mark: the last line of the text can be as short)
    if (ls[k].top - ls[k - 1].top < 70 || (ls[k].top - ls[k - 1].top < 82 && !/^[^A-Za-z0-9]{1,3}\s|^[\^*"'‘’“”■•°†‡§]/.test(ls[k].t)) || ls[k].h >= 62 || tail.some((l) => /CHAPTER|MANSIONS/.test(l.t))) return false;
    if (tail.length === 1) return true;
    if (tail.filter((l) => l.h >= 64).length > 1 || tail[1].top - tail[0].top > 68) return false;
    const pitch = tail.slice(1).map((l, j) => l.top - tail[j].top).sort((a, b) => a - b);
    return pitch[Math.floor(pitch.length / 2)] <= 64;
  };
  type Kind = "mansion" | "head" | "summary" | "list" | "text" | "note";
  type Line = DLine & { kind: Kind; para: boolean; chapter: number };
  const HEAD = /^(CHAPTER\s+[IVXL1]+\S*|ONLY\s+CHAPTER)$/;
  const L: Line[] = [];
  let chapter = -1;
  let state: Kind = "text";
  for (let p = first; p <= last; p++) {
    let ls = pages[p];
    const end = ls.findIndex((l) => /^IHS$/.test(l.t));
    if (end >= 0) ls = ls.slice(0, end);
    // running head, page number
    ls = ls.filter((l, k) => !(k < 3 && /INTERIOR\s+CASTLE|MANSIONS\s+\S{1,4}$|^CHAP[.,]|^\W*\d+\W*$/.test(l.t) && !/^THE \w+ MANSIONS$/.test(l.t)));
    while (ls.length && /^\W*\d{1,3}\W*$/.test(ls.at(-1)!.t)) ls = ls.slice(0, -1);
    if (state === "text" && !ls.some((l) => /CHAPTER|MANSIONS/.test(l.t))) {
      const k = ls.findIndex((_, j) => j > 0 && isFoot(ls, j));
      if (k > 0) ls = ls.slice(0, k);
    }
    const xs = ls.filter((l) => l.t.length > 25 && l.h >= 64).map((l) => l.x).sort((a, b) => a - b);
    const margin = xs[Math.floor(xs.length / 4)] ?? 0;
    for (const l of ls) {
      const prev = L.at(-1);
      if (/^THE (FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH)\s+MANSIONS$/.test(l.t)) {
        L.push({ ...l, kind: "mansion", para: true, chapter });
        continue;
      }
      // the editor's introductory note to VI. iii is not the Saint's text
      if (/^INTRODUCTORY NOTE/.test(l.t)) state = "note";
      if (state === "note" && !HEAD.test(l.t)) continue;
      if (HEAD.test(l.t)) {
        chapter++;
        state = "summary";
        L.push({ ...l, kind: "head", para: true, chapter });
        continue;
      }
      // summary in capitals, then the list of the sections in small type, then the text
      if (state === "summary" && !/^[^a-z]*$/.test(l.t.replace(/\b[a-z]{1,2}\b/g, ""))) state = "list";
      if (state === "list" && (l.h >= 64 || (prev?.kind === "list" && prev.page === l.page && l.top - prev.top >= 70))) state = "text";
      const para = state === "text" && (prev?.kind !== "text" || (l.x - margin > 30 && !/-$/.test(prev?.t ?? "")));
      // a section's number, which OCR often breaks ("1 2.", "1 1 .", "2 . True"), closed up
      const t = state === "text" ? l.t.replace(/^(?:[^A-Za-z0-9\s]{1,3} )?([1I]) ?([0-9Il]) ?([.,]) (?=\S)/, (_, a: string, b: string, c: string) => `1${b.replace(/[Il]/, "1")}${c} `).replace(/^(\d{1,2}) \. (?=[A-Z])/, "$1. ") : l.t;
      L.push({ ...l, t, kind: state, para, chapter });
    }
    // footnotes on a page where the text began after a heading
    if (state === "text") {
      const onPage = L.filter((l) => l.page === p && l.kind === "text");
      const k = onPage.findIndex((_, j) => j > 0 && isFoot(onPage, j));
      if (k > 0) {
        const cut = new Set(onPage.slice(k));
        for (let j = L.length - 1; j >= 0; j--) if (cut.has(L[j])) L.splice(j, 1);
      }
    }
  }
  if (chapter + 1 !== MANSIONS.reduce((a, b) => a + b)) throw new Error(`interior castle: ${chapter + 1} chapters in the scan`);

  // the words, settled by Windows' OCR of the same pages; the 1912 and 1930 editions only break ties
  const editions = [await IA("TheInteriorCastleOrTheMansions"), await IA("interiorcastle0000unse")];
  const join = hyphenRule(L.map((l) => l.t).join("\n"), editions, vocab);
  const ct0 = ctLigature(vocab);
  // (an opening quotation mark is often read as "*")
  const ct = (w: string) => ct0(w.replace(/^[*•■]+(?=[A-Za-z])/, "'"));
  const words = lineWords(L, join, ct);
  const win = winPages(await scanFile("winocr-interiorcastleor00tere.txt"));
  const witnesses: Witness[] = [
    { name: "Windows OCR", words: tokens([...Array(last - first + 1).keys()].map((k) => win.get(first + k) ?? "").join("\n"), join).map(ct) },
    { name: "1912", words: tokens(editions[0], join), weight: 0.5 },
    { name: "1930", words: tokens(editions[1], join), weight: 0.5 },
  ];
  const r = settle(words.map((x) => x.w), words.map((x) => L[x.line].page), witnesses, vocab);
  console.log(`interior castle: ${r.changed} readings settled by the vote, ${r.added} words put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  await writeFile(path.join(ROOT, "data", "raw", "christian", "interior-castle-doubts.txt"), doubtList(r, words.map((x) => x.w), (i) => L[words[i].line].page));

  // chapters: summary, list of sections, sections (each opens a line with its number)
  const NUM = /^\[?(\d{1,2}|[IlSgbiO/|]{1,2}|[1Il]\d|\d[IlSO])["'*^]*[.,:]$/;
  const chapters: { summary: string[]; list: string[]; verses: { v: number; paras: string[][] }[] }[] = [];
  for (const [i, x] of words.entries()) {
    const l = L[x.line];
    const starts = i === 0 || words[i - 1].line !== x.line;
    if (l.kind === "mansion") continue;
    if (l.kind === "head") {
      if (starts && words.findIndex((y) => L[y.line].chapter === l.chapter && L[y.line].kind === "head") === i) chapters.push({ summary: [], list: [], verses: [] });
      continue;
    }
    const c = chapters.at(-1)!;
    // (this book quotes with single marks: a lone double mark is a footnote figure)
    const toks = r.out[i].filter((w) => w !== '"');
    if (l.kind === "summary") c.summary.push(...toks);
    else if (l.kind === "list") c.list.push(...toks);
    else if (toks.length || (starts && NUM.test(x.w))) {
      const next = (c.verses.at(-1)?.v ?? 0) + 1;
      // (junk from the margin before the number is let go; a misread figure counts as the next number; the scan's own
      // reading of the number first, as other editions number some sections differently)
      while (starts && toks.length > 1 && /^[^A-Za-z0-9]+$/.test(toks[0]) && /^\d/.test(toks[1])) toks.shift();
      const own = starts ? NUM.exec(x.w) : null;
      const num = own ?? NUM.exec(toks[0] ?? "");
      const n = num ? (/^\d+$/.test(num[1]) ? Number(num[1]) : next) : 0;
      // a section opens a line with its number, set in or after a finished sentence
      const ended = /[.?!:;'"”’)\]][^A-Za-z0-9]*$/.test(L[x.line - 1]?.t ?? "") || L[x.line - 1]?.kind !== "text";
      if (starts && num && (l.para || ended) && n >= next && n <= next + 2 && (toks.length <= 1 || /^\D/.test(toks[1] ?? ""))) c.verses.push({ v: n, paras: [toks.slice(1)] });
      else if (!c.verses.length) c.verses.push({ v: 1, paras: [toks] });
      else if (l.para && starts) c.verses.at(-1)!.paras.push(toks);
      else c.verses.at(-1)!.paras.at(-1)!.push(...toks);
    }
  }
  for (const [n, m, first] of IC_SECTIONS) {
    const want = first.split(" ").map(keyOf);
    const c = chapters[n];
    const vi = c.verses.findIndex((v) => v.v < m && v.paras.some((p) => p.some((_, k) => want.every((w, j) => keyOf(p[k + j] ?? "") === w))));
    if (vi < 0) throw new Error(`interior castle: section ${n}.${m} not found`);
    const v = c.verses[vi];
    const pi = v.paras.findIndex((p) => p.some((_, k) => want.every((w, j) => keyOf(p[k + j] ?? "") === w)));
    const p = v.paras[pi];
    const at = p.findIndex((_, k) => want.every((w, j) => keyOf(p[k + j] ?? "") === w));
    // (the misread number just before)
    const cut = at > 0 && !/[a-z]{2}/.test(p[at - 1]) ? at - 1 : at;
    const rest = [p.slice(at), ...v.paras.slice(pi + 1)];
    v.paras = [...v.paras.slice(0, pi), p.slice(0, cut)].filter((x) => x.length);
    c.verses.splice(vi + 1, 0, { v: m, paras: rest });
  }
  const text = (ts: string[]) => ts.join(" ").replace(/ ?— ?/g, "—").replace(/ +/g, " ").trim();
  const books = chapters.map((c, n) => {
    const nums = c.verses.map((v) => v.v);
    const listed = Math.max(0, ...(text(c.list).match(/\b\d{1,2}(?=\.)/g) ?? []).map(Number));
    if (nums.some((x, k) => x !== k + 1) || nums.length !== listed) console.log(`  (interior castle ${n + 1}: sections ${nums.join(",")}; its list names ${listed})`);
    const opening = (t: string) => t.replace(/^(\[?)([A-Z])([A-Z]+)\b/, (_, a: string, b: string, cc: string) => a + b + cc.toLowerCase());
    return { note: sentences(text(c.summary)), verses: c.verses.map((v, k) => ({ v: String(v.v), t: (k ? (t: string) => t : opening)(v.paras.map(text).join("\n")) })) };
  });
  // refs "mansion.chapter:section"
  const byRef = (ref: string) => {
    const [mc, s] = ref.split(":");
    const [m, c] = mc.split(".").map(Number);
    const ch = books[MANSIONS.slice(0, m - 1).reduce((a, b) => a + b, 0) + c - 1];
    if (!ch) return undefined;
    if (s === "0") return { t: ch.note, set: (t: string) => (ch.note = t) };
    const verse = ch.verses.find((x) => x.v === s);
    return verse && { t: verse.t, set: (t: string) => (verse.t = t) };
  };
  applyRead("interior castle", IC_READ, byRef);
  // (paragraph breaks left empty where the rows took out a footnote or a mark)
  for (const b of books) for (const v of b.verses) v.t = v.t.replace(/\n{2,}/g, "\n").trim();
  let n = 0;
  for (const [m, count] of MANSIONS.entries()) {
    const book: Chapter[] = [];
    for (let k = 0; k < count; k++, n++) book.push({ title: count === 1 ? "Only Chapter" : `Chapter ${k + 1}`, note: books[n].note, verses: books[n].verses });
    await writeBook(...W, `mansions-${m + 1}`, book, count);
  }
}

// ── John of the Cross, The Dark Night of the Soul (tr. David Lewis, ed. Zimmerman; Thomas Baker 1916), from scans ──

type ScanLine = [page: number, indent: number, height: number, text: string];

async function darkNight() {
  const W = ["dark-night-of-the-soul", "lewis-zimmerman"] as const;
  await resetVersion(...W);
  const vocab = await englishVocab();
  const xml = path.join(ROOT, "data", "raw", "christian", "ocr", "darknight1916.xml");
  await cached("christian/ocr", "darknight1916.xml", "https://archive.org/download/darknightofsoulc00john/darknightofsoulc00john_djvu.xml");
  const lines = JSON.parse(execFileSync("python", ["-I", path.join(ROOT, "scripts", "dark-night-lines.py"), xml, "28", "227"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] })) as ScanLine[];

  // "ñ" is this scan's reading of the joined "fi" and "ff" ("ñnd", "eñort")
  // and "li" comes out as "h", "H" or "U" ("dehght", "Httle", "sensuaUty"), "ff" as "fi" or "fl", "fi" as "ii"
  const SWAPS: [string, string][] = [["ñ", "fi"], ["ñ", "ff"], ["ñ", "ffi"], ["ñ", "fl"], ["h", "li"], ["H", "li"], ["U", "li"], ["H", "Li"], ["fi", "ff"], ["fl", "ff"], ["ii", "fi"], ["í", "f"]];
  const ligature = (w: string) => {
    if (vocab.has(keyOf(w))) return w;
    for (const [from, to] of SWAPS) {
      for (let at = w.indexOf(from); at >= 0; at = w.indexOf(from, at + 1)) {
        const x = w.slice(0, at) + to + w.slice(at + from.length);
        if (vocab.has(keyOf(x))) return x;
      }
    }
    return w;
  };
  // the few the rule cannot reach, each checked against the sentence it stands in
  const SLIPS: [string, string][] = [
    ["aff'ections", "affections"], [" 140 the DARK night [book ii.", ""], ["voice of God 1 with", "voice of God with"], ["thinking DD that", "thinking that"],
    ["the SOUL. and the soul", "the soul, and the soul"], ["it is contemplation-produces", "it is contemplation—produces"], ["theyfind", "they find"],
  ];
  // words, line by line, with words broken at a line's end joined to their first half
  const perLine = lines.map((l) => l[3].split(/\s+/).filter((w) => w && !/^[\^*■•®°¹²³]+$/.test(w)).map(ligature));
  for (let i = 0; i + 1 < perLine.length; i++) {
    const last = perLine[i].at(-1);
    const next = perLine[i + 1][0];
    if (last && next && /[A-Za-z]-$/.test(last) && /^[a-z]/.test(next)) {
      const a = last.slice(0, -1);
      const joined = a + next;
      perLine[i][perLine[i].length - 1] = vocab.has(keyOf(joined)) || !(vocab.has(keyOf(a)) && vocab.has(keyOf(next))) ? joined : `${a}-${next}`;
      perLine[i + 1].shift();
    }
  }
  const flat = perLine.flat();
  // the words, settled by Windows' OCR of the same pages and Columbia's scan of the same printing; the 1924 fifth
  // edition only breaks ties
  const join = hyphenRule(lines.map((l) => l[3]).join("\n"), [await IA("darknightofsoul01john"), await IA("bwb_Y0-BYN-878")], vocab);
  const win = winPages(await scanFile("winocr-darknightofsoulc00john.txt"));
  const witnesses: Witness[] = [
    { name: "Windows OCR", words: tokens([...Array(227 - 28 + 1).keys()].map((k) => win.get(28 + k) ?? "").join("\n"), join).map(ligature) },
    { name: "1916 (Columbia)", words: tokens(await IA("darknightofsoul01john"), join).map(ligature) },
    { name: "1924", words: tokens(await IA("bwb_Y0-BYN-878"), join), weight: 0.5 },
  ];
  const pageOf = lines.flatMap((l, i) => perLine[i].map(() => l[0]));
  const settled = settle(flat, pageOf, witnesses, vocab);
  console.log(`dark night: ${settled.changed} readings settled by the vote, ${settled.added} words put in, ${settled.dropped} left out, ${settled.doubts.length} doubts`);
  await writeFile(path.join(ROOT, "data", "raw", "christian", "dark-night-doubts.txt"), doubtList(settled, flat, (i) => pageOf[i]));
  // (this book quotes with single marks: a lone double mark is a footnote figure)
  const voted = { out: settled.out.map((ws) => ws.filter((w) => w !== '"').join(" ")) };
  let at = 0;
  const L = lines.map(([page, indent, height], i) => ({ page, indent, height, words: voted.out.slice(at, (at += perLine[i].length)) })).map((l) => ({ ...l, t: l.words.join(" ") }));
  type Line = (typeof L)[number];

  // small raised figures and marks that pointed to footnotes
  const clean = (t: string) =>
    t
      .replace(/[\^■•*®°¹²³»«|~]+/g, "")
      .replace(/([.,;:?!]['’]?) ?\b\d{1,2}\b(?= |$)(?!\.)/g, "$1")
      .replace(/([.,;:]) ['’](?= [a-z]|$)/g, "$1")
      .replace(/ +([.,;:?!])/g, "$1")
      .replace(/' (?=[^']*[.,?!:;]')/g, "'")
      .replace(/([.,;:?!]) '(?=\s|$)/g, "$1'")
      .replace(/ {2,}/g, " ")
      .trim();
  // a set-in line that opens with a section's number (now and then read as a letter: "b." for "6.")
  const NUMBER = /^(\d{1,2}|II|ll|[bBO]|[lIij]\d|[lI])\s?[.,]?\s?\.\s+(?=['‘"“]?[A-Z])/;
  /** Lines → paragraphs (a new one where a line is set in after a sentence has ended, or set in with a number). */
  const paragraphs = (ls: Line[]) =>
    ls.reduce<string[]>((out, l) => {
      if (!l.t) return out;
      if (!out.length || (l.indent > 30 && (NUMBER.test(l.t) || /[.?!:]['’"”]?[\^■•*¹²³0-9 ]*$/.test(out.at(-1)!)))) out.push(l.t);
      else out[out.length - 1] += ` ${l.t}`;
      return out;
    }, []);

  const heading = (l: Line) => /^CHAPTER\b/.test(l.t);
  const bookTwo = L.findIndex((l) => l.page >= 98 && /^BOOK (II|11)\b/.test(l.t));
  const marks = L.flatMap((l, i) => (heading(l) ? [i] : []));
  if (marks.length !== 39 || bookTwo < 0) throw new Error(`dark night: ${marks.length} chapter headings`);

  // the front matter: the argument, the eight stanzas, and the explanation that opens the first book
  const argument = L.findIndex((l) => /^ARGUMENT/.test(l.t));
  const stanzas = L.findIndex((l) => /^STANZAS/.test(l.t));
  const explanation = L.findIndex((l) => /^EXPLANATION/.test(l.t));
  if (argument < 0 || stanzas < 0 || explanation < 0) throw new Error("dark night: front matter");
  const poem: string[] = [];
  for (const l of L.slice(stanzas + 1, explanation)) {
    if (/^[IVXl1]+\.?$/.test(l.t)) poem.push("");
    else if (poem.length && l.page <= 29 && !/^OF THE SOUL/.test(l.t)) poem[poem.length - 1] += `${poem.at(-1) ? "\n" : ""}${clean(l.t)}`;
  }
  if (poem.length !== 8) throw new Error(`dark night: ${poem.length} stanzas`);
  const opening = paragraphs(L.slice(explanation + 1, marks[0]).filter((l) => !(/^(BOOK|OF THE NIGHT)/.test(l.t)) && !(l.indent > 300))).map(clean);
  const front: Chapter[] = [
    { title: "The Stanzas", note: clean(paragraphs(L.slice(argument + 1, stanzas)).join(" ")), verses: numbered(poem) },
    { title: "Explanation of the Stanzas", verses: numbered(opening) },
  ];
  for (const c of front) for (const v of c.verses) v.t = v.t.replace(/ ?— ?/g, "—");

  const chapters = marks.map((from, n) => {
    const ls = L.slice(from + 1, marks[n + 1] ?? L.length).filter((l) => !/^(BOOK\b|OF THE NIGHT|OF THE SPIRIT|THE END)/.test(l.t));
    // summary, then a list of numbered points in small type, then the text
    const list = ls.findIndex((l, i) => i > 0 && i < 6 && l.height < 46 && /^[1lI] ?\. /.test(l.t));
    const body = ls.findIndex((l, i) => i > Math.max(list, 0) && l.height >= 43 && l.indent < 40 && !/\b\d{1,2}\. [A-Z']/.test(l.t));
    if (body < 0) throw new Error(`dark night: no text in chapter ${n + 1}`);
    // (a chapter or two has no list: its heading, then the stanza it explains)
    const head = list < 0 ? 2 : list;
    const summary = clean(ls.slice(0, head).map((l) => l.t).join(" ")).replace(/^STANZA I\.$/, "Stanza I.");
    const listed = list < 0 ? 0 : Math.max(...(ls.slice(list, body).map((l) => l.t).join(" ").match(/\b\d{1,2}(?=\.(?: |$))/g) ?? ["1"]).map(Number));
    // the lines of the poem the chapter explains, set by themselves over the text
    const line = ls.slice(head, body).filter((l) => l.indent > 300 && !/\d/.test(l.t)).map((l) => clean(l.t)).join("\n");
    const verses: { v: string; t: string }[] = [];
    for (const p of paragraphs(ls.slice(body))) {
      const q = NUMBER.exec(p);
      const next = Number(verses.at(-1)?.v ?? 0) + 1;
      const rest = q ? p.slice(q[0].length) : p;
      if (!verses.length) verses.push({ v: "1", t: `${line ? `${line}\n` : ""}${clean(rest)}` });
      // (a number the scan misread still opens the next section)
      else if (q) verses.push({ v: String(Number(q[1]) === next + 1 ? next + 1 : next), t: clean(rest) });
      else verses[verses.length - 1].t += `\n${clean(p)}`;
    }
    const last = Number(verses.at(-1)!.v);
    if (listed && (last !== listed || verses.length !== listed)) console.log(`  (chapter ${n + 1}: ${verses.length} sections ending at ${last}, its list names ${listed})`);
    return { title: `Chapter ${n < 14 ? n + 1 : n - 13}`, note: summary, verses };
  });
  // a footnote's raised figure often reads as a lone quotation mark: a closing one that nothing opened is dropped
  const unmarked = (t: string) => {
    let open = 0;
    let out = "";
    for (let i = 0; i < t.length; i++) {
      if (t[i] === "'") {
        const before = t[i - 1] ?? " ";
        const after = t[i + 1] ?? " ";
        if (/[\s(—"]/.test(before) && /[A-Za-z]/.test(after)) open++;
        else if (/[.,;:?!\s]/.test(before) && /[\s;,.:]/.test(after)) {
          if (!open) continue;
          open--;
        }
      }
      out += t[i];
    }
    return out
      .replace(/\b1(?= (have|am|may|shall|should|will|do) )/g, "I")
      // (small capitals and italics now and then come through as capitals)
      .replace(/\b(THE|OF|NIGHT)\b(?! OF)/g, (w) => w.toLowerCase())
      .replace(/\bI HAVE\b/g, "I have")
      .replace(/=>?(?= )/g, "")
      .replace(/\nEND of[\s\S]*$/i, "")
      .replace(/(\.')(?=[A-Z])/g, "$1 ").replace(/ [<>](?= )/g, "").replace(/ +([;,.:])/g, "$1").replace(/([;:,])\1+/g, "$1").replace(/(\w)\/(?= )/g, "$1").replace(/— ?—/g, "—").replace(/ {2,}/g, " ").trim();
  };
  for (const c of chapters) for (const v of c.verses) v.t = unmarked(v.t);
  for (const c of chapters) c.note = c.note.replace("The meaning of disguised.'", "The meaning of 'disguised.'");
  for (const [bad, good] of SLIPS) {
    const hits = chapters.flatMap((c) => c.verses).filter((v) => v.t.includes(bad));
    if (!hits.length) console.log(`  (dark night: the slip ${JSON.stringify(bad)} was not found)`);
    for (const v of hits) v.t = v.t.split(bad).join(good);
  }
  for (const c of chapters) for (const v of c.verses) v.t = v.t.replace(/ ?— ?/g, "—");
  // refs "1.c:v", "2.c:v" (the two books), "s.c:v" (the stanzas and their explanation); v 0 is the chapter's note
  applyRead("dark night", DN_READ, (ref) => {
    const [bc, v] = ref.split(":");
    const [b, c] = bc.split(".");
    const ch = b === "s" ? front[Number(c) - 1] : chapters[(b === "2" ? 14 : 0) + Number(c) - 1];
    if (!ch) return undefined;
    if (v === "0") return { t: ch.note ?? "", set: (t) => (ch.note = t) };
    const verse = ch.verses.find((x) => x.v === v);
    return verse && { t: verse.t, set: (t) => (verse.t = t) };
  });
  // sections the OCR ran together, parted where the page images part them: "ref|first words|its number[|lines set
  // over it]" ("\n" for a new line)
  for (const row of DN_SPLITS.split("\n").filter((r) => r.trim() && !r.startsWith("#"))) {
    const [ref, words, num, over] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    const [bc, v] = ref.split(":");
    const [b, c] = bc.split(".");
    const ch = b === "s" ? front[Number(c) - 1] : chapters[(b === "2" ? 14 : 0) + Number(c) - 1];
    const k = ch?.verses.findIndex((x) => x.v === v) ?? -1;
    const at = k < 0 ? -1 : ch.verses[k].t.indexOf(words);
    if (at < 1) throw new Error(`dark night: no "${words}" in ${ref}`);
    const t = ch.verses[k].t;
    ch.verses.splice(k, 1, { v, t: t.slice(0, at).trim() }, { v: num, t: `${over ? `${over}\n` : ""}${t.slice(at)}` });
  }
  for (const c of [...front, ...chapters]) for (const v of c.verses) v.t = v.t.replace(/\n{2,}/g, "\n").trim();
  await writeBook(...W, "dark-night-stanzas", front, 2);
  await writeBook(...W, "dark-night-1", chapters.slice(0, 14), 14);
  await writeBook(...W, "dark-night-2", chapters.slice(14), 25);
}

// ── Readings settled from the page images (archive.org's PDF of each scan; "pdf page" as in the doubts files) ──
// Format: ref|as the vote leaves it|as printed. Print typos stay as printed; footnotes are left out.

// BEGIN TG_QUOTES
const TG_QUOTES = String.raw`
# pdf page 88: “ That which is perfect ” opens the paragraph (the OCRs lost the opening mark)
1:2|That which is perfect "|" That which is perfect "
# pdf page 89: these “ things which are in part,” none
1:2|these things which are in part, "|these " things which are in part, "
# pdf page 90: “by the soul as a creature.” We mean
1:4|by the soul as a creature. We mean|by the soul as a creature. " We mean
# pdf page 186: saith in sincerity, “I have no will
28:1|in sincerity, I have no will|in sincerity, " I have no will
# pdf page 214: "mark: when it is said" (marks beside the large initial read as a quote and "ite")
36:1|mark: " ite when|mark: when
# pdf page 160: "which speaketh in / you.”¹" (the closing mark after "you.")
22:2|speaketh in "  you.|speaketh in you. "
# pdf page 221: our answer to the question, “If a man, by putting on Christ's life
38:2|the question, If a man|the question, " If a man
# pdf page 281: "and set it in Paradise?”" (".f'" is a stain)
51:1|Paradise? .f' "|Paradise? "
`;
// END TG_QUOTES

// BEGIN TG_READ
const TG_READ = String.raw`
# pdf page 88: "which is perfect" (lower case; the small capitals end with the first line)
1:1|which Is perfect|which is perfect
# pdf page 98: his own, falleth, and toucheth (title)
4:0|own,faUeth,|own, falleth,
# pdf page 125: "consolation, and so the man is henceforth" (lower case; a running head had stood between)
11:3|and so The man|and so the man
# pdf page 132: "the truth aright.¹ [For such men" (a footnote figure read as "-")
13:1|truth aright.-|truth aright.
# pdf page 140: "the deceitful lusts: / . . . and that ye put on" (an ellipsis opens the next line)
16:2|deceitful lusts: and that|deceitful lusts: ... and that
# pdf page 141: "the nearer a man cometh thereunto" (set tight, two words)
16:8|a man mancometh|a man cometh
# pdf page 151: "worthy of Me.”² And if he" (a footnote figure)
19:1|of Me." 2 And if|of Me." And if
# pdf page 199: "something really done and accomplished,¹ there must be" (a footnote figure)
32:1|and accomplished,' there|and accomplished, there
# pdf page 222: the running head "Theologia Germanica 135" is not text
38:2|chosen Theo log ia Germanica 135 in order|chosen in order
# pdf page 232: "as Lucifer the Evil Spirit also said.¹ Now God" (a footnote figure)
40:3|also said.-' Now|also said. Now
# pdf page 283: "the question which was put to us is answered.¹" (a footnote figure)
51:6|is answered.' And|is answered. And
# pdf page 217: the title ends: "made a Partaker of the Divine Nature." (the closing mark was lost)
37:0|of the Divine Nature|of the Divine Nature"
`;
// END TG_READ

// BEGIN TG_PARAS
const TG_PARAS = String.raw`
# pdf page 127: the couplet "For this hell shall pass away, / But Heaven shall endure for aye." is one paragraph, two lines
11:6|line
# pdf page 160: "you.”¹" at the head of the page ends the paragraph before (not set in)
22:3|run
# pdf pages 199, 208, 247, 268, 309: lines set beside the large initial are not new paragraphs
32:2|run
34:2|run
42:2|run
42:3|run
45:2|run
54:2|run
# pdf page 222: the paragraph runs on over the page ("This life is not chosen / in order to serve any end"); the running head stood between
38:3|run
`;
// END TG_PARAS

// BEGIN IC_READ
const IC_READ = String.raw`
# pdf page 43: footnote 1 mark after "castle,"
1.1:2|a castle,' formed|a castle, formed
# pdf page 43: footnote 1 text leaked as a paragraph (Way of Perfection ...); not text
1.1:2|Way of Perfection, ch. xxviii, 9.|
# pdf page 43: footnote 2 text leaked before "heaven there are many mansions"; not text
1.1:2|In her Life St. Teresa likened God to a diamond (ch. xl, 14); and elsewhere (ch. xi, 10) the soul to a garden wherein our Lord takes His delight. heaven there|heaven there
# pdf page 44: image: "Would it not be gross ignorance" (lower case)
1.1:3|not Be gross Ignorance,|not be gross ignorance,
# pdf page 45: footnote 7 mark after "intercourse."
1.1:4|secret intercourse.' Think|secret intercourse. Think
# pdf page 46: image: "make us love Him for such immense goodness"
1.1:4|love Him rn for such men se goodness|love Him for such immense goodness
# pdf page 46: image: "thus manifesting His greatness"
1.1:5|manifesting greatness wherever|manifesting His greatness wherever
# pdf page 46: footnote 8 mark after "chooses?"
1.1:5|He chooses?' Sometimes|He chooses? Sometimes
# pdf page 47: image: "clearly no one can" (the dashes are a margin pencil arrow)
1.1:7|no --one can|no one can
# pdf page 47: footnote 10 mark after "itself,"
1.1:8|into itself,' and|into itself, and
# pdf page 49: image: "no Chriatian may address Him" (print typo, kept as printed)
1.1:9|no Christian may|no Chriatian may
# pdf page 49: footnote 15 mark after "reptiles"
1.1:11|reptiles' which|reptiles which
# pdf page 50: summary: "A FEW RE-/MARKS" is a line-end hyphen
1.2:0|a few re- marks|a few remarks
# pdf page 50: summary: "AN EXPLAN-/ATION" is a line-end hyphen
1.2:0|An explan- ation|An explanation
# pdf page 51: image: "Before going farther, I wish you"
1.2:1|farther, wish you|farther, I wish you
# pdf page 51: footnote 1 mark after "sin"
1.2:1|mortal sin' brings|mortal sin brings
# pdf page 57: image: "we should fix our eyes on Christ our only good"
1.2:12|shouldJix..Qur_££SjaD_.Christ|should fix our eyes on Christ
# pdf page 57: image: "self-know-/ledge" (line-end hyphen)
1.2:12|self-knowedge|self-knowledge
# pdf page 60: image: "culpably"
1.2:17|culpablv|culpably
# pdf page 61: footnote 14 mark after "elsewhere,"
1.2:19|elsewhere,' he works|elsewhere, he works
# pdf page 62: footnote 16 mark after "elsewhere,"
1.2:21|elsewhere,' I will|elsewhere, I will
# pdf page 62: footnote 17 mark after "her;"
1.2:21|to her;' if|to her; if
# pdf page 62: footnote 18 mark after "itself."
1.2:21|temptation itself.'|temptation itself.
# pdf page 64: footnote 1 mark after "elsewhere," (OCR read it as "/")
2.1:1|elsewhere/ for|elsewhere, for
# pdf page 64: stray mark: the section ends "numerous as they are."
2.1:1|they are. /|they are.
# pdf page 70: footnote 9 mark after "dryness."
2.1:14|dryness.'|dryness.
# pdf page 71: image: "'Most happy she who suffers most if it be for Christ!'" (closing quote, then footnote 10)
2.1:15|for Christ! All|for Christ!' All
# pdf page 72: image: "'Peace, peace be unto you,'" (opening quote)
2.1:16|them. Peace, peace|them. 'Peace, peace
# pdf page 72: footnote 15 mark after "elsewhere"
2.1:18|elsewhere' how|elsewhere how
# pdf page 72: image: "to practise it" (ct ligature)
2.1:18|pra&ise|practise
# pdf page 73: image: "declares: 'He that loves danger shall perish by it,'" (opening quote)
2.1:19|declares: He that|declares: 'He that
# pdf page 73: image: "but by Me' (I am not sure" (footnote 19 after the quote)
2.1:19|by Me"' (I am|by Me' (I am
# pdf page 74: image: "not above his lord'; that we must" (footnote 21 between)
2.1:20|his lord that we|his lord'; that we
# pdf page 76: image: "I always imply: 'If they do not cease"
3.1:2|imply: If they|imply: 'If they
# pdf page 76: image: "'Let us die with Thee!' as St. Thomas said" (footnote 2 after the quote)
3.1:2|with Thee! as St.|with Thee!' as St.
# pdf page 76: footnote 3 mark after "grace."
3.1:3|extraordinary grace.'|extraordinary grace.
# pdf page 77: footnote line leaked ("underneath, (as he did in other cases) 'Nothing to be crossed out.'", small type at the page foot); the text runs "since my sins and evil character have brought"
3.1:5|evil underneath, (as he did in other cases) 'Nothing to be crossed out.'|evil
# pdf page 77: stray mark before "character" at the top of the page (see STRUCT)
3.1:5|\ character have|character have
# pdf page 78: image: "recall it: 'Blessed is the man" (opening quote)
3.1:6|recall it: Blessed|recall it: 'Blessed
# pdf page 79: image: "mentioned;" (the second ; is a pencil stroke)
3.1:10|mentioned;;|mentioned;
# pdf page 79: image: "induce them"
3.1:10|induce em|induce them
# pdf page 79: footnote 6 (Matt. xix. 21.) and a stray mark leaked; text runs "venial sin advertently)" (see STRUCT)
3.1:10|Matt. xix. 21.\ advertently|advertently
# pdf page 80: footnote 7 mark after "nothing."
3.1:10|catch nothing.'|catch nothing.
# pdf page 81: image: "suppose that our Lord has need of any works"
3.1:12|our '~t:. o r d|our Lord has
# pdf page 81: image: "that we 'hold ourselves for unprofitable servants,'" (opening quote)
3.1:13|that we hold ourselves|that we 'hold ourselves
# pdf page 81: image: "Who created us, Who gives"
3.1:14|created us. Who gives|created us, Who gives
# pdf page 84: footnote 1 mark after "troubles;"
3.2:2|troubles;' indeed|troubles; indeed
# pdf page 84: footnote 2 mark read as "y"
3.2:2|really are. y|really are.
# pdf page 87: margin pencil tick read as "1"
3.2:10|I have not. 1|I have not.
# pdf page 87: image: "sisters, for the love of God let us exert ourselves, and leave our reason and our fears in His hands," (page 87-88)
3.2:11|sisters, the love of God let us exert ourselves, and Ieave~ouEFeis0ir and our leai:s4ft--Hts-4iaflds,|sisters, for the love of God let us exert ourselves, and leave our reason and our fears in His hands,
# pdf page 88: image: "without self-renunciation, weighed"
3.2:12|without ']f-rfn'"T'iti"j|without self-renunciation,
# pdf page 90: image: "director, so as never to follow"
3.2:18|director, as never|director, so as never
# pdf page 91: footnote 9 mark after "see"
3.2:19|they see';|they see;
# pdf page 94: footnote 3 mark after "ago."
4.1:1|years ago.'|years ago.
# pdf page 95: image: "may be termed 'sweetness in devotion.'" (opening quote)
4.1:4|termed sweetness in|termed 'sweetness in
# pdf page 99: margin pencil tick read as "V"
4.1:8|are not V the same|are not the same
# pdf page 101: footnote 15 mark after "Canticle;"
4.1:11|Canticle;' truly|Canticle; truly
# pdf page 101: image: "conflict"
4.1:11|confliCt|conflict
# pdf page 103: footnote 1 mark after "effects."
4.2:1|painful effects.'|painful effects.
# pdf page 104: image: "the 'prayer of quiet,'" (opening quote)
4.2:2|the prayer of quiet,'|the 'prayer of quiet,'
# pdf page 105: image: "the verse 'Dilatasti cor meum,' 'Thou hast dilated my heart,' declares" (footnote 4 after heart,')
4.2:5|verse Dilatasti cor meum,' 'Thou hast dilated my heart, declares|verse 'Dilatasti cor meum,' 'Thou hast dilated my heart,' declares
# pdf page 106: image: "we can fancy" (lower case)
4.2:6|we Can fancy|we can fancy
# pdf page 108: image: "You ask me: 'How shall we receive them" (opening quote)
4.2:8|me: How shall|me: 'How shall
# pdf page 109: summary: "DIVINE CONSO-/LATIONS" is a line-end hyphen
4.3:0|divine conso- lations|divine consolations
# pdf page 110: footnote 1 mark after "elsewhere."
4.3:1|elsewhere.' This|elsewhere. This
# pdf page 111: image: "misled them and re-enter the castle."
4.3:2|them and enter the castle|them and re-enter the castle
# pdf page 112: footnote 3 mark after "elsewhere."
4.3:3|elsewhere.' This|elsewhere. This
# pdf page 113: image: "In my opinion, His Majesty"
4.3:4|opinion. His Majesty|opinion, His Majesty
# pdf page 114: image: "the mind must act until called" (ct ligature)
4.3:5|must 2.d: until|must act until
# pdf page 116: footnote 9 mark after "peaceful,"
4.3:6|peaceful,' any|peaceful, any
# pdf page 116: image: "By 'painful effort' I mean"
4.3:6|By painful effort I mean|By 'painful effort' I mean
# pdf page 119: a pencil mark after "His" (image: "for His sake")
4.3:8|His' sake|His sake
# pdf page 121: footnote 19 mark after "God."
4.3:12|of God.' She|of God. She
# pdf page 123: margin pencil mark read as "<"
4.3:12|as < much|as much
# pdf page 124: image: "very few" (footnote 1 after "few")
5.1:2|vtvyfew|very few
# pdf page 125: footnote 3 mark after "Order,"
5.1:2|Order,' to|Order, to
# pdf page 125: image: "I said 'strength of soul,' that you might understand that strength of body"
5.1:2|'strength of soul that|'strength of soul,' that
# pdf page 125: image: "strength of body"
5.1:2|strength o body|strength of body
# pdf page 126: image: "(I call it 'drowsiness' because the soul"
5.1:3|(I drowsiness because|(I call it 'drowsiness' because
# pdf page 127: footnote 7 mark after "dismay."
5.1:4|dismay.'|dismay.
# pdf page 128: footnote 9 mark after "somewhere"
5.1:7|somewhere' that|somewhere that
# pdf page 129: image: "half-instructed" (ct ligature)
5.1:7|half-instrud:ed|half-instructed
# pdf page 129: footnote 10 mark after "dear."
5.1:7|very dear.'|very dear.
# pdf page 131: footnote 15 mark after "sort."
5.1:9|this sort.'|this sort.
# pdf page 131: image: "ill-instructed" (ct ligature)
5.1:9|ill-instru(5led|ill-instructed
# pdf page 132: image: "'The King brought me into the cellar of wine,' (or 'placed me' I think she says)" (footnote 17 after wine,')
5.1:10|cellar of wine, (or placed me'|cellar of wine,' (or 'placed me'
# pdf page 133: image: "saying 'Pax vobis,' and as He emerged" (footnote 19 after the quote)
5.1:10|'Pax vobis, and|'Pax vobis,' and
# pdf page 134: footnote 1 mark after "us,"
5.2:1|within us,' yet|within us, yet
# pdf page 137: margin pencil mark read as "\"
5.2:5|renounce \ self-love|renounce self-love
# pdf page 137: image: "Act up to your light" (ct ligature)
5.2:5|A6t up|Act up
# pdf page 138: image: "a burden," (footnote 7 after the comma)
5.2:7|a burden/ fearing|a burden, fearing
# pdf page 140: image: "in floods of tears"
5.2:9|in Hoods of|in floods of
# pdf page 141: image: "charity in her'?" (footnote 10 after the question mark)
5.2:11|in her'?'|in her'?
# pdf page 141: the word after "bestow" is damaged (pencil); "no" as its shape shows and as the 1930 printing (same setting, same line) reads clearly
5.2:12|could bestow greater gift|could bestow no greater gift
# pdf page 142: image: "'With desire have I desired' this." (footnote 11 after the quote)
5.2:12|I desired this. O Lord!|I desired' this. O Lord!
# pdf page 142: image: "seem as nothing in com-/parison.'" (closing quote of 'No, for My ardent love ...')
5.2:12|in comparison.|in comparison.'
# pdf page 142: image: "There, at least, He found"
5.2:13|at least. He found|at least, He found
# pdf page 144: image: "produced the above effects in her"
5.3:2|above effect in|above effects in
# pdf page 144: footnote 3 mark after "things."
5.3:3|in all things.'|in all things.
# pdf page 147: footnote 9 mark after "be."
5.3:7|might be.'|might be.
# pdf page 148: margin pencil stroke read as "I J"; image: "a perfect charity" (page 148-149)
5.3:8|perfect I J charity|perfect charity
# pdf page 151: footnote 14 mark after "elsewhere,"
5.3:12|elsewhere,' because|elsewhere, because
# pdf page 152: footnote 1 mark after "others."
5.4:1|and others.'|and others.
# pdf page 153: margin pencil tick read as ">/"
5.4:2|contemplating >/ a betrothal|contemplating a betrothal
# pdf page 153: footnote 3 mark after "description."
5.4:2|beyond description.'|beyond description.
# pdf page 159: the summary ends "TRIALS." (full stop)
6.1:0|interior trials,|interior trials.
# pdf page 160: "said that,¹ even" (footnote 1 leaked as ')
6.1:1|already said that,' even|already said that, even
# pdf page 160: "entering the seventh mansions"
6.1:3|entering th seventh|entering the seventh
# pdf page 164: "hell she had deserved.⁹" (footnote leaked)
6.1:14|she had deserved.' Our|she had deserved. Our
# pdf page 165: "in our bodies.¹⁰. He" (footnote 10, then a stray printer's full stop; footnote dropped)
6.1:15|in our bodies.' He|in our bodies. He
# pdf page 166: "make our confessors under-stand the case" (word doubled in the text)
6.1:18|confessors understand understand the case|confessors understand the case
# pdf page 166: "tempest of trouble.¹⁴" (footnote leaked)
6.1:18|tempest of trouble.'|tempest of trouble.
# pdf page 167: "incapable of acting.¹⁵" (footnote leaked)
6.1:19|incapable of acting.'|incapable of acting.
# pdf page 167: "for any earthly thing¹⁷—yet so hidden" (dash lost)
6.1:21|earthly thing yet so|earthly thing—yet so
# pdf page 169: "accompanied by many other sufferings, some of which I will mention:" (pencil underline confused the OCR)
6.1:27|accompanied 5yjnalTy~ther sufferings, of er mention:|accompanied by many other sufferings, some of which I will mention:
# pdf page 170: summary "IN THEM AL-|THOUGH" (line-end hyphen kept in the note)
6.2:0|them al- though|them although
# pdf page 170: "before described.¹ In" (footnote leaked)
6.2:2|before described.' In|before described. In
# pdf pages 170-171: footnote 1 ("Mansion iv. ch. i. Life, ch. xxix. 10-15. Rel. ch. viii. 15.") leaked into the text between "His" and "Majesty" (see STRUCT: the "\n" there must go too)
6.2:2|Mansion iv. ch. i. Life, ch. xxix. 10-15.' c- viii. 15. Majesty arouses|Majesty arouses
# pdf page 172: "dare not stir.⁵" (footnote leaked)
6.2:4|dare not stir.'|dare not stir.
# pdf page 172: printed "Thy secrects and how" (printer's typo with the ct ligature; no comma)
6.2:5|Thy secrets, and how|Thy secrects and how
# pdf page 175: "contrary from|those who" (stray J)
6.2:13|from J those|from those
# pdf page 175: "state of prayer.⁹" (footnote leaked)
6.2:13|state of prayer.'|state of prayer.
# pdf page 180: "from the devil,¹ but listen" (footnote leaked)
6.3:2|from the devil,' but|from the devil, but
# pdf page 181: "spoke to the Pharisees²|—all the good" (dash lost)
6.3:5|the Pharisees all the good|the Pharisees—all the good
# pdf page 181: "strength of their own.³" (full stop)
6.3:5|strength of their own,|strength of their own.
# pdf page 186: "from the imagina-tion¹⁴ they" (footnote figure leaked)
6.3:16|imagination 14 they|imagination they
# pdf page 186: "comes from Him.¹⁵ This" (footnote leaked)
6.3:17|comes from Him.' This|comes from Him. This
# pdf page 187: "when He so chooses, He will inspire"
6.3:18|He so chooses. He will|He so chooses, He will
# pdf page 187: "Their powerful after-effects force us"
6.3:19|after-effed:s force|after-effects force
# pdf page 188: "divine locutions differ immensely"
6.3:23|locutions dict& immensely|locutions differ immensely
# pdf pages 188-189: "understand far|more than" (stray mark)
6.3:24|understand far / more|understand far more
# pdf page 191: "experience such|favours." (last word lost)
6.3:27|may experience such|may experience such favours.
# pdf page 192: "the King of heaven.¹ Our" (footnote leaked)
6.4:1|King of heaven.' Our|King of heaven. Our
# pdf page 194: "her sins are now forgiven,⁵ supposing"
6.4:3|now forgiven/ supposing|now forgiven, supposing
# pdf page 195: "what profit do they bring?'⁶"
6.4:6|do they bring.?'|do they bring?'
# pdf page 195: "comprehend them?' I, too, do not understand this" (the "I," is lost; see STRUCT for the misplaced section break)
6.4:7|too, do not understand|I, too, do not understand
# pdf page 195: "as did Jacob when he saw the ladder.⁷ Doubtless" (footnote leaked)
6.4:7|saw the ladder.' Doubtless|saw the ladder. Doubtless
# pdf page 196: section 7 begins "7. Neither was Moses" (the section number leaked into the text; see STRUCT)
6.4:7|7. Neither was Moses|Neither was Moses
# pdf page 196: "praise Him fervently for allowing"
6.4:7|Him ferventlyfor allowing|Him fervently for allowing
# pdf page 196: "museum)—belonging to a king or a great nobleman" (words lost)
6.4:8|belonging king great nobleman|belonging to a king or a great nobleman
# pdf page 197: "since God resides in them, He must own"
6.4:10|resides in them. He must|resides in them, He must
# pdf page 198: "the prayer of quiet.¹⁰" (footnote leaked)
6.4:12|prayer of quiet.'|prayer of quiet.
# pdf page 198: "If we hope to enjoy" (a raised speck of ink after "we", not a full stop; see UNSURE)
6.4:14|If we. hope|If we hope
# pdf page 200: "no breath-ing can be detected.¹⁵ This" (footnote leaked)
6.4:17|can be detected.' This|can be detected. This
# pdf page 200: "leaves the will so in-ebriated,¹⁷" (line-end hyphen doubled the syllable)
6.4:18|will so in- inebriated,|will so inebriated,
# pdf page 201: "if she wished to be despised"
6.4:20|she wished be despised|she wished to be despised
# pdf page 202: "I do not call them 'false' because people"
6.4:22|call them false 'because|call them 'false' because
# pdf page 203: "There is another form of rapture"
6.5:1|is anotherform of|is another form of
# pdf page 203: "I call it the 'flight of the spirit,'¹ for the soul" (quotes lost)
6.5:1|call it the flight of the spirit, for|call it the 'flight of the spirit,' for
# pdf page 204: "Giant to elevate our spirit.³" (footnote leaked)
6.5:2|elevate our spirit.'|elevate our spirit.
# pdf page 205: "she who owes much has much to|pay!⁶" (last word lost)
6.5:4|owes much has much to|owes much has much to pay!
# pdf page 206: "to His Father.⁷ I learnt" (footnote leaked)
6.5:6|His Father.' I learnt|His Father. I learnt
# pdf page 210: "keep them carelessly.¹⁷ These" (footnote leaked)
6.5:13|them carelessly.' These|them carelessly. These
# pdf page 210: "the greatest misfortune.¹⁸ But" (footnote leaked)
6.5:13|greatest misfortune.' But|greatest misfortune. But
# pdf page 213: "where thou wouldst! Have pity" (a stray speck before "Have", not a dash)
6.6:3|wouldst! -Have pity|wouldst! Have pity
# pdf page 213: "might pass through!⁹ Yet spare her not"
6.6:3|pass through P Yet|pass through! Yet
# pdf page 214: "when opportunity occurs of acting on them"
6.6:4|occurs of ailing on them|occurs of acting on them
# pdf page 215: "the words of St. Martin;¹⁰ should" (footnote leaked)
6.6:6|of St. Martin;' should|of St. Martin; should
# pdf page 218: "which is its one desire.¹⁷" (footnote leaked)
6.6:11|its one desire.'|its one desire.
# pdf page 218: "to feast with her¹⁸ and to see" (footnote leaked)
6.6:12|feast with her' and|feast with her and
# pdf page 218: "that he was the 'herald of the great King.'¹⁹ So felt" (opening quote lost; footnote leaked as ")
6.6:12|was the herald of the great King."' So|was the 'herald of the great King.' So
# pdf pages 222-223: "there could be none with whom|God had borne" (stray y)
6.7:3|with whom y God|with whom God
# pdf page 225: "who are always inflamed with love," (word lost)
6.7:8|always inflamed love,|always inflamed with love,
# pdf page 225: "is not possible for us while in this mortal flesh;" (pencil underline confused the OCR)
6.7:8|is not possjJbJklorjjj__adlil£-rin this mortal flesh;|is not possible for us while in this mortal flesh;
# pdf page 227: "As I have told you already and shall do again, His Majesty"
6.7:10|do again. His Majesty|do again, His Majesty
# pdf pages 227-228: "must ask all creatures 'who it was that made them;' as St. Augustine"
6.7:11|made them; 'as St. Augustine|made them;' as St. Augustine
# pdf page 229: "dwell on these mysteries nor frequently think about them, especially when these events are being celebrated" (pencil marks confused the OCR)
6.7:14|mysteries M aJ\J Jio frequently|mysteries nor frequently
# pdf page 229: "dwell on these mysteries nor frequently think about them, especially when these events are being celebrated" (pencil marks confused the OCR)
6.7:14|especially when -j-- <'bgp events|especially when these events
# pdf page 229: "Such a soul comprehends these mysteries, which" (word lost)
6.7:14|soul comprehends mysteries,|soul comprehends these mysteries,
# pdf page 230: "capable of enjoying the great graces contained in the mysteries of Jesus Christ, our only Good, which no one, however spiritual he may be, can persuade" (words lost under a pencil underline)
6.7:15|enjoying the in the mysteries of Jesus Christ, our only which no one, however spiritual he may be. can persuade|enjoying the great graces contained in the mysteries of Jesus Christ, our only Good, which no one, however spiritual he may be, can persuade
# pdf page 230: nothing follows "contemplating." (margin pencil marks leaked as "v/ \"; see STRUCT for the "\n" before them)
6.7:15|v/ \|
# pdf page 232: "go from them.¹⁵ This I cannot admit" (footnote leaked)
6.7:17|from them.' This|from them. This
# pdf page 232: "The mistake I formerly made¹⁶ did not lead" (footnote leaked; "not")
6.7:18|formerly made' did pot lead|formerly made did not lead
# pdf page 232: "ever flying about and finding no place for rest"
6.7:18|about and g no place|about and finding no place
# pdf page 232: "Thus I lost much time and did not advance"
6.7:18|I lost time ¯did not|I lost much time and did not
# pdf pages 232-233: "the advice of a servant|of God" (stray marks)
6.7:19|a servant --j of God|a servant of God
# pdf page 234: "in no way expecting such a favour"
6.8:2|no way expelling such|no way expecting such
# pdf page 234: "nor of the soul.¹ This" (footnote leaked)
6.8:2|of the soul.' This|of the soul. This
# pdf page 235: "'It is I, be not afraid'⁴" (closing quote lost; no full stop in print)
6.8:3|'It is I, be not afraid|'It is I, be not afraid'
# pdf page 236: "so very intimate⁵ that I knew" (footnote leaked)
6.8:5|very intimate' that|very intimate that
# pdf page 237: "the company of some saint,⁷ which"
6.8:7|some saint/ which|some saint, which
# pdf page 239: "unites both qualities.¹⁰ Do not" (footnote leaked)
6.8:10|both qualities.' Do|both qualities. Do
# pdf page 240: "believed to be her own secret" (no comma; a speck of ink after "be"; see UNSURE)
6.8:12|to be, her own|to be her own
# pdf page 241: "He be for ever praised. Amen." (full stop)
6.8:12|praised. Amen,|praised. Amen.
# pdf page 241: summary "GOD COM-|MUNICATES" (line-end hyphen kept in the note)
6.9:0|God com- municates|God communicates
# pdf page 242: "during His life on earth¹ or after" (footnote leaked)
6.9:2|life on earth' or after|life on earth or after
# pdf pages 242-243: footnotes 1-2 ("Life, ch. vii. 11. Ibid. xxix. 4.") leaked between "continue" and "looking" (see STRUCT: the "\n" there must go too)
6.9:2|Life, ch. vii, 11, IH4 xxix, 4. looking at it|looking at it
# pdf page 244: "'Go, accursed of my Father?'⁴" (opening quote lost)
6.9:4|in wrath: Go, accursed|in wrath: 'Go, accursed
# pdf page 246: "the more severe the assault,¹⁰ the more" (footnote leaked)
6.9:8|the assault,' the more|the assault, the more
# pdf page 250: "have little to suffer? No, indeed!" (margin pencil tick leaked as "1./")
6.9:17|suffer? 1./ No, indeed!|suffer? No, indeed!
# pdf page 253: "Thus you will not mistake" continues section 1 after a page turn (stray "\" leaked; see STRUCT for the "\n")
6.10:1|\ Thus you will|Thus you will
# pdf page 253: "them within Himself.¹ It is of great value" (full stop lost)
6.10:2|within Himself It is|within Himself. It is
# pdf page 254: "remember that this edifice is God Himself" (stray 1)
6.10:3|remember that 1 this edifice|remember that this edifice
# pdf page 254: "Can the sinner with-draw from it in order" (lower-case it)
6.10:3|withdraw from It in order|withdraw from it in order
# pdf page 255: "the psalm: 'Every man is a liar,'²" (opening quote lost)
6.10:5|psalm: Every man|psalm: 'Every man
# pdf page 255: "his question: 'What is truth?'³" (opening quote lost)
6.10:5|question: What is truth?'|question: 'What is truth?'
# pdf page 258: "a blow as from a fiery dart.¹ I do not" (footnote leaked)
6.11:2|fiery dart.' I do|fiery dart. I do
# pdf page 262: "realize how acute are spiritual pangs and how different from physical pain. Our Lord" (under a pencil underline)
6.11:7|realize ha_ acute are spiritual pangs and how different physical pain Our Lord|realize how acute are spiritual pangs and how different from physical pain. Our Lord
# pdf pages 263-264: "terrified at the thought," ... "until God brings it comfort.⁹ This He usually does" (footnote 9 leaked; the mark after "He" is a speck)
6.11:9|it comfort.' This He' usually|it comfort. This He usually
# pdf page 263: footnotes 7 (end), 8, 9 and 10 (start) leaked after "as long as He wills." (three lines of the verse; see STRUCT for the two "\n")
6.11:9|He wills. Fuente, /.c. vol. v. 143, note 1. (Euvres, ii. 231. (Poem 36, English version.) There is a slight difference in the two relations of this occurrence. In Re/. iv. St. Teresa seems to imply that it happened on Easter Sunday evening, but here she says distinctly: 'Pascua de Resurreccion, el postrer dia,' that is, on Easter Tuesday, April 5 7 1, at Salamanca. Compare the words 'Que muero porque no muero' in the Glosa of St. Teresa. Way of Perf. ch. xlii. 2. Castle, M. vii. ch. iii. 14.|He wills.
# pdf page 263: footnotes 7 (end), 8, 9 and 10 (start) leaked after "as long as He wills." (three lines of the verse; see STRUCT for the two "\n")
6.11:9|Way Perf. ch. xix. 10. Excl. vi.; xii. 2.; xiv.|
# pdf page 263: footnotes 7 (end), 8, 9 and 10 (start) leaked after "as long as He wills." (three lines of the verse; see STRUCT for the two "\n")
6.11:9|See the two versions of the poems written by the Saint on her recovery from the trance into which she was thrown, beginning 'Vivir sin vivir in me' and the poem, 'Cuan triste es, Dios mio (Poems 2, 3, and 4, English version). See also St. Teresa's poem, 'Ya toda me|
# pdf page 265: "of Zebedee: 'Can you drink the chalice that I shall drink?'¹³ I believe" (opening quote lost; footnote leaked as ")
6.11:12|Zebedee: Can you drink|Zebedee: 'Can you drink
# pdf page 265: "of Zebedee: 'Can you drink the chalice that I shall drink?'¹³ I believe" (opening quote lost; footnote leaked as ")
6.11:12|I shall drink?"' I believe|I shall drink?' I believe
# pdf page 266: "His mercies and His greatness?¹ It is impossible" (no quotes; footnote leaked)
7.1:1|His 'greatness.?' It is|His greatness? It is
# pdf page 267: "my object is to reveal His mercies for the praise and glory of His name. I hope He will grant this favour, if not for my own sake" (pencil marks confused the OCR)
7.1:1|my Weft is to reveal mercies for the praise and lory""oMIis~name. I hope He will grant this g favour, o for my own sake|my object is to reveal His mercies for the praise and glory of His name. I hope He will grant this favour, if not for my own sake
# pdf page 267: "for you to put no obstacle in the way of the Spiritual Marriage of the Bridegroom with your soul which brings"
7.1:1|for you to 2utnp_obstack-iiL the-way~-0f th-Spi Marriage of the Bridegroom with your, soul which|for you to put no obstacle in the way of the Spiritual Marriage of the Bridegroom with your soul which
# pdf page 267: "speak-ing on such a subject so far beyond anything I deserve to understand" (words lost under a pencil underline)
7.1:2|on such subject far beyond anything I deserve -understand.|on such a subject so far beyond anything I deserve to understand.
# pdf page 267: "let all the world revile me." (full stop)
7.1:2|revile me, Besides|revile me. Besides
# pdf page 268: "brings her into this His mansion or presence chamber. This is the seventh Mansion" (words lost under a pencil underline)
7.1:3|into this His i the His er seventh Mansion|into this His mansion or presence chamber. This is the seventh Mansion
# pdf page 268: "of the first Mansion.³ A certain" (footnote leaked)
7.1:4|first Mansion.' A certain|first Mansion. A certain
# pdf page 269: "these divine nuptials, He brings"
7.1:7|divine nuptials. He brings|divine nuptials, He brings
# pdf page 269: "superior part was affected"
7.1:7|part was afFected and|part was affected and
# pdf page 270: margin pencil marks leaked as "/" and "v" between "called to" and "enter" (see STRUCT for the two "\n")
7.1:7|v enter its own centre|enter its own centre
# pdf page 270: margin pencil marks leaked as "/" and "v" between "called to" and "enter" (see STRUCT for the two "\n")
7.1:7|/|
# pdf page 270: "thus preventing its knowing whence" (stray J)
7.1:8|preventing its J knowing|preventing its knowing
# pdf page 271: "power, and know-|ledge and are one God" (line-end hyphen; a pencil mark before "ledge")
7.1:9|and know- 'edge and are|and knowledge and are
# pdf page 272: "'Could she not bring back the light and see them again?'⁹ This is not in her power;" (closing quote lost; stray "vi.")
7.1:13|see them again? This is not in her vi. power;|see them again?' This is not in her power;
# pdf page 268: "it is fact and no fancy" (as printed) / page 274: "they seem to act in a different manner"
7.1:15|seem to afl in|seem to act in
# pdf page 274: "The first time God bestows this grace, He, by an imaginary vision"
7.2:1|bestows this grace. He, by|bestows this grace, He, by
# pdf page 275: "after His resurrection.¹ He told her" (footnote leaked)
7.2:1|His resurrection.' He told|His resurrection. He told
# pdf page 275: "I have told you³ that though" (footnote leaked)
7.2:2|I have told you' that|I have told you that
# pdf page 276: "joined in wedlock and will never separate" (no comma)
7.2:3|in wedlock, and will|in wedlock and will
# pdf page 276: "remains without His|company." (last word lost)
7.2:4|remains without His|remains without His company.
# pdf page 277: "'To me, to live is Christ and to die is gain.'⁷ This" (closing quote lost)
7.2:6|to die is gain. This, I think|to die is gain.' This, I think
# pdf page 278: "such as: 'O Life of my life" (opening quote lost)
7.2:7|such as: O Life|such as: 'O Life
# pdf page 279: "the glorious Magdalen to 'go in peace.'¹⁰ Our Lord's words act within us,¹¹ and" (quotes lost)
7.2:9|Magdalen to go in peace. Our Lord's words a5l within us|Magdalen to 'go in peace.' Our Lord's words act within us
# pdf page 279: "believe in Me';¹³ and He declared: 'I am in them.'¹⁴" (footnote leaked; "'I" lost)
7.2:10|in Me';' and He declared: am in them.|in Me'; and He declared: 'I am in them.'
# pdf page 280: "our image is engraved.¹⁵" (footnote leaked)
7.2:11|is engraved.'|is engraved.
# pdf page 281: "This 'centre of the soul' or 'spirit' is" (opening quote lost)
7.2:14|This centre of the soul' or|This 'centre of the soul' or
# pdf page 283: "now Christ lives in her.¹ Let us" (footnote leaked)
7.3:1|lives in her.' Let|lives in her. Let
# pdf page 283: "Let us see the difference between"
7.3:1|see the difFerence between|see the difference between
# pdf page 283: "and He would care for hers.'³" (closing quote lost; stray mark)
7.3:1|would care for hers. /|would care for hers.'
# pdf page 285: "helping, in any way, Him Who was crucified"
7.3:5|in any way. Him Who|in any way, Him Who
# pdf page 286: "nor is there reason to believe the soul itself has any share in it"
7.3:7|itself has an) share|itself has any share
# pdf page 286: "whoever has been in this state must have noticed it"
7.3:7|must have notice it|must have noticed it
# pdf page 287: "'Lord, what wilt Thou have me to do?'⁸ Jesus" (closing quote lost)
7.3:8|have me to do? Jesus|have me to do?' Jesus
# pdf page 287: "as I said,¹⁰ the dryness" (footnote leaked)
7.3:8|as I said,' the dryness|as I said, the dryness
# pdf page 287: "where the soul is nearly always calm" (margin pencil arrow leaked as "~>")
7.3:8|soul is ~>nearly always calm|soul is nearly always calm
# pdf page 289: "to receive that 'kiss of His mouth' for which the bride asked" (words lost under a pencil line)
7.3:12|receive that of His mouth' or which|receive that 'kiss of His mouth' for which
# pdf page 289: "the tabernacles of God¹⁴: here the dove" (colon lost)
7.3:12|tabernacles of God here the dove|tabernacles of God: here the dove
# pdf page 292: "Solomon, seemed the special favourites of God¹ and conversed" (footnote leaked)
7.4:4|favourites of God' and|favourites of God and
# pdf pages 292-293: "for: 'Blessed is the man who feareth the Lord,' as David said." (opening quote lost)
7.4:5|for: Blessed is|for: 'Blessed is
# pdf page 295: "making acts of the virtues"
7.4:10|making act of the|making acts of the
# pdf page 295: "with profit to itself, When the soul" (printed with a comma; kept as printed)
7.4:10|profit to itself. When|profit to itself, When
# pdf page 296: "given Him their freedom, He can sell"
7.4:12|their freedom. He can|their freedom, He can
# pdf page 296: "unless you acquire the virtues and practise them, you will always be dwarfs; and please God no worse" (pencil underline confused the OCR)
7.4:13|unless you acquire t e you will alwaysFdwarfs;ahdr please God|unless you acquire the virtues and practise them, you will always be dwarfs; and please God
# pdf page 298: "for the honour of God,¹⁰ and the desires" (footnote leaked)
7.4:16|honour of God,' and|honour of God, and
# pdf page 298: "strive for—to offer our petitions" (dash misread)
7.4:17|strive for—Äo offer|strive for—to offer
# pdf page 300: "witnessing the crucifixion.¹⁶ Then" (footnote leaked)
7.4:20|the crucifixion.' Then|the crucifixion. Then
# pdf page 300: "speak of it again.¹⁸ I told" (footnote leaked)
7.4:21|of it again.' I told|of it again. I told
# pdf page 301: "they are very good already?' What business"
7.4:22|very good already? 'What business|very good already?' What business
# pdf page 301: "When we do all we can, His Majesty"
7.4:23|all we can. His Majesty|all we can, His Majesty
# pdf page 43: one paragraph ("just as in heaven there are many mansions"); the footnotes stood between
1.1:2|just as in\n\nheaven there|just as in heaven there
# pdf page 66: one paragraph ("its joys which they picture as unending")
2.1:7|its joys\nwhich they picture|its joys which they picture
# pdf pages 76-77: one paragraph over the page turn
3.1:5|sins and evil\ncharacter have|sins and evil character have
# pdf pages 79-80: one paragraph ("a venial sin advertently)"); a stray mark "T" after it
3.1:10|a venial sin\nadvertently)|a venial sin advertently)
3.1:10|and ourselves.\nT|and ourselves.
# pdf page 132: "I was struck by the words of the Bride"
5.1:10|struck by ¦:he words|struck by the words
# pdf pp. 274-275: no "of" at the page turn ("the sovereign gift it is / receiving"); it came from a pencil mark
7.2:1|the sovereign gift it is of receiving|the sovereign gift it is receiving
# 6.4:15 "spread,will" is a type slip (no space); house style puts the space in
6.4:15|spread,will|spread, will
# pdf page 225: the first paragraph of the section is set as one paragraph; the OCR broke it at each line end (pencil marks in the margin)
6.7:8|whose lives greatly\nbenefits and|whose lives greatly benefits and
6.7:8|cannot think what\nsuch persons|cannot think what such persons
6.7:8|for to withdraw\nthe thoughts|for to withdraw the thoughts
6.7:8|things like the\nangelic spirits|things like the angelic spirits
6.7:8|inflamed with love,\nis not|inflamed with love, is not
6.7:8|this mortal flesh;\nwe need|this mortal flesh; we need
6.7:8|and to imitate\nthose who,|and to imitate those who,
6.7:8|ourselves, performed such\nheroic deeds|ourselves, performed such heroic deeds
6.7:8|less should we\nwilfully endeavour|less should we wilfully endeavour
6.7:8|thinking of our\nonly good|thinking of our only good
6.7:8|most sacred Humanity\nof our|most sacred Humanity of our
6.7:8|cannot believe that\nany one|cannot believe that any one
6.7:8|they misunderstand their\nown minds|they misunderstand their own minds
# pdf pages 195-196: the paragraph "I, too, do not understand this ... recalling it exactly." ends section 6; section 7 opens at its printed number, "Neither was Moses"
6.4:6|do not comprehend them?'|do not comprehend them?' I, too, do not understand this, but I know that certain truths of the greatness of God remain so impressed on the spirit by this favour that, did not faith teach Who He is and that it is bound to believe He is God, the soul would henceforth worship Him as such, as did Jacob when he saw the ladder. Doubtless the Patriarch learnt other secrets he was unable to reveal, for unless he had received more interior light he could never have discovered such sublime mysteries merely by watching angels ascending and descending the steps. I am not certain whether this quotation is correct; although I have heard the passage, I cannot feel sure of recalling it exactly.
6.4:7|I, too, do not understand this, but I know that certain truths of the greatness of God remain so impressed on the spirit by this favour that, did not faith teach Who He is and that it is bound to believe He is God, the soul would henceforth worship Him as such, as did Jacob when he saw the ladder. Doubtless the Patriarch learnt other secrets he was unable to reveal, for unless he had received more interior light he could never have discovered such sublime mysteries merely by watching angels ascending and descending the steps. I am not certain whether this quotation is correct; although I have heard the passage, I cannot feel sure of recalling it exactly.\nNeither was Moses|Neither was Moses
# pdf page 172: one paragraph over the line ("His Majesty arouses it")
6.2:2|His\nMajesty arouses|His Majesty arouses
# pdf page 237: one paragraph ("to continue looking at it")
6.9:2|to continue\nlooking at it|to continue looking at it
# pdf page 269: one paragraph ("called to enter its own centre")
7.1:7|called to\n\nenter its own|called to enter its own
# pdf page 253: "Thus you will not mistake" continues the paragraph over the page turn
6.10:1|they produce.\nThus you will|they produce. Thus you will
# pdf page 289: the number "I" of the next section ("11.") is not text
7.3:9|with astonishment.\nI|with astonishment.
# summaries are printed in capitals: pronouns of God and the names in them capitalised as in the text
6.7:0|Christ and his sacred passion|Christ and His sacred Passion
6.7:0|glorious mother of God|glorious Mother of God
6.11:0|of seeing him as|of seeing Him as
6.6:0|make it praise him fervently|make it praise Him fervently
`;
// END IC_READ

// BEGIN DN_SPLITS
const DN_SPLITS = String.raw`
# pdf page 78: section 5 opens with its printed number ("5. It is necessary now"), which the OCR ran into section 4
1.11:4|It is necessary now|5
# pdf page 31: BOOK I. OF THE NIGHT OF SENSE: its stanza, set over its opening paragraph ("In the first stanza"), which is not part of the explanation before it
s.2:1|In the first stanza|2|In a dark night,\nWith anxious love inflamed,\nO, happy lot!\nForth unobserved I went,\nMy house being now at rest.
`;
// END DN_SPLITS

// BEGIN DN_READ
const DN_READ = String.raw`
# pdf page 28: stanza I line 1 ends with a comma
s.1:1|In a dark night.|In a dark night,
# pdf page 29: stanza IV line 3 ends with a comma
s.1:4|waiting for me.|waiting for me,
# pdf page 29: stanza V line 4 ends with a comma
s.1:5|The lover with His beloved.|The lover with His beloved,
# pdf page 29: stanza VIII line 3 ends with a comma
s.1:8|Lost to all things and myself.|Lost to all things and myself,
# pdf page 30: footnote figure 1 after "Gospel," leaked as I
s.2:1|Gospel, I 'How|Gospel, 'How
# pdf page 31: footnote figure 1 after "explain" leaked as I
s.2:1|hereinafter explain I—which|hereinafter explain—which
# pdf page 32: "this dark night." lower case, with full stop
1.1:1|of this DARK night|of this dark night.
# pdf page 37: "divers ceremonies ; sometimes"
1.2:3|divers ceremonies sometimes|divers ceremonies; sometimes
# pdf page 40: "hearts' blood" (two words)
1.2:11|hearts'blood|hearts' blood
# pdf page 42: the image shows "devotion ;"
1.3:2|devotion which|devotion; which
# pdf page 43 (top): "spiritual or temporal ;¹ because"
1.3:4|or temporal because|or temporal; because
# pdf page 44: chapter heading reads "...the third sin, which is luxury, spiritually understood."
1.4:0|the third sin, which is|the third sin, which is luxury, spiritually understood.
# pdf page 44: footnote figure 2 after "disturbances"
1.4:2|disturbances 2 of|disturbances of
# pdf page 45: footnote figure 1 after "constitutions"
1.4:3|constitutions I—from|constitutions—from
# pdf page 45: "passively ;³ this happens" (no quote mark; figure 3 is a footnote)
1.4:3|passively 'this happens|passively; this happens
# pdf page 46: "own manner.¹ But" (footnote figure, no closing quote)
1.4:3|own manner.' But|own manner. But
# pdf page 46: "each in its own way ; for, as the philosopher"
1.4:3|own way for, as|own way; for, as
# pdf page 47: "This is not all ; for he"
1.4:6|not all for he|not all; for he
# pdf page 49: footnote figure 1 after "usually"
1.4:8|usually I by|usually by
# pdf page 50: "is spirit :'¹ that love"
1.4:10|is spirit ' that love|is spirit:' that love
# pdf page 50: "matter of anger ; for when"
1.5:1|anger for when|anger; for when
# pdf page 50: print typo "natually" (brief: printed so)
1.5:1|they naturally become|they natually become
# pdf page 50: "in all they do ; trifles"
1.5:1|they do trifles|they do; trifles
# pdf page 53: "without rule or advice ; they try"
1.6:2|or advice they try|or advice; they try
# pdf page 58: "it 'rejoiceth with the truth.'² If"
1.7:1|says, it rejoiceth with the truth. If|says, it 'rejoiceth with the truth.' If
# pdf page 59: "gospel ; 'He that shall lose his life for My sake, shall find it.'¹ That"
1.7:3|gospel; He that shall|gospel; 'He that shall
# pdf page 59: the image shows the reading in the row (see the neighbouring row)
1.7:3|shall find it. That is|shall find it.' That is
# pdf page 60: heading "...first stanza. 'Beginning of the explanation of the dark night.'"
1.8:0|stanza. Beginning|stanza. 'Beginning
# pdf page 61: "many treatises —that I may pass on"
1.8:2|treatises that I may|treatises—that I may
# pdf page 61: "as I have said before.³ Meanwhile" (footnote figure, no quote)
1.8:3|said before.' Meanwhile|said before. Meanwhile
# pdf page 62 (top): "I said before,¹ in ways" (footnote figure, no quote)
1.8:3|said before,'in ways|said before, in ways
# pdf page 62: "written, 'Behold, ... My name.'²"
1.8:3|written, Behold, I have|written, 'Behold, I have
# pdf page 62: the image shows the reading in the row (see the neighbouring row)
1.8:3|not denied My name.|not denied My name.'
# pdf page 64-65: "that this / dryness" (J is a stray mark)
1.9:2|this J dryness|this dryness
# pdf page 67: "and the garlic.'² Our"
1.9:6|garlic' Our|garlic.' Our
# pdf page 68: the image shows "work,—'for ... labour,'—to"
1.9:8|exterior work, for the|exterior work,—'for the
# pdf page 68: the image shows the reading in the row (see the neighbouring row)
1.9:8|they labour, to be|they labour,'—to be
# pdf page 68: "'Turn away thine eyes from me, for they have made me flee away.'²"
1.9:9|matter: Turn away|matter: 'Turn away
# pdf page 68: the image shows the reading in the row (see the neighbouring row)
1.9:9|flee away. For this|flee away.' For this
# pdf page 71: "lost on this road ; thinking"
1.10:1|this road thinking|this road; thinking
# pdf page 72 (top): "when they cannot do this" (no bracket)
1.10:1|when they ( cannot|when they cannot
# pdf page 72: "nothing. This they do not" (no quote mark; "I his" is a misread of "This")
1.10:1|'I his they do not|This they do not
# pdf page 72: "being at work.¹" (footnote figure, no closing quote)
1.10:1|not being at work.'|not being at work.
# pdf page 75: "'Still,¹ I do not mean" (figure 1 is a footnote)
1.10:8|'Still,'I do not|'Still, I do not
# Book I ch. 11 rows use the verse numbers from before DN_SPLITS splits 1.11:4
# pdf page 76: "of himself, 'My heart is inflamed, ... and knew not.'²"
1.11:1|himself, My heart|himself, 'My heart
# pdf page 76: "knew not.' That is, 'my heart hath been inflamed' in the love of contemplation ; 'my reins,' that is"
1.11:1|and knew not. That is, 'my heart hath been inflamed 'in the love of contemplation my reins,'that is|and knew not.' That is, 'my heart hath been inflamed' in the love of contemplation; 'my reins,' that is
# pdf page 76: "of them, and 'I am brought to nothing, and I knew not.'"
1.11:1|them, and I am brought|them, and 'I am brought
# pdf page 77: "said, 'My soul hath thirsted after God, the living.'¹ It is"
1.11:2|said, My soul hath|said, 'My soul hath
# pdf page 77: the image shows the reading in the row (see the neighbouring row)
1.11:2|the living. I It is|the living.' It is
# pdf page 77: "noted that ² this thirst" (footnote figure, no dash)
1.11:2|noted that - this|noted that this
# pdf page 77: line heading "O happy lot !" (one mark)
1.11:3|O happy lot!!|O happy lot!
# pdf page 78: "therefore it sings—'O happy lot!'"
1.11:4|sings—'O happy lot!|sings—'O happy lot!'
# pdf page 78: section 5 begins "It is necessary" (number 5, no quote mark; see STRUCT)
1.11:4|'5. It is necessary|It is necessary
# pdf page 79: "find it!'¹ are words of our Lord."
1.11:7|find it! - are|find it!' are
# pdf page 79: "dark, and terrible—for there is no comparison"
1.11:8|terrible for there|terrible—for there
# pdf page 80: "swaddling clothes ; when He takes"
1.12:1|clothes when He takes|clothes; when He takes
# pdf page 80: "crust to eat ; when it begins"
1.12:1|crust to eat when|crust to eat; when
# pdf page 81: footnote figure 1 after "saying,"
1.12:2|saying, I 'Now|saying, 'Now
# pdf page 83: footnote figure 1 after "feet.'"
1.12:6|feet.' I This|feet.' This
# pdf page 83: the image shows "revealing to him 'the deep mysteries of His wisdom,'" then footnote 7
1.12:7|him the deep mysteries of His wisdom, as|him 'the deep mysteries of His wisdom,' as
# pdf page 84: "sensual appetite ; the fulfilment"
1.12:8|appetite the fulfilment|appetite; the fulfilment
# pdf page 84: "ness.'¹ God enlightens" (figure 1 is a footnote; see STRUCT for the line break)
1.12:8|'l God enlightens|God enlightens
# pdf page 84: "emptied and cleansed —for such it must be"
1.12:8|cleansed for such|cleansed—for such
# pdf page 84: "saying, 'Whom shall he teach ... from the breasts.'³"
1.12:9|saying, Whom shall|saying, 'Whom shall
# pdf page 84: the image shows the reading in the row (see the neighbouring row)
1.12:9|from the breasts. The temper|from the breasts.' The temper
# pdf page 85: "God: 'In a desert land, ... Thy strength and Thy glory.'³"
1.12:10|God: In a desert|God: 'In a desert
# pdf page 85: the image shows the reading in the row (see the neighbouring row)
1.12:10|Thy glory. The Psalmist|Thy glory.' The Psalmist
# pdf page 86: "his im agination" is one word (gap in the type)
1.12:11|his im imagination|his imagination
# pdf page 87: "saying, 'I was dumb, ... my sorrow was renewed.'¹"
1.12:13|saying, I was dumb|saying, 'I was dumb
# pdf page 87: the image shows the reading in the row (see the neighbouring row)
1.12:13|was renewed. All|was renewed.' All
# pdf page 87: "could not speak of it ; he was silent"
1.12:13|speak of it he was|speak of it; he was
# pdf page 89: "this arid and dark night"
1.13:4|this and and dark|this arid and dark
# pdf page 89: "seem to be destroyed ; for as the breast"
1.13:4|destroyed for as|destroyed; for as
# pdf page 89-90: "dries up and / withers" ("Ch. vi." is a footnote, "J" a stray mark; see STRUCT for the line break)
1.13:4|up and Ch. vi.|up and
# pdf page 90: the image shows the reading in the row (see the neighbouring row)
1.13:4|J withers|withers
# pdf page 91: "'My soul,' he saith, 'refuses to be comforted ; ... my spirit fainted.' He adds forthwith : 'I meditated ... I swept my spirit'² clean of all affections."
1.13:7|night. My soul,'he saith, refuses|night. 'My soul,' he saith, 'refuses
# pdf page 91: the image shows the reading in the row (see the neighbouring row)
1.13:7|spirit fainted. He adds forthwith I meditated|spirit fainted.' He adds forthwith: 'I meditated
# pdf page 91: the image shows the reading in the row (see the neighbouring row)
1.13:7|my spirit - clean|my spirit' clean
# pdf page 92-93: "the world, and the / flesh ; for when" (66 is the page number)
1.13:11|flesh 66 for when|flesh; for when
# pdf page 93: "from time to time, His own sweetness"
1.13:12|to time. His own|to time, His own
# pdf page 93: "written : 'a sacrifice to God is an afflicted spirit.'³"
1.13:13|written: a sacrifice|written: 'a sacrifice
# pdf page 93: the image shows the reading in the row (see the neighbouring row)
1.13:13|afflicted spirit.|afflicted spirit.'
# pdf page 93-94: "'Oh, happy lot, forth unobserved I went.'"
1.13:14|'of happy lot|'Oh, happy lot
# pdf page 94: "§ 11." and "Ch. ix. 8." are the footnotes; not text (see STRUCT for the line break)
1.13:15|IS § II. Ch. ix.|
# pdf page 96: "by the prophet 'the spirit of giddiness,'" then footnote 1
1.14:4|prophet the spirit of giddiness, is|prophet 'the spirit of giddiness,' is
# pdf page 97: "'that hath not been tried ? . . . he that hath no experience"
1.14:5|been tried he that hath no|been tried? ... he that hath no
# pdf page 97: "knoweth little . . . he that hath not been tried"
1.14:5|knoweth little... he|knoweth little ... he
# pdf page 97: "what manner of things doth he know ?' Jeremias"
1.14:5|doth he know Jeremias|doth he know?' Jeremias
# pdf page 98: "nor clearly out of it ; for though"
1.14:7|out of it for though|out of it; for though
# pdf page 98: "ways of the world." (full stop)
1.14:7|ways of the world,|ways of the world.
# pdf page 98: "explanation of the second night."
1.14:8|the second night|the second night.
# pdf page 99: the image shows "reflections ; it now rises"
2.1:1|spiritual reflections it now|spiritual reflections; it now
# pdf page 101: the image shows "written : 'the corruptible body . . . presseth down the mind.' [2] .Hence" (the dot before Hence is a stray mark)
2.1:3|written: the corruptible body... presseth down the mind. - Hence|written: 'the corruptible body... presseth down the mind.' Hence
# pdf page 104: the image shows "road of spirituality" (a speck between road and of)
2.2:4|road.of spirituality|road of spirituality
# pdf page 107: the image shows "as a child ; ' [1] because"
2.3:3|as a child ' because|as a child;' because
# pdf page 107: the image shows "according to God ; ' [3] and again"
2.3:3|according to God ' and|according to God;' and
# pdf page 108: the stanza lines read "O, happy lot !" (as on p31)
2.4:1|O, happy lot I|O, happy lot!
# pdf page 108: the image shows "in all my powers, the understanding in darkness, the will under constraint, the memory" (commas at line ends)
2.4:1|all my powers the understanding|all my powers, the understanding
# pdf page 108: as above
2.4:1|under constraint the memory|under constraint, the memory
# pdf page 109: the image shows "appetites,[1] and affections" (footnote figure)
2.4:2|appetites, I and affections|appetites, and affections
# pdf page 110: the image shows "mystical theology,[1] whereby"
2.5:1|mystical theology whereby|mystical theology, whereby
# pdf page 111-112: the image shows "a ray of darkness,[1] that is, for the unenlightened"
2.5:4|ray of darkness that is|ray of darkness, that is
# pdf page 112: the image shows "David also said : 'Cloud and darkness are round about Him ; ' [2] not"
2.5:4|David also said Cloud and darkness are round about Him; not|David also said: 'Cloud and darkness are round about Him;' not
# pdf page 113: the image shows "burdensome to myself ? ' [1] The soul"
2.5:6|burdensome to myself? ' The|burdensome to myself?' The
# pdf page 114: the image shows "hath touched me.' [5] Wonderful"
2.5:9|hath touched me. Wonderful|hath touched me.' Wonderful
# pdf page 116: the image shows "have compassed me . . . the sorrows of hell"
2.6:1|compassed me the sorrows of hell|compassed me... the sorrows of hell
# pdf page 118: the image shows "for its comfort ; [1] it sees"
2.6:5|for its comfort it sees|for its comfort; it sees
# pdf page 119: the image shows "dry away.' [1] This describes" (footnote figure)
2.6:8|dry away.' I This|dry away.' This
# pdf page 119: the image shows "Then the prophet" (a speck between; no full stop by sense)
2.6:8|Then. the prophet|Then the prophet
# pdf page 119: the image shows "saying : 'Set it also"
2.6:8|saying: Set it also|saying: 'Set it also
# pdf page 119: the image shows "Wisdom, 'as gold in the furnace He hath proved them' [3] feels"
2.6:9|of Wisdom, as gold in the furnace He hath proved them 'feels|of Wisdom, 'as gold in the furnace He hath proved them' feels
# pdf page 119: the image shows "saying of himself : 'Save me,"
2.6:9|himself: Save me|himself: 'Save me
# pdf page 122: the image shows "will fall short ; something"
2.7:2|fall short something|fall short; something
# pdf page 122: the image shows "saying thus : [3] 'I, the man"
2.7:3|saying thus: I, the man|saying thus: 'I, the man
# pdf page 123: the image shows "And I said : Mine end is perished"
2.7:3|And I said peace; Mine end|And I said: Mine end
# pdf page 123: the image shows "soul shall languish in me.' [1]"
2.7:3|languish in me.|languish in me.'
# pdf page 123: the image shows "into light ; ' [2] so that his light shall be as the darkness ; 'the darkness thereof so also the light thereof,' as David speaks."
2.7:4|into light; so that|into light;' so that
# pdf page 123: as above
2.7:4|light thereof,'as David|light thereof,' as David
# pdf page 124: the image shows "and 'the heart within' it 'troubled,' it is a very painful"
2.7:4|made it to dwell in darkness|made it to 'dwell in darkness
# pdf page 124: as above (the "I" is the footnote figure)
2.7:4|dead of old,' 'I the spirit|dead of old,' the spirit
# pdf page 124: as above
2.7:4|and the heart within 'it troubled,'|and 'the heart within' it 'troubled,'
# pdf page 125: the image shows "blessings have perished ; and when"
2.7:7|have perished and when|have perished; and when
# pdf page 126: the image shows "I shall never be moved.' [1]"
2.7:7|never be moved..|never be moved.'
# pdf page 127: the image shows "Experience cannot teach it : the blessings"
2.7:10|cannot teach it the blessings|cannot teach it: the blessings
# pdf page 129: the image shows "said, 'Thou hast set a cloud before Thee, that prayer may not pass.' [1] This"
2.8:1|said, Thou hast set a cloud before Thee, that prayer may not pass. I This|said, 'Thou hast set a cloud before Thee, that prayer may not pass.' This
# pdf page 129: the image shows "words quoted before [2]—'He hath shut"
2.8:1|quoted before 'He hath|quoted before—'He hath
# pdf page 129: the image shows "and ask, He excludeth my prayer.'"
2.8:1|cry, and ask. He excludeth|cry, and ask, He excludeth
# pdf page 129: the image shows "speak to God,[5] but, in the words of Jeremias, to put its 'mouth in the dust,' [6] suffering"
2.8:1|to God,'but, in the words of Jeremias, to put its mouth in the dust, suffering|to God, but, in the words of Jeremias, to put its 'mouth in the dust,' suffering
# pdf page 130: the image shows "fulfilled : 'I am brought to nothing, and I knew not.' [2] This 'knowing not' extends"
2.8:3|fulfilled I am brought to nothing, and I knew not. This 'knowing not 'extends|fulfilled: 'I am brought to nothing, and I knew not.' This 'knowing not' extends
# pdf page 131: the image shows "a visible object ; had it not struck"
2.8:5|visible object had it|visible object; had it
# pdf page 133: the image shows "there are no objects"
2.8:5|there arc no|there are no
# pdf page 134: the image shows "profundities of God ; ' [1] for it is"
2.8:7|profundities of God for it is|profundities of God;' for it is
# pdf page 134: the image shows "her clearness ; ' [2] that is"
2.8:7|her clearness - that is|her clearness;' that is
# pdf page 134: the image shows "anything in particular ; to abide"
2.8:7|in particular to abide|in particular; to abide
# pdf page 134: the image shows "of the Apostle, 'having nothing and possessing all"
2.8:7|Apostle, having nothing|Apostle, 'having nothing
# pdf page 136: the image shows "'the sweetness of all taste,' and 'turned to that every man would,' [1]"
2.9:2|taste,'and turned to that|taste,' and 'turned to that
# pdf page 137: the image shows "as it were solid,[1] because"
2.9:4|as it were solid because|as it were solid, because
# pdf page 138: the image shows "burning coals [2]—may" (footnote figure)
2.9:5|burning coals 2—may|burning coals—may
# pdf page 138: the image shows "S. Paul, 'Eye hath not seen ... for them that love Him,' [4] it is necessary"
2.9:6|S. Paul, Eye hath|S. Paul, 'Eye hath
# pdf page 138: as above
2.9:6|that love Him, it is|that love Him,' it is
# pdf page 140: the image shows "of Isaias : 'So are we become"
2.9:9|Isaias: So are we|Isaias: 'So are we
# pdf page 140: the image shows "have brought forth the spirit ' [1] of salvation." (closing quote set after "spirit" in the print; kept as printed)
2.9:9|forth the spirit of salvation. Moreover|forth the spirit' of salvation. Moreover
# pdf page 140: the image shows "'pass all understanding,' [2] it is necessary" (no dash)
2.9:9|understanding,' - it is|understanding,' it is
# pdf page 141: the image shows "namely : 'My soul is repelled"
2.9:9|namely 'My soul|namely: 'My soul
# pdf page 141: the image shows "saying, 'I am afflicted ... groaning of my heart.' [2] This roaring"
2.9:10|saying, I am afflicted|saying, 'I am afflicted
# pdf page 141: as above
2.9:10|of my heart. This roaring|of my heart.' This roaring
# pdf page 141: the image shows "words of Job : 'as overflowing waters so is my roaring.' [4] For"
2.9:10|words of Job as overflowing waters so is my roaring. For|words of Job: 'as overflowing waters so is my roaring.' For
# pdf page 142: the image shows "do not sleep.' [1] The mouth"
2.9:11|sleep.' I The mouth|sleep.' The mouth
# pdf page 142: the image shows "'My soul fadeth within myself,' saith Job, 'and the days of affliction possess me.[2] So," (no closing quote in the print; kept as printed)
2.9:12|solid it is. My soul fadeth within myself, saith Job,|solid it is. 'My soul fadeth within myself,' saith Job,
# pdf page 142: as above
2.9:12|possess me.' So,|possess me. So,
# pdf page 143: the image shows "empty and poor,[1] and regard"
2.9:12|empty and poor and regard|empty and poor, and regard
# pdf page 143: the image shows "Jeremias, 'I have forgotten good things.'"
2.9:12|Jeremias, I have forgotten|Jeremias, 'I have forgotten
# pdf page 146: the image shows "wisdom : 'My soul hath wrestled in it. . . . My belly was troubled in seeking it ; therefore shall I possess a good possession.'"
2.10:5|wisdom: My soul hath wrestled in it. My belly|wisdom: 'My soul hath wrestled in it.... My belly
# pdf page 146: as above
2.10:5|a good possession.|a good possession.'
# pdf page 148: the image shows "intervals of peace —so much so"
2.10:10|intervals of peace so much so|intervals of peace—so much so
# pdf page 151: the image shows "said unto Him, 'I will keep my strength for Thee ; ' [2] that is"
2.11:4|said unto Him, I will keep my strength for Thee that is|said unto Him, 'I will keep my strength for Thee;' that is
# pdf page 152: the image shows "namely, 'Thou shalt love ... with thy whole strength.' [1]"
2.11:5|namely, Thou shalt love|namely, 'Thou shalt love
# pdf page 152: as above
2.11:5|thy whole strength.|thy whole strength.'
# pdf page 152: the image shows "howling and crying.' [2] For the touch" (no dash)
2.11:6|crying.' - For|crying.' For
# pdf page 152: the image shows "O how many ways ; ' [3] that is, in desire"
2.11:6|many ways; 'that is|many ways;' that is
# pdf page 152: the image shows "reads, 'My soul thirsteth after Thee"
2.11:6|reads, My soul|reads, 'My soul
# pdf page 153: the image shows "described by holy Job : 'As a servant desireth" ("anxious love" is a doubled line from the line above)
2.11:7|holy Job anxious love As a servant|holy Job: 'As a servant
# pdf page 153: the image shows "I shall say, When shall I arise ?"
2.11:7|I shall say. When|I shall say, When
# pdf page 153: the image shows "until darkness.' [1] The soul"
2.11:7|darkness.' I The soul|darkness.' The soul
# pdf page 153-154: the image shows "condition : 'My soul hath desired Thee in the night ; ' that is, in misery."
2.11:8|condition: My soul hath desired Thee in the night 'that is|condition: 'My soul hath desired Thee in the night;' that is
# pdf page 155: "O God !' 3 for" (quote closes against the !; 3 is a footnote figure)
2.12:1|O God! ' for|O God!' for
# pdf page 155: "Jeremias, 'From on high He hath cast a fire in my bones, and hath taught me,' 4 show plainly"
2.12:2|Jeremias, From on high|Jeremias, 'From on high
# pdf page 155: as above, closing quote then space before "show"
2.12:2|taught me,'show|taught me,' show
# pdf page 155: "fire of love; 'words of our Lord are chaste words, silver examined by fire,' 5 for the dim"
2.12:2|love; words of our Lord|love; 'words of our Lord
# pdf page 155: as above
2.12:2|by fire, 'for the dim|by fire,' for the dim
# pdf page 156: "the words of the Wise Man, 'He hath enlightened my ignorances.' 1" (I = footnote figure)
2.12:2|Wise Man, He hath enlightened my ignorances.' I|Wise Man, 'He hath enlightened my ignorances.'
# pdf page 157: "contemplation is to be granted,1 must receive"
2.12:4|to be granted must receive|to be granted, must receive
# pdf page 158: "when he said, 'My heart waxed hot ... a fire shall burn,2 so vehemently that I thought it to be already on fire.'"
2.12:5|said, My heart waxed|said, 'My heart waxed
# pdf page 158: closing quote after "already on fire."
2.12:5|already on fire.|already on fire.'
# pdf page 160: "By the expression 'burning' we understand"
2.13:1|'burning 'we|'burning' we
# pdf page 160: "night of contemplation; 1 for occasionally"
2.13:1|contemplation for occasionally|contemplation; for occasionally
# pdf page 160: "the soul receives light—'light shineth in darkness' 2—the mystical inflowing"
2.13:1|receives light light shineth in darkness—the mystical|receives light—'light shineth in darkness'—the mystical
# pdf page 160: "actual union,3 but with" (no quote; 3 is a footnote figure)
2.13:1|actual union,' but|actual union, but
# pdf page 164: "take Him away,3 and a stone rolled"
2.13:5|take Him away,'and|take Him away, and
# pdf page 165: "where he had laid Him. 'If thou hast carried Him away ... and I will take Him away.' 1 She did not reflect"
2.13:5|laid Him. If thou hast|laid Him. 'If thou hast
# pdf page 165: as above
2.13:5|I will take Him away. She|I will take Him away.' She
# pdf page 165: "except that which itself seeks and loves; it considers"
2.13:6|seeks and loves it considers|seeks and loves; it considers
# pdf page 166: "for that which it has not —namely, union;"
2.13:8|it has not namely, union|it has not—namely, union
# pdf page 167: "or rather within itself; its own darkness"
2.13:9|within itself its own|within itself; its own
# pdf page 168: "like the eagle's,' 1 clothed with" (I = footnote figure)
2.13:11|eagle's,' I clothed|eagle's,' clothed
# pdf page 169: "desired to find Him alone, saying: 'Who shall give Thee to me ... and kiss Thee?' 1 It is necessary"
2.14:1|saying: Who shall give|saying: 'Who shall give
# pdf page 169: as above
2.14:1|kiss Thee It is|kiss Thee?' It is
# pdf page 170: "143" is the running-head page number; text reads "same way; to go out by night"
2.14:1|same way; 143 to go|same way; to go
# pdf page 170: "repose and sleep; that is, when"
2.14:1|repose and sleep that is|repose and sleep; that is
# pdf page 170: "of his own household!' 1"
2.14:1|own household!|own household!'
# pdf page 172: small-caps drop "IN this stanza" (OCR "Ix")
2.15:1|Ix this stanza|In this stanza
# pdf page 172: "speak hereafter.2 It sallied forth" (no hyphen)
2.15:2|hereafter.- It|hereafter. It
# pdf page 174: "empty and useless,1 and, moreover" (I = footnote figure)
2.16:1|useless, I and,|useless, and,
# pdf page 174: "has been clearly shown: for usually"
2.16:2|clearly shown for usually|clearly shown: for usually
# pdf page 174: "the world and the devil—who, when"
2.16:2|and the devil who,|and the devil—who,
# pdf page 174: "saith, 'Perdition is thine own, O Israel; only in Me is thy help.' 2 The perdition"
2.16:3|saith, Perdition is thine own, O Israel; only in Me is thy help. The|saith, 'Perdition is thine own, O Israel; only in Me is thy help.' The
# pdf page 175: "profitable1 for the soul" (I = footnote figure)
2.16:5|profitable I for|profitable for
# pdf page 175: "altogether natural; 2 and even if"
2.16:5|altogether natural and even|altogether natural; and even
# pdf page 177: "enter upon this question,1 and describe" (I = footnote figure)
2.16:7|question, I and describe|question, and describe
# pdf page 180: "'the light of which,' saith the prophet Isaias, 'is darkened in the mist thereof.'"
2.16:13|'the light of which,'saith the prophet Isaias, is darkened|'the light of which,' saith the prophet Isaias, 'is darkened
# pdf page 181: "in another psalm: 'Thou shalt hide them ... contradiction of tongues.' 2 These words"
2.16:15|psalm: Thou shalt hide|psalm: 'Thou shalt hide
# pdf page 181: as above (no hyphen)
2.16:15|contradiction of tongues. - These|contradiction of tongues.' These
# pdf page 181: "hidden 'in the secret of the face' of God 'from the disturbance of men,' is to be strengthened in the dim" (the print's "the" has a damaged t that looks like "fhe"; see UNSURE)
2.16:15|secret of the face 'of God 'from the disturbance of men,'is to be strengthened in flie dim|secret of the face' of God 'from the disturbance of men,' is to be strengthened in the dim
# pdf page 181: "To be protected in His 'tabernacle from the contradiction of" (opening quote printed before "tabernacle")
2.16:15|in His tabernacle from the contradiction of tongues,'|in His 'tabernacle from the contradiction of tongues,'
# pdf page 183: "Two of them—'secret' and 'ladder'—belong"
2.17:1|'secret 'and 'ladder—belong|'secret' and 'ladder'—belong
# pdf page 184: "according to St. Thomas,1 is infused"
2.17:1|St. Thomas is infused|St. Thomas, is infused
# pdf pages 184-185: "proper simili-" / "tude to describe it by"
2.17:2|similitilde|similitude
# pdf page 185: "it transcends every sense; the powers of the senses"
2.17:4|every sense the powers|every sense; the powers
# pdf page 186: "159" is the running-head page number; text "'Ah, ah, ah, Lord God.' 1 Moses"
2.17:5|except 159 Ah, ah, ah, Lord God. Moses|except 'Ah, ah, ah, Lord God.' Moses
# pdf page 186: "he 'durst not behold,' 3 that is"
2.17:5|he durst not behold, that is|he 'durst not behold,' that is
# pdf page 186: "perceive it; it remains"
2.17:5|perceive it it remains|perceive it; it remains
# pdf page 187-188: "elevates the soul—orderly disposing it" across the page turn; "161" is the running-head page number
2.17:8|the SOUL. 161 orderly|the soul—orderly
# pdf page 188: "these divine perfections 2 are neither" (no dash)
2.17:9|perfections - are|perfections are
# pdf page 189: "trembling of. the" — the dot is a stray speck in the print, not punctuation
2.17:10|of. the earth|of the earth
# pdf page 189: "and perfect knowledges?' 2 that is, the paths" (same paragraph; see STRUCT)
2.17:10|perfect knowledges?|perfect knowledges?'
# pdf page 190: "he says, 'Blessed is the man whose help is from Thee ... shall be seen in Sion.' 1 He is the treasure"
2.18:1|says, Blessed is the man|says, 'Blessed is the man
# pdf page 190: as above (I = footnote figure)
2.18:1|in Sion. I He is|in Sion.' He is
# pdf page 191: footnote figure 1 (S. Luke xiv. 11) after "exalted.'"
2.18:2|exalted.' I Moreover|exalted.' Moreover
# pdf page 194: "saying: 'My spirit hath fainted away' 3 from all things after Thy salvation"
2.19:1|saying: My spirit hath fainted away from|saying: 'My spirit hath fainted away' from
# pdf page 195: "says: 'I will rise; I will seek Him whom my soul loveth.' 2 This is now"
2.19:3|says: I will rise; I will seek Him whom my soul loveth. - This|says: 'I will rise; I will seek Him whom my soul loveth.' This
# pdf page 197: "for love'—that is" (house spacing)
2.19:6|for love '—that|for love'—that
# pdf page 198: "pitying thy youth . . . when thou followedst Me" (ellipsis in house style "...")
2.19:9|thy youth when thou|thy youth... when thou
# pdf page 199: footnote figure 1 after "courts of our Lord.'"
2.19:10|Lord.' I On this|Lord.' On this
# pdf page 199: "otherwise I shall die.' 2 'They suffer hunger like dogs and go round about the city.' 3 In this degree"
2.19:10|die.' They suffer hunger like dogs and go round about the city. In|die.' 'They suffer hunger like dogs and go round about the city.' In
# pdf page 200: "saying: 'They that hope in our Lord ... walk and not faint.' 1 To this step"
2.20:1|saying: They that hope|saying: 'They that hope
# pdf page 200: as above (I = footnote figure)
2.20:1|not faint.' I To this|not faint.' To this
# pdf page 200: "refers: 'As the hart panteth"
2.20:1|refers: As the hart|refers: 'As the hart
# pdf page 200: "psalm: 'without iniquity have I run,' 3 and in another psalm"
2.20:1|psalm: without iniquity have I run, and|psalm: 'without iniquity have I run,' and
# pdf page 201: "the words of David: 'Delight in the Lord"
2.20:2|David: Delight in the Lord|David: 'Delight in the Lord
# pdf page 201: "the bride: 'I found Him Whom my soul loveth"
2.20:4|bride: I found Him|bride: 'I found Him
# pdf page 201: "to remain here: 'Daniel, thou man of desires, stand upright.' 5 After this"
2.20:4|here: Daniel, thou man of desires, stand upright. After|here: 'Daniel, thou man of desires, stand upright.' After
# pdf page 203: "capable of it,2 it will be like" (no hyphen)
2.20:6|capable of it,- it will|capable of it, it will
# pdf page 204: "by the word 'disguised'; for the soul"
2.21:1|word 'disguised; for|word 'disguised'; for
# pdf page 205: "better even than by the other virtues,2—its strongest"
2.21:4|other virtues, its strongest|other virtues,—its strongest
# pdf page 205: "the Apostle saith, 'It is impossible to please God.' 4"
2.21:5|saith, It is impossible|saith, 'It is impossible
# pdf page 206: "179" is the running-head page number; "prophet: 'I will espouse thee to Me in faith.' 1"
2.21:5|prophet: 179 I will espouse|prophet: 'I will espouse
# pdf page 207: "'My eyes are always to our Lord,' 2 looking"
2.21:8|our Lord,'looking|our Lord,' looking
# pdf page 207: "'As the eyes of the handmaid on the hands of her mistress, so are our eyes to our Lord God"
2.21:8|Psalm, As the eyes of the handmaid on the hands of her mistress, so our eyes|Psalm, 'As the eyes of the handmaid on the hands of her mistress, so are our eyes
# pdf page 208: "to Him, 'I am black but beautiful ... brought me into His secret chamber.' 3 This robe"
2.21:10|to Him, I am black|to Him, 'I am black
# pdf page 208: as above
2.21:10|His secret chamber. This robe|His secret chamber.' This robe
# pdf page 209: "reposes: 'the seat of gold, the going up of purple,' 1 It is vested"
2.21:10|reposes: the seat of gold, the going up of purple It is|reposes: 'the seat of gold, the going up of purple,' It is
# pdf page 209: "S. Paul saith, 'Hope that is seen is not hope.' 2 Thus"
2.21:11|saith, Hope that is seen is not hope. Thus|saith, 'Hope that is seen is not hope.' Thus
# pdf page 212: "The words of the soul 'darkness and concealment' mean here"
2.23:2|'darkness and concealment mean|'darkness and concealment' mean
# pdf page 215: "'Behold, threescore valiants . . . compass the bed of Solomon . . . for fears by night.'"
2.23:5|valiants compass|valiants... compass
# pdf page 215: "these goods: 'I came down,' she says, 'into the garden"
2.23:6|goods: I came down, she says, 'into|goods: 'I came down,' she says, 'into
# pdf page 215: "the vineyard had flourished. . . . I knew not"
2.23:6|flourished. I knew not|flourished.... I knew not
# pdf page 216: "good angel 1 become known" (I = footnote figure)
2.23:7|good angel I become|good angel become
# pdf page 217: "'He seeth every high thing,' 2 that is" (no dash)
2.23:9|thing,' - that is|thing,' that is
# pdf page 219: "when the good angel 1 suffers" (I = footnote figure)
2.23:10|good angel I suffers|good angel suffers
# pdf page 220: "saying, 'Let Him kiss me with the kiss of His mouth.' 1"
2.23:11|saying, Let Him kiss me with the kiss of His mouth.|saying, 'Let Him kiss me with the kiss of His mouth.'
# pdf page 220: "saying: 'Who shall give to me Thee my brother ... or presume to assail me.' These words"
2.23:12|saying: Who shall give|saying: 'Who shall give
# pdf page 220: as above
2.23:12|presume to assail me. These|presume to assail me.' These
# pdf page 221: "with reference to this verse),3 in the hiding place"
2.23:13|this verse),'in the hiding|this verse), in the hiding
# pdf page 221: "the soul sings, 'In darkness and concealment.'"
2.23:13|sings, In darkness and concealment.|sings, 'In darkness and concealment.'
# pdf page 223: "as I said before,1 'My house being now at rest,'"
2.24:2|as I said before 'My house|as I said before, 'My house
# pdf page 224: "which is written, 'While quiet silence ... from the royal seats.' 1 The same truth"
2.24:3|written, While quiet silence|written, 'While quiet silence
# pdf page 224: as above
2.24:3|from the royal seats. The same|from the royal seats.' The same
# pdf page 224: "saith, 'When I had a little passed by them, I found Him whom my soul loveth.' 2"
2.24:3|saith, When I had a little|saith, 'When I had a little
# pdf page 224: as above
2.24:3|whom my soul loveth.|whom my soul loveth.'
# pdf page 224: leaked footnote line (Wisd. xviii. 14; Cant. iii. 4; Cant. iii. 1) — not text (see STRUCT for the leftover line break)
2.24:4|1 Wisd. xviii. 14. Cant. üi. 4. Cant. iii. i.|
# pdf page 226: closing stanza is printed with commas: "In that happy night, / In secret, seen of none, / Seeing nought myself, / Without other light or guide / Save that which in my heart was burning."
2.25:4|In that happy night.|In that happy night,
# pdf page 226: as above
2.25:4|Seeing nought myself.|Seeing nought myself,
# a paragraph runs on where the OCR broke it (pages as in the proofreader's notes)
1.2:4|envy and disquietude.\nThey are|envy and disquietude. They are
1.2:10|right in anything.\nWhen others|right in anything. When others
1.4:2|of spiritual communications.\nFor very|of spiritual communications. For very
1.6:6|God within themselves.\nSo much|God within themselves. So much
1.12:8|up in darkness.'\nGod enlightens|up in darkness.' God enlightens
1.13:4|dries up and\nwithers, so|dries up and withers, so
2.5:4|and our understanding.\nThis is|and our understanding. This is
2.6:8|are now fulfilled:\n'Heap together|are now fulfilled: 'Heap together
2.7:3|me with wormwood.\nAnd He|me with wormwood. And He
2.11:8|it burn marvellously.\nThese two|it burn marvellously. These two
2.12:5|a living understanding.\nThis is|a living understanding. This is
2.17:10|and perfect knowledges?'\nthat is,|and perfect knowledges?' that is,
2.24:2|contest and purgation:\nthat is,|contest and purgation: that is,
# Book I ch. 11 rows use the verse numbers from before DN_SPLITS splits 1.11:4
# pdf pages 77-78: the line "O happy lot!" stands over section 4, not at the end of section 3
1.11:3|the following line:\nO happy lot!|the following line:
1.11:4|When God establishes the soul|O happy lot!\nWhen God establishes the soul
# pdf page 226: the closing stanza is set in five lines
2.25:4|In secret, seen of none, Seeing nought myself,|In secret, seen of none,\nSeeing nought myself,
2.25:4|Without other light or guide Save that|Without other light or guide\nSave that
# pdf page 78: the line "Forth unobserved I went." stands over section 6
1.11:4|these words:\nForth unobserved I went.|these words:
1.11:6|This going forth of the soul|Forth unobserved I went.\nThis going forth of the soul
# pdf page 97: "degree of union" (the letter is smudged on this copy; Columbia's copy of the same printing reads "of")
1.14:6|degree or union|degree of union
# commas lost where a footnote figure was cut (pdf p54, p115)
1.6:4|is the will of God the moment|is the will of God, the moment
2.5:9|heavy and oppressive though neither|heavy and oppressive, though neither
# chapter notes (v 0): small capitals and a closed-up dash
s.1:0|THE stanzas|The stanzas
2.23:0|fourth line— describes|fourth line—describes
`;
// END DN_READ

// ── The Book of Common Prayer (1928, Episcopal Church) ──

const JUSTUS = "https://justus.anglican.org/resources/bcp/1928/";

const GREEK: Record<string, string> = { alpha: "α", eta: "η", kappa: "κ", mu: "μ", nu: "ν", omicron: "ο", phi: "φ", rho: "ρ", sigma: "σ", sigmaf: "ς" };

/**
 * A two-column table of who says what ("Answer. / Minister." beside the versicles): each label goes before its own line.
 */
function paired(row: string) {
  const plain = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
  const k = cells.findIndex((c) => /^(?:(?:Minister|Answer|Priest)\. ?)+$/.test(plain(c)));
  if (k < 0 || !cells[k + 1]) return row;
  const labels = cells[k].split(/<br\b[^>]*>/).map(plain);
  while (labels.length && !labels.at(-1)) labels.pop();
  const said = cells[k + 1].split(/<br\b[^>]*>/).filter((l) => plain(l));
  if (labels.length > 1 && said.length !== labels.length) throw new Error(`bcp: ${labels.length} speakers for ${said.length} lines (${plain(said[0])})`);
  return `<tr><td>${said.map((l, i) => (labels[i] ? `<em>${labels[i]}</em> ${l.replace(/^(?:\s|&nbsp;|<\/?(?:br|p|div)\b[^>]*>)+/, "")}` : l)).join("<br>")}</td></tr>`;
}

/** One of the transcription's pages → its blocks; \x02 … \x03 mark italics (the rubrics, responses and headings). */
async function bcpBlocks(name: string) {
  let h = await cached("christian/bcp1928", `${name}.htm`, `${JUSTUS}${encodeURIComponent(name)}.htm`);
  h = h
    // a label set in its own table cell beside the answering line ("Answer." belongs to the second line, not the first)
    .replace(/<em>Answer\.&nbsp;<\/em>((?:(?!<br)[\s\S])*?<td>(?:(?!<br)[\s\S])*?)<br>/g, "$1<br><em>Answer.</em> ")
    .replace(/<tr\b[^>]*>(?:(?!<\/?tr\b)[\s\S])*<\/tr>/g, paired)
    .replace(/<!--[\s\S]*?-->/g, "")
    // two places where a page break of the print (a form feed) ran two psalm verses together
    .replace(/(from me\.|unto the foolish\.)\f/g, "$1<br>")
    .replace(/\s+/g, " ")
    // the transcriber's notes in the right-hand column of the Articles
    .replace(/<td width="200"[\s\S]*?<\/td>/g, "")
    .replace(/<(\/?)(?:em|i)\b[^>]*>/gi, (_, close: string) => (close ? "\x03" : "\x02"))
    .replace(/<\/?(?:p|div|tr|table|blockquote|br|h\d|hr|ul|ol|li)\b[^>]*>/gi, "\n")
    .replace(/<\/?td\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "");
  const all = decodeEntities(h.replace(/&(alpha|eta|kappa|mu|nu|omicron|phi|rho|sigma|sigmaf);/g, (_, n: string) => GREEK[n]))
    .split("\n")
    .map((l) => l.replace(/[\s\u00a0]+/g, " ").trim())
    .filter(Boolean);
  const end = all.findIndex((l) => /Return to the\b.{0,6}U\./.test(l));
  return all.slice(0, end < 0 ? all.length : end);
}

/** The print's first words in capitals ("ALMIGHTY God", "O LORD", "I BELIEVE") in ordinary case. */
function uncap(s: string) {
  const cap = (w: string) => w[0] + w.slice(1).toLowerCase();
  return s
    .replace(/^((?:¶ |\[)?)(O) (ALMIGHTY|GOD|LORD|FATHER|ETERNAL|EVERLASTING|MERCIFUL|MOST|SAVIOUR|GRACIOUS|HEAVENLY|BLESSED|SOVEREIGN|HOLY)\b/, (_, a, o, w: string) => `${a}${o} ${cap(w)}`)
    .replace(/^((?:¶ |\[)?)O ([A-Z]{2,})\b/, (_, a, w: string) => `${a}O ${w.toLowerCase()}`)
    .replace(/^([IA]) ([A-Z]{2,})\b/, (_, a, w: string) => `${a} ${w.toLowerCase()}`)
    // (not the Roman numerals "II.", "XIV.")
    .replace(/^((?:¶ |\[)?)(?![IVXL]+\.)([A-Z][A-Z’'-]+)\b/, (_, a, w: string) => a + cap(w));
}

/** A heading the print sets wholly in capitals ("MORNING PRAYER.") → "Morning Prayer." */
function headline(s: string) {
  if (/[a-z]/.test(s) || (s.match(/[A-Z]/g)?.length ?? 0) < 4) return s;
  return s.toLowerCase().replace(/(?<![a-z’'])[a-z]+/g, (w, i: number) => (i > 2 && /^(a|an|and|at|by|for|in|of|on|or|the|to|with)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)));
}

/** Compounds the book really hyphenates; any other "com-mandments" is a line break of the printed page left in the transcription. */
const COMPOUND = /^(loving-kindness|only-begotten|sabbath-day|man-servant|maid-servant|child-birth|twenty-\w+|rogation-days|corner-stone|never-failing|easter-day|ascension-day|holy-days?|church-wardens|good-will|well-beloved|school-authors|lay-people|alms-doing|christmas-day|fasting-days|blood-shedding|marriage-garment|first-fruits|day-spring|cock-crowing|weak-hearted|blood-guiltiness|burnt-offerings|long-suffering|well-governing|seed-time|vain-glory|fellow-men|male-child|well-spring|child-bed|bed-ridden)$/i;
const mend = (s: string) =>
  s
    .replace(/\b([A-Za-z]+)- ?([a-z]+)\b/g, (m, a: string, b: string) => (COMPOUND.test(`${a}-${b}`) ? m : a + b))
    .replace("baptized. when", "baptized, when")
    .replace("towards the Grace,", "towards the Grave,")
    .replace("Congregation. after", "Congregation, after")
    .replace("thisworld", "this world")
    .replace("illuininatio", "illuminatio");

const RESPONSE = /^(Have mercy|Spare us|Good Lord|We beseech|Son of God,|Grant (us|him)|O Christ,|Lord, have|Christ, have|Neither reward|As it was|Graciously|Mercifully|O Son of David|As we do|That put|And evermore|And for the glory|And let our cry)/;

/** A service page → verses: paragraphs; rubrics on their own; headings above the text under them; responses under the petition. */
function bcpVerses(blocks: string[]) {
  const out: string[] = [];
  let held: string[] = [];
  let open = false; // inside italics that began in an earlier block
  for (const raw of blocks) {
    let roman = "";
    for (const ch of raw) {
      if (ch === "\x02") open = true;
      else if (ch === "\x03") open = false;
      else if (!open) roman += ch;
    }
    let t = raw.replace(/[\x02\x03]/g, "").replace(/ {2,}/g, " ").replace(/ ([.,;:])/g, "$1").trim();
    if (!/[A-Za-z]/.test(t)) continue;
    t = uncap(headline(mend(t.replace(/’ hearts/, " hearts").replace(/\bupon vs\b/, "upon us"))));
    const italic = !/[A-Za-z]/.test(roman.replace(/\bNOTE\b/g, ""));
    if (italic && !t.includes("¶") && !/^Here endeth/.test(t)) {
      if (RESPONSE.test(t) && out.length && !held.length) out[out.length - 1] += `\n${t}`;
      else held.push(t);
      continue;
    }
    // a speaker set on a line of his own goes back beside what he says
    out.push([...held, t].join("\n").replace(/^(Minister|Answer)\.\n/, "$1. "));
    held = [];
  }
  if (held.length) out.push(held.join("\n"));
  return out;
}

/** Catechism: one verse per question with its answer; the closing rubrics each on their own. */
function byQuestion(texts: string[]) {
  const out: string[] = [];
  for (const t of texts.flatMap((x) => x.split(/\n(?=(?:Question|Catechist)\b)/))) {
    if (/^(Question|Catechist)\b/i.test(t) || !out.length) out.push(t);
    else out[out.length - 1] += `\n${t}`;
  }
  return out.flatMap((t) => t.split(/\n(?=¶ )/));
}

/** Proper Prefaces: each "Upon …" rubric is a verse of its own, with the print's ¶, apart from the preface under it. */
function prefaceRubric(t: string) {
  const m = /^(Upon (?:Christmas|[Tt]he |Easter|Ascension|Whitsunday|All Saints)[^\n]*\.)(?:\n([\s\S]+))?$/.exec(t);
  return m ? [`¶ ${m[1]}`, ...(m[2] ? [m[2]] : [])] : [t];
}

/** One page, cut into chapters where a later part of it begins. */
async function service(name: string, first: RegExp, parts: [string, RegExp | null][], post: (v: string[]) => string[] = (v) => v): Promise<Chapter[]> {
  const blocks = await bcpBlocks(name);
  const bare = blocks.map((b) => b.replace(/[\x02\x03]/g, "").trim());
  const start = bare.findIndex((b) => first.test(b));
  if (start < 0) throw new Error(`bcp ${name}: start`);
  const marks = parts.map(([, re]) => {
    if (!re) return start;
    const i = bare.findIndex((b, k) => k > start && re.test(b));
    if (i < 0) throw new Error(`bcp ${name}: ${re}`);
    return i;
  });
  return parts.map(([title], k) => ({ title, verses: numbered(post(bcpVerses(blocks.slice(marks[k], marks[k + 1])))) }));
}

/** The Collects, from the PDF of the propers (the Epistles and Gospels are left out). */
async function collects(): Promise<Chapter[]> {
  const pdf = path.join(ROOT, "data", "raw", "christian", "bcp1928", "Propers.pdf");
  if (!existsSync(pdf)) {
    const res = await fetch(`${JUSTUS}Propers.pdf`);
    if (!res.ok) throw new Error(`Propers.pdf: ${res.status}`);
    await writeFile(pdf, Buffer.from(await res.arrayBuffer()));
  }
  const json = execFileSync("python", ["-I", "-W", "ignore", path.join(ROOT, "scripts", "bcp-propers.py"), pdf], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const ls = JSON.parse(json) as [number, boolean, string][];
  const seasons: Record<string, string> = {
    "ADVENT SEASON": "Advent", "CHRISTMASTIDE.": "Christmastide", "EPIPHANY SEASON.": "Epiphany", "PRE-LENTEN SEASON.": "Pre-Lent",
    "LENTEN SEASON": "Lent", PASSIONTIDE: "Passiontide and Holy Week", "EASTERTIDE.": "Eastertide", "WHITSUNTIDE.": "Whitsuntide",
    "TRINITY SEASON": "Trinity Season", "HOLY DAYS.": "Holy Days",
  };
  const out: { title: string; texts: string[] }[] = [];
  let day: string[] = [];
  let collecting = false;
  let parts: { rubric: boolean; t: string }[] = [];
  let drop = "";
  // a rubric set before a second collect for the same day ("If in any Church the Holy Communion be twice celebrated…")
  let before: string[] = [];
  let pending = "";
  const join = (a: string, b: string) => {
    const m = /(\w+)-$/.exec(a);
    if (!m) return `${a} ${b}`;
    return /^(only|long)$/i.test(m[1]) ? a + b : a.slice(0, -1) + b;
  };
  const flush = () => {
    if (!collecting) return;
    const name = day.join(" ").replace(/\.$/, "");
    const texts = parts.map((p) => mend(p.rubric ? p.t : uncap(p.t)));
    if (texts.length) out.at(-1)!.texts.push(...(pending ? [pending] : []), `${name}.\n${texts[0]}`, ...texts.slice(1));
    pending = "";
    collecting = false;
    parts = [];
  };
  let headingOpen = false;
  for (const [size, italic, t] of ls) {
    const heading = size >= 12.5 && size < 20 && !italic && /[A-Za-z]/.test(t);
    if (heading) {
      flush();
      if (seasons[t]) out.push({ title: seasons[t], texts: [] });
      else {
        // the days after All Saints ("A Saint's Day", weddings, burials…) are their own chapter
        if (/^A Saint’s Day/.test(t)) out.push({ title: "Other Occasions", texts: [] });
        day = headingOpen ? [...day, t] : [t];
        headingOpen = true;
        continue;
      }
      headingOpen = false;
      continue;
    }
    // (Christmas Day's first "The Collect." is the one not set in italics)
    if (size >= 11 && ((italic && /^The Collects?\./.test(t)) || t === "The Collect.")) {
      flush();
      const lead = before.join(" ").replace(/ ¶ /, " ").replace(/^¶ /, "");
      pending = /^If in any Church/.test(lead) ? `¶ ${mend(lead)}` : "";
      before = [];
      collecting = true;
      headingOpen = false;
      continue;
    }
    if (/^(The|For the) (Epistle|Gospel|Lesson)\b/.test(t)) {
      flush();
      headingOpen = false;
      continue;
    }
    // (the Whitsunday rubric's first line is the one set upright)
    before = size < 10 && (italic || t.startsWith("¶")) ? [...before, t] : [];
    if (!collecting) continue;
    if (size >= 20) {
      drop = t;
      continue;
    }
    let line = t;
    if (drop) {
      line = drop === "O" && /^(ALMIGHTY|GOD|LORD|ETERNAL|EVERLASTING|MERCIFUL|MOST)\b/.test(line) ? `O ${line}` : drop + line;
      drop = "";
      parts.push({ rubric: false, t: line });
      continue;
    }
    if (line.startsWith("¶")) parts.push({ rubric: true, t: line });
    else if (parts.length && (parts.at(-1)!.rubric ? italic : true)) parts.at(-1)!.t = join(parts.at(-1)!.t, line);
    else parts.push({ rubric: false, t: line });
  }
  flush();
  return out.filter((c) => c.texts.length).map((c) => ({ title: c.title, verses: numbered(c.texts) }));
}

/** The service's own title page lines, before its first rubric, only repeat the chapter title. */
const fromRubric = (v: string[]) => v.slice(Math.max(0, v.findIndex((t) => t.startsWith("¶"))));

async function bcp() {
  const W = ["book-of-common-prayer", "us-1928"] as const;
  await resetVersion(...W);
  const rubric = /^¶/;
  // one style of apostrophe and of "Note", then the corrections: each is [book/chapter:verse, as transcribed, as printed]
  const fixes = JSON.parse(await readFile(path.join(ROOT, "scripts", "bcp-fixes.json"), "utf8")) as [string, string, string][];
  let applied = 0;
  const proofed = (book: string, chapters: Chapter[]) =>
    chapters.map((c, i) => ({
      ...c,
      verses: c.verses.map((x) => {
        let t = x.t.replace(/'/g, "’").replace(/\bNOTE\b/g, "Note");
        for (const [ref, from, to] of fixes) {
          if (ref !== `${book}/${i + 1}:${x.v}`) continue;
          if (t.split(from).length !== 2) throw new Error(`bcp fix ${ref}: ${from}`);
          t = t.replace(from, () => to);
          applied++;
        }
        return { ...x, t };
      }),
    }));
  await writeBook(...W, "daily-offices", proofed("daily-offices", [
    ...(await service("MP", rubric, [["Daily Morning Prayer", null]])),
    ...(await service("EP", rubric, [["Daily Evening Prayer", null]])),
    ...(await service("Litany", rubric, [["The Litany, or General Supplication", null]])),
    ...(await service("Pray&Thanks", /^PRAYERS\.$/, [["Prayers", null], ["Thanksgivings", /^THANKSGIVINGS\.$/]], (v) => v.filter((t) => !/^(PRAYERS|THANKSGIVINGS)\.$/i.test(t)))),
    ...(await service("Family_Prayer", /^MORNING PRAYER\.$/, [["Forms of Prayer to be Used in Families", null]])),
  ]), 6);
  await writeBook(...W, "collects", proofed("collects", await collects()));
  await writeBook(...W, "communion", proofed("communion", await service("HC", rubric, [["The Order for Holy Communion", null], ["The Exhortations", /^EXHORTATIONS$/]], (v) => v.filter((t) => t !== "Exhortations").flatMap(prefaceRubric))), 2);
  await writeBook(...W, "offices", proofed("offices", [
    ...(await service("Baptism", rubric, [["The Ministration of Holy Baptism", null]])),
    ...(await service("Confirnation", /^FIRST OFFICE\.$/, [["Offices of Instruction", null], ["The Order of Confirmation", /^The Order of Confirmation/]], (v) => (v[0].startsWith("The Order of") ? fromRubric(v) : v))),
    ...(await service("Marriage", rubric, [["Solemnization of Matrimony", null], ["The Thanksgiving of Women (Churching)", /^The Thanksgiving of Women/]], fromRubric)),
    ...(await service("Visitation_Sick", rubric, [["The Visitation of the Sick", null], ["The Communion of the Sick", /^The Communion of the Sick/]], fromRubric)),
    ...(await service("Burial", rubric, [["The Burial of the Dead", null], ["At the Burial of a Child", /^AT THE BURIAL OF A CHILD/]], fromRubric)),
  ]), 9);
  const catechism = await service("Catechism", /^Q ?UESTION|^Question/i, [["A Catechism", null]], byQuestion);
  const art = await bcpBlocks("Articles");
  const bare = art.map((b) => b.replace(/[\x02\x03]/g, "").trim());
  const from = bare.findIndex((b) => /^ARTICLES OF RELIGION\.$/.test(b));
  if (from < 0) throw new Error("bcp articles");
  const articles: string[] = [];
  for (const t of bare.slice(from + 1)) {
    if (/^The 1789 and 1892 Books/.test(t)) continue; // the transcriber's own notes
    if (/^[IVXL]+\. /.test(t)) articles.push(t);
    else if (/[A-Za-z]/.test(t) && articles.length) articles[articles.length - 1] += `\n${uncap(mend(t)).replace(/ (?=11 Of Alms)/, "\n")}`;
  }
  if (articles.length !== 39) throw new Error(`bcp: ${articles.length} articles`);
  await writeBook(...W, "catechism-and-articles", proofed("catechism-and-articles", [...catechism, { title: "Articles of Religion (1801)", verses: articles.map((t, i) => ({ v: String(i + 1), t })) }]), 2);
  if (applied !== fixes.length) throw new Error(`bcp: ${applied} of ${fixes.length} fixes applied`);
}

const ALL: Record<string, () => Promise<void>> = { julian, lawrence, city, calvin, concord, westminster, heidelberg, theologia, teresa, darkNight, bcp };

async function main() {
  const want = process.argv.slice(2);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
