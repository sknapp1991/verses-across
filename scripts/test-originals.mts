/**
 * The originals and older translations added Dec 28 2026: the Finnish Kalevala cut to Kirby's stanzas, Wilhelm's
 * German I Ging from its proofread file.
 *   npx tsx scripts/test-originals.mts
 */
import { readFileSync } from "node:fs";
import { cuts, mend } from "./import-kalevala-fi";
import { parseWilhelm } from "./import-iching-de";

let passed = 0;
let failed = 0;
const ok = (cond: boolean, what: string) => {
  if (cond) passed++;
  else {
    failed++;
    console.log("FAIL " + what);
  }
};
type Chapter = { title?: string; verses: { v: string; t: string; to?: string; n?: string }[] };
const chapter = (p: string) => JSON.parse(readFileSync(`data/texts/${p}.json`, "utf8")) as Chapter;

// Kalevala: a cut moves to the nearest sentence end
{
  const lines = ["a,", "b.", "c,", "d,", "e."];
  ok(JSON.stringify(cuts(lines, [3, 5], [3, 2])) === JSON.stringify([2, 5]), "a cut moves back to the full stop");
}
for (let n = 1; n <= 50; n++) {
  const fi = chapter(`kalevala/lonnrot/kalevala/${n}`);
  const en = chapter(`kalevala/kirby/kalevala/${n}`);
  ok(fi.verses.length === en.verses.length, `runo ${n}: a verse for each of Kirby's stanzas`);
  let next = 1;
  for (const v of fi.verses) {
    const [a, b] = (v.n ?? "").split("–").map(Number);
    ok(a === next && (b ?? a) >= a && v.t.length > 0, `runo ${n}: lines follow on at ${v.n}`);
    next = (b ?? a) + 1;
  }
}

// Kalevala lines are trochaic tetrameter: a line of five syllables or fewer, or eleven or more, is a wrong break
{
  const syllables = (l: string) => (l.toLowerCase().match(/aa|ee|ii|oo|uu|yy|ää|öö|ai|ei|oi|ui|yi|äi|öi|au|eu|ou|iu|ey|äy|öy|ie|uo|yö|[aeiouyäö]/g) ?? []).length;
  for (let n = 1; n <= 50; n++) {
    const bad = chapter(`kalevala/lonnrot/kalevala/${n}`).verses.flatMap((v) => v.t.split("\n")).filter((l) => syllables(l) < 6 || syllables(l) > 10);
    ok(bad.length === 0, `runo ${n}: no broken or joined lines (${bad.join(" | ")})`);
  }
  ok(chapter("kalevala/lonnrot/kalevala/26").verses.some((v) => v.t.includes("haavan halkona kuleksi,\ntunge pääsi turpehesen,")), "runo 26: the joined lines are two");
  ok(JSON.stringify(mend(26, ["Sanan virkkoi,", "noin nimesi:", "haavan halkona kuleksi, tunge pääsi turpehesen,"])) === JSON.stringify(["Sanan virkkoi, noin nimesi:", "haavan halkona kuleksi,", "tunge pääsi turpehesen,"]), "runo 26 mended");
}

// I Ging: the file and the chapters agree, and line up with Legge's
for (const h of parseWilhelm(readFileSync("scripts/data/wilhelm-iching.txt", "utf8"))) {
  const de = chapter(`i-ching/wilhelm-ic/i-ching/${h.n}`);
  ok(JSON.stringify(de.verses) === JSON.stringify(h.verses), `hexagram ${h.n}: as in the proofread file`);
  ok(de.verses.length === chapter(`i-ching/legge-ic/i-ching/${h.n}`).verses.length, `hexagram ${h.n}: as many verses as Legge`);
}
ok(chapter("i-ching/wilhelm-ic/i-ching/19").verses[0].t.includes("gibt’s"), "the apostrophe as printed");
ok(chapter("i-ching/wilhelm-ic/i-ching/1").verses[1].t.startsWith("Anfangs eine Neun bedeutet:"), "verse 2 is line one");

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
