/**
 * The Irish myths (scripts/import-irish-myths.ts): the shipped chapter files still pass the importer's hard checks,
 * and the checks can fail (planted mistakes). Run: npx tsx scripts/test-irish-myths.mts
 *  - Meyer's Voyage of Bran: sections 1-66 in order over the catalog's chapters, quatrains kept as lines, his single
 *    quotation marks balanced along the poem (a speech reopens each quatrain)
 *  - Stokes' Second Battle of Moytura: paragraphs 1-167 in order, « » balanced except where the print leaves them so
 *  - both: no note figures, OCR marks or stray spacing; the version's licence note says the texts were written down
 *    by Christian scribes and are public domain
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { catalog, booksOfWork } from "../src/lib/catalog";
import { check, checkRunningQuotes, ODD_GUILLEMETS } from "./import-irish-myths";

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

type Sec = { n: number; t: string };
function sections(work: string, version: string, book: string, expectChapters: number) {
  const out: Sec[] = [];
  for (let c = 1; c <= expectChapters; c++) {
    const j = JSON.parse(readFileSync(path.join(ROOT, "data", "texts", work, version, book, `${c}.json`), "utf8"));
    ok(!!j.title, `${work} ${c}: has a title`);
    for (const v of j.verses) out.push({ n: +v.v, t: v.t });
  }
  return out;
}

for (const [work, version, book, n, odd] of [
  ["voyage-of-bran", "meyer-bran", "voyage-of-bran", 66, false],
  ["cath-maige-tuired", "stokes-moytura", "cath-maige-tuired", 167, true],
] as const) {
  const item = booksOfWork(work).find((b) => b.id === book);
  ok(!!item, `${work}: on a shelf`);
  const secs = sections(work, version, book, item?.chapters ?? 0);
  ok(secs.length === n && secs.every((s, i) => s.n === i + 1), `${work}: sections 1-${n} in order (got ${secs.length})`);
  for (const s of secs) ok(!throws(() => check(`${work} ${s.n}`, s.t, odd, odd && ODD_GUILLEMETS.includes(s.n))), `${work} § ${s.n} passes the checks`);
  const v = catalog.versions.find((x) => x.id === version)!;
  ok(v.license === "Public Domain" && /Christian/.test(v.licenseNote ?? ""), `${version}: public domain, the Christian-era manuscripts said`);
  if (work === "voyage-of-bran") {
    ok(!throws(() => checkRunningQuotes(work, secs)), "Bran: quotation marks balanced along the poem");
    ok(secs[2].t.split("\n").length === 4, "Bran § 3 is a quatrain of four lines");
    ok(secs.find((s) => s.n === 65)!.t.includes("\n'For Collbran's son"), "Bran § 65 ends with Bran's quatrain");
  } else {
    ok(secs.find((s) => s.n === 78)!.t.includes("Nephin"), "Stokes' corrigenda applied (Nephin for Nemthenn)");
    ok(secs.find((s) => s.n === 7)!.t.startsWith("Four wizards"), "Moytura § 7 found again (the OCR lost its number)");
  }
}

// planted mistakes: each must be caught
const bad: [string, string, boolean][] = [
  ["a note figure", "the Fir Bolg were routed 3 and slain", false],
  ["a figure stuck to a word", "Four feet uphold it.6", false],
  ["an OCR mark", "the son of Elathan ^ came", false],
  ["unbalanced guillemets", "«Not hard to say, quoth he.", true],
  ["a space before a stop", "Bran went about alone , when", false],
  ["a stray mark", "it was the. same", false],
  ["a curly quote", "‘A branch of the apple-tree", false],
];
for (const [what, t, g] of bad) ok(throws(() => check("planted", t, g)), `planted ${what} is caught`);
ok(throws(() => check("planted", "«Balanced», saith he.", true, true)), "an allow-listed section that is balanced is caught");
ok(throws(() => checkRunningQuotes("planted", [{ n: 1, t: "'A speech never closed" }])), "a speech never closed is caught");
ok(throws(() => checkRunningQuotes("planted", [{ n: 1, t: "He said: 'Come.' And 'again." }])), "an unclosed mark mid-paragraph is caught");

console.log(failed ? `${failed} failed` : "irish myths: all checks pass");
process.exit(failed ? 1 : 0);
