/**
 * "Authenticity disputed": a small, calm label for texts whose provenance as a document is in doubt (data/catalog.json:
 * `authenticity` and `authenticityNote` on a work or a version, and on a work `authenticityBooks` when only some of its
 * books are in doubt; src/lib/schema.ts).
 *
 * The rule: only a text whose origin as a document is doubted in mainstream scholarship (a forgery, an interpolated
 * reworking, a text of unclear origin) gets it. A living faith's scripture is never labelled for traditional-authorship
 * debates (not the Bible, the Quran, the Book of Mormon or the Holy Piby), and neither are ancient pseudepigrapha
 * already shelved as such (1-3 Enoch, the Gospel of Thomas): those documents are genuinely what they are.
 *
 * Shown in the reader's chapter header, on the work and book pages, in the library menu and the All scriptures page,
 * and given to Ask AI (the [Page] line, get_passage, catalog_lookup, the fallbacks' context). Safe for client and server.
 */
import { catalog, getVersion } from "./catalog";

export const AUTHENTICITY_LABEL = "Authenticity disputed";

/** One reason to show the label: for the work (or some of its books), or for one version (`versionAbbr` names it). */
export type AuthenticityNote = { work: string; version?: string; versionAbbr?: string; note: string };

/**
 * The work's own note when it is disputed. With `book`: only when that book is one the label covers (the Yezidi
 * books: al-Jilwah and Mashaf Res, not the hymns printed with them). Without: the work as a whole (its own page, the
 * helper's catalog_lookup), whose note names the books it means.
 */
export function workAuthenticity(work: string, book?: string): AuthenticityNote | undefined {
  const w = catalog.works.find((x) => x.id === work);
  if (w?.authenticity !== "disputed" || !w.authenticityNote) return undefined;
  if (book && w.authenticityBooks && !w.authenticityBooks.includes(book)) return undefined;
  return { work, note: w.authenticityNote };
}

/**
 * The note for a work's own page, at its head: only when the label covers at least half of its `books` (the Yezidi
 * books), so one disputed account (the Martyrdom of Ignatius) doesn't seem to mark the whole collection. That book's
 * own page, the reader and the lists still show it.
 */
export function workPageAuthenticity(work: string, books: number): AuthenticityNote | undefined {
  const covered = catalog.works.find((x) => x.id === work)?.authenticityBooks;
  return covered && covered.length * 2 < books ? undefined : workAuthenticity(work);
}

/** A version's own note, when that version's text is disputed (not its work's). */
export function versionAuthenticity(id: string): AuthenticityNote | undefined {
  const v = getVersion(id);
  return v?.authenticity === "disputed" && v.authenticityNote ? { work: v.work, version: v.id, versionAbbr: v.abbr, note: v.authenticityNote } : undefined;
}

/** Every note for a work (at a book) as read in these versions: the work's first, then each disputed version's, once each. */
export function authenticityNotes(work: string, versions: readonly string[] = [], book?: string): AuthenticityNote[] {
  const out: AuthenticityNote[] = [];
  const w = workAuthenticity(work, book);
  if (w) out.push(w);
  for (const id of new Set(versions)) {
    const v = versionAuthenticity(id);
    if (v && v.work === work) out.push(v);
  }
  return out;
}

/** The work's disputed versions (its page lists every version, so each gets its note there). */
export function disputedVersionsOf(work: string): AuthenticityNote[] {
  return catalog.versions.filter((v) => v.work === work).flatMap((v) => versionAuthenticity(v.id) ?? []);
}

/** "Ignatius, longer form: ..." for a version's note; the work's note as it is. */
export const noteText = (n: AuthenticityNote) => (n.versionAbbr ? `${n.versionAbbr}: ${n.note}` : n.note);

/**
 * The line Ask AI gets for a work (at a book) in these versions, or "" when nothing is disputed. It names the label
 * and the reason so the helper can say it in a clause when it quotes or discusses the text.
 */
export function authenticityLineForAI(work: string, versions: readonly string[] = [], book?: string): string {
  const notes = authenticityNotes(work, versions, book);
  if (!notes.length) return "";
  const name = catalog.works.find((x) => x.id === work)?.name ?? work;
  return notes
    .map((n) => `${AUTHENTICITY_LABEL} (${n.versionAbbr ? `${n.versionAbbr}, a version of ${name}` : name}): ${n.note}`)
    .join(" ");
}

/**
 * The fallback models' lines (no tools, no [Page] rules; src/app/api/ask/route.ts): from the request's page context,
 * which carries the work, book and version ids (its `context` has only display names), with the one instruction.
 */
export function fallbackAuthenticityLines(page: { work?: string; book?: string; versions?: { id: string }[] } | null | undefined): string[] {
  if (!page?.work) return [];
  const line = authenticityLineForAI(page.work, (page.versions ?? []).map((v) => v.id), page.book);
  return line ? [`${line} When you quote or discuss this text, say so briefly and neutrally, with that reason.`] : [];
}
