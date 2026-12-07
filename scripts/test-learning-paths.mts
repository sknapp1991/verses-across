/**
 * Checks for the language readers and the story guides on the private learning paths (hub 78e33bc6):
 *   npx tsx scripts/test-learning-paths.mts
 *
 *  - the import (scripts/import-readers.ts): story counts, titles, no Gutenberg licence text, no editors' notes or
 *    English glosses in the story text, the shelf (Library Across, Literature › Language Readers)
 *  - the readers (src/lib/reader-guides.ts): every story listed once, a guide for the first six, "coming" for the rest
 *  - every guide: all parts there, 15-25 words with a gender for each noun, quotes and verb forms found in the story,
 *    six forms a table, 5 questions, no empty fields; Spanish feminine nouns with a stressed a- (el hacha) glossed
 *    "feminine"
 *  - the "lp:" keys: the existing ones unchanged, the story ticks added at the end
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { booksOfWork, catalog, sideOfWork } from "../src/lib/catalog";
import { isLearningKey, KEYS, PATHS, readerCounts } from "../src/lib/learning-paths";
import { FRENCH_READER, SPANISH_READER, type StoryGuide, type StoryReader } from "../src/lib/reader-guides";

const ROOT = path.resolve(import.meta.dirname, "..");
let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

type Chapter = { title: string; verses: { v: string; t: string }[] };
const VERSION: Record<string, string> = { "cuentos-y-leyendas": "hills-cano", "contes-et-legendes": "guerber" };
function chapters(work: string): Map<number, Chapter> {
  const dir = path.join(ROOT, "data", "texts", work, VERSION[work], work);
  const out = new Map<number, Chapter>();
  for (const f of readdirSync(dir)) out.set(Number(f.replace(".json", "")), JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Chapter);
  return out;
}

/* ---- the import ---- */
const NOT_STORY = /Gutenberg|\[Note|\[\d+\]|\*\*\*|Véase|Vocabulario|VOCABULARY|EJERCICIO|CUENTOS Y LEYENDAS|\(See\)|\(Note\)|\(big\)|\(in\)|\(cried\)|https?:|\beBook\b|\bcopyright\b/i;
/** English words that would mean an editor's note or gloss slipped in (the one English line a character says in
 * "Los andaluces en Nueva York", "I don't understand", is part of the story). */
const ENGLISH = /\b(the|and|which|with|this|that|see|note|refers|subject)\b/i;
for (const [reader, count, lang] of [
  [SPANISH_READER, 17, "es"],
  [FRENCH_READER, 25, "fr"],
] as const) {
  const ch = chapters(reader.work);
  check(`${reader.work}: chapter files`, ch.size, count);
  check(`${reader.work}: chapters 1..${count}`, [...ch.keys()].sort((a, b) => a - b), Array.from({ length: count }, (_, i) => i + 1));
  const book = booksOfWork(reader.work);
  check(`${reader.work}: one book on the shelf`, book.map((b) => [b.id, b.chapters]), [[reader.book, count]]);
  check(`${reader.work}: on Library Across`, sideOfWork(reader.work), "library");
  check(`${reader.work}: on Literature › Language Readers`, book[0]?.collection.id, "lit-language-readers");
  const v = catalog.versions.filter((x) => x.work === reader.work);
  check(`${reader.work}: one version, in ${lang}`, v.map((x) => [x.id, x.language, x.license]), [[VERSION[reader.work], lang, "Public Domain"]]);
  const bad: string[] = [];
  const english: string[] = [];
  let empty = 0;
  for (const [n, c] of ch) {
    if (!c.title) bad.push(`${n}: no title`);
    for (const x of c.verses) {
      if (!x.t.trim()) empty++;
      if (NOT_STORY.test(x.t)) bad.push(`${n}.${x.v}: ${x.t.slice(0, 60)}`);
      if (ENGLISH.test(x.t.replace(/I don't understand/g, ""))) english.push(`${n}.${x.v}: ${x.t.slice(0, 60)}`);
      if (/  |\s[,.;:!?]|[¡¿]\s/.test(x.t)) bad.push(`${n}.${x.v}: spacing: ${x.t.slice(0, 60)}`);
    }
  }
  check(`${reader.work}: no licence text, notes or page furniture`, bad, []);
  check(`${reader.work}: no English notes or glosses`, english, []);
  check(`${reader.work}: no empty paragraphs`, empty, 0);
  check(`${reader.work}: titles as the readers list them`, reader.stories.filter((s) => ch.get(s.n)?.title !== s.title).map((s) => [s.n, s.title, ch.get(s.n)?.title]), []);
}
const words = (work: string) => [...chapters(work).values()].reduce((n, c) => n + c.verses.reduce((m, x) => m + x.t.split(/\s+/).length, 0), 0);
check("cuentos: about 15,000 words (no story lost)", Math.round(words("cuentos-y-leyendas") / 1000), 15);
check("contes: about 33,000 words (no story lost)", Math.round(words("contes-et-legendes") / 1000), 33);
check("the Spanish ending is there", chapters("cuentos-y-leyendas").get(17)!.verses.length > 20, true);
check("Guerber's notes gone, his song kept", chapters("contes-et-legendes").get(13)!.verses.some((x) => x.t === `"Celui qui a été battu\nPorte celui qui n'a pas été battu."`), true);

/** Spanish feminine nouns with a stressed first a- (or ha-): el agua, el hacha, el hambre... */
const STRESSED_A = new Set(["agua", "águila", "ala", "alba", "alma", "ama", "ancla", "arca", "área", "arma", "arpa", "asa", "ascua", "aula", "ave", "haba", "habla", "hacha", "hada", "hambre", "hampa"]);

/* ---- the readers ---- */
const paths = Object.fromEntries(PATHS.map((p) => [p.id, p]));
check("Spanish path has the Spanish reader", paths.spanish.readers === SPANISH_READER, true);
check("French path has the French reader", paths.french.readers === FRENCH_READER, true);
check("only the language paths have readers", PATHS.filter((p) => p.readers).map((p) => p.id), ["spanish", "french"]);
for (const [r, count] of [
  [SPANISH_READER, 17],
  [FRENCH_READER, 25],
] as const) {
  check(`${r.work}: every story once`, r.stories.map((s) => s.n).sort((a, b) => a - b), Array.from({ length: count }, (_, i) => i + 1));
  check(`${r.work}: full guides for the first six`, r.stories.map((s) => !!s.guide), r.stories.map((_, i) => i < 6));
  check(`${r.work}: easiest first`, r.stories.map((s) => s.level), [...r.stories.map((s) => s.level)].sort());
  check(`${r.work}: six persons`, r.persons.length, 6);
  const ch = chapters(r.work);
  for (const s of r.stories) if (s.guide) checkGuide(r, s.n, s.guide, ch.get(s.n)!);
}

function checkGuide(r: StoryReader, n: number, g: StoryGuide, c: Chapter) {
  const id = `${r.work} ${n}`;
  const text = c.verses.map((x) => x.t).join("\n");
  const has = (q: string) => text.includes(q);
  const hasWord = (w: string) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}])`, "u").test(text);
  // no empty fields anywhere
  const empties: string[] = [];
  const walk = (x: unknown, at: string) => {
    if (typeof x === "string") {
      if (!x.trim()) empties.push(at);
    } else if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${at}[${i}]`));
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, `${at}.${k}`);
  };
  walk(g, "guide");
  check(`${id}: no empty fields`, empties, []);
  check(`${id}: 15-25 words`, g.vocab.length >= 15 && g.vocab.length <= 25, true);
  check(`${id}: words once each`, new Set(g.vocab.map((v) => v.w)).size, g.vocab.length);
  const article = r.lang === "es" ? /^(el|la|los|las) / : /^(le |la |les |l')/;
  check(`${id}: every noun has a gender, and only nouns`, g.vocab.filter((v) => article.test(v.w) !== !!v.noun).map((v) => v.w), []);
  if (r.lang === "es") {
    // Feminine nouns that start with a stressed a- or ha- take el/un in the singular (el hacha, el ascua) and stay
    // feminine; the gloss must say so, since the article doesn't.
    const bare = (w: string) => w.replace(/^(el|la|los|las|un|una) /, "");
    const stressedA = g.vocab.filter((v) => STRESSED_A.has(bare(v.w)));
    check(`${id}: stressed-a feminine nouns take el and are glossed feminine`, stressedA.filter((v) => !/^(el|un) /.test(v.w) || v.noun !== "f" || !/feminine/.test(v.en)).map((v) => v.w), []);
    check(`${id}: el + feminine only for stressed-a nouns`, g.vocab.filter((v) => /^el /.test(v.w) && v.noun === "f" && !STRESSED_A.has(bare(v.w))).map((v) => v.w), []);
    check(`${id}: no la before a stressed-a noun`, g.vocab.filter((v) => /^la [aá]|^la ha/i.test(v.w) && STRESSED_A.has(bare(v.w))).map((v) => v.w), []);
  }
  check(`${id}: 2-3 grammar points`, g.grammar.length >= 2 && g.grammar.length <= 3, true);
  check(`${id}: grammar examples quoted from the story`, g.grammar.filter((x) => !has(x.example)).map((x) => x.example), []);
  check(`${id}: at least 12 verbs`, g.verbs.length >= 12, true);
  check(`${id}: verb forms found in the story`, g.verbs.filter((v) => !hasWord(v.form)).map((v) => v.form), []);
  check(`${id}: 1-2 tables of six forms`, g.tables.length >= 1 && g.tables.length <= 2 && g.tables.every((t) => t.forms.length === 6), true);
  const sentences = g.theme.split(/(?<=[.!?])\s+(?=[A-Z"'])/).length;
  check(`${id}: theme in 2-3 sentences`, sentences >= 2 && sentences <= 3, true);
  check(`${id}: 5 questions in the language`, g.questions.length === 5 && g.questions.every((q) => /\?$/.test(q.q) && /\?$/.test(q.en)), true);
  check(`${id}: a task to say aloud`, /aloud/i.test(g.task), true);
}

/* ---- the "lp:" keys ---- */
check("existing keys unchanged", [KEYS.on("spanish"), KEYS.tick("spanish", 0, 1, 2), KEYS.note("french", 2, 0), KEYS.own("x1"), KEYS.today], [
  "lp:on:spanish",
  "lp:t:spanish:0.1.2",
  "lp:n:french:2.0",
  "lp:own:x1",
  "lp:today",
]);
check("the story key added at the end", Object.keys(KEYS), ["on", "tick", "note", "own", "today", "read"]);
check("story key", KEYS.read("spanish", 3), "lp:r:spanish:3");
check("story key is a learning key (synced, shown)", isLearningKey(KEYS.read("french", 1)), true);
check("story key apart from task ticks", KEYS.read("spanish", 1).indexOf("lp:t:"), -1);
check("reader counts", readerCounts({ [KEYS.read("spanish", 1)]: "2026-12-07", [KEYS.read("spanish", 4)]: "2026-12-07", [KEYS.read("french", 1)]: "2026-12-07" }, paths.spanish), { done: 2, total: 17 });
check("no reader, no count", readerCounts({}, paths.piano), { done: 0, total: 0 });

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
