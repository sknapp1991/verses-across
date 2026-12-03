/**
 * Self-check of the "Fill the gaps" AI translations (roadmap row AX, scripts/import-gap-fill.ts), e.g. the Deuterocanon
 * in Spanish for the Reina-Valera 1909 (rvr1909-ai-deut), against the Greek it was translated from.
 *
 *   npx tsx scripts/check-gap-fill.ts
 *
 * 1. The catalog entry: kind "ai", fillsGap.of is a version of the same work and language, and that version really
 *    lacks every book listed (a gap filler is never shown over a version's own text).
 * 2. Every chapter and verse id of the Greek (data/texts/bible/greek; Baruch 6 = the Letter of Jeremiah from
 *    data/raw/deut-es/epj-greek.txt when present) has a translated verse, none extra, none empty.
 * 3. RVR 1909 register: no "Jehová" (the source is the Greek κύριος, "el Señor"), no square brackets or em dashes,
 *    the first word of each chapter in capitals; unaccented preposition "a" / conjunction "o" (RVR writes "á", "ó")
 *    and modern "fue/dio/vio" are listed to look at.
 * Exits 1 if 1 or 2 fail or 3 finds "Jehová", brackets or a lower-case chapter opening.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { catalog } from "../src/lib/catalog";

const ROOT = path.resolve(__dirname, "..");
const BIBLE = path.join(ROOT, "data", "texts", "bible");
type Ch = { chapter: number; verses: { v: string; t: string }[] };

async function chapters(version: string, book: string): Promise<Ch[]> {
  const dir = path.join(BIBLE, version, book);
  const files = (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".json"));
  return (await Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(dir, f), "utf8")) as Ch))).sort((a, b) => a.chapter - b.chapter);
}

async function exists(p: string) {
  return stat(p).then(() => true, () => false);
}

async function main() {
  const errors: string[] = [];
  const look: string[] = [];
  const fillers = catalog.versions.filter((v) => v.fillsGap);
  if (!fillers.length) errors.push("no gap filler in the catalog");
  for (const g of fillers) {
    const of = catalog.versions.find((v) => v.id === g.fillsGap!.of);
    if (g.kind !== "ai") errors.push(`${g.id}: kind must be "ai"`);
    if (!of) {
      errors.push(`${g.id}: fills a gap of unknown version ${g.fillsGap!.of}`);
      continue;
    }
    if (of.work !== g.work || of.language !== g.language) errors.push(`${g.id}: work/language differ from ${of.id}`);
    let total = 0;
    for (const book of g.fillsGap!.books) {
      if (await exists(path.join(BIBLE, of.id, book))) errors.push(`${g.id}/${book}: ${of.id} has this book; a gap filler must not cover it`);
      const tr = await chapters(g.id, book);
      const src = await chapters("greek", book);
      if (book === "bar" && !src.some((c) => c.chapter === 6)) {
        const epj = path.join(ROOT, "data", "raw", "deut-es", "epj-greek.txt");
        if (await exists(epj)) {
          const verses = (await readFile(epj, "utf8")).split(/\r?\n/).filter(Boolean).map((l) => ({ v: l.split("\t")[0].split(":")[1], t: l.split("\t")[1] }));
          src.push({ chapter: 6, verses });
        } else look.push("bar 6: the Letter of Jeremiah's Greek (data/raw/deut-es/epj-greek.txt) is not on disk; not compared");
      }
      const byCh = new Map(tr.map((c) => [c.chapter, c]));
      for (const s of src) {
        const t = byCh.get(s.chapter);
        if (!t) {
          errors.push(`${g.id}/${book} ${s.chapter}: chapter missing`);
          continue;
        }
        if (s.verses.map((v) => v.v).join() !== t.verses.map((v) => v.v).join()) errors.push(`${g.id}/${book} ${s.chapter}: verse ids differ from the Greek`);
        for (const v of t.verses) {
          const ref = `${g.id}/${book} ${s.chapter}:${v.v}`;
          if (!v.t.trim()) errors.push(`${ref}: empty verse`);
          if (/Jehov/.test(v.t)) errors.push(`${ref}: "Jehová" (the Greek has κύριος: "el Señor")`);
          if (/[[\]—]/.test(v.t)) errors.push(`${ref}: bracket or em dash`);
          if (/(^|[\s,;:])a\s/.test(v.t) || /(^|\s)o\s/.test(v.t)) look.push(`${ref}: unaccented "a"/"o"`);
          if (/\b(fue|dio|vio)\b/.test(v.t)) look.push(`${ref}: modern fue/dio/vio`);
        }
        const first = t.verses[0]?.t.match(/^[¿¡("]*(?:Y |E |O )?([A-Za-zÁÉÍÓÚÑÜáéíóúñü]+)/)?.[1] ?? "";
        if (first.length > 1 && first !== first.toUpperCase()) errors.push(`${g.id}/${book} ${s.chapter}: first word "${first}" not in capitals`);
        total += t.verses.length;
      }
      if (tr.length !== src.length) errors.push(`${g.id}/${book}: ${tr.length} chapters, Greek has ${src.length}`);
    }
    console.log(`${g.id} (fills ${of.id}): ${g.fillsGap!.books.length} books, ${total} verses checked against the Greek`);
  }
  console.log(`To look at: ${look.length}`);
  for (const l of look.slice(0, 40)) console.log(`  ${l}`);
  console.log(errors.length ? `ERRORS: ${errors.length}\n  ${errors.slice(0, 60).join("\n  ")}` : "OK: every Greek verse translated, register checks pass");
  if (errors.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
