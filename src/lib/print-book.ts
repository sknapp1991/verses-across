/**
 * "Save as PDF" (/print, /print/bundle): which versions may be copied, what a selection in the address means, and the
 * HTML of a book for the browser's own print-to-PDF. Plain functions (no React, no Next.js), so
 * scripts/test-print-book.mts can check them.
 *
 * A selection is ?p= of up to MAX_ITEMS items joined by ",": "kjv" (the whole work), "kjv:jhn" (one book),
 * "kjv:gen~deu.jhn" (a run of books and another one; "." between, "~" for a run in the work's book order).
 */
import { booksOfWork, catalog, chapterTitle, defaultVersionIds, getVersion, versionsForWork, type BookEntry } from "./catalog";
import { alignVerses, rangeLabel } from "./align";
import { authenticityNotes, noteText, versionAuthenticity, workAuthenticity } from "./authenticity";
import { versePieces } from "./verse-lines";
import type { BookFile } from "./chapter-store";
import type { Chapter, Version, Verse } from "./schema";
import type { OfflineIndex } from "./landing";

export const MAX_ITEMS = 12;
/** Text (packed book files) past which printing is refused: the browser would likely run out of memory. */
export const MAX_BYTES = 20_000_000;
/** Past this, say that a computer copes better. */
export const LARGE_BYTES = 2_500_000;

/**
 * Versions with no PDF, and why. Anything whose terms don't clearly allow a copy is left out.
 * Non-commercial terms are fine (the site is free), and no-derivatives is fine (the text is printed unaltered).
 */
export const PDF_EXCLUDED: Record<string, string> = {
  khalsa: "the translation has no formal licence, so copies may not be allowed",
  cortes: "its terms allow non-commercial use but don't clearly allow copies",
};

export function pdfBlocked(v: Version): string | null {
  if (PDF_EXCLUDED[v.id]) return PDF_EXCLUDED[v.id];
  if (v.licensed) return "it is used under a licence that covers reading here only";
  return null;
}

export type Item = { version: string; books?: string[] };
export type ResolvedItem = { version: Version; books: BookEntry[]; whole: boolean };

export function parseSelection(p: string | null | undefined): Item[] | null {
  if (!p) return null;
  const parts = p.split(",").filter(Boolean);
  if (!parts.length || parts.length > MAX_ITEMS) return null;
  const out: Item[] = [];
  for (const part of parts) {
    const [version, spec, extra] = part.split(":");
    const v = getVersion(version);
    if (!v || v.fillsGap || extra !== undefined) return null;
    if (spec === undefined) {
      out.push({ version });
      continue;
    }
    const all = booksOfWork(v.work).map((b) => b.id);
    const books: string[] = [];
    for (const run of spec.split(".")) {
      const [from, to, more] = run.split("~");
      const i = all.indexOf(from);
      const j = to === undefined ? i : all.indexOf(to);
      if (i < 0 || j < i || more !== undefined) return null;
      for (const b of all.slice(i, j + 1)) if (books.indexOf(b) < 0) books.push(b);
    }
    out.push({ version, books });
  }
  return out;
}

export function formatSelection(items: readonly Item[]): string {
  return items
    .map((it) => {
      const v = getVersion(it.version);
      if (!it.books || !v) return it.version;
      const all = booksOfWork(v.work).map((b) => b.id);
      const at = it.books.map((b) => all.indexOf(b)).filter((i) => i >= 0).sort((a, b) => a - b);
      const runs: string[] = [];
      for (let k = 0; k < at.length; ) {
        let end = k;
        while (end + 1 < at.length && at[end + 1] === at[end] + 1) end++;
        if (end - k >= 2) runs.push(`${all[at[k]]}~${all[at[end]]}`);
        else for (let m = k; m <= end; m++) runs.push(all[at[m]]);
        k = end + 1;
      }
      return `${it.version}:${runs.join(".")}`;
    })
    .join(",");
}

/** The books of an item that this version has (without the index, all asked for; a missing file is skipped later). */
export function booksFor(item: Item, index: OfflineIndex | null): ResolvedItem | null {
  const version = getVersion(item.version);
  if (!version) return null;
  const all = booksOfWork(version.work);
  const has = index?.texts[`${version.work}/${version.id}`]?.books;
  const books = all.filter((b) => (!item.books || item.books.indexOf(b.id) >= 0) && (!has || !!has[b.id]));
  return { version, books, whole: !item.books };
}

export function selectionBytes(items: readonly ResolvedItem[], index: OfflineIndex | null): number {
  let n = 0;
  for (const it of items) for (const b of it.books) n += index?.texts[`${it.version.work}/${it.version.id}`]?.books?.[b.id] ?? 0;
  return n;
}

/** The version a "Save as PDF" button uses: the first of `preferred` that may be copied, then the site's defaults. */
export function pdfVersionFor(work: string, preferred: readonly string[] = [], index: OfflineIndex | null = null, book?: string): Version | undefined {
  const all = versionsForWork(work);
  const order = [...preferred, ...defaultVersionIds(work), ...all.map((v) => v.id)];
  for (const id of order) {
    const v = all.find((x) => x.id === id);
    if (!v || pdfBlocked(v)) continue;
    const has = index?.texts[`${work}/${v.id}`]?.books;
    if (book && has && !has[book]) continue;
    return v;
  }
  return undefined;
}

export const printHref = (items: readonly Item[]) => `/print?p=${formatSelection(items)}`;

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

/** A licence note as readers see it: our own "FLAG: ..." reminders (always at the end) are left off. */
export const publicNote = (note: string | undefined) => (note ?? "").replace(/\s*FLAG:[\s\S]*$/, "").trim();

function verseHtml(x: Verse, chapter: number): string {
  const num = `<b class="pn">${esc(x.v)}</b> `;
  if (x.cont) {
    const [c, v] = x.cont.split(":");
    return `<p class="pv pc">${num}<i>↑ ${esc(Number(c) === chapter ? `joined with v. ${v}` : `joined with ${x.cont}`)}</i></p>`;
  }
  const also = x.n ?? rangeLabel(x, chapter);
  const text = x.ins ? versePieces(x).map((p) => (p.ins ? `<span class="pi">${esc(p.text)}</span>` : esc(p.text))).join("") : esc(x.t);
  // (a very long paragraph may break across pages, or it would leave most of a page blank)
  const long = x.t.length > 700 ? " pl" : "";
  return `<p class="pv${long}">${num}${also ? `<span class="pa">(${esc(also)})</span> ` : ""}${text}</p>`;
}

/**
 * "Authenticity disputed" for a version as printed with these books of its work: a work-wide doubt shows only when a
 * doubted book is printed, and names the doubted ones printed; a version's own doubt always shows.
 */
export function disputedNotes(version: Version, books: readonly BookEntry[]): string[] {
  const covered = catalog.works.find((w) => w.id === version.work)?.authenticityBooks;
  const doubted = covered ? books.filter((b) => covered.indexOf(b.id) >= 0) : [];
  const out: string[] = [];
  const work = workAuthenticity(version.work);
  if (work && (!covered || doubted.length)) out.push(`Authenticity disputed${covered ? ` (${doubted.map((b) => b.name).join(", ")})` : ""}. ${noteText(work)}`);
  if (versionAuthenticity(version.id))
    for (const n of authenticityNotes(version.work, [version.id])) if (n.version) out.push(`Authenticity disputed. ${noteText(n)}`);
  return out;
}

/** The deed of a Creative Commons licence named in `license` (the list of them when no version number is given). */
export function licenseUrl(license: string): string | undefined {
  if (/\bCC0\b/.test(license)) return "https://creativecommons.org/publicdomain/zero/1.0/";
  const m = /\bCC (BY(?:-NC)?(?:-SA|-ND)?)(?: (\d\.\d))?/.exec(license);
  if (!m) return undefined;
  return m[2] ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : "https://creativecommons.org/licenses/";
}

export const bookAnchor = (i: number, book: string) => `b${i}-${book}`;

/** One book of one version: its heading and every chapter. `i`: which item of the selection (for the anchor). */
export function bookHtml(version: Version, book: BookEntry, file: BookFile, i: number): string {
  const attrs = `lang="${esc(version.language)}" dir="${version.dir}"`;
  const nums = Object.keys(file.chapters).map(Number).sort((a, b) => a - b);
  let out = `<section class="pbook" id="${esc(bookAnchor(i, book.id))}"><h2>${esc(book.name)}</h2><p class="pby">${esc(version.name)}</p>`;
  for (const n of nums) {
    const c = file.chapters[String(n)];
    const single = nums.length === 1 && book.chapters === 1;
    out += `<div class="pch">`;
    if (!single) out += `<h3>${esc(chapterTitle(book, n, book.id))}</h3>`;
    if (c.title) out += `<p class="reader-text pt" ${attrs}>${esc(c.title)}</p>`;
    if (c.note) out += `<p class="pnote">${esc(c.note)}</p>`;
    out += `<div class="reader-text" ${attrs}>`;
    if (c.head) out += `<p class="ph">${esc(c.head)}</p>`;
    // as the reader lines them up: a verse covered by another's range gets its "joined with" line
    for (const row of alignVerses([{ chapter: n, verses: c.verses } as Chapter])) out += verseHtml(row.cells[0]!, n);
    out += `</div></div>`;
  }
  return `${out}</section>`;
}
