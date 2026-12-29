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
 * French (lsg1910, 1,004 words): the same four chapters, Gen 1 / Ps 23 / John 1 / Rom 8 whole (Dec 28). Every entry
 * answered by hand: each content word of the Segond verse read against the verse's Hebrew/Greek words and their
 * Strong's numbers (data/strongs/hebrew|greek, with the lexicon's glosses); where the Greek tags skip a word
 * (John 1:15 κέκραγεν, Rom 8:30 ἐκάλεσεν) the number was taken from the Greek text itself. "-" marks a French word
 * with nothing behind it (Gen 1:16 the second "fit", Rom 8:29 the second "Fils"); quantifiers (tout), être/avoir and
 * words that are only half of a phrase ("rendu" in "rendu témoignage") are left out. Frozen before the French
 * tagger was rewritten; tuned on Gen 1 + John 1 only, Ps 23 + Rom 8 held back as an unseen check.
 *
 * Berean Standard Bible (bsb, Dec 28): the same four chapters, every content word of the BSB verse (same exclusions
 * as above, plus all/every/one/each/there/then/also and the like). Where the same word occurs the same number of times
 * in that verse's WEB, ASV or BBE entries with one answer, that answer was copied (835 words). The rest (211, marked
 * "h") were answered from the verse's Hebrew/Greek and the lexicon by an AI helper (Claude) before it looked at the
 * BSB's tags; no person has reviewed them. Alternates are only those the WEB/ASV/BBE entries accept for the same word
 * ("said" G3004|G2036, "Behold"/"Look" G1492|G3708|G2396), nothing wider. Words the BSB supplies with no original word
 * ("according to its kind": the l- prefix; "John replied" where the Greek has only ἔφη) are left out.
 *   FIRST PASS (frozen, the headline): 1,043 entries (1,041 keyed words + 2 "-"), all tagged: 1,016 right, 27 wrong =
 *   97.4% (BSB_FIRST_PASS below; the tags have changed since, so it is recorded, not recomputed).
 *   AFTER reading those misses, the key was changed: two entries REMOVED (John 1:29 "John" and 1:43 "Jesus": not in the
 *   critical Greek text the BSB translates, so supplied words) and three changed (John 1:18 "Son" = μονογενής G3439,
 *   1:41 "first" = πρῶτον G4412, both the critical text's words where the key had followed the KJV's Greek, the TR; Rom
 *   8:22 "groaning together" = G4959, where the copied WEB answer did not fit the BSB's wording). Now 1,041 entries
 *   (1,039 keyed). Known left as it is: John 1:38 "means" is keyed G2059 (TR) where the critical text has G3177.
 * The BSB is publisher-tagged, so it is not in APPROX.
 *
 * Entries marked "h" were answered by hand (not copied from the KJV); their accuracy is printed on its own, since the
 * English realignment learns from the KJV too and the copied part of the key is not independent of it.
 * Measured: accuracy = right / (right + wrong) over keyed words that carry a tag; coverage = tagged / keyed.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TAGGED } from "../src/lib/strongs";
import { STOP_FR, unElide } from "./realign-strongs";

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

/** The BSB's score on its key as first frozen (Dec 28), before any key entry was changed: see the header. */
export const BSB_FIRST_PASS = { right: 1016, wrong: 27 };

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let fails = 0;
  for (const v of Object.keys(key)) {
    if (only && !only.includes(v)) continue;
    const r = score(v);
    const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
    console.log(`${v.padEnd(5)} accuracy ${pct(r.accuracy)} (${r.right} right, ${r.wrong} wrong)  coverage ${pct(r.coverage)} (${r.tagged} of ${r.keyed} keyed words tagged)  hand-answered words only ${pct(r.hand)} of ${r.handN}  ${TAGGED.has(v) ? "shown" : "hidden"}`);
    if (process.argv.includes("--misses")) for (const m of r.misses) console.log(`   ${m}`);
    if (v === "bsb")
      console.log(`      bsb first pass (frozen, the headline): accuracy ${pct(BSB_FIRST_PASS.right / (BSB_FIRST_PASS.right + BSB_FIRST_PASS.wrong))} (${BSB_FIRST_PASS.right} right, ${BSB_FIRST_PASS.wrong} wrong of ${BSB_FIRST_PASS.right + BSB_FIRST_PASS.wrong}); the line above is the corrected key on today's tags`);
    // every version we show must pass; a hidden one is only measured
    if (TAGGED.has(v) && r.accuracy < 0.95) {
      fails++;
      console.error(`FAIL ${v} is shown but under 95% (${pct(r.accuracy)})`);
    }
  }
  // French grammar words (je, mon, ma, tu, le, est, ...) never carry a number (Ps 23:1 "je", "mon" were H3068, the LORD)
  if (!only || only.includes("lsg1910")) {
    const fr = path.join(dir, "lsg1910");
    let grammar = 0;
    const seen: string[] = [];
    for (const f of readdirSync(fr).filter((x) => x.endsWith(".json"))) {
      const tags: Record<string, [string, ...string[]][]> = JSON.parse(readFileSync(path.join(fr, f), "utf8"));
      for (const [k, list] of Object.entries(tags))
        for (const [s] of list)
          for (const w of words(s))
            if (STOP_FR.has(unElide(w).toLowerCase())) {
              grammar++;
              if (seen.length < 5) seen.push(`${f} ${k} ${w}`);
            }
    }
    const ps23 = JSON.parse(readFileSync(path.join(fr, "psa.json"), "utf8"))["23:1"] as [string, ...string[]][];
    const lord = ps23.filter(([, ...n]) => n.includes("H3068")).map(([s]) => s);
    console.log(`lsg1910 grammar words carrying a number: ${grammar}${seen.length ? ` (${seen.join(", ")})` : ""}; Ps 23:1 H3068 on: ${lord.join(", ")}`);
    if (grammar || lord.join() !== "Éternel") {
      fails++;
      console.error("FAIL lsg1910: a French grammar word carries a number, or Ps 23:1's H3068 is not only on Éternel");
    }
  }
  if (fails) process.exit(1);
  console.log("ok");
}
