/**
 * Word numbers for the Bhagavad Gita (pilot: chapter 2). The shared parts: our Devanagari text cut into surface words,
 * Devanagari -> IAST, a seeded random draw, hashes. Record and rules: workbench/gita-word-numbers/ (README, FORMAT,
 * passbar.json). Plan: docs/word-numbers-every-tradition-plan.md.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const rel = (...p: string[]) => path.join(ROOT, ...p);
export const WB = rel("workbench", "gita-word-numbers");

export const sha256 = (buf: string | Buffer) => createHash("sha256").update(buf).digest("hex");
export const fileSha = (f: string) => sha256(readFileSync(f));

/* ---------------------------------------------------------------- our text */

export type Verse = { v: string; t: string };
export const CHAPTER = 2;
export const TEXT_FILE = rel("data", "texts", "gita", "sanskrit", "gita", `${CHAPTER}.json`);
export function verses(ch = CHAPTER): Verse[] {
  return JSON.parse(readFileSync(rel("data", "texts", "gita", "sanskrit", "gita", `${ch}.json`), "utf8")).verses as Verse[];
}

/** A surface word: whitespace-separated, with dandas left out (FORMAT.md, "Surface words"). */
export type Word = { i: number; w: string; s: number; e: number };
export function words(t: string): Word[] {
  const out: Word[] = [];
  for (const m of t.matchAll(/[^\s।॥]+/gu)) {
    const w = m[0];
    if (/^[0-9०-९.]+$/.test(w)) continue;
    out.push({ i: out.length, w, s: m.index ?? 0, e: (m.index ?? 0) + w.length });
  }
  return out;
}

/* ---------------------------------------------------------------- Devanagari -> IAST */

const CONS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ṅ", च: "c", छ: "ch", ज: "j", झ: "jh", ञ: "ñ", ट: "ṭ", ठ: "ṭh", ड: "ḍ", ढ: "ḍh", ण: "ṇ",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n", प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", व: "v",
  श: "ś", ष: "ṣ", स: "s", ह: "h", ळ: "ḷ",
};
const VOW: Record<string, string> = { अ: "a", आ: "ā", इ: "i", ई: "ī", उ: "u", ऊ: "ū", ऋ: "ṛ", ॠ: "ṝ", ऌ: "ḷ", ए: "e", ऐ: "ai", ओ: "o", औ: "au" };
const MATRA: Record<string, string> = { "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū", "ृ": "ṛ", "ॄ": "ṝ", "ॢ": "ḷ", "े": "e", "ै": "ai", "ो": "o", "ौ": "au" };
const VIRAMA = "्";

/** IAST for a Devanagari string (avagraha as '). Unknown characters pass through. */
export function iast(s: string): string {
  let out = "";
  const cs = [...s];
  for (let k = 0; k < cs.length; k++) {
    const c = cs[k];
    if (CONS[c]) {
      out += CONS[c];
      const n = cs[k + 1];
      if (n === VIRAMA) k++;
      else if (n && MATRA[n]) (out += MATRA[n]), k++;
      else out += "a";
    } else if (VOW[c]) out += VOW[c];
    else if (c === "ं") out += "ṃ";
    else if (c === "ः") out += "ḥ";
    else if (c === "ँ") out += "m̐";
    else if (c === "ऽ") out += "'";
    else out += c;
  }
  return out;
}

/** Devanagari for an IAST lemma (the dictionary entry's headword); a final consonant gets a virama. */
export function deva(s: string): string {
  const C = Object.fromEntries(Object.entries(CONS).map(([d, r]) => [r, d]));
  const V = Object.fromEntries(Object.entries(VOW).map(([d, r]) => [r, d]));
  const M = Object.fromEntries(Object.entries(MATRA).map(([d, r]) => [r, d]));
  const t = s.normalize("NFC").toLowerCase().replace(/ṁ/g, "ṃ");
  const units: string[] = [];
  const cs = [...t];
  for (let i = 0; i < cs.length; i++) {
    const two = cs[i] + (cs[i + 1] ?? "");
    if ((C[two] && two.endsWith("h")) || two === "ai" || two === "au") units.push(two), i++;
    else units.push(cs[i]);
  }
  let out = "";
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (C[u]) {
      out += C[u];
      const n = units[i + 1];
      if (n === "a") i++;
      else if (n && M[n]) (out += M[n]), i++;
      else out += VIRAMA;
    } else if (V[u]) out += V[u];
    else if (u === "ṃ") out += "ं";
    else if (u === "ḥ") out += "ः";
    else out += u;
  }
  return out;
}

/* ---------------------------------------------------------------- seeded draws */

/** mulberry32 seeded by the SHA-256 of the seed string: the same seed gives the same draw anywhere. */
export function rng(seed: string) {
  let a = parseInt(sha256(seed).slice(0, 8), 16) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** n distinct picks from a list, in drawn order. */
export function draw<T>(list: T[], n: number, seed: string): T[] {
  const r = rng(seed);
  const pool = [...list];
  const out: T[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

/** Every surface word of the chapter as "v:i" (verse, word index from 0). */
export function allWordKeys(ch = CHAPTER): string[] {
  return verses(ch).flatMap((v) => words(v.t).map((w) => `${v.v}:${w.i}`));
}

/* ---------------------------------------------------------------- lemma comparison (FORMAT.md, "Comparing lemmas") */

/** A lemma as compared between passes: NFC, lower case, ṁ = ṃ, no hyphens, spaces or trailing homograph digits; "an" = "a". */
export function lemmaKey(l: string): string {
  let k = l.normalize("NFC").toLowerCase().replace(/ṁ/g, "ṃ").replace(/[-\s'’]/g, "").replace(/\d+$/, "");
  if (k === "an") k = "a";
  return k;
}
