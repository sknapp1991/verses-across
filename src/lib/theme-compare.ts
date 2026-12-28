/**
 * Compare on a theme (the owner, Dec 28: "read a text of one religion about a certain theme, and then other religions'
 * works side by side according to that theme"; and "building it out within the texts too ... so someone can further
 * deep dive within a specific faith/text"). Pure helpers, no React (scripts/test-theme-compare.mts tests them):
 *
 *   ?with=christianity,hinduism   on /themes/<id>: the 2 or 3 traditions lined up row by row (theme-compare.tsx)
 *   /themes/<id>/<tradition>      every passage of one tradition on the theme, grouped by its shelves in catalog order
 *   /side-by-side?a=<ref>&b=<ref>[&c=<ref>][&theme=<id>]   the passages' whole chapters next to each other
 *   refs.json (scripts/themes/build.py: "<ref>" -> [theme ids]) is the reverse index the reader's verse menu reads
 *
 * A ref is the themes' own form, "bible/mat/6:14" (work/book/chapter:verse); the side-by-side page also takes one
 * without a verse ("bible/mat/6"), which is how a column is written back after its chapter changes.
 */
import { catalog, findBook } from "./catalog";
import { passageRef } from "./passage-ref";

/** The most traditions lined up at once (three columns still read on a computer; a phone stacks them). */
export const MAX_COMPARE = 3;
/** Rows shown at first in compare mode, the rest behind "N more" (my brother: little scrolling). */
export const COMPARE_ROWS = 3;
/** A tradition gets its own page on a theme (and the link to it) from this many passages. */
export const DEEP_MIN = 3;
/** ...and is offered to search engines from this many (more than the theme page itself shows of it). */
export const DEEP_INDEX_MIN = 6;

/** The traditions chosen in an address's query (`?with=a,b`), kept only if the theme has them: in order, no repeats, at most 3. */
export function parseWith(search: string, available: readonly string[]): string[] {
  const raw = new URLSearchParams(search.charAt(0) === "?" ? search.slice(1) : search).get("with");
  if (!raw) return [];
  const ok = new Set(available);
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim().toLowerCase();
    if (id && ok.has(id) && out.indexOf(id) < 0) out.push(id);
    if (out.length === MAX_COMPARE) break;
  }
  return out;
}

/** The query with `with` set to these traditions (or taken out when none), every other parameter kept as it was. */
export function writeWith(search: string, ids: readonly string[]): string {
  const p = new URLSearchParams(search.charAt(0) === "?" ? search.slice(1) : search);
  if (ids.length) p.set("with", ids.join(","));
  else p.delete("with");
  // (commas stay commas: "?with=christianity,hinduism" is the address people share)
  const q = p.toString().replace(/%2C/gi, ",");
  return q ? `?${q}` : "";
}

/** Choosing a chip: on adds it (the oldest drops out past the limit), off takes it away. */
export function toggleWith(current: readonly string[], id: string): string[] {
  if (current.indexOf(id) >= 0) return current.filter((x) => x !== id);
  const next = [...current, id];
  return next.length > MAX_COMPARE ? next.slice(next.length - MAX_COMPARE) : next;
}

export type CompareCell<P> = { trad: string; name: string; passage: P | null };

/**
 * Row by row: each tradition's 1st passage side by side, then each one's 2nd, and so on (each tradition's own order:
 * its chosen classics first, where a review picked them, then the closest to the theme). A tradition with fewer passages leaves its cell empty (null) in the later rows.
 */
export function pairRows<P>(traditions: readonly { id: string; name: string; passages: readonly P[] }[], ids: readonly string[]): CompareCell<P>[][] {
  const chosen = ids.map((id) => traditions.find((t) => t.id === id)).filter((t): t is (typeof traditions)[number] => !!t);
  const n = chosen.reduce((m, t) => Math.max(m, t.passages.length), 0);
  const rows: CompareCell<P>[][] = [];
  for (let i = 0; i < n; i++) rows.push(chosen.map((t) => ({ trad: t.id, name: t.name, passage: i < t.passages.length ? t.passages[i] : null })));
  return rows;
}

/**
 * How the rows stand on chosen passages (a tradition's classics, picked in a review: data/themes-curation.json pins,
 * first in its list): `all` the leading rows whose every cell is a chosen passage (the note then says "rows 1 to N"),
 * `some` the rows with at least one.
 */
export function chosenRows<P extends { chosen?: boolean }>(rows: readonly CompareCell<P>[][]): { all: number; some: number } {
  let all = 0;
  while (all < rows.length && rows[all].every((c) => !!c.passage && !!c.passage.chosen)) all++;
  return { all, some: rows.filter((r) => r.some((c) => !!c.passage && !!c.passage.chosen)).length };
}

/** A query value for a ref, with its slashes and colon left readable ("bible/mat/6:14"). */
const refParam = (ref: string) => encodeURIComponent(ref).replace(/%2F/gi, "/").replace(/%3A/gi, ":");

const SLOTS = ["a", "b", "c"] as const;

/** The side-by-side page for these passages (2 or 3; the first three kept), from a theme when `theme` is given. */
export function sideBySideHref(refs: readonly string[], theme?: string): string {
  const parts = refs.slice(0, SLOTS.length).map((r, i) => `${SLOTS[i]}=${refParam(r)}`);
  if (theme) parts.push(`theme=${encodeURIComponent(theme)}`);
  return `/side-by-side?${parts.join("&")}`;
}

export type SideRef = {
  /** The ref as given (verse kept, if any). */
  ref: string;
  work: string;
  book: string;
  chapter: number;
  /** The verse to light ("14", "18a"), if any. */
  verse?: string;
  /** "Matthew 6:14" */
  label: string;
  /** "Matthew" */
  bookName: string;
  /** The tradition (catalog religion) the book sits under: the theme's tradition ids are the same ids. */
  trad: string;
  tradName: string;
};

const REF = /^([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9._-]*)\/(\d{1,4})(?::(\d{1,4}[a-z]{0,2}))?$/;

/** One ref checked against the catalog (an unknown book, or a chapter the book hasn't got, is null). */
export function parseSideRef(ref: string): SideRef | null {
  const m = REF.exec(ref.trim());
  if (!m) return null;
  const [, work, book, ch, verse] = m;
  const chapter = Number(ch);
  const entry = findBook(work, book);
  if (!entry || chapter < 1 || (entry.chapters && chapter > entry.chapters)) return null;
  return {
    ref: `${work}/${book}/${chapter}${verse ? `:${verse}` : ""}`,
    work,
    book,
    chapter,
    verse: verse || undefined,
    label: passageRef({ work, book, chapter }, verse || undefined),
    bookName: entry.name,
    trad: entry.religion.id,
    tradName: entry.religion.name,
  };
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** The side-by-side page's query: 2 or 3 good refs (null otherwise) and the theme it came from (an id, unchecked here). */
export function parseSideBySide(q: Record<string, string | string[] | undefined>): { refs: SideRef[]; theme?: string } | null {
  const refs: SideRef[] = [];
  for (const s of SLOTS) {
    const v = first(q[s]);
    if (!v) continue;
    const r = parseSideRef(v);
    if (r) refs.push(r);
  }
  if (refs.length < 2) return null;
  const t = first(q.theme);
  return { refs, theme: t && /^[a-z0-9-]{1,60}$/.test(t) ? t : undefined };
}

/** A column's ref after its chapter changed (no verse: there's nothing to light in another chapter). */
export const chapterRefOf = (r: { work: string; book: string; chapter: number }) => `${r.work}/${r.book}/${r.chapter}`;

/** The theme page's address with these traditions chosen (`#th-compare`: the Compare control, when only one is). */
export function themeCompareHref(theme: string, trads: readonly string[]): string {
  const q = writeWith("", trads);
  return `/themes/${theme}${q}${trads.length === 1 ? "#th-compare" : ""}`;
}

/** A tradition's own page on a theme. */
export const deepDiveHref = (theme: string, trad: string) => `/themes/${theme}/${trad}`;
/** Whether a tradition has enough passages on a theme for a page of its own. */
export const hasDeepDive = (passages: number) => passages >= DEEP_MIN;

/**
 * The reader's verse menu: the themes this verse is one of the passages of (refs.json), each with the address that
 * opens it with this verse's tradition chosen. Themes not in `known` (another site's, or gone) are left out.
 */
export function themesForVerse(
  refs: Record<string, readonly string[]>,
  ref: string,
  known: readonly { id: string; name: string; side?: string }[],
): { id: string; name: string; side: string; href: string }[] {
  const ids = refs[ref];
  if (!ids || !ids.length) return [];
  const m = REF.exec(ref);
  const trad = m ? findBook(m[1], m[2])?.religion.id : undefined;
  const out: { id: string; name: string; side: string; href: string }[] = [];
  for (const id of ids) {
    const t = known.find((x) => x.id === id);
    if (t) out.push({ id, name: t.name, side: t.side ?? "scriptures", href: themeCompareHref(id, trad ? [trad] : []) });
  }
  return out;
}

/* ---- a tradition's own page on a theme: its passages grouped by its shelves ---- */

/** Where each book sits in the catalog (religion, shelf, book), so groups and passages follow the tradition's own order. */
let order: Map<string, { shelf: number; item: number; collection: { id: string; name: string; about?: string } }> | null = null;
function catalogOrder() {
  if (order) return order;
  order = new Map();
  let shelf = 0;
  let item = 0;
  for (const r of catalog.religions)
    for (const c of r.collections) {
      shelf++;
      for (const it of c.items) {
        item++;
        // the first shelf a book stands on is its home (the same rule as findBook)
        const key = `${it.work ?? ""}/${it.id}`;
        if (it.work && !order.has(key)) order.set(key, { shelf, item, collection: { id: c.id, name: c.name, about: c.about } });
      }
    }
  return order;
}

export type DeepGroup<P> = {
  /** The shelf's id and name ("New Testament", "Upanishads"), and its one neutral line from the catalog, if it has one. */
  id: string;
  name: string;
  about?: string;
  /** The books on this shelf that have passages, in order, each with its passages in reading order. */
  books: { work: string; book: string; name: string; passages: P[] }[];
};

const verseNum = (v: string) => {
  const m = /^(\d+)([a-z]*)/.exec(v);
  return m ? Number(m[1]) + (m[2] ? m[2].charCodeAt(0) / 1000 : 0) : 0;
};

/**
 * A tradition's passages on a theme grouped as its texts are shelved (the Bible: Old Testament, New Testament; Hinduism:
 * Vedas, Upanishads, the Gita…), shelves and books in catalog order, passages in reading order (chapter, verse). A
 * ref the catalog doesn't know goes last, in a group of its own.
 */
export function groupByShelf<P extends { ref: string }>(passages: readonly P[]): DeepGroup<P>[] {
  const ord = catalogOrder();
  const keyed = passages.map((p) => {
    const m = /^([^/]+)\/([^/]+)\/(\d+):(.+)$/.exec(p.ref);
    const work = m ? m[1] : "";
    const book = m ? m[2] : "";
    const at = ord.get(`${work}/${book}`);
    return { p, work, book, chapter: m ? Number(m[3]) : 0, verse: m ? verseNum(m[4]) : 0, at };
  });
  keyed.sort(
    (a, b) =>
      (a.at ? a.at.shelf : 1e9) - (b.at ? b.at.shelf : 1e9) ||
      (a.at ? a.at.item : 1e9) - (b.at ? b.at.item : 1e9) ||
      a.chapter - b.chapter ||
      a.verse - b.verse,
  );
  const groups: DeepGroup<P>[] = [];
  for (const k of keyed) {
    const gid = k.at ? k.at.collection.id : "other";
    let g = groups.length ? groups[groups.length - 1] : undefined;
    if (!g || g.id !== gid) {
      g = { id: gid, name: k.at ? k.at.collection.name : "Other texts", ...(k.at?.collection.about ? { about: k.at.collection.about } : {}), books: [] };
      groups.push(g);
    }
    let b = g.books.length ? g.books[g.books.length - 1] : undefined;
    if (!b || b.work !== k.work || b.book !== k.book) {
      b = { work: k.work, book: k.book, name: findBook(k.work, k.book)?.name ?? k.book, passages: [] };
      g.books.push(b);
    }
    b.passages.push(k.p);
  }
  return groups;
}

/**
 * Which of a chapter's verses to light for a passage's verse ("14", "18a"): the verse itself, else the one whose range
 * covers it ("to": "16"), else the same number without its letter; -1 when the chapter hasn't got it. A continuation
 * slot (`cont`, a verse printed inside another) is skipped: its words are in the verse it points to.
 */
export function verseIndexFor(verses: readonly { v: string; to?: string; cont?: string }[], target: string): number {
  let i = -1;
  for (let k = 0; k < verses.length; k++) if (verses[k].v === target && !verses[k].cont) return k;
  const n = parseInt(target, 10);
  if (!(n > 0)) return -1;
  for (let k = 0; k < verses.length && i < 0; k++) {
    const x = verses[k];
    if (x.cont) continue;
    const from = parseInt(x.v, 10);
    const to = x.to && x.to.indexOf(":") < 0 ? parseInt(x.to, 10) : from;
    if (from <= n && n <= to) i = k;
  }
  return i;
}
