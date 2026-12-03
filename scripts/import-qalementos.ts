/**
 * The Ethiopian Orthodox canon, batch 2 (roadmap row ET, hub fcddac99): the Ethiopic Clement (Qalēmentos), as far as
 * Sylvain Grébaut's French translation goes: "Littérature éthiopienne pseudo-clémentine. III. Traduction du
 * Qalêmentos", Revue de l'Orient Chrétien 16-22 (1911-1921) and 26 (1927-1928, with Alcide Roman), from Paris,
 * ms. d'Abbadie 78. Grébaut published books 1 and 2 and book 3 as far as fol. 104 v° of the 206-folio manuscript; the
 * last instalment ends "(À suivre)" and no later one is on disk, so books 4-7 are not here.
 *
 * Source: the archive.org OCR text of the eight ROC volumes (git-ignored, data/raw/ethiopian-b2/roc-*), from which
 * Grébaut's French was put back together (his footnotes, folio references, section numbers and subtitles, running
 * heads and Ethiopic OCR dropped; OCR slips mended; unreadable stretches "[…]", unsure readings "[?]"; one page of
 * the 1912 volume, p. 244, is missing from the scan), and an AI translation (Claude) of that French. Both are kept as
 * text files, the source of truth (data/ai-translations/ethiopian-b2/qalementos/):
 *
 *   ##<TAB><book><TAB><book title>          #<TAB><book>.<chapter><TAB><chapter title>
 *   <book>.<chapter>:<verse><TAB><text>     (one verse = one paragraph of Grébaut's; he has no verse numbers)
 *
 *   npx tsx scripts/import-qalementos.ts [DIR]  reads DIR/qalementos-fr.txt and DIR/qalementos-en.txt
 *     → data/texts/qalementos/grebaut-qal/qal-<book>/N.json (French) and data/texts/qalementos/ai-qal/qal-<book>/N.json
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";
import { QAL_NOTES, QAL_NOTES_FR } from "./lib/qalementos-notes";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "data", "texts", "qalementos");

type Ch = { book: number; chapter: number; title: string; verses: { v: string; t: string }[] };

export async function readQal(file: string): Promise<Ch[]> {
  const out: Ch[] = [];
  for (const l of (await readFile(file, "utf8")).split(/\r?\n/)) {
    if (!l.trim() || l.startsWith("##\t")) continue;
    let m = /^#\t(\d+)\.(\d+)\t(.+)$/.exec(l);
    if (m) {
      out.push({ book: Number(m[1]), chapter: Number(m[2]), title: m[3].trim(), verses: [] });
      continue;
    }
    m = /^(\d+)\.(\d+):(\d+)\t(.+)$/.exec(l);
    if (!m) throw new Error(`${file}: bad line ${l.slice(0, 50)}`);
    const c = out.at(-1);
    if (!c || c.book !== Number(m[1]) || c.chapter !== Number(m[2])) throw new Error(`${file}: verse outside its chapter: ${l.slice(0, 30)}`);
    if (Number(m[3]) !== c.verses.length + 1) throw new Error(`${file}: verse ${m[1]}.${m[2]}:${m[3]} out of order`);
    c.verses.push({ v: m[3], t: m[4].replace(/\s+/g, " ").trim() });
  }
  return out;
}

async function write(version: string, chapters: Ch[], notes: Record<string, string[]>) {
  for (const b of new Set(chapters.map((c) => c.book))) await rm(path.join(OUT, version, `qal-${b}`), { recursive: true, force: true });
  let n = 0;
  for (const c of chapters) {
    const book = `qal-${c.book}`;
    const dir = path.join(OUT, version, book);
    await mkdir(dir, { recursive: true });
    const note = (notes[`${book}-${c.chapter}`] ?? []).join(" ") || undefined;
    const meta = { work: "qalementos", version, book, chapter: c.chapter, title: c.title, ...(note ? { note } : {}) };
    const data = chapterSchema.parse({ ...meta, verses: c.verses });
    const head = JSON.stringify(meta).slice(0, -1);
    await writeFile(path.join(dir, `${c.chapter}.json`), `${head},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
    n += c.verses.length;
  }
  console.log(`qalementos/${version}: ${chapters.length} chapters, ${n} verses`);
}

async function main() {
  const dir = process.argv[2] ?? path.join(ROOT, "data", "ai-translations", "ethiopian-b2", "qalementos");
  const fr = await readQal(path.join(dir, "qalementos-fr.txt"));
  const en = await readQal(path.join(dir, "qalementos-en.txt"));
  const shape = (cs: Ch[]) => cs.map((c) => `${c.book}.${c.chapter}:${c.verses.length}`).join(" ");
  if (shape(fr) !== shape(en)) throw new Error("French and English chapters/verses differ");
  await write("grebaut-qal", fr, QAL_NOTES_FR);
  await write("ai-qal", en, QAL_NOTES);
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
