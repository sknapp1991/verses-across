/**
 * The originals and older translations added Dec 28 2026: the Finnish Kalevala cut to Kirby's stanzas, Wilhelm's
 * German I Ging from its proofread file, Kazimirski's French Quran.
 *   npx tsx scripts/test-originals.mts
 */
import { readFileSync } from "node:fs";
import { cuts, mend } from "./import-kalevala-fi";
import { parseWilhelm } from "./import-iching-de";
import { clean, fixed, typeset } from "./import-kazimirski";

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

// Kazimirski: every Hafs ayah once, and none of the slips the proofread took out can come back
ok(clean("dois··je, il(s) ; car (e)t, Élif. Lam. Min.") === "dois-je, ils ; car et, Élif. Lam. Mim.", "scanning marks cleaned");
ok(clean("(les reprouvés) n’y entreront pas") === "(les reprouvés) n’y entreront pas", "a real bracket stays");
ok(typeset("O mon peuple !disait-il (homme ), le maitre. .") === "O mon peuple ! disait-il (homme), le maître.", "spacing and circumflexes");
let threw = false;
try {
  fixed(2, ["nothing to fix"]);
} catch {
  threw = true;
}
ok(threw, "a correction that no longer applies stops the import");

/** One pattern for each kind of slip found: in the transcription, or in an earlier pass of ours. */
const SLIPS: [string, RegExp][] = [
  ["Pieu for Dieu", /\bPieu\b/],
  ["Tai for J’ai", /\bTai\b/],
  ["du bleu for du bien", /du bleu\b/],
  ["venté for vérité", /\bventé\b/],
  ["! read as À", /(peuple|serviteurs|croyants|hommes) À /],
  ["e( for et", /\be\(/],
  ["words run together after a mark", /[!?;:,]\p{L}/u],
  ["a space inside a bracket", / \)|\( /],
  ["a doubled stop", /\.\s+\.(?!\.)|,,|:,/],
  ["a word left split", /\p{L}- \p{L}/u],
  ["sura 27", /te jeta|ta famille de Loth|êtres résigné/],
  ["sura 39", /lésas|Celui mie|voulait qu’accorder/],
  ["a for à", /\b(Gloire|Louange) a |\bjour ou (il|nous|je|ils|tu|vous)\b|autres a le faire/],
  ["à for a", /\b(Dieu|il) à (mis|défendu|disposé|voulu|permis|interdit)\b|vous à recommandé/],
  ["a letter or two wrong", /Nous ayons établi|ai supplice|ta son sein|autres fers|la trait des|ans femelle|sur nom compte|la ciel|la grain\b|ils cieux|ils cœurs|ainsi une nous|la tenue de Mahomet|que nous n’imiterez|ôtes tes souliers/],
  ["O without a circumflex, as printed", /Ô(?=[\s,!])/],
  ["a plain hyphen opening a reply", /^- /],
  ["IL in capitals", /\bIL\b/],
  ["a cut-off end", /annonce$| -$|prédictions l\b/],
  ["garbles", /Quelle, fut|qu’Une|là réponse|lis disent|sa ressemblent|parmi tes anciens|ils nous a préservés|qui n’a tué personnel/],
];
let cells = 0;
const found = new Map<string, string[]>(SLIPS.map(([name]) => [name, []]));
for (let s = 1; s <= 114; s++) {
  const fr = chapter(`quran/kazimirski/quran/${s}`);
  const ayat = chapter(`quran/pickthall/quran/${s}`).verses;
  const covered = (vs: Chapter["verses"]) => JSON.stringify(vs.flatMap((v) => Array.from({ length: Number(v.to ?? v.v) - Number(v.v) + 1 }, (_, i) => Number(v.v) + i)));
  ok(covered(fr.verses) === covered(ayat), `sura ${s}: every ayah once`);
  ok(fr.verses.every((v) => v.t && !/[<>{}|_`·\[\]]/.test(v.t)), `sura ${s}: no markup left`);
  for (const v of fr.verses) for (const [name, re] of SLIPS) if (re.test(v.t)) found.get(name)!.push(`${s}:${v.v}`);
  cells += fr.verses.length;
}
for (const [name, at] of found) ok(at.length === 0, `no slip "${name}" (${at.slice(0, 8).join(" ")})`);
ok(cells > 6000, "about six thousand cells");
for (const [s, title] of [[26, "Les Poètes"], [56, "L’Événement"], [73, "L’Enveloppé"], [106, "Les Koreïchites"]] as const) {
  ok(chapter(`quran/kazimirski/quran/${s}`).title === title, `sura ${s}: the title as the print heads it`);
}
ok(chapter("quran/kazimirski/quran/1").verses.length === 7, "al-Fatiha has seven verses, the Bismillah first");

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
