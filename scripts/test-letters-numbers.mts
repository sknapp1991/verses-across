/**
 * Letters as numbers (hub fee6cfd5): the value tables, the famous numbers, the puzzles, the Latin key and the
 * shared-value lists, all checked by computing them.
 *   npx tsx scripts/test-letters-numbers.mts
 * Needs public/texts (the packed texts) and public/letter-sums (scripts/build-letter-sums.mts).
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARABIC_LETTERS, fromLatin, GREEK_LETTERS, HEBREW_LETTERS, knownSpelling, KNOWN_SPELLINGS, lettersOf, letterValue, scriptOf, tokensOf, valueOf, wordsOf, type Script } from "../src/lib/letter-values";
import { FAMOUS, LETTER_PUZZLES, LETTER_PUZZLE_IDS, SEFER_YETZIRAH } from "../src/lib/letter-examples";
import { LETTER_TEXTS, letterReadHref } from "../src/lib/letter-texts";
import { labLineFor } from "../src/lib/cross-links";
import { keyLetter, LETTER_SOUND, soundOf, TRY_WORDS } from "../src/lib/letter-sounds";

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

// ---- the tables: 1-9, 10-90, 100-... in order (the convention, not a copy of the code's own numbers)
const LADDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
const hebBase = HEBREW_LETTERS.filter((l) => !l.name.startsWith("final"));
eq(hebBase.length, 22, "Hebrew has 22 letters");
hebBase.forEach((l, i) => eq(l.value, LADDER[i], `Hebrew ${l.name}`));
const finals: [string, string, number][] = [["ך", "כ", 500], ["ם", "מ", 600], ["ן", "נ", 700], ["ף", "פ", 800], ["ץ", "צ", 900]];
for (const [f, base, gadol] of finals) {
  eq(letterValue(f, "hebrew"), letterValue(base, "hebrew"), `final ${f} counts as ${base} (standard)`);
  eq(letterValue(f, "hebrew", "gadol"), gadol, `final ${f} in the great count`);
}
eq(GREEK_LETTERS.length, 27, "Greek numerals: 24 letters + stigma, koppa, sampi");
GREEK_LETTERS.forEach((l, i) => eq(l.value, LADDER[i], `Greek ${l.name}`));
eq(letterValue("ϝ", "greek"), 6, "digamma 6");
eq(letterValue("ϟ", "greek"), 90, "koppa (modern form) 90");
eq(letterValue("Ω", "greek"), 800, "capital omega");
eq(letterValue("ς", "greek"), 200, "final sigma");
eq(letterValue("ϲ", "greek"), 200, "lunate sigma");
eq(ARABIC_LETTERS.length, 28, "Arabic has 28 letters");
ARABIC_LETTERS.forEach((l, i) => eq(l.value, LADDER[i], `abjad ${l.name}`));
eq(ARABIC_LETTERS.map((l) => l.ch).slice(0, 4).join(""), "ابجد", "the abjad order starts a-b-j-d");
const maghribi: [string, number][] = [["ص", 60], ["ض", 90], ["س", 300], ["ظ", 800], ["غ", 900], ["ش", 1000]];
for (const [ch, v] of maghribi) eq(letterValue(ch, "arabic", "maghribi"), v, `western abjad ${ch}`);
eq(ARABIC_LETTERS.filter((l) => l.note).length, 6, "six letters differ in the western order");
for (const [ch, v] of [["أ", 1], ["إ", 1], ["آ", 1], ["ؤ", 6], ["ئ", 10], ["ة", 5], ["ى", 10], ["ٱ", 1]] as const) eq(letterValue(ch, "arabic"), v, `Arabic ${ch}`);
for (const [ch, v] of [["پ", 2], ["چ", 3], ["ژ", 7], ["گ", 20], ["ک", 20], ["ی", 10]] as const) eq(letterValue(ch, "arabic"), v, `Persian ${ch}`);

// ---- marks aren't counted
eq(valueOf("אֱלֹהִים", "hebrew"), valueOf("אלהים", "hebrew"), "Hebrew points aren't counted");
eq(valueOf("אֱלֹהִים", "hebrew"), 86, "Elohim 86");
eq(valueOf("ἀρχῇ", "greek"), 1 + 100 + 600 + 8 + 10, "ἀρχῇ: the iota under the eta counts");
eq(valueOf("ΛΑΤΕΙΝΟΣ", "greek"), valueOf("Λατεῖνος", "greek"), "Greek capitals and accents");
eq(valueOf("ٱلرَّحْمَـٰنِ", "arabic"), 1 + 30 + 200 + 8 + 40 + 50, "the small dagger alif and tatweel aren't counted");

// ---- the famous numbers, each computed
for (const f of FAMOUS) {
  eq(valueOf(f.word, f.script), f.value, `famous ${f.id}`);
  if (f.alt) eq(valueOf(f.alt.word, f.script), f.alt.value, `famous ${f.id} (second spelling)`);
  ok(scriptOf(f.word) === f.script, `famous ${f.id}: written in ${f.script}`);
  ok(f.note.length > 40 && !/proves|proof that|hidden message|prophesied/i.test(f.note), `famous ${f.id}: a careful note`);
  if (f.link) ok(/^\/read\/(bible|quran)\/[a-z0-9]+\/\d+\?v=[a-z,]+#v\d+$/.test(f.link.href), `famous ${f.id}: a reader link (${f.link.href})`);
}
eq(valueOf("נרון קסר", "hebrew") - valueOf("נרו קסר", "hebrew"), 50, "666 and 616 differ by one nun (Irenaeus's 50)");

// ---- the Sefer Yetzirah's letters
const sy = SEFER_YETZIRAH.mothers + SEFER_YETZIRAH.doubles + SEFER_YETZIRAH.simple;
eq([SEFER_YETZIRAH.mothers.length, SEFER_YETZIRAH.doubles.length, SEFER_YETZIRAH.simple.length].join("+"), "3+7+12", "3 mothers, 7 doubles, 12 simple");
eq(new Set(sy).size, 22, "22 different letters");
eq([...sy].sort().join(""), hebBase.map((l) => l.ch).sort().join(""), "they are the 22 letters");
eq(SEFER_YETZIRAH.gates, 231, "231 gates");

// ---- the verses, from the texts as served
const verse = (work: string, ver: string, book: string, c: number, v: string) =>
  (JSON.parse(read(`public/texts/${work}/${ver}/${book}.json`)).chapters[String(c)].verses as { v: string; t: string }[]).find((x) => x.v === v)!.t;
const gen11 = verse("bible", "hebrew", "gen", 1, "1");
const jhn11 = verse("bible", "greek", "jhn", 1, "1");
const q11 = verse("quran", "tanzil", "quran", 1, "1");
eq(valueOf(gen11, "hebrew"), 2701, "Genesis 1:1");
eq(valueOf(q11, "arabic"), 786, "Quran 1:1");
const rev1318 = tokensOf(verse("bible", "greek", "rev", 13, "18"), "greek");
eq(valueOf(rev1318[rev1318.length - 1], "greek"), 666, "Revelation 13:18 (TR) writes the number as χξϛ");
ok(wordsOf(verse("bible", "hebrew", "gen", 15, "2"), "hebrew").some((w) => w.text.replace(/[^א-ת]/g, "") === "אליעזר"), "Eliezer is named in Genesis 15:2 (WLC)");

// ---- the puzzles: each stated answer is accepted, and is right
const pz = Object.fromEntries(LETTER_PUZZLES.map((p) => [p.id, p]));
for (const p of LETTER_PUZZLES) ok(p.accept.test(p.answer.split(" ")[0].replace(/[()]/g, "")), `puzzle ${p.id}: its own answer is accepted`);
eq(LETTER_PUZZLE_IDS.length, new Set(LETTER_PUZZLE_IDS).size, "puzzle ids are unique");
for (const id of ["86", "373", "786", "73"]) ok(!!pz[id], `the first puzzles keep their ids (${id}): solved ones stay solved`);
eq(wordsOf(gen11, "hebrew")[2].value, 86, "puzzle 86: the third word of Genesis 1:1");
eq(wordsOf(gen11, "hebrew").filter((w) => w.value === 86).length, 1, "puzzle 86: only one word makes 86");
const logos = wordsOf(jhn11, "greek").filter((w) => w.value === 373);
eq(logos.length, 3, "puzzle 373: logos three times in John 1:1");
eq(2701 / 37, 73, "puzzle 73");
eq(valueOf("אחד", "hebrew") === valueOf("אהבה", "hebrew") ? valueOf("אחד", "hebrew") : -1, 13, "puzzle 13");
const jw = wordsOf(jhn11, "greek");
eq(jw[jw.length - 4].value, 284, "puzzle 284: Θεὸς in \"and the Word was God\" (John 1:1)");
ok(jw[jw.length - 4].text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === "θεος", "puzzle 284: that word is Θεὸς");
eq(Number(pz["231"].answer), (22 * 21) / 2, "puzzle 231");
ok(/LETTER_PUZZLE_IDS\.filter/.test(read("src/lib/lab-badges.ts")) && /Solve all \$\{LETTER_PUZZLE_IDS\.length\}/.test(read("src/lib/lab-badges.ts")), "the badge counts the puzzles there are");

// ---- typing in Latin letters
const lat: [string, Script, string, number][] = [
  ["chai", "hebrew", "חי", 18],
  ["Elohim", "hebrew", "אלהים", 86],
  ["ahavah", "hebrew", "אהבה", 13],
  ["shalom", "hebrew", "שלום", 376],
  ["melekh", "hebrew", "מלך", 90],
  ["Iēsous", "greek", "ιησους", 888],
  ["hagios", "greek", "αγιος", 284],
  ["psychē", "greek", "ψυχη", 1708],
  ["Allah", "arabic", "الله", 66],
  ["MuHammad", "arabic", "محمد", 92],
  ["kitaab", "arabic", "كتاب", 423],
  ["nuur", "arabic", "نور", 256],
];
for (const [t, s, want, v] of lat) {
  eq(fromLatin(t, s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), want.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), `"${t}" in ${s} letters`);
  eq(valueOf(fromLatin(t, s), s), v, `"${t}" counts ${v}`);
}
ok(knownSpelling("Allah", "arabic") && !knownSpelling("kitaab", "arabic"), "known spellings are told apart from the key's guesses");
for (const s of ["hebrew", "greek", "arabic"] as Script[]) for (const [k, w] of Object.entries(KNOWN_SPELLINGS[s])) ok(scriptOf(w) === s && valueOf(w, s) > 0, `known ${s} spelling "${k}"`);
eq(scriptOf("λόγος"), "greek", "Greek is recognised");
eq(scriptOf("בְּרֵאשִׁית"), "hebrew", "Hebrew is recognised");
eq(scriptOf("نور"), "arabic", "Arabic is recognised");
eq(scriptOf("hello 26"), null, "Latin letters are no script");

// ---- the shared-value lists
for (const t of LETTER_TEXTS) {
  const f = `public/letter-sums/${t.script}.json`;
  ok(existsSync(path.join(root, f)), `${f} is built`);
  if (!existsSync(path.join(root, f))) continue;
  const sums = JSON.parse(read(f)) as { spellings: number; values: Record<string, [number, ...[string, number, string][]]> };
  ok(sums.spellings > 10000, `${t.script}: ${sums.spellings} spellings`);
  let listed = 0;
  for (const [val, [count, ...top]] of Object.entries(sums.values)) {
    ok(top.length <= count && top.length <= 6, `${t.script} ${val}: count and examples agree`);
    for (const [w, , ref] of top) {
      listed++;
      if (listed % 97 === 0 || Number(val) === 26) {
        eq(valueOf(w, t.script), Number(val), `${t.script} "${w}" is filed under its value`);
        ok(/^[a-z0-9]+\.\d+\.\d+$/.test(ref) && t.books.some((b) => b.id === ref.split(".")[0]), `${t.script} "${w}": a real first verse (${ref})`);
      }
    }
  }
  if (t.script === "hebrew") {
    ok(sums.values["26"]?.slice(1).some((x) => Array.isArray(x) && x[0] === "יהוה"), "the divine name is among the words that make 26");
    ok((sums.values["26"]?.[0] ?? 0) > 10, `many Hebrew spellings make 26 (${sums.values["26"]?.[0]})`);
  }
  if (t.script === "greek") ok((sums.values["666"]?.[0] ?? 0) > 5, `many Greek NT spellings make 666 (${sums.values["666"]?.[0]})`);
  if (t.script === "arabic") ok((sums.values["66"]?.[0] ?? 0) > 5, "many Quran spellings make 66");
}
eq(letterReadHref(LETTER_TEXTS[0], "psa", 23, "1"), "/read/bible/psa/23?v=kjv,hebrew#v1", "a verse opens in the reader beside the KJV");

// ---- the essay and the tool link both ways
for (const d of ["short", "medium", "long"]) ok(read(`data/articles/letters-as-numbers/${d}.md`).includes("](/aleph-alpha-alif)"), `the essay (${d}) links to the tool`);
eq(labLineFor({ slug: "letters-as-numbers", tiers: {} } as never, "medium").href, "/aleph-alpha-alif", "the essay's Further study line names the tool");
const view = read("src/components/layers-view.tsx");
ok(view.includes('href="/articles/letters-as-numbers"'), "the tool links to the essay");
ok(/not proof/.test(view), "the page says plainly it's not proof");
for (const id of ["count", "verse", "famous", "tables"]) ok(read("src/components/letters-tools.tsx").includes(`id="${id}"`), `#${id} exists`);
ok(view.includes('id="verse-gen"') && view.includes('id="puzzles"'), "#verse-gen and #puzzles exist");

// ---- old Safari (15.6) and lazy data
for (const f of ["src/components/letters-tools.tsx", "src/components/layers-view.tsx", "src/lib/letter-values.ts", "src/lib/letter-sounds.ts", "src/lib/letter-examples.ts", "src/lib/letter-texts.ts"]) {
  const src = read(f);
  ok(!/\(\?<[=!]/.test(src), `${f}: no lookbehind`);
  ok(!/\.at\(/.test(src) && !/structuredClone/.test(src) && !/:has\(/.test(src) && !/\.findLast\(/.test(src), `${f}: no newer APIs`);
}
const tools = read("src/components/letters-tools.tsx");
ok(!/import .*public\/texts|letter-sums\/.*\.json"/.test(tools.split("\n").filter((l) => l.startsWith("import")).join("\n")), "texts and lists are fetched, not bundled");
ok(/IntersectionObserver/.test(tools), "a verse's book loads when the card comes near");

// a shared link can carry any word: object-prototype names are just letters, never a lookup hit (Fable, Dec 23)
for (const w of ["constructor", "__proto__", "toString", "hasOwnProperty"]) for (const s of ["hebrew", "greek", "arabic"] as Script[]) {
  let fine = true;
  try { fine = typeof fromLatin(w, s) === "string" && !knownSpelling(w, s) && typeof valueOf(fromLatin(w, s), s) === "number"; } catch { fine = false; }
  ok(fine, `"${w}" in ${s} is plain letters`);
}

// ---- Study lab v3 (docs/study-lab-design-v3.md 5.2): the letter key and English-first try words
const ROWS: Record<Script, { ch: string }[]> = { hebrew: HEBREW_LETTERS, greek: GREEK_LETTERS, arabic: ARABIC_LETTERS };
for (const s of ["hebrew", "greek", "arabic"] as Script[]) {
  for (const r of ROWS[s]) ok(!!soundOf(r.ch, s) && keyLetter(r.ch, s) === r.ch, `${s} ${r.ch}: the key gives its sound and its own row`);
  eq(Object.keys(LETTER_SOUND[s]).length, ROWS[s].length, `${s}: one sound per letter in the key, no extras`);
}
// a letter seen in a word lights a row the key has (final sigma, accented capitals, hamza seats, ta marbuta, Persian letters)
for (const [ch, s, row] of [["ς", "greek", "σ"], ["Ἰ", "greek", "ι"], ["\u0345", "greek", "ι"], ["أ", "arabic", "ا"], ["ة", "arabic", "ه"], ["گ", "arabic", "ك"], ["ם", "hebrew", "ם"]] as [string, Script, string][])
  eq(keyLetter(ch, s), row, `${ch} lights the key's ${row}`);
for (const t of [["hebrew", "בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים"], ["greek", "Ἐν ἀρχῇ ἦν ὁ λόγος"], ["arabic", "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ"]] as [Script, string][])
  for (const l of lettersOf(t[1], t[0]).map((x) => x.ch)) ok(ROWS[t[0]].some((r) => r.ch === keyLetter(l, t[0])), `${t[0]}: the counted letter ${l} has a row in the key`);
ok(TRY_WORDS.length >= 6 && (["hebrew", "greek", "arabic"] as Script[]).every((s) => TRY_WORDS.some((t) => t.script === s)), "try words in all three alphabets");
for (const t of TRY_WORDS) {
  ok(knownSpelling(t.say, t.script), `try word "${t.say}" uses its usual ${t.script} spelling`);
  ok(/^[A-Za-z][A-Za-z ]*$/.test(t.en) && t.en.toLowerCase() !== t.say.toLowerCase() || t.en === "David", `try word "${t.say}" has its English ("${t.en}")`);
  ok(valueOf(fromLatin(t.say, t.script), t.script) > 0, `try word "${t.say}" counts`);
}
{
  const tools = read("src/components/letters-tools.tsx");
  const page = read("src/components/layers-view.tsx");
  // the try chip shows the English first, then the word, its Latin spelling and its value
  const chip = tools.slice(tools.indexOf("{TRY.map("), tools.indexOf("which words make it?"));
  ok(chip.lastIndexOf("{t.en}") > 0 && chip.lastIndexOf("{t.en}") < chip.indexOf("{word}") && chip.indexOf("{word}") < chip.lastIndexOf("{t.say}") && chip.lastIndexOf("{t.say}") < chip.lastIndexOf("valueOf(word"), "try chips read: English · word · spelling · value");
  ok(tools.includes('id="tables"') && page.includes("aside={<LetterKey />}"), "the letter key is the side panel (#tables)");
  ok(/letterHover\(script, l\.ch\)/.test(page) && /className="lt-b"/.test(page), "the beads light the letter key");
  ok((tools.match(/letterHover\(/g) ?? []).length >= 4, "chips, the keyboard, the key and the Sefer Yetzirah letters light the key");
  ok(/onFocus: \(\) => letterFocus\.set/.test(tools), "the key lights on focus too, not only on hover");
  for (const f of FAMOUS) ok(tools.includes(`${/^[a-z]+$/.test(f.id) ? f.id : `"${f.id}"`}: { en:`), `famous ${f.id} has a plain English name on its tile`);
  // Fable, Dec 24: a tab change (by tap or by #verse-… link) stops the tones; the Quran's tab never sounds
  const setTabFn = page.slice(page.indexOf("const setTab = (t: Tab) => {"), page.indexOf("const [scrollTo, setScrollTo]"));
  ok(/stopPlaying\?\.\(\)/.test(setTabFn) && setTabFn.indexOf("stopPlaying") < setTabFn.indexOf("setTabState(t)"), "a tab change stops the tones before switching");
  const hashGo = page.slice(page.indexOf("const t = TAB_OF[window.location.hash];"), page.indexOf('window.addEventListener("hashchange", go)'));
  ok(/stopPlaying\?\.\(\)/.test(hashGo), "a #verse-… link stops the tones too");
  ok(/script === "arabic" \? \(\s*<span[^>]*>No tones for the Quran/.test(page), "the Quran's tab has no play button");
  ok(page.includes("after={<LettersFooter />}"), "the footer comes after the columns, so the letter key (below 1280px) is before it");
  ok(tools.includes("checking a claim yourself") && tools.includes("A match isn&rsquo;t a link between verses."), "Count a verse frames the same-total search honestly");
  ok(/\{ever && <VerseCounterBody \/>\}/.test(tools), "folding the verse counter keeps its place");
  ok(page.indexOf("<Tones ") > 0 && page.indexOf("<Tones ") < page.indexOf("<WordCounter />"), "the tones come first");
  ok(/hidden=\{!open\}/.test(tools) && tools.includes("What it&rsquo;s for:"), "Count a verse says what it is for and stays folded until asked");
  ok(tools.includes("export function Dir(") && (page.match(/<(Dir|ViewDir) /g) ?? []).length >= 2, "strands and words say which way they read");
  ok(!/\.\w+\/\d{1,3}\b/.test((tools + page).replace(/\/\/[^\n]*/g, "").replace(/https?:[^\s"]+/g, "").match(/className="[^"]*"/g)?.join(" ") ?? ""), "no colour/opacity classes (Tailwind's color-mix, not in Safari 15.6)");
}
console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
