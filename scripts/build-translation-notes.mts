/**
 * Translator's notes for our AI translations (src/lib/translation-notes.ts) → the site.
 *
 *   npx tsx scripts/build-translation-notes.mts   → public/translation-notes/<version>/<book>.json + index.json
 *                                                  (run by `npm run pack`; public/translation-notes is git-ignored)
 *
 * Reads data/translation-notes/<version>.json (written by scripts/translate/run.mts --stage notes; this script never
 * changes them). Only AI versions in the catalog ship; a version without a notes file, or with no notes, simply has
 * none. A note that fails the schema or points at a verse the text doesn't have is left out and counted (the test,
 * scripts/test-translation-notes.mts, fails on those).
 */
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { compactNotes, fileProblems, type NotesFile } from "../src/lib/translation-notes";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "data", "translation-notes");
const OUT = path.join(ROOT, "public", "translation-notes");

type V = { id: string; work: string; kind: string };
const catalog = JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8")) as { versions: V[] };
const ai = new Map(catalog.versions.filter((v) => v.kind === "ai").map((v) => [v.id, v]));

/** data/texts chapter files, read once each. */
const chapters = new Map<string, { note?: string; verses: { v: string }[] } | null>();
function chapter(work: string, version: string, book: string, ch: number) {
  const p = path.join(ROOT, "data", "texts", work, version, book, `${ch}.json`);
  if (!chapters.has(p)) chapters.set(p, existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);
  return chapters.get(p)!;
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const index: Record<string, string[]> = {};
let shipped = 0;
let skipped = 0;
const files = existsSync(SRC) ? (await readdir(SRC)).filter((f) => f.endsWith(".json")).sort() : [];
for (const f of files) {
  const id = f.slice(0, -5);
  const v = ai.get(id);
  if (!v) {
    console.log(`build-translation-notes: ${f} is not an AI version in the catalog, left out`);
    continue;
  }
  let file: NotesFile;
  try {
    file = JSON.parse(await readFile(path.join(SRC, f), "utf8"));
  } catch (e) {
    console.log(`build-translation-notes: ${f} is not valid JSON (${(e as Error).message}), left out`);
    continue;
  }
  const head = fileProblems({ ...file, notes: [] }, id);
  if (head.length || !Array.isArray(file.notes)) {
    console.log(`build-translation-notes: ${f}: ${head.join("; ") || "notes is not a list"}, left out`);
    continue;
  }
  const { books, skipped: bad } = compactNotes(file.notes, (book, ch, verse) => {
    const c = chapter(v.work, id, book, ch);
    if (!c) return false;
    return verse === "note" ? !!c.note : c.verses.some((x) => x.v === verse);
  }, file.schema, file.model);
  skipped += bad.length;
  for (const b of bad.slice(0, 5)) console.log(`build-translation-notes: ${id} notes[${b.i}] left out: ${b.why}`);
  const ids = Object.keys(books).sort();
  if (!ids.length) continue;
  await mkdir(path.join(OUT, id), { recursive: true });
  for (const b of ids) {
    await writeFile(path.join(OUT, id, `${b}.json`), JSON.stringify(books[b]));
    shipped += Object.values(books[b]).reduce((n, l) => n + l.length, 0);
  }
  index[id] = ids;
}
await writeFile(path.join(OUT, "index.json"), JSON.stringify(index));
console.log(`build-translation-notes: ${shipped} notes in ${Object.keys(index).length} versions → public/translation-notes${skipped ? ` (${skipped} left out)` : ""}`);
