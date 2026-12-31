/**
 * Quran word numbers, Juz ʿAmma (beta; workbench/quran-word-numbers, scripts/quran-numbers/run.mts):
 * - every word of surahs 78-114 carries at least one VA-ARA id; the reader's tags (data/strongs/tanzil/quran.json) match
 *   the record (current/juz-amma.tsv), and every tag sits on its own word of today's Tanzil text, unchanged (verbatim);
 * - every id has an entry (data/lexicon/arabic-va.json) with its lemma, a meaning, src VA and the right count; ٱللَّه is
 *   "Allah"; every place of a lemma whose meaning has several senses has its "here" meaning (quran.here.json);
 * - the text and the frozen files are the ones the record was made for;
 * - the Quran is wired (BETA_LINKED) exactly when RESULTS.json says readyToShip, behind the numbers switch (off by
 *   default), with its beta label; the reader helpers know VA-ARA ids;
 * - planted bad data is caught by the same checks.
 *   npx tsx scripts/test-quran-numbers.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { allWords, at, idKey, parseComps, ROOT, sha256, SURAHS, textHash, verses } from "./quran-numbers/lib.mjs";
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

const WB = "workbench/quran-word-numbers";
type Row = { at: string; word: string; comps: { lemma: string; root: string; pos: string; id: string }[] };
type Entry = { lemma: string; translit: string; root?: string; gloss: string; src: string; count: number };
type Here = Record<string, Record<string, Record<string, string>>>;
const rec: Row[] = read(`${WB}/current/juz-amma.tsv`)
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
for (const s of SURAHS) for (const v of verses(s)) textOf.set(`${s}:${v.v}`, v.t);
const verseOf = (a: string) => a.split(":").slice(0, 2).join(":");
const LETTER = /[\u0621-\u064A\u0671-\u06D3]/;
/** Each id's part of speech (the record's lexicon), for which places need a per-place meaning (METHOD-CHANGES 2). */
const posOf = new Map(
  read(`${WB}/current/lexicon.tsv`)
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter(Boolean)
    .map((l) => [l.split("\t")[0], l.split("\t")[3]] as const),
);
/** A meaning that joins senses ("; " or ", "), or a pronoun: every place needs its own meaning. */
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
    if (!x.comps.length || x.comps.some((c) => !/^VA-ARA\d{4}$/.test(c.id ?? ""))) out.push(`${x.at}: a component without a VA-ARA id`);
    for (const c of x.comps) {
      const k = idKey(c.lemma, c.pos);
      const prev = keyOfId.get(c.id);
      if (prev && prev !== k) out.push(`${c.id} is two lemmas (${prev}, ${k})`);
      keyOfId.set(c.id, k);
      count.set(c.id, (count.get(c.id) ?? 0) + 1);
      if (!lex[c.id]) out.push(`${x.at}: ${c.id} has no dictionary entry`);
    }
    (want[`${w.s}:${w.v}`] ??= []).push([w.w, ...x.comps.map((c) => c.id)]);
  }
  for (const [k, list] of Object.entries(want)) {
    if (JSON.stringify(tags[k] ?? []) !== JSON.stringify(list)) out.push(`${k}: the reader's tags are not the record's (rerun run.mts build)`);
    const t = text.get(k) ?? "";
    const placed = spans(t, tags[k] ?? []).map((s) => t.slice(s.start, s.end));
    if (JSON.stringify(placed) !== JSON.stringify((tags[k] ?? []).map((g) => g[0]))) out.push(`${k}: a tag does not sit on its own word of the text`);
    // verbatim: the tagged words, joined, are the verse's words (only the pause, sajda and section signs left out)
    if ((tags[k] ?? []).map((g) => g[0]).join(" ") !== t.split(" ").filter((x) => LETTER.test(x)).join(" ")) out.push(`${k}: the tagged words are not the text's words`);
  }
  for (const k of Object.keys(tags)) if (!want[k]) out.push(`${k}: tags for a verse outside the record`);
  for (const [id, e] of Object.entries(lex)) {
    if (!count.has(id)) out.push(`dictionary: ${id} is used nowhere`);
    if (e.src !== "VA") out.push(`dictionary: ${id} source ${e.src}`);
    if (!e.gloss) out.push(`dictionary: ${id} has no meaning`);
    if (e.count !== count.get(id)) out.push(`dictionary: ${id} count ${e.count}, the text ${count.get(id)}`);
    if (/\bGod\b/.test(e.gloss)) out.push(`dictionary: ${id} says "God"`);
  }
  const allah = Object.entries(lex).filter(([, e]) => e.lemma === "ٱللَّه");
  if (allah.length !== 1 || allah[0][1].gloss !== "Allah") out.push("ٱللَّه is one entry, meaning Allah");
  // per-place meanings: every place of a several-sense lemma has one, and only those (the tag index is the word index)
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

/* ---- the real data ---- */
const tagsFile = JSON.parse(read("data/strongs/tanzil/quran.json")) as Record<string, unknown>;
const notice = tagsFile.notice as string;
delete tagsFile.notice;
const tags = tagsFile as Record<string, Tag[]>;
// Tanzil's terms: its copyright notice goes with files built on its text (the block from our raw copy, word for word)
const rawBlock = read("data/raw/tanzil/quran-uthmani.txt").replace(/\r/g, "");
ok(typeof notice === "string" && notice.startsWith("Tanzil Quran Text") && /CHANGING IT IS NOT ALLOWED/.test(notice) && /tanzil\.net\/updates/.test(notice), "the tags file carries Tanzil's notice");
ok(notice.split("\n").filter(Boolean).every((l) => rawBlock.includes(l)), "Tanzil's notice is word for word the block in our raw copy");
ok(/href="https:\/\/tanzil\.net\/"/.test(read("src/components/word-study.tsx")), "the card links Tanzil");
const lex = JSON.parse(read("data/lexicon/arabic-va.json")) as Record<string, Entry>;
const here = JSON.parse(read("data/strongs/tanzil/quran.here.json")) as Here;
const real = problems(rec, tags, lex, here);
for (const p of real.slice(0, 20)) console.error(`  ${p}`);
ok(real.length === 0, `${real.length} data problems`);
eq(rec.length, 2308, "2,308 words in surahs 78-114");
eq(Object.keys(tags).length, 564, "every verse of surahs 78-114 has tags");
ok(Object.keys(tags).every((k) => Number(k.split(":")[0]) >= 78), "no tags outside Juz ʿAmma");
// the text the record was made for (SOURCES.md)
const frozenText = /whole text: `([0-9a-f]{64})`/.exec(read(`${WB}/SOURCES.md`))?.[1];
eq(textHash(), frozenText, "the Arabic text is the one the numbers were made for");
// the freeze (a frozen file may change after the freeze only if METHOD-CHANGES names it and its frozen copy is kept)
const CHANGED_AFTER_FREEZE = ["README.md", "FORMAT.md", "SOURCES.md"];
const methodChanges = read(`${WB}/FORMAT.md`).split("## METHOD-CHANGES")[1] ?? "";
let frozenFiles = 0;
for (const l of read(`${WB}/freeze.sha256`).split("\n")) {
  const m = /^([0-9a-f]{64}) \*?(.+)$/.exec(l.trim());
  if (!m) continue;
  frozenFiles++;
  const frozenCopy = path.join(ROOT, WB, "freeze", m[2]);
  if (existsSync(frozenCopy)) ok(CHANGED_AFTER_FREEZE.includes(m[2]) && methodChanges.includes(`freeze/${m[2]}`), `${m[2]} changed after the freeze, logged in METHOD-CHANGES`);
  eq(sha256(readFileSync(existsSync(frozenCopy) ? frozenCopy : path.join(ROOT, WB, m[2]))), m[1], `freeze.sha256: ${m[2]}`);
}
eq(frozenFiles, 5, "freeze.sha256 lists the five frozen files");
if (existsSync(path.join(ROOT, WB, "plants/key.json"))) eq(sha256(readFileSync(path.join(ROOT, WB, "plants/key.json"))), read(`${WB}/plants/key.sha256`).split(/\s/)[0], "the published plants key is the one hashed at the freeze");

// the fixes made after the first samples are in place (RESULTS.md): ذَٰلِكَ and لَا split, تَقْوِيم per Lane
eq(here["79:12"]?.["1"]?.[rec.find((r) => r.at === "79:12:1")!.comps[0].id], "that", "79:12:1 تِلْكَ shows 'that'");
eq(here["84:20"]?.["2"]?.[rec.find((r) => r.at === "84:20:2")!.comps[0].id], "not", "84:20:2 لَا shows 'not'");
eq(lex[rec.find((r) => r.at === "95:4:5")!.comps[0].id]?.gloss, "making upright, proportioning", "تَقْوِيم's meaning follows Lane");
ok(Object.values(lex).every((e) => !/^(no, not|that, those)$/.test(e.gloss)), "no joined 'no, not' / 'that, those' meanings left");

/* ---- planted bad data: each must be caught ---- */
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const i0 = rec.findIndex((r) => r.at === "78:7:0");
const multiAt = rec.find((r) => r.comps.some((c) => needsHere(c.id, lex[c.id]?.gloss ?? "")))!;
const allahId = Object.entries(lex).find(([, e]) => e.lemma === "ٱللَّه")?.[0] ?? "";
const plants: [string, () => string[]][] = [
  ["a word with no id", () => { const r = clone(rec); r[i0].comps = []; return problems(r, tags, lex, here); }],
  ["a stale reader tag", () => { const t = clone(tags); t["78:7"][0] = [t["78:7"][0][0], "VA-ARA0001"]; return problems(rec, t, lex, here); }],
  ["a tag on a word not in the verse", () => { const t = clone(tags); t["78:1"][0] = ["كِتَٰبٌ", ...t["78:1"][0].slice(1)]; return problems(rec, t, lex, here); }],
  ["a changed letter in the text", () => { const t = new Map(textOf); t.set("78:1", (t.get("78:1") ?? "").replace(/^\S+/, (w) => w.replace("\u0651", ""))); return problems(rec, tags, lex, here, t); }], // (a shadda dropped)
  ["a wrong count", () => { const l = clone(lex); l["VA-ARA0001"].count = 999; return problems(rec, tags, l, here); }],
  ["Allah glossed God", () => { const l = clone(lex); l[allahId].gloss = "God"; return problems(rec, tags, l, here); }],
  ["a meaning gone", () => { const l = clone(lex); l["VA-ARA0004"].gloss = ""; return problems(rec, tags, l, here); }],
  ["a here meaning gone", () => { const h = clone(here); delete h[verseOf(multiAt.at)]; return problems(rec, tags, lex, h); }],
  ["one id on two lemmas", () => { const r = clone(rec); r[i0].comps[r[i0].comps.length - 1].id = "VA-ARA0001"; return problems(r, tags, lex, here).filter((x) => /is two lemmas/.test(x)); }],
];
for (const [name, run] of plants) ok(run().length > 0, `planted bad data not caught: ${name}`);

/* ---- the site: beta only, labelled, never on by default ---- */
const results = JSON.parse(read(`${WB}/RESULTS.json`)) as { passed: boolean; readyToShip: boolean };
eq(!!BETA_LINKED.quran, results.readyToShip, "the Quran is wired exactly when RESULTS.json says readyToShip");
eq(BETA_RECORDS.quran?.version, "tanzil", "the Quran's record names the Tanzil text");
eq(BETA_RECORDS.quran?.record, WB, "the Quran's record is this workbench");
if (results.readyToShip) {
  ok(results.passed, "ready to ship only after the frozen bar passed");
  ok(betaLinked("tanzil", "quran") && tagFolder("tanzil", "quran") === "tanzil", "the Arabic's tags load from data/strongs/tanzil");
  ok(numsWork("quran") && numsButtonFor("tanzil"), "the Quran's reader has the numbers switch");
  ok(!betaLinked("pickthall", "quran"), "Pickthall's English carries no numbers");
  eq(aiNote("tanzil"), BETA_RECORDS.quran.note, "the card and tip show the Quran's own beta label");
} else ok(!numsWork("quran") && !numsButtonFor("tanzil") && tagFolder("tanzil", "quran") === null, "not ready: no numbers, no switch, no tags loaded");
ok(/AI-built, beta/.test(BETA_RECORDS.quran?.note ?? "") && /not checked by a fluent reader/.test(BETA_RECORDS.quran?.note ?? ""), "the label: AI-built, beta, not checked by a fluent reader");
ok(/strongsNums: false,/.test(read("src/lib/settings.ts")), "original-word numbers are off by default");
ok(/test-quran-numbers\.mts/.test(read("package.json")), "npm run validate runs this gate");

/* ---- reader helpers ---- */
eq(lexiconShard("VA-ARA0012"), "VA-ARA0", "VA-ARA shard");
eq(lexiconShard("VA-ARA0412"), "VA-ARA2", "VA-ARA shard, 200 a file");
eq(numLang("VA-ARA0001"), "ar", "VA-ARA lang");
eq(numLang("VA-SAN0001"), "sa", "VA-SAN lang unchanged");
eq(numLabel(["VA-ARA0012"]), "va12", "VA-ARA printed as va + number");
eq(numsSpoken(["VA-ARA0012"]), "Word number VA-ARA0012", "spoken name");
const card = read("src/components/word-study.tsx");
ok(/e\?\.src === "VA" && n\.startsWith\("VA-ARA"\)/.test(card) && /written by AI \(Claude\)/.test(card), "the card says the Arabic lemmas, roots and meanings were written by AI");
ok(/e\?\.root/.test(card), "the card shows the root");

console.log(`test-quran-numbers: ${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
