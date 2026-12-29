/**
 * Richard Wilhelm's German I Ging (1924) as a version of the "i-ching" work: the judgment and line texts of the
 * 64 hexagrams only (the Image and Wilhelm's commentary are left out, as in the Legge and Chinese versions).
 * Wilhelm died in 1930 (public domain in the EU); the 1924 printing is public domain in the US.
 *
 * The text is scripts/data/wilhelm-iching.txt: the OCR layer of the archive.org scan, then every verse compared
 * with the page image. Edit that file to correct a reading.
 *   npx tsx scripts/import-iching-de.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const WORK = "i-ching";
const BOOK = "i-ching";
const VERSION = "wilhelm-ic";
const HEX = (n: number) => String.fromCodePoint(0x4dbf + n); // ䷀ is hexagram 1

export type Hexagram = { n: number; reading: string; name: string; verses: Verse[] };

export function parseWilhelm(text: string): Hexagram[] {
  const out: Hexagram[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const head = /^= (\d+)\|([^|]+)\|([^|]+)$/.exec(line);
    if (head) {
      out.push({ n: Number(head[1]), reading: head[2], name: head[3], verses: [] });
      continue;
    }
    const m = /^(\d+)\.(\d+)\|(.+)$/.exec(line);
    const h = out.at(-1);
    if (!m || !h || Number(m[1]) !== h.n || Number(m[2]) !== h.verses.length + 1) throw new Error("bad line: " + line);
    h.verses.push({ v: m[2], t: m[3].replace(/ \/ /g, " ") });
  }
  if (out.length !== 64) throw new Error(`${out.length} hexagrams`);
  for (const h of out) if (h.verses.length !== (h.n <= 2 ? 8 : 7)) throw new Error(`hexagram ${h.n}: ${h.verses.length} verses`);
  return out;
}

async function main() {
  const hexagrams = parseWilhelm(await readFile(path.join(ROOT, "scripts", "data", "wilhelm-iching.txt"), "utf8"));
  await resetVersion(WORK, VERSION);
  for (const h of hexagrams) {
    const zh = JSON.parse(await readFile(path.join(ROOT, "data", "texts", WORK, "i-ching-zh", BOOK, `${h.n}.json`), "utf8")) as { title: string };
    const sign = zh.title.split(" ").at(-2); // the Chinese name, as the other two versions show it
    await writeChapter(WORK, VERSION, BOOK, h.n, h.verses, undefined, `${h.reading} / ${h.name} ${sign} ${HEX(h.n)}`);
  }
  console.log(`i-ching ${VERSION}: ${hexagrams.length} hexagrams, ${hexagrams.reduce((n, h) => n + h.verses.length, 0)} verses`);
}

if (/import-iching-de\.ts$/.test(process.argv[1] ?? ""))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
