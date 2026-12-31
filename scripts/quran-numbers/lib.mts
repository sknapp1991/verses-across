/**
 * Word numbers for the Quran, Juz ʿAmma (surahs 78-114), on the Tanzil Uthmani text (catalog `tanzil`). The shared parts:
 * the text cut into surface words, lemma and root keys for comparing passes, seeded draws, hashes.
 * Record and rules: workbench/quran-word-numbers/ (README, FORMAT, passbar.json). Plan: docs/word-numbers-every-tradition-plan.md.
 * The text is never changed: a surface word is exactly a space-separated token of Tanzil's verse (FORMAT.md).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { draw, rng } from "../gita-words/lib.mjs";

export { draw, rng };
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const rel = (...p: string[]) => path.join(ROOT, ...p);
export const WB = rel("workbench", "quran-word-numbers");
export const sha256 = (buf: string | Buffer) => createHash("sha256").update(buf).digest("hex");

export const FIRST = 78;
export const LAST = 114;
export const SURAHS = Array.from({ length: LAST - FIRST + 1 }, (_, k) => FIRST + k);
export const textFile = (s: number) => rel("data", "texts", "quran", "tanzil", "quran", `${s}.json`);
export const pickthallFile = (s: number) => rel("data", "texts", "quran", "pickthall", "quran", `${s}.json`);
export type Verse = { v: string; t: string };
export const verses = (s: number): Verse[] => JSON.parse(readFileSync(textFile(s), "utf8")).verses as Verse[];
/** One SHA-256 for the 37 surahs: the SHA-256 of the files' own SHA-256s, one per line, surah order. */
export function textHash(): string {
  return sha256(SURAHS.map((s) => sha256(readFileSync(textFile(s)))).join("\n") + "\n");
}

/** An Arabic letter (a token with none, a pause sign ۖ ۗ ۚ, the sajda sign ۩ or the section sign ۞, is not a word). */
export const ARABIC_LETTER = /[\u0621-\u064A\u0671-\u06D3\u06D5\u06FA-\u06FC]/;
/** A surface word: one space-separated token of the verse with an Arabic letter in it; i = index among them (from 0). */
export type Word = { s: number; v: string; i: number; w: string };
export function words(s: number, vv: Verse): Word[] {
  const out: Word[] = [];
  let i = 0;
  for (const t of vv.t.split(" ")) if (ARABIC_LETTER.test(t)) out.push({ s, v: vv.v, i: i++, w: t });
  return out;
}
export const allWords = (): Word[] => SURAHS.flatMap((s) => verses(s).flatMap((vv) => words(s, vv)));
/** "s:v:i", the place of a word in the record. */
export const at = (w: Word) => `${w.s}:${w.v}:${w.i}`;

/**
 * The comparison key of a lemma (FORMAT.md "Comparing passes"): NFC; every vowel and Quranic mark dropped, except that
 * the dagger alif counts as alif; tatweel dropped; أ إ آ ٱ as ا; ؤ ئ as ء; ى as ي; ة as ه. Nothing else is merged.
 */
export function lemmaKey(l: string): string {
  return l
    .normalize("NFC")
    .replace(/\u0670/g, "ا")
    .replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ؤئ]/g, "ء")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\u0621-\u064A]/g, "");
}
/**
 * Which lemma a component is, for ids (METHOD-CHANGES 1, 1b, 1c): the vowelled spelling, so that مَلِك "king" and
 * مُلْك "dominion" stay two words. NFC; tatweel, Quranic marks, sukun and tanween dropped; dagger alif as alif; ٱ as ا
 * (but أ إ آ kept apart: إِنَّ and أَنَّ, أَتَى and آتَى are different words); ى as ي; no vowel on a word-initial alif,
 * no fatha before a final ى; plus "|V" for a verb and "|NAME" for a name, so that a verb or a name and a noun spelled
 * alike stay apart.
 */
export function idKey(lemma: string, pos: string): string {
  const k = lemma
    .normalize("NFC")
    .replace(/[\u0640\u06D6-\u06ED\u0652\u064B-\u064D]/g, "")
    .replace(/\u0670/g, "ا")
    .replace(/ٱ/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ا\u064E?ا/g, "ا")
    // (METHOD-CHANGES 1b) spelling noise only: a vowel on a word-initial plain alif (اِتَّخَذَ = ٱتَّخَذَ), and a
    // fatha before a final alif maqsura (ضُحَى = ضُحًى once tanween is dropped)
    .replace(/^ا[\u064E-\u0650]/, "ا")
    .replace(/\u064E(?=ي$)/, "")
    .normalize("NFC");
  return pos === "V" ? `${k}|V` : pos === "NAME" ? `${k}|NAME` : k;
}
/** The comparison key of a root: its letters only, hamza forms as ء, alif as ا ("-" = no root: a particle or a name). */
export function rootKey(r: string): string {
  const k = lemmaKey(r).replace(/ا/g, "ا");
  return k || "-";
}

/** One component as the passes write it: lemma~root~pos (FORMAT.md). */
export type Comp = { lemma: string; root: string; pos: string };
export function parseComps(s: string): Comp[] {
  return (s ?? "")
    .split("|")
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const [lemma, root, pos] = c.split("~").map((x) => (x ?? "").trim());
      return { lemma: lemma ?? "", root: root || "-", pos: pos ?? "" };
    });
}
export const POS = new Set(["N", "V", "P", "PRON", "NAME"]);

/** A tags file (pass or current): at -> {word, comps, note}. */
export type TagRow = { at: string; word: string; comps: string; note: string };
export function readTags(file: string): Map<string, TagRow> {
  const out = new Map<string, TagRow>();
  for (const l of readFileSync(file, "utf8").replace(/\r/g, "").split("\n").slice(1)) {
    if (!l.trim() || l.startsWith("#")) continue;
    const [a, word, comps, note] = l.split("\t");
    out.set(a, { at: a, word: word ?? "", comps: comps ?? "", note: note ?? "" });
  }
  return out;
}
