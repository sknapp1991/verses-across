/**
 * Verses that eBible's VPL export has cut short before, checked in data/texts: each must still end as it does in the
 * publisher's USFM. Every version in VPL_CUTS_VERSES needs entries here. Also: source debris the importer removes
 * (LEAKS) must not be back.
 *
 *   npx tsx scripts/test-verse-cuts.mts
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { VPL_CUTS_VERSES } from "./ebible-cuts";

const TEXTS = path.resolve(import.meta.dirname, "..", "data", "texts", "bible");

// version -> [book, chapter, verse, how the whole verse ends]
const ENDINGS: Record<string, [string, number, number, string][]> = {
  "yor-ycb": [
    ["rev", 4, 8, "ó sì ń bẹ, tí ó sì ń bọ̀ wá!”"],
    ["psa", 41, 13, "láé àti láéláé. Àmín àti Àmín."],
    ["jol", 3, 21, "Nítorí Olúwa ń gbé Sioni.”"],
  ],
  "hau-hcb": [
    ["rev", 4, 8, "wanda kuma yake nan gaba.”"],
    ["psa", 41, 13, "abada abadin. Amin kuma Amin."],
    ["jol", 3, 21, "yana zama a Sihiyona!"],
  ],
  "swh-onen": [
    ["deu", 27, 15, "watu wote watasema, “Amen!”"],
    ["deu", 27, 26, "watu wote watasema, “Amen!”"],
  ],
  "urd-oucv": [
    ["gen", 35, 22, "یعقوب کے بَارہ بیٹے تھے:"],
    ["gen", 22, 23, "بھایٔی ناحوؔر سے پیدا ہویٔے۔"],
  ],
  // Not from a VPL: the publisher's own text. The first three are worded differently in eBible.org's older engbsb,
  // so a switch back to it fails here.
  bsb: [
    ["gen", 2, 14, "The name of the third river is the Tigris; it runs along the east side of Assyria. And the fourth river is the Euphrates."],
    ["exo", 2, 1, "married a Levite woman,"],
    ["1ch", 11, 24, "won a name along with the three mighty men."],
    ["rev", 22, 21, "be with all the saints. Amen."],
  ],
  // Not in VPL_CUTS_VERSES: eBible has since mended its VPL, but a stale cached zip in data/raw would bring these back.
  vandyck: [
    ["neh", 7, 73, "فِي مُدُنِهِمِ،"],
    ["psa", 119, 154, "حَسَبَ كَلِمَتِكَ أَحْيِنِي."],
  ],
};

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name} ${detail}`);
  }
}

for (const id of VPL_CUTS_VERSES) check(`${id} has known verses`, (ENDINGS[id]?.length ?? 0) > 0);
for (const [id, list] of Object.entries(ENDINGS))
  for (const [book, ch, verse, end] of list) {
    const chapter = JSON.parse(await readFile(path.join(TEXTS, id, book, `${ch}.json`), "utf8")) as { verses: { v: string; t: string }[] };
    const t = chapter.verses.find((x) => x.v === String(verse))?.t ?? "";
    check(`${id} ${book} ${ch}:${verse} is whole`, t.endsWith(end), `(ends "${t.slice(-40)}")`);
  }

// version -> what no verse of it may contain
const LEAKS: Record<string, RegExp> = {
  "urd-oucv": /[\u200e\u200f]/,
  "swh-onen": /\/\//,
  "tgl-ulb": /(Ikalawang|Ikatlong|Ika-apat na|Ikalimang) (aklat|libro)/i,
};
for (const [id, re] of Object.entries(LEAKS)) {
  const bad: string[] = [];
  for (const book of await readdir(path.join(TEXTS, id), { withFileTypes: true })) {
    if (!book.isDirectory()) continue;
    for (const file of await readdir(path.join(TEXTS, id, book.name))) {
      const chapter = JSON.parse(await readFile(path.join(TEXTS, id, book.name, file), "utf8")) as { verses: { v: string; t: string }[] };
      for (const x of chapter.verses) if (re.test(x.t)) bad.push(`${book.name} ${file.replace(".json", "")}:${x.v}`);
    }
  }
  check(`${id} has no source debris`, bad.length === 0, bad.slice(0, 5).join(", "));
}

// The BSB leaves these 16 verses out; with the total, this also catches a verse lost anywhere else.
const BSB_GAPS = (
  "mat 17:21,mat 18:11,mat 23:14,mrk 7:16,mrk 9:44,mrk 9:46,mrk 11:26,mrk 15:28," +
  "luk 17:36,luk 23:17,jhn 5:4,act 8:37,act 15:34,act 24:7,act 28:29,rom 16:24"
).split(",");
const bsb = new Set<string>();
let bsbTotal = 0;
for (const book of await readdir(path.join(TEXTS, "bsb"), { withFileTypes: true })) {
  if (!book.isDirectory()) continue;
  for (const file of await readdir(path.join(TEXTS, "bsb", book.name))) {
    const chapter = JSON.parse(await readFile(path.join(TEXTS, "bsb", book.name, file), "utf8")) as { verses: { v: string; t: string }[] };
    for (const x of chapter.verses) {
      bsb.add(`${book.name} ${file.replace(".json", "")}:${x.v}`);
      bsbTotal++;
    }
  }
}
for (const ref of BSB_GAPS) check(`bsb ${ref} is a gap`, !bsb.has(ref));
check("bsb has 31,086 verses", bsbTotal === 31086 && bsb.size === 31086, `(${bsbTotal})`);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
