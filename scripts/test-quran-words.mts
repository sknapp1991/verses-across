/**
 * Quran word by word (docs/quran-word-by-word-plan.md): the data matches Tanzil word for word, the gate keeps it
 * hidden unless switched on, the view carries the AI label, the transliteration rules hold, and both checks pass
 * (with the planted-error control at its bar).
 *   npx tsx scripts/test-quran-words.mts
 * Needs public/quran-words (npx tsx scripts/quran-words/build.mts).
 */
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { features } from "../src/lib/features";
import { hasQuranWords, QURAN_WORDS_BY, QURAN_WORDS_CREDIT, QURAN_WORDS_LINE, QURAN_WORDS_MENU_TITLE, QURAN_WORDS_SURAHS, QURAN_WORDS_TAG, type QuranWordsFile } from "../src/lib/quran-words";
import { hasInterlinear } from "../src/components/interlinear-panel";
import { QuranWordsView } from "../src/components/quran-words-view";
import { loadTanzil, translit, words } from "./quran-words/lib.mjs";
import { checkConsistency, loadReview } from "./quran-words/check-consistency.mjs";
import { checkMeaning, openFlags } from "./quran-words/check-meaning.mjs";
import { glossSurahs, loadGlosses } from "./quran-words/lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: got ${String(got)}, want ${String(want)}`);

// ---- the data: every verse, every word, exactly Tanzil's
const index = JSON.parse(read("public/quran-words/index.json")) as { surahs: number[]; by: string; source: { name: string; url: string }; license: { name: string; url: string; note: string }; credit: string };
eq(index.surahs.join(","), QURAN_WORDS_SURAHS.join(","), "the gate's surah list is the built list");
eq(glossSurahs().join(","), index.surahs.join(","), "every gloss source is built");
eq(index.by, QURAN_WORDS_BY, "the by-line: AI glosses (Claude), checked against the translations");
ok(!/Opus|Sonnet|Haiku|Anthropic/.test(read("public/quran-words/index.json") + glossSurahs().map((s) => read(`data/quran-words/${String(s).padStart(3, "0")}.json`)).join("")), "no model name in the data files");
eq(index.source.url, "https://tanzil.net/", "index.json names the Arabic's source");
eq(index.license.name, "CC BY 3.0", "index.json names its licence");
eq(index.license.url, "https://creativecommons.org/licenses/by/3.0/", "index.json links the licence");
ok(/verbatim/.test(index.license.note), "index.json says the text is verbatim");
let n = 0;
for (const s of index.surahs) {
  const built = JSON.parse(read(`public/quran-words/${s}.json`)) as QuranWordsFile;
  eq(built.credit, QURAN_WORDS_CREDIT, `surah ${s}: the file carries the credit`);
  ok(/Tanzil/.test(built.credit) && /CC BY 3\.0/.test(built.credit) && /creativecommons\.org\/licenses\/by\/3\.0/.test(built.credit), `surah ${s}: the credit names Tanzil and links CC BY 3.0`);
  const file = built.verses;
  const tanzil = loadTanzil(s);
  eq(Object.keys(file).length, Object.keys(tanzil).length, `surah ${s}: every verse`);
  for (const [v, t] of Object.entries(tanzil)) {
    const ws = file[v] ?? [];
    eq(ws.map((w) => w[0]).join(" "), t, `${s}:${v} joins back to the Tanzil verse`);
    ok(ws.every((w) => w[1] && w[2] && w[2].replace(/\([^)]*\)/g, "").trim()), `${s}:${v} every word has a transliteration and a gloss`);
    n += ws.length;
  }
}
eq(n, 87, "the pilot is 87 words (1: 29, 112: 15, 113: 23, 114: 20)");

// ---- the house rules on the pilot
const fatiha = (JSON.parse(read("public/quran-words/1.json")) as QuranWordsFile).verses;
eq((JSON.parse(read("public/quran-words/114.json")) as QuranWordsFile).verses["5"][3][2], "chests (of)", "114:5 ṣudūr is \"chests (of)\"");
eq(fatiha["1"][1][2], "Allah", "the name stays \"Allah\"");
eq(fatiha["2"][2][2], "Lord (of)", "rabb is \"Lord\"");
ok(!Object.values(fatiha).flat().some((w) => /\bGod\b/.test(w[2])), "Al-Fatiha never says \"God\" for the name");

// ---- word splitting: pause signs stay with their word; ۞ with the next
eq(words("لَا رَيْبَ ۛ فِيهِ ۛ هُدًى").join("|"), "لَا|رَيْبَ ۛ|فِيهِ ۛ|هُدًى", "pause signs stay with the word before");
eq(words("۞ إِنَّ ٱللَّهَ").join("|"), "۞ إِنَّ|ٱللَّهَ", "the section sign stays with the word after");
const sajda = loadTanzil(13)["15"];
eq(words(sajda).join(" "), sajda, "13:15 (with ۩) joins back exactly");

// ---- transliteration (independent spellings, the usual scholarly forms)
const T: [string, string][] = [
  ["بِسْمِ", "bismi"], ["ٱللَّهِ", "allāhi"], ["ٱلرَّحْمَـٰنِ", "ar-raḥmāni"], ["ٱلْحَمْدُ", "al-ḥamdu"], ["لِلَّهِ", "lillāhi"],
  ["ٱلَّذِينَ", "alladhīna"], ["لَّهُۥ", "lahū"], ["هُدًى", "hudan"], ["ٱلصَّلَوٰةَ", "aṣ-ṣalāta"], ["بِٱلْغَيْبِ", "bil-ghaybi"],
  ["يَـُٔودُهُۥ", "yaʾūduhū"], ["فِى", "fī"], ["أَعُوذُ", "aʿūdhu"], ["ٱلضَّآلِّينَ", "aḍ-ḍāllīna"], ["ٱلْحَىُّ", "al-ḥayyu"],
];
const tz = (s: number, v: string) => words(loadTanzil(s)[v]);
const realForms = [...tz(1, "1"), ...tz(1, "2"), ...tz(1, "7"), ...tz(112, "4"), ...tz(2, "2"), ...tz(2, "3"), ...tz(2, "255"), ...tz(113, "1"), ...tz(113, "4")];
for (const [ar, want] of T) {
  const real = realForms.find((w) => w.normalize("NFC") === ar.normalize("NFC")) ?? ar;
  eq(translit(real), want, `transliteration of ${ar}`);
}

// ---- the gate: off for everyone by default; one browser can opt in; only the glossed surahs
eq(features.quranWords, false, "the Quran word-by-word flag is off until it's reviewed");
eq(hasInterlinear("quran", "quran", 1), false, "off: no word-by-word for the Quran (server, no opt-in)");
eq(hasInterlinear("bible", "jhn", 3), true, "the Bible interlinear is unchanged");
const store = new Map<string, string>();
(globalThis as { window?: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null } };
eq(hasQuranWords(1), false, "a browser that hasn't opted in sees nothing");
store.set("va-quran-words", "1");
eq(hasInterlinear("quran", "quran", 1), true, "opted in: Al-Fatiha has words");
eq(hasInterlinear("quran", "quran", 114), true, "opted in: An-Nas has words");
eq(hasInterlinear("quran", "quran", 2), false, "opted in: Al-Baqarah isn't glossed yet");
eq(hasInterlinear("quran", "quran"), false, "no chapter: no");
delete (globalThis as { window?: unknown }).window;

// ---- the view: Arabic right to left, the gloss under each word, the AI label, the word card
const html = renderToStaticMarkup(createElement(QuranWordsView, { chapter: 112, verse: "1", verses: (JSON.parse(read("public/quran-words/112.json")) as QuranWordsFile).verses }));
ok(html.includes('dir="rtl"') && html.includes('lang="ar"'), "the words are marked Arabic, right to left");
ok(html.includes("قُلْ") && html.includes("say") && html.includes("aḥadun"), "each word shows its Arabic, transliteration and gloss");
ok(html.includes(QURAN_WORDS_LINE), "the panel shows the AI line (from the one constant)");
ok(html.includes(">AI<"), "the AI badge shows");
ok(html.includes("4 words"), "the word count");
const card = renderToStaticMarkup(createElement(QuranWordsView, { chapter: 1, verse: "4", verses: fatiha, initialPick: 0 }));
ok(card.includes(QURAN_WORDS_TAG) && card.includes("maliki"), "a tapped word's card: the AI tag and its note");
// the wording lives in one place: no copies of it typed into the components
for (const f of ["src/components/quran-words-view.tsx", "src/components/verse-menu.tsx", "src/components/interlinear-panel.tsx"]) {
  const src = read(f);
  for (const text of [QURAN_WORDS_LINE, QURAN_WORDS_MENU_TITLE, "AI gloss<", ">AI gloss"]) ok(!src.includes(text), `${f}: "${text}" comes from src/lib/quran-words.ts, not typed in`);
}
const { QuranWordsCredit } = await import("../src/components/quran-words-view");
const credit = renderToStaticMarkup(createElement(QuranWordsCredit));
ok(credit.includes('href="https://tanzil.net/"') && credit.includes('href="https://creativecommons.org/licenses/by/3.0/"'), "the credit links Tanzil and the CC BY 3.0 licence");
ok(/aims to give/.test(credit) && !/It gives each word/.test(credit), "the note doesn't overclaim (\"aims to give the plain sense\")");
ok(renderToStaticMarkup(createElement(QuranWordsView, { chapter: 1, verse: "9", verses: fatiha })).includes("No word-by-word"), "a verse with no glosses says so");

// ---- the checks
const review = loadReview();
const files = glossSurahs().map((s) => loadGlosses(s));
const b = checkConsistency(files, review);
eq(b.filter((f) => f.kind !== "info").length, 0, "check (b): no conflicts or style problems");
let open = 0;
for (const g of files) for (const r of checkMeaning(g)) if (openFlags(r, review).length) open++;
eq(open, 0, "check (a): every flagged verse reviewed");
const planted = spawnSync(process.execPath, [path.join(root, "node_modules", "tsx", "dist", "cli.mjs"), "scripts/quran-words/test-planted.mts"], { cwd: root, encoding: "utf8" });
ok(planted.status === 0, `the planted-error control meets its bar\n${planted.stdout}${planted.stderr}`);
const all = /all planted errors: (\d+)\/(\d+)/.exec(planted.stdout ?? "");
ok(!!all && +all[1] / +all[2] >= 0.9, `planted errors caught overall >= 90% (${all?.[1]}/${all?.[2]})`);

// ---- Safari 15.6: nothing newer in the shipped code
for (const f of ["src/lib/quran-words.ts", "src/components/quran-words-view.tsx"]) {
  const src = read(f);
  ok(!/\.at\(|structuredClone|findLast|\(\?<[=!]|:has\(/.test(src), `${f}: no Array.at, structuredClone, findLast, lookbehind or :has()`);
}

console.log(`${checks - fails}/${checks} checks passed`);
process.exit(fails ? 1 : 0); // (an imported module keeps a handle open: exit outright)
