/**
 * Self-check of the "Fill the gaps" AI translations (roadmap row AX, scripts/import-gap-fill.ts): the Deuterocanon in
 * Spanish for the Reina-Valera 1909 (rvr1909-ai-deut), in French for the Segond 1910 (lsg1910-ai-deut), in German
 * for the Luther 1912 (luther1912-ai-deut), in Italian for the Diodati (diodati-ai-deut) and in Russian for the Synodal
 * (synodal-ai-deut), against the Greek they were translated from.
 *
 *   npx tsx scripts/check-gap-fill.ts
 *
 * 1. The catalog entry: kind "ai", fillsGap.of is a version of the same work and language, and that version really
 *    lacks every book listed (a gap filler is never shown over a version's own text).
 * 2. Every chapter and verse id of the Greek (data/texts/bible/greek; Baruch 6 = the Letter of Jeremiah from
 *    data/raw/deut-es/epj-greek.txt when present) has a translated verse, none extra, none empty.
 * 3. The host's register (STYLE below), and in every language no square brackets or em dashes:
 *    es (RVR 1909): no "Jehová" (the source is the Greek κύριος, "el Señor"), the first word of each chapter in
 *      capitals; unaccented preposition "a" / conjunction "o" (RVR writes "á", "ó") and modern "fue/dio/vio" listed;
 *    fr (Segond 1910): no "l'Éternel" (κύριος is "le Seigneur", as in Segond's New Testament), Segond's curly
 *      apostrophe (no straight '), no quotation marks or guillemets; a space before ":" listed;
 *    de (Luther 1912): no "Jahwe"/"Jehova" (κύριος is "der HERR", as in Luther 1912's New Testament), no quotation
 *      marks; modern "dass"/"muss" are errors (1912: "daß", "muß"); singular "wurde" and lower-case "Herr" (a man, or a slip
 *      for "HERR") listed;
 *    it (Diodati 1885): no "Geova"/"Jehova"/"l'Eterno" (κύριος is "il Signore", as in Diodati's New Testament), no
 *      quotation marks, no acute accents (Diodati writes only grave: "perchè", "nè"), no curly apostrophe, no digits,
 *      modern "figlio/figli" and "aveva/avevano" (Diodati: "figliuolo/figliuoli", "avea/aveano"); the first word of
 *      each chapter in capitals; lower-case "signore" (a man, or a slip for God?) listed;
 *    ru (Synodal 1876, in the modern spelling of our copy): no "Иегова"/"Яхве"/"Сущий" (κύριος is "Господь", as in the
 *      Synodal New Testament), no letter ё (our Synodal writes е), no pre-1918 letters (ѣ, і, ѳ, ѵ, final ъ), no Latin
 *      letters (homoglyphs), no quotation marks (speech follows a colon in lower case), no en dash (the Synodal writes
 *      a spaced hyphen), no digits; lower-case "господь"/"господи" (a slip for God?) listed.
 * 4. Numbers from a myriad (μυριάς, μύριοι): every Greek verse with one is counted, and printed with its translation
 *    when GAPFILL_MYRIADS=1, to check by eye (Judith 2:5 was wrong once: twelve myriads = 120,000).
 * Exits 1 if 1 or 2 fail or 3 finds an error.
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

type Style = { errors: [RegExp, string][]; look: [RegExp, string][]; capsFirstWord: boolean };
const STYLE: Record<string, Style> = {
  es: {
    errors: [[/Jehov/, '"Jehová" (the Greek has κύριος: "el Señor")']],
    look: [
      [/(^|[\s,;:])a\s|(^|\s)o\s/, 'unaccented "a"/"o"'],
      [/\b(fue|dio|vio)\b/, "modern fue/dio/vio"],
    ],
    capsFirstWord: true,
  },
  fr: {
    errors: [
      [/Éternel/, '"l’Éternel" (the Greek has κύριος: "le Seigneur")'],
      [/'/, "straight apostrophe (Segond writes ’)"],
      [/[«»“”"]/, "quotation marks (Segond has none)"],
    ],
    look: [[/\s:/, 'space before ":"']],
    capsFirstWord: false,
  },
  de: {
    errors: [
      [/Jahwe|Jehova/, '"Jahwe"/"Jehova" (the Greek has κύριος: "der HERR")'],
      [/[«»“”„"]/, "quotation marks"],
      [/(?<!\p{L})(dass|muss)(?!\p{L})/u, 'modern "dass"/"muss" (1912: "daß", "muß")'],
    ],
    look: [
      [/(?<!\p{L})wurde(?!\p{L})/u, 'singular "wurde" (Luther 1912 writes "ward"; plural "wurden" is his)'],
      [/(?<!\p{L})Herrn?(?!\p{L})/u, 'lower-case "Herr" (a man; or should it be "HERR"?)'],
    ],
    capsFirstWord: false,
  },
  it: {
    errors: [
      [/Geova|Jehova|Iehova|Jahv|Iahv|Eterno/, '"Geova"/"l\'Eterno" (the Greek has κύριος: "il Signore")'],
      [/[«»“”„"]/, "quotation marks (Diodati has none)"],
      [/[éóíúáÉÓ]/, 'acute accent (Diodati 1885 writes only grave: "perchè", "nè")'],
      [/’/, "curly apostrophe (Diodati writes ')"],
      [/\d/, "digits (Diodati writes numbers in words)"],
      [/(?<!\p{L})(figli|figlio|figlia|aveva|avevano)(?!\p{L})/u, 'modern "figlio"/"aveva" (Diodati: "figliuolo", "avea")'],
    ],
    look: [[/(?<!\p{L})signor[ei]?(?!\p{L})/u, 'lower-case "signore" (a man; or should it be "Signore"?)']],
    capsFirstWord: true,
  },
  ru: {
    errors: [
      [/Иегов|Яхве|Ягве|Сущий|ГОСПОД/, '"Иегова"/"Сущий" (the Greek has κύριος: "Господь")'],
      [/[ёЁ]/, "letter ё (our Synodal writes е)"],
      [/[ѣѢіІѳѲѵѴ]|ъ(?![а-яА-Я])/, "pre-1918 spelling (our Synodal is in the modern spelling)"],
      [/[A-Za-z]/, "Latin letter (a homoglyph in Russian text?)"],
      [/[\u0370-\u03FF\u1F00-\u1FFF]/, "Greek letter left in the Russian"],
      [/[«»“”„"]/, "quotation marks (the Synodal sets speech after a colon, in lower case)"],
      [/–/, "en dash (the Synodal writes a spaced hyphen)"],
      [/\d/, "digits (the Synodal writes numbers in words)"],
    ],
    look: [[/(?<!\p{L})господ(ь|и|а|у|ом|е)(?!\p{L})/u, 'lower-case "господь" (should it be "Господь"?)']],
    capsFirstWord: false,
  },
};

async function main() {
  const errors: string[] = [];
  const look: string[] = [];
  const myriads: string[] = [];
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
    const style = STYLE[g.language];
    if (!style) {
      errors.push(`${g.id}: no register rules for language ${g.language} (add them to STYLE)`);
      continue;
    }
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
          if (/[[\]—]/.test(v.t)) errors.push(`${ref}: bracket or em dash`);
          for (const [re, why] of style.errors) if (re.test(v.t)) errors.push(`${ref}: ${why}`);
          for (const [re, why] of style.look) if (re.test(v.t)) look.push(`${ref}: ${why}`);
        }
        for (const sv of s.verses) if (/μυρι(?![σζ])/i.test(sv.t.normalize("NFD").replace(/\p{M}/gu, ""))) myriads.push(`${g.id}/${book} ${s.chapter}:${sv.v}: ${sv.t}\n    → ${t.verses.find((x) => x.v === sv.v)?.t ?? "(missing)"}`);
        if (style.capsFirstWord) {
          const first = t.verses[0]?.t.match(/^[¿¡("]*(?:Y |E |O )?([A-Za-zÁÉÍÓÚÑÜáéíóúñüÀÈÌÒÙàèìòù]+)/)?.[1] ?? "";
          if (first.length > 1 && first !== first.toUpperCase()) errors.push(`${g.id}/${book} ${s.chapter}: first word "${first}" not in capitals`);
        }
        total += t.verses.length;
      }
      if (tr.length !== src.length) errors.push(`${g.id}/${book}: ${tr.length} chapters, Greek has ${src.length}`);
    }
    console.log(`${g.id} (fills ${of.id}): ${g.fillsGap!.books.length} books, ${total} verses checked against the Greek`);
  }
  console.log(`Verses with a myriad (μυριάς/μύριοι) to check by eye: ${myriads.length}${process.env.GAPFILL_MYRIADS ? "" : " (GAPFILL_MYRIADS=1 prints them)"}`);
  if (process.env.GAPFILL_MYRIADS) for (const m of myriads) console.log(`  ${m}`);
  console.log(`To look at: ${look.length}`);
  for (const l of look.slice(0, 40)) console.log(`  ${l}`);
  console.log(errors.length ? `ERRORS: ${errors.length}\n  ${errors.slice(0, 60).join("\n  ")}` : "OK: every Greek verse translated, register checks pass");
  if (errors.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
