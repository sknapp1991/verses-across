/**
 * public/pop-refs.json: which Pop culture Bible items cite each verse, for the reader's Study Lab drawer, so it needn't
 * download the whole list (src/lib/pop-culture.ts). "<work>/<book>/<chapter>" → [verses, item id, title, section name].
 * A reference to a whole chapter (no verse) is left out. scripts/test-study-drawer.mts fails if the file is stale.
 *
 *   npx tsx scripts/build-pop-refs.mts      (also part of npm run build)
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { POP_PAGES, popSectionName } from "../src/lib/pop-pages";

export type PopRefs = Record<string, [string, string, string, string][]>;

export function popRefs(): PopRefs {
  const out: PopRefs = {};
  for (const p of POP_PAGES)
    for (const r of p.item.refs)
      if (r.verse) (out[`${r.work ?? "bible"}/${r.book}/${r.chapter}`] ??= []).push([r.verse, p.item.id, p.item.title, popSectionName(p.section)]);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const body = JSON.stringify(popRefs()) + "\n";
  writeFileSync(path.resolve(import.meta.dirname, "..", "public", "pop-refs.json"), body);
  console.log(`pop-refs.json: ${(body.length / 1024).toFixed(1)} KB`);
}
