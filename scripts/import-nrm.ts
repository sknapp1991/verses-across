/**
 * New religious movements (all US public domain, pre-1931 editions):
 *
 *   npx tsx scripts/import-nrm.ts                 (all)
 *   npx tsx scripts/import-nrm.ts bom piby        (some)
 *
 *   bom    The Book of Mormon, 1920 edition (Salt Lake City, copyright 1920; scans of 1920 and 1921 printings)
 *   dc     The Doctrine and Covenants, 1921 edition (1923 printing): sections 1-136 and the Official Declaration of 1890
 *   pgp    The Pearl of Great Price, 1921 edition (1929 printing)
 *   sh     Mary Baker Eddy, Science and Health with Key to the Scriptures, her final revision (1910), Gutenberg #3458
 *   hh     Emanuel Swedenborg, Heaven and its Wonders and Hell, tr. John C. Ager, Standard Edition (New York, 1919
 *          printing), from Gutenberg #17368 (a later, modernised copy of that edition) settled against the 1919 scan
 *   piby   Robert Athlyi Rogers, The Holy Piby (Newark): an enlarged printing, c. 1927-31, with the 1924 title page,
 *          Gutenberg #61962
 *
 * Sources of the base text: the three Latter-day Saint books from the bcbooks/scriptures-json export of the church's
 * 2013 text (data/raw/nrm/bcbooks-*.json; only the verses, the book headings that belong to the text, and the title
 * page and witnesses; never the 1981 chapter summaries, footnotes or section headings), the Official Declaration of
 * 1890 from Wikisource; the others from Project Gutenberg.
 *
 * How the wording is made that of the pre-1931 edition (the "settle" step): every word of the base is checked against
 * the OCR of scans of pre-1931 printings on the Internet Archive (data/raw/nrm/ocr). Where no scan reads the base's
 * word and at least two scans agree on another reading (a different word, a missing word, an added word), the
 * scans' reading is taken; case and stops the same way where every scan agrees. Guards keep out what OCR does on its
 * own (page heads, footnote letters, side headings, drop capitals, hyphens at line ends, ligatures, roman numerals).
 * Where an edition is named, its own scans are "primary": a change needs them (D&C 1921, PGP 1921; for Heaven and
 * Hell the 1919 scan read twice, by archive.org and by Windows OCR, data/raw/nrm/ocr/winocr-heavenanditswon02swedgoog.txt,
 * made with scripts/windows-ocr.ps1 over the PDF's pages rendered at 300 dpi grey). Passages too long for this (the
 * 1981 restorations in the Book of Mormon, the D&C code names) are in the FIX lists, each read in the scans.
 * Every change, doubt and long unread stretch is written to data/raw/nrm/<name>-settle.txt (RESULT: how many words of
 * the result no scan reads), and a fixed 60-verse sample beside the first scan to data/raw/nrm/<name>-sample.txt.
 *
 * Verses: the text's own verse numbers (Book of Mormon, D&C, Pearl of Great Price, Holy Piby), Swedenborg's
 * numbered sections (label "§n"), otherwise paragraphs (Science and Health, label = page:line, the way it is cited).
 * Original headings that open a book or chapter are verse 0. Footnotes, editors' introductions, study helps, Eddy's
 * side headings and Swedenborg's appended extracts are left out.
 * → data/texts/<work>/<version>/<book>/<chapter>.json
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { alignTokens, englishVocab, keyOf, lev } from "./lib/ocr-merge";
import { cached, gutenbergBody, resetVersion, ROOT, roman, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "nrm");
const GUT = (id: number) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
const pg = async (id: number) => gutenbergBody(await cached("nrm", `pg${id}.txt`, GUT(id)));
const BCBOOKS = (f: string) => `https://raw.githubusercontent.com/bcbooks/scriptures-json/master/${f}.json`;
const ocr = (id: string, file = `${id}_djvu.txt`) => cached("nrm/ocr", `${id}.txt`, `https://archive.org/download/${id}/${encodeURIComponent(file)}`);

// ───────────────────────────── settle: a clean text checked word by word against scans ─────────────────────────────

/** One unit of text (a verse, a heading) in reading order. drop: used for settling, then left out. */
type Unit = { book: string; chapter: number; v: string; t: string; n?: string; drop?: boolean };
type Tok = { u: number; s: number; e: number; raw: string; key: string };

const TOKEN = /[^\s—–]+/g;
function tokenize(units: Unit[]): Tok[] {
  const out: Tok[] = [];
  units.forEach((x, u) => {
    for (const m of x.t.matchAll(TOKEN)) {
      for (const part of splitDashes(m[0], m.index!)) {
        const key = keyOf(part.raw);
        if (key) out.push({ u, s: part.s, e: part.s + part.raw.length, raw: part.raw, key });
      }
    }
  });
  return out;
}
/** "word--word" is two tokens. */
function splitDashes(raw: string, at: number) {
  const parts: { raw: string; s: number }[] = [];
  let pos = 0;
  for (const p of raw.split("--")) {
    if (p) parts.push({ raw: p, s: at + pos });
    pos += p.length + 2;
  }
  return parts;
}
/** OCR text → tokens: words broken at a line end are joined again. */
function ocrTokens(text: string) {
  const t = text
    .replace(/\r/g, "")
    .replace(/([a-z])[-¬]\s*\n\s*(?=[a-z])/g, "$1")
    .replace(/([a-z])¬ (?=[a-z])/g, "$1");
  const raws: string[] = [];
  const keys: string[] = [];
  const markers: { j: number; n: number }[] = []; // printed verse numbers ("53.") before key j
  for (const m of t.matchAll(TOKEN))
    for (const p of m[0].split("--")) {
      const k = keyOf(p);
      const vn = /^(\d{1,3})\.$/.exec(p);
      if (vn) markers.push({ j: keys.length, n: Number(vn[1]) });
      if (k) {
        raws.push(p);
        keys.push(k);
      }
    }
  return { raws, keys, markers };
}

type Witness = { name: string; text: string };
/** Headings and title pages are set in capitals or small capitals in the scans: their case and stops stay. */
const noStyle = (u: Unit) => u.v === "0" || u.v === "h" || u.book === "title-page";
type Region = { s: number; e: number; alt: string[]; raws: string[] };
const MAX_REGION = 6;

/**
 * Words the scan seems to lack that it really has a little further on (or before): split off by a page break,
 * footnotes or a running head in the scan. Not a reading.
 */
function displaced(A: string[], s: number, e: number, keys: string[], j0: number, j1: number) {
  const n = e - s + 1;
  if (n < 1 || (n === 1 && A[s].length < 6)) return false;
  const seq = A.slice(s, e + 1).join(" ");
  const near = (from: number, to: number) => {
    for (let j = Math.max(0, from); j + n <= Math.min(keys.length, to); j++) if (keys.slice(j, j + n).join(" ") === seq) return true;
    return false;
  };
  return near(j1, j1 + 120) || near(j0 - 120, j0 + 1);
}

/** For one witness: per base token, does it read the same word (exact), and the small regions where it differs. */
function readWitness(A: string[], w: Witness) {
  const { raws, keys, markers } = ocrTokens(w.text);
  const map = alignTokens(A, keys);
  const exact = new Uint8Array(A.length);
  const inv = new Map<number, number>();
  for (let i = 0; i < A.length; i++)
    if (map[i] >= 0 && keys[map[i]] === A[i]) {
      exact[i] = 1;
      inv.set(map[i], i);
    }
  // printed verse numbers, placed in the base text (only where the next word is read exactly)
  const verseAt = markers.filter((m) => inv.has(m.j)).map((m) => ({ i: inv.get(m.j)!, n: m.n }));
  const regions: Region[] = [];
  const agreesAcross = new Uint8Array(A.length + 1); // gap before token i is read with nothing extra
  let prev = -1;
  for (let i = 0; i <= A.length; i++) {
    if (i < A.length && !exact[i]) continue;
    // base tokens prev+1 .. i-1 are not exactly read; i (or the end) is
    if (prev >= 0 && i < A.length) {
      const j0 = map[prev];
      const j1 = map[i];
      const s = prev + 1;
      const e = i - 1;
      if (j1 > j0 && (e - s + 1 <= MAX_REGION) && j1 - j0 - 1 <= MAX_REGION) {
        if (e < s && j1 === j0 + 1) agreesAcross[i] = 1;
        else if (j1 > j0 + 1 || !displaced(A, s, e, keys, j0, j1)) regions.push({ s, e, alt: keys.slice(j0 + 1, j1), raws: raws.slice(j0 + 1, j1) });
      }
    }
    prev = i;
  }
  // case and stops are read only where the word and both its neighbours are read in a row
  const inRow = (i: number) => exact[i] && i > 0 && i + 1 < A.length && exact[i - 1] && exact[i + 1] && map[i] - map[i - 1] === 1 && map[i + 1] - map[i] === 1;
  const caseOf = (i: number) => (inRow(i) ? /^[^A-Za-z]*[A-Z]/.test(raws[map[i]]) : undefined);
  const punctOf = (i: number) => (inRow(i) ? trailingMark(raws[map[i]]) : undefined);
  return { exact, regions, agreesAcross, caseOf, punctOf, map, raws, verseAt };
}

/** The stop after a word (, ; : . ! ?), or "" for none. */
const trailingMark = (raw: string) => /([,;:.!?])[^A-Za-z,;:.!?]*$/.exec(raw.replace(/^.*[A-Za-z]/, "x"))?.[1] ?? "";

/** Footnote letters stuck to a word ("Godc", "bfirst"): the same word, not another reading. */
const footnoteLetter = (base: string, alt: string) =>
  alt.length === base.length + 1 && (alt.endsWith(base) || (alt.startsWith(base) && !"srd".includes(alt.at(-1)!))); // "purer", "kingdoms", "lived" are words
const isHeader = (raws: string[]) =>
  (raws.every((r) => /^[^a-z]*$/.test(r)) && raws.some((r) => /[A-Z]{2}/.test(r))) || raws.every((r) => keyOf(r).length === 1) || raws.some((r) => /^chapt?e[re]$/i.test(keyOf(r)));

/** Abbreviations keep their stop. */
const ABBR: Record<string, string> = { viz: "viz.", etc: "etc.", c: "&c." };

/** [where ("<book> <ch>:<v>"), from, to]: a reading fixed by hand after settling. */
type Fix = [string, string, string];

type Change = { s: number; e: number; words: string[]; votes: number; of: number; primary?: number };

/**
 * keepVerses: verse divisions are only reported, never moved. insertions: false = added words are only reported;
 * "words" = several added words in a row are taken too (a revised base: Swedenborg).
 * fallback: where the primary witnesses read nothing in line, the others decide (they print the same words there).
 * primary: the first witness (or the first n) is the edition being made (the others are earlier printings, support only): a word
 * is changed only if it reads the change too, and a capital only if it shows the same.
 */
async function settle(name: string, units: Unit[], wits: Witness[], opts: { reject?: string[]; fix?: Fix[]; primary?: boolean | number; fallback?: boolean; keepVerses?: boolean; insertions?: boolean | "words" } = {}) {
  // the primary witnesses (the first one, or the first n): the edition being made
  const primaries = opts.primary ? [...Array(opts.primary === true ? 1 : opts.primary).keys()] : [];
  const isPrimary = (who: string) => primaries.some((k) => wits[k].name === who);
  const toks = tokenize(units);
  const original = units.map((u) => u.t);
  const A = toks.map((t) => t.key);
  const vocab = await englishVocab();
  const baseWords = new Set(A);
  const known = (k: string) => baseWords.has(k) || (vocab.get(k) ?? 0) >= 3;
  const reads = wits.map((w) => readWitness(A, w));
  const log: string[] = [`${name}: ${units.length} units, ${A.length} words; witnesses: ${wits.map((w) => w.name).join(", ")}`];
  const ref = (i: number) => {
    const u = units[toks[Math.min(i, toks.length - 1)].u];
    return `${u.book} ${u.chapter}:${u.v}`;
  };
  const context = (s: number, e: number) => `${toks.slice(Math.max(0, s - 4), s).map((t) => t.raw).join(" ")} [${toks.slice(s, e + 1).map((t) => t.raw).join(" ")}] ${toks.slice(e + 1, e + 5).map((t) => t.raw).join(" ")}`;

  // Side headings (units marked drop) are printed in the margin, and the scans' OCR reads their words in among
  // the lines next to them: those words (or pieces of them) near a side heading are not readings.
  const dropAt: number[] = [];
  toks.forEach((t, i) => units[t.u].drop && dropAt.push(i));
  const marginWords = (i: number) => {
    const out = new Set<string>();
    for (const j of dropAt) if (Math.abs(j - i) <= 60) out.add(A[j]);
    return out;
  };
  const isMargin = (k: string, words: Set<string>) => [...words].some((w) => w === k || (k.length >= 2 && w.includes(k)));
  // running heads in capitals ("SCIENCE AND HEALTH") inside a region: not part of the reading
  for (const r of reads)
    r.regions = r.regions.filter((g) => {
      const caps = (raw: string) => /^[^a-z]*[A-Z]{2}[^a-z]*$/.test(raw);
      if (A.slice(g.s, g.e + 1).some((_, n) => caps(toks[g.s + n].raw)) || !g.raws.some(caps)) return true;
      const keep = g.alt.map((k, n) => [k, g.raws[n]] as const).filter(([, raw]) => !caps(raw));
      if (keep.map(([k]) => k).join("") === A.slice(g.s, g.e + 1).join("")) return false;
      g.alt = keep.map(([k]) => k);
      g.raws = keep.map(([, raw]) => raw);
      return true;
    });
  if (dropAt.length)
    for (const r of reads) {
      r.regions = r.regions.filter((g) => {
        const words = marginWords(g.s);
        if (!words.size) return true;
        const keep = g.alt.map((k, n) => [k, g.raws[n]] as const).filter(([k]) => !isMargin(k, words));
        const base = A.slice(g.s, g.e + 1);
        if (keep.map(([k]) => k).join("") === base.join("")) return false; // the base's words, with margin words in between
        if (base.every((k) => isMargin(k, words)) && !keep.length) return false;
        g.alt = keep.map(([k]) => k);
        g.raws = keep.map(([, r]) => r);
        return true;
      });
    }

  // Group regions across witnesses by their span and reading.
  const groups = new Map<string, { s: number; e: number; alt: string[]; raws: string[][]; who: string[] }>();
  reads.forEach((r, wi) => {
    for (const g of r.regions) {
      const id = `${g.s}:${g.e}:${g.alt.join(" ")}`;
      const x = groups.get(id) ?? { s: g.s, e: g.e, alt: g.alt, raws: [], who: [] };
      x.raws.push(g.raws);
      x.who.push(wits[wi].name);
      groups.set(id, x);
    }
  });
  const baseVotes = (s: number, e: number) =>
    reads.filter((r) => {
      if (e < s) return r.agreesAcross[s];
      for (let i = s; i <= e; i++) if (!r.exact[i]) return false;
      return true;
    }).length;

  const changes: Change[] = [];
  const doubts: string[] = [];
  const bySpan = new Map<string, typeof groups extends Map<string, infer V> ? V[] : never>();
  for (const g of groups.values()) {
    const k = `${g.s}:${g.e}`;
    bySpan.set(k, [...(bySpan.get(k) ?? []), g]);
  }
  for (const [span, gs] of bySpan) {
    const [s, e] = span.split(":").map(Number);
    gs.sort((a, b) => b.who.length - a.who.length);
    // with a primary witness, its reading is the one weighed (when it has one here)
    const own = opts.primary ? [...gs].sort((a, b) => b.who.filter(isPrimary).length - a.who.filter(isPrimary).length).find((g) => g.who.some(isPrimary)) : undefined;
    // the primary witnesses silent here (not read in line): the other scans decide
    // (silent: no reading of theirs touches this span at all, nor reads it exactly)
    const touched = primaries.some((k) => reads[k].regions.some((g) => g.s <= Math.max(s, e) + 1 && Math.max(g.e, g.s) >= s - 1) || (e >= s && reads[k].exact.subarray(s, e + 1).some(Boolean)));
    const silent0 = !!opts.primary && !own && !!opts.fallback && !touched;
    const top = own ?? gs[0];
    const total = gs.reduce((n, g) => n + g.who.length, 0);
    const base = A.slice(s, Math.max(s, e + 1));
    const bv = baseVotes(s, e);
    const label = `${ref(s)}  ${context(s, e)}  →  ${top.alt.join(" ") || "∅"}`;
    // the same word with a footnote letter, a page header or a lone letter dropped into the text: not a reading
    if (e === s && top.alt.length === 1 && footnoteLetter(A[s], top.alt[0])) continue;
    if (e < s && top.raws.every(isHeader)) continue;
    // words added where a verse begins (running heads, chapter summaries, verse numbers gather there), or more
    // than one word added: reported, not taken
    const insertion = e < s;
    const atStart = insertion && (s === 0 || toks[s].u !== toks[s - 1].u);
    if (bv > 0) continue;
    const second = gs[1]?.who.length ?? 0;
    // a reading is taken if its words are English (or the book's own), or if at least three scans read the same
    // unknown word for one word (a name, an old spelling) and none reads anything else; words run together
    // ("olive tree" / "olive-tree") are spelling, not a reading, and stay as the base has them
    // the same letters run together or split: spelling, not a reading. A base word the scans print as two
    // ("everyone" / "every one") is taken; two the scans print as one ("olive tree" / "olive-tree") is not.
    const split = e === s && top.alt.length > 1 && top.alt.join("") === base.join("") && top.alt.every(known) && top.raws.every((r) => !r.slice(0, -1).some((x) => /-$/.test(x)));
    const merged = e > s && top.alt.length === 1 && top.alt[0] === base.join("") && top.raws.every((r) => !r[0].includes("-")) && ((vocab.get(top.alt[0]) ?? 0) >= 50 || (gs.length === 1 && top.who.length >= 3));
    const joined = !split && !merged && e >= s && top.alt.filter((k) => k.length > 1 || k === "a" || k === "i").join("") === base.join("");
    const unanimous = top.who.length >= 3 && gs.length === 1 && top.alt.length === 1 && e === s;
    // a word with its first or last letters lost (a drop capital, a margin note over the line start): not a reading
    const verseStart = s === 0 || toks[s].u !== toks[s - 1].u;
    const commonWord = (vocab.get(top.alt[0] ?? "") ?? 0) >= 50;
    const truncated =
      e === s && top.alt.length === 1 && top.alt[0].length < A[s].length &&
      ((A[s].endsWith(top.alt[0]) && (verseStart || !commonWord)) || (A[s].startsWith(top.alt[0]) && A[s].length - top.alt[0].length >= 3));
    const letter = e === s && !top.alt.length && A[s].length === 1 && !/^[aI]$/.test(toks[s].raw.replace(/\W/g, ""));
    // OCR's own confusions: a short word that is not a common one; h read as b ("be" for "he"); æ, œ read as e, ce;
    // a roman numeral dropped
    const SHORT = /^(a|i|o|an|as|at|be|by|do|go|he|if|in|is|it|lo|me|my|no|of|oh|on|or|so|to|up|us|we|ye)$/;
    const short = top.alt.some((k) => k.length <= 2 && !SHORT.test(k) && !ABBR[k]);
    const hb = e === s && top.alt.length === 1 && top.alt[0].length === A[s].length && [...A[s]].every((c, n) => c === top.alt[0][n] || "hb".includes(c) && "hb".includes(top.alt[0][n]));
    const ligature = e === s && top.alt.length === 1 && [/ae/g, /oe/g].some((re) => A[s].replace(re, "e") === top.alt[0] || A[s].replace(re, "ce") === top.alt[0] || A[s].replace(re, "ae") === top.alt[0]);
    // a roman numeral dropped, or added (Bible chapters printed "xxiv." where the base has "24:")
    const numeral = (e >= s && !top.alt.length && base.every((k, n) => /^[ivxlc]+\.?$/i.test(toks[s + n].raw))) || (e < s && top.alt.some((k) => /^[ivxlc]{2,}$/.test(k)));
    // both readings of the edition being made agree on an unknown word: taken too
    const primaryPair = top.who.filter(isPrimary).length >= 2 && e === s && top.alt.length === 1;
    const valid = !joined && !truncated && !letter && !short && !ligature && !numeral && (!hb || top.who.length === wits.length) && (top.alt.every(known) || unanimous || primaryPair) && (opts.insertions !== false || !insertion);
    const rejected = opts.reject?.includes(`${ref(s)} ${top.alt.join(" ") || "∅"}`);
    // the other edition decides only on spelling (a word split, joined or spelt otherwise; "intercourse"), never
    // on wording, which the two editions do not share everywhere
    const spelling = split || merged || (e === s && top.alt.length === 1 && (lev(A[s], top.alt[0], 3) <= 3 || (A[s] === "interaction" && top.alt[0] === "intercourse")));
    const silent = silent0 && spelling;
    // primary: its reading wins if another scan also departs from the base here (the other edition may differ)
    const primaryOk = !opts.primary || silent || top.who.some(isPrimary);
    const enough = opts.primary && !silent ? top.who.length >= 2 || (primaryOk && total >= 2 && opts.insertions === "words") : top.who.length >= 2 && top.who.length > second;
    if (enough && valid && !rejected && primaryOk && !atStart && !(insertion && top.alt.length > 1 && opts.insertions !== "words")) {
      // words: cleaned from the witnesses' own spelling of the reading
      let words = top.alt.map((a, k) => ABBR[a] ?? top.raws[0][k].replace(/^[^A-Za-z'’]+|[^A-Za-z'’]+$/g, "").replace(/^['’]+|['’]+$/g, ""));
      // a base word joined by a hyphen that the scans print as two words with a dash between: the dash
      const dash = split && /^[^-]*[a-z],?-[a-z][^-]*$/i.test(toks[s].raw) && top.alt.length === 2;
      if (dash) {
        const [a, b] = toks[s].raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "").split(/(?<=[a-z]),?-(?=[a-z])/i);
        const comma = /,-/.test(toks[s].raw) ? "," : "";
        words = [`${a}${comma} — ${b}`];
      }
      changes.push({ s, e, words, votes: top.who.length, of: wits.length, primary: top.who.filter(isPrimary).length });
      log.push(`CHANGE ${label}  (${top.who.join(", ")})`);
    } else if (gs.reduce((n, g) => n + g.who.length, 0) >= Math.min(2, wits.length) && (e >= s || top.who.length >= Math.min(2, wits.length))) {
      doubts.push(`DOUBT  ${label}  (${gs.map((g) => `${g.alt.join(" ") || "∅"}: ${g.who.join("+")}`).join(" | ")})${rejected ? " REJECTED" : ""}`);
    }
  }
  // Overlapping changes (two scans' readings over different spans): the one the edition's own scans back, then
  // the one with more votes, is kept
  {
    const ranked = [...changes].sort((a, b) => (b.primary ?? 0) - (a.primary ?? 0) || b.votes - a.votes);
    const keep: Change[] = [];
    for (const c of ranked) {
      const lo = Math.min(c.s, c.e + 1);
      const hi = Math.max(c.e, c.s - 1);
      if (keep.some((k) => !(hi < Math.min(k.s, k.e + 1) - 0 || lo > Math.max(k.e, k.s - 1)))) {
        log.push(`DROPPED (overlaps another change) ${ref(c.s)} → ${c.words.join(" ") || "∅"}`);
        continue;
      }
      keep.push(c);
    }
    changes.splice(0, changes.length, ...keep.sort((a, b) => a.s - b.s));
  }

  // Case: every scan that reads the word agrees on a capital (or not), unlike the base.
  let cased = 0;
  const caseFix = new Map<number, boolean>();
  for (let i = 0; i < A.length; i++) {
    const cs = reads.map((r) => r.caseOf(i)).filter((c) => c !== undefined);
    if (cs.length < 2 || !cs.every((c) => c === cs[0])) continue;
    if (opts.primary && primaries.every((k) => reads[k].caseOf(i) === undefined)) continue;
    const baseUpper = /^[^A-Za-z]*[A-Z]/.test(toks[i].raw);
    const isCapsWord = (/^[^a-z]*$/.test(toks[i].raw) && toks[i].key.length > 1) || noStyle(units[toks[i].u]);
    if (baseUpper !== cs[0] && !isCapsWord && /[A-Za-z]/.test(toks[i].raw)) {
      caseFix.set(i, cs[0]!);
      cased++;
      if (cased <= 400) log.push(`CASE   ${ref(i)}  ${context(i, i)}  → ${cs[0] ? "capital" : "lower case"}`);
    }
  }
  // Stops: every scan that reads the word shows the same stop after it, and the base has another (or none).
  // (A stop the base has and the scans lack is not taken away: OCR loses commas.)
  const punctFix = new Map<number, string>();
  for (let i = 0; i < A.length; i++) {
    const ps = reads.map((r) => r.punctOf(i)).filter((c) => c !== undefined);
    if (ps.length < 2 || !ps.every((c) => c === ps[0]) || !ps[0]) continue;
    if (opts.primary && primaries.every((k) => reads[k].punctOf(i) === undefined)) continue;
    const t = toks[i];
    const next = toks[i + 1];
    if (next && next.u !== t.u) continue; // verse ends: left to the base
    if (noStyle(units[t.u])) continue;
    const base = trailingMark(t.raw);
    if (base === ps[0]) continue;
    punctFix.set(i, ps[0]!);
    if (punctFix.size <= 600) log.push(`STOP   ${ref(i)}  ${context(i, i)}  → "${ps[0]}"`);
  }
  // a word the scans print small after the base's full stop: the sentence runs on, so the stop goes too (to what a
  // scan shows there, else a comma)
  for (const [i, upper] of caseFix) {
    if (upper || i === 0 || toks[i - 1].u !== toks[i].u || punctFix.has(i - 1) || trailingMark(toks[i - 1].raw) !== ".") continue;
    if (/^(viz|etc|[A-Z]|Jun|Sen|Mr|Mrs|Dr|St|ch|chap|n|ver)\.$/i.test(toks[i - 1].raw)) continue;
    const seen = reads.map((r) => r.punctOf(i - 1)).filter((c): c is string => !!c && c !== ".");
    const mark = seen[0] ?? ",";
    punctFix.set(i - 1, mark);
    log.push(`STOP   ${ref(i - 1)}  ${context(i - 1, i - 1)}  → "${mark}" (the next word is small in the scans)`);
  }
  log.push(`${changes.length} word changes, ${cased} case changes, ${punctFix.size} stops, ${doubts.length} doubts`, ...doubts);
  const summary = () => `${changes.length} word changes, ${cased} case changes, ${punctFix.size} stops, ${moves.length} verse moves, ${doubts.length} doubts`;

  // Long stretches no scan reads (too long for the regions above): listed for a look at the page images
  let run = -1;
  for (let i = 0; i <= A.length; i++) {
    const read = i < A.length && reads.some((r) => r.exact[i]);
    if (!read && i < A.length) {
      if (run < 0) run = i;
    } else if (run >= 0) {
      if (i - run >= 5) log.push(`UNREAD ${ref(run)}  ${context(run, i - 1)}`);
      run = -1;
    }
  }

  // Verse divisions: a scan's printed verse number that falls a few words away from where the base starts that
  // verse (the 1981 edition moved a few clauses across verse lines).
  const startOf = new Map<string, number>();
  toks.forEach((t, i) => {
    const u = units[t.u];
    const k = `${u.book} ${u.chapter}:${u.v}`;
    if (!startOf.has(k) && !u.drop) startOf.set(k, i);
  });
  const moveVotes = new Map<string, string[]>();
  reads.forEach((r, wi) => {
    for (const { i, n } of r.verseAt) {
      const u = units[toks[i].u];
      const k = `${u.book} ${u.chapter}:${n}`;
      const st = startOf.get(k);
      if (st === undefined || st === i || Math.abs(st - i) > 40) continue;
      if (u.v === String(n) && startOf.get(`${u.book} ${u.chapter}:${u.v}`) === i) continue;
      const id = `${k}@${i}`;
      moveVotes.set(id, [...(moveVotes.get(id) ?? []), wits[wi].name]);
    }
  });
  const moves: { k: string; at: number; start: number }[] = [];
  for (const [id, who] of moveVotes) {
    const [k, at] = id.split("@");
    const ok = !opts.keepVerses && who.length >= Math.min(2, wits.length) && (!opts.primary || who.some(isPrimary));
    const st = startOf.get(k)!;
    const lo = Math.min(st, Number(at));
    const hi = Math.max(st, Number(at));
    log.push(`${ok ? "VERSE " : "DOUBT  verse"} ${k} starts at "${toks.slice(Number(at), Number(at) + 6).map((t) => t.raw).join(" ")}" in the scans, not "${toks.slice(st, st + 6).map((t) => t.raw).join(" ")}" (${toks.slice(lo, hi).map((t) => t.raw).join(" ")})  (${who.join(", ")})`);
    if (ok) moves.push({ k, at: Number(at), start: st });
  }

  // Apply: per unit, edits from the end backwards.
  const edits = new Map<number, { s: number; e: number; text: string }[]>();
  const push = (u: number, s: number, e: number, text: string) => edits.set(u, [...(edits.get(u) ?? []), { s, e, text }]);
  for (const [i, upper] of caseFix) {
    const t = toks[i];
    const m = /[A-Za-z]/.exec(t.raw)!;
    const at = t.s + m.index;
    push(t.u, at, at + 1, upper ? t.raw[m.index].toUpperCase() : t.raw[m.index].toLowerCase());
  }
  for (const [i, mark] of punctFix) {
    const t = toks[i];
    if (changes.some((c) => i >= c.s - 1 && i <= c.e)) continue;
    const m = /([A-Za-z])([^A-Za-z]*)$/.exec(t.raw)!;
    const tailAt = t.s + m.index + 1;
    const tail = m[2];
    const old = /[,;:.!?]/.exec(tail);
    if (old) push(t.u, tailAt + old.index, tailAt + old.index + 1, mark);
    else push(t.u, tailAt + (tail.match(/^['’"”)\]]*/)?.[0].length ?? 0), tailAt + (tail.match(/^['’"”)\]]*/)?.[0].length ?? 0), mark);
  }
  for (const c of changes) {
    if (c.e >= c.s) {
      const first = toks[c.s];
      const last = toks[c.e];
      if (first.u !== last.u) {
        log.push(`SKIPPED (crosses a verse) ${ref(c.s)}`);
        continue;
      }
      // keep the base's punctuation around the words
      const lead = first.raw.match(/^[^A-Za-z]*/)![0];
      const trail = last.raw.match(/[^A-Za-z]*$/)![0];
      let words = c.words.join(" ");
      if (/^[^A-Za-z]*[A-Z]/.test(first.raw) && words) words = words[0].toUpperCase() + words.slice(1);
      for (let i = c.s; i <= c.e; i++) caseFix.delete(i);
      if (words) push(first.u, first.s, last.e, lead + words + (words.endsWith(".") ? trail.replace(/^\./, "") : trail));
      else {
        // remove the words and one space
        const u = units[first.u].t;
        const s = first.s > 0 && u[first.s - 1] === " " ? first.s - 1 : first.s;
        push(first.u, s, last.e, (lead.includes("(") ? trail.replace(/\)/, "") : trail).replace(/^[^,;:.!?)]*/, ""));
      }
    } else {
      // insertion before base token s
      const t = toks[c.s];
      push(t.u, t.s, t.s, `${c.words.join(" ")} `);
    }
  }
  for (const [u, es] of edits) {
    es.sort((a, b) => b.s - a.s);
    let t = units[u].t;
    let lastS = Infinity;
    for (const x of es) {
      if (x.e > lastS) continue; // overlapping edit: the word change wins over a case change
      t = t.slice(0, x.s) + x.text + t.slice(x.e);
      lastS = x.s;
    }
    t = t.replace(/ {2,}/g, " ").trim();
    // a verse whose first word was dropped starts with a capital again
    if (/^[^A-Za-z]*[A-Z]/.test(original[u]) && /^[^A-Za-z]*[a-z]/.test(t) && !/^[^A-Za-z]*[a-z]/.test(original[u])) t = t.replace(/[a-z]/, (c) => c.toUpperCase());
    units[u].t = t;
  }
  // verse moves: the words between the two starting points go to the other verse
  for (const m of moves) {
    const a = toks[Math.min(m.at, m.start)];
    const b = units[toks[m.start].u];
    const prev = units[toks[m.start - 1]?.u];
    if (m.at < m.start) {
      // the end of the previous verse belongs to this one
      const head = original[a.u].slice(a.s, a.s + 30);
      const cut = units[a.u].t.toLowerCase().lastIndexOf(head.toLowerCase());
      if (cut < 0 || a.u !== toks[m.start - 1].u) {
        log.push(`MOVE FAILED ${m.k}`);
        continue;
      }
      b.t = `${units[a.u].t.slice(cut).trim()} ${b.t}`;
      units[a.u].t = units[a.u].t.slice(0, cut).trim();
    } else {
      // the start of this verse belongs to the previous one
      const z = toks[m.at];
      const head = original[z.u].slice(z.s, z.s + 30);
      const cut = b.t.toLowerCase().indexOf(head.toLowerCase());
      if (cut < 0 || !prev || prev === b) {
        log.push(`MOVE FAILED ${m.k}`);
        continue;
      }
      prev.t = `${prev.t} ${b.t.slice(0, cut).trim()}`;
      b.t = b.t.slice(cut).trim();
    }
  }
  const fixErrors: string[] = [];
  for (const [where, from, to] of opts.fix ?? []) {
    const [book, cv] = where.split(" ");
    const [c, v] = cv.split(":");
    const u = units.find((x) => x.book === book && String(x.chapter) === c && x.v === v);
    const at = !u ? -1 : u.t.includes(from) ? u.t.indexOf(from) : u.t.toLowerCase().indexOf(from.toLowerCase());
    if (!u || at < 0) {
      fixErrors.push(`${where} "${from}"`);
      continue;
    }
    u.t = u.t.slice(0, at) + to + u.t.slice(at + from.length);
    log.push(`FIX    ${where}  "${from}" → "${to}"`);
  }
  if (fixErrors.length) log.push(...fixErrors.map((e) => `FIX NOT FOUND ${e}`));
  // Check: how many words of the result no scan reads (each scan aligned again with the final text)
  const kept = units.filter((x) => !x.drop);
  const fin = tokenize(kept);
  const F = fin.map((t) => t.key);
  const readBy = new Uint8Array(F.length);
  for (const w of wits) {
    const { keys } = ocrTokens(w.text);
    const map = alignTokens(F, keys);
    for (let i = 0; i < F.length; i++) if (map[i] >= 0 && keys[map[i]] === F[i]) readBy[i]++;
  }
  const none = readBy.reduce((n, c) => n + (c ? 0 : 1), 0);
  // a 60-verse sample (fixed seed): each verse beside the first scan's words over the same span, with the words
  // no scan reads marked, for reading against the page images
  {
    const { keys, raws } = ocrTokens(wits[0].text);
    const map = alignTokens(F, keys);
    let seed = 20261222;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const picks = new Set<number>();
    const real = kept.map((u, i) => i).filter((i) => kept[i].t.length > 40);
    while (picks.size < Math.min(60, real.length)) picks.add(real[Math.floor(rnd() * real.length)]);
    const out: string[] = [];
    let flagged = 0;
    for (const ui of [...picks].sort((a, b) => a - b)) {
      const idx = fin.map((t, i) => (t.u === ui ? i : -1)).filter((i) => i >= 0);
      const js = idx.map((i) => map[i]).filter((j) => j >= 0);
      const scan = js.length ? raws.slice(Math.min(...js), Math.max(...js) + 1).join(" ") : "(not aligned)";
      const marked = idx.map((i) => (readBy[i] ? fin[i].raw : `[${fin[i].raw}]`)).join(" ");
      if (marked.includes("[")) flagged++;
      out.push(`${kept[ui].book} ${kept[ui].chapter}:${kept[ui].v}\n  TEXT ${marked}\n  SCAN ${scan}\n`);
    }
    await writeFile(path.join(RAW, `${name}-sample.txt`), `${name}: 60 verses; [word] = read by no scan; SCAN = ${wits[0].name}\n${flagged} of ${picks.size} verses have such a word\n\n${out.join("\n")}`);
  }
  const quality = `${F.length} words; ${none} (${((100 * none) / F.length).toFixed(2)}%) read exactly by no scan`;
  log.splice(1, 0, `RESULT ${quality}`);
  await writeFile(path.join(RAW, `${name}-settle.txt`), `${log.join("\n")}\n`);
  console.log(`  ${name}: ${summary()}; result ${quality} (data/raw/nrm/${name}-settle.txt)`);
  if (fixErrors.length) throw new Error(`${name}: fixes not found: ${fixErrors.join("; ")}`);
  return units.filter((x) => !x.drop);
}

/** Units → chapter files (chapters in order of first appearance). */
async function writeUnits(work: string, version: string, units: Unit[], titles: Record<string, string> = {}) {
  await resetVersion(work, version);
  const by = new Map<string, Verse[]>();
  for (const x of units) {
    const k = `${x.book}\t${x.chapter}`;
    by.set(k, [...(by.get(k) ?? []), { v: x.v, t: x.t, ...(x.n ? { n: x.n } : {}) }]);
  }
  const counts = new Map<string, number>();
  for (const [k, verses] of by) {
    const [book, ch] = k.split("\t");
    await writeChapter(work, version, book, Number(ch), verses, undefined, titles[k]);
    counts.set(book, (counts.get(book) ?? 0) + 1);
  }
  console.log(`  ${work}/${version}: ${[...counts].map(([b, n]) => `${b} ${n}`).join(", ")}; ${units.length} verses`);
}

// ───────────────────────────── The Book of Mormon (1920) ─────────────────────────────

type BcVerse = { verse: number; text: string };
type BcChapter = { chapter: number | string; heading?: string; verses: BcVerse[] };

export const BOM_BOOKS: [string, string][] = [
  ["1 Nephi", "1-nephi"], ["2 Nephi", "2-nephi"], ["Jacob", "jacob"], ["Enos", "enos"], ["Jarom", "jarom"], ["Omni", "omni"],
  ["Words of Mormon", "words-of-mormon"], ["Mosiah", "mosiah"], ["Alma", "alma"], ["Helaman", "helaman"], ["3 Nephi", "3-nephi"],
  ["4 Nephi", "4-nephi"], ["Mormon", "mormon"], ["Ether", "ether"], ["Moroni", "moroni"],
];
const BOM_WITNESSES = ["bookofmormonacco00smit", "bookofmormon00smituoft", "bookofmormonacco0000unse_f8h8", "bookofmormonanac027933mbp", "bookofmormonanac003280mbp"];

/** bcbooks' text: plain ASCII quotes stay; the em dash is the dash. */
const bc = (s: string) => s.replace(/\s+/g, " ").trim();

async function bom() {
  const d = JSON.parse(await cached("nrm", "bcbooks-book-of-mormon.json", BCBOOKS("book-of-mormon"))) as {
    title_page: { title: string; subtitle: string; text: string[]; translated_by: string };
    testimonies: { title?: string; text: string; witnesses?: string[] }[];
    books: { book: string; heading?: string; chapters: BcChapter[] }[];
  };
  const units: Unit[] = [];
  // the title page as printed: the title and its subtitle, the two paragraphs, "Translated by Joseph Smith, Jun."
  const tp = d.title_page as { title: string; subtitle: string; text: string[]; translated_by: string };
  [`${tp.title}\n${tp.subtitle}`, ...tp.text, tp.translated_by].forEach((t, i) => units.push({ book: "title-page", chapter: 1, v: String(i + 1), t: t.includes("\n") ? t : bc(t) }));
  d.testimonies.forEach((x, i) => {
    units.push({ book: "title-page", chapter: i + 2, v: "1", t: bc(x.text) });
    if (x.witnesses?.length) units.push({ book: "title-page", chapter: i + 2, v: "2", t: x.witnesses.join("\n") });
  });
  for (const [name, id] of BOM_BOOKS) {
    const b = d.books.find((x) => x.book === name);
    if (!b) throw new Error(`bom: no ${name}`);
    for (const c of b.chapters) {
      const ch = Number(c.chapter);
      const head = ch === 1 && b.heading ? b.heading : c.heading;
      if (head) units.push({ book: id, chapter: ch, v: "0", t: bc(head) });
      for (const v of c.verses) units.push({ book: id, chapter: ch, v: String(v.verse), t: bc(v.text) });
    }
  }
  const wits = await Promise.all(BOM_WITNESSES.map(async (id) => ({ name: id, text: await ocr(id) })));
  // keepVerses: the 1920 edition has the verse divisions of 1879 that the 1981 one keeps; numbers in its
  // footnotes would otherwise look like verse numbers
  const out = await settle("bom", units, wits, { reject: BOM_REJECT, fix: BOM_FIX, keepVerses: true });
  await writeUnits("book-of-mormon", "bom-1920", out, { "title-page\t1": "Title Page", "title-page\t2": "The Testimony of Three Witnesses", "title-page\t3": "The Testimony of Eight Witnesses" });
}
/** "<book> <ch>:<v> <reading>" of settle changes found wrong on review. */
const BOM_REJECT = [
  "title-page 1:3 jesus", // "Christ" matched to "Church of Jesus Christ" in the imprint below the title
  "title-page 3:2 ∅", // the eight names are printed in two columns
  "alma 24:5 anti nephi lehi", // the same word, hyphened across a line
  "helaman 9:14 judgment", // the same word, hyphened across a line
];
/** "<book> <ch>:<v>": [from, to], each checked on the page images. */
const BOM_FIX: Fix[] = [
  // all five scans: "Camenihah"
  ["mormon 6:14", "Cumenihah", "Camenihah"],
  // passages the 1981 edition restored from the manuscripts, not in the 1920 printing (all five scans; the
  // settle step lists them as UNREAD)
  ["mosiah 29:15", "punished according to the crime which he has committed, according to the law", "punished according to the law"],
  ["alma 29:4", "allotteth unto men, yea, decreeth unto them decrees which are unalterable, according to their wills", "allotteth unto men according to their wills"],
  ["alma 32:30", " And now, behold, will not this strengthen your faith? Yea, it will strengthen your faith: for ye will say I know that this is a good seed; for behold it sprouteth and beginneth to grow.", ""],
  ["3-nephi 3:23", "land of Zarahemla, and the land which was between the land Zarahemla and the land Bountiful", "land of Zarahemla and the land Bountiful"],
  ["3-nephi 16:10", "sin against my gospel, and shall reject the fulness of my gospel, and shall be lifted", "sin against my gospel, and shall be lifted"],
  ["mormon 9:34", "knoweth our language; and because that none other people knoweth our language; therefore", "knoweth our language; therefore"],
  // "the peace, of the band who were desirous" as printed
  ["3-nephi 6:3", "of the band, who", "of the band who"],
];

// ───────────────────────────── Doctrine and Covenants (1921) ─────────────────────────────

const DC_WITNESSES = ["doctrinecovenant0000jose_n3n7", "thedoctrineandco00smituoft", "doctrineandcove00saingoog"];

async function dc() {
  const d = JSON.parse(await cached("nrm", "bcbooks-doctrine-and-covenants.json", BCBOOKS("doctrine-and-covenants"))) as { sections: { section: number; verses: BcVerse[] }[] };
  const units: Unit[] = [];
  // Sections 137 and 138 were added in 1981 (and are not in the 1921 edition).
  for (const s of d.sections.filter((x) => x.section <= 136)) for (const v of s.verses) units.push({ book: "dc", chapter: s.section, v: String(v.verse), t: bc(v.text) });
  if (new Set(units.map((u) => u.chapter)).size !== 136) throw new Error("dc: sections");
  // The Official Declaration (1890) as the 1921 edition prints it: the Manifesto and the sustaining vote, without
  // the 1981 excerpts from three addresses.
  const raw = await cached("nrm", "wikisource-dc-od1.txt", "https://en.wikisource.org/w/index.php?title=The_Doctrine_and_Covenants_(unsourced)/Official_Declaration_1&action=raw");
  const body = raw.slice(raw.indexOf("To Whom"), raw.indexOf("EXCERPTS FROM THREE"));
  const paras = body
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .replace(/\{\{Right\|(?:\{\{Small-caps\|([^}]*)\}\})?([^}|]*)(?:\|[^}]*)?\}\}/g, (_, a, b) => `${a ?? ""}${b ?? ""}`)
        .replace(/\{\{[^}]*\}\}/g, "")
        .replace(/''/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
  // signature lines join the paragraph before them
  const od: string[] = [];
  for (const p of paras.filter((x) => /[a-z]/.test(x) && !/^\{\{|\|$/.test(x))) {
    const q = p.replace(/^(Wilford Woodruff) (President)/, "$1\n$2");
    if (/^(Wilford Woodruff|President of the Church)/.test(q) && od.length) od[od.length - 1] += `\n${q}`;
    else if (od.length === 1 && /^To Whom[^\n]*$/i.test(od[0])) od[0] += `\n${q}`; // the salutation opens the first paragraph
    else od.push(q);
  }
  od.forEach((t, i) => units.push({ book: "official-declaration", chapter: 1, v: String(i + 1), t }));
  const wits = await Promise.all(DC_WITNESSES.map(async (id) => ({ name: id, text: await ocr(id) })));
  const out = await settle("dc", units, wits, { reject: DC_REJECT, fix: DC_FIX, primary: true });
  await writeUnits("doctrine-and-covenants", "dc-1921", out);
}
/** The code names: settle finds them, but the 1921 edition prints them with the real name after in brackets,
 * which DC_FIX puts in. */
const DC_REJECT = ["dc 78:1 enoch", "dc 82:11 mahalaleel", "dc 82:12 shinehah", "dc 82:13 shinehah", "dc 96:7 seth", "dc 104:21 shinehah", "dc 104:40 shinehah", "dc 104:69 talents", "dc 104:73 talents"];
const JS = "Joseph Smith, Jun.";
/** As the 1923 printing of the 1921 edition reads (its OCR, checked against the 1908 printing's). */
const DC_FIX: Fix[] = [
  // (40:1 "Covill" and 66:1, 75:6 "M’Lellin" are settled from the scans)
  ...["dc 68:7", "dc 90:35"].map((w): Fix => [w, "McLellin", "M’Lellin"]),
  ["dc 115:12", "cornerstone", "corner stone"],
  // verse 17 begins "They who have done good" (moved in the log); the end of verse 16 as printed
  ["dc 76:16", "Son of Man: and shall come forth;", "Son of Man, and shall come forth—"],
  ["dc 76:17", "They who have done good, in", "They who have done good in"],
  // the code names (1921: the name the revelation was first printed with, the real one after it in brackets)
  ["dc 78:1", `unto ${JS},`, `unto Enoch [${JS}],`],
  ["dc 78:4", "For a permanent", "Or in other words, the city of Enoch [Joseph], for a permanent"],
  ["dc 78:9", `my servant Newel K. Whitney and my servant ${JS}, and my servant Sidney Rigdon, sit`, `my servant Ahashdah [Newel K. Whitney] and my servant Gazelam, or Enoch [${JS}] and my servant Pelagoram [Sidney Rigdon], sit`],
  ["dc 82:11", "my servants Edward Partridge and Newel K. Whitney, A. Sidney Gilbert and Sidney Rigdon, and my servant Joseph Smith, and John Whitmer and Oliver Cowdery, and W. W. Phelps and Martin Harris, to be", "my servants Alam and Ahashdah [Newel K. Whitney], Mahalaleel and Pelagoram [Sidney Rigdon], and my servant Gazelam [Joseph Smith], and Horah and Olihah [Oliver Cowdery], and Shalemanasseh and Mahemson [Martin Harris], to be"],
  ["dc 82:12", "land of Kirtland", "land of Shinehah [Kirtland]"],
  ["dc 82:13", "land of Kirtland", "land of Shinehah [Kirtland]"],
  ["dc 92:1", "Frederick G. Williams", "Shederlaomach [Frederick G. Williams]"],
  ["dc 92:2", "Frederick G. Williams", "Shederlaomach [Frederick G. Williams]"],
  ["dc 96:2", "Newel K. Whitney", "Ahashdah [Newel K. Whitney]"],
  ["dc 96:6", "John Johnson", "Zombre [John Johnson]"],
  ["dc 96:7", "descendant of Joseph", "descendant of Seth [Joseph]"],
  ...["dc 103:21", "dc 103:22", "dc 103:35", "dc 105:16"].map((w): Fix => [w, `${JS},`, `Baurak Ale [${JS}]`]),
  ["dc 105:27", `${JS}, and mine elders,`, `Baurak Ale [${JS}] and Baneemy [mine elders],`],
  ["dc 104:20", "Sidney Rigdon", "Pelagoram [Sidney Rigdon]"],
  ["dc 104:20", "lot of the tannery", "lot of Tahhanes [the tannery]"],
  ["dc 104:21", "land of Kirtland", "land of Shinehah [Kirtland]"],
  ["dc 104:22", "Sidney Rigdon", "Pelagoram [Sidney Rigdon]"],
  ["dc 104:24", "Martin Harris", "Mahemson [Martin Harris]"],
  ["dc 104:24", "John Johnson", "Zombre [John Johnson]"],
  ["dc 104:26", "Martin Harris", "Mahemson [Martin Harris]"],
  ["dc 104:26", `${JS},`, `Gazelam [${JS}]`],
  ["dc 104:27", "Frederick G. Williams", "Shederlaomach [Frederick G. Williams]"],
  ["dc 104:28", "Oliver Cowdery", "Olihah [Oliver Cowdery]"],
  ["dc 104:28", "for the printing office", "for the Laneshine house [printing office]"],
  ["dc 104:29", "Frederick G. Williams and Oliver Cowdery have the printing office", "Shederlaomach [Frederick G. Williams] and Olihah [Oliver Cowdery] have the Laneshine house [printing office]"],
  ["dc 104:34", "John Johnson", "Zombre [John Johnson]"],
  ["dc 104:34", "Oliver Cowdery", "Olihah [Oliver Cowdery]"],
  ["dc 104:39", "Newel K. Whitney", "Ahashdah [Newel K. Whitney]"],
  ["dc 104:39", "which the mercantile establishment stands", "which the Ozondah [mercantile establishment] stands"],
  ["dc 104:39", "south of the mercantile establishment", "south of the Ozondah [mercantile establishment]"],
  ["dc 104:39", "the ashery", "the Shule [ashery]"],
  ["dc 104:40", "Newel K. Whitney", "Ahashdah [Newel K. Whitney]"],
  ["dc 104:40", "the mercantile establishment", "the Ozondah [mercantile establishment]"],
  ["dc 104:40", "land of Kirtland", "land of Shinehah [Kirtland]"],
  ["dc 104:41", "N. K. Whitney, even this whole mercantile establishment,", "Ahashdah [N. K. Whitney], even this whole Ozondah [mercantile establishment],"],
  ["dc 104:43", `${JS},`, `Gazelam [${JS}]`],
  ["dc 104:45", JS, `Gazelam [${JS}]`],
  ["dc 104:46", `${JS},`, `Gazelam [${JS}],`],
  ["dc 104:48", "City of Kirtland", "City of Shinehah [Kirtland]"],
  ["dc 104:58", "to print my words", "to shinelah [print] my words"],
  ["dc 104:63", "purpose of printing these", "purpose of shinelane [printing] these"],
  ["dc 104:69", "five dollars", "five talents [dollars]"],
  ["dc 104:73", "five dollars, or if it be ten dollars,", "five talents [dollars], or if it be ten talents [dollars],"],
  ["dc 104:81", "to New York", "to Cainhannoch [New York]"],
];

// ───────────────────────────── Pearl of Great Price (1921) ─────────────────────────────

const PGP_WITNESSES = ["pearlofgreatpric0000jose_d8d6", "pearlgreatprice00unkngoog", "thepearlofgreatp00smituoft", "pearlofgreatpric00smit", "pearlofgreatpric00smitrich"];
const PGP_BOOKS: [string, string][] = [["Moses", "moses"], ["Abraham", "abraham"], ["Joseph Smith—Matthew", "js-matthew"], ["Joseph Smith—History", "js-history"], ["Articles of Faith", "articles-of-faith"]];

async function pgp() {
  const d = JSON.parse(await cached("nrm", "bcbooks-pearl-of-great-price.json", BCBOOKS("pearl-of-great-price"))) as { books: { book: string; chapters: BcChapter[] }[] };
  const units: Unit[] = [];
  for (const [name, id] of PGP_BOOKS) {
    const b = d.books.find((x) => x.book.replace(/\uFFFD/g, "—") === name);
    if (!b) throw new Error(`pgp: no ${name}`);
    for (const c of b.chapters) for (const v of c.verses) units.push({ book: id, chapter: Number(c.chapter), v: String(v.verse), t: bc(v.text) });
  }
  const wits = await Promise.all(PGP_WITNESSES.map(async (id) => ({ name: id, text: await ocr(id) })));
  const out = await settle("pgp", units, wits, { reject: PGP_REJECT, fix: PGP_FIX, primary: true });
  // the 1921 edition's titles
  await writeUnits("pearl-of-great-price", "pgp-1921", out, {
    "js-matthew\t1": "Writings of Joseph Smith I: An Extract from a Translation of the Bible",
    "js-history\t1": "Writings of Joseph Smith II: Extracts from the History of Joseph Smith, the Prophet",
  });
}
const PGP_REJECT: string[] = [];
const PGP_FIX: Fix[] = [
  // a parenthesis added in 1981; no scan has it ("UNREAD" in the log)
  ["js-history 1:18", " (for at this time it had never entered into my heart that all were wrong)", ""],
  // the five scans print the brackets
  ["articles-of-faith 1:10", "upon this the American continent", "upon this [the American] continent"],
  // the clause moved back to verse 53 (see VERSE in the log) runs on with a comma, as printed
  ["moses 5:53", "sons of men. and among", "sons of men, and among"],
  // all five scans read "-ehor" (three "Nehor", two "Xehor"); "Nahor" is the 1981 spelling
  ["abraham 2:2", "and Nahor, my brother", "and Nehor, my brother"],
];

// ───────────────────────────── Science and Health (1910) ─────────────────────────────

const SH_WITNESSES = ["sciencehealthwit00eddy_9", "scienceandhealt00eddygoog", "sciencehealthwit00eddy_5"];
export const SH_CHAPTERS = [
  "Preface", "Prayer", "Atonement and Eucharist", "Marriage", "Christian Science versus Spiritualism", "Animal Magnetism Unmasked",
  "Science, Theology, Medicine", "Physiology", "Footsteps of Truth", "Creation", "Science of Being", "Some Objections Answered",
  "Christian Science Practice", "Teaching Christian Science", "Recapitulation", "Genesis", "The Apocalypse", "Glossary", "Fruitage",
];

/** Join lines; a word broken at a line end is joined (with its hyphen only if the book hyphenates it elsewhere). */
function joinLines(lines: string[], hyphenated: Set<string>, plain: Set<string>, vocab: Map<string, number>) {
  let out = "";
  // a whole common word, not a piece of one ("tory", "ness")
  const SUFFIX = /^(ness|less|ship|ful|ment|ments|tion|tions|sion|ing|ings|ly|ized|ize|ism|ist|able|ible|ous|ory|tory|al|ance|ence|ity|ities)$/;
  const isWord = (w: string) => w.length >= 3 && !SUFFIX.test(w) && (vocab.get(w) ?? 0) >= 150;
  for (const l of lines) {
    const m = /(\S+)-$/.exec(out);
    // a word broken at the line end ("be-" "nighted", "INTROSPEC-" "TION")
    if (m && (/^[a-z]/.test(l) || (/[A-Z]$/.test(m[1]) && /^[A-Z]/.test(l)))) {
      const a = m[1].replace(/^\W+/, "");
      const b = l.split(/\s/)[0].replace(/\W+$/, "");
      const joined = `${a}${b}`.toLowerCase().replace(/-/g, "");
      const last = a.split("-").at(-1)!.toLowerCase();
      // the hyphen stays in a compound: the book prints it so inside a line, or the two halves are words and the
      // joined form is not ("prophet-shepherds", "lip-service")
      const keep =
        (b.includes("-") && (vocab.get(`${last}${b.split("-")[0]}`.toLowerCase()) ?? 0) < 3) || // "By-" "and-by", not "shep-" "herd-boy"
        (hyphenated.has(`${a}-${b}`.toLowerCase()) && !plain.has(joined)) ||
        (!plain.has(joined) && (vocab.get(joined) ?? 0) < 3 && isWord(last) && isWord(b.toLowerCase()));
      out = keep ? out + l : out.slice(0, -1) + l;
    } else out = out ? `${out} ${l}` : l;
  }
  return out.replace(/\s+/g, " ").trim();
}

async function sh() {
  const txt = (await pg(3458)).replace(/\r/g, "");
  const lines = txt.split("\n");
  // the second "PREFACE": the first is in the table of contents
  const start = lines.findIndex((l, i) => l.trim() === "PREFACE" && lines.slice(0, i).some((x) => x.trim() === "PREFACE"));
  if (start < 0) throw new Error("sh: no preface");
  const vocab = await englishVocab();
  // words the book itself prints whole or hyphenated inside a line (to rejoin words broken at line ends)
  const hyphenated = new Set<string>();
  const plain = new Set<string>();
  for (const l of lines.slice(start)) {
    const body = l.replace(/^[ivx\d]+:\d+\s+/, "").trim().replace(/-$/, "");
    for (const w of body.split(/\s+/)) {
      const c = w.replace(/^\W+|\W+$/g, "").toLowerCase();
      if (/^[a-z]+(-[a-z]+)+$/.test(c)) hyphenated.add(c);
      else if (/^[a-z]+$/.test(c)) plain.add(c);
    }
  }
  const units: Unit[] = [];
  let ch = 0;
  // page:line of each line (Gutenberg labels every third line); none before a chapter's first label (the epigraph)
  let cur: { p: string; l: number } | null = null;
  let block: string[] = [];
  let blockAt: string | undefined;
  let v = 0;
  const flush = () => {
    if (!block.length) return;
    // Gutenberg marks italics /like this/ and types the dash as "-"; a chapter's first word is in capitals
    const t = joinLines(block, hyphenated, plain, vocab)
      .replace(/\/(?!\d)|(?<!\d)\//g, "")
      .replace(/([,;:.!?])- /g, "$1 — ")
      .replace(/ - /g, " — ")
      .replace(/^([A-Z])([A-Z]+)(?= [a-z])/, (_, a, b) => a + b.toLowerCase());
    block = [];
    if (!t) return;
    units.push({ book: "science-and-health", chapter: ch, v: String(++v), t, ...(blockAt ? { n: blockAt } : {}) });
  };
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i];
    // Gutenberg types one line of the Preface twice ("1876, as she had learned that this Science must be")
    if (raw.trim() && raw.trim().length > 20 && raw === lines[i - 1]) continue;
    const l = raw.trim();
    if (!l) {
      flush();
      continue;
    }
    const chap = /^CHAPTER ([IVXL]+) - (.+)$/.exec(l);
    if (l === "PREFACE" && ch === 0) {
      ch = 1;
      v = 0;
      continue;
    }
    if (chap) {
      flush();
      ch = roman(chap[1]) + 1;
      v = 0;
      cur = null;
      continue;
    }
    if (/^KEY TO THE SCRIPTURES$/.test(l)) continue;
    const at = /^([ivx\d]+:\d+)\s+(.*)$/.exec(raw);
    const text = at ? at[2].trim() : l;
    // a marginal heading: a short line set far in, alone between blank lines (Eddy's side headings): settled with
    // the text, then left out
    if (!at && /^ {14,}\S/.test(raw) && !block.length && !lines[i + 1]?.trim()) {
      units.push({ book: "science-and-health", chapter: ch, v: "x", t: l, drop: true });
      continue;
    }
    // Fruitage: each testimony's heading in capitals opens its paragraph
    if (ch === 19 && /^[A-Z][A-Z ,'-]+$/.test(l) && !block.length) {
      // set in capitals: kept in title case as the first line of its testimony
      units.push({ book: "science-and-health", chapter: ch, v: "h", t: l.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(And|Of|The|From|For|To|In|By|A)\b(?!$)/g, (w, _x, at) => (at ? w.toLowerCase() : w)) });
      continue;
    }
    if (at) {
      // the Preface is printed on pages vii to xii; Gutenberg labels its first two pages "vi" and "vii"
      const [p0, n] = at[1].split(":");
      const p = ch === 1 ? ({ vi: "vii", vii: "viii" } as Record<string, string>)[p0] ?? p0 : p0;
      cur = { p, l: Number(n) };
    } else if (cur) cur.l++;
    if (!block.length) blockAt = cur ? `${cur.p}:${cur.l}` : undefined;
    block.push(text);
  }
  flush();
  if (ch !== 19) throw new Error(`sh: ${ch} chapters`);
  const wits = await Promise.all(SH_WITNESSES.map(async (id) => ({ name: id, text: await ocr(id) })));
  // insertions: false: the side headings' words, misread, would come in as added words
  const settled = await settle("sh", units, wits, { reject: SH_REJECT, fix: SH_FIX, insertions: false });
  // each Fruitage heading opens the testimony after it
  const out: Unit[] = [];
  for (const [i, u] of settled.entries()) {
    if (u.v === "h") continue;
    const prev = settled[i - 1];
    out.push(prev?.v === "h" ? { ...u, t: `${prev.t}\n${u.t}` } : u);
  }
  const titles = Object.fromEntries(SH_CHAPTERS.map((t, i) => [`science-and-health\t${i + 1}`, t]));
  await writeUnits("science-and-health", "eddy-1910", out, titles);
}
const SH_REJECT = [
  "science-and-health 15:25 ∅", // "existent in matter." is printed; a page break in the scans
  "science-and-health 12:31 ∅", // the scans read "an impulse" (below)
  "science-and-health 1:21 science", // the Preface's closing note, set small: the running head read into it
  // side headings read into the line beside them
  "science-and-health 2:39 apprehension",
  "science-and-health 15:6 present",
  "science-and-health 4:2 ∅", // the chapter's first word, a drop capital
  "science-and-health 19:50 c a", // initials
];
/** Gutenberg's typing slips, each read in the scans (most are settled by the scans themselves: see the log) */
const SH_FIX: Fix[] = [
  ["science-and-health 12:31", "received all impulse", "received an impulse"],
  ["science-and-health 19:203", "October, l901", "October, 1901"],
  ["science-and-health 7:74", "pre-emimently", "pre-eminently"],
];

// ───────────────────────────── Heaven and Hell (Ager) ─────────────────────────────

/** First: the 1919 printing of the Standard Edition (Ager's translation as revised), the edition made here; then
 * printings of Ager's first edition (1900), as support. */
const HH_WITNESSES = ["heavenanditswon02swedgoog", "heavenitswonders00swed", "heavenitswonders00swed_3", "heavenitswonders00swed_2"];

/** Windows OCR output (scripts/windows-ocr.ps1: "### pdf page N", then "boxes<TAB>line") → plain text. */
async function winocr(id: string) {
  const raw = await readFile(path.join(RAW, "ocr", `winocr-${id}.txt`), "utf8");
  return raw
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => (l.startsWith("### ") ? "" : l.slice(l.indexOf("\t") + 1)))
    .join("\n");
}

async function hh() {
  const txt = (await pg(17368)).replace(/\r/g, "");
  const lines = txt.split("\n");
  type Sec = { n: number; label: string; ch: number; paras: string[] };
  const secs: Sec[] = [];
  let ch = 1;
  let skip = false; // inside a footnote or the appended extracts
  let para: string[] = [];
  const titles: Record<string, string> = {};
  const endPara = () => {
    if (para.length && secs.length) secs[secs.length - 1].paras.push(para.join("\n"));
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const l = raw.trim();
    const sec = /^(\d+)\.(?: |(?=\{))(.*)$/.exec(raw);
    if (!l) {
      endPara();
      if (skip && /^\d+\. /.test(lines[i + 1] ?? "")) skip = false;
      continue;
    }
    if (/^ {2}\{Footnote/.test(raw) || /^\[REFERENCES TO/.test(l) || /^EXTRACTS FROM THE ARCANA/.test(l)) {
      endPara();
      skip = true;
      continue;
    }
    if (skip && !sec) continue;
    // the next section (Swedenborg has no 138; 382, 462 and 558 come twice, as [a.] and [b.])
    const last = secs.at(-1)?.n ?? 0;
    const sub = sec && /^(?:\{\d+\})?\s*\[([ab])\.\]\s*/.exec(sec[2]);
    if (sec && (Number(sec[1]) === last + 1 || (Number(sec[1]) === 139 && last === 137) || (sub?.[1] === "b" && Number(sec[1]) === last))) {
      endPara();
      skip = false;
      let rest = sec[2].replace(/^\{\d+\}\s*/, "").replace(/^\[[ab]\.\]\s*/, "");
      const head = /^([IVXLC]+)\. (.*)$/.exec(rest);
      if (head) {
        // the chapter title may run on to the next line(s), in capitals
        let t = head[2];
        while (lines[i + 1]?.trim() && /^[A-Z0-9 ,;.'-]+$/.test(lines[i + 1].trim())) t += ` ${lines[++i].trim()}`;
        ch = roman(head[1]);
        titles[`heaven-and-hell\t${ch}`] = t
          .replace(/\.$/, "")
          .toLowerCase()
          .replace(/^./, (c) => c.toUpperCase())
          .replace(/\b(god|lord|divine|word)\b/g, (w) => w[0].toUpperCase() + w.slice(1))
          .replace(/\bDivine human\b/g, "Divine Human");
        rest = "";
      }
      secs.push({ n: Number(sec[1]), label: `${sec[1]}${sub ? sub[1] : ""}`, ch, paras: [] });
      if (rest) para.push(rest);
      continue;
    }
    if (!secs.length) continue;
    para.push(raw.replace(/^ {5}/, "  "));
  }
  endPara();
  if (secs.length !== 605 || secs.at(-1)!.n !== 603) throw new Error(`hh: ${secs.length} sections`);
  const tidy = (p: string) => {
    const quote = p.split("\n").every((x) => /^ {2}/.test(x));
    const t = p
      .split("\n")
      .map((x) => x.trim())
      .join(" ")
      .replace(/\{\d+\}/g, "")
      .replace(/^\[\d+\]\s*/, "")
      .replace(/--/g, "—")
      .replace(/\s+/g, " ")
      .trim();
    return quote ? `  ${t}` : t;
  };
  const units: Unit[] = [];
  const per = new Map<number, number>();
  for (const s of secs) {
    const ps = s.paras.map(tidy).filter(Boolean);
    // a quotation set in, and the prose that runs on after it, stay in the section's paragraph flow
    const t = ps.map((p) => p.trim()).join("\n");
    const v = s.n === 1 ? 0 : (per.get(s.ch) ?? 0) + 1;
    if (s.n !== 1) per.set(s.ch, v);
    units.push({ book: "heaven-and-hell", chapter: s.ch, v: String(v), t, n: `§${s.label}` });
  }
  // the 1919 scan read twice: archive.org's OCR and Windows' own (its pages rendered at 300 dpi grey from
  // archive.org's PDF, then scripts/windows-ocr.ps1; data/raw/nrm/ocr/winocr-heavenanditswon02swedgoog.txt)
  // the scans print "Arcana Cælestia" (Gutenberg: "Coelestia", once "Celestia")
  for (const u of units) u.t = u.t.replace(/\bC(?:oe|e)lestia\b/g, "Cælestia");
  const wits = await Promise.all(HH_WITNESSES.map(async (id) => ({ name: id, text: await ocr(id) })));
  wits.splice(1, 0, { name: "winocr-1919", text: await winocr("heavenanditswon02swedgoog") });
  // the Gutenberg text is the Standard Edition with later changes (modern spellings, "interaction" for
  // "intercourse", other rewordings), so the scans' added words are taken too
  const out = await settle("hh", units, wits, { reject: HH_REJECT, fix: HH_FIX, insertions: "words", primary: 2, fallback: true });
  await writeUnits("heaven-and-hell", "ager", out, titles);
}
const HH_REJECT = [
  "heaven-and-hell 52:10 judgment aid", // "Judgement and" misread
];
const HH_FIX: Fix[] = [
  // Gutenberg types the dash as "-"; settled to "—" everywhere else
  ["heaven-and-hell 36:10", "Lord-what", "Lord — what"],
];

// ───────────────────────────── The Holy Piby (1924) ─────────────────────────────

export const PIBY_BOOKS: [string, string][] = [["piby-athlyi", "The First Book of Athlyi called Athlyi"], ["piby-aggregation", "The Second Book of Athlyi called Aggregation"], ["piby-apostles", "The Third Book of Athlyi named the Facts of the Apostles"], ["piby-precaution", "The Fourth Book of Athlyi called Precaution"], ["piby-catechism", "Questions and Answers; The Shepherd's Command; Applican Books"]];

async function piby() {
  const txt = (await pg(61962)).replace(/\r/g, "");
  const lines = txt.split("\n");
  const units: Unit[] = [];
  const titles: Record<string, string> = {};
  let book = -1;
  let ch = 0;
  let para: string[] = [];
  let lastV = 0;
  const misnumbered = new Map<string, number>();
  let heading = "";
  const flush = () => {
    if (!para.length) return;
    const t = para.join(" ").replace(/\s+/g, " ").replace(/--/g, "—").trim();
    para = [];
    const m = /^(\d+)\. (.*)$/.exec(t);
    if (book < 0) return;
    const id = PIBY_BOOKS[book][0];
    if (m) {
      const printed = Number(m[1]);
      if (printed <= lastV) {
        // a numbering that starts again inside the chapter (the Shepherd's Prayer after the Law): counted on,
        // its heading kept, the printed number as its label
        lastV++;
        units.push({ book: id, chapter: ch, v: String(lastV), t: `${heading ? `${heading}\n` : ""}${m[2]}`, n: m[1] });
      } else {
        lastV = printed;
        units.push({ book: id, chapter: ch, v: m[1], t: m[2] });
      }
    } else if (lastV) units[units.length - 1].t += `\n${t}`;
    else {
      // prose before the first numbered verse
      const prev = units.at(-1);
      if (prev && prev.book === id && prev.chapter === ch && prev.v === "0") prev.t += `\n${t}`;
      else units.push({ book: id, chapter: ch, v: "0", t });
    }
    heading = "";
  };
  // Rogers' own preface (before the second table of contents)
  const pre = lines.findIndex((x) => x.trim() === "PREFACE");
  const preEnd = lines.findIndex((x, i) => i > pre && x.trim() === "CONTENTS");
  if (pre < 0 || preEnd < 0) throw new Error("piby: preface");
  lines
    .slice(pre + 1, preEnd)
    .join("\n")
    .split(/\n\s*\n/)
    .map((x) => x.replace(/\s+/g, " ").trim())
    .filter((x) => x && !/^\*( +\*)+$/.test(x))
    .forEach((t, k) => units.push({ book: "piby-preface", chapter: 1, v: String(k + 1), t }));
  // after the Fourth Book: the catechism ("QUESTIONS AND ANSWERS") and "THE SHEPHERD'S COMMAND", then a rule line
  // and Gutenberg's transcriber's notes (left out)
  const qa = lines.findIndex((x) => x.trim() === "QUESTIONS AND ANSWERS");
  const cmd = lines.findIndex((x, i) => i > qa && /^THE SHEPHERD.S COMMAND BY ATHLYI\.?$/.test(x.trim()));
  const rule = lines.findIndex((x, i) => i > cmd && /^[—-]{10,}$/.test(x.trim()));
  if (qa < 0 || cmd < 0 || rule < 0 || !lines.slice(rule).some((x) => /TRANSCRIBER/.test(x))) throw new Error("piby: end matter");
  const blocks = (a: number, b: number) =>
    lines
      .slice(a, b)
      .join("\n")
      .split(/\n\s*\n/)
      .map((x) => x.replace(/\s+/g, " ").replace(/--/g, "—").trim())
      .filter(Boolean);
  // the catechism: its opening line, then each question with its answer
  const qaBlocks = blocks(qa + 1, cmd);
  const cat: string[] = [];
  for (const b of qaBlocks) {
    if (/^A\. /.test(b) && cat.length) cat[cat.length - 1] += `\n${b}`;
    else cat.push(b);
  }
  const [intro, ...pairs] = cat;
  if (pairs.length !== 14 || !pairs.every((p, k) => p.startsWith(`Q${k + 1}. `))) throw new Error(`piby: ${pairs.length} questions`);
  // the Shepherd's Command: three numbered rules, the closing note runs on from the third
  // then "APPLICAN BOOKS", a list of the church's officers abroad (name, place), and a closing note
  const app = lines.findIndex((x, i) => i > cmd && x.trim() === "APPLICAN BOOKS");
  if (app < 0 || app > rule) throw new Error("piby: Applican Books");
  const rules = blocks(cmd + 1, app);
  if (rules.length !== 3 || !rules.every((r, k) => r.startsWith(["1st.", "2nd.", "3rd."][k]))) throw new Error("piby: command");
  const tail = blocks(app + 1, rule);
  const note = tail.filter((b) => b.startsWith("("));
  const officers = tail.filter((b) => !b.startsWith("(")).join("\n");
  for (let i = preEnd; i < qa; i++) {
    const l = lines[i].trim();
    if (!l) {
      flush();
      continue;
    }
    const bk = /^THE (FIRST|SECOND|THIRD|FOURTH) BOOK OF ATHLYI/.exec(l);
    if (bk) {
      flush();
      book = ["FIRST", "SECOND", "THIRD", "FOURTH"].indexOf(bk[1]);
      ch = 0;
      continue;
    }
    const c = /^CHAPTER ([0-9]+|[IVXL]+)\.?$/.exec(l);
    if (c && book >= 0) {
      flush();
      const printed = /^\d+$/.test(c[1]) ? Number(c[1]) : roman(c[1]);
      // the Second Book prints "CHAPTER 14." twice: the second is counted as 15 (its title says so)
      const again = printed <= ch;
      ch = again ? ch + 1 : printed;
      if (again) misnumbered.set(`${PIBY_BOOKS[book][0]}\t${ch}`, printed);
      lastV = 0;
      // the chapter's title is the next line in capitals
      const t = lines[i + 1]?.trim();
      if (t && /^[A-Z][A-Z ,.'’-]+$/.test(t)) {
        titles[`${PIBY_BOOKS[book][0]}\t${ch}`] = t
          .replace(/\.$/, "")
          .toLowerCase()
          .replace(/(^|\s)\S/g, (x) => x.toUpperCase())
          .replace(/(?<=\s)(Of|The|To|And|In|On|By|A|An|For)\b/g, (w) => w.toLowerCase());
        i++;
      }
      continue;
    }
    if (book < 0 || !ch) continue;
    // a heading set in the middle of a line (e.g. "Convention in Heaven.") between verses: left out
    if (/^ {10,}\S/.test(lines[i]) && !para.length) {
      if (!/^[IVXL]+\.$/.test(l)) heading = l;
      continue;
    }
    if (/^\*( +\*)+$/.test(l)) continue;
    para.push(l);
  }
  flush();
  units.push({ book: "piby-catechism", chapter: 1, v: "0", t: intro });
  pairs.forEach((t, k) => units.push({ book: "piby-catechism", chapter: 1, v: String(k + 1), t }));
  rules.forEach((t, k) => units.push({ book: "piby-catechism", chapter: 2, v: String(k + 1), t }));
  units.push({ book: "piby-catechism", chapter: 3, v: "1", t: officers });
  note.forEach((t, k) => units.push({ book: "piby-catechism", chapter: 3, v: String(k + 2), t }));
  titles["piby-catechism\t1"] = "Questions and Answers";
  titles["piby-catechism\t2"] = "The Shepherd's Command by Athlyi";
  titles["piby-catechism\t3"] = "Applican Books";
  for (const [k, n] of misnumbered) titles[k] = `${titles[k] ?? ""} (printed as chapter ${n})`.trim();
  titles["piby-preface\t1"] = "Preface";
  // Gutenberg's transcription of the Duke University copy is used as it stands: the only other copy online
  // (archive.org "the-holy-piby-by-robert-athlyi-rogers") is a modernised retyping from holybooks.com, not a scan.
  const seen = new Set<string>();
  for (const u of units) {
    const k = `${u.book} ${u.chapter}:${u.v}`;
    if (seen.has(k)) throw new Error(`piby: ${k} twice`);
    seen.add(k);
  }
  await resetVersion("holy-piby", "rogers-1924"); // the old version id
  await writeUnits("holy-piby", "rogers-c1927", units, titles);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = { bom, dc, pgp, sh, hh, piby };

async function main() {
  const want = process.argv.slice(2);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
