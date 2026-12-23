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
 *              Gutenberg #275, #6744, #273, #1722; the Small Catechism from Wikisource
 *   westminster  Westminster Confession and Shorter Catechism (1646-47), Wikisource
 *   heidelberg Heidelberg Catechism (English, Tiffin, Ohio, 1879), Wikisource
 *   theologia  Theologia Germanica (Susanna Winkworth, 1893 printing), archive.org scan proofed against CCEL's copy
 *   teresa     Teresa of Avila, The Interior Castle (Stanbrook, 3rd ed. 1921), archive.org scan proofed against CCEL's copy
 *   darkNight  John of the Cross, The Dark Night of the Soul (Lewis and Zimmerman, 1916), three archive.org scans
 *              (needs scripts/dark-night-lines.py; bcp needs scripts/bcp-propers.py with PyMuPDF)
 *
 *   bcp        The Book of Common Prayer (Episcopal Church, 1928): services, Collects, Catechism, Articles;
 *              transcription by Charles Wohlers, justus.anglican.org (the Psalter, Epistles and Gospels are left out)
 *
 * Verses are paragraphs, except where the book numbers its own units (Calvin's sections). Footnotes and
 * note marks are left out. → data/texts/<work>/<version>/<book>/<n>.json
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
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
      .replace(/\bLueneberg\b/, "Lueneburg").replace(/\bl(?=\s+know\s+that\s+in\s+me)/, "I").replace(/(name\s+of\s+the\s+|blood\s+of\s+the\s+)lord\b/g, "$1Lord"));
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

// ── Theologia Germanica, tr. Susanna Winkworth: the Golden Treasury edition of 1893, from archive.org's scan ──

const IA = async (id: string) => (await cached("christian/ocr", `${id}.txt`, `https://archive.org/download/${id}/${id}_djvu.txt`)).replace(/\r/g, "");

/** A scan's body → chapters of paragraphs (running heads, signature letters and footnotes taken out). */
function scanChapters(raw: string) {
  const all = raw.split("\n");
  const start = all.findIndex((l) => /^\s*CHAPTER\s+I\s*\.?\s*$/.test(l));
  const end = all.findIndex((l, i) => i > start && /^\s*THE\s+END\b/.test(l));
  const blocks = all
    .slice(start, end < 0 ? all.length : end)
    .join("\n")
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean))
    .filter((b) => b.length);
  const chapters: string[][] = [];
  for (const b of blocks) {
    const one = b.join(" ");
    if (/^CHAPTER ?[IVXL1]+ ?\.?$/.test(one)) chapters.push([]);
    else if (b.length === 1 && (/Theolog\w+ Germani\w+/i.test(one) || one.replace(/[^a-z]/g, "").length < 2)) continue;
    // a footnote: a mark, then a reference ("^ 1 Cor. xiii. 10.")
    else if (one.length < 200 && /^[\^'’*‘¹²³0-9.]+ ?(?:[I1-3]+ )?[A-Z][a-z]+\.? [ivxlIVXL]+\b/.test(one)) continue;
    else chapters.at(-1)?.push(b.join("\n"));
  }
  return chapters;
}

/** Words of a paragraph, line-end hyphens closed. */
function scanWords(p: string, vocab: Map<string, number>) {
  return p
    .replace(/([A-Za-z]+)\s?-\n([a-z]+)/g, (_, a: string, b: string) => (vocab.has(keyOf(a + b)) || !(vocab.has(keyOf(a)) && vocab.has(keyOf(b))) ? a + b : `${a}-${b}`))
    .split(/\s+/)
    .filter((w) => w && !/^[\^*¹²³0-9]+$/.test(w));
}

/**
 * The scan's words settled against a proofread transcription of the same printing. Where both agree the transcription's
 * punctuation and capitals are used; where they differ its words are taken only if the scan's are not words, spell the
 * same letters, or a second scan has them too; otherwise the scan's stand (and are listed). `c` is the transcription position.
 */
function reconcile(words: string[], starts: number[], C: string[], vocab: Map<string, number>, attests: (ws: string[]) => boolean, keepExtra: (mine: string[], around: string[]) => boolean) {
  const known = (w: string) => /^[^A-Za-z0-9]*$/.test(w) || keyOf(w).split(" ").every((k) => vocab.has(k));
  const clean = (w: string) => !/[^A-Za-z0-9.,;:!?'’‘"“”()[\]—-]/.test(w) && !/[a-z][A-Z]/.test(w);
  const doubts: string[] = [];
  let taken = 0;
  const map = alignTokens(words.map(keyOf), C.map(keyOf));
  const out: { w: string; i: number; c: number }[] = [];
  let i = 0;
  let j = 0;
  const anchor = (k: number) => map[k] >= 0 && keyOf(words[k]) === keyOf(C[map[k]]) && keyOf(words[k]) !== "";
  while (i < words.length || j < C.length) {
    let a = i;
    while (a < words.length && !(anchor(a) && map[a] >= j)) a++;
    const b = a < words.length ? map[a] : C.length;
    const mine = words.slice(i, a);
    const theirs = C.slice(j, b);
    const before = out.at(-1)?.w ?? "";
    const after = a < words.length ? words[a] : "";
    // our brackets, which the transcription leaves out
    const bracketed = (t: string, ours: string) => `${ours.startsWith("[") && !t.startsWith("[") ? "[" : ""}${ours.startsWith("‘") && !/^['"“‘[]/.test(t) ? "‘" : ""}${t}${ours.endsWith("]") && !t.endsWith("]") ? "]" : ""}`;
    const list = () => doubts.push(`scan "${mine.join(" ")}" / check "${theirs.join(" ")}" after "${out.slice(-5).map((o) => o.w).join(" ")}"`);
    if (mine.length || theirs.length) {
      // the large first letter of a chapter is what OCR reads worst
      const dropCap = theirs.length > 0 && theirs.length <= 2 && mine.length <= 4 && starts.some((x) => x >= i && x <= a);
      const junk = mine.some((w) => !known(w) || !clean(w));
      const same = mine.map(keyOf).join("") === theirs.map(keyOf).join("");
      if (!theirs.length) {
        if (mine.some((w) => /[A-Za-z]/.test(w)) && keepExtra(mine, [before, ...mine, after])) out.push(...mine.map((w, k) => ({ w, i: i + k, c: j })));
        else if (mine.some((w) => /[A-Za-z]{2}/.test(w))) doubts.push(`left out "${mine.join(" ")}" after "${out.slice(-5).map((o) => o.w).join(" ")}"`);
        if (mine.at(-1)?.endsWith("]") && out.length && !out.at(-1)!.w.includes("]")) out.at(-1)!.w += "]";
      } else if (dropCap || junk || same || theirs.every((t) => /^(\d+\.?|I)$/.test(t)) || mine.includes("CHAPTER") || attests([before, ...theirs, after])) {
        const t = [...theirs];
        if (mine[0]?.startsWith("[") && !t[0].startsWith("[")) t[0] = `[${t[0]}`;
        if (mine.at(-1)?.endsWith("]") && !t[t.length - 1].endsWith("]")) t[t.length - 1] += "]";
        out.push(...t.map((w, k) => ({ w, i, c: j + k })));
        taken++;
      } else {
        list();
        out.push(...mine.map((w, k) => ({ w, i: i + k, c: j })));
      }
    }
    if (a < words.length) out.push({ w: bracketed(C[b], words[a]), i: a, c: b });
    i = a + 1;
    j = b + 1;
  }
  return { out, doubts, taken };
}

/** A second scan's three-word runs, to ask whether it has some words too. */
function witness(raw: string) {
  // (older printings have the long s, which their OCR reads as f)
  const old = (w: string) => keyOf(w).replace(/f/g, "s");
  const seen = new Set<string>();
  const keys = raw.split(/\s+/).map(old).filter(Boolean);
  for (let i = 0; i + 2 < keys.length; i++) seen.add(`${keys[i]} ${keys[i + 1]} ${keys[i + 2]}`);
  return (ws: string[]) => {
    const k = ws.map(old).filter(Boolean);
    return k.length >= 3 && k.every((_, x) => x + 2 >= k.length || seen.has(`${k[x]} ${k[x + 1]} ${k[x + 2]}`));
  };
}

async function theologia() {
  const W = ["theologia-germanica", "winkworth"] as const;
  await resetVersion(...W);
  const vocab = await englishVocab();
  const base = scanChapters(await IA("theologiagermani00winkuoft"));
  if (base.length !== 54) throw new Error(`theologia: ${base.length} chapters in the scan`);
  // two more witnesses: the 1874 printing's scan, and a transcription of the 1893 one, used only to decide doubtful words
  const attests = witness(await IA("theologigermanic00theouoft"));
  const url = "https://ccel.org/ccel/t/theologia/theologia/cache/theologia.txt";
  const check = (await cached("christian", "ccel-theologia.txt", url)).replace(/\r/g, "");
  const from = check.search(/^ *CHAPTER I\s*$/m);
  const checkChapters = check
    .slice(from)
    .split(/^ *CHAPTER [IVXL]+\s*$/m)
    .slice(1)
    .map((c) => c.split(/\n *_{20,}|\bTHE END\b/)[0].replace(/\[\d+\]/g, "").trim());
  // each chapter opens with its summary, set off from the text
  const summaries = checkChapters.map((c) => c.split(/\n\s*\n/)[0].replace(/\s+/g, " ").replace(/\.$/, ""));
  if (checkChapters.length !== 54) throw new Error(`theologia: ${checkChapters.length} chapters in the check text`);
  const doubts: string[] = [];
  let taken = 0;

  const chapters = base.map((ps, n) => {
    const words: string[] = [];
    const starts: number[] = [];
    for (const p of ps) {
      starts.push(words.length);
      words.push(...scanWords(p, vocab));
    }
    const C = checkChapters[n].split(/\s+/).filter(Boolean);
    // words with nothing to stand against are running heads and footnotes, unless the other scan has them too
    // (the last two: a line of chapter 9 which the transcription itself leaves out; all three scans have it)
    const r = reconcile(words, starts, C, vocab, attests, (mine, around) => attests(around) || /^(the virtue of all herbs, and|structure and)$/.test(mine.join(" ")));
    const out = r.out;
    taken += r.taken;
    doubts.push(...r.doubts.map((d) => `${n + 1}: ${d}`));
    const head = summaries[n].split(" ").length;
    const text = out.filter((o) => o.c >= head);
    const paragraphs = starts.map((from, k) => text.filter((o) => o.i >= from && o.i < (starts[k + 1] ?? Infinity)).map((o) => o.w).join(" "));
    const tidied = paragraphs
      .map((t) =>
        t
          .replace(/[\^*¹²³]+/g, "")
          .replace(/ +/g, " ")
          .replace(/ ([.,;:!?])/g, "$1")
          .trim(),
      )
      .filter(Boolean);
    // a paragraph broken by a page turn is joined again
    const joined = tidied.reduce<string[]>((acc, t) => {
      if (acc.length && (!/[.?!"”\]]$/.test(acc.at(-1)!) || /^[a-z]/.test(t))) acc[acc.length - 1] += ` ${t}`;
      else acc.push(t);
      return acc;
    }, []);
    return { title: summaries[n], verses: numbered(joined) };
  });
  console.log(`theologia: ${taken} readings settled, ${doubts.length} left as scanned`);
  await writeFile(path.join(ROOT, "data", "raw", "christian", "theologia-doubts.txt"), doubts.join("\n"));
  await writeBook(...W, "theologia", chapters, 54);
}

// ── Teresa of Ávila, The Interior Castle (Benedictines of Stanbrook, ed. Zimmerman, 3rd ed. 1921), from archive.org's scan ──

const MANSIONS = [2, 1, 2, 3, 4, 11, 4];

/** A summary set in capitals → ordinary sentences. */
const sentences = (t: string) =>
  t
    .toLowerCase()
    .replace(/(^|[.?!] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\b(god|lord|majesty|christ|teresa|mary|martha|blessed sacrament|his majesty)\b/g, (w) => w.replace(/\b[a-z]/g, (c) => c.toUpperCase()));

async function teresa() {
  const W = ["interior-castle", "stanbrook"] as const;
  await resetVersion(...W);
  const vocab = await englishVocab();
  const url = "https://ccel.org/ccel/t/teresa/castle2/cache/castle2.txt";
  const check = (await cached("christian", "ccel-castle2.txt", url)).replace(/\r/g, "");
  const body = check.slice(check.search(/^ *CHAPTER I\.\s*\n\s*\n\s*THIS CHAPTER TREATS OF THE BEAUTY/m));
  const texts = body
    .split(/^ *(?:ONLY CHAPTER|CHAPTER [IVX]+\.?)\s*$/m)
    .slice(1)
    // (the transcription runs section 2 of the second mansions into section 1)
    .map((c) => c.replace("on this subject, numerous as they are. 2. In this", "on this subject, numerous as they are.\n\n2. In this"))
    // the mansion's own heading, and the footnotes (a block of "[n] …" entries) that close a chapter
    .map((c) => c.split(/\n *_{20,}/)[0].split(/\n\s*\n *\[\d+\] +(?=\S)/)[0].replace(/\[\d+\]/g, "").trim());
  if (texts.length !== MANSIONS.reduce((a, b) => a + b)) throw new Error(`interior castle: ${texts.length} chapters in the check text`);

  const chapters = texts.map((t) => {
    const ps = t.split(/\n\s*\n/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
    // summary (in capitals), then the numbered list of points, then the text
    const start = ps.findIndex((x, i) => i > 1 && /^1\. /.test(x));
    if (start < 0) throw new Error(`interior castle: no start in "${t.slice(0, 60)}"`);
    // how many sections the list of points before the text announces
    const listed = Math.max(...ps.slice(1, start).join(" ").match(/\b\d+(?=\. )/g)!.map(Number));
    return { summary: ps[0], listed, words: ps.slice(start).join("\n\n") };
  });
  const C: string[] = [];
  const bounds: number[] = [];
  const paraAt = new Set<number>();
  for (const c of chapters) {
    bounds.push(C.length);
    for (const p of c.words.split("\n\n")) {
      paraAt.add(C.length);
      C.push(...p.split(" "));
    }
  }

  const raw = await IA("interiorcastleor00tere");
  const from = raw.search(/While\s+I\s+was\s+begging\s+our\s+Lord\s+to-day/);
  if (from < 0) throw new Error("interior castle: start of the scan");
  // running heads ("CHAP. I.] FIRST MANSIONS 39", "40 THE INTERIOR CASTLE [chap. i.")
  const scan = raw
    .slice(from - 4)
    .split("\n")
    .filter((l) => !/INTERIOR\s+CASTLE|MANSIONS\s+\S{1,4}\s*$|^\s*CHAP[.,]/.test(l))
    .join("\n")
    // the print's joined "ct" is read as "6l", "(5t", "(fl"… (the transcription has slips there too: "at" for "act")
    .replace(/(?<=[A-Za-z])(?:[(<]5[tl]|6[tl]|\(f[lt])/g, "ct")
    .replace(/\bafl\b/g, "act")
    .replace(/\btew(?=\s+days)/, "few")
    .replace(/\brespell\b/, "respect")
    // opening quotation marks, often read as "*" and often lost in the transcription
    .replace(/(?<=\s)[*'`‘] *(?=[A-Za-z])/g, "‘");
  const words = scanWords(scan, vocab);
  // the 1912 printing (second edition) as the other witness
  const attests = witness(await IA("TheInteriorCastleOrTheMansions"));
  const r = reconcile(words, [], C, vocab, attests, () => false);
  console.log(`interior castle: ${r.taken} readings settled, ${r.doubts.filter((d) => d.startsWith("scan")).length} left as scanned`);
  await writeFile(path.join(ROOT, "data", "raw", "christian", "interior-castle-doubts.txt"), r.doubts.join("\n"));

  let n = 0;
  for (const [m, count] of MANSIONS.entries()) {
    const book: Chapter[] = [];
    for (let k = 0; k < count; k++, n++) {
      const to = bounds[n + 1] ?? C.length;
      // the print numbers its sections: each is a verse; quotations and continuations stay with theirs
      // (the transcription sometimes runs one into the paragraph before, or drops the stop after the number)
      const starts: number[] = [];
      const numbers: number[] = [];
      for (let at = bounds[n]; at < to; at++) {
        const x = /^\[?(\d{1,2})(\.?)$/.exec(C[at]);
        if (!x) continue;
        const next = (numbers.at(-1) ?? 0) + 1;
        const opens = paraAt.has(at);
        const after = x[2] === "." && /[.!?'"”’]$/.test(C[at - 1] ?? "");
        if ((Number(x[1]) === next && (opens || after)) || (Number(x[1]) === next + 1 && opens && x[2] === ".")) {
          starts.push(at);
          numbers.push(Number(x[1]));
        }
      }
      const opening = (t: string) => t.replace(/^(\[?)([A-Z])([A-Z]+)\b/, (_, a: string, b: string, c: string) => a + b + c.toLowerCase());
      const verses = starts.map((at, v) => {
        let text = "";
        let last = at;
        for (const o of r.out) {
          if (o.c <= at || o.c >= (starts[v + 1] ?? to)) continue;
          text += `${text ? (paraAt.has(o.c) && o.c !== last ? "\n" : " ") : ""}${o.w}`;
          last = o.c;
        }
        return text;
      });
      if (numbers.at(-1) !== chapters[n].listed || numbers.length !== chapters[n].listed) console.log(`  (mansions ${m + 1}, chapter ${k + 1}: ${verses.length} sections ending at ${numbers.at(-1)}, its list names ${chapters[n].listed})`);
      book.push({ title: count === 1 ? "Only Chapter" : `Chapter ${k + 1}`, note: sentences(chapters[n].summary), verses: verses.map((t, v) => ({ v: String(numbers[v]), t: (v ? t : opening(t)).replace(/--/g, "—").replace(/‘(?=[^']*(?:‘|$))/g, "").replace(/‘/g, "'") })) });
    }
    await writeBook(...W, `mansions-${m + 1}`, book, count);
  }
}

// ── John of the Cross, The Dark Night of the Soul (tr. David Lewis, ed. Zimmerman; Thomas Baker 1916), from scans ──

type ScanLine = [page: number, indent: number, height: number, text: string];

/**
 * One scan's words settled against two other scans of the same book: ours stand if either agrees; if the two others
 * agree against ours, or ours is not a word and theirs is, theirs is taken. Returns the new word for each of `words`.
 */
function vote(words: string[], others: string[][], vocab: Map<string, number>) {
  const known = (w: string) => keyOf(w) !== "" && keyOf(w).split(" ").every((k) => vocab.has(k)) && !/[^A-Za-z0-9.,;:!?'’‘"“”()[\]—-]/.test(w);
  const maps = others.map((o) => alignTokens(words.map(keyOf), o.map(keyOf)));
  let changed = 0;
  const out = words.map((w, i) => {
    const [a, b] = maps.map((m, k) => (m[i] >= 0 ? others[k][m[i]] : ""));
    if (a && a === b && a !== w && (keyOf(a) !== "" || /^\d{1,2}\.$/.test(a))) {
      changed++;
      return a;
    }
    if ((a && keyOf(a) === keyOf(w)) || (b && keyOf(b) === keyOf(w))) return w;
    if (a && b && keyOf(a) === keyOf(b) && known(a)) {
      changed++;
      return a;
    }
    if (!known(w)) {
      const t = [a, b].find((x) => x && known(x));
      if (t) {
        changed++;
        return t;
      }
    }
    return w;
  });
  return { out, changed };
}

async function darkNight() {
  const W = ["dark-night-of-the-soul", "lewis-zimmerman"] as const;
  await resetVersion(...W);
  const vocab = await englishVocab();
  await IA("darknightofsoulc00john"); // (kept beside the page layout for reference)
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
    ["llu- I'onii, iiuDibcr,", "the form, number,"], ["thcni to", "them to"], ["which sccni to", "which seem to"], ["wlii'ii they (", "when they"], ["all their iniht.", "all their might,"],
    ["parts furni but", "parts form but"], ["material hrcs", "material fires"], ["He liatli", "He hath"], ["aff'ections", "affections"], ["impossibihty", "impossibility"], 
    ["pre pre-eminent \\va37.", "pre-eminent way."], ["lia\\'e no share", "have no share"], [" 140 the DARK night [book ii.", ""], ["1 § II. Ch. ix. 8.", ""],
    ["1 Wisd. xviii. 14. Cant. üi. 4. cant. iii. i.", ""], ["voice of God 1 with", "voice of God with"], ["thinking DD that", "thinking that"],
    ["the SOUL. and the soul", "the soul, and the soul"], ["prayer.'<", "prayer.'"], ["it is contemplation-produces", "it is contemplation—produces"], ["they natually", "they naturally"], ["theyfind", "they find"],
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
  const scan = async (id: string) => (await IA(id)).replace(/(\w)-\s*\n\s*(?=[a-z])/g, "$1").split(/\s+/).filter(Boolean);
  const flat = perLine.flat();
  const voted = vote(flat, [await scan("darknightofsoul01john"), await scan("bwb_Y0-BYN-878")], vocab);
  console.log(`dark night: ${voted.changed} readings settled by the other scans`);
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
  await writeBook(...W, "dark-night-stanzas", [
    { title: "The Stanzas", note: clean(paragraphs(L.slice(argument + 1, stanzas)).join(" ")), verses: numbered(poem) },
    { title: "Explanation of the Stanzas", verses: numbered(opening) },
  ], 2);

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
  await writeBook(...W, "dark-night-1", chapters.slice(0, 14), 14);
  await writeBook(...W, "dark-night-2", chapters.slice(14), 25);
}

// ── The Book of Common Prayer (1928, Episcopal Church) ──

const JUSTUS = "https://justus.anglican.org/resources/bcp/1928/";

const GREEK: Record<string, string> = { alpha: "α", eta: "η", kappa: "κ", mu: "μ", nu: "ν", omicron: "ο", phi: "φ", rho: "ρ", sigma: "σ", sigmaf: "ς" };

/** One of the transcription's pages → its blocks; \x02 … \x03 mark italics (the rubrics, responses and headings). */
async function bcpBlocks(name: string) {
  let h = await cached("christian/bcp1928", `${name}.htm`, `${JUSTUS}${encodeURIComponent(name)}.htm`);
  h = h
    // a label set in its own table cell beside the answering line ("Answer." belongs to the second line, not the first)
    .replace(/<em>Answer\.&nbsp;<\/em>((?:(?!<br)[\s\S])*?<td>(?:(?!<br)[\s\S])*?)<br>/g, "$1<br><em>Answer.</em> ")
    .replace(/<!--[\s\S]*?-->/g, "")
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
    .replace(/^((?:¶ |\[)?)(O) (ALMIGHTY|GOD|LORD|ETERNAL|EVERLASTING|MERCIFUL|MOST|SAVIOUR|GRACIOUS|HEAVENLY|BLESSED|SOVEREIGN|HOLY)\b/, (_, a, o, w: string) => `${a}${o} ${cap(w)}`)
    .replace(/^([IA]) ([A-Z]{2,})\b/, (_, a, w: string) => `${a} ${w.toLowerCase()}`)
    .replace(/^((?:¶ |\[)?)([A-Z][A-Z’'-]+)\b/, (_, a, w: string) => a + cap(w));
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
    out.push([...held, t].join("\n"));
    held = [];
  }
  if (held.length) out.push(held.join("\n"));
  return out;
}

/** Catechism: one verse per question with its answer. */
function byQuestion(texts: string[]) {
  const out: string[] = [];
  for (const t of texts.flatMap((x) => x.split(/\n(?=(?:Question|Catechist)\b)/))) {
    if (/^(Question|Catechist)\b/i.test(t) || !out.length) out.push(t);
    else out[out.length - 1] += `\n${t}`;
  }
  return out;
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
  const join = (a: string, b: string) => {
    const m = /(\w+)-$/.exec(a);
    if (!m) return `${a} ${b}`;
    return /^(only|long)$/i.test(m[1]) ? a + b : a.slice(0, -1) + b;
  };
  const flush = () => {
    if (!collecting) return;
    const name = day.join(" ").replace(/\.$/, "");
    const texts = parts.map((p) => mend(p.rubric ? p.t : uncap(p.t)));
    if (texts.length) out.at(-1)!.texts.push(`${name}.\n${texts[0]}`, ...texts.slice(1));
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
    if (italic && size >= 11 && /^The Collects?\./.test(t)) {
      flush();
      collecting = true;
      headingOpen = false;
      continue;
    }
    if (/^(The|For the) (Epistle|Gospel|Lesson)\b/.test(t)) {
      flush();
      headingOpen = false;
      continue;
    }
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
  await writeBook(...W, "daily-offices", [
    ...(await service("MP", rubric, [["Daily Morning Prayer", null]])),
    ...(await service("EP", rubric, [["Daily Evening Prayer", null]])),
    ...(await service("Litany", rubric, [["The Litany, or General Supplication", null]])),
    ...(await service("Pray&Thanks", /^PRAYERS\.$/, [["Prayers", null], ["Thanksgivings", /^THANKSGIVINGS\.$/]], (v) => v.filter((t) => !/^(PRAYERS|THANKSGIVINGS)\.$/i.test(t)))),
    ...(await service("Family_Prayer", /^MORNING PRAYER\.$/, [["Forms of Prayer to be Used in Families", null]])),
  ], 6);
  await writeBook(...W, "collects", await collects());
  await writeBook(...W, "communion", await service("HC", rubric, [["The Order for Holy Communion", null], ["The Exhortations", /^EXHORTATIONS$/]], (v) => v.filter((t) => t !== "Exhortations")), 2);
  await writeBook(...W, "offices", [
    ...(await service("Baptism", rubric, [["The Ministration of Holy Baptism", null]])),
    ...(await service("Confirnation", /^FIRST OFFICE\.$/, [["Offices of Instruction", null], ["The Order of Confirmation", /^The Order of Confirmation/]], (v) => (v[0].startsWith("The Order of") ? fromRubric(v) : v))),
    ...(await service("Marriage", rubric, [["Solemnization of Matrimony", null], ["The Thanksgiving of Women (Churching)", /^The Thanksgiving of Women/]], fromRubric)),
    ...(await service("Visitation_Sick", rubric, [["The Visitation of the Sick", null], ["The Communion of the Sick", /^The Communion of the Sick/]], fromRubric)),
    ...(await service("Burial", rubric, [["The Burial of the Dead", null], ["At the Burial of a Child", /^AT THE BURIAL OF A CHILD/]], fromRubric)),
  ], 9);
  const catechism = await service("Catechism", /^Q ?UESTION|^Question/i, [["A Catechism", null]], byQuestion);
  const art = await bcpBlocks("Articles");
  const bare = art.map((b) => b.replace(/[\x02\x03]/g, "").trim());
  const from = bare.findIndex((b) => /^ARTICLES OF RELIGION\.$/.test(b));
  if (from < 0) throw new Error("bcp articles");
  const articles: string[] = [];
  for (const t of bare.slice(from + 1)) {
    if (/^The 1789 and 1892 Books/.test(t)) continue; // the transcriber's own notes
    if (/^[IVXL]+\. /.test(t)) articles.push(t);
    else if (/[A-Za-z]/.test(t) && articles.length) articles[articles.length - 1] += `\n${uncap(mend(t))}`;
  }
  if (articles.length !== 39) throw new Error(`bcp: ${articles.length} articles`);
  await writeBook(...W, "catechism-and-articles", [...catechism, { title: "Articles of Religion (1801)", verses: articles.map((t, i) => ({ v: String(i + 1), t })) }], 2);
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
