/**
 * Quran word by word, check (a) (docs/quran-word-by-word-plan.md section 5): read each verse's glosses in order and
 * compare them with the public-domain English: Pickthall (1930) first, Rodwell (1861) and Sale (1734) as second
 * witnesses. A word-level test, not understanding: it FLAGS verses for a person (or the second reader) to look at.
 *
 * Per verse:
 *  - missing:     Pickthall's content words that no gloss carries (by stem or a general synonym), e.g. a dropped word
 *  - unsupported: gloss content words that none of the three translations has (a wrong or added meaning)
 *  - agreed:      content words at least two of the three translations carry and no gloss does (dropped meaning)
 *  - negation:    the number of negatives (not, no, nor, none, never…) in the glosses matches no translation's count
 *  - persons:     a pronoun's person in the glosses (I, we, you, he/she/it, they) that no translation has
 *  - name:        a word with the name Allah (ٱللَّه, لِلَّهِ…) not glossed "Allah", or "God" used for it
 * A verse is flagged if it has any unsupported word, a negation or name problem, or carries under half of Pickthall's
 * content words. The synonym table is general English (archaic forms, thesaurus pairs), written once; it is not tuned
 * per verse, and the planted-error test (test-planted.mts) checks that it doesn't hide real mistakes.
 *   npx tsx scripts/quran-words/check-meaning.mts [surah …]      (default: every glossed surah)
 */
import { bare, ENGLISH, glossSurahs, loadEnglish, loadGlosses, type GlossFile } from "./lib.mjs";
import { loadReview, type Review } from "./check-consistency.mjs";

const STOP = new Set(
  (
    "a an the and or of to in on at for from by with as is are was were be been being it its this that these those " +
    "which who whom whose what when he him his she her they them their we us our i me my you your thee thou thy thine ye " +
    "hath hast doth dost art shall will would should unto upon o say saith said all any some there here than then so " +
    "such also even only alone very do does did done have has had not no nor none never verily lo behold"
  ).split(" "),
);
const NEG = /\b(not|no|nor|none|never|neither|nothing|nobody|without|other than)\b/;
/** General English equivalences (archaic → modern, common thesaurus pairs), applied to both sides. */
const SYN: Record<string, string> = {
  mankind: "people", men: "people", humankind: "people", man: "people", human: "people", folk: "people",
  owner: "master", possessor: "master", sovereign: "king", ruler: "king", monarch: "king",
  beneficent: "merciful", compassionate: "merciful", mercy: "merciful", clement: "merciful",
  mischief: "evil", mischiefs: "evil", harm: "evil", wickedness: "evil",
  path: "way", road: "way", straight: "right", direct: "right",
  favour: "favor", gracious: "favor", graciou: "favor", favoured: "favor", favored: "favor", bounty: "favor", blessed: "favor", grace: "favor",
  anger: "wrath", angry: "wrath", incensed: "wrath", incens: "wrath", indignation: "wrath", displeasure: "wrath",
  astray: "stray", err: "stray", erring: "stray", wander: "stray",
  refuge: "refuge", shelter: "refuge", protection: "refuge",
  dawn: "daybreak", morning: "daybreak", daybreak: "daybreak",
  envier: "envy", envious: "envy", envieth: "envy", envies: "envy",
  witchcraft: "sorcery", witch: "sorcery", sorcerer: "sorcery", enchanter: "sorcery", magic: "sorcery",
  breast: "heart", bosom: "heart", chest: "heart",
  judgment: "judgment", judgement: "judgment", reckoning: "judgment", requital: "judgment", recompense: "judgment",
  worship: "worship", serve: "worship", adore: "worship",
  help: "help", aid: "help", assistance: "help", succour: "help", succor: "help",
  begetteth: "beget", begot: "beget", begotten: "beget", begets: "beget",
  equal: "equal", comparable: "equal", like: "equal", peer: "equal",
  one: "one", only: "one",
  whisperer: "whisper", whispereth: "whisper", whispers: "whisper", whispering: "whisper",
  darkness: "dark", darkens: "dark", night: "dark",
  creation: "create", created: "create", creature: "create", made: "create",
  jinns: "jinn", genii: "jinn", djinn: "jinn",
};
function stem(w: string): string {
  let x = w.toLowerCase().replace(/[^a-z]/g, "");
  if (SYN[x]) return SYN[x];
  for (const [re, to] of [
    [/eth$/, ""], [/est$/, ""], [/ies$/, "y"], [/ied$/, "y"], [/ing$/, ""], [/ed$/, ""], [/es$/, ""], [/s$/, ""], [/ly$/, ""],
  ] as [RegExp, string][]) {
    if (re.test(x) && x.length - x.replace(re, to).length < x.length - 2) {
      x = x.replace(re, to);
      break;
    }
  }
  return SYN[x] ?? x;
}
const content = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem)
    .filter((w) => w.length > 1);

export type VerseReport = { ref: string; flagged: boolean; coverage: number; missing: string[]; agreed: string[]; unsupported: string[]; negation: string; name: string[]; persons: string[] };

/** Who is speaking or spoken to: a gloss pronoun's person must be in at least one translation of the verse. */
const PERSON: [string, RegExp][] = [
  ["I", /\b(i|me|my|mine|myself)\b/],
  ["we", /\b(we|us|our|ours)\b/],
  ["you", /\b(you|your|yours|thou|thee|thy|thine|ye)\b/],
  ["he/she/it", /\b(he|him|his|she|her|it|its)\b/],
  ["they", /\b(they|them|their|theirs)\b/],
];

const NEG_ALL = new RegExp(NEG.source, "g");
const negatives = (t: string) => (t.toLowerCase().match(NEG_ALL) ?? []).length;
/** A word carrying the name: ٱللَّه, لِلَّهِ, بِٱللَّهِ, وَٱللَّهُ, تَٱللَّهِ, ٱللَّهُمَّ (not ٱللَّهْو, "amusement"). */
export const hasName = (ar: string) => {
  const sk = bare(ar).replace(/[\u064B-\u0652\u0670\u0640]/g, "");
  return /^[وفبت]?ٱللهم?$/.test(sk) || /^[وف]?لله$/.test(sk);
};

export function checkMeaning(g: GlossFile, english: Record<string, Record<string, string>> = loadAllEnglish(g.surah)): VerseReport[] {
  const out: VerseReport[] = [];
  for (const [v, ws] of Object.entries(g.verses)) {
    const ref = `${g.surah}:${v}`;
    const glossText = ws.map((w) => w[1]).join(" ");
    const gl = new Set(content(glossText));
    const pick = english.pickthall?.[v] ?? "";
    const pw = [...new Set(content(pick))];
    const texts = ENGLISH.map((e) => english[e]?.[v] ?? "").filter(Boolean);
    const sets = texts.map((t) => new Set(content(t)));
    const witnesses = new Set(sets.flatMap((x) => [...x]));
    const missing = pw.filter((w) => !gl.has(w));
    // meaning at least two of the translations carry that no gloss does
    const agreed = [...witnesses].filter((w) => w !== "allah" && w !== "god" && !gl.has(w) && sets.filter((x) => x.has(w)).length >= 2);
    // (words in brackets are English additions, so only the words outside them must be in a translation)
    const outside = new Set(content(ws.map((w) => w[1].replace(/\([^)]*\)/g, " ")).join(" ")));
    const unsupported = [...outside].filter((w) => w !== "allah" && !witnesses.has(w));
    const coverage = pw.length ? (pw.length - missing.length) / pw.length : 1;
    // how many negatives: the glosses must match at least one translation's count
    const negG = negatives(glossText);
    const negW = texts.map(negatives);
    const negation = texts.length && !negW.includes(negG) ? `the glosses have ${negG} negative${negG === 1 ? "" : "s"}, the translations ${negW.join("/")}` : "";
    const name: string[] = [];
    for (const w of ws) {
      if (hasName(w[0]) && !/\bAllah\b/.test(w[1])) name.push(`"${w[0]}" should be glossed with "Allah" (got "${w[1]}")`);
      if (hasName(w[0]) && /\bGod\b/.test(w[1])) name.push(`"${w[0]}": the name is kept as "Allah", not "God"`);
    }
    const persons = texts.length ? PERSON.filter(([, re]) => re.test(glossText.toLowerCase()) && !texts.some((t) => re.test(t.toLowerCase()))).map(([p]) => p) : [];
    const flagged = !!(unsupported.length || agreed.length || negation || name.length || persons.length || (pick && coverage < 0.5));
    out.push({ ref, flagged, coverage, missing, agreed, unsupported, negation, name, persons });
  }
  return out;
}
/** What a flagged verse still has open after data/quran-words/review.json (accepted words, "low-coverage"). */
export function openFlags(r: VerseReport, review: Review = {}): string[] {
  const acc = new Set(review.verses?.[r.ref]?.accept ?? []);
  return [
    ...r.unsupported.filter((w) => !acc.has(w)).map((w) => `not in any translation: ${w}`),
    ...r.agreed.filter((w) => !acc.has(`-${w}`)).map((w) => `in 2+ translations, not in the glosses: ${w}`),
    r.negation,
    ...r.name,
    ...r.persons.filter((p) => !acc.has(`person:${p}`)).map((p) => `the glosses say "${p}", no translation does`),
    r.coverage < 0.5 && !acc.has("low-coverage") ? `carries ${Math.round(r.coverage * 100)}% of Pickthall's words (missing: ${r.missing.join(", ")})` : "",
  ].filter(Boolean);
}
export function loadAllEnglish(surah: number): Record<string, Record<string, string>> {
  return Object.fromEntries(ENGLISH.map((e) => [e, loadEnglish(e, surah)]));
}

if (process.argv[1] && /check-meaning\.mts$/.test(process.argv[1])) {
  const args = process.argv.slice(2).map(Number).filter(Boolean);
  const surahs = args.length ? args : glossSurahs();
  const review = loadReview();
  let n = 0;
  let f = 0;
  let open = 0;
  let cov = 0;
  for (const s of surahs) {
    for (const r of checkMeaning(loadGlosses(s))) {
      n++;
      cov += r.coverage;
      if (!r.flagged) continue;
      f++;
      const left = openFlags(r, review);
      if (left.length) open++;
      console.log(`${left.length ? "FLAG    " : "reviewed"} ${r.ref}  ${left.length ? left.join("; ") : review.verses?.[r.ref]?.why ?? ""}`);
    }
  }
  console.log(`check (a) meaning: ${n} verses, ${f} flagged, ${open} still open after review.json; average coverage of Pickthall's content words ${Math.round((cov / Math.max(1, n)) * 100)}%`);
  if (open) process.exitCode = 1;
}
