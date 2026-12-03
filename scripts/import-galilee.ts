/**
 * The Ethiopian Orthodox canon, batch 2 (roadmap row ET, hub fcddac99): the Galilee discourse that opens part 2 of
 * the Book of the Covenant (Mäshafä Kidan), chapters 1-11 of "Le Testament en Galilée de Notre-Seigneur
 * Jésus-Christ", Ethiopic text edited and translated into French by L. Guerrier with S. Grébaut, Patrologia
 * Orientalis IX, 3 (Paris: Firmin-Didot, 1913), public domain. Chapter 12 on is the Epistle of the Apostles (M. R.
 * James, already on the site).
 *
 * Source: the archive.org OCR text of PO IX (patrologiaorient09pariuoft_djvu.txt, lines 9898-10422), from which
 * Guerrier's French of ch. 1-11 was put back together (Ethiopic OCR, footnotes, running heads dropped; OCR
 * slips mended; one unreadable word "[…]"), and an AI translation (Claude) of that French. Both are kept as
 * "<chapter>:<verse><TAB>text" files (one verse = one of Guerrier's paragraphs; he has no verse numbers):
 *
 *   npx tsx scripts/import-galilee.ts [DIR]  reads DIR/galilee-fr.txt and DIR/galilee-en.txt (default: the source of truth,
 *     data/ai-translations/ethiopian-b2/galilee/)
 *     → data/texts/galilee/guerrier-gal/gal/N.json (French) and data/texts/galilee/ai-gal/gal/N.json (English)
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "data", "texts", "galilee");

/** Guerrier's section headings (French) and the same in English, as chapter titles. */
const TITLES: [string, string][] = [
  ["Prologue", "Prologue"],
  ["Exhortation. Sort futur des pécheurs", "Exhortation. The future lot of sinners"],
  ["Contre les nations", "Against the nations"],
  ["Signes dans le ciel et sur la terre", "Signs in heaven and on earth"],
  ["Contre les nations d'Asie Mineure", "Against the nations of Asia Minor"],
  ["Sur l'Antéchrist, son portrait", "On the Antichrist: his portrait"],
  ["Signes de l'avènement pour les seuls élus, leur sort", "Signs of the coming for the elect alone; their lot"],
  ["Les méchants, leur sort", "The wicked: their lot"],
  ["Menaces contre les évêques et les prêtres", "Threats against the bishops and the priests"],
  ["Exhortations aux apôtres", "Exhortations to the apostles"],
  ["Les justes persécutés. Sort des méchants", "The righteous persecuted. The lot of the wicked"],
];

async function readVerses(file: string) {
  const byCh = new Map<number, { v: string; t: string }[]>();
  for (const l of (await readFile(file, "utf8")).split(/\r?\n/)) {
    const m = /^(\d+):(\d+)\t(.+)$/.exec(l.trim() ? l : "");
    if (!m) {
      if (l.trim()) throw new Error(`${file}: bad line ${l.slice(0, 40)}`);
      continue;
    }
    const c = Number(m[1]);
    if (!byCh.has(c)) byCh.set(c, []);
    byCh.get(c)!.push({ v: m[2], t: m[3].replace(/\s+/g, " ").trim() });
  }
  return byCh;
}

async function write(version: string, chapters: Map<number, { v: string; t: string }[]>, lang: 0 | 1) {
  const dir = path.join(OUT, version, "gal");
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  let n = 0;
  for (const [c, verses] of chapters) {
    const title = TITLES[c - 1][lang];
    const data = chapterSchema.parse({ work: "galilee", version, book: "gal", chapter: c, title, verses });
    const head = JSON.stringify({ work: "galilee", version, book: "gal", chapter: c, title }).slice(0, -1);
    await writeFile(path.join(dir, `${c}.json`), `${head},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
    n += verses.length;
  }
  console.log(`galilee/${version}/gal: ${chapters.size} chapters, ${n} verses`);
}

async function main() {
  const dir = process.argv[2] ?? path.join(ROOT, "data", "ai-translations", "ethiopian-b2", "galilee");
  const fr = await readVerses(path.join(dir, "galilee-fr.txt"));
  const en = await readVerses(path.join(dir, "galilee-en.txt"));
  const shape = (m: Map<number, { v: string }[]>) => [...m].map(([c, vs]) => `${c}:${vs.map((v) => v.v).join(",")}`).join(" ");
  if (shape(fr) !== shape(en)) throw new Error("French and English verses differ");
  if (fr.size !== 11 || [...fr.keys()].some((c, i) => c !== i + 1)) throw new Error("expected chapters 1-11");
  await write("guerrier-gal", fr, 0);
  await write("ai-gal", en, 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
