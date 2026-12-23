/**
 * The Psychology shelf (Library Across): classics of psychology and of the psychology and sociology of religion, all
 * public domain in the US (published before 1931). See docs/psychology-for-people-and-ai.md, section (d).
 *
 *   npx tsx scripts/import-psychology.ts                  (all)
 *   npx tsx scripts/import-psychology.ts teachers otto    (some, by key)
 *
 * From Project Gutenberg transcriptions (each checked against its edition statement):
 *   teachers     William James, Talks to Teachers on Psychology; and to Students on Some of Life's Ideals (1899), #16287
 *   willToBelieve William James, The Will to Believe, and Other Essays in Popular Philosophy (1897), #26659
 *   futureIllusion Freud, The Future of an Illusion (tr. W. D. Robson-Scott, 1928), #76774
 *   totem        Freud, Totem and Taboo (tr. A. A. Brill, 1918), #41214
 *   durkheim     Durkheim, The Elementary Forms of the Religious Life (tr. J. W. Swain, 1915), #41360
 *   practical    Evelyn Underhill, Practical Mysticism (1914), #21774
 *   … and the M/L rows of the shelf table (see SPECS below).
 * From scans (the house method, see "Books from scans alone" below):
 *   otto         Rudolf Otto, The Idea of the Holy (tr. J. W. Harvey, third impression revised, 1925)
 *
 * Verse = paragraph. Footnotes and note marks, indexes, contents pages, prefaces and translators' and editors'
 * introductions and notes are left out. Raw downloads: data/raw/psychology/.
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { balance, djvuLines, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";
import { cached, gutenbergBody, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const GUT = (id: number) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
const pg = async (id: number) => gutenbergBody(await cached("psychology", `pg${id}.txt`, GUT(id)));

type Chapter = { title: string; verses: Verse[] };

const LOWER = /(?<=\S\s)(The|And|Of|A|An|In|To|On|At|By|With|From|For|As|Or|Into|Upon|Versus)\b/g;
/** "THE LAWS OF HABIT" → "The Laws of Habit". */
export const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s("'‘“—-])([a-zà-ÿ])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(LOWER, (w) => w.toLowerCase())
    .replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii)\b/g, (w) => w.toUpperCase())
    .replace(/'S\b/g, "'s")
    .replace(/’S\b/g, "’s");

/** "[Footnote: …]" set inside a paragraph (its brackets may nest) → gone. */
function dropInlineNotes(s: string) {
  for (;;) {
    const at = s.search(/\s?\[Footnote:/);
    if (at < 0) return s;
    let depth = 0;
    let end = -1;
    for (let k = s.indexOf("[", at); k < s.length; k++) {
      if (s[k] === "[") depth++;
      else if (s[k] === "]" && --depth === 0) {
        end = k + 1;
        break;
      }
    }
    if (end < 0) return s; // runs on into the next paragraph: left to the paragraph rule
    s = s.slice(0, at) + s.slice(end);
  }
}

const NOTE_START = /^(\s*)\[(?:\d+[a-z]?|[A-Z]{1,2}|[a-z]|\*+|†|‡)\]\s|^(\s*)\[Footnote\b|^\s*Footnote \d+:\s*$/;
/** A paragraph's lines → one verse text: note marks, page marks, italics and bold markers gone; "--" as a dash. */
function tidy(p0: string) {
  const p = p0.replace(/\[Greek: ([^\]]+)\]/g, "$1");
  const ls = p.split("\n");
  const indent = ls.every((l) => /^\s{2,}\S/.test(l) || !l.trim());
  // verse keeps its lines; prose set in from the margin (a quotation) is justified: its lines all run nearly full width
  const lens = ls.map((l) => l.trim().length);
  const max = Math.max(...lens);
  const body = lens.slice(0, -1);
  const prose = body.length > 0 && body.filter((n) => n >= max - 10).length / body.length >= 0.6 && max >= 45;
  const poem = indent && ls.length > 1 && !prose;
  const one = (s: string) =>
    dropInlineNotes(s)
      .replace(/‐/g, "-")
      .replace(/\[(?:\d+[a-z]?|[A-Z]{1,2}|\*+|†|‡)\]/g, "")
      .replace(/\[oe\]/g, "œ")
      .replace(/\[ae\]/g, "æ")
      .replace(/\[OE\]/g, "Œ")
      .replace(/\[AE\]/g, "Æ")
      .replace(/\[Greek: ([^\]]+)\]/g, "$1")
      .replace(/\[\)([a-zA-Z])\]/g, "$1\u0306")
      .replace(/\[=([a-zA-Z])\]/g, "$1\u0304")
      .replace(/<\/?small>/g, "")
      .replace(/(^|[^\w=])=(?=[A-Za-z(])([^=\n]{1,120}?[\w.,;:!?)'’])=(?![\w=])/g, "$1$2")
      .replace(/\{[0-9ivxlc]+\}/gi, "")
      .replace(/(^|[^\w])_(?=\S)|(?<=\S)_(?=[^\w]|$)/g, "$1")
      .replace(/_/g, "")
      .replace(/(^|\s)#(?=\S)|(?<=\S)#(?=\s|[.,;:]|$)/g, "$1")
      .replace(/(\w)--\s*$/gm, "$1—")
      .replace(/--/g, "—")
      .replace(/[ \t]+/g, " ")
      .trim()
      .normalize("NFC");
  if (poem) {
    // a long line turned over is set further in than the lines of the verse
    const base = Math.min(...ls.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
    const out: string[] = [];
    for (const l of ls) {
      if (!l.trim()) continue;
      if (out.length && /^ */.exec(l)![0].length >= base + 2 && /^\s*[a-z]/.test(l)) out[out.length - 1] += ` ${one(l)}`;
      else out.push(one(l));
    }
    return out.join("\n");
  }
  return one(ls.join("\n").replace(/(\w)-\n\s*(?=[a-z])/g, "$1-").replace(/\s*\n\s*/g, " "));
}

type ParaOpts = {
  /** Notes stand together at the chapter's end, unindented: everything from the first note on goes. */
  tailNotes?: boolean;
  /** More paragraphs to leave out (whole-paragraph patterns, tested on the tidied text). */
  drop?: RegExp[];
  /** The e-text sets the print's italics in capitals ("the lectures DREW"): set them in ordinary type again. */
  capsItalics?: boolean;
};

/** Words in capitals for italics → ordinary type (a capital kept where a sentence starts); a verse all in capitals is a heading. */
function uncap(t: string) {
  if (!/[a-z]/.test(t)) return titleCase(t);
  return t.replace(/\b[A-Z][A-Z'’-]*[A-Z]\b(?:[\s,;:—-]+[A-Z][A-Z'’-]*[A-Z]\b|[\s,;:—-]+(?:A|I)\b)*/g, (run, at: number) => {
    if (/^[IVXLC]+$/.test(run)) return run;
    const low = run.toLowerCase().replace(/\bi\b/g, "I");
    const before = t.slice(0, at);
    return /(^|[.!?]['"’”)]?\s+|^['"‘“(]+|[.!?]\s+['"‘“(]+)$/.test(before) ? low[0].toUpperCase() + low.slice(1) : low;
  });
}
export const tables = { n: 0 };
/** A chapter's text → verses (one per paragraph), without footnotes, illustrations or section numerals. */
function verses(body: string, o: ParaOpts = {}): Verse[] {
  const cut = body.search(/^\s*(FOOTNOTES?|NOTES|ENDNOTES)[:.]?\s*$/m);
  const text = cut >= 0 ? body.slice(0, cut) : body;
  const ps = text.split(/\n[ \t]*\n/).map((p) => p.replace(/^\n+|\s+$/g, "")).filter((p) => p.trim());
  const out: string[] = [];
  let inNote: { indent: number; bracket: boolean; depth: number } | null = null;
  for (const p of ps) {
    const ind = /^ */.exec(p)![0].length;
    if (inNote) {
      if (inNote.bracket) {
        inNote.depth += (p.match(/\[/g) ?? []).length - (p.match(/\]/g) ?? []).length;
        if (inNote.depth <= 0) inNote = null;
        continue;
      }
      if (inNote.indent > 0 && ind >= inNote.indent && !NOTE_START.test(p)) continue;
      inNote = null;
    }
    const m = NOTE_START.exec(p);
    if (m) {
      if (o.tailNotes) break;
      const bracket = /^\s*\[Footnote\b/.test(p);
      const depth = (p.match(/\[/g) ?? []).length - (p.match(/\]/g) ?? []).length;
      if (!bracket || depth > 0) inNote = { indent: /^\s*Footnote \d+:/.test(p) ? Math.max(ind, 1) : ind, bracket, depth };
      continue;
    }
    if (/^\s*\[(Illustration|Sidenote|Transcriber|Blank Page)/i.test(p)) {
      const depth = (p.match(/\[/g) ?? []).length - (p.match(/\]/g) ?? []).length;
      if (depth > 0) inNote = { indent: 0, bracket: true, depth };
      continue;
    }
    // a table (ruled with "|" or box lines): it can't be read as a verse, so it is left out and counted
    const ls = p.split("\n");
    if (ls.filter((l) => /\|.*\||[─━│┃┌┐└┘├┤┬┴┼]|^\s*\+[-=+]{4,}/.test(l)).length >= 2) {
      tables.n++;
      if (process.env.SHOW_TABLES) console.log("TABLE:", p.replace(/\s+/g, " ").slice(0, 140));
      continue;
    }
    // a list set in columns (several lines with wide gaps between their parts) keeps its lines, the gaps as dashes
    const columns = ls.filter((l) => /\S {3,}\S/.test(l)).length >= Math.max(3, ls.length / 2);
    const t = columns ? ls.map((l) => tidy(l.trim().replace(/ {3,}/g, " — "))).filter(Boolean).join("\n") : tidy(p);
    if (!t || !/[A-Za-z]/.test(t) || /^_?Printed in Great Britain/i.test(t) || /^[*\s.·—-]+$/.test(t) || /^[IVXL]+\.?$/.test(t) || /^\d+\.?$/.test(t)) continue;
    if (o.drop?.some((re) => re.test(t))) continue;
    out.push(o.capsItalics ? uncap(t) : t);
  }
  return out.map((t, i) => ({ v: String(i + 1), t }));
}

type Book = {
  id: string;
  /** The book's text runs from this match (inclusive) to `to` (exclusive). */
  from: RegExp;
  fromNth?: number;
  to?: RegExp;
  /** A chapter heading (multiline, no "g"): the chapter runs to the next heading. */
  head: RegExp;
  title: (m: RegExpExecArray, i: number) => string;
  expect: number;
};
function chapters(txt: string, b: Book, o: ParaOpts): Chapter[] {
  const starts = [...txt.matchAll(new RegExp(b.from.source, b.from.flags.replace("g", "") + "g"))];
  const s = starts[(b.fromNth ?? 1) - 1];
  if (!s) throw new Error(`${b.id}: start not found ${b.from}`);
  let body = txt.slice(s.index!);
  if (b.to) {
    const e = body.slice(1).search(b.to);
    if (e < 0) throw new Error(`${b.id}: end not found ${b.to}`);
    body = body.slice(0, e + 1);
  }
  const hs = [...body.matchAll(new RegExp(b.head.source, b.head.flags.replace("g", "") + "g"))];
  if (b.expect && hs.length !== b.expect) throw new Error(`${b.id}: ${hs.length} chapters, expected ${b.expect}: ${hs.map((h) => h[0].trim().slice(0, 30)).join(" | ")}`);
  return hs.map((h, i) => ({ title: b.title(h as RegExpExecArray, i), verses: verses(body.slice(h.index! + h[0].length, hs[i + 1]?.index ?? body.length), o) }));
}

type Spec = {
  work: string;
  version: string;
  gid: number;
  books: Book[];
  /** Verse-level corrections: each must be found. */
  fixes?: [string, string][];
  /** Whole-passage replacements in the e-text before it is split (tables set as lists): each must be found once. */
  pre?: [string, string][];
  /** Another spec writes into the same version first (a second volume): don't clear it. */
  keep?: boolean;
} & ParaOpts;

async function run(s: Spec) {
  let txt = (await pg(s.gid)).replace(/\r/g, "");
  for (const [bad, good] of s.pre ?? []) {
    const at = txt.indexOf(bad);
    if (at < 0 || txt.indexOf(bad, at + 1) >= 0) throw new Error(`${s.work}: passage ${at < 0 ? "not found" : "found twice"}: ${bad.slice(0, 40)}`);
    txt = txt.slice(0, at) + good + txt.slice(at + bad.length);
  }
  if (!s.keep) await resetVersion(s.work, s.version);
  const fixed = new Set<string>();
  for (const b of s.books) {
    const chs = chapters(txt, b, s);
    for (const [i, c] of chs.entries()) {
      if (!c.verses.length) throw new Error(`${s.work}/${b.id} ${i + 1}: empty`);
      for (const v of c.verses)
        for (const [bad, good] of s.fixes ?? [])
          if (v.t.includes(bad)) {
            v.t = v.t.replace(bad, good);
            fixed.add(bad);
          }
      await writeChapter(s.work, s.version, b.id, i + 1, c.verses, undefined, c.title);
    }
    const nv = chs.reduce((n, c) => n + c.verses.length, 0);
    if (tables.n) console.log(`  (${tables.n} tables left out)`);
    tables.n = 0;
    console.log(`${s.work.padEnd(26)} ${b.id.padEnd(22)} ${String(chs.length).padStart(3)} chapters ${String(nv).padStart(6)} verses   ${chs.slice(0, 2).map((c) => c.title).join(" | ")}`);
  }
  const missed = (s.fixes ?? []).filter(([bad]) => !fixed.has(bad));
  if (missed.length) throw new Error(`${s.work}: fixes not found: ${missed.map(([b]) => b).join("; ")}`);
}

const cap = (m: RegExpExecArray) => titleCase(m[1].replace(/\s+/g, " ").replace(/\[[^\]]+\]$/, "").replace(/[.,\s]+$/, "").replace(/\.(['’])$/, "$1"));

const TABLE_START = `  PHRATRIES.          CLANS.               THINGS CLASSED IN EACH CLAN.

           { Fish-hawk                   { Smoke, honeysuckle, certain
           {                             {   trees, etc.
           { Pelican                     { Blackwood-trees, dogs, fire,
           {                             {   frost, etc.
  KUMITE   { Crow                        { Rain, thunder, lightning,
           {                             {   clouds, hail, winter, etc.
           { Black cockatoo              { The stars, the moon, etc.
           { A non-poisonous snake       { Fish, seal, eel, the
                                         {   stringybark-tree, etc.

           { Tea-tree                    { Duck, crayfish, owls, etc.
           { An edible root              { Bustard, quail, a small
  KROKI    {                             {   kangaroo, etc.
           { A white crestless cockatoo  { Kangaroo, the summer, the
           {                             {   sun, wind, the autumn, etc.
           { Details are lacking for the fourth and fifth Kroki clans.

`;

// ── H: the priority rows ──

const SPECS: Record<string, Spec> = {
  teachers: {
    work: "talks-to-teachers",
    version: "james-1899",
    gid: 16287,
    drop: [/^TALKS TO STUDENTS$/],
    books: [
      { id: "talks-to-teachers", from: /^TALKS TO TEACHERS$/m, to: /^I\. THE GOSPEL OF RELAXATION$/m, head: /^([IVX]+)\. ([^\n]+)$/m, title: (m) => cap([m[0], m[2]] as unknown as RegExpExecArray), expect: 15 },
      { id: "talks-to-students", from: /^I\. THE GOSPEL OF RELAXATION$/m, fromNth: 2, to: /^THE END\.$/m, head: /^([IVX]+)\. ([^\n]+)$/m, title: (m) => cap([m[0], m[2]] as unknown as RegExpExecArray), expect: 3 },
    ],
  },
  willToBelieve: {
    work: "will-to-believe",
    version: "james-1897",
    gid: 26659,
    tailNotes: true,
    books: [
      {
        id: "will-to-believe",
        from: /^THE WILL TO BELIEVE\.\[1\]$/m,
        to: /^INDEX\.$/m,
        head: /^([A-Z][A-Z' ,]+[A-Z?])\.?(?:\[1\])?$(?<=\[1\]|INDIVIDUALS\.)/m,
        title: cap,
        expect: 10,
      },
    ],
  },
  futureIllusion: {
    work: "future-of-an-illusion",
    version: "robson-scott",
    gid: 76774,
    books: [{ id: "future-of-an-illusion", from: /^ +CHAPTER I$/m, to: /^ +TRANSCRIBER’S NOTES$/m, head: /^ +CHAPTER ([IVX]+)$/m, title: (m) => `Chapter ${m[1]}`, expect: 10 }],
  },
  totem: {
    work: "totem-and-taboo",
    version: "brill-1918",
    gid: 41214,
    books: [{ id: "totem-and-taboo", from: /^CHAPTER I$/m, to: /^THE END$/m, head: /^CHAPTER ([IVX]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]), expect: 4 }],
  },
  durkheim: {
    work: "elementary-forms",
    version: "swain",
    gid: 41360,
    drop: [/^BOOK [IVX]+$/, /^(PRELIMINARY QUESTIONS|THE ELEMENTARY BELIEFS|THE PRINCIPAL RITUAL ATTITUDES)$/],
    // Curr's and Fison and Howitt's table of the Mount Gambier classes, set as lines
    pre: [
      [
        TABLE_START,
        "Phratries. Clans. Things classed in each clan.\n\n" +
          [
            "Kumite: Fish-hawk: Smoke, honeysuckle, certain trees, etc.",
            "Kumite: Pelican: Blackwood-trees, dogs, fire, frost, etc.",
            "Kumite: Crow: Rain, thunder, lightning, clouds, hail, winter, etc.",
            "Kumite: Black cockatoo: The stars, the moon, etc.",
            "Kumite: A non-poisonous snake: Fish, seal, eel, the stringybark-tree, etc.",
            "Kroki: Tea-tree: Duck, crayfish, owls, etc.",
            "Kroki: An edible root: Bustard, quail, a small kangaroo, etc.",
            "Kroki: A white crestless cockatoo: Kangaroo, the summer, the sun, wind, the autumn, etc.",
            "Kroki: Details are lacking for the fourth and fifth Kroki clans.",
          ].map((l) => `  ${l}`).join("\n") +
          "\n\n",
      ],
    ],
    books: [
      {
        id: "elementary-forms",
        from: /^INTRODUCTION$/m,
        fromNth: 2,
        to: /^INDEX$/m,
        head: /^(INTRODUCTION|CONCLUSION|CHAPTER ([IVX]+))\n\n(?:([A-Z][A-Z ,:'’—-]+(?:--_(?:continued|end)_)?)(?:\[\d+\])?\n\n+)?(?:((?:[IVX]+\.--)?_[^\n]+_)\n)?/m,
        title: (m, i) => {
          const book = i === 0 ? "" : i <= 4 ? "Book I" : i <= 13 ? "Book II" : i <= 18 ? "Book III" : "";
          const main = m[3] ? titleCase(m[3].replace(/--_(continued|end)_/, "")) : m[1] === "CONCLUSION" ? "Conclusion" : "";
          const sub = m[4] ? m[4].replace(/_/g, "").replace(/\.?--/, ". ") : "";
          const lead = m[2] ? `${book}, Chapter ${m[2]}: ` : m[1] === "INTRODUCTION" ? "Introduction: " : "";
          return (lead + main.replace("Its Functions the Ascetic Rites", "Its Functions (The Ascetic Rites)") + (sub ? ` (${sub})` : "")).replace(/: $/, "");
        },
        expect: 20,
      },
    ],
  },
  practical: {
    work: "practical-mysticism",
    version: "underhill-1914",
    gid: 21774,
    books: [{ id: "practical-mysticism", from: /^CHAPTER I$/m, head: /^CHAPTER ([IVX]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]), expect: 10 }],
  },

  // ── M and L rows ──

  briefer: {
    work: "psychology-briefer-course",
    version: "james-1892",
    gid: 55262,
    drop: [/^THE END\.?$/],
    fixes: [["S is M;\n⁂ S is P", "S is M;\n∴ S is P"]], // the e-text's asterism stands for the print's "therefore" sign
    books: [{ id: "psychology-briefer-course", from: /^CHAPTER I\.$/m, fromNth: 2, to: /^INDEX\.?$/m, head: /^(?:CHAPTER ([IVXL]+)|EPILOGUE)\.\n\n([^\n]+)$/m, title: (m) => (m[1] ? "" : "Epilogue: ") + cap([m[0], m[2]] as unknown as RegExpExecArray), expect: 27 }],
  },
  principles: {
    work: "principles-of-psychology",
    version: "james-1890",
    gid: 57628,
    books: [{ id: "principles-1", from: /^CHAPTER I\.$/m, fromNth: 2, head: /^CHAPTER ([IVXL]+)\.(?:\[\d+\])?\n\n([^\n]+(?:\n[^\n]+)?)$/m, title: (m) => cap([m[0], m[2]] as unknown as RegExpExecArray), expect: 16 }],
  },
  principles2: {
    work: "principles-of-psychology",
    version: "james-1890",
    gid: 57634,
    keep: true,
    tailNotes: true,
    drop: [/^THE END\.?$/],
    books: [{ id: "principles-2", from: /^CHAPTER XVII\.$/m, fromNth: 2, head: /^CHAPTER ([IVXL]+)\.(?:\[\d+\])?\n\n([^\n]+(?:\n[^\n]+)?)$/m, title: (m) => cap([m[0], m[2]] as unknown as RegExpExecArray), expect: 12 }],
  },
  pragmatism: {
    work: "pragmatism",
    version: "james-1907",
    gid: 5116,
    capsItalics: true,
    fixes: [
      ["by reason of us brevity", "by reason of its brevity"], // slips of the e-text
      ["private fact-if that", "private fact—if that"],
      ["word [pi rho alpha gamma mu alpha], meaning", "word πρᾶγμα, meaning"],
      ['"is essentially [u lambda nu], it is', '"is essentially ὕλη, it is'],
      ["unresisting [u lambda nu], which", "unresisting ὕλη, which"],
      ["different souls, | should we", "different souls, should we"],
      ["But | let him", "But let him"],
      ["the adjoined figure [Figure of a 'Star of David'] as a star", "the adjoined figure as a star"],
    ],
    books: [{ id: "pragmatism", from: /^Lecture I$/m, fromNth: 2, head: /^Lecture ([IVX]+)\n\n([^\n]+)$/m, title: (m) => m[2].trim(), expect: 8 }],
  },
  leuba: {
    work: "psychological-origin-of-religion",
    version: "leuba-1909",
    gid: 39511,
    books: [{ id: "psychological-origin-of-religion", from: /^CHAPTER I$/m, head: /^CHAPTER ([IVX]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]), expect: 6 }],
  },
  jungPapers: {
    work: "jung-collected-papers",
    version: "long-1917",
    gid: 48225,
    // Jung's foreword to paper XIV (signed, March 1917) stands at the end of paper XIII in the e-text: left out
    drop: [/^FOREWORD TO CHAPTER XIV$/, /^This essay was originally written in 1913/, /^C\. G\. JUNG\.$/, /^KÜSNACHT-ZÜRICH/],
    books: [{ id: "jung-collected-papers", from: /^CHAPTER I$/m, to: /^INDEX$/m, head: /^CHAPTER ([IVXL]+)\n\n([^\n]+)$/m, title: (m) => cap([m[0], m[2]] as unknown as RegExpExecArray), expect: 15 }],
  },
  groupPsych: {
    work: "group-psychology",
    version: "strachey-1922",
    gid: 35877,
    books: [{ id: "group-psychology", from: /^I\n\nINTRODUCTION$/m, to: /^INDEX$/m, head: /^([IVX]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]), expect: 12 }],
  },
  civilization: {
    work: "civilization-and-its-discontents",
    version: "riviere",
    gid: 78221,
    books: [{ id: "civilization-and-its-discontents", from: /^I$/m, head: /^([IVX]+)$/m, title: (m) => `Chapter ${m[1]}`, expect: 8 }],
  },
  psychopathology: {
    work: "psychopathology-everyday-life",
    version: "brill-1914",
    gid: 67332,
    books: [{ id: "psychopathology-everyday-life", from: /^I\n\nFORGETTING OF PROPER NAMES$/m, to: /^INDEX$/m, head: /^([IVX]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]).replace("Determinism—Chance—and", "Determinism, Chance and").replace("Determinism--Chance--And", "Determinism, Chance and"), expect: 12 }],
  },
  dreams: {
    work: "interpretation-of-dreams",
    version: "brill-1913",
    gid: 66048,
    books: [{ id: "interpretation-of-dreams", from: /^ +I\n/m, fromNth: 1, to: /^ +VIII\n\s*LITERARY INDEX$/m, head: /^ {20,}([IVX]+)\n\s*([^\n]+)$/m, title: (m) => cap([m[0], m[2].trim()] as unknown as RegExpExecArray), expect: 7 }],
  },
  dewey: {
    work: "how-we-think",
    version: "dewey-1910",
    gid: 37423,
    drop: [/^PART (ONE|TWO|THREE): /],
    books: [{ id: "how-we-think", from: /^CHAPTER ONE$/m, to: /^INDEX$/m, head: /^CHAPTER ([A-Z]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]), expect: 16 }],
  },
  myers: {
    work: "human-personality",
    version: "myers-1906",
    gid: 38492,
    drop: [/^TABLE OF PRINCIPAL ARITHMETICAL PRODIGIES\.$/], // the table itself is left out
    books: [
      { id: "human-personality", from: /^CHAPTER I\n\nINTRODUCTION$/m, to: /^APPENDICES$/m, head: /^CHAPTER ([IVX]+)\n\n([^\n]+)$/m, title: (m) => titleCase(m[2]), expect: 10 },
      { id: "human-personality-appendices", from: /^APPENDICES$/m, fromNth: 1, to: /^INDEX$/m, head: /^APPENDICES\n\nTO\n\nCHAPTER ([IVX]+)$/m, title: (m) => `Appendices to Chapter ${m[1]}`, expect: 7 },
    ],
  },
  sabatier: {
    work: "philosophy-of-religion-sabatier",
    version: "sabatier-1897",
    gid: 38446,
    books: [
      {
        id: "philosophy-of-religion-sabatier",
        from: /^BOOK FIRST$/m,
        fromNth: 1,
        to: /^THE END$/m,
        head: /^(?:CHAPTER ([IVX]+)\n\n([^\n]+(?:\n[^\n]+)?)|APPENDIX\n\n+(REPLY TO CRITICISMS))$/m,
        title: (m, i) => (m[3] ? "Appendix: Reply to Criticisms" : `Book ${i < 4 ? "I" : i < 7 ? "II" : "III"}, Chapter ${m[1]}: ${cap([m[0], m[2]] as unknown as RegExpExecArray)}`),
        expect: 12,
      },
    ],
    drop: [/^BOOK (FIRST|SECOND|THIRD)$/, /^(RELIGION|CHRISTIANITY|DOGMA)$/],
  },
};

// ── Books from scans alone ──
//
// The house method (scripts/import-christian.ts, "Three books from scans alone"): archive.org's OCR of one scan is the
// base, read line by line from its djvu.xml (running heads, page numbers, signature marks and footnotes left out by
// their place and type size; paragraphs found by their indent); each word is then settled by a vote of archive.org's
// OCR of other scans (scripts/lib/ocr-settle.ts): other copies of the same setting weigh 1, other printings 0.5 (ties
// only). What the vote leaves unsettled is listed in data/raw/psychology/<key>-doubts.txt with the page and line, and
// those places were read on the page images: each reading taken from them is a row in the book's READ table.

const IA_TXT = (id: string, file = `${id}_djvu.txt`) => cached("psychology/scans", `${id}.txt`, `https://archive.org/download/${id}/${encodeURIComponent(file)}`).then((t) => t.replace(/\r/g, ""));
const IA_XML = (id: string, file = `${id}_djvu.xml`) => cached("psychology/scans", `${id}_djvu.xml`, `https://archive.org/download/${id}/${encodeURIComponent(file)}`);

type Kind = "head" | "title" | "text";
type SLine = DLine & { kind: Kind; para: boolean; chapter: number; poem?: boolean };
type ScanSpec = {
  work: string;
  version: string;
  /** archive.org id of the base scan (its djvu.xml is read). */
  base: string;
  /** The base's djvu.xml when archive.org names it otherwise than "<id>_djvu.xml" (the DLI scans). */
  baseFile?: string;
  witnesses: { name: string; id: string; file?: string; weight?: number }[];
  /** The first line of the body, and the line the body stops before. */
  start: RegExp;
  stop: RegExp;
  /** A chapter's heading line; the short centred lines after it are its title. */
  head: RegExp;
  /** Books: [book id, first chapter index (0-based), title of a chapter from its heading and title lines]. */
  books: { id: string; from: number; count: number }[];
  title: (head: string, lines: string[]) => string;
  /** Readings from the page images: "as the vote left it|as printed" (see scanBook). */
  read?: string;
  /** Footnotes the layout did not give away: the start of each such paragraph (each must be found once). */
  dropVerses?: string[];
  /** Extra pages (0-based) to leave out whole (plates, a table of contents set inside the body). */
  skipPages?: number[];
  /** The page (0-based) the body starts on or after, where the contents list the same first line. */
  firstPage?: number;
  /** A page's lines (in order, top down) without its running head and footnotes, where the general rules do not fit the scan. */
  pageLines?: (ls: DLine[], step: number) => DLine[];
};

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

/** The base scan's lines, classified: heading, title, or text (with paragraph starts); notes and page furniture gone. */
function scanLines(pages: DLine[][], sp: ScanSpec) {
  const first = pages.findIndex((ls, i) => i >= (sp.firstPage ?? 0) && ls.some((l) => sp.start.test(l.t)));
  const last = pages.findIndex((ls, i) => i > first && ls.some((l) => sp.stop.test(l.t)));
  if (first < 0 || last < 0) throw new Error(`${sp.work}: bounds of the scan (${first}, ${last})`);
  const L: SLine[] = [];
  let chapter = -1;
  let noteBefore = false;
  // the body's line spacing, over the whole book
  const step = median(pages.slice(first, last + 1).flatMap((ls) => ls.slice(1).map((l, k) => l.top - ls[k].top)).filter((d) => d > 30 && d < 120)) || 60;
  for (let p = first; p <= last; p++) {
    if (sp.skipPages?.includes(p)) continue;
    // in the order of the page (archive.org's OCR sometimes lists a line out of place), without short scribbles far out in the margin
    const xs0 = pages[p].filter((l) => l.t.length > 30).map((l) => l.x);
    let ls = pages[p]
      .filter((l) => l.t.replace(/[^A-Za-z]/g, "").length > 0 || /\d/.test(l.t))
      .filter((l) => !(l.t.length < 12 && xs0.length && l.x > Math.max(...xs0) + 500))
      .filter((l) => l.h >= step * 0.45) // specks and stains
      .sort((a, b) => a.top - b.top);
    if (sp.pageLines) ls = sp.pageLines(ls, step);
    if (p === last) ls = ls.slice(0, ls.findIndex((l) => sp.stop.test(l.t)));
    if (p === first) ls = ls.slice(ls.findIndex((l) => sp.start.test(l.t)));
    // running head (with the page number) and the signature or catchword at the foot
    if (ls.length && ls[0].top < 260 && !sp.head.test(ls[0].t) && (ls.length < 2 || ls[1].top - ls[0].top > step * 1.3)) ls = ls.slice(1);
    while (ls.length > 1 && ls.at(-1)!.h < step * 0.6 && ls.at(-1)!.t.length < 8) ls = ls.slice(0, -1);
    while (ls.length > 1 && ls.at(-1)!.top - ls.at(-2)!.top > step * 1.4 && (ls.at(-1)!.h < step * 0.75 || ls.at(-1)!.t.length < 25)) ls = ls.slice(0, -1);
    // footnotes: after a wider space, set closer to the end of the page, starting with a note figure at the margin
    // (or running on from the last page's notes)
    const xs = ls.filter((l) => l.t.length > 30).map((l) => l.x);
    const margin = median(xs.filter((x) => x <= median(xs)));
    let noteHere = false;
    for (let k = 1; k < ls.length; k++) {
      const gap = ls[k].top - ls[k - 1].top;
      if (gap < step * 1.1) continue;
      const rest = ls.slice(k);
      const above = median(ls.slice(1, k).map((l, j) => l.top - ls[j].top).filter((d) => d < step * 1.3)) || step;
      const close = rest.slice(1).every((l, j) => l.top - rest[j].top < Math.min(step, above) * 0.95);
      const marked = /^[\d*†‡§|?!'’‘°¹²³}\])]{1,2}\s|^[\d]\s?[A-Z]/.test(rest[0].t);
      const runOn = noteBefore && Math.abs(rest[0].x - margin) < 25 && close && rest.length >= 2 && rest.length <= 16 && rest[0].top > (ls[0].top + ls.at(-1)!.top) / 2;
      const smaller = median(rest.map((l) => l.h)) < median(ls.slice(0, k).map((l) => l.h)) * 0.9;
      if ((marked && (close || smaller)) || runOn) {
        if (process.env.SHOW_NOTES) console.log("NOTE", p, rest.length, rest[0].t.slice(0, 70));
        ls = ls.slice(0, k);
        noteHere = true;
        break;
      }
    }
    noteBefore = noteHere;
    let titleOpen = false;
    for (const [k, l] of ls.entries()) {
      if (sp.head.test(l.t)) {
        chapter++;
        L.push({ ...l, kind: "head", para: true, chapter });
        titleOpen = true;
        continue;
      }
      const letters = l.t.replace(/[^A-Za-z]/g, "");
      const caps = letters.length > 1 && letters.replace(/[^A-Z]/g, "").length / letters.length >= 0.8;
      if (titleOpen && (caps || /^Part [IV]+\.?$/.test(l.t)) && (k === 0 || L.at(-1)?.kind !== "text")) {
        L.push({ ...l, kind: "title", para: false, chapter });
        continue;
      }
      if (chapter < 0 || /^[IVX]+\.?$/.test(l.t.trim())) continue; // (a section's number)
      const prev = L.at(-1);
      // a paragraph is set in from the lines on either side of it (the page may lie askew, so only its neighbours count),
      // and the line before it ends a sentence or falls short of the measure
      const before = k > 0 ? ls[k - 1] : undefined;
      const after = ls[k + 1];
      const inBy = Math.min(before ? l.x - before.x : 99, after ? l.x - after.x : 99);
      const ended = !before || /[.?!:;'"’”)\]—]$/.test(before.t.trim()) || before.t.length < 40;
      const para = titleOpen || (inBy > 25 && ended && !/[-‐¬]$/.test(prev?.t ?? ""));
      titleOpen = false;
      // a line of verse: set well in from the margin, and short
      const poem = !para && l.x - margin > 70 && l.t.length < 58;
      L.push({ ...l, kind: "text", para, chapter, poem });
    }
  }
  return L;
}

async function scanBook(key: string, sp: ScanSpec) {
  await resetVersion(sp.work, sp.version);
  const vocab = await englishVocab();
  const pages = djvuLines(await IA_XML(sp.base, sp.baseFile));
  const L = scanLines(pages, sp);
  if (process.env.SHOW_PAGE) for (const l of L.filter((x) => x.page === Number(process.env.SHOW_PAGE))) console.log(l.kind, l.para ? "¶" : " ", l.x, l.top, l.h, l.t.slice(0, 60));
  const wtexts = await Promise.all(sp.witnesses.map((w) => IA_TXT(w.id, w.file)));
  const join = hyphenRule(L.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(L, join);
  const witnesses: Witness[] = sp.witnesses.map((w, k) => ({ name: w.name, words: tokens(wtexts[k], join), weight: w.weight }));
  const r = settle(words.map((x) => x.w), words.map((x) => L[x.line].page), witnesses, vocab);
  console.log(`${key}: ${words.length} words; ${r.changed} readings settled by the vote, ${r.added} words put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  // lines the base scan's OCR lost: a run of five or more words that every witness has between two of the base's
  // words on one page (the vote puts in at most four); listed for the page images
  {
    const bk = words.map((x) => keyOf(x.w));
    const maps = witnesses.map((w) => alignTokens(bk, w.words.map(keyOf)));
    const gaps: string[] = [];
    for (let i = 0; i + 1 < words.length; i++) {
      if (L[words[i].line].page !== L[words[i + 1].line].page) continue;
      const runs = maps.map((m, k) => (m[i] >= 0 && m[i + 1] > m[i] + 5 && m[i + 1] - m[i] < 80 ? witnesses[k].words.slice(m[i] + 1, m[i + 1]).join(" ") : ""));
      if (runs.every(Boolean)) gaps.push(`gap\t${L[words[i].line].page}\t${L[words[i].line].top}\t…${words.slice(Math.max(0, i - 4), i + 1).map((x) => x.w).join(" ")} [+] ${words.slice(i + 1, i + 4).map((x) => x.w).join(" ")}…\t${runs.join("  ||  ")}`);
    }
    await writeFile(path.join(ROOT, "data", "raw", "psychology", `${key}-gaps.txt`), gaps.join("\n") + "\n");
    console.log(`${key}: ${gaps.length} places where the base may have lost a line`);
  }
  // a line whose words no other scan has at all is a reader's note in the margin, not print
  const perLine = new Map<number, { n: number; extra: number }>();
  for (const x of words) perLine.set(x.line, { n: (perLine.get(x.line)?.n ?? 0) + 1, extra: perLine.get(x.line)?.extra ?? 0 });
  for (const d of r.doubts) if (d.kind === "extra" || d.kind === "dropped") perLine.get(words[d.at].line)!.extra++;
  const margin = new Set([...perLine].filter(([, c]) => c.n >= 2 && c.extra / c.n >= 0.5).map(([l]) => l));
  for (const [i, x] of words.entries()) if (margin.has(x.line)) r.out[i] = [];
  r.doubts = r.doubts.filter((d) => !margin.has(words[d.at].line));
  console.log(`${key}: ${margin.size} lines of handwriting in the margins left out`);
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    path.join(ROOT, "data", "raw", "psychology", `${key}-doubts.txt`),
    r.doubts.map((d) => { const l = L[words[d.at].line]; return `${d.kind}\t${l.page}\t${l.top}\t${l.h}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`; }).join("\n") + "\n",
  );
  // chapters: heading and title lines → the title; text lines → verses by paragraph
  const chs: { head: string; title: string[]; verses: string[][] }[] = [];
  for (const [i, x] of words.entries()) {
    const l = L[x.line];
    const starts = i === 0 || words[i - 1].line !== x.line;
    if (l.kind === "head") {
      if (!chs[l.chapter]) chs[l.chapter] = { head: "", title: [], verses: [] };
      chs[l.chapter].head += (chs[l.chapter].head ? " " : "") + r.out[i].join(" ");
      continue;
    }
    const c = chs[l.chapter];
    if (l.kind === "title") c.title.push(r.out[i].join(" "));
    else {
      const pl = i > 0 ? L[words[i - 1].line] : undefined;
      if (starts && l.poem && pl?.poem && c.verses.length) c.verses.at(-1)!.push("\n");
      else if ((starts && (l.para || l.poem !== pl?.poem)) || !c.verses.length) c.verses.push([]);
      c.verses.at(-1)!.push(...r.out[i]);
    }
  }
  const total = sp.books.reduce((n, b) => n + b.count, 0);
  if (chs.length !== total) throw new Error(`${key}: ${chs.length} chapters in the scan, expected ${total}`);
  const text = (t: string) =>
    quotes(t)
      .replace(/ ?— ?/g, "—")
      .replace(/(^|\s)([A-Z])([A-Z]+)(?=[\s,.;:]|$)/, (m, a: string, b: string, c: string) => (c.length > 0 && m.length < 14 ? a + b + c.toLowerCase() : m)) // the small capitals of a paragraph's first word
      .replace(/([a-z]),(?=[a-z])/g, "$1, ") // a space the OCR lost
      .replace(/([.,;:])[?!]+(?=['"’”)]?(\s|$))/g, "$1") // a footnote figure read as "?" or "!" after a stop
      .replace(/\b(i|e)\.(e|g)\./g, "$1. $2.") // the book's own spacing, "i. e.", "e. g."
      .replace(/ +/g, " ")
      .replace(/ ?\n ?/g, "\n")
      .trim();
  const book = chs.map((c) => {
    balance(c.verses, (t) => t);
    return { title: sp.title(c.head, c.title), verses: c.verses.map((v) => text(v.join(" "))).filter(Boolean) };
  });
  const failed: string[] = [];
  const fail = (m: string) => {
    if (!process.env.LENIENT) throw new Error(m);
    failed.push(m);
  };
  // footnotes the page layout did not give away
  for (const start of sp.dropVerses ?? []) {
    const hits = book.flatMap((c) => c.verses.filter((v) => v.startsWith(start)).map((v) => ({ c, v })));
    if (hits.length !== 1) {
      fail(`${key}: note "${start}" found ${hits.length} times`);
      continue;
    }
    hits[0].c.verses.splice(hits[0].c.verses.indexOf(hits[0].v), 1);
  }
  if (sp.read) {
    // "old|new": old stands once in the whole book; "*old|new": every place (at least one). "\n" is a line break.
    let n = 0;
    for (const row of sp.read.split("\n")) {
      if (!row.trim() || row.startsWith("#")) continue;
      if (row.startsWith("!")) {
        // "!first|next|p1 ¶ p2 …": the paragraphs from the one starting "first" up to the one starting "next", as the page
        // has them (where the base scan lost or scrambled whole lines)
        const [a, b, text] = row.slice(1).split("|");
        const c = book.find((ch) => ch.verses.some((v) => v.startsWith(a)));
        const i = c?.verses.findIndex((v) => v.startsWith(a)) ?? -1;
        const j = c?.verses.findIndex((v, k) => k > i && v.startsWith(b)) ?? -1;
        if (!c || i < 0 || j < 0 || !text) {
      fail(`${key}: range "${a}" … "${b}" not found`);
      continue;
    }
        c.verses.splice(i, j - i, ...text.split(" ¶ ").map((t) => t.replace(/\\n/g, "\n")));
        n++;
        continue;
      }
      if (row.startsWith("=")) {
        // "=start|text": the paragraph that starts so, as the page has it (where the vote left a passage too broken to mend word by word)
        const [start, text] = row.slice(1).split("|");
        const hits = book.flatMap((c) => c.verses.map((v, i) => ({ c, i, v })).filter((x) => x.v.startsWith(start)));
        if (hits.length !== 1 || !text) {
      fail(`${key}: paragraph "${start}" found ${hits.length} times`);
      continue;
    }
        hits[0].c.verses[hits[0].i] = text;
        n++;
        continue;
      }
      if (/^[+^]/.test(row)) {
        // "+start": this paragraph runs on from the one before ("^start": on a new line, as verse)
        const start = row.slice(1);
        const hits = book.flatMap((c) => c.verses.map((v, i) => ({ c, i, v })).filter((x) => x.i > 0 && x.v.startsWith(start)));
        if (hits.length !== 1) {
      fail(`${key}: paragraph "${start}" found ${hits.length} times`);
      continue;
    }
        const { c, i } = hits[0];
        c.verses.splice(i - 1, 2, c.verses[i - 1] + (row[0] === "+" ? " " : "\n") + c.verses[i]);
        n++;
        continue;
      }
      const all = row.startsWith("*");
      const [bad, good] = row.replace(/^\*/, "").split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|")); // ("¦" stands for a "|" in the text)
      if (good === undefined) {
      fail(`${key}: bad row ${row}`);
      continue;
    }
      let found = 0;
      for (const c of book) {
        for (let i = 0; i < c.verses.length; i++) {
          const k = c.verses[i].split(bad).length - 1;
          if (k) c.verses[i] = c.verses[i].split(bad).join(good);
          found += k;
        }
      }
      if (all ? found < 1 : found !== 1) {
      fail(`${key}: "${bad}" found ${found} times`);
      continue;
    }
      n++;
    }
    console.log(`${key}: ${n} readings from the page images`);
    for (const m of failed) console.log("FAILED", m);
  }
  for (const b of sp.books) {
    const part = book.slice(b.from, b.from + b.count);
    for (const [i, c] of part.entries()) await writeChapter(sp.work, sp.version, b.id, i + 1, c.verses.map((t, k) => ({ v: String(k + 1), t })), undefined, c.title);
    console.log(`${sp.work.padEnd(26)} ${b.id.padEnd(22)} ${String(part.length).padStart(3)} chapters ${String(part.reduce((n, c) => n + c.verses.length, 0)).padStart(6)} verses   ${part.slice(0, 2).map((c) => c.title).join(" | ")}`);
  }
}

/** Otto: readings from the page images of the 1925 scan (data/raw/psychology/otto-doubts.txt and a sweep for misreads all the OCRs share). */
const OTTO_READ = String.raw`
# ── chapter openings (a large initial and small capitals) ──
Ir is essential to every|It is essential to every
'Horiness' "—|'Holiness'—
Ir follows from what|It follows from what
Ir is not only the more|It is not only the more
Ir is one thing merely|It is one thing merely
'Bur that is an impertinence|'But that is an impertinence
Tur non-rational which|The non-rational which
(I atve here|(I give here
Axruouan it could|Although it could
# ── pages 25–75 ──
*mysteriwm|mysterium
*tremendwm|tremendum
*nwminous|numinous
*&e.|&c.
rd dppnrov,|τὸ ἄρρητον,
com- 'prised|comprised
the Greek aytos and|the Greek ἅγιος and
*&y.os,|ἅγιος,
gadésh, to which|qādôsh, to which
(qadésh,|(qādôsh,
'qaddsh'|'qādôsh'
The Hebrew higdish|The Hebrew hiqdīsh
deipa mavikév|δεῖμα πανικόν
not even the emperor|not even to the emperor
'grdsen', and 'grdsslich'|'gräsen', and 'grässlich'
(graven)|(grauen)
as dpy% Oo,|as ὀργὴ θεοῦ,
The épy7 Ocoo|The ὀργὴ Θεοῦ
*épy%|ὀργή
*épy#|ὀργή
*dpy7|ὀργή
*dpyj|ὀργή
*dpy4|ὀργή
super-natural, e. numinous|super-natural, i. e. numinous
Hssat sur|Essai sur
(Oérepov, anyad|(θάτερον, anyad
(éméxewva)|(ἐπέκεινα)
(€méxewva)|(ἐπέκεινα)
the ém€xeiva|the ἐπέκεινα
'sinyam' and the 'stnyata'|'sūnyam' and the 'sūnyatā'
tiherweltlich|überweltlich
that ¢s in very|that is in very
'dmaireio Oar' and 'dmorpérev'|'ἀπαιτεῖσθαι' and 'ἀποτρέπειν'
(jcvxfa)|(ἡσυχία)
the Jiadna by Isvaras prasdada|the Jñāna by Iśvaras prasāda
de:vés|δεινός
devvds|δεινός
decvds|δεινός
Toaag Ta Seva, Kovdey dvOpadmov Sewvdrepov TéXeEt.|πολλὰ τὰ δεινά, κοὐδὲν ἀνθρώπου δεινότερον πέλει.
ungehewer|ungeheuer
'@éuBos'|'θάμβος'
fiihlt er tief|fühlt er tief
idea w, when y|idea x, when y
opposite of 'reason'|opposite side of 'reason'
Ls spukt|Es spukt
# ── pages 76–100 ──
gdddsh or sanctus|qādôsh or sanctus
iiberweltlich|überweltlich
augustus and oepvos|augustus and σεμνός
than ceprés,|than σεμνός,
ceBacrés|σεβαστός
*cepvds|σεμνός
point of Born extinguishing|point of extinguishing
Yahweh isin His|Yahweh is in His
(as ed¢npeiy in Greek)|(as εὐφημεῖν in Greek)
practice of eddnpia,|practice of εὐφημία,
as any music In this|as any music can. In this
the daiuwv or|the δαίμων or
preponderates "over|preponderates over
# ── pages 101–128 ──
chapter xii, where|chapter xlii, where
its inewplicable|its inexplicable
'Jesus's faith in God the fatherhood of God'|'Jesus's faith in the fatherhood of God'
term' of dyuo,|term' οἱ ἅγιοι,
the doy) Ocod with|the ὀργὴ Θεοῦ with
St. Paul, g. Romans|St. Paul, e. g. Romans
all all'.|all in all'.
absorbs @és and (a7,|absorbs φῶς and ζωή,
mveiua|πνεῦμα
(émiorHun)|(ἐπιστήμη)
drdOea|ἀπάθεια
# ── pages 129–156 ──
'enthusiasm' (évOovord¢ecba.)|'enthusiasm' (ἐνθουσιάζεσθαι)
the opyn, hypostatized|the ὀργή, hypostatized
dmdé@eva|ἀπάθεια
The da:pdvioy or|The δαιμόνιον or
these Jaws themselves|these laws themselves
*a priort|a priori
animism', e. in the|animism', i. e. in the
in' universal animism'|in 'universal animism'
butsimply|but simply
over usin the|over us in the
[Johann Arndt, 1555-1621; Gottfried Arnold, 1666-1697; Philipp Jacob Spener, 1635-1705: the last-named was one of the founders of 'Pietism' in Germany. (Trans.)] |
becomes the @etoy or divine|becomes the θεῖον or divine
aesthetics—to hidden substantive|aesthetics—to a hidden substantive
# ── pages 157–185, and the italics read as "w" for "u" (a sweep of the whole book) ──
not atall|not at all
proprio suo tudicio convicta|proprio suo iudicio convicta
agnoscwnt|agnoscunt
wudicio|iudicio
testimoniwm Spiritus Sancti internwm|testimonium Spiritus Sancti internum
*Discowrses|Discourses
wnausgewickelte|unausgewickelte
Hinwirkwng|Einwirkung
(WuAos &vOpwzos)|(ψιλὸς ἄνθρωπος)
metw constet|metu constet
altwm Silentiwm|altum Silentium
mysterioswm|mysteriosum
*wngehewer|ungeheuer
wnheimlich|unheimlich
the wbekén tén pachdeka|the ubekēn tēn pachdekā
*Anschawung|Anschauung
'wngeheuer'|'ungeheuer'
God wnto salvation|God unto salvation
taediwm|taedium
wnderstanding|understanding
mystervwm|mysterium
wnauswickelbar|unauswickelbar
wnelean|unclean
# ── pages 185–201 ──
Mark x. 82: kal qv Tpodyav avtovs 6 'Inaots' Kai €OapBobvro, of d& &kodovbobyrTes égo- Bodrro ('and|Mark x. 32: καὶ ἦν προάγων αὐτοὺς ὁ Ἰησοῦς· καὶ ἐθαμβοῦντο, οἱ δὲ ἀκολουθοῦντες ἐφοβοῦντο ('and
'con-geniality'|'congeniality'
(eddaipovia)|(εὐδαιμονία)
(éraxodovbodvra onpeia)|(ἐπακολουθοῦντα σημεῖα)
# ── pages 202–207 (Appendix I, Chrysostom) ──
discourses epi dxaradnrrov (De|discourses περὶ ἀκαταλήπτου (De
against the 'dvduour' who|against the 'ἀνόμοιοι' who
doctrine @edy olda as airés 6 Geds éavrov otde ('I|doctrine θεὸν οἶδα ὡς αὐτὸς ὁ θεὸς ἑαυτὸν οἶδε ('I
the idea of ro kataAymrov, and against the oixetou Aoy.opoé (i.|the idea of τὸ καταληπτόν, and against the οἰκεῖοι λογισμοί (i.
God (zeprypadew, mreptAap- Bévew).|God (περιγράφειν, περιλαμβάνειν).
in fact by single notion (viz. of dyevvnoia,|in fact by a single notion (viz. of ἀγεννησία,
God exactly' (er dxpuBetas cidéva)|God exactly' (μετ' ἀκριβείας εἰδέναι)
'whe ipsi visum|'ubi ipsi visum
call Him tov évéxppactov, tov dmepwontov Gedv, Tov adpatov, Tov axata- Anwrov, Tov viKvTa yAdrrys Sivapuy avOpwrivys, Tov trepBaivovra Ovyris Siavolas KarddnWw, Tov dveetyviacrov dyyéAots, Tov GBéarov Tois Zepapip, Tov axatavénrov Tors XepovBip, Tov adpatoy apyxais eovoias duvapeow, kal atA@s racy Th xtice.'|call Him τὸν ἀνέκφραστον, τὸν ἀπερινόητον θεόν, τὸν ἀόρατον, τὸν ἀκατάληπτον, τὸν νικῶντα γλώττης δύναμιν ἀνθρωπίνης, τὸν ὑπερβαίνοντα θνητῆς διανοίας κατάληψιν, τὸν ἀνεξιχνίαστον ἀγγέλοις, τὸν ἀθέατον τοῖς Σεραφίμ, τὸν ἀκατανόητον τοῖς Χερουβίμ, τὸν ἀόρατον ἀρχαῖς ἐξουσίαις δυνάμεσιν, καὶ ἁπλῶς πασῇ τῇ κτίσει.'
(éBpi{er S& 6 rHv oiciav airod mepepyalopevos, 714 e)|(ὑβρίζει δὲ ὁ τὴν οὐσίαν αὐτοῦ περιεργαζόμενος, 714 e)
(cvyxataBaces)|(συγκαταβάσεις)
(avOpwrivyn pivots)|(ἀνθρωπίνη φύσις)
The dxarddnrrov in this sense|The ἀκατάληπτον in this sense
the dcOévera tv AoywopOv,|the ἀσθένεια τῶν λογισμῶν,
(@drepov rod Oeiov)|(θάτερον τοῦ θείου)
sense of dxardAnrrov passes|sense of ἀκατάληπτον passes
the av@pwrivy dicts with the Geta vars as|the ἀνθρωπίνη φύσις with the θεία φύσις as
"AvOpwzos dv Gedy todumpayyoveis;" Apket yap Ta dvopara WAa THs dvolas selEau tiv trepBoArnv' avOpwros yn Kal orodds irdpywy, cap Kal ala, xdpros Kal avOos xdpTov, oxida Kal Karvos Kal patadrys (712).|Ἄνθρωπος ὢν θεὸν πολυπραγμονεῖς; Ἀρκεῖ γὰρ τὰ ὀνόματα ψιλὰ τῆς ἀνοίας δεῖξαι τὴν ὑπερβολήν· ἄνθρωπος γῆ καὶ σποδὸς ὑπάρχων, σὰρξ καὶ αἷμα, χόρτος καὶ ἄνθος χόρτου, σκιὰ καὶ καπνὸς καὶ ματαιότης (712).
# ── pages 207–213 (Appendix I, Chrysostom: its Greek, from the page images) ──
='He dwells, says St. Paul|'He dwells, says St. Paul, in an unapproachable light. Observe here the exactitude of St. Paul's expression.... For he says not merely in an incomprehensible, but (what conveys far more) in an altogether "unapproachable" light. We say "inconceivable" and "incomprehensible" of something which, though it eludes conception, does not elude all inquiry and questioning. "Unapproachable", on the other hand, means something which in principle excludes the very possibility of inquiry, which is quite inaccessible by conceptual investigation. A sea into which divers may plunge, but which they cannot fathom, would represent the merely "incomprehensible" (ἀκατάληπτον). It would only represent the "unapproachable" (ἀπρόσιτον) if it remained in principle beyond search and beyond discovery.' (p. 721.) And so too in the fourth discourse (upon Eph. iii. 8) (p. 729): Τί ἐστιν ἀνεξιχνίαστον; μὴ δυνάμενον ζητηθῆναι, οὐ μόνον δὲ μὴ δυνάμενον εὑρεθῆναι, ἀλλ' οὐδὲ ἀνιχνευθῆναι. ('What is "unsearchable"? To be beyond searching, that is, to be such as excludes not discovery only but also tracing.')
yawning (ayavés) Depth? of|yawning (ἀχανές) Depth of
(Rom. xi. 88)|(Rom. xi. 33)
connexion with this, Nowhere|connexion with this. Nowhere
there ina swoon|there in a swoon
of the acGévea dicews face|of the ἀσθένεια φύσεως face
(era roAAjs ris pplkys, p. 707)|(μετὰ πολλῆς τῆς φρίκης, p. 707)
viz. Ps. civ. 82 and|viz. Ps. civ. 32 and
'raca 4 xrlow cadeverar, dédouce, Tpepet' And|'πᾶσα ἡ κτίσις σαλεύεται, δέδοικε, τρέμει.' And
(kapev jpiv 7 Sidvo, od Th mrnGer Aug TH Ppikyn Tov cipnuévov. tpener yap Kal éxmérAnxtar 7 Wuxy émt modd Tals avo évdiatpiBovoa Oewpias)'|(ἔκαμεν ἡμῖν ἡ διάνοια, οὐ τῷ πλήθει ἀλλὰ τῇ φρίκῃ τῶν εἰρημένων. τρέμει γὰρ καὶ ἐκπέπληκται ἡ ψυχὴ ἐπὶ πολὺ ταῖς ἄνω ἐνδιατρίβουσα θεωρίαις)'
of the humansoul|of the human soul
(edxapicrd cox)|(εὐχαριστῶ σοι)
Engeln Starke,|Engeln Stärke,
Weil keiner sie ergriinden mag.'|Weil keiner sie ergründen mag.
And so with Chrysostom: this dxaréAnrrov is éxelvy paxapia oiaia a favourite|And so with Chrysostom: this ἀκατάληπτον is ἐκείνη μακαρία οὐσία—a favourite
The dxardédnrrov involves|The ἀκατάληπτον involves
He is dvwvupos, ravovupos, Spovupos;|He is ἀνώνυμος, πανώνυμος, ὁμώνυμος;
"All these doctrines|All these doctrines
(p. 601): «i€ ms amaitoin THs Olas ovolas éppyvetav Twa Kal troypapyy Kal eEnyynow, dpabets eivar THs ToLavTyS Godpias ok apvnodpcOa... Otl OVK EoTL TO dopioTov Kata THy piow erwola tur pnyatwv diadnPOjvar. eel odv Kpeirrov eat Kat tWnAdrepov Tis dvopactiKs cnpacias TO Oeiov[¦ mumen says the Latin translator] cw77 tidy ta imép Adyov te Kal Sidvorav pepabyxapev.|(p. 601): εἰ δέ τις ἀπαιτοίη τῆς θείας οὐσίας ἑρμηνείαν τινὰ καὶ ὑπογραφὴν καὶ ἐξήγησιν, ἀμαθεῖς εἶναι τῆς τοιαύτης σοφίας οὐκ ἀρνησόμεθα... ὅτι οὐκ ἔστι τὸ ἀόριστον κατὰ τὴν φύσιν ἐπινοίᾳ τινὶ ῥημάτων διαληφθῆναι. ἐπεὶ οὖν κρεῖττόν ἐστι καὶ ὑψηλότερον τῆς ὀνομαστικῆς σημασίας τὸ Θεῖον [numen says the Latin translator] σιωπῇ τιμᾶν τὰ ὑπὲρ λόγον τε καὶ διάνοιαν μεμαθήκαμεν.
by ascheme of words|by a scheme of words
in nobler form.|in a nobler form.
# ── pages 214–217 (Appendix II: the base scan lost the stanza lines of the Gita; set from the page images) ──
!Example of 'numinous' poetry|A liturgy unusually rich|Example of 'numinous' poetry. From Bhagavad-Gītā, Chapter XI (Barnett's translation slightly altered). ¶ In the Bhagavad-Gītā, Krishna, the embodiment of Vishnu—Vishnu himself in human form—instructs Aryuna in the deepest mysteries of his religion. Aryuna then desires to behold God himself in his own form, and his petition is granted. And now in Chapter XI there follows a theophany of terrific grandeur, which seeks to give a feeling of the unapproachable essence of the Divine before which the creature trembles and falls, by embodying the human and 'natural' means of terror, majesty, and sublimity. Aryuna stands in his war-chariot, about to enter the carnage of the battle against his brother Yudhishthira's enemies. Krishna is his charioteer. Aryuna tells him his request. 'Show to me thy changeless Self, Sovran of the Rule.' Krishna-Vishnu answers him: ¶ 7. Behold now, O Wearer of the Hair-Knot, the whole universe, moving and unmoving, solely lodged in this my body, and all else that thou art fain to see. ¶ 8. But for that thou canst not see Me with this thine own eye, I give thee a divine eye; behold my sovran Rule. ¶ 9. Thus speaking, Hari (i. e. Vishnu), the great Lord of the Rule, then showed to Pritha's son his sovran form supreme, ¶ 10. of many mouths and eyes, of many divine ornaments, with uplifted weapons many and divine; ¶ 11. wearing divine flower-chaplets and robes, with anointment of divine perfumes, compound of all marvels, the boundless god facing all ways. ¶ 12. If the light of a thousand suns should of a sudden rise in the heavens, it would be like to the light of that mighty being.... ¶ 14. Thereupon the Wealth-Winner (i. e. Aryuna), smitten with amazement, with hair standing on end, bowed his head, and with clasped hands spake to the God.... ¶ 17. 'I behold Thee bearing diadem, mace, and disc, massed in radiance, on all sides glistening, hardly discernible, shining round about as gleaming fire and sun, immeasurable.... ¶ 20. For this mid-space between heaven and earth and all the quarters of the sky are filled with Thee alone. Seeing this Thy fearful and wonderful form, O great-hearted one, the threefold world quakes. ¶ 21. These hosts of Suras come unto Thee; some, affrighted, praise with clasped hands. With cries of "Hail!" the hosts of Great Saints and Adepts sing to Thee hymns of abounding praise. ¶ 22. All the Spirits and Divine Powers that live in heaven and earth, in clouds and winds, in air and water, Daemons, Manes, Asuras, Saints, and Adepts, all gaze on Thee in amazement. ¶ 23. Looking upon Thy mighty form of many mouths and eyes, of many arms and thighs and feet, of many bellies, and grim with many teeth, O mighty-armed one, the worlds and I quake. ¶ 24. For as I behold Thee touching the heavens, glittering, many-hued, with yawning mouths, with wide eyes agleam, my inward soul trembles, and I find not constancy nor peace, O Vishnu. ¶ 25. Seeing Thy mouths grim with teeth, like to the fire of the last day, I recognize not the quarters of the heavens, and take no joy; Lord of Gods, home of the universe, be gracious! ¶ 26. These sons of Dhritarashtra all, with the hosts of kings, Bhishma, Drona, and the Charioteer's son yonder, and likewise the chief of our warriors, ¶ 27. hasting enter into Thy mouths grim with fangs and terrible; some, caught between the teeth, appear with crushed heads. ¶ 28. As many currents of rivers flow to meet the sea, so these warriors of the world of mankind pass into Thy blazing mouths. ¶ 29. As moths with exceeding speed pass into a lighted fire to perish, so pass the worlds with exceeding speed into Thy mouths to perish. ¶ 30. Thou devourest and lickest up all the worlds around with flaming mouths; filling the whole universe with radiance, grim glow Thy splendours, O Vishnu! ¶ 31. Relate to me who Thou art in this grim form. Homage to Thee, chief of gods; be gracious! I would fain know Thee as First Being....' ¶ Thereupon Vishnu reassumes his friendly Krishna-form. Aryuna's petition to comprehend the incomprehensible is not granted him. It is forbidden to man, as Luther says, 'to soar into the height of Majesty': he must confine himself to the Word of gracious Promise. Such a word is imparted. The tremendous chapter closes with the words which expositors take as the sum and epitome of the whole Gītā: ¶ 55. 'He who does what he does for Me alone; who is given over to Me, who is devoted to Me, void of attachment, without hatred to any born being, O son of Pandu, comes to Me.' ¶ The Numinous in Hymn and Liturgy. ¶ A comparison of two poems may indicate the difference between a merely 'rational' glorification of the Godhead and one that also prompts to a feeling of the non-rational, the numinous, in its aspect of 'mysterium tremendum'. Gellert can sing of 'The Honour of God from Nature' powerfully and finely enough—\nDie Himmel rühmen des Ewigen Ehre,\nIhr Schall pflanzt seinen Namen fort.\nHere everything is bright, rational, and intimate up to the last verse:\nIch bin Dein Schöpfer, bin Weisheit und Güte,\nEin Gott der Ordnung und Dein Heil.\nIch bin's! Mich liebe von ganzem Gemüte,\nUnd nimm an meiner Gnade teil.\nBut, beautiful as this hymn is, we do not encounter there the 'honour of God' in all its fullness. Some element is missing, and what this is we feel at once when we compare with this hymn that composed at an earlier date by E. Lange, 'To the Majesty of God':\nVor Dir erbebt der Engel Chor,\nSie schlagen Aug' und Antlitz nieder,\nSo schrecklich kommst Du ihnen vor\nUnd davon schallen ihre Lieder....\nO\nDenn Dein ist Kraft und Ruhm,\nDas Reich und Heiligtum,\nDa mich Entsetzen mir entreisset.\nBei Dir ist Majestät\nDie über alles geht,\nUnd heilig, heilig, heilig, heisset.\nThat goes farther than Gellert. And yet even here there is still something lacking, something that we find in the Song of the Seraphim in Isaiah vi. Even Lange, despite his 'numb amazement', sings ten long stanzas; the angels sing a bare two lines. And he incessantly speaks to God in the second person singular; whereas the angels speak before Yahweh in the third person.
(émateka)|(ēmātekā)
# ── pages 218–221 (Appendix III) ──
sounds foritself|sounds for itself
groaning Ha. This Hi has|groaning Hū. This Hū has
word ascarya, to|word āścarya, to
wonder (a, oh, ha)|wonder (ā, oh, hā)
An 'ds-carya'! would|An 'āś-carya' would
exclaim 'as! 4s! If|exclaim "ās! ās!". If
!This is the way It (sc. Brahman)|What, then, is the devat|This is the way It (sc. Brahman) is to be illustrated:\nWhen lightnings have been loosened:\naaah!\nWhen that has made the eyes to be closed—\naaah!—\nSo far concerning Deity (devatā).
the devatd, the Brahman? It is an d-caryam|the devatā, the Brahman? It is an ā-caryam
name dscarya, already|name āścarya, already
# ── pages 222–231 (Appendixes IV and V) ──
!A&Scaryavat paSyati|rutva 'pyenam|Āścaryavat paśyati kaścid enam.\nĀścaryavad vadati tathaiva cānyaḥ.\nĀścaryavac cainam anyaḥ śrinoti.\nŚrutvā 'pyenam veda na caiva kaścit.
rutva 'pyenam veda na caiva kaScit. The sound|The sound
render A3caryam by|render Āścaryam by
the Gita (2. 25) designates the Atman the 'acintya'|the Gītā (2. 25) designates the Ātman the 'acintya'
presence of 'ascaryam'|presence of 'āścaryam'
The Greek daipwy is|The Greek δαίμων is
the dapdviov, that|the δαιμόνιον, that
suggests Sapdnov is|suggests δαιμόνιον is
terminology raksds is|terminology rakṣás is
gives rdksas (the|gives rákṣas (the
than is raksds;|than is rakṣás;
'god' become wvedua and|'god' become πνεῦμα and
'ruach' and veda into|'ruach' and πνεῦμα into
is évepyctoOa:, and on his side the man, the évepyovpevos,|is ἐνεργεῖσθαι, and on his side the man, the ἐνεργούμενος,
'fire', and veda, cannot|'fire', and πνεῦμα, cannot
(das géttliche)|(das göttliche)
personal '/3vara' of India|personal 'Īśvara' of India
as 'antaryamin', the immanent|as 'antaryāmin', the immanent
an antaryamin in full|an antaryāmin in full
# ── lines archive.org's OCR of the base scan lost (data/raw/psychology/otto-gaps.txt), put back from the two witnesses, which agree ──
the wildest mystics. dogma and doctrine|the wildest mystics. It is rather that Orthodoxy found in the construction of dogma and doctrine
will find out, anything else,|will find out, I think, what I mean. It cannot be expressed by means of anything else,
balance and coherence reason suggestive;|balance and coherence of an essay, but nothing unaccountable, and for that very reason suggestive;
by translating it: haunting presence|by translating it: 'the places haunted by Thy majesty'. The Shekinah is properly the haunting presence
they had not course, true that|they had not honoured God, they had had knowledge of Him. It is, of course, true that
such work of from him?|such work of Christ, awake in us also, in us who stand so remote in time from him?
# ── pages 230–256 (Appendixes VI–XI) ──
The old word Fret (a|The old word freit (a
knowledge. This the most serious|knowledge. This is the most serious
antagonism to God-—to pass|antagonism to God—is to pass
of the word, e. something|of the word, i. e. something
these limits, g. the walking|these limits, e. g. the walking
Scriptures as'a whole|Scriptures as a whole
As regards the narratives of 'Empty Tomb,|As regards the narratives of the 'Empty Tomb',
I rake these lines' from|I take these lines from
# ── a sweep of the whole book for misreads every OCR shared (words found in no dictionary, stray marks) ──
commonly done.}|commonly done.
alone really 7s, while|alone really is, while
there 7s any such meaning|there is any such meaning
in religion there 7s very much|in religion there is very much
on pp. 9ff., 52 ff.)|on pp. 9 ff., 52 ff.)
an ¢mpossible task|an impossible task
trepidation and fear,'}|trepidation and fear.'
the 'qadosh' of the Old|the 'qādôsh' of the Old
that épy7 of the numen|that ὀργή of the numen
it isnot. Only|it is not. Only
aught of it.'}|aught of it.'
Spener and Arnold} have|Spener and Arnold) have
the terms gadésh, sanctus, &ytos, holy|the terms qādôsh, sanctus, ἅγιος, holy
before retlection has|before reflection has
the enigmatical word 'aswra'|the enigmatical word 'asura'
such an@ priore knowledge|such an a priori knowledge
we have an@ priori notion|we have an a priori notion
feeleth (spiiret)|feeleth (spüret)
a purerreligious judgement|a purer religious judgement
the cosmie system|the cosmic system
a bafiling 'exception'|a baffling 'exception'
inexpressible—an dppnrov or ineffubile—in|inexpressible—an ἄρρητον or ineffabile—in
respond toit.|respond to it.
But if wemay make|But if we may make
personal insuflicieney and|personal insufficiency and
because it isso primary|because it is so primary
realist not toexplainit away|realist not to explain it away
'feeling of depen- dependence'|'feeling of dependence'
here too onr attempted|here too our attempted
is the emdt of Yahweh|is the emāt of Yahweh
corresponding term in ceBaorés.|corresponding term in σεβαστός.
the title ceBaords (augustus)|the title σεβαστός (augustus)
call a man oeBacrés was|call a man σεβαστός was
This opy# is thus|This ὀργή is thus
Mysticism in allits forms, however otherwise various incontent.|Mysticism in all its forms, however otherwise various in content.
(gruseln, griisen)|(gruseln, gräsen)
India: brahmdn is|India: brahmán is
while bréhman is|while bráhman is
personal Brahma; while|personal Brahmá; while
nune tibi lugeo|nunc tibi lugeo
exalts us, cireumscribes and|exalts us, circumscribes and
Now sucha theory|Now such a theory
(viz. secual love)|(viz. sexual love)
as the swmmum bonum|as the summum bonum
bearing soimmediate an|bearing so immediate an
declining the réle of|declining the rôle of
(conjidere, fiducia)|(confidere, fiducia)
an 'It' rather thana' He'|an 'It' rather than a 'He'
# ── paragraphs the layout pass broke ──
+what Goethe tries to describe
+deeply-felt religious experience
+feeling is presented and evoked
+thirds, its pauses
+and syncopations, and its rise
+astonishing semi-tones,
+which render so well the sense
^Flood-gate of the deeper heart
an Italian.' 2|an Italian.'
# ── from the 60-verse sample ──
affective state. We have now|affective state.' We have now
`;

/**
 * otto: Rudolf Otto, The Idea of the Holy, tr. John W. Harvey, third impression, revised with additions (Oxford, 1925).
 * Base: archive.org ideaofholy0000rudo_t8y9 (1925); witnesses: ideaofholy0000rudo_c9v1 (the 1923 first impression) and
 * ideaofholyinquir0000otto_k1y1 (the 1929 revised text in a later printing), both of the same stereotype setting.
 * Every doubt of the vote was read on the page images (OTTO_READ); the book's Greek, Sanskrit and German are set from
 * the page images; lines the base OCR lost were put back from the witnesses (otto-gaps.txt). Appendix XII (a table of
 * contents of Otto's German essays) and the translator's notes are left out.
 */
/** Underhill: readings from the page images of the 1930 scan (data/raw/psychology/underhill-doubts.txt, underhill-gaps.txt and a sweep for misreads all the OCRs share). */
const UNDERHILL_READ = String.raw`
`;

/**
 * The 1930 scan (600 dpi, from the Digital Library of India): its running heads stand above the text, at times read
 * as two lines (title and page number); its footnotes and its verse quotations are both set in small type, so a
 * footnote is a block of small type closely set at the foot of the page after a wider space, and the chapter's first
 * line beside its large initial is taken as a paragraph's start.
 */
function underhillLines(ls0: DLine[], step: number): DLine[] {
  let ls = ls0.filter((l) => l.top >= 300);
  // a running head the scan set lower (the first line, short, a wide space above the text)
  if (ls.length > 1 && ls[0].top < 450 && ls[0].t.length < 45 && ls[1].top - ls[0].top > step * 1.3 && !/^\W{0,3}CHAPTER\b|^CONCLUSION$/.test(ls[0].t)) ls = ls.slice(1);
  const long = ls.filter((l) => l.t.length > 40);
  const margin = median(long.map((l) => l.x).filter((x) => x <= median(long.map((l) => l.x))));
  // footnotes
  const hBody = median(ls.map((l) => l.h));
  for (let k = 1; k < ls.length; k++) {
    if (ls[k].top - ls[k - 1].top < step * 1.12) continue;
    const rest = ls.slice(k);
    if (!rest.slice(1).every((l, j) => l.top - rest[j].top < step * 0.87)) continue;
    const small = rest.length > 1 ? median(rest.map((l) => l.h)) < median(ls.slice(0, k).map((l) => l.h)) * 0.88 : rest[0].h < step * 0.82 || rest[0].h < hBody * 0.82;
    if (!small) continue;
    const verse = rest.every((l) => l.t.length < 55 && l.x - margin > 50) && !/^[*»^°'‘’1-9IJ§†‡>]{1,2}\s/.test(rest[0].t);
    if (verse) continue;
    if (process.env.SHOW_NOTES) console.log("NOTE", ls[0].page, rest.length, rest[0].t.slice(0, 70));
    ls = ls.slice(0, k);
    break;
  }
  // the large initial: the first word joined again ("T he" → "The"), the line taken as set in, the lines beside it as at the margin
  const cap = ls.findIndex((l) => l.h > step * 1.8 && l.t.length > 20);
  if (cap >= 0) {
    const c = ls[cap];
    ls = ls.map((l, k) =>
      k === cap ? { ...l, x: margin + 90, t: l.t.replace(/^([A-Z]) (?=[A-Za-z])/, "$1") } : k > cap && l.top < c.top + c.h + step * 0.5 && l.x > margin + 150 ? { ...l, x: margin } : l,
    );
  }
  return ls;
}

const SCANS: Record<string, ScanSpec> = {
  underhill: {
    work: "mysticism-underhill",
    version: "underhill-1930",
    base: "in.ernet.dli.2015.24525",
    baseFile: "2015.24525.Mysticism--Ed12_djvu.xml",
    witnesses: [
      { name: "16th edition (London, 1948)", id: "mysticism0000evel_d4d6" },
      { name: "16th edition (New York, Dutton)", id: "mysticism0000evel_n4o3" },
      { name: "12th edition (New York, Dutton)", id: "mysticism0000evel_s2q6" },
      { name: "3rd edition (1912)", id: "mysticismstudyin0000evel_w8a5", weight: 0.5 },
    ],
    firstPage: 25,
    start: /^CHAPTER I$/,
    stop: /^APPENDIX$/,
    head: /^\W{0,3}CHAPTER [IVXLHl1]+\.?$|^CONCLUSION$/,
    skipPages: [187, 188],
    pageLines: underhillLines,
    books: [
      { id: "part-1", from: 0, count: 7 },
      { id: "part-2", from: 7, count: 10 },
      { id: "conclusion", from: 17, count: 1 },
    ],
    read: UNDERHILL_READ,
    title: (head, lines) => (/CONCLUSION/.test(head) ? "Conclusion" : titleCase(lines.join(" ").replace(/[.?!]$/, ""))),
  },
  otto: {
    work: "idea-of-the-holy",
    version: "harvey-1925",
    base: "ideaofholy0000rudo_t8y9",
    witnesses: [
      { name: "1929 text (9th impression, 1943)", id: "ideaofholyinquir0000otto_k1y1" },
      { name: "1923 (1st impression)", id: "ideaofholy0000rudo_c9v1" },
    ],
    start: /^CHAPTER I$/,
    stop: /^APPENDIX XII$/,
    head: /^\W{0,3}(CHAPTER|APPENDIX)[.,]? ?[IVXL]+\.?$/,
    books: [
      { id: "idea-of-the-holy", from: 0, count: 21 },
      { id: "idea-of-the-holy-appendixes", from: 21, count: 11 },
    ],
    dropVerses: ["ee% x", "? Op. cit., p. 53", "u This is the point of view", "i. e. they are merely 'numinous", "Luther's amplification of the First Commandment", "Works, ed. Denifle, p. 49"],
    read: OTTO_READ,
    title: (head, lines) => titleCase(lines.join(" ").replace(/^\d+\. /, "").replace(/[.?!]$/, "")).replace(/ Part (I+)$/i, ", Part $1").replace(/\ba Priori\b/, "a priori"),
  },
};

const ALL: Record<string, () => Promise<void>> = {
  ...Object.fromEntries(Object.entries(SPECS).map(([k, s]) => [k, () => run(s)])),
  ...Object.fromEntries(Object.entries(SCANS).map(([k, s]) => [k, () => scanBook(k, s)])),
};

async function main() {
  const want = process.argv.slice(2);
  // scanned books not yet proofread run only when named
  const READY = new Set(["otto"]);
  for (const [name, fn] of Object.entries(ALL)) if (want.length ? want.includes(name) : !(name in SCANS) || READY.has(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

