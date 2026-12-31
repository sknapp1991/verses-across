/**
 * Bhagavad Gita word numbers (beta; workbench/gita-word-numbers, scripts/gita-words/run.mts):
 * - every surface word of each numbered chapter has at least one id, or an explicit skip reason;
 * - the reader's tags (data/strongs/sanskrit/gita.json) match the record (current/gita-2.tsv) and today's text;
 * - every id is VA-SAN + 4 digits, has a dictionary entry, and every DCS entry names its DCS lemma id;
 * - the beta label and the "report a word" path are in the card, the numbers are never on by default, and the text
 *   is listed in BETA_LINKED only while RESULTS.json says it passed its frozen bar;
 * - the reader helpers know the VA-SAN ids; and planted bad data is caught by the same checks.
 *   npx tsx scripts/test-gita-words.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256, words } from "./gita-words/lib.mjs";
import { BETA_LINKED, BETA_NOTE, BETA_RECORDS, aiNote, betaLinked, lexiconShard, numsWork, spans, tagFolder, type Tag } from "../src/lib/strongs";
import { numLabel, numsButtonFor, placesOf, uniqNums } from "../src/lib/strongs-marks";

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
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

type Entry = { lemma: string; translit: string; gloss: string; def?: string; src: "DCS" | "DCSVA" | "VA"; dcs?: number };
type Row = { at: string; word: string; ids: string[]; note: string };
const ID = /^VA-SAN\d{4}$/;
const WB = "workbench/gita-word-numbers";
/** The skip reasons the frozen bar allows (passbar.json coverage.allowedSkips). */
const SKIPS: string[] = JSON.parse(readFileSync(path.join(root, WB, "passbar.json"), "utf8")).coverage.allowedSkips;

/** The record's rows: at, word, lemma=id|..., note. */
function rows(tsv: string): Row[] {
  return tsv
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [at, word, comps, note] = l.split("\t");
      return { at, word, ids: (comps ?? "").split("|").filter(Boolean).map((c) => c.split("=")[1] ?? ""), note: note ?? "" };
    });
}

/** Every problem with a chapter's data (empty = fine). Used on the real files and on planted bad copies. */
function problems(ch: number, verses: { v: string; t: string }[], rec: Row[], tags: Record<string, Tag[]>, lex: Record<string, Entry>): string[] {
  const out: string[] = [];
  const byAt = new Map(rec.map((r) => [r.at, r]));
  let skipped = 0;
  for (const v of verses) {
    const ws = words(v.t);
    const built = tags[`${ch}:${v.v}`] ?? [];
    const want: Tag[] = [];
    for (const w of ws) {
      const r = byAt.get(`${v.v}:${w.i}`);
      if (!r) {
        out.push(`${ch}:${v.v} word ${w.i} (${w.w}) is not in the record`);
        continue;
      }
      if (r.word !== w.w) out.push(`${ch}:${v.v} word ${w.i}: record has ${r.word}, text has ${w.w}`);
      if (!r.ids.length) {
        const why = r.note.replace(/^skip: /, "");
        if (!/^skip: /.test(r.note) || !SKIPS.includes(why)) out.push(`${ch}:${v.v} word ${w.i} (${w.w}) has no id and no allowed skip reason`);
        skipped++;
        continue;
      }
      for (const id of r.ids) {
        if (!ID.test(id)) out.push(`${r.at}: bad id ${id}`);
        else if (!lex[id]) out.push(`${r.at}: ${id} has no dictionary entry`);
      }
      want.push([w.w, ...new Set(r.ids)] as Tag);
    }
    if (JSON.stringify(built) !== JSON.stringify(want)) out.push(`${ch}:${v.v}: the reader's tags are not the record's (rerun run.mts build)`);
    // every tag is placed on its own word in the verse (the reader's spans())
    if (spans(v.t, built).length !== built.length) out.push(`${ch}:${v.v}: a tag does not sit on a whole word of the verse`);
  }
  const all = verses.reduce((n, v) => n + words(v.t).length, 0);
  if (skipped / Math.max(1, all) > 0.03) out.push(`${skipped} of ${all} words skipped (bar: at most 3%)`);
  for (const [id, e] of Object.entries(lex)) {
    if (!ID.test(id)) out.push(`dictionary: bad id ${id}`);
    if (!e.lemma || !e.translit || !e.gloss) out.push(`dictionary: ${id} lacks lemma, translit or gloss`);
    if ((e.src === "DCS" || e.src === "DCSVA") && !e.dcs) out.push(`dictionary: ${id} says DCS but names no DCS lemma id`);
    if (e.src !== "DCS" && e.src !== "DCSVA" && e.src !== "VA") out.push(`dictionary: ${id} has no source`);
  }
  return out;
}

/* ---- the real data ---- */
const ch = 2;
const textFile = `data/texts/gita/sanskrit/gita/${ch}.json`;
const verses = JSON.parse(read(textFile)).verses as { v: string; t: string }[];
const rec = rows(read(`${WB}/current/gita-${ch}.tsv`));
const tags = JSON.parse(read("data/strongs/sanskrit/gita.json")) as Record<string, Tag[]>;
const lex = JSON.parse(read("data/lexicon/sanskrit-va.json")) as Record<string, Entry>;
// chapter 2's own gate: its data is checked on the site while its RESULTS.json says readyToShip; else it must be off
const ch2Ready = (JSON.parse(read(`${WB}/RESULTS.json`)) as { readyToShip: boolean }).readyToShip;
const real = ch2Ready ? problems(ch, verses, rec, tags, lex) : Object.keys(tags).filter((k) => k.startsWith("2:")).map((k) => `${k}: chapter 2 is not ready to ship but is in the tags file`);
for (const p of real.slice(0, 20)) console.error(`  ${p}`);
ok(real.length === 0, `chapter ${ch}: ${real.length} data problems`);
eq(rec.length, verses.reduce((n, v) => n + words(v.t).length, 0), "the record has one row per surface word");
// the text the tags were made for (SOURCES.md): a changed text means the tags must be redone
const frozen = /`([0-9a-f]{64})`/.exec(read(`${WB}/SOURCES.md`).split("\n").find((l) => l.includes(textFile)) ?? "")?.[1];
eq(sha256(readFileSync(path.join(root, textFile))), frozen, "the Sanskrit text is the one the tags were made for");
// ids are never reused: every id the record uses exists, and ids are numbered without gaps from 1
const ids = Object.keys(lex).sort();
eq(ids[ids.length - 1], `VA-SAN${String(ids.length).padStart(4, "0")}`, "VA-SAN ids run from 0001 with no gaps");

// homographs keep their own meanings (a fix by spelling once gave both yat entries "strive")
const bySpelling = new Map<string, Entry[]>();
for (const e of Object.values(lex)) bySpelling.set(e.translit, [...(bySpelling.get(e.translit) ?? []), e]);
const homographs = [...bySpelling.values()].filter((es) => es.length > 1);
ok(homographs.length > 0, "the dictionary has homographs to test (yat)");
for (const es of homographs) {
  const dcsIds = es.map((e) => e.dcs).filter(Boolean);
  ok(new Set(dcsIds).size === dcsIds.length, `homographs of ${es[0].translit} name different DCS ids`);
  ok(new Set(es.map((e) => e.gloss)).size === es.length, `homographs of ${es[0].translit} keep their own short meanings: ${es.map((e) => e.gloss).join(" / ")}`);
}
// the freeze: every hash in freeze.sha256 still matches its file (a file edited after the freeze keeps its frozen copy in freeze/)
let frozenFiles = 0;
for (const l of read(`${WB}/freeze.sha256`).split("\n")) {
  const m = /^([0-9a-f]{64}) \*?(.+)$/.exec(l.trim());
  if (!m) continue;
  frozenFiles++;
  const frozenCopy = path.join(root, WB, "freeze", m[2]);
  const f = existsSync(frozenCopy) ? frozenCopy : path.join(root, WB, m[2]);
  eq(sha256(readFileSync(f)), m[1], `freeze.sha256: ${m[2]}`);
}
eq(frozenFiles, 5, "freeze.sha256 lists the five frozen files");
// no German or DCS markers left in what the card shows
for (const [id, e] of Object.entries(lex))
  ok(!/[äöüß]|\[(ibc|gramm|alchemy)|\((a|p)\)|\b(und|der|das|sich|seinen|etwas|irgendwann)\b/.test(`${e.gloss} ${e.def ?? ""}`), `${id} ${e.translit}: German or a DCS marker in its meaning`);

/* ---- the batch records (chapters 1, 3-6; chapters 7-12; chapters 13-18): each its own record, bar and readyToShip; wired per chapter ---- */
// The Gita is wired per text (BETA_LINKED), but which chapters carry numbers is decided per batch: the reader's tags
// file holds a batch's chapters only while that batch's RESULTS.json says readyToShip (scripts/gita-words/batch.mts ship).
const BATCHES = [
  { dir: `${WB}/chapters-1-3-6`, chapters: [1, 3, 4, 5, 6] },
  { dir: `${WB}/chapters-7-12`, chapters: [7, 8, 9, 10, 11, 12] },
  { dir: `${WB}/chapters-13-18`, chapters: [13, 14, 15, 16, 17, 18] },
].filter((b) => existsSync(path.join(root, b.dir, "freeze.sha256")));
const BWB = BATCHES[0].dir;
const resOf = (dir: string) => (existsSync(path.join(root, dir, "RESULTS.json")) ? JSON.parse(read(`${dir}/RESULTS.json`)) : { passed: false, readyToShip: false }) as { passed: boolean; readyToShip: boolean };
const bres = resOf(BWB);
const anyBatchReady = BATCHES.some((b) => resOf(b.dir).readyToShip);
const ch2Given = (JSON.parse(read(`${WB}/RESULTS.json`)) as { ids: { given: number } }).ids.given;
const tagChapters = [...new Set(Object.keys(tags).map((k) => Number(k.split(":")[0])))].sort((a, b) => a - b);
const wantChapters = [...(ch2Ready ? [2] : []), ...BATCHES.filter((b) => resOf(b.dir).readyToShip).flatMap((b) => b.chapters)].sort((a, b) => a - b);
eq(tagChapters, wantChapters, "the tags file holds exactly the chapters of the records that are ready to ship (chapter 2 and each batch)");
let lastGiven = ch2Given;
for (const b of BATCHES) {
  const name = b.dir.split("/").pop();
  const r = resOf(b.dir);
  let bFrozen = 0;
  for (const l of read(`${b.dir}/freeze.sha256`).split("\n")) {
    const m = /^([0-9a-f]{64}) \*?(.+)$/.exec(l.trim());
    if (!m) continue;
    bFrozen++;
    const frozenCopy = path.join(root, b.dir, "freeze", m[2]);
    eq(sha256(readFileSync(existsSync(frozenCopy) ? frozenCopy : path.join(root, b.dir, m[2]))), m[1], `${name} freeze.sha256: ${m[2]}`);
  }
  eq(bFrozen, 5, `${name}: freeze.sha256 lists its five frozen files`);
  const blexFile = path.join(root, b.dir, "lexicon.json");
  const blex = (existsSync(blexFile) ? JSON.parse(readFileSync(blexFile, "utf8")) : {}) as Record<string, Entry>;
  // the batch's new ids continue the last record's sequence with no gaps (ids are never reused)
  const bNew = Object.keys(blex).filter((id) => Number(id.slice(6)) > lastGiven).sort();
  eq(bNew, bNew.map((_, i) => `VA-SAN${String(lastGiven + 1 + i).padStart(4, "0")}`), `${name}: its new ids run on from the last record's, with no gaps`);
  for (const [id, e] of Object.entries(blex)) {
    ok(!!e.lemma && !!e.translit && !!e.gloss && ["DCS", "DCSVA", "VA"].includes(e.src), `${name} ${id}: lemma, translit, gloss and source`);
    ok(!/[äöüß]|\[(ibc|gramm|alchemy)|\((a|p)\)|\b(und|der|das|sich|seinen|etwas|irgendwann)\b/.test(`${e.gloss} ${e.def ?? ""}`), `${name} ${id} ${e.translit}: German or a DCS marker in its meaning`);
  }
  // a later batch never rewords an entry an earlier record shipped (chapters-7-12/FORMAT.md, "Shared entries"): every id
  // the site had at that batch's freeze is compared with a frozen copy of the site's dictionary (its SHA-256 is in the
  // batch's SOURCES.md), not with the site file `ship` rewrites
  const snapFile = path.join(root, b.dir, "freeze", "site-lexicon-at-freeze.json");
  if (b !== BATCHES[0]) {
    ok(existsSync(snapFile), `${name}: freeze/site-lexicon-at-freeze.json exists`);
    if (existsSync(snapFile)) {
      const want = /SHA-256 `([0-9a-f]{64})`/.exec(read(`${b.dir}/SOURCES.md`))?.[1];
      eq(sha256(readFileSync(snapFile)), want, `${name}: the frozen site dictionary is the one SOURCES.md hashed at the freeze`);
      const snap = JSON.parse(readFileSync(snapFile, "utf8")) as Record<string, Entry>;
      eq(Object.keys(snap).length, lastGiven, `${name}: the frozen site dictionary holds every id up to the last record's`);
      const changed = Object.keys(snap).filter((id) => JSON.stringify(lex[id]) !== JSON.stringify(snap[id]));
      eq(changed, [], `${name}: no entry the site had at the freeze is changed (shared entries keep their wording)`);
      const bchanged = Object.keys(blex).filter((id) => snap[id] && JSON.stringify(blex[id]) !== JSON.stringify(snap[id]));
      eq(bchanged, [], `${name}: the batch's own copy of every shared entry is the frozen one`);
    }
  }
  if (r.readyToShip) {
    ok(r.passed, `${name}: ready to ship only after its frozen bar passed`);
    for (const [id, e] of Object.entries(blex)) eq(lex[id], e, `${name} shipped: ${id} is in the site's dictionary as the batch has it`);
    for (const c of b.chapters) {
      const tf = `data/texts/gita/sanskrit/gita/${c}.json`;
      const vs = JSON.parse(read(tf)).verses as { v: string; t: string }[];
      const rr = rows(read(`${b.dir}/current/gita-${c}.tsv`)).map((x) => ({ ...x, at: x.at.split(":").slice(1).join(":") }));
      const p = problems(c, vs, rr, tags, lex);
      for (const x of p.slice(0, 10)) console.error(`  ${x}`);
      ok(p.length === 0, `chapter ${c}: ${p.length} data problems`);
      const fz = /`([0-9a-f]{64})`/.exec(read(`${b.dir}/SOURCES.md`).split("\n").find((l) => l.includes(tf)) ?? "")?.[1];
      eq(sha256(readFileSync(path.join(root, tf))), fz, `chapter ${c}: the Sanskrit text is the one the tags were made for`);
    }
  } else {
    ok(bNew.every((id) => !lex[id]), `${name} not shipped: the site's dictionary holds no id it gave`);
  }
  if (bNew.length) lastGiven = Number(bNew[bNew.length - 1].slice(6));
}

/* ---- per-place meanings ("here:", round l): only on wired chapters, on the right word and number ---- */
type Here = Record<string, Record<string, Record<string, string>>>;
function hereProblems(h: Here, t: Record<string, Tag[]>): string[] {
  const out: string[] = [];
  for (const [cv, byIdx] of Object.entries(h)) {
    const list = t[cv];
    if (!list) out.push(`here ${cv}: no tags for this verse (chapter not wired)`);
    for (const [i, byId] of Object.entries(byIdx)) {
      const tag = list?.[Number(i)];
      if (!tag) out.push(`here ${cv} word ${i}: no such tag`);
      for (const [id, s] of Object.entries(byId)) {
        if (tag && !tag.slice(1).includes(id)) out.push(`here ${cv} word ${i}: ${id} is not a number of ${tag[0]}`);
        if (!s || s.split(/\s+/).length > 8) out.push(`here ${cv} word ${i} ${id}: empty or long meaning "${s}"`);
        if (/[äöüß]|\[(ibc|gramm|alchemy)|\((a|p)\)/.test(s)) out.push(`here ${cv} word ${i} ${id}: German or a DCS marker`);
      }
    }
  }
  return out;
}
const hereFile = path.join(root, "data/strongs/sanskrit/gita.here.json");
const here = (existsSync(hereFile) ? JSON.parse(readFileSync(hereFile, "utf8")) : {}) as Here;
const hp = hereProblems(here, tags);
for (const x of hp.slice(0, 10)) console.error(`  ${x}`);
ok(hp.length === 0, `per-place meanings: ${hp.length} problems`);
// the site's file holds exactly the round's ruled meanings for the chapters wired now (scripts/gita-words/here.mts build)
// (chapters 1-6: rounds/l-here-senses; each later batch: its own rounds/l-here-senses)
const hereTsvs = [path.join(root, WB, "rounds/l-here-senses/here.tsv"), ...BATCHES.slice(1).map((b) => path.join(root, b.dir, "rounds/l-here-senses/here.tsv"))].filter((f) => existsSync(f));
if (hereTsvs.length) {
  const want: Here = {};
  for (const l of hereTsvs.flatMap((f) => readFileSync(f, "utf8").replace(/\r/g, "").split("\n").slice(1))) {
    const [at, id, s] = l.split("\t");
    if (!at || l.startsWith("#")) continue;
    const [c, v, i] = at.split(":");
    if (!tagChapters.includes(Number(c))) continue;
    ((want[`${c}:${v}`] ??= {})[i] ??= {})[id] = s;
  }
  eq(JSON.stringify(Object.entries(here).sort()), JSON.stringify(Object.entries(want).sort()), "gita.here.json is the round's here.tsv for the wired chapters (rerun here.mts build)");
}
// the per-place file ships: it is in data/ whenever the Gita is wired, the pack copies every .json of a strongs folder
// (scripts/build-strongs.ts pack), and a local pack that has the tags but not the here file is stale
if (tagChapters.length) ok(existsSync(hereFile), "data/strongs/sanskrit/gita.here.json exists while the Gita is wired");
ok(/for \(const f of await readdir\(path\.join\(DATA, d\.name\)\)\) \{\s*if \(!f\.endsWith\("\.json"\)\) continue;/.test(read("scripts/build-strongs.ts")), "build-strongs pack copies every .json of data/strongs/<folder> (so gita.here.json ships)");
if (existsSync(path.join(root, "public/strongs/sanskrit/gita.json")))
  ok(existsSync(path.join(root, "public/strongs/sanskrit/gita.here.json")), "public/strongs/sanskrit has gita.here.json beside gita.json (rerun npx tsx scripts/build-strongs.ts)");
ok(/hereFailed &&/.test(read("src/components/word-study.tsx")) && /didn’t load/.test(read("src/components/word-study.tsx")), "the card says so when the per-place meanings fail to load");
ok(hereProblems({ "2:1": { "0": { "VA-SAN9999": "x" } } }, tags).length > 0, "planted: a here meaning on a number the word does not carry is caught");
ok(hereProblems({ "9:1": { "0": { "VA-SAN0001": "x" } } }, tags).length > 0, "planted: a here meaning on an unwired chapter is caught");
eq(spans("a b", [["a", "X"], ["zz", "Y"], ["b", "Z"]]).map((s) => s.tag), [0, 2], "spans keep each tag's index in the verse (unplaced tags skipped)");
{
  const c = read("src/components/word-study.tsx");
  ok(/here:<\/span> \{here\}/.test(c) && /chosen by AI for this verse/.test(c) && /in general: \{e\.gloss\}/.test(c), "the card shows 'here:' first, labelled as chosen by AI, and the general meaning under it");
}

/* ---- planted bad data: each must be caught ---- */
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const plants: [string, () => string[]][] = [
  ["a word with no id and no reason", () => { const r = clone(rec); r[5].ids = []; r[5].note = ""; return problems(ch, verses, r, tags, lex); }],
  ["a skip with a reason the bar does not allow", () => { const r = clone(rec); r[5].ids = []; r[5].note = "skip: too hard"; return problems(ch, verses, r, tags, lex).filter((x) => /allowed skip/.test(x)); }],
  ["a skip without the reader's tags changed", () => { const r = clone(rec); r[5].ids = []; r[5].note = "skip: test"; return problems(ch, verses, r, tags, lex); }],
  ["an id with no entry", () => { const r = clone(rec); r[7].ids = ["VA-SAN9999"]; return problems(ch, verses, r, tags, lex); }],
  ["a malformed id", () => { const r = clone(rec); r[9].ids = ["VA-SA0001"]; return problems(ch, verses, r, tags, lex); }],
  ["a stale reader tag", () => { const t = clone(tags); t["2:3"][0] = [t["2:3"][0][0], "VA-SAN0001"]; return problems(ch, verses, rec, t, lex); }],
  ["a tag on a word not in the verse", () => { const t = clone(tags); const r = clone(rec); t["2:4"][0] = ["नास्ति", ...t["2:4"][0].slice(1)] as Tag; r.find((x) => x.at === "4:0")!.word = "नास्ति"; return problems(ch, verses, r, t, lex); }],
  ["a changed verse text", () => { const vs = clone(verses); vs[0].t = vs[0].t.replace("तथा", "तदा"); return problems(ch, vs, rec, tags, lex); }],
  ["a DCS entry without its DCS id", () => { const l = clone(lex); delete l["VA-SAN0002"].dcs; return problems(ch, verses, rec, tags, l); }],
  ["an entry with no meaning", () => { const l = clone(lex); l["VA-SAN0003"].gloss = ""; return problems(ch, verses, rec, tags, l); }],
  ["more than 3% skipped", () => { const r = clone(rec); for (const x of r.slice(0, 30)) (x.ids = []), (x.note = "skip: test"); return problems(ch, verses, r, tags, lex); }],
];
for (const [name, run] of plants) ok(run().length > 0, `planted bad data not caught: ${name}`);

/* ---- the site: beta only, labelled, never on by default ---- */
// every beta text (BETA_RECORDS: the Gita, the Tao Te Ching, ...) is wired exactly when its own RESULTS.json says so
for (const [work, r] of Object.entries(BETA_RECORDS)) {
  const res = JSON.parse(read(`${r.record}/RESULTS.json`)) as { passed: boolean; readyToShip: boolean };
  eq(typeof res.readyToShip, "boolean", `${work}: RESULTS.json says whether it is ready to ship`);
  // (the Gita has two records, chapter 2 and chapters 1, 3-6: it is wired while either is ready; each record's
  // chapters are in the tags file only while that record is ready, checked above)
  const ready = work === "gita" ? res.readyToShip || anyBatchReady : res.readyToShip;
  eq(!!BETA_LINKED[work], ready, `${work} is wired (BETA_LINKED) exactly when ${r.record}/RESULTS.json (or, for the Gita, its second batch's) says readyToShip`);
  if (res.readyToShip) ok(res.passed, `${work}: ready to ship only after the frozen bar passed`);
  if (BETA_LINKED[work]) eq(Object.keys(BETA_LINKED[work]), [r.version], `${work}: BETA_LINKED names the version BETA_RECORDS names`);
  ok(existsSync(path.join(root, r.record, "passbar.json")) && existsSync(path.join(root, r.record, "freeze.sha256")), `${work}: its record has a frozen pass bar`);
  ok(!!r.note && /beta/i.test(r.note) && /not by a fluent reader|not checked by a fluent reader/.test(r.note), `${work}: its label says beta and not checked by a fluent reader`);
}
for (const work of Object.keys(BETA_LINKED)) ok(!!BETA_RECORDS[work], `${work}: wired only with a record (BETA_RECORDS)`);
const results = JSON.parse(read(`${WB}/RESULTS.json`)) as { passed: boolean; readyToShip: boolean };
ok(/AI-built, beta/.test(BETA_NOTE) && /not checked by a fluent reader/.test(BETA_NOTE), "the beta label says AI-built, beta, not checked by a fluent reader");
if (results.readyToShip || anyBatchReady) {
  eq(aiNote("sanskrit"), BETA_NOTE, "the card and tip show the beta label on the Sanskrit Gita");
  ok(betaLinked("sanskrit", "gita") && tagFolder("sanskrit", "gita") === "sanskrit", "the Sanskrit Gita's tags load from data/strongs/sanskrit");
  ok(numsWork("gita") && numsButtonFor("sanskrit"), "the Gita's reader has the numbers switch");
  ok(!betaLinked("besant", "gita"), "Besant's English carries no numbers");
} else {
  ok(!numsWork("gita") && !numsButtonFor("sanskrit") && !betaLinked("sanskrit", "gita") && tagFolder("sanskrit", "gita") === null, "not ready: the Gita shows no numbers, no switch, loads no tags");
}
const card = read("src/components/word-study.tsx");
ok(/report a word/.test(card) && /openFeedback\(/.test(card), "the word card has a 'report a word' path");
ok(/\{beta && \(/.test(card) && /aiNote\(pick\.version\)/.test(card), "the word card shows the beta label for beta numbers");
ok(/strongsNums: false,/.test(read("src/lib/settings.ts")), "original-word numbers are off by default");

/* ---- reader helpers ---- */
eq(lexiconShard("VA-SAN0012"), "VA-SAN0", "VA-SAN shard");
eq(lexiconShard("VA-SAN0412"), "VA-SAN2", "VA-SAN shard (200 per file)");
eq(lexiconShard("VA-G0012"), "VA-G0", "VA-G shard unchanged");
eq(uniqNums(["VA-SAN0005", "VA-SAN0005", "VA-SAN0010"]), ["VA-SAN0005", "VA-SAN0010"], "VA-SAN ids kept, each once");
eq(numLabel(["VA-SAN0005", "VA-SAN0010"]), "va5·va10", "VA-SAN printed as va5");
eq(numLabel(["VA-G0012"]), "va12", "VA-G label unchanged");
const someId = rec.find((r) => r.ids.length)!.ids[0];
ok(placesOf(tags, someId).length > 0, "placesOf finds the verses of an id");
eq(placesOf({ "2:10": [["x", "VA-SAN0001"]], "2:9": [["y", "VA-SAN0001"]], "2:11": [["z", "VA-SAN0002"]] }, "VA-SAN0001"), ["2:9", "2:10"], "placesOf in verse order");

console.log(`test-gita-words: ${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
