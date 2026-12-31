/**
 * Character numbers for the Tao Te Ching (Daodejing), our Chinese text (catalog ttc-zh). The shared parts: the text cut
 * into characters, the Unihan fields we use, the id and label rules, seeded draws, hashes.
 * Record and rules: workbench/ttc-word-numbers/ (README, FORMAT, passbar.json). Plan: docs/word-numbers-every-tradition-plan.md.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { draw, rng } from "../gita-words/lib.mjs";

export { draw, rng };
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const rel = (...p: string[]) => path.join(ROOT, ...p);
export const WB = rel("workbench", "ttc-word-numbers");
export const sha256 = (buf: string | Buffer) => createHash("sha256").update(buf).digest("hex");

/* ---------------------------------------------------------------- our text */

export const CHAPTERS = 81;
export const textFile = (ch: number) => rel("data", "texts", "tao-te-ching", "ttc-zh", "ttc", `${ch}.json`);
export const leggeFile = (ch: number) => rel("data", "texts", "tao-te-ching", "legge-ttc", "ttc", `${ch}.json`);
export type Verse = { v: string; t: string };
export const verses = (ch: number): Verse[] => JSON.parse(readFileSync(textFile(ch), "utf8")).verses as Verse[];
/** One SHA-256 for the whole text: the SHA-256 of the 81 files' own SHA-256s, one per line, chapter order (FORMAT.md). */
export function textHash(): string {
  const lines: string[] = [];
  for (let ch = 1; ch <= CHAPTERS; ch++) lines.push(sha256(readFileSync(textFile(ch))));
  return sha256(lines.join("\n") + "\n");
}

export const HAN = /\p{Script=Han}/u;
/** A unit: one Han character of a verse, `i` = its index among the verse's Han characters (from 0), `s` = UTF-16 offset. */
export type Unit = { ch: number; v: string; i: number; c: string; s: number };
export function units(ch: number): Unit[] {
  const out: Unit[] = [];
  for (const vv of verses(ch)) {
    let i = 0;
    let s = 0;
    for (const c of vv.t) {
      if (HAN.test(c)) out.push({ ch, v: vv.v, i: i++, c, s });
      s += c.length;
    }
  }
  return out;
}
export const allUnits = () => Array.from({ length: CHAPTERS }, (_, k) => units(k + 1)).flat();
/** "ch:v:i", the place of a unit in the record. */
export const at = (u: Unit) => `${u.ch}:${u.v}:${u.i}`;

/**
 * Characters that are not Laozi's text (FORMAT.md, "Skips"): the editor's heading for the second part, which our import
 * joined to the end of chapter 37 ("老子下篇德經（三十八章~八十一章）", Project Gutenberg #24039 prints it on its own
 * lines). Found in step 0; the text is left unchanged (docs/errata/ttc-zh.md).
 */
export const HEADING = "老子下篇德經（三十八章~八十一章）";
export function headingUnits(ch: number): Set<number> {
  const out = new Set<number>();
  if (ch !== 37) return out;
  const t = verses(ch)[0].t;
  const start = t.lastIndexOf(HEADING);
  if (start < 0 || start + HEADING.length !== t.length) return out;
  for (const u of units(ch)) if (u.s >= start) out.add(u.i);
  return out;
}

/* ---------------------------------------------------------------- Unihan */

export type Uni = { kKangXi?: string; kMandarin?: string; kDefinition?: string; kHanyuPinlu?: string; kXHC1983?: string; kHanyuPinyin?: string };
const FIELDS = new Set(["kKangXi", "kMandarin", "kDefinition", "kHanyuPinlu", "kXHC1983", "kHanyuPinyin"]);
export const UNIHAN_DIR = rel("data", "raw", "unihan");
export const UNIHAN_FILES = ["Unihan_DictionaryIndices.txt", "Unihan_Readings.txt"];
let uni: Map<string, Uni> | null = null;
export function unihan(): Map<string, Uni> {
  if (uni) return uni;
  uni = new Map();
  for (const f of UNIHAN_FILES)
    for (const line of readFileSync(path.join(UNIHAN_DIR, f), "utf8").split("\n")) {
      if (!line.startsWith("U+")) continue;
      const [cp, k, v] = line.replace(/\r$/, "").split("\t");
      if (!FIELDS.has(k)) continue;
      const c = String.fromCodePoint(parseInt(cp.slice(2), 16));
      const e = uni.get(c) ?? {};
      (e as Record<string, string>)[k] = v.trim();
      uni.set(c, e);
    }
  return uni;
}

/** The id (FORMAT.md, "Ids"): "KX" + the first kKangXi value ("1262.060"); null when Unihan gives none. */
export function kxId(c: string): string | null {
  const k = unihan().get(c)?.kKangXi?.split(" ")[0];
  return k && /^\d{4}\.\d{2}[01]$/.test(k) ? `KX${k}` : null;
}
export const ID = /^KX\d{4}\.\d{2}[01]$/;
/** Page, position and whether the position is virtual (the character is not printed in the dictionary itself). */
export function kxParts(id: string): { page: number; pos: number; virtual: boolean } {
  const m = /^KX(\d{4})\.(\d{2})([01])$/.exec(id)!;
  return { page: Number(m[1]), pos: Number(m[2]), virtual: m[3] === "1" };
}

const pinyin = /^[a-zü\u0300-\u030c\u00e0-\u01dc]+$/u;
/**
 * The readings shown (FORMAT.md, "Readings"): kMandarin's value(s) first, then any other reading from kHanyuPinlu (by
 * its order), kXHC1983, kHanyuPinyin, each once.
 */
export function readings(c: string): string[] {
  const u = unihan().get(c) ?? {};
  const out: string[] = [];
  const add = (r: string) => {
    const x = r.normalize("NFC").trim();
    if (x && pinyin.test(x.normalize("NFD")) && !out.includes(x)) out.push(x);
  };
  for (const r of (u.kMandarin ?? "").split(" ")) add(r);
  for (const r of (u.kHanyuPinlu ?? "").split(" ")) add(r.replace(/\(\d+\)$/, ""));
  for (const part of (u.kXHC1983 ?? "").split(" ")) add(part.split(":")[1] ?? "");
  for (const part of (u.kHanyuPinyin ?? "").split(" ")) for (const r of (part.split(":")[1] ?? "").split(",")) add(r);
  return out;
}
export const meaning = (c: string) => unihan().get(c)?.kDefinition ?? "";
