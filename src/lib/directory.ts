/**
 * The "All scriptures" directory (docs/seo-plan.md, plan #3): every tradition → shelf → book of this site as plain
 * links, server-rendered at /scriptures (Library Across: /books), so search engines (and anyone without JavaScript)
 * can reach every book from a page, not only from the sitemap. The order and the grouping are the left list's
 * (sidebar.tsx): a tradition's shelves by library layer (Scripture, Beyond the canon, Teaching & commentary;
 * src/lib/library-layers.ts), a layer placed inside Scripture where the tradition says so (layerAfter), and shelves
 * with a `section` gathered under it. Each book links to its own page (src/lib/landing.ts: /read/bible/jhn, or the
 * work's page for a work of one book); a work that is one chapter (the Gospel of Thomas) links to that chapter.
 *
 * Plain functions (no React), so scripts/test-seo.mts can check them.
 */
import { booksOfWork, catalog, serverReadHref } from "./catalog";
import { hasLayers, layerGroups, layerLabel, type Layer } from "./library-layers";
import { LIBRARY_SHELVES, SITE_SIDE, type Side } from "./site";
import { bookLandingPath } from "./landing";
import { hasHub, hubPath } from "./tradition-hubs";
import type { Collection, Religion } from "./schema";

/** The directory's address on each site. */
export const DIRECTORY_PATHS: Record<Side, string> = { scriptures: "/scriptures", library: "/books" };
export const DIRECTORY_PATH = DIRECTORY_PATHS[SITE_SIDE];
/** Its name in links ("All scriptures" / "All books"). */
export const DIRECTORY_NAME = SITE_SIDE === "library" ? "All books" : "All scriptures";

/** `anchor`: on the book's first place on the page only (ids are unique; the chapters' breadcrumbs link to it). */
export type DirBook = { name: string; href: string; work: string; book: string; anchor?: string };
export type DirShelf = { id: string; anchor: string; name: string; note?: string; books: DirBook[] };
/** One group of shelves: a section (Literature › Fiction; the Ethiopian Orthodox canon) or a single shelf. */
export type DirGroup = { section?: string; shelves: DirShelf[] };
/** A layer's block in a tradition (`label` is null for a tradition with only scripture: no layer headings). */
export type DirLayer = { layer: Layer; label: string | null; groups: DirGroup[] };
export type DirTradition = { id: string; anchor: string; name: string; intro?: string; layers: DirLayer[]; books: number };

/** Anchors on the directory page (the reader's breadcrumb links to them). */
export const traditionAnchor = (religionId: string) => `t-${religionId}`;
export const shelfAnchor = (religionId: string, collectionId: string) => `s-${religionId}-${collectionId}`;
export const bookAnchor = (work: string, book: string) => `b-${work}-${book}`;
/** A book's place in the directory. */
export const bookDirectoryHref = (work: string, book: string) => `${DIRECTORY_PATH}#${bookAnchor(work, book)}`;

/** A tradition's (or a shelf's) place in the directory. */
export const directoryHref = (religionId?: string, collectionId?: string) =>
  `${DIRECTORY_PATH}${religionId ? `#${collectionId ? shelfAnchor(religionId, collectionId) : traditionAnchor(religionId)}` : ""}`;

/** Where a link to a tradition goes: its own page (/traditions/<id>, tradition-hubs.ts), or (none) its place here. */
export const traditionPageHref = (religionId: string) => (hasHub(religionId) ? hubPath(religionId) : directoryHref(religionId));

/** The readable books of a shelf (no "coming soon"), each linked to its page (else its first chapter; no ?v=). */
function shelfBooks(c: Collection): DirBook[] {
  const out: DirBook[] = [];
  for (const it of c.items) {
    if (!it.work || !it.chapters || it.status === "coming-soon") continue;
    if (!booksOfWork(it.work).some((b) => b.id === it.id)) continue;
    const href = bookLandingPath(it.work, it.id) ?? serverReadHref({ work: it.work, book: it.id, chapter: 1 });
    out.push({ name: it.name, href, work: it.work, book: it.id });
  }
  return out;
}

/** Shelves in order, those with a `section` gathered at the first one's place (as the left list does). */
function groupsOf(r: Religion, cols: readonly Collection[]): DirGroup[] {
  const groups: DirGroup[] = [];
  for (const c of cols) {
    const shelf: DirShelf = { id: c.id, anchor: shelfAnchor(r.id, c.id), name: c.name, ...(c.note ? { note: c.note } : {}), books: shelfBooks(c) };
    if (!shelf.books.length) continue;
    const at = c.section ? groups.find((g) => g.section === c.section) : undefined;
    if (at) at.shelves.push(shelf);
    else groups.push({ ...(c.section ? { section: c.section } : {}), shelves: [shelf] });
  }
  return groups;
}

/** One tradition: its layers in the left list's order (a layer with `layerAfter` follows that Scripture shelf). */
export function directoryTradition(r: Religion): DirTradition | null {
  const raw = layerGroups(r.id, r.collections);
  const layered = hasLayers(raw);
  const after = (r.layerAfter ?? {}) as Partial<Record<Layer, string>>;
  const scripture = raw.find((g) => g.layer === "scripture");
  const placed = (layer: Layer) => (after[layer] && scripture?.cols.some((c) => c.id === after[layer]) ? after[layer] : undefined);
  const layers: DirLayer[] = [];
  const block = (layer: Layer, cols: readonly Collection[]) => {
    const groups = groupsOf(r, cols);
    if (groups.length) layers.push({ layer, label: layered ? layerLabel(r, layer) : null, groups });
  };
  if (scripture) {
    // Scripture, split where another layer is placed inside it (Christianity: the deuterocanon between the Testaments)
    let run: Collection[] = [];
    for (const c of scripture.cols) {
      run.push(c);
      const inside = raw.filter((g) => g.layer !== "scripture" && placed(g.layer) === c.id);
      if (!inside.length) continue;
      block("scripture", run);
      run = [];
      for (const g of inside) block(g.layer, g.cols);
    }
    if (run.length) block("scripture", run);
  }
  for (const g of raw) if (g.layer !== "scripture" && !placed(g.layer)) block(g.layer, g.cols);
  if (!layers.length) return null;
  const books = new Set(layers.flatMap((l) => l.groups.flatMap((g) => g.shelves.flatMap((s) => s.books.map((b) => `${b.work}/${b.book}`))))).size;
  return { id: r.id, anchor: traditionAnchor(r.id), name: r.name, ...(r.intro ? { intro: r.intro } : {}), layers, books };
}

/** Every tradition (shelf, on Library Across) of a site, in the catalog's order. */
export function directory(side: Side = SITE_SIDE): DirTradition[] {
  const dir = catalog.religions
    .filter((r) => LIBRARY_SHELVES.has(r.id) === (side === "library"))
    .map(directoryTradition)
    .filter((t): t is DirTradition => !!t);
  // each book's anchor on its first place on the page (a book on several shelves, like 1 Enoch, has one)
  const seen = new Set<string>();
  for (const b of dirBooks(dir)) {
    const key = `${b.work}/${b.book}`;
    if (seen.has(key)) continue;
    seen.add(key);
    b.anchor = bookAnchor(b.work, b.book);
  }
  return dir;
}

/** Every book link of a directory, in page order (a book on several shelves once per shelf). */
export const dirBooks = (dir: readonly DirTradition[]) => dir.flatMap((t) => t.layers.flatMap((l) => l.groups.flatMap((g) => g.shelves.flatMap((s) => s.books))));

/** How many different books a directory links (a book on several shelves or traditions counts once). */
export const directoryBookCount = (dir: readonly DirTradition[]) => new Set(dirBooks(dir).map((b) => `${b.work}/${b.book}`)).size;
