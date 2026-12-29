/**
 * W. R. S. Ralston, The Songs of the Russian People (scripts/import-ralston.ts): the shipped chapter files still
 * pass the importer's hard checks, and the checks can fail (planted mistakes). Run: npx tsx scripts/test-ralston.mts
 *  - the Preface and Chapters I-VI are on the Slavic shelf, every chapter titled, verses 1..n in each chapter
 *  - no OCR marks, note figures, stray spacing or unbalanced brackets; the songs keep their lines
 *  - known readings from the page images; the licence note says it is a study, not scripture
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { catalog, booksOfWork } from "../src/lib/catalog";
import { bookFaults, check, smallWords } from "./import-ralston";

const ROOT = path.resolve(import.meta.dirname, "..");
let failed = 0;
const ok = (cond: boolean, what: string) => {
  if (!cond) {
    failed++;
    console.error(`FAIL ${what}`);
  }
};

const BOOKS: [string, number][] = [["ralston-preface", 2], ["ralston-1", 10], ["ralston-2", 16], ["ralston-3", 20], ["ralston-4", 9], ["ralston-5", 11], ["ralston-6", 14]];
const all: string[] = [];
const shelf: { b: number; verses: { where: string; t: string }[] }[] = [];
const books = booksOfWork("russian-songs");
ok(books.length === BOOKS.length && BOOKS.every(([id], i) => books[i]?.id === id), `russian-songs: the Preface and Chapters I-VI on the shelf in order (got ${books.map((b) => b.id).join(",")})`);
BOOKS.forEach(([book, chapters], b) => {
  ok(books.find((x) => x.id === book)?.chapters === chapters, `${book}: ${chapters} chapters in the catalog`);
  const verses: { where: string; t: string }[] = [];
  for (let c = 1; c <= chapters; c++) {
    const j = JSON.parse(readFileSync(path.join(ROOT, "data", "texts", "russian-songs", "ralston", book, `${c}.json`), "utf8"));
    ok(!!j.title, `${book} ${c}: titled`);
    ok(j.verses.length > 0 && j.verses.every((v: { v: string }, i: number) => v.v === String(i + 1)), `${book} ${c}: verses 1..n`);
    for (const v of j.verses) verses.push({ where: `${book} ${c}:${v.v}`, t: v.t });
  }
  shelf.push({ b, verses });
});
const common = smallWords(shelf.flatMap((x) => x.verses.map((v) => v.t)));
for (const { b, verses } of shelf) {
  // (the importer numbers paragraphs through a whole book, which the checks' exceptions go by)
  verses.forEach((v, i) => {
    const errors = check(`${b}:${i + 1}`, v.t, verses[i + 1]?.t, common);
    ok(errors.length === 0, `${v.where} passes the checks ${errors.join("; ")}`);
    all.push(v.t);
  });
}
const text = all.join("\n");
ok(text.includes("To the birchwoods bright.") && text.includes("the \"good youth.\""), "readings from the page images are applied");
ok(all.filter((p) => p.includes("\n")).length > 200, "the songs keep their lines");
ok(text.split(/\s+/).length > 105000, `about 107,000 words (got ${text.split(/\s+/).length})`);
const v = catalog.versions.find((x) => x.id === "ralston")!;
ok(v.license === "Public Domain" && /not scripture/.test(v.licenseNote ?? "") && /no pagan Slavic scripture survives/.test(v.licenseNote ?? ""), "ralston: public domain; a study, not scripture");

// planted mistakes: each must be caught
const bad: [string, string][] = [
  ["a note figure stuck to a word", "the maiden fair,2 and thus"],
  ["an OCR mark", "the ho_use of the bride"],
  ["a space before a stop", "the songs of spring , and"],
  ["a mark standing alone", "he said \" and left"],
  ["an unbalanced bracket", "Perun [the thunderer was"],
  ["glued words", "sing tothe MoonAnd"],
  ["a signature mark", "it may B b 2 perhaps be"],
  ["a lost apostrophe", "in Sakharof s collection"],
  ["quotation garble", "How long I have been asleep! M"],
  ["a word split at its apostrophe", "Should' st thou yield"],
  ["doubled punctuation", "the Thunderer as follows:—- and"],
  ["a note figure left behind", "upon their boughs'. 9."],
  ["a letter run no word has", "For the zagddka has"],
  ["a note figure read as an apostrophe", "would he suffer to mourn'."],
  ["a note figure read as a letter", "from his strong shoulders r."],
  ["a dash read as a hyphen", "goes forth into the open field-"],
  ["an equals sign not set off", "[Maslo= oil] is poured"],
  ["a closing mark with no stop", "she is called the \"Witch-Snake\""],
  ["a paragraph with no stop", "the lad were both dead"],
  ["a line of one word", "is Mother\nDnieper."],
  ["a quotation left open", "he said, \"and left."],
  ["a quotation never opened", "and left,\" he said."],
  ["a quotation opened twice", "\"One \"two three.\""],
];
for (const [what, t] of bad) ok(check("planted", t).length > 0, `planted ${what} is caught`);
ok(check("planted", "\"Come along,\n\"Come away,\" she cried.").length === 0, "a speech opened again at a song's next line passes");

ok(check("planted", "the bride, Numbers of the songs", "", new Set(["numbers"])).length > 0, "planted stop read as a comma is caught");
ok(bookFaults(["their freedom", "my free-dom"]).length === 1, "planted broken word is caught");
ok(all.length > 0 && bookFaults(all).length === 0, `no word left broken: ${bookFaults(all).join("; ")}`);
console.log(failed ? `${failed} failed` : "ralston: all checks pass");
process.exit(failed ? 1 : 0);
