/**
 * Search word normalisation across scripts (non-English user test, Dec 23: docs/user-tests-dec23/non-english.md).
 * - Indic vowel signs are letters, not accents: प्रेम ≠ परम, दिन ≠ दान (Hindi), Bengali and Gurmukhi the same
 * - Latin / Greek / Cyrillic accents and Hebrew niqqud + cantillation still fold
 * - Arabic: harakat, Quranic marks, tatweel go; alef forms, ى/ی, ک, ة fold; the Qur'an's Uthmani spelling meets modern
 *   spelling (ٱلْكِتَٰبُ = الكتاب, ٱلصَّلَوٰةَ = الصلاة, ٱلْقُرْءَانُ = القرآن, هَٰذَا = هذا)
 * - All texts: an Arabic / Hebrew / Hindi query searches the versions in that script (everywhereVersions)
 * - with a built index (public/search, after `npm run search-index`): the same, against the real index files
 * - Safari 15.6: no lookbehind and no v flag in the shared code
 *
 *   npx tsx scripts/test-search-normalise.mts             (fails if public/search has not been built)
 *   npx tsx scripts/test-search-normalise.mts --no-index  (skip the index checks on purpose)
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { normalizeWord, shardFile, wordForms, words } from "../src/lib/search-text";
import { markMatches, parseQuery } from "../src/lib/search";
import { everywhereVersions, queryForVersion, queryScript } from "../src/lib/search-scope";
import { getVersion } from "../src/lib/catalog";

let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const ROOT = path.join(import.meta.dirname, "..");
/** Uthmani `raw` is found by the modern spelling `typed` (one of its indexed forms is the typed word's form). */
const finds = (raw: string, typed: string) => wordForms(raw).includes(normalizeWord(typed));

/* ---------- Indic: vowel signs kept ---------- */
const distinct: [string, string, string][] = [
  ["प्रेम", "परम", "Hindi love / supreme"],
  ["दिन", "दान", "Hindi day / gift"],
  ["काम", "कम", "Hindi work / less"],
  ["राम", "रम", "Hindi Ram / rum"],
  ["প্রেম", "পরম", "Bengali love / supreme"],
  ["দিন", "দান", "Bengali day / gift"],
  ["ਪਿਆਰ", "ਪਰ", "Gurmukhi love / but"],
  ["ਨਾਮ", "ਨਮ", "Gurmukhi Name / moist"],
  ["પ્રેમ", "પરમ", "Gujarati love / supreme"],
  ["அன்பு", "அனப", "Tamil (pulli kept)"],
];
for (const [a, b, what] of distinct) ok(normalizeWord(a) !== normalizeWord(b), `${what}: ${a} and ${b} must stay apart (${normalizeWord(a)} / ${normalizeWord(b)})`);
for (const w of ["प्रेम", "দিন", "ਪਿਆਰ", "संस्कृतम्"]) eq(normalizeWord(w), w.normalize("NFC"), `${w} keeps every vowel sign and virama`);
eq(normalizeWord("ज़मीन"), normalizeWord("जमीन"), "Devanagari nukta folds: ज़मीन = जमीन");
eq(normalizeWord("फ़रिश्ता"), normalizeWord("फरिश्ता"), "Devanagari nukta folds: फ़ = फ");
ok(normalizeWord("ড়") !== normalizeWord("ড"), "Bengali ড় stays a letter of its own");
eq(words("परमेश्वर ने प्रेम किया"), ["परमेश्वर", "ने", "प्रेम", "किया"], "Hindi sentence: whole words");
// a nukta letter folds the same from either spelling (precomposed or letter + nukta)
eq(normalizeWord("\u095B"), normalizeWord("\u091C\u093C"), "Devanagari za: precomposed = ja + nukta");
eq(normalizeWord("\u095B"), normalizeWord("\u091C"), "Devanagari za = ja (nukta folded)");

/* ---------- Latin, Greek, Cyrillic, Hebrew: accents still fold ---------- */
eq(normalizeWord("café"), "cafe", "é → e");
eq(normalizeWord("Señor"), "senor", "ñ → n, lower case");
eq(normalizeWord("corazón"), normalizeWord("corazon"), "Spanish corazón = corazon");
eq(normalizeWord("Θεὸς"), "θεος", "Greek accents fold");
eq(normalizeWord("ἀγάπη"), "αγαπη", "Greek breathing + accent fold");
eq(normalizeWord("Ёлка"), "елка", "Cyrillic ё → е");
eq(normalizeWord("אֱלֹהִים"), "אלהים", "Hebrew niqqud");
eq(normalizeWord("בְּרֵאשִׁ֖ית"), "בראשית", "Hebrew niqqud + cantillation (tipcha)");
eq(normalizeWord("dhammapadaṃ"), "dhammapadam", "Pali in Latin letters still folds");

/* ---------- Yiddish: the ligatures in the texts = the two letters keyboards type ---------- */
eq(normalizeWord("\u05F0\u05F1\u05F2"), "\u05D5\u05D5\u05D5\u05D9\u05D9\u05D9", "\u05F0 \u05F1 \u05F2 fold to two letters each");
eq(normalizeWord("\uFB1F"), "\u05D9\u05D9", "yod yod patah folds too");
{
  const gen = JSON.parse(readFileSync(path.join(ROOT, "data/texts/tanakh/yehoyesh/gen/1.json"), "utf8")) as { verses: { t: string }[] };
  const typed = normalizeWord("\u05D0\u05E0\u05D4\u05D9\u05D9\u05D1"); // אנהייב, typed with two yods
  ok(gen.verses.some((v) => words(v.t).includes(typed)), "Yehoyesh Genesis 1: אנהייב is found");
}

/* ---------- Arabic ---------- */
eq(normalizeWord("إبراهيم"), normalizeWord("ابراهيم"), "إ → ا");
eq(normalizeWord("محبة"), normalizeWord("محبه"), "ة = ه (Egyptian typing)");
eq(normalizeWord("موسى"), normalizeWord("موسي"), "ى = ي");
eq(normalizeWord("کتاب"), normalizeWord("كتاب"), "Persian ک = ك");
eq(normalizeWord("عیسی"), normalizeWord("عيسي"), "Persian ی = ي");
eq(normalizeWord("مسئول"), normalizeWord("مسيول"), "ئ folds to its seat (hamza is a mark after NFD)");
eq(normalizeWord("اللـــه"), "الله", "tatweel removed");
eq(normalizeWord("ٱللَّهِ"), "الله", "alif wasla + harakat");
const uthmani: [string, string][] = [
  ["ٱلْكِتَـٰبُ", "الكتاب"],
  ["ٱلْكِتَٰبُ", "الكتاب"],
  ["ٱلْعَـٰلَمِينَ", "العالمين"],
  ["ٱلصَّلَوٰةَ", "الصلاة"],
  ["ٱلزَّكَوٰةَ", "الزكاة"],
  ["ٱلسَّمَـٰوَٰتِ", "السماوات"],
  ["ٱلْقُرْءَانُ", "القرآن"],
  ["ءَامَنُوا۟", "آمنوا"],
  ["إِبْرَٰهِـۧمَ", "إبراهيم"],
  ["إِبْرَٰهِيمَ", "إبراهيم"],
  ["ٱلْإِنسَـٰنَ", "الإنسان"],
  ["هَـٰذَا", "هذا"],
  ["ذَٰلِكَ", "ذلك"],
  ["ٱلرَّحْمَـٰنِ", "الرحمن"],
  ["عَلَىٰ", "على"],
  ["مُوسَىٰ", "موسى"],
  ["إِنَّهُۥ", "إنه"],
  ["شَىْءٍ", "شيء"],
  ["ٱلنَّبِيِّـۧنَ", "النبيين"],
  ["إِۦلَـٰفِهِمْ", "إيلافهم"],
  // a final هِۦ is the pronoun (Fable, Dec 23: it was indexed as "بهي")
  ["بِهِۦ", "به"],
  ["قَوْمِهِۦ", "قومه"],
  ["رَبِّهِۦ", "ربه"],
  ["بِهِۦٓ", "به"],
  // ىٰ inside a word is an alif
  ["ٱلتَّوْرَىٰةَ", "التوراة"],
  ["ٱصْطَفَىٰكِ", "اصطفاك"],
  ["هُدَىٰهُمْ", "هداهم"],
  ["تُقَىٰةً", "تقاة"],
  // both modern spellings of the heavens; riba
  ["ٱلسَّمَـٰوَٰتِ", "السموات"],
  ["ٱلرِّبَوٰا۟", "الربا"],
];
ok(!wordForms("بِهِۦ").includes(normalizeWord("بهي")), "بِهِۦ is not indexed as بهي");
ok(finds("يُحْىِۦ", "يحيي"), "a small yeh not after a final ه is still a yeh (يُحْىِۦ = يحيي)");
for (const [raw, typed] of uthmani) ok(finds(raw, typed), `Uthmani ${raw} is found by ${typed} (forms ${wordForms(raw).join(", ")}; typed ${normalizeWord(typed)})`);
// the old Uthmani-like typing still works
ok(finds("ٱلصَّلَوٰةَ", "الصلوة"), "الصلوة still finds ٱلصَّلَوٰةَ");
ok(!finds("ٱلْكِتَـٰبُ", "الكتب"), "الكتب (books) does not find ٱلْكِتَـٰبُ (dropped-alif forms only for usual spellings, Fable Dec 23)");
ok(!finds("ٱلْكِتَـٰبُ", "كتب"), "كتب does not find ٱلْكِتَـٰبُ");
// highlighting the Uthmani verse for a modern query
const hl = markMatches("ذَٰلِكَ ٱلْكِتَـٰبُ لَا رَيْبَ", parseQuery("الكتاب"));
eq(hl.filter((p) => p.hit).map((p) => p.text), ["ٱلْكِتَـٰبُ"], "modern الكتاب highlights the Uthmani word");
eq(markMatches("هَـٰذَا", parseQuery("هذا")).filter((p) => p.hit).length, 1, "هذا highlights هَـٰذَا (dagger-dropped form)");

/* ---------- All texts: which version of each text ---------- */
eq(queryScript("love"), "Latin", "English query");
eq(queryScript("corazón"), "Latin", "Spanish query");
eq(queryScript("الله"), "Arabic", "Arabic query");
eq(queryScript("کتاب"), "Arabic", "Persian query");
eq(queryScript("אלהים"), "Hebrew", "Hebrew query");
eq(queryScript("प्रेम"), "Devanagari", "Hindi query");
eq(queryScript("ਪਿਆਰ"), "Gurmukhi", "Gurmukhi query");
eq(queryScript("λογος"), "Greek", "Greek query");
const latin = everywhereVersions("love");
ok(latin.includes("kjv") && latin.includes("pickthall") && !latin.includes("tanzil"), `English: KJV + Pickthall, not Tanzil (${latin.slice(0, 6)})`);
ok(latin.includes("hadith-ar"), "English: the Hadith (Arabic only) still searched as before");
const ar = everywhereVersions("الله");
for (const v of ["tanzil", "vandyck", "hadith-ar"]) ok(ar.includes(v), `Arabic query searches ${v} (${ar})`);
ok(!ar.includes("kjv") && !ar.includes("pickthall"), "Arabic query: no English versions");
ok(ar.every((v) => ["ar", "fa", "ur"].includes(getVersion(v)!.language)), "Arabic query: Arabic-script versions only");
eq(ar.filter((v) => getVersion(v)!.work === "bible"), ["vandyck"], "Arabic query: the Bible in Arabic (Van Dyck), not Persian / Urdu");
eq(everywhereVersions("کتاب").filter((v) => getVersion(v)!.work === "bible"), ["pes-opv"], "Persian letters: the Persian Bible");
eq(everywhereVersions("خدا ہے").filter((v) => getVersion(v)!.work === "bible"), ["urd-oucv"], "Urdu letters: the Urdu Bible");
eq(everywhereVersions("الله", ["urd-oucv"]).filter((v) => getVersion(v)!.work === "bible"), ["urd-oucv"], "the open Urdu Bible wins");
const mixed = everywhereVersions("love الله");
ok(mixed.includes("kjv") && mixed.includes("vandyck") && mixed.includes("tanzil") && mixed.includes("pickthall"), "mixed English + Arabic query: both sets");
eq(queryForVersion("love الله", "kjv"), "love", "mixed query: KJV searches the English word");
eq(queryForVersion("love الله", "vandyck"), "الله", "mixed query: Van Dyck searches the Arabic word");
eq(queryForVersion("love الله", "mt"), "", "mixed query: a Hebrew text has nothing to search");
eq(queryForVersion("الله", "kjv"), "الله", "single-script query unchanged");
eq(queryForVersion("love", "vandyck"), "love", "English query unchanged");
const he = everywhereVersions("אלהים");
ok(he.includes("mt") && he.includes("hebrew"), `Hebrew query: Masoretic Tanakh + Hebrew Bible (${he})`);
const hi = everywhereVersions("प्रेम");
ok(hi.includes("hin-irv") && hi.includes("sanskrit"), `Devanagari query: Hindi Bible + Sanskrit Gita (${hi})`);
ok(new Set(ar.map((v) => getVersion(v)!.work)).size === ar.length, "one version per text (single-script query)");

/* ---------- Safari 15.6 ---------- */
for (const f of ["src/lib/search-text.ts", "src/lib/search-scope.ts"]) {
  const src = readFileSync(path.join(ROOT, f), "utf8");
  ok(!/\(\?<[=!]/.test(src), `${f}: no regex lookbehind (Safari 15.6)`);
  ok(!/[^\s/]\/[dgimsy]*v[dgimsy]*[;,)\s]/.test(src) && !/new RegExp\([^)]*,\s*"[a-z]*v/.test(src), `${f}: no v-flag regex (Safari 15.6)`);
}

/* ---------- the built index, when there is one ---------- */
const INDEX = path.join(ROOT, "public", "search");
function count(version: string, typed: string): number | null {
  const dir = path.join(INDEX, version);
  if (!existsSync(path.join(dir, "meta.json"))) return null;
  const w = normalizeWord(typed);
  const meta = JSON.parse(readFileSync(path.join(dir, "meta.json"), "utf8")) as { shards: string[] };
  let best: string | null = null;
  for (const s of meta.shards) if (w.startsWith(s) && s.length > (best?.length ?? -1)) best = s;
  if (best === null) return 0;
  return (JSON.parse(readFileSync(path.join(dir, `${shardFile(best)}.json`), "utf8"))[w] as number[] | undefined)?.length ?? 0;
}
const live: [string, string, (n: number) => boolean, string][] = [
  ["tanzil", "الكتاب", (n) => n > 100, "> 100"],
  ["tanzil", "العالمين", (n) => n > 40, "> 40"],
  ["tanzil", "الصلاة", (n) => n > 40, "> 40"],
  ["tanzil", "القرآن", (n) => n > 30, "> 30"],
  ["tanzil", "إبراهيم", (n) => n > 30, "> 30"],
  ["tanzil", "هذا", (n) => n > 100, "> 100"],
  ["tanzil", "به", (n) => n > 300, "> 300"],
  ["tanzil", "التوراة", (n) => n > 10, "> 10"],
  ["tanzil", "السموات", (n) => n > 100, "> 100"],
  ["vandyck", "محبه", (n) => n > 30, "> 30"],
  ["vandyck", "موسي", (n) => n > 500, "> 500"],
  ["pes-opv", "كتاب", (n) => n > 100, "> 100"],
];
let indexed = 0;
for (const [v, q, test, want] of live) {
  const n = count(v, q);
  if (n === null) continue;
  indexed++;
  ok(test(n), `index ${v}: ${q} gives ${n}, want ${want}`);
}
const prem = count("hin-irv", "प्रेम");
const param = count("hin-irv", "परम");
if (prem !== null && param !== null) {
  indexed++;
  ok(prem > 100 && param < prem / 5, `index hin-irv: प्रेम ${prem} and परम ${param} are separate words`);
}
if (!indexed) {
  // No built index: say so loudly, and fail unless the run asked to skip (--no-index, e.g. a checkout without a build).
  console.error("SKIPPED index checks: no public/search here (run npm run search-index, or pass --no-index)");
  if (!process.argv.includes("--no-index")) fails++;
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
