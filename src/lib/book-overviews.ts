/**
 * Book overviews (roadmap ST "AI-written book introductions (labelled)"; Skylar and my brother, Dec 23: "the page for
 * the books themselves with an overview"): a short, sourced introduction on a book's own page (landing-page.tsx),
 * above its chapters. One file per book, data/book-overviews/<work>/<book>.json, listed in book-overviews-data.ts and
 * checked by scripts/check-book-overviews.mts (every chapter range and verse exists, the fields are there, the word
 * budget holds).
 *
 * The voice: plain and neutral across traditions. What a tradition says about its own book ("tradition") is kept apart
 * from what historians think ("historians"), and neither is ranked. Every claim leans on a named source ("sources").
 *
 * Honest sources: each source says whether it was actually opened and read ("opened"). The page lists those as
 * "Sources" and the rest as "For further reading"; the check script requires at least one opened source beyond the
 * text itself.
 *
 * Publishing: every overview is public unless it says "draft": true. Whether a second reader has checked it against
 * its sources (authoring.checkedBy) is said under the overview either way.
 *
 * Quotes: every phrase in double quotes anywhere in the prose must be inside one of "quotes", each of which names a
 * verse of our own texts that holds those words (the check script reads the verse).
 */
import { findBook, serverReadHref, type BookEntry } from "./catalog";
import { bookLandingPath } from "./landing";

export type OverviewLink = { work: string; book: string; chapter?: number; verse?: string };

export type BookOverview = {
  work: string;
  book: string;
  /** true: not shown anywhere on the site. */
  draft?: boolean;
  authoring: {
    by: "ai";
    /** Who read it against its sources: null until a second reader has. */
    checkedBy: string | null;
    checkedOn: string | null;
  };
  /** 2-3 plain sentences: what it is. */
  summary: string;
  /** What the tradition says: its traditional author, setting and standing. */
  tradition: string;
  /** What historians think: dating and authorship, with their uncertainty. */
  historians: string;
  /** Where a first-time reader could begin: a chapter or verses of this book ("1", "3:1-21"), and why. */
  start: { ref: string; why: string };
  /** The verses behind every double-quoted phrase above: the words as our text has them, and where. */
  quotes?: { text: string; work: string; book: string; chapter: number; verse: string }[];
  /** Sections as ranges in this book: "1-11", "1:1-18", "25:19-36:43". */
  outline: { range: string; title: string }[];
  /** Key passages in this book: "3:16", "1:1-5"; label overrides "<Book> <ref>" (the Dhammapada's verses run on). */
  passages: { ref: string; label?: string; why: string }[];
  themes: string[];
  /** ref: a reference entry's slug (public/ref/index.json), linked once the /ref pages are public (ref.ts REF_PUBLIC). */
  people: { name: string; ref?: string }[];
  places: { name: string; ref?: string }[];
  /** name overrides the link's own ("6. Bhishma Parva 25" reads better as "Mahabharata, Bhishma Parva, section 25"). */
  readNext: { link: OverviewLink; name?: string; why: string }[];
  /**
   * kind: "text" the book itself; "public-domain" an old source; "modern" a recent work. opened: read for this overview,
   * its claims checked against it (listed as "Sources"); false: named for further reading only, nothing rests on it.
   */
  sources: { title: string; kind: "text" | "public-domain" | "modern"; opened: boolean; link?: OverviewLink; url?: string }[];
};

/** "3", "3:16" → chapter and verse; null when it isn't one. */
function point(s: string): { c: number; v?: number } | null {
  const m = /^(\d+)(?::(\d+))?$/.exec(s.trim());
  return m ? { c: Number(m[1]), v: m[2] ? Number(m[2]) : undefined } : null;
}

/**
 * A range or reference in one book: "1-11" (chapters), "3:16", "1:1-5" (verses), "25:19-36:43" (across chapters).
 * null when it doesn't parse. (No lookbehind: Safari 15.6.)
 */
export function parseSpan(s: string): { from: { c: number; v?: number }; to: { c: number; v?: number } } | null {
  const [a, b, extra] = s.split("-");
  if (extra !== undefined) return null;
  const from = point(a);
  if (!from) return null;
  if (b === undefined) return { from, to: from };
  // "1:1-5": the end is a verse of the same chapter
  const to = from.v !== undefined && /^\d+$/.test(b.trim()) ? { c: from.c, v: Number(b) } : point(b);
  if (!to || (from.v === undefined) !== (to.v === undefined)) return null;
  if (to.c < from.c || (to.c === from.c && (to.v ?? 0) < (from.v ?? 0))) return null;
  return { from, to };
}

/** "Chapters 1-11", "Chapter 21", "1:1-18", "25:19-36:43": how an outline range reads. */
function spanLabel(range: string): string {
  const p = parseSpan(range);
  if (!p) return range;
  if (p.from.v !== undefined) return range;
  return p.from.c === p.to.c ? `Chapter ${p.from.c}` : `Chapters ${p.from.c}-${p.to.c}`;
}

const hrefOf = (l: OverviewLink) => serverReadHref({ work: l.work, book: l.book, chapter: l.chapter ?? 1 }, undefined, l.verse);
/** A book's own page (landing.ts: /read/<work> for a work of one book), or its first chapter when it has none. */
const bookPageHref = (work: string, book: string) => bookLandingPath(work, book) ?? hrefOf({ work, book });
function linkName(l: OverviewLink): string {
  const b = findBook(l.work, l.book);
  const name = b?.name ?? l.book;
  if (!l.chapter) return name;
  return l.verse ? `${name} ${l.chapter}:${l.verse}` : `${b?.chapterName ?? name} ${l.chapter}`;
}

export type OverviewView = {
  name: string;
  checked: boolean;
  summary: string;
  /** The summary's first sentence, and the rest (a phone in Simple mode starts with the first). */
  lead: string;
  rest: string;
  start: { href: string; label: string; why: string };
  tradition: string;
  historians: string;
  outline: { range: string; href: string; label: string; title: string }[];
  passages: { ref: string; href: string; label: string; why: string }[];
  themes: string[];
  people: { name: string; href?: string }[];
  places: { name: string; href?: string }[];
  readNext: { href: string; name: string; why: string }[];
  sources: { title: string; kind: BookOverview["sources"][number]["kind"]; href?: string }[];
  furtherReading: { title: string; kind: BookOverview["sources"][number]["kind"]; href?: string }[];
};

/** The first sentence and the rest. (No lookbehind: Safari 15.6.) */
export function splitSummary(s: string): { lead: string; rest: string } {
  const m = /^[\s\S]*?[.?]["\u201d)]*(?=\s+["\u201c(]?[A-Z0-9]|\s*$)/.exec(s);
  const lead = m ? m[0] : s;
  return { lead, rest: s.slice(lead.length).trim() };
}

/** Everything the page draws, with its addresses worked out (book-overview.tsx; the same on the server and in a draft). */
export function overviewView(o: BookOverview, refPublic: boolean): OverviewView {
  const book: BookEntry | undefined = findBook(o.work, o.book);
  const name = book?.name ?? o.book;
  const at = (range: string) => {
    const p = parseSpan(range);
    return hrefOf({ work: o.work, book: o.book, chapter: p?.from.c ?? 1, verse: p?.from.v !== undefined ? String(p.from.v) : undefined });
  };
  const source = (s: BookOverview["sources"][number]) => ({
    title: s.title,
    kind: s.kind,
    href: s.link ? (s.link.chapter ? hrefOf(s.link) : bookPageHref(s.link.work, s.link.book)) : s.url,
  });
  const entry = (x: { name: string; ref?: string }) => ({ name: x.name, href: refPublic && x.ref ? `/ref/${x.ref}` : undefined });
  return {
    name,
    checked: !!o.authoring.checkedBy,
    summary: o.summary,
    ...splitSummary(o.summary),
    start: { href: at(o.start.ref), label: `${name} ${o.start.ref}`, why: o.start.why },
    tradition: o.tradition,
    historians: o.historians,
    outline: o.outline.map((s) => ({ range: s.range, href: at(s.range), label: spanLabel(s.range), title: s.title })),
    passages: o.passages.map((p) => ({ ref: p.ref, href: at(p.ref), label: p.label ?? `${name} ${p.ref}`, why: p.why })),
    themes: o.themes,
    people: o.people.map(entry),
    places: o.places.map(entry),
    readNext: o.readNext.map((r) => ({
      href: r.link.chapter ? hrefOf(r.link) : bookPageHref(r.link.work, r.link.book),
      name: r.name ?? linkName(r.link),
      why: r.why,
    })),
    sources: o.sources.filter((s) => s.opened).map(source),
    furtherReading: o.sources.filter((s) => !s.opened).map(source),
  };
}

/** The words an overview puts on the page (its budget: about 450; scripts/check-book-overviews.mts). */
export function overviewWords(o: BookOverview): number {
  const parts = [
    o.summary,
    o.tradition,
    o.historians,
    o.start?.why ?? "",
    ...o.outline.map((s) => s.title),
    ...o.passages.map((p) => p.why),
    ...o.themes,
    ...o.people.map((p) => p.name),
    ...o.places.map((p) => p.name),
    ...o.readNext.map((r) => r.why),
  ];
  return parts.join(" ").split(/\s+/).filter(Boolean).length;
}
