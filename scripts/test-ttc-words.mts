/**
 * Tao Te Ching character numbers (beta; workbench/ttc-word-numbers, scripts/ttc-words/run.mts):
 * - every Han character of the 81 chapters has its Kangxi id (KX + Unihan kKangXi), or an allowed skip; no two
 *   characters share an id; the skips stay under the frozen share;
 * - the reader's tags (data/strongs/ttc-zh/ttc.json) match the record (current/ttc.tsv) and today's text, and every tag
 *   sits on its own character (spans);
 * - every entry (data/lexicon/kangxi-ttc.json) is Unihan's own: readings and meaning word for word, count right;
 * - the text and the frozen files are the ones the record was made for;
 * - the reader helpers know KX ids (shard, label, spoken name, lang, places by chapter, the one-character tap);
 * - the card credits Unihan with its licence, and the text is wired only while RESULTS.json says readyToShip;
 * - planted bad data is caught by the same checks.
 *   npx tsx scripts/test-ttc-words.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { allUnits, at, CHAPTERS, headingUnits, kxId, meaning, readings, ROOT, sha256, textHash, verses } from "./ttc-words/lib.mjs";
import { BETA_LINKED, BETA_RECORDS, aiNote, betaLinked, extendedNum, lexiconShard, numLang, numsWork, spans, tagFolder, tapWord, type Tag } from "../src/lib/strongs";
import { numLabel, numsButtonFor, numsSpoken, placesOf, placesShown, uniqNums } from "../src/lib/strongs-marks";

const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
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

const WB = "workbench/ttc-word-numbers";
const bar = JSON.parse(read(`${WB}/passbar.json`));
const SKIPS: string[] = bar.coverage.allowedSkips.map((s: string) => s.split(":")[0]);
type Row = { at: string; char: string; id: string; note: string };
type Entry = { lemma: string; translit: string; gloss: string; src: string; count: number };
const rows = (tsv: string): Row[] =>
  tsv
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter(Boolean)
    .map((l) => {
      const [a, char, id, note] = l.split("\t");
      return { at: a, char, id: id ?? "", note: note ?? "" };
    });

const units = allUnits();
const textOf = new Map<string, string>();
for (let ch = 1; ch <= CHAPTERS; ch++) for (const v of verses(ch)) textOf.set(`${ch}:${v.v}`, v.t);

/** Every problem with the data (empty = fine). Used on the real files and on planted bad copies. */
function problems(rec: Row[], tags: Record<string, Tag[]>, lex: Record<string, Entry>, text = textOf): string[] {
  const out: string[] = [];
  const byAt = new Map(rec.map((r) => [r.at, r]));
  if (rec.length !== units.length) out.push(`the record has ${rec.length} rows, the text ${units.length} Han characters`);
  const want: Record<string, Tag[]> = {};
  const count = new Map<string, number>();
  const charOfId = new Map<string, string>();
  let skipped = 0;
  for (const u of units) {
    const r = byAt.get(at(u));
    if (!r) {
      out.push(`${at(u)} (${u.c}) is not in the record`);
      continue;
    }
    if (r.char !== u.c) out.push(`${r.at}: record has ${r.char}, text has ${u.c}`);
    if (!r.id) {
      const why = /^skip: (\w+)/.exec(r.note)?.[1] ?? "";
      if (!SKIPS.includes(why)) out.push(`${r.at} (${u.c}) has no id and no allowed skip reason`);
      if (why === "heading" && !headingUnits(u.ch).has(u.i)) out.push(`${r.at} (${u.c}) skipped as a heading but is Laozi's text`);
      skipped++;
      continue;
    }
    if (r.id !== kxId(u.c)) out.push(`${r.at} (${u.c}): id ${r.id} is not Unihan's ${kxId(u.c)}`);
    if (!/^KX\d{4}\.\d{2}[01]$/.test(r.id)) out.push(`${r.at}: bad id ${r.id}`);
    const prev = charOfId.get(r.id);
    if (prev && prev !== r.char) out.push(`${r.id} is both ${prev} and ${r.char}`);
    charOfId.set(r.id, r.char);
    if (!lex[r.id]) out.push(`${r.at}: ${r.id} has no dictionary entry`);
    count.set(r.id, (count.get(r.id) ?? 0) + 1);
    (want[`${u.ch}:${u.v}`] ??= []).push([u.c, r.id]);
  }
  if (skipped / units.length > bar.coverage.maxSkippedShare) out.push(`${skipped} of ${units.length} skipped (bar ${bar.coverage.maxSkippedShare})`);
  for (const [k, list] of Object.entries(want)) {
    if (JSON.stringify(tags[k] ?? []) !== JSON.stringify(list)) out.push(`${k}: the reader's tags are not the record's (rerun run.mts build)`);
    const t = text.get(k) ?? "";
    if (spans(t, tags[k] ?? []).length !== (tags[k] ?? []).length) out.push(`${k}: a tag does not sit on its character in the text`);
    // the tags follow the text: each tag sits on the next Han character
    const placed = spans(t, tags[k] ?? []).map((s) => t.slice(s.start, s.end));
    if (JSON.stringify(placed) !== JSON.stringify((tags[k] ?? []).map((g) => g[0]))) out.push(`${k}: tags placed on other characters`);
  }
  for (const k of Object.keys(tags)) if (!want[k]) out.push(`${k}: tags for a verse with no numbered character`);
  for (const [id, e] of Object.entries(lex)) {
    const c = charOfId.get(id);
    if (!c) {
      out.push(`dictionary: ${id} is used nowhere`);
      continue;
    }
    if (e.lemma !== c) out.push(`dictionary: ${id} is ${e.lemma}, the text's ${c}`);
    if (e.src !== "UNIHAN") out.push(`dictionary: ${id} source ${e.src}`);
    if (e.gloss !== meaning(c)) out.push(`dictionary: ${id} meaning is not Unihan's kDefinition word for word`);
    if (e.translit !== readings(c).join(", ") || !e.translit) out.push(`dictionary: ${id} readings are not Unihan's`);
    if (e.count !== count.get(id)) out.push(`dictionary: ${id} count ${e.count}, the text ${count.get(id)}`);
  }
  return out;
}

/* ---- the real data ---- */
const rec = rows(read(`${WB}/current/ttc.tsv`));
const tags = JSON.parse(read("data/strongs/ttc-zh/ttc.json")) as Record<string, Tag[]>;
const lex = JSON.parse(read("data/lexicon/kangxi-ttc.json")) as Record<string, Entry>;
const real = problems(rec, tags, lex);
for (const p of real.slice(0, 20)) console.error(`  ${p}`);
ok(real.length === 0, `${real.length} data problems`);
eq(rec.filter((r) => !r.id).map((r) => r.char).join(""), "老子下篇德經三十八章八十一章", "the only skips are the chapter 37 heading");
eq(Object.values(lex).filter((e) => !e.gloss).map((e) => e.lemma), ["繟"], "one character has no Unihan meaning (繟), and shows none");
eq(lex["KX1262.060"]?.lemma, "道", "道 is KX1262.060 (checked on the scan before the freeze)");
// the text the record was made for (SOURCES.md)
const frozenText = /whole text: `([0-9a-f]{64})`/.exec(read(`${WB}/SOURCES.md`))?.[1];
eq(textHash(), frozenText, "the Chinese text is the one the numbers were made for");
// the freeze
// (a frozen file may be edited after the freeze only if FORMAT.md's METHOD-CHANGES names it and its frozen copy is kept
// in freeze/: README.md, FORMAT.md, SOURCES.md; never passbar.json or the plants key)
const CHANGED_AFTER_FREEZE = ["README.md", "FORMAT.md", "SOURCES.md"];
const methodChanges = read(`${WB}/FORMAT.md`).split("## METHOD-CHANGES")[1] ?? "";
for (const f of CHANGED_AFTER_FREEZE) if (existsSync(path.join(ROOT, WB, "freeze", f))) ok(methodChanges.includes(`freeze/${f}`), `${f} changed after the freeze is logged in METHOD-CHANGES`);
let frozenFiles = 0;
for (const l of read(`${WB}/freeze.sha256`).split("\n")) {
  const m = /^([0-9a-f]{64}) \*?(.+)$/.exec(l.trim());
  if (!m) continue;
  frozenFiles++;
  const frozenCopy = path.join(ROOT, WB, "freeze", m[2]);
  ok(!existsSync(frozenCopy) || CHANGED_AFTER_FREEZE.includes(m[2]), `${m[2]} has a frozen copy but may not change after the freeze`);
  eq(sha256(readFileSync(existsSync(frozenCopy) ? frozenCopy : path.join(ROOT, WB, m[2]))), m[1], `freeze.sha256: ${m[2]}`);
}
eq(frozenFiles, 5, "freeze.sha256 lists the five frozen files");

/* ---- planted bad data: each must be caught ---- */
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const i0 = rec.findIndex((r) => r.at === "1:1:3");
const plants: [string, () => string[]][] = [
  ["a character with no id and no reason", () => { const r = clone(rec); r[i0].id = ""; r[i0].note = ""; return problems(r, tags, lex); }],
  ["Laozi's text skipped as a heading", () => { const r = clone(rec); r[i0].id = ""; r[i0].note = "skip: heading"; return problems(r, tags, lex).filter((x) => /heading but/.test(x)); }],
  ["a wrong Kangxi id", () => { const r = clone(rec); r[i0].id = "KX0001.010"; return problems(r, tags, lex); }],
  ["a stale reader tag", () => { const t = clone(tags); t["1:1"][3] = [t["1:1"][3][0], "KX1262.060"]; return problems(rec, t, lex); }],
  ["a tag on a character not in the verse", () => { const t = clone(tags); t["2:1"][0] = ["龍", t["2:1"][0][1]]; return problems(rec, t, lex); }],
  ["a changed character in the text", () => { const t = new Map(textOf); t.set("1:1", (t.get("1:1") ?? "").replace("玄之又玄", "元之又玄")); return problems(rec, tags, lex, t); }],
  ["a meaning not Unihan's", () => { const l = clone(lex); l["KX1262.060"].gloss = "the Way (cosmic principle)"; return problems(rec, tags, l); }],
  ["readings not Unihan's", () => { const l = clone(lex); l["KX0669.101"].translit = "wéi"; return problems(rec, tags, l); }],
  ["a wrong count", () => { const l = clone(lex); l["KX1262.060"].count = 1; return problems(rec, tags, l); }],
  ["two characters sharing an id", () => { const r = clone(rec); const j = rec.findIndex((x) => x.char === "德"); r[j].id = "KX1262.060"; return problems(r, tags, lex).filter((x) => /is both/.test(x)); }],
];
for (const [name, run] of plants) ok(run().length > 0, `planted bad data not caught: ${name}`);

/* ---- the site: beta only, labelled, credited, never on by default ---- */
const results = JSON.parse(read(`${WB}/RESULTS.json`)) as { passed: boolean; readyToShip: boolean };
eq(!!BETA_LINKED["tao-te-ching"], results.readyToShip, "the Tao Te Ching is wired exactly when RESULTS.json says readyToShip");
if (results.readyToShip) {
  ok(results.passed, "ready to ship only after the frozen bar passed");
  ok(betaLinked("ttc-zh", "ttc") && tagFolder("ttc-zh", "ttc") === "ttc-zh", "the Chinese text's tags load from data/strongs/ttc-zh");
  ok(numsWork("tao-te-ching") && numsButtonFor("ttc-zh"), "the Tao Te Ching's reader has the numbers switch");
  ok(!betaLinked("legge-ttc", "ttc"), "Legge's English carries no numbers");
  eq(aiNote("ttc-zh"), BETA_RECORDS["tao-te-ching"].note, "the card and tip show the Tao Te Ching's own beta label");
} else ok(!numsWork("tao-te-ching") && !numsButtonFor("ttc-zh") && tagFolder("ttc-zh", "ttc") === null, "not ready: no numbers, no switch, no tags loaded");
const note = BETA_RECORDS["tao-te-ching"].note;
ok(/^Beta/.test(note) && /Unihan/.test(note) && /sample-checked by AI/.test(note) && /not by a fluent reader/.test(note), "the label: beta, Unihan, sample-checked by AI, not by a fluent reader");
ok(read("data/lexicon/UNICODE-LICENSE.txt").includes("UNICODE LICENSE V3") && read("data/lexicon/UNICODE-LICENSE.txt").includes("Permission is hereby granted"), "the Unicode License V3 notice ships beside the data");
ok(read("LICENSES.md").includes("data/lexicon/UNICODE-LICENSE.txt"), "LICENSES.md points to the notice");
const ws = read("src/components/word-study.tsx");
ok(!/1716/.test(ws.slice(ws.indexOf('e?.src === "UNIHAN"'), ws.indexOf('e?.src === "UNIHAN"') + 1500)), "the card names the Zhonghua edition Unihan follows, not 1716");
ok(/test-ttc-words\.mts/.test(read("package.json")) && /test-gita-words\.mts/.test(read("package.json")), "npm run validate runs the beta gates");
ok(!/AI-built|AI-assisted/.test(note), "no AI-written data ships, so the label does not say AI-built");
const card = read("src/components/word-study.tsx");
ok(/e\?\.src === "UNIHAN"/.test(card) && /unicode\.org\/license\.txt/.test(card) && /Unicode License V3/.test(card), "the card credits Unihan with its licence");
ok(/not a reading of this line/.test(card), "the card says the meanings are the character's, not this line's");
ok(/betaRecordUrl\(pick\.version\)/.test(card) && /report a word/.test(card), "the card links how it was made, and has 'report a word'");
ok(/strongsNums: false,/.test(read("src/lib/settings.ts")), "original-word numbers are off by default");

/* ---- reader helpers ---- */
eq(lexiconShard("KX1262.060"), "KX12", "KX shard: 100 pages a file");
eq(lexiconShard("KX0082.040"), "KX0", "KX shard of an early page");
eq(lexiconShard("VA-SAN0012"), "VA-SAN0", "VA-SAN shard unchanged");
eq(uniqNums(["KX1262.060", "KX1262.060", "KX0669.101", "KX12.06"]), ["KX1262.060", "KX0669.101"], "KX ids kept, each once; malformed left out");
eq(numLabel(["KX1262.060"]), "1262.06", "KX printed as page.position");
eq(numLabel(["KX0669.101"]), "669.10v", "a virtual position printed with v");
eq(numsSpoken(["KX1262.060"]), "Kangxi number KX1262.060", "spoken name");
eq(numLang("KX1262.060"), "zh-Hant", "KX lang");
eq(numLang("VA-SAN0001"), "sa", "VA-SAN lang unchanged");
eq(numLang("H430"), "he", "Hebrew lang unchanged");
ok(extendedNum("KX1262.060"), "KX is not a Strong's number (no word family, no word journeys)");
const dao = placesOf(tags, "KX1262.060");
ok(dao.length > 20, "placesOf finds the chapters of 道");
eq(placesShown(tags, dao).unit, "chapter", "the Tao Te Ching's places are chapters");
eq(placesShown(tags, ["1:1", "4:1"]).list, ["1", "4"], "chapters listed by number");
eq(placesShown({ "2:1": [["x", "VA-SAN0001"]], "2:2": [["y", "VA-SAN0001"]] }, ["2:1", "2:2"]).unit, "verse", "verses stay verses (the Gita)");
// a tap on a character picks that one character and its tag
const t1 = textOf.get("1:1")!;
const tw = tapWord(t1, 1, spans(t1, tags["1:1"]), true, 1);
eq([tw.word, tw.hit?.nums], ["可", ["KX0172.120"]], "a tap on 可 in chapter 1 gives 可 and its number");
const word = read("src/components/word-study.tsx");
ok(/betaLinked\(at\.version, at\.book\)\)/.test(word.slice(word.indexOf("const han ="), word.indexOf("const han =") + 300)), "a beta Chinese original taps one character (han)");

console.log(`test-ttc-words: ${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
