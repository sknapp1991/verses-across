/**
 * Arrange the book shelves into one Literature shelf with sections (Skylar, Nov 8):
 *
 *   Literature
 *     Fiction ▸ Classic Novels, Crime, Detective, Romance, Adventure, Short Stories, Historical, Gothic, Horror,
 *               Science Fiction & Fantasy, Science Fiction, …, Fantasy, Humor, Western
 *     Poetry      (one shelf)
 *     Drama       (one shelf)
 *     For Children  (including the books that were on "Emmy's Picks")
 *     Non-fiction ▸ Social Sciences, Countries, Religion, Law, Wars, Animals, Education, Music, Science, Technology
 *
 * Rewrites the shelves of data/literature-list.json (the importer's input) and data/literature-catalog.json
 * (what the site reads) the same way, so no re-import is needed. Safe to run again (it works from the
 * shelf ids, wherever they are now). Run after scripts/pick-fiction.mts if that is ever re-run.
 *
 *   npx tsx scripts/arrange-literature.mts
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const LIST = path.join(ROOT, "data", "literature-list.json");
const CAT = path.join(ROOT, "data", "literature-catalog.json");

/** Gutenberg numbers of the plays and poetry (moved out of "Classic Novels, Plays & Poems" or added from other shelves). */
const DRAMA = [1513, 1524, 1533, 1514, 1523, 1510, 1534, 2542, 844, 14591, 59112, 1311, 19393, 11283, 16435, 9829];
const POETRY = [1322, 1004, 26, 16328, 2002, 2620, 13647, 13649];
/** Leaves "Classic Novels" for Non-fiction › Social Sciences (an essay). */
const TO_SOCIAL = [1080];

type Col<B> = { id: string; name: string; section?: string; books: B[] };
type Shelf<B> = { id: string; name: string; collections: Col<B>[] };

const FICTION_ORDER = ["lit-fiction", "fic-crime", "fic-detective", "fic-romance", "fic-adventure", "fic-short", "fic-historical", "fic-gothic", "fic-horror", "fic-sff", "fic-scifi", "fic-scifi-women", "fic-precursors", "fic-fantasy", "fic-humor", "fic-western"];
const NONFICTION_ORDER = ["lit-social", "lit-countries", "lit-religion", "lit-law", "lit-wars", "lit-animals", "lit-education", "lit-music", "lit-science", "lit-technology"];

function arrange<B>(shelvesIn: Shelf<B>[], gidOf: (b: B) => number, byGid: (gid: number) => B | undefined): Shelf<B>[] {
  // Only Literature (and the old separate Fiction shelf) are arranged; other shelves (Freethought) pass through.
  const shelves = shelvesIn.filter((s) => s.id === "literature" || s.id === "fiction");
  const others = shelvesIn.filter((s) => s.id !== "literature" && s.id !== "fiction");
  const all = new Map(shelves.flatMap((s) => s.collections).map((c) => [c.id, c]));
  const get = (id: string) => all.get(id);
  const pick = (gids: number[]) => gids.map(byGid).filter((b): b is B => !!b);
  const out: Col<B>[] = [];
  // Fiction: the classic novels first (without plays, poems and the essay), Literature's Crime folded into
  // "Crime, Thrillers & Mystery", then the genre shelves.
  const notNovel = new Set([...DRAMA, ...POETRY, ...TO_SOCIAL]);
  const fiction = FICTION_ORDER.map(get).filter((c): c is Col<B> => !!c);
  for (const c of fiction) {
    let books = c.books;
    if (c.id === "lit-fiction") books = books.filter((b) => !notNovel.has(gidOf(b)));
    if (c.id === "fic-crime") {
      const seen = new Set<number>();
      books = [...(get("lit-crime")?.books ?? []), ...books].filter((b) => !seen.has(gidOf(b)) && !!seen.add(gidOf(b)));
    }
    out.push({ id: c.id, name: c.id === "lit-fiction" ? "Classic Novels" : c.name, section: "Fiction", books });
  }
  out.push({ id: "lit-poetry", name: "Poetry", books: pick(POETRY) });
  out.push({ id: "lit-drama", name: "Drama", books: pick(DRAMA) });
  // For Children, with the books that were on "Emmy's Picks" folded in (Skylar, Nov 8: no personal names on shelves).
  const children = get("lit-children");
  if (children) {
    const seen = new Set<number>();
    const books = [...children.books, ...(get("lit-emmy")?.books ?? [])].filter((b) => !seen.has(gidOf(b)) && !!seen.add(gidOf(b)));
    out.push({ id: children.id, name: children.name, books });
  }
  for (const id of NONFICTION_ORDER) {
    const c = get(id);
    if (!c) continue;
    let books = c.books;
    if (id === "lit-social") books = [...books, ...pick(TO_SOCIAL).filter((b) => !books.some((x) => gidOf(x) === gidOf(b)))];
    out.push({ id: c.id, name: c.name, section: "Non-fiction", books });
  }
  // Anything not placed above (a shelf added later) stays, at the end.
  const placed = new Set(out.map((c) => c.id).concat(["lit-crime", "lit-emmy"]));
  for (const c of all.values()) if (!placed.has(c.id)) out.push(c);
  return [{ id: "literature", name: "Literature", collections: out.map((c) => (c.section ? c : { id: c.id, name: c.name, books: c.books })) }, ...others];
}

/**
 * Books whose texts are not Gutenberg imports but belong on a book shelf: Paine's Age of Reason (work
 * "age-of-reason", moved from Philosophy to Freethought › Deism & Biblical criticism on Nov 8), and the Spanish and
 * French school readers (Literature › Language Readers, scripts/import-readers.ts). In
 * literature-catalog.json the shelf entry "ref:<work>/<book>" names it, and `refs` holds its catalog item
 * (src/lib/catalog.ts reads both). The importer's list doesn't need them.
 */
type Item = { id: string; name: string; work: string; chapters: number; chapterName: string };
/** Neutral intros shown under a shelf's name in the library (HQ framing, OK'd by Skylar Nov 8). */
const INTROS: Record<string, string> = {
  freethought:
    "Atheist, agnostic, deist and skeptic writers. Verses Across shows each tradition in its own words. This section holds the classic public-domain writing of those who questioned or rejected religion.",
};
const withIntros = <S extends { id: string; intro?: string }>(shelves: S[]) => shelves.map((s) => (INTROS[s.id] ? { ...s, intro: INTROS[s.id] } : s));

const REFS: Record<string, Item[]> = {
  "ft-deism": [
    { id: "aor1", name: "Paine, The Age of Reason, Part I", work: "age-of-reason", chapters: 17, chapterName: "Age of Reason I, Chapter" },
    { id: "aor2", name: "Paine, The Age of Reason, Part II", work: "age-of-reason", chapters: 3, chapterName: "Age of Reason II, Chapter" },
  ],
  // the school readers of stories (scripts/import-readers.ts, hub 78e33bc6)
  "lit-language-readers": [
    { id: "cuentos-y-leyendas", name: "Cuentos y leyendas (Spanish reader)", work: "cuentos-y-leyendas", chapters: 17, chapterName: "Cuentos y leyendas" },
    { id: "contes-et-legendes", name: "Contes et légendes (French reader)", work: "contes-et-legendes", chapters: 25, chapterName: "Contes et légendes" },
  ],
};

// The importer's list: books are entries with a Gutenberg number.
type Entry = { gid: number };
const list = JSON.parse(await readFile(LIST, "utf8")) as { shelves: Shelf<Entry>[] };
const entries = new Map<number, Entry>();
for (const s of list.shelves) for (const c of s.collections) for (const b of c.books) if (!entries.has(b.gid)) entries.set(b.gid, b);
list.shelves = withIntros(arrange(list.shelves, (b) => b.gid, (g) => entries.get(g)));
await writeFile(LIST, JSON.stringify(list, null, 1) + "\n");

// The site's catalog: books are work ids; their Gutenberg number is the first edition's.
const cat = JSON.parse(await readFile(CAT, "utf8")) as { books: [string, string, string, number, [number, ...unknown[]][]][]; shelves: Shelf<string>[] };
const gidOfWork = new Map(cat.books.map((b) => [b[0], b[4][0][0]]));
const workOfGid = new Map<number, string>();
for (const b of cat.books) for (const ed of b[4]) if (!workOfGid.has(ed[0])) workOfGid.set(ed[0], b[0]);
cat.shelves = withIntros(arrange(cat.shelves, (w) => gidOfWork.get(w) ?? -1, (g) => workOfGid.get(g)));
const refs: Record<string, Item> = {};
for (const s of cat.shelves)
  for (const c of s.collections)
    for (const it of [...(REFS[c.id] ?? [])].reverse()) {
      const key = `ref:${it.work}/${it.id}`;
      refs[key] = it;
      if (!c.books.includes(key)) c.books.unshift(key);
    }
(cat as { refs?: Record<string, Item> }).refs = refs;
const text = JSON.stringify(cat).replace(/\],\["lit-/g, '],\n["lit-');
await writeFile(CAT, text + "\n");

for (const c of cat.shelves[0].collections) console.log(`${(c.section ?? "").padEnd(12)} ${c.id.padEnd(18)} ${c.name.padEnd(34)} ${c.books.length}`);
