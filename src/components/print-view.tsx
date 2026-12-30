"use client";
/**
 * The print page's contents (src/app/print/page.tsx): a slim bar on screen, then title page, contents, every book and
 * the credits. Books are fetched as the reader's own book files and added as ready HTML (lib/print-book.ts bookHtml),
 * which stays quick even for a whole Bible; "Save as PDF" waits until all of them and the fonts are in.
 */
import Link from "next/link";
import { memo, useEffect, useState } from "react";
import { booksOfWork, getVersion, WORK_NOTES, type BookEntry } from "@/lib/catalog";
import { fetchBook, releaseBook } from "@/lib/chapter-store";
import { bookLandingPath, shelvesOf, versionYear, workLandingPath, workName } from "@/lib/landing";
import { getLanguage } from "@/lib/languages";
import { bookAnchor, bookHtml, disputedNotes, formatSelection, LARGE_BYTES, licenseUrl, publicNote } from "@/lib/print-book";
import { AS_PUBLISHED_LABEL, asPublishedNote } from "@/lib/as-published";
import { itemName } from "@/lib/print-title";
import { SITE_HOST, SITE_NAME, SITE_ORIGIN } from "@/lib/site";
import type { Version } from "@/lib/schema";

type Props = {
  sel: string;
  items: { version: string; books: string[]; whole: boolean }[];
  bytes: number;
  tooBig: boolean;
  choices: { id: string; label: string }[];
};
type Resolved = { version: Version; books: BookEntry[]; whole: boolean };

const Book = memo(function Book({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Screen and paper styles, only while this page is up (so nothing here touches another page's printing). */
const CSS = `
.print-root { --reader-size: 17px; --reader-leading: 1.5; --reader-tracking: 0; --reader-wordsp: 0; --reader-align: start; --reader-font: var(--font-serif); }
.print-root h2 { font: 600 1.6em var(--font-serif); text-align: center; margin: 1.5em 0 0.2em; }
.print-root h3 { font: 600 1.15em var(--font-serif); margin: 1.4em 0 0.5em; }
.print-root .pby { text-align: center; font-size: 0.85em; }
.print-root .pv { margin: 0 0 0.25em; }
.print-root .pn { font: 600 0.65em var(--font-sans); }
.print-root .pa { font: 600 0.65em var(--font-sans); }
.print-root .pv { white-space: pre-line; }
.print-root .pi { display: block; font: italic 0.8em var(--font-sans); }
.print-root .pc i { font-size: 0.85em; }
.print-root .ph, .print-root .pt { text-align: center; margin-bottom: 0.6em; }
.print-root .pnote { font-size: 0.85em; font-style: italic; margin-bottom: 0.6em; }
@page { margin: 16mm 15mm 18mm; @bottom-center { content: counter(page); font-size: 9pt; } }
@media print {
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; color-scheme: light; }
  body > :not(.print-root) { display: none !important; }
  .print-root { display: block; height: auto !important; overflow: visible !important; --reader-size: 11pt; --reader-leading: 1.4; }
  .print-root, .print-root * { color: #000 !important; background: transparent !important; box-shadow: none !important; -webkit-text-stroke: 0 !important; }
  .print-root .pbar { display: none !important; }
  .print-root .psheet { max-width: none; padding: 0; }
  .print-root .ptitle { min-height: 0; padding-top: 30vh; }
  .print-root .ptoc, .print-root .pbook, .print-root .pcredits { -webkit-column-break-before: auto; page-break-before: always; break-before: page; }
  .print-root.apart .pch + .pch { page-break-before: always; break-before: page; }
  .print-root h2, .print-root h3, .print-root .pby, .print-root .pt { page-break-after: avoid; break-after: avoid; }
  .print-root .pv { orphans: 2; widows: 2; page-break-inside: avoid; break-inside: avoid; }
  .print-root .pv.pl { page-break-inside: auto; break-inside: auto; }
  .print-root a { text-decoration: none; }
}
`;

const BTN = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium";

export function PrintView({ sel, items, bytes, tooBig, choices }: Props) {
  const resolved: Resolved[] = items.map((i) => {
    const version = getVersion(i.version)!;
    return { version, books: booksOfWork(version.work).filter((b) => i.books.indexOf(b.id) >= 0), whole: i.whole };
  });
  const total = resolved.reduce((n, r) => n + r.books.length, 0);
  const [html, setHtml] = useState<string[] | null>(null);
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [date, setDate] = useState("");
  const [missing, setMissing] = useState<string[]>([]);
  const [fontsReady, setFontsReady] = useState(false);
  // each chapter on its own page: on for a single book; off for a whole work or a bundle (it adds hundreds of pages)
  const [apart, setApart] = useState(total === 1);

  useEffect(() => {
    if (tooBig) return;
    let stop = false;
    const jobs = items.flatMap((it, i) => {
      const version = getVersion(it.version)!;
      return booksOfWork(version.work).filter((b) => it.books.indexOf(b.id) >= 0).map((book) => ({ i, version, book }));
    });
    const out: string[] = new Array(jobs.length);
    let next = 0;
    let got = 0;
    const lost: string[] = [];
    const worker = async (): Promise<void> => {
      while (!stop && next < jobs.length) {
        const k = next++;
        const { i, version, book } = jobs[k];
        try {
          out[k] = bookHtml(version, book, await fetchBook(version.work, version.id, book.id), i);
          releaseBook(version.work, version.id, book.id);
        } catch (e) {
          // a book this version turns out not to have is left out and said so; anything else stops, to try again
          if (!(e instanceof Error) || e.message !== "Not available in this version") throw e;
          out[k] = "";
          lost.push(`${book.name} (${version.abbr})`);
        }
        got++;
        if (!stop) setDone(got);
      }
    };
    setFailed(false);
    Promise.all([worker(), worker(), worker(), worker()]).then(
      () => {
        if (stop) return;
        setDate(new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }));
        setMissing(lost);
        setHtml(out);
      },
      () => {
        if (!stop) setFailed(true);
      },
    );
    return () => {
      stop = true;
    };
    // (the page remounts for another selection: key={p})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // The script fonts load only once their text is on the page. Waited for before the button is offered, not after the
  // tap: an older Safari ignores window.print() that doesn't come straight from the tap.
  const awaitFonts = () => {
    const ok = () => setFontsReady(true);
    if (document.fonts) void document.fonts.ready.then(ok, ok);
    else ok();
  };
  useEffect(() => {
    if (!html) return;
    const t = setTimeout(() => {
      void document.body.offsetHeight; // lay the text out, so its fonts start loading
      awaitFonts();
    }, 50);
    return () => clearTimeout(t);
  }, [html]);
  const save = () => {
    if (document.fonts && document.fonts.status !== "loaded") {
      setFontsReady(false);
      awaitFonts();
      return;
    }
    window.print();
  };
  const ready = !!html && fontsReady;

  const one = resolved.length === 1 ? resolved[0] : null;
  const title = one ? itemName(one) : resolved.map(itemName).join(" · ");
  const back = one
    ? ((one.books.length === 1 ? bookLandingPath(one.version.work, one.books[0].id) : workLandingPath(one.version.work)) ?? "/read")
    : `/print/bundle?p=${sel}`;
  const traditions = [...new Set(resolved.flatMap((r) => shelvesOf(r.books).map((s) => s.religion.name)))];
  const versions = resolved.map((r) => r.version).filter((v, i, a) => a.indexOf(v) === i);

  return (
    <main className={`print-root h-app overflow-y-auto bg-paper text-ink${apart ? " apart" : ""}`}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="pbar sticky top-0 z-10 border-b border-line bg-panel">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
          <Link href={back} className={`${BTN} border border-line bg-raised`}>
            ← Back
          </Link>
          <button type="button" onClick={save} disabled={!ready} className={`${BTN} bg-accent text-accent-ink disabled:opacity-50`}>
            Save as PDF
          </button>
          {one && choices.length > 1 && (
            <label className="flex min-w-0 items-center gap-1.5 text-sm">
              Version
              <select
                value={one.version.id}
                onChange={(e) => window.location.assign(`/print?p=${formatSelection([{ version: e.target.value, books: one.whole ? undefined : items[0].books }])}`)}
                className="min-h-11 max-w-[14rem] rounded-lg border border-line bg-raised px-2"
              >
                {choices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={apart} onChange={(e) => setApart(e.target.checked)} className="h-5 w-5" />
            Each chapter on a new page
          </label>
          <p className="w-full text-xs text-muted" role="status">
            {tooBig
              ? "Too large for one PDF. Pick fewer books."
              : failed
                ? "A book didn't load. Check your connection."
                : ready
                  ? "In the print window, choose Save as PDF."
                  : html
                    ? "Getting ready…"
                    : `Getting the text: ${done} of ${total} ${total === 1 ? "book" : "books"}…`}
            {!tooBig && bytes > LARGE_BYTES ? " Large: works best on a computer, and can take a few minutes." : ""}
          </p>
          {failed && (
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`${BTN} border border-line bg-raised`}>
              Try again
            </button>
          )}
          {tooBig && (
            <Link href={`/print/bundle?w=${resolved[0].version.work}`} className={`${BTN} border border-line bg-raised`}>
              Choose books
            </Link>
          )}
        </div>
      </div>

      {!tooBig && (
        <div className="psheet mx-auto max-w-3xl px-4 pb-16">
          <header className="ptitle flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
            <h1 className="font-serif text-4xl font-semibold">{title}</h1>
            {one && one.books.length === 1 && workName(one.version.work) !== one.books[0].name && <p className="font-serif text-xl">{workName(one.version.work)}</p>}
            {resolved.map((r, i) => (
              <p key={i} className="text-sm">
                {one ? "" : `${itemName(r)}: `}
                {r.version.name} ({r.version.abbr}), {versionYear(r.version)}
                {r.version.translator ? `. Translator: ${r.version.translator}` : ""}
                {r.version.kind === "ai" ? ". AI translation" : ""}
              </p>
            ))}
            {traditions.length > 0 && <p className="text-sm">{traditions.join(" · ")}</p>}
            <p className="text-sm">{SITE_NAME} · {SITE_HOST}</p>
          </header>

          {total > 1 && (
            <nav className="ptoc pt-8" aria-label="Contents">
              <h2>Contents</h2>
              {resolved.map((r, i) => (
                <div key={i} className="mt-4">
                  {!one && (
                    <h3>
                      {workName(r.version.work)} ({r.version.abbr})
                    </h3>
                  )}
                  <ul className="text-sm">
                    {r.books.map((b) => (
                      <li key={b.id} className="flex justify-between gap-4 py-0.5">
                        <a href={`#${bookAnchor(i, b.id)}`}>{b.name}</a>
                        <span className="shrink-0">{b.chapters === 1 ? "1 chapter" : `${b.chapters} chapters`}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          )}

          {missing.length > 0 && (
            <p className="pt-8 text-center text-sm">
              {missing.length === 1 ? "1 book" : `${missing.length} books`} couldn&rsquo;t be loaded: {missing.join(", ")}.
            </p>
          )}

          {html?.map((h, k) => <Book key={k} html={h} />)}

          <section className="pcredits space-y-4 pt-8 text-sm">
            <h2>Sources and credits</h2>
            {versions.map((v) => (
              <div key={v.id} className="space-y-1">
                <p className="font-semibold">
                  {workName(v.work)}: {v.name} ({v.abbr}), {getLanguage(v.language).name}
                  {v.kind === "ai" ? " · AI translation" : ""}
                </p>
                {v.translator && <p>Translator: {v.translator}</p>}
                <p>Licence: {v.license}</p>
                {licenseUrl(v.license) && <p className="break-all">{licenseUrl(v.license)}</p>}
                {publicNote(v.licenseNote) && <p>{publicNote(v.licenseNote)}</p>}
                {/* shown as published (NC/ND licence): the note travels with a printed copy too */}
                {v.asPublished && (
                  <p>
                    {AS_PUBLISHED_LABEL}. {asPublishedNote(v)} Not for sale.
                  </p>
                )}
                {v.attribution && <p>{v.attribution}</p>}
                <p className="break-all">Source: {v.sourceUrl}</p>
                {[WORK_NOTES[v.work], ...disputedNotes(v, resolved.filter((r) => r.version === v).flatMap((r) => r.books))]
                  .filter(Boolean)
                  .map((n) => (
                    <p key={n}>{n}</p>
                  ))}
              </div>
            ))}
            <p>
              From {SITE_NAME}, {SITE_ORIGIN}
              {date ? `. Saved ${date}.` : "."}
            </p>
          </section>
        </div>
      )}
    </main>
  );
}
