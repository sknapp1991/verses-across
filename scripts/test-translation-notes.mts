/**
 * Translator's notes on our AI translations (src/lib/translation-notes.ts, translation-notes.tsx).
 *   npx tsx scripts/test-translation-notes.mts   (exits 1 on any failure)
 *
 *  1. Every data/translation-notes/<version>.json against schema 1 or 2: the file's fields, each note's fields, kinds
 *     and stages (schema 2: `verses` starting with `verse`, `earlier` a string set only on a correction, `model`, and
 *     `from` a file committed to git); the version is an AI version in the catalog with the same work; every verse a
 *     note covers is in data/texts (or, for "note", the chapter has a note); and every note's `chosen` (what we wrote;
 *     "…" where cut) is in the text of the verses it covers (or the chapter's note) today.
 *  2. The pure logic: when the setting is on (Advanced on, Simple off, a saved choice wins), when a verse gets its
 *     marker (AI versions only, never on Library Across), what the card shows (empty parts left out, "leave it out",
 *     duplicates, earlier drafts: schema 1's correction alternatives and schema 2's `earlier`), the footer (stage,
 *     and the model only when known), and the build's compacting (bad notes left out, not fatal).
 *  3. The served copy (public/translation-notes, when packed) is what the build makes from the data now.
 *  4. Safari 15.6 in this feature's code: the new files whole, and this feature's lines in the files it touched
 *     (reader.tsx, settings-panel.tsx, settings.ts): no :has(), color-mix, Array.at, structuredClone, lookbehind,
 *     Tailwind colour/NN or container units. (Those files have older lines of their own, checked by test-a11y-basics.)
 * Each check of the data also runs on a planted bad example, so a check that can't fail fails here.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cardModel, chosenInText, compactNotes, fileProblems, noteKey, noteProblems, notesOn, shownNote, showMarker, versesOf, type BookNotes, type Note, type ShownNote } from "../src/lib/translation-notes";

const ROOT = path.resolve(import.meta.dirname, "..");
let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
};
const same = (name: string, got: unknown, want: unknown) => check(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

/* ---------- 1. the data ---------- */

type V = { id: string; work: string; kind: string };
type Chapter = { note?: string; verses: { v: string; t: string }[] };
const catalog = JSON.parse(readFileSync(path.join(ROOT, "data", "catalog.json"), "utf8")) as { versions: V[] };
const chapters = new Map<string, Chapter | null>();
function chapter(work: string, version: string, book: string, ch: number) {
  const p = path.join(ROOT, "data", "texts", work, version, book, `${ch}.json`);
  if (!chapters.has(p)) chapters.set(p, existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);
  return chapters.get(p)!;
}
/** The verse's text (or the chapter's note), undefined when it isn't there. */
function textOf(work: string, version: string, book: string, ch: number, verse: string): string | undefined {
  const c = chapter(work, version, book, ch);
  if (!c) return undefined;
  return verse === "note" ? c.note || undefined : c.verses.find((x) => x.v === verse)?.t;
}
const refExists = (work: string, version: string) => (book: string, ch: number, verse: string) => textOf(work, version, book, ch, verse) !== undefined;

const TRACKED = new Set(execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }).split("\n"));

/** Problems with one notes file: `refs` (schema and references) and `chosen` (what we wrote, not in the text). */
function problemsOf(name: string, file: unknown): { refs: string[]; chosen: string[] } {
  const id = name.replace(/\.json$/, "");
  const refs = fileProblems(file, id);
  const chosen: string[] = [];
  const v = catalog.versions.find((x) => x.id === id);
  if (!v) return { refs: [...refs, `${id} is not in the catalog`], chosen };
  if (v.kind !== "ai") refs.push(`${id} is not an AI version (kind ${v.kind})`);
  const f = file as { work?: unknown; schema?: number; notes?: unknown[] };
  if (f.work !== v.work) refs.push(`work "${String(f.work)}" but the catalog says "${v.work}"`);
  if (Array.isArray(f.notes))
    f.notes.forEach((n, i) => {
      if (noteProblems(n, f.schema).length) return; // already reported by fileProblems
      const x = n as Note;
      const schema = f.schema ?? 1;
      if (schema >= 2 && !TRACKED.has(x.from)) refs.push(`notes[${i}]: from "${x.from}" is not a committed file`);
      const vs = versesOf(x, schema);
      const texts = vs.map((vv) => textOf(v.work, id, x.book, x.chapter, vv));
      const missing = vs.filter((_, j) => texts[j] === undefined);
      if (missing.length) return refs.push(`notes[${i}]: ${x.book} ${x.chapter}:${missing.join(",")} not in data/texts/${v.work}/${id}`);
      if (x.chosen.trim() && !chosenInText(x.chosen, texts.join(" "))) chosen.push(`notes[${i}] ${x.book} ${x.chapter}:${vs.join(",")}: "${x.chosen.slice(0, 50)}" is not in the text`);
    });
  return { refs, chosen };
}
const all = (p: { refs: string[]; chosen: string[] }) => [...p.refs, ...p.chosen];

const DIR = path.join(ROOT, "data", "translation-notes");
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json")).sort() : [];
check("there are notes files", files.length > 0);
let notes = 0;
for (const f of files) {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path.join(DIR, f), "utf8"));
  } catch (e) {
    check(`${f} is JSON`, false, (e as Error).message);
    continue;
  }
  const { refs, chosen } = problemsOf(f, data);
  check(`${f} matches its schema and the texts`, refs.length === 0, `${refs.length} problem(s):\n  ${refs.slice(0, 10).join("\n  ")}`);
  check(`${f}: what we wrote is in the text`, chosen.length === 0, `${chosen.length} note(s):\n  ${chosen.slice(0, 10).join("\n  ")}`);
  notes += (data as { notes?: unknown[] }).notes?.length ?? 0;
}
console.log(`${files.length} notes files, ${notes} notes`);

// planted bad examples: each must be caught
if (catalog.versions.some((v) => v.id === "ai-meq")) {
  const text = textOf("meqabyan", "ai-meq", "1mq", 2, "15") ?? "";
  const good: Note = { book: "1mq", chapter: 2, verse: "15", source: "x", chosen: text.split(" ").slice(2, 6).join(" "), alternatives: ["z"], why: "w", kind: "correction", stage: "review", from: "t" };
  const base = { schema: 1, version: "ai-meq", work: "meqabyan", generated: "2026-12-29", about: "a" };
  const one = (x: unknown) => all(problemsOf("ai-meq.json", x)).length;
  check("planted: the good note's text is real", text.length > 20);
  same("planted: a good note passes", all(problemsOf("ai-meq.json", { ...base, notes: [good] })), []);
  const good2 = { ...good, verses: ["15", "16"], earlier: "old", from: "data/catalog.json" };
  const two = (x: object) => all(problemsOf("ai-meq.json", { ...base, schema: 2, notes: [{ ...good2, ...x }] })).length;
  same("planted: a good schema 2 note passes", all(problemsOf("ai-meq.json", { ...base, schema: 2, model: "Claude", notes: [{ ...good2, model: "Other" }] })), []);
  check("planted: schema 2 without verses", two({ verses: undefined }) === 1);
  check("planted: schema 2 verses not starting with verse", two({ verses: ["16", "15"] }) === 1);
  check("planted: schema 2 a verse twice", two({ verses: ["15", "15"] }) === 1);
  check("planted: schema 2 a covered verse not in the text", two({ verses: ["15", "999"] }) === 1);
  check("planted: schema 2 without earlier", two({ earlier: undefined }) === 1);
  check("planted: schema 2 earlier on a variant", two({ kind: "variant" }) === 1);
  same("planted: schema 2 empty earlier on a variant is fine", two({ kind: "variant", earlier: "" }), 0);
  check("planted: schema 2 from not committed", two({ from: "this pass (check, Dec 29 2026)" }) === 1);
  same("planted: schema 2 chosen across two verses", two({ chosen: `${text.split(" ").slice(-2).join(" ")} … ${(textOf("meqabyan", "ai-meq", "1mq", 2, "16") ?? "").split(" ").slice(0, 2).join(" ")}` }), 0);
  check("planted: wrong kind", one({ ...base, notes: [{ ...good, kind: "guess" }] }) === 1);
  check("planted: wrong stage", one({ ...base, notes: [{ ...good, stage: "final" }] }) === 1);
  check("planted: a verse not in the text", one({ ...base, notes: [{ ...good, verse: "999" }] }) === 1);
  check("planted: a chapter not in the text", one({ ...base, notes: [{ ...good, chapter: 999 }] }) === 1);
  check("planted: a verse id that isn't one", one({ ...base, notes: [{ ...good, verse: "note (superseded)" }] }) === 1);
  check("planted: chapter as a string", one({ ...base, notes: [{ ...good, chapter: "2" }] }) >= 1);
  check("planted: alternatives not a list", one({ ...base, notes: [{ ...good, alternatives: "z" }] }) === 1);
  check("planted: schema 3", one({ ...base, schema: 3, notes: [] }) === 1);
  check("planted: `earlier` in schema 1", one({ ...base, notes: [{ ...good, earlier: "old" }] }) === 1);
  check("planted: `earlier` a number (schema 2)", two({ earlier: 4 }) === 1);
  check("planted: `model` empty (schema 2)", two({ model: " " }) === 1);
  check("planted: the wrong work", one({ ...base, work: "bible", notes: [] }) === 1);
  check("planted: named for another version", one({ ...base, version: "ai-sin", notes: [] }) === 1);
  check("planted: not an AI version", all(problemsOf("kjv.json", { ...base, version: "kjv", work: "bible", notes: [] })).some((p) => p.includes("not an AI version")));
  check("planted: an empty note", one({ ...base, notes: [{ ...good, source: "", chosen: "", why: " " }] }) === 1);
  same("planted: what we wrote is not in the verse", problemsOf("ai-meq.json", { ...base, notes: [{ ...good, chosen: "words this verse never had" }] }).chosen.length, 1);
}
// what we wrote, in the text: "…" marks a fragment; spaces fold
same("chosen: a plain piece", chosenInText("he returned", "And he returned him to death"), true);
same("chosen: fragments around …", chosenInText("…he returned him to death…", "And again he returned him to death, and"), true);
same("chosen: two pieces both there", chosenInText("And again … to death", "And again he returned him to death"), true);
same("chosen: one piece missing", chosenInText("And again … to life", "And again he returned him to death"), false);
same("chosen: spaces fold", chosenInText("he  returned\nhim", "he returned him"), true);
same("chosen: a different word", chosenInText("Guézer", "une forteresse appelée Gazara"), false);

/* ---------- 2. the logic ---------- */

// the setting: a saved choice wins; never chosen, Advanced on and Simple off
same("on: Advanced, never chosen", notesOn(null, false), true);
same("on: Simple, never chosen", notesOn(null, true), false);
same("on: undefined (an old saved setting) follows the mode", notesOn(undefined, true), false);
same("on: Simple, switched on", notesOn(true, true), true);
same("on: Advanced, switched off", notesOn(false, false), false);

// the marker
const book: BookNotes = {
  [noteKey(2, "15")]: [{ kind: "correction", stage: "review", source: "s", chosen: "c", alternatives: ["a"], why: "w" }],
  [noteKey(3, "note")]: [{ kind: "variant", stage: "draft", source: "", chosen: "c", alternatives: [], why: "" }],
  [noteKey(4, "1")]: [
    { kind: "variant", stage: "draft", source: "", chosen: "c", alternatives: [], why: "w" },
    { kind: "key-term", stage: "review", source: "", chosen: "c", alternatives: [], why: "w" },
  ],
};
same("marker: a verse with a note", showMarker({ kind: "ai", on: true, notes: book, chapter: 2, v: "15" }), 1);
same("marker: two notes on one verse", showMarker({ kind: "ai", on: true, notes: book, chapter: 4, v: "1" }), 2);
same("marker: the chapter's note", showMarker({ kind: "ai", on: true, notes: book, chapter: 3, v: "note" }), 1);
same("marker: a verse without one", showMarker({ kind: "ai", on: true, notes: book, chapter: 2, v: "16" }), 0);
same("marker: same verse, other chapter", showMarker({ kind: "ai", on: true, notes: book, chapter: 1, v: "15" }), 0);
same("marker: not an AI version", showMarker({ kind: "native", on: true, notes: book, chapter: 2, v: "15" }), 0);
same("marker: switched off", showMarker({ kind: "ai", on: false, notes: book, chapter: 2, v: "15" }), 0);
same("marker: no notes file", showMarker({ kind: "ai", on: true, notes: null, chapter: 2, v: "15" }), 0);
same("marker: never on Library Across (no switch there)", showMarker({ kind: "ai", on: true, notes: book, chapter: 2, v: "15", library: true }), 0);

// the served form: schema 1 corrections' alternatives are earlier drafts; schema 2 says so itself
const raw = (x: Partial<Note>): Note => ({ book: "b", chapter: 1, verse: "1", source: "", chosen: "new", alternatives: [], why: "w", kind: "correction", stage: "review", from: "log", ...x });
same("served: schema 1 correction → earlier", shownNote(raw({ alternatives: ["old"] }), 1), { kind: "correction", stage: "review", source: "", chosen: "new", alternatives: [], why: "w", earlier: ["old"] });
same("served: schema 1 variant keeps its alternatives", shownNote(raw({ kind: "variant", alternatives: ["other"] }), 1).alternatives, ["other"]);
same("served: schema 2 earlier", shownNote(raw({ earlier: "old", alternatives: ["other"] }), 2), { kind: "correction", stage: "review", source: "", chosen: "new", alternatives: ["other"], why: "w", earlier: ["old"] });
same("served: schema 2 empty earlier = none", shownNote(raw({ earlier: "" }), 2).earlier, undefined);
same("served: schema 2 correction without earlier keeps alternatives", shownNote(raw({ alternatives: ["other"] }), 2).alternatives, ["other"]);
same("served: the note's model", shownNote(raw({ model: "Gemini" }), 2, "Claude").model, "Gemini");
same("served: the file's model", shownNote(raw({}), 2, "Claude").model, "Claude");
same("served: no model in schema 1 notes", shownNote(raw({ model: "X" } as Partial<Note>), 1).model, undefined);

// the card
const n = (x: Partial<ShownNote>): ShownNote => ({ kind: "correction", stage: "review", source: "", chosen: "", alternatives: [], why: "", ...x });
same(
  "card: every part",
  cardModel([n({ source: "ἀρχή", chosen: "beginning", alternatives: ["origin", "rule"], earlier: ["start"], why: "context" })]),
  { items: [{ kind: "correction", source: "ἀρχή", wrote: "beginning", others: ["origin", "rule"], earlier: ["start"], why: "context" }], made: "review", model: "Claude" },
);
same("card: empty parts left out", cardModel([n({ why: "only why" })]).items[0], { kind: "correction", source: null, wrote: null, others: [], earlier: [], why: "only why" });
same("card: an empty alternative is 'leave it out'", cardModel([n({ chosen: "five", alternatives: [""] })]).items[0].others, [null]);
same("card: an empty earlier draft is 'nothing there'", cardModel([n({ chosen: "five", earlier: [""] })]).items[0].earlier, [null]);
same("card: nothing written and only 'leave it out': no line", cardModel([n({ chosen: "", alternatives: [""], why: "w" })]).items[0].others, []);
same("card: an alternative the same as what we wrote is dropped", cardModel([n({ chosen: "a", alternatives: ["a", "b", "b"] })]).items[0].others, ["b"]);
same("card: spaces trimmed", cardModel([n({ chosen: " a ", source: " ", why: " w " })]).items[0], { kind: "correction", source: null, wrote: "a", others: [], earlier: [], why: "w" });
same("card: a schema 1 correction shows earlier drafts, not other renderings", cardModel([shownNote(raw({ alternatives: ["old"] }), 1)]).items[0], { kind: "correction", source: null, wrote: "new", others: [], earlier: ["old"], why: "w" });
// the footer: the stage, and the model only when known
same("card: made while drafting", cardModel([n({ stage: "draft", why: "w" })]).made, "draft");
same("card: a ruling counts as review", cardModel([n({ stage: "ruling", why: "w" })]).made, "review");
same("card: drafting and review", cardModel([n({ stage: "draft", why: "w" }), n({ stage: "review", why: "w" })]).made, "both");
same("card: a cross-family check alone", cardModel([n({ stage: "xfam", why: "w" })]), { items: cardModel([n({ stage: "xfam", why: "w" })]).items, made: "xfam", model: null });
same("card: a cross-family check with review", cardModel([n({ stage: "xfam", why: "w" }), n({ why: "w" })]).made, "all");
same("card: the pipeline's own stages were Claude's", cardModel([n({ stage: "draft", why: "w" })]).model, "Claude");
same("card: a named model wins", cardModel([n({ why: "w", model: "Gemini 3" })]).model, "Gemini 3");
same("card: an xfam note's model when named", cardModel([n({ stage: "xfam", why: "w", model: "Gemini 3" })]).model, "Gemini 3");
same("card: two models: none named", cardModel([n({ why: "w" }), n({ stage: "xfam", why: "w", model: "Gemini 3" })]).model, null);
same("card: one item per note, in order", cardModel([n({ kind: "variant", why: "1" }), n({ kind: "key-term", why: "2" })]).items.map((i) => i.kind), ["variant", "key-term"]);

// the build's compacting: bad notes are left out, not fatal
{
  const good: Note = { book: "b", chapter: 1, verse: "2", source: "s", chosen: "c", alternatives: [], why: "w", kind: "variant", stage: "draft", from: "log" };
  const exists = (b: string, c: number, v: string) => b === "b" && c === 1 && (v === "2" || v === "note");
  const out = compactNotes([good, { ...good, verse: "9" }, { ...good, kind: "nope" }, { ...good, verse: "note" }, null], exists);
  same("compact: kept notes, by book and chapter:verse", Object.keys(out.books.b), ["1:2", "1:note"]);
  same("compact: the bad three left out", out.skipped.map((s) => s.i), [1, 2, 4]);
  check("compact: `from` (a repo path) is not served", !("from" in out.books.b["1:2"][0]));
  const g2 = { ...good, kind: "correction", verses: ["2"], earlier: "e" };
  same("compact: schema 2 with a file model", compactNotes([g2], exists, 2, "Claude").books.b["1:2"][0], { kind: "correction", stage: "draft", source: "s", chosen: "c", alternatives: [], why: "w", earlier: ["e"], model: "Claude" });
  const exists3 = (b: string, c: number, v: string) => b === "b" && c === 1 && ["2", "3", "4"].includes(v);
  same("compact: schema 2 filed under every verse it covers", Object.keys(compactNotes([{ ...g2, verses: ["2", "3", "4"] }], exists3, 2).books.b), ["1:2", "1:3", "1:4"]);
  same("compact: schema 2 one covered verse missing: left out", compactNotes([{ ...g2, verses: ["2", "9"] }], exists3, 2).skipped.length, 1);
  same("compact: schema 1 ignores verses", Object.keys(compactNotes([{ ...good, verses: ["2", "3"] }], exists3, 1).books.b), ["1:2"]);
}

/* ---------- 3. the served copy ---------- */

const OUT = path.join(ROOT, "public", "translation-notes");
if (!existsSync(path.join(OUT, "index.json"))) console.log("(public/translation-notes not built: run npx tsx scripts/build-translation-notes.mts; served-copy checks skipped)");
else {
  const index = JSON.parse(readFileSync(path.join(OUT, "index.json"), "utf8")) as Record<string, string[]>;
  for (const f of files) {
    const id = f.slice(0, -5);
    const v = catalog.versions.find((x) => x.id === id && x.kind === "ai");
    if (!v) continue;
    let data: { schema?: number; model?: string; notes?: unknown[] };
    try {
      data = JSON.parse(readFileSync(path.join(DIR, f), "utf8"));
    } catch {
      continue;
    }
    if (!Array.isArray(data.notes)) continue;
    const want = compactNotes(data.notes, refExists(v.work, id), data.schema, data.model).books;
    const books = Object.keys(want).sort();
    same(`served: ${id}'s books`, index[id] ?? [], books);
    for (const b of books) {
      const p = path.join(OUT, id, `${b}.json`);
      const got = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
      check(`served: ${id}/${b}.json is current`, JSON.stringify(got) === JSON.stringify(want[b]), "rebuild: npx tsx scripts/build-translation-notes.mts");
    }
  }
}

/* ---------- 4. Safari 15.6 in this feature's code ---------- */

const SAFARI: [string, RegExp][] = [
  [":has()", /:has\(/],
  ["color-mix", /color-mix/],
  ["Array.at", /\.at\(-?\d/],
  ["structuredClone", /structuredClone/],
  ["regex lookbehind", /\(\?<[=!]/],
  ["Tailwind colour/NN", /\b(?:text|bg|border|from|via|to|ring|outline|fill|stroke|decoration)-[a-z-]+\/\d+\b/],
  ["container units", /\d(?:cqw|cqh|cqi|cqb|cqmin|cqmax)\b|@container/],
];
const safariBad = (src: string) => SAFARI.filter(([, re]) => re.test(src)).map(([name]) => name);
const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
for (const f of ["src/lib/translation-notes.ts", "src/components/translation-notes.tsx", "scripts/build-translation-notes.mts"]) {
  const bad = safariBad(read(f));
  check(`Safari 15.6: ${f}`, bad.length === 0, bad.join(", "));
}
// the files this feature touched: its own lines (each names the feature)
const FEATURE = /TranslatorNote|translatorNotes|translation-notes/;
for (const [f, want] of [
  ["src/components/reader.tsx", 4],
  ["src/components/settings-panel.tsx", 2],
  ["src/lib/settings.ts", 2],
] as const) {
  const lines = read(f).split("\n").filter((l) => FEATURE.test(l));
  check(`Safari 15.6: ${f} has this feature's lines`, lines.length >= want, `${lines.length} found`);
  const bad = lines.flatMap((l) => safariBad(l).map((b) => `${b}: ${l.trim().slice(0, 80)}`));
  check(`Safari 15.6: ${f} (this feature's lines)`, bad.length === 0, bad.join("; "));
}
same("Safari 15.6 check catches a planted :has()", safariBad('className="[&:has(a)]:p-1 text-accent/80"'), [":has()", "Tailwind colour/NN"]);
same("Safari 15.6 check catches a planted lookbehind and .at(-1)", safariBad("/(?<=a)b/; x.at(-1)"), ["Array.at", "regex lookbehind"]);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
