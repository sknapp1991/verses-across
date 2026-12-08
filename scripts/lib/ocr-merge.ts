/**
 * Two OCR readings of the same scan → one better reading. Used by scripts/import-diodorus.ts, whose only OCR
 * (archive.org's, of a worn Google scan) gets about one word in twenty wrong: a second, independent reading
 * (Windows' built-in OCR engine, run on the scan's page images by scripts/windows-ocr.ps1) makes different mistakes,
 * so where the two disagree, the one that is an English word (or a name both readings spell the same way elsewhere)
 * is taken; where both are words, the one that fits its neighbours better in a large English corpus is taken, and
 * only on clear evidence.
 *
 * alignTokens: the two token streams are lined up by unique three-word anchors (longest increasing run), then
 * the short stretches between anchors word by word (Needleman–Wunsch), so a whole book aligns in seconds.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ROOT } from "./world";
import { scanCorpus } from "./word-corpus";

/** A word's comparison key: lower case, letters only (æ → ae). */
export const keyOf = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/[^a-z]/g, "");

export function lev(a: string, b: string, max = 99): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Every English word in the site's texts with its count (keys as keyOf), cached in the temp folder. */
export async function englishVocab(): Promise<Map<string, number>> {
  const cache = path.join(os.tmpdir(), "ocr-merge-en-vocab.json");
  if (existsSync(cache)) return new Map(JSON.parse(readFileSync(cache, "utf8")) as [string, number][]);
  const en = (await scanCorpus(["en"])).get("en") ?? new Map<string, number>();
  const out = new Map<string, number>();
  for (const [w, n] of en) {
    for (const part of w.split("'")) {
      const k = keyOf(part);
      if (k) out.set(k, (out.get(k) ?? 0) + n);
    }
  }
  writeFileSync(cache, JSON.stringify([...out]));
  return out;
}

/**
 * Word pairs ("a b", keys) from a fixed set of older English prose in data/texts (history, travel, scripture,
 * novels of Booth's century), counting only pairs that contain one of `wanted`.
 */
export const CONTEXT_CORPUS = [
  "josephus/whiston",
  "pausanias/jones",
  "apollodorus/frazer",
  "bible/kjv",
  "ante-nicene-fathers",
  "lit-history-of-the-peloponnesian-war",
  "lit-history-of-tom-jones-a-foundling",
  "lit-gallic-wars",
  "tetrabiblos",
  "star-names",
];
export async function pairCounts(wanted: Set<string>): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const walk = async (dir: string): Promise<string[]> => {
    const ents = await readdir(dir, { withFileTypes: true }).catch(() => []);
    const files: string[] = [];
    for (const e of ents) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) files.push(...(await walk(p)));
      else if (e.name.endsWith(".json")) files.push(p);
    }
    return files;
  };
  for (const rel of CONTEXT_CORPUS) {
    for (const f of await walk(path.join(ROOT, "data", "texts", rel))) {
      const c = JSON.parse(await readFile(f, "utf8")) as { verses?: { t?: string }[] };
      for (const v of c.verses ?? []) {
        const ks = (v.t ?? "").split(/\s+/).map(keyOf);
        for (let i = 0; i + 1 < ks.length; i++) {
          if (!ks[i] || !ks[i + 1]) continue;
          if (wanted.has(ks[i]) || wanted.has(ks[i + 1])) {
            const p = `${ks[i]} ${ks[i + 1]}`;
            out.set(p, (out.get(p) ?? 0) + 1);
          }
        }
      }
    }
  }
  return out;
}

/** Longest strictly increasing subsequence of pairs [a, b] (already sorted by a) by b. */
function lis(pairs: [number, number][]): [number, number][] {
  const tails: number[] = [];
  const prev = new Int32Array(pairs.length).fill(-1);
  for (let k = 0; k < pairs.length; k++) {
    const b = pairs[k][1];
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pairs[tails[mid]][1] < b) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) prev[k] = tails[lo - 1];
    tails[lo] = k;
  }
  const out: [number, number][] = [];
  for (let k = tails.length ? tails[tails.length - 1] : -1; k >= 0; k = prev[k]) out.push(pairs[k]);
  return out.reverse();
}

/** Pairs of positions with a unique n-gram (keys) in both ranges. */
function uniqueAnchors(A: string[], a0: number, a1: number, B: string[], b0: number, b1: number, n: number, minLen: number): [number, number][] {
  const gram = (X: string[], i: number) => {
    const g = X.slice(i, i + n);
    return g.every(Boolean) && g.join("").length >= minLen ? g.join(" ") : "";
  };
  const ca = new Map<string, number>();
  for (let i = a0; i + n <= a1; i++) {
    const g = gram(A, i);
    if (g) ca.set(g, ca.has(g) ? -1 : i);
  }
  const cb = new Map<string, number>();
  for (let j = b0; j + n <= b1; j++) {
    const g = gram(B, j);
    if (g && ca.has(g) && ca.get(g)! >= 0) cb.set(g, cb.has(g) ? -1 : j);
  }
  const pairs: [number, number][] = [];
  for (const [g, j] of cb) if (j >= 0) pairs.push([ca.get(g)!, j]);
  pairs.sort((x, y) => x[0] - y[0]);
  return lis(pairs);
}

/** Word-by-word alignment of two short ranges; writes map[i] = j for aligned (equal or similar) pairs. */
function dp(A: string[], a0: number, a1: number, B: string[], b0: number, b1: number, map: Int32Array) {
  const n = a1 - a0;
  const m = b1 - b0;
  if (!n || !m) return;
  const W = m + 1;
  const S = new Float64Array((n + 1) * W);
  const T = new Uint8Array((n + 1) * W); // 1 diag, 2 up (skip A), 3 left (skip B)
  const GAP = -1;
  const pairScore = (x: string, y: string) => {
    if (x === y) return 2;
    if (!x || !y) return -1;
    const L = Math.max(x.length, y.length);
    const d = lev(x, y, Math.ceil(L / 2));
    return d <= L / 2 ? 0.5 : -1.5;
  };
  for (let i = 1; i <= n; i++) {
    S[i * W] = i * GAP;
    T[i * W] = 2;
  }
  for (let j = 1; j <= m; j++) {
    S[j] = j * GAP;
    T[j] = 3;
  }
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const d = S[(i - 1) * W + j - 1] + pairScore(A[a0 + i - 1], B[b0 + j - 1]);
      const u = S[(i - 1) * W + j] + GAP;
      const l = S[i * W + j - 1] + GAP;
      const best = Math.max(d, u, l);
      S[i * W + j] = best;
      T[i * W + j] = best === d ? 1 : best === u ? 2 : 3;
    }
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const t = T[i * W + j];
    if (t === 1) {
      if (pairScore(A[a0 + i - 1], B[b0 + j - 1]) > -1) map[a0 + i - 1] = b0 + j - 1;
      i--;
      j--;
    } else if (t === 2) i--;
    else j--;
  }
}

function alignRange(A: string[], a0: number, a1: number, B: string[], b0: number, b1: number, map: Int32Array, depth: number) {
  if (a1 <= a0 || b1 <= b0) return;
  if ((a1 - a0) * (b1 - b0) <= 160000 || depth > 4) {
    if ((a1 - a0) * (b1 - b0) <= 4000000) dp(A, a0, a1, B, b0, b1, map);
    return;
  }
  // bigger: anchor on unique trigrams, then bigrams, then single long words, and recurse into the gaps
  const tries: [number, number][] = [
    [3, 8],
    [2, 6],
    [1, 5],
  ];
  for (const [n, minLen] of tries) {
    const anchors = uniqueAnchors(A, a0, a1, B, b0, b1, n, minLen);
    if (!anchors.length) continue;
    let pa = a0;
    let pb = b0;
    for (const [i, j] of anchors) {
      if (i < pa || j < pb) continue;
      alignRange(A, pa, i, B, pb, j, map, depth + 1);
      for (let k = 0; k < n; k++) map[i + k] = j + k;
      pa = i + n;
      pb = j + n;
    }
    alignRange(A, pa, a1, B, pb, b1, map, depth + 1);
    return;
  }
  if ((a1 - a0) * (b1 - b0) <= 4000000) dp(A, a0, a1, B, b0, b1, map);
}

/** For each key in A, the index of the aligned key in B, or -1. */
export function alignTokens(A: string[], B: string[]): Int32Array {
  const map = new Int32Array(A.length).fill(-1);
  alignRange(A, 0, A.length, B, 0, B.length, map, 0);
  return map;
}
