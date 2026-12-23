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
 *   underhill    Evelyn Underhill, Mysticism (12th edition, revised, 1930)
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
    // the e-text dropped a printed line here; restored from the 1914 scan (archive.org practicalmystici0000evel_k4z1, p. 2-3)
    fixes: [["if I confess pears to cover", "if I confess at the outset that I have discovered a definition which to me appears to cover"]],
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
// its word doubts were read on the page images: each reading taken from them is a row in the book's READ table.

const IA_TXT = (id: string, file = `${id}_djvu.txt`) => cached("psychology/scans", `${id}.txt`, `https://archive.org/download/${id}/${encodeURIComponent(file)}`).then((t) => t.replace(/\r/g, ""));
const IA_XML = (id: string, file = `${id}_djvu.xml`) => cached("psychology/scans", `${id}_djvu.xml`, `https://archive.org/download/${id}/${encodeURIComponent(file)}`);

/** A lower-case word (or a closing quotation mark) and a comma, then a function word with a capital: a full stop read as a comma. */
const STOP_COMMA = /([a-z]['’"”)]?|['’"”)]),\s(And|A|An|The|Of|In|To|Is|It|That|This|Which|With|For|As|By|On|At|Or|But|Not|Be|Its|We|Our|From|Are|Was|Has|Have|There|These|Such|So|If|When|What|All|No|One|Only|Yet|Even|More|Than|Here|Now|Then|Thus|Hence|Again|Let|Every|Nor|Neither|Indeed|Further|Moreover|Certainly|Nay|Whereas|While|Where|They|Their|Them|Some|Many|Much|Our|Its)\b/g;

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
  /** A line of verse, where the scan's layout says so better than the general rule (set in from the margin, short). */
  poem?: (l: DLine, para: boolean) => boolean;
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
      .filter((l) => !(l.t.length < 12 && xs0.length && l.x > Math.max(...xs0) + 500) || sp.head.test(l.t) || sp.stop.test(l.t))
      .filter((l) => l.h >= step * 0.45 || /[a-z]{4}/.test(l.t)) // specks and stains (a short word in small letters, like 'ashes.', stands low)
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
    // the left margin: from the full-measure lines (a page mostly of verse has few of them)
    const full = ls.filter((l) => l.t.length > 48).map((l) => l.x);
    const xs = full.length >= 3 ? full : ls.filter((l) => l.t.length > 30).map((l) => l.x);
    const margin = median(xs.filter((x) => x <= median(xs)));
    let noteHere = false;
    for (let k = 1; k < ls.length; k++) {
      const gap = ls[k].top - ls[k - 1].top;
      if (gap < step * 1.1) continue;
      const rest = ls.slice(k);
      const above = median(ls.slice(1, k).map((l, j) => l.top - ls[j].top).filter((d) => d < step * 1.3)) || step;
      // (set closer: every line, or for a block of several lines, the run of them taken together)
      const gapsRest = rest.slice(1).map((l, j) => l.top - rest[j].top);
      const close = gapsRest.every((d) => d < Math.min(step, above) * 0.95) || (gapsRest.length >= 3 && median(gapsRest) < Math.min(step, above) * 0.92 && Math.max(...gapsRest) < step * 1.1);
      const marked = /^[\d*†‡§|?!'’‘°¹²³]{1,2}\s|^[\d]\s?[A-Z]/.test(rest[0].t);
      const runOn = noteBefore && Math.abs(rest[0].x - margin) < 25 && close && rest.length >= 2 && rest.length <= 30 && rest[0].top > ls[0].top + (ls.at(-1)!.top - ls[0].top) * 0.3;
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
      // (a full stop read as a comma: a capital set well in after it still starts a paragraph)
      const ended = !before || /[.?!:;'"’”)\]—]$/.test(before.t.trim()) || before.t.length < 40 || (/,$/.test(before.t.trim()) && /^['‘"“]?[A-Z]/.test(l.t) && inBy > 40);
      const para = titleOpen || !!(l as DLine & { start?: boolean }).start || (inBy > 25 && ended && !/[-‐¬]$/.test(prev?.t ?? ""));
      titleOpen = false;
      // a line of verse: set well in from the margin, and short
      const poem = sp.poem ? sp.poem(l, para) : !para && l.x - margin > 70 && l.t.length < 58;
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
  // (not a full line of print: a scan's OCR may set a chapter's first line, beside its large initial, out of its place)
  const margin = new Set([...perLine].filter(([l, c]) => c.n >= 2 && c.extra / c.n >= 0.5 && L[l].t.length < 40).map(([l]) => l));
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
      .replace(/([.,;:'’])[1-9?!]*_(?=\s|$)/g, "$1") // a footnote figure and a speck, read as "1_", "?_"
      .replace(/(?<=\w)_(?=\s|$)/g, "")
      .replace(/\b(i|e)\.(e|g)\./g, "$1. $2.") // the book's own spacing, "i. e.", "e. g."
      .replace(/ +/g, " ")
      .replace(/ ?\n ?/g, "\n")
      .trim();
  const book = chs.map((c) => {
    balance(c.verses, (t) => t);
    const vs = c.verses.map((v) => text(v.join(" "))).filter(Boolean);
    // this face's full stop is often read as a comma (stop.comma): before a new paragraph, and before a sentence's
    // first word (a common function word set with a capital, outside verse); each change is logged
    for (let i = 0; i < vs.length; i++) {
      if (i + 1 < vs.length && /[a-z]['’"”)]?,$/.test(vs[i]) && /^['‘"“(]?[A-Z]/.test(vs[i + 1])) vs[i] = vs[i].replace(/,$/, ".");
      if (vs[i].includes("\n")) continue;
      vs[i] = vs[i].replace(STOP_COMMA, (m, a: string, b: string, at: number, all: string) => {
        if (b === "No" && /^No\.? ?\d/.test(all.slice(at + m.length - b.length))) return m;
        if (process.env.SHOW_STOPS) console.log("STOP", all.slice(Math.max(0, at - 30), at + m.length + 20));
        return `${a}. ${b}`;
      });
    }
    return { title: sp.title(c.head, c.title), verses: vs };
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
        hits[0].c.verses[hits[0].i] = text.replace(/\\n/g, "\n");
        n++;
        continue;
      }
      if (row.startsWith(">")) {
        // ">text|start": a paragraph of its own (a heading the layout pass lost) before the one that starts so
        const [text, start] = row.slice(1).split("|");
        const hits = book.flatMap((c) => c.verses.map((v, i) => ({ c, i, v })).filter((x) => x.v.startsWith(start)));
        if (hits.length !== 1 || !text) {
          fail(`${key}: paragraph "${start}" found ${hits.length} times`);
          continue;
        }
        hits[0].c.verses.splice(hits[0].i, 0, text.replace(/\\n/g, "\n"));
        n++;
        continue;
      }
      if (row.startsWith("/")) {
        // "/text": a new paragraph starts at text (where the layout pass ran two paragraphs together)
        const at = row.slice(1);
        const hits = book.flatMap((c) => c.verses.map((v, i) => ({ c, i, v })).filter((x) => x.v.split(at).length === 2 && !x.v.startsWith(at)));
        if (hits.length !== 1) {
          fail(`${key}: split "${at}" found ${hits.length} times`);
          continue;
        }
        const { c, i, v } = hits[0];
        const k = v.indexOf(at);
        c.verses.splice(i, 1, v.slice(0, k).trimEnd(), v.slice(k));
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
*gadésh|qādôsh
*qadésh|qādôsh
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
call Him tov évéxppactov, tov dmepwontov Gedv, Tov adpatov, Tov axata- Anwrov, Tov viKvTa yAdrrys Sivapuy avOpwrivys, Tov trepBaivovra Ovyris Siavolas KarddnWw, tov dveetyviacrov dyyéAots, Tov GBéarov Tois Zepapip, Tov axatavénrov Tors XepovBip, Tov adpatoy apyxais eovoias duvapeow, kal atA@s racy Th xtice.'|call Him τὸν ἀνέκφραστον, τὸν ἀπερινόητον θεόν, τὸν ἀόρατον, τὸν ἀκατάληπτον, τὸν νικῶντα γλώττης δύναμιν ἀνθρωπίνης, τὸν ὑπερβαίνοντα θνητῆς διανοίας κατάληψιν, τὸν ἀνεξιχνίαστον ἀγγέλοις, τὸν ἀθέατον τοῖς Σεραφίμ, τὸν ἀκατανόητον τοῖς Χερουβίμ, τὸν ἀόρατον ἀρχαῖς ἐξουσίαις δυνάμεσιν, καὶ ἁπλῶς πασῇ τῇ κτίσει.'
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
the terms qādôsh, sanctus, &ytos, holy|the terms qādôsh, sanctus, ἅγιος, holy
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
# ── second review (Fable): causes, each swept over the whole book ──
# a full stop read as a comma is now mended in the code (STOP_COMMA); these are the places where the comma is right
# footnotes the layout pass let through (the Psalm note on p. 154, Luther's Table-Talk note on pp. 142–143)
Sanskrit. Ps. xxvi. 8: 'the place where Thine honour dwelleth' by translating it: Asura|Sanskrit. Asura
learned. Or. A particularly striking passage is the following from Luther's Table- Talk (Wei. v. 5820):|learned. Or,
'The knowledge of God is impressed upon the mind of every man by God. Under the sole guidance of nature all men know that God is—without any acquaintance with the arts or sciences; and this is divinely imprinted upon all men's minds. There has never been a people so wild and savage that it did not believe that there is some divine power that created all things. And thus it is that Paul says: "the invisible things of God from the creation of the world are clearly seen, being understood by the things that are made, even His eternal power and Godhead." Wherefore all the Gentiles knew that there is a God, however much they were Epicureans, however much they maintained that there is no God. Did they not confess God's being in that very denial of Him? For no one can deny that of which he has no knowledge. Wherefore, although men have all their lives long been occupied in the greatest sins and crimes and have lived just as though there were no God, yet they have never been able to cast forth from their minds the conscience that testifies and affirms that God is. And although that conscience has been overborne for a time by evil and perverse opinions, yet it comes back to convict them in their life's final breath.' |
+where resistance is offered to the new teaching
+124):',.. Something
(p. 124):',.. Something|(p. 124): '... Something
# shared misreads, every place
*nwmen|numen
*mumen|numen
*se/f-|self-
# double quotation marks the OCR made of a single mark and a footnote figure
'divination' "—would|'divination'—would
'have faith' "—these|'have faith'—these
created (sing.) "'gods" heaven|created (sing.) "gods" heaven
call the "'daemonic", does|call the "daemonic", does
='Our usual Prayers and Hymns|'Our usual Prayers and Hymns confine themselves to the region which I call the "rational". They lack that element which I call the non-rational or the "numinous". But this is the other half of religion, its profounder and more mysterious background and basis. Yet only seldom has hymnody hitherto done justice to it. Consequently we are very deficient in the great and impressive "Hymns of Reverence", the hymns of the (grammatical) third person, and our hymns are almost entirely in the second person, "Thou", not "He". Now there is something lacking in this constant, direct, obvious mode of accosting God in the second person singular. The Seraphim in Isaiah vi do not venture on such an address, and many a glorious Ekteny and Litany of the older Liturgies follows their example. The creature is simply unable to stand face to face with the Eternal without interruption; his vision cannot bear the perpetual sight of Holiness without an occasional screen. He needs sometimes the oblique as well as the straight, frontal approach, the indirect relationship with face half averted and covered, as well as the direct; and consequently his utterance should not be so continually in the form of an address to God as to exclude prayerful and thoughtful discourse about Him. The same holds good of prayer in general, not merely of hymns. "Third person" hymns in this sense are not necessarily less, but under certain conditions may even be more genuine and first-hand utterances than those which address God as "Thou". There is a further consequence. It is often thought that the designations of deity in impersonal, neuter terms ("It"), rather than in terms of person and masculine pronoun ("He", "Thou"), are too poor and too pale to gain a place in our Christian thought of God. But this is not always correct. Frequently such terms indicate the mysterious overplus of the non-rational and numinous, that cannot enter our "concepts" because it is too great and too alien to them; and in this sense they are quite indispensable, even in hymns and prayers. It is a defect in our devotional poetry that it hardly knows any other image for the eternal mystery of the Godhead than those drawn from social intercourse and personal relationship, and so it tends to lose sight of just the mysterious transcendent aspect of deity. Assuredly God is for us "Thou" and a Person. But this Personal character is that side of His nature which is turned man-ward—it is like a "Cape of Good Hope", jutting out from a mountain range which, as it recedes, is lost to view in the "tenebrae aeternae"—only to be expressed by the suspension of speech and the inspiration of sacred song.'
# the rest of the reviewer's list, read on the page images
becomes the the holy|becomes the holy
absolute reason', St. John|absolute reason'. St. John
miracle-or other|miracle- or other
*Gefiihle|Gefühle
Kantisch- Fries' sche|Kantisch-Fries'sche
# ── from the second 60-passage sample and the word sweep that followed it ──
levels,' miracle'|levels, 'miracle'
'Aristotelians',:|'Aristotelians'.
*dawnting|daunting
state of death,' the|state of death, the
Bhagavad- Ghita, ch. 11!|Bhagavad-Ghita, ch. 11
Glawbenslehre|Glaubenslehre
'shudder'. Butalike|'shudder'. But alike
das Gefihl|das Gefühl
pace Ritsch],|pace Ritschl,
*von Kast]|von Kastl
# ── third review (Fable, 24 whole verses of chs 4–5): the classes swept through the whole book, each place read on the page ──
# a full stop read as a comma before an opening quote (the other ', 'Capital' places are commas on the page)
in terms of feeling, 'Its nature|in terms of feeling. 'Its nature
by inverted commas, 'Religious dread'|by inverted commas. 'Religious dread'
(St. John iv. 42),|(St. John iv. 42).
# a reference's full stop read as a comma
(John iv, 24)|(John iv. 24)
xiii, 21 ('Let not|xiii. 21 ('Let not
Republic, li, 382 E|Republic, ii. 382 E
Zeph.i. 7|Zeph. i. 7
# footnote figures read as quotes
religious humility.'|religious humility.
passing into it.' 3. The Element|passing into it. 3. The Element
movement, "excitement, activity|movement, excitement, activity
# an opening quote set against the word before it, or a speck read as one
paradoxes of the' faith in God|paradoxes of the 'faith in God
the 'bottom' or' ground of the soul'|the 'bottom' or 'ground of the soul'
at the' same time so puzzling|at the same time so puzzling
goal of the' religions of redemption|goal of the 'religions of redemption
are the' shamanistic' ways|are the 'shamanistic' ways
refer him to' the nature|refer him to the nature
the 'ὀργή' or' Wrath'|the 'ὀργή' or 'Wrath'
in a single' harmony of contrasts'|in a single 'harmony of contrasts'
the 'void and 'emptiness'|the 'void' and 'emptiness'
personal '1', as something|personal 'I', as something
# short words the vote left out, and words it put in from a footnote or twice
But priori from within|But a priori from within
obscure priori cognition|obscure a priori cognition
In the first place, is patent|In the first place, it is patent
state of mind, which features|state of mind, in which features
extend in this still living circles|extend in widening circles
this impulsion sion of the mind|this impulsion of the mind
# section numerals (I, II) are left out, as the layout pass leaves the others
I Devotional Silence may|Devotional Silence may
# section headings: each a paragraph of its own
4, The 'Wholly Other'.|4. The 'Wholly Other'.
/We said above that the nature of the numinous
/1. The Element of Awefulness.
/2. The element of 'Overpoweringness'
/3. The Element of 'Energy' or Urgency.
/4. The 'Wholly Other'.
/We have already met that strange
/It may serve to make the essential
/3. Means by which the Numinous
/In the arts nearly everywhere
# ── the full read against the page images (Dec 23: four readers, every verse of chs 1–21 and Appendixes I–XI) ──
# C1:1 n24
sound and smoke'!;—where|sound and smoke';—where
# C1:4 n26
anti- Rationalists|anti-Rationalists
# C4:10 n39
crudely naive and primordial|crudely naïve and primordial
# C4:10 n39
their original naiveté and|their original naïveté and
# C4:15 n42
of a naive analogy from|of a naïve analogy from
# C4:15 n42
But naive as it may be|But naïve as it may be
# C4:17 n42
non-or super-natural|non- or super-natural
# C4:33 n47
he calls 'daemonic',|he calls 'daemonic'.
# C5:11 n51-n52
specified the peculiar element of 'dread'|specified the peculiar feeling-element of 'dread'
# C6:5 n56
by formula, adjuration|by formula, ordination, adjuration
# C6:6 n57
And is still more instructive|And it is still more instructive
# C6:10 n59
Schleiermacher's assertion 'is perhaps|Schleiermacher's assertion is perhaps
# C6:11 n61: "Thus, one writes" and the quotation are paragraphs of their own
/Thus, one writes
# C6:11 n61: "Thus, one writes" and the quotation are paragraphs of their own
/For the moment nothing but an ineffable
# C6:11 n61: "Thus, one writes" and the quotation are paragraphs of their own
For the moment nothing but an ineffable|'... For the moment nothing but an ineffable
# C6:12 n61
The more I seek words to express|'... The more I seek words to express
# C6:16 n62
and in all it isa' salvation' and an absolute' fascination'|and in all it is a 'salvation' and an absolute 'fascination'
# C6:17 n62
the doctrine of Anatman|the doctrine of Anātman
# C7:1 n67 sub-heading run into the paragraph
/The Law of the Association of Feelings.
# C7:3 n67
I may react with a feeling« to an impression|I may react with a feeling x to an impression
# C7:3 n67-n68
the one feeling« dying away|the one feeling x dying away
# C7:3 n68
but rather that J pass over|but rather that I pass over
# C7:4 n68
'Epigenesis', 'Heterogony' and their like|'Epigenesis', 'Heterogony', and their like
# C7:7 n70 sub-heading run into the paragraph
/Schematization.
# C7:8 n70
And this no less true|And this is no less true
# C7:11 n72
love, and trust him'! is|love, and trust him' is
# C7:13 n73
just described—erotic' experience|just described—'erotic' experience
# C7:14 n73
called music' rationalized 'in the legitimate|called music 'rationalized' in the legitimate
# C7:14 n73 no comma printed at the line end (checked zoomed)
joy and grief, expansion|joy and grief expansion
# C8:2 n75
'creature-feeling or creature-consciousness|'creature-feeling' or creature-consciousness
# C8:2 n75
for Iam a sinful man|for I am a sinful man
# C8:3 n76
'7'w solus sanctus'|'Tu solus sanctus'
# C8:5 n77
subjective value(= beatitude)|subjective value (= beatitude)
# C8:6 n79
understanding of what 'sin' is Mere morality|understanding of what 'sin' is. Mere morality
# C8:7 n79
'annulment of mistrust "the phrase in which|'annulment of mistrust', the phrase in which
# C8:13 n83-n84 (pp. 60-61): the section after the row of asterisks is missing whole; appended here, split off by the next row (checkrows.py reports the "/" row as 0x because it only exists once this row has been applied)
'synthetic' judgement of God.|'synthetic' judgement of God. Let us look back once more from the point we have reached over the course our inquiry has so far taken. As the sub-title of this book suggests, we were to investigate the non-rational element in the idea of the divine. The words 'non-rational' and 'irrational' are to-day used almost at random. The non-rational is sought over the most widely different regions, and writers generally shirk the trouble of putting down precisely what they intend by the term, giving it often the most multifarious meanings or applying it with such vague generality that it admits of the most diverse interpretations. Pure fact in contrast to law, the empirical in contrast to reason, the contingent in contrast to the necessary, the psychological in contrast to transcendental fact, that which is known a posteriori in contrast to that which is determinable a priori; power, will, and arbitrary choice in contrast to reason, knowledge, and determination by value; impulse, instinct, and the obscure forces of the subconscious in contrast to insight, reflection, and intelligible plan; mystical depths and stirrings in the soul, surmise, presentiment, intuition, prophecy, and finally the 'occult' powers also; or, in general, the uneasy stress and universal fermentation of the time, with its groping after the thing never yet heard or seen in poetry or the plastic arts—all these and more may claim the names 'non-rational', 'irrational', and according to circumstances are extolled or condemned as modern 'irrationalism'. Whoever makes use of the word 'non-rational' to-day ought to say what he actually means by it. This we did in our introductory chapter. We began with the 'rational' in the idea of God and the divine, meaning by the term that in it which is clearly to be grasped by our power of conceiving, and enters the domain of familiar and definable conceptions. We went on to maintain that beneath this sphere of clarity and lucidity lies a hidden depth, inaccessible to our conceptual thought, which we in so far call the 'non-rational'. So that this name is for us a purely formal one, merely connoting a contrast and hence merely provisional. It has no longer any particular aptness when once we have succeeded in coming to an understanding of the way in which this hidden deep affects religion. This we attempted to hint and suggest in the ideograms of the numinous.
# C8:13 n83 split
/Let us look back once more from the point
# C9:6 n89
among naive and primitive|among naïve and primitive
# C9:6 n89
Durga, the 'great Mother'|Durgā, the 'great Mother'
# C9:6 n90
eleventh book of the Bhagavad-Gita,|eleventh book of the Bhagavad-Gītā,
# C9:8 n92
on the naive imagination|on the naïve imagination
# C9:8 n92
to-day to naive minds|to-day to naïve minds
# C9:9 n93
and many similar cases, Especially|and many similar cases. Especially
# C9:16 n96
keep silence before Him. (Habakkuk|keep silence before Him.' (Habakkuk
# C9:18 n99
(v.11)|(v. 11)
# C10:3 n101 (broken at line end; a compound)
'Godfearing' man|'God-fearing' man
# C10:8 n103
'the living God', God's 'livingness'|'the living God'. God's 'livingness'
# C10:8 n103
'passions' generally.' It is|'passions' generally. It is
# C10:10 n105
in dust and ashes' That is|in dust and ashes.' That is
# C11:4 n111-n112
destroy both soul and body in hell.|destroy both soul and body in hell.'
# C11:7 n112
none may come nigh. The|none may come nigh.' The
# C10:9 n103-n104 ("dream-" lost at the page turn)
legend and the whole world of pseudo-mysticism|legend and the whole dream-world of pseudo-mysticism
# C8:11 n82
as such—the Word', 'the Spirit'|as such—'the Word', 'the Spirit'
# C10:14 n106-n107
before the open grave and before Him,'|before the open grave and before Him.'
# C11:8 n112-n113
horror of Heimarmené or Destiny|horror of Heimarmenē or Destiny
# C11:9 n113
so alien te the rationalist|so alien to the rationalist
# C11:12 n114
Discourses upon Religion):|Discourses upon Religion:
# C11:14 n115
and there omnipotence. here the futility|and there omnipotence; here the futility
# C11:15 n117
ibi nihil velis. Sometimes|ibi nihil velis.' Sometimes
# C11:18 n118
There too Basar, the flesh|There too Bāsār, the flesh
# C12:2 n121
as their battle-cries, Plato did|as their battle-cries. Plato did
# C12:3 n122
for all to understand,'!,|for all to understand.'
# C12:5 n123
his treatise De Iva Dei|his treatise De Ira Dei
# C12:9 n125
et maiestate'! (an assumption|et maiestate' (an assumption
# C12:12 n126
devour thee up. 'For God|devour thee up.' 'For God
# C12:12 n127 (paragraph breaks around the displayed quotation)
/And in another place:
# C12:12 n127 (paragraph breaks around the displayed quotation)
/'Yea, He is more terrible
# C12:12 n127
payeth no heed to us 'In His majesty He is a consuming fire. 'For|payeth no heed to us.' 'In His majesty He is a consuming fire.' 'For
# C12:12 n127
/It is the absolute 'numen'
# C12:12 n126
in the 'qādôsh' of the Old Testament and|in the 'qādosh' of the Old Testament and
# C12:23 n131
Spener and Arnold)|Spener and Arnold
# C12:24 n132
Shiva and Durga worship|Shiva and Durgā worship
# C12:25 n132 (displayed quotation and its lead-in are separate paragraphs)
/And he can pray:
# C12:25 n132 (displayed quotation and its lead-in are separate paragraphs)
/'Ah, woe is me
# C12:27 n132-n133
/And again: 'The fourth
# C12:27 n132-n133
/'The fourth kind of anguish
# C12:27 n132-n133
/Once more: 'Therefore
# C12:27 n132-n133
/'Therefore He destroys
# C12:27 n132-n133
/But in our Western Mysticism
# C12:27 n133 (and C12:27 pages after: the same misreading throughout)
*Bohme|Böhme
# C12:9 n125 (new paragraph on the page)
/The passages relevant in this connexion from Luther's
# C12:19 n129
analysis of it (p. 18)|analysis of it (p. 13)
# C12:27 n134 ("!" is a footnote figure)
excellent ideograms?!|excellent ideograms?
# C12:28 n135
narrow clefts(?)|narrow clefts (?)
# C12:27 n133-n135 (same name, the other misreading)
*Béhme|Böhme
# C14:6 n142
by successive addition!|by successive addition.
# C15:1 n144
products of the naive, rudimentary|products of the naïve, rudimentary
# C15:2 n145
merely naively analogical|merely naïvely analogical
# C15:2 n145
so were the naive charms|so were the naïve charms
# C15:2 n145
too much to the naive mind|too much to the naïve mind
# C15:2 n145
effect was produced whether 'soul-powers'|effect was produced—whether 'soul-powers'
# C15:3 n146
alike to the naive mind of the savage|alike to the naïve mind of the savage
# C15:3 n147
Even the awe of the dead'|Even the 'awe of the dead'
# C15:6 n148
consequence of a naive theory|consequence of a naïve theory
# C15:6 n148
with life by the naive observer|with life by the naïve observer
# C15:8 n149
evolved out of nature-deities, nor|evolved out of nature-deities,' nor
# C15:8 n149
always the Kahin|always the Kāhin
# C15:13 n154
'Jt is not quite right here;' 'Jt is uncanny.|'It is not quite right here;' 'It is uncanny.'
# C13:3 n138
Holy One(= perfectly good)|Holy One (= perfectly good)
# C13:3 n138
'holy'(= sacrosanct)|'holy' (= sacrosanct)
# C14:5 n140
with a naive immediacy of reaction|with a naïve immediacy of reaction
# C15:21 n158
case of the naive than|case of the naïve than
# C16:1 n159 (opening quote failed to print; space left on the page)
primitive, crude', and|primitive, 'crude', and
# C16:4 n160
(5) In the second place|(b) In the second place
# C17:9 n167
naively and spontaneously concur|naïvely and spontaneously concur
# C18:8 n174
a higher TéXos, an ultimate|a higher τέλος, an ultimate
# C18:9 n175
(Urteilsvermégen)|(Urteilsvermögen)
# C18:11 n176: footnote 2 (the English translation) ran into the body as a paragraph; it is in otto's dropVerses
# C18:12 n176-n177 (footnote attribution in front of body text)
(SCHILLER: Der Graf von Habsburg.) Or again:|Or again:
# C18:15 n177
then, naively and unreflectingly|then, naïvely and unreflectingly
# C18:17 n178
manifest itself... .In Poetry|manifest itself.... In Poetry
# C18:20 n179 (two paragraph breaks)
/It even comes near the divine:
# C18:20 n179 (two paragraph breaks)
/'Such occurrences have often befallen me
# C18:23 n179 (two paragraph breaks)
/'Has not Mephistopheles
# C18:23 n179 (two paragraph breaks)
/'No, he is much too negative
# C18:25 n179-n180 (footnote figure read as a quote)
recommend them.' But an incredible|recommend them. But an incredible
# C18:25 n180
may not extend 2'|may not extend?'
# C19:4 n184
alive as a naive emotional force|alive as a naïve emotional force
# C20:6 n192
grew therefrom. 'This parable|grew therefrom. This parable
# C20:8 n193
Upanishad- Pantheism|Upanishad-Pantheism
# C20:8 n193
bliss-state of the Buddhist Nirvana,|bliss-state of the Buddhist Nirvāna,
# C20:9 n194
above Brahma, Vishnu|above Brahmā, Vishnu
# C20:9 n194
in the form of Nirvana, Kaivalyam|in the form of Nirvāna, Kaivalyam
# C20:13 n195 (no quote mark on the page)
"And so Christ's|And so Christ's
# C20:15 n196 (letters x and y)
the elements a and y|the elements x and y
# C20:15 n196 (footnote run into the body)
with the We can even comprehend thereby the later influx of 'dualistic' or 'gnostic' currents, or at least see how they became possible. A man like Marcion is an extreme 'Jesu-ist' as well as an extreme 'Paul-ist'. long and wonderful|with the long and wonderful
# C20:16 n197
of the world'! depends|of the world' depends
# C18:26 n180 (block quotation starts its own paragraph)
/'... Something that only manifested
# C14:4 n140-n141 (text after the block quotation is glued to it)
/And, referring to empirical knowledge
# C20:18 n198-n199
'Messiahship—the Being|'Messiahship'—the Being
# C20:18 n199
and "sanctum', sin and holiness|and 'sanctum', sin and holiness
# A2:1 n214
/From Bhagavad-Gītā, Chapter XI
# A2:26 n216 (printer's signature "O" in the poem)
Lieder....\nO\nDenn Dein|Lieder....\nDenn Dein
# A3:2 n220
we must exclaim "ās! ās!". If|we must exclaim "ās! ās!"'. If
# A3:2 n220
The fine, naive old|The fine, naïve old
# A3:4 n220
exclaim "aaah!" ' And one|exclaim "aaah!"' And one
# A3:5 n221
idam yaksam?|idam yakṣam?
# A3:5 n221
'Yaksa', like|'Yakṣa', like
# A3:6 n221
Like the particle ds,|Like the particle ās,
# A3:8 n222
already considered.'|already considered.
# A4:3 n223
element of feeling-—'stupor'|element of feeling—'stupor'
# A4:3 n223
souls or 'Atman' of the Indian Sankhya|souls or 'Ātman' of the Indian Sānkhya
# A4:3 n223
'Soul' or 'Atman' is properly|'Soul' or 'Ātman' is properly
# A4:5 n224 (translation is set in four verse lines)
more exactly as follows: As 'wholly other' doth|more exactly as follows:\nAs 'wholly other' doth
# A4:5 n224
gaze upon it (sc. Atman). He speaketh|gaze upon it (sc. Ātman).\nHe speaketh
# A4:5 n224
who speaketh of the Atman. Something 'wholly other' hath he learned, who hath learned the Atman. Yet none|who speaketh of the Ātman.\nSomething 'wholly other' hath he learned, who hath learned the Ātman.\nYet none
# A4:6 n224
It is what is without a name. And 'the heights|It is what is without a name.' And 'the heights
# A4:8 n225
as a 'sudden apercu'|as a 'sudden aperçu'
# A4:8 n225
old Kena- Upanishad|old Kena-Upanishad
# A4:8 n225
may be rendered thus: Now in respect to the Atman: It is as though something forces its way into consciousness And consciousness suddenly remembers—Such a state|may be rendered thus:\nNow in respect to the Ātman:\nIt is as though something forces its way into consciousness\nAnd consciousness suddenly remembers—\nSuch a state
# A4:8 n225
speak of the Atman, in words|speak of the Ātman, in words
# A4:8 n225
awakening of knowledge of the Atman.|awakening of knowledge of the Ātman.
# A4:9 n225
Gottingen, 1917|Göttingen, 1917
# A5:3 n226
employed. 'The Greek δαίμων|employed. The Greek δαίμων
# A5:3 n227
the supra-personal Brahma, an|the supra-personal Bráhma, an
# A5:5 n228
when later Shamayim,|when later Shāmayim,
# A5:7 n229
more even than this.' In fine, even our Gop is|more even than this. In fine, even our God is
# A5:7 n229
heart of religion.'|heart of religion.
# A6:4 n232
Nee quiescit|Nec quiescit
# A6:7 n233
'Luther calls this, in a still more|Luther calls this, in a still more
# A6:9 n233
confidenter sperantem'? (op. cit.|confidenter sperantem' (op. cit.
# A6:11 n233
suaviter reficitur "(ch. 7).|suaviter reficitur' (ch. 7).
# A6:13 n233
=peccatorum remissio, amaritudinis|'... peccatorum remissio, amaritudinis expressio, collatio dulcedinis et securitatis, infusio gratiae et misericordiae, attractio et corroboratio familiaritatis atque abundans de ipso consolatio, firmaque adhaesio et unio.'
# A6:16 n234-n235
their meaning is : P 212 to be found|their meaning is to be found
# A7:3 n236
Mark i. 29-81|Mark i. 29-31
# A7:3 n236
Mark ii. 1-19|Mark ii. 1-12
# A8:2 n239
Itis the most spiritual|It is the most spiritual
# A9:2 n244
vol. iii, p. 809|vol. iii, p. 309
# A10:3 n246
'daemonic' level; it conveys|'daemonic' level: it conveys
# A10:4 n246
(p. 181 n.) that 'haunt'|(p. 131 n.) that 'haunt'
# A10:11 n248
(see The Prelude, x.|(see The Prelude, x. 437-469):
# A11:2 n249
sense-knowledge ; it is rather|sense-knowledge; it is rather
# A11:2 n249
lower 'scientific'? sense|lower 'scientific' sense
# A11:3 n250
excluded, the naively supernaturalistic|excluded, the naïvely supernaturalistic
# A11:3 n250
the naive 'supernaturalist'|the naïve 'supernaturalist'
# A11:6 n251
without a parallel, put rather|without a parallel, but rather
# A11:8 n251
a still simpler' mode|a still simpler mode
# A11:12 n253
just in the same way the command|just in the same way as the command
# the page prints š (s with a caron) and ẖ (h with a line below) in this book's Sanskrit: checked zoomed on n62 and n222
# C6:16 n62
*Iśvara|Išvara
# from the sample check (C6:22 n63, C7:17 n74)
τὰ δεινά,|τὰ δεινὰ,
expression for the latter,|expression for the latter.
# Fable's last read (7:10, n69): the printed "x", and the print's missing stop kept
with the given idea occasionally only|with the given idea x occasionally only
this principle of Association. It is, indeed|this principle of Association It is, indeed
# A3:2 n219
*āśc|āšc
*Āśc|Āšc
# A3:2 n219
An 'āś-carya'|An 'āš-carya'
# A4:4 n223
paśyati kaścid enam|pašyati kašcid enam
# A4:4 n223
tathaiva cānyaḥ.|tathaiva cānyaẖ.
# A4:4 n223
cainam anyaḥ śrinoti|cainam anyaẖ šrinoti
# A4:4 n223
Śrutvā|Šrutvā
# A4:4 n223
na caiva kaścit|na caiva kašcit
# A5:4 n227
'Īśvara'|'Īšvara'
4, We turn to|4. We turn to
(συγκαταβάσεις) how much|(συγκαταβάσεις)—how much
something beyond and, higher|something beyond and higher
He cites again Ps, cxxxix. 14|He cites again Ps. cxxxix. 14
not 'geheuer ',1.e., approximately|not 'geheuer', i. e., approximately
'demon'(= fiend)|'demon' (= fiend)
a misconception; a' vulgar fear of demons' would|a misconception; a 'vulgar fear of demons' would
compound of the two words as and carya. Carya= 'agendum'|compound of the two words as and carya. Carya = 'agendum'
there cited(Gen.|there cited (Gen.
As eer beneath|As e'er beneath
his own.- And|his own. And
Worship? which, recently|Worship which, recently
Sdderblom's supposition? is|Söderblom's supposition is
*Séderblom|Söderblom
God, the. creator|God, the creator
'daemonic dread' (ef. the|'daemonic dread' (cf. the
any skittlealley or|any skittle-alley or
5. Voleanoes, mountain|5. Volcanoes, mountain
expression Ahwra-mazda it|expression Ahura-mazda it
inveniunt hance sententiam|inveniunt hanc sententiam
creaturehood (Geschopflichkeit)|creaturehood (Geschöpflichkeit)
seen. Icould not|seen. I could not
birth. Tosuch an one|birth. To such an one
'Das Unzulingliche, hier|'Das Unzulängliche, hier
solemn mise-en-scéne,|solemn mise-en-scène,
my books Vishnu-Narayana (pp. 59, 68) and Siddhanta des Ramanuja (pp. 2, 80)|my books Vishnu-Nārāyana (pp. 59, 63) and Siddhāntā des Rāmānuja (pp. 2, 80)
# ── from the 60-verse sample ──
affective state. We have now|affective state.' We have now
`;

/** Underhill: readings from the page images of the 1930 scan (data/raw/psychology/underhill-doubts.txt, underhill-gaps.txt and a sweep for misreads all the OCRs share). */
const UNDERHILL_READ = String.raw`
# ── doubts, sheet 1 (pages 25–36) ──
immaterial and i al Being|immaterial and final Being
picture of it.: It|picture of it. It
and also——though|and also—though
imaginative fellow.|imaginative fellow."
death. The The mind|death. The mind
shifting ai d subjective" natural "world|shifting and subjective "natural" world
wholly inade- 14 Mysticism inadequate,|wholly inadequate,
# ── sheet 2 (pages 37–45) ──
vision-making animal a creature|vision-making animal; a creature
is in tune Pessimist|is in tune. Pessimist
known sensuously." ' "In the good|known sensuously." "In the good
and is reco ized, dimly|and is recognized, dimly
# ── a footnote the layout pass kept (p. 189 of the book) ──
upon which the brilliant t Bremond," 'Histoire Littérarie du Sentiment Religieux en France, "vol. iv. pp. 359 seq.|upon which the brilliant
# ── sheets 3–4 (pages 46–63) ──
it is fouii ded on|it is founded on
which is in re ity a continuous|which is in reality a continuous
because life, the object photographed|because Life, the object photographed
*Francois|François
or Activistic Philosophy. 3 Reality|or Activistic Philosophy. Reality
whose rh 3 d;hms cannot|whose rhythms cannot
she has fe ed strangely|she has failed strangely
"In the midst of silence a hidden word|"'In the midst of silence a hidden word
first-hand type. 3 Par. been says Boutroux|first-hand type. Pure Being, says Boutroux
# ── sheet 5 (pages 64–71) ──
fold upon fold, in theWorld|fold upon fold, in the World
Note to the Twelfth EDITION THE changed|Note to the Twelfth Edition\nThe changed
Si come rota ch' egualmente i mossa,|Si come rota ch'egualmente è mossa,
passionate focusing of|passionate focussing of
of recollection: I a condition|of recollection: a condition
# ── chapter openings ──
W: glanced, at the beginning|We glanced, at the beginning
E come now to consider the mental apparatus which is W at the disposal|We come now to consider the mental apparatus which is at the disposal
The man two distinct and fundamental attitudes|The spiritual history of man reveals two distinct and fundamental attitudes
Hunting the Greene Lyon "—The Red Dragon.|Hunting the Greene Lyon"—The Red Dragon.
adopting, as chart and pilot book of his voyages|In our study of theology we saw the Christian mystic adopting, as chart and pilot book of his voyages
is unnecessary to the in ecclesiastical language|It is unnecessary to examine in detail the mistakes—in ecclesiastical language
E are now to turn from general principles and study W those principles|We are now to turn from general principles and study those principles
=consider that decisive event, the awakening of the transcendental consciousness.|First in the sequence of the mystic states, we must consider that decisive event, the awakening of the transcendental consciousness.
the first time, of reality, responding to that reality by deep|Here, then, stands the newly awakened self: aware, for the first time, of reality, responding to that reality by deep
In that state of consciousness which is popularly|In illumination we come to that state of consciousness which is popularly
eternal battle-ound,|eternal battle-ground,
illumination, we have been analysing and considering a process|In our study of the First Mystic Life, its purification and illumination, we have been analysing and considering a process
E must now consider under the general name of Con- W templation|We must now consider under the general name of Contemplation
production of that state of intimate communion in which the mystics|Since the object of all contemplation is the production of that state of intimate communion in which the mystics
have wandered during the last few chapters from|We have wandered during the last few chapters from
Hat is the Unitive Life?|What is the Unitive Life?
E have traced, as well as our limitations allow us, the W Mystic Way|We have traced, as well as our limitations allow us, the Mystic Way
# ── sheet 6 (pages 72–83) ──
the S3aiteresis, the keeper|the Synteresis, the keeper
"cannot l tk j perform their work|"cannot both perform their work
at the disf sal of the subconscious|at the disposal of the subconscious
church steeple. ." It|church steeple." It
eccentricity2——at once made them ill and had to be abandoned as useless. 60|eccentricity—at once made them ill and had to be abandoned as useless.
# ── sheet 7 (pages 84–97) ──
Mystic love—Rolle—Kempis—|Mystic love—Rolle—À Kempis—
# ── sheet 8 (pages 97–114) ──
"when in a plenj ous soul|"when in a plenteous soul
is surrounded. ."|is surrounded."
# ── sheet 9 (pages 114–128) ──
cannot be found.' With|cannot be found." With
contact with Him." 's To sum up.|contact with Him." To sum up.
accords with the t 3 e of mind|accords with the type of mind
beautifully expressed. t|beautifully expressed.
# ── sheet 10 (pages 129–141) ──
*Siifi|Sūfi
*Sifi|Sūfi
transcendent to all. So too|transcendent to all." So too
*[2.e.,|[i.e.,
true Country of the Soul.'|true Country of the Soul.
speak to it, and... make it|speak to it, and make it
triangled heart of Man.'|triangled heart of Man."
(2) (a) Light, ineffable|(a) Light, ineffable
(6) Life, the Son|(b) Life, the Son
to a more ra ant life|to a more radiant life
# ── sheet 11 (pages 142–151) ──
of Christ, dif cult and|of Christ, difficult and
*rh 3 d;hms|rhythms
Divine Desire, his" ' "'separated will"|Divine Desire, his "separated will"
Spiritual Alchemists. I|Spiritual Alchemists.
# ── sheet 12 (pages 152–172) ──
say the Sufis, "perfect|say the Sūfis, "perfect
wine of Divine Love Only when|wine of Divine Love. Only when
this" secret of world, "this primal verity. whereas|this "secret of the world," this primal verity. But whereas
in the individual life. Ii|in the individual life.
with the Divine Life. Iii|with the Divine Life.
black powder full of corruption,|black powder full of curruption,
unripeness trust me;|unripeness trust me:
# ── sheet 13 (pages 173–200) ──
mystical in character.: A|mystical in character. A
*1.e.,|i.e.,
[i. e., Trismegistus]|[i.e., Trismegistus]
practices, old and Magical operations, "says" says Eliphas are the exercise|practices, old and new. "Magical operations," says Eliphas Lévi, "are the exercise
plane of perception. according to|plane of perception. Thus, according to
with var 3 dng ritual|with varying ritual
# ── sheet 14 (pages 201–224) ──
point connu, mats je tat connu.|point connu, mais je t'ai connu.
*rh 3 d:hm|rhythm
And jo 3 dng she sings|And joying she sings
St. Catherine of Genoa3 is|St. Catherine of Genoa is
# ── sheet 15 (pages 224–245) ──
feet," Hoc est claustrum nostrum, Domina, "!—is|feet, "Hoc est claustrum nostrum, Domina,"—is
hear Thee.' "At that instant she heard, as if another had spoken within her," Forsake|hear Thee.'" At that instant she heard, as if another had spoken within her, "Forsake
she knew not how shake herself|she knew not how to shake herself
I have mentioned t e Curé|I have mentioned the Curé
the Eternal Sweetness." 's So|the Eternal Sweetness." So
jacopone da Todi speaks|Jacopone da Todi speaks
# ── sheet 16 (pages 246–264) ──
principles of Sufi ism and|principles of Sūfiism and
immovable GoD, Who|immovable God, Who
gives them of Me." t In other|gives them of Me." In other
*[?.e.,|[i.e.,
is a newand solid|is a new and solid
who are still 7m via.|who are still in via.
division to itself. I. The CONSCIOUSNESS of the ABSOLUTE, or "'SENSE of the PRESENCE of GOD" This consciousness|division to itself. This consciousness
/This consciousness, in its various forms
>1. The Consciousness of the Absolute, or "Sense of the Presence of God"|This consciousness, in its various forms
he may not desire it, it is so good|he may not undesire it, it is so good
# ── the sections' headings within chapters (Part II, chapters III–V) ──
I. Detachment Apart from the plain necessity|Apart from the plain necessity
>1. Detachment|Apart from the plain necessity
2. MORTIFICATION By mortification, I have said|By mortification, I have said
>2. Mortification|By mortification, I have said
2. The ILLUMINATED VISION of the WORLD Closely connected with the sense of the 'Presence of God, "or power|Closely connected with the sense of the "Presence of God," or power
>2. The Illuminated Vision of the World|Closely connected with the sense of the "Presence of God," or power
to the superior. Audition|to the superior.
>Audition|"The simplest and as a rule the first way in which automatism
"The simplest and as a rule the first way in which automatism shows itself, is in" voices "or auditions.|The simplest and as a rule the first way in which automatism shows itself, is in "voices" or auditions.
>Vision|We pass from the effort of man's deeper mind
Automatic SCRIPT The rarest of the automatic|The rarest of the automatic
>Automatic Script|The rarest of the automatic
# ── sheet 17 (pages 265–282) ──
by His grace. coiM not believe|by His grace. I could not believe
comes out l eU in this passage|comes out well in this passage
immanental type; but we might expect|immanental type; but, as we might expect
all this flowforthfrom the Godhead|all this flow forth from the Godhead
essere in caritate@ qui necesse.|essere in caritate è qui necesse.
very omnibuses I look like|very omnibuses look like
of Use and Wont"! from|of Use and Wont" from
# ── sheet 18 (pages 284–300) ──
God who never leaves me!" '|God who never leaves me!'"
with patients fromthe the Roman Calendar|with patients from the Roman Calendar
Salpétriére|Salpêtriére
(3) 3. hallucination which|(3) a hallucination which
# ── sheet 19 (pages 301–321) ──
most painstaking psychologicalanalysis|most painstaking psychological analysis
that God is inher.|that God is in her.
*maé difetto|ma è difetto
(6) The symbolic and artistic character|(b) The symbolic and artistic character
this experience; ; which|this experience; which
"celestial friends ," i, e,, to|"celestial friends," i.e., to
# ── sheet 20 (pages 322–341) ──
that lighty darkness and|that lighty murkness and
quiet being there c ed "tasting|quiet being there called "tasting
a form of "sur atiural contemplation."|a form of "supernatural contemplation."
which they break ;t up|which they break it up
*2.e.,|i.e.,
"great life of the All. ."|"great life of the All."
part of "introversion" that journey|part of "introversion": that journey
emptying of thefield of|emptying of the field of
# ── where the 1912 text (half weight) outvoted a reading every 1930-setting scan shares, read on the page images ──
in a creatures, way, are foreign|in a creaturely way, are foreign
breadth than a reed, that was|breadth than a rood, that was
in the fruition embrace|in the fruitive embrace
died?'" 3 Her earlier|died?'" Her earlier
she is now a region of all|she is now in a region of all
of the great process life—|of the great process of life—
# ── sheets 21–22 (pages 342–393) ──
in a astriking passage|in a striking passage
at one end of the sc e, that|at one end of the scale, that
because of its d azz li ng splendours|because of its dazzling splendours
evermore cr 5 dng after Him|evermore crying after Him
the soul in rapture. ."|the soul in rapture."
# ── sheet 23 (pages 394–416) ──
kind of inward experience. Rapture|kind of inward experience.
>Rapture|In all the cases which we have been considering
the whole development of ves of an appropriate type|the whole development of selves of an appropriate type
*it isa a|it is a
vigorous life to the soul. "'|vigorous life to the soul."
go to pieces all at once.|go to pieces all at once."
especially to its friends. So,|especially to its friends."
"" too, Madame Guyon felt|So, too, Madame Guyon felt
she says, 5 rs, "we cannot|she says, "we cannot
# ── sheet 24 (pages 416–443) ──
may be expressed. This, is a trance|may be expressed. This is a trance
this water is denied her.|this water is denied her."
"La sua voluntateé nostra pace.' The old|"La sua voluntate è nostra pace." The old
# ── sheets 25–26 (pages 443–473) ──
thrown into the fi ace of My charity|thrown into the furnace of My charity
so that no one can t e hold of it|so that no one can take hold of it
all that we are, He takes. ."|all that we are, He takes."
mihi et ego 1lli,'|mihi et ego illi,'
*[#.e.,|[i.e.,
in the Heaven of the Sun; 4 the loving|in the Heaven of the Sun; the loving
the Being of God. 5 "luce eterna|the Being of God. "O luce eterna
/Et boc intellegere
=Et boc intellegere|Et hoc intellegere, quis hominum dabit homini?\nQuis angelus angelo?\nQuis angelus homini?\nA te petatur,\nIn te quaeratur,\nAd te pulsetur,\nSic, sic accipietur, sic invenietur, sic aperietur.
for all the knowing that they have of|for all the knowing that they have of Him."
# ── a sweep of the whole book for words found in no dictionary (misreads all the OCRs share), read on the page images ──
styled them Confesstones Amantis.|styled them Confessiones Amantis.
applied by Driescht and|applied by Driesch and
than "(Edipus Tyrannus"|than "Œdipus Tyrannus"
Neys Gate, at Gérlitz,|Neys Gate, at Görlitz,
says the Safi 'Aziz|says the Sūfi 'Aziz
described by St. Teresat—Recollection|described by St. Teresa—Recollection
"Tf," says Pratt|"If," says Pratt
the—or rather theiy—universe.|the—or rather their—universe.
understood that true trueabandonment with|understood that true abandonment with
Yet it opened openeditself to me|Yet it opened itself to me
often trivial or morbids but|often trivial or morbid; but
and definite goalorstate. Suchare are Dante's|and definite goal or state. Such are Dante's
cannot be admitted.The last phrase|cannot be admitted. The last phrase
Even thismodified claim needs justification. For most personswho do|Even this modified claim needs justification. For most persons who do
sharingsomeof the limitations of the ofthesystem which|sharing some of the limitations of the system which
need not be particularized.t|need not be particularized.
'Illuminare, tlluminare,|'Illuminare, illuminare,
The veductio ad absurdum|The reductio ad absurdum
anco soggiunse: I] fiume,|anco soggiunse: Il fiume,
2d omne cosa possedere|ed omne cosa possedere
characteristics of Hlumination.|characteristics of Illumination.
one Point....For For this end,|one Point.... For this end,
the Spark of the Soul, the Fiinklein of|the Spark of the Soul, the Fünklein of
*Hiigel|Hügel
He sets the thythm of His own|He sets the rhythm of His own
whilst Rudolph Eucken3 constructed|whilst Rudolph Eucken constructed
for if I Iam hungry I praise God|for if I am hungry I praise God
illusion and selfhocd have no place|illusion and selfhood have no place
in the language of dezfication.|in the language of deification.
I suffered many ashrewd Repulse|I suffered many a shrewd Repulse
appear alike in grimoive and in Missal|appear alike in grimoire and in Missal
in the indrawing and ontgoing of our breath|in the indrawing and outgoing of our breath
a point of wea ess rather than|a point of weakness rather than
Beatrice with "suoz occhi ridenti"|Beatrice with "suoi occhi ridenti"
# ── verse quotations, read on the page images (lines as printed) ──
/The changed philosophic outlook since this chapter
the half-glimpséd turrets|the half-glimpsèd turrets
=All that is not One must ever|"All that is not One must ever\nSuffer with the wound of Absence,\nAnd whoever in Love's city\nEnters, finds but room for One\nAnd but in One-ness, Union."
"The history of mysticism is the history|The history of mysticism is the history
="Tn an obscure night|"In an obscure night\nFevered with love's anxiety\n(O hapless, happy plight!)\nI went, none seeing me,\nForth from my house, where all things quiet be,"
Christian even this hater of the Churches becomes:—We behold|Christian even this hater of the Churches becomes:—
=Where Death eternal is put off eternally.|"We behold\nWhere Death eternal is put off eternally. O Lamb\nAssume the dark satanic body in the Virgin's womb!\nO Lamb divine! it cannot thee annoy! O pitying One,\nThy pity is from the foundation of the world, and thy Redemption\nBegins already in Eternity."
cry, "'O felix culpa!" the second|cry, "O felix culpa!" the second
="If I were pure, never could I taste the sweets|"If I were pure, never could I taste the sweets\nOf the forgiveness of sins. If I were holy, I never could behold the tears\nOf Love... O Mercy! O divine Humanity!\nO Forgiveness, O Pity and Compassion! If I were pure I should never\nHave known Thee."\n"Wouldst thou love one who never died\nFor thee, or ever die for one who had not died for thee?\nAnd if God dieth not for man, and giveth not Himself\nEternally for Man, Man could not exist, for Man is Love\nAs God is Love. Every kindness to another is a little death\nIn the Divine Image, nor can Man exist but by brotherhood."
fulfilling of all true desires. "t So Christopher Hervey—"|fulfilling of all true desires." So Christopher Hervey—
=The whole world round is not enough to fill|"The whole world round is not enough to fill\nThe heart's three corners, but it craveth still.\nOnly the Trinity that made it can\nSuffice the vast triangled heart of Man."
when he sang—'I|when he sang—
=will not cease from mental fight,|"I will not cease from mental fight,\nNor shall my sword sleep in my hand,\nTill we have built Jerusalem\nIn England's green and pleasant land."
"Here then it is, on this pinnacle of faith|Here then it is, on this pinnacle of faith
by the great Mahommedan mystic:—"|by the great Mahommedan mystic:—
=No lover ever seeks union with his beloved,|"No lover ever seeks union with his beloved,\nBut his beloved is also seeking union with him.\nBut the lover's love makes his body lean\nWhile the beloved's love makes her fair and lusty.\nWhen in this heart the lightning spark of love arises,\nBe sure this love is reciprocated in that heart.\nWhen the love of God arises in thy heart,\nWithout doubt God also feels love for thee."
"The mystic vision, then, is of a spiritual universe|The mystic vision, then, is of a spiritual universe
="T am true love that fals was nevere,|"I am true love that fals was nevere,\nMi sistyr, mannis soule, I loved hir thus;\nBicause we wolde in no wise discevere\nI lefte my Kyngdom glorious.\nI purveyde for hir a paleis precious;\nShe fleyth, I folowe, I sought hir so.\nI suffride this peyne piteous\nQuia amore langueo."
enforce the same law."|enforce the same law.
=Our lyon wanting maturitie|"Our lyon wanting maturitie\nIs called greene for his unripeness trust me:\nAnd yet full quickly he can run,\nAnd soon can overtake the Sun."
"The Green Lion, then, in his strength|The Green Lion, then, in his strength
the secret of "his union in which" heart speaks to heart.|the secret of this union in which "heart speaks to heart."
=With Thy Sweet Soul, this soul of mine|"With Thy Sweet Soul, this soul of mine\nHath mixed as Water doth with Wine.\nWho can the Wine and Water part,\nOr me and Thee when we combine?\nThou art become my greater self;\nSmall bounds no more can me confine.\nThou hast my being taken on,\nAnd shall not I now take on Thine?\nMe Thou for ever hast affirmed,\nThat I may ever know Thee mine.\nThy Love has pierced me through and through,\nIts thrill with Bone and Nerve entwine.\nI rest a Flute laid on Thy lips;\nA lute, I on Thy breast recline.\nBreathe deep in me that I may sigh;\nYet strike my strings, and tears shall shine."
="Vuoi tu che tu mostr'io|"'Vuoi tu che tu mostr'io\nPresto che cosa è Dio?\nPace non trova chi da lui si partiò.'"
="Poverta, alto sapere,|"Povertá, alto sapere,\na nulla cosa sojacere,\nen desprezo possedere\ntutte le cose create....\nDio non alberga en core stretto,\ntant'é grande quant' hai affetto,\npovertate ha si gran petto\nche ci alberga deitate....\nPovertate è nulla avere\ne nulla cosa poi volere;\ned omne cosa possedere\nen spirito de libertate."
the dying Hindu ascetic:—"|the dying Hindu ascetic:—
=Oh Mother Earth, Father Sky,|"Oh Mother Earth, Father Sky,\nBrother Wind, Friend Light, Sweetheart Water,\nHere take my last salutation with folded hands!\nFor to-day I am melting away into the Supreme\nBecause my heart became pure,\nAnd all delusion vanished,\nThrough the power of your good company."
"It is the business of Lady Poverty|It is the business of Lady Poverty
="La guerra d terminata|"La guerra è terminata\nde le virtu battaglia,\nde la mente travaglia\ncosa nulla contende."
greatest adept of that high wisdom," Brother Sun, Sister Water, Mother Earth. "Not my servants|greatest adept of that high wisdom, "Brother Sun, Sister Water, Mother Earth." Not my servants
My little sisters the birds, "said St. Francis|"My little sisters the birds," said St. Francis
cleanse the doors of perception "of the race. They thought him a madman for his pains."|cleanse the doors of perception" of the race. They thought him a madman for his pains.
/"The Mysteries of the antique world
!... I rest not upon my great task|"The Mysteries|"... I rest not upon my great task\nTo open the Eternal Worlds, to open the immortal Eyes\nOf Man inwards into the Worlds of Thought: into Eternity\nEver expanding in the Bosom of God, the Human Imagination.\nO Saviour, pour upon me thy Spirit of meekness and love,\nAnnihilate the Selfhood in me: be thou all my life."
=O blesséd he in all wise,|"O blessèd he in all wise,\nWho hath drunk the Living Fountain,\nWhose life no folly staineth\nAnd whose soul is near to God:\nWhose sins are lifted pall-wise\nAs he worships on the Mountain."
=O burn that burns to heal!|"O burn that burns to heal!\nO more than pleasant wound!\nAnd O soft hand, O touch most delicate,\nThat dost new life reveal,\nThat dost in grace abound\nAnd, slaying, dost from death to life translate."
inward adjustment."|inward adjustment.
=Sopr' onne lengua amore,|"Sopr' onne lengua amore,\nbontá senza figura,\nlume fuor di mesura\nresplende nel mio core,"
movement towards a Divine Light.|movement towards a Divine Light,
!"sang Jacopone da Todi."|It really seems as though the mystics|sang Jacopone da Todi. "Light rare, untellable!" said Whitman. "The flowing light of the Godhead," said Mechthild of Magdeburg, trying to describe what it was that made the difference between her universe and that of normal men. "Lux vivens dicit," said St. Hildegarde of her revelations, which she described as appearing in a special light, more brilliant than the brightness round the sun. It is an "infused brightness," says St. Teresa, "a light which knows no night; but rather, as it is always light, nothing ever disturbs it." ¶ "De subito parve giorno a giorno\nessere aggiunto!" ¶ exclaims Dante, initiated into the atmosphere of heaven; "Lume è lassù" is his constant declaration: ¶ "Ciò ch' io dico è un semplice lume," ¶ his last word, in the effort to describe the soul's apprehension of the Being of God.
the suggestive qualities of metaphor."|the suggestive qualities of metaphor.
Upon an obscure night\nFevered with Love's anxiety|"Upon an obscure night\nFevered with Love's anxiety
The fanning of the cedars breathed thereon.|The fanning of the cedars breathed thereon."
"Observe in these verses the perfect fusion|Observe in these verses the perfect fusion
when he wrote:—3|when he wrote:—
!Se l' atto della menteé|"Thus sang Jacopone da Todi of the ecstatic soul|"Se l' atto della mente\nè tutto consopito,\nen Dio stando rapito,\nch' en sé non se retrova....\nEn mezo de sto mare\nessendo sì abissato,\ngiá non ce trova lato\nonde ne possa uscire.\nDe sé non può pensare\nné dir como è formato,\nperò che, trasformato,\naltro sí ha vestire.\nTutto lo suo sentire\nen ben sí va notando,\nbelleza contemplando\nla qual non ha colore."
!"Aperte son le porte|"This ineffable"|"Aperte son le porte\nfacta ha conjunzione,\net è in possessione\nde tutto quel de Dio.\nSente que non sentio,\nque non cognove vede,\npossede que non crede,\ngusta senza sapere.\nPerò ch' ha sé perduto\ntutto senza misura,\npossede quel' altura\nde summa smesuranza.\nPerché non ha tenuto\nen sé altra mistura,\nquel ben senza figura\nrecere en abondanza."
=ce... Non eran da cid le proprie penne|"... Non eran da ciò le proprie penne\nse non che la mia mente fu percossa\nda un fulgore, in che sua voglia venne."
"The mystic may say—is indeed bound to say—with St. Bernard," My secret to myself. "Try|The mystic may say—is indeed bound to say—with St. Bernard, "My secret to myself." Try
So much for the Christian. Now for the Persian mystic."|So much for the Christian. Now for the Persian mystic.
=While the thought of the Beloved fills our hearts|"While the thought of the Beloved fills our hearts\nAll our work is to do Him service and spend life for Him.\nWherever He kindles His destructive torch,\nMyriads of lovers' souls are burnt therewith.\nThe lovers who dwell within the sanctuary\nAre moths burnt with the torch of the Beloved's face,\nO heart, hasten thither! for God will shine upon you,\nAnd seem to you a sweet garden instead of a terror.\nHe will infuse into your soul a new soul,\nSo as to fill you, like a goblet, with wine.\nTake up your abode in His Soul!\nTake up your abode in heaven, oh bright full moon!\nLike the heavenly Scribe, He will open your heart's book,\nThat he may reveal mysteries unto you."
="Quivié la sapienza e la possanza|"Quivi è la sapienza e la possanza\nch' aprì le strade intra il cielo e la terra\nonde fu già sì lunga disianza."
!T would be saved.' "Christ replies:—"|"The same fundamental idea of the mutual quest|"'I would be saved.'" ¶ Christ replies:— ¶ "'And I would save.' Amen." ¶ The Dialogue continues:— ¶ "'I would be loosed.'\n'And I would loose.' Amen.\n'I would be pierced.'\n'And I would pierce.' Amen.\n'I would be born.'\n'And I would bear.' Amen.\n'I would eat.'\n'And I would be eaten.' Amen.\n'I would hear.'\nAnd I would be heard.' Amen." ¶ "'I am a Lamp to thee who beholdest Me,\nI am a Mirror to thee who perceivest Me,\nI am a Door to thee, who knockest at Me,\nI am a Way to thee a wayfarer.'"
/The Soul says:—
="O, let me not exist! for Non-Existence|"O, let me not exist! for Non-Existence\nProclaims in organ tones, 'To Him we shall return.'"
Thus Jalalu d'Din:|Thus Jalālu d'Dīn:
="O abbondante grazia, ond' io presunsi|"O abbondante grazia, ond' io presunsi\nficcar lo viso per la luce eterna,\ntanto che la veduta vi consunsi!\nNel suo profondo vidi che s' interna,\nlegato con amore in un volume,\nciò che per l'universo si squaderna;\nSustanzia ed accidenti, e lor costume,\nquasi conflati insieme per tal modo,\nche ciò ch' io dico è un semplice lume.\nLa forma universal di questo nodo\ncredo ch' io vidi, perchè più di largo,\ndicendo questo, mi sento ch' io godo....\nO, quanto è corto il dire, e come fioco\nal mio concetto! e questo, a quel ch' io vidi,\nè tanto che non basta a dicer poco.\nO luce eterna, che sola in te sidi,\nsola t' intendi, e, da te intelletta\ned intendente te, ami ed arridi!"
it penetrates to the divinity which is hidden within. "Thus Browning makes David declare—"|it penetrates to the divinity which is hidden within. Thus Browning makes David declare—
=I but open my eyes,—and perfection|"I but open my eyes,—and perfection, no more and no less,\nIn the kind I imagined full-fronts me, and God is seen God\nIn the star, in the stone, in the flesh, in the soul and the clod."
="E vidi lume in forma di riviera|"E vidi lume in forma di riviera\nfulvido di fulgore, intra due rive\ndipinte di mirabil primavera.\nDi tal fiumana uscian faville vive,\ne d' ogni parte si mettean nei fiori,\nquasi rubin che oro circonscrive.\nPoi, come inebriate dagli odori,\nriprofondavan sè nel miro gurge,\ne, s'una entrava, un' altra n' uscia fuori."\n"il sol degli occhi miei\nanco soggiunse: Il fiume, e li topazii\nch' entrano ed escono, e il rider dell' erbe\nson di lor vero ombriferi prefazii.\nNon che da sè sien queste cose acerbe:\nma è difetto dalla parte tua,\nche non hai viste ancor tanto superbe."
"In the last two lines of this wonderful passage|In the last two lines of this wonderful passage
# ── lines the layout pass took for footnotes, put back from the page images ──
three main types of vision—(i) intellectual, (2) imaginary.|three main types of vision—(1) intellectual, (2) imaginary, (3) corporeal.
=Qualé colui che somniando vede,|"... la mia vista, venendo sincera,\ne più e più entrava per lo raggio\ndell' alta luce, che da sè è vera.\nDa quinci innanzi il mio veder fu maggio\nche il parlar nostro ch' a tal vista cede,\ne cede la memoria a tanto oltraggio....\nQual è colui che somniando vede,\nchè dopo il sogno la passione impressa\nrimane, e l' altro alla mente non riede;\ncotal son io, chè quasi tutta cessa\nmia visione, ed ancor mi distilla\nnel cor lo dolce che nacque da essa....\nIo credo, per l' acume ch' io soffersi\ndel vivo raggio, ch' io sarei smarrito,\nse gli occhi miei da lui fossero aversi.\nE mi ricorda ch' io fui più ardito\nper questo a sostener tanto ch' io giunsi\nl' aspetto mio col valor infinito....\nCosì la mente mia, tutta sospesa,\nmirava fissa, immobile ed attenta,\ne sempre del mirar faceasi accesa.\nA quella luce cotal si diventa,\nche volgersi da lei per altro aspetto\nè impossibil che mai si consenta.\nPerò che il Ben, ch' è del volere obbietto,\ntutto s'accoglie in lei, e fuor di quella\nè difettivo ciò che lì è perfetto."
"Intermediate between the Dantesque|Intermediate between the Dantesque
=This is Love: to fly heavenward,|"This is Love: to fly heavenward,\nTo rend, every instant, a hundred veils.\nThe first moment, to renounce life;\nThe last step, to fare without feet.\nTo regard this world as invisible,\nNot to see what appears to oneself."
all image and all idea."|all image and all idea.
"This acknowledgment of our intellectual ignorance|This acknowledgment of our intellectual ignorance
="All things I then forgot,|"All things I then forgot,\nMy cheek on Him Who for my coming came,\nAll ceased, and I was not,\nLeaving my cares and shame\nAmong the lilies, and forgetting them."
="'Anzié formale ad esto beato esse|"Anzi è formale ad esto beato esse\ntenersi dentro alla divina voglia\nper ch' una fansi nostre voglie stesse,"
='Shall I, a gnat which dances in Thy ray,|"'Shall I, a gnat which dances in Thy ray,\nDare to be reverent?'"
="L'an de grace 1654|"L'an de grace 1654\nlundi, 23 novembre, jour de Saint Clément, pape\net martyr, et autres au martyrologe,\nveille de Saint Chrysogone, martyr et autres,\ndepuis environ dix heures et demie du soir jusques\nenviron minuit et demie,\nFeu."
=Dieu d'Abraham, Dieu d'Isaac|"Dieu d'Abraham, Dieu d'Isaac, Dieu de Jacob,\nNon des philosophes et des savants.\nCertitude. Certitude. Sentiment. Joie. Paix."
# ── double quotation marks, gap by gap, where the three scans of the 1930 setting agree against the text (scratch qfix2.py) ──
that" only the Real can know Reality. "Awakening,|that "only the Real can know Reality." Awakening,
vidisti in via? "But|vidisti in via?" But
the" real "from the" unreal "aspects of phenomena. Such standards as exist are conventional: and correspond to convenience, not to truth. It is no argument to say that most men see the world in much the same way, and that this" way "' is the true standard of reality: though for practical purposes we have agreed that sanity consists in sharing the hallucinations of our neighbours. Those who are honest with themselves know that this" sharing "is at best incomplete. By the voluntary adoption of a new conception of the universe, the fitting of a new alphabet to the old Morse code—a proceeding which we call the acquirement of knowledge—we can and do change to a marked extent our way of seeing things: building up new worlds from old sense impressions, and transmuting objects more easily and thoroughly than any magician." Eyes and ears, "said Heracleitus," are|the "real" from the "unreal" aspects of phenomena. Such standards as exist are conventional: and correspond to convenience, not to truth. It is no argument to say that most men see the world in much the same way, and that this "way "' is the true standard of reality: though for practical purposes we have agreed that sanity consists in sharing the hallucinations of our neighbours. Those who are honest with themselves know that this "sharing" is at best incomplete. By the voluntary adoption of a new conception of the universe, the fitting of a new alphabet to the old Morse code—a proceeding which we call the acquirement of knowledge—we can and do change to a marked extent our way of seeing things: building up new worlds from old sense impressions, and transmuting objects more easily and thoroughly than any magician. "Eyes and ears, "said Heracleitus, "are
the" seer "than to the" seen. "But Reality must be real for all, once they have found it: must exist" in itself "upon a plane of being unconditioned by the perceiving mind. Only thus can it satisfy that mind's most vital instinct, most sacred passion—its" instinct for the Absolute, "its|the "seer" than to the "seen." But Reality must be real for all, once they have found it: must exist "in itself" upon a plane of being unconditioned by the perceiving mind. Only thus can it satisfy that mind's most vital instinct, most sacred passion—its "instinct for the Absolute," its
of" natural law "and its voluntary assistants, the cruelty, greed, and injustice of man. Here, it is true, the naturalist seems at first sight to make a little headway, and can point to some amongst the cruder forms of suffering which are clearly useful to the race: punishing us for past follies, spurring to new efforts, warning against future infringements of" law. "But|of "natural law" and its voluntary assistants, the cruelty, greed, and injustice of man. Here, it is true, the naturalist seems at first sight to make a little headway, and can point to some amongst the cruder forms of suffering which are clearly useful to the race: punishing us for past follies, spurring to new efforts, warning against future infringements of "law." But
spiritual world. Here,|spiritual world." Here,
Beauty, "says Plato in an immortal passage," I|Beauty," says Plato in an immortal passage, "I
which" shines in company with the celestial forms "beyond the pale of appearance. In such moods of heightened consciousness each blade of grass seems fierce with meaning, and becomes a well of wondrous light: a" little emerald set in the City of God. "The seeing self is indeed an initiate thrust suddenly into the sanctuary of the mysteries: and feels the" old awe and amazement "with|which "shines in company with the celestial forms" beyond the pale of appearance. In such moods of heightened consciousness each blade of grass seems fierce with meaning, and becomes a well of wondrous light: a "little emerald set in the City of God." The seeing self is indeed an initiate thrust suddenly into the sanctuary of the mysteries: and feels the "old awe and amazement" with
calls" mysticism "is the science of ultimates,... the science of self-evident Reality, which cannot be" reasoned about, "because|calls "mysticism" is the science of ultimates,... the science of self-evident Reality, which cannot be "reasoned about," because
All. Union with reality—apprehension of it—will upon this hypothesis be union with life at its most intense point: in its most dynamic aspect. It will be a deliberate harmony set up with the Logos which that same philosopher described as" man's|All." Union with reality—apprehension of it—will upon this hypothesis be union with life at its most intense point: in its most dynamic aspect. It will be a deliberate harmony set up with the Logos which that same philosopher described as "man's
in the air, as|in the air," as
the" Immortal Vitality. "Thus|the "Immortal Vitality." Thus
is rest; "His|is rest;" "His
never cease. This|never cease." This
ask, 'What is that which Is and has no Becoming, and what is that which is always becoming and never Is?'" Without|ask, "'What is that which Is and has no Becoming, and what is that which is always becoming and never Is?'" "Without
ask. What is the machinery by which this self, akin to the imprisoned and sense-fed self of our daily experience, has contrived to slip its fetters and rise to those levels of spiritual perception on which alone such vision can be possible to man? How has it brought within the field of consciousness those deep intuitions which fringe upon Absolute Life; how developed powers by which it is enabled to arrive at this amazing, this superhuman concept of the nature of Reality? "Psychology|ask. "What is the machinery by which this self, akin to the imprisoned and sense-fed self of our daily experience, has contrived to slip its fetters and rise to those levels of spiritual perception on which alone such vision can be possible to man? How has it brought within the field of consciousness those deep intuitions which fringe upon Absolute Life; how developed powers by which it is enabled to arrive at this amazing, this superhuman concept of the nature of Reality?" Psychology
us, "they say to the bewildered and entangled self, craving for finality and peace," and|us," they say to the bewildered and entangled self, craving for finality and peace, "and
eternity, the" mysterious eye of the soul "by which St. Augustine saw" the light that never changes. "It is, says Al Ghazzali, a Persian mystic of the eleventh century," like an immediate perception, as if one touched its object with one's hand. "In the words of his great Christian successor, St. Bernard," it may be defined as the soul's true unerring intuition, the unhesitating apprehension of truth "which" simple vision of truth, "says St. Thomas Aquinas," ends|eternity," the "mysterious eye of the soul" by which St. Augustine saw "the light that never changes." It is, says Al Ghazzali, a Persian mystic of the eleventh century, "like an immediate perception, as if one touched its object with one's hand." In the words of his great Christian successor, St. Bernard, "it may be defined as the soul's true unerring intuition, the unhesitating apprehension of truth" which "simple vision of truth," says St. Thomas Aquinas, "ends
"the" spiritual man, "capable of the spiritual vision and life, which was dissociated from the" earthly man "adapted only to the natural life—was always sharply distinguished by them from the total personality, conscious or unconscious. It was something definite; a bit or spot of man which, belonging not to Time but to Eternity, was different in kind from the rest of his human nature, framed in all respects to meet the demands of the merely natural world.: The business of the mystic in the eyes of these old specialists was to remake, transmute, his total personality in the interest of his spiritual self; to bring it out of the hiddenness, and unify himself about it as a centre, thus" putting|"the "spiritual man," capable of the spiritual vision and life, which was dissociated from the "earthly man" adapted only to the natural life—was always sharply distinguished by them from the total personality, conscious or unconscious. It was something definite; a bit or spot of man which, belonging not to Time but to Eternity, was different in kind from the rest of his human nature, framed in all respects to meet the demands of the merely natural world.: The business of the mystic in the eyes of these old specialists was to remake, transmute, his total personality in the interest of his spiritual self; to bring it out of the hiddenness, and unify himself about it as a centre, thus "putting
subject," since|subject, "since
deep" Transcendental Feeling, "the" beginning and end of metaphysics "which is, says Professor Stewart," at once the solemn sense of Timeless Being—of 'That which was and is and ever shall be' overshadowing us—and the conviction that Life is good. "" I hold, "says the same writer," that|deep "Transcendental Feeling," the "beginning and end of metaphysics" which is, says Professor Stewart, "at once the solemn sense of Timeless Being—of 'That which was and is and ever shall be' overshadowing us—and the conviction that Life is good. "" I hold," says the same writer, "that
children, "says Tauler," one who would know much about these high matters would often have to keep his bed, for his bodily frame could not support it. "I|children," says Tauler, "one who would know much about these high matters would often have to keep his bed, for his bodily frame could not support it." "I
sense. "Sometimes,"|sense." "Sometimes,"
better,' says the young Raphael to Leonardo da Vinci. The superficial self must here acknowledge its own insufficiency, must become the humble servant of a more profound and vital consciousness. The mystics are of the same opinion." Let the will quietly and wisely understand, "says St. Teresa," that it is not by dint of labour on our part that we can converse to any good purpose with God. "" The best and noblest way in which thou mayst come into this Life, "says Eckhart," is|better,'" says the young Raphael to Leonardo da Vinci. The superficial self must here acknowledge its own insufficiency, must become the humble servant of a more profound and vital consciousness. The mystics are of the same opinion. "Let the will quietly and wisely understand," says St. Teresa, "that it is not by dint of labour on our part that we can converse to any good purpose with God. "" The best and noblest way in which thou mayst come into this Life," says Eckhart, "is
senses. "Then, the conscious mind being passive, the more divine mind below the threshold—organ of our free creative life—can emerge and present its reports. In the words of an older mystic," The|senses." Then, the conscious mind being passive, the more divine mind below the threshold—organ of our free creative life—can emerge and present its reports. In the words of an older mystic, "The
possessed. Similar statements are made of St. Teresa, who declared that in writing her books she was powerless to set down anything but that which her Master put into her mind. So Blake said of" Milton "and" Jerusalem,|possessed." Similar statements are made of St. Teresa, who declared that in writing her books she was powerless to set down anything but that which her Master put into her mind. So Blake said of "Milton" and "Jerusalem,
the" free soul "of|the "free soul" of
speech.'" Let no one suppose, "says|speech.' "Let no one suppose," says
quickly,' "says the Incomprehensible Godhead to the soul that has struggled like Zaccheus to the topmost branches of the theological tree," 'for I would dwell with you to-day.' And this hasty descent to which he is summoned by God is simply a descent by love and desire in to that abyss of the Godhead which the intellect cannot understand. But where intelligence must rest without, love and desire can enter in. Volumes of extracts might be compiled from the works of the mystics illustrative of this rule, which is indeed their central principle. "Some there are," says Plotinus, "that for all their effort have not attained the Vision; the soul in them has come to no sense of the splendour there. It has not taken warmth; it has not felt burning within itself the flame of love for what is there to know." "Love," says Rolle, "truly suffers not a loving soul to bide in itself, but ravishes it out to the Lover, that the soul is more there where it loves, than where the body is that lives and feels it." Oh singular joy of love everlasting, "he says again," that ravishes all his to heavens above all worlds, them binding with bands of virtue! Oh dear charity, in earth that has thee not is nought wrought, whatever it hath! He truly in thee that is busy, to joy above earthly is soon lifted! Thou makest men contemplative, heaven-gate thou openest, mouths of accusers thou dost shut, God thou makest to be seen and multitude of sins thou hidest. We praise thee, we preach thee, by thee the world we quickly overcome, by whom we joy and the heavenly ladder we ascend. "Love to the mystic, then, is (a) the active, conative, expression of his will and desire for the Absolute; (b) his innate tendency to that Absolute, his spiritual weight. He is only thoroughly natural, thoroughly alive, when he is obeying its voice. For him it is the source of joy, the secret of the universe, the vivifying principle of things. In the words of Récéjac," Mysticism claims to be able to know the Unknowable without any help from dialectics; and believes that, by the way of love and will, it reaches a point to which thought alone is unable to attain. "Again," It is the heart and never the reason which leads us to the Absolute. "Hence in St. Catherine of Siena's exquisite allegory it is the feet of the soul's affection which brings it first to the Bridge," for|quickly,'" says the Incomprehensible Godhead to the soul that has struggled like Zaccheus to the topmost branches of the theological tree," "'for I would dwell with you to-day.' And this hasty descent to which he is summoned by God is simply a descent by love and desire in to that abyss of the Godhead which the intellect cannot understand. But where intelligence must rest without, love and desire can enter in." Volumes of extracts might be compiled from the works of the mystics illustrative of this rule, which is indeed their central principle. "Some there are," says Plotinus, "that for all their effort have not attained the Vision; the soul in them has come to no sense of the splendour there. It has not taken warmth; it has not felt burning within itself the flame of love for what is there to know." "Love," says Rolle, "truly suffers not a loving soul to bide in itself, but ravishes it out to the Lover, that the soul is more there where it loves, than where the body is that lives and feels it." "Oh singular joy of love everlasting," he says again, "that ravishes all his to heavens above all worlds, them binding with bands of virtue! Oh dear charity, in earth that has thee not is nought wrought, whatever it hath! He truly in thee that is busy, to joy above earthly is soon lifted! Thou makest men contemplative, heaven-gate thou openest, mouths of accusers thou dost shut, God thou makest to be seen and multitude of sins thou hidest. We praise thee, we preach thee, by thee the world we quickly overcome, by whom we joy and the heavenly ladder we ascend." Love to the mystic, then, is (a) the active, conative, expression of his will and desire for the Absolute; (b) his innate tendency to that Absolute, his spiritual weight. He is only thoroughly natural, thoroughly alive, when he is obeying its voice. For him it is the source of joy, the secret of the universe, the vivifying principle of things. In the words of Récéjac," Mysticism claims to be able to know the Unknowable without any help from dialectics; and believes that, by the way of love and will, it reaches a point to which thought alone is unable to attain." Again, "It is the heart and never the reason which leads us to the Absolute." Hence in St. Catherine of Siena's exquisite allegory it is the feet of the soul's affection which brings it first to the Bridge, "for
that" Perfect love maketh God and the soul to be as if they both together were but one thing, "and Tauler that" the|that "Perfect love maketh God and the soul to be as if they both together were but one thing," and Tauler that "the
the" Pain of God, "and the Spiritual Marriage of the soul with the four forms of contemplation enumerated by Hugh of St. Victor, or the Sūfi's" Seven Stages "of|the "Pain of God," and the Spiritual Marriage of the soul with the four forms of contemplation enumerated by Hugh of St. Victor, or the Sūfi's" Seven Stages" of
in his soul," O|in his soul, "O
the" devout lover "of romance, then, the mystic serves without hope of reward. By one of the many paradoxes of the spiritual life, he obtains satisfaction because he does not seek it; completes his personality because he gives it up." Attainment, "says Dionysius the Areopagite in words which are writ large on the annals of Christian ecstasy," comes only by means of this sincere, spontaneous, and entire surrender of yourself and all things. "Only with the annihilation of selfhood comes the fulfilment of love. Were the mystic asked the cause of his often extraordinary behaviour, his austere and steadfast quest, it is unlikely that his reply would contain any reference to sublime illumination or unspeakable delights. It is more probable that he would answer in some such words as those of Jacob Boehme," I am not come to this meaning, or to this work and knowledge through my own reason or through my own will and purpose; neither have I sought this knowledge, nor so much as to know anything concerning it. I sought only for the heart of God, therein to hide myself. "" Whether we live or whether we die, "said St. Paul," we|the "devout lover" of romance, then, the mystic serves without hope of reward. By one of the many paradoxes of the spiritual life, he obtains satisfaction because he does not seek it; completes his personality because he gives it up." Attainment, "says Dionysius the Areopagite in words which are writ large on the annals of Christian ecstasy, "comes only by means of this sincere, spontaneous, and entire surrender of yourself and all things." Only with the annihilation of selfhood comes the fulfilment of love. Were the mystic asked the cause of his often extraordinary behaviour, his austere and steadfast quest, it is unlikely that his reply would contain any reference to sublime illumination or unspeakable delights. It is more probable that he would answer in some such words as those of Jacob Boehme, "I am not come to this meaning, or to this work and knowledge through my own reason or through my own will and purpose; neither have I sought this knowledge, nor so much as to know anything concerning it. I sought only for the heart of God, therein to hide myself. "" Whether we live or whether we die," said St. Paul, "we
writes:" The supreme and superessential Spirit has ennobled man by illuminating him with a ray from the Eternal Godhead.... Hence from out the great ring which represents the Eternal Godhead there flow forth... little rings, which may be taken to signify the high nobility of natural creatures. "Obviously, if this theory of the Absolute be accepted the path of the soul's ascent to union with the divine must be literally a transcendence: a journey" upward and outward, "through a long series of intermediate states or worlds till, having traversed the" Thirty-two paths of the Tree of Life, "she at last arrives, in Kabalistic language, at the Crown: fruitive knowledge of God, the Abyss or Divine Dark of the Dionysian school, the Neoplatonic One. Such a series of worlds is symbolized by the Ten Heavens of Dante, the hierarchies of Dionysius, the Tree of Life or Sephiroth of the Kabalah: and receives its countersign in the inward experience, in the long journey of the self through Purgation and Illumination to Union. '" 'We ascend, "says St. Augustine," thy|writes: "The supreme and superessential Spirit has ennobled man by illuminating him with a ray from the Eternal Godhead.... Hence from out the great ring which represents the Eternal Godhead there flow forth... little rings, which may be taken to signify the high nobility of natural creatures." Obviously, if this theory of the Absolute be accepted the path of the soul's ascent to union with the divine must be literally a transcendence: a journey "upward and outward," through a long series of intermediate states or worlds till, having traversed the "Thirty-two paths of the Tree of Life," she at last arrives, in Kabalistic language, at the Crown: fruitive knowledge of God, the Abyss or Divine Dark of the Dionysian school, the Neoplatonic One. Such a series of worlds is symbolized by the Ten Heavens of Dante, the hierarchies of Dionysius, the Tree of Life or Sephiroth of the Kabalah: and receives its countersign in the inward experience, in the long journey of the self through Purgation and Illumination to Union. '" 'We ascend," says St. Augustine, "thy
worlds." Never forget, "says St. John of the Cross," that God is inaccessible. Ask not therefore how far your powers may comprehend Him, your feeling penetrate Him. Fear thus to content yourself with too little, and deprive your soul of the agility which it needs in order to mount up to Him. "The language of pilgrimage, of exile, comes naturally to the mystic who apprehends reality under these terms. To him the mystical adventure is essentially a" going forth "from his normal self and from his normal universe. Like the Psalmist" in his heart he hath disposed to ascend by steps in this vale of tears "from|worlds. "Never forget," says St. John of the Cross, "that God is inaccessible. Ask not therefore how far your powers may comprehend Him, your feeling penetrate Him. Fear thus to content yourself with too little, and deprive your soul of the agility which it needs in order to mount up to Him." The language of pilgrimage, of exile, comes naturally to the mystic who apprehends reality under these terms. To him the mystical adventure is essentially a "going forth "from his normal self and from his normal universe. Like the Psalmist "in his heart he hath disposed to ascend by steps in this vale of tears" from
is" great enough to be God, small enough to be me. "In the struggle to describe this experience, the" spark of the soul, "the|is "great enough to be God, small enough to be me." In the struggle to describe this experience, the "spark of the soul," the
have I been. "At|have I been." At
"living mediator between|"living mediator" between
all things," 'to|all things, "'to
that she" 'set|that she "'set
the" ground of her soul "by|the "ground of her soul" by
point. Such an experience, such an intuition of simple and undifferentiated Godhead—the Unity—beyond those three centres of Divine Consciousness which we call the Trinity of Persons, is highly characteristic of mysticism. The German mystics—temperamentally miles asunder from St. Teresa—described it as the attainment of the" 'still wilderness "or" lonely|point." Such an experience, such an intuition of simple and undifferentiated Godhead—the Unity—beyond those three centres of Divine Consciousness which we call the Trinity of Persons, is highly characteristic of mysticism. The German mystics—temperamentally miles asunder from St. Teresa—described it as the attainment of the "'still wilderness" or "lonely
describe." I beheld, "she says of a vision which is close to that of St. Teresa in the" Seventh Habitation of the Soul, "and more lucidly if less splendidly expressed," the working of all the blessed Trinity: in which beholding, I saw and understood these three properties: the property of the Fatherhood, the property of the Motherhood, and the property of the Lordhood, in one God. In our Father Almighty we have our keeping and our bliss as anent our natural Substance, which is to us by our making, without beginning. And in the Second Person in wit and wisdom we have our keeping as anent our Sense-soul: our restoring and our saving; for He is our Mother, Brother, and Saviour. And in our good Lord, the Holy Ghost, we have our rewarding and our meed-giving for our living and our travail, and endless overpassing of all that we desire, in His marvellous courtesy of His high plenteous grace. For all our life is in three: in the first we have our Being, in the second we have our Increasing, and in the third we have our Fulfilling; the first is Nature, the second is Mercy, and the third is Grace.3... The high Might of the Trinity is our Father, and the deep Wisdom of the Trinity is our Mother, and the great Love of the Trinity is our Lord: and all this we have in Nature and in our Substantial Making. "Again, in a passage of exquisite tenderness," As|describe. "I beheld," she says of a vision which is close to that of St. Teresa in the "Seventh Habitation of the Soul," and more lucidly if less splendidly expressed, "the working of all the blessed Trinity: in which beholding, I saw and understood these three properties: the property of the Fatherhood, the property of the Motherhood, and the property of the Lordhood, in one God. In our Father Almighty we have our keeping and our bliss as anent our natural Substance, which is to us by our making, without beginning. And in the Second Person in wit and wisdom we have our keeping as anent our Sense-soul: our restoring and our saving; for He is our Mother, Brother, and Saviour. And in our good Lord, the Holy Ghost, we have our rewarding and our meed-giving for our living and our travail, and endless overpassing of all that we desire, in His marvellous courtesy of His high plenteous grace. For all our life is in three: in the first we have our Being, in the second we have our Increasing, and in the third we have our Fulfilling; the first is Nature, the second is Mercy, and the third is Grace.3... The high Might of the Trinity is our Father, and the deep Wisdom of the Trinity is our Mother, and the great Love of the Trinity is our Lord: and all this we have in Nature and in our Substantial Making." Again, in a passage of exquisite tenderness, "As
twain. Thus is completed" the Eternal Circle from Goodness, through Goodness, to Goodness. "It is true that to these fundamental aspects of the perceived Godhead—that Being, Becoming, and Desire whereto the worlds keep time—the mystics have given many and various names; for they have something of the freedom of true intimates in treating of the Reality which they love. In particular, those symbols of the Absolute which are drawn from the great and formless forces of the universe, rather than from the orthodox but necessarily anthropomorphic imagery of human relationship, have always appealed to them. Their intense apprehension of Spirit seems to find freer and more adequate expression in such terms, than in those in which the notion of space is involved, or which suggest a concrete picture to the mind. Though they know as well as the philosophers that" there must always be something symbolic in our way of expressing the spiritual life, "since" that unfathomable infinite whose spiritual character is first recognized in our human experience, can never reveal itself fully and freely under the limitations of our earthly existence yet|twain." Thus is completed "the Eternal Circle from Goodness, through Goodness, to Goodness." It is true that to these fundamental aspects of the perceived Godhead—that Being, Becoming, and Desire whereto the worlds keep time—the mystics have given many and various names; for they have something of the freedom of true intimates in treating of the Reality which they love. In particular, those symbols of the Absolute which are drawn from the great and formless forces of the universe, rather than from the orthodox but necessarily anthropomorphic imagery of human relationship, have always appealed to them. Their intense apprehension of Spirit seems to find freer and more adequate expression in such terms, than in those in which the notion of space is involved, or which suggest a concrete picture to the mind. Though they know as well as the philosophers that "there must always be something symbolic in our way of expressing the spiritual life," since "that unfathomable infinite whose spiritual character is first recognized in our human experience, can never reveal itself fully and freely under the limitations of our earthly existence" yet
unresting" flux of things "of Heracleitus, the crying aloud of that Word" which is through all things everlastingly "—the evolutionary world-process beloved of modern philosophers—is here placed once for all in true relation with pure transcendent and unmoved Being; the Absolute One of Xenophanes and the Platonists. This Absolute is discerned by mystic intuition as the" End of Unity "in|unresting "flux of things "of Heracleitus, the crying aloud of that Word "which is through all things everlastingly "—the evolutionary world-process beloved of modern philosophers—is here placed once for all in true relation with pure transcendent and unmoved Being; the Absolute One of Xenophanes and the Platonists. This Absolute is discerned by mystic intuition as the "End of Unity" in
weight, "said St. Augustine. It is the spiritual equivalent of that gravitation which draws all things to their place. Thus Bernard Holland says in his Introduction to Boehme's" Dialogues, "" In a deep sense, the desire of the Spark of Life in the Soul to return to its Original Source is part of the longing desire of the universal Life for its own heart or centre. Of this longing, the universal attraction, striving against resistance, towards a universal centre, proved to govern the phenomenal or physical world, is but the outer sheath and visible working. "Again," Desire|weight," said St. Augustine. It is the spiritual equivalent of that gravitation which draws all things to their place. Thus Bernard Holland says in his Introduction to Boehme's "Dialogues, "" In a deep sense, the desire of the Spark of Life in the Soul to return to its Original Source is part of the longing desire of the universal Life for its own heart or centre. Of this longing, the universal attraction, striving against resistance, towards a universal centre, proved to govern the phenomenal or physical world, is but the outer sheath and visible working." Again, "Desire
say, "says Eckhart," that|say," says Eckhart, "that
wills, "says Ruysbroeck, gathering these scattered symbols to unity again," that|wills," says Ruysbroeck, gathering these scattered symbols to unity again, "that
soul's" last habitation, "as St. Teresa said, is the truth which these symbols express truly known: for" as|soul's "last habitation, "as St. Teresa said, is the truth which these symbols express truly known: for "as
art, "says Nicolas of Cusa," the Word of God humanified, and Thou art man deified "Thus it is that the Catholic priest in the Christmas Mass gives thanks, not for the setting in hand of any commercial process of redemption, but for a revelation of reality," Quia per incarnati Verbi mysterium, nova mentis nostrae oculis lux tuae claritatis infulsit: ut dum visibiliter Deum cognoscimus, per hunc in invisibilium amorem rapiamur. "The|art," says Nicolas of Cusa, "the Word of God humanified, and Thou art man deified" Thus it is that the Catholic priest in the Christmas Mass gives thanks, not for the setting in hand of any commercial process of redemption, but for a revelation of reality, "Quia per incarnati Verbi mysterium, nova mentis nostrae oculis lux tuae claritatis infulsit: ut dum visibiliter Deum cognoscimus, per hunc in invisibilium amorem rapiamur." The
eternity, "says Boehme," must become man and be born in you, if you will know God: otherwise you are in the dark stable and go about groping. "" The Word, "says|eternity," says Boehme, "must become man and be born in you, if you will know God: otherwise you are in the dark stable and go about groping. "" The Word," says
norma. "sang Jacopone da Todi." And he who vainly thinketh otherwise, "says the" Theologia Germanica "with uncompromising vigour," is deceived. And he who saith otherwise, lieth. "Those|norma." sang Jacopone da Todi. "And he who vainly thinketh otherwise," says the "Theologia Germanica" with uncompromising vigour," is deceived. And he who saith otherwise, lieth." Those
contemplative. My me is God, nor do I know my selfhood save in Him, "says the Italian saint. But, since this Absolute God is for him substance, ground or underlying Reality of all that 7s: present yet absent, near yet far: He is already as truly immanent in the human soul as in the Universe. The seeker for the Real may therefore objectify his quest in two apparently contradictory, yet really mutually explanatory ways. First he may see it as an outgoing journey from the world of illusion to the real or transcendental world: a leaving of the visible for the invisible. Secondly, it may appear to him as an inward alteration, remaking or regeneration, by which his personality or character is so changed as to be able to enter into communion with that Fontal Being which he loves and desires; is united with and dominated by the indwelling God who is the fount of his spiritual life. In the first case, the objective idea" 'God "' is the pivot of his symbolism: the Blazing Star, or Magnet of the Universe which he has seen far off, and seeing, has worshipped and desired. In the second case, the emphasis falls on the subjective idea" 'Sanctity, "with its accompanying consciousness of a disharmony to be abolished. The Mystic Way will then be described, not as a journey, but as an alteration of personality, the transmuting of" earthly "into" heavenly "man.|contemplative." "My me is God, nor do I know my selfhood save in Him," says the Italian saint. But, since this Absolute God is for him substance, ground or underlying Reality of all that 7s: present yet absent, near yet far: He is already as truly immanent in the human soul as in the Universe. The seeker for the Real may therefore objectify his quest in two apparently contradictory, yet really mutually explanatory ways. First he may see it as an outgoing journey from the world of illusion to the real or transcendental world: a leaving of the visible for the invisible. Secondly, it may appear to him as an inward alteration, remaking or regeneration, by which his personality or character is so changed as to be able to enter into communion with that Fontal Being which he loves and desires; is united with and dominated by the indwelling God who is the fount of his spiritual life. In the first case, the objective idea "'God "' is the pivot of his symbolism: the Blazing Star, or Magnet of the Universe which he has seen far off, and seeing, has worshipped and desired. In the second case, the emphasis falls on the subjective idea "'Sanctity," with its accompanying consciousness of a disharmony to be abolished. The Mystic Way will then be described, not as a journey, but as an alteration of personality, the transmuting of "earthly" into "heavenly" man.
Dante's" Divine Comedy "and Bunyan's" Pilgrim's Progress "; each in their manner faithful descriptions of the Mystic Way. The goal of the quest—the Empyrean of Dante, the Beatific Vision or fulfilment of love—is often called Jerusalem by the Christian mystics: naturally enough, since that city was for the mediaeval mind the supreme end of pilgrimage. By Jerusalem they mean not only the celestial country Heaven, but also the spiritual life, which is" itself a heaven. "" Right as a true pilgrim going to Jerusalem, "says Hilton," leaveth behind him house and land, wife and child, and maketh himself poor and bare from all that he hath, that he may go lightly without letting: right so, if thou wilt be a ghostly pilgrim, thou shalt make thyself naked from all that thou hast... then shalt thou set in thy heart wholly and fully that thou wouldst be at Jerusalem, and at none other place but there. "" Jerusalem, "he says in this same chapter," is as much as to say a sight of peace; and betokeneth contemplation in perfect love of God. "Under|Dante's "Divine Comedy" and Bunyan's "Pilgrim's Progress "; each in their manner faithful descriptions of the Mystic Way. The goal of the quest—the Empyrean of Dante, the Beatific Vision or fulfilment of love—is often called Jerusalem by the Christian mystics: naturally enough, since that city was for the mediaeval mind the supreme end of pilgrimage. By Jerusalem they mean not only the celestial country Heaven, but also the spiritual life, which is "itself a heaven. "" Right as a true pilgrim going to Jerusalem," says Hilton, "leaveth behind him house and land, wife and child, and maketh himself poor and bare from all that he hath, that he may go lightly without letting: right so, if thou wilt be a ghostly pilgrim, thou shalt make thyself naked from all that thou hast... then shalt thou set in thy heart wholly and fully that thou wouldst be at Jerusalem, and at none other place but there. "" Jerusalem," he says in this same chapter, "is as much as to say a sight of peace; and betokeneth contemplation in perfect love of God." Under
Thee. "This" natural magnetism, "then, once he is aware of it, will draw the pilgrim irresistibly along the road from the Many to the One. His second aid, Devotion, says the" Remotest Aim "in a phrase of great depth and beauty, is" the prosecution of the journey to God and im God. It|Thee." This "natural magnetism," then, once he is aware of it, will draw the pilgrim irresistibly along the road from the Many to the One. His second aid, Devotion, says the "Remotest Aim" in a phrase of great depth and beauty, is "the prosecution of the journey to God and im God." It
the" tendency to the Absolute, "only finding satisfaction and true life when united with this Life of God. Then, in Patmore's lovely image," the babe is at its mother's breast, "" the lover has returned to the beloved. "Whatever|the "tendency to the Absolute," only finding satisfaction and true life when united with this Life of God. Then, in Patmore's lovely image, "the babe is at its mother's breast, "" the lover has returned to the beloved." Whatever
"deified," passes utterly into God, and is glorified in Him ": is transfigured, he says, by immediate contact with the Divine Substance, into an utterly different quality of being." Thus, "says St. John of the Cross," the soul, when it shall have driven away from itself all that is contrary to the divine will, becomes transformed in God by love. "" The Soul, "says Richard again," 'is utterly concentrated on the One. "She is" caught|"deified," "passes utterly into God, and is glorified in Him ": is transfigured, he says, by immediate contact with the Divine Substance, into an utterly different quality of being. "Thus," says St. John of the Cross, "the soul, when it shall have driven away from itself all that is contrary to the divine will, becomes transformed in God by love. "" The Soul," says Richard again, "'is utterly concentrated on the One." She is "caught
that" we behold that which we are, "or, in other words, that" only the Real can know Reality. "Hence the state of the inward man, the" unrealness "of him when judged by any transcendental standard, is their centre of interest. His remaking or regeneration appears to them as the primal necessity, if he is ever to obtain rights of citizenship in the" country|that "we behold that which we are," or, in other words, that "only the Real can know Reality." Hence the state of the inward man, the "unrealness" of him when judged by any transcendental standard, is their centre of interest. His remaking or regeneration appears to them as the primal necessity, if he is ever to obtain rights of citizenship in the "country
done away:" for|done away: "for
the" Hermetic Philosophers "or|the "Hermetic Philosophers" or
or" noble Tincture, "never|or "noble Tincture," never
Father.' Again," If|Father.' Again, "If
spiritual" tincture, "say always that this tincture is the product of the furnace and Athanor: and further that it is composed of" three numbers "or elements, which they call Sulphur, Salt, and Mercury. These, when found, and forced into the proper combination, form the" Azoth "or" Philosopher's Egg "—the stuff or First Matter of the Great Work. Sulphur, Salt, and Mercury, however, must not be understood in too literal a sense." You need not look for our metallic seed among the elements, "says Basil the Monk," it need not be sought so far back. If you can only rectify the Mercury, Sulphur, and Salt (understand those of the sages) until the metallic spirit and body are inseparably joined together by means of the metallic soul, you thereby firmly rivet the chain of love and prepare the palace for the Coronation. "Of these three ingredients, the important one is the spiritual principle, the unseizable Mercury; which is far from being the metal which we ordinarily know by that name. The Mercury which the alchemists sought—often in strange places—is a hidden and powerful substance. They call it" Mercury of the Wise "; and he who can discover it, they say, is on the way towards success. The reader in search of mystical wisdom already begins to be bewildered; but if he persevere in this labyrinth of symbolism, he presently discovers—as Basil the Monk indeed hints—that the Sulphur and the Salt, or" metallic soul and body' "' of the spiritual chemistry, represent something analogous to the body and mind of man—Sulphur his earthly nature, seasoned with intellectual Salt. The Mercury is Spirit in its most mystic sense, the Synteresis or holy Dweller in the Innermost, the immanent spark or Divine Principle of his life. Only the" wise, "the mystically awakened, can know this Mercury, the agent of man's transmutation: and until it has been discovered, brought out of the hiddenness, nothing can be done." This|spiritual "tincture," say always that this tincture is the product of the furnace and Athanor: and further that it is composed of "three numbers" or elements, which they call Sulphur, Salt, and Mercury. These, when found, and forced into the proper combination, form the "Azoth" or "Philosopher's Egg "—the stuff or First Matter of the Great Work. Sulphur, Salt, and Mercury, however, must not be understood in too literal a sense. "You need not look for our metallic seed among the elements," says Basil the Monk, "it need not be sought so far back. If you can only rectify the Mercury, Sulphur, and Salt (understand those of the sages) until the metallic spirit and body are inseparably joined together by means of the metallic soul, you thereby firmly rivet the chain of love and prepare the palace for the Coronation." Of these three ingredients, the important one is the spiritual principle, the unseizable Mercury; which is far from being the metal which we ordinarily know by that name. The Mercury which the alchemists sought—often in strange places—is a hidden and powerful substance. They call it "Mercury of the Wise "; and he who can discover it, they say, is on the way towards success. The reader in search of mystical wisdom already begins to be bewildered; but if he persevere in this labyrinth of symbolism, he presently discovers—as Basil the Monk indeed hints—that the Sulphur and the Salt, or "metallic soul and body' "' of the spiritual chemistry, represent something analogous to the body and mind of man—Sulphur his earthly nature, seasoned with intellectual Salt. The Mercury is Spirit in its most mystic sense, the Synteresis or holy Dweller in the Innermost, the immanent spark or Divine Principle of his life. Only the "wise," the mystically awakened, can know this Mercury, the agent of man's transmutation: and until it has been discovered, brought out of the hiddenness, nothing can be done. "This
Green Lion. "The|Green Lion." The
to" overtake the Sun "and achieve the Great Work. The Kingdom of Heaven is taken by violence, not by amiable aspiration. The Green Lion, says one alchemist," 'is the priest by whom Sol and Luna are wed. "In|to "overtake the Sun" and achieve the Great Work. The Kingdom of Heaven is taken by violence, not by amiable aspiration." "The Green Lion," says one alchemist, "'is the priest by whom Sol and Luna are wed." In
become fixed. These|become fixed." These
"science. It has been eagerly accepted by many of the mystics. Boehme and Swedenborg availed themselves of its method in presenting their intuitions to the world. It is implicitly acknowledged by thinkers of many other schools: its influence permeates the best periods of literature. Sir Thomas Browne spoke for more than himself when he said, in a well-known passage of the" Religio Medici ":" The severe schools shall never laugh me out of the philosophy of Hermes [i.e., Trismegistus] that this visible world is but a picture of the invisible, wherein, as in a portrait, things are not truly but in equivocal shapes, and as they counterfeit some real substance in that invisible framework. "Such a sense of analogy, whatever the" severe schools "may say, is indeed the foundation of every perfect work of art." Intuitive perception of the hidden analogies of things, "says Hazlitt in" English Novelists, "" or, as it may be called, his instinct of the imagination, is perhaps what stamps the character of genius on the productions of art more than any other circumstance. "The central doctrine of magic may now be summed up thus:—(1) That a supersensible and real" cosmic medium "exists,|"science." It has been eagerly accepted by many of the mystics. Boehme and Swedenborg availed themselves of its method in presenting their intuitions to the world. It is implicitly acknowledged by thinkers of many other schools: its influence permeates the best periods of literature. Sir Thomas Browne spoke for more than himself when he said, in a well-known passage of the "Religio Medici ":" The severe schools shall never laugh me out of the philosophy of Hermes [i.e., Trismegistus] that this visible world is but a picture of the invisible, wherein, as in a portrait, things are not truly but in equivocal shapes, and as they counterfeit some real substance in that invisible framework." Such a sense of analogy, whatever the "severe schools" may say, is indeed the foundation of every perfect work of art. "Intuitive perception of the hidden analogies of things," says Hazlitt in "English Novelists, "" or, as it may be called, his instinct of the imagination, is perhaps what stamps the character of genius on the productions of art more than any other circumstance." The central doctrine of magic may now be summed up thus:—(1) That a supersensible and real "cosmic medium" exists,
limits. "This|limits." This
pleasure and" states of pain. "The existence and succession of these states—sometimes broken and confused, sometimes crisply defined—can be traced, to a greater or less degree, in almost every case of which we possess anything like a detailed record. Gyrans gyrando vadit spiritus. The soul, as it treads the ascending spiral of its road towards reality, experiences alternately the sunshine and the shade. These experiences are" constants "of the transcendental life." The|pleasure" and "states of pain." The existence and succession of these states—sometimes broken and confused, sometimes crisply defined—can be traced, to a greater or less degree, in almost every case of which we possess anything like a detailed record. Gyrans gyrando vadit spiritus. The soul, as it treads the ascending spiral of its road towards reality, experiences alternately the sunshine and the shade. These experiences are "constants" of the transcendental life. "The
mystic life." Many|mystic life." "Many
daughters, "says St. Teresa," that the soul in this state [of union] should be so absorbed that she can occupy herself with nothing. You deceive yourselves. She turns with greater ease and ardour than before to all that which belongs to the service of God, and when these occupations leave her free again, she remains in the enjoyment of that companionship. "No temperament is less slothful than the mystical one; and the" quiet "to which the mystics must school themselves in the early stages of contemplation is often the hardest of their tasks. The abandonment of bodily and intellectual activity is only undertaken in order that they may, in the words of Plotinus," energize enthusiastically "upon another plane. Work they must: but this work may take many forms—forms which are sometimes so wholly spiritual that they are not perceptible to practical minds. Much of the misunderstanding and consequent contempt of the contemplative life comes from the narrow and superficial definition of" work "which|daughters," says St. Teresa, "that the soul in this state [of union] should be so absorbed that she can occupy herself with nothing. You deceive yourselves. She turns with greater ease and ardour than before to all that which belongs to the service of God, and when these occupations leave her free again, she remains in the enjoyment of that companionship." No temperament is less slothful than the mystical one; and the "quiet" to which the mystics must school themselves in the early stages of contemplation is often the hardest of their tasks. The abandonment of bodily and intellectual activity is only undertaken in order that they may, in the words of Plotinus, "energize enthusiastically "upon another plane. Work they must: but this work may take many forms—forms which are sometimes so wholly spiritual that they are not perceptible to practical minds. Much of the misunderstanding and consequent contempt of the contemplative life comes from the narrow and superficial definition of "work" which
that Life" which|that Life "which
si poria. "We|si poria." We
perceived the" shadowy|perceived the "shadowy
argument. He became man that we might be made God, "says St. Athanasius." I heard, "says St. Augustine, speaking of his pre-converted period," Thy voice from on high crying unto me, 'I am the Food of the fullgrown: grow, and then thou shalt feed on Me. Nor shalt thou change Me into thy substance as thou changest the food of thy flesh, but thou shalt be changed into Mine.' "s Eckhart therefore did no more than expand the patristic view when he wrote," Our|argument." "He became man that we might be made God," says St. Athanasius. "I heard," says St. Augustine, speaking of his pre-converted period, "Thy voice from on high crying unto me, 'I am the Food of the fullgrown: grow, and then thou shalt feed on Me. Nor shalt thou change Me into thy substance as thou changest the food of thy flesh, but thou shalt be changed into Mine.' "s Eckhart therefore did no more than expand the patristic view when he wrote, "Our
is" full of Thee. "The achievement of reality, and deification, are then one and the same thing: necessarily so, since we know that only the divine is the real. Mechthild of Magdeburg, and after her Dante, saw Deity as a flame or river of fire that filled the Universe; and the" deified "souls of the saints as ardent sparks therein, ablaze with that fire, one thing with it, yet distinct. Ruysbroeck, too, saw" Every soul like a live coal, burned up by God on the heart of His Infinite Love. "Such fire imagery has seemed to many of the mystics a peculiarly exact and suggestive symbol of the transcendent state which they are struggling to describe. No longer confused by the dim Cloud of Unknowing, they have pierced to its heart, and there found their goal: that uncreated and energizing Fire which guided the children of Israel through the night. By a deliberate appeal to the parallel of such great impersonal forces—to Fire and Heat, Light, Water, Air—mystic writers seem able to bring out a perceived aspect of the Godhead, and of the transfigured soul's participation therein, which no merely personal language, taken alone, can touch. Thus Boehme, trying to describe the union between the Word and the soul, says," I give you an earthly similitude of this. Behold a bright flaming piece of iron, which of itself is dark and black, and the fire so penetrateth and shineth through the iron, that it giveth light. Now, the iron doth not cease to be; it is iron still: and the source (or property) of the fire retaineth its own propriety: it doth not take the iron into it, but it penetrateth (and shineth) through the iron; and it is iron then as well as before, free in itself: and so also is the source or property of the fire. In such a manner is the soul set in the Deity; the Deity penetrateth through the soul, and dwelleth in the soul, yet the soul doth not comprehend the Deity, but the Deity comprehendeth the soul, but doth not alter it (from being a soul) but only giveth it the divine source (or property) of the Majesty. "Almost exactly the same image of deification was used, five hundred years before Boehme's day, by Richard of St. Victor; a mystic whom he is hardly likely to have read." When the soul is plunged in the fire of divine love, "he says," like iron, it first loses its blackness, and then growing to white heat, it becomes like unto the fire itself. And lastly, it grows liquid, and losing its nature is transmuted into an utterly different quality of being. "" As the difference between iron that is cold and iron that is hot, "he says again," so is the difference between soul and soul: between the tepid soul and the soul made incandescent by divine love. "Other contemplatives say that the deified soul is transfigured by the inundations of the Uncreated Light: that it is like a brand blazing in the furnace, transformed to the likeness of the fire." These souls, "says the Divine voice to St. Catherine of Siena," thrown into the furnace of My charity, no part of their will remaining outside but the whole of them being inflamed in Me, are like a brand, wholly consumed in the furnace, so that no one can take hold of it to extinguish it, because it has become fire. In the same way no one can seize these souls, or draw them outside of Me, because they are made one thing with Me through grace, and I never withdraw Myself from them by sentiment, as in the case of those whom I am leading on to perfection. "For the most subtle and delicate descriptions of the Unitive or Deified State, understood as self-loss in the" Ocean Pacific "of God, we must go to the great genius of Ruysbroeck. He alone, whilst avoiding all its pitfalls, has conveyed the suggestion of its ineffable joys in a measure which seems, as we read, to be beyond all that we had supposed possible to human utterance. Awe and rapture, theological profundity, keen psychological insight, are here tempered by a touching simplicity. We listen to the report of one who has indeed heard" the invitation of love "which" draws interior souls towards the One "and says" Come home. "A humble receptivity, a meek self-naughting is with Ruysbroeck, as with all great mystics, the gate of the City of God." Because they have abandoned themselves to God in doing, in leaving undone, and in suffering, "he says of the deified souls," they|is "full of Thee." The achievement of reality, and deification, are then one and the same thing: necessarily so, since we know that only the divine is the real. Mechthild of Magdeburg, and after her Dante, saw Deity as a flame or river of fire that filled the Universe; and the "deified" souls of the saints as ardent sparks therein, ablaze with that fire, one thing with it, yet distinct. Ruysbroeck, too, saw "Every soul like a live coal, burned up by God on the heart of His Infinite Love." Such fire imagery has seemed to many of the mystics a peculiarly exact and suggestive symbol of the transcendent state which they are struggling to describe. No longer confused by the dim Cloud of Unknowing, they have pierced to its heart, and there found their goal: that uncreated and energizing Fire which guided the children of Israel through the night. By a deliberate appeal to the parallel of such great impersonal forces—to Fire and Heat, Light, Water, Air—mystic writers seem able to bring out a perceived aspect of the Godhead, and of the transfigured soul's participation therein, which no merely personal language, taken alone, can touch. Thus Boehme, trying to describe the union between the Word and the soul, says, "I give you an earthly similitude of this. Behold a bright flaming piece of iron, which of itself is dark and black, and the fire so penetrateth and shineth through the iron, that it giveth light. Now, the iron doth not cease to be; it is iron still: and the source (or property) of the fire retaineth its own propriety: it doth not take the iron into it, but it penetrateth (and shineth) through the iron; and it is iron then as well as before, free in itself: and so also is the source or property of the fire. In such a manner is the soul set in the Deity; the Deity penetrateth through the soul, and dwelleth in the soul, yet the soul doth not comprehend the Deity, but the Deity comprehendeth the soul, but doth not alter it (from being a soul) but only giveth it the divine source (or property) of the Majesty." Almost exactly the same image of deification was used, five hundred years before Boehme's day, by Richard of St. Victor; a mystic whom he is hardly likely to have read. "When the soul is plunged in the fire of divine love," he says, "like iron, it first loses its blackness, and then growing to white heat, it becomes like unto the fire itself. And lastly, it grows liquid, and losing its nature is transmuted into an utterly different quality of being. "" As the difference between iron that is cold and iron that is hot," he says again, "so is the difference between soul and soul: between the tepid soul and the soul made incandescent by divine love." Other contemplatives say that the deified soul is transfigured by the inundations of the Uncreated Light: that it is like a brand blazing in the furnace, transformed to the likeness of the fire. "These souls," says the Divine voice to St. Catherine of Siena," thrown into the furnace of My charity, no part of their will remaining outside but the whole of them being inflamed in Me, are like a brand, wholly consumed in the furnace, so that no one can take hold of it to extinguish it, because it has become fire. In the same way no one can seize these souls, or draw them outside of Me, because they are made one thing with Me through grace, and I never withdraw Myself from them by sentiment, as in the case of those whom I am leading on to perfection." For the most subtle and delicate descriptions of the Unitive or Deified State, understood as self-loss in the "Ocean Pacific" of God, we must go to the great genius of Ruysbroeck. He alone, whilst avoiding all its pitfalls, has conveyed the suggestion of its ineffable joys in a measure which seems, as we read, to be beyond all that we had supposed possible to human utterance. Awe and rapture, theological profundity, keen psychological insight, are here tempered by a touching simplicity. We listen to the report of one who has indeed heard "the invitation of love" which "draws interior souls towards the One" and says "Come home." A humble receptivity, a meek self-naughting is with Ruysbroeck, as with all great mystics, the gate of the City of God. "Because they have abandoned themselves to God in doing, in leaving undone, and in suffering," he says of the deified souls, "they
things, "he says in another place," above|things," he says in another place, "above
Eternity," of all things most delightful and desired, of all things most loved by them who have it, "which|Eternity, "of all things most delightful and desired, of all things most loved by them who have it," which
by" union with God "is to be even partially expressed. Hence, even the most" transcendental "mystic is constantly compelled to fall back on the language of love in the endeavour to express the content of his metaphysical raptures: and forced in the end to acknowledge that the perfect union of Lover and Beloved cannot be suggested in the precise and arid terms of religious philosophy. Such arid language eludes the most dangerous aspects of" divine union, "the pantheistic on one hand, the" amoristic "on the other; but it also fails to express the most splendid side of that amazing experience. It needs some other, more personal and intimate vision to complete it: and this we shall find in the reports of those mystics of the" intimate "type|by "union with God" is to be even partially expressed. Hence, even the most "transcendental" mystic is constantly compelled to fall back on the language of love in the endeavour to express the content of his metaphysical raptures: and forced in the end to acknowledge that the perfect union of Lover and Beloved cannot be suggested in the precise and arid terms of religious philosophy. Such arid language eludes the most dangerous aspects of "divine union," the pantheistic on one hand, the "amoristic" on the other; but it also fails to express the most splendid side of that amazing experience. It needs some other, more personal and intimate vision to complete it: and this we shall find in the reports of those mystics of the "intimate" type
passages, "'I|passages," 'I
divided. "From this kind of language to that of the Spiritual Marriage, as understood by the pure minds of the mystics, is but a step. They mean by it no rapturous satisfactions, no dubious spiritualizing of earthly ecstasies, but a life-long bond" that shall never be lost or broken, "a close personal union of will and of heart between the free self and that" Fairest|divided." From this kind of language to that of the Spiritual Marriage, as understood by the pure minds of the mystics, is but a step. They mean by it no rapturous satisfactions, no dubious spiritualizing of earthly ecstasies, but a life-long bond "that shall never be lost or broken," a close personal union of will and of heart between the free self and that "Fairest
Life. The fourth degree of love is spiritually fruitful, "said Richard of St. Victor. Wherever we find a sterile love, a" holy passivity, "we are in the presence of quietistic heresy; not of the Unitive Life." I hold it for a certain truth, "says St. Teresa," that in giving these graces our Lord intends, as I have often told you, to strengthen our weakness so that we may imitate Him by suffering much..... Whence did St. Paul draw strength to support his immense labours? We see clearly in him the effects of visions and contemplations which come indeed from our Lord, and not from our own imagination or the devil's fraud. Do you suppose St. Paul hid himself in order to enjoy in peace these spiritual consolations, and did nothing else? You know that on the contrary he never took a day's rest so far as we can learn, and worked at night in order to earn his bread.... Oh my sisters! how forgetful of her own ease, how careless of honours, should she be whose soul God thus chooses for His special dwelling place! For if her mind is fixed on Him, as it ought to be, she must needs forget herself; all her thoughts are bent on how to please Him better, and when and how she may show Him her love. This is the end and aim of prayer, my daughters; this is the object of that spiritual marriage whose children are always good works. Works are the best proof that the favours which we receive have come from God. "" To give our Lord a perfect hospitality "she says in the same chapter, Mary|Life. "The fourth degree of love is spiritually fruitful," said Richard of St. Victor. Wherever we find a sterile love, a "holy passivity," we are in the presence of quietistic heresy; not of the Unitive Life. "I hold it for a certain truth," says St. Teresa, "that in giving these graces our Lord intends, as I have often told you, to strengthen our weakness so that we may imitate Him by suffering much..... Whence did St. Paul draw strength to support his immense labours? We see clearly in him the effects of visions and contemplations which come indeed from our Lord, and not from our own imagination or the devil's fraud. Do you suppose St. Paul hid himself in order to enjoy in peace these spiritual consolations, and did nothing else? You know that on the contrary he never took a day's rest so far as we can learn, and worked at night in order to earn his bread.... Oh my sisters! how forgetful of her own ease, how careless of honours, should she be whose soul God thus chooses for His special dwelling place! For if her mind is fixed on Him, as it ought to be, she must needs forget herself; all her thoughts are bent on how to please Him better, and when and how she may show Him her love. This is the end and aim of prayer, my daughters; this is the object of that spiritual marriage whose children are always good works. Works are the best proof that the favours which we receive have come from God. "" To give our Lord a perfect hospitality" she says in the same chapter," "Mary
indeed," action has not injured fruition, nor fruition action, "who have by some secret adjustment contrived to" possess their lives in rest and in work "without detriment to inward joy or outward industry. Bear in mind as you read these words—Ruysbroeck's supreme effort to tell the true relation between man's created spirit and his God—the great public ministry of St. Catherine of Siena, which ranged from the tending of the plague-stricken to the reforming of the Papacy; and was accompanied by the inward fruitive consciousness of the companionship of Christ. Remember the humbler but not less beautiful and significant achievement of her Genoese namesake: the strenuous lives of St. Francis of Assisi, St. Ignatius, St. Teresa, outwardly cumbered with much serving, observant of an infinitude of tiresome details, composing rules, setting up foundations, neglecting no aspect of their business which could conduce to its practical success, yet" altogether dwelling in God in restful fruition. "Are|indeed, "action has not injured fruition, nor fruition action," who have by some secret adjustment contrived to "possess their lives in rest and in work" without detriment to inward joy or outward industry. Bear in mind as you read these words—Ruysbroeck's supreme effort to tell the true relation between man's created spirit and his God—the great public ministry of St. Catherine of Siena, which ranged from the tending of the plague-stricken to the reforming of the Papacy; and was accompanied by the inward fruitive consciousness of the companionship of Christ. Remember the humbler but not less beautiful and significant achievement of her Genoese namesake: the strenuous lives of St. Francis of Assisi, St. Ignatius, St. Teresa, outwardly cumbered with much serving, observant of an infinitude of tiresome details, composing rules, setting up foundations, neglecting no aspect of their business which could conduce to its practical success, yet "altogether dwelling in God in restful fruition." Are
says Patmore, we|says Patmore," "we
exultant" spirit of dalliance "with peculiar insight and delicacy." Among the delights which he tastes in so sweet love burning, "he says of the true lover who" in the bond of the lovers' will stably is confirmed, "" a heavenly privity inshed he feels, that no man can know but he that has received it, and in himself bears the electuary that anoints and makes happy all joyful lovers in Jesu; so that they cease not to hie in heavenly seats to sit, endlessly their Maker to enjoy. Hereto truly they yearn in heavenly sights abiding; and inwardly set afire, all their inward parts are glad with pleasant shining in light. And themselves they feel gladdened with merriest love, and in joyful song wonderfully melted.... But this grace generally and to all is not given, but to the holy soul imbued with the holiest is taught; in whom the excellence of love shines, and songs of lovely loving, Christ inspiring, commonly burst up, and being made as it were a pipe of love, in sight of God more goodly than can be said, joying sounds. The which (soul) the mystery of love knowing, with great cry to its Love ascends, in wit sharpest, and in knowledge and in feeling subtle; not spread in things of this world but into God all gathered and set, that in cleanness of conscience and shining of soul to Him it may serve Whom it has purposed to love, and itself to Him to give. Surely the clearer the love of the lover is, the nearer to him and the more present God is. And thereby more clearly in God he joys, and of the sweet Goodness the more he feels, that to lovers is wont Itself to inshed, and to mirth without comparison the hearts of the meek to turn. "The state of burning love, said Rolle, than which he could conceive no closer reaction to Reality, was the state of Sweetness and Song: the welling up of glad music in the simple soul, man's natural expression of a joy which overpasses the descriptive powers of our untuneful speech. In the gay rhythms of that primordial art he may say something of the secret which the more decorous periods of religion and philosophy will never let him tell: something, too, which in its very childishness, its freedom from the taint of solemnity and self-importance, expresses the quality of that inward life, that perpetual youth, which the" secret child "of the Transcendent Order enjoys." As it were a pipe of love "in the sight of God he" 'joying sounds. "' The music of the spheres is all about him: he is a part of the great melody of the Divine." Sweetest forsooth, "says Rolle again," is|exultant "spirit of dalliance" with peculiar insight and delicacy." Among the delights which he tastes in so sweet love burning," he says of the true lover who "in the bond of the lovers' will stably is confirmed, "" a heavenly privity inshed he feels, that no man can know but he that has received it, and in himself bears the electuary that anoints and makes happy all joyful lovers in Jesu; so that they cease not to hie in heavenly seats to sit, endlessly their Maker to enjoy. Hereto truly they yearn in heavenly sights abiding; and inwardly set afire, all their inward parts are glad with pleasant shining in light. And themselves they feel gladdened with merriest love, and in joyful song wonderfully melted.... But this grace generally and to all is not given, but to the holy soul imbued with the holiest is taught; in whom the excellence of love shines, and songs of lovely loving, Christ inspiring, commonly burst up, and being made as it were a pipe of love, in sight of God more goodly than can be said, joying sounds. The which (soul) the mystery of love knowing, with great cry to its Love ascends, in wit sharpest, and in knowledge and in feeling subtle; not spread in things of this world but into God all gathered and set, that in cleanness of conscience and shining of soul to Him it may serve Whom it has purposed to love, and itself to Him to give. Surely the clearer the love of the lover is, the nearer to him and the more present God is. And thereby more clearly in God he joys, and of the sweet Goodness the more he feels, that to lovers is wont Itself to inshed, and to mirth without comparison the hearts of the meek to turn." The state of burning love, said Rolle, than which he could conceive no closer reaction to Reality, was the state of Sweetness and Song: the welling up of glad music in the simple soul, man's natural expression of a joy which overpasses the descriptive powers of our untuneful speech. In the gay rhythms of that primordial art he may say something of the secret which the more decorous periods of religion and philosophy will never let him tell: something, too, which in its very childishness, its freedom from the taint of solemnity and self-importance, expresses the quality of that inward life, that perpetual youth, which the "secret child" of the Transcendent Order enjoys. "As it were a pipe of love" in the sight of God he "'joying sounds. "' The music of the spheres is all about him: he is a part of the great melody of the Divine. "Sweetest forsooth," says Rolle again, "is
such" songs of lovely loving commonly burst up "whenever we can catch them unawares; see behind the formidable and heroic activities of reformer, teacher, or leader of men, the vie intime which is lived at the hearth of Love." What are the servants of the Lord but His minstrels? "said|such "songs of lovely loving commonly burst up" whenever we can catch them unawares; see behind the formidable and heroic activities of reformer, teacher, or leader of men, the vie intime which is lived at the hearth of Love. "What are the servants of the Lord but His minstrels?" said
which speaks—the|which speaks—"the
The" noteworthy order "which we have patiently followed, the psychic growth and rearrangement of character, the visions and ecstasies, the joyous illumination and bitter pain—these but" served to lead the soul along the way. "In the mighty transvaluation of values which takes place when that way has at last been trod, these" abnormal events "sink to insignificance. For us, looking out wistfully along the pathway to reality, they stand out, it is true, as supreme landmarks, by which we may trace the homeward course of pilgrim man. Their importance cannot be overrated for those who would study the way to that world from this. But the mystic, safe in that silence where lovers lose themselves," his cheek on Him Who for his coming came, "remembers them no more. In the midst of his active work, his incessant spiritual creation, joy and peace enfold him. He needs no stretched and sharpened intuition now: for he dwells in that" most perfect form of contemplation "which" consists|The "noteworthy order "which we have patiently followed, the psychic growth and rearrangement of character, the visions and ecstasies, the joyous illumination and bitter pain—these but "served to lead the soul along the way." In the mighty transvaluation of values which takes place when that way has at last been trod, these "abnormal events" sink to insignificance. For us, looking out wistfully along the pathway to reality, they stand out, it is true, as supreme landmarks, by which we may trace the homeward course of pilgrim man. Their importance cannot be overrated for those who would study the way to that world from this. But the mystic, safe in that silence where lovers lose themselves, "his cheek on Him Who for his coming came," remembers them no more. In the midst of his active work, his incessant spiritual creation, joy and peace enfold him. He needs no stretched and sharpened intuition now: for he dwells in that "most perfect form of contemplation" which "consists
experience.' But in the mystic this process is raised to the mth degree of intensity, for in him it means the first emergence of that passion for the Absolute which is to constitute his distinctive character: an emergence crucial in its effect on every department of his life. Those to whom it happens, often enough, are already" religious|experience.'" But in the mystic this process is raised to the mth degree of intensity, for in him it means the first emergence of that passion for the Absolute which is to constitute his distinctive character: an emergence crucial in its effect on every department of his life. Those to whom it happens, often enough, are already "religious
name," Francis, "it said," go, repair My house, the which as thou seest is falling into decay. "And|name, "Francis," it said, "go, repair My house, the which as thou seest is falling into decay." And
pére. Growing up into an unusually beautiful young woman, she went into society, and for a short time enjoyed life in an almost worldly way. Her marriage with Jacques Guyon, however—a marriage of which she signed the articles without even being told the bridegroom's name—put an end to her gaiety. '" The whole town was pleased by this marriage; and in all this rejoicing only I was sad... hardly was I married, when the remembrance of my old desire to be a nun overcame me. "Her|pére." Growing up into an unusually beautiful young woman, she went into society, and for a short time enjoyed life in an almost worldly way. Her marriage with Jacques Guyon, however—a marriage of which she signed the articles without even being told the bridegroom's name—put an end to her gaiety. '" The whole town was pleased by this marriage; and in all this rejoicing only I was sad... hardly was I married, when the remembrance of my old desire to be a nun overcame me." Her
applies to the vision|applies to the "vision
had not" unified|had not "unified
twelve, Fire! "That|twelve, Fire!" That
scholars! "cries|scholars!" cries
Dieu, "he says again, seeing his universe suddenly swept clean of all but this Transcendent Fact. Then," Le monde ne t'a point connu, mais je t'ai connu. Joie! joie joie! pleurs de joie! "Compare with the classic style, the sharp and lucid definition of the" Pensées, "the irony and glitter of the" Provinciales, "these|Dieu," he says again, seeing his universe suddenly swept clean of all but this Transcendent Fact. Then, "Le monde ne t'a point connu, mais je t'ai connu. Joie! joie joie! pleurs de joie!" Compare with the classic style, the sharp and lucid definition of the "Pensées," the irony and glitter of the "Provinciales," these
vous? "he says again; the fire apparently beginning to die down, the ecstasy drawing to an end." Que je n'en sois pas séparé éternellement! "" Are you going to leave me? Oh, let me not be separated from you for ever! "—the one unendurable thought which would, said Aquinas, rob the Beatific Vision of its glory, were we not sure that it can never fade. But the rhapsody is over, the vision of the Fire has gone; and the rest of the Memorial clearly contains Pascal's meditations upon his experience, rather than a transcript of the experience itself. It ends with the watchword of all mysticism, Surrender—" Renonciation, totale et douce "in Pascal's words—the only way, he thinks, in which he can avoid continued separation from Reality. Pascal's vision of Light, Life, and Love was highly ecstatic; an indescribable, incommunicable experience, which can only be suggested by his broken words of certitude and joy. By his simple contemporary, Brother Lawrence, that Transcendent Reality Who" 'is not the God of philosophers and scholars, "was perceived in a moment of abrupt intuition, peculiarly direct, unecstatic and untheological in type, but absolutely enduring in its results. Lawrence was an uneducated young man of the peasant class; who first served as a soldier, and afterwards as a footman in a great French family, where he annoyed his masters by breaking everything. When he was between fifty and sixty years of age, he entered the Carmelite Order as a lay brother; and the letters," spiritual maxims, "and conversations belonging to this period of his life were published after his death in 1691." He told me, "says the anonymous reporter of the conversations, supposed to be M. Beaufort, who was about 1660 Grand Vicar to the Cardinal de Noailles," that God had done him a singular favour in his conversion at the age of eighteen. That in the winter, seeing a tree stripped of its leaves, and considering that within a little time the leaves would be renewed, and after that the flowers and fruit appear, he received a high view of the Providence and Power of God, which has never since been effaced from his soul. That this view had set him perfectly loose from the world and kindled in him such a love for God that he could not tell whether it had increased in above forty years that he had lived since. "Such use of visible nature as the stuff of ontological perceptions, the medium whereby the self reaches out to the Absolute, is not rare in the history of mysticism. The mysterious vitality of trees, the silent magic of the forest, the strange and steady cycle of its life, possess in a peculiar degree this power of unleashing the human soul: are curiously friendly to its cravings, minister to its inarticulate needs. Unsullied by the corroding touch of consciousness, that life can make a contact with the" great|vous?" he says again; the fire apparently beginning to die down, the ecstasy drawing to an end. "Que je n'en sois pas séparé éternellement! "" Are you going to leave me? Oh, let me not be separated from you for ever! "—the one unendurable thought which would, said Aquinas, rob the Beatific Vision of its glory, were we not sure that it can never fade. But the rhapsody is over, the vision of the Fire has gone; and the rest of the Memorial clearly contains Pascal's meditations upon his experience, rather than a transcript of the experience itself. It ends with the watchword of all mysticism, Surrender—" Renonciation, totale et douce" in Pascal's words—the only way, he thinks, in which he can avoid continued separation from Reality. Pascal's vision of Light, Life, and Love was highly ecstatic; an indescribable, incommunicable experience, which can only be suggested by his broken words of certitude and joy. By his simple contemporary, Brother Lawrence, that Transcendent Reality Who "'is not the God of philosophers and scholars," was perceived in a moment of abrupt intuition, peculiarly direct, unecstatic and untheological in type, but absolutely enduring in its results. Lawrence was an uneducated young man of the peasant class; who first served as a soldier, and afterwards as a footman in a great French family, where he annoyed his masters by breaking everything. When he was between fifty and sixty years of age, he entered the Carmelite Order as a lay brother; and the letters, "spiritual maxims," and conversations belonging to this period of his life were published after his death in 1691." He told me," says the anonymous reporter of the conversations, supposed to be M. Beaufort, who was about 1660 Grand Vicar to the Cardinal de Noailles, "that God had done him a singular favour in his conversion at the age of eighteen. That in the winter, seeing a tree stripped of its leaves, and considering that within a little time the leaves would be renewed, and after that the flowers and fruit appear, he received a high view of the Providence and Power of God, which has never since been effaced from his soul. That this view had set him perfectly loose from the world and kindled in him such a love for God that he could not tell whether it had increased in above forty years that he had lived since." Such use of visible nature as the stuff of ontological perceptions, the medium whereby the self reaches out to the Absolute, is not rare in the history of mysticism. The mysterious vitality of trees, the silent magic of the forest, the strange and steady cycle of its life, possess in a peculiar degree this power of unleashing the human soul: are curiously friendly to its cravings, minister to its inarticulate needs. Unsullied by the corroding touch of consciousness, that life can make a contact with the "great
which" is through all things everlastingly. "Jefferies stood, as so many mystically minded men have done, upon the verge of such a transcendental life. The" heavenly door, "as|which "is through all things everlastingly." Jefferies stood, as so many mystically minded men have done, upon the verge of such a transcendental life. The "heavenly door," as
consciousness." Heat soothly I call when the mind truly is kindled in Love Everlasting, and the heart on the same manner to burn not hopingly but verily is felt. The heart truly turned into fire, gives feeling of burning love. "This burning heat is not merely a mental experience. In it we seem to have an unusual but not unique form of psycho-physical parallelism: a bodily expression of the psychic travail and distress accompanying the" New Birth "" More have I marvelled than I show, forsooth, "he says in his prologue," when I first felt my heart wax warm, and truly, not imaginingly, but as it were with a sensible fire, burned. I was forsooth marvelled, as this burning burst up in my soul, and of an unwonted solace; for in my ignorance of such healing abundance, oft have I groped my breast, seeing whether this burning were of any bodily cause outwardly. But when I knew that only it was kindled of ghostly cause inwardly, and this burning was naught of fleshly love or desire, in this I conceived it was the gift of my Maker. "Further on, he gives another and more detailed account." From|consciousness. "Heat soothly I call when the mind truly is kindled in Love Everlasting, and the heart on the same manner to burn not hopingly but verily is felt. The heart truly turned into fire, gives feeling of burning love." This burning heat is not merely a mental experience. In it we seem to have an unusual but not unique form of psycho-physical parallelism: a bodily expression of the psychic travail and distress accompanying the "New Birth "" More have I marvelled than I show, forsooth," he says in his prologue, "when I first felt my heart wax warm, and truly, not imaginingly, but as it were with a sensible fire, burned. I was forsooth marvelled, as this burning burst up in my soul, and of an unwonted solace; for in my ignorance of such healing abundance, oft have I groped my breast, seeing whether this burning were of any bodily cause outwardly. But when I knew that only it was kindled of ghostly cause inwardly, and this burning was naught of fleshly love or desire, in this I conceived it was the gift of my Maker." Further on, he gives another and more detailed account. "From
the vehemence of this showing "': of the deep-seated sense of necessity which urges the newly awakened self to a life of discomfort and conflict, often to intense poverty and pain, as the only way of replacing false experience by true. Here the transcendental consciousness, exalted by a clear intuition of its goal, and not merely" counting "but perceiving the world to be obviously well lost for such a prize, takes the reins. It forces on the unwilling surface mind a sharp vision of its own disabilities, its ugly and imperfect life; and the thirst for Perfection which is closely bound up with the mystic temperament makes instant response." No more sins! "was the first cry of St. Catherine of Genoa in that crucial hour in which she saw by the light of love her own self-centred and distorted past. She entered forthwith upon the Purgative Way, in which for four years she suffered under a profound sense of imperfection, endured fasting, solitude and mortification; and imposed upon herself the most repulsive duties in her efforts towards that self-conquest which should make her" conformable in her own measure "' to the dictates of that Pure Love which was the aspect of reality that she had seen. It is the inner conviction that this conformity—this transcendence of the unreal—is possible and indeed normal, which upholds the mystic during the terrible years of Purgation: so that" not only without heaviness, but with a joy unmeasured he casts back all thing that may him let. "To|the "vehemence of this showing "': of the deep-seated sense of necessity which urges the newly awakened self to a life of discomfort and conflict, often to intense poverty and pain, as the only way of replacing false experience by true. Here the transcendental consciousness, exalted by a clear intuition of its goal, and not merely "counting" but perceiving the world to be obviously well lost for such a prize, takes the reins. It forces on the unwilling surface mind a sharp vision of its own disabilities, its ugly and imperfect life; and the thirst for Perfection which is closely bound up with the mystic temperament makes instant response. "No more sins!" was the first cry of St. Catherine of Genoa in that crucial hour in which she saw by the light of love her own self-centred and distorted past. She entered forthwith upon the Purgative Way, in which for four years she suffered under a profound sense of imperfection, endured fasting, solitude and mortification; and imposed upon herself the most repulsive duties in her efforts towards that self-conquest which should make her "conformable in her own measure "' to the dictates of that Pure Love which was the aspect of reality that she had seen. It is the inner conviction that this conformity—this transcendence of the unreal—is possible and indeed normal, which upholds the mystic during the terrible years of Purgation: so that "not only without heaviness, but with a joy unmeasured he casts back all thing that may him let." To
is, she says," as|is," she says, "as
that" instinctive tendency "towards|that "instinctive tendency" towards
mystic quest," and|mystic quest, "and
the" remora of desire, "unifies|the "remora of desire," unifies
matter," can be enlightened unless he be first cleansed or purified and stripped. "Purgation, which is the remaking of character in conformity with perceived reality, consists in these two essential acts: the cleansing of that which is to remain, the stripping of that which is to be done away. It may best be studied, therefore, in two parts: and I think that it will be in the reader's interest if we reverse the order which the" Theologia Germanica "adopts,|matter, "can be enlightened unless he be first cleansed or purified and stripped." Purgation, which is the remaking of character in conformity with perceived reality, consists in these two essential acts: the cleansing of that which is to remain, the stripping of that which is to be done away. It may best be studied, therefore, in two parts: and I think that it will be in the reader's interest if we reverse the order which the "Theologia Germanica" adopts,
Poverty." Blessed are the poor in spirit, for theirs is the Kingdom of Heaven, "is|Poverty. "Blessed are the poor in spirit, for theirs is the Kingdom of Heaven," is
Himself, "says Eckhart," therefore|Himself," says Eckhart, "therefore
chain." Behold, "says the Theologia Germanica," ' "on this sort must we cast all things from us and strip ourselves of them: we must refrain from claiming anything for our own. When we do this, we shall have the best, fullest, clearest, and noblest knowledge that a man can have, and also the noblest and purest love and desire." Some there are, "says Plotinus," that for all their effort have not attained the Vision.... They have received the authentic Light, all their soul has gleamed as they have drawn near; but they come with a load on their shoulders which holds them back from the place of Vision. They have not ascended in the pure integrity of their being, but are burdened with that which keeps them apart. They are not yet made one within. Accept|chain. "Behold," says the Theologia Germanica," ' "on this sort must we cast all things from us and strip ourselves of them: we must refrain from claiming anything for our own. When we do this, we shall have the best, fullest, clearest, and noblest knowledge that a man can have, and also the noblest and purest love and desire." "Some there are," says Plotinus, "that for all their effort have not attained the Vision.... They have received the authentic Light, all their soul has gleamed as they have drawn near; but they come with a load on their shoulders which holds them back from the place of Vision. They have not ascended in the pure integrity of their being, but are burdened with that which keeps them apart. They are not yet made one within." Accept
the" great life of the All. "Well might St. Francis desire marriage with that enchantress, who gives back ten-fold all that she takes away." Holy poverty, "he said," is|the "great life of the All." Well might St. Francis desire marriage with that enchantress, who gives back ten-fold all that she takes away. "Holy poverty," he said, "is
are." There are, "says Eckhart," four ascending degrees of such spiritual poverty. 1 The soul's contempt of all things that are not God. 2. Contempt of herself and her own works. 3. Utter self-abandonment. 4. Self-loss in the incomprehensible Being of God. "So, in the" Sacrum Commercium, "when the friars, climbing" the steeps of the hill, "found|are. "There are," says Eckhart, "four ascending degrees of such spiritual poverty. 1 The soul's contempt of all things that are not God. 2. Contempt of herself and her own works. 3. Utter self-abandonment. 4. Self-loss in the incomprehensible Being of God." So, in the "Sacrum Commercium," when the friars, climbing "the steeps of the hill," found
understand it.'" The|understand it.' "The
find God?'" When|find God?' "When
sleep. Where can he have that pure and naked vision of unchangeable Truth whereby he see into all things, "says Petersen again," who|sleep." "Where can he have that pure and naked vision of unchangeable Truth whereby he see into all things, "says Petersen again, "who
which" confuse and enchain the mind "will|which "confuse and enchain the mind" will
way." When any man God perfectly desires to love, all things as well inward as outward that to God's love are contrary and from His love do let, he studies to do away. "This|way. "When any man God perfectly desires to love, all things as well inward as outward that to God's love are contrary and from His love do let, he studies to do away." This
Penitence, "says the biographer of this extraordinary woman," she said from the bottom of her Heart, 'O my Lord! what must I do to please Thee? For I have nobody to teach me. Speak to my soul and it will hear Thee.'" At that instant she heard, as if another had spoken within her, "Forsake all earthly things. Separate thyself from the love of the creatures. Deny thyself. "From this time, the more she entered into herself the more she was inclined to abandon all. But she had not the courage necessary for the complete renunciation towards which her transcendental consciousness was pressing her. She struggled to adjust herself to the inner and the outer life, but without success. For such a character as hers, compromise was impossible." She asked always earnestly. When shall I be perfectly thine, O my God? and she thought He still answered her. When thou shalt no longer possess anything, and shalt die to thyself. And where shall I do that, Lord? He answered. In the Desert. At|Penitence," says the biographer of this extraordinary woman, "she said from the bottom of her Heart, 'O my Lord! what must I do to please Thee? For I have nobody to teach me. Speak to my soul and it will hear Thee.'" At that instant she heard, as if another had spoken within her, "Forsake all earthly things. Separate thyself from the love of the creatures. Deny thyself." From this time, the more she entered into herself the more she was inclined to abandon all. But she had not the courage necessary for the complete renunciation towards which her transcendental consciousness was pressing her. She struggled to adjust herself to the inner and the outer life, but without success. For such a character as hers, compromise was impossible. "She asked always earnestly. When shall I be perfectly thine, O my God? and she thought He still answered her. When thou shalt no longer possess anything, and shalt die to thyself. And where shall I do that, Lord? He answered. In the Desert." At
effect." To look on trees, water, and flowers, "says St. Teresa of her own beginnings of contemplation," helped her to recollect the Presence of God. "Here we are reminded of Plato." The true order of going is to use the beauties of Earth as steps along which one mounts upwards for the sake of that other Beauty. "This,|effect." "To look on trees, water, and flowers," says St. Teresa of her own beginnings of contemplation, "helped her to recollect the Presence of God." Here we are reminded of Plato. "The true order of going is to use the beauties of Earth as steps along which one mounts upwards for the sake of that other Beauty." This,
nought I lack. "To|nought I lack." To
stand. Who hinders thee more, "says Thomas a Kempis," than|stand. "Who hinders thee more," says Thomas a Kempis, "than
up" new paths of neural discharge. "That is to say, the mystic life has got to express itself in action: and for this new paths must be cut and new habits formed—all, in spite of the new self's enthusiasm," against|up "new paths of neural discharge." That is to say, the mystic life has got to express itself in action: and for this new paths must be cut and new habits formed—all, in spite of the new self's enthusiasm, "against
possess, "says St. John of the Cross," because the distance between them and that which takes place in the state of pure transformation in God is infinite. "Again," until the desires be lulled to sleep by the mortification of sensuality, and sensuality itself be mortified in them, so that it shall war against the spirit no more, the soul cannot go forth in perfect liberty to union with the Beloved. "The death of selfhood in its narrow individualistic sense is, then, the primary object of mortification. All the twisted elements of character which foster the existence of this unreal yet complex creature are to be pruned away. Then, as with the trees of the forest, so with the spirit of man, strong new branches will spring into being, grow towards air and light." I live, yet not I "is to be the declaration of the mystic who has endured this" bodily death. "The self-that-is-to-be will live upon a plane where her own prejudices and preferences are so uninteresting as to be imperceptible. She must be weaned from these nursery toys: and weaning is a disagreeable process. The mystic, however, undertakes it as a rule without reluctance: pushed by his vivid consciousness of imperfection, his intuition of a more perfect state, necessary to the fulfilment of his love. Often his entrance upon the torments of the Purgative Way, his taking up of the spiritual or material instruments of mortification, resembles in ardour and abruptness that" heroic plunge into Purgatory "of the newly dead when it perceives itself in the light of Love Divine, which is described in the" Treatise "of St. Catherine of Genoa as its nearest equivalent." As she, plunged in the divine furnace of purifying love, was united to the Object of her love, and satisfied with all he wrought in her, so she understood it to be with the souls in Purgatory. " This" divine furnace of purifying love "demands from the ardent soul a complete self-surrender, and voluntary turning from all impurity, a humility of the most far-reaching kind: and this means the deliberate embrace of active suffering, a self-discipline in dreadful tasks. As gold in the refiner's fire, so" burning of love into a soul truly taken all vices purgeth. "Detachment may be a counsel of prudence, a practical result of seeing the true values of things; but the pain of mortification is seized as a splendid opportunity, a love token, timidly offered by the awakened spirit to that all-demanding Lover from Whom St. Catherine of Siena heard the terrible words" I, Fire, the Acceptor of sacrifices, ravishing away from them their darkness, give the light. "" Suffering is the ancient law of love, "says the Eternal Wisdom to Suso," 'there|possess," says St. John of the Cross, "because the distance between them and that which takes place in the state of pure transformation in God is infinite." Again, "until the desires be lulled to sleep by the mortification of sensuality, and sensuality itself be mortified in them, so that it shall war against the spirit no more, the soul cannot go forth in perfect liberty to union with the Beloved." The death of selfhood in its narrow individualistic sense is, then, the primary object of mortification. All the twisted elements of character which foster the existence of this unreal yet complex creature are to be pruned away. Then, as with the trees of the forest, so with the spirit of man, strong new branches will spring into being, grow towards air and light. "I live, yet not I" is to be the declaration of the mystic who has endured this "bodily death." The self-that-is-to-be will live upon a plane where her own prejudices and preferences are so uninteresting as to be imperceptible. She must be weaned from these nursery toys: and weaning is a disagreeable process. The mystic, however, undertakes it as a rule without reluctance: pushed by his vivid consciousness of imperfection, his intuition of a more perfect state, necessary to the fulfilment of his love. Often his entrance upon the torments of the Purgative Way, his taking up of the spiritual or material instruments of mortification, resembles in ardour and abruptness that "heroic plunge into Purgatory" of the newly dead when it perceives itself in the light of Love Divine, which is described in the "Treatise" of St. Catherine of Genoa as its nearest equivalent. "As she, plunged in the divine furnace of purifying love, was united to the Object of her love, and satisfied with all he wrought in her, so she understood it to be with the souls in Purgatory. " This "divine furnace of purifying love "demands from the ardent soul a complete self-surrender, and voluntary turning from all impurity, a humility of the most far-reaching kind: and this means the deliberate embrace of active suffering, a self-discipline in dreadful tasks. As gold in the refiner's fire, so "burning of love into a soul truly taken all vices purgeth." Detachment may be a counsel of prudence, a practical result of seeing the true values of things; but the pain of mortification is seized as a splendid opportunity, a love token, timidly offered by the awakened spirit to that all-demanding Lover from Whom St. Catherine of Siena heard the terrible words "I, Fire, the Acceptor of sacrifices, ravishing away from them their darkness, give the light. "" Suffering is the ancient law of love," says the Eternal Wisdom to Suso, "'there
instincts, ("The|instincts, (The
mortification. "As|mortification." "As
unpractised" eye which looks upon Eternity, "the yet undisciplined strength of the" eye which looks upon Time. "Such is that play of light and dark, of exaltation and contrition, which often bridges the gap between the Purgative and the Illuminative states. Each by turn takes the field and ousts the other; for" these|unpractised "eye which looks upon Eternity," the yet undisciplined strength of the "eye which looks upon Time." Such is that play of light and dark, of exaltation and contrition, which often bridges the gap between the Purgative and the Illuminative states. Each by turn takes the field and ousts the other; for "these
must" find its feet. "Each|must "find its feet." Each
precise. "When|precise." "When
The" sense of the Presence "and|The "sense of the Presence" and
this" is not God, "yet it is for many selves" the Light in which we see Him. "Blake conceived that it was his vocation to bring this mystical illumination, this heightened vision of reality, within the range of ordinary men: to" cleanse|this "is not God," yet it is for many selves "the Light in which we see Him." Blake conceived that it was his vocation to bring this mystical illumination, this heightened vision of reality, within the range of ordinary men: to "cleanse
to" open the immortal eyes of man inwards ": exalt his powers of perception until they could receive the messages of a higher degree of reality. In spite of much eager theorizing, it is impossible to tell how far they succeeded in this task. To those who had a natural genius for the Infinite, symbols and rituals which were doubtless charged with ecstatic suggestions, and often dramatized the actual course of the Mystic Way, may well have brought some enhancement of consciousness: though hardly that complete rearrangement of character which is an essential of the mystic's entrance on the true Illuminated State. Hence Plato only claims that" he whose initiation is recent "can|to "open the immortal eyes of man inwards ": exalt his powers of perception until they could receive the messages of a higher degree of reality. In spite of much eager theorizing, it is impossible to tell how far they succeeded in this task. To those who had a natural genius for the Infinite, symbols and rituals which were doubtless charged with ecstatic suggestions, and often dramatized the actual course of the Mystic Way, may well have brought some enhancement of consciousness: though hardly that complete rearrangement of character which is an essential of the mystic's entrance on the true Illuminated State. Hence Plato only claims that "he whose initiation is recent" can
been" lifted pall-wise "as|been "lifted pall-wise" as
"unified itself upon|"unified itself" upon
that" King's Highway "which leads man back to his Source." For the many that come to Bethlehem, there be few that will go on to Calvary. "The|that "King's Highway" which leads man back to his Source. "For the many that come to Bethlehem, there be few that will go on to Calvary." The
form of" harmony|form of "harmony
world "' to" the|world "' to "the
out." I made many mistakes, "says Madame Guyon pathetically," through|out. "I made many mistakes," says Madame Guyon pathetically, "through
herself." After the aforesaid four years, "says the next chapter of the" Vita, "" there was given unto her a purified mind, free, and filled with God: insomuch that no other thing could enter into it. Thus, when she heard sermons or Mass, so much was she absorbed in her interior feelings, that she neither heard nor saw that which was said or done without. But within, in the sweet divine light, she saw and heard other things, being wholly absorbed by that interior light: and it was not in her power to act otherwise. "St. Catherine, then, is still a spectator of the Absolute, does not feel herself to be one with it." And it is a marvellous thing that with so great an interior recollection, the Lord never permitted her to go beyond control. But when she was needed, she always came to herself: so that she was able to reply to that which was asked of her: and the Lord so guided her, that none could complain of her. And she had her mind so filled by Love Divine, that conversation became hard to her: and by this continuous taste and sense of God, several times she was so greatly transported, that she was forced to hide herself, that she might not be seen. "It is clear, however, that Catherine herself was aware of the transitory and imperfect nature of this intensely joyous state. Her growing transcendental self, unsatisfied with the sunshine of the Illuminative Way, the enjoyment of the riches of God, already aspired to union with the Divine. With her, as with all truly heroic souls, it was love for love, not love for joy." She cried to God because He gave her so many consolations, 'Non voglio quello che esce da te, ma sol voglio te, O dolce Amore!' "Non voglio quello che esce da te When the growing soul has reached this level of desire, the Illuminative Way is nearly at an end. It has seen the goal," that Country which is no mere vision, but a home, "and is set upon the forward march. So Rabia, the Moslem saint:" O my God, my concern and my desire in this world, is that I should remember thee above all the things of this world, and in the next that out of all who are in that world, I should meet with thee alone. "So Gertrude More:" No knowledge which we can here have of thee can satisfy my soul seeking and longing without ceasing after thee.... Alas, my Lord God, what is all thou canst give to a loving soul which sigheth and panteth after thee alone, and esteemeth all things as dung that she may gain thee? What is all I say, whilst thou givest not thyself, who art that one thing which is only necessary and which alone can satisfy our souls? Was it any comfort to St. Mary Magdalen, when she sought thee, to find two angels which presented themselves instead of thee? verily I cannot think it was any joy unto her. For that soul that hath set her whole love and desire on thee can never find any true satisfaction but only in thee. "What|herself. "After the aforesaid four years," says the next chapter of the "Vita, "" there was given unto her a purified mind, free, and filled with God: insomuch that no other thing could enter into it. Thus, when she heard sermons or Mass, so much was she absorbed in her interior feelings, that she neither heard nor saw that which was said or done without. But within, in the sweet divine light, she saw and heard other things, being wholly absorbed by that interior light: and it was not in her power to act otherwise." St. Catherine, then, is still a spectator of the Absolute, does not feel herself to be one with it. "And it is a marvellous thing that with so great an interior recollection, the Lord never permitted her to go beyond control. But when she was needed, she always came to herself: so that she was able to reply to that which was asked of her: and the Lord so guided her, that none could complain of her. And she had her mind so filled by Love Divine, that conversation became hard to her: and by this continuous taste and sense of God, several times she was so greatly transported, that she was forced to hide herself, that she might not be seen." It is clear, however, that Catherine herself was aware of the transitory and imperfect nature of this intensely joyous state. Her growing transcendental self, unsatisfied with the sunshine of the Illuminative Way, the enjoyment of the riches of God, already aspired to union with the Divine. With her, as with all truly heroic souls, it was love for love, not love for joy. "She cried to God because He gave her so many consolations, 'Non voglio quello che esce da te, ma sol voglio te, O dolce Amore!'" "Non voglio quello che esce da te" When the growing soul has reached this level of desire, the Illuminative Way is nearly at an end. It has seen the goal, "that Country which is no mere vision, but a home," and is set upon the forward march. So Rabia, the Moslem saint:" "O my God, my concern and my desire in this world, is that I should remember thee above all the things of this world, and in the next that out of all who are in that world, I should meet with thee alone." So Gertrude More: "No knowledge which we can here have of thee can satisfy my soul seeking and longing without ceasing after thee.... Alas, my Lord God, what is all thou canst give to a loving soul which sigheth and panteth after thee alone, and esteemeth all things as dung that she may gain thee? What is all I say, whilst thou givest not thyself, who art that one thing which is only necessary and which alone can satisfy our souls? Was it any comfort to St. Mary Magdalen, when she sought thee, to find two angels which presented themselves instead of thee? verily I cannot think it was any joy unto her. For that soul that hath set her whole love and desire on thee can never find any true satisfaction but only in thee." What
heaven; "Lume|heaven;" "Lume
Heaven, "said Law," materiality stands in life and light. The|Heaven," said Law, "materiality stands in life and light." The
highest and for some selves that which is far is easiest to find. To a certain type of mind, the veritable practice of the Presence of God is not the intimate and adorable companionship of the personal Comrade or the Inward Light, but the awestruck contemplation of the Absolute, the" naked Godhead, "source and origin of all that Is. It is an ascent to the supernal plane of perception, where" the|highest" and for some selves that which is far is easiest to find. To a certain type of mind, the veritable practice of the Presence of God is not the intimate and adorable companionship of the personal Comrade or the Inward Light, but the awestruck contemplation of the Absolute, the "naked Godhead," source and origin of all that Is. It is an ascent to the supernal plane of perception, where "the
of" a new heaven and a new earth, "or an added significance and reality in the phenomenal world. Such words as those of Julian," God is all thing that is good as to my sight, and the goodness that all thing hath, it is He, "seem to supply the link between the two. Here again we must distinguish carefully between vaguely poetic language—" the light that never was, "" every common bush afire with God "—and descriptions which can be referred to a concrete and definite psychological experience. This experience, at its best, balances and completes the experience of the Presence of God at its best. That is to say, its" note "is|of "a new heaven and a new earth," or an added significance and reality in the phenomenal world. Such words as those of Julian, "God is all thing that is good as to my sight, and the goodness that all thing hath, it is He," seem to supply the link between the two. Here again we must distinguish carefully between vaguely poetic language—" the light that never was, "" every common bush afire with God "—and descriptions which can be referred to a concrete and definite psychological experience. This experience, at its best, balances and completes the experience of the Presence of God at its best. That is to say, its "note" is
foil, "not" turn thy thoughts into thy own soul, where He is hid. "It|foil," not "turn thy thoughts into thy own soul, where He is hid." It
orison, "says Malaval," she sees Him everywhere, by one of love's secrets which is only known of those who have experienced it. The simple vision of pure love, which is marvellously penetrating, does not stop at the outer husk of creation: it penetrates to the divinity which is hidden within. Thus|orison," says Malaval, "she sees Him everywhere, by one of love's secrets which is only known of those who have experienced it. The simple vision of pure love, which is marvellously penetrating, does not stop at the outer husk of creation: it penetrates to the divinity which is hidden within." Thus
sand, "Tennyson's" Flower in the crannied wall,' Vaughan's "Each bush and oak doth know I am," and the like, are exact though over-quoted reports of "things seen" in this state of consciousness, this "simple vision of pure love": the value of which is summed up in Eckhart's profound saying. The meanest thing that one knows in God—for instance, if one could understand a flower as it has its Being in God—this would be a higher thing than the whole world! " Mystical poets of the type of Wordsworth and Walt Whitman seem to possess in a certain degree this form of illumination. It is this which Bucke, the American psychologist, analysed under the name of" Cosmic Consciousness. "It|sand," Tennyson's "Flower in the crannied wall,' Vaughan's "Each bush and oak doth know I am," and the like, are exact though over-quoted reports of "things seen" in this state of consciousness, this "simple vision of pure love": the value of which is summed up in Eckhart's profound saying." "The meanest thing that one knows in God—for instance, if one could understand a flower as it has its Being in God—this would be a higher thing than the whole world! " Mystical poets of the type of Wordsworth and Walt Whitman seem to possess in a certain degree this form of illumination. It is this which Bucke, the American psychologist, analysed under the name of "Cosmic Consciousness." It
Redness. The passage in which the" inspired shoemaker "has tried to tell us what his vision of Reality was like, to communicate something of the grave and enthusiastic travail of his being, the unspeakable knowledge of things which he attained, is one of those which arouse in all who have even the rudiments of mystical perception the sorrow and excitement of exiles who suddenly hear the accents of home. Like absolute music, it addresses itself to the whole being, not merely to the intellect. Those who will listen and be receptive will find themselves repaid by a strange sense of extended life, an exhilarating consciousness of truth. Here, if ever, is a man who is struggling to" speak|Redness." The passage in which the "inspired shoemaker" has tried to tell us what his vision of Reality was like, to communicate something of the grave and enthusiastic travail of his being, the unspeakable knowledge of things which he attained, is one of those which arouse in all who have even the rudiments of mystical perception the sorrow and excitement of exiles who suddenly hear the accents of home. Like absolute music, it addresses itself to the whole being, not merely to the intellect. Those who will listen and be receptive will find themselves repaid by a strange sense of extended life, an exhilarating consciousness of truth. Here, if ever, is a man who is struggling to "speak
the" doctrine of signatures "has|the "doctrine of signatures" has
creatures. "Lucidity of this sort seems to be an enormously enhanced form of the poetic consciousness of" otherness "in natural things—the sense of a unity in separateness, a mighty and actual Life beyond that which eye can see, a glorious reality shining through the phenomenal veil—frequent in those temperaments which are at one with life. The self then becomes conscious of the living reality of that World of Becoming, the vast arena of the Divine creativity, in which the little individual life is immersed. Alike in howling gale and singing cricket it hears the crying aloud of that '" Word which is through all things everlastingly. "It|creatures." Lucidity of this sort seems to be an enormously enhanced form of the poetic consciousness of "otherness" in natural things—the sense of a unity in separateness, a mighty and actual Life beyond that which eye can see, a glorious reality shining through the phenomenal veil—frequent in those temperaments which are at one with life. The self then becomes conscious of the living reality of that World of Becoming, the vast arena of the Divine creativity, in which the little individual life is immersed. Alike in howling gale and singing cricket it hears the crying aloud of that '" Word which is through all things everlastingly." It
vision "to which Blake laid claim; in which the visionary sees the whole visible universe transfigured, because he has" put off the rotten rags of sense and memory, "and" 'put on Imagination uncorrupt. "In this state of lucidity symbol and reality, Nature and Imagination, are seen to be One: and in it are produced all the more sublime works of art, since these owe their greatness to the impact of Reality upon the artistic mind." I know, "says Blake again," that this world is a world of imagination and vision. I see everything I paint in this world, but everybody does not see alike. To the eye of a miser a guinea is far more beautiful than the sun, and a bag worn with the use of money has more beautiful proportions than a vine filled with grapes. The tree which moves some to tears of joy is in the eyes of others only a green thing which stands in the way. Some see Nature all ridicule and deformity, and by these I shall not regulate my proportions; and some scarce see Nature at all. But to the eyes of the man of imagination, Nature is Imagination itself. As a man is, so he sees. As the eye is formed, such are its powers. You certainly mistake, when you say that the visions of fancy are not to be found in this world. To me this world is all one continued vision of fancy or imagination, and I feel flattered when I am told so. "If the Mystic Way be considered as an organic process of transcendence, this illuminated apprehension of things, this cleansing of the doors of perception, is surely what we might expect to occur as man moves towards higher centres of consciousness. It marks the self's growth towards free and conscious participation in the Absolute Life; its progressive appropriation of that life by means of the contact which exists in the deeps of man's being—the ground or spark of the soul—between the subject and the transcendental world. The surface intelligence, purified from the domination of the senses, is invaded more and more by the transcendent personality; the" New Man "who is by nature a denizen of the independent spiritual world, and whose destiny, in mystical language, is a" return to his Origin. "Hence|vision" to which Blake laid claim; in which the visionary sees the whole visible universe transfigured, because he has "put off the rotten rags of sense and memory," and "'put on Imagination uncorrupt." In this state of lucidity symbol and reality, Nature and Imagination, are seen to be One: and in it are produced all the more sublime works of art, since these owe their greatness to the impact of Reality upon the artistic mind. "I know," says Blake again, "that this world is a world of imagination and vision. I see everything I paint in this world, but everybody does not see alike. To the eye of a miser a guinea is far more beautiful than the sun, and a bag worn with the use of money has more beautiful proportions than a vine filled with grapes. The tree which moves some to tears of joy is in the eyes of others only a green thing which stands in the way. Some see Nature all ridicule and deformity, and by these I shall not regulate my proportions; and some scarce see Nature at all. But to the eyes of the man of imagination, Nature is Imagination itself. As a man is, so he sees. As the eye is formed, such are its powers. You certainly mistake, when you say that the visions of fancy are not to be found in this world. To me this world is all one continued vision of fancy or imagination, and I feel flattered when I am told so." If the Mystic Way be considered as an organic process of transcendence, this illuminated apprehension of things, this cleansing of the doors of perception, is surely what we might expect to occur as man moves towards higher centres of consciousness. It marks the self's growth towards free and conscious participation in the Absolute Life; its progressive appropriation of that life by means of the contact which exists in the deeps of man's being—the ground or spark of the soul—between the subject and the transcendental world. The surface intelligence, purified from the domination of the senses, is invaded more and more by the transcendent personality; the "New Man" who is by nature a denizen of the independent spiritual world, and whose destiny, in mystical language, is a "return to his Origin." Hence
she said," begin|she said, "begin
universe, "dwells in a world unknown to other men. He pierces the veil of imperfection, and beholds Creation with the Creator's eye. The" Pattern is shown him in the Mount. "" The whole consciousness, "says Récéjac," is flooded with light to unknown depths, under the gaze of love, from which nothing escapes. In this stage, intensity of vision and sureness of judgment are equal: and the things which the seer brings back with him when he returns to common life are not merely partial impressions, or the separate knowledge of 'science' or 'poetry.' They are rather truths which embrace the world, life and conduct: in a word, the whole consciousness. "It is curious to note in those diagrams of experience which we have inherited from the more clear-sighted philosophers and seers, indications that they have enjoyed prolonged or transitory periods of this higher consciousness; described by Récéjac as the marriage of imaginative vision with moral transcendence. I think it at least a reasonable supposition that Plato's doctrine of Ideas owed something to an intuition of this kind; for a philosophy, though it may claim to be the child of pure reason, is usually found to owe its distinctive character to the philosopher's psychological experience. The Platonic statements as to the veritable existence of the Idea of a house, a table, or a bed, and other such concrete and practical applications of the doctrine of the ideal, which have annoyed many metaphysicians, become explicable on such a psychological basis. That illuminated vision in which" 'all things are made new "can afford to embrace the homeliest as well as the sublimest things; and, as a matter of experience, it does do this, seeing all objects, as Monet saw the hayrick, as" modes of light. "Blake|universe," dwells in a world unknown to other men. He pierces the veil of imperfection, and beholds Creation with the Creator's eye. The "Pattern is shown him in the Mount. "" The whole consciousness," says Récéjac, "is flooded with light to unknown depths, under the gaze of love, from which nothing escapes. In this stage, intensity of vision and sureness of judgment are equal: and the things which the seer brings back with him when he returns to common life are not merely partial impressions, or the separate knowledge of 'science' or 'poetry.' They are rather truths which embrace the world, life and conduct: in a word, the whole consciousness." It is curious to note in those diagrams of experience which we have inherited from the more clear-sighted philosophers and seers, indications that they have enjoyed prolonged or transitory periods of this higher consciousness; described by Récéjac as the marriage of imaginative vision with moral transcendence. I think it at least a reasonable supposition that Plato's doctrine of Ideas owed something to an intuition of this kind; for a philosophy, though it may claim to be the child of pure reason, is usually found to owe its distinctive character to the philosopher's psychological experience. The Platonic statements as to the veritable existence of the Idea of a house, a table, or a bed, and other such concrete and practical applications of the doctrine of the ideal, which have annoyed many metaphysicians, become explicable on such a psychological basis. That illuminated vision in which "'all things are made new" can afford to embrace the homeliest as well as the sublimest things; and, as a matter of experience, it does do this, seeing all objects, as Monet saw the hayrick, as "modes of light." Blake
Yesod, "the" archetypal universe. "' In this are contained the realities, patterns, or Ideas, whose shadows constitute the world of appearance in which we dwell. The path of the ascending soul upon the Tree of Life leads him first from Malkuth to Yesod: 7.e., human consciousness in the course of its transcendence passes from the normal illusions of men to a deeper perception of its environment—a perception which is symbolized by the" archetypal plane "or world of Platonic Ideas." Everything in temporal nature, "says William Law," is descended out of that which is eternal, and stands as a palpable visible outbirth of it, so when we know how to separate the grossness, death, and darkness of time from it, we find what it is in its eternal state.... In Eternal Nature, or the Kingdom of Heaven, materiality stands in life and light; it is the light's glorious Body, or that garment wherewith light is clothed, and therefore has all the properties of light in it, and only differs from light as it is its brightness and beauty, as the holder and displayer of all its colours, powers, and virtues. "When Law wrote this, he may have believed that he was interpreting to English readers the unique message of his master, Jacob Boehme. As a matter of fact he was reiterating truths which a long line of practical mystics had been crying for centuries into the deaf ears of mankind. He was saying in the eighteenth century what Gregory of Nyssa had said in the fourth and Erigena in the ninth; telling the secret of that" Inviolate|Yesod," the "archetypal universe. "' In this are contained the realities, patterns, or Ideas, whose shadows constitute the world of appearance in which we dwell. The path of the ascending soul upon the Tree of Life leads him first from Malkuth to Yesod: 7.e., human consciousness in the course of its transcendence passes from the normal illusions of men to a deeper perception of its environment—a perception which is symbolized by the "archetypal plane" or world of Platonic Ideas. "Everything in temporal nature," says William Law, "is descended out of that which is eternal, and stands as a palpable visible outbirth of it, so when we know how to separate the grossness, death, and darkness of time from it, we find what it is in its eternal state.... In Eternal Nature, or the Kingdom of Heaven, materiality stands in life and light; it is the light's glorious Body, or that garment wherewith light is clothed, and therefore has all the properties of light in it, and only differs from light as it is its brightness and beauty, as the holder and displayer of all its colours, powers, and virtues." When Law wrote this, he may have believed that he was interpreting to English readers the unique message of his master, Jacob Boehme. As a matter of fact he was reiterating truths which a long line of practical mystics had been crying for centuries into the deaf ears of mankind. He was saying in the eighteenth century what Gregory of Nyssa had said in the fourth and Erigena in the ninth; telling the secret of that "Inviolate
activity." A rest most busy, "in|activity. "A rest most busy," in
not" the marks of a saint,' but "the marks of emotional and physical abnormality." ' "This is a very moderate statement of the" rational "position,|not "the marks of a saint,' but "the marks of emotional and physical abnormality." ' "This is a very moderate statement of the "rational" position,
scattered parts. "And|scattered parts." "And
language, do not" come|language, do not "come
and" imaginary|and "imaginary
faith." Such automatisms as these, "says Delacroix," are|faith." "Such automatisms as these," says Delacroix, "are
impressions," at one with the Absolute, "irradiated by the Uncreated Light, but still dissociated from the surface intelligence which it is slowly educating, seems to that surface self like another being. Hence its messages are often heard, literally, as Voices: either (1) the" immediate "or|impressions, "at one with the Absolute," irradiated by the Uncreated Light, but still dissociated from the surface intelligence which it is slowly educating, seems to that surface self like another being. Hence its messages are often heard, literally, as Voices: either (1) the "immediate" or
by Thus saith the Living Light "was|by "Thus saith the Living Light" was
most" spiritual "illusions,|most "spiritual" illusions,
happens, "he says" that|happens," he says "that
rejected. "So,|rejected." So,
favour, "she says again," nor|favour," she says again, "nor
term" vision "is barely applicable—it will be observed that consciousness is at its highest, and hallucination at its lowest point. Nothing is seen, even with the eyes of the mind: as, in the parallel case of the" substantial word, "nothing is said. It is pure apprehension: in the one case of Personality, in the other of knowledge." The immediate vision of the naked Godhead, "says Suso of this," is without doubt the pure truth: a vision is to be esteemed the more noble the more intellectual it is, the more it is stripped of all image and approaches the state of pure contemplation. "We owe to St. Teresa our finest first-hand account of this strange condition of" awareness. "It came upon her abruptly, after a period of psychic distress, and seemed to her to be an answer to her unwilling prayers that she might be" led "by some other way than that of" interior words "; which were, in the opinion of her director," so suspicious. "" I could not force myself, "she says," to desire the change, nor believe that I was under the influence of Satan. Though I was doing all I could to believe the one and to desire the other, it was not in my power to do so. "She|term "vision" is barely applicable—it will be observed that consciousness is at its highest, and hallucination at its lowest point. Nothing is seen, even with the eyes of the mind: as, in the parallel case of the "substantial word," nothing is said. It is pure apprehension: in the one case of Personality, in the other of knowledge. "The immediate vision of the naked Godhead," says Suso of this, "is without doubt the pure truth: a vision is to be esteemed the more noble the more intellectual it is, the more it is stripped of all image and approaches the state of pure contemplation." We owe to St. Teresa our finest first-hand account of this strange condition of "awareness." It came upon her abruptly, after a period of psychic distress, and seemed to her to be an answer to her unwilling prayers that she might be "led" by some other way than that of "interior words "; which were, in the opinion of her director, "so suspicious. "" I could not force myself," she says, "to desire the change, nor believe that I was under the influence of Satan. Though I was doing all I could to believe the one and to desire the other, it was not in my power to do so." She
who" though they leapt very high in the dance, did so without any lack of gracefulness. "Both are admirable examples of" passive|who "though they leapt very high in the dance, did so without any lack of gracefulness." Both are admirable examples of "passive
the" real world. "In|the "real world." In
recognized as" sane.|recognized as "sane.
facility." Again, "Thou|facility." Again," Thou
"Art, he says of it himself," has|"Art," he says of it himself, "has
that" burning Fire, "the travail of his inner mind. As in vision, so here, the contents of that inner mind, its hoarded memories, will influence the form of the message. Hence, in Boehme's works, the prevalence of that obscure Kabalistic and Alchemical imagery which baffles even his most eager readers, and which is the result of an earlier acquaintance with the works of Paracelsus, Weigel, and Sebastian Franck. Such language, however, no more discredits the" power behind the pen, "than the form under which St. Catherine of Siena apprehended the mystic marriage discredits her attainment of the unitive life. In the fruit of such automatic travail, such a" wrestling with the Angel in the way, "the|that "burning Fire," the travail of his inner mind. As in vision, so here, the contents of that inner mind, its hoarded memories, will influence the form of the message. Hence, in Boehme's works, the prevalence of that obscure Kabalistic and Alchemical imagery which baffles even his most eager readers, and which is the result of an earlier acquaintance with the works of Paracelsus, Weigel, and Sebastian Franck. Such language, however, no more discredits the "power behind the pen," than the form under which St. Catherine of Siena apprehended the mystic marriage discredits her attainment of the unitive life. In the fruit of such automatic travail, such a "wrestling with the Angel in the way," the
"The" eye which looks upon Eternity "has been given its opportunity. We have been immersed for a moment in the" 'life|"The "eye which looks upon Eternity" has been given its opportunity. We have been immersed for a moment in the "'life
turning "inwards of|turning "inwards" of
that" angels and archangels are with us, but He is more truly our own who is not only with us but in us. Contemplation—taking that term in its widest sense, as embracing all the degrees and kinds of mystical prayer—establishes communion between the soul and the Absolute by way of these complementary modes of apprehending that which is One. A. The usually uncontrollable, definitely outgoing, ecstatic experience; the attainment of Pure Being, or "flight to God." B. The more controllable ingoing experience; the breaking down of the barrier between the surface-self and those deeper levels of personality where God is met and known "'in our nothingness," and a mysterious fusion of divine and human life takes place. The one, says the Christian mystic, is the "going forth to the Father"; the other is the "marriage with the Son." Both are operated by the Spirit whose dwelling is in the "spark of the soul." Yet it is probable, in spite of the spatial language which the mystics always use concerning them, that these two experiences, in their most sublime forms, are but opposite aspects of one whole: the complementary terms of a higher synthesis beyond our span. In that consummation of love which Ruysbroeck has called "the peace of the summits" they meet: then distinctions between inward and outward, near and far, cease to have any meaning, in "the dim silence where lovers lose themselves." 'To mount to God, "says the writer of" De|that "angels and archangels are with us, but He is more truly our own who is not only with us but in us. Contemplation—taking that term in its widest sense, as embracing all the degrees and kinds of mystical prayer—establishes communion between the soul and the Absolute by way of these complementary modes of apprehending that which is One. A. The usually uncontrollable, definitely outgoing, ecstatic experience; the attainment of Pure Being, or "flight to God." B. The more controllable ingoing experience; the breaking down of the barrier between the surface-self and those deeper levels of personality where God is met and known "'in our nothingness," and a mysterious fusion of divine and human life takes place. The one, says the Christian mystic, is the "going forth to the Father"; the other is the "marriage with the Son." Both are operated by the Spirit whose dwelling is in the "spark of the soul." Yet it is probable, in spite of the spatial language which the mystics always use concerning them, that these two experiences, in their most sublime forms, are but opposite aspects of one whole: the complementary terms of a higher synthesis beyond our span. In that consummation of love which Ruysbroeck has called "the peace of the summits" they meet: then distinctions between inward and outward, near and far, cease to have any meaning, in "the dim silence where lovers lose themselves." 'To mount to God," says the writer of "De
desire," All there is so still and mysterious and so desolate: for there is nothing there but God only, and nothing strange.... This Wilderness is the Quiet Desert of the Godhead, into which He leads all who are to receive this inspiration of God, now or in Eternity. "From this" quiet desert, "this still plane of being, so near to her though she is far from it, the normal self is separated by all the" unquiet desert "of sensual existence. Yet it stretches through and in her, the stuff of Reality, the very Ground of her being, since it is, in Julian's words," the Substance of all that is ": linking that being at once with the universe and with God." God is near us, but we are far from Him, God is within, we are without, God is at home, we are in the far country, "said Meister Eckhart, struggling to express the nature of this" intelligible|desire, "All there is so still and mysterious and so desolate: for there is nothing there but God only, and nothing strange.... This Wilderness is the Quiet Desert of the Godhead, into which He leads all who are to receive this inspiration of God, now or in Eternity." From this "quiet desert," this still plane of being, so near to her though she is far from it, the normal self is separated by all the "unquiet desert" of sensual existence. Yet it stretches through and in her, the stuff of Reality, the very Ground of her being, since it is, in Julian's words, "the Substance of all that is ": linking that being at once with the universe and with God. "God is near us, but we are far from Him, God is within, we are without, God is at home, we are in the far country," said Meister Eckhart, struggling to express the nature of this "intelligible
Grou," the soul is united to God in its ground, the created intelligence to the Intelligence Increate, without the intervention of imagination or reason, or of anything but a very simple attention of the mind and an equally simple application of the will. "On|Grou, "the soul is united to God in its ground, the created intelligence to the Intelligence Increate, without the intervention of imagination or reason, or of anything but a very simple attention of the mind and an equally simple application of the will." On
orison, "emptiness," nothingness, "" entire surrender, "" peaceful love in life naughted, "say the mystics again and again. Where apprehension of the divine comes by way of vision or audition, this is but a concession to human weakness; a sign, they think, that" sensitive|orison," "emptiness," "nothingness, "" entire surrender, "" peaceful love in life naughted," say the mystics again and again. Where apprehension of the divine comes by way of vision or audition, this is but a concession to human weakness; a sign, they think, that "sensitive
Victor's" four|Victor's "four
The" Sons of God, "however, like the sons of men, begin as babies; and their first lessons must not be too hard. Therefore the educative process conforms to and takes advantage of every step of the natural process of growth: as we, in the education of our children, make the natural order in which their faculties develop the basis of our scheme of cultivation. Recollection, Quiet, and Contemplation, then, answer to the order in which the mystic's powers unfold. Roughly speaking, we shall find that the form of spiritual attention which is called" Meditative "or" Recollective "goes side by side with the Purification of the Self; that" Quiet "tends to be characteristic of Illumination; that Contemplation proper—at any rate in its higher forms—is most fully experienced by those who have attained, or nearly attained, the Unitive Way. At the same time, just as the self in its" first mystic life, "before it has passed through the dark night of the spirit, often seems to run through the whole gamut of spiritual states, and attain that immediate experience of the Absolute which it seeks—though as a fact it has not reached those higher levels of consciousness on which true and permanent union takes place—so too in its orison. At any point in its growth it may experience for brief periods that imageless and overpowering sense of identity with the Absolute Life—that loving and exalted absorption in God—which is called" passive union, "and anticipates the consciousness which is characteristic of the unitive life. Over and over again in its" prayerful process "it recapitulates in little the whole great process of its life. It runs up for an instant to levels where it is not yet strong enough to dwell:" seeks God in its ground "and|The "Sons of God," however, like the sons of men, begin as babies; and their first lessons must not be too hard. Therefore the educative process conforms to and takes advantage of every step of the natural process of growth: as we, in the education of our children, make the natural order in which their faculties develop the basis of our scheme of cultivation. Recollection, Quiet, and Contemplation, then, answer to the order in which the mystic's powers unfold. Roughly speaking, we shall find that the form of spiritual attention which is called "Meditative" or "Recollective" goes side by side with the Purification of the Self; that "Quiet" tends to be characteristic of Illumination; that Contemplation proper—at any rate in its higher forms—is most fully experienced by those who have attained, or nearly attained, the Unitive Way. At the same time, just as the self in its "first mystic life," before it has passed through the dark night of the spirit, often seems to run through the whole gamut of spiritual states, and attain that immediate experience of the Absolute which it seeks—though as a fact it has not reached those higher levels of consciousness on which true and permanent union takes place—so too in its orison. At any point in its growth it may experience for brief periods that imageless and overpowering sense of identity with the Absolute Life—that loving and exalted absorption in God—which is called "passive union," and anticipates the consciousness which is characteristic of the unitive life. Over and over again in its "prayerful process" it recapitulates in little the whole great process of its life. It runs up for an instant to levels where it is not yet strong enough to dwell: "seeks God in its ground" and
than known," 'by|than known, "'by
its" most hidden cell. "That self is as yet unacquainted with the strange plane of silence which so soon becomes familiar to those who attempt even the lowest activities of the contemplative life; where the self is released from succession, the noises of the world are never heard, and the great adventures of the spirit take place. It stands here between the two planes of its being; the Eye of Time is still awake. It knows that it wants to enter the inner world, that" interior|its "most hidden cell." That self is as yet unacquainted with the strange plane of silence which so soon becomes familiar to those who attempt even the lowest activities of the contemplative life; where the self is released from succession, the noises of the world are never heard, and the great adventures of the spirit take place. It stands here between the two planes of its being; the Eye of Time is still awake. It knows that it wants to enter the inner world, that "interior
now a living, somehow self-acting recollection—with God, His peace, power, and presence, right in the midst of this rose of spiritual fragrance. "With this surrender to something bigger, as with the surrender of conversion, comes an immense relief of strain. This is" Quiet "in its most perfect form: this sinking, as it were, of the little child of the Infinite into its Father's arms. The giving up of I-hood, the process of self-stripping, which we have seen to be the essence of the purification of the self, finds its parallel in this phase of the contemplative experience. Here, in this complete cessation of man's proud effort to do somewhat of himself, Humility, who rules the Fourth Degree of Love, begins to be known in her paradoxical beauty and power. Consciousness loses to find, and dies that it may live. No longer, in Rolle's pungent phrase, is it a" Raunsaker|now "a living, somehow self-acting recollection—with God, His peace, power, and presence, right in the midst of this rose of spiritual fragrance." With this surrender to something bigger, as with the surrender of conversion, comes an immense relief of strain. This is "Quiet" in its most perfect form: this sinking, as it were, of the little child of the Infinite into its Father's arms. The giving up of I-hood, the process of self-stripping, which we have seen to be the essence of the purification of the self, finds its parallel in this phase of the contemplative experience. Here, in this complete cessation of man's proud effort to do somewhat of himself, Humility, who rules the Fourth Degree of Love, begins to be known in her paradoxical beauty and power. Consciousness loses to find, and dies that it may live. No longer, in Rolle's pungent phrase, is it a "Raunsaker
thee! "It is an admonition against spiritual worry, an entreaty to the individual, already at work twisting experience to meet his own conceptions, to let things be as they are, to receive and be content. Leave off doing, that you may be. Leave off analysis, that you may know." That meek darkness be thy mirror "—humble receptivity is the watchword of this state." In this, "says Eckhart finely," the|thee!" It is an admonition against spiritual worry, an entreaty to the individual, already at work twisting experience to meet his own conceptions, to let things be as they are, to receive and be content. Leave off doing, that you may be. Leave off analysis, that you may know. "That meek darkness be thy mirror "—humble receptivity is the watchword of this state. "In this," says Eckhart finely, "the
the" supernatural "actions of the soul." This true orison of quiet, "she says," 'has|the "supernatural" actions of the soul. "This true orison of quiet," she says, "'has
effort, "says St. Teresa." A naked intent stretching, "says the" Pystle of Private Counsel. "These words mark the frontier between the true and healthy mystic state of" Quiet "and its morbid perversion in" Quietism ": the difference between the tense stillness of the athlete and the limp passivity of the sluggard, who is really lazy, though he looks resigned. True" Quiet "is a means, not an end: is actively embraced, not passively endured. It isa a phase in the self's growth in contemplation; a bridge which leads from its old and unco-ordinated life of activity to its new, unified life of deep action—the real" mystic|effort," says St. Teresa. "A naked intent stretching," says the "Pystle of Private Counsel." These words mark the frontier between the true and healthy mystic state of "Quiet" and its morbid perversion in "Quietism ": the difference between the tense stillness of the athlete and the limp passivity of the sluggard, who is really lazy, though he looks resigned. True "Quiet" is a means, not an end: is actively embraced, not passively endured. It isa a phase in the self's growth in contemplation; a bridge which leads from its old and unco-ordinated life of activity to its new, unified life of deep action—the real "mystic
say. My mind, "says St. Augustine, in his account of his first purely contemplative glimpse of the One Reality," withdrew|say." "My mind," says St. Augustine, in his account of his first purely contemplative glimpse of the One Reality, "withdrew
Then" transcendental|Then "transcendental
and" inward voices. "In others we find what seems to be a development of the" Quiet ": a state which the subject describes as a blank absorption, a darkness, or" contemplation im caligine. Sometimes|and "inward voices." In others we find what seems to be a development of the "Quiet ": a state which the subject describes as a blank absorption, a darkness, or "contemplation im caligine." Sometimes
God. This is the" passive|God." This is the "passive
ecstasy." Contemplation, "he says," places|ecstasy. "Contemplation," he says, "places
have" come within the city ": have, in the metaphor of Plotinus," taken flight towards the Thought of God. "What,|have "come within the city ": have, in the metaphor of Plotinus, "taken flight towards the Thought of God." What,
Richard Rolle, the|Richard Rolle, "the
an" unplumbed abyss "in which the" emptiness, "the" nothing, "the" Dark "on|an "unplumbed abyss" in which the "emptiness," the "nothing," the "Dark" on
Being" where man existed in God from all Eternity, "the soul's adventures when," stripped of its very life, "it" 'sails the wild billows of the sea divine. "But|Being "where man existed in God from all Eternity," the soul's adventures when, "stripped of its very life," it "'sails the wild billows of the sea divine." But
Here, "says Maeterlinck," 'we|Here," says Maeterlinck, "'we
image," Feelingly fed with the savour of His invisible blessed Face. "All|image, "Feelingly fed with the savour of His invisible blessed Face." All
Light. "Nothing more profitable, nothing merrier than grace of contemplation!" cries Rolle, "that lifts us from this low and offers to God. What is grace of contemplation but beginning of joy? what is parfiteness of joy but grace confirmed?" In such "bright contemplation" as this, says "The Mirror of Simple Souls," the soul is full gladsome and jolly. "Utter|Light." "Nothing more profitable, nothing merrier than grace of contemplation!" cries Rolle, "that lifts us from this low and offers to God. What is grace of contemplation but beginning of joy? what is parfiteness of joy but grace confirmed?" In such "bright contemplation" as this, says "The Mirror of Simple Souls," "the soul is full gladsome and jolly." Utter
Him "expresses in epigram its combination of rapturous attainment and insatiable desire: its apprehension of a Presence at once friendly and divine. So too does her description of the Tenth Revelation of Love, when" with this sweet enjoying He showed unto mine understanding in part the blessed Godhead, stirring then the poor soul to understand, as it may be said; that is, to think on the endless Love that was without beginning, and is, and shall be ever. And with this our good Lord said full blissfully, Lo, how that I loved thee, as if He had said, My darling, behold and see thy Lord, thy God that is thy Maker, and thine endless joy. "" The eyes of her soul were opened, "says the scribe to whom Angela of Foligno dictated her revelations." And|Him" expresses in epigram its combination of rapturous attainment and insatiable desire: its apprehension of a Presence at once friendly and divine. So too does her description of the Tenth Revelation of Love, when "with this sweet enjoying He showed unto mine understanding in part the blessed Godhead, stirring then the poor soul to understand, as it may be said; that is, to think on the endless Love that was without beginning, and is, and shall be ever. And with this our good Lord said full blissfully, Lo, how that I loved thee, as if He had said, My darling, behold and see thy Lord, thy God that is thy Maker, and thine endless joy. "" The eyes of her soul were opened," says the scribe to whom Angela of Foligno dictated her revelations. "And
understanding on one side. The movement of the contemplative must be a movement of the whole man: he is to" precipitate himself, free and unfettered, "into|understanding" on one side. The movement of the contemplative must be a movement of the whole man: he is to "precipitate himself, free and unfettered," into
the" Cloud of Unknowing ": the first step towards mystical knowledge of the Absolute." For Truth and Humility are full true sisters, "says|the "Cloud of Unknowing ": the first step towards mystical knowledge of the Absolute. "For Truth and Humility are full true sisters," says
sayest, "says the author of The|sayest," says the author of "The
befalleth. "So long, therefore, as the object of the mystic's contemplation is amenable to thought, is something which he can" know, "he may be quite sure that it is not the Absolute; but only a partial image or symbol of the Absolute. To find that final Reality, he must enter into the" cloud|befalleth." So long, therefore, as the object of the mystic's contemplation is amenable to thought, is something which he can "know," he may be quite sure that it is not the Absolute; but only a partial image or symbol of the Absolute. To find that final Reality, he must enter into the "cloud
darkness, "says the same great mystic," I|darkness," says the same great mystic, "I
comprehend it?" Master.|comprehend it? "Master.
of" The Cloud of Unknowing "is particularly explicit as to the sense of dimness and confusion which overwhelms the self when it first enters this Dark; a proceeding which is analogous to that annihilation of thought in the interests of passive receptivity which we have studied in the" Quiet.|of "The Cloud of Unknowing" is particularly explicit as to the sense of dimness and confusion which overwhelms the self when it first enters this Dark; a proceeding which is analogous to that annihilation of thought in the interests of passive receptivity which we have studied in the "Quiet.
it, "he says of the neophyte's first vague steps in contemplation," thou|it," he says of the neophyte's first vague steps in contemplation, "thou
the" substance of all that Is. "It|the "substance of all that Is." It
its" nothingness "for the dissecting knife of reason, its supreme fruitfulness for expansive, active love—with so delicate an insight as St. John of the Cross. In his work the Christian touch of personal rapture vivifies the exact and sometimes arid descriptions of the Neoplatonic mystics. A great poet as well as a great mystic, in his poem on the" Obscure Night, "he|its "nothingness" for the dissecting knife of reason, its supreme fruitfulness for expansive, active love—with so delicate an insight as St. John of the Cross. In his work the Christian touch of personal rapture vivifies the exact and sometimes arid descriptions of the Neoplatonic mystics. A great poet as well as a great mystic, in his poem on the "Obscure Night," he
plight. "All is here: the secrecy of the contemplative's true life, unseen of other men, his deliberate and active abandonment of the comfortable house of the senses, the dim, unknown plane of being into which his ardent spirit must plunge—a" night more lovely than the dawn of light "—the Inward Light, the fire of mystic love, which guides his footsteps" more surely than the shining of noon-tide ": the self-giving ecstasy of the consummation" wholly for Him, and save Himself for none, "in which lover attains communion with Beloved" in|plight." All is here: the secrecy of the contemplative's true life, unseen of other men, his deliberate and active abandonment of the comfortable house of the senses, the dim, unknown plane of being into which his ardent spirit must plunge—a "night more lovely than the dawn of light "—the Inward Light, the fire of mystic love, which guides his footsteps "more surely than the shining of noon-tide ": the self-giving ecstasy of the consummation "wholly for Him, and save Himself for none," in which lover attains communion with Beloved "in
heed. Doubtless the" dark transcendence "reported|heed." Doubtless the "dark transcendence" reported
understood.' Clearly,|understood.'" Clearly,
imagine, "says St. Teresa in another place," that|imagine," says St. Teresa in another place, "that
a" somewhat "' of which that surface-consciousness becomes aware when it awakes. True contemplation, as the mystics are constantly assuring us, must always be judged by its fruits. If it be genuine, work has been done during the period of apparent passivity. The deeper self has escaped, has risen to freedom, and returns other than it was before. We must remember that Teresa is speaking from experience, and that her temperamental peculiarities will modify the form which this experience takes." The soul, "she says," neither|a "somewhat "' of which that surface-consciousness becomes aware when it awakes. True contemplation, as the mystics are constantly assuring us, must always be judged by its fruits. If it be genuine, work has been done during the period of apparent passivity. The deeper self has escaped, has risen to freedom, and returns other than it was before. We must remember that Teresa is speaking from experience, and that her temperamental peculiarities will modify the form which this experience takes. "The soul," she says, "neither
it. It is hardly a paradox to say, "says Myers," that|it. "It is hardly a paradox to say," says Myers, "that
life, says Malaval," teach that there are two sorts of rapture, which must be carefully distinguished. The first are produced in persons but little advanced in the Way, and still full of selfhood; either by the force of a heated imagination which vividly apprehends a sensible object, or by the artifice of the Devil. These are the raptures which St. Teresa calls, in various parts of her works, Raptures of Feminine Weakness. The other sort of Rapture is, on the contrary, the effect of pure intellectual vision in those who have a great and generous love for God. To generous souls who have utterly renounced themselves, God never fails in these raptures to communicate high things. "All the mystics agree with Malaval in finding the test of a true ecstasy, not in its outward sign, but in its inward grace, its after-value: and here psychology would do well to follow their example. The ecstatic states, which are supreme instances of the close connection between body and soul, have bodily as well as mental results: and those results are as different and as characteristic as those observed in healthy and in morbid organic processes. If the concentration has been upon the highest centre of consciousness, the organ of spiritual perception—if a door has really been opened by which the self has escaped for an instant to the vision of That Which Is—the ecstasy will be good for life. The entrancement of disease, on the contrary, is always bad for life. Its concentration being upon the lower instead of the higher levels of mentality, it depresses rather than enhances the vitality, the fervour, or the intelligence of its subject: and leaves behind it an enfeebled will, and often moral and intellectual chaos." Ecstasies that do not produce considerable profit either to the persons themselves or others, deserve to be suspected, "says|life," says Malaval, "teach that there are two sorts of rapture, which must be carefully distinguished. The first are produced in persons but little advanced in the Way, and still full of selfhood; either by the force of a heated imagination which vividly apprehends a sensible object, or by the artifice of the Devil. These are the raptures which St. Teresa calls, in various parts of her works, Raptures of Feminine Weakness. The other sort of Rapture is, on the contrary, the effect of pure intellectual vision in those who have a great and generous love for God. To generous souls who have utterly renounced themselves, God never fails in these raptures to communicate high things." All the mystics agree with Malaval in finding the test of a true ecstasy, not in its outward sign, but in its inward grace, its after-value: and here psychology would do well to follow their example. The ecstatic states, which are supreme instances of the close connection between body and soul, have bodily as well as mental results: and those results are as different and as characteristic as those observed in healthy and in morbid organic processes. If the concentration has been upon the highest centre of consciousness, the organ of spiritual perception—if a door has really been opened by which the self has escaped for an instant to the vision of That Which Is—the ecstasy will be good for life. The entrancement of disease, on the contrary, is always bad for life. Its concentration being upon the lower instead of the higher levels of mentality, it depresses rather than enhances the vitality, the fervour, or the intelligence of its subject: and leaves behind it an enfeebled will, and often moral and intellectual chaos." Ecstasies that do not produce considerable profit either to the persons themselves or others, deserve to be suspected," says
Maury," separates|Maury, "separates
"In" complete mono-ideism "then,|"In "complete mono-ideism" then,
Dialogue. "Here,|Dialogue." Here,
the" Triple Star, "no less than by the mystic saints—so too this apotheosis of contemplation, the ecstatic state, sometimes appears in a less violent form, acting healthily and normally, in artistic and creative personalities at a complete stage of development. It may accompany the prophetic intuitions of the seer, the lucidity of the great metaphysician, the artist's supreme perception of beauty or truth. As the saint is" caught up to God, "so these are" caught up "to their vision: their partial apprehensions of the Absolute Life. Those joyous, expansive outgoing sensations, characteristic of the ecstatic consciousness, are theirs also. Their greatest creations are translations to us, not of something they have thought, but of something they have known, in a moment of ecstatic union with the" great|the "Triple Star," no less than by the mystic saints—so too this apotheosis of contemplation, the ecstatic state, sometimes appears in a less violent form, acting healthily and normally, in artistic and creative personalities at a complete stage of development. It may accompany the prophetic intuitions of the seer, the lucidity of the great metaphysician, the artist's supreme perception of beauty or truth. As the saint is "caught up to God," so these are "caught up" to their vision: their partial apprehensions of the Absolute Life. Those joyous, expansive outgoing sensations, characteristic of the ecstatic consciousness, are theirs also. Their greatest creations are translations to us, not of something they have thought, but of something they have known, in a moment of ecstatic union with the "great
the" pure mono-ideism, "which the psychologist identifies with ecstasy, though doubtless a part, is far from being the whole content of this state, True, the ecstatic is absorbed in his one idea, his one love: he is in it and with it: it fills his universe. But this unified state of consciousness does not merely pore upon something already possessed. When it only does this, it is diseased. Its true business is pure perception. It is outgoing, expansive: its goal is something beyond itself. The rearrangement of the psychic self which occurs in ecstasy is not merely concerned with the normal elements of consciousness. It is rather a temporary unification of consciousness round that centre of transcendental perception which mystics call the" apex "or the" spark of the soul. "Those|the "pure mono-ideism," which the psychologist identifies with ecstasy, though doubtless a part, is far from being the whole content of this state, True, the ecstatic is absorbed in his one idea, his one love: he is in it and with it: it fills his universe. But this unified state of consciousness does not merely pore upon something already possessed. When it only does this, it is diseased. Its true business is pure perception. It is outgoing, expansive: its goal is something beyond itself. The rearrangement of the psychic self which occurs in ecstasy is not merely concerned with the normal elements of consciousness. It is rather a temporary unification of consciousness round that centre of transcendental perception which mystics call the "apex" or the "spark of the soul." Those
of time" like|of time "like
ineffable" awareness, "en|ineffable "awareness," en
transport, "she says," is this. In a trance the soul gradually dies to outward things, losing the senses and living unto God. But a transport comes on by one sole act of His Majesty, wrought in the innermost part of the soul with such swiftness that it is as if the higher part thereof were carried away, and the soul were leaving the body. Rapture,|transport," she says, "is this. In a trance the soul gradually dies to outward things, losing the senses and living unto God. But a transport comes on by one sole act of His Majesty, wrought in the innermost part of the soul with such swiftness that it is as if the higher part thereof were carried away, and the soul were leaving the body." Rapture,
she says, "When|she says," "When
far away. "They|far away." They
soul, "says St. Teresa," the|soul," says St. Teresa, "the
before. "It initiates them into" heavenly secrets, "and if it does not do this it is no" true rapture, "but a" physical weakness such as women are prone to owing to their delicacy of constitution. "Its sharpness and violence, however, leave considerable mental disorder behind:" This|before." It initiates them into "heavenly secrets," and if it does not do this it is no "true rapture," but a "physical weakness such as women are prone to owing to their delicacy of constitution." Its sharpness and violence, however, leave considerable mental disorder behind: "This
goal." Such great graces, "says St. Teresa," leave the soul avid of total possession of that Divine Bridegroom who has conferred them. "Hence the ecstatic states do not merely lift the self to an abnormal degree of knowledge: they enrich her life, contribute to the remaking of her consciousness, develop and uphold the" strong and stormy love which drives her home. "They give her the clearest vision she can have of that transcendent standard to which she must conform: entail her sharpest consciousness of the inflow of that Life on which her little striving life depends. Little wonder, then, that—though the violence of the onset may often try his body to the full—the mystic comes forth from a" good ecstasy "as|goal. "Such great graces," says St. Teresa," leave the soul avid of total possession of that Divine Bridegroom who has conferred them." Hence the ecstatic states do not merely lift the self to an abnormal degree of knowledge: they enrich her life, contribute to the remaking of her consciousness, develop and uphold the "strong and stormy love which drives her home." They give her the clearest vision she can have of that transcendent standard to which she must conform: entail her sharpest consciousness of the inflow of that Life on which her little striving life depends. Little wonder, then, that—though the violence of the onset may often try his body to the full—the mystic comes forth from a "good ecstasy" as
Soul "is due to the double fact of the exhaustion of an old state, and the growth towards a new state of consciousness. It is a" growing pain "in|Soul" is due to the double fact of the exhaustion of an old state, and the growth towards a new state of consciousness. It is a "growing pain" in
powers, "says Augustine Baker, the skilled director of souls, here anticipating the modern psychologist." Here consequently, "he continues," 'her|powers," says Augustine Baker, the skilled director of souls, here anticipating the modern psychologist. "Here consequently," he continues, "'her
humanity, "said the Eternal Wisdom to Suso," is the road which all must tread who would come to that which thou seekest. "This" hard saying "might almost be used as a test by which to distinguish the genuine mystic life from its many and specious imitations. The self in its first purgation has cleansed the mirror of perception; hence, in its illuminated life, has seen Reality. In so doing it has transcended the normal perceptive powers of" natural "man, immersed in the illusions of sense. Now, it has got to be reality: a very different thing. For this a new and more drastic purgation is needed—not of the organs of perception, but of the very shrine of self: that" heart "which is the seat of personality, the source of its love and will. In the stress and anguish of the Night, when it turns back from the vision of the Infinite to feel again the limitations of the finite, the self loses the power to Do; and learns to surrender its will to the operation of a larger Life, that it may Be. At the end of such a long and cruel transition," says Lucie-Christine, "how much more supple the soul feels itself to be in the Hand of God, how much more detached from all that is not God! She sees clearly in herself the fruits of humility and patience, and feels her love ascending more purely and directly to God in proportion as she has realized the Nothingness of herself and all things. We must remember in the midst of our analysis, that the mystic life is a life of love: that the Object of the mystic's final quest and of his constant intuition is an object of adoration and supreme desire." With Thee, a prison would be a rose garden, oh Thou ravisher of hearts: with Thee, Hell would be Paradise, oh Thou cheerer of souls, "said Jalalu 'd Din. Hence for the mystic who has once known the Beatific Vision there can be no greater grief than the withdrawal of this Object from his field of consciousness; the loss of this companionship, the extinction of this Light. Therefore, whatever form the" Dark Night "assumes,|humanity," said the Eternal Wisdom to Suso, "is the road which all must tread who would come to that which thou seekest." This "hard saying "might almost be used as a test by which to distinguish the genuine mystic life from its many and specious imitations. The self in its first purgation has cleansed the mirror of perception; hence, in its illuminated life, has seen Reality. In so doing it has transcended the normal perceptive powers of "natural" man, immersed in the illusions of sense. Now, it has got to be reality: a very different thing. For this a new and more drastic purgation is needed—not of the organs of perception, but of the very shrine of self: that "heart" which is the seat of personality, the source of its love and will. In the stress and anguish of the Night, when it turns back from the vision of the Infinite to feel again the limitations of the finite, the self loses the power to Do; and learns to surrender its will to the operation of a larger Life, that it may Be. "At the end of such a long and cruel transition," says Lucie-Christine, "how much more supple the soul feels itself to be in the Hand of God, how much more detached from all that is not God! She sees clearly in herself the fruits of humility and patience, and feels her love ascending more purely and directly to God in proportion as she has realized the Nothingness of herself and all things." We must remember in the midst of our analysis, that the mystic life is a life of love: that the Object of the mystic's final quest and of his constant intuition is an object of adoration and supreme desire. "With Thee, a prison would be a rose garden, oh Thou ravisher of hearts: with Thee, Hell would be Paradise, oh Thou cheerer of souls," said Jalalu 'd Din. Hence for the mystic who has once known the Beatific Vision there can be no greater grief than the withdrawal of this Object from his field of consciousness; the loss of this companionship, the extinction of this Light. Therefore, whatever form the "Dark Night" assumes,
us. The" eye which looked upon Eternity "has|us." The "eye which looked upon Eternity" has
deeply, "says St. John of the Cross," is|deeply," says St. John of the Cross, "is
have God.' 'Quit|have God.' "'Quit
first, "says Tauler again," do we attain to the fullness of God's love as His children, when it is no longer happiness or misery, prosperity or adversity, that draws us to Him or keeps us back from Him. What we should then experience none can utter; but it would be something far better than when we were burning with the first flame of love, and had great emotion, but less true submission. "In Illumination, the soul, basking in the Uncreated Light, identified the Divine Nature with the divine light and sweetness which it then enjoyed. Its consciousness of the transcendent was chiefly felt as an increase of personal vision and personal joy Thus, in that apparently selfless state, the" I, the Me, the Mine, "though spiritualized, still remained intact. The mortification of the senses was more than repaid by the rich and happy life which this mortification conferred upon the soul. But before real and permanent union with the Absolute can take place: before the whole self can learn to live on those high levels where—its being utterly surrendered to the Infinite Will—it can be wholly transmuted in God, merged in the great life of the All, this dependence on personal joys must be done away. The spark of the soul, the fast-growing germ of divine humanity, must so invade every corner of character that the self can only say with St. Catherine of Genoa," My me is God: nor do I know my selfhood except in God. "The various torments and desolations of the Dark Night constitute this last and drastic purgation of the spirit; the doing away of separateness, the annihilation of selfhood, even though all that self now claims for its own be the Love of God. Such a claim—which is really a claim to entire felicity, since the soul which possesses it needs nothing more—is felt by these great spirits to sully the radiance of their self-giving love." All that I would here say of these inward delights and enjoyments, "says William Law," is only this; they are not holiness, they are not piety, they are not perfection; but they are God's gracious allurements and calls to seek after holiness and spiritual perfection... and ought rather to convince us that we are as yet but babes, than that we are really men of God.... This alone is the true Kingdom of God opened in the soul when, stripped of all selfishness, it has only one love and one will in it; when it has no motion or desire but what branches from the Love of God, and resigns itself wholly to the Will of God.... To sum up all in a word: Nothing hath separated us from God but our own will, or rather our own will is our separation from God. All the disorder and corruption and malady of our nature lies in a certain fixedness of our own will, imagination, and desire, wherein we live to ourselves, are our own centre and circumference, act wholly from ourselves, according to our own will, imagination, and desires. There is not the smallest degree of evil in us but what arises from this selfishness, because we are thus all in all to ourselves.... To be humble, mortified, devout, patient in a certain degree, and to be persecuted for our virtues, is no hurt to this selfishness; nay, spiritual-self must have all these virtues to subsist upon, and his life consists in seeing, knowing, and feeling the bulk, strength, and reality of them. But still, in all this show and glitter of virtue, there is an unpurified bottom on which they stand, there is a selfishness which can no more enter into the Kingdom of Heaven than the grossness of flesh and blood can enter into it. What we are to feel and undergo in these last purifications, when the deepest root of all selfishness, as well spiritual as natural, is to be plucked up and torn from us, or how we shall be able to stand in that trial, are both of them equally impossible to be known by us beforehand. "The self, then, has got to learn to cease to be its" own centre and circumference': to make that final surrender which is the price of final peace. In the Dark Night the starved and tortured spirit learns through an anguish which is "itself an orison" to accept lovelessness for the sake of Love, Nothingness for the sake of the All; dies without any sure promise of life, loses when it hardly hopes to find. It sees with amazement the most sure foundations of its transcendental life crumble beneath it, dwells in a darkness which seems to hold no promise of a dawn. This is what the German mystics call the "upper school of true resignation" or of "suffering love"; the last test of heroic detachment, of manliness, of spiritual courage. Though such an experience is "passive" in the sense that the self can neither enter nor leave it at will, it is a direct invitation to active endurance, a condition of stress in which work is done. Thus, when St. Catherine of Siena was tormented by hideous visions of sin, she was being led by her deeper self to the heroic acceptance of this subtle form of torture, almost unendurable to her chaste and delicate mind. When these trials had brought her to the point at which she ceased to resist them, but exclaimed, "I have chosen suffering for my consolation," their business was done. They ceased. More significant still, when she asked, "Where wast Thou, Lord, when I was tormented by this foulness?" the Divine Voice answered, "I was in thy heart.'" In order to raise the soul from imperfection, "said the Voice of God to St. Catherine in her Dialogue," I|first," says Tauler again, "do we attain to the fullness of God's love as His children, when it is no longer happiness or misery, prosperity or adversity, that draws us to Him or keeps us back from Him. What we should then experience none can utter; but it would be something far better than when we were burning with the first flame of love, and had great emotion, but less true submission." In Illumination, the soul, basking in the Uncreated Light, identified the Divine Nature with the divine light and sweetness which it then enjoyed. Its consciousness of the transcendent was chiefly felt as an increase of personal vision and personal joy Thus, in that apparently selfless state, the "I, the Me, the Mine," though spiritualized, still remained intact. The mortification of the senses was more than repaid by the rich and happy life which this mortification conferred upon the soul. But before real and permanent union with the Absolute can take place: before the whole self can learn to live on those high levels where—its being utterly surrendered to the Infinite Will—it can be wholly transmuted in God, merged in the great life of the All, this dependence on personal joys must be done away. The spark of the soul, the fast-growing germ of divine humanity, must so invade every corner of character that the self can only say with St. Catherine of Genoa, "My me is God: nor do I know my selfhood except in God." The various torments and desolations of the Dark Night constitute this last and drastic purgation of the spirit; the doing away of separateness, the annihilation of selfhood, even though all that self now claims for its own be the Love of God. Such a claim—which is really a claim to entire felicity, since the soul which possesses it needs nothing more—is felt by these great spirits to sully the radiance of their self-giving love. "All that I would here say of these inward delights and enjoyments," says William Law, "is only this; they are not holiness, they are not piety, they are not perfection; but they are God's gracious allurements and calls to seek after holiness and spiritual perfection... and ought rather to convince us that we are as yet but babes, than that we are really men of God.... This alone is the true Kingdom of God opened in the soul when, stripped of all selfishness, it has only one love and one will in it; when it has no motion or desire but what branches from the Love of God, and resigns itself wholly to the Will of God.... To sum up all in a word: Nothing hath separated us from God but our own will, or rather our own will is our separation from God. All the disorder and corruption and malady of our nature lies in a certain fixedness of our own will, imagination, and desire, wherein we live to ourselves, are our own centre and circumference, act wholly from ourselves, according to our own will, imagination, and desires. There is not the smallest degree of evil in us but what arises from this selfishness, because we are thus all in all to ourselves.... To be humble, mortified, devout, patient in a certain degree, and to be persecuted for our virtues, is no hurt to this selfishness; nay, spiritual-self must have all these virtues to subsist upon, and his life consists in seeing, knowing, and feeling the bulk, strength, and reality of them. But still, in all this show and glitter of virtue, there is an unpurified bottom on which they stand, there is a selfishness which can no more enter into the Kingdom of Heaven than the grossness of flesh and blood can enter into it. What we are to feel and undergo in these last purifications, when the deepest root of all selfishness, as well spiritual as natural, is to be plucked up and torn from us, or how we shall be able to stand in that trial, are both of them equally impossible to be known by us beforehand. "The self, then, has got to learn to cease to be its "own centre and circumference': to make that final surrender which is the price of final peace. In the Dark Night the starved and tortured spirit learns through an anguish which is "itself an orison" to accept lovelessness for the sake of Love, Nothingness for the sake of the All; dies without any sure promise of life, loses when it hardly hopes to find. It sees with amazement the most sure foundations of its transcendental life crumble beneath it, dwells in a darkness which seems to hold no promise of a dawn. This is what the German mystics call the "upper school of true resignation" or of "suffering love"; the last test of heroic detachment, of manliness, of spiritual courage. Though such an experience is "passive" in the sense that the self can neither enter nor leave it at will, it is a direct invitation to active endurance, a condition of stress in which work is done. Thus, when St. Catherine of Siena was tormented by hideous visions of sin, she was being led by her deeper self to the heroic acceptance of this subtle form of torture, almost unendurable to her chaste and delicate mind. When these trials had brought her to the point at which she ceased to resist them, but exclaimed, "I have chosen suffering for my consolation," their business was done. They ceased. More significant still, when she asked, "Where wast Thou, Lord, when I was tormented by this foulness?" the Divine Voice answered, "I was in thy heart.' "In order to raise the soul from imperfection," said the Voice of God to St. Catherine in her Dialogue, "I
till" nothing|till "nothing
Night." The soul, "says Madame Guyon in a passage of unusual beauty," after many a redoubled death, expires at last in the arms of Love; but she is unable to perceive these arms.... Then, reduced to Nought, there is found in her ashes a seed of immortality, which is preserved in these ashes and will germinate in its season. But she knows not this; and does not expect ever to see herself living again. "Moreover," the soul which is reduced to the Nothing, ought to dwell therein; without wishing, since she is now but dust, to issue from this state, nor, as before, desiring to live again. She must remain as something which no longer exists: and this, in order that the Torrent may drown itself and lose itself in the Sea, never to find itself in its selfhood again: that it may become one and the same thing with the Sea. "So Hilton says of the" naughted|Night. "The soul," says Madame Guyon in a passage of unusual beauty, "after many a redoubled death, expires at last in the arms of Love; but she is unable to perceive these arms.... Then, reduced to Nought, there is found in her ashes a seed of immortality, which is preserved in these ashes and will germinate in its season. But she knows not this; and does not expect ever to see herself living again." Moreover, "the soul which is reduced to the Nothing, ought to dwell therein; without wishing, since she is now but dust, to issue from this state, nor, as before, desiring to live again. She must remain as something which no longer exists: and this, in order that the Torrent may drown itself and lose itself in the Sea, never to find itself in its selfhood again: that it may become one and the same thing with the Sea." So Hilton says of the "naughted
"The" mystic death "or Dark Night is therefore an aspect or incident of the transition from multiplicity to Unity; of that mergence and union of the soul with the Absolute which is the whole object of the mystical evolution of man. It is the last painful break with the life of illusion, the tearing away of the self from that World of Becoming in which all its natural affections and desires are rooted, to which its intellect and senses correspond; and the thrusting of it into that World of Being where at first, weak and blinded, it can but find a wilderness, a" dark. "No transmutation without fire, say the alchemists: No cross, no crown, says the Christian. All the great experts of the spiritual life agree—whatever their creeds, their symbols, their explanations—in describing this stress, tribulation, and loneliness, as an essential part of the way from the Many to the One; bringing the self to the threshold of that completed life which is to be lived in intimate union with Reality. It is the Entombment which precedes the Resurrection, say the Christian mystics; ever ready to describe their life-process in the language of their faith. Here as elsewhere—but nowhere else in so drastic a sense—the self must" lose|"The "mystic death" or Dark Night is therefore an aspect or incident of the transition from multiplicity to Unity; of that mergence and union of the soul with the Absolute which is the whole object of the mystical evolution of man. It is the last painful break with the life of illusion, the tearing away of the self from that World of Becoming in which all its natural affections and desires are rooted, to which its intellect and senses correspond; and the thrusting of it into that World of Being where at first, weak and blinded, it can but find a wilderness, a "dark." No transmutation without fire, say the alchemists: No cross, no crown, says the Christian. All the great experts of the spiritual life agree—whatever their creeds, their symbols, their explanations—in describing this stress, tribulation, and loneliness, as an essential part of the way from the Many to the One; bringing the self to the threshold of that completed life which is to be lived in intimate union with Reality. It is the Entombment which precedes the Resurrection, say the Christian mystics; ever ready to describe their life-process in the language of their faith. Here as elsewhere—but nowhere else in so drastic a sense—the self must "lose
the" mystic death "or|the "mystic death" or
is called "How|is called" "How
inwardly.'" The|inwardly.' "The
of Job" Militia|of Job "Militia
to" go wrong, "a profusion of unsought trials and griefs—all are here. Suso, naturally highly strung, sensitive and poetic, suffered acutely in this mental chaos and multiplication of woes. He was tormented by a deep depression, so that" it|to "go wrong," a profusion of unsought trials and griefs—all are here. Suso, naturally highly strung, sensitive and poetic, suffered acutely in this mental chaos and multiplication of woes. He was tormented by a deep depression, so that "it
replied. But the reward, the honour, and the Ring which I give to My knights endure for ever. "As his mystic consciousness grew, the instinct pressing him towards action and endurance grew with it. The inner voice and its visionary expression urged him on remorselessly. It mocked his weakness, encouraged him to more active suffering, more complete self-renunciation: more contact with the unfriendly world. Viriliter agite! He must be a complete personality; a whole man. Instead of the quiet cell, the secret mortifications, his selfhood was to be stripped from him, and the reality of his renunciation tested, under the unsympathetic and often inimical gaze of other men. The case of Suso is one that may well give pause to those who regard the mystic life as a progress in passivity, withdrawal from the actual world: and the" Dark Night "as|replied." "But the reward, the honour, and the Ring which I give to My knights endure for ever." As his mystic consciousness grew, the instinct pressing him towards action and endurance grew with it. The inner voice and its visionary expression urged him on remorselessly. It mocked his weakness, encouraged him to more active suffering, more complete self-renunciation: more contact with the unfriendly world. Viriliter agite! He must be a complete personality; a whole man. Instead of the quiet cell, the secret mortifications, his selfhood was to be stripped from him, and the reality of his renunciation tested, under the unsympathetic and often inimical gaze of other men. The case of Suso is one that may well give pause to those who regard the mystic life as a progress in passivity, withdrawal from the actual world: and the "Dark Night" as
divinity, "said the Eternal Wisdom to him in one of his visions," or taste its ineffable sweetness, if first they have not experienced the bitterness and lowliness of My humanity. The higher they climb without passing by My humanity, the lower afterward shall be their fall. My humanity is the road which all must tread who would come to that which thou seekest: My sufferings are the door by which all must come in. "It was by the path of humanity; by some of the darkest and most bitter trials of human experience, the hardest tests of its patience and love, that Suso" came in "to that sustained peace of heart and union with the divine will which marked his last state. The whole tendency of these trials in the" path of humanity "seems, as we look at them, to be directed towards the awakening of those elements of character left dormant by the rather specialized disciplines and purifications of his cloistered life. We seem to see the" 'new man "invading|divinity," said the Eternal Wisdom to him in one of his visions, "or taste its ineffable sweetness, if first they have not experienced the bitterness and lowliness of My humanity. The higher they climb without passing by My humanity, the lower afterward shall be their fall. My humanity is the road which all must tread who would come to that which thou seekest: My sufferings are the door by which all must come in." It was by the path of humanity; by some of the darkest and most bitter trials of human experience, the hardest tests of its patience and love, that Suso "came in "to that sustained peace of heart and union with the divine will which marked his last state. The whole tendency of these trials in the "path of humanity" seems, as we look at them, to be directed towards the awakening of those elements of character left dormant by the rather specialized disciplines and purifications of his cloistered life. We seem to see the" 'new man" invading
bear. "It tells how a malicious woman accused him of being the father of her child, and succeeded for the time in entirely destroying his reputation." And the scandal was all the greater, "says the Servitor with his customary simplicity," because the rumour of that brother's sanctity had spread so far. "Poor Suso was utterly crushed by this calumny," wounded to the depths of his heart. "" Lord, Lord! "he cried," every day of my life I have worshipped Thy holy Name in many places, and have helped to cause it to be loved and honoured by many men: and now Thou wouldst drag my name through the mud! "When the scandal was at its height, a woman of the neighbourhood came to him in secret; and offered to destroy the child which was the cause of this gossip, in order that the tale might be more quickly forgotten and his reputation restored. She said further, that unless the baby were somehow disposed of, he would certainly be forced by public opinion to accept it, and provide for its upbringing. Suso, writhing as he was under the contempt of the whole neighbourhood, the apparent ruin of his career—knowing, too, that this slander of one of their leaders must gravely injure the reputation of the Friends of God—was able to meet the temptation with a noble expression of trust." I have confidence in the God of Heaven, Who is rich, and Who has given me until now all that which was needful unto me. He will help me to keep, if need be, another beside myself. "And then he said to his temptress," Go,|bear." It tells how a malicious woman accused him of being the father of her child, and succeeded for the time in entirely destroying his reputation. "And the scandal was all the greater," says the Servitor with his customary simplicity, "because the rumour of that brother's sanctity had spread so far." Poor Suso was utterly crushed by this calumny, "wounded to the depths of his heart. "" Lord, Lord!" he cried, "every day of my life I have worshipped Thy holy Name in many places, and have helped to cause it to be loved and honoured by many men: and now Thou wouldst drag my name through the mud!" When the scandal was at its height, a woman of the neighbourhood came to him in secret; and offered to destroy the child which was the cause of this gossip, in order that the tale might be more quickly forgotten and his reputation restored. She said further, that unless the baby were somehow disposed of, he would certainly be forced by public opinion to accept it, and provide for its upbringing. Suso, writhing as he was under the contempt of the whole neighbourhood, the apparent ruin of his career—knowing, too, that this slander of one of their leaders must gravely injure the reputation of the Friends of God—was able to meet the temptation with a noble expression of trust. "I have confidence in the God of Heaven, Who is rich, and Who has given me until now all that which was needful unto me. He will help me to keep, if need be, another beside myself. "And then he said to his temptress, "Go,
me! And turning his face to the unfortunate little creature, he said to it, 'Oh my poor, poor little one! Thou art but an unhappy orphan, for thy unnatural father hath denied thee, thy wicked mother would cast thee off, as one casts off a little dog that has ceased to please! The providence of God hath given thee to me, in order that I may be thy father. I will accept thee, then, from Him and from none else. Ah, dear child of my heart, thou liest on my knees; thou dost gaze at me, thou canst not yet speak! As for me, I contemplate thee with a broken heart; with weeping eyes, and lips that kiss, I bedew thy little face with my burning tears!... Thou shalt be my son, and the child of the good God; and as long as heaven gives me a mouthful, I shall share it with thee, for the greater glory of God; and will patiently support all the trials that may come to me, my darling son!' How|me!" And turning his face to the unfortunate little creature, he said to it, 'Oh my poor, poor little one! Thou art but an unhappy orphan, for thy unnatural father hath denied thee, thy wicked mother would cast thee off, as one casts off a little dog that has ceased to please! The providence of God hath given thee to me, in order that I may be thy father. I will accept thee, then, from Him and from none else. Ah, dear child of my heart, thou liest on my knees; thou dost gaze at me, thou canst not yet speak! As for me, I contemplate thee with a broken heart; with weeping eyes, and lips that kiss, I bedew thy little face with my burning tears!... Thou shalt be my son, and the child of the good God; and as long as heaven gives me a mouthful, I shall share it with thee, for the greater glory of God; and will patiently support all the trials that may come to me, my darling son!'" How
mental crisis. "His|mental crisis." "His
round" 'spiritual self "has come to its head and at last broken down In the midst of a psychic storm parallel to the upheavals of conversion," mercenary love "is for ever disestablished, the new state of Pure Love is abruptly established in its place. Human pain is the price: the infinite joy peculiar to" free souls "is|round "'spiritual self" has come to its head and at last broken down In the midst of a psychic storm parallel to the upheavals of conversion, "mercenary love" is for ever disestablished, the new state of Pure Love is abruptly established in its place. Human pain is the price: the infinite joy peculiar to "free souls" is
# ── single marks that are footnote figures, or half of the opening double mark (scratch sq.py) ──
travaileth," ' slowly movi|travaileth," slowly movi
e is "real" ' and metaphys|e is "real" and metaphys
e the solid ' "'world of common sense" ' the only st|e the solid "world of common sense" the only st
e sense to "'corroborate,|e sense to "corroborate,
lly there.'" '|lly there.'"
io! Nescio!" ' "In spite o|io! Nescio!" "In spite o
production." ' It is true |production." It is true 
apparently "'useless" developments are her leaders and teachers in the upper school of Supra-sensible Reality. He believes that they press the self towards another world, still "natural" for him, though "super-natural" ' for his ant|apparently "useless" developments are her leaders and teachers in the upper school of Supra-sensible Reality. He believes that they press the self towards another world, still "natural" for him, though "super-natural" for his ant
a poor one." '|a poor one."
or psychic "'states." It |or psychic "states." It 
the while, "'like a fish |the while, "like a fish 
ssert that "'self-surrender" ' is the only|ssert that "self-surrender" is the only
ll in God." ' Thus, the sk|ll in God." Thus, the sk
, and know" ' is the condi|, and know" is the condi
 Unknowing" ' when he said of God, "'By love He m| Unknowing" when he said of God, "By love He m
 servitude" ' of fully con| servitude" of fully con
 the deeps." '| the deeps."
unconscious" ' as the equi|unconscious" as the equi
 of such a "'sense," such| of such a "sense," such
wo masters." '|wo masters."
hiddenness," ' as Jacob Bo|hiddenness," as Jacob Bo
heosopher,'" ' having one |heosopher,'" having one 
osed "laws" ' of bodily li|osed "laws" of bodily li
l field. A "'mobile thres|l field. A "mobile thres
s says, to "'come from be|s says, to "come from be
be—contact "'in an intelligible where" between every individual self and this Supreme Self, this Ultimate. In the mystic this union is conscious, personal, and complete. "He enjoys," says St. John of the Cross, "a certain contact of the soul with the Divinity; and it is God Himself who is then felt and tasted." More or less according to his measure, he has touched—or better, been touched by—the substantial Being of Deity, not merely its manifestation in life. This it is which distinguishes him from the best and most brilliant of other men, and makes his science, in Patmore's words, "'the science |be—contact "in an intelligible where" between every individual self and this Supreme Self, this Ultimate. In the mystic this union is conscious, personal, and complete. "He enjoys," says St. John of the Cross, "a certain contact of the soul with the Divinity; and it is God Himself who is then felt and tasted." More or less according to his measure, he has touched—or better, been touched by—the substantial Being of Deity, not merely its manifestation in life. This it is which distinguishes him from the best and most brilliant of other men, and makes his science, in Patmore's words, "the science 
s spark or "'part of the |s spark or "part of the 
e does not "'see" the spiritual world: he "hears" it. For him, as for St. Francis of Assisi, it is a "heavenly melody, intolerably sweet." "Song I call," he says, "when in a plenteous soul the sweetness of eternal love with burning is taken, and thought into song is turned, and the mind into full sweet sound is changed." He who, experiences this joyous exaltation "says not his prayers like other righteous men" but "is taken into marvellous mirth: and, goodly sound being descended into him, as it were with notes his prayers he sings." So Gertrude More—"O lett me sitt alone, silent to all the world and it to me, that I may learn the song of Love." Rolle's own experience of mystic joy seems actually to have come to him in this form: the perceptions of his exalted consciousness presenting themselves to his understanding under musical conditions, as other mystics have received them in the form of pictures or words. I give in his own words the classic description of his passage from the first state of "burning love" to the second state of "songful love"—from Calor to Canor—when "'into song of joy meditation is turned." "In the night, before supper, as I my psalms sung, as it were the sound of readers or rather singers about me I beheld. Whilst, also praying, to heaven with all desire I took heed, suddenly, in what manner I wot not, in me the sound of song I felt; and likeliest heavenly melody I took, with me dwelling in mind. Forsooth my thought continually to mirth of song was changed, and my meditation to praise turned; and my prayers and psalm-saying, in sound I showed." The song, however, is a mystic melody having little in common with its clumsy image, earthly music. Bodily song "'lets it"; an|e does not "see" the spiritual world: he "hears" it. For him, as for St. Francis of Assisi, it is a "heavenly melody, intolerably sweet." "Song I call," he says, "when in a plenteous soul the sweetness of eternal love with burning is taken, and thought into song is turned, and the mind into full sweet sound is changed." He who, experiences this joyous exaltation "says not his prayers like other righteous men" but "is taken into marvellous mirth: and, goodly sound being descended into him, as it were with notes his prayers he sings." So Gertrude More—"O lett me sitt alone, silent to all the world and it to me, that I may learn the song of Love." Rolle's own experience of mystic joy seems actually to have come to him in this form: the perceptions of his exalted consciousness presenting themselves to his understanding under musical conditions, as other mystics have received them in the form of pictures or words. I give in his own words the classic description of his passage from the first state of "burning love" to the second state of "songful love"—from Calor to Canor—when "into song of joy meditation is turned." "In the night, before supper, as I my psalms sung, as it were the sound of readers or rather singers about me I beheld. Whilst, also praying, to heaven with all desire I took heed, suddenly, in what manner I wot not, in me the sound of song I felt; and likeliest heavenly melody I took, with me dwelling in mind. Forsooth my thought continually to mirth of song was changed, and my meditation to praise turned; and my prayers and psalm-saying, in sound I showed." The song, however, is a mystic melody having little in common with its clumsy image, earthly music. Bodily song "lets it"; an
h to be me." '|h to be me."
," says the" ' "Theologia |," says the" "Theologia 
 "otherness" ' of things, a basking in the beams of the Uncreated Light, are only playing with Reality. True mystical achievement is the most complete and most difficult expression of life which is as yet possible to man. It is at once an act of love, an act of surrender, and an act of supreme perception; a trinity of experiences which meets and satisfies the three activities of the self. Religion might give us the first and metaphysics the third of these processes. Only Mysticism can offer the middle term of the series; the essential link which binds the three in one. "Secrets," says St. Catherine of Siena, "are revealed to a friend who has become one thing with his friend and not to a servant." (2) Mysticism is an entirely Spiritual Activity. This rule provides us with a further limitation, which of course excludes all the practisers of magic and of magical religion: even in their most exalted and least materialistic forms. As we shall see when we come to consider these persons, their object—not necessarily an illegitimate one—is to improve and elucidate the visible by help of the invisible: to use the supernormal powers of the self for the increase of power, virtue, happiness or knowledge. The mystic never turns back on himself in this way, or tries to combine the advantages of two worlds. At the term of his development he knows God by communion, and this direct intuition of the Absolute kills all lesser cravings. He possesses God, and needs nothing more. Though he will spend himself unceasingly for other men, become "an agent of the Eternal Goodness," he is destitute of supersensual ambitions and craves no occult knowledge or power. Having his eyes set on eternity, his consciousness steeped in it, he can well afford to tolerate the entanglements of time. "His spirit," ' says Tauler, "'is as it wer| "otherness" of things, a basking in the beams of the Uncreated Light, are only playing with Reality. True mystical achievement is the most complete and most difficult expression of life which is as yet possible to man. It is at once an act of love, an act of surrender, and an act of supreme perception; a trinity of experiences which meets and satisfies the three activities of the self. Religion might give us the first and metaphysics the third of these processes. Only Mysticism can offer the middle term of the series; the essential link which binds the three in one. "Secrets," says St. Catherine of Siena, "are revealed to a friend who has become one thing with his friend and not to a servant." (2) Mysticism is an entirely Spiritual Activity. This rule provides us with a further limitation, which of course excludes all the practisers of magic and of magical religion: even in their most exalted and least materialistic forms. As we shall see when we come to consider these persons, their object—not necessarily an illegitimate one—is to improve and elucidate the visible by help of the invisible: to use the supernormal powers of the self for the increase of power, virtue, happiness or knowledge. The mystic never turns back on himself in this way, or tries to combine the advantages of two worlds. At the term of his development he knows God by communion, and this direct intuition of the Absolute kills all lesser cravings. He possesses God, and needs nothing more. Though he will spend himself unceasingly for other men, become "an agent of the Eternal Goodness," he is destitute of supersensual ambitions and craves no occult knowledge or power. Having his eyes set on eternity, his consciousness steeped in it, he can well afford to tolerate the entanglements of time. "His spirit," says Tauler, "is as it wer
re Saint,'" ' as she calls|re Saint,'" as she calls
ys Pacheu, "'the pilgrim |ys Pacheu, "the pilgrim 
ithin you." ' The Absolute|ithin you." The Absolute
s Eckhart, "'is nearer to|s Eckhart, "is nearer to
ll things, "'to conceive |ll things, "to conceive 
, that she "'set up exter|, that she "set up exter
ent of the "'still wilder|ent of the "still wilder
 of threes," ' of body, so| of threes," of body, so
uysbroeck, "'as a living |uysbroeck, "as a living 
ctive idea "'God "' is the pivot of his symbolism: the Blazing Star, or Magnet of the Universe which he has seen far off, and seeing, has worshipped and desired. In the second case, the emphasis falls on the subjective idea "'Sanctity," w|ctive idea "God "' is the pivot of his symbolism: the Blazing Star, or Magnet of the Universe which he has seen far off, and seeing, has worshipped and desired. In the second case, the emphasis falls on the subjective idea "Sanctity," w
vine life, "'escape from |vine life, "escape from 
 when they "'saw God" the| when they "saw God" the
ous imagery" ' which is so|ous imagery" which is so
t. Teresa, "'and so sublime the favour that God thus bestows instantaneously on the soul, that it feels a supreme delight, only to be described by saying that our Lord vouchsafes for the moment to reveal to it His own heavenly glory in a far more subtle way than by any vision or spiritual delight. As far as can be understood, the soul, I mean the spirit of this soul, is made one with God, who is Himself a spirit, and Who has been pleased to show certain persons how far His love for us extends in order that we may praise His greatness. He has thus deigned to unite Himself to His creature: He has bound Himself to her as firmly as two human beings are joined in wedlock and will never separate Himself from her." The great Richard of St. Victor, in one of his most splendid mystical treatises, has given us perhaps the most daring and detailed application of the symbolism of marriage to the adventures of the spirit of man. He divides the "steep stairway of love," by which the contemplative ascends to union with the Absolute, into four stages. These he calls the betrothal, the marriage, the wedlock, and the fruitfulness of the soul. In the betrothal, he says, the soul "thirsts for the Beloved"; that is to say, it longs to experience the delights of Reality. "The Spirit comes to the Soul, and seems sweeter than honey." It is conversion, the awakening to mystical truth; the kindling of the passion for the Absolute. "Then the Soul with pertinacity demands more": and because of her burning desire she attains to pure contemplation, and so passes to the second degree of love. In this she is "led in bridal" by the Beloved. Ascending "above herself" in contemplation, she "sees the Sun of Righteousness." She is now confirmed in the mystic life; the irrevocable marriage vows are made between her spirit and her God. At this point she can "see the Beloved," but "cannot yet come in to Him," says Richard. This degree, as we shall see later, answers more or less to that which other mystics call the Illuminative Way: but any attempt to press these poetic symbols into a cast-iron series, and establish exact parallels, is foredoomed to failure, and will merely succeed in robbing them of their fragrance and suggestive power. In Richard's "third stage," however, that of union, or wedlock, it is clear that the soul enters upon the "Unitive Way." She has passed the stages of ecstatic and significant events, and is initiated into the Life. She is "deified," "passes utterly into God, and is glorified in Him ": is transfigured, he says, by immediate contact with the Divine Substance, into an utterly different quality of being. "Thus," says St. John of the Cross, "the soul, when it shall have driven away from itself all that is contrary to the divine will, becomes transformed in God by love. "" The Soul," says Richard again, "'is utterly c|t. Teresa, "and so sublime the favour that God thus bestows instantaneously on the soul, that it feels a supreme delight, only to be described by saying that our Lord vouchsafes for the moment to reveal to it His own heavenly glory in a far more subtle way than by any vision or spiritual delight. As far as can be understood, the soul, I mean the spirit of this soul, is made one with God, who is Himself a spirit, and Who has been pleased to show certain persons how far His love for us extends in order that we may praise His greatness. He has thus deigned to unite Himself to His creature: He has bound Himself to her as firmly as two human beings are joined in wedlock and will never separate Himself from her." The great Richard of St. Victor, in one of his most splendid mystical treatises, has given us perhaps the most daring and detailed application of the symbolism of marriage to the adventures of the spirit of man. He divides the "steep stairway of love," by which the contemplative ascends to union with the Absolute, into four stages. These he calls the betrothal, the marriage, the wedlock, and the fruitfulness of the soul. In the betrothal, he says, the soul "thirsts for the Beloved"; that is to say, it longs to experience the delights of Reality. "The Spirit comes to the Soul, and seems sweeter than honey." It is conversion, the awakening to mystical truth; the kindling of the passion for the Absolute. "Then the Soul with pertinacity demands more": and because of her burning desire she attains to pure contemplation, and so passes to the second degree of love. In this she is "led in bridal" by the Beloved. Ascending "above herself" in contemplation, she "sees the Sun of Righteousness." She is now confirmed in the mystic life; the irrevocable marriage vows are made between her spirit and her God. At this point she can "see the Beloved," but "cannot yet come in to Him," says Richard. This degree, as we shall see later, answers more or less to that which other mystics call the Illuminative Way: but any attempt to press these poetic symbols into a cast-iron series, and establish exact parallels, is foredoomed to failure, and will merely succeed in robbing them of their fragrance and suggestive power. In Richard's "third stage," however, that of union, or wedlock, it is clear that the soul enters upon the "Unitive Way." She has passed the stages of ecstatic and significant events, and is initiated into the Life. She is "deified," "passes utterly into God, and is glorified in Him ": is transfigured, he says, by immediate contact with the Divine Substance, into an utterly different quality of being. "Thus," says St. John of the Cross, "the soul, when it shall have driven away from itself all that is contrary to the divine will, becomes transformed in God by love. "" The Soul," says Richard again, "is utterly c
 and holden" ' "of the bri| and holden" "of the bri
ble tract, "'is the Conce|ble tract, "is the Conce
alchemist, "'is the pries|alchemist, "is the pries
ower nature" ' which is th|ower nature" which is th
 phenomena." '| phenomena."
t to know'" ' ousts the de|t to know'" ousts the de
of Gyges,'" ' which can co|of Gyges,'" which can co
ers of the "'initiate." T|ers of the "initiate." T
says Lévi, "'is the last |says Lévi, "is the last 
cret Wisdom" ' at its best|cret Wisdom" at its best
" he says, "'is total abs|" he says, "is total abs
lfhood, or "'self-naughti|lfhood, or "self-naughti
he beholds." '|he beholds."
a Germanica" ' "what is it|a Germanica" "what is it
 a word as "'deification" ' "is not, of| a word as "deification" "is not, of
ne but the "'deified" know the secret life of God. This, too, is a knowledge conferred only by participation: by living a life, breathing an atmosphere, "'union with t|ne but the "deified" know the secret life of God. This, too, is a knowledge conferred only by participation: by living a life, breathing an atmosphere, "union with t
s bade her." ' A message, |s bade her." A message, 
. Francis, "'God's trouba|. Francis, "God's trouba
losophorum" ' is a tinging|losophorum" is a tinging
of Reality—"'for this dig|of Reality—"for this dig
, with its "'dual charact|, with its "dual charact
nment of a "'heart's desi|nment of a "heart's desi
 of God he "'joying sound| of God he "joying sound
s Its own." ' "'Drunken with|s Its own." "Drunken with
 express?'" ' This intuiti| express?'" This intuiti
eality Who "'is not the G|eality Who "is not the G
erception, "'is in the Ey|erception, "is in the Ey
" The real "'life-changing," however, was sharply and characteristically marked off from this preparatory state. Rolle associates it with the state which he calls ' "" Heat ": |" The real "life-changing," however, was sharply and characteristically marked off from this preparatory state. Rolle associates it with the state which he calls "" Heat ": 
e self from ' "'the prison of I-hood," ' its setting|e self from "the prison of I-hood," its setting
irement of "'goodness"—Se|irement of "goodness"—Se
e "old Adam" ' of St. Paul|e "old Adam" of St. Paul
xperience, "'is so veheme|xperience, "is so veheme
t. Victor, "'is self-simp|t. Victor, "is self-simp
creatures." ' "Whoso knows and loves the nobleness of My Freedom," said the voice of God to Mechthild of Magdeburg, "cannot bear to love Me alone, he must love also Me in the creatures." That all-embracing love is characteristic of the illumination which results from a faithful endurance of the Purgative Way; for the corollary of "'blessed are |creatures." "Whoso knows and loves the nobleness of My Freedom," said the voice of God to Mechthild of Magdeburg, "cannot bear to love Me alone, he must love also Me in the creatures." That all-embracing love is characteristic of the illumination which results from a faithful endurance of the Purgative Way; for the corollary of "blessed are 
Germanica," ' "on this sor|Germanica," "on this sor
the summit" ' "'enthroned on|the summit" "enthroned on
 which are "'less than Go| which are "less than Go
s who were "'impediments.|s who were "impediments.
r thraldom." '|r thraldom."
imated, or "'regenerated" ' self.|imated, or "regenerated" self.
m to Suso, "'there is no |m to Suso, "there is no 
ll things." ' Pain, theref|ll things." Pain, theref
gery Kempe "'had great mo|gery Kempe "had great mo
 mobile or "'unstable" ty| mobile or "unstable" ty
al Feeling" ' in excelsis:|al Feeling" in excelsis:
he measure "'whereto the worlds keep time." Our minds being distracted from the Corypheus in the midst, the "energetic Word" who sets the rhythm, we do not behold Him. We are absorbed in the illusions of sense; the "eye which looks on Eternity" is idle. "But when we do behold Him," says Plotinus again, "'we attain the end of our existence and our rest. Then we no longer sing out of tune, but form a truly divine chorus about Him; in the which chorus dance the soul beholds the Fountain of life, the Fountain of intellect, the Principle of Being, the cause of good, the root of soul.'" ' Such a behol|he measure "whereto the worlds keep time." Our minds being distracted from the Corypheus in the midst, the "energetic Word" who sets the rhythm, we do not behold Him. We are absorbed in the illusions of sense; the "eye which looks on Eternity" is idle. "But when we do behold Him," says Plotinus again, "'we attain the end of our existence and our rest. Then we no longer sing out of tune, but form a truly divine chorus about Him; in the which chorus dance the soul beholds the Fountain of life, the Fountain of intellect, the Principle of Being, the cause of good, the root of soul.'" Such a behol
his is the "'saving madne|his is the "saving madne
nt intenti," ' and, absorb|nt intenti," and, absorb
betrothal'" ' rather than |betrothal'" rather than 
r a little," ' he says, "f|r a little," he says, "f
"Sometimes," ' she said, "|"Sometimes," she said, "
the heart: "'the rippling|the heart: "the rippling
s he says, "'he looked in|s he says, "he looked in
mory," and "'put on Imagi|mory," and "put on Imagi
n in which "'all things a|n in which "all things a
able words "'auto-suggestion," ' "'psychosensorial hallucination" and "association neurosis'—which do but reintroduce mystery in another and less attractive form—enable them to pity rather than blame the peculiarities of the great contemplatives. French psychology, in particular, revels in this sort of thing: and would, if it had its way, fill the wards of the Salpêtriére with patients from the Roman Calendar. The modern interpreter, says Rufus Jones, finds in the stigmata of St. Francis of Assisi a point of weakness rather than a point of strength: not "the marks of a saint,' but "the marks of emotional and physical abnormality." ' "This is a |able words "auto-suggestion," "psychosensorial hallucination" and "association neurosis'—which do but reintroduce mystery in another and less attractive form—enable them to pity rather than blame the peculiarities of the great contemplatives. French psychology, in particular, revels in this sort of thing: and would, if it had its way, fill the wards of the Salpêtriére with patients from the Roman Calendar. The modern interpreter, says Rufus Jones, finds in the stigmata of St. Francis of Assisi a point of weakness rather than a point of strength: not "the marks of a saint,' but "the marks of emotional and physical abnormality." "This is a 
ay, is the "'accident" wh|ay, is the "accident" wh
 conveying "'all at once" fresh truth or certitude. "Intellectual words," in fact, are a form of inspiration. Eternal truth bursts in upon the temporally-conditioned human mind. Thus St. Hildegarde tells us that each of her great revelations was received "'in an instant" and St. Bridget of Sweden that the whole substance of her 5th Book was given "'in a flash."| conveying "all at once" fresh truth or certitude. "Intellectual words," in fact, are a form of inspiration. Eternal truth bursts in upon the temporally-conditioned human mind. Thus St. Hildegarde tells us that each of her great revelations was received "in an instant" and St. Bridget of Sweden that the whole substance of her 5th Book was given "in a flash."
heologians "'successive w|heologians "successive w
one hand a "'one-ness wit|one hand a "one-ness wit
de Musset: "'it is not wo|de Musset: "it is not wo
om on high" ' seized him, |om on high" seized him, 
 free from "'image," ' in its effo| free from "image," in its effo
ing in the "'suspension o|ing in the "suspension o
ingoing or "'introversion" ' of our facu|ingoing or "introversion" of our facu
 "ordinary" ' not "extraor| "ordinary" not "extraor
 and known "'in our nothi| and known "in our nothi
 the Real. "'Anciently," | the Real. "Anciently," 
It is," says ' "" The Mirr|It is," says "" The Mirr
y eye is,'" ' says Hilton, "the greatest clerk on earth could not imagine by his wit, nor show fully by his tongue. For it may not be got by study nor through man's travail only, but principally by grace of the Holy Ghost and with travail of man. I dread mickle to speak aught of it, for me thinketh I cannot; it passeth mine assay, and my lips are unclean. Nevertheless, for I expect love asketh and love biddeth, therefore I shall say a little more of it as I hope love teacheth. This opening of the ghostly eye is that lighty murkness and rich nought that I spake of before, and it may be called: Purity of spirit and ghostly rest, inward stillness and peace of conscience, highness of thought and onlyness of soul, a lively feeling of grace and privity of heart, the waking sleep of the spouse and tasting of heavenly savour, burning in love and shining in light, entry of contemplation and reforming in feeling... they are divers in showing of words, nevertheless they are all one in sense of soothfastness." "Human industry," says Hilton here, must be joined to "grace." If the spiritual eye is to be opened, definite work must be done. So long as the "eye which looks upon Time" fills itself with things and usurps the conscious field, that spiritual eye which "'looks upon E|y eye is,'" says Hilton, "the greatest clerk on earth could not imagine by his wit, nor show fully by his tongue. For it may not be got by study nor through man's travail only, but principally by grace of the Holy Ghost and with travail of man. I dread mickle to speak aught of it, for me thinketh I cannot; it passeth mine assay, and my lips are unclean. Nevertheless, for I expect love asketh and love biddeth, therefore I shall say a little more of it as I hope love teacheth. This opening of the ghostly eye is that lighty murkness and rich nought that I spake of before, and it may be called: Purity of spirit and ghostly rest, inward stillness and peace of conscience, highness of thought and onlyness of soul, a lively feeling of grace and privity of heart, the waking sleep of the spouse and tasting of heavenly savour, burning in love and shining in light, entry of contemplation and reforming in feeling... they are divers in showing of words, nevertheless they are all one in sense of soothfastness." "Human industry," says Hilton here, must be joined to "grace." If the spiritual eye is to be opened, definite work must be done. So long as the "eye which looks upon Time" fills itself with things and usurps the conscious field, that spiritual eye which "looks upon E
tinguished" ' by the author "'rather out o|tinguished" by the author "rather out o
han known, "'by faith pre|han known, "by faith pre
f Unknowing" ' there is a curious and detailed instruction on the disposition of mind proper to this orison of silence. It clearly owes much to the teaching of the Areopagite, and something surely—if we may judge by its vivid and exact instructions—to personal experience. "When thou comest by thyself," says the master to the disciple for whom this "'pystle" was |f Unknowing" there is a curious and detailed instruction on the disposition of mind proper to this orison of silence. It clearly owes much to the teaching of the Areopagite, and something surely—if we may judge by its vivid and exact instructions—to personal experience. "When thou comest by thyself," says the master to the disciple for whom this "pystle" was 
 she says, "'has in it an| she says, "has in it an
" he says, "'is nought el|" he says, "is nought el
aker, when "'the flight i|aker, when "the flight i
 of modern "'mystical" cu| of modern "mystical" cu
fe naughted" ' to the rapt|fe naughted" to the rapt
lf indeed?" ' 2|lf indeed?" 2
ion in man." '|ion in man."
rence to a "'still desert|rence to a "still desert
 life," it "'sails the wi| life," it "sails the wi
ign Good.'" ' Again, "I be|ign Good.'" Again, "I be
 be broken." ' St. Teresa | be broken." St. Teresa 
ther thing." '|ther thing."
e." Again, "'The Divine D|e." Again, "The Divine D
perception." '|perception."
ine Baker," ' "'and when any|ine Baker," "and when any
en, not in "'the lifting |en, not in "the lifting 
penetrate." ' In this inde|penetrate." In this inde
says Suso, "'it loses all|says Suso, "it loses all
experiences. ' "Then," he |experiences. "Then," he 
ion" which "'causes the l|ion" which "causes the l
nsciousness. ' "" There re|nsciousness. "" There re
enly glory. ' "" Whilst th|enly glory. "" Whilst th
continues, "'her former c|continues, "her former c
bandonment" ' which is the|bandonment" which is the
 call it, a ' "'passive purg| call it, a "passive purg
her absurd "'spiritual se|her absurd "spiritual se
ntas tua.'" ' The act of s|ntas tua.'" The act of s
ness round "'spiritual se|ness round "spiritual se
# ── double quotation marks, second pass (paragraph ends, marks beside dashes), where the three scans agree (scratch qfix3.py) ──
 et vestes "—not the | et vestes"—not the 
Angelicos |"Angelicos 
 Nescio!" "In spite o| Nescio!" In spite o
er him....|er him...."
Eternal Life of God.|Eternal Life of God."
you are. Only the Real can know Reality.|you are. Only the Real can know Reality."
Come with |"Come with 
 movement of desire.| movement of desire."
the infinity of God.|the infinity of God."
ew Birth"—"the "spiri|ew Birth"—the "spiri
f the understanding.|f the understanding."
e Reality. "|e Reality."
receptive. "|receptive."
neophyte, "'" When both |neophyte, ' "When both 
 or study. "| or study."
 turned." "In the nig| turned." In the nig
al spirit.|al spirit."
" says the" "Theologi|" says the "Theologi
"" Come down | "Come down 
Love would be aloft,|"Love would be aloft,
The lover |"The lover 
He who lov|"He who lov
e is dead. "|e is dead."
 shall be fulfilled.| shall be fulfilled."
 wonders"—"that most | wonders"—that most 
 declare I unto you.| declare I unto you."
ut to God.|ut to God."
abitation.|abitation."
"It is prob|It is prob
ompanions.|ompanions."
the nobility of God.|the nobility of God."
God wills," says Ruy|"God wills," says Ruy
The Son of|"The Son of
eof is in Jerusalem.|eof is in Jerusalem."
"'I would be loosed.'|'I would be loosed.'
"I am true |I am true 
country of the soul.|country of the soul."
d holden" "of the bri|d holden" of the bri
 nor less.| nor less."
 set up,"—"by far the| set up,"—by far the
in the sky "—all are |in the sky"—all are 
ht of men.|ht of men."
fication" "is not, of|fication" is not, of
 Truth which is God.| Truth which is God."
 the soul," "at once | the soul, "at once 
 passages," 'I am God,| passages, "'I am God,
loves with His love.|loves with His love."
erlasting.|erlasting."
s Its own." "Drunken |s Its own. "Drunken 
 that of the divine.| that of the divine."
he Spirit.|he Spirit."
"In the first days of|In the first days of
at a joy.' "'|at a joy.'" '
That which the Servi|"That which the Servi
Oubli du m|"Oubli du m
Mon Dieu, |"Mon Dieu, 
sciousness"!—"—whilst it|sciousness!"——whilst it
s to come. "|s to come."
In the beginning tru|"In the beginning tru
In order to overcome|"In order to overcome
God is pur|"God is pur
d Eternal.|d Eternal."
the summit" "enthrone|the summit "enthrone
There was a learned |"There was a learned 
Then the M|"Then the M
rfection?'" My silence|rfection?' "My silence
 progress.| progress."
Being one |"Being one 
k at once.|k at once."
 soul has "'" 'wheeled r| soul has ' "'wheeled r
It is not by the eye|"It is not by the eye
e growing.|e growing."
ul than I? "'|ul than I?" '
filled with delight.|filled with delight."
ession is—" The World |ession is— "The World 
e with God "—and desc|e with God"—and desc
 language—" the light | language— "the light 
From the moment in w|"From the moment in w
rote down.|rote down."
rmality." "This is a |rmality." This is a 
 superior.| superior."
It often h|"It often h
At the end of two ye|"At the end of two ye
l Majesty.|l Majesty."
 as "sane. "'"| as "sane." '
y." Again," Thou didst|y." Again, "Thou didst
en shower.|en shower."
up to God.|up to God."
g of soul. "—the expr|g of soul."—the expr
 Majesty.'" "What thi| Majesty.' "What thi
rdent love ":" or to acc|rdent love" : or to acc
sual Ground of Life.|sual Ground of Life."
Master. Ce|"Master. Ce
ing into the centre.|ing into the centre."
Let Him be so, I pray thee!" I|"Let Him be so, I pray thee!" I
"It is inte|It is inte
 to feed.' ":| to feed.'" :
saw first.|saw first."
He saith t|"He saith t
 forsaken.| forsaken."
 were one therewith.| were one therewith."
Now this D|"Now this D
gy of God. "'|gy of God." '
"" Here," say| "Here," say
 the more. "344| the more." 344
For thou h|"For thou h
When I say|"When I say
l to thee.|l to thee."
Master. Th|"Master. Th
d and this darkness.|d and this darkness."
marriage of delight.|marriage of delight."
re in their reality.|re in their reality."
This abyss|"This abyss
e in God.'|e in God.'"
Do not ima|"Do not ima
 can give. "3| can give." 3
al essence the same.|al essence the same."
uspend it.|uspend it."
n wounded.|n wounded."
t of Love.|t of Love."
Oftentimes|"Oftentimes
c union with the "great life of the All.|c union with the "great life of the All."
e Nothing.|e Nothing."
e with God "—mingled |e with God"—mingled 
"This ineff|This ineff
By the com|"By the com
y matters.|y matters."
For first |"For first 
That which this angu|"That which this angu
elf-hatred "—" here we s|elf-hatred"— here we s
lean love.|lean love."
Everywhere|"Everywhere
e to live.|e to live."
 succeed.'| succeed.'"
o "came in "to that su|o "came in" to that su
# ── italics the OCRs share as figures ("7s", "7.e."), and page numbers and note figures left in the text ──
*7.e.|i.e.
* 7s | is 
* 7s:| is:
* 1s | is 
which 1s, she says|which is, she says
indubitably 7s, is the self|indubitably is, is the self
*#.e.,|i.e.,
"When I stand empty 77 God's will|"When I stand empty in God's will
Mysticism ts Love.|Mysticism is Love.
movement of 7 desivo and il velle.|movement of il desiro and il velle.
Since we know not 419 the Being|Since we know not the Being
which swamps 391 everything|which swamps everything
my soul loveth' (Cant. iii. 403|my soul loveth' (Cant. iii. 4)."
joys, and glories." 54).|joys, and glories."
than the visions of dream or ecstasy," 151. stretches|than the visions of dream or ecstasy," stretches
she had understood it; the which caused her to yearn for it the more." 344|she had understood it; the which caused her to yearn for it the more."
which God alone can give." 3|which God alone can give."
raises the body from the earth. 3|raises the body from the earth.
the true divine life of grace?" 3 B. In those|the true divine life of grace?" B. In those
/B. In those selves for whom
renewed" 2—is the secret|renewed"—is the secret
essentially heretical act2 The accusation|essentially heretical act. The accusation
"three steps of contemplation" 4—Knowing|"three steps of contemplation"—Knowing
He openly crowns." 123|He openly crowns."
procession of Deity" 3—and the Son|procession of Deity"—and the Son
all the universe3: the Eternal|all the universe: the Eternal
the third is Grace.3... The high|the third is Grace.... The high
which is God." s 86|which is God."
for His sake" 2,|for His sake".
greatly amaze me. "4 (B) At this point|greatly amaze me." (B) At this point
/(B) At this point we begin
but one with himself indeed?" 2|but one with himself indeed?"
spiritual poverty. 1 The soul's contempt|spiritual poverty. 1. The soul's contempt
# ── accents and a few last misreads (page images) ──
credo ch' io vidi, perché pit di largo\ndicendo questo|credo ch' io vidi, perchè più di largo,\ndicendo questo
"La guerraé h terminata,"|"La guerra è terminata,"
"ivié perfetta, matura|"ivi è perfetta, matura
very confusing ¢o the anxious|very confusing to the anxious
séparé éternellement! "" Are you going to leave me? Oh, let me not be separated from you for ever! "—the one|séparé éternellement!" "Are you going to leave me? Oh, let me not be separated from you for ever!"—the one
 need to know. "" Of Beau| need to know. "Of Beau
been said that "" Whateve|been said that "Whateve
 Life is good. "" I hold,| Life is good." "I hold,
pose with God. "" The bes|pose with God." "The bes
nd "Jerusalem, "" I have |nd "Jerusalem," "I have 
o hide myself. "" Whether|o hide myself." "Whether
re the Lord's. "" The mys|re the Lord's." The mys
th conviction, "" Here ha|th conviction, "Here ha
ime and place, "" Whom th|ime and place, "Whom th
Absolute Self. "" My love|Absolute Self. "My love
's "Dialogues, "" In a de|'s "Dialogues," "In a de
"" The bes|"The bes
about groping. "" The Wor|about groping." "The Wor
self a heaven. "" Right a|self a heaven." "Right a
ace but there. "" Jerusal|ace but there." "Jerusal
t. Augustine's "" Thou ha|t. Augustine's "Thou ha
ther's breast, "" the lov|ther's breast," "the lov
n God by love. "" The Sou|n God by love." "The Sou
 divine light. "" The exp| divine light." "The exp
"" In this stone|"In this stone
ish Novelists, "" or, as |ish Novelists," "or, as 
"" You may|"You may
lity of being. "" As the |lity of being." "As the 
"" When lo|"When lo
sbroeck cries, "" To eat |sbroeck cries, "To eat 
come from God. "" To give|come from God." "To give
he says again, "" God com|he says again, "God com
 is confirmed, "" a heave| is confirmed," "a heave
"" Not the|"Not the
s of her life. "" That a |s of her life. "That a 
"" Mostrat|"Mostrat
hich he cries, "" Nought |hich he cries, "Nought 
ive the light. "" Sufferi|ive the light." "Sufferi
es and griefs. "" The mys|es and griefs." The mys
 of the "Vita, "" there w| of the "Vita," "there w
hat never was, "" every c|hat never was," "every c
"" In this my e|"In this my e
"" To know|"To know
 in the Mount. "" The who| in the Mount." "The who
so suspicious. "" I could|so suspicious." "I could
dhaerando Deo, "" is to e|dhaerando Deo," "is to e
 "It is," says "" The Mir| "It is," says "The Mir
of St. Edmund, "" naught |of St. Edmund," "naught 
 "nothingness, "" entire | "nothingness," "entire 
ire surrender, "" peacefu|ire surrender," "peacefu
"" A sligh|"A sligh
e endless joy. "" The eye|e endless joy." "The eye
"" Thou as|"Thou as
"" At the |"At the 
consciousness. "" There r|consciousness. "There r
eavenly glory. "" Whilst |eavenly glory. "Whilst 
"" Digging|"Digging
naughted soul, "" the les|naughted soul," "the les
 "Militia est. "" The lif| "Militia est." "The lif
 resignation." "" None ca| resignation." "None ca
n Suso's Life, "" Where w|n Suso's Life, "Where w
 of his heart. "" Lord, L| of his heart." "Lord, L
"" And whe|"And whe
every desire. ""|every desire."
the "New Birth "" More|the "New Birth." "More
he calls "" Heat ":|he calls "Heat":
anguish. "' Only|anguish." Only
We must be filled with a burning fervour full|"We must be filled with a burning fervour full
they say, "" Yesod," the "archetypal universe. "' In|they say, "Yesod," the "archetypal universe." In
"Viriliter agite'—" Be a man! "" Then|"Viriliter agite"—"Be a man!" "Then
!"There was a learned man|Poverty, then, consists|"There was a learned man who, eight years long, desired that God would show him a man who would teach him the truth. And once when he felt a very great longing, a voice from God came to him and said, 'Go to the church, and there shalt thou find a man who shalt show thee the way to blessedness.' And he went thence, and found a poor man whose feet were torn and covered with dust and dirt: and all his clothes were hardly worth three farthings. And he greeted him, saying:— ¶ "'God give you good day!' ¶ "He answered: 'I have never had a bad day.' ¶ "'God give you good luck.' ¶ "'I have never had ill luck.' ¶ "'May you be happy! but why do you answer me thus?' ¶ "'I have never been unhappy.' ¶ "'Pray explain this to me, for I cannot understand it.' ¶ "The poor man answered, 'Willingly. You wished me good day. I never had a bad day; for if I am hungry I praise God; if it freezes, hails, snows, rains, if the weather is fair or foul, still I praise God; am I wretched and despised, I praise God, and so I have never had an evil day. You wished that God would send me luck. But I never had ill luck, for I know how to live with God, and I know that what He does is best; and what God gives me or ordains for me, be it good or ill, I take it cheerfully from God as the best that can be, and so I have never had ill luck. You wished that God would make me happy. I was never unhappy; for my only desire is to live in God's will, and I have so entirely yielded my will to God's, that what God wills, I will.' ¶ "'But if God should will to cast you into hell,' said the learned man, 'what would you do then?' ¶ "'Cast me into hell? His goodness forbids! But if He did cast me into hell, I should have two arms to embrace Him. One arm is true humility, that I should lay beneath Him, and be thereby united to His holy humanity. And with the right arm of love, which is united with His holy divinity, I should so embrace Him that He would have to go to hell with me. And I would rather be in hell and have God, then in heaven and not have God.' ¶ "Then the Master understood that true abandonment with utter humility is the nearest way to God. ¶ "The Master asked further: 'Whence are you come?' ¶ "'From God.' ¶ "'Where did you find God?' ¶ "'When I forsook all creatures.' ¶ "'Where have you left God?' ¶ "'In pure hearts, and in men of good will.' ¶ "The Master asked: 'What sort of man are you?' ¶ "'I am a king.' ¶ "'Where is your kingdom?' ¶ "'My soul is my kingdom, for I can so rule my senses inward and outward, that all the desires and power of my soul are in subjection, and this kingdom is greater than a kingdom on earth.' ¶ "'What brought you to this perfection?' ¶ "'My silence, my high thoughts, and my union with God. For I could not rest in anything that was less than God. Now I have found God; and in God have eternal rest and peace.'"
# the printing's own misprints, kept as printed (all three 1930-setting witnesses agree; the 1912 text votes them away)
independent spiritual life, this|independent spiritiaul life, this
souls whose participation|souls whose participaion
sort seems to be an enormously|sort seemes to be an enormously
sacred betrothal;|sacred bretrothal;
soul's substance in conformity|soul's susbtance in conformity
consumed in the furnace, so|consumed in the furance, so
# quotation marks read on the page
"Blake's" To see a world|Blake's "To see a world
crannied wall,' Vaughan's|crannied wall," Vaughan's
profound saying." "The meanest|profound saying, "The meanest
whole world! " Mystical|whole world!" Mystical
"Again," in the high state|Again, "in the high state
close at hand, ,|close at hand,"
"In such a state—to which|In such a state—to which
essential life." _ That "more real world of essential life' is|essential life." That "more real world of essential life" is
/That "more real world of essential life" is
the neophyte, ' "When|the neophyte, "When
individual experience: . and|individual experience: and
his soul has ' "'wheeled|his soul has "wheeled
illuminare, Jerusalem\' And|illuminare, Jerusalem!' And
of his own : the reluctant|of his own: the reluctant
in an earlier chapter ; where|in an earlier chapter; where
these adventurers ; who|these adventurers; who
ardent love" : or|ardent love": or
# fresh-sample finds: the print's ligature (the vote took the witnesses' "esthetic"); a Dante couplet the layout pass ran into the next paragraph
*esthet|æsthet
Ambo le corte del ciel manifeste.' On the one hand|On the one hand
>"... io vidi\nAmbo le corte del ciel manifeste."|On the one hand he is intensely aware
fifth century b.c.,|fifth century B.C.,
Carnival, a.p. 1366|Carnival, A.D. 1366
# second fresh 60-verse sample (seed 19301223): defects read on the page images
the senses, and (0) the deliberate|the senses, and (b) the deliberate
"Teutonic theosopher,'" having|"Teutonic theosopher," having
Sūfi poets Jami and|Sūfi poets Jàmi and
the "Degrees of Orison described by St. Teresa|the "Degrees of Orison" described by St. Teresa
Marriage of the soul with the four forms|Marriage of the soul—with the four forms
or the Sūfi's" Seven Stages"|or the Sūfi's "Seven Stages"
*formule|formulæ
Emanation and the Mystic Way—lIts|Emanation and the Mystic Way—Its
"Of all the symbolic systems in which|Of all the symbolic systems in which
/"The high that proved too high
/all are living in the Astral World
^The passion that left the ground
the heroic for earth too hard.|the heroic for earth too hard,
eighteenth year of his age.' He was|eighteenth year of his age." He was
had not "unified itself': nor|had not "unified itself": nor
chez M. son pére|chez M. son père
d'une maniére douce|d'une manière douce
*naive|naïve
di gire al monte! "cry the souls|di gire al monte!" cry the souls
demands heroic passions in the soul."|demands heroic passions in the soul.
"hunger for the Absolute'? His true goal|"hunger for the Absolute" His true goal
/In the wonderful rhapsodies of St. Augustine
# paragraph breaks the layout pass missed where a note figure followed the stop ("steeple.”3"), found by reading line ends without the figure; checked on the page images by sample
should become our Mother." 's It is of course|should become our Mother." It is of course
sickerly he shall die.' Sweetly|sickerly he shall die." Sweetly
guarded against and rejected." So, too, St. Teresa." In such matters|guarded against and rejected." So, too, St. Teresa. "In such matters
souls in Purgatory. " This "divine furnace of purifying love "demands|souls in Purgatory." This "divine furnace of purifying love" demands
answered, "I was in thy heart.' "In order|answered, "I was in thy heart." "In order
/He calls suffering the "gymnastic
/There is a sense in which
/It need hardly be said that
/Similar statements are made
/Certain processes, of which
/But what is the order of precedence
/"Song I call," he says, "when
/Rolle's own experience of
/The song, however, is a mystic
/The mystic, as a rule, cannot
/Love to the mystic, then,
/"Whether we live or whether
/To sum up. Mysticism is seen
/Obviously, if this theory
/These two apparently contradictory
/Again, in a passage of exquisite
/All possible ways of conceiving
/It is of course this assertion
/In the last resort, the doctrine
/Those to whom such a parallel
/Since the soul, according
/But, since this Absolute God
/These three groups of mystics
/Under this image of a pilgrimage—an
/All mystical thinkers agree
/Whatever their outward sense
/So in the beautiful Middle
/We find in all the mystics
/The great Richard of St. Victor
/"The Soul," says Richard again
/Coming, then, to the "contemplation
/Man, then, was for the alchemists
/Of these three ingredients
/In our search for the characteristics
/These occult schools, as they
/Hence, the ideal of the great
/No temperament is less slothful
/The Christian mystics justify
/Mechthild of Magdeburg, and after her Dante
/Almost exactly the same image
/For the most subtle and delicate
/The simplest expression of
/Moreover, the most clear-sighted
/The state of burning love
/Many a time has the romantic
/In most cases, the onset of
/When, however, the subconscious
/Her early married life was
/Take now the case of a less
/Pascal's vision of Light,
/Such use of visible nature
/Such a perception of the Divine
/The real "life-changing,"
/Love, passionate and all-dominant
/The first thing that the self
/It is not love but lust—the
/All those who have felt themselves
/Every person in whom the mystical
/"This dying," says Tauler again
/The death of selfhood in its
/This "divine furnace of purifying
/The mystics have a profound
/Pain, therefore, the mystics
/Madame Guyon, a delicate girl
/In the earlier stages of their
/Such gleams of ecstatic vision
/In these words Boehme bridges
/Blake conceived that it was
/"Non voglio quello che esce
/What is the nature of this
/Consider the accent of realism
/Here, as in the cases of St
/So far as we can tell from
/If the Mystic Way be considered
/In another mystic, less familiar
/Again—and here we catch an
/It is curious to note in those
/Sweetly, it is true, the illuminated
/All this, too, is done in
/All those so-called "hallucinations
/"Distinct interior words,"
/So, too, St. Teresa. "In such matters
/We owe to St. Teresa our finest
/Again, "Thou didst make me
/"What this opening of the ghostly
/"Human industry," says Hilton
/Some diagram, however, some
/This description makes it
/The great teachers of Quietism
/The "ever-increasing predominance
/This final, satisfying knowledge
/St. Teresa is the classic
/So long, therefore, as the
/Doubtless the "dark transcendence"
/Such ecstasy as this, so far
/Rapture, says St. Teresa in
/Hence the ecstatic states
/Here we have, from the psychological
/We must remember in the midst
/When this total privation
/C. Often combined with the
/An analogous psychological
/The various torments and desolations
/"In order to raise the soul
/The Dark Night then, whichever
/As his mystic consciousness
# more paragraph breaks the layout pass missed (a note figure read as "^" or a mark after the stop, or a stray mark in the margin), each read on the page image; Underhill's numbered rules stand as paragraphs of their own
/Such an attitude as this may
/Here, in this spark or "part
/This statement, taken alone,
/(2) Mysticism is an entirely Spiritual
/This rule provides us with a
/(3) The business and method of Mysticism
I am all Thine. "' So much for|I am all Thine.'" So much for
/So much for the Christian. Now
/(4) Mysticism entails a definite
/That is to say, it shows itself
/Thus is completed "the Eternal
/The central doctrine of magic
/(1) That a supersensible and real
/The great oscillations of the
/Madame Guyon had from her childhood
/Mystical activity, then, like all other
/To the true lover of the Absolute
/It is in this torment of contrition
/"To it all creatures are pure to enjoy!
/The Poverty of the mystics, then
/No more than detachment, then
/Jacopone da Todi speaks to the
/(1) The unchanging light of Eternal
/No image, perhaps, could suggest
/1. A joyous apprehension of the
/The true mystic, so often taunted
/(2) In Imaginary Vision, as in "interior
/So too the writings of Rulman
/Contemplation—taking that term
/Much of the teaching of modern
/"Master. If thou goest about
/These words, and indeed the whole
/The mystics themselves are fully
/All the mystics agree with Malaval
/This world as well as the next
/D. This stagnation of the emotions
/In Illumination, the soul, basking
known by us beforehand. "The self, then|known by us beforehand." The self, then
/The self, then, has got to learn
/So Hilton says of the "naughted
/God, said St. Augustine, is the
/From this kind of language to
/"The Divine Persons," he says
supreme summit of the inner life. "Compare this|supreme summit of the inner life." Compare this
/Compare this description with
/Here is one of the distinctive notes
/Volumes of extracts might be compiled
/(5) Union: the true goal
we shall be saved." "The same truth: the saving|we shall be saved." The same truth: the saving
/The same truth: the saving
/"The eyes of her soul were opened,"
/"The Servitor did not then understand
"The unfortunate word Recollection|The unfortunate word Recollection
King of Kings is guest ": but|King of Kings is guest": but
/"Disciple. But how shall I comprehend
the better to live in God.'"|the better to live in God."
a "great active' amongst|a "great active" amongst
/First, his vision of God:—
# a closing double quotation mark read as a single one after a short quoted phrase
ch is," but "that which we are'; and pe|ch is," but "that which we are"; and pe
re known as "the problem of suffering': the me|re known as "the problem of suffering": the me
senses, the "remora of desire'; and ma|senses, the "remora of desire"; and ma
ts call the "threshold of his consciousness' into th|ts call the "threshold of his consciousness" into th
y must have "lived the life'; submit|y must have "lived the life"; submit
y typical—A "composite portrait' necessa|y typical—A "composite portrait" necessa
l of Thee." "My life shall be a real life' because|l of Thee." "My life shall be a real life" because
 glory: and "by her love she is made the equal of Love'—the beg| glory: and "by her love she is made the equal of Love"—the beg
chemy, that "noteworthy order' of orga|chemy, that "noteworthy order" of orga
 Nature—The "transfigured world'—Instanc| Nature—The "transfigured world"—Instanc
ct with the "great life of the All'; and th|ct with the "great life of the All"; and th
ues are the "ornaments of the spiritual marriage' because|ues are the "ornaments of the spiritual marriage" because
"No one,' says an|"No one," says an
ndonment, a "holy indifference' to the |ndonment, a "holy indifference" to the 
 "mine" and "not mine,' and unr| "mine" and "not mine," and unr
right, says "Sanguis Christi, inebria me!' he is a|right, says "Sanguis Christi, inebria me!" he is a
calls being "oned with bliss'; but ra|calls being "oned with bliss"; but ra
ret of that "Inviolate Rose' which c|ret of that "Inviolate Rose" which c
nation" and "association neurosis'—which d|nation" and "association neurosis"—which d
sion of the "dancing daffodils' and Sus|sion of the "dancing daffodils" and Sus
aining—such "supersensual drill'—which i|aining—such "supersensual drill"—which i
ay be found "by a journey towards the centre': on the|ay be found "by a journey towards the centre": on the
urdities of "holy indifference,' and end|urdities of "holy indifference," and end
henomena of "intellectual vision' and "in|henomena of "intellectual vision" and "in
that we who "without the feeling travail in desire' can rea|that we who "without the feeling travail in desire" can rea
ned by that "Love which casteth out fear': by a p|ned by that "Love which casteth out fear": by a p
that state. "A simple difference of degree,' says Ma|that state. "A simple difference of degree," says Ma
llel to the "fine frenzy' of the |llel to the "fine frenzy" of the 
tudy of the "Dark Night' as it a|tudy of the "Dark Night" as it a
e to be its "own centre and circumference': to mak|e to be its "own centre and circumference": to mak
lf, drawing "ever nearer' to the |lf, drawing "ever nearer" to the 
or "metallic soul and body' "' of the spiritual|or "metallic soul and body" of the spiritual
negative aspect of "deification':" in which|negative aspect of "deification": in which
# a closing quotation mark the vote carried over a paragraph break: put back at the end of the paragraph it closes (the page has none at the next paragraph's start)
"Further, there is no trustwor|Further, there is no trustwor
"It is infused with burning lo|It is infused with burning lo
"The divine nucleus, the point|The divine nucleus, the point
s "putting on divine humanity.|s "putting on divine humanity."
"Here at any rate, whatever na|Here at any rate, whatever na
"Well might Hilton say that "P|Well might Hilton say that "P
"Like his type, the "devout lo|Like his type, the "devout lo
"This theory postulates, under|This theory postulates, under
rds to the peace of Jerusalem.|rds to the peace of Jerusalem."
"The voice of that Truth which|The voice of that Truth which
"Thus Delacroix, speaking pure|Thus Delacroix, speaking pure
"Here only, in the innermost s|Here only, in the innermost s
"The same fundamental idea of |The same fundamental idea of 
"We have seen that this idea o|We have seen that this idea o
"Boehme is here using alchemic|Boehme is here using alchemic
ower of the whole Deity in it.|ower of the whole Deity in it."
"We have, then, these two line|We have, then, these two line
"Here the personal aspect of t|Here the personal aspect of t
"Richard Rolle has expressed t|Richard Rolle has expressed t
"When we come to look at the l|When we come to look at the l
"To this we must add a passage|To this we must add a passage
re hot and gladder I found it.|re hot and gladder I found it."
"Poverty, then, prepares man's|Poverty, then, prepares man's
"The nature of these distracti|The nature of these distracti
"Thus each adventurer must dis|Thus each adventurer must dis
"In psychological language, th|In psychological language, th
nce of heavenly contemplation.|nce of heavenly contemplation."
"To use another and more domes|To use another and more domes
"The Mysteries of the antique |The Mysteries of the antique 
"Thus sang the initiates of Di|Thus sang the initiates of Di
"Close to this lucid vision of|Close to this lucid vision of
"Visions and voices, then, may|Visions and voices, then, may
"Imaginary vision of this kind|Imaginary vision of this kind
"No description could give mor|No description could give mor
"Says Tauler of this ineffable|Says Tauler of this ineffable
"In this short paragraph Boehm|In this short paragraph Boehm
"Ruysbroeck, who continued in |Ruysbroeck, who continued in 
"Many other mystics have writt|Many other mystics have writt
"The author of "The Cloud of U|The author of "The Cloud of U
"From the same century, but fr|From the same century, but fr
"No one has expressed this dou|No one has expressed this dou
"It may be asked, in what way |It may be asked, in what way 
"There are three distinct aspe|There are three distinct aspe
"In "complete mono-ideism" the|In "complete mono-ideism" the
"A healthy ecstasy so deep as |A healthy ecstasy so deep as 
"We begin, then, to think that|We begin, then, to think that
"Thus sang Jacopone da Todi of|Thus sang Jacopone da Todi of
"But when equilibrium is re-es|But when equilibrium is re-es
"Such an interval of chaos and|Such an interval of chaos and
mean, such as are perceptible.|mean, such as are perceptible."
"The "mystic death" or Dark Ni|The "mystic death" or Dark Ni
"The Dark Night, as we have se|The Dark Night, as we have se
"Some weeks later, when he had|Some weeks later, when he had
houldst go to an Upper School.|houldst go to an Upper School."
"Observe here, under a highly |Observe here, under a highly 
# opening quotation marks the vote lost at a paragraph's start (the page has them)
I am true love that fals was nevere,|"I am true love that fals was nevere,
In the first days of his conversion it h|"In the first days of his conversion it h
From half-past ten till half-past twelve|"From half-past ten till half-past twelve
Now was I come up in spirit through the |"Now was I come up in spirit through the 
the hidden unity in the Eternal Being.|the hidden unity in the Eternal Being."
 "Come down quickly,'" says the Incompre|"'Come down quickly,'" says the Incompre
 "Here," says Maeterlinck, "'we stand su|"Here," says Maeterlinck, "'we stand su
mingles with the psychology of God." '|mingles with the psychology of God."
"In his book, 'The Dark Night of the Soul," St. Jo|In his book, "The Dark Night of the Soul," St. Jo
# second fresh sample (seed 4475): defects read on the page images, and the sweeps they led to
*(0) |(b) 
metaphysical salvation'—we live|metaphysical salvation—we live
mysticism that love of truth which we saw|In mysticism that love of truth which we saw
/'Trasumanar significar per verba
/We will then consider the Unitive Life
^non si poria."
'Trasumanar significar per verba|"Trasumanar significar per verba
indeed are bound to ask. "What is the machinery|indeed are bound to ask, "What is the machinery
elusive periods of speculative thought."|elusive periods of speculative thought.
"man's most constant companion. "Ergo,|"man's most constant companion." Ergo,
meditation is turned." In the night, before supper|meditation is turned." "In the night, before supper
of reality. 'For Thou art," says Nicolas|of reality. "For Thou art," says Nicolas
summed up in these lovely words."|summed up in these lovely words.
/"Apparve in questa forma
^Per dare a noi la norma."
/sang Jacopone da Todi. "And he who
with uncompromising vigour," is deceived.|with uncompromising vigour, "is deceived.
greater than the Father.' Again, "If you take|greater than the Father." Again, "If you take
not defiled with any earthly nature.|not defiled with any earthly nature."

'I would be loosed.'\n'And I would loose.'|"'I would be loosed.'\n'And I would loose.'
/There are in this struggle three factors.
With its half- Oriental fervours|With its half-Oriental fervours
greater Self which deigns thus to exalt."|greater Self which deigns thus to exalt.
the Pseudo- Areopagite|the Pseudo-Areopagite
Christian Seeking and Desire, "he says," (wherein|Christian Seeking and Desire," he says, "(wherein
three Worlds, namely. The Divine|three Worlds, namely, The Divine
complex type. Thus—" She saw|complex type. Thus—"She saw
in the Virgin Mother's womb.' Another time|in the Virgin Mother's womb.'... Another time
nor was there any time when she did not see it"|nor was there any time when she did not see it."
"What this opening of the ghostly eye is,'" says Hilton|"What this opening of the ghostly eye is," says Hilton
into the "cloud of unknowing "—must pass beyond the plane on which the intellect can work."|into the "cloud of unknowing"—must pass beyond the plane on which the intellect can work.
which cannot be understood.'" Clearly|which cannot be understood." Clearly
the Cloud of Unknowing, or Divine Dark."|the Cloud of Unknowing, or Divine Dark.
the Divine Voice speaking in her soul."|the Divine Voice speaking in her soul.
weighed on his heart ": by doubts|weighed on his heart": by doubts
# a closing quotation mark at a paragraph's end the page does not have (each read on the page image)
humility and rapture in his soul."|humility and rapture in his soul.
his ecstatic apprehension of God."|his ecstatic apprehension of God.
the motto of all pilgrims on this road."|the motto of all pilgrims on this road.
Immortal Beauty under mortal veils."|Immortal Beauty under mortal veils.
assurance to the distracted surface-self."|assurance to the distracted surface-self.
breathing and circulation are much diminished."|breathing and circulation are much diminished.
love has given place to a terrible blank."|love has given place to a terrible blank.
in which it has union with God."|in which it has union with God.
# proofreading pass A: every page of the band read against the page images
# part-1/1:4 p026
they say—-and here many|they say—and here many
# part-1/1:6 p027
the business of philosophy I need hardly|the business of philosophy. I need hardly
# part-1/1:9 p028
"reality consists in impressions and ideas.|"reality consists in impressions and ideas."
# part-1/1:21 p032
this "way "' is the true|this "way" is the true
"Eyes and ears, "said Heracleitus, "are bad witnesses to those who have barbarian souls': and|"Eyes and ears," said Heracleitus, "are bad witnesses to those who have barbarian souls": and
universe, agree that a is mad|universe, agree that he is mad
# part-1/1:30 p036
the Infinite is really You.'"|the Infinite is really You."
# part-1/1:42 p041
say with A Kempis, "Gloriari|say with À Kempis, "Gloriari
# part-1/1:47-48 p043 verse quotation is its own paragraph; "Of Beauty" starts the next
/"That is all
^Ye know on earth, and all ye need
and all ye need to know. "Of Beauty," says Plato|and all ye need to know." "Of Beauty," says Plato
/"Of Beauty," says Plato in an immortal
# part-1/1:49 p044 no opening quote on the page
"Most men in the course of their lives|Most men in the course of their lives
# part-1/1:53 p045
to sense impressions, (6) to any process|to sense impressions, (b) to any process
# part-1/1:55 p047
the object of pure reason or perception."|the object of pure reason or perception.'"
# part-1/2:3 p049
and man, seeinginature in the terms|and man, seeing nature in the terms
# part-1/2:11 p051
spontaneous creative po er. The biologist's|spontaneous creative power. The biologist's
# part-1/2:27 p057 print has a comma (misprint kept)
part company with vitalism. It is, they think|part company with vitalism, It is, they think
# part-1/2:32 p059
to search it out even to its height.'|to search it out even to its height."
# part-1/2:33 p059
to Him, they declare, is rest;" "His very peace|to Him, they declare, is rest; "His very peace
# part-1/2:36 p060
Aut quid dicit aliquis, cum de te dicit"|Aut quid dicit aliquis, cum de te dicit?"
# part-1/2:38 p061
two great forms of being, and ask, "'What is that|two great forms of being, and ask, 'What is that
always becoming and never Is?'" "Without necessarily|always becoming and never Is?'" Without necessarily
# part-1/3:10 p069-070
/The vindication of the importance of feeling in our life
is in the last analysis the end of religion, and we have seen|is in the last analysis the end of religion," and we have seen
# part-1/3:14-15 p071-072 page turn, not a new paragraph
+Plato as that consciousness which could apprehend
# part-1/3:15 p072
unhesitating apprehension of truth" which "simple|unhesitating apprehension of truth": which "simple
# part-1/3:23 p075
demands of the merely natural world.: The business|demands of the merely natural world. The business
# part-1/3:29 p078
for 'no man can serve two masters."|for 'no man can serve two masters.'"
# part-1/3:38 p082
researches of Murisier, t Janet, Ribot|researches of Murisier, Janet, Ribot
# DOUBT part-1/3:39 p082 "often trivial or morbid; but" — print shows "morbid⁵ but", no semicolon visible beside the footnote figure; left as is
# part-1/3:40 p082-083
withhold our judgment on the meaning of the physical phenomena|withhold our judgment on the meaning of the psycho-physical phenomena
# part-1/3:41 p083
"mystical ill-health." Believe me, children,"|"mystical ill-health." "Believe me, children,"
# part-1/3:48 p085
next behind the world of sense." "Sometimes," said|next behind the world of sense. "Sometimes," said
# part-1/3:49 p086
"T have noticed that when one paints one should think of nothing: everything then comes better,'" says|"I have noticed that when one paints one should think of nothing: everything then comes better," says
# part-1/3:50 p087
the Sublime Abyss of the Unfathomable Wisdom.'|the Sublime Abyss of the Unfathomable Wisdom."
# part-1/3:60-61 p089 "(5)" belongs at the start of the next paragraph
life in touch with the real or transcendental world. (5)|life in touch with the real or transcendental world.
Certain processes, of which contemplation has been taken|(5) Certain processes, of which contemplation has been taken

# proofreading pass B: every page of the band read against the page images
# part-1/4:7 p094
higher branches of intoxication'—soon|higher branches of intoxication—soon
# part-1/4:25 p099
changed." He who, experiences this|changed." He who experiences this
# part-1/4:34 p103
and Passivity,: will fail|and Passivity, will fail
# DOUBT part-1/4:34 p103: print may read "the mystic state,—Ineffability" (mark between comma and Ineffability is smudged); not changed
# part-1/4:36 p103
It is in na way concerned|It is in no way concerned
# part-1/4:38 p103
/Mysticism, then, is not an opinion: it is not a philosophy.
# part-1/4:43 p104
/(1) Mysticism is practical, not theoretical.
# part-1/4:49 p105
learnt of Sufiism by study|learnt of Sūfiism by study
by study or by speech.' "Let no one suppose,"|by study or by speech." "Let no one suppose,"
# part-1/4:52 p107
world," says Rabi'a, "Thou dost|world," says Rābi'a, "Thou dost
# part-1/4:56 p108
of the theological tree," "'for I would|of the theological tree, "'for I would
# part-1/4:58 p108
In the words of Récéjac," Mysticism claims|In the words of Récéjac, "Mysticism claims
as affection carries the soul. "s|as affection carries the soul."
# part-1/4:59 p109
thought: between A Kempis the Christian|thought: between À Kempis the Christian
# part-1/4:60 p109 (print: no closing mark; quotation continues)
bears evenly all that is uneven...."|bears evenly all that is uneven....
# part-1/4:62 p109
cannot rest save in God, above all created things."|cannot rest save in God, above all created things.
# part-1/4:64 p109
all goods turns himself to the giver."|all goods turns himself to the giver.
# part-1/4:65 p109
"He who loves knows the cry of this voice.|"... He who loves knows the cry of this voice.
# part-1/4:70 p110
"my deere deere Saint,'" as she calls|"my deere deere Saint," as she calls
# part-1/4:71 p110
styled them Confessiones Amantis. A Lover's|styled them Confessiones Amantis, A Lover's
# part-1/4:74 p111
conceived and loved asa a living Person|conceived and loved as a living Person
# part-1/4:79 p112
in this alone that I take delight.'|in this alone that I take delight.'"
# part-1/4:80 p112
We have said? that the full mystic|We have said that the full mystic
# part-1/4:82 p113
should cost us rather dear? ?"|should cost us rather dear?"
# part-1/4:84 p114
"T do not wish to follow thee|"I do not wish to follow thee
# part-1/4:85 p114-115
because he gives it up." Attainment, "says Dionysius|because he gives it up. "Attainment," says Dionysius
# part-1/5:10 p119
who is the first principle of all. Suso, whose|who is the first principle of all." Suso, whose
# part-1/5:11 p120
through Purgation and Illumination to Union. '" 'We ascend,"|through Purgation and Illumination to Union. "We ascend,"
# part-1/5:12 p120
essentially a "going forth "from his normal|essentially a "going forth" from his normal
# part-1/5:14 p121
they are ignorant that He is so.'" In other|they are ignorant that He is so." In other
# part-1/5:21 p125
to the Soul which shares His life.'|to the Soul which shares His life."
# part-1/5:27 p126
Clement of Alexandria and Ireneus, Gregory|Clement of Alexandria and Irenæus, Gregory
# part-1/5:28 p127
unconditioned Absolute, (6) the discovery|unconditioned Absolute, (b) the discovery
# part-1/5:38 p129
psychological conditions, or (6) to philosophize|psychological conditions, or (b) to philosophize
"heresy of multiplicity'? by which|"heresy of multiplicity" by which
# part-1/5:46 p132
or "lonely desert of Deity ": the limitless|or "lonely desert of Deity": the limitless
# part-1/5:50 p132 (print: no opening mark)
"Mystical writers constantly remind us|Mystical writers constantly remind us
# part-1/5:52 p133
"T could wish," says St. Augustine|"I could wish," says St. Augustine
# part-1/5:53 p134
my understanding, and thought. What may this be?|my understanding, and thought, What may this be?
the Keeper, and the Lover, I cannot tell.'|the Keeper, and the Lover, I cannot tell."
# part-1/5:54 p134
"orthodoxy reduced to mathematics"—"with an intimacy|"orthodoxy reduced to mathematics"—with an intimacy
# part-1/5:60 p136
limitations of our earthly existence" yet they ever seek|limitations of our earthly existence"; yet they ever seek
# part-1/5:67 p138
the unresting "flux of things "of Heracleitus|the unresting "flux of things" of Heracleitus
"which is through all things everlastingly "—the|"which is through all things everlastingly"—the
# part-1/5:68 p138-139
the Holy Spirit, their mutual Love.": Proceeding,|the Holy Spirit, their mutual Love." Proceeding,
Heaven is Nature filled with divine Life attracted by Desire.|Heaven is Nature filled with divine Life attracted by Desire."
# part-1/5:69 p139
than the Holy Spirit. "s"|than the Holy Spirit."
# part-1/5:71 p139-140
the soul's "last habitation, "as St. Teresa said|the soul's "last habitation," as St. Teresa said
expressed in words, "says Suso," owing to the|expressed in words," says Suso, "owing to the
of the sublime marvels of the Godhead! ":|of the sublime marvels of the Godhead!"
# part-1/5:74 p141
says Ruysbroeck finely, 'is no other than See.|says Ruysbroeck finely, "is no other than See.
# part-1/5:86 p145
We have already considered: the New Birth|We have already considered the New Birth
# part-1/5:87 p145
he stands therein in the New Birth,' and tastes|he stands therein in the New Birth, and tastes
# part-1/6:1 p147
—Bunyan—The Sufi Pilgrim—The Seven|—Bunyan—The Sūfi Pilgrim—The Seven
—Dante—(z) Mutual Desire—|—Dante—(2) Mutual Desire—
the Magnum Opus—Hunting the Greene Lyon"|the Magnum Opus—"Hunting the Greene Lyon"
# part-1/6:4 p148
the so-called "inner life'-—a dreary|the so-called "inner life"—a dreary
# part-1/6:7 p149
streaks," says the Sūfi.t "I would fain|streaks," says the Sūfi. "I would fain
says the German contemplative." "My me is God|says the German contemplative. "My me is God
# part-1/6:8 p149
the objective idea "God "' is the pivot|the objective idea "God" is the pivot
# part-1/6:14 p151
Such is the "quest of the Grail'? when|Such is the "quest of the Grail" when
and Bunyan's "Pilgrim's Progress "; each|and Bunyan's "Pilgrim's Progress"; each
# DOUBT part-1/6:13-14 p151: print has a centred section numeral "I" before "The pilgrimage idea"; the book has no bare roman-numeral section verses elsewhere, so not added (also "II"/"III" later in this chapter)
# part-1/6:17 p152
journey to God and im God."|journey to God and in God."
# part-1/6:31 p155
says Eckhart, "T stand at the door and knock and wait'...|says Eckhart, "'I stand at the door and knock and wait'...
# part-1/6:31 p156
till we have Him in fullness of joy.'"|till we have Him in fullness of joy."
# part-1/6:42 p157
held within the bonds of love: 'and of the free|held within the bonds of love: and of the free
# part-1/6:45 p157
"T chased thee, for in this was my pleasure,"|"I chased thee, for in this was my pleasure,"
# part-1/6:56 p161
and is glorified in Him ": is transfigured|and is glorified in Him": is transfigured
# part-1/6:57 p161-162
"caught up to the divine light." "The expression of|"caught up to the divine light." The expression of
develops into the Mater Divine gratia.|develops into the Mater Divinæ gratiæ.
# part-1/6:64 p164-165
which makes gold. "the smattering I have|which makes gold. "The smattering I have
"and God may be found ever everywhere."|"and God may be found everywhere."
# part-1/6:68 p166
or "Philosopher's Egg "—the stuff|or "Philosopher's Egg"—the stuff
# part-1/6:69 p167
They call it "Mercury of the Wise "; and he|They call it "Mercury of the Wise"; and he
the only Agent in the world for this art.' It is|the only Agent in the world for this art." It is
# part-1/6:76 p169
not by amiable aspiration." "The Green Lion,"|not by amiable aspiration. "The Green Lion,"
# part-1/6:77 p169
the object of all asceticism—+.e., Purgation.|the object of all asceticism—i.e., Purgation.

# proofreading pass C: every page of the band read against the page images
# part-1/7:7 p173
"I want to know'" ousts|"I want to know" ousts
# part-1/7:11 p175
the true "ring of Gyges,'" which|the true "ring of Gyges," which
# part-1/7:16 p177
identified with the Burning Body of the Holy Ghost "of Christian|identified with the "Burning Body of the Holy Ghost" of Christian
# part-1/7:26 p180
"All these figures, and acts analogous to them," says Lévi|"... All these figures, and acts analogous to them," says Lévi
# part-1/7:30 p182
the "Religio Medici ":" The severe schools|the "Religio Medici": "The severe schools
# part-2/1:1 p189
Our ob ct is to describe|Our object is to describe
Divine Fecundity—The '" 'great actives'—Their|Divine Fecundity—The "great actives"—Their
# part-2/1:5 p190
the Soul are all Eternal, "said Blake|the Soul are all Eternal," said Blake
# part-2/1:10 p191
the "first mystic life." "Many mystics never|the "first mystic life." Many mystics never
# part-2/1:16 p193
by which they enter. ...In this state|by which they enter.... In this state
# part-2/1:18 p194
in general, but se/f-consciousness, the|in general, but self-consciousness, the
# part-2/1:19 p194
to exhibit that 'Hidden Treasure which desires to be found.|to exhibit that "Hidden Treasure which desires to be found."
# part-2/1:21 p195
"energize enthusiastically "upon another plane|"energize enthusiastically" upon another plane
# part-2/1:25 p196
surrendered to this Transcendent life, becomes|surrendered to this Transcendent Life, becomes
# part-2/2:5 p199
occurs in human experience.'" But in the mystic|occurs in human experience." But in the mystic
raised to the mth degree of intensity|raised to the nth degree of intensity
are already "religious ": sometimes|are already "religious": sometimes
# part-2/2:8 p200
adorable reality in the world——or sometimes|adorable reality in the world—or sometimes
# part-2/2:18 p204
/Of this experience Von Hügel says
# part-2/2:21 p205
put an end to her gaiety. '" The whole town|put an end to her gaiety. "The whole town
# part-2/2:22 p206
in the practices of religion." "Made to love much|in the practices of religion. "Made to love much
# part-2/2:26 p208
completely round his garden. Optical disturbance|completely round his garden." Optical disturbance
he applies to the "vision of the garden;|he applies to the vision of the garden;
# part-2/2:29 p209
hear that which no tongue can express."|hear that which no tongue can express.
# part-2/2:30 p209
possession of so great a joy.'" '|possession of so great a joy.'"
# part-2/2:35 p211
/The Memorial opens thus:—
# part-2/2:39 p211
abruptly turned from knowledge to love."|abruptly turned from knowledge to love.
# part-2/2:41 p212
Surrender—" Renonciation, totale et douce"|Surrender—"Renonciation, totale et douce"
# part-2/2:42 p212
after his death in 1691." He told me," says|after his death in 1691. "He told me," says
# part-2/2:43 p213
"flower in the crannied wall' to the" "Woods of Westermain"|"flower in the crannied wall" to the "Woods of Westermain"
# part-2/2:48 p215
as "Cosmic Consciousness!"——whilst it is|as "Cosmic Consciousness"—whilst it is
# part-2/2:51 p216
spirituality, its poetic fervour, its capacity for ardent love."|spirituality, its poetic fervour, its capacity for ardent love.
# part-2/3:2 p220
is the single secret spoken. "Under one symbol|is the single secret spoken." Under one symbol
# part-2/3:7 p222
draw all that is necessary. In self knowledge|draw all that is necessary.... In self knowledge
# part-2/3:9 p222
"vehemence of this showing "': of the|"vehemence of this showing": of the
"conformable in her own measure "' to the|"conformable in her own measure" to the
# part-2/3:10 p223
It is an earnest of increasing life." "Let me suffer|It is an earnest of increasing life. "Let me suffer
# part-2/3:12 p224
"T saw full surely," says Julian|"I saw full surely," says Julian
# part-2/3:13 p225
and the more clear its vision, the more extreme its pain.|and the more clear its vision, the more extreme its pain."
# part-2/3:15 p225
"In order to overcome our desires, "says St. John|"In order to overcome our desires," says St. John
# part-2/3:25 p228
for it enjoyeth all creatures in God, and God in all creatures.|for it enjoyeth all creatures in God, and God in all creatures."
# part-2/3:28 p229
"Behold," says the Theologia Germanica," "on this sort|"Behold," says the "Theologia Germanica," "on this sort
# part-2/3:34 p230
such spiritual poverty. 1. The soul's contempt|such spiritual poverty. 1 The soul's contempt
# part-2/3:35 p231
is taught by Meister Eckhart in a more homely parable."|is taught by Meister Eckhart in a more homely parable.
# part-2/3:66 p234
can hardly be put to sleep." "Where can he have|can hardly be put to sleep. "Where can he have
whereby he see into all things, "says Petersen again|whereby he see into all things," says Petersen again
in Whom all things are is over-clouded?|in Whom all things are is over-clouded?"
# part-2/3:67 p234
consciousness may grow." It makes little difference|consciousness may grow. "It makes little difference
# part-2/3:68 p234
a penny was enough to keep her from God."|a penny was enough to keep her from God.
# part-2/3:69 p235
"She asked always earnestly. When shall I be|"She asked always earnestly, When shall I be
He still answered her. When thou shalt|He still answered her, When thou shalt
Lord? He answered. In the Desert."|Lord? He answered, In the Desert."
said to her in the going out. Where is thy Faith?|said to her in the going out, Where is thy Faith?
# part-2/3:72 p236
was the veritable sweetness..' So that these|was the veritable sweetness.... So that these
# part-2/3:74 p237 (print has a comma)
never noticed what it was that he rode upon.|never noticed what it was that he rode upon,
# part-2/3:75 p238 (first line of p216 is indented)
/So, too, we are told of his spiritual daughter
# part-2/3:76 p238
misquoted of epigrams: 'Love, and do what you like."|misquoted of epigrams: "Love, and do what you like."
# part-2/3:78 p239
says Thomas a Kempis, "than the unmortified|says Thomas à Kempis, "than the unmortified
affections of thy own heart? ...if we were|affections of thy own heart?... if we were
# part-2/3:79 p239
"against the grain "—resulting|"against the grain"—resulting
# part-2/3:81 p240
than to him who is mortified. A great life makes reply|than to him who is mortified.... A great life makes reply
# part-2/3:89 p242
even themselves." The soul is plunged in utter ignorance|even themselves." "The soul is plunged in utter ignorance
# part-2/3:93 p245
the more supernaturally will he be drawn far above all things."|the more supernaturally will he be drawn far above all things.'"
# part-2/3:96 p246
and æsthetic instincts, (The more nearly it approaches|and æsthetic instincts, the more nearly it approaches
# part-2/3:100 p247
the will of others than her own." "And while she|the will of others than her own."... "And while she
# part-2/3:101 p247
an excellent opportunity of mortification." "As he|an excellent opportunity of mortification. "As he
# part-2/3:102 p248
to have produced a partial anesthesia.|to have produced a partial anæsthesia.
# part-2/3:106 p250
So we are told of Rulman Merswin? that after|So we are told of Rulman Merswin that after
# part-2/3:113 p252
Ens and Essence of the divine light. So hard an art|Ens and Essence of the divine light." So hard an art
# part-2/3:115 p252
at once poetic and precise." "When Christ the Corner-Stone|at once poetic and precise. "When Christ the Corner-Stone

# proofreading pass D: every page of the band read against the page images
# part-2/4:1 p254
—"Nature mysticism"—"Illumination and the mysteries—|—"Nature mysticism"—Illumination and the mysteries—
# part-2/4:5 p255-256
says Plotinus again, "'we attain|says Plotinus again, "we attain
the root of soul.'" Such a beholding|the root of soul." Such a beholding
# part-2/4:11 p257
immortal eyes of man inwards ": exalt|immortal eyes of man inwards": exalt
# part-2/4:24 p262
activities of the mind——refusing|activities of the mind—refusing
# part-2/4:25 p262
/These three characteristics are:—
# part-2/4:26 p262
This is the "betrothal'" rather|This is the "betrothal" rather
# part-2/4:27 p262
significance and re ity in all|significance and reality in all
# part-2/4:33 p264
as our simpleness may bear it.' Where|as our simpleness may bear it." Where
"harmony with the Infinite "—the same|"harmony with the Infinite"—the same
# part-2/4:37 p265
what St. John says. That He will dwell|what St. John says, That He will dwell
# part-2/4:38 p265
from the perishing world "' to|from the perishing world" to
brightest part thereof. " But where|brightest part thereof." But where
# part-2/4:40 p266
Vestigia tua non cognoscentur."|Vestigia tua non cognoscentur.
# part-2/4:41 p266
movemur et sumus, "t|movemur et sumus."
# part-2/4:46 p268
That he said to God. It was His business|That he said to God, It was His business
# part-2/4:48 p268-269
the "spiritual gluttony'? condemned|the "spiritual gluttony" condemned
be more peaceful than I?" '|be more peaceful than I?'"
# part-2/4:52 p270
"Non voglio quello che esce da te" When|"Non voglio quello che esce da te." When
So Rabia, the Moslem saint:" "O my God|So Rābia, the Moslem saint: "O my God
# part-2/4:57 p271
atmosphere of heaven;" "Lume|atmosphere of heaven; "Lume
# part-2/4:60 p271-272
at the best. In Eternal Nature, or the kingdom|at the best. "In Eternal Nature, or the kingdom
# part-2/4:64 p273
higher than our highest" and for some|higher than our highest"; and for some
with the utterly impalpable With such an experience|with the utterly impalpable and invisible fairness of glories which exceed all beauty." With such an experience
/With such an experience of eternity
# part-2/4:69 p275
but raised to the mth degree|but raised to the nth degree
almost "common-sense statements of|almost "common-sense" statements of
# part-2/4:73-74 p276
characteristic expression is— "The World is charged|characteristic expression is—"The World is charged
/"The World is charged with the grandeur of God;
^It will flame out, like shining from shook foil,"
/not "turn thy thoughts into thy own soul
shining in the meanest things."|shining in the meanest things.
# part-2/4:75 p277
/Thus Browning makes David declare—
# part-2/4:79 p277
his collected works,' there were|his collected works, there were
# part-2/4:80 p278-279
"powerful ful contrarium"|"powerful contrarium"
"speak as he saw ": and|"speak as he saw": and
seems" drunk with intellectual vision "—" a God-intoxicated man.|seems "drunk with intellectual vision"—"a God-intoxicated man."
# part-2/4:82 p279
as it exists in the Divine Mind."|as it exists in the Divine Mind.
# part-2/4:84 p280
in the Eternal Being "—know it|in the Eternal Being"—know it
Illuminated Life, enjoying" all creatures|Illuminated Life, enjoying "all creatures
aloud of that '" Word which|aloud of that "Word which
# part-2/4:86 p281
that state of 'fourfold vision"|that state of "fourfold vision"
# part-2/4:94 p283-284
she said, "begin thy lovely song!|she said, 'begin thy lovely song!
# part-2/4:96 p284
bond of love which 'binds in one book|bond of love which "binds in one book
# part-2/4:98 p285
of the earth which is there? ?" we seem|of the earth which is there?" we seem
# part-2/4:99 p286
"the steep stairway of love'" '; where|"the steep stairway of love"; where
# part-2/5:3 p289
not "the marks of a saint,' but|not "the marks of a saint," but
# part-2/5:6 p290
of which they are the scattered parts." "And we shall|of which they are the scattered parts. "And we shall
# part-2/5:9 p291-292
or previous knowledge.s These|or previous knowledge. These
due to imagination raised to the mth power|due to imagination raised to the nth power
# part-2/5:10 p292
the "seeing self'? truly|the "seeing self" truly
do not "come from God "—do not|do not "come from God"—do not
# part-2/5:13 p294
of three spinet keys' and on another occasion" the Blessed Virgin without distinction of members.|of three spinet keys" and on another occasion "the Blessed Virgin without distinction of members."
# part-2/5:15 p294
those "interior voices'? and "imaginary visions' which|those "interior voices" and "imaginary visions" which
# part-2/5:23 p297
"T am really terrified,"|"I am really terrified,"
# part-2/5:24 p298
The human locution the work of imagination] is|The human locution [i.e., the work of imagination] is
# part-2/5:35 p302
refuse it, and assent not thereto. Nearly every|refuse it, and assent not thereto." Nearly every
morals of all taint of the unreal."|morals of all taint of the unreal.
# part-2/5:36 p303
as different as body and soul, sensuality and reason.|as different as body and soul, sensuality and reason."
# part-2/5:42 p305
do us good." 'A person who is in no way|do us good." "A person who is in no way
# part-2/5:44 p306
that of "interior words "; which|that of "interior words"; which
# part-2/5:47 p307
of "passive imaginary vision': though|of "passive imaginary vision": though
# part-2/5:48 p307
(a) symbolic, (ft) personal.|(a) symbolic, (b) personal.
# part-2/5:49 p307
prophetic mystics—e. g., St. Hildegarde|prophetic mystics—e.g., St. Hildegarde
# part-2/5:53 p309
usually recognized as "sane." '|usually recognized as "sane."
# part-2/5:71 p317
"T was myself surprised,"|"I was myself surprised,"
# part-2/5:72 p317
Again, "Thou didst make me write|Again, "...Thou didst make me write
# NOTE part-2/5:38 p303: the print itself has no closing quote after "advancement." — left as printed.

# proofreading pass E: every page of the band read against the page images
# part-2/6:2 p320
the "First Mystic Life" '; a complete|the "First Mystic Life"; a complete
# part-2/6:12 p324
foil." "The "eye which looks upon|foil." The "eye which looks upon
in the "'life of the All': a deep|in the "life of the All": a deep
# part-2/6:17 p326
our own who is not only with us but in us.|our own who is not only with us but in us."
# part-2/6:18 p326
themselves." 'To mount to God," says|themselves." "To mount to God," says
# part-2/6:19 p326-327
"the Substance of all that is ": linking|"the Substance of all that is": linking
"intelligible where. ": Clearly|"intelligible where." Clearly
# part-2/6:24 p329
ciascuna disianza.'" The true end|ciascuna disianza." The true end
into the Light of the Majesty.'|into the Light of the Majesty."
# part-2/6:26 p330
to be received by the self. 'Naked orison,"|to be received by the self. "Naked orison,"
that "sensitive nature' is not yet|that "sensitive nature" is not yet
# part-2/6:28 p331
St. Teresa's "Four Degrees'! with|St. Teresa's "Four Degrees" with
# part-2/6:30 p332
"spiritual consciousness. The "Sons of God,"|"spiritual consciousness." The "Sons of God,"
# part-2/6:35 p335 (section heading Recollection is its own verse)
/The beginning of the process of introversion, the first deliberate
# part-2/6:36 p335 (quotation continues into next paragraph; no close mark)
Light of it, which is my reason?"|Light of it, which is my reason?
# part-2/6:45 p338 (section heading Quiet is its own verse)
/More important for us, because more characteristically mystical
# part-2/6:47 p339-340
"Raunsaker of the myghte to of Godd and of His Majeste. ": Thus|"Raunsaker of the myghte of Godd and of His Majeste." Thus
# part-2/6:54 p342
departed but privied in Him that is All.'"|departed but privied in Him that is All."
# part-2/6:55 p342
"That meek darkness be thy mirror "—humble|"That meek darkness be thy mirror"—humble
experience this birth within thyself.|experience this birth within thyself."
# part-2/6:56 p343
much sweetness that one hardly feels it.|much sweetness that one hardly feels it."
# part-2/6:57 p343-344
perversion in "Quietism ": the difference|perversion in "Quietism": the difference
It isa a phase in the self's growth|It is a phase in the self's growth
the real "mystic life "of man. this state is desired|the real "mystic life" of man. This state is desired
in order that the '" "Word which is Alive"|in order that the "Word which is Alive"
# part-2/6:68 p348
to prove its non-mystical character.;|to prove its non-mystical character.
# part-2/7:3 p351
more or less complete anesthesia. These are|more or less complete anæsthesia. These are
# part-2/7:8 p352
soul substitutes itself for the normal self. (6) In this state|soul substitutes itself for the normal self. (b) In this state
# part-2/7:10 p353
"the space of an Ave Maria," they say." "My mind,"|"the space of an Ave Maria," they say. "My mind,"
as yet I was not able to feed.'" :|as yet I was not able to feed."
# part-2/7:13 p354
a "fine point of spirit'? which has known|a "fine point of spirit" which has known
Then "transcendental feeling, "waking from its sleep|Then "transcendental feeling," waking from its sleep
# part-2/7:14 p354
a development of the "Quiet ": a state which|a development of the "Quiet": a state which
or "contemplation im caligine." Sometimes|or "contemplation in caligine." Sometimes
# DOUBT part-2/7:14 p354: the print may show a grave accent on "càligine" (looks like a stray mark); left unaccented
she "knows her own bliss': in others|she "knows her own bliss": in others
# part-2/7:18 p355
This is the "passive union'? of Contemplation|This is the "passive union" of Contemplation
# part-2/7:19 p355
seer and seen as separate things... Therefore|seer and seen as separate things.... Therefore
# part-2/7:22 p356 (quotation runs on into next paragraph; no close mark)
that the prophet Ezechiel saw in his visions."|that the prophet Ezechiel saw in his visions.
# part-2/7:24 p357
"come within the city ": have, in|"come within the city": have, in
# part-2/7:30 p358-359 (footnote text leaked into the line)
contemplative's perceptions of the Richard Rolle, "the Absolute. We find|contemplative's perceptions of the Absolute. We find
# part-2/7:32 p359
no! Without fail. No, says she.|no! Without fail, No, says she.
# part-2/7:34 p360
a "'vast sea,' an "unplumbed abyss"|a "vast sea," an "unplumbed abyss"
# part-2/7:36 p361 (quotation runs on into next paragraph; no close mark)
dwelling-place of God and His sanctuary."|dwelling-place of God and His sanctuary.
# part-2/7:37 p361 (print has a comma here)
as though he were one therewith."|as though he were one therewith,"
# part-2/7:38 p361
he can but cry with Philip," It is enough.|he can but cry with Philip, "It is enough."
# part-2/7:39 p362
says Maeterlinck, "'we stand suddenly|says Maeterlinck, "we stand suddenly
# part-2/7:40 p362
On one hand "flames and light"—-the flame|On one hand "flames and light"—the flame
an ecstatic apprehension of the "secret plan"|an ecstatic apprehension of the "secret plan."
# part-2/7:46 p364
a rapturous immersion in the Uncreated Light." "Nothing more|a rapturous immersion in the Uncreated Light. "Nothing more
# part-2/7:48 p365
Julian's 'I saw Him and sought Him|Julian's "I saw Him and sought Him
# part-2/7:57 p369
is truly im that which surpasses all truth|is truly in that which surpasses all truth
# part-2/7:58 p369
this idea of "Divine Darkness,'" and entrance|this idea of "Divine Darkness," and entrance
# part-2/7:59 p370
and is im that Wholly Other which surpasses|and is in that Wholly Other which surpasses
# part-2/7:61 p370-371
into the "Cloud of Unknowing ": the first step|into the "Cloud of Unknowing": the first step
full true sisters," says Hilton," fastened together in love and charity, and there is no distance of counsel betwixt them two.|full true sisters," says Hilton, "fastened together in love and charity, and there is no distance of counsel betwixt them two."
# part-2/7:65 p371
that is between thee and thy God. "|that is between thee and thy God."
# part-2/7:67 p371 (dialogue runs on into next paragraphs; no close mark)
how it is to be found of me, and entered into?"|how it is to be found of me, and entered into?
# part-2/7:71 p372
which we have studied in the "Quiet.|which we have studied in the "Quiet."
# part-2/7:73 p372
with the statements of The Cloud of Unknowing," and|with the statements of "The Cloud of Unknowing," and
# part-2/7:78 p375
darkness and quiet—that" hapless, happy plight."|darkness and quiet—that "hapless, happy plight."
than the dawn of light "—the Inward Light|than the dawn of light"—the Inward Light
the shining of noon-tide ": the self-giving|the shining of noon-tide": the self-giving
# part-2/7:80 p376 (quotation runs on into next paragraph; no close mark)
the more it is raised up above all created things."|the more it is raised up above all created things.
# part-2/7:84 p377
in his supreme" flights towards God. "Consciousness has got|in his supreme "flights towards God." Consciousness has got
# part-2/7:90 p379
the surface-consciousness: a "somewhat "' of which|the surface-consciousness: a "somewhat" of which
# part-2/8:6 p381
that there is complete anesthesia, as in the case|that there is complete anæsthesia, as in the case
# part-2/8:6 p382
Similar instances of ecstatic anesthesia abound|Similar instances of ecstatic anæsthesia abound
# part-2/8:7 p382
the short period of lucidity and (6) a longer period|the short period of lucidity and (b) a longer period
# part-2/8:11 p384
and often moral and intellectual chaos." Ecstasies that do not produce considerable profit either to the persons themselves or others, deserve to be suspected," says Augustine Baker," "and when|and often moral and intellectual chaos. "Ecstasies that do not produce considerable profit either to the persons themselves or others, deserve to be suspected," says Augustine Baker, "and when
# part-2/8:12 p385
she fled all selfhood (la proprieta) as if|she fled all selfhood (la proprietà) as if
# part-2/8:17 p386
Julian of Norwich: and St. Francis of Assisi? became entranced|Julian of Norwich and St. Francis of Assisi became entranced
# part-2/8:19 p387
gives in her 'Divine Dialogue." Here|gives in her "Divine Dialogue." Here
# part-2/8:32 p392
seeing we do not see understanding we not understand|seeing we do not see, understanding we not understand
# part-2/8:39 p395
orison. 'Tranquil and alone with God"—mingled|orison. "Tranquil and alone with God"—mingled
"like two concentric circles "with the Divine Life," "perceiver|"like two concentric circles" with the Divine Life," "perceiver
# part-2/8:49 p398
equivalent of rapture. 'The difference between trance|equivalent of rapture. "The difference between trance
# part-2/8:52 p399
by St. Teresa when she says," "When the rapture|by St. Teresa when she says, "When the rapture
# part-2/8:55 p400
makes them "'" 'more living than before."|makes them "more living than before."
# part-2/8:56 p400
says St. Teresa," leave the soul avid|says St. Teresa, "leave the soul avid
# part-2/8:58 p401
it passes utterly into that other glory.'|it passes utterly into that other glory."

# proofreading pass F: every page of the band read against the page images
# part-2/9:5 p403
We have already noticed? the chief|We have already noticed the chief
# part-2/9:12 p406
"T endured," she says|"I endured," she says
# part-2/9:21 p408-409
Psychologically, then, the Dark Night of the Soul" is due|Psychologically, then, the "Dark Night of the Soul" is due
than it did in its mother's arms."|than it did in its mother's arms.
# part-2/9:27 p410
ladder to the Real. My humanity," said|ladder to the Real. "My humanity," said
This "hard saying "might almost|This "hard saying" might almost
# part-2/9:32 p412
since they have God.' "'Quit all|since they have God.' 'Quit all
# part-2/9:37 p414
She cried, "T have chosen suffering|She cried, "I have chosen suffering
# NOTE part-2/9:40 p416 the print itself has no closing quote after "than the body." (kept ODD)
# part-2/9:47 p420
self-hatred and the love of virtue.|self-hatred and the love of virtue."
# part-2/9:48 p420
knife of self-hatred"— here we see|knife of self-hatred"—here we see
# part-2/9:52 p422
where all has been annihilated.: As the schoolmen|where all has been annihilated. As the schoolmen
sensibility and self-seeking.' When St. Paul|sensibility and self-seeking,' When St. Paul
# part-2/9:53 p423
ground which rests upon itself "—the ground|ground which rests upon itself"—the ground
# part-2/9:54 p423
"Everywhere one Being, one Life "—this|"Everywhere one Being, one Life"—this
# part-2/9:60 p425
the case of Suso—(r) because|the case of Suso—(1) because
# part-2/9:62 p425-426
deprivation is described is called" "How the Servitor|deprivation is described is called "How the Servitor
moves to a new level of consciousness.' It followed|moves to a new level of consciousness. It followed
# part-2/9:65 p427
like unto that of a knight ":" and during|like unto that of a knight": "and during
# part-2/9:76 p431
The voice replied." "But the reward|The voice replied, "But the reward
# part-2/9:78 p431
We seem to see the" 'new man" invading|We seem to see the "new man" invading
# part-2/9:79 p432
another beside myself. "And then he said|another beside myself." And then he said
fetch the little child that I may see it.|fetch the little child that I may see it."
# part-2/9:82 p433
in a sort of mental crisis." "His feeble nature|in a sort of mental crisis. "His feeble nature
# part-2/10:3 p435
the flower of mysticism, mysticism,-humanity's top note|the flower of mysticism, humanity's top note
# part-2/10:9 p437
in his own personality?—the transmutation|in his own personality—the transmutation
# part-2/10:12 p438 (the print opens this verse with a single mark, closes with a double)
"Trasumanar significar per verba|'Trasumanar significar per verba
# part-2/10:20 p440
the "shadowy preface'? when he saw|the "shadowy preface" when he saw
# part-2/10:22 p441-442
in support of this argument." "He became man|in support of this argument. "He became man
changed into Mine.' "s Eckhart therefore|changed into Mine.'" Eckhart therefore
If you do not become God for me, you do me wrong.|If you do not become God for me, you do me wrong.'"
# part-2/10:27 p443-444
to St. Catherine of Siena," thrown into the furnace|to St. Catherine of Siena, "thrown into the furnace
# part-2/10:28 p445
highest and finest distinction which we are able to feel.|highest and finest distinction which we are able to feel."
# part-2/10:29 p445
And this light is nothing else but an infinite gazing|And this Light is nothing else but an infinite gazing
# part-2/10:32 p447
/All the mystics agree that the stripping off of the I
God for the soul, "at once avid and generous,"|God for the soul," "at once avid and generous,"
# part-2/10:39 p449-450
says Petersen, Thy whole Self to be mine|says Petersen, "Thy whole Self to be mine
# part-2/10:40 p450
"Fairest in Beauty "Whom it has known|"Fairest in Beauty" Whom it has known
# part-2/10:41 p450 (print has "processof"; left as our text has it)
what the Apostle says, Det enim sumus adjutores." s|what the Apostle says, Dei enim sumus adjutores."
# part-2/10:42 p451
she says in the same chapter," "Mary and Martha|she says in the same chapter, "Mary and Martha
# part-2/10:47 p452-453
In each a character of the the heroic type|In each a character of the heroic type
# part-2/10:53 p455
must and does take up asa a part of that heritage|must and does take up as a part of that heritage
# part-2/10:56 p456
The tendency of In an mysticism to regard|The tendency of Indian mysticism to regard
# part-2/10:61 p457
for I have chosen thee from all eternity.'|for I have chosen thee from all eternity.'"
# part-2/10:66 p459
non tenetur," said a Kempis: classic words|non tenetur," said à Kempis: classic words
# part-2/10:68 p460
"If," says Patmore," "we may credit|"If," says Patmore, "we may credit
# part-2/10:70 p460
with peculiar insight and delicacy." Among the delights|with peculiar insight and delicacy. "Among the delights
# part-2/10:71 p461
he "joying sounds. "' The music of the spheres|he "joying sounds." The music of the spheres
# part-2/10:73 p462
which is called the lark,' was one long march|which is called the lark," was one long march
# part-2/10:79 p464
The "noteworthy order "which we have patiently|The "noteworthy order" which we have patiently
# conclusion/1:5 p468
the law that "we behold that which we are, and hence that|the law that "we behold that which we are," and hence that
# conclusion/1:9 p470
its entrance into the free creative life of the Real.|its entrance into the free, creative life of the Real.
# conclusion/1:15-17 p472: verse "Dic nobis Maria / Quid vidisti in via?" stands alone; then prose; then verse "Angelicos testes..."—; then prose
/"Dic nobis Maria
^Quid vidisti in via?" But they cannot say
/But they cannot say: can only report fragments
symbolic vision:—"|symbolic vision:—
/not the inner content, the final divine certainty

# third fresh sample (seed 8128, independent checkers): defects found, and the sweep for the same kind
/This is the psychological explanation
the words I have read. In ipso|the words I have read, In ipso
artistic expression—-Automatisms|artistic expression—Automatisms
whereby to explain——at least|whereby to explain—at least
# Fable's review: a paragraph of its own in the print (p113), as "The Soul says:—"
/So Christopher Hervey—
`;

/**
 * The 1930 scan (600 dpi, from the Digital Library of India): its running heads stand above the text, at times read
 * as two lines (title and page number); its footnotes and its verse quotations are both set in small type, so a
 * footnote is a block of small type closely set at the foot of the page after a wider space, and the chapter's first
 * line beside its large initial is taken as a paragraph's start.
 */
function underhillLines(ls0: DLine[], step: number): DLine[] {
  let ls = ls0.filter((l) => l.top >= 300);
  // the signature mark at the foot
  while (ls.length > 1 && ls.at(-1)!.t.length < 6 && ls.at(-1)!.h < step * 0.65) ls = ls.slice(0, -1);
  // a running head the scan set lower (the first line, short, a wide space above the text)
  if (ls.length > 1 && ls[0].top < 450 && ls[0].t.length < 45 && ls[1].top - ls[0].top > step * 1.3 && !/^\W{0,3}CHAPTER\b|^CONCLUSION$/.test(ls[0].t)) ls = ls.slice(1);
  const long = ls.filter((l) => l.t.length > 40);
  const margin = median(long.map((l) => l.x).filter((x) => x <= median(long.map((l) => l.x))));
  // footnotes: closely set blocks at the foot, peeled off from the bottom up (a note may hold verse, set off by a wider space)
  const hBody = median(ls.map((l) => l.h));
  const pstep = median(ls.slice(1).map((l, j) => l.top - ls[j].top).filter((g) => g > step * 0.85 && g < step * 1.15)) || step;
  const isMarked = (t: string) => /^(?:[^\sA-Za-z0-9"“(]{1,2}|[1-9][a-z]?|[IJXtsa])\s/.test(t);
  for (let peel = 0; ls.length > 2; peel++) {
    // (the space above a block measured at the top and at the foot of the lines: a short line throws the top out)
    const dTop = (k: number) => ls[k].top - ls[k - 1].top;
    const dFoot = (k: number) => ls[k].top + ls[k].h - ls[k - 1].top - ls[k - 1].h;
    const tight = (k: number) => k > 0 && Math.max(dTop(k), dFoot(k)) < pstep * 0.93;
    let k = ls.length - 1;
    let joined = false;
    for (;;) {
      while (k > 1 && tight(k)) k--;
      // (verse quoted in a note, set off by a little more space: the note's closely set lines above it)
      if (k > 2 && dTop(k) < pstep * 1.15 && tight(k - 1)) {
        k--;
        joined = true;
        continue;
      }
      break;
    }
    const rest = ls.slice(k);
    const wide = dTop(k);
    const gaps = rest.slice(1).map((l, j) => l.top - rest[j].top);
    const mean = gaps.length ? gaps.reduce((a, g) => a + g, 0) / gaps.length : 0;
    // (verse set in small type ends a page too; a note starts with its figure, which the OCR reads as a mark, a figure or a letter)
    const marked = isMarked(rest[0].t) && (!/^[A-Za-z]\s/.test(rest[0].t) || wide > pstep * 1.1 || rest[0].h < hBody * 0.85);
    const versy = rest.every((l) => l.t.length < 55 && l.x - margin > 50);
    if (Math.max(dTop(k), dFoot(k)) < pstep * (isMarked(rest[0].t) ? 0.9 : 0.98)) break;
    const note = marked
      ? !(versy && /^[“"‘']/.test(rest[0].t))
      : !joined && peel === 0 && (rest.length > 1 ? mean < pstep * 0.85 && !versy && median(rest.map((l) => l.h)) < hBody * 0.88 : wide > pstep * 1.2 && (rest[0].h < step * 0.8 || rest[0].h < hBody * 0.8));
    if (!note) break;
    if (process.env.SHOW_NOTES) console.log("NOTE", ls[0].page, rest.length, rest[0].t.slice(0, 70));
    ls = ls.slice(0, k);
  }
  // the scan's OCR reads a broken word's hyphen as "^" or "*", a space as "^", an apostrophe as "*" and a closing double quotation mark as "**"
  ls = ls.map((l, k) => ({
    ...l,
    t: l.t
      .replace(/([a-z])[\^*]$/, (m, a: string) => (/^[a-z]/.test(ls[k + 1]?.t ?? "") ? a + "-" : m))
      .replace(/\*\*/g, '"')
      .replace(/([A-Za-z])\*(s|t|d|ll|re|ve|m)\b/g, "$1'$2")
      .replace(/—\^/g, "—")
      .replace(/([a-z,;])\^(?=[a-z])/g, "$1 "),
  }));
  // a large initial the OCR read as a line of its own: put before the line beside it ("W" + "E come" → "WE come")
  for (const c of ls.filter((l) => /^[A-Z]$/.test(l.t) && l.h > step * 1.8)) {
    const t = ls.find((l) => l !== c && l.x > c.x && l.top > c.top - step * 0.6 && l.top < c.top + step * 0.6);
    if (!t) continue;
    ls = ls.filter((l) => l !== c).map((l) => (l === t ? { ...l, t: c.t + l.t, x: c.x, top: Math.min(c.top, l.top), h: c.h } : l));
  }
  // the large initial: the first word joined again ("T he" → "The"), the line taken as set in, the lines beside it as at the margin
  const cap = ls.findIndex((l) => l.h > step * 1.8 && l.t.length > 20);
  if (cap >= 0) {
    const c = ls[cap];
    ls = ls.map((l, k) =>
      k === cap ? { ...l, x: margin + 90, start: true, t: l.t.replace(/^([A-Z]) (?=[A-Za-z])/, "$1") } : k > cap && l.top < c.top + c.h + step * 0.5 && l.x > margin + 150 ? { ...l, x: margin } : l,
    );
  }
  // verse is set in small type, closely: a run of three lines or more set closer than the text, or two such lines both
  // of the small type's height (after the chapter's summary, which is small type too)
  {
    const capAt = ls.findIndex((l) => l.h > step * 1.8);
    const from = ls.some((l) => /^\W{0,3}CHAPTER\b|^CONCLUSION$/.test(l.t)) ? Math.max(capAt, 0) + 1 : 0;
    const close = (k: number) => k > 0 && k < ls.length && ls[k].top - ls[k - 1].top < pstep * 0.86;
    const small = new Set<number>();
    for (let k = from; k < ls.length; ) {
      let e = k;
      while (e + 1 < ls.length && close(e + 1) && e + 1 >= from) e++;
      const run = ls.slice(k, e + 1);
      if (run.length >= 3 || (run.length === 2 && run.every((l) => l.h < step * 0.8))) for (let q = k; q <= e; q++) if (q >= from) small.add(q);
      k = e + 1;
    }
    ls = ls.map((l, k) => (small.has(k) ? { ...l, small: true } : l));
  }
  return ls;
}

const SCANS: Record<string, ScanSpec> = {
  /**
   * underhill: Evelyn Underhill, Mysticism: A Study in the Nature and Development of Man's Spiritual Consciousness, twelfth
   * edition, revised (Methuen, 1930). Base: archive.org in.ernet.dli.2015.24525 (title page "Twelfth Edition Revised");
   * witnesses: three later printings from the same setting (same line breaks) and, at half weight, the 1912 third
   * edition (older text, never allowed to outvote 1930 alone). Every word doubt of the vote was read on the page images;
   * the book was swept for misreads all the OCRs share (quotation marks, accents, Latin, German, Greek, italics, note
   * marks run into the text), the verse quotations (set in small type, as the footnotes are) were set as lines from the
   * images, and the printing's own misprints are kept. Then the whole book was read against the page images by six
   * readers (every page, every quotation mark, paragraph break, verse line and word), and a fresh 60-paragraph sample
   * was checked by two readers who had done none of the reading. UNDERHILL_READ holds every reading taken from the images.
   * Part One and Part Two keep their chapters; the Conclusion is a book of its own. Each chapter's first verse is
   * Underhill's synopsis. Prefaces, the Part Two title page and epigraph, footnotes, rows of dots between paragraphs,
   * the Appendix (a historical sketch of European mysticism), bibliography and index are left out.
   */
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
    poem: (l) => !!(l as DLine & { small?: boolean }).small,
    books: [
      { id: "part-1", from: 0, count: 7 },
      { id: "part-2", from: 7, count: 10 },
      { id: "conclusion", from: 17, count: 1 },
    ],
    read: UNDERHILL_READ,
    title: (head, lines) => (/CONCLUSION/.test(head) ? "Conclusion" : titleCase(lines.join(" ").replace(/[.?!]$/, "")).replace(/\bPart I[l1]\b/, "Part II")),
  },
  /**
   * otto: Rudolf Otto, The Idea of the Holy, tr. John W. Harvey, third impression, revised with additions (Oxford, 1925).
   * Base: archive.org ideaofholy0000rudo_t8y9 (1925); witnesses: ideaofholy0000rudo_c9v1 (the 1923 first impression) and
   * ideaofholyinquir0000otto_k1y1 (the 1929 revised text in a later printing), both of the same stereotype setting.
   * After the vote and whole-book sweeps for the errors scanning leaves (stops read as commas, capitals at page joins,
   * stray quotes, footnotes run into the text, words dropped or put in), every verse was read against the page images
   * and then checked by independent 60-verse samples (OTTO_READ holds every reading taken from them). The Greek,
   * Sanskrit and German are set from the page images. The print's own spellings and slips are kept (Išvara, qādosh
   * beside qādôsh, a missing stop or comma). Footnotes, the translator's preface and notes, the index and Appendix XII
   * (a table of contents of Otto's German essays) are left out.
   */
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
    dropVerses: ["'Omnium hominum mentibus", "ee% x", "? Op. cit., p. 53", "u This is the point of view", "i. e. they are merely 'numinous", "Luther's amplification of the First Commandment", "Works, ed. Denifle, p. 49", "It waketh the power of feelings obscure"],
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
  const READY = new Set<string>(["otto"]);
  for (const [name, fn] of Object.entries(ALL)) if (want.length ? want.includes(name) : !(name in SCANS) || READY.has(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

