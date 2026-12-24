/**
 * Quran word by word: do the checks catch real mistakes? (docs/quran-word-by-word-plan.md section 5, the control.)
 * Plants errors one at a time into copies of the glosses, runs check (a) meaning and check (b) consistency, and
 * counts an error as caught when the verse gets a NEW open flag (a) or a new CONFLICT / STYLE finding (b) that the
 * clean glosses don't have. Also reports the clean false-flag rate.
 *
 * Pass bar, frozen before the first run (Dec 24): negation dropped / added, antonym, wrong word from elsewhere and
 * "God" for Allah must each be caught at least 90% of the time. Two kinds are reported without a bar, because a check
 * that compares words (not word order) can't be expected to see them: two glosses swapped inside a verse, and a gloss
 * replaced by an empty filler ("(it)").
 *   npx tsx scripts/quran-words/test-planted.mts [--seed N]   (another seed: a fresh draw of the random kinds)
 */
import { checkConsistency, loadReview, type Finding } from "./check-consistency.mjs";
import { checkMeaning, loadAllEnglish, openFlags } from "./check-meaning.mjs";
import { glossSurahs, loadGlosses, type GlossFile } from "./lib.mjs";

const review = loadReview();
const clean = glossSurahs().map((s) => loadGlosses(s));
const english = new Map(clean.map((g) => [g.surah, loadAllEnglish(g.surah)]));
const key = (f: Finding) => `${f.kind}|${f.form}|${f.detail}`;
const cleanB = new Set(checkConsistency(clean, review).map(key));
const cleanA = new Map<string, Set<string>>();
for (const g of clean) for (const r of checkMeaning(g, english.get(g.surah))) cleanA.set(r.ref, new Set(openFlags(r, review)));

// a small fixed-seed random (so the run is the same every time)
const seedArg = process.argv.indexOf("--seed");
let seed = seedArg > 0 ? Number(process.argv[seedArg + 1]) : 20261224;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];

type Plant = { kind: string; surah: number; verse: string; word: number; to: string; swapWith?: number; desc: string };
const plants: Plant[] = [];
const all = clean.flatMap((g) => Object.entries(g.verses).flatMap(([v, ws]) => ws.map((w, i) => ({ surah: g.surah, verse: v, word: i, ar: w[0], gloss: w[1] }))));

// 1. negation dropped: every gloss with "not"
for (const w of all.filter((x) => /\bnot\b/.test(x.gloss)))
  plants.push({ kind: "negation dropped", ...w, to: w.gloss.replace(/\s*\bnot\b\s*/, " ").trim() || "and", desc: `"${w.gloss}" → without "not"` });
// 2. negation added: verbs (glosses that start with a pronoun + verb)
for (const w of all.filter((x) => /^(we|I|he|you|it) \w+/.test(x.gloss) && !/\bnot\b/.test(x.gloss)))
  plants.push({ kind: "negation added", ...w, to: w.gloss.replace(/^(we|I|he|you|it) /, "$1 did not "), desc: `"${w.gloss}" → with "did not"` });
// 3. antonyms: the opposite meaning for a content word
const OPP: Record<string, string> = {
  Merciful: "Cruel", "All-Merciful": "All-Cruel", praise: "blame", Lord: "servant", worlds: "nothing", Master: "Slave", judgment: "pardon",
  worship: "despise", help: "harm", guide: "mislead", straight: "crooked", favored: "cursed", anger: "approval", astray: "aright",
  one: "many", begot: "had children", equal: "inferior", refuge: "danger", daybreak: "sunset", evil: "good", created: "destroyed",
  darkness: "light", settles: "lifts", knots: "flowers", envier: "well-wisher", envies: "rejoices", King: "subject", whisperer: "herald",
  whispers: "shouts", breasts: "feet", jinn: "angels", mankind: "beasts", path: "wall", name: "absence",
};
for (const w of all) {
  const k = Object.keys(OPP).find((x) => new RegExp(`(^|[^A-Za-z-])${x}($|[^A-Za-z-])`).test(w.gloss));
  if (k) plants.push({ kind: "antonym", ...w, to: w.gloss.replace(k, OPP[k]), desc: `"${w.gloss}" → "${w.gloss.replace(k, OPP[k])}"` });
}
// 4. wrong word: a gloss taken from another surah's word
for (let n = 0; n < 15; n++) {
  const w = pick(all);
  const donor = pick(all.filter((x) => x.surah !== w.surah && x.gloss !== w.gloss && !/Allah/.test(x.gloss)));
  plants.push({ kind: "wrong word", ...w, to: donor.gloss, desc: `"${w.gloss}" → "${donor.gloss}"` });
}
// 5. the name changed
for (const w of all.filter((x) => /Allah/.test(x.gloss))) plants.push({ kind: "God for Allah", ...w, to: w.gloss.replace("Allah", "God"), desc: `"${w.gloss}" → "God"` });
// 6. two glosses swapped in a verse (no bar)
for (let n = 0; n < 10; n++) {
  const g = pick(clean);
  const v = pick(Object.keys(g.verses).filter((x) => g.verses[x].length > 2));
  const i = Math.floor(rnd() * g.verses[v].length);
  let j = Math.floor(rnd() * g.verses[v].length);
  if (j === i) j = (i + 1) % g.verses[v].length;
  if (g.verses[v][i][1] === g.verses[v][j][1]) continue;
  plants.push({ kind: "swap (no bar)", surah: g.surah, verse: v, word: i, swapWith: j, to: "", desc: `swap words ${i + 1} and ${j + 1}` });
}
// 7. a gloss emptied to a filler (no bar)
for (let n = 0; n < 10; n++) {
  const w = pick(all);
  plants.push({ kind: "filler (no bar)", ...w, to: "(it)", desc: `"${w.gloss}" → "(it)"` });
}

const results = new Map<string, { n: number; caught: number; missed: string[] }>();
for (const p of plants) {
  const files: GlossFile[] = JSON.parse(JSON.stringify(clean));
  const g = files.find((x) => x.surah === p.surah)!;
  const ws = g.verses[p.verse];
  if (p.swapWith !== undefined) {
    const t = ws[p.word][1];
    ws[p.word][1] = ws[p.swapWith][1];
    ws[p.swapWith][1] = t;
  } else ws[p.word][1] = p.to;
  const ref = `${p.surah}:${p.verse}`;
  const before = cleanA.get(ref) ?? new Set<string>();
  const a = checkMeaning(g, english.get(g.surah)).find((r) => r.ref === ref)!;
  const newA = openFlags(a, review).filter((x) => !before.has(x));
  const newB = checkConsistency(files, review).filter((f) => f.kind !== "info" && !cleanB.has(key(f)));
  const caught = newA.length > 0 || newB.length > 0;
  const r = results.get(p.kind) ?? { n: 0, caught: 0, missed: [] };
  r.n++;
  if (caught) r.caught++;
  else r.missed.push(`${ref} ${p.desc}`);
  results.set(p.kind, r);
}

// clean false flags: verses flagged before review (what a reader has to look at)
let flaggedClean = 0;
let verses = 0;
for (const g of clean)
  for (const r of checkMeaning(g, english.get(g.surah))) {
    verses++;
    if (r.flagged) flaggedClean++;
  }

let fails = 0;
let total = 0;
let caughtAll = 0;
console.log("kind                 caught");
for (const [k, r] of results) {
  total += r.n;
  caughtAll += r.caught;
  const rate = r.caught / r.n;
  const barred = !k.includes("no bar");
  const ok = !barred || rate >= 0.9;
  if (!ok) fails++;
  console.log(`${k.padEnd(20)} ${r.caught}/${r.n} (${Math.round(rate * 100)}%)${barred ? (ok ? "" : "  FAIL: under the 90% bar") : ""}`);
  for (const m of r.missed) console.log(`    missed: ${m}`);
}
console.log(`all planted errors: ${caughtAll}/${total} caught (${Math.round((caughtAll / total) * 100)}%)`);
console.log(`clean glosses: ${flaggedClean}/${verses} verses flagged before review (each one looked at and recorded in review.json)`);
if (fails) process.exit(1);
