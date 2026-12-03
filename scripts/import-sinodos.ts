/**
 * The Ethiopian Orthodox canon, batch 2 (roadmap row ET, hub fcddac99): parts of the Ethiopic Sinodos that Horner's
 * Statutes of the Apostles (1904) does not translate.
 *
 * Ge'ez text: Beta maṣāḥǝft (Universität Hamburg), CC BY-SA 4.0, TEI XML (one textpart per canon):
 *   data/raw/ethiopian-b2/sinodos-canons-ascension/LIT2673CanonsAscension.xml   → book sin-asc
 *   data/raw/ethiopian-b2/sinodos-56/LIT2670AC56.xml                           → book sin-56   (the 56 Apostolic Canons)
 *   data/raw/ethiopian-b2/sinodos-abtelis-1/LIT2677ACABt1.xml                  → book sin-abt  (Abṭǝlis, 81 canons)
 * The Abṭǝlis has two recensions in Beta maṣāḥǝft (LIT2677ACABt1, 81 canons; LIT2679ACAbt2, 80); this uses the first,
 * the one numbered 81 (its canon 81 is the list of the books of Scripture). (git-ignored; fetched once by hand from
 * raw.githubusercontent.com/BetaMasaheft/Works; this script does not download.)
 *
 *   npx tsx scripts/import-sinodos.ts                    writes data/texts/sinodos/geez-sin/<book>/1.json
 *   (always) the AI translation from data/ai-translations/ethiopian-b2/sinodos/<book>.txt (or --english DIR; "n<TAB>English",
 *                                                         one line per canon, same numbers) → data/texts/sinodos/ai-sin
 *
 * Each part is one chapter; verse n = the edition's paragraph n (0 = the title / preface, 1… = the canons).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";
import { CHAPTER_NOTES } from "./lib/ethiopian-b2-notes";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "ethiopian-b2");
const OUT = path.join(ROOT, "data", "texts", "sinodos");

export const PARTS = [
  { book: "sin-asc", file: "sinodos-canons-ascension/LIT2673CanonsAscension.xml" },
  { book: "sin-56", file: "sinodos-56/LIT2670AC56.xml" },
  { book: "sin-abt", file: "sinodos-abtelis-1/LIT2677ACABt1.xml" },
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

export async function parsePart(file: string): Promise<Verse[]> {
  const xml = await readFile(path.join(RAW, file), "utf8");
  const ed = xml.indexOf('<div type="edition"');
  if (ed < 0) throw new Error(`${file}: no edition`);
  const verses: Verse[] = [];
  for (const m of xml.slice(ed).matchAll(/<div type="textpart" subtype="paragraph" n="(\d+)"[^>]*>([\s\S]*?)<\/div>/g)) {
    const t = decode(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/ ፡/g, "፡").trim();
    if (!t) throw new Error(`${file}: paragraph ${m[1]} is empty`);
    verses.push({ v: m[1], t });
  }
  const first = Number(verses[0]?.v);
  if (verses.some((v, i) => Number(v.v) !== first + i)) throw new Error(`${file}: paragraph numbers out of order`);
  return verses;
}

async function write(version: string, book: string, verses: Verse[], note?: string) {
  const dir = path.join(OUT, version, book);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const data = chapterSchema.parse({ work: "sinodos", version, book, chapter: 1, ...(note ? { note } : {}), verses });
  const head = JSON.stringify({ work: "sinodos", version, book, chapter: 1, ...(note ? { note } : {}) }).slice(0, -1);
  await writeFile(path.join(dir, "1.json"), `${head},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
  console.log(`sinodos/${version}/${book}: ${verses.length} verses (${verses[0].v}-${verses[verses.length - 1].v})`);
}

const COMMON =
  "AI translation (Claude) from the Ge'ez of Beta maṣāḥǝft, kept close to the Ge'ez; one verse per paragraph of the edition. Square brackets mark a word supplied for sense; where the Ge'ez is corrupt the translation stays close to it.";
export const NOTES: Record<string, string> = {
  "sin-asc": `${COMMON} The book calls itself "the account of the apostles after our Lord and God Christ ascended: the Sinodos which they commanded, which Clement wrote": the Ascension and Pentecost and where each apostle went (1-22), thirty commandments (23-52), and an epilogue (53-72). It is related to the Syriac Teaching of the Apostles (Doctrina Apostolorum). ጳጳስ is rendered "metropolitan".`,
  "sin-56": `${COMMON} "The Sinodos of the Church, which the apostles gave by the hand of Clement": the 56 Apostolic Canons (verse 0 is the title). Canons 54-55 list the books of the Old and New Testaments. "Deposed" (ይስዐር), "excommunicated" (ይሰደድ), "cut off" (ይትመተር), "suspended" (ይትፈለጥ).`,
  "sin-abt": `${COMMON} The Abṭǝlis ("canons"), "which Clement made known on behalf of Peter his teacher": 81 canons (verse 0 is the title, 82 the closing), from the first of Beta maṣāḥǝft's two recensions (LIT2677ACABt1; the other has 80). Canon 81 is the list of the books of Scripture. ጳጳስ is rendered "metropolitan" and ሊቀ ጳጳሳት "archbishop"; Absiris (canon 78) is probably Onesimus.`,
};

async function main() {
  const enAt = process.argv.indexOf("--english");
  const src = enAt > 0 ? process.argv[enAt + 1] : path.join(ROOT, "data", "ai-translations", "ethiopian-b2", "sinodos");
  for (const p of PARTS) {
    const geez = await parsePart(p.file);
    await write("geez-sin", p.book, geez);
    if (!src) continue;
    const lines = (await readFile(path.join(src, `${p.book}.txt`), "utf8")).split(/\r?\n/).filter((l) => l.trim());
    const en = lines.map((l) => {
      const [v, ...t] = l.split("\t");
      return { v: v.trim(), t: t.join(" ").replace(/\s+/g, " ").trim() };
    });
    if (en.map((v) => v.v).join() !== geez.map((v) => v.v).join() || en.some((v) => !v.t)) throw new Error(`${p.book}: English paragraphs do not match the Ge'ez`);
    await write("ai-sin", p.book, en, [NOTES[p.book], ...(CHAPTER_NOTES[p.book] ?? [])].join(" "));
  }
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
