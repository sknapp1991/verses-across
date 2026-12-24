/**
 * Books by title and author, on both sites (user test Dec 23, H4/H5): "meditations", "plato" or "republic" in the
 * Library's search find the books themselves (on Verses Across when that's where they are), above any passage hits,
 * and a Library book shows who wrote it ("Pride and Prejudice · Jane Austen"), with the edition when two books share
 * a title (two "Le Morte d'Arthur"s).
 */
import { booksOfWork, catalog, isLiteratureWork, readHref, sideOfWork, type BookEntry } from "./catalog";
import type { Side } from "./site";
import type { Version } from "./schema";

/** Accents off, lower case, punctuation as spaces ("Le Morte d'Arthur" → "le morte d arthur"). */
export const normTitle = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * A Library edition's people, from its name ("Title (Author)" / "Title (Author, translated by Translator)"):
 * [author, translator?]. Empty for anything else. The left list's author search uses it too (sidebar.tsx).
 */
export function editionNames(v: Version): string[] {
  const by = isLiteratureWork(v.work) ? /\(([^()]*)\)\s*$/.exec(v.name)?.[1] : undefined;
  return by ? by.split(", translated by ").map((x) => x.trim()).filter(Boolean) : [];
}

/** A Library book's author, from its first edition. */
const AUTHOR = new Map<string, string>();
const EDITION = new Map<string, string>();
for (const v of catalog.versions) {
  if (!isLiteratureWork(v.work) || AUTHOR.has(v.work)) continue;
  const by = editionNames(v)[0];
  if (by && by !== "Anonymous" && by !== "Unknown") AUTHOR.set(v.work, by);
  EDITION.set(v.work, `Gutenberg #${v.id.replace(/^pg/, "")}${v.year ? `, ${v.year}` : ""}`);
}
const TITLE_COUNT = new Map<string, number>();
for (const w of catalog.works) if (isLiteratureWork(w.id)) TITLE_COUNT.set(normTitle(w.name), (TITLE_COUNT.get(normTitle(w.name)) ?? 0) + 1);

export const bookAuthor = (work: string | undefined) => (work ? AUTHOR.get(work) : undefined);

/** "Jane Austen"; "Thomas Malory · Gutenberg #1251, 1900" when another Library book has the same title. */
export function bookByline(work: string | undefined): string | undefined {
  if (!work || !isLiteratureWork(work)) return undefined;
  const name = catalog.works.find((w) => w.id === work)?.name ?? "";
  const twin = (TITLE_COUNT.get(normTitle(name)) ?? 0) > 1;
  return [AUTHOR.get(work), twin ? EDITION.get(work) : undefined].filter(Boolean).join(" · ") || undefined;
}

export type BookMatch = { work: string; book: string; name: string; byline?: string; side: Side; href: string; entry: BookEntry };

let all: { m: Omit<BookMatch, "href">; title: string; author: string }[] | null = null;
function index() {
  if (all) return all;
  all = [];
  const seen = new Set<string>();
  for (const w of catalog.works)
    for (const b of booksOfWork(w.id)) {
      const k = `${w.id}/${b.id}`;
      if (seen.has(k)) continue;
      seen.add(k);
      all.push({
        m: { work: w.id, book: b.id, name: b.name, byline: bookByline(w.id), side: sideOfWork(w.id), entry: b },
        // both "darthur" and "d arthur", so "arthur" finds Le Morte d'Arthur
        title: ` ${normTitle(b.name)} ${normTitle(b.name.replace(/[’']/g, " "))} `,
        author: ` ${normTitle(AUTHOR.get(w.id) ?? "")} `,
      });
    }
  return all;
}

/**
 * Books whose title (or, for 3+ letters, author) has every word of `query` at a word's start, best first: title starts with it, then
 * whole-word title matches, then other title matches, then author matches. Both sites; `side` first.
 */
export function findBooks(query: string, side: Side, limit = 8): BookMatch[] {
  const q = normTitle(query);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const scored: { m: Omit<BookMatch, "href">; s: number }[] = [];
  for (const x of index()) {
    // at the start of a word ("man" isn't in Romans); a word under 4 letters must be whole ("art" isn't Arthur)
    const has = (field: string, w: string) => field.includes(w.length < 4 ? ` ${w} ` : ` ${w}`);
    const inTitle = words.every((w) => has(x.title, w));
    const inAuthor = q.length >= 3 && words.every((w) => has(x.author, w));
    if (!inTitle && !inAuthor) continue;
    const t = x.title.trim().replace(/^(the|a|an) /, "");
    // the whole title, less "The" or an author before a comma ("Plato, The Republic" for "republic"), first of all
    const exact = [t, normTitle(x.m.name.split(", ").pop() ?? "").replace(/^(the|a|an) /, "")].includes(q);
    let s = exact ? -1 : inTitle ? (t.startsWith(q) || x.title.trim().startsWith(q) ? 0 : words.every((w) => x.title.includes(` ${w} `)) ? 1 : 2) : 3;
    if (x.m.side !== side) s += 0.5; // this site's books first when equally good
    scored.push({ m: x.m, s });
  }
  scored.sort((a, b) => a.s - b.s || a.m.name.length - b.m.name.length);
  return scored.slice(0, limit).map(({ m }) => ({ ...m, href: readHref({ work: m.work, book: m.book, chapter: 1 }) }));
}
