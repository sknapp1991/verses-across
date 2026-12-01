/**
 * Batch A13 (docs/texts-to-add.md, downloads approved by Skylar, Dec 1 2026): four small public-domain books whose only
 * copy we have is the Internet Archive's OCR text (`_djvu.txt`):
 *
 *   Liezi                 Lionel Giles, Taoist Teachings from the Book of Lieh Tzŭ (Wisdom of the East, 1912)
 *                         archive.org taoistteachingsf00liezrich
 *   Alchemy of Happiness  al-Ghazali, tr. Claud Field from the Hindustani (Wisdom of the East, 1910)
 *                         archive.org alchemyofhappine00algh
 *   Bird-Parliament       Attar, Mantiq al-Tayr, Edward FitzGerald's abridged verse rendering (Letters and Literary
 *                         Remains, 1889; the scan is of the Sacred Text Archive's 2007 edition)
 *                         archive.org BirdParliamentEnglishFareeduddinAttaarFitzgerald
 *   Orphic Hymns          Thomas Taylor, The Hymns of Orpheus (1792; the scan is an Indian Digital Library copy)
 *                         archive.org dli.ministry.28841
 *
 * The downloads are kept in data/raw/<name>/ (git-ignored) and are only read as text here:
 *   data/raw/liezi/taoistteachingsf00liezrich_djvu.txt
 *   data/raw/alchemy-happiness/alchemyofhappine00algh_djvu.txt
 *   data/raw/bird-parliament/bird-parliament_djvu.txt
 *   data/raw/orphic-hymns/orphic-hymns_djvu.txt
 *
 *   npx tsx scripts/import-ia-batch-a.ts [liezi|alchemy|bird|orphic]   (no argument: all four)
 *
 * Left out: title pages, prefaces, introductions, the editors' and translators' notes (Giles's notes and the old
 * commentator's glosses, which the 1912 book prints between the paragraphs in smaller type), footnotes and their
 * markers, page numbers, running titles, line numbers and library stamps. Line-break hyphens are joined again.
 * scripts/check-ia-batch-a.ts measures what is left of the OCR errors.
 *
 * HELD (Dec 1 2026): the Orphic Hymns. The scan is of the 1792 printing (long s read as "f", drop capitals and
 * left margins lost, notes interleaved on every page): about 9% of its words stay unreadable after the long-s pass and
 * only ~80 of the 87 hymn headings are found, so the chapter numbers are not yet Taylor's. It is written to
 * data/texts/orphic-hymns/ but kept out of data/catalog.json; a clean copy (sacred-texts.com/cla/hoo/, the 1896
 * reprint) is the way to publish it.
 *
 * Liezi: Giles gives seven of the eight books; his Book VII ("Causality") is Book VIII of the Liezi (Shuo Fu), and
 * Book VII (Yang Zhu) is left out by him. Chapters here follow Giles's numbering.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw");

// ───────────────────────────────────────────── shared OCR helpers ─────────────────────────────────────────────

let vocab: Set<string> | undefined;
/** Modern English (data/words/freq-en.json) plus the KJV's words: the vocabulary for joining hyphens and long s. */
async function loadVocab(): Promise<Set<string>> {
  if (vocab) return vocab;
  const v = new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  const kjv = path.join(ROOT, "data", "texts", "bible", "kjv");
  for (const book of await readdir(kjv)) {
    if (book.endsWith(".json")) continue;
    for (const f of await readdir(path.join(kjv, book))) {
      const c = JSON.parse(await readFile(path.join(kjv, book, f), "utf8"));
      for (const x of c.verses as { t: string }[]) for (const m of x.t.matchAll(/[A-Za-z]+/g)) v.add(m[0].toLowerCase());
    }
  }
  vocab = v;
  return v;
}

const norm = (l: string) => l.replace(/\s+/g, " ").trim();

/** Join two lines of a paragraph, resolving a line-break hyphen ("-" or the OCR's "¬"). */
function joinLine(a: string, b: string, v: Set<string>): string {
  const m = /([A-Za-z]+)[-¬]\s*$/.exec(a);
  if (!m) return `${a} ${b}`;
  const n = /^([A-Za-z]+)/.exec(b);
  if (!n) return `${a.replace(/[-¬]\s*$/, "-")}${b}`;
  const joined = (m[1] + n[1]).toLowerCase();
  const soft = a.endsWith("¬") || v.has(joined) || !(v.has(m[1].toLowerCase()) && v.has(n[1].toLowerCase()));
  return soft ? `${a.replace(/[-¬]\s*$/, "")}${b}` : `${a.replace(/[-¬]\s*$/, "-")}${b}`;
}

/** Spacing the OCR puts around punctuation and quotation marks. */
function tidyPunct(t: string): string {
  let s = t
    .replace(/\s+([,.;:!?)\]])/g, "$1")
    .replace(/([([])\s+/g, "$1")
    .replace(/“\s+/g, "“")
    .replace(/\s+”/g, "”")
    .replace(/‘\s+(?=[A-Z])/g, "‘")
    .replace(/\s+’(?=\s|$|[,.;:!?—])/g, "’")
    .replace(/\s*—\s*/g, "—")
    .replace(/,(?=[A-Za-z])/g, ", ");
  // Straight double quotes: by context where it is clear ('said: "Do', 'not," was'), else alternating.
  let open = true;
  s = s.replace(/\s*"\s*/g, (m: string, at: number, all: string) => {
    const before = all.slice(0, at).trimEnd().slice(-1);
    const after = all.slice(at + m.length, at + m.length + 1);
    let isOpen = open;
    if (!before) isOpen = true;
    else if (!after || /[a-z,.;:!?)—]/.test(after)) isOpen = false;
    else if (/[:(—]/.test(before)) isOpen = true;
    open = !isOpen;
    return isOpen ? ' "' : '" ';
  });
  s = s.replace(/" ([,.;:!?—])/g, '"$1').replace(/—"\s/g, '—"').trim();
  // Straight single quotes standing alone: opening before a capital after a colon or dash, otherwise closing.
  s = s.replace(/(\S)\s+'\s+(?=\S)/g, (m, p: string, at: number) => (/[:—,]/.test(p) && /[A-Z]/.test(s[at + m.length] ?? "") ? `${p} '` : `${p}' `));
  return s.replace(/\s{2,}/g, " ").trim();
}

/** A page's running title or number: "18 COSMOGONY", "THE ABSOLUTE 19", "2 17", "( 112 )". */
const isPageMark = (l: string) =>
  /^\d{1,3}(\s+\d{1,3})?$/.test(l) ||
  // "LIEH TZtJ IN POVERTY 109": mostly capitals, with a page number
  (/^(\d{1,3}\s+)?[A-Za-z'’ ,.;:-]{4,}?(\s+\d{1,3})?$/.test(l) && /\d$|^\d/.test(l) && (l.match(/[A-Z]/g) ?? []).length >= 0.7 * (l.match(/[A-Za-z]/g) ?? []).length) ||
  /^\d{1,3}\s+[A-Z][A-Z'’ ,.;:-]+$/.test(l) ||
  /^[A-Z][A-Z'’ ,.;:-]+\s+\d{1,3}$/.test(l) ||
  /^[({\[]\s*\S{1,6}\s*[)}\]]\s*\}?$/.test(l);

type Block = { lines: string[]; pageBefore: boolean; gap: number };

/** Lines → blocks separated by blank lines; page marks dropped, remembered as `pageBefore` on the next block. */
function blocks(lines: string[], drop: (l: string) => boolean = () => false): Block[] {
  const out: Block[] = [];
  let cur: string[] = [];
  let page = false;
  let gap = 0;
  const flush = () => {
    if (cur.length) out.push({ lines: cur, pageBefore: page, gap });
    if (cur.length) {
      page = false;
      gap = 0;
    }
    cur = [];
  };
  for (const raw of lines) {
    const l = norm(raw);
    if (!l) {
      flush();
      gap++;
      continue;
    }
    if (isPageMark(l) || drop(l)) {
      flush();
      page = true;
      continue;
    }
    cur.push(l);
  }
  flush();
  return out;
}

const ends = (t: string) => /[.!?:;]["'”’)]*$|[”"]$|—$/.test(t);

// ─────────────────────────────────────────────────── Liezi ───────────────────────────────────────────────────

/** Giles prints "Tzŭ"; the OCR reads the ŭ as "u", "ii" or "ü". */
const tzu = (s: string) =>
  s
    .replace(/\bTz(?:ii|ü|u|ŭ|n|xi|tJ|ti)\b/g, "Tzŭ")
    .replace(/\bTz(?:ii|ü|u|xi)(?=-)/g, "Tzŭ")
    // Other Wade-Giles names with ü, read as "ii": Nü Kua, Lü Shang, Yüan, Hua-hsü, Chü.
    .replace(/\b[A-Za-z']*ii[a-z]*\b/g, (w) => (vocab?.has(w.toLowerCase()) ? w : w.replace("ii", "ü")));

const LIEZI_FIX: [RegExp | string, string][] = [
  [/\bpity us 1 "/g, 'pity us!"'],
  [/(?<=[a-z]) 1 (?=["”])/g, "! "],
  [/(?<=[a-z]) 1$/g, "!"],
  [/\bexist !/g, "exist?"],
  [/\b0 (?=[A-Za-z])/g, "O "],
  [/\btjiere\b/g, "there"],
  ["f ertilising", "fertilising"],
  [/"lam told/g, '"I am told'],
  ["tpets", "pets"],
  [/\blo I(?= they)/g, "lo!"],
  [/\blo !/g, "lo!"],
  [/\bB\.o\./g, "B.C."],
  [/\bb\.o\./g, "B.C."],
  ["plaee", "place"],
  [/\bpity us 1"/g, 'pity us!"'],
  [/\s*\* \* \*\s*/g, " "], // Giles's section dividers, left at a paragraph's edge
  [`pursued T'ang," have`, `pursued T'ang, "have`],
  // Review, Dec 1
  [/\s*#\s*\*\s*#\s*/g, " "],
  [/(^|\s)\*\s+(?=[A-Z])/g, "$1"],
  ["self -evolved", "self-evolved"],
  ["called * Night-tempered,'", "called 'Night-tempered,'"],
  ["beauty-become", "beauty become"],
  [`said his Master," and then you will know. "Lieh turned`, `said his Master, "and then you will know." Lieh turned`],
  [`said Kuan Yin Tzŭ. No, I do not," was`, `said Kuan Yin Tzŭ. "No, I do not," was`],
];

/** Openings of Giles's short notes (one or two lines) that the line-width test can't tell from the text. */
const LIEZI_NOTES = [
  '"  The  region', '" The region', "This Chinese", "At the north-western corner", "Roughly, the modern province", "A famous physician",
  "A noted sophist", "Chih (knowledge) and ning", "The ordinary garb", 'Or "effort', "A famous judge of horses",
  '" The plaee where', '"  The  plaee', '" The place where', "Shao Hao, Chuan Hsu, Yao, Shun", "Of Causality.",
  // A gloss in the middle of the magician's speech (Book III), in the notes' measure.
  "Looked  at  from  the  standpoint  of  the  Absolute,  both", "Looked at from the standpoint of the Absolute, both",
];

async function liezi() {
  const v = await loadVocab();
  const raw = (await readFile(path.join(RAW, "liezi", "taoistteachingsf00liezrich_djvu.txt"), "utf8")).replace(/\r/g, "").split("\n");
  const start = raw.findIndex((l) => /^BOOK\s+I\s*$/.test(l.trim()));
  const end = raw.findIndex((l, i) => i > start && /^PRINTED\s+BY/.test(l.trim()));
  if (start < 0 || end < 0) throw new Error("Liezi: body not found");
  const body = raw.slice(start, end);

  const chapters: { title: string; paras: string[] }[] = [];
  let expectTitle = false;
  let main: string[] = []; // the current chapter's paragraphs
  let lastMainBlock = -1;
  const bs = blocks(body);
  const notes: string[] = [];
  let prevNote: boolean | undefined;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    const first = b.lines[0];
    const book = /^BOOK\s+([IVX]+)$/.exec(first);
    if (book) {
      main = [];
      chapters.push({ title: "", paras: main });
      expectTitle = true;
      if (b.lines.length > 1) throw new Error(`Liezi: heading block ${first}`);
      continue;
    }
    if (expectTitle) {
      chapters[chapters.length - 1].title = b.lines.join(" ");
      expectTitle = false;
      continue;
    }
    // Notes are set in smaller type: longer lines (main ~40-51 characters, notes ~52-64).
    const widths = b.lines.slice(0, -1).map((l) => l.length);
    const avg = widths.length ? widths.reduce((a, c) => a + c, 0) / widths.length : b.lines[0].length;
    let isNote = widths.length ? avg > 51.5 : b.lines[0].length > 52;
    const whole = b.lines.join(" ");
    // A short note that happens to fit the main text's measure: a reference, a date, or one of these openings.
    if (b.lines.length <= 3 && (/\bv?See\b|\bp\. ?\d|\bB\. ?[Cc]\.|\b[Bb]\.o\./.test(whole) || LIEZI_NOTES.some((x) => whole.startsWith(x)))) isNote = true;
    // A block starting in lower case continues whatever came before it (main text or note).
    if (/^[a-z]/.test(first) && prevNote !== undefined) isNote = prevNote;
    prevNote = isNote;
    if (isNote) {
      notes.push(whole);
      continue;
    }
    let text = b.lines.reduce((a, l) => (a ? joinLine(a, l, v) : l), "");
    const prev = main[main.length - 1];
    // A paragraph cut by a page break or by a note: join it again when the sentence is unfinished.
    if (prev !== undefined && (!ends(prev) || /^[a-z]/.test(text)) && lastMainBlock >= 0) {
      main[main.length - 1] = joinLine(prev, text, v);
    } else main.push(text);
    lastMainBlock = i;
    text = "";
  }
  if (chapters.length !== 8) console.warn(`Liezi: ${chapters.length} books`);
  await resetVersion("liezi", "giles-liezi");
  let n = 0;
  for (const [ci, c] of chapters.entries()) {
    const verses: Verse[] = c.paras.map((p, i) => {
      let t = tzu(tidyPunct(p));
      for (const [a, b] of LIEZI_FIX) t = t.replace(a, b);
      return { v: String(i + 1), t: t.trim() };
    });
    n += verses.length;
    await writeChapter("liezi", "giles-liezi", "liezi", ci + 1, verses, undefined, titleCase(c.title));
  }
  console.log(`liezi/giles-liezi: ${chapters.length} books, ${n} paragraphs (${notes.length} note paragraphs left out)`);
}

const SMALL = new Set(["of", "the", "and", "in", "to", "a", "an", "as", "on", "or", "from", "for", "with", "at", "by"]);
function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.replace(/(^|[-'’(])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())))
    .join(" ")
    .replace(/'S\b/g, "'s")
    .replace(/T'Ang/g, "T'ang");
}

// ─────────────────────────────────────────────── Alchemy of Happiness ───────────────────────────────────────────────

const AOH_FIX: [RegExp | string, string][] = [
  [/\b0(?=\s+[A-Za-z])/g, "O"],
  ["THE 3\\N0WLEDGE", "THE KNOWLEDGE"],
  ["if you say, 4 1 do not love Him,’", "if you say, ‘I do not love Him,’"],
  ["accordi ig", "according"],
  ["thou attaches t some", "thou attackest some"],
  ["repre- 1 A1 Arsh. 2 A1 Kursi. 3 A1 Lauh A1 Mahfuz. senting", "representing"],
  ["repre-1 A1 Arsh. A1 Kursi. A1 Lauh A1 Mahfuz. senting", "representing"],
  ["^ddiese", "These"],
  ["(2)~WhIIe others’ wills only affecUThelr^own", "(2) While others’ wills only affect their own"],
  ["penalty,77", "penalty,”"],
  ["servants5", "servant’s"],
  [/\bliis\b/g, "his"],
  [/\boj it\b/g, "of it"],
  ["Isymbolised", "symbolised"],
  [/\bth e\b/g, "the"],
  [/\bsa me\b/g, "same"],
  [/\bct (?=Sicknesses)/g, "“"],
  ["senseconcepts", "sense-concepts"],
  [/\bwdiich\b/g, "which"],
  [/\bwdsdom\b/g, "wisdom"],
  [/\btrulv\b/g, "truly"],
  [/\bvrorld\b/g, "world"],
  [/\bwTorld\b/g, "world"],
  [/\bwrondered\b/g, "wondered"],
  [/ [|^~](?=\S)/g, " "],
  [/[\^~]/g, ""],
  [/ >\./g, "."],
  [/(?<=[a-z,.;:!?”’])[1-9](?=\s|$)/g, ""],
  ["whv ", "why "],
  [/\bthemselves ,/g, "themselves,"],
  // Review, Dec 1: footnotes printed inside paragraphs (1:intro, 5:3-4, 6:13-14), quotation marks read as digits,
  // and stray marks.
  [/\s*\b1 This is the fixed number of the prophets according to Muhammadan tradition\./, ""],
  [/^2 Subsequently the first caliph\.\s*/, ""],
  [/^9 The Muhammadan rosary consists of ninety-nine beads, each representing a name of God\.\s*/, ""],
  [/(?<=servant\.”)\s*5\S?\s*/, " "],
  [/(?<=^|[\s(—])(?:4 4|44|14)\s+(?=[A-Za-z])/g, "“"],
  [/(?<=[?.!,])\s+(?:55|75)\s+(?=[A-Z])/g, "” "],
  [/\s[*|]\s/g, " "],
  [/\bi'and\b/g, "and"],
  [/\btheir i reality\b/g, "their reality"],
  [/\b(charm|mid)- (writer|winter)\b/g, "$1-$2"],
  [/\bwar m\b/g, "warm"],
  [/\bthon\b/g, "thou"],
  [/repre-\s?1? ?A1 Arsh\.(?: 2)? A1 Kursi\.(?: 3)? A1 Lauh A1 Mahfuz\.\s*senting/, "representing"],
  [/\bW'orld\b/g, "World"],
  ["Allausterities", "All austerities"],
  [/\bhowTever\b/g, "however"],
  [/\b(?:wdth|vrith)\b/g, "with"],
  [/\bwffiich\b/g, "which"],
  ["“alchemy of happiness 55 he", "“alchemy of happiness” he"],
  [/4 1 will reveal,’ he answered, what/, "‘I will reveal,’ he answered, ‘what"],
  // 8:16-17 and 7:26, 6:9: quotations inside quotations, whose opening marks the scan lost or read as “ / digits.
  ["Bayazid. Bistami", "Bayazid Bistami"],
  ["stood up and said, O Lord!", "stood up and said, ‘O Lord!"],
  ["said, Are you there, Yahya?’", "said, ‘Are you there, Yahya?’"],
  ["I replied, Yes.’", "I replied, ‘Yes.’"],
  ["He asked, Since when?’", "He asked, ‘Since when?’"],
  ["I answered, For a long time.’", "I answered, ‘For a long time.’"],
  ["He said, “Ask of me whatsoever thing thou desirest.” I answered, “Lord! I wish for nothing beside Thee.”", "He said, ‘Ask of me whatsoever thing thou desirest.’ I answered, ‘Lord! I wish for nothing beside Thee.’"],
  [/^“Verily,” He said, “thou art My servant\.””/, "“‘Verily,’ He said, ‘thou art My servant.’”"],
  ["reply, Because they abused their husbands and were ungrateful to them.’ 55", "reply, ‘Because they abused their husbands and were ungrateful to them.’”"],
  ["Pointing to the archers, T asked", "Pointing to the archers, I asked"],
  ["“That one,’ was his reply", "“That one,” was his reply"],
];

async function alchemy() {
  const v = await loadVocab();
  const raw = (await readFile(path.join(RAW, "alchemy-happiness", "alchemyofhappine00algh_djvu.txt"), "utf8")).replace(/\r/g, "").split("\n");
  // The text starts at al-Ghazali's own Introduction (after Field's Preface) and ends before the printer's line.
  const start = raw.findIndex((l, i) => /^INTRODUCTION\s*$/.test(l.trim()) && /HAPPINESS/.test(raw.slice(Math.max(0, i - 6), i).join(" ")));
  const end = raw.findIndex((l) => /^Printed\s+by\s+Ha/.test(l.trim()));
  if (start < 0 || end < 0) throw new Error("Alchemy: body not found");
  const body = raw.slice(start + 1, end);

  // Running titles are lines in capitals; a chapter's own title follows its "CHAPTER" line.
  const isCaps = (l: string) => /[A-Z]{3}/.test(l) && !/[a-z]/.test(l) && l.length < 60;
  const isJunk = (l: string) => (l.match(/[A-Za-z]/g) ?? []).length < 2 && !/^[1-9][.)]?$/.test(l);
  const bs = blocks(body, (l) => isJunk(l));
  type Chap = { title: string[]; paras: string[] };
  const intro: string[] = [];
  const chapters: Chap[] = [];
  let cur: string[] = intro;
  let titleMode = false;
  let dropped = 0;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    // A chapter heading, then its title in capitals.
    if (/^CHAPTER\s+[IVXL ]+$/.test(b.lines[0])) {
      chapters.push({ title: [], paras: [] });
      cur = chapters[chapters.length - 1].paras;
      titleMode = true;
      continue;
    }
    if (b.lines.every(isCaps)) {
      if (titleMode) chapters[chapters.length - 1].title.push(...b.lines);
      else dropped++; // a running title
      continue;
    }
    titleMode = false;
    // Footnotes: "1 Traditional saying of Muhammad." at the foot of the page (before the page break).
    const nextPage = i + 1 >= bs.length || bs[i + 1].pageBefore;
    const nextNote = i + 1 < bs.length && /^[1-9*†]\s+[A-Z“"‘]/.test(bs[i + 1].lines[0]) && (i + 2 >= bs.length || bs[i + 2].pageBefore);
    if (/^[1-9*†]\s+[A-Z“"‘]/.test(b.lines[0]) && (nextPage || nextNote)) {
      dropped++;
      continue;
    }
    const text = b.lines.reduce((a, l) => (a ? joinLine(a, l, v) : l), "");
    const prev = cur[cur.length - 1];
    if (prev !== undefined && (b.pageBefore || /^[a-z]/.test(text)) && (!ends(prev) || /^[a-z]/.test(text))) cur[cur.length - 1] = joinLine(prev, text, v);
    else cur.push(text);
  }
  const clean = (p: string) => {
    let t = p;
    for (const [a, b] of AOH_FIX) t = t.replace(a, b);
    // Footnote markers: a lone digit after a word or a closing quotation mark.
    t = t.replace(/(?<=[A-Za-z.,;:!?”’"])\s+[1-9](?=\s+[A-Za-z“‘"(])/g, "");
    t = tidyPunct(t);
    // Again after the quotation marks are settled (the fixes for quotes are written with curly marks).
    for (const [a, b] of AOH_FIX) t = t.replace(a, b);
    return t;
  };
  await resetVersion("alchemy-happiness", "field-aoh");
  let n = 0;
  for (const [ci, c] of chapters.entries()) {
    // Footnotes that stand mid-page ("1 Koran, chap. 91."); Field's sub-headings ("The Vision of God") label the
    // paragraph they open, as in the Bustan.
    const verses: Verse[] = [];
    let label: string | undefined;
    for (const p of c.paras) {
      const t = clean(p);
      if (/^[1-9*†] [A-Z]/.test(p) && p.length < 200) {
        dropped++;
        continue;
      }
      if (t.length < 60 && !/[.!?:;,”"’]$/.test(t) && /^[A-Z]/.test(t)) {
        label = t;
        continue;
      }
      // A paragraph that starts in lower case continues the one before (cut by a footnote in the scan).
      if (/^[a-z]/.test(t) && verses.length && !label) {
        verses[verses.length - 1].t = `${verses[verses.length - 1].t} ${t}`;
        continue;
      }
      verses.push({ v: String(verses.length + 1), t, ...(label ? { n: label } : {}) });
      label = undefined;
    }
    n += verses.length;
    const title = titleCase(c.title.join(" ").replace(/\bOE\b/g, "OF").replace("3\\N0WLEDGE", "KNOWLEDGE"))
      .replace(/\bGod\b/gi, "God")
      .replace(/^The Knowledge of the Next World$/, "The Knowledge of the Next World");
    const note = ci === 0 ? `Introduction: ${intro.map(clean).join(" ")}` : undefined;
    await writeChapter("alchemy-happiness", "field-aoh", "alchemy", ci + 1, verses, note, title);
  }
  console.log(`alchemy-happiness/field-aoh: ${chapters.length} chapters, ${n} paragraphs (${dropped} running titles and footnotes left out)`);
}

// ─────────────────────────────────────────────── Bird-Parliament ───────────────────────────────────────────────

async function bird() {
  const raw = (await readFile(path.join(RAW, "bird-parliament", "bird-parliament_djvu.txt"), "utf8")).replace(/\r/g, "").split("\n");
  const start = raw.findIndex((l) => l.startsWith("Once on a time"));
  if (start < 0) throw new Error("Bird-Parliament: start not found");
  const lines: string[] = [];
  const marks: [number, number][] = []; // [printed line number, our line count]
  for (const r of raw.slice(start)) {
    let l = norm(r);
    if (!l || /^\d+$/.test(l)) continue; // page numbers
    const num = /\s(\d(?: ?\d)*)$/.exec(l);
    l = l
      .replace(/\s+\d(?: ?\d)*$/, "") // FitzGerald's line numbers (every tenth line; "1 10" = 110) and the one footnote mark
      .replace(/(?<=^|\s)\/(?=[\s,:;.!?'—]|$)/g, "I") // italic "I" read as "/"
      .replace(/\s+([,;:!?.])/g, "$1")
      .replace(/\s*—\s*/g, " — ")
      .replace(/\s+—$/, " —")
      .replace(/(\w)- (\w)/g, "$1-$2") // "Forest- sides"
      .replace("Yiisuf", "Yúsuf")
      .replace("OfHeav'n", "Of Heav'n")
      .replace(/\bthisl$/, "this!")
      // Review, Dec 1: "quaff'd" read as "quaint"; elisions split by a space ("quaff d", "reach 'd").
      .replace("has quaint this wine", "has quaff'd this wine")
      .replace(/\bquaff d\b/g, "quaff'd")
      .replace(/(?<=[a-z]) '(?=[dt]\b)/g, "'")
      .trim();
    // A line the print splits between two speakers ("Where all is settled?' / But the Chief replied —") is one line.
    const prev = lines[lines.length - 1];
    if (prev !== undefined && prev.length <= 28 && (l.length <= 30 || /—$/.test(prev)))
      lines[lines.length - 1] = `${prev} ${l}`;
    else lines.push(l);
    if (num && Number(num[1].replace(/ /g, "")) >= 10) marks.push([Number(num[1].replace(/ /g, "")), lines.length]);
  }
  for (const [printed, ours] of marks) if (printed !== ours) console.warn(`Bird-Parliament: line ${printed} is our line ${ours}`);
  // Verse = a sentence of the poem: lines up to one ending a sentence (at least a couplet).
  const verses: Verse[] = [];
  let cur: string[] = [];
  let first = 1;
  for (const [i, l] of lines.entries()) {
    cur.push(l);
    // "… and see! / Caught nothing for our Supper" (lines 166-167) is one sentence of the boy's speech.
    if (cur.length >= 2 && /[.!?]['’"]?( —)?$/.test(l) && !(/— and see!$/.test(l) && /^Caught nothing/.test(lines[i + 1] ?? ""))) {
      verses.push({ v: String(verses.length + 1), t: cur.join("\n"), n: `lines ${first}–${i + 1}` });
      first = i + 2;
      cur = [];
    }
  }
  if (cur.length) verses.push({ v: String(verses.length + 1), t: cur.join("\n"), n: `lines ${first}–${lines.length}` });
  await resetVersion("bird-parliament", "fitzgerald-bp");
  await writeChapter("bird-parliament", "fitzgerald-bp", "bird-parliament", 1, verses);
  console.log(`bird-parliament/fitzgerald-bp: ${lines.length} lines (FitzGerald numbers 1435), ${verses.length} verses`);
}

// ─────────────────────────────────────────────────── Orphic Hymns ───────────────────────────────────────────────────

/** The 1792 type's long s (ſ), read as "f": pick the spelling the vocabulary knows ("fong" → "song", "firft" → "first"). */
function longS(t: string, v: Set<string>): string {
  return t.replace(/[A-Za-z’']*[fF][A-Za-z’']*/g, (w) => {
    const core = w.replace(/[’']/g, "");
    if (v.has(core.toLowerCase()) && !/f[a-z]*f/i.test(core)) {
      // a real word, but a long-s reading may be likelier ("fame" vs "same" stays; "fea" → "sea")
      return w;
    }
    const idx = [...core].map((c, i) => (c === "f" || c === "F" ? i : -1)).filter((i) => i >= 0 && i < core.length - 1);
    let best = w;
    for (let mask = 1; mask < 1 << Math.min(idx.length, 6); mask++) {
      const arr = [...w];
      for (let i = 0, ci = 0; i < arr.length; i++) {
        if (arr[i] === "’" || arr[i] === "'") continue;
        if (idx.includes(ci) && mask & (1 << idx.indexOf(ci))) arr[i] = arr[i] === "F" ? "S" : "s";
        ci++;
      }
      const cand = arr.join("");
      if (v.has(cand.replace(/[’']/g, "").toLowerCase())) {
        best = cand;
        break;
      }
    }
    return best;
  });
}

async function orphic() {
  const v = await loadVocab();
  const raw = (await readFile(path.join(RAW, "orphic-hymns", "orphic-hymns_djvu.txt"), "utf8")).replace(/\r/g, "").split("\n");
  const start = raw.findIndex((l) => /^TO MUS/.test(l.trim()));
  if (start < 0) throw new Error("Orphic: start not found");
  const body = raw.slice(start).map(norm);
  // Headings: "TO THE SUN." (sometimes spaced "T O"), after a hymn number line; the proem "TO MUSÆUS" first.
  // A heading's letters are mostly capitals ("To JOVE, as the AUTHOR of LIGHTNING" too); a verse line's are not.
  const isHead = (l: string) => {
    const m = /^(T\s?O|To)\s+([A-Z].*)$/.exec(l);
    if (!m) return false;
    const letters = m[2].match(/[A-Za-z]/g) ?? [];
    return letters.length >= 3 && (m[2].match(/[A-Z]/g) ?? []).length >= 0.55 * letters.length;
  };
  const heads: number[] = [];
  body.forEach((l, i) => {
    if (isHead(l)) heads.push(i);
  });
  const hymns: { title: string; lines: string[] }[] = [];
  for (const [k, h] of heads.entries()) {
    const seg = body.slice(h + 1, heads[k + 1] ?? body.length);
    const lines: string[] = [];
    // Page header "( 112 )"; the catchword before it; notes ("Ver. 5.", "* An epithet …") and their continuation
    // across pages; the subtitle ("The Fumigation from Storax.", "A HYMN.").
    let inNote = false;
    for (let i = 0; i < seg.length; i++) {
      const l = seg[i];
      if (!l) continue;
      if (isPageMark(l)) {
        inNote = false;
        continue;
      }
      const nextNonEmpty = seg.slice(i + 1).find((x) => x);
      if (nextNonEmpty !== undefined && isPageMark(nextNonEmpty) && l.split(" ").length <= 2) continue; // catchword
      if (/^(Ver\.?|[IVXL]+[.,]?\s*Ver)|^[*#+†‡§]\s/.test(l) || /^\S+\s+Ver\b/.test(l)) {
        inNote = true;
        continue;
      }
      if (/fumi|fumc|hymn\.?$|h\s?y\W*\s?m\s?n/i.test(l) && lines.length === 0) continue;
      if (/^[IVXLHN1l]{1,7}[.,]?$/i.test(l)) continue; // the next hymn's number
      if (inNote || l.length > 55 || /^[a-z(]/.test(l) || /[a-z]-$/.test(l)) {
        if (l.length > 48 || /^[a-z(]/.test(l)) inNote = true;
        continue;
      }
      lines.push(l.replace(/\s+\S{1,3}$/, (m) => (/^\s+[\dlIrgsS§]{1,3}$/.test(m) && /\d/.test(m) ? "" : m)).replace(/\s+[\d]{1,2}$/, ""));
    }
    hymns.push({ title: seg.length ? body[h] : "", lines });
  }
  await resetVersion("orphic-hymns", "taylor-orphic");
  let n = 0;
  for (const [i, h] of hymns.entries()) {
    const text = h.lines.map((l) => tidyPunct(longS(l, v))).join("\n");
    const title = i === 0 ? "To Musæus (with the hymn to Hecate)" : titleCase(longS(body[heads[i]].replace(/[^A-Za-z ,'’.-]/g, "").replace(/^T O /, "TO ").replace(/[.,]+$/, ""), v));
    n += h.lines.length;
    await writeChapter("orphic-hymns", "taylor-orphic", "orphic-hymns", i + 1, text ? [{ v: "1", t: text }] : [], text ? undefined : "Not readable in the scan.", title);
  }
  console.log(`orphic-hymns/taylor-orphic: ${hymns.length} hymns (Taylor's 86 + the proem expected), ${n} lines`);
}

async function main() {
  const which = process.argv[2];
  if (!which || which === "liezi") await liezi();
  if (!which || which === "alchemy") await alchemy();
  if (!which || which === "bird") await bird();
  if (!which || which === "orphic") await orphic();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
