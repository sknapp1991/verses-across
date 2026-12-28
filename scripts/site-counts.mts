// The library's counts, for the portfolio, resume, About text or a post (the owner's ask, Dec 28): one command so a
// number is never a guess about which day it came from.
//   npx tsx scripts/site-counts.mts          (plain lines, ready to paste)
//   npx tsx scripts/site-counts.mts --json   (for other scripts)
// Definitions (keep them stable, so counts compare over time):
//   version   = one translation or original-language text of a work (KJV, Reina-Valera 1909, the Hebrew)
//   work      = a whole scripture or book (the Bible, the Quran, the Zohar)
//   book      = a shelf item inside a work (Genesis, John, Lekh Lekha)
//   tradition = a shelf in the library menu (catalog religions), Verses Across side only
//   language  = distinct base language code (zh-Hans, zh-Hant and zh count once; --json also gives the raw codes)
// Verses Across = works on at least one non-Library shelf; Library Across = works only on its shelves
// (src/lib/site.ts LIBRARY_SHELVES). Works on no shelf are listed, not counted. (Dec 28: counts the merged catalog;
// reading data/catalog.json alone missed Library Across's 1,100 Gutenberg books and called 9 shelved works unshelved.)
import { LIBRARY_SHELVES } from "../src/lib/site";
// the catalog as the app sees it: data/catalog.json plus Library Across's literature catalog (withLiterature)
import { catalog } from "../src/lib/catalog";

type Item = { id: string; work: string };
type Religion = { id: string; name: string; collections?: { items?: Item[] }[] };
type Version = { id: string; work: string; language: string; kind?: string };
type Catalog = { works: { id: string; name: string }[]; versions: Version[]; religions: Religion[] };

const c = catalog as unknown as Catalog;

const shelvesOf = new Map<string, Set<string>>();
const books = { va: 0, lib: 0 };
for (const r of c.religions)
  for (const col of r.collections ?? [])
    for (const it of col.items ?? []) {
      if (!shelvesOf.has(it.work)) shelvesOf.set(it.work, new Set());
      shelvesOf.get(it.work)!.add(r.id);
      if (LIBRARY_SHELVES.has(r.id)) books.lib++;
      else books.va++;
    }
const sideOf = (work: string) => {
  const s = shelvesOf.get(work);
  if (!s) return "none";
  return [...s].some((x) => !LIBRARY_SHELVES.has(x)) ? "va" : "lib";
};

function tally(side: "va" | "lib") {
  const vs = c.versions.filter((v) => sideOf(v.work) === side);
  const codes = [...new Set(vs.map((v) => v.language))].sort();
  return {
    versions: vs.length,
    aiVersions: vs.filter((v) => v.kind === "ai").length,
    works: new Set(vs.map((v) => v.work)).size,
    books: books[side],
    traditions: c.religions.filter((r) => (side === "va" ? !LIBRARY_SHELVES.has(r.id) : LIBRARY_SHELVES.has(r.id)) && (r.collections ?? []).some((col) => (col.items ?? []).length)).length,
    languages: new Set(codes.map((l) => l.split("-")[0])).size,
    languageCodes: codes,
  };
}
const va = tally("va");
const lib = tally("lib");
const unshelved = c.works.filter((w) => !shelvesOf.has(w.id)).map((w) => w.id);
const date = new Date().toISOString().slice(0, 10);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ date, versesAcross: va, libraryAcross: lib, unshelved }, null, 2));
} else {
  console.log(`Counts on ${date} (the app's catalog: data/catalog.json + data/literature-catalog.json)`);
  console.log(`Verses Across: ${va.versions} versions of ${va.works} works from ${va.traditions} traditions in ${va.languages} languages; ${va.books} books (${va.aiVersions} of the versions are our own AI translations)`);
  console.log(`Library Across: ${lib.versions} versions of ${lib.works} works; ${lib.books} books`);
  if (unshelved.length) console.log(`On no shelf (not counted): ${unshelved.join(", ")}`);
}
