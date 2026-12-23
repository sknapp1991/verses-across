/**
 * Knowledge base: fact sheets for writing the place summaries (docs/knowledge-base-plan.md section 4.4 step 4).
 * Run after seed.mts and wikidata.mts: npx tsx scripts/kb/facts.mts → data/kb/drafts/facts-<1..4>.json
 *
 * Each sheet holds only that place's facts: OpenBible's modern identification and confidence, its other candidates,
 * how many verses name it and in which books, a spread of sample references, and Wikidata's short English
 * description and coordinates. The writer checks the verses in our own KJV files and writes fresh prose; nothing from
 * Wikipedia is in these sheets.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { findBook } from "../../src/lib/catalog";
import { osisBook, osisRef } from "./osis";

type Place = { slug: string; name: string; aka: string[]; qid: string | null; type: string; modern: string | null; confidence: number; candidates: string[]; osis: string[] };
type Wd = { description: string | null; coords: [number, number] | null };

const seed = JSON.parse(readFileSync("data/kb/entities.json", "utf8")) as { places: Place[] };
const wd = JSON.parse(readFileSync("data/kb/wikidata.json", "utf8")) as Record<string, Wd>;
const CONF = ["uncertain (scholars disagree)", "likely", "widely agreed"];

const sheets = seed.places.map((p) => {
  const books = [...new Set(p.osis.map((o) => osisBook(o)).filter(Boolean))];
  // a spread of references: the first verse in each book, then more until 14
  const firsts = books.map((b) => p.osis.find((o) => osisBook(o) === b)!);
  const more = p.osis.filter((o) => !firsts.includes(o));
  const sample = [...firsts, ...more.filter((_, i) => i % Math.max(1, Math.floor(more.length / 6)) === 0)].slice(0, 14);
  return {
    slug: p.slug,
    name: p.name,
    other_names: p.aka,
    kind: p.type,
    modern_identification: p.modern,
    identification_confidence: CONF[p.confidence] ?? "uncertain",
    candidate_sites: p.candidates,
    verses_naming_it: p.osis.length,
    books: books.map((b) => findBook("bible", b)?.name ?? b),
    sample_refs: sample.map(osisRef),
    wikidata_description: wd[p.slug]?.description ?? null,
    coordinates: wd[p.slug]?.coords ?? null,
  };
});

mkdirSync("data/kb/drafts", { recursive: true });
for (let i = 0; i < 4; i++) writeFileSync(`data/kb/drafts/facts-${i + 1}.json`, JSON.stringify(sheets.slice(i * 25, i * 25 + 25), null, 1) + "\n");
console.log(`data/kb/drafts/facts-1..4.json: ${sheets.length} places`);
