/**
 * Letters as numbers (hub fee6cfd5): the value tables, the famous numbers, the "Did you know" cards, the Latin key,
 * the English word list and the shared-value lists, all checked by computing them; and the page's round-2 asks.
 *   npx tsx scripts/test-letters-numbers.mts
 * Needs public/texts (the packed texts) and public/letter-sums (scripts/build-letter-sums.mts).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARABIC_LETTERS, fromLatin, GREEK_LETTERS, HEBREW_LETTERS, knownSpelling, KNOWN_SPELLINGS, lettersOf, letterValue, scriptOf, tokensOf, valueOf, wordsOf, type Script } from "../src/lib/letter-values";
import { FAMOUS, LETTER_FACT_IDS, LETTER_FACTS, LETTER_FACTS_KEY, LETTER_PUZZLES_KEY, OLD_PUZZLE_IDS, SEFER_YETZIRAH } from "../src/lib/letter-examples";
import { LETTER_TEXTS, letterReadHref } from "../src/lib/letter-texts";
import { labLineFor } from "../src/lib/cross-links";
import { EN_WORDS, englishForSpelling, englishForWord, keyLetter, LETTER_SOUND, otherScriptsFor, soundOf, TRY_WORDS, wordForEnglish } from "../src/lib/letter-sounds";
import { hasJourney } from "../src/lib/journey-words";
import { ENGLISH } from "../src/lib/layer-english";
import { LAYER_VERSES } from "../src/lib/layer-verses";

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

// ---- "Did you know": every card's numbers computed (hub fee6cfd5 round 2: the cards replaced the puzzles)
const fact = Object.fromEntries(LETTER_FACTS.map((f) => [f.id, f]));
eq(LETTER_FACT_IDS.length, new Set(LETTER_FACT_IDS).size, "card ids are unique");
ok(LETTER_FACTS.length >= 12, `a deck of ${LETTER_FACTS.length} cards`);
for (const id of OLD_PUZZLE_IDS) ok(!!fact[id], `the old puzzle ${id} is a card: solved ones count as seen`);
for (const f of LETTER_FACTS) {
  for (const w of f.words ?? []) {
    eq(valueOf(w.word, w.script), w.value, `card ${f.id}: ${w.say} counts ${w.value}`);
    ok(scriptOf(w.word) === w.script && !!w.say && !!w.means, `card ${f.id}: ${w.say} is written in ${w.script}, with its English`);
  }
  ok(f.body.length > 40 && !/\bproves?\b|proof that|hidden message|prophesied|coincidence\?/i.test(f.body + f.title), `card ${f.id}: a careful note, never proof`);
  if (f.tag === "tradition") ok(!!f.source && f.source.length > 8, `card ${f.id}: a tradition says where it is written`);
  // every number in the big line and the body is one the card's words or arithmetic below give (no stray figures)
  if (f.link) {
    const h = f.link.href;
    if (h.charAt(0) === "#") ok(["#verse-gen", "#verse-jhn", "#verse-fatiha", "#tables", "#count"].includes(h) || (h.startsWith("#famous-") && FAMOUS.some((x) => `#famous-${x.id}` === h)), `card ${f.id}: ${h} is on the page`);
    else if (h.startsWith("/word-journeys?w=")) ok(hasJourney(h.split("=")[1]), `card ${f.id}: ${h} has a journey`);
    else if (h.startsWith("/articles/")) ok(existsSync(path.join(root, "data/articles", h.slice(10).split(/[?#]/)[0], "medium.md")), `card ${f.id}: the essay ${h} exists`);
    else {
      // /read/<work>/<book>/<chapter>[?v=…]#v<verse>: that verse is in the text as served
      const m = /^\/read\/([a-z0-9-]+)\/([a-z0-9-]+)\/(\d+)(?:\?v=[a-z,]+)?(?:#v(\d+))?$/.exec(h);
      ok(!!m, `card ${f.id}: a reader link (${h})`);
      if (m) {
        const dir = path.join(root, "public/texts", m[1]);
        const vers = existsSync(dir) ? readdirSync(dir).filter((v) => existsSync(path.join(dir, v, `${m[2]}.json`))) : [];
        ok(vers.length > 0, `card ${f.id}: ${m[1]}/${m[2]} is on the site`);
        if (vers.length && m[4]) {
          const ch = (JSON.parse(read(`public/texts/${m[1]}/${vers[0]}/${m[2]}.json`)).chapters[m[3]] ?? { verses: [] }) as { verses: { v: string; t: string }[] };
          ok(ch.verses.some((v) => v.v === m[4]), `card ${f.id}: ${m[2]} ${m[3]}:${m[4]} exists`);
        }
      }
    }
  }
}
// the arithmetic each card states
eq(valueOf(gen11, "hebrew"), 37 * 73, "card 73: Genesis 1:1 = 37 × 73");
eq(String(37).split("").reverse().join(""), "73", "card 73: 37 and 73 are mirrors");
eq((73 * 74) / 2, 2701, "card triangle: 1 + … + 73 = 2701");
eq(wordsOf(gen11, "hebrew").length, 7, "card seven: Genesis 1:1 has 7 words");
eq(lettersOf(gen11, "hebrew").length, 28, "card seven: and 28 letters");
eq(wordsOf(gen11, "hebrew")[2].value, 86, "card 86: Elohim is the third word, 86");
const logos = wordsOf(jhn11, "greek").filter((w) => w.value === 373);
eq(logos.length, 3, "card 373: logos three times in John 1:1");
eq(String(373).split("").reverse().join(""), "373", "card 373: reads the same both ways");
const jw = wordsOf(jhn11, "greek");
eq(jw[jw.length - 4].value, 284, "card 284: Θεὸς in \"and the Word was God\" (John 1:1)");
ok(jw[jw.length - 4].text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === "θεος", "card 284: that word is Θεὸς");
eq(valueOf("α", "greek") + valueOf("ω", "greek"), 801, "card dove: alpha + omega = 801");
eq(valueOf(q11, "arabic"), 786, "card 786: Quran 1:1");
eq(valueOf("אחד", "hebrew") + valueOf("אהבה", "hebrew"), valueOf("יהוה", "hebrew"), "card 13: echad + ahavah = YHWH");
eq(valueOf("יהוה", "hebrew") + valueOf("אדני", "hebrew"), valueOf("אמן", "hebrew"), "card amen: YHWH + Adonai = amen");
eq(valueOf("טו", "hebrew"), valueOf("יה", "hebrew"), "card 15: tet-vav = yod-he = 15");
eq(valueOf("טז", "hebrew"), 16, "card 15: tet-zayin = 16");
eq((22 * 21) / 2, SEFER_YETZIRAH.gates, "card 231");
ok(/22 \\u00d7 21 \\u00f7 2 = 231|22 × 21 ÷ 2 = 231/.test(read("src/lib/letter-examples.ts")), "card 231 shows its sum");
// a tradition card's words are where it says: the Talmud's own text on the site names the same numbers
const talmud = (b: string, c: string, v: string) => (JSON.parse(read(`public/texts/talmud/davidson/${b}.json`)).chapters[c].verses as { v: string; t: string }[]).find((x) => x.v === v)!.t;
ok(/seventy/.test(talmud("eruvin", "65", "19")) && /secret/i.test(talmud("eruvin", "65", "19")), "card wine: Eruvin 65a says wine and secret are seventy");
ok(/three hundred and sixty[ -]four/.test(talmud("yoma", "20", "1")), "card satan: Yoma 20a says HaSatan is 364");
ok(/318/.test(talmud("nedarim", "32", "17")) && /Eliezer/.test(talmud("nedarim", "32", "17")), "card 318: Nedarim 32a reads 318 as Eliezer");
ok(/eight hundred and one/.test((JSON.parse(read("public/texts/ante-nicene-fathers/anf/irenaeus-1.json")).chapters["14"].verses as { v: string; t: string }[]).find((x) => x.v === "6")!.t), "card dove: Irenaeus 1.14.6 gives the dove 801");
ok(/two hundred and thirty-one gates/.test(JSON.parse(read(`public/texts/sepher-yetzirah/${readdirSync(path.join(root, "public/texts/sepher-yetzirah"))[0]}/sepher-yetzirah.json`)).chapters["2"].verses.find((x: { v: string }) => x.v === "4").t), "card 231: Sefer Yetzirah 2:4 says 231 gates");
// the 888 card's second word is one of the Greek NT's own 888s (the list under Jesus)
{
  const g = JSON.parse(read("public/letter-sums/greek.json")) as { values: Record<string, [number, ...[string, number, string, string?, string?][]]> };
  ok(g.values["888"].slice(1).some((x) => Array.isArray(x) && x[0] === "λεγων"), "card 888: λέγων is among the NT's 888s");
}
// the badge: flip through every card; the old puzzles still count
{
  const badges = read("src/lib/lab-badges.ts");
  ok(/LETTER_FACT_IDS\.length\} \\u201cDid you know\\u201d cards/.test(badges), "the badge asks for every card there is");
  ok(/OLD_PUZZLE_IDS\.every\(/.test(badges) && /readJson\(LETTER_PUZZLES_KEY\)/.test(badges) && /readJson\(LETTER_FACTS_KEY\)/.test(badges), "all seven old puzzles solved still counts as the whole deck");
  eq(LETTER_PUZZLES_KEY, "va-layers:v1", "the old puzzles' key is still read");
  ok((LETTER_FACTS_KEY as string) !== LETTER_PUZZLES_KEY, "cards seen have their own key (seeing seven cards isn't the old seven puzzles)");
}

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
ok(view.includes('id="verse-gen"') && view.includes('id="puzzles"') && view.includes('id="facts"'), "#verse-gen, #facts and the old #puzzles anchor exist");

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
  const chip = tools.slice(tools.indexOf("{TRY_WORDS.filter("), tools.indexOf("which words make it?"));
  ok(chip.lastIndexOf("{t.en}") > 0 && chip.lastIndexOf("{t.en}") < chip.indexOf("{word}") && chip.indexOf("{word}") < chip.lastIndexOf("{t.say}") && chip.lastIndexOf("{t.say}") < chip.lastIndexOf("valueOf(word"), "try chips read: English · word · spelling · value");
  ok(tools.includes('id="tables"') && page.includes("aside={<LetterKey />}"), "the letter key is the side panel (#tables)");
  ok(/letterHover\(script, l\.ch\)/.test(page) && /className="lt-b"/.test(page), "the beads light the letter key");
  ok((tools.match(/letterHover\(/g) ?? []).length >= 4, "chips, the key and the Sefer Yetzirah letters light the key");
  ok(/onFocus: \(\) => letterFocus\.set/.test(tools), "the key lights on focus too, not only on hover");
  for (const f of FAMOUS) ok(tools.includes(`${/^[a-z]+$/.test(f.id) ? f.id : `"${f.id}"`}: { en:`), `famous ${f.id} has a plain English name on its tile`);
  // Fable, Dec 24: a tab change (by tap or by #verse-… link) stops the tones; the Quran's tab never sounds
  const setTabFn = page.slice(page.indexOf("const setTab = (t: Tab) => {"), page.indexOf("const [scrollTo, setScrollTo]"));
  ok(/stopPlaying\?\.\(\)/.test(setTabFn) && setTabFn.indexOf("stopPlaying") < setTabFn.indexOf("setTabState(t)"), "a tab change stops the tones before switching");
  const hashGo = page.slice(page.indexOf("const t = TAB_OF[window.location.hash];"), page.indexOf('window.addEventListener("hashchange", go)'));
  ok(/stopPlaying\?\.\(\)/.test(hashGo), "a #verse-… link stops the tones too");
  ok(/script === "arabic" \? \([\s\S]{0,200}<span role="note"[\s\S]{0,900}No tones for the Quran/.test(page), "the Quran's tab has a note in the play button's place");
  ok(page.includes("after={<LettersFooter />}"), "the footer comes after the columns, so the letter key (below 1024px) is before it");
  ok(tools.includes("checking a claim yourself") && tools.includes("A match isn&rsquo;t a link between verses."), "Count a verse frames the same-total search honestly");
  ok(/\{ever && <VerseCounterBody \/>\}/.test(tools), "folding the verse counter keeps its place");
  ok(page.indexOf("<Tones ") > 0 && page.indexOf("<Tones ") < page.indexOf("<WordCounter />"), "the tones come first");
  ok(/hidden=\{!open\}/.test(tools) && tools.includes("What it&rsquo;s for:"), "Count a verse says what it is for and stays folded until asked");
  ok(tools.includes("export function Dir(") && (page.match(/<(Dir|ViewDir) /g) ?? []).length >= 2, "strands and words say which way they read");
  ok(!/\.\w+\/\d{1,3}\b/.test((tools + page).replace(/\/\/[^\n]*/g, "").replace(/https?:[^\s"]+/g, "").match(/className="[^"]*"/g)?.join(" ") ?? ""), "no colour/opacity classes (Tailwind's color-mix, not in Safari 15.6)");
}

// ---- round 2 (my brother, hub fee6cfd5, Dec 24)
{
  const tools = read("src/components/letters-tools.tsx");
  const page = read("src/components/layers-view.tsx");
  const bar = read("src/components/lab-top-bar.tsx");
  const abar = read("src/components/article-top-bar.tsx");
  const share = read("src/components/bar-share-button.tsx");
  // 1. the rail and the key stay below the top bar while the page scrolls; below 1024px a button reaches the key
  // (the fix is the shared one now: components/lab/tool-shell.tsx, every tool)
  const shell = read("src/components/lab/tool-shell.tsx");
  ok(/<nav aria-label=\{label\} className="[^"]*lg:sticky lg:top-\[var\(--tool-top,/.test(shell) && /<aside className=[^>]*xl:top-\[var\(--tool-top\)\][^>]*xl:max-h-\[var\(--tool-room\)\]/.test(shell), "the rail (its title too) and the side panel stick below the bar");
  ok(/setProperty\("--tool-bar"/.test(shell) && !/--lt-|STICKY_CSS/.test(page), "the bar's height is measured in the shell; Letters has no offset of its own");
  ok(!/xl:max-h-\[calc\(100vh-6rem\)\]/.test(tools) && /className="lt-key [^"]*lg:max-h-\[calc\(var\(--tool-room,calc\(100vh-7\.625rem\)\)-0\.25rem\)\]/.test(tools), "the key's height follows the bar, not a fixed 6rem (less the side panel's 0.25rem of padding: one scrollbar)");
  ok(/function KeyJump\(/.test(page) && /lg:hidden print:hidden/.test(page) && page.includes("<KeyJump />") && page.includes("Back to where you were"), "below 1024px: a Key button, then Back");
  // 2. sections told apart: a band, a rule and a glyph in each section's colour; the tones in their script's
  ok(tools.includes("export function LetterSection(") && !/<FlowSection/.test(tools + page), "every section is a LetterSection");
  for (const [id, hue] of [["tones", "HUE[TABS"], ["count", "HUE.count"], ["famous", "HUE.famous"], ["verse", "HUE.verse"], ["facts", "HUE.facts"]]) ok(new RegExp(`id="${id}"\\s+hue=\\{${hue.replace(/[.[]/g, "\\$&")}`).test(tools + page), `#${id} has its colour`);
  ok(!/className="[^"]*\b(bg|text|border|from|to|ring)-[a-z]+(-\d+)?\/\d+/.test(tools + page), "colours are rgba (tint), no /NN classes");
  // 3. the puzzles are gone
  ok(!/Solve them from the verses|function Puzzles|accept: \//.test(page + read("src/lib/letter-examples.ts")), "no question puzzles left");
  ok(/<Facts \/>/.test(page) && page.includes("Surprise me") && /ArrowRight/.test(page.slice(page.indexOf("function Facts("))), "the deck: next, previous, surprise, arrow keys");
  // 4. English in step with the tones
  for (const v of LAYER_VERSES) {
    const e = ENGLISH[v.id];
    eq(e.parts.map((x) => (typeof x === "string" ? x : x[0])).join(""), e.text, `${v.id}: the English parts make the English line`);
    const n = wordsOf(v.text, v.script as Script).length;
    const used = e.parts.flatMap((x) => (typeof x === "string" ? [] : x[1]));
    ok(used.every((i) => Number.isInteger(i) && i >= 0 && i < n), `${v.id}: every English phrase points at a word of the verse (${n})`);
    ok(new Set(used).size >= n - (v.id === "gen" ? 1 : 0), `${v.id}: every word but the object marker has its English`);
  }
  ok(/englishLit=\{wordLit\(1\)\}/.test(page) && /englishLit=\{wordLit\}/.test(page) && /<EnglishLine english=\{english\} lit=\{englishLit\}/.test(page), "the English lights with the bead sounding (Genesis and John)");
  ok(/sounding=\{sounding === focus \? soundingWord : -1\}/.test(page) && /ring-2 ring-accent/.test(page), "the word sounding is ringed in the word row too");
  // 5. the Quran: a note where the play button would be (checked above), and its tab says so
  ok(/t\.script === "arabic" && <span[^>]*> · no tones<\/span>/.test(page), "the Quran's tab says no tones");
  // 6. pointing at a word follows it, as tapping does; a touch only taps
  ok((page.match(/onPointerEnter=\{\(e\) => e\.pointerType === "mouse" && onHover\?\.\(i\)\}/g) ?? []).length === 1 && /onPointerLeave/.test(page) && (page.match(/onHover=\{setHover\}/g) ?? []).length === 2, "hover follows a word on the strand (mouse only), in both cards");
  ok(/word=\{lit < 0 \? viewWord : strandWord\}/.test(page) && /word=\{lit < 0 \? shownWord : word\}/.test(page), "the strand shows the word pointed at while nothing plays");
  // 7. any word, both ways
  ok(tools.includes('kicker="Count a word or name"') && !/Your name|Count your name/.test(tools + page), "renamed: Count a word or name");
  ok(tools.includes("Spelling your letters") && tools.includes("The {SCRIPT_NAME[script]} word for"), "which way it counts is shown, with a switch");
  eq(wordForEnglish("peace", "hebrew")?.word, "שלום", "peace -> shalom");
  eq(wordForEnglish(" Peace ", "hebrew")?.say, "shalom", "Peace (any case, spaces) -> shalom");
  eq(englishForSpelling("shalom", "hebrew"), "peace", "shalom -> peace");
  eq(wordForEnglish("word", "greek")?.word, "λόγος", "word -> logos");
  eq(englishForSpelling("logos", "greek"), "word", "logos -> word");
  eq(englishForSpelling("agapē", "greek"), "love", "agapē (with its mark) -> love");
  eq(fromLatin("peace", "hebrew").length <= 4 && wordForEnglish("peace", "hebrew")?.word !== fromLatin("peace", "hebrew"), true, "peace by meaning isn't peace spelled letter by letter");
  ok(otherScriptsFor("peace", "hebrew").map((w) => w.script).join() === "greek,arabic", "peace in the other alphabets too");
  eq(wordForEnglish("constructor", "hebrew"), undefined, "a prototype name is no word");
  for (const s of ["hebrew", "greek", "arabic"] as Script[]) {
    const mine = EN_WORDS.filter((w) => w.script === s);
    ok(mine.length >= 10, `${s}: ${mine.length} English words`);
    const keys = mine.flatMap((w) => w.en);
    eq(keys.length, new Set(keys).size, `${s}: no English word twice`);
    for (const w of mine) {
      ok(scriptOf(w.word) === s && valueOf(w.word, s) > 0 && w.en.every((e) => e === e.toLowerCase().trim()), `${s} "${w.en[0]}": ${w.say} in ${s} letters, counted`);
      // a usual spelling of the same Latin word must agree with the list
      const k = KNOWN_SPELLINGS[s][w.say.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s-]+/g, "")];
      if (k) eq(valueOf(k, s), valueOf(w.word, s), `${s} ${w.say}: the list and the usual spelling agree`);
    }
  }
  for (const t of TRY_WORDS) ok(!wordForEnglish(t.en, t.script) || valueOf(wordForEnglish(t.en, t.script)!.word, t.script) === valueOf(fromLatin(t.say, t.script), t.script), `try word ${t.en}: the English and the spelling agree`);
  // 8. Share in the top bar; the count keeps its state in the address
  ok(!/Copy a link to this count|copyLink/.test(tools), "no \u201ccopy a link to this count\u201d");
  ok(/useCountInAddress\(trimmed, script, spell\)/.test(tools) && /q\.set\("w"/.test(tools) && /q\.set\("s", script\)/.test(tools) && /"#count"/.test(tools) && /replaceState\(window\.history\.state/.test(tools), "the count is kept in the address (?w=&s=#count)");
  ok(/q\.get\("sp"\) === "1"/.test(tools), "a shared spelled-out count opens spelled out");
  ok(/<BarShareButton \/>/.test(bar) && /<BarShareButton \/>/.test(abar), "Share in the Study lab's and the Articles landing's bars");
  ok(/window\.location\.href/.test(share) && /shareLink\(/.test(share) && /Link copied/.test(share) && /window\.prompt\(/.test(share) && /role="status"/.test(share), "Share: the address as it is, the share sheet or a copy with a note, else the link to copy");
  ok(/BAR_BUTTON/.test(share) && /ShareIcon width=\{19\} height=\{19\}/.test(share) && /ShareIcon width=\{19\} height=\{19\}/.test(read("src/components/article-study.tsx")), "the same round button and icon as an article's Share");
  // 9. the words that share a value have their English
  const g = JSON.parse(read("public/letter-sums/greek.json")) as { values: Record<string, [number, ...(string | number)[][]]> };
  const row888 = g.values["888"].slice(1) as (string | number)[][];
  for (const [w, means] of [["λεγων", "saying"], ["δεδωκεν", "has given"]]) ok(row888.some((x) => x[0] === w && x[4] === means && typeof x[3] === "string"), `888: ${w} has its Latin spelling and English (${means})`);
  const h = JSON.parse(read("public/letter-sums/hebrew.json")) as { values: Record<string, [number, ...(string | number)[][]]> };
  ok((h.values["376"].slice(1) as (string | number)[][]).some((x) => x[0] === "שלום" && x[4] === "peace"), "376: shalom is peace");
  let glossed = 0, listed = 0;
  for (const [, ...top] of Object.values(g.values)) for (const x of top as (string | number)[][]) {
    listed++;
    if (x.length === 5) glossed++;
  }
  ok(glossed / listed > 0.9, `most listed Greek words have English (${glossed}/${listed})`);
  ok(/\[w, times, ref, say, means\]/.test(tools) && /<span className="text-ink">\{means\}<\/span>/.test(tools), "the list shows each word's English");
}

// ---- Fable's review of round 2 (Dec 24)
{
  const page = read("src/components/layers-view.tsx");
  const tools = read("src/components/letters-tools.tsx");
  const build = read("scripts/build-letter-sums.mts");
  type Row = Record<string, [number, ...(string | number)[][]]>;
  const heb = (JSON.parse(read("public/letter-sums/hebrew.json")) as { values: Row }).values;
  const ara = (JSON.parse(read("public/letter-sums/arabic.json")) as { values: Row }).values;
  const grk = (JSON.parse(read("public/letter-sums/greek.json")) as { values: Row }).values;
  // the divine name is shown as written, never pronounced
  const yhwh = (heb["26"].slice(1) as (string | number)[][]).find((x) => x[0] === "יהוה");
  ok(!!yhwh && yhwh[3] === "YHWH" && yhwh[4] === "the LORD", `יהוה is "YHWH", "the LORD" (${yhwh?.slice(3).join(" / ")})`);
  let yahweh = 0;
  for (const f of [heb, grk]) for (const [, ...top] of Object.values(f)) for (const x of top as (string | number)[][]) if (/yahweh/i.test(`${x[3] ?? ""} ${x[4] ?? ""}`)) yahweh++;
  eq(yahweh, 0, "no listed word says Yahweh");
  ok(/DIVINE_SHOWN\[/.test(build) && build.includes('import { DIVINE_SHOWN } from "../src/lib/word-journeys"'), "the build uses Word journeys' divine-name spellings");
  // the Quran word glosses are a pilot: none in the public lists
  let arGlossed = 0;
  for (const [, ...top] of Object.values(ara)) for (const x of top as (string | number)[][]) if (x.length > 3) arGlossed++;
  eq(arGlossed, 0, "arabic.json carries no Quran word glosses");
  ok(!/quran-words/.test(build.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")), "the build doesn't read public/quran-words");
  // glosses read as English
  let backwards = 0;
  for (const f of [heb, grk]) for (const [, ...top] of Object.values(f)) for (const x of top as (string | number)[][]) if (/ (my|your|his|its|our|their)$|^do be /.test(String(x[4] ?? ""))) backwards++;
  eq(backwards, 0, "no \u201cfather my\u201d or \u201cdo be\u201d glosses");
  // the Quran's tab: no music heading, no score
  ok(/title=\{tab === "fatiha" \? "See a verse as beads" : "Hear a verse as music"\}/.test(page) && /glyph=\{tab === "fatiha" \?/.test(page), "the Quran's tab has a neutral heading");
  ok(/<ViewSwitch noScore=\{script === "arabic"\} \/>/.test(page) && /view === "score" && p\.script !== "arabic"/.test(page), "the Quran's card offers no score and never draws one");
  // one Share on a Pop culture card's page
  ok(/<LabTopBar share=\{false\} \/>/.test(read("src/app/pop-culture-bible/[id]/page.tsx")) && /<SharePageButton /.test(read("src/app/pop-culture-bible/[id]/page.tsx")), "a Pop culture card's page has one Share (its own)");
  ok(/\{share && !privateHome && <BarShareButton \/>\}/.test(read("src/components/lab-top-bar.tsx")), "the bar's Share can be left out");
  // credit, copy, cards
  ok(/Hebrew and Greek words&rsquo; sounds and meanings: STEP Bible[\s\S]{0,200}creativecommons\.org\/licenses\/by\/4\.0/.test(page), "STEP credited for Hebrew and Greek, with the licence link");
  ok(!/with puzzles/.test(read("src/components/bible-numbers-view.tsx")) && !/puzzles?\b/i.test(read("src/lib/study-lab.ts").split("\n").filter((l) => l.includes("aleph-alpha-alif") || l.includes("Letters as numbers")).join("\n")), "no puzzle copy about this tool");
  const card = (id: string) => LETTER_FACTS.find((f) => f.id === id)!;
  ok(/Kabbalah, repeated by later teachers such as the Shelah/.test(card("86").source ?? ""), "card 86's source");
  ok(card("seven").body.includes("an account built on seven days"), "card seven: an account built on seven days");
  ok(/traditional teaching, found in Kabbalistic writing/.test(card("amen").source ?? ""), "card amen's source");
  ok(card("serpent").body.includes("some Christians"), "card serpent: some Christians");
  ok(card("786").body.includes("Some Muslims") && card("786").body.includes("(Pickthall)") && card("786").body.includes("the Beneficent, the Merciful"), "card 786: some Muslims, Pickthall's wording");
  ok(/isn\u2019t written 10 \+ 5/.test(card("15").title) && !/backwards/.test(card("15").title), "card 15: a substitute, not a reversal");
  // the deck and the badge agree; sums read left to right; the share link keeps what's typed; the Key button waits
  ok(/OLD_PUZZLE_IDS\.every\(\(id\) => solved\.indexOf\(id\) >= 0\) \? LETTER_FACTS\.map/.test(page), "all seven old puzzles: the deck shows every card seen, as the badge does");
  ok(/<bdi \{\.\.\.letterHover\(w\.script, l\.ch\)\}/.test(page), "a card's sum isolates each letter (reads left to right)");
  ok(/const INPUT_MAX = 120/.test(tools) && (tools.match(/INPUT_MAX\)/g) ?? []).length === 3 && !/slice\(0, (80|120)\)/.test(tools), "typed and shared words have the same limit");
  ok(/tones\.getBoundingClientRect\(\)\.top < 140/.test(page) && /past \|\| from !== null \? "inline-flex" : "hidden"/.test(page), "the Key button waits until the reader is past the opening");
  ok(!/puzzles solved only from the verses/.test(page), "the page's header comment is current");
}
// ---- round 3 (my brother, hub fee6cfd5, Dec 24)
{
  const tools = read("src/components/letters-tools.tsx");
  const page = read("src/components/layers-view.tsx");
  const shell = read("src/components/lab/tool-shell.tsx");
  const css = read("src/app/globals.css");
  // 1. a word typed or picked in its own letters keeps its English
  ok(/\{!latin && <WordEnglish script=\{script\} words=\{words\} \/>\}/.test(tools) && (tools.match(/onPick=\{pickWord\}/g) ?? []).length === 2, "a picked spelling shows its English");
  eq(englishForWord("שָׁלוֹם", "hebrew")?.means, "peace", "pointed shalom -> peace");
  eq(englishForWord("λόγος", "greek")?.means, "word", "λόγος -> word");
  eq(englishForWord("سلام", "arabic")?.means, "peace", "salam -> peace");
  eq(englishForWord("الله", "arabic")?.means, "God", "Allah is \u201cGod\u201d, with its capital");
  eq(englishForSpelling("Allah", "arabic"), "God", "and typed in Latin letters");
  ok(tools.includes("ownEnglishFor(script, bare) ?? englishForWord(bare, script)"), "the page's own English comes first");
  eq(englishForWord("constructor", "hebrew"), undefined, "a prototype name has no English");
  // 2. no letter keyboard, no choice of count
  ok(!/Or tap the|great \(finals|western order|setKeys|setVariant|<option value="gadol"/.test(tools), "the letter keyboard and the count choice are gone");
  // 3. the famous numbers: exactly the words counted, each with its English, adding up
  for (const f of FAMOUS) {
    for (const [word, value, parts] of [[f.word, f.value, f.parts], ...(f.alt ? [[f.alt.word, f.alt.value, f.alt.parts] as const] : [])] as const) {
      eq(parts.map((p) => p.w).join("").replace(/ /g, ""), word.replace(/ /g, ""), `famous ${f.id}: the words shown are the words counted`);
      eq(parts.reduce((a, p) => a + valueOf(p.w, f.script), 0), value, `famous ${f.id}: the words shown add up`);
      ok(parts.every((p) => !!p.say && !!p.en), `famous ${f.id}: each counted word has its English`);
    }
    ok(f.counted.length > 10, `famous ${f.id} says what is counted`);
  }
  const oneLove = FAMOUS.find((f) => f.id === "one-love")!;
  ok(/not counted/.test(oneLove.counted) && /traditional reading/.test(oneLove.note), "one and love: “and” isn't counted; the link is a reading");
  ok(/not counted/.test(fact["13"].counted ?? "") && /traditional reading/.test(fact["13"].body), "13 + 13: “and” isn't counted");
  ok(/traditional reading/.test(FAMOUS.find((f) => f.id === "eliezer")!.counted), "318 as Eliezer is a traditional reading");
  ok(tools.includes("parts={tileParts(f)}") && page.includes("{f.counted && "), "tiles and cards show it");
  // 4. the key held on the right from 1024px
  ok(/asideRail/.test(page) && /lg:sticky lg:top-\[var\(--tool-top\)\]/.test(shell) && /lg:grid-cols-4 xl:grid-cols-5/.test(tools), "the key is a rail from 1024px");
  // 5. Library Across at the foot, on Verses Across only
  ok(/SITE_SIDE === "scriptures" && \(\s*<a href=\{OTHER_ORIGIN \+ "\/"\}/.test(page), "a Library Across link at the bottom");
  // 6. the words to try follow the alphabet
  ok(/TRY_WORDS\.filter\(\(t\) => t\.script === script\)/.test(tools) && /TRY_NUMBER\[script\]/.test(tools), "try words follow the alphabet");
  for (const s of ["hebrew", "greek", "arabic"] as Script[]) ok(TRY_WORDS.filter((t) => t.script === s).length >= 4, `${s}: at least four words to try`);
  // 7. the rail's globes, still with reduced motion
  ok(/lab-orb/.test(shell) && /hue: HUE\.famous/.test(page) && /prefers-reduced-motion: reduce\) \{\s*\.lab-orb, \.lab-orb-on::after \{ animation: none; \}/.test(css), "coloured globes that keep still with reduced motion");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
