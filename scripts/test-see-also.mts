/**
 * Checks for the reference entries' "See also" (data/kb/see-also.json, built offline by scripts/kb/see-also.py;
 * shown by src/app/ref/[slug]/page.tsx).
 * Run: npx tsx scripts/test-see-also.mts
 *
 *  - the shape: v 1, the pinned model and revision, k, two thresholds, slug → [[slug, score], ...]
 *  - every slug (keys and neighbours) is a /ref entry in public/ref/index.json, with its entry in its shard
 *  - no entry lists itself, a neighbour twice, or an entry it already links to (a /ref/<slug> href)
 *  - at most k neighbours, scores best first, at or above the threshold for the pair (two places, or the rest)
 *  - no empty lists (an entry with none is left out, so the page hides the row)
 *  - the page reads the file and renders nothing when an entry has no neighbours
 *  - small enough to ship (under 50 KB)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { REF_SLUG, type RefEntry, type RefIndex, type RefSeeAlso, type RefShard } from "../src/lib/ref";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
}
const read = <T,>(p: string): T => JSON.parse(readFileSync(p, "utf8")) as T;

const FILE = process.env.SEE_ALSO_FILE ?? "data/kb/see-also.json"; // another file only to plant faults
const data = read<RefSeeAlso>(FILE);
const index = read<RefIndex>("public/ref/index.json");
const kind = new Map(index.rows.map((r) => [r.s, r.k]));
const all: Record<string, RefEntry> = {};
for (const f of readdirSync("public/ref/e")) Object.assign(all, read<RefShard>(`public/ref/e/${f}`));

/* ---------- shape ---------- */
check("version", data.v, 1);
check("model pinned", data.model, "BAAI/bge-base-en-v1.5");
check("revision pinned", /^[0-9a-f]{40}$/.test(data.revision), true);
check("k is 5", data.k, 5);
check("thresholds", [typeof data.threshold.place, typeof data.threshold.other], ["number", "number"]);
check("thresholds sane", data.threshold.place >= 0.7 && data.threshold.place <= 0.95 && data.threshold.other >= 0.65 && data.threshold.other <= 0.95, true);
check("only known keys", Object.keys(data).sort(), ["k", "model", "n", "revision", "threshold", "v"]);

const bad: Record<string, string[]> = { shape: [], keySlug: [], nbSlug: [], self: [], dup: [], linked: [], tooMany: [], order: [], threshold: [], empty: [], shard: [] };
let links = 0;
for (const [s, row] of Object.entries(data.n)) {
  if (!REF_SLUG.test(s) || !kind.has(s)) bad.keySlug.push(s);
  if (!all[s] || all[s].slug !== s) bad.shard.push(s);
  if (!Array.isArray(row)) {
    bad.shape.push(s);
    continue;
  }
  if (!row.length) bad.empty.push(s);
  if (row.length > data.k) bad.tooMany.push(s);
  const e = all[s];
  const linked = new Set<string>();
  if (e) {
    const groups = [e.works, e.links.articles, e.links.themes, e.links.paths, e.links.doorways];
    for (const g of groups) for (const l of g) {
      const m = /^\/ref\/([a-z0-9][a-z0-9-]*)/.exec(l.href);
      if (m) linked.add(m[1]);
    }
  }
  const seen = new Set<string>();
  let prev = Infinity;
  for (const pair of row) {
    links++;
    if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== "string" || typeof pair[1] !== "number") {
      bad.shape.push(`${s}:${JSON.stringify(pair)}`);
      continue;
    }
    const [t, score] = pair;
    if (!kind.has(t) || !all[t]) bad.nbSlug.push(`${s}→${t}`);
    if (t === s) bad.self.push(s);
    if (seen.has(t)) bad.dup.push(`${s}→${t}`);
    seen.add(t);
    if (linked.has(t)) bad.linked.push(`${s}→${t}`);
    if (score > prev) bad.order.push(s);
    prev = score;
    const min = kind.get(s) === "place" && kind.get(t) === "place" ? data.threshold.place : data.threshold.other;
    if (!(score >= min && score <= 1)) bad.threshold.push(`${s}→${t}:${score}`);
    if (Math.round(score * 1000) / 1000 !== score) bad.shape.push(`${s}→${t}: score not rounded`);
  }
}
for (const [k, v] of Object.entries(bad)) check(`no ${k} problems`, v, []);
check("some entries have neighbours", Object.keys(data.n).length > 20, true);
check("links counted", links > 0, true);

/* ---------- size ---------- */
const size = statSync(FILE).size;
check("under 50 KB", size < 50_000, true);

/* ---------- the page ---------- */
const page = readFileSync("src/app/ref/[slug]/page.tsx", "utf8");
check("page imports the file", page.indexOf('data/kb/see-also.json"') >= 0, true);
check("page hides an empty row", /if \(!rows\.length\) return null;/.test(page), true);
check("page targets are 44px", /min-h-11/.test(page), true);
check("page is server-only (no client directive)", /^\s*["']use client["']/m.test(page), false);
check("no newer web APIs", /\.at\(|findLast|structuredClone|:has\(/.test(page), false);

console.log(`see also: ${Object.keys(data.n).length} entries with neighbours, ${links} links, ${size} bytes`);
console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
