/**
 * The hub's work names (my brother's ask, Nov 28): hub/src/work-names.json, so the hub's Analytics tab shows
 * "Pali Canon (Tipiṭaka) · Buddhism" instead of the raw id "tipitaka". The hub can't import the site's TS, so this
 * reads the site's catalog (src/lib/catalog.ts, data/catalog.json, data/literature-catalog.json) and writes plain JSON.
 *
 *   npx tsx scripts/build-hub-works.mts     (re-run when works are added; commit hub/src/work-names.json)
 *
 * READS the site's files only. The name is what the left list (src/components/sidebar.tsx) shows for the work:
 *  - a shelf (collection) holding just this work's books shows the shelf's name ("Hadith", "Upanishads");
 *  - a single book on a mixed shelf shows the book's name ("1 Enoch");
 *  - a work spread over several shelves has no single row there, so it gets its catalog name ("Holy Bible",
 *    "Pali Canon (Tipiṭaka)"), the same one the site's page titles use.
 * group = its tradition or shelf (with the Literature section: "Literature · Fiction"); site = which site has it;
 * href = its first chapter's path on that site (there is no /read/<work> page of its own); the hub adds
 * https://versesacross.com or https://libraryacross.com from site. blurb = one line: its author and year (a Library book)
 * or its shelves, size and versions.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { catalog, sideOfWork, booksOfWork, versionsForWork } from "../src/lib/catalog";
import { LIBRARY_SHELVES } from "../src/lib/site";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "hub", "src", "work-names.json");

type Entry = { name: string; group: string; site: "verses" | "library"; href: string; blurb?: string };
const out: Record<string, Entry> = {};
const plural = (n: number, w: string) => `${n.toLocaleString("en-US")} ${w}${n === 1 ? "" : "s"}`;

for (const w of catalog.works) {
  const side = sideOfWork(w.id);
  // the shelves (collections) the work's books sit on, its own site's traditions first
  const places = catalog.religions
    .filter((r) => LIBRARY_SHELVES.has(r.id) === (side === "library"))
    .concat(catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id) !== (side === "library")))
    .flatMap((r) => r.collections.filter((c) => c.items.some((i) => i.work === w.id)).map((c) => ({ r, c })));
  const books = booksOfWork(w.id);
  if (!places.length || !books.length) continue; // not on the shelves (yet)
  const { r, c } = places[0];
  const ownShelves = places.filter((p) => p.r.id === r.id);
  let name = w.name;
  if (ownShelves.length === 1) {
    if (c.items.every((i) => i.work === w.id)) name = c.name;
    else if (c.items.filter((i) => i.work === w.id).length === 1) name = c.items.find((i) => i.work === w.id)!.name;
  }
  const group = c.section ? `${r.name} · ${c.section}` : r.name;
  const first = books[0];
  const href = `/read/${w.id}/${first.id}/1`;
  const versions = versionsForWork(w.id);
  let blurb: string;
  if (w.id.startsWith("lit-")) {
    // a Library book: "Title (Author)" or "Title (Author, translated by …)", its first edition's year
    const v = versions[0];
    const by = v ? /\(([^()]*)\)\s*$/.exec(v.name)?.[1] : undefined;
    blurb = [by ? `By ${by}` : null, v?.year ? String(v.year) : null, plural(first.chapters ?? 0, "chapter")].filter(Boolean).join(" · ");
  } else {
    const shelves = ownShelves.map((p) => p.c.name);
    const where = shelves.length > 1 ? (shelves.length > 4 ? `${shelves.slice(0, 3).join(", ")} and ${shelves.length - 3} more shelves` : shelves.join(", ")) : null;
    const size = books.length > 1 ? plural(books.length, "book") : plural(first.chapters ?? 0, "chapter");
    // a shelf named for its one book ("Finnish", "Ovid"): the book's own name leads the line
    const own = books.length === 1 && first.name !== name ? first.name : null;
    blurb = [own, where, size, plural(versions.length, "version")].filter(Boolean).join(" · ");
  }
  out[w.id] = { name, group, site: side === "library" ? "library" : "verses", href, ...(blurb ? { blurb } : {}) };
}

await writeFile(OUT, JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + "\n");
console.log(`hub/src/work-names.json: ${Object.keys(out).length} works`);
