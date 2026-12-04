/**
 * Classic Bible commentaries (ROADMAP ST3): the verse-by-verse Commentary panel in the reader
 * (src/components/commentary-panel.tsx) and the private-lab page /commentary (src/components/commentary.tsx).
 *
 * Sources (LICENSES.md, "Classic Bible commentaries" and "Matthew Henry's Concise Commentary"):
 *   clarke  Adam Clarke, whole Bible            public domain; Wikisource's transcription (its edits CC BY-SA 4.0)
 *   barnes  Albert Barnes, New Testament         public domain
 *   mhc     Matthew Henry, the full Exposition   CCEL's edition: shown only once CCEL gives permission
 *   jfb     Jamieson, Fausset & Brown            CCEL's edition: the same
 *   mhcc    Matthew Henry's Concise Commentary   CCEL's edition: the private lab only, until then
 * The four big ones are kept in R2 one chapter per file (scripts/upload-commentary.ts, served by /api/commentary);
 * data/commentary/manifest.json (committed, written by that script) lists the books, chapters and introductions each
 * has. The Concise is the older static set in public/commentary/mhc/<book>.json (one file per book).
 *
 * Each chapter is a list of notes: { verses: "4-7" | "12" | "1-3,5" | "" (the chapter's overview), text, title? }
 * with paragraphs separated by a blank line; a book's introduction is a separate file.
 */
import manifest from "../../data/commentary/manifest.json";

/** One note: the verses it covers ("4-7", "12", or "" for the chapter's overview), its paragraphs ("\n\n") and the
 *  section title it opens with, if any. */
export type CommentaryNote = { verses: string; text: string; title?: string };
export type CommentaryBook = { intro?: string; chapters: Record<string, CommentaryNote[]> };

/**
 * CCEL permission (Matthew Henry, JFB and the Concise are CCEL's transcriptions; LICENSES.md): flip to true once CCEL
 * says yes, upload mhc and jfb (`npx tsx scripts/upload-commentary.ts mhc jfb`), and they show in the reader's picker.
 */
export const CCEL_PERMISSION = false;

export type CommentaryId = "clarke" | "barnes" | "mhc" | "jfb" | "mhcc";
export type CommentaryInfo = {
  id: CommentaryId;
  /** Short name for the picker. */
  short: string;
  title: string;
  author: string;
  /** The author's dates and church, for "who is this". */
  about: string;
  /** When the commentary was published. */
  date: string;
  /** "Old and New Testaments" / "New Testament only". */
  covers: string;
  /** Text from CCEL's edition: held until CCEL's permission (CCEL_PERMISSION). */
  ccel: boolean;
  /** Where the text is kept: R2 per chapter, or the older static per-book files (the Concise). */
  store: "r2" | "static";
  /** The credit line, as parts: plain text and links. */
  credit: (string | { text: string; href: string })[];
};

const CROSSWIRE = (mod: string) => ({ text: "the CrossWire Bible Society's SWORD module", href: `https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=${mod}` });
const CCEL_CREDIT = "text from the Christian Classics Ethereal Library's transcription (ccel.org)";

export const COMMENTARIES: CommentaryInfo[] = [
  {
    id: "clarke",
    short: "Adam Clarke",
    title: "Commentary and Critical Notes on the Bible",
    author: "Adam Clarke",
    about: "Adam Clarke (c. 1760–1832), a Methodist minister and scholar of languages in Britain.",
    date: "1810–1826",
    covers: "Old and New Testaments",
    ccel: false,
    store: "r2",
    credit: [
      "Public domain. Text from ",
      { text: "Wikisource's transcription", href: "https://en.wikisource.org/wiki/Commentary_and_critical_notes_on_the_Bible" },
      " (Wikisource's edits: ",
      { text: "CC BY-SA 4.0", href: "https://creativecommons.org/licenses/by-sa/4.0/" },
      "), via ",
      CROSSWIRE("Clarke"),
      " (Clarke 2.0).",
    ],
  },
  {
    id: "barnes",
    short: "Albert Barnes",
    title: "Notes on the New Testament",
    author: "Albert Barnes",
    about: "Albert Barnes (1798–1870), an American Presbyterian minister in Philadelphia.",
    date: "1832–1853",
    covers: "New Testament only",
    ccel: false,
    store: "r2",
    credit: ["Public domain. From ", CROSSWIRE("Barnes"), " (Barnes 1.1)."],
  },
  {
    id: "mhc",
    short: "Matthew Henry",
    title: "An Exposition of the Old and New Testaments",
    author: "Matthew Henry",
    about: "Matthew Henry (1662–1714), a Nonconformist minister in England, born in Wales; Romans to Revelation were finished by other ministers after his death.",
    date: "1706–1721",
    covers: "Old and New Testaments",
    ccel: true,
    store: "r2",
    credit: ["Public domain; ", CCEL_CREDIT, ", via ", CROSSWIRE("MHC"), " (MHC 2.2)."],
  },
  {
    id: "jfb",
    short: "Jamieson, Fausset & Brown",
    title: "Commentary Critical and Explanatory on the Whole Bible",
    author: "Robert Jamieson, A. R. Fausset and David Brown",
    about: "Robert Jamieson, Andrew Robert Fausset and David Brown, Scottish and Irish ministers of the 1800s.",
    date: "1871",
    covers: "Old and New Testaments",
    ccel: true,
    store: "r2",
    credit: ["Public domain; ", CCEL_CREDIT, ", via ", CROSSWIRE("JFB"), " (JFB 3.0)."],
  },
  {
    id: "mhcc",
    short: "Matthew Henry (concise)",
    title: "Concise Commentary on the Whole Bible",
    author: "Matthew Henry",
    about: "Matthew Henry (1662–1714), a Nonconformist minister; this concise version is a later abridgement of his commentary by other hands.",
    date: "1706–1714 (abridged later)",
    covers: "Old and New Testaments",
    ccel: true,
    store: "static",
    credit: ["Public domain; ", CCEL_CREDIT, ", via ", CROSSWIRE("MHCC"), " (MHCC)."],
  },
];

export const commentaryInfo = (id: string) => COMMENTARIES.find((c) => c.id === id);

/** Shown to everyone: public domain, or CCEL's editions once CCEL has said yes. */
export const isPublished = (c: CommentaryInfo, ccelOk = CCEL_PERMISSION) => !c.ccel || ccelOk;

export type CommentaryManifest = Record<string, { v: string; files: number; bytes: number; books: Record<string, [chapters: number, intro: 0 | 1]> }>;
const MANIFEST = manifest as unknown as CommentaryManifest;
export const commentaryManifest = () => MANIFEST;

/** Bible books with Old/New Testament numbering (the Concise covers all 66; its file names are the site's book ids). */
const OT_NT = new Set(
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(
    " ",
  ),
);

/** Whether a commentary has notes for this book (R2 ones: in the manifest; so not before they are uploaded). */
export function covers(c: CommentaryInfo, book: string, m: CommentaryManifest = MANIFEST): boolean {
  if (c.store === "static") return OT_NT.has(book);
  return !!m[c.id]?.books[book];
}

/** Whether a book's introduction file exists. */
export function hasIntro(c: CommentaryInfo, book: string, m: CommentaryManifest = MANIFEST): boolean {
  if (c.store === "static") return true; // (inside the book's file: shown when it has one)
  return m[c.id]?.books[book]?.[1] === 1;
}

/**
 * The commentaries to offer for a book, in the picker's order. `lab`: the founder-gated lab page, which also shows the
 * Concise (as it has since Nov 26) before CCEL's permission.
 */
export function commentariesFor(work: string, book: string, opts: { lab?: boolean; ccelOk?: boolean; m?: CommentaryManifest } = {}): CommentaryInfo[] {
  if (work !== "bible" || !OT_NT.has(book)) return [];
  return COMMENTARIES.filter((c) => (isPublished(c, opts.ccelOk) || (opts.lab && c.store === "static")) && covers(c, book, opts.m));
}

/** The verse menu's "Commentary" entry: a Bible book (39 + 27) that at least one shown commentary covers. */
export const hasCommentary = (work: string, book: string) => commentariesFor(work, book).length > 0;

/** Ids the /api/commentary route serves: R2 ones that are published. */
export const servedIds = (ccelOk = CCEL_PERMISSION) => COMMENTARIES.filter((c) => c.store === "r2" && isPublished(c, ccelOk)).map((c) => c.id);

/* ---------- loading ---------- */

/** The server has no such file (404): not the same as offline. */
export const MISSING = "missing" as const;
const cache = new Map<string, Promise<unknown>>();
/**
 * JSON; MISSING when the server says there is no such file (kept: it won't appear by asking again); null when it
 * couldn't load (offline, a server error, a broken file: not kept, so "try again" really tries again).
 */
function getJson<T>(url: string): Promise<T | typeof MISSING | null> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.json() : r.status === 404 ? MISSING : null))
      .catch(() => null);
    cache.set(url, p);
    void p.then((d) => {
      if (d === null) cache.delete(url);
    });
  }
  return p as Promise<T | typeof MISSING | null>;
}

/** The address of a chapter's notes, or of a book's introduction (`chapter` "intro"). */
export function commentaryUrl(id: string, book: string, chapter: number | "intro", m: CommentaryManifest = MANIFEST): string {
  const v = m[id]?.v;
  return `/api/commentary/${id}/${book}/${chapter}.json${v ? `?v=${v}` : ""}`;
}

/** A chapter's notes (MISSING: the server has none for it; null: couldn't load). */
export async function loadChapterNotes(c: CommentaryInfo, book: string, chapter: number): Promise<CommentaryNote[] | typeof MISSING | null> {
  if (c.store === "static") {
    const b = await getJson<CommentaryBook>(`/commentary/mhc/${book}.json`);
    return b && b !== MISSING ? (b.chapters[String(chapter)] ?? []) : b;
  }
  return getJson<CommentaryNote[]>(commentaryUrl(c.id, book, chapter));
}

/** A book's introduction ("" when it has none; null: couldn't load). */
export async function loadIntro(c: CommentaryInfo, book: string): Promise<string | null> {
  if (c.store === "static") {
    const b = await getJson<CommentaryBook>(`/commentary/mhc/${book}.json`);
    return b === MISSING ? "" : b ? (b.intro ?? "") : null;
  }
  if (!hasIntro(c, book)) return "";
  const r = await getJson<{ intro: string }>(commentaryUrl(c.id, book, "intro"));
  return r === MISSING ? "" : r ? r.intro : null;
}

/* ---------- ranges ---------- */

/** "4-7" → [[4, 7]]; "12" → [[12, 12]]; "1-3,5" → [[1, 3], [5, 5]]. Undefined when it names no verse. */
export function noteSpan(verses: string): [number, number][] | undefined {
  const spans: [number, number][] = [];
  for (const part of verses.split(",")) {
    const nums = (part.match(/\d+/g) ?? []).map(Number);
    if (nums.length) spans.push([Math.min(...nums), Math.max(...nums)]);
  }
  return spans.length ? spans : undefined;
}

const firstVerse = (n: CommentaryNote) => noteSpan(n.verses)?.[0][0] ?? 0;
export const noteCovers = (n: CommentaryNote, verse: number) => !!noteSpan(n.verses)?.some(([a, b]) => verse >= a && verse <= b);

/** Every note that covers a verse, in the commentary's own order (some overlap: Barnes's "Verses 1-12" and "Verse 3"). */
export const notesForVerse = (notes: CommentaryNote[], verse: number) => notes.filter((n) => n.verses && noteCovers(n, verse));

/** The chapter's overview (the note with no verses), if any. */
export const chapterOverview = (notes: CommentaryNote[]) => notes.find((n) => !n.verses);

/**
 * The verses to step to from `verse`: the start of the nearest note before the notes shown for it, and of the next
 * note after it. Undefined at either end of the chapter.
 */
export function noteNeighbours(notes: CommentaryNote[], verse: number): { prev?: number; next?: number } {
  const starts = [...new Set(notes.filter((n) => n.verses).map(firstVerse))].sort((a, b) => a - b);
  const shown = notesForVerse(notes, verse).map(firstVerse);
  const from = shown.length ? Math.min(...shown) : verse;
  let prev: number | undefined;
  let next: number | undefined;
  for (const s of starts) {
    if (s < from) prev = s;
    if (s > verse && next === undefined) next = s;
  }
  return { prev, next };
}

/** "Verses 4–7" / "Verse 12" / "Verses 1–3, 5". */
export const versesLabel = (s: string) => (/[-,]/.test(s) ? `Verses ${s.replace(/-/g, "–").replace(/,/g, ", ")}` : `Verse ${s}`);

/** A run of verses shown together, with the note that covers them (shown once, beside its first run). */
export type CommentaryRow<V> = { verses: V[]; note?: CommentaryNote; span?: string };

/**
 * Lines the verses up with the notes: each verse goes with the first note whose range covers it, and consecutive
 * verses with the same note form one row. Verses no note covers get a row of their own, without a note.
 */
export function commentaryRows<V extends { v: string }>(verses: V[], notes: CommentaryNote[]): CommentaryRow<V>[] {
  const spans = notes.map((n) => noteSpan(n.verses));
  const rows: CommentaryRow<V>[] = [];
  const shown = new Set<number>();
  let last = -2;
  for (const verse of verses) {
    const num = parseInt(verse.v, 10);
    const i = spans.findIndex((s) => !!s && s.some(([a, b]) => num >= a && num <= b));
    if (rows.length && i === last) rows[rows.length - 1].verses.push(verse);
    else {
      const first = i >= 0 && !shown.has(i);
      if (first) shown.add(i);
      rows.push({ verses: [verse], note: first ? notes[i] : undefined, span: i >= 0 ? notes[i].verses : undefined });
    }
    last = i;
  }
  return rows;
}
