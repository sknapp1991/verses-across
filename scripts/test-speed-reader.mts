/**
 * The Speed reader's pacing and links (Dec 23 refresh, my brother's hub 2b39107e): src/lib/speed-reader.ts.
 *
 *  - words: every word is a slice of the verse as written; each word's pause kind (none, clause, sentence or verse
 *    end) and weight (longer at punctuation and for long words); a lone mark never flashes alone
 *  - the focus letter about a third of the way in, quotes not counted; joined scripts shown whole
 *  - back / forward a sentence
 *  - the gentle start (the first words after Play stay a little longer, then the chosen speed)
 *  - phrases for the still, non-flashing way of reading: end at a clause, a sentence, the verse or 4 words
 *  - step times: the chapter's average pace is the speed asked for; the floor at very high speeds
 *  - the − / + speed steps
 *  - links in: ?r=work/version/book/chapter(&at=verse) round-trips; the older ?ch=psa.23 still reads; odd input is
 *    refused; every work/version/book id on the site fits the link's shape
 *  - the reader's entry point: one "Speed read this chapter" row, in the Aa panel (desktop) and the Aa sheet (phone),
 *    only for works the Speed reader can show, and only on Verses Across
 *
 *   npx tsx scripts/test-speed-reader.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  delayOf,
  focusIndex,
  parseSpeedRead,
  phraseEnd,
  rampFactor,
  sentenceBack,
  sentenceForward,
  speedReadHref,
  speedReadable,
  splitWord,
  stepMs,
  stepWpm,
  tokenize,
  verseStartIndex,
  workGroups,
  type Verse,
} from "../src/lib/speed-reader";
import { booksOfWork, catalog, versionsForWork } from "../src/lib/catalog";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");

/* ---------- words ---------- */
const gen: Verse[] = [
  { v: "1", t: "In the beginning God created the heaven and the earth." },
  { v: "2", t: "And the earth was without form, and void; and darkness was upon the face of the deep." },
  { v: "3", t: "And God said, Let there be light: and there was light ¶" },
];
const toks = tokenize(gen);
const words = toks.map((t) => gen[t.verse].t.slice(t.s, t.e));
ok(words.every((w) => w.trim() === w && w.length > 0), "every word is a slice of its verse, no spaces");
ok(!words.includes("¶"), "a lone mark joins the word before it");
eq(words[words.length - 1], "light ¶", "the closing mark stays with the last word");
const at = (w: string) => toks[words.indexOf(w)];
eq(at("earth.").brk, 2, "a full stop ends a sentence");
eq(at("form,").brk, 1, "a comma is a clause");
eq(at("void;").brk, 1, "a semicolon is a clause");
eq(at("said,").brk, 1, "a comma inside a verse");
eq(at("light ¶").brk, 2, "the end of a verse is a full pause");
eq(at("God").brk, 0, "a plain word has no pause");
ok(at("earth.").weight > at("form,").weight && at("form,").weight > at("God").weight, "sentence > clause > plain");
eq(toks.filter((t) => t.start).length, 3, "each verse starts a sentence here");
ok(tokenize([{ v: "1", t: "Mahershalalhashbaz went" }])[0].weight > 1, "a long word stays a little longer");
ok(tokenize([{ v: "1", t: "Mahershalalhashbaz went" }])[0].weight <= 1.5, "but never more than half as long again");
eq(tokenize([{ v: "1", t: "" }, { v: "2", t: "   " }]).length, 0, "empty verses give no words");

// a mark after the full stop keeps the sentence pause ("light. ¶" in the middle of a verse)
{
  const t = tokenize([{ v: "1", t: "And there was light. ¶ And God saw the light" }]);
  eq(t[3].brk, 2, "a ¶ after a full stop keeps the sentence pause");
  eq(t[4].start, true, "and the next word starts a sentence");
}
// Ge'ez: ። ends a sentence, ፣ and ፤ are clauses
{
  const v = "ወይቤ፣ እግዚአብሔር፤ ይኩን ብርሃን። ወኮነ";
  const t = tokenize([{ v: "1", t: v }]);
  eq(t.map((k) => k.brk), [1, 1, 0, 2, 2], "Ge'ez ፣ ፤ are clauses, ። a sentence (and the verse end)");
  eq(t[4].start, true, "after ። a new sentence");
}
// Hebrew with points: sof pasuq ends the verse's sentence; the focus letter keeps its points
{
  const v = "בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ׃";
  const t = tokenize([{ v: "1", t: v }]);
  eq(t.length, 7, "Hebrew: seven words");
  eq(t[6].brk, 2, "Hebrew: sof pasuq is a full pause");
  const sp = splitWord(v.slice(t[0].s, t[0].e))!;
  ok(!!sp && sp.before + sp.focus + sp.after === v.slice(t[0].s, t[0].e), "Hebrew: the split puts the word back together");
  ok(!!sp && /^\p{L}\p{M}*$/u.test(sp.focus), "Hebrew: the focus letter is one letter with its points");
}
// Chinese: no spaces, cut into short pieces; punctuation stays with its piece and gives the pause
{
  const v = "起初，神创造天地。地是空虚混沌。";
  const t = tokenize([{ v: "1", t: v }]);
  const pieces = t.map((k) => v.slice(k.s, k.e));
  eq(pieces.join(""), v, "Chinese: the pieces put the verse back together");
  ok(pieces.every((p) => [...p.replace(/[，。]/g, "")].length <= 3), "Chinese: pieces of at most three characters");
  eq(pieces[0], "起初，", "Chinese: the comma stays with its piece");
  eq(t[0].brk, 1, "Chinese: ， is a clause");
  eq(t.filter((k) => k.brk === 2).length, 2, "Chinese: two sentences");
}

/* ---------- the focus letter ---------- */
eq([1, 2, 5, 6, 9, 10, 13, 14, 30].map(focusIndex), [0, 1, 1, 2, 2, 3, 3, 4, 4], "focus letter about a third of the way in");
eq(splitWord("beginning"), { before: "be", focus: "g", after: "inning" }, "beginning");
eq(splitWord("“Let"), { before: "“L", focus: "e", after: "t" }, "an opening quote isn't counted");
eq(splitWord("بِسْمِ"), null, "Arabic is shown whole");

/* ---------- sentences ---------- */
const v2 = words.indexOf("And");
eq(sentenceForward(toks, 0), v2, "forward a sentence: the next verse");
eq(sentenceBack(toks, v2 + 3), v2, "back: the start of this sentence");
eq(sentenceBack(toks, v2), 0, "back again at a sentence start: the one before");
eq(sentenceForward(toks, toks.length - 1), toks.length - 1, "forward at the end stays at the end");

/* ---------- the gentle start ---------- */
eq([0, 1, 2, 3, 4, 50].map(rampFactor), [1.6, 1.4, 1.25, 1.1, 1, 1], "gentle start, then the chosen speed");

/* ---------- phrases ---------- */
eq(phraseEnd(toks, 0), 3, "a phrase is at most 4 words");
const formI = words.indexOf("form,");
eq(phraseEnd(toks, formI - 2), formI, "a phrase ends at a comma");
const lightI = words.indexOf("light ¶");
eq(phraseEnd(toks, lightI), lightI, "a phrase never crosses into the next verse (the last word)");
const earthI = words.indexOf("earth.");
eq(phraseEnd(toks, earthI - 1), earthI, "a phrase ends with its verse");
eq(phraseEnd(toks, 0, 1), 0, "phrases of one word when asked");
// walking phrases covers every word exactly once
{
  const seen: number[] = [];
  for (let i = 0; i < toks.length; i = phraseEnd(toks, i) + 1) for (let k = i; k <= phraseEnd(toks, i); k++) seen.push(k);
  eq(seen, toks.map((_, i) => i), "phrases cover every word once, in order");
}

/* ---------- step times ---------- */
{
  const mean = toks.reduce((n, t) => n + t.weight, 0) / toks.length;
  const all = stepMs(toks, 0, toks.length - 1, 250, mean, 0);
  const want = (toks.length / 250) * 60000;
  ok(Math.abs(all - want) / want < 0.01, `the chapter's average pace is the speed asked for (${Math.round(all)} vs ${Math.round(want)} ms)`);
  ok(stepMs(toks, 0, 0, 250, mean, 0, 1.6) > stepMs(toks, 0, 0, 250, mean, 0), "the gentle start makes the step longer");
  eq(stepMs(toks, 0, 0, 100000, mean, 35), 35, "the floor holds at very high speeds");
  eq(
    Math.round(stepMs(toks, 0, 3, 250, mean, 0)),
    Math.round([0, 1, 2, 3].reduce((n, k) => n + delayOf(toks[k], 250) / mean, 0)),
    "a phrase's time is its words' times",
  );
}

/* ---------- speed steps ---------- */
eq([stepWpm(250, 1), stepWpm(250, -1), stepWpm(260, 1), stepWpm(260, -1)], [275, 225, 275, 250], "25 at a time");
eq([stepWpm(600, 1), stepWpm(600, -1), stepWpm(650, -1), stepWpm(620, 1)], [650, 575, 600, 650], "50 at a time above 600");
eq([stepWpm(60, -1), stepWpm(1500, 1), stepWpm(70, -1)], [60, 1500, 60], "clamped to 60-1500");

/* ---------- verse starts ---------- */
eq(verseStartIndex(toks, 1), v2, "verse 2's first word");
eq(verseStartIndex(toks, 0), 0, "verse 1");
eq(verseStartIndex(toks, 99), 0, "a verse past the end: the start");

/* ---------- links in ---------- */
const href = speedReadHref({ work: "bible", version: "kjv", book: "psa", chapter: 23 });
eq(href, "/speed-reader?r=bible/kjv/psa/23", "the link");
eq(parseSpeedRead(href.split("?")[1]), { work: "bible", version: "kjv", book: "psa", chapter: 23 }, "round trip");
eq(
  parseSpeedRead(speedReadHref({ work: "quran", version: "sahih", book: "2", chapter: 255, verse: "5" }).split("?")[1]),
  { work: "quran", version: "sahih", book: "2", chapter: 255, verse: "5" },
  "round trip with a verse",
);
eq(parseSpeedRead("?ch=psa.23"), { work: "bible", version: "", book: "psa", chapter: 23 }, "the older ?ch= still reads");
eq(parseSpeedRead(""), null, "no parameters");
eq(parseSpeedRead("?r=bible/kjv/psa"), null, "a short ?r= is refused");
eq(parseSpeedRead("?r=../x/y/1"), null, "odd characters refused");
eq(parseSpeedRead("?r=bible/kjv/psa/23&at=<b>"), { work: "bible", version: "kjv", book: "psa", chapter: 23 }, "an odd verse is dropped");
{
  const re = /^[0-9a-z][0-9a-z_-]{0,99}$/;
  const bad: string[] = [];
  for (const g of workGroups())
    for (const w of g.works) {
      if (!re.test(w.id)) bad.push(`work ${w.id}`);
      for (const b of booksOfWork(w.id)) if (!re.test(b.id)) bad.push(`book ${w.id}/${b.id}`);
      for (const v of versionsForWork(w.id)) if (!re.test(v.id)) bad.push(`version ${v.id}`);
    }
  eq(bad.slice(0, 5), [], "every id the Speed reader offers fits the link's shape");
}

/* ---------- the reader's entry point ---------- */
ok(speedReadable("bible"), "the Bible can be speed read");
const library = catalog.works.find((w) => !workGroups().some((g) => g.works.some((x) => x.id === w.id)));
if (library) ok(!speedReadable(library.id), `a work the Speed reader doesn't offer (${library.id}) gets no entry`);
const controls = read("src/components/controls.tsx");
const sheet = read("src/components/more-sheet.tsx");
const row = read("src/components/speed-read-row.tsx");
eq((controls.match(/<SpeedReadRow \/>/g) ?? []).length, 2, "desktop: the row in both Aa panels (wide and folded)");
eq((sheet.match(/<SpeedReadRow /g) ?? []).length, 1, "phone: the row once, in the Aa sheet's Reading section");
ok(/SITE_SIDE !== "scriptures"/.test(row) && /speedReadable\(/.test(row), "the row shows only on Verses Across, for works it can read");
ok(/speedReadHref\(/.test(row), "the row links with the chapter and the version on screen");
const page = read("src/components/speed-reader.tsx");
ok(/parseSpeedRead\(/.test(page) && /get\("ch"\)|parseSpeedRead/.test(page), "the page reads ?r= and ?ch=");
ok(/prefers-reduced-motion/.test(page), "the page offers the still way of reading by itself when motion is reduced");
ok(/Reading faster means taking in less/.test(page), "the honest note stays");
ok(/Brysbaert/.test(page) && !/about 500/.test(page), "the reading-rate figure has its source; no unsourced 500 threshold");
ok(!/role="radio"/.test(page) && /aria-pressed={mode === id}/.test(page), "the mode choice is plain toggle buttons");
ok(/modeChosen \? { mode }/.test(page), "the mode is kept only once chosen");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
