/**
 * Word numbers for the Dhammapada's Pali (catalog version `pli`, the Mahāsaṅgīti text from SuttaCentral, CC0): the
 * shared parts. The text cut into surface words, lemma keys for comparing passes, seeded draws, hashes.
 * Record and rules: workbench/dhammapada-word-numbers/ (README, FORMAT, passbar.json). Plan:
 * docs/word-numbers-every-tradition-plan.md (Buddhism; table row 3).
 * The text is never changed: a surface word is a space-separated token of the verse with its leading and trailing
 * punctuation left out (FORMAT.md); the tags only point at it.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { draw, rng } from "../gita-words/lib.mjs";

export { draw, rng };
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const rel = (...p: string[]) => path.join(ROOT, ...p);
export const WB = rel("workbench", "dhammapada-word-numbers");
export const sha256 = (buf: string | Buffer) => createHash("sha256").update(buf).digest("hex");

export const CHAPTERS = Array.from({ length: 26 }, (_, k) => k + 1);
export const textFile = (c: number) => rel("data", "texts", "dhammapada", "pli", "dhp", `${c}.json`);
export type Verse = { v: string; t: string };
export const verses = (c: number): Verse[] => JSON.parse(readFileSync(textFile(c), "utf8")).verses as Verse[];
/** One SHA-256 for the 26 chapters: the SHA-256 of the files' own SHA-256s, one per line, chapter order. */
export function textHash(): string {
  return sha256(CHAPTERS.map((c) => sha256(readFileSync(textFile(c)))).join("\n") + "\n");
}

/** A surface word: a space-separated token of the verse, its leading and trailing non-letters left out (", ; . “ ” —"). */
export type Word = { c: number; v: string; i: number; w: string };
export const surface = (tok: string) => tok.replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, "");
export function words(c: number, vv: Verse): Word[] {
  const out: Word[] = [];
  let i = 0;
  for (const t of vv.t.split(" ")) {
    const w = surface(t);
    if (w) out.push({ c, v: vv.v, i: i++, w });
  }
  return out;
}
export const allWords = (): Word[] => CHAPTERS.flatMap((c) => verses(c).flatMap((vv) => words(c, vv)));
/** "ch:v:i", the place of a word in the record (the verse numbers run 1-423 through the book). */
export const at = (w: Word) => `${w.c}:${w.v}:${w.i}`;

/** The niggahīta written one way (ṁ), NFC, lower case. */
export const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/ṃ/g, "ṁ").replace(/ŋ/g, "ṁ").trim();
/**
 * The comparison key of a lemma (FORMAT.md "Comparing passes"): norm(); a final ṁ dropped (ahaṁ = aha); a final -an of
 * an n-stem as -a (attan = atta, rājan = rāja); the negative prefix written "an" as "a". Diacritics are kept: kāma and
 * kama stay two.
 */
export function lemmaKey(l: string): string {
  const k = norm(l).replace(/[^\p{L}\p{M}]/gu, "").replace(/ṁ$/, "").replace(/an$/, "a");
  return k === "an" || k === "a" ? "a" : k;
}
/** Which lemma a component is, for ids: lemmaKey (with two stem spellings joined) plus "|V" for a verb and "|NAME" for a name (a verb, a name and a noun spelled alike stay apart). */
export function idKey(lemma: string, pos: string): string {
  // (METHOD-CHANGES 1) one word, two stem spellings: the in-stem as -in or -ī (medhāvin = medhāvī), a final -ū or -u
  // (mattaññū = mattaññu)
  // (METHOD-CHANGES 4) the final ṁ is kept here: ahaṁ "I" and aha "day", evaṁ "thus" and eva "only" are different words
  const k = norm(lemma)
    .replace(/[^\p{L}\p{M}]/gu, "")
    .replace(/(?<=..)an$/, "a")
    .replace(/(?<=..)in$/, "ī")
    .replace(/(?<=...)ū$/, "u");
  // (METHOD-CHANGES 2) two different words spelled alike: the second written "gaha#2", its own id
  const hom = /#(\d)$/.exec(lemma.trim());
  const kk = (k === "an" ? "a" : k) + (hom ? `#${hom[1]}` : "");
  return pos === "V" ? `${kk}|V` : pos === "NAME" ? `${kk}|NAME` : kk;
}
/** The lemma as shown (a homograph's "#2" mark left out). */
export const shownLemma = (lemma: string) => lemma.replace(/#\d$/, "");
/** A looser key for the look-alike and homograph lists: lemmaKey without diacritics or doubled consonants. */
export const looseKey = (l: string) =>
  lemmaKey(l)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/(.)\1/g, "$1");

/** One component as the passes write it: lemma~pos (FORMAT.md). */
export type Comp = { lemma: string; pos: string };
export const POS = new Set(["N", "V", "P", "PRON", "NAME"]);
export function parseComps(s: string): Comp[] {
  return (s ?? "")
    .split("|")
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const [lemma, pos] = c.split("~").map((x) => (x ?? "").trim());
      return { lemma: (lemma ?? "").normalize("NFC").replace(/ṃ/g, "ṁ"), pos: (pos ?? "").toUpperCase() };
    });
}

/** A tags file (pass or current): at -> {word, comps, note}. */
export type TagRow = { at: string; word: string; comps: string; note: string };
export function readTags(file: string): Map<string, TagRow> {
  const out = new Map<string, TagRow>();
  for (const l of readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r/g, "").split("\n").slice(1)) {
    if (!l.trim() || l.startsWith("#")) continue;
    const [a, word, comps, note] = l.split("\t");
    out.set(a.trim(), { at: a.trim(), word: word ?? "", comps: comps ?? "", note: note ?? "" });
  }
  return out;
}
