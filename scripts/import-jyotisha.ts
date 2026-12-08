/**
 * Jyotisha: Vedic astrology and astronomy classics (Skylar's OK in chat, Dec 7 2026; the list compiled by the Astro
 * Claude session, Astrology and Tarot/research/verses-across-books.md section A, every identifier re-checked here
 * against archive.org's metadata). All read from the Internet Archive's OCR text (`_djvu.txt`), downloaded once into
 * data/raw/vedic-astro/<item>/ (git-ignored); this script only reads them. All were published before 1931 (public
 * domain in the US).
 *
 *   bj   Brihat Jataka, tr. N. Chidambaram Iyer (Madras: Foster Press, 1885), the first edition: b2488442x (Wellcome
 *        Library copy) as the text, checked word by word against the two OCRs of the Google scan of another copy
 *        (brihatjatakavar00iyergoog, wg1079). The revised 1905 second edition (brihatjataka00varaiala) is not used.
 *   bs   Brihat Samhita, tr. N. Chidambaram Iyer (Madura: South Indian Press, 1884): b29353130, checked against
 *        dli.csl.4675 and bihatsahitvarah00iyergoog (other scans of the same printing).
 *   ss   Surya Siddhanta, tr. Ebenezer Burgess with W. D. Whitney (Journal of the American Oriental Society 6, 1860):
 *        JSTOR's scan of the journal (jstor-592174), checked against the separately issued copy
 *        (in.ernet.dli.2015.96668).
 *   ps   Panchasiddhantika, tr. G. Thibaut and Sudhakara Dvivedi (Benares, 1889), the English translation only:
 *        dli.csl.6388, checked against wg1078 (another OCR of the same book).
 *
 * How (all four): the running heads, page numbers and the printer's marks go; a stanza is a paragraph that starts with
 * the next stanza number (the printed numbers are kept; chapter = adhyaya, verse = stanza / shloka); the translator's
 * notes (after "NOTES." in Iyer, the unnumbered paragraphs after a verse in Burgess and Thibaut) and the footnote
 * letters "(a)", "(b)" in the text are left out; line-end hyphens are joined unless the word is a compound. Then each
 * verse is lined up word by word with the second (and third) OCR of the same printing, and where the main OCR's word
 * is no word at all (not English, and not one of the book's own Sanskrit words) and the other reads a real one, the
 * other's reading is taken (counted in the log). What is left over was proofread against the page images (FIXES).
 *
 *   npx tsx scripts/import-jyotisha.ts [bj|bs|ss|ps] [--dump]   (--dump: data/raw/vedic-astro/debug/<work>.txt)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import * as BJ from "./jyotisha/bj";
import * as BS from "./jyotisha/bs";
import * as PS from "./jyotisha/ps";
import * as SS from "./jyotisha/ss";
import { resetVersion, ROOT, roman, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "vedic-astro");
const ocr = async (id: string) => (await readFile(path.join(RAW, id, `${id}_djvu.txt`), "utf8")).replace(/\r\n?/g, "\n").replace(/¬\n/g, "-\n");

let vocab: Set<string> | undefined;
async function loadVocab() {
  vocab ??= new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  return vocab;
}

// ─────────────────────────────────────────── shared ───────────────────────────────────────────

type Block = { lines: string[]; at: number };

/**
 * Blank-line separated blocks, with their first line's number in the file (1-based). A line that starts with a stanza
 * number (or one of `breaks`) also starts a block: the OCR sometimes runs a heading or a note into the next stanza.
 */
function toBlocks(text: string, junk: (l: string) => boolean, breaks: string[] = []): Block[] {
  const out: Block[] = [];
  let cur: string[] = [];
  let at = 0;
  text.split("\n").forEach((raw, i) => {
    const l = raw.replace(/\s+/g, " ").trim();
    if (!l || junk(l)) {
      if (cur.length) out.push({ lines: cur, at });
      cur = [];
      return;
    }
    if (cur.length && (breaks.some((p) => l.startsWith(p)) || leadNumber(l) !== null)) {
      out.push({ lines: cur, at });
      cur = [];
    }
    if (!cur.length) at = i + 1;
    cur.push(l);
  });
  if (cur.length) out.push({ lines: cur, at });
  return out;
}

/**
 * A block's leading stanza number as the OCR read it: "4.", "4*.", "9-", "1 1.", "10 When" (sure: digits), or an
 * OCR-garbled one that can only be taken where the expected number goes: "G." (6), "JO," (10), "ID." (19), "‘-9.",
 * "S3." (33), "18." for 13. `fits(n)` says whether it may stand for stanza n.
 */
/** Off for a clean OCR (Burgess): a clean number that is one digit off is then a different number, not a misread. */
let fuzzyDigits = true;
export function leadNumber(s: string): { fits: (n: number, jump: number) => boolean; read: number | null; rest: string } | null {
  const m = /^(?:_\s?)?[‘'"•.*\][]{0,2}((?:\d\s)?[0-9A-Za-z?\][]{1,3})\s?[*'’]?\s?(?:[.,:*;-]+\s*|\s(?=[A-Z(]))(?=[A-Z(]|\d{1,3}\s?(?:[.,]|&))/.exec(s);
  if (!m) return null;
  const tok = m[1].replace(/\s/g, "");
  // digits, or letters the OCR reads for digits (G 6, S 8, I J l i 1, O o 0, Z 2, D 9, H 11, fi 6)
  if (!/^[0-9GSIJlOoiZDHf?\][]+$/.test(tok) && tok !== "ife") return null;
  const read = /^\d+$/.test(tok) && !tok.startsWith("0") ? Number(tok) : null;
  const sep = /[.,:*;-]/.test(m[0].slice(m[0].indexOf(m[1]) + m[1].length));
  return {
    read,
    rest: s.slice(m[0].length),
    fits: (n, jump) => {
      if (read !== null && read >= n && read <= n + jump) return true; // a clean number (a little ahead: one is missing)
      if (!sep) return false;
      const want = String(n);
      // "18" for 13: one digit misread, as the OCR confuses them (3/8, 5/6, 6/8, 0/6, 1/7, 0/9, 0/8, 3/5, 2/7)
      if (read !== null) {
        if (!fuzzyDigits) return false;
        const diff = [...tok].map((c, i) => [c, want[i]]).filter(([c, w]) => c !== w);
        return tok.length === want.length && diff.length === 1 && read !== n + 1 && read !== n + 2 && ["38", "56", "68", "06", "17", "09", "08", "35", "27"].some((p) => p.includes(diff[0][0]) && p.includes(diff[0][1]));
      }
      // letters for digits: each must be one the OCR reads for that digit ("?" and brackets stand for anything)
      const LOOK: Record<string, string> = { "0": "069", G: "6", f: "6", S: "853", I: "1", J: "1", l: "1", i: "1", "]": "1", "[": "1", O: "0", o: "03", Z: "2", D: "09", "?": "0123456789" };
      const t = tok.replace(/^fi$|^ife$/, "6").replace(/H/g, "ll");
      return t.length === want.length && [...t].every((c, i) => c === want[i] || (LOOK[c] ?? "").includes(want[i]));
    },
  };
}

/** Join a paragraph's lines, resolving line-break hyphens ("fol-" + "lows" → "follows"; "self-" + "control" stays). */
function joinLines(ls: string[], v: Set<string>, lex: Set<string>) {
  let out = "";
  for (const l of ls) {
    const m = /([A-Za-z]+)-$/.exec(out);
    const n = /^([A-Za-z]+)/.exec(l);
    if (m && n) {
      const joined = (m[1] + n[1]).toLowerCase();
      const known = (w: string) => v.has(w.toLowerCase()) || lex.has(w.toLowerCase());
      const keep = /^[A-Z]/.test(n[1]) && !known(joined) ? true : !known(joined) && known(m[1]) && known(n[1]);
      out = keep ? out + l : out.slice(0, -1) + l;
    } else out = out ? `${out} ${l}` : l;
  }
  return out;
}

const tidy = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s*—\s*/g, "—")
    .replace(/\s*--\s*/g, "—")
    .trim();

/** Footnote letters in the text: "(a)", "( a )", "(&)" (b), "(#)", "(c)" … */
const NOTE_MARK = /\s?\(\s?(?:[a-h]|&|#|«|\$|ft|n)\s?\)(?=[\s,.;:)]|$)/g;
/**
 * Iyer's footnote letters, as the OCR reads them: "(a)" but also "(6)", "(5)", "(fr)", "(cZ)", "(Z>)", "(/j)" for (b), (d) ….
 * A mark follows a word (or a closing bracket, or a full stop with no space); a list number like "or (5) if" or
 * ", (6) Kshata" follows "or", "and" or punctuation and stays.
 */
const MARK = /(\S+?)(\s?)\(\s?(?:[a-hA-Z0-9&#«$*^/<>?ба]|fr|cZ|Z>|\/j|\/v|gr|Ji|b'|\[b|<k|<\?|<7|1>|\/\/|\/\.|ft|fa)\s?\.?\)/g;
/**
 * Where the OCR ran a "Notes." heading into the stanza ("' u Notes.", "Xotes.", "botes.", "Notes.—") or lost it and a
 * note starts "(a). The word …", the stanza ends there.
 */
function cutNotes(t: string) {
  const m = t.search(/\s(?:'\s?u\s)?[NXb]otes\s?[.—\-:]|\.\s\((?:[a-hrаб]|\/)(?:\.\)|\)[.\-])\s[A-Z]|\s(?:\(b\s?\/\s)?Noto3\./);
  return m > 0 ? t.slice(0, m + (/^[.,;]/.test(t.slice(m)) ? 1 : 0)).replace(/,\.$/, ".") : t;
}
function dropMarks(t: string) {
  return t.replace(MARK, (all, before: string, sp: string) =>
    /^(?:or|and|if|of)$/i.test(before) || /[,;:—(]$/.test(before) || (sp && /\.$/.test(before)) ? all : before,
  );
}

// ─────────────────────────────────────────── cross-check against other OCRs ───────────────────────────────────────────

const letters = (w: string) => w.replace(/[^A-Za-z]/g, "").toLowerCase();

/** The other OCR as one token stream, with an index of each 3-letter-run key for finding a verse's place. */
function stream(text: string) {
  const toks = text.replace(/-\s*\n\s*/g, "").split(/\s+/).filter(Boolean);
  const keys = toks.map(letters);
  const index = new Map<string, number[]>();
  for (let i = 0; i + 2 < keys.length; i++) {
    const k = `${keys[i]} ${keys[i + 1]} ${keys[i + 2]}`;
    (index.get(k) ?? index.set(k, []).get(k)!).push(i);
  }
  return { toks, keys, index };
}
type Stream = ReturnType<typeof stream>;

/** Longest-common-subsequence alignment of two key lists → pairs [i in a, j in b]. */
function lcsPairs(a: string[], b: string[]) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] && a[i] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (a[i] === b[j] && a[i]) out.push([i++, j++]);
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/** Where a verse's words sit in another OCR: the start most of its word triples point at. */
/**
 * Whether another OCR of the printing confirms a stanza start: its first words found there, right after a token that
 * reads as the stanza's number. Returns the token(s) seen before the words, for the review list.
 */
function confirmStart(firstWords: string[], n: number, others: Stream[]) {
  const keys = firstWords.map(letters).filter(Boolean).slice(0, 6);
  const seen: string[] = [];
  for (const s of others) {
    const at = new Set<number>();
    for (let k = 0; k + 3 <= keys.length; k++) for (const p of s.index.get(keys.slice(k, k + 3).join(" ")) ?? []) at.add(p - k);
    for (const p of at) {
      if (p < 1 || s.keys.slice(p, p + keys.length).filter((x, i) => x === keys[i]).length < keys.length / 2) continue;
      const before = s.toks.slice(Math.max(0, p - 2), p).join(" ");
      seen.push(before);
      const ln = leadNumber(`${s.toks[p - 1] ?? ""} X`) ?? leadNumber(`${before} X`);
      if (ln && (ln.read === n || ln.fits(n, 0))) return { ok: true, seen };
      if (new RegExp(`(^|\\D)${n}\\s?[.,&]`).test(before)) return { ok: true, seen };
    }
  }
  return { ok: false, seen };
}

function locate(keys: string[], s: Stream) {
  const votes = new Map<number, number>();
  for (let i = 0; i + 2 < keys.length; i++) for (const p of s.index.get(`${keys[i]} ${keys[i + 1]} ${keys[i + 2]}`) ?? []) {
    const start = Math.round((p - i) / 4) * 4;
    votes.set(start, (votes.get(start) ?? 0) + 1);
  }
  let best = -1;
  let bv = 0;
  for (const [k, c] of votes) if (c > bv) [best, bv] = [k, c];
  return bv >= 2 ? Math.max(0, best - 10) : -1;
}

type Fix = { at: string; from: string; to: string };
/**
 * Mend a verse's misread words from other OCRs of the same printing: a word that is no word (not in `known`) whose
 * counterpart, between two agreeing neighbours, is a known word with the same punctuation around it.
 */
function mend(t: string, others: Stream[], known: (w: string) => boolean, label: string, log: Fix[]) {
  const toks = t.split(" ");
  const keys = toks.map(letters);
  for (const s of others) {
    const start = locate(keys, s);
    if (start < 0) continue;
    const win = s.keys.slice(start, start + keys.length + 30);
    const pairs = lcsPairs(keys, win);
    for (let k = 0; k + 1 < pairs.length; k++) {
      const [i0, j0] = pairs[k];
      const [i1, j1] = pairs[k + 1];
      // exactly one word between two agreeing words on both sides
      if (i1 - i0 !== 2 || j1 - j0 !== 2) continue;
      const i = i0 + 1;
      const mine = toks[i];
      const theirs = s.toks[start + j0 + 1];
      const w = letters(mine);
      const tw = letters(theirs);
      if (!tw || w === tw || known(w) || !known(tw) || /\d/.test(mine + theirs)) continue;
      // keep my punctuation around the word, take their letters (their case pattern)
      const core = /^([^A-Za-z]*)(.*?)([^A-Za-z]*)$/.exec(mine)!;
      const tc = /^([^A-Za-z]*)(.*?)([^A-Za-z]*)$/.exec(theirs)!;
      const fixed = core[1] + tc[2] + core[3];
      log.push({ at: label, from: mine, to: fixed });
      toks[i] = fixed;
      keys[i] = tw;
    }
  }
  return toks.join(" ");
}

/**
 * The book's own words (Sanskrit terms the dictionary lacks): anything the OCRs print at least four times, except a
 * word one letter away from a word they print three times as often ("benefio" beside "benefic", "Meroury" beside
 * "Mercury": the same misread repeated, not a word).
 */
function bookWords(freq: Map<string, number>) {
  const out = new Set<string>();
  for (const [w, c] of freq) {
    if (c < 4) continue;
    let misread = false;
    for (let i = 0; i < w.length && !misread; i++)
      for (const ch of "abcdefghijklmnopqrstuvwxyz") {
        if (ch === w[i]) continue;
        if ((freq.get(w.slice(0, i) + ch + w.slice(i + 1)) ?? 0) >= 3 * c) {
          misread = true;
          break;
        }
      }
    if (!misread) out.add(w);
  }
  return out;
}

/** Whole words the OCR of these 1880s Madras/Benares printings gets wrong into other real-looking words. */
const WORD_FIX: Record<string, string> = {
  tho: "the", Tho: "The", aud: "and", bo: "be", iu: "in", ou: "on", tbe: "the", tlie: "the", Tlie: "The", tlio: "the", aiul: "and", arid: "and",
  liis: "his", liim: "him", wliich: "which", sucli: "such", witli: "with", wliile: "while", tliat: "that", tliis: "this", tlius: "thus",
  ol: "of", ot: "of", aro: "are", bv: "by", hy: "by", hv: "by", wbicli: "which", wliere: "where", wlien: "when", tlie3: "the", Avill: "will", avill: "will",
};
/** Letter confusions, tried one at a time on a word no dictionary knows ("tli" → "th", "rn" → "m" …). */
const CONFUSIONS: [RegExp, string][] = [
  [/tli/g, "th"], [/li/g, "h"], [/rn/g, "m"], [/ii/g, "u"], [/u/g, "n"], [/n/g, "u"], [/cl/g, "d"], [/c/g, "e"], [/e/g, "c"], [/b/g, "h"],
  [/0/g, "o"], [/1/g, "l"],
];
/**
 * Clean up what the cross-OCR mend could not: known misreads (WORD_FIX), then single letter confusions that turn an
 * unknown word into a known one, and ordinals ("Gth" → "6th", "lOth" → "10th", "llth" → "11th").
 */
function autoFix(t: string, known: (w: string) => boolean, label: string, log: Fix[]) {
  return t
    .split(" ")
    .map((tok) => {
      const m = /^([^A-Za-z0-9]*)([A-Za-z0-9’']+?)([^A-Za-z0-9]*)$/.exec(tok);
      if (!m) return tok;
      const [, pre, w, post] = m;
      let to: string | null = null;
      if (WORD_FIX[w]) to = WORD_FIX[w];
      else if (/^(?=.*[0-9G])[0-9lIOG]{1,2}(?:st|nd|rd|th|tli|tb)$/.test(w) && !/^\d+(?:st|nd|rd|th)$/.test(w)) {
        const num = w.replace(/(?:tli|tb)$/, "th").replace(/[lI]/g, "1").replace(/O/g, "0").replace(/G/g, "6");
        if (/^[1-9]\d*(?:st|nd|rd|th)$/.test(num)) to = num;
      } else if (/^[A-Za-z]{4,}$/.test(w) && !known(w.toLowerCase())) {
        for (const [re, sub] of CONFUSIONS) {
          const hits = [...w.matchAll(new RegExp(re.source, "g"))];
          for (const h of hits) {
            const cand = w.slice(0, h.index) + sub + w.slice(h.index! + h[0].length);
            if (known(cand.toLowerCase())) {
              to = cand;
              break;
            }
          }
          if (to) break;
        }
      }
      if (!to || to === w) return tok;
      log.push({ at: label, from: w, to });
      return pre + to + post;
    })
    .join(" ");
}

// ─────────────────────────────────────────── the stanza parser ───────────────────────────────────────────

type Parsed = { ch: number; title?: string; verses: { n: number; lines: string[]; at: number; to?: number }[] };
type ParseOpts = {
  /** A block that opens a chapter → its number (or 0 for "the next one"). */
  chapter: (b: Block, next: number, inTitle: boolean) => number | null;
  /** Blocks after the heading that are the chapter's title (until the first stanza or note). */
  titleBlocks?: number;
  /** A numbered block that really is a verse (not a list in the notes): e.g. by its type size, seen in the line lengths. */
  verseLike?: (b: Block, rest: string) => boolean;
  /** A new chapter where the stanza numbers start again at 1 (headings the OCR lost). */
  restart?: boolean | ((b: Block) => boolean);
  /** An unnumbered block that may carry on the verse (Burgess: set in the large type). */
  continues?: (b: Block) => boolean;
  /** How far a clean number may run ahead after a note (0: a list in the notes is not a verse). */
  notesJump?: number;
  /** Burgess's "N. . . ." resumes verse N after a note. */
  resume?: boolean;
  /** A short line that belongs at the head of the next verse (a speaker: "The blessed Sun spoke :"). */
  lead?: RegExp;
  /** A block that opens notes ("NOTES."). */
  notesHead?: (b: Block) => boolean;
  /** Unnumbered blocks after a stanza: "notes" (Burgess, Thibaut) or "text" (Iyer: only after NOTES. are notes). */
  unnumbered: "notes" | "text";
  /** "ch:n" → the start of the line that really begins stanza n there (where the OCR misread the number or a note's list looks like one). */
  starts?: Record<string, string>;
  /** "ch:n" stanzas the printed book does not have (its numbering skips them). */
  skips?: Set<string>;
  /** Chapters in unnumbered prose paragraphs (verse = paragraph). */
  prose?: Set<number>;
  /** How far a stanza number may run ahead of the expected one (a misread number in between). */
  jump?: number;
  /** Block prefixes that are never a stanza start (lists in the notes that carry the next number). */
  never?: string[];
  /** Chapters where only `starts` open stanzas (numbered lists inside the stanzas). */
  manual?: Set<number>;
  /** Each chapter's last stanza number, as printed: nothing after it opens a stanza (the notes' numbered lists). */
  counts?: Record<number, number>;
};

export const gaps: string[] = [];
/** Chapters found by their stanza numbers starting again (no heading in the OCR). */
export const restarts: string[] = [];
const RESUME = /^\W{0,2}(\d{1,3})\s?\.\s?(?:\.\s?){2,4}/;
const RANGE = /^\W{0,2}(\d{1,3})\s?([—–_\-]|&|and)\s?(\d{1,3})\s?[.,]\s*/;
function parse(blocks: Block[], o: ParseOpts): Parsed[] {
  const out: Parsed[] = [];
  let cur: Parsed | undefined;
  let mode: "title" | "verse" | "notes" = "notes";
  let titleLeft = 0;
  let pending = "";
  for (const b of blocks) {
    const head = o.chapter(b, out.length ? out[out.length - 1].ch + 1 : 1, mode === "title");
    if (head !== null) {
      // a negative number: the chapter starts with this block, which is its first verse (no heading printed)
      cur = { ch: Math.abs(head) || (out.length ? out[out.length - 1].ch + 1 : 1), verses: [] };
      out.push(cur);
      mode = "title";
      titleLeft = o.titleBlocks ?? 0;
      if (head >= 0) continue;
    }
    if (!cur) continue;
    // Iyer: where the OCR lost a chapter's heading, its stanza numbers start again at "1."
    if ((o.restart === true || (typeof o.restart === "function" && o.restart(b))) && cur.verses.length >= 3 && /^\W{0,2}1\s?[.,]\s+[A-Z]/.test(b.lines[0]) && !/\s2\s?[.,]\s/.test(b.lines[0])) {
      cur = { ch: cur.ch + 1, verses: [] };
      out.push(cur);
      restarts.push(`${cur.ch} (line ${b.at})`);
      mode = "title";
    }
    let expect = (cur.verses.length ? (cur.verses[cur.verses.length - 1].to ?? cur.verses[cur.verses.length - 1].n) : 0) + 1;
    while (o.skips?.has(`${cur.ch}:${expect}`)) expect++;
    const full = o.counts?.[cur.ch] !== undefined && expect > o.counts[cur.ch];
    const first = b.lines[0];
    const forced = o.starts?.[`${cur.ch}:${expect}`];
    const ln = leadNumber(first);
    let isStart = false;
    let rest = first;
    // Thibaut: "2 — 3." / "32 _ 37." — stanzas translated (or summed up) together
    const range = RANGE.exec(first);
    // "2 & 8." is "2 & 3.": with "&" the second number is always the next stanza (the OCR misreads it often)
    const rangeTo = range ? (/[&a]/.test(range[2]) ? expect + 1 : Number(range[3])) : 0;
    if (forced === undefined && range && Number(range[1]) === expect && rangeTo > expect && rangeTo <= expect + 20) {
      cur.verses.push({ n: expect, to: rangeTo, lines: [...(pending ? [pending] : []), first.slice(range[0].length), ...b.lines.slice(1)], at: b.at });
      pending = "";
      mode = "verse";
      continue;
    }
    if (forced !== undefined) {
      // "=text": the stanza starts at a line that begins with these words (its number lost); keep the words
      const keep = forced.startsWith("=");
      const pre = keep ? forced.slice(1) : forced;
      if (first.startsWith(pre)) {
        isStart = true;
        rest = keep ? first : first.slice(pre.length).trim();
      }
    } else if (ln && !full && !o.manual?.has(cur.ch) && ln.fits(expect, mode === "notes" ? (o.notesJump ?? 0) : (o.jump ?? 2)) && !o.never?.some((p) => first.startsWith(p)) && (!o.verseLike || o.verseLike(b, ln.rest))) {
      isStart = true;
      rest = ln.rest;
      if (ln.read !== null && ln.read > expect && ln.read <= expect + (mode === "notes" ? (o.notesJump ?? 0) : (o.jump ?? 2))) {
        gaps.push(`${cur.ch}:${expect}${ln.read > expect + 1 ? `-${ln.read - 1}` : ""} (line ${b.at})`);
        expect = ln.read;
      }
    }
    if (isStart) {
      // "11, 12. 13," / "15 & 16." : several stanzas translated together
      let to: number | undefined;
      const nums = (forced ?? "").match(/\d+/g)?.map(Number) ?? [];
      if (nums.length > 1 && nums[0] === expect) to = nums[nums.length - 1];
      for (; forced === undefined; ) {
        const m = /^(?:&|and)?\s*([0-9]{1,3})\s?(?:[.,]\s*|(?=\s?&))/.exec(rest);
        if (!m || Number(m[1]) !== (to ?? expect) + 1) break;
        to = Number(m[1]);
        rest = rest.slice(m[0].length);
      }
      const amp = /^&\s*([0-9]{1,3})\s?[.,]\s*/.exec(rest);
      if (forced === undefined && amp && Number(amp[1]) === expect + 1) {
        to = expect + 1;
        rest = rest.slice(amp[0].length);
      }
      cur.verses.push({ n: expect, lines: [...(pending ? [pending] : []), rest, ...b.lines.slice(1)], at: b.at, ...(to ? { to } : {}) });
      pending = "";
      mode = "verse";
      continue;
    }
    // Burgess: "3. . . . Having fashioned …" takes up verse 3 again after his note
    const resume = o.resume ? RESUME.exec(first) : null;
    if (resume && cur.verses.length && Number(resume[1]) === expect - 1) {
      cur.verses[cur.verses.length - 1].lines.push(first.slice(resume[0].length), ...b.lines.slice(1));
      mode = "verse";
      continue;
    }
    // "The blessed Sun spoke :" — a speaker's line printed above the verse it opens
    if (o.lead?.test(b.lines.join(" "))) {
      pending = b.lines.join(" ");
      continue;
    }
    if (o.notesHead?.(b)) {
      mode = "notes";
      continue;
    }
    if (mode === "title") {
      if (titleLeft > 0) {
        cur.title = cur.title ? `${cur.title} ${b.lines.join(" ")}` : b.lines.join(" ");
        titleLeft--;
      }
      continue;
    }
    if (o.prose?.has(cur.ch)) {
      // unnumbered prose: each paragraph is a verse; a paragraph cut by a page break goes on (small letter)
      const prev = cur.verses[cur.verses.length - 1];
      // runs on: a junk-only block, a block after a paragraph with no closing stop (unless it opens with a number),
      // or one that opens lower-case (after any stray marks)
      const lead = b.lines.find((l) => /[A-Za-z0-9]/.test(l)) ?? first;
      const open = /[A-Za-z,]\s*$/.test(prev?.lines[prev.lines.length - 1] ?? "") && !/^\W*[0-9]/.test(lead);
      if (prev && (!b.lines.some((l) => /[A-Za-z0-9]/.test(l)) || open || /^[^A-Za-z0-9]*[a-z(]/.test(lead))) prev.lines.push(...b.lines);
      else cur.verses.push({ n: cur.verses.length + 1, lines: b.lines, at: b.at });
      mode = "verse";
      continue;
    }
    if (mode !== "verse") continue;
    const last = cur.verses[cur.verses.length - 1];
    if (o.unnumbered === "text") {
      last.lines.push(...b.lines);
      continue;
    }
    // Burgess / Thibaut: a verse runs on over a page (lower-case start, or no closing stop before); else a note.
    const prev = last.lines[last.lines.length - 1];
    if ((/^[a-z(]/.test(first) || !/[.!?:;"”'’)]$/.test(prev)) && (!o.continues || o.continues(b))) last.lines.push(...b.lines);
    else mode = "notes";
  }
  return out;
}

/** A chapter's verse numbers must run 1, 2, 3 … (a missing one means a misread number: add it to `starts`). */
function checkRun(name: string, chs: Parsed[], expectCounts?: Record<number, number>) {
  const problems: string[] = [];
  chs.forEach((c, k) => {
    if (c.ch !== k + 1) problems.push(`${name}: chapter ${k + 1} read as ${c.ch}`);
    if (expectCounts?.[c.ch] !== undefined) {
      const last = c.verses.length ? (c.verses[c.verses.length - 1].to ?? c.verses[c.verses.length - 1].n) : 0;
      if (last !== expectCounts[c.ch]) problems.push(`${name} ${c.ch}: ends at ${last}, the book has ${expectCounts[c.ch]}`);
    }
  });
  return problems;
}

// ─────────────────────────────────────────── Brihat Jataka ───────────────────────────────────────────

/** Running heads ("BRIHAT JATAKA.", "[CH. I.", "CH. 7.]", "cir. 28.]", "13 Rill AT JATAKA."), page numbers, "Digitized by Google". */
const bjJunk = (l: string) =>
  (l.length < 45 && /J\s?[AÄ]\s?[TI]\s?[AÄV]\s?[KH]|j\s?[aä]\s?t\s?[aä]\s?k\s?[aä]|JAT\s?AKA|JATAK/i.test(l) && !/[a-z]{4,}\s+[a-z]{4,}/.test(l.replace(/jataka/gi, ""))) ||
  /^\[?\s*(?:c\s?[hHi]\S{0,2}|ell|cu|eh)\s*[.-]?\s*[\dIVXLlJGT\]]{1,4}\W{0,3}$/i.test(l) ||
  /^\d{1,2}\s?\.?\s?\]\.?$/.test(l) ||
  /^\[?\s*[A-Za-z]{1,3}\s?[.-]?\s*[\dIVXLlJGTC][\dIVXLlJGTC-]{0,3}\s*[.-]?\s*[\]J1l]?\.?$/.test(l) ||
  /^[IVXL]{1,4}\.\s?J?\]?$/.test(l) ||
  /^\W{0,2}[\dIlO]{1,3}\W{0,2}$/.test(l) ||
  /^\d:\d\d$/.test(l) ||
  /^Digitized by/i.test(l);

function bjParse(text: string) {
  const end = text.search(/\n\s*END\.\s*\n/);
  return parse(toBlocks(end > 0 ? text.slice(0, end) : text, bjJunk, Object.values(BJ.STARTS)), {
    chapter: (b) => (BJ.HEADS.includes(b.at) ? 0 : null),
    notesHead: (b) => /^(?:\S{1,3}\s)?N\s?[O0o]\s?T\s?E\s?[S8s]\s?\W{0,3}$/i.test(b.lines[0]) || /^Nt\s?e3$/.test(b.lines[0].trim()),
    manual: new Set([28]),
    counts: BJ.COUNTS,
    unnumbered: "text",
    starts: BJ.STARTS,
    never: BJ.NEVER,
  });
}

/** Two OCRs of one printing, parsed alike: where their stanzas differ (count, or first words), one parse is wrong. */
function compareParses(name: string, a: Parsed[], b: Parsed[], id: string) {
  const first = (l: string[]) => l.join(" ").split(/\s+/).map(letters).filter(Boolean).slice(0, 4).join(" ");
  for (const ca of a) {
    const cb = b.find((c) => c.ch === ca.ch);
    if (!cb) {
      console.log(`  ~ ${name} ${ca.ch}: not in ${id}`);
      continue;
    }
    const na = ca.verses.map((x) => x.n).join(",");
    const nb = cb.verses.map((x) => x.n).join(",");
    if (na !== nb) console.log(`  ~ ${name} ${ca.ch}: main ${ca.verses.length} [${na}] / ${id} ${cb.verses.length} [${nb}]`);
    for (const x of ca.verses) {
      const y = cb.verses.find((z) => z.n === x.n);
      if (y && first(x.lines) !== first(y.lines)) console.log(`  ~ ${name} ${ca.ch}:${x.n} "${first(x.lines)}" / "${first(y.lines)}"`);
    }
  }
}

// ─────────────────────────────────────────── building a version ───────────────────────────────────────────

type Built = { ch: number; title?: string; note?: string; verses: Verse[] };
type WorkSpec = {
  name: string;
  work: string;
  version: string;
  book: string;
  main: string;
  /** Other OCRs of the same printing, for the word mend. */
  others: string[];
  parse: (text: string) => Parsed[];
  titles: (ch: number) => string | undefined;
  counts?: Record<number, number>;
  /** "ch:v" → [printed, OCR] … exact replacements after the automatic cleanup, from proofreading against the scans. */
  fixes: Record<string, [string, string][]>;
  /** Short chapter notes ("ch" → note). */
  notes?: Record<number, string>;
  /** A last pass over each verse's text (work-specific tidying). */
  post?: (t: string, ch: number, v: number) => string;
  /** "ch:v" → a stanza's whole text, typed from the scan where the OCR lost it (the parser must list it in ABSENT). */
  added?: Record<string, string>;
  /** "ch:v" → the last stanza of a printed group ("29. 30.") that the parser could only read as one number. */
  ranges?: Record<string, number>;
};

async function build(spec: WorkSpec, dump: boolean) {
  gaps.length = 0;
  restarts.length = 0;
  const v = await loadVocab();
  const main = await ocr(spec.main);
  const others = await Promise.all(spec.others.map(async (id) => stream(await ocr(id))));
  const chs = spec.parse(main);
  if (process.argv.includes("--compare")) for (const id of spec.others) compareParses(spec.name, chs, spec.parse(await ocr(id)), id);
  const freq = new Map<string, number>();
  for (const t of [main, ...others.map((s) => s.toks.join(" "))]) for (const w of t.match(/[A-Za-z]+/g) ?? []) freq.set(w.toLowerCase(), (freq.get(w.toLowerCase()) ?? 0) + 1);
  const lex = bookWords(freq);
  const known = (w: string) => !w || v.has(w) || lex.has(w);
  const log: Fix[] = [];
  const auto: Fix[] = [];
  const unused = new Set(Object.keys(spec.fixes));
  let fixCount = 0;
  const result: Built[] = [];
  for (const c of chs) {
    const verses: Verse[] = c.verses.map((x) => {
      const at = `${c.ch}:${x.n}`;
      let t = tidy(dropMarks(cutNotes(joinLines(x.lines, v, lex)).replace(NOTE_MARK, "")));
      if (others.length) t = mend(t, others, known, at, log);
      t = autoFix(t, known, at, auto);
      for (const [to, from] of spec.fixes[at] ?? []) {
        // "words…" = from these words to the end of the verse (a leaked note or table)
        const tail = from.endsWith("…") && from.length > 12 ? from.slice(0, -1) : "";
        if (!t.includes(tail || from)) throw new Error(`${spec.name} ${at}: fix "${from}" → "${to}" not found in: ${t}`);
        t = tail ? t.slice(0, t.indexOf(tail)) + to : t.replace(from, to);
        fixCount++;
      }
      unused.delete(at);
      if (spec.post) t = spec.post(t, c.ch, x.n);
      return { v: String(x.n), t: tidy(t), ...(x.to ? { to: String(x.to), n: `${x.n}–${x.to}` } : {}) };
    });
    for (const [k, t] of Object.entries(spec.added ?? {})) {
      const [ch, n] = k.split(":").map(Number);
      if (ch !== c.ch) continue;
      if (verses.some((x) => Number(x.v) === n)) throw new Error(`${spec.name} ${k}: added verse already exists`);
      verses.push({ v: String(n), t });
    }
    verses.sort((a, b) => Number(a.v) - Number(b.v));
    for (const x of verses) {
      const to = spec.ranges?.[`${c.ch}:${x.v}`];
      if (to) Object.assign(x, { to: String(to), n: `${x.v}–${to}` });
    }
    result.push({ ch: c.ch, title: spec.titles(c.ch), note: spec.notes?.[c.ch], verses });
  }
  if (unused.size) throw new Error(`${spec.name}: fixes for verses that do not exist: ${[...unused].join(", ")}`);
  const problems = checkRun(spec.name, chs, spec.counts);
  if (process.argv.includes("--confirm") && others.length)
    for (const c of chs)
      for (const x of c.verses) {
        const r = confirmStart(x.lines.join(" ").split(/\s+/), x.n, others);
        if (!r.ok) console.log(`  ? ${spec.name} ${c.ch}:${x.n} @${x.at} not confirmed: ${x.lines[0].slice(0, 50)}`);
      }
  // --as=<name>: dump to debug/<name>.txt instead (two people proofreading one book at once)
  const as = process.argv.find((a) => a.startsWith("--as="))?.slice(5);
  if (dump) await dumpOut(as ?? spec.name, result, [...log, ...auto], (w) => known(letters(w)), chs);
  for (const p of [...problems, ...gaps.map((g) => `gap ${g}`)]) console.log(`  ! ${p}`);
  console.log(
    `${spec.name}: ${result.length} chapters, ${result.reduce((k, c) => k + c.verses.length, 0)} verses; ${log.length} words mended from the other OCRs, ${auto.length} by rule, ${fixCount} FIXES`,
  );
  if (process.argv.includes("--write")) {
    if (problems.length || gaps.length) throw new Error(`${spec.name}: not writing with problems`);
    await resetVersion(spec.work, spec.version);
    for (const c of result) await writeChapter(spec.work, spec.version, spec.book, c.ch, c.verses, c.note, c.title);
    console.log(`  wrote data/texts/${spec.work}/${spec.version}`);
  }
  return result;
}

const bj = (dump: boolean) =>
  build(
    {
      name: "bj",
      work: "brihat-jataka",
      version: "iyer-bj",
      book: "brihat-jataka",
      main: "b2488442x",
      others: ["brihatjatakavar00iyergoog", "wg1079"],
      parse: bjParse,
      titles: (ch) => BJ.TITLES[ch - 1],
      counts: BJ.COUNTS,
      fixes: BJ.FIXES,
    },
    dump,
  );

async function dumpOut(name: string, chs: { ch: number; title?: string; verses: Verse[] }[], log: Fix[], known: (w: string) => boolean, parsed?: Parsed[]) {
  const dir = path.join(RAW, "debug");
  await mkdir(dir, { recursive: true });
  const lines: string[] = [];
  for (const c of chs) {
    lines.push(`\n=== ${c.ch} ${c.title ?? ""}`);
    const p = parsed?.find((x) => x.ch === c.ch);
    for (const x of c.verses) {
      const odd = x.t.split(" ").filter((w) => !known(w));
      lines.push(`[${x.v}${x.to ? `-${x.to}` : ""}] @${p?.verses.find((y) => String(y.n) === x.v)?.at ?? "?"} ${x.t}${odd.length ? `\n    ?? ${odd.join(" | ")}` : ""}`);
    }
  }
  await writeFile(path.join(dir, `${name}.txt`), lines.join("\n"));
  await writeFile(path.join(dir, `${name}-mended.txt`), log.map((f) => `${f.at}\t${f.from}\t→ ${f.to}`).join("\n"));
}

// ─────────────────────────────────────────── Surya Siddhanta (Burgess & Whitney 1860) ───────────────────────────────────────────

const ssJunk = (l: string) =>
  (l.length < 50 && /Burgess,\s?etc/.test(l)) ||
  (l.length < 50 && /S.{0,2}rya-Siddh.{1,2}nta\.?\s*\d*\s*$/.test(l) && !/[a-z]{3,}\s[a-z]{3,}/.test(l.replace(/S.{0,2}rya-Siddh.{1,2}nta/, ""))) ||
  /^\[?[ivxl]+\.\s?[\d\s.\-—]*\]?\s*$/.test(l) ||
  /^VOL\.\s?VI\.?\s*\d*\s*$/i.test(l) ||
  (l.length < 50 && /S\S{0,3}r\S{0,2}a[-*]Siddh/.test(l) && /(\d{3}\s*$|^\S*\s?[ivxl]+\.\s?\d)/.test(l)) ||
  /^\d{1,3}\s*$/.test(l);

/** The fourteen "CHAPTER …" lines of the JAOS printing (the OCR reads XIII as "CHATTER XIII."). */
const SS_HEAD = /^CHA[PT]TER\s+([IVXL]+)\.?\s*$/;
/**
 * Burgess prints the translation in larger type than his notes: a full verse line holds about 58–66 characters of
 * OCR text, a note line 67–76. A numbered list item in the notes ("23. Raksbasa.") is short or set small.
 */
function bigType(b: Block, rest: string) {
  const full = b.lines.slice(0, -1).map((l) => l.length);
  if (!full.length) return rest.split(/\s+/).length >= 6 && b.lines[0].length <= 68;
  const sorted = full.sort((x, y) => x - y);
  return sorted[Math.floor((sorted.length - 1) / 2)] <= 67;
}

function ssParse(text: string) {
  fuzzyDigits = false;
  const end = text.search(/\nAPPENDIX:\s*\n/);
  const start = text.search(/\nCHAPTER I\.\s*\n/);
  const body = text.slice(Math.max(0, start), end > 0 ? end : undefined);
  const offset = text.slice(0, Math.max(0, start)).split("\n").length - 1;
  const blocks = toBlocks(body, ssJunk, Object.values(SS.STARTS)).map((b) => ({ ...b, at: b.at + offset }));
  const chs = parse(blocks, {
    chapter: (b) => {
      const m = SS_HEAD.exec(b.lines[0]);
      return m ? roman(m[1]) : null;
    },
    titleBlocks: 1,
    unnumbered: "notes",
    resume: true,
    lead: /^[A-Z][^.]{3,60}spoke\s?:\s*$/,
    counts: SS.COUNTS,
    starts: SS.STARTS,
    jump: 1,
    verseLike: bigType,
    continues: (b) => (b.lines.length > 1 ? bigType(b, "") : b.lines[0].length <= 68),
    notesJump: 2,
  });
  fuzzyDigits = true;
  return chs;
}

const ss = (dump: boolean) =>
  build(
    {
      name: "ss",
      work: "surya-siddhanta",
      version: "burgess-ss",
      book: "surya-siddhanta",
      main: "jstor-592174",
      others: ["in.ernet.dli.2015.96668"],
      parse: ssParse,
      titles: (ch) => SS.TITLES[ch - 1],
      // Burgess breaks a verse for a note with ". . . ." and takes it up again with "12. . . ."; joined, the dots go.
      // A verse whose sentence runs on into the next ends with his dots, kept as "…".
      post: (t) => t.replace(/([.!?:;,])?\s?\.{3,4}\s(?=\S)/g, (_, p?: string) => `${p ?? ""} `).replace(/\.{3,4}$/, "…"),
      counts: SS.COUNTS,
      fixes: SS.FIXES,
    },
    dump,
  );

// ─────────────────────────────────────────── Brihat Samhita (Chidambaram Iyer 1884) ───────────────────────────────────────────

/** A footnote at the foot of Iyer's page: "* Both the phrases …", "f Pradhana is …" (†), "§ Others: …", "|| …". */
const BS_FOOT = /^(?:\*{1,3}|\*?[f†‡§t+]|\|\||[*]f)\s?(?=[A-Z(])/;
const bsJunk = (l: string) =>
  (l.length < 40 && /S\s?[AÄ]\s?M\s?H\s?I\s?T\s?[AÄ]/i.test(l) && !/[a-z]{4,}\s+[a-z]{4,}/.test(l.replace(/samhita/gi, "")) && !/\b(?:and|the|of|in|a)\b/i.test(l.replace(/samhita/gi, ""))) ||
  /^\W{0,2}\[?\s*(?:c\s?[hHi]\S{0,2}|ell|cu|eh|cn|cii)\s*[.-]?\s*[\dIVXLlJGT\]]{1,4}\W{0,3}$/i.test(l) ||
  /^\W{0,2}[\dIlOoS]{1,3}\W{0,2}$/.test(l) ||
  /^[■\-—_ i'.,I|~=]{5,}$/.test(l) ||
  (/■/.test(l) && l.replace(/[^■]/g, "").length >= 2 && !/[a-z]{4,}\s[a-z]{4,}/.test(l)) ||
  /^Digitized by/i.test(l);

/** Drop Iyer's footnotes: from a line that opens one to the end of its paragraph (the page ends there). */
function bsDropFootnotes(text: string, offset = 0) {
  const foot = new Set(BS.FOOT);
  let noteEnd = 0;
  let n = 0;
  const out: string[] = [];
  let inFoot = false;
  for (const raw of text.split("\n")) {
    const no = ++n + offset; // the line's number in the OCR file
    if (BS.NOTES[no]) noteEnd = BS.NOTES[no]; // Iyer's own notes and glossaries: dropped up to the end line (exclusive)
    if (no < noteEnd) {
      out.push("");
      continue;
    }
    const l = raw.replace(/\s+/g, " ").trim();
    if (inFoot && !foot.has(no) && (!l || bsJunk(l))) inFoot = false;
    if (!inFoot && (BS_FOOT.test(l) || foot.has(no))) inFoot = true;
    out.push(inFoot ? "" : raw); // keep the line count, so line numbers still point into the OCR file
  }
  return out.join("\n");
}

const BS_HEAD = /^\W{0,3}[CG]\s?[HIl]\s?[AÄ]\s?[PF]\s?[TI]\s?[EB]\s?R\s?\.?\s*([IVXLTHlYJ1\s]+)\.?\s*(?:[(\[]\s?([0-9oOlIS]{2,3})\s?[.)\]]*)?/;

function bsParse(text: string) {
  const start = text.search(/\n\W{0,3}CHAPTER\.?\s+I\s*\n/);
  const offset = text.slice(0, start).split("\n").length - 1;
  const blocks = toBlocks(bsDropFootnotes(text.slice(start), offset), bsJunk, Object.values(BS.STARTS)).map((b) => ({ ...b, at: b.at + offset }));
  // with the checked table of chapter starts in place, it alone decides; the guesses below only helped build it
  const tableFor = (b: Block) => (b.at < BS.PART2_LINE ? BS.HEADS_PART1 : BS.HEADS_PART2);
  const hasTable = (b: Block) => Object.keys(tableFor(b)).length > 0;
  return parse(blocks, {
    chapter: (b, next) => {
      if (hasTable(b)) return tableFor(b)[b.at] ?? null;
      const m = BS_HEAD.exec(b.lines[0]);
      if (!m || b.lines[0].length > 40) return null;
      // Part II numbers its chapters afresh, with the running number in brackets: "CHAPTER III. (50)"
      const abs = m[2] ? Number(m[2].replace(/[oO]/g, "0").replace(/[lI]/g, "1").replace(/S/g, "5")) : NaN;
      return abs >= 48 && abs <= 106 && Math.abs(abs - next) <= 3 ? abs : next;
    },
    titleBlocks: 1,
    unnumbered: "text",
    starts: BS.STARTS,
    counts: BS.COUNTS,
    jump: 2,
    restart: (b) => !hasTable(b),
    skips: new Set(BS.ABSENT),
    prose: new Set(BS.PROSE),
  });
}

const bs = (dump: boolean) =>
  build(
    {
      name: "bs",
      work: "brihat-samhita",
      version: "iyer-bs",
      book: "brihat-samhita",
      main: "b29353130",
      others: ["dli.csl.4675", "bihatsahitvarah00iyergoog"],
      parse: bsParse,
      titles: (ch) => BS.TITLES[ch],
      counts: BS.COUNTS,
      fixes: BS.FIXES,
      post: (t) => t.replace(/\s?(?:\*\s?){1,3}(?=[\s,.;:)]|$)|[†‡§]|\|\|/g, ""),
    },
    dump,
  );

// ─────────────────────────────────────────── Panchasiddhantika (Thibaut & Dvivedi 1889) ───────────────────────────────────────────

const psJunk = (l: string) =>
  /^\W{0,3}\(\s?\d{1,3}\s?\)\W{0,3}$/.test(l) || // page numbers "( 5 )"
  /^\W{0,4}$/.test(l) ||
  (l.length < 25 && !/[a-z]{3,}\s+[a-z]{3,}/.test(l) && /^[^A-Za-z]*[A-Za-z]{0,3}[^A-Za-z]*$/.test(l));


function psParse(text: string) {
  const start = text.search(/\nTRANSLATION\.\s*\n/);
  const offset = text.slice(0, start).split("\n").length - 1;
  const blocks = toBlocks(text.slice(start), psJunk, Object.values(PS.STARTS)).map((b) => ({ ...b, at: b.at + offset }));
  return parse(blocks, {
    chapter: (b) => PS.HEADS[b.at] ?? null,
    unnumbered: "notes",
    starts: PS.STARTS,
    jump: 6,
    notesJump: 6,
    skips: new Set(PS.ABSENT),
  });
}


const ps = (dump: boolean) =>
  build(
    {
      name: "ps",
      work: "panchasiddhantika",
      version: "thibaut-ps",
      book: "panchasiddhantika",
      main: "dli.csl.6388",
      others: ["wg1078"],
      parse: psParse,
      titles: (ch) => PS.TITLES[ch],
      fixes: PS.FIXES,
      added: PS.ADDED,
      ranges: PS.RANGES,
    },
    dump,
  );

const ALL: Record<string, (dump: boolean) => Promise<unknown>> = { bj, bs, ss, ps };

async function main() {
  const args = process.argv.slice(2);
  const dump = args.includes("--dump");
  const want = args.filter((a) => !a.startsWith("--"));
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn(dump);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

export { roman, resetVersion, writeChapter };
