/**
 * Letters as numbers (hub fee6cfd5): which words share a value. For each of the three original-language texts, every
 * distinct spelling (counted letters only, src/lib/letter-values.ts bareSpelling) grouped by its value, with how many
 * spellings share each value and the most frequent few, each with the first verse it appears in. Written to
 * public/letter-sums/<script>.json, fetched by the page only when someone counts a word.
 *   npx tsx scripts/build-letter-sums.mts
 * Reads public/texts (the texts as served): the Hebrew Bible (WLC, the 39 books), the Greek New Testament (Textus
 * Receptus) and the Quran (Tanzil, Uthmani).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { bareSpelling, tokensOf, valueOf, type Script } from "../src/lib/letter-values";
import { LETTER_TEXTS } from "../src/lib/letter-texts";

export type SumsFile = { script: Script; source: string; spellings: number; values: Record<string, [number, ...[string, number, string][]]> };
const TOP = 6;

for (const t of LETTER_TEXTS) {
  const seen = new Map<string, { n: number; ref: string }>();
  for (const b of t.books) {
    const file = JSON.parse(readFileSync(`public/texts/${t.work}/${t.version}/${b.id}.json`, "utf8")) as { chapters: Record<string, { verses: { v: string; t: string }[] }> };
    for (const [c, ch] of Object.entries(file.chapters).sort((a, z) => Number(a[0]) - Number(z[0])))
      for (const v of ch.verses)
        for (const tok of tokensOf(v.t, t.script)) {
          const w = bareSpelling(tok, t.script);
          if (!w) continue;
          const s = seen.get(w);
          if (s) s.n++;
          else seen.set(w, { n: 1, ref: `${b.id}.${c}.${v.v}` });
        }
  }
  const by = new Map<number, [string, number, string][]>();
  for (const [w, s] of seen) {
    const val = valueOf(w, t.script);
    const list = by.get(val) ?? [];
    list.push([w, s.n, s.ref]);
    by.set(val, list);
  }
  const values: SumsFile["values"] = {};
  for (const [val, list] of [...by].sort((a, z) => a[0] - z[0])) {
    list.sort((a, z) => z[1] - a[1] || (a[0] < z[0] ? -1 : 1));
    values[val] = [list.length, ...list.slice(0, TOP)];
  }
  const out: SumsFile = { script: t.script, source: t.name, spellings: seen.size, values };
  writeFileSync(`public/letter-sums/${t.script}.json`, JSON.stringify(out));
  console.log(`${t.script}: ${seen.size} spellings, ${by.size} values`);
}
