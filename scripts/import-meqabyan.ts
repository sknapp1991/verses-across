/**
 * The Ethiopian Orthodox canon, batch 2 (roadmap row ET, hub fcddac99): 1, 2 and 3 Meqabyan.
 *
 * Ge'ez text: Beta maṣāḥǝft (Universität Hamburg), CC BY-SA 4.0, "Text of the EOTC printed Bible", TEI XML:
 *   data/raw/ethiopian-b2/meqabyan-1/LIT1819Maccab.xml
 *   data/raw/ethiopian-b2/meqabyan-2/LIT5840SecondEthioMaccabees.xml
 *   data/raw/ethiopian-b2/meqabyan-3/LIT5839ThirdEthioMaccabees.xml
 * (git-ignored; fetched once by hand from raw.githubusercontent.com/BetaMasaheft/Works; this script does not download).
 *
 *   npx tsx scripts/import-meqabyan.ts            writes data/texts/meqabyan/geez-meq/{1mq,2mq,3mq}/N.json
 *   npx tsx scripts/import-meqabyan.ts --dump DIR  also writes DIR/<book>-<chapter>.txt ("v<TAB>Ge'ez" lines) to translate from
 *   (always) the English from data/ai-translations/ethiopian-b2/meqabyan/<book>-<chapter>.txt (or --english DIR; same form, same
 *     verse numbers) to data/texts/meqabyan/ai-meq/, with each book's glossary as chapter 1's note
 *
 * The English (data/texts/meqabyan/ai-meq/…) is an AI translation made for Verses Across from this Ge'ez, chapter by
 * chapter, with the same verse numbers; scripts/check-ethiopian-b2.ts compares the two.
 *
 * Verse numbers are kept as the XML gives them. Where a line's number is out of order (a numeral of the text read as
 * a verse number, 19 places), the line is joined to the verse before it with the numeral restored; each join is printed.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";
import { CHAPTER_NOTES } from "./lib/ethiopian-b2-notes";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "ethiopian-b2");
const OUT = path.join(ROOT, "data", "texts", "meqabyan", "geez-meq");

export const BOOKS = [
  { id: "1mq", file: "meqabyan-1/LIT1819Maccab.xml", chapters: 36 },
  { id: "2mq", file: "meqabyan-2/LIT5840SecondEthioMaccabees.xml", chapters: 21 },
  { id: "3mq", file: "meqabyan-3/LIT5839ThirdEthioMaccabees.xml", chapters: 10 },
];

type Verse = { v: string; t: string };

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const ETH_NUM = ["፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱", "፲"];
/** 1-10 as a Ge'ez numeral; anything else (0, 11…) undefined. */
const geezNumeral = (n: number) => (Number.isInteger(n) && n >= 1 && n <= 10 ? ETH_NUM[n - 1] : undefined);
export const merges: string[] = [];

export async function parseBook(file: string): Promise<{ chapter: number; verses: Verse[] }[]> {
  const xml = await readFile(path.join(RAW, file), "utf8");
  const ed = xml.indexOf('<div type="edition"');
  if (ed < 0) throw new Error(`${file}: no edition`);
  const parts = xml.slice(ed).split(/<div type="textpart" subtype="chapter" n="(\d+)"[^>]*>/);
  const out: { chapter: number; verses: Verse[] }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const chapter = Number(parts[i]);
    const verses: Verse[] = [];
    const lines = [...parts[i + 1].matchAll(/<l n="([^"]*)"\s*>([\s\S]*?)<\/l>/g)];
    for (const [k, m] of lines.entries()) {
      // "%", "))", "()": a numeral the digitisation could not read (Gideon "defeated [N]", 1 Meq 24:1) → "[…]";
      // an Arabic digit inside a word ("ወ2በአምሳለ") → a Ge'ez numeral.
      const t = decode(m[2].replace(/<[^>]+>/g, " "))
        .replace(/[%()]+/g, " […] ")
        .replace(/\d+/g, (d) => ` ${geezNumeral(Number(d)) ?? d} `)
        .replace(/\s+/g, " ")
        .replace(/ ፡/g, "፡")
        .trim();
      const n = m[1].trim();
      // A line whose number is not the next verse is the rest of the verse before it: the digitisation read a numeral
      // of the text ("ለ፭ ነገሥት", "the five kings", 2 Meq 8:23) as a verse number and broke the line there.
      // The numeral is put back as a Ge'ez numeral and the two lines joined.
      // Guard: only where the numbering then resumes (the expected number comes later, or this is the last line);
      // a genuinely skipped or repeated verse number stops the import instead of being joined.
      if (verses.length && n !== String(verses.length + 1)) {
        const prev = verses[verses.length - 1];
        const numeral = /^\d+$/.test(n) ? geezNumeral(Number(n)) : undefined;
        const resumes = k === lines.length - 1 || lines.slice(k + 1).some((x) => x[1].trim() === String(verses.length + 1));
        if (!numeral || !resumes) throw new Error(`${file} ${chapter}: line numbered ${n} after verse ${prev.v}`);
        prev.t = `${prev.t} ${numeral} ${t}`;
        merges.push(`${file} ${chapter}:${prev.v} + "${n}"`);
        continue;
      }
      verses.push({ v: n, t });
    }
    if (verses.some((v, j) => v.v !== String(j + 1))) throw new Error(`${file} ${chapter}: verse numbers out of order`);
    out.push({ chapter, verses });
  }
  return out;
}

async function main() {
  const dumpAt = process.argv.indexOf("--dump");
  const dump = dumpAt > 0 ? process.argv[dumpAt + 1] : "";
  if (dump) await mkdir(dump, { recursive: true });
  for (const b of BOOKS) {
    const chapters = await parseBook(b.file);
    if (chapters.length !== b.chapters) throw new Error(`${b.id}: ${chapters.length} chapters, expected ${b.chapters}`);
    chapters.forEach((c, i) => {
      if (c.chapter !== i + 1) throw new Error(`${b.id}: chapter ${c.chapter} at position ${i + 1}`);
    });
    const dir = path.join(OUT, b.id);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    let n = 0;
    for (const c of chapters) {
      const data = chapterSchema.parse({ work: "meqabyan", version: "geez-meq", book: b.id, chapter: c.chapter, verses: c.verses });
      const head = JSON.stringify({ work: "meqabyan", version: "geez-meq", book: b.id, chapter: c.chapter }).slice(0, -1);
      await writeFile(path.join(dir, `${c.chapter}.json`), `${head},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
      if (dump) await writeFile(path.join(dump, `${b.id}-${c.chapter}.txt`), c.verses.map((v) => `${v.v}\t${v.t}`).join("\n") + "\n");
      n += c.verses.length;
    }
    console.log(`meqabyan/geez-meq/${b.id}: ${chapters.length} chapters, ${n} verses`);
  }
  console.log(`Lines joined (numeral restored): ${merges.length}\n  ${merges.join("\n  ")}`);

  // The translation: data/ai-translations/ethiopian-b2/meqabyan/<book>-<chapter>.txt ("v<TAB>text", the source of truth;
  // edit there and re-run), or --english DIR → data/texts/meqabyan/ai-meq.
  const enAt = process.argv.indexOf("--english");
  {
    const src = enAt > 0 ? process.argv[enAt + 1] : path.join(ROOT, "data", "ai-translations", "ethiopian-b2", "meqabyan");
    for (const b of BOOKS) {
      const geez = await parseBook(b.file);
      const dir = path.join(ROOT, "data", "texts", "meqabyan", "ai-meq", b.id);
      await rm(dir, { recursive: true, force: true });
      await mkdir(dir, { recursive: true });
      let n = 0;
      for (const g of geez) {
        const lines = (await readFile(path.join(src, `${b.id}-${g.chapter}.txt`), "utf8")).split(/\r?\n/).filter((l) => l.trim());
        const verses = lines.map((l) => {
          const [v, ...t] = l.split("\t");
          return { v: v.trim(), t: t.join(" ").replace(/\s+/g, " ").trim() };
        });
        const want = g.verses.map((v) => v.v).join(",");
        if (verses.map((v) => v.v).join(",") !== want || verses.some((v) => !v.t)) throw new Error(`${b.id} ${g.chapter}: English verses do not match the Ge'ez`);
        const parts = [g.chapter === 1 ? NOTES[b.id] : "", ...(CHAPTER_NOTES[`${b.id}-${g.chapter}`] ?? [])].filter(Boolean);
        const note = parts.length ? parts.join(" ") : undefined;
        const data = chapterSchema.parse({ work: "meqabyan", version: "ai-meq", book: b.id, chapter: g.chapter, ...(note ? { note } : {}), verses });
        const head = JSON.stringify({ work: "meqabyan", version: "ai-meq", book: b.id, chapter: g.chapter, ...(note ? { note } : {}) }).slice(0, -1);
        await writeFile(path.join(dir, `${g.chapter}.json`), `${head},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
        n += verses.length;
      }
      console.log(`meqabyan/ai-meq/${b.id}: ${geez.length} chapters, ${n} verses`);
    }
  }
}

/** Chapter 1's note in the English: the names of the book in the forms used, and how the translation marks things. */
const COMMON =
  "AI translation (Claude) from the Ge'ez of the Ethiopian Orthodox printed Bible, chapter by chapter, kept close to the Ge'ez. Square brackets mark a word supplied where one is plainly missing; “[…]” marks a numeral the digitised Ge'ez lost; a verse that ends mid-sentence breaks off in the Ge'ez too. Names in their usual English forms;";
const NOTES: Record<string, string> = {
  "1mq": `${COMMON} Tsirutsaydan (ጺሩጻይዳን), a king who worshipped idols; Maccabeus (መቃቢስ, also መቃብዮስ) of the tribe of Benjamin; his sons Abya, Seela and Pantos, the Maccabees (መቃብያን); Mebkyus (መብክዩስ); Sebelyanos (ሰብልያኖስ), the deceiver, the devil; ረዓይታዊ and ረዓይት are rendered "giant(s)" (as in Ethiopic Enoch; it is used of Goliath); Akemelek, Qarneon, Akrandes, Amenesar, Gelabuhe, Patos, Kefaz, Dimaso and Ratsyon are names not otherwise known, given as they are spelled.`,
  "2mq": `${COMMON} Maccabeus the Moabite (መቃቢስ); Tsirutsaydan (ጺሩጻይዳን); Sebelyanos (ሰብልያኖስ), the deceiver, the devil; Gereg, Ramat and Telmyakos (ጥልምያኮስ) are names not otherwise known, given as they are spelled; Tekeze is the river of Ethiopia.`,
  "3mq": `${COMMON} Sebelyanos (ሰብልያኖስ), the one who opposes the Creator, the devil; Sheol and Gehenna as in other English Bibles; "the Garden" is Paradise.`,
};

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
