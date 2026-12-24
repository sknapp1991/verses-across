/**
 * Word journeys V2, "Word family" (docs/word-journeys-v2.md): the words Strong's dictionary (1890, public domain,
 * public/lexicon) says are built from each word, the reverse of its own "from H2616" notes, so a journey can list
 * "Words built from it" without downloading the whole dictionary. Only words that occur in the Hebrew OT / Greek NT
 * (they have a Word journey) are listed.
 *
 *   npx tsx scripts/build-word-family.mts   public/lexicon + public/word-journeys/{H,G}.json → public/word-journeys/family/<H|G><n/200>.json
 *
 * A child is listed under a parent when the parent's number is in the child's derivation and not only after
 * "compare" (Strong's "compare" points to a look-alike, not a source). Shards follow the lexicon's (number / 200), so
 * a journey loads one small file. Format: { "H2616": [["H2617", "חֶסֶד", "chesed", "kindness", 241], …] } (plain
 * numbers, four digits; most used first).
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public", "word-journeys", "family");

type LexEntry = { deriv?: string };
const lex: Record<string, LexEntry> = {};
for (const f of readdirSync(path.join(ROOT, "public", "lexicon"))) Object.assign(lex, JSON.parse(readFileSync(path.join(ROOT, "public", "lexicon", f), "utf8")));

/** Words with a journey, from the search index: plain number → [lemma, transliteration, first gloss, verses]. */
const words = new Map<string, [string, string, string, number]>();
for (const l of ["H", "G"]) {
  const rows = JSON.parse(readFileSync(path.join(ROOT, "public", "word-journeys", `${l}.json`), "utf8")) as [string, string, string, string, number][];
  for (const [base, lemma, translit, glosses, n] of rows) words.set(base, [lemma, translit, glosses.split("|")[0] ?? "", n]);
}
const four = (n: string) => n[0] + n.slice(1).padStart(4, "0");

/** The numbers a derivation names as sources (the part before any "compare"). */
export function sourcesOf(deriv: string): string[] {
  const head = deriv.split(/\bcompare\b/i)[0];
  return [...new Set((head.match(/[HG]\d+/g) ?? []).map(four))];
}

const kids = new Map<string, string[]>();
let links = 0;
for (const [num, e] of Object.entries(lex)) {
  if (!/^[HG]\d+$/.test(num) || !e.deriv) continue;
  const child = four(num);
  if (!words.has(child)) continue;
  for (const parent of sourcesOf(e.deriv)) {
    if (parent === child || !words.has(parent)) continue;
    let k = kids.get(parent);
    if (!k) kids.set(parent, (k = []));
    if (!k.includes(child)) {
      k.push(child);
      links++;
    }
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const shards = new Map<string, Record<string, unknown[]>>();
for (const [parent, list] of kids) {
  const shard = `${parent[0]}${Math.floor(parseInt(parent.slice(1), 10) / 200)}`;
  let s = shards.get(shard);
  if (!s) shards.set(shard, (s = {}));
  s[parent] = list.map((c) => [c, ...words.get(c)!]).sort((a, b) => (b[4] as number) - (a[4] as number));
}
let bytes = 0;
for (const [name, s] of shards) {
  const body = JSON.stringify(s);
  bytes += body.length;
  writeFileSync(path.join(OUT, `${name}.json`), body);
}
console.log(`word family: ${kids.size} parents, ${links} links, ${shards.size} shards, ${(bytes / 1024).toFixed(0)} KB → ${path.relative(ROOT, OUT)}`);
