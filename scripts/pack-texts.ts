/**
 * Bundle per-chapter source files (data/texts/<work>/<version>/<book>/<chapter>.json) into one file per
 * book for the website: public/texts/<work>/<version>/<book>.json  →  { work, version, book, chapters: { "1": {...} } }
 *
 * Why: the per-chapter layout is easy to diff and validate, but ~20k files exceeds the Cloudflare Workers
 * free-plan limit of 20,000 static assets. One file per book is ~1.1k files, and a reader gets every
 * chapter of the book in one request (cached by the browser and the CDN).
 *
 * Runs automatically before `next dev` / `next build` (predev / prebuild). Output is git-ignored.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { catalog } from "../src/lib/catalog";

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "data", "texts");
const OUT = process.env.TEXTS_OUT || path.join(ROOT, "public", "texts"); // TEXTS_OUT: another folder (timing and byte-compare tests)

async function dirs(p: string) {
  return (await readdir(p, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
}

async function main() {
  // --works=jubilees,bible: re-pack only these works (after an import), leaving the rest of public/texts as it is.
  const only = process.argv.find((a) => a.startsWith("--works="))?.slice(8).split(",").filter(Boolean);
  if (only) for (const w of only) await rm(path.join(OUT, w), { recursive: true, force: true });
  else await rm(OUT, { recursive: true, force: true });
  let files = 0;
  let bytes = 0;
  // Only versions in the catalog: a text held back from the site (the Didascalia, Nov 30) stays in data/texts only.
  const listed = new Set(catalog.versions.map((v) => `${v.work}/${v.id}`));
  const books: [string, string, string][] = [];
  for (const work of (await dirs(SRC)).filter((w) => !only || only.includes(w)))
    for (const version of (await dirs(path.join(SRC, work))).filter((v) => listed.has(`${work}/${v}`)))
      for (const book of await dirs(path.join(SRC, work, version))) books.push([work, version, book]);
  // 8 books at a time, each book's chapters read 64 at a time (Dec 30: one file at a time spent most of its time
  // waiting on the disk). Each book file is still put together in chapter order, so the files are byte-identical.
  const packBook = async ([work, version, book]: [string, string, string]) => {
    const dir = path.join(SRC, work, version, book);
    const chapters: Record<string, unknown> = {};
    const names = (await readdir(dir)).filter((f) => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
    for (let i = 0; i < names.length; i += 64)
      for (const text of await Promise.all(names.slice(i, i + 64).map((f) => readFile(path.join(dir, f), "utf8")))) {
        const c = JSON.parse(text);
        chapters[String(c.chapter)] = { verses: c.verses, ...(c.note ? { note: c.note } : {}), ...(c.title ? { title: c.title } : {}), ...(c.head ? { head: c.head } : {}) };
      }
    const body = JSON.stringify({ work, version, book, chapters });
    await mkdir(path.join(OUT, work, version), { recursive: true });
    await writeFile(path.join(OUT, work, version, `${book}.json`), body);
    files++;
    bytes += body.length;
  };
  let next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < books.length) await packBook(books[next++]);
  }));
  console.log(`pack-texts: ${files} book files, ${(bytes / 1e6).toFixed(1)} MB → public/texts`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
