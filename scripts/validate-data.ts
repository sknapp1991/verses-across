/**
 * Validate data/catalog.json and every imported chapter file.
 *   npx tsx scripts/validate-data.ts
 * Fails (exit 1) on schema errors, missing/extra chapters or empty verses.
 * Reports (does not fail on) verse-count differences between versions of the same work.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { catalogSchema, chapterSchema } from "../src/lib/schema";
import { catalog as fullCatalog } from "../src/lib/catalog";

const ROOT = path.resolve(__dirname, "..");

async function main() {
  const errors: string[] = [];
  // The expanded catalog (scripture + the Literature / Fiction shelves from data/literature-catalog.json).
  const catalog = catalogSchema.parse(fullCatalog);

  // Catalog integrity
  const ids = new Set<string>();
  for (const v of catalog.versions) {
    if (ids.has(v.id)) errors.push(`duplicate version id ${v.id}`);
    ids.add(v.id);
    if (!catalog.works.some((w) => w.id === v.work)) errors.push(`version ${v.id}: unknown work ${v.work}`);
    if (v.licensed) errors.push(`version ${v.id}: licensed versions are not allowed yet`);
    // Shown as published (docs/shown-as-published.md): the flag names the licence kind, and every no-changes licence
    // carries the flag (the importer then refuses any cleanup for it, and it is never offered for download).
    const nd = /\bBY-NC-ND\b|\bBY-ND\b|NoDerivatives|No Derivatives/i.test(v.license);
    const ncOnly = /\bBY-NC(?!-ND)\b/i.test(v.license);
    const kind = /\bBY-NC-ND\b/i.test(v.license) ? "nc-nd" : nd ? "nd" : ncOnly ? "nc" : null;
    if (nd && !v.asPublished) errors.push(`version ${v.id}: a no-changes licence (${v.license}) needs "asPublished"`);
    if (v.asPublished && v.asPublished !== kind)
      errors.push(`version ${v.id}: asPublished "${v.asPublished}" doesn't match its licence "${v.license}" (expected ${kind ?? "no flag"})`);
    if (v.asPublished && v.kind !== "native") errors.push(`version ${v.id}: asPublished is for publishers' texts`);
    if (v.asPublished && !/^https:\/\//.test(v.sourceUrl)) errors.push(`version ${v.id}: asPublished needs a source link`);
  }
  // Our AI gap fillers are shown in another version's column: never in a text shown as published.
  for (const v of catalog.versions)
    if (v.fillsGap && catalog.versions.find((x) => x.id === v.fillsGap!.of)?.asPublished)
      errors.push(`version ${v.id}: fills gaps in ${v.fillsGap.of}, which is shown as published`);

  // "Authenticity disputed" (src/lib/authenticity.ts): the label and its note come together, the note is one or two
  // plain sentences (the schema caps it at 300 characters), and a version isn't labelled again when its work already is.
  const disputedWorks = new Set<string>();
  for (const w of catalog.works) {
    if (!!w.authenticity !== !!w.authenticityNote) errors.push(`work ${w.id}: authenticity and authenticityNote go together`);
    // (a label limited to some books, authenticityBooks, leaves room for a version's own label on the other books)
    if (w.authenticity && !w.authenticityBooks?.length) disputedWorks.add(w.id);
    if (w.authenticityBooks && !w.authenticity) errors.push(`work ${w.id}: authenticityBooks without authenticity`);
    for (const b of w.authenticityBooks ?? [])
      if (!catalog.religions.some((r) => r.collections.some((c) => c.items.some((it) => it.work === w.id && it.id === b))))
        errors.push(`work ${w.id}: authenticityBooks names ${b}, not one of its books`);
  }
  for (const v of catalog.versions) {
    if (!!v.authenticity !== !!v.authenticityNote) errors.push(`version ${v.id}: authenticity and authenticityNote go together`);
    if (v.authenticity && disputedWorks.has(v.work)) errors.push(`version ${v.id}: its work ${v.work} is already labelled authenticity disputed`);
  }
  for (const n of [...catalog.works, ...catalog.versions].map((x) => x.authenticityNote).filter((x): x is string => !!x))
    if (/[\u2013\u2014]|!/.test(n) || !/[.)]$/.test(n)) errors.push(`authenticityNote "${n.slice(0, 40)}…": plain sentences, no dashes or exclamation marks`);

  const books = new Map<string, Map<string, number>>(); // work -> book -> chapters
  // Books only some versions have (Apocrypha / Deuterocanon): a version may lack them, or some chapters.
  const optional = new Set<string>();
  const shelvesOf = new Map<string, Set<string>>(); // work/book -> the collections listing it
  for (const r of catalog.religions)
    for (const c of r.collections)
      for (const it of c.items) {
        if (it.status === "coming-soon") continue;
        if (!it.work || !it.chapters) {
          errors.push(`item ${r.id}/${c.id}/${it.id}: available items need work + chapters`);
          continue;
        }
        const m = books.get(it.work) ?? new Map();
        // A book may be on several shelves with the same chapters (a Literature book on Gothic and Horror; 1 Enoch under
        // the Apocrypha and the Ethiopian Orthodox canon); twice in one collection, or with another chapter count, is an error.
        const key = `${it.work}/${it.id}`;
        const cols = shelvesOf.get(key) ?? new Set<string>();
        if (m.has(it.id) && (m.get(it.id) !== it.chapters || cols.has(`${r.id}/${c.id}`))) errors.push(`duplicate book id ${key}`);
        cols.add(`${r.id}/${c.id}`);
        shelvesOf.set(key, cols);
        m.set(it.id, it.chapters);
        if (c.id === "apocrypha") optional.add(`${it.work}/${it.id}`);
        books.set(it.work, m);
      }

  // verse counts: work -> "book.ch" -> version -> count
  const counts = new Map<string, Map<string, Map<string, number>>>();

  for (const v of catalog.versions) {
    const dir = path.join(ROOT, "data", "texts", v.work, v.id);
    const expected = books.get(v.work) ?? new Map();
    let chapters = 0;
    let verses = 0;
    for (const [book, n] of expected) {
      let files: string[] = [];
      try {
        files = (await readdir(path.join(dir, book))).filter((f) => f.endsWith(".json"));
      } catch {
        // Single-book translations (e.g. Cohen's Talmud: Berakhot only) say so in their licence note.
        const partial = /\bonly\b/i.test(v.licenseNote ?? "");
        if (!optional.has(`${v.work}/${book}`) && !partial) errors.push(`${v.id}: missing book ${book} (run the import script)`);
        continue;
      }
      const isOptional = optional.has(`${v.work}/${book}`);
      if (files.length !== n && !(isOptional && files.length < n))
        errors.push(`${v.id}/${book}: ${files.length} chapter files, catalog says ${n}`);
      for (let ch = 1; ch <= n; ch++) {
        let parsed;
        if (isOptional && !files.includes(`${ch}.json`)) continue; // e.g. LXX Baruch has 5 chapters, KJV 6
        try {
          parsed = chapterSchema.parse(JSON.parse(await readFile(path.join(dir, book, `${ch}.json`), "utf8")));
        } catch (e) {
          errors.push(`${v.id}/${book}/${ch}: ${(e as Error).message.split("\n")[0]}`);
          continue;
        }
        if (parsed.version !== v.id || parsed.book !== book || parsed.chapter !== ch)
          errors.push(`${v.id}/${book}/${ch}: header mismatch`);
        const seen = new Set<string>();
        for (const x of parsed.verses) {
          if (seen.has(x.v)) errors.push(`${v.id}/${book}/${ch}: duplicate verse ${x.v}`);
          seen.add(x.v);
        }
        chapters++;
        verses += parsed.verses.length;
        const w = counts.get(v.work) ?? new Map();
        counts.set(v.work, w);
        const k = `${book} ${ch}`;
        const byV = w.get(k) ?? new Map();
        w.set(k, byV);
        byV.set(v.id, parsed.verses.length);
      }
    }
    console.log(`${v.abbr.padEnd(10)} ${String(chapters).padStart(5)} chapters ${String(verses).padStart(6)} verses`);
  }

  // The hadith AI translation must keep the Arabic's numbering: each of its hadith has the same number (v) and
  // running number (n) as a hadith of hadith-ar in that chapter, in the same order.
  for (const v of catalog.versions.filter((x) => x.work === "hadith" && x.id !== "hadith-ar")) {
    for (const [book, n] of books.get("hadith") ?? []) {
      for (let ch = 1; ch <= n; ch++) {
        let en, ar;
        try {
          en = chapterSchema.parse(JSON.parse(await readFile(path.join(ROOT, "data", "texts", "hadith", v.id, book, `${ch}.json`), "utf8")));
          ar = chapterSchema.parse(JSON.parse(await readFile(path.join(ROOT, "data", "texts", "hadith", "hadith-ar", book, `${ch}.json`), "utf8")));
        } catch {
          continue; // missing files are reported above
        }
        const arIndex = new Map(ar.verses.map((x, i) => [x.v, i]));
        let last = -1;
        for (const x of en.verses) {
          const i = arIndex.get(x.v);
          if (i === undefined) errors.push(`${v.id}/${book}/${ch}: hadith ${x.v} is not in hadith-ar`);
          else if (ar.verses[i].n !== x.n) errors.push(`${v.id}/${book}/${ch}: hadith ${x.v} is ${x.n}, hadith-ar has ${ar.verses[i].n}`);
          else if (i <= last) errors.push(`${v.id}/${book}/${ch}: hadith ${x.v} out of order`);
          else last = i;
        }
      }
    }
  }

  // Cross-version report
  for (const [work, w] of counts) {
    const diffs: string[] = [];
    for (const [k, byV] of w) {
      const vals = [...byV.values()];
      if (new Set(vals).size > 1) diffs.push(`  ${k}: ${[...byV].map(([id, n]) => `${id}=${n}`).join(" ")}`);
    }
    console.log(`\n${work}: ${diffs.length} chapter(s) where verse counts differ between versions (shown as gaps in the reader):`);
    if (diffs.length) console.log(diffs.join("\n"));
  }

  if (errors.length) {
    console.error(`\n${errors.length} error(s):\n` + errors.slice(0, 50).join("\n"));
    process.exit(1);
  }
  console.log("\nOK");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
