/**
 * The Digital Corpus of Sanskrit (CC BY 4.0) side: read its CoNLL-U chapter, its dictionary and word senses, and map
 * its tokens onto our Devanagari surface words with a sandhi-tolerant alignment of sounds (pass A).
 * Sources and hashes: workbench/gita-word-numbers/SOURCES.md.
 */
import { readFileSync } from "node:fs";
import { CHAPTER, iast, rel, verses, words, type Word } from "./lib.mjs";

export const RAW = rel("data", "raw", "dcs-gita");
/** Two letters the DCS files carry in a broken encoding: ﾱ is ḷ (kﾱp = kḷp), ￞ is ṝ (āp￞ = āpṝ). Logged in problems.md. */
export const fixChars = (s: string) => s.replace(/\uFFB1/g, "ḷ").replace(/\uFFDE/g, "ṝ");

export type DTok = { form: string; lemma: string; lemmaId: number; uns: string; sem: number[]; upos: string; feats: string; occ: number };
export type DSent = { id: string; counter?: number; text: string; toks: DTok[]; ranges: { from: number; to: number; surface: string }[] };

export function readChapter(file = `${RAW}/bhagi-02.conllu`): DSent[] {
  const out: DSent[] = [];
  for (const block of readFileSync(file, "utf8").replace(/\r/g, "").split(/\n\n+/)) {
    const lines = block.split("\n").filter(Boolean);
    const meta: Record<string, string> = {};
    const s: DSent = { id: "", text: "", toks: [], ranges: [] };
    for (const l of lines) {
      if (l.startsWith("#")) {
        const m = /^#+\s*([\w_]+)\s*[:=]\s*(.*)$/.exec(l);
        if (m) meta[m[1]] = m[2];
        continue;
      }
      const f = l.split("\t");
      if (/^\d+-\d+$/.test(f[0])) {
        const [a, b] = f[0].split("-").map(Number);
        s.ranges.push({ from: a, to: b, surface: f[1] });
        continue;
      }
      if (!/^\d+$/.test(f[0])) continue;
      const misc = Object.fromEntries((f[9] ?? "").split("|").map((kv) => kv.split("=")));
      s.toks.push({
        form: f[1],
        lemma: fixChars(f[2]),
        upos: f[3],
        feats: f[5],
        lemmaId: Number(misc.LemmaId ?? 0),
        occ: Number(misc.OccId ?? 0),
        uns: misc.Unsandhied ?? f[1],
        sem: (misc.WordSem ?? "").split(",").filter(Boolean).map(Number),
      });
    }
    if (!s.toks.length) continue;
    s.id = meta.sent_id ?? "";
    s.text = meta.text ?? "";
    if (meta.sent_counter) s.counter = Number(meta.sent_counter);
    out.push(s);
  }
  return out;
}

/** The DCS surface of a sentence when it has one (multiword ranges given = the sandhied text); else null. */
export function sandhiedSurface(s: DSent): string[] | null {
  if (!s.ranges.length && s.counter === undefined) return null;
  const out: string[] = [];
  for (let i = 1; i <= s.toks.length; i++) {
    const r = s.ranges.find((x) => x.from === i);
    if (r) {
      out.push(r.surface);
      i = r.to;
    } else out.push(s.toks[i - 1].form);
  }
  return out;
}

/* ---------------------------------------------------------------- dictionary + senses */

export type DictEntry = { word: string; grammar: string; meanings: string };
let dictCache: Map<number, DictEntry> | null = null;
export function dictionary(ids?: Set<number>): Map<number, DictEntry> {
  if (dictCache) return dictCache;
  const m = new Map<number, DictEntry>();
  for (const line of readFileSync(`${RAW}/dictionary.csv`, "utf8").split("\n").slice(1)) {
    const f = line.replace(/\r$/, "").split("\t");
    const id = Number(f[0]);
    if (!id || (ids && !ids.has(id))) continue;
    m.set(id, { word: fixChars(f[1]), grammar: f[2] ?? "", meanings: f[4] ?? "" });
  }
  return (dictCache = m);
}
export type Sense = { word: string; gloss: string };
export function senses(ids: Set<number>): Map<number, Sense> {
  const m = new Map<number, Sense>();
  for (const line of readFileSync(`${RAW}/word-senses.csv`, "utf8").split("\n").slice(1)) {
    const f = line.replace(/\r$/, "").split("\t");
    const id = Number(f[0]);
    if (ids.has(id)) m.set(id, { word: f[1], gloss: f[2] ?? "" });
  }
  return m;
}

/* ---------------------------------------------------------------- sounds and alignment */

const MULTI = ["ai", "au", "kh", "gh", "ch", "jh", "ṭh", "ḍh", "th", "dh", "ph", "bh"];
/** IAST (any case, spaces, apostrophes, avagraha) -> list of sounds. */
export function sounds(s: string): string[] {
  const t = s.normalize("NFC").toLowerCase().replace(/ṁ/g, "ṃ").replace(/[^a-zāīūṛṝḷḹṃḥṅñṭḍṇśṣ]/gu, "");
  const out: string[] = [];
  const cs = [...t];
  for (let i = 0; i < cs.length; i++) {
    const two = cs[i] + (cs[i + 1] ?? "");
    if (MULTI.includes(two)) out.push(two), i++;
    else out.push(cs[i]);
  }
  return out;
}
const VOWELS = new Set(["a", "ā", "i", "ī", "u", "ū", "ṛ", "ṝ", "ḷ", "e", "ai", "o", "au"]);
const CLASSES = [
  ["m", "ṃ", "ṅ", "ñ", "ṇ", "n"],
  ["s", "ś", "ṣ", "ḥ", "r"],
  ["t", "d", "c", "j", "l", "n"],
  ["k", "g", "ṅ"],
  ["p", "b", "m"],
  ["ṭ", "ḍ", "ṇ"],
  ["ch", "ś"],
  ["th", "dh"],
  ["kh", "gh"],
  ["ph", "bh"],
];
function subCost(a: string, b: string) {
  if (a === b) return 0;
  if (VOWELS.has(a) && VOWELS.has(b)) return 0.5;
  for (const c of CLASSES) if (c.includes(a) && c.includes(b)) return 0.4;
  return 2;
}
const gapCost = (x: string) => (VOWELS.has(x) || x === "ḥ" || x === "ṃ" ? 0.8 : 1.2);

export type AlignOp = { a: number; b: number }; // index into A sounds or -1, index into B sounds or -1
/**
 * Banded global alignment of two sound lists (A: DCS tokens, B: our text). Band: |j - i*ratio| <= band.
 */
export function align(A: string[], B: string[], band = 400): AlignOp[] {
  const n = A.length, m = B.length, ratio = m / Math.max(1, n);
  const lo = (i: number) => Math.max(0, Math.floor(i * ratio) - band);
  const hi = (i: number) => Math.min(m, Math.ceil(i * ratio) + band);
  const W = 2 * band + 4;
  const cost: Float64Array[] = [];
  const back: Uint8Array[] = []; // 1 diag, 2 up (gap in B), 3 left (gap in A)
  const get = (i: number, j: number) => (i < 0 || j < lo(i) || j > hi(i) ? Infinity : cost[i][j - lo(i)]);
  for (let i = 0; i <= n; i++) {
    cost.push(new Float64Array(W).fill(Infinity));
    back.push(new Uint8Array(W));
    for (let j = lo(i); j <= hi(i); j++) {
      if (i === 0 && j === 0) {
        cost[0][0 - lo(0)] = 0;
        continue;
      }
      let best = Infinity, how = 0;
      if (i > 0 && j > 0) {
        const c = get(i - 1, j - 1) + subCost(A[i - 1], B[j - 1]);
        if (c < best) (best = c), (how = 1);
      }
      if (i > 0) {
        const c = get(i - 1, j) + gapCost(A[i - 1]);
        if (c < best) (best = c), (how = 2);
      }
      if (j > 0) {
        const c = get(i, j - 1) + gapCost(B[j - 1]);
        if (c < best) (best = c), (how = 3);
      }
      cost[i][j - lo(i)] = best;
      back[i][j - lo(i)] = how;
    }
  }
  const ops: AlignOp[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    const how = back[i][j - lo(i)];
    if (how === 1) ops.push({ a: --i, b: --j });
    else if (how === 2) ops.push({ a: --i, b: -1 });
    else if (how === 3) ops.push({ a: -1, b: --j });
    else throw new Error(`alignment fell out of the band at ${i},${j}`);
  }
  return ops.reverse();
}

/* ---------------------------------------------------------------- pass A: DCS tokens onto our words */

export type OurWord = Word & { v: string; at: string; iast: string };
export type Mapped = { tok: DTok; sent: DSent; at: string | null; cost: number; ops: string };

/** Our chapter as sounds, each sound knowing its word. `prefix` (e.g. "3:") goes before each place (chapters 1, 3-6). */
export function ourChapter(ch = CHAPTER, prefix = "") {
  const ws: OurWord[] = [];
  const S: string[] = [];
  const owner: number[] = [];
  for (const v of verses(ch))
    for (const w of words(v.t)) {
      const o: OurWord = { ...w, v: v.v, at: `${prefix}${v.v}:${w.i}`, iast: iast(w.w) };
      for (const s of sounds(o.iast)) S.push(s), owner.push(ws.length);
      ws.push(o);
    }
  return { ws, S, owner };
}

/** Map every DCS token of the chapter to one of our surface words (or none), with the alignment's local cost. */
export function mapChapter(sents: DSent[], ch = CHAPTER, prefix = "") {
  const { ws, S, owner } = ourChapter(ch, prefix);
  const A: string[] = [];
  const tokOf: number[] = [];
  const toks: { tok: DTok; sent: DSent }[] = [];
  for (const s of sents)
    for (const t of s.toks) {
      for (const x of sounds(t.uns)) A.push(x), tokOf.push(toks.length);
      toks.push({ tok: t, sent: s });
    }
  const ops = align(A, S);
  const per = toks.map(() => ({ words: new Map<number, number>(), cost: 0, ops: [] as string[] }));
  let lastWord = 0;
  const pendingGaps: number[] = [];
  for (const op of ops) {
    if (op.a < 0) continue;
    const k = tokOf[op.a];
    if (op.b >= 0) {
      const w = owner[op.b];
      const c = subCost(A[op.a], S[op.b]);
      per[k].words.set(w, (per[k].words.get(w) ?? 0) + (VOWELS.has(A[op.a]) ? 1 : 2));
      per[k].cost += c;
      if (c) per[k].ops.push(`${A[op.a]}>${S[op.b]}`);
      lastWord = w;
    } else {
      per[k].cost += gapCost(A[op.a]);
      per[k].ops.push(`${A[op.a]}>-`);
      if (!per[k].words.size) pendingGaps.push(k);
    }
    void lastWord;
  }
  const mapped: Mapped[] = toks.map((t, k) => {
    let best = -1, bw = -1;
    for (const [w, n] of per[k].words) if (n > bw) (bw = n), (best = w);
    return { tok: t.tok, sent: t.sent, at: best >= 0 ? ws[best].at : null, cost: per[k].cost, ops: per[k].ops.join(" ") };
  });
  // a token none of whose sounds landed (e.g. an "a" swallowed by sandhi): the word of its neighbour in the same sentence
  for (let k = 0; k < mapped.length; k++)
    if (!mapped[k].at) {
      const prev = k > 0 && mapped[k - 1].sent === mapped[k].sent ? mapped[k - 1].at : null;
      const next = mapped.slice(k + 1).find((m) => m.sent === mapped[k].sent && m.at)?.at ?? null;
      mapped[k].at = next ?? prev;
    }
  // our words in our order: which DCS sounds and B sounds were unmatched (for step 0)
  const ourUnmatched = new Map<number, string[]>();
  for (const op of ops)
    if (op.b >= 0 && op.a < 0) {
      const w = owner[op.b];
      (ourUnmatched.get(w) ?? ourUnmatched.set(w, []).get(w)!).push(`-${">"}${S[op.b]}`);
    } else if (op.b >= 0 && op.a >= 0 && subCost(A[op.a], S[op.b]) >= 2) {
      const w = owner[op.b];
      (ourUnmatched.get(w) ?? ourUnmatched.set(w, []).get(w)!).push(`${A[op.a]}>${S[op.b]}`);
    }
  return { ws, mapped, ourUnmatched };
}
