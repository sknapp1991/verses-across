/**
 * How right are the machine-aligned Strong's tags? Scores data/strongs/<version> against a hand answer key
 * (scripts/strongs-answer-key.json) and fails if a version we show (src/lib/strongs.ts TAGGED) is under 95%.
 *   npx tsx scripts/test-strongs-key.mts [--dir <folder with <version>/<book>.json>] [--only web,asv]
 *
 * The key: every content word (nouns, verbs, adjectives, adverbs; not pronouns, articles, prepositions, auxiliaries,
 * conjunctions or contractions) of Genesis 1, Psalm 23, John 1 and Romans 8 in the WEB and ASV, and Genesis 1 +
 * Psalm 23 in the BBE (2,467 words). Built Dec 28: first filled from the KJV's hand tagging of the same verse
 * where the same word (light stem) carries one number there; every word the KJV does not share (≈480: "expanse",
 * "formless", "livestock", "testified", ...) answered by hand from the Hebrew/Greek of the verse; then read through.
 * Where two numbers are both defensible ("said" = G3004 / G2036, the Greek tags' two spellings of one verb) the key
 * accepts either. "-" = no original word behind it (a tag there counts as wrong); ambiguous words are left out.
 *
 * Entries marked "h" were answered by hand (not copied from the KJV); their accuracy is printed on its own, since the
 * English realignment learns from the KJV too and the copied part of the key is not independent of it.
 * Measured: accuracy = right / (right + wrong) over keyed words that carry a tag; coverage = tagged / keyed.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TAGGED } from "../src/lib/strongs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n: string) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const dir = path.resolve(arg("--dir") ?? path.join(root, "data", "strongs"));
const key: Record<string, Record<string, [string, string, "h"?][]>> = JSON.parse(readFileSync(path.join(root, "scripts", "strongs-answer-key.json"), "utf8"));
const only = arg("--only")?.split(",");

const words = (t: string) => t.match(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? [];
/** Lower case; English possessive and French elision dropped ("God’s" → god, "l’abîme" → abîme). */
const norm = (w: string) => w.toLowerCase().replace(/['’]s$/, "").replace(/^(l|d|j|m|n|s|t|c|qu)['’]/, "");

export function score(version: string, base = dir) {
  const books = new Map<string, Record<string, [string, ...string[]][]>>();
  let keyed = 0, tagged = 0, right = 0, wrong = 0, handRight = 0, handWrong = 0;
  const misses: string[] = [];
  for (const [ref, entries] of Object.entries(key[version])) {
    const [book, ch, v] = ref.split(":");
    if (!books.has(book)) books.set(book, JSON.parse(readFileSync(path.join(base, version, `${book}.json`), "utf8")));
    // The verse's tags as one list of (word, numbers), multi-word surfaces split.
    const flat: [string, string[]][] = [];
    for (const [s, ...nums] of books.get(book)![`${ch}:${v}`] ?? []) for (const w of words(s)) flat.push([norm(w), nums]);
    const seen = new Map<string, number>();
    for (const [w, ans, hand] of entries) {
      const k = norm(w);
      const nth = seen.get(k) ?? 0;
      seen.set(k, nth + 1);
      const hit = flat.filter(([fw]) => fw === k)[nth];
      if (ans !== "-") keyed++;
      if (!hit) continue;
      tagged++;
      const ok = ans !== "-" && hit[1].some((n) => ans.split("|").includes(n));
      if (hand) ok ? handRight++ : handWrong++;
      if (ok) right++;
      else {
        wrong++;
        if (misses.length < 400) misses.push(`${ref} ${w}: ${hit[1].join("/")} (key ${ans})`);
      }
    }
  }
  return { keyed, tagged, right, wrong, hand: handRight / (handRight + handWrong || 1), handN: handRight + handWrong, accuracy: right / (right + wrong || 1), coverage: tagged / (keyed || 1), misses };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let fails = 0;
  for (const v of Object.keys(key)) {
    if (only && !only.includes(v)) continue;
    const r = score(v);
    const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
    console.log(`${v.padEnd(5)} accuracy ${pct(r.accuracy)} (${r.right} right, ${r.wrong} wrong)  coverage ${pct(r.coverage)} (${r.tagged} of ${r.keyed} keyed words tagged)  hand-answered words only ${pct(r.hand)} of ${r.handN}  ${TAGGED.has(v) ? "shown" : "hidden"}`);
    if (process.argv.includes("--misses")) for (const m of r.misses) console.log(`   ${m}`);
    // every version we show must pass; a hidden one (lsg1910 for now) is only measured
    if (TAGGED.has(v) && r.accuracy < 0.95) {
      fails++;
      console.error(`FAIL ${v} is shown but under 95% (${pct(r.accuracy)})`);
    }
  }
  if (fails) process.exit(1);
  console.log("ok");
}
