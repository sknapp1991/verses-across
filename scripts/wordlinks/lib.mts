/**
 * Word links (docs/word-numbers-plan.md): which source-language word (with its dictionary form and number) each word of
 * a translation renders. The shared parts: tokens, the link file's shape, the lexicon lookup, the derived Strong's-shape
 * tags the reader already shows. Language-agnostic: tokens are found by a per-language rule, links are character spans
 * of the translation's verse text, so Chinese (no spaces) or Ge'ez work the same way.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const rel = (...p: string[]) => path.join(ROOT, ...p);

/* ---------------------------------------------------------------- the link file (data/wordlinks/<version>/<book>.json) */

/** One source token: [surface as printed, lemma (dictionary form), id ("G3960", "G20001", "VA-G0001"; "" = none)]. */
export type SrcTok = [string, string, string];
/** One link: [source token index, then target character spans as start, end, start, end, ...] (spans in reading order). */
export type Link = number[];
export type LinkVerse = { h: string; sh: string; src: SrcTok[]; l: Link[] };
export type LinkFile = {
  schema: 1;
  version: string;
  book: string;
  source: { version: string; lang: string; edition: string };
  target: { version: string; lang: string };
  ids: string;
  made: string;
  check: string;
  verses: Record<string, LinkVerse>;
};

/** Id namespaces (docs/word-numbers-plan.md). */
export const ID_RE = /^(?:[GH]\d{1,5}|VA-[GHZEL]\d{4})$/;

export const hash8 = (s: string) => createHash("sha1").update(s.normalize("NFC")).digest("hex").slice(0, 8);

/* ---------------------------------------------------------------- texts */

export type Verse = { v: string; t: string };
export function chapterVerses(version: string, book: string, ch: number): Verse[] {
  const f = rel("data", "texts", "bible", version, book, `${ch}.json`);
  if (!existsSync(f)) return [];
  return (JSON.parse(readFileSync(f, "utf8")).verses as Verse[]).filter((v) => v.t);
}
export function bookVerses(version: string, book: string): Map<string, string> {
  const out = new Map<string, string>();
  for (let c = 1; ; c++) {
    const vs = chapterVerses(version, book, c);
    if (!vs.length) break;
    for (const v of vs) out.set(`${c}:${v.v}`, v.t);
  }
  return out;
}

/* ---------------------------------------------------------------- tokens */

export type Tok = { w: string; s: number; e: number };
/** Words of a verse: letters and marks (Greek elision ʼ kept on its word: "ἀντʼ"), digits for the target languages. */
export function tokens(text: string, lang: string): Tok[] {
  const re = lang === "grc" ? /[\p{L}\p{M}]+[ʼ’']?/gu : /[\p{L}\p{M}\p{N}]+/gu;
  return [...text.matchAll(re)].map((m) => ({ w: m[0], s: m.index ?? 0, e: (m.index ?? 0) + m[0].length }));
}

export const verseOrder = (a: string, b: string) => {
  const [ca, va] = a.split(":");
  const [cb, vb] = b.split(":");
  return Number(ca) - Number(cb) || parseInt(va) - parseInt(vb) || va.localeCompare(vb);
};

/* ---------------------------------------------------------------- lexicon (Greek) */

export type LexRow = { id: string; lemma: string; translit?: string; gloss?: string; def?: string; src?: string };
const nfc = (s: string) => s.normalize("NFC").trim();
/** Accents and breathings off, lower case, final sigma: the loose key (lib/lexicon-key's Greek rule). */
export const looseKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ς/g, "σ")
    .replace(/[^α-ω]/g, "");

/** STEPBible's TBESG (CC BY 4.0), rows with an eStrong number, as LexRows (data/raw/stepbible-lex/TBESG.txt). */
export function readTbesg(): LexRow[] {
  const f = rel("data", "raw", "stepbible-lex", "TBESG.txt");
  if (!existsSync(f)) throw new Error("missing data/raw/stepbible-lex/TBESG.txt (STEPBible-Data/Lexicons, CC BY 4.0)");
  const out: LexRow[] = [];
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    if (!/^G\d/.test(line)) continue;
    const c = line.split("\t");
    const id = "G" + String(parseInt(c[0].slice(1), 10));
    const raw = c[7] ?? "";
    const src = /\((AS|ML)\)\s*$/.exec(raw)?.[1] ?? (/From Abbott-Smith/.test(raw) ? "AS" : "STEP");
    out.push({ id, lemma: nfc(c[3] ?? ""), translit: c[4], gloss: c[6], def: cleanDef(raw), src });
  }
  return out;
}

/** TBESG's HTML definition as plain text, sources and verse links kept as words. */
export function cleanDef(html: string): string {
  return html
    .replace(/<ref='[^']*'>([^<]*)<\/ref>/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s*\((AS|ML)\)\s*$/, "")
    .replace(/__(\d+)\./g, "$1.")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export type Lookup = { id: string; how: "strongs" | "step" | "step-loose" | "strongs-loose" } | { id: ""; how: "none" | "ambiguous"; cands: string[] };

/**
 * Lemma → number. Order: Strong's own lexicon by exact lemma (most used first), then STEP's TBESG by exact lemma
 * (an original Strong's number first, then the lowest extended number), then either by the loose key when exactly
 * one number has it. Nothing found: none (an id gets minted in VA-G). Exact = NFC, so oxia and tonos accents agree.
 */
export function makeLookup() {
  const strongs: Record<string, { lemma?: string; count?: number }> = JSON.parse(readFileSync(rel("data", "lexicon", "strongs.json"), "utf8"));
  const exact = new Map<string, string[]>();
  const loose = new Map<string, Set<string>>();
  const add = (lemma: string, id: string) => {
    const k = nfc(lemma);
    exact.set(k, [...(exact.get(k) ?? []), id]);
    const lk = looseKey(lemma);
    if (lk) loose.set(lk, (loose.get(lk) ?? new Set()).add(id));
  };
  const sCount = (id: string) => strongs[id]?.count ?? 0;
  for (const [id, e] of Object.entries(strongs)) if (id[0] === "G" && e.lemma) for (const l of e.lemma.split(/,\s*/)) add(l, id);
  const step = readTbesg();
  const stepExact = new Map<string, string[]>();
  for (const r of step) {
    const k = r.lemma;
    if (!stepExact.get(k)?.includes(r.id)) stepExact.set(k, [...(stepExact.get(k) ?? []), r.id]);
    const lk = looseKey(k);
    if (lk) loose.set(lk, (loose.get(lk) ?? new Set()).add(r.id));
  }
  const num = (id: string) => parseInt(id.slice(1), 10);
  return function lookup(lemma: string): Lookup {
    const k = nfc(lemma);
    const s = exact.get(k);
    if (s?.length) return { id: [...new Set(s)].sort((a, b) => sCount(b) - sCount(a))[0], how: "strongs" };
    const t = stepExact.get(k);
    if (t?.length) return { id: [...new Set(t)].sort((a, b) => (num(a) <= 5624 ? 0 : 1) - (num(b) <= 5624 ? 0 : 1) || num(a) - num(b))[0], how: "step" };
    const l = loose.get(looseKey(k));
    if (l && l.size === 1) {
      const id = [...l][0];
      return { id, how: num(id) <= 5624 && strongs[id] ? "strongs-loose" : "step-loose" };
    }
    if (l && l.size > 1) return { id: "", how: "ambiguous", cands: [...l] };
    return { id: "", how: "none", cands: [] };
  };
}

/* ---------------------------------------------------------------- derived tags (the reader's Strong's shape) */

/**
 * The reader's tags for one verse ([surface, ...ids] in reading order, lib/strongs.ts Tag) and, for each tag, the source
 * token indexes behind it. Target tokens next to each other that render the same source words become one tag
 * ("hubo herido"); its surface is the exact text between them, so lib/strongs.ts spans() finds it.
 */
export function verseTags(text: string, lang: string, v: LinkVerse): { tags: [string, ...string[]][]; src: number[][] } {
  const toks = tokens(text, lang);
  const per = toks.map(() => new Set<number>());
  for (const [si, ...sp] of v.l)
    for (let i = 0; i + 1 < sp.length; i += 2) toks.forEach((t, k) => t.s >= sp[i] && t.e <= sp[i + 1] && per[k].add(si));
  const tags: [string, ...string[]][] = [];
  const src: number[][] = [];
  const key = (s: Set<number>) => [...s].sort((a, b) => a - b).join(",");
  for (let k = 0; k < toks.length; k++) {
    if (!per[k].size) continue;
    let j = k;
    while (j + 1 < toks.length && per[j + 1].size && key(per[j + 1]) === key(per[k])) j++;
    const idx = [...per[k]].sort((a, b) => a - b);
    const ids = [...new Set(idx.map((i) => v.src[i]?.[2]).filter((x): x is string => !!x))];
    if (ids.length) {
      tags.push([text.slice(toks[k].s, toks[j].e), ...ids]);
      src.push(idx);
    }
    k = j;
  }
  return { tags, src };
}

/* ---------------------------------------------------------------- validation (scripts/test-wordlinks.mts) */

/**
 * Everything that must hold for a link file before it ships; [] = fine. `texts`: the target and source verse texts as
 * they are now; `known`: whether an id has a lexicon entry.
 */
export function validate(f: LinkFile, target: Map<string, string>, source: Map<string, string>, known: (id: string) => boolean): string[] {
  const errs: string[] = [];
  if (f.schema !== 1) errs.push(`schema ${f.schema}`);
  for (const [k, v] of Object.entries(f.verses)) {
    const t = target.get(k);
    const s = source.get(k);
    if (t === undefined || s === undefined) {
      errs.push(`${k}: no such verse`);
      continue;
    }
    if (hash8(t) !== v.h) errs.push(`${k}: the ${f.target.lang} text changed since it was aligned`);
    if (hash8(s) !== v.sh) errs.push(`${k}: the source text changed since it was aligned`);
    const st = tokens(s, f.source.lang);
    if (st.length !== v.src.length || st.some((x, i) => x.w !== v.src[i][0])) errs.push(`${k}: source words differ from the source text`);
    for (const [w, lemma, id] of v.src) {
      if (id && !ID_RE.test(id)) errs.push(`${k}: bad id ${id} (${w})`);
      else if (id && !known(id)) errs.push(`${k}: ${id} has no lexicon entry (${w})`);
      if (id && !lemma) errs.push(`${k}: ${w} has a number but no lemma`);
    }
    const tt = tokens(t, f.target.lang);
    const starts = new Set(tt.map((x) => x.s));
    const ends = new Set(tt.map((x) => x.e));
    for (const [i, ...sp] of v.l) {
      if (!Number.isInteger(i) || i < 0 || i >= v.src.length) errs.push(`${k}: link to source word ${i}, out of range`);
      if (!sp.length || sp.length % 2) errs.push(`${k}: link ${i} has no whole spans`);
      for (let j = 0; j + 1 < sp.length; j += 2) {
        if (!(sp[j] < sp[j + 1]) || !starts.has(sp[j]) || !ends.has(sp[j + 1])) errs.push(`${k}: link ${i} span ${sp[j]}-${sp[j + 1]} is not on word edges`);
        if (j >= 2 && sp[j] < sp[j - 1]) errs.push(`${k}: link ${i} spans out of order`);
      }
    }
  }
  return errs;
}
