/**
 * Tomer Devorah ("The Palm Tree of Deborah"), Moses Cordovero (d. 1570; first printed 1588), in Rabbi Francis Nataf's English
 * translation (Sefaria, 2019), which Sefaria's versions API marks CC0 (versionTitle "Tomer Devorah, translated by R.
 * Francis Nataf, Sefaria 2019", license "CC0"). Only that English is taken: Sefaria's Hebrew here (Torat Emet) is
 * CC-BY-NC.
 *
 *   npx tsx scripts/import-tomer-devorah.ts
 *
 * Chapter = Cordovero's chapter (its title, in bold at the start of the first paragraph, becomes the chapter's title);
 * verse = Sefaria's paragraph number. Nataf's square brackets (words he adds) are kept; italics are dropped;
 * direction marks taken off and curly apostrophes made straight.
 */
import { cached, decodeEntities, resetVersion, writeChapter, type Verse } from "./lib/world";

const WORK = "tomer-devorah";
const VERSION = "nataf-td";
const TITLE = "Tomer Devorah, translated by R. Francis Nataf, Sefaria 2019";
const CHAPTERS = 10;

const api = (c: number) => `https://www.sefaria.org/api/v3/texts/Tomer_Devorah.${c}?version=${encodeURIComponent(`english|${TITLE}`)}`;

type V3 = { versions: { versionTitle: string; license: string; language?: string; text: string[] }[] };

function clean(t: string) {
  return decodeEntities(t.replace(/<\/?(i|b|em|strong)>/g, ""))
    .replace(/[\u200e\u200f]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/ +([,;:.!?])(?=\s|$)/g, "$1")
    .trim();
}

function check(where: string, t: string) {
  const bad = /.{0,30}(?:[\u0000-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]|<|>|&[a-z]+;|&#\d+;).{0,30}/.exec(t);
  if (bad) throw new Error(`${where}: markup or a stray character: ${JSON.stringify(bad[0])}`);
  const sp = /.{0,30}(?: {2}|^\s|\s$| [,;:!?]).{0,30}/.exec(t);
  if (sp) throw new Error(`${where}: spacing: ${JSON.stringify(sp[0])}`);
  for (const [a, b] of [["[", "]"], ["(", ")"]]) if (t.split(a).length !== t.split(b).length) throw new Error(`${where}: unbalanced ${a}${b}: ${t.slice(0, 80)}`);
}

async function main() {
  await resetVersion(WORK, VERSION);
  let words = 0;
  let verses = 0;
  for (let c = 1; c <= CHAPTERS; c++) {
    const d = JSON.parse(await cached("tomer-devorah", `ch${c}.json`, api(c))) as V3;
    const v = d.versions[0];
    if (!v || v.versionTitle !== TITLE) throw new Error(`chapter ${c}: got version "${v?.versionTitle}"`);
    if (v.license !== "CC0") throw new Error(`chapter ${c}: licence is "${v.license}", not CC0`);
    const paras = v.text.map((t) => (typeof t === "string" ? t : ""));
    const head = /^\s*<b>\s*Chapter (\d+) - ([\s\S]*?):?\s*<\/b>\s*/.exec(paras[0]);
    if (!head || +head[1] !== c) throw new Error(`chapter ${c}: no title at the start: ${paras[0].slice(0, 80)}`);
    const title = clean(head[2]).replace(/:$/, "");
    paras[0] = paras[0].slice(head[0].length);
    const vs: Verse[] = paras.map((t, i) => ({ v: String(i + 1), t: clean(t) })).filter((x) => x.t);
    if (vs.length !== paras.length) throw new Error(`chapter ${c}: ${paras.length - vs.length} empty paragraphs`);
    for (const x of vs) check(`${c}:${x.v}`, x.t);
    await writeChapter(WORK, VERSION, "tomer-devorah", c, vs, undefined, title);
    verses += vs.length;
    words += vs.reduce((n, x) => n + x.t.split(/\s+/).length, 0);
  }
  console.log(`tomer-devorah ${CHAPTERS} chapters ${verses} verses ${words} words`);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
