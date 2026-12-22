/**
 * Thomas Aquinas, Summa Theologiae, in the English Dominican Fathers' translation (2nd revised edition, 1920-22, as
 * printed by Benziger Brothers in the "First Complete American Edition"), from Project Gutenberg (CCEL text, corrected by
 * David McClamrock). Batch A of docs/texts-to-add.md (A8), downloads approved by Skylar.
 *
 *   data/raw/summa/17611-0.txt   Part I (Prima Pars), QQ. 1-119
 *   data/raw/summa/17897.txt     First Part of the Second Part (I-II), QQ. 1-114
 *   data/raw/summa/18755-8.txt   Second Part of the Second Part (II-II), QQ. 1-189
 *   data/raw/summa/19950.txt     Third Part (III), QQ. 1-90 (the Supplement is not in these files)
 *
 * The downloads are git-ignored and only read as text here; this script does not download.
 *
 *   npx tsx scripts/import-summa.ts
 *
 * → data/texts/summa/dominican/<summa-1|summa-1-2|summa-2-2|summa-3>/<question>.json
 *
 * Chapter = Question; its title is the question's title (the file prints it in capitals; we title-case it) and its note
 * is the question's prologue ("…there are N points of inquiry: (1)…"). Verse = Article: the article's title
 * ("Whether …?") and then its paragraphs (objections, "On the contrary", "I answer that", the replies), one line each.
 * Left out: the Gutenberg header and licence, the transcriber's and translators' front matter, the tables of contents,
 * each part's prologue, the treatise headings ("TREATISE ON THE LAST END (QQ. 1-5)"), the bracketed article references
 * ("[I, Q. 1, Art. 1]"), the footnotes the e-text gives in brackets ("[*Cf. Q. 183, A. 2]") and the underscores marking
 * italics. The transcriber's few corrections from the Latin, in brackets ("[not]"), are kept.
 * scripts/check-summa.ts compares a sample of articles with the raw text.
 */
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { ROOT, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "summa");
export const PARTS = [
  { book: "summa-1", file: "17611-0.txt", ref: "I", questions: 119 },
  { book: "summa-1-2", file: "17897.txt", ref: "I-II", questions: 114 },
  { book: "summa-2-2", file: "18755-8.txt", ref: "II-II", questions: 189 },
  { book: "summa-3", file: "19950.txt", ref: "III", questions: 90 },
];

const ORD = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH", "TENTH", "ELEVENTH", "TWELFTH", "THIRTEENTH", "FOURTEENTH", "FIFTEENTH", "SIXTEENTH", "SEVENTEENTH", "EIGHTEENTH", "NINETEENTH", "TWENTIETH"];
const NUM = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN", "TWENTY"];
const countWord = (w: string | undefined) => (w === undefined ? 0 : /^\d+$/.test(w) ? Number(w) : NUM.indexOf(w.toUpperCase()) + 1);

/** "(In Ten Articles)", "(in One Article)" or "(FOUR ARTICLES)" at the end of a heading. */
const ARTS = /\((?:(?:in\s+)?([A-Za-z]+|\d+)\s+articles?|Question \d+)\)\.?\s*$/i;
const ART_HEAD = /^>?\s*(?:([A-Z]+) )?ARTICLE\b/;

const SMALL = new Set(["a", "an", "the", "and", "or", "nor", "but", "of", "in", "on", "to", "by", "for", "with", "from", "as", "at", "into", "upon", "whether", "is", "be"]);
export function titleCase(s: string) {
  return s
    .toLowerCase()
    .split(/(\s+)/)
    .map((w, i) => {
      if (/^\s+$/.test(w)) return w;
      if (/^(i|ii|iii|iv|v|vi|vii|viii|ix|x)[,.:;]?$/.test(w) && i > 0) return w.toUpperCase();
      if (i > 0 && SMALL.has(w.replace(/[^a-z]/g, ""))) return w;
      return w.replace(/^([("'‘“-]*)([a-z])/, (_, a: string, b: string) => a + b.toUpperCase()).replace(/-([a-z])/g, (_, b: string) => "-" + b.toUpperCase());
    })
    .join("")
    .replace(/\bGod's\b/gi, "God's");
}

/** One paragraph of running text: unwrap, drop footnotes in brackets, article refs and italics marks. */
export function clean(p: string) {
  let s = p.replace(/\s+/g, " ");
  // Footnotes, given in brackets with an asterisk; they may nest a bracketed word.
  for (let i = 0; i < 3; i++) s = s.replace(/\s?\[\*(?:[^[\]]|\[[^[\]]*\])*\]/g, "");
  s = s.replace(/(^|[^\w])_(?=\S)/g, "$1").replace(/(?<=\S)_(?=[^\w]|$)/g, "");
  return s.replace(/\s+([,.;:])/g, "$1").trim();
}

const FIXES: [string, string][] = [
  ["[*Aristotle, _Metaph._ iii. 5, and", "[*Aristotle, _Metaph._ iii. 5], and"],
  ["without judging, without\ndissimulation',\"", "without judging, without\ndissimulation']\""],
  ["[*Hom. ii in Rom.\nxvi, 3, we are", "[*Hom. ii in Rom.\nxvi, 3], we are"],
  ["cf. Ecclus. 15:5,\" under", "cf. Ecclus. 15:5]\" under"],
  ["begetting power in the Father.\\\n", "begetting power in the Father.\n"], // a stray "\" at the end of I, Q. 41, Art. 6
];

type Q = { n: number; title: string; note: string[]; arts: { n: number; title: string; paras: string[] }[]; declared: number };

export async function parsePart(file: string): Promise<Q[]> {
  // II-II is the one file in ISO-8859-1 (its single non-ASCII byte is the "½" of Q. 61, Art. 2); the rest read as UTF-8.
  let txt = (await readFile(path.join(RAW, file), file === "18755-8.txt" ? "latin1" : "utf8")).replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const a = txt.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/);
  const b = txt.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/);
  txt = txt.slice(a >= 0 ? txt.indexOf("\n", a) + 1 : 0, b >= 0 ? b : undefined);
  txt = txt.replace(/(^|[ \t])_{5,}[ \t]*$/gm, "$1");
  // Four footnotes in the e-text lack their closing bracket; close them where the note ends.
  for (const [from, to] of FIXES) if (txt.includes(from)) txt = txt.replace(from, to);
  txt = txt.replace("_ethos_is", "_ethos_ is");
  // Footnotes ("[*…]", sometimes several paragraphs long, sometimes holding a bracketed word) and the end line.
  let out = "";
  for (let i = 0; i < txt.length; ) {
    const at = txt.indexOf("[*", i);
    if (at < 0) {
      out += txt.slice(i);
      break;
    }
    let depth = 0;
    let j = at;
    for (; j < txt.length; j++) {
      if (txt[j] === "[") depth++;
      else if (txt[j] === "]" && --depth === 0) break;
    }
    if (depth || j - at > 1500) throw new Error(`${file}: unclosed footnote at ${JSON.stringify(txt.slice(at, at + 80))}`);
    out += txt.slice(i, at).replace(/[ \t]+$/, "");
    i = j + 1;
    // A footnote on a line of its own (under a question's title) goes with its line.
    const rest = /^\.?[ \t]*\n/.exec(txt.slice(i, i + 4));
    if (out.endsWith("\n") && rest) i += rest[0].length;
  }
  const paras = out
    .replace(/^[ \t]*\.[ \t]*$/gm, "") // the full stop after a footnote that was a line of its own
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    // Editors' notes ("(The reply to the third objection is wanting in the original manuscripts…--Ed.)") and the end line.
    .filter((p) => p && !/^\([\s\S]*--Ed\.\)$/.test(p) && !/^End of (the )?Project Gutenberg/i.test(p));

  const qs: Q[] = [];
  let pendingN: number | undefined;
  let q: Q | undefined;
  let art: Q["arts"][number] | undefined;
  let started = false;
  for (let i = 0; i < paras.length; i++) {
    const p = paras[i];
    // Footnotes in brackets inside a heading ("OF ENJOYMENT [*Or, Fruition], WHICH…") must not hide it.
    const lines = p
      .replace(/\s?\[\*[^\]]*\]\.?/g, "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    const qm = /^QUESTION (\d+)$/.exec(lines[0]);
    if (qm && lines.length === 1) {
      // "QUESTION 23" printed in place of "FIRST ARTICLE" (I-II, Q. 23, Art. 1): followed by "Whether…".
      if (q && /^Whether\b/.test(paras[i + 1] ?? "") && q.n === Number(qm[1]) && !q.arts.length) {
        art = { n: 1, title: "", paras: [] };
        q.arts.push(art);
        continue;
      }
      pendingN = Number(qm[1]);
      started = true;
      continue;
    }
    if (/^TREATISE ON\b/.test(lines[0]) || /^\(QQ\. [\d-]+\)$/.test(lines[0])) {
      started = true;
      continue;
    }
    const last = lines[lines.length - 1];
    const am = ARTS.exec(last);
    const caps = lines.every((l, k) => (k === lines.length - 1 && am ? true : !/[a-z]/.test(l)));
    // A question heading: capitals ending "(In N Articles)", or capitals right after "QUESTION n" (II-II, QQ. 128, 143
    // print no article count).
    if (caps && (am || pendingN !== undefined) && !ART_HEAD.test(lines[0])) {
      started = true;
      const titleLines = (am ? lines.slice(0, -1) : lines).filter((l) => !/^QUESTION \d+$/.test(l));
      const inline = am ? last.replace(ARTS, "").trim() : "";
      if (inline) titleLines.push(inline);
      const title = titleCase(titleLines.join(" ").replace(/\*/g, ""));
      q = { n: pendingN ?? (qs.at(-1)?.n ?? 0) + 1, title, note: [], arts: [], declared: countWord(am?.[1]) };
      pendingN = undefined;
      art = undefined;
      qs.push(q);
      continue;
    }
    if (!started || !q) continue;
    const hm = ART_HEAD.exec(lines[0]);
    if (hm && /ARTICLE\s*(\[|$)/.test(lines[0])) {
      // "ARTICLE [II-II, Q. 128, Art.]": the one article of its question.
      let n = hm[1] ? ORD.indexOf(hm[1]) + 1 : 1;
      if (n < 1) throw new Error(`${file}: unknown ordinal ${lines[0]}`);
      const prev = q.arts.at(-1)?.n ?? 0;
      if (n <= prev) {
        // II-II, Q. 19: the e-text prints "SIXTH" twice and then "SEVENTH" for the 7th and 8th articles.
        console.log(`  ~ ${file} Q. ${q.n}: "${lines[0]}" after article ${prev}, numbered ${prev + 1}`);
        n = prev + 1;
      }
      art = { n, title: lines.slice(1).join(" "), paras: [] };
      q.arts.push(art);
      continue;
    }
    const objection = /^(Objection|Obj\.) 1:/.test(p);
    if (!art && objection) {
      // A question of one article prints no article heading (I, QQ. 71-72).
      art = { n: 1, title: "", paras: [] };
      q.arts.push(art);
    }
    if (!art) {
      q.note.push(p);
      continue;
    }
    if (!art.title && !art.paras.length && !objection) art.title = p;
    else art.paras.push(p);
  }
  return qs;
}

async function main() {
  // Only this script's four books: the Supplement (summa-supp, same version) comes from another importer.
  for (const part of PARTS) await rm(path.join(ROOT, "data", "texts", "summa", "dominican", part.book), { recursive: true, force: true });
  for (const part of PARTS) {
    const qs = await parsePart(part.file);
    const problems: string[] = [];
    qs.forEach((q, i) => {
      if (q.n !== i + 1) problems.push(`question ${i + 1} numbered ${q.n}`);
      const nums = q.arts.map((a) => a.n).join(",");
      const want = Array.from({ length: q.arts.length }, (_, k) => k + 1).join(",");
      if (nums !== want) problems.push(`Q. ${q.n}: articles ${nums}`);
      if (q.declared && q.arts.length !== q.declared) problems.push(`Q. ${q.n}: ${q.arts.length} articles, heading says ${q.declared}`);
      for (const a of q.arts) if (!/^Whether\b/i.test(a.title) && !a.title.endsWith("?")) problems.push(`Q. ${q.n} a. ${a.n}: title "${a.title.slice(0, 60)}"`);
    });
    if (qs.length !== part.questions) problems.push(`${qs.length} questions, expected ${part.questions}`);
    let articles = 0;
    for (const q of qs) {
      // I, Q. 66, Art. 1 prints no title: take it from the question's list of points ("(1) Whether …?").
      const point = (n: number) => new RegExp(`\\(${n}\\) ([^\\n]+(?:\\n(?!\\(\\d)[^\\n]+)*)`).exec(q.note.join("\n"))?.[1];
      const verses: Verse[] = q.arts.map((a) => ({ v: String(a.n), t: [clean(a.title || (q.arts.length > 1 ? point(a.n) ?? "" : "")), ...a.paras.map(clean)].filter(Boolean).join("\n") }));
      articles += verses.length;
      const note = q.note.map((p) => clean(p.replace(/\n(?=\(\d+\))/g, "\n"))).join(" ");
      await writeChapter("summa", "dominican", part.book, q.n, verses, note || undefined, q.title);
    }
    console.log(`${part.book}: ${qs.length} questions, ${articles} articles`);
    for (const p of problems) console.log(`  ! ${p}`);
  }
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
