/**
 * Self-check of the Ethiopic Clement (Qalēmentos, scripts/import-qalementos.ts): Grébaut's French (grebaut-qal) against
 * the AI translation (ai-qal).
 *
 *   npx tsx scripts/check-qalementos.ts
 *
 * 1. Same books, chapters and verse numbers in both; the expected totals (24 + 9 + 10 chapters, 552 verses).
 * 2. No empty verse; "[?]" and "[…]" in the same verse at the same count in both; "[...]" never used (use "[…]").
 * 3. No OCR leftovers: footnote calls "(1)", folio references "(F. 12 r° a)", stray marks ^ ■ • | { }, Ethiopic letters.
 * 4. Grébaut's parentheses: the same number of "(" in the French and the English verse (his supplied words stay
 *    parentheses in the English); differences are listed to look at, not errors.
 * 5. Verses whose English is very long or very short for their French, listed to look at.
 * Exits 1 if 1, 2 or 3 fail.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const BASE = path.join(ROOT, "data", "texts", "qalementos");
const EXPECT: Record<string, number> = { "qal-1": 24, "qal-2": 9, "qal-3": 10 };
const VERSES = 552;
type Ch = { chapter: number; title?: string; verses: { v: string; t: string }[] };

async function load(version: string, book: string): Promise<Ch[]> {
  const dir = path.join(BASE, version, book);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort((a, b) => parseInt(a) - parseInt(b));
  return Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(dir, f), "utf8")) as Ch));
}

const count = (s: string, x: string) => s.split(x).length - 1;

async function main() {
  const errors: string[] = [];
  const parens: string[] = [];
  const ratios: { ref: string; r: number }[] = [];
  let total = 0;
  for (const [book, chapters] of Object.entries(EXPECT)) {
    const fr = await load("grebaut-qal", book);
    const en = await load("ai-qal", book);
    if (fr.length !== chapters || en.length !== chapters) errors.push(`${book}: ${fr.length} French / ${en.length} English chapters, expected ${chapters}`);
    for (const [i, f] of fr.entries()) {
      const e = en[i];
      if (!e || e.chapter !== f.chapter) {
        errors.push(`${book} ${f.chapter}: no English chapter`);
        continue;
      }
      if (!f.title || !e.title) errors.push(`${book} ${f.chapter}: chapter title missing`);
      if (f.verses.map((v) => v.v).join() !== e.verses.map((v) => v.v).join()) errors.push(`${book} ${f.chapter}: verse numbers differ`);
      total += e.verses.length;
      for (const [j, v] of e.verses.entries()) {
        const ref = `${book} ${f.chapter}:${v.v}`;
        const ft = f.verses[j]?.t ?? "";
        if (!v.t.trim() || !ft.trim()) errors.push(`${ref}: empty verse`);
        for (const m of ["[?]", "[…]"]) if (count(v.t, m) !== count(ft, m)) errors.push(`${ref}: ${m} ${count(ft, m)}× in French, ${count(v.t, m)}× in English`);
        for (const [lang, t] of [["French", ft], ["English", v.t]] as const) {
          if (/\[\.\.\.\]/.test(t)) errors.push(`${ref}: "[...]" in the ${lang} (use "[…]")`);
          if (/\(\d{1,2}\)/.test(t)) errors.push(`${ref}: footnote call in the ${lang}`);
          if (/\(F\.\s*\d+/.test(t)) errors.push(`${ref}: folio reference in the ${lang}`);
          if (/[\^■•|{}]/.test(t)) errors.push(`${ref}: stray OCR mark in the ${lang}`);
          if (/[ሀ-᎟]/.test(t)) errors.push(`${ref}: Ethiopic letters in the ${lang}`);
        }
        if (count(v.t, "(") !== count(ft, "(")) parens.push(`${ref}: ${count(ft, "(")} "(" in French, ${count(v.t, "(")} in English`);
        if (ft.length >= 40) ratios.push({ ref, r: v.t.length / ft.length });
      }
    }
  }
  if (total !== VERSES) errors.push(`${total} verses, expected ${VERSES}`);
  const sorted = [...ratios].sort((a, b) => a.r - b.r);
  const median = sorted[Math.floor(sorted.length / 2)]?.r ?? 0;
  const outliers = ratios.filter((x) => x.r < median * 0.7 || x.r > median * 1.4);
  console.log(`Qalēmentos: ${total} verses in ${Object.values(EXPECT).reduce((s, n) => s + n, 0)} chapters; English/French length median ${median.toFixed(2)}`);
  console.log(`Length outliers (look at): ${outliers.length}`);
  for (const o of outliers) console.log(`  ${o.ref} (${o.r.toFixed(2)})`);
  console.log(`Parenthesis counts that differ (look at): ${parens.length}`);
  for (const p of parens) console.log(`  ${p}`);
  console.log(errors.length ? `ERRORS: ${errors.length}\n  ${errors.join("\n  ")}` : "OK: verse numbers match, markers match, no OCR leftovers");
  if (errors.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
