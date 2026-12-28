/**
 * Saxo Grammaticus, The Danish History, Books 1-9, tr. Oliver Elton (scripts/import-saxo.ts): the shipped chapter
 * files still pass the importer's hard checks, and the checks can fail (planted mistakes). Run: npx tsx scripts/test-saxo.mts
 *  - the Preface and Books 1-9 are on the Danish shelf, every chapter titled, verses 1..n in each chapter
 *  - no note figures, margin page numbers, OCR marks or stray spacing; brackets balanced; Elton's double quotation
 *    marks balanced along each book (a speech of several paragraphs reopens each one)
 *  - known readings: the lost line on p. 369, Elton's corrections applied (Biarke, Koller, Wik), the Latin flyting
 *    kept, Amleth in Books 3-4; the licence note says Saxo was a Christian historian telling the gods as men
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { catalog, booksOfWork } from "../src/lib/catalog";
import { BOOK_IDS, CHAPTERS, check, checkRunningQuotes, stripMargin } from "./import-saxo";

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

const all: string[] = [];
const books = booksOfWork("saxo");
ok(books.length === BOOK_IDS.length && BOOK_IDS.every((b, i) => books[i]?.id === b), `saxo: the Preface and Books 1-9 on the shelf in order (got ${books.map((b) => b.id).join(",")})`);
for (const book of BOOK_IDS) {
  const item = books.find((b) => b.id === book);
  ok(item?.chapters === CHAPTERS[book].length, `${book}: the catalog's chapter count matches the importer's (${item?.chapters} vs ${CHAPTERS[book].length})`);
  const paras: string[] = [];
  for (let c = 1; c <= (item?.chapters ?? 0); c++) {
    const j = JSON.parse(readFileSync(path.join(ROOT, "data", "texts", "saxo", "elton", book, `${c}.json`), "utf8"));
    ok(j.title === CHAPTERS[book][c - 1][1], `${book} ${c}: titled "${CHAPTERS[book][c - 1][1]}"`);
    ok(j.verses.length > 0 && j.verses.every((v: { v: string }, i: number) => v.v === String(i + 1)), `${book} ${c}: verses 1..n`);
    for (const v of j.verses) {
      ok(!throws(() => check(`${book} ${c}:${v.v}`, v.t)), `${book} ${c}:${v.v} passes the checks`);
      paras.push(v.t);
    }
  }
  ok(!throws(() => checkRunningQuotes(book, paras)), `${book}: quotation marks balanced along the book`);
  all.push(...paras);
}
const text = all.join("\n");
ok(text.includes("by her fortunate presage forestalled the mischief that impended"), "the line the base OCR lost (p. 369) is there");
ok(text.includes("Biarke") && !text.includes("Bjarke") && text.includes("Koller marvelled"), "Elton's corrections applied (Biarke, Koller)");
ok(text.includes("district of Wik") && text.includes("with mutual motion of goatish backs"), "Elton's corrections applied (Wik, p. 349)");
ok(text.includes("Quando tuam limas admissa cote bipennem"), "the Latin flyting kept as printed");
ok(all.filter((p) => /Amleth/.test(p)).length > 20, "Amleth's story is there");
ok(text.includes("After Hiartuar, Hother, whom I mentioned") && !/\bMother, whom\b/.test(text) && !/sons of Swelling\b/.test(text) && !/\bBut Around implacably/.test(text) && !/and covered with great store/.test(text), "the vote's dictionary changes undone (Hother, Swerting, Amund, dowered)");
ok(text.split(/\s+/).length > 135000, `about 140,000 words (got ${text.split(/\s+/).length})`);
const v = catalog.versions.find((x) => x.id === "elton")!;
ok(v.license === "Public Domain" && /Christian/.test(v.licenseNote ?? "") && /Odin and Thor appear as mortal sorcerers/.test(v.licenseNote ?? "") && /Balder as a demigod/.test(v.licenseNote ?? "") && /ours/.test(v.licenseNote ?? ""), "elton: public domain; Saxo as a Christian historian, the gods as men, our chapter titles said");

// planted mistakes: each must be caught
const bad: [string, string][] = [
  ["a note figure stuck to a word", "Yet Dudo,2 the historian of Normandy"],
  ["a margin page number", "the stock of the Danes [10] begins"],
  ["a lone figure stuck to a word", "great discretion1 in his tender years"],
  ["an OCR mark", "sovereignt}^, he furnished"],
  ["a space before a stop", "the name of king : the usage"],
  ["a stray mark", "as though sure o. victory"],
  ["glued words", "sacrificed dusky victims to thegodFrey."],
  ["a curly quote", "“Perish accursed he"],
  ["an unbalanced bracket", "Fro [Frey? the King of Sweden"],
  ["a quotation mark standing alone", "than many traitors. \""],
];
for (const [what, t] of bad) ok(throws(() => check("planted", t)), `planted ${what} is caught`);
ok(throws(() => checkRunningQuotes("planted", ['Then said Groa: "Who, prithee, commands your lines?', "Bess answered at once."])), "a speech left open and not reopened is caught");
ok(throws(() => checkRunningQuotes("planted", ['He said: "Come." And "again.'])), "a speech never closed is caught");
ok(!throws(() => checkRunningQuotes("planted", ['"Perish accursed he who hath dragged me back!', '"Whoso hath called me, let him pay."'])), "a speech of two paragraphs, reopened, passes");
// the margin's page numbers come off a line's ends, and nothing else does
const m1 = ["[lo]", "Now", "Dan", "and", "Angul,"];
ok(stripMargin(m1) === 1 && m1[0] === "Now", "a margin number at a line's start comes off");
const m2 = ["fought", "battles", "and", "he", "[12]"];
ok(stripMargin(m2) === 0 && m2.length === 4, "a margin number at a line's end comes off");
const m3 = ["Fro", "[Frey?],", "the", "King"];
ok(stripMargin(m3) === 0 && m3.length === 4, "a bracketed word is not a margin number");

console.log(failed ? `${failed} failed` : "saxo: all checks pass");
process.exit(failed ? 1 : 0);
