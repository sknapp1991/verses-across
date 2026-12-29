/**
 * The Persian and Japanese originals (scripts/import-persian.ts, import-japanese.ts): counts, pinned openings and
 * line-ups beside the English.   npx tsx scripts/test-persian-japanese.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import { nicholsonNumbers } from "./import-persian";
import type { Verse } from "./lib/world";
import { catalog } from "../src/lib/catalog";
import { getLanguage } from "../src/lib/languages";
import { queryScript } from "../src/lib/search-scope";

let failed = 0;
const check = (name: string, ok: boolean) => { if (!ok) { failed++; console.log("FAIL", name); } };
const dir = (w: string, v: string, b: string) => `data/texts/${w}/${v}/${b}`;
const read = (w: string, v: string, b: string, c: number): Verse[] => JSON.parse(readFileSync(`${dir(w, v, b)}/${c}.json`, "utf8")).verses;
const all = (w: string, v: string, b: string) => readdirSync(dir(w, v, b)).map((f) => read(w, v, b, parseInt(f)));
const row = (w: string, v: string, b: string, c: number, n: string) => read(w, v, b, c).find((x) => x.v === n)?.t ?? "";

// Persian
const ghazals = all("divan-hafez", "qazvini-hafez", "divan-hafez");
check("Hafiz: 495 ghazals", ghazals.length === 495);
check("Hafiz: the first ghazal", row("divan-hafez", "qazvini-hafez", "divan-hafez", 1, "1").startsWith("الا"));
const rubai = read("khayyam-fa", "forughi-khayyam", "khayyam-fa", 1);
check("Khayyam: 178 quatrains of four lines", rubai.length === 178 && rubai.every((v) => v.t.split("\n").length === 4));
check("Bustan: preface and ten chapters", all("bustan-fa", "forughi-bustan", "bustan-fa").length === 11);
check("Masnavi: 18 divisions", all("masnavi", "nicholson-fa", "masnavi-1").length === 18);
check("Masnavi opens with the reed", row("masnavi", "nicholson-fa", "masnavi-1", 1, "1").startsWith("بشنو"));
check("Gulistan: eight chapters and the conclusion", all("gulistan", "forughi-gulistan", "gulistan").length === 9);

// A margin number left in a line would show as part of the poem: no numeral in any line of the originals.
for (const [w, v, b] of [["divan-hafez", "qazvini-hafez", "divan-hafez"], ["khayyam-fa", "forughi-khayyam", "khayyam-fa"], ["bustan-fa", "forughi-bustan", "bustan-fa"], ["masnavi", "nicholson-fa", "masnavi-1"], ["gulistan", "forughi-gulistan", "gulistan"]] as const) {
  const stray = all(w, v, b).flat().filter((x) => /[0-9۰-۹٠-٩]/.test(x.t));
  check(`${v}: no numeral inside a line (${stray.slice(0, 3).map((x) => x.t.slice(0, 30)).join(" | ")})`, stray.length === 0);
}
check("the once-joined couplets are two lines", all("masnavi", "nicholson-fa", "masnavi-1").flat().filter((x) => /^(دید قومی در نظر|حاجت او فهمشان|شیر را در قعر پیدا)/.test(x.t)).every((x) => x.t.split("\n").length === 2));
// Nicholson's numbers: only where the printed fives agree with the count
check("numbers between agreeing marks", JSON.stringify(nicholsonNumbers(6, [[5, 5]])) === JSON.stringify([1, 2, 3, 4, 5, undefined]));
check("none between marks that disagree", JSON.stringify(nicholsonNumbers(6, [[6, 5]])) === JSON.stringify([undefined, undefined, undefined, undefined, undefined, 5]));
const numbered = all("masnavi", "nicholson-fa", "masnavi-1").flat().filter((x) => x.n).map((x) => Number(x.n!.split("–")[0]));
check("Masnavi: no number past the last printed one", Math.max(...numbered) === 2960);
check("Masnavi 2740 carries its printed number", read("masnavi", "nicholson-fa", "masnavi-1", 10).some((x) => x.n === "2740" && x.t.startsWith("دید قومی")));
const gul = all("gulistan", "forughi-gulistan", "gulistan").flat().map((x) => x.t).join("\n");
check("Gulistan: the two typing slips are mended", !gul.includes("بدر گفت") && !gul.includes("برین دو بین"));

// Japanese
const version = (id: string) => catalog.versions.find((v) => v.id === id);
check("Kojiki is labelled Japanese", version("kojiki-kanbun")?.language === "ja");
check("the Nihon Shoki original is held back", !version("shoki-kanbun"));
check("ja is a listed language", getLanguage("ja").name.startsWith("Classical Japanese"));
check("a characters query searches the Kojiki original", queryScript("天地") === "Han" && /reader-text:lang\(ja\) \{/.test(readFileSync("src/app/globals.css", "utf8")));
check("Kojiki: 180 sections", all("kojiki", "kojiki-kanbun", "kojiki").length === 180);
for (const [c, start] of [[1, "天地初發之時"], [16, "故於是天照大御神見畏"], [44, "神倭伊波禮毘古命"], [119, "大雀命"], [180, "豐御食炊屋比賣命"]] as const)
  check(`Kojiki section ${c}`, read("kojiki", "kojiki-kanbun", "kojiki", c)[0].t.startsWith(start));
for (let c = 1; c <= 180; c++) {
  // A section cut in the wrong place shows as a length far out of proportion to Chamberlain's.
  const zh = read("kojiki", "kojiki-kanbun", "kojiki", c)[0].t.length;
  const en = read("kojiki", "chamberlain", "kojiki", c).reduce((n, v) => n + v.t.length, 0);
  check(`Kojiki section ${c} length`, zh / en > 0.1 && zh / en < 0.32);
}
console.log(failed ? `${failed} FAILED` : "Persian and Japanese originals: all passed");
process.exit(failed ? 1 : 0);
