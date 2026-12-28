/**
 * The Ynglinga saga (scripts/import-ynglinga.ts): the shipped chapter files still pass the importer's hard checks, the
 * mended slips are in, and the checks can fail (planted mistakes). Run: npx tsx scripts/test-ynglinga.mts
 *  - Snorri's Preface (1 chapter) and Laing's 55 chapters, each with its title, verses numbered 1, 2, 3...
 *  - stanzas keep their lines; double quotation marks balanced through each chapter (a poem reopens each stanza)
 *  - no wiki markup, note marks or stray spacing; the licence note says who wrote it, when, and that the gods are
 *    presented as men (euhemerism)
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { catalog, booksOfWork } from "../src/lib/catalog";
import { assemble, check, checkQuotes, CHAPTERS } from "./import-ynglinga";

const ROOT = path.resolve(import.meta.dirname, "..");
let failed = 0;
const ok = (cond: boolean, what: string) => {
  if (!cond) {
    failed++;
    console.error(`FAIL ${what}`);
  }
};
const throws = (f: () => void) => {
  try {
    f();
    return false;
  } catch {
    return true;
  }
};

const WORK = "ynglinga-saga";
const VERSION = "laing-ynglinga";
const read = (book: string, c: number) => JSON.parse(readFileSync(path.join(ROOT, "data", "texts", WORK, VERSION, book, `${c}.json`), "utf8"));

const books = booksOfWork(WORK);
ok(books.map((b) => b.id).join() === "heimskringla-preface,ynglinga-saga", `${WORK}: the Preface and the saga on a shelf (got ${books.map((b) => b.id).join()})`);
ok(books.find((b) => b.id === "ynglinga-saga")?.chapters === CHAPTERS, `the saga has ${CHAPTERS} chapters on the shelf`);

const all: { where: string; t: string }[] = [];
for (const [book, n] of [["heimskringla-preface", 1], ["ynglinga-saga", CHAPTERS]] as const) {
  for (let c = 1; c <= n; c++) {
    const j = read(book, c);
    ok(!!j.title, `${book} ${c}: has a title`);
    ok(j.verses.every((v: { v: string }, i: number) => v.v === String(i + 1)), `${book} ${c}: verses 1..n`);
    const ts = j.verses.map((v: { t: string }) => v.t);
    ok(!throws(() => checkQuotes(`${book} ${c}`, ts)), `${book} ${c}: quotation marks balanced`);
    for (const [i, t] of ts.entries()) {
      ok(!throws(() => check(`${book} ${c}:${i + 1}`, t)), `${book} ${c}:${i + 1} passes the checks`);
      all.push({ where: `${book === "heimskringla-preface" ? "P" : c}:${i + 1}`, t });
    }
  }
}
const at = (w: string) => all.find((x) => x.where === w)?.t ?? "";
ok(read("ynglinga-saga", 1).title === "Of the situation of countries", "chapter 1 keeps Laing's heading");
ok(read("ynglinga-saga", 43).title.includes("Hiorvard"), "chapter 43's heading mended (Hiorvard, not Hirovard)");
ok(at("10:1").includes("point of a spear"), "Odin's death (chapter 10) is there");
ok(at("14:2").split("\n").length === 8 && at("14:2").startsWith('"In Frode\'s hall'), "Fiolner's stanza keeps its eight lines");
ok(at("17:2").startsWith('"Have the fire-dogs'), "a lost opening quotation mark restored (17:2)");
ok(at("41:1").includes("King Granmar heard") && at("38:1").includes("heart of a wolf") && at("34:1").includes("King Adils' son"), "the transcription's slips mended (Granmar, wolf, Adils)");
ok(at("P:7").endsWith("old intelligent persons."), "the Preface ends with its own last words (the saga's title not glued on)");
ok(!all.some((x) => /YNGLINGA SAGA/.test(x.t)), "the saga's title is nowhere in the text");
ok(at("29:1").includes("Now came Ole the Bold") && at("29:1").includes("mound at Upsal. Since"), "29:1 mended (Now, Upsal.)");
ok(at("25:1").includes("King Hugleik's army") && at("42:1").includes("Nerike") && at("51:1").includes("Raumarige") && at("9:2").includes("Sæming, who dyed") && at("P:3").includes("mentions Sæming"), "names mended (Hugleik's, Nerike, Raumarige, Sæming)");
ok(at("P:5").includes("Mikillati had"), "a space lost at a footnote restored (Mikillati had)");
ok(!all.some((x) => /\bAdds\b|Granular|Avolf|\{\{|<ref/.test(x.t)), "no slip or markup left anywhere");
ok(at("55:2").endsWith('By which the king was known to fame."'), "the saga ends with Rognvald's stanza");

const v = catalog.versions.find((x) => x.id === VERSION);
ok(v?.license === "Public Domain" && v.year === 1844, `${VERSION}: public domain, 1844`);
ok(/1230/.test(v?.licenseNote ?? "") && /Christian/.test(v?.licenseNote ?? "") && /euhemerism/.test(v?.licenseNote ?? "") && /Ynglingatal/.test(v?.licenseNote ?? ""), `${VERSION}: the note says 1230, a Christian scholar, euhemerism, Ynglingatal`);

// planted mistakes: each must be caught
const bad: [string, string][] = [
  ["a footnote left in", "after Dan Mikillati<ref>Mikill-lati</ref> had raised"],
  ["a template left in", "{{smallcaps|It}} is said"],
  ["a note mark", "Swithiod the Great†, or the Cold"],
  ["a note figure stuck to a word", "Swithiod the Great1, or the Cold"],
  ["a space before a stop", "or the Cold ; and"],
  ["a double space", "or the  Cold"],
  ["a curly quote", "called “Ynglingatal.”"],
  ["an unbalanced bracket", "Are hinn Frode (the Wise, a son"],
];
for (const [what, t] of bad) ok(throws(() => check("planted", t)), `planted ${what} is caught`);
ok(throws(() => checkQuotes("planted", ['He said, "Come.', "And so they went."])), "a speech never closed is caught");
ok(throws(() => checkQuotes("planted", ['He said, Come." And they went.'])), "a quotation closed that was never opened is caught");
ok(!throws(() => checkQuotes("planted", ['"First stanza,\nstill going', '"Second stanza,\nends here."'])), "a poem that reopens each stanza passes");
// the assembler: a poem broken over a page turn goes on with the next page's lines, and chapter heads are found
const parts = assemble([
  "{{center|PREFACE OF SNORRO STURLESON.}}\n\nA preface.",
  "{{smaller block|{{Smallcaps|Chapter I.}}<br />'''Of Odin's brothers.'''}}\n\nProse here:—\n\n{{center block/s}}<poem>\n{{fqm|\"}}Line one,\nLine two,",
  "{{center block/s}}<poem>Line three,\nLine four.\"</poem>{{center block/e}}\n\nMore prose.",
]);
ok(parts.length === 2 && parts[1].part.kind === "chapter" && parts[1].part.title === "Of Odin's brothers", "assemble: the chapter head (with an apostrophe) is found");
ok(parts[1].verses[1] === '"Line one,\nLine two,\nLine three,\nLine four."', "assemble: a stanza broken over the page turn is joined line by line");
ok(throws(() => assemble(["{{center|PREFACE OF SNORRO STURLESON.}}\n\nX <poem>\nA,", "B.</poem>"])), "assemble: a poem left open that the next page does not reopen is caught");
const nop = assemble([
  "{{center|PREFACE OF SNORRO STURLESON.}}\n\nThe last words of the Preface.\n{{nop}}",
  "{{center|{{larger|I.<br />YNGLINGA SAGA,}}<br />OR THE STORY OF THE YNGLING FAMILY FROM ODIN TO HALFDAN THE BLACK.}}\n\n{{Smaller block|{{Smallcaps|Chapter I.}}<br />'''Of the situation of countries.'''}}\nIt is said.",
]);
ok(nop[0].verses.join("|") === "The last words of the Preface." && nop[1].verses.join("|") === "It is said.", "assemble: a page ending in {{nop}} ends its paragraph, and the saga's title is taken off");

console.log(failed ? `${failed} failed` : "ynglinga saga: all checks pass");
process.exit(failed ? 1 : 0);
