/**
 * Landing pages for works and books (docs/seo-plan.md plan #4, "book and work landing pages"): /read/<work> and
 * /read/<work>/<book>, rendered on the server (src/app/read/(landing)/). Each holds only plain facts the catalog
 * already has: names, tradition and shelf, how many books and chapters, the versions and their languages, and the
 * notes written for them (shelf and book notes, WORK_NOTES, each version's own note). No written intros.
 *
 * Which address is a page (one rule, used by the routes, the sitemap and the chapters' breadcrumbs):
 *  - /read/<work>: every work of this site, except a work that is a single chapter (the Gospel of Thomas: all 114
 *    sayings on one page): there the page IS the chapter, so the address forwards to it.
 *  - /read/<work>/<book>: a book of a work with several books (/read/bible/jhn). A work of one book has its page at
 *    /read/<work> (the Quran, a novel), so /read/quran/quran forwards there.
 *  - The other site's work: forwards to its address there (as chapters and themes do). Anything else: a real 404.
 * Ids are matched exactly (as chapter addresses are: /read/BIBLE is a 404, not a copy).
 *
 * Plain functions (no React, no Next.js), so scripts/test-seo.mts can check them.
 */
import { booksOfWork, catalog, chapterTitle, sideOfWork, versionsForWork, WORK_NOTES, type BookEntry } from "./catalog";
import { getLanguage } from "./languages";
import { ORIGINS, SITE_SIDE, type Side } from "./site";
import type { Version } from "./schema";
import { hasHub, hubPath } from "./tradition-hubs";

export const workName = (work: string) => catalog.works.find((w) => w.id === work)?.name ?? work;
/** A work's name inside a sentence: "the Holy Bible", "the Quran"; a name that is a list or has a colon stays as it is
 * ("Hesiod and the Homeric Hymns", "Epictetus: The Discourses"). */
export function theWork(work: string): string {
  const name = workName(work);
  if (/^The /.test(name)) return `the ${name.slice(4)}`;
  return /:| and /.test(name) ? name : `the ${name}`;
}

/** How many chapters a list of books holds. */
export const chapterCount = (books: readonly BookEntry[]) => books.reduce((n, b) => n + (b.chapters ?? 0), 0);

/** A work whose whole text is one chapter (its page is that chapter). */
const isOneChapter = (books: readonly BookEntry[]) => books.length === 1 && books[0].chapters === 1;

/** The address of a work's page (null: it has none, its one chapter is the page). */
export function workLandingPath(work: string): string | null {
  const books = booksOfWork(work);
  if (!books.length || isOneChapter(books)) return null;
  return `/read/${work}`;
}

/** The address of a book's page: its own (/read/bible/jhn), its work's when the work is that one book, else null. */
export function bookLandingPath(work: string, book: string): string | null {
  const books = booksOfWork(work);
  if (!books.some((b) => b.id === book)) return null;
  return books.length === 1 ? workLandingPath(work) : `/read/${work}/${book}`;
}

export type Landing =
  | { kind: "work"; work: string; books: BookEntry[] }
  | { kind: "book"; work: string; book: BookEntry; books: BookEntry[] }
  /** Forward (permanent): to the page's own address, or the other site. */
  | { kind: "redirect"; to: string };

/** What /read/<work> or /read/<work>/<book> is on a site's side (null: a 404). */
export function resolveLanding(work: string, book?: string, side: Side = SITE_SIDE): Landing | null {
  const books = booksOfWork(work);
  if (!books.length) return null;
  const entry = book === undefined ? undefined : books.find((b) => b.id === book);
  if (book !== undefined && !entry) return null;
  const path = book === undefined ? `/read/${work}` : `/read/${work}/${book}`;
  if (sideOfWork(work) !== side) return { kind: "redirect", to: ORIGINS[sideOfWork(work)] + path };
  if (isOneChapter(books)) return { kind: "redirect", to: `/read/${work}/${books[0].id}/1` };
  if (!entry) return { kind: "work", work, books };
  if (books.length === 1) return { kind: "redirect", to: `/read/${work}` };
  return { kind: "book", work, book: entry, books };
}

/** Every landing page of a site: each work's (when it has one), then its books' (works with several books). */
export function landingPaths(side: Side): { path: string; work: string; book?: string }[] {
  const out: { path: string; work: string; book?: string }[] = [];
  for (const w of catalog.works) {
    if (sideOfWork(w.id) !== side) continue;
    const books = booksOfWork(w.id);
    const p = workLandingPath(w.id);
    if (!p) continue;
    out.push({ path: p, work: w.id });
    if (books.length > 1) for (const b of books) out.push({ path: `/read/${w.id}/${b.id}`, work: w.id, book: b.id });
  }
  return out;
}

/* ---------- the facts a page shows ---------- */

/**
 * Shelves that only regroup books already on an earlier shelf of their tradition (Christianity's Catholic canon: every
 * book of it is on the Old or New Testament or Apocrypha shelf). A page names the book's own shelves, not these:
 * Genesis is "on Christianity's Old Testament shelf", not "Old Testament and Old Testament".
 */
const REGROUPED: ReadonlySet<string> = (() => {
  const out = new Set<string>();
  for (const r of catalog.religions) {
    const seen = new Set<string>();
    for (const c of r.collections) {
      const books = c.items.filter((i) => i.work && i.status !== "coming-soon").map((i) => `${i.work}/${i.id}`);
      if (books.length && books.every((k) => seen.has(k))) out.add(`${r.id}/${c.id}`);
      for (const k of books) seen.add(k);
    }
  }
  return out;
})();

/** Where a list of books sits: each tradition (shelf) once, with its shelves in order. */
export function shelvesOf(books: readonly BookEntry[]): { religion: BookEntry["religion"]; collections: BookEntry["collection"][] }[] {
  const out: { religion: BookEntry["religion"]; collections: BookEntry["collection"][] }[] = [];
  for (const b of books) {
    // every shelf the book is on (1 Enoch: Christianity's Ethiopian canon and Judaism's books beyond the canon)
    for (const r of catalog.religions)
      for (const c of r.collections)
        if (!REGROUPED.has(`${r.id}/${c.id}`) && c.items.some((it) => it.work === b.work && it.id === b.id && it.status !== "coming-soon")) {
          let at = out.find((x) => x.religion.id === r.id);
          if (!at) out.push((at = { religion: r, collections: [] }));
          if (!at.collections.some((x) => x.id === c.id)) at.collections.push(c);
        }
  }
  return out;
}

/** "English, Spanish & French"; more than `max`: "13 languages". */
export function languageList(versions: readonly Version[], max = 3): string {
  const names = [...new Set(versions.map((v) => getLanguage(v.language).name))];
  if (names.length > max) return `${names.length} languages`;
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/** A version's year as the reader's credits show it ("1769"; a date before the common era: "400 BC"). */
export const versionYear = (v: Version) => v.yearNote ?? (v.year < 0 ? `${-v.year} BC` : String(v.year));

/**
 * The versions that have a book, by the offline-downloads index (/offline/index.json: "work/version" → its book
 * files). Without the index (it couldn't be read): every version of the work, and `known` false.
 */
export function versionsWithBook(work: string, book: string, offline: OfflineIndex | null): { versions: Version[]; known: boolean } {
  const all = versionsForWork(work);
  if (!offline) return { versions: all, known: false };
  const has = all.filter((v) => !!offline.texts[`${work}/${v.id}`]?.books?.[book]);
  // an index that knows none of them (a build without it): don't claim the book is in no version
  return has.length ? { versions: has, known: true } : { versions: all, known: false };
}
/** How many of a work's books each version has (null when the index doesn't know the work). */
export function versionBookCounts(work: string, books: readonly BookEntry[], offline: OfflineIndex | null): Record<string, number> | null {
  if (!offline) return null;
  const out: Record<string, number> = {};
  for (const v of versionsForWork(work)) out[v.id] = books.filter((b) => !!offline.texts[`${work}/${v.id}`]?.books?.[b.id]).length;
  return Object.values(out).some((x) => x > 0) ? out : null;
}
export type OfflineIndex ={ texts: Record<string, { bytes?: number; books?: Record<string, number> }> };

const n = (x: number) => x.toLocaleString("en-US");
const plural = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;

/** The page's <title> (without the site's name, which the layout adds). */
export function landingTitle(l: Exclude<Landing, { kind: "redirect" }>, versions: readonly Version[]): string {
  const langs = languageList(versions);
  if (l.kind === "book") return `${l.book.name} (${workName(l.work)}): ${plural(l.book.chapters ?? 0, "chapter")} in ${langs}`;
  const books = l.books.length > 1 ? `${plural(l.books.length, "book")}, ` : "";
  return `${workName(l.work)}: ${books}${plural(chapterCount(l.books), "chapter")} in ${langs}`;
}

/** The meta description: what it is and what's here, in about 155 characters. */
export function landingDescription(l: Exclude<Landing, { kind: "redirect" }>, versions: readonly Version[], siteName: string): string {
  const name = l.kind === "book" ? `${l.book.name} (${workName(l.work)})` : theWork(l.work);
  const books = l.kind === "work" && l.books.length > 1 ? `${plural(l.books.length, "book")}, ` : "";
  const chapters = plural(l.kind === "book" ? (l.book.chapters ?? 0) : chapterCount(l.books), "chapter");
  const shelf = shelvesOf(l.kind === "book" ? [l.book] : l.books)[0];
  const where = shelf ? ` from ${shelf.religion.name}` : "";
  // (an AI translation says so: "AI translation & Ge'ez", not "AI & Ge'ez")
  const abbrs = versions.map((v) => (v.kind === "ai" ? "AI translation" : v.abbr));
  const tries = [
    `Read ${name}${where} on ${siteName}: ${books}${chapters}, in ${abbrs.length > 1 ? `${abbrs.slice(0, -1).join(", ")} & ${abbrs[abbrs.length - 1]}` : (abbrs[0] ?? "")}. Free, no ads, no sign-up.`,
    `Read ${name}${where} on ${siteName}: ${books}${chapters}, in ${plural(versions.length, "version")} (${languageList(versions)}). Free, no ads, no sign-up.`,
    `Read ${name} on ${siteName}: ${books}${chapters}, in ${plural(versions.length, "version")}. Free, no ads.`,
  ];
  return tries.find((d) => d.length <= 160) ?? tries[tries.length - 1];
}

/**
 * The short intro: plain facts only. "John is a book of the Holy Bible, in Christianity's New Testament. 21 chapters,
 * in 26 versions in 13 languages."
 */
/**
 * `known`: (a book's page) `versions` are the ones that have this book; false: they're the work's (the offline index
 * couldn't be read), and the intro says so instead of claiming the book is in each.
 */
export function landingIntro(l: Exclude<Landing, { kind: "redirect" }>, versions: readonly Version[], siteName: string, known = true): string {
  const langs = languageList(versions, 4);
  const vs = `${plural(versions.length, "version")}${versions.length > 1 ? ` in ${langs}` : ` (${langs})`}`;
  if (l.kind === "book") {
    const shelf = shelvesOf([l.book])[0];
    const where = shelf ? `, on ${shelf.religion.name}'s ${shelf.collections.map((c) => c.name).join(" and ")} shelf` : "";
    const head = `${l.book.name} is a book of ${theWork(l.work)}${where}: ${plural(l.book.chapters ?? 0, "chapter")}`;
    return known ? `${head}, here in ${vs}.` : `${head}. ${siteName} has ${vs} of ${theWork(l.work)}.`;
  }
  const shelves = shelvesOf(l.books);
  const where = shelves.length ? ` Shelved under ${shelves.map((s) => `${s.religion.name} (${s.collections.map((c) => c.name).join(", ")})`).join(" and ")}.` : "";
  const size = l.books.length > 1 ? `${plural(l.books.length, "book")} and ${plural(chapterCount(l.books), "chapter")}` : plural(chapterCount(l.books), "chapter");
  return `${workName(l.work)} on ${siteName}: ${size}, in ${vs}.${where}`;
}

/**
 * The notes the catalog has for a page (each once): the work's note, the tradition's intro (a work's page), the
 * shelf's note (a book's page, or a work whose books are all on one shelf: a note about the Ethiopian canon's shelf
 * doesn't describe the whole Bible), the book's own note.
 */
export function landingNotes(l: Exclude<Landing, { kind: "redirect" }>): string[] {
  const notes: string[] = [];
  if (WORK_NOTES[l.work]) notes.push(WORK_NOTES[l.work]);
  const shelves = shelvesOf(l.kind === "book" ? [l.book] : l.books);
  const oneShelf = l.kind === "book" || shelves.reduce((n, s) => n + s.collections.length, 0) === 1;
  for (const s of shelves) {
    if (s.religion.intro && l.kind === "work") notes.push(s.religion.intro);
    if (oneShelf) for (const c of s.collections) if (c.note) notes.push(c.note);
  }
  if (l.kind === "book") {
    for (const r of catalog.religions)
      for (const c of r.collections) for (const it of c.items) if (it.work === l.work && it.id === l.book.id && it.note) notes.push(it.note);
  } else if (l.books.length === 1) {
    for (const r of catalog.religions)
      for (const c of r.collections) for (const it of c.items) if (it.work === l.work && it.id === l.books[0].id && it.note) notes.push(it.note);
  }
  return [...new Set(notes)];
}

/** A chapter's link label in the grid's title ("Psalm 23", "Surah 2"). */
export const chapterLabel = (b: BookEntry, c: number) => chapterTitle(b, c, b.id);

/** The structured-data breadcrumb of a work's, a book's or a chapter's page: the site, the work, the book, the chapter. */
export function landingCrumbs(o: { work: string; book?: string; chapterName?: string; chapterUrl?: string }, siteName: string, origin: string): { name: string; item: string }[] {
  const crumbs = [{ name: siteName, item: `${origin}/` }];
  // the tradition's own page (/traditions/<id>), when the work's first shelf has one
  const books = booksOfWork(o.work);
  const shelf = shelvesOf(o.book ? books.filter((x) => x.id === o.book) : books)[0];
  if (shelf && hasHub(shelf.religion.id, sideOfWork(o.work))) crumbs.push({ name: shelf.religion.name, item: origin + hubPath(shelf.religion.id) });
  const w = workLandingPath(o.work);
  if (w) crumbs.push({ name: workName(o.work), item: origin + w });
  if (o.book) {
    const b = bookLandingPath(o.work, o.book);
    const entry = booksOfWork(o.work).find((x) => x.id === o.book);
    if (b && b !== w && entry) crumbs.push({ name: entry.name, item: origin + b });
  }
  if (o.chapterName && o.chapterUrl) crumbs.push({ name: o.chapterName, item: o.chapterUrl });
  return crumbs;
}
