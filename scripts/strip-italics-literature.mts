/**
 * Takes Gutenberg's _italics_ marks out of the literature chapter files already imported (the importer does the same
 * on a new import; see scripts/lib/italics.ts). Only verse text changes: the number of verses and their ids are
 * checked before a file is written.
 *
 *   npx tsx scripts/strip-italics-literature.mts          (writes)
 *   npx tsx scripts/strip-italics-literature.mts --dry    (only counts)
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cleanVerse } from "./lib/italics";

type Chapter = { verses: { v: string; t: string }[] };
const ids = (c: Chapter) => JSON.stringify(c.verses.map((v) => v.v));

async function main() {
  const dry = process.argv.includes("--dry");
  const root = path.join(process.cwd(), "data", "texts");
  let files = 0;
  let verses = 0;
  let marks = 0;
  const books = new Set<string>();
  for (const work of (await readdir(root)).filter((d) => d.startsWith("lit-"))) {
    for (const f of await readdir(path.join(root, work), { recursive: true })) {
      if (!f.endsWith(".json")) continue;
      const file = path.join(root, work, f);
      const raw = await readFile(file, "utf8");
      if (!raw.includes("_")) continue;
      const was = JSON.parse(raw) as Chapter;
      const gid = Number(f.split(/[\\/]/)[0].slice(2));
      let out = raw;
      for (const v of was.verses) {
        const t = cleanVerse(v.t, gid);
        if (t === v.t) continue;
        const from = `"t":${JSON.stringify(v.t)}`;
        if (!out.includes(from)) throw new Error(`${file}: verse ${v.v} not found as written`);
        out = out.replace(from, () => `"t":${JSON.stringify(t)}`);
        verses++;
        marks += v.t.split("_").length - t.split("_").length;
      }
      if (out === raw) continue;
      const now = JSON.parse(out) as Chapter;
      if (ids(now) !== ids(was)) throw new Error(`${file}: verse ids changed`);
      if (JSON.stringify({ ...now, verses: 0 }) !== JSON.stringify({ ...was, verses: 0 })) throw new Error(`${file}: more than the verses changed`);
      files++;
      books.add(work);
      if (!dry) await writeFile(file, out);
    }
  }
  console.log({ dry, books: books.size, files, verses, underscoresRemoved: marks });
}

void main();
