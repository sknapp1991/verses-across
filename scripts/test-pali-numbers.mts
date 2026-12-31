/**
 * Dhammapada word numbers, Pali (beta; workbench/dhammapada-word-numbers, scripts/pali-numbers/run.mts):
 * - every word of the 26 chapters carries at least one VA-PLI id; the reader's tags (data/strongs/pli/dhp.json) match the
 *   record (current/dhp.tsv), and every tag sits on its own word of today's text, unchanged;
 * - every id has an entry (data/lexicon/pali-va.json) with its lemma, a meaning, src VA and the right count; one id is
 *   one lemma; every place of a several-sense lemma and every pronoun place has its "here" meaning (dhp.here.json);
 * - the text and the frozen files are the ones the record was made for;
 * - the Dhammapada is wired (BETA_LINKED) exactly when RESULTS.json says readyToShip, behind the numbers switch (off by
 *   default), with its beta label; the reader helpers know VA-PLI ids;
 * - planted bad data is caught by the same checks.
 *   npx tsx scripts/test-pali-numbers.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { allWords, at, CHAPTERS, idKey, parseComps, ROOT, sha256, textHash, verses } from "./pali-numbers/lib.mjs";
import { BETA_LINKED, BETA_RECORDS, aiNote, betaLinked, lexiconShard, numLang, numsWork, spans, tagFolder, type Tag } from "../src/lib/strongs";
import { numLabel, numsButtonFor, numsSpoken } from "../src/lib/strongs-marks";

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

const WB = "workbench/dhammapada-word-numbers";
type Row = { at: string; word: string; comps: { lemma: string; pos: string; id: string }[] };
type Entry = { lemma: string; gloss: string; src: string; count: number };
type Here = Record<string, Record<string, Record<string, string>>>;
const rec: Row[] = read(`${WB}/current/dhp.tsv`)
  .replace(/\r/g, "")
  .split("\n")
  .slice(1)
  .filter(Boolean)
  .map((l) => {
    const [a, word, comps] = l.split("\t");
    return {
      at: a,
      word,
      comps: comps.split("|").map((c) => {
        const [f, id] = c.split("=");
        return { ...parseComps(f)[0], id };
      }),
    };
  });
const words = allWords();
const textOf = new Map<string, string>();
for (const c of CHAPTERS) for (const v of verses(c)) textOf.set(`${c}:${v.v}`, v.t);
const verseOf = (a: string) => a.split(":").slice(0, 2).join(":");
/** Each id's part of speech (the record's lexicon), for which places need a per-place meaning. */
const posOf = new Map(
  read(`${WB}/current/lexicon.tsv`)
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter(Boolean)
    .map((l) => [l.split("\t")[0], l.split("\t")[2]] as const),
);
const needsHere = (id: string, gloss: string) => /; |, /.test(gloss) || posOf.get(id) === "PRON";

/** Every problem with the data (empty = fine). Used on the real files and on planted bad copies. */
function problems(r: Row[], tags: Record<string, Tag[]>, lex: Record<string, Entry>, here: Here, text = textOf): string[] {
  const out: string[] = [];
  if (r.length !== words.length) out.push(`the record has ${r.length} rows, the text ${words.length} words`);
  const byAt = new Map(r.map((x) => [x.at, x]));
  const want: Record<string, Tag[]> = {};
  const count = new Map<string, number>();
  const keyOfId = new Map<string, string>();
  for (const w of words) {
    const x = byAt.get(at(w));
    if (!x) {
      out.push(`${at(w)} is not in the record`);
      continue;
    }
    if (x.word !== w.w) out.push(`${x.at}: record has ${x.word}, text has ${w.w}`);
    if (!x.comps.length || x.comps.some((c) => !/^VA-PLI\d{4}$/.test(c.id ?? ""))) out.push(`${x.at}: a component without a VA-PLI id`);
    for (const c of x.comps) {
      const k = idKey(c.lemma, c.pos);
      const prev = keyOfId.get(c.id);
      if (prev && prev !== k) out.push(`${c.id} is two lemmas (${prev}, ${k})`);
      keyOfId.set(c.id, k);
      count.set(c.id, (count.get(c.id) ?? 0) + 1);
      if (!lex[c.id]) out.push(`${x.at}: ${c.id} has no dictionary entry`);
    }
    (want[`${w.c}:${w.v}`] ??= []).push([w.w, ...x.comps.map((c) => c.id)]);
  }
  for (const [k, list] of Object.entries(want)) {
    if (JSON.stringify(tags[k] ?? []) !== JSON.stringify(list)) out.push(`${k}: the reader's tags are not the record's (rerun run.mts build)`);
    const t = text.get(k) ?? "";
    const placed = spans(t, tags[k] ?? []).map((s) => t.slice(s.start, s.end));
    if (JSON.stringify(placed) !== JSON.stringify((tags[k] ?? []).map((g) => g[0]))) out.push(`${k}: a tag does not sit on its own word of the text`);
  }
  for (const k of Object.keys(tags)) if (!want[k]) out.push(`${k}: tags for a verse outside the record`);
  for (const [id, e] of Object.entries(lex)) {
    if (!count.has(id)) out.push(`dictionary: ${id} is used nowhere`);
    if (e.src !== "VA") out.push(`dictionary: ${id} source ${e.src}`);
    if (!e.gloss) out.push(`dictionary: ${id} has no meaning`);
    if (e.count !== count.get(id)) out.push(`dictionary: ${id} count ${e.count}, the text ${count.get(id)}`);
    if (/\bGod\b/.test(e.gloss)) out.push(`dictionary: ${id} says "God"`);
  }
  for (const x of r) {
    const v = verseOf(x.at);
    const t = x.at.split(":")[2];
    for (const c of x.comps) {
      const multi = needsHere(c.id, lex[c.id]?.gloss ?? "");
      const h = here[v]?.[t]?.[c.id];
      if (multi && !h) out.push(`${x.at}: ${c.id} (${lex[c.id]?.gloss}) has no here meaning`);
      if (!multi && h) out.push(`${x.at}: ${c.id} has a here meaning but one sense`);
      if (h && /\bGod\b/.test(h)) out.push(`${x.at}: here meaning says "God"`);
    }
  }
  return out;
}

/* ---- the real data (in the site's data only once the frozen bar passed: RESULTS.json readyToShip) ---- */
const results = JSON.parse(read(`${WB}/RESULTS.json`)) as { passed: boolean; readyToShip: boolean };
const DATA = ["data/strongs/pli/dhp.json", "data/lexicon/pali-va.json", "data/strongs/pli/dhp.here.json"];
eq(rec.length, 5510, "5,510 words in the 26 chapters in the record");
if (!results.readyToShip) ok(DATA.every((f) => !existsSync(path.join(ROOT, f))), "not ready: no Dhammapada word data in the site's data (run.mts build only after the bar passes)");
const shipped = results.readyToShip;
const tags = (shipped ? JSON.parse(read(DATA[0])) : {}) as Record<string, Tag[]>;
const lex = (shipped ? JSON.parse(read(DATA[1])) : {}) as Record<string, Entry>;
const here = (shipped ? JSON.parse(read(DATA[2])) : {}) as Here;
if (shipped) {
  const real = problems(rec, tags, lex, here);
  for (const p of real.slice(0, 20)) console.error(`  ${p}`);
  ok(real.length === 0, `${real.length} data problems`);
  eq(Object.keys(tags).length, 423, "every verse has tags");
}
// the text the record was made for (SOURCES.md)
const frozenText = /whole text: `([0-9a-f]{64})`/.exec(read(`${WB}/SOURCES.md`))?.[1];
eq(textHash(), frozenText, "the Pali text is the one the numbers were made for");
// the freeze (a frozen file may change after the freeze only if METHOD-CHANGES names it and its frozen copy is kept)
const methodChanges = read(`${WB}/METHOD-CHANGES.md`);
let frozenFiles = 0;
for (const l of read(`${WB}/freeze.sha256`).split("\n")) {
  const m = /^([0-9a-f]{64}) \*?(.+)$/.exec(l.trim());
  if (!m) continue;
  frozenFiles++;
  const frozenCopy = path.join(ROOT, WB, "freeze", m[2]);
  if (existsSync(frozenCopy)) ok(methodChanges.includes(`freeze/${m[2]}`), `${m[2]} changed after the freeze, logged in METHOD-CHANGES`);
  eq(sha256(readFileSync(existsSync(frozenCopy) ? frozenCopy : path.join(ROOT, WB, m[2]))), m[1], `freeze.sha256: ${m[2]}`);
}
eq(frozenFiles, 5, "freeze.sha256 lists the five frozen files");
// the common-word sample (round r): the data it drew from is the one hashed in rounds/r-fable/FROZEN.sha256; the
// copies in rounds/r-fable/s3/frozen/ keep that snapshot when later rounds (s ...) edit current/, and no sampled
// place may differ from it
const S3 = `${WB}/rounds/r-fable/s3`;
let s3Frozen = 0;
const snapRows = new Map<string, string[]>();
for (const l of new Set(read(`${WB}/rounds/r-fable/FROZEN.sha256`).split("\n"))) {
  const m = /^([0-9a-f]{64}) \*?(.+)$/.exec(l.trim());
  if (!m) continue;
  s3Frozen++;
  const copy = path.join(ROOT, S3, "frozen", m[2]);
  ok(existsSync(copy), `sample 3's frozen copy of ${m[2]} is kept`);
  if (!existsSync(copy)) continue;
  eq(sha256(readFileSync(copy)), m[1], `rounds/r-fable/FROZEN.sha256: ${m[2]} (snapshot at the draw)`);
  if (sha256(readFileSync(path.join(ROOT, WB, m[2]))) !== m[1]) ok(methodChanges.includes("round s"), `${m[2]} changed after sample 3: METHOD-CHANGES names the round`);
  snapRows.set(m[2], read(`${S3}/frozen/${m[2]}`).split("\n"));
}
eq(s3Frozen, 3, "rounds/r-fable/FROZEN.sha256 lists lexicon, here meanings and tags");
{
  // per sampled place: its tags (lemma~pos=id per component) and the meaning the card shows at each component (the
  // here meaning, else the short meaning) are what they were when sampled
  const shown = (dhp: string[], here: string[], lexRows: string[], place: string) => {
    const gloss = new Map(lexRows.map((l) => l.split("\t")).map((x) => [x[0], x[5]]));
    const h = new Map(here.map((l) => l.split("\t")).filter((x) => x[0] === place).map((x) => [x[1], x[4]]));
    const tags = dhp.map((l) => l.split("\t")).find((x) => x[0] === place)?.[2] ?? "";
    return tags + " => " + tags.split("|").map((c, k) => h.get(String(k)) ?? gloss.get(c.split("=")[1]) ?? "").join(" | ");
  };
  const lines = (f: string) => read(f).split("\n");
  let untouched = 0;
  for (const r of read(`${S3}/items.tsv`).split("\n").slice(1)) {
    const place = r.split("\t")[1];
    if (!place) continue;
    const then = shown(snapRows.get("current/dhp.tsv") ?? [], snapRows.get("current/here.tsv") ?? [], snapRows.get("current/lexicon.tsv") ?? [], place);
    const now = shown(lines(`${WB}/current/dhp.tsv`), lines(`${WB}/current/here.tsv`), lines(`${WB}/current/lexicon.tsv`), place);
    if (now === then) untouched++;
    else ok(false, `sampled place ${place} changed after sample 3: ${then} -> ${now}`);
  }
  eq(untouched, 30, "no place of the common-word sample changed after it was drawn");
}
if (existsSync(path.join(ROOT, WB, "plants/key.json"))) eq(sha256(readFileSync(path.join(ROOT, WB, "plants/key.json"))), read(`${WB}/plants/key.sha256`).split(/\s/)[0], "the published plants key is the one hashed at the freeze");
// key terms (FORMAT.md "Meanings"): never "soul" for attan
for (const [id, e] of Object.entries(lex)) if (e.lemma === "attan") ok(!/soul/i.test(e.gloss), `${id} attan is not "soul"`);

/* ---- planted bad data: each must be caught (on the shipped data) ---- */
if (shipped) {
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const i0 = rec.findIndex((r) => r.at === "1:1:14");
const multiAt = rec.find((r) => r.comps.some((c) => needsHere(c.id, lex[c.id]?.gloss ?? "")))!;
const plants: [string, () => string[]][] = [
  ["a word with no id", () => { const r = clone(rec); r[i0].comps = []; return problems(r, tags, lex, here); }],
  ["a stale reader tag", () => { const t = clone(tags); t["1:1"][14] = [t["1:1"][14][0], "VA-PLI0001"]; return problems(rec, t, lex, here); }],
  ["a tag on a word not in the verse", () => { const t = clone(tags); t["1:1"][0] = ["Buddho", ...t["1:1"][0].slice(1)]; return problems(rec, t, lex, here); }],
  ["a changed letter in the text", () => { const t = new Map(textOf); t.set("1:1", (t.get("1:1") ?? "").replace("cakkaṁva", "cakkamva")); return problems(rec, tags, lex, here, t); }],
  ["a wrong count", () => { const l = clone(lex); l["VA-PLI0001"].count = 9999; return problems(rec, tags, l, here); }],
  ["a meaning gone", () => { const l = clone(lex); l["VA-PLI0002"].gloss = ""; return problems(rec, tags, l, here); }],
  ["a here meaning gone", () => { const h = clone(here); delete h[verseOf(multiAt.at)]; return problems(rec, tags, lex, h); }],
  ["one id on two lemmas", () => { const r = clone(rec); r[i0].comps[r[i0].comps.length - 1].id = r[i0].comps[0].id === "VA-PLI0001" ? "VA-PLI0002" : "VA-PLI0001"; return problems(r, tags, lex, here).filter((x) => /is two lemmas/.test(x)); }],
];
for (const [name, run] of plants) ok(run().length > 0, `planted bad data not caught: ${name}`);
}

/* ---- the site: beta only, labelled, never on by default ---- */
eq(!!BETA_LINKED.dhammapada, results.readyToShip, "the Dhammapada is wired exactly when RESULTS.json says readyToShip");
eq(BETA_RECORDS.dhammapada?.version, "pli", "the Dhammapada's record names the Pali text");
eq(BETA_RECORDS.dhammapada?.record, WB, "the Dhammapada's record is this workbench");
if (results.readyToShip) {
  ok(results.passed, "ready to ship only after the frozen bar passed");
  ok(betaLinked("pli", "dhp") && tagFolder("pli", "dhp") === "pli", "the Pali's tags load from data/strongs/pli");
  ok(numsWork("dhammapada") && numsButtonFor("pli"), "the Dhammapada's reader has the numbers switch");
  ok(!betaLinked("sujato", "dhp"), "Sujato's English carries no numbers");
  eq(aiNote("pli"), BETA_RECORDS.dhammapada.note, "the card and tip show the Dhammapada's own beta label");
} else ok(!numsWork("dhammapada") && !numsButtonFor("pli") && tagFolder("pli", "dhp") === null, "not ready: no numbers, no switch, no tags loaded");
eq(BETA_RECORDS.dhammapada?.note, "AI-built, beta: not checked by a fluent reader", "the label");
ok(/strongsNums: false,/.test(read("src/lib/settings.ts")), "original-word numbers are off by default");
ok(/test-pali-numbers\.mts/.test(read("package.json")), "npm run validate runs this gate");

/* ---- reader helpers ---- */
eq(lexiconShard("VA-PLI0012"), "VA-PLI0", "VA-PLI shard");
eq(lexiconShard("VA-PLI0412"), "VA-PLI2", "VA-PLI shard, 200 a file");
eq(numLang("VA-PLI0001"), "pi", "VA-PLI lang");
eq(numLang("VA-ARA0001"), "ar", "VA-ARA lang unchanged");
eq(numLabel(["VA-PLI0012"]), "va12", "VA-PLI printed as va + number");
eq(numsSpoken(["VA-PLI0012"]), "Word number VA-PLI0012", "spoken name");
const card = read("src/components/word-study.tsx");
ok(/n\.startsWith\("VA-PLI"\)/.test(card) && /Pali\s+Text Society/.test(card), "the card says how the Pali lemmas and meanings were made");
ok(!/dpd-db|digitalpalidictionary\.github\.io\/[^"]*\.json/.test(card), "the card only links the Digital Pāḷi Dictionary, never loads its data");

console.log(`test-pali-numbers: ${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
