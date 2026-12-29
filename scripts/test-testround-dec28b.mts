/**
 * Fixes from the second Dec 28 test round: the "Not in every Bible" mark where a verse is left out altogether, the way
 * out of a book a version lacks, the ≈ note above the floating pill, and Gutenberg's _italics_ marks.
 *   npx tsx scripts/test-testround-dec28b.mts
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import marks from "../data/bible-differences-marks.json";
import { omittedVerses, PASSAGES, PLACED_ELSEWHERE } from "../src/lib/omitted-verses";
import differences from "../data/bible-differences.json";
import { pickOneVersion, simpleVersions } from "../src/lib/mode-versions";
import { DEFAULT_VERSIONS } from "../src/lib/catalog";
import { stripItalicMarks } from "./lib/italics";

const ROOT = path.join(import.meta.dirname, "..");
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

/* ---- omitted verses ---- */
const ids = (book: string, ch: number, version: string) => (JSON.parse(read(`data/texts/bible/${version}/${book}/${ch}.json`)) as { verses: { v: string }[] }).verses.map((v) => v.v);
const M = marks as Record<string, string>;
eq(omittedVerses(M, "jhn", 5, ids("jhn", 5, "bsb")).get("3"), { label: "Verse 4", id: "jhn-5-4" }, "BSB alone: John 5:4 marked after verse 3");
eq(omittedVerses(M, "act", 8, ids("act", 8, "bsb")).get("36"), { label: "Verse 37", id: "act-8-37" }, "BSB alone: Acts 8:37");
eq(omittedVerses(M, "jhn", 5, ids("jhn", 5, "kjv")).size, 0, "KJV has them: no extra mark");
eq([...omittedVerses({ "x/1/1": "a", "x/1/3": "c", "x/1/4": "d" }, "x", 1, ["2", "5"])], [["", { label: "Verse 1", id: "a" }], ["2", { label: "Verses 3\u20134", id: "c" }]], "before the first row, and a run");
eq(omittedVerses(M, "jhn", 5, []).size, 0, "nothing loaded: nothing marked");

/* ---- passages, other places, lacunae ---- */
const at = (book: string, ch: number, version: string) => [...omittedVerses(M, book, ch, ids(book, ch, version), [version]).values()].map((o) => o.label);
const upTo = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));
eq(omittedVerses(M, "mrk", 16, upTo(8)).get("8")?.label, "Verses 9\u201320", "Mark's longer ending named whole");
eq(omittedVerses(M, "jhn", 7, upTo(52)).get("52")?.label, "Verses 7:53\u20138:11", "the adulteress passage named whole");
eq(omittedVerses(M, "rom", 16, upTo(24)).get("24")?.label, "Verses 25\u201327", "the doxology named whole");
eq(at("rom", 16, "web"), [], "WEB prints the doxology at 14:24-26");
eq(at("rom", 16, "synodal"), [], "Synodal prints it in 14:23");
eq(at("jhn", 7, "hebrew"), [], "the Hebrew has 7:53 inside 8:1");
eq(omittedVerses(M, "jhn", 5, ["1", "2", "9", "10"]).size, 0, "a lacuna wider than the marked verse: nothing");
eq(omittedVerses(M, "mrk", 16, []).size, 0, "a missing chapter: nothing");
/* PASSAGES and PLACED_ELSEWHERE against the data */
type Entry = { id: string; from: number; to?: number; through?: string };
const entries: Entry[] = [];
const walk = (o: unknown) => {
  if (!o || typeof o !== "object") return;
  const e = o as Entry;
  if (typeof e.id === "string" && typeof e.from === "number") entries.push(e);
  Object.values(o).forEach(walk);
};
walk(differences);
for (const [id, p] of Object.entries(PASSAGES)) {
  const e = entries.find((x) => x.id === id);
  ok(!!e && (e.to ?? e.from) === p.to && (!e.through || p.label.endsWith(e.through)), `${id}: the range matches bible-differences.json`);
}
for (const v of readdirSync(path.join(ROOT, "data/texts/bible"))) {
  let r14: string[] = [], r16: string[] = [];
  try {
    r14 = ids("rom", 14, v);
    r16 = ids("rom", 16, v);
  } catch {
    continue;
  }
  if (!r16.includes("25") && r14.includes("24")) ok(PLACED_ELSEWHERE["rom-16-25"].includes(v), `${v}: doxology at Romans 14 is listed`);
}

/* ---- Simple's "Read it in ..." keeps the saved list ---- */
{
  const saved = ["luzzatto", "mt"];
  const full = simpleVersions([], saved, DEFAULT_VERSIONS.tanakh).full;
  eq(pickOneVersion(full, "jps1917"), ["jps1917", "luzzatto", "mt"], "bare address: nothing saved is lost");
  eq(pickOneVersion(simpleVersions(["luzzatto"], saved, []).full, "jps1917"), ["jps1917", "luzzatto", "mt"], "?v= address too");
}

/* ---- a way out of a missing book ---- */
ok(DEFAULT_VERSIONS.tanakh[0] === "jps1917" && DEFAULT_VERSIONS.bible[0] === "kjv", "the first offer is JPS 1917 / KJV");
const reader = read("src/components/reader.tsx");
ok(/t\("gap\.readIn", \{ name: version\.abbr \}\)/.test(reader) && /min-h-11/.test(reader.slice(reader.indexOf("function ReadInstead"), reader.indexOf("function ColumnError"))), "the button, 44px");
ok(/if \(simple\) setVersions\(pickOneVersion\(allVersions, id\)\)/.test(reader), "Simple picks the way the chooser does");
ok(/gap\.fillsGap\.offer/.test(reader), "the AI gap-fill offer is still there");

/* ---- the ≈ note sits above the floating pill ---- */
ok(/PILL_H \+ PILL_PHONE_GAP/.test(read("src/components/strongs-numbers.tsx")), "the note clears the pill's default spot");

/* ---- _italics_ ---- */
eq(stripItalicMarks("_Walt Whitman has\nsomewhere_ a _fine_ one, and he _was like him"), "Walt Whitman has\nsomewhere a fine one, and he was like him", "paired, across lines, and unpaired");
eq(stripItalicMarks("Mr. ____ of x_y, H_{2}"), "Mr. ____ of x_y, H_{2}", "blanks and subscripts stay");
eq(stripItalicMarks("12_s._ and un_necessary_ and _un_necessary, x_y _foo_"), "12s. and unnecessary and unnecessary, x_y foo", "marks inside a word");
const pp = "data/texts/lit-pride-and-prejudice/pg1342/pride-and-prejudice";
ok(readdirSync(path.join(ROOT, pp)).every((f) => !read(`${pp}/${f}`).includes("_")), "Pride and Prejudice: no underscores");
ok(/stripItalicMarks\(b\)/.test(read("scripts/import-literature.ts")), "the importer strips them");

console.log(`${checks - fails}/${checks} checks passed`);
process.exit(fails ? 1 : 0);
