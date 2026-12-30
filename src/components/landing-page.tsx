/**
 * A work's or a book's own page (/read/<work>, /read/<work>/<book>; docs/seo-plan.md plan #4), rendered on the
 * server: where it sits, a short intro of plain facts and the catalog's own notes (src/lib/landing.ts), a way to
 * start, its books or a grid of every chapter, its versions with their credits and notes, and the themes with
 * passages from it. No app around it (src/app/read/(landing)/): plain links, little script.
 */
import Link from "next/link";
import type { Metadata } from "next";
import { serverReadHref, versionsForWork, type BookEntry } from "@/lib/catalog";
import { directoryHref, DIRECTORY_NAME, DIRECTORY_PATH, traditionPageHref } from "@/lib/directory";
import { getLanguage } from "@/lib/languages";
import { languagePathOf } from "@/lib/language-pages";
import {
  chapterCount,
  chapterLabel,
  landingCrumbs,
  landingDescription,
  landingIntro,
  landingNotes,
  landingTitle,
  shelvesOf,
  versionBookCounts,
  versionsWithBook,
  versionYear,
  theWork,
  workName,
  type Landing,
} from "@/lib/landing";
import { loadOfflineIndex, themeLinksFor, type ThemeLink } from "@/lib/landing-server";
import { jsonLdHtml, pageMetadata, SITE_IMAGE } from "@/lib/page-meta";
import { ogImagePath } from "@/lib/seo-shared";
import { versionAuthenticity, workAuthenticity, workPageAuthenticity } from "@/lib/authenticity";
import { AuthenticityLabel } from "./authenticity-label";
import { AS_PUBLISHED_LABEL, asPublishedNote } from "@/lib/as-published";
import { bookByline } from "@/lib/book-match";
import { SITE_NAME, SITE_ORIGIN, SITE_SIDE } from "@/lib/site";
import type { Version } from "@/lib/schema";
import { BackLink, PageChrome } from "./page-chrome";
import { SharePageButton } from "./share-page-button";
import { ReadInDaysButton } from "./book-plan-button";
import { canPlan } from "@/lib/book-plans";
import { overviewOf } from "@/lib/book-overviews-data";
import { overviewView } from "@/lib/book-overviews";
import { REF_PUBLIC } from "@/lib/ref";
import { BookOverview } from "./book-overview";
import { chapterLinesOf } from "@/lib/chapter-summaries";
import { ChapterList } from "./chapter-list";
import { MAX_BYTES, pdfVersionFor, printHref, selectionBytes, booksFor } from "@/lib/print-book";

type Page = Exclude<Landing, { kind: "redirect" }>;

const LIB = SITE_SIDE === "library";
const a = "underline underline-offset-2 hover:text-ink";
/** "Public Domain." from "Public Domain" or "Public Domain." (no double stop). */
const dot = (s: string) => `${s.trim().replace(/[.\s]+$/, "")}.`;

const pathOf = (l: Page) => (l.kind === "book" ? `/read/${l.work}/${l.book.id}` : `/read/${l.work}`);
/** The book a page's chapters are of: the book's page, or a work of one book. */
const soleBook = (l: Page): BookEntry | null => (l.kind === "book" ? l.book : l.books.length === 1 ? l.books[0] : null);

/**
 * The versions a page lists: a book's (those that have it, when that's known), a work's (all of them, with how many
 * of its books each has when that's known: "76 of 80 books").
 */
async function pageVersions(l: Page): Promise<{ versions: Version[]; known: boolean; counts: Record<string, number> | null }> {
  const offline = await loadOfflineIndex();
  if (l.kind === "work") return { versions: versionsForWork(l.work), known: true, counts: l.books.length > 1 ? versionBookCounts(l.work, l.books, offline) : null };
  return { ...versionsWithBook(l.work, l.book.id, offline), counts: null };
}

/** A breadcrumb link: small text with an invisible ~28px-tall touch area (WCAG's 24px; a11y pass, Dec 23), the page
 * unmoved, short of the back link above and of the next line when the crumbs wrap. */
const CRUMB = "relative hover:text-muted hover:underline after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-['']";

export async function landingMetadata(l: Page): Promise<Metadata> {
  const { versions } = await pageVersions(l);
  const title = landingTitle(l, versions);
  const book = soleBook(l);
  // a book's own preview picture (scripts/build-og.tsx); a work of several books has none of its own
  const image = book && !LIB ? { url: ogImagePath({ work: l.work, book: book.id }), width: 1200, height: 630, alt: `${book.name} on ${SITE_NAME}` } : SITE_IMAGE;
  return pageMetadata({ title, description: landingDescription(l, versions, SITE_NAME), path: pathOf(l), image });
}

function jsonLd(l: Page, title: string, versions: readonly Version[]) {
  const url = `${SITE_ORIGIN}${pathOf(l)}`;
  const crumbs = landingCrumbs({ work: l.work, book: l.kind === "book" ? l.book.id : undefined }, SITE_NAME, SITE_ORIGIN);
  const name = l.kind === "book" ? l.book.name : workName(l.work);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })) },
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: title,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_ORIGIN}/` },
        about: { "@type": "Book", name, inLanguage: [...new Set(versions.map((v) => v.language))] },
        isAccessibleForFree: true,
      },
    ],
  };
}

/** A work's books, under the shelves they're on (Old Testament, New Testament…), in reading order. */
function Books({ work, books }: { work: string; books: BookEntry[] }) {
  const groups: { key: string; name: string; books: BookEntry[] }[] = [];
  for (const b of books) {
    const key = `${b.religion.id}/${b.collection.id}`;
    const g = groups.find((x) => x.key === key);
    if (g) g.books.push(b);
    else groups.push({ key, name: b.collection.name, books: [b] });
  }
  return (
    <>
      {groups.map((g) => (
        <div key={g.key} className="mt-4">
          {groups.length > 1 && <h3 className="text-sm font-semibold text-ink">{g.name}</h3>}
          <ul className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {g.books.map((b) => (
              <li key={b.id} className="flex items-baseline justify-between gap-3">
                <Link href={`/read/${work}/${b.id}`} prefetch={false} className="text-accent underline-offset-2 hover:underline">
                  {b.name}
                </Link>
                <span className="shrink-0 text-xs text-faint">{b.chapters === 1 ? "1 chapter" : `${b.chapters} chapters`}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function Versions({ versions, counts, of }: { versions: readonly Version[]; counts: Record<string, number> | null; of: number }) {
  return (
    <ul className="mt-2 space-y-3 text-sm">
      {versions.map((v) => (
        <li key={v.id}>
          <p>
            <span className="font-semibold text-ink">{v.abbr}</span> · {v.name} ·{" "}
            {/* its language's own page (src/app/languages; Dec 30) */}
            <Link href={languagePathOf(v)} prefetch={false} className={a}>
              {getLanguage(v.language).name}
            </Link>
            {v.kind === "ai" ? " · AI translation" : ""}
            {counts && counts[v.id] !== undefined && counts[v.id] < of ? ` · ${counts[v.id]} of ${of} books` : ""}
          </p>
          <p className="text-xs text-faint">
            {dot(versionYear(v))} {dot(v.license)}{v.attribution ? ` ${v.attribution}` : ""}{" "}
            <a href={v.sourceUrl} target="_blank" rel="noopener noreferrer" className={a}>
              Source
            </a>
          </p>
          {/* (not licenseNote: some hold notes for us, not readers. The same credits as the reader's "Sources & credits".) */}
          <VersionAuthenticity id={v.id} />
          {v.asPublished && (
            <p className="text-xs text-faint">
              <span className="font-semibold">{AS_PUBLISHED_LABEL}.</span> {asPublishedNote(v)}
            </p>
          )}
          {/* downloads, licence and the credit to copy, on the version's own reuse page (src/app/reuse/[version]; the owner, Dec 30) */}
          <p className="text-xs">
            <Link href={`/reuse/${v.id}`} prefetch={false} className={a}>
              Reuse this text
            </Link>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** A disputed version's label under its credits (lib/authenticity.ts), its note without the abbreviation it sits under. */
function VersionAuthenticity({ id }: { id: string }) {
  const n = versionAuthenticity(id);
  return n ? <AuthenticityLabel notes={[{ work: n.work, note: n.note }]} className="mt-1" /> : null;
}

function Themes({ list, name }: { list: ThemeLink[]; name: string }) {
  return (
    <section aria-labelledby="themes-h" className="border-t border-line pt-6">
      <h2 id="themes-h" className="font-serif text-xl font-semibold text-ink">
        Themes
      </h2>
      <p className="mt-1 text-sm">Themes with passages from {name}:</p>
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
        {list.map((t) => (
          <li key={t.id}>
            <Link href={`/themes/${t.id}`} className="text-accent underline-offset-2 hover:underline">
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "Save as PDF" for this page's book or whole work (in the first version that may be copied), and the bundle picker.
 * A work too big for one PDF offers only the picker.
 */
async function PdfLinks({ l }: { l: Page }) {
  const offline = await loadOfflineIndex();
  const book = l.kind === "book" ? l.book.id : l.books.length === 1 ? l.books[0].id : undefined;
  const version = pdfVersionFor(l.work, [], offline, book);
  if (!version) return null;
  const item = { version: version.id, ...(l.kind === "book" ? { books: [l.book.id] } : {}) };
  const fits = !!offline && selectionBytes([booksFor(item, offline)!], offline) <= MAX_BYTES;
  const label = l.kind === "book" ? "Save this book as PDF" : l.books.length > 1 ? `Save the whole ${theWork(l.work).replace(/^the /, "")} as PDF` : "Save as PDF";
  const cls = "inline-flex min-h-11 items-center rounded-lg border border-line bg-raised px-4 font-medium text-ink hover:border-faint";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {fits && (
        <Link href={printHref([item])} prefetch={false} rel="nofollow" className={cls}>
          {label}
        </Link>
      )}
      <Link href={`/print/bundle?w=${l.work}`} prefetch={false} rel="nofollow" className={`inline-flex min-h-11 items-center px-1 text-sm ${a}`}>
        Make a PDF bundle
      </Link>
    </div>
  );
}

export async function LandingPage({ l }: { l: Page }) {
  const [{ versions, known, counts }, themes] = await Promise.all([pageVersions(l), themeLinksFor(l.work, l.kind === "book" ? l.book.id : undefined)]);
  const title = landingTitle(l, versions);
  const book = soleBook(l);
  const name = l.kind === "book" ? l.book.name : workName(l.work);
  const shelf = shelvesOf(l.kind === "book" ? [l.book] : l.books)[0];
  const first = { work: l.work, book: (book ?? l.books[0]).id, chapter: 1 };
  const firstBook = book ?? l.books[0];
  // a book's place among its work's books (previous / next book)
  const i = l.kind === "book" ? l.books.findIndex((b) => b.id === l.book.id) : -1;
  const prev = i > 0 ? l.books[i - 1] : undefined;
  const next = i >= 0 && i < l.books.length - 1 ? l.books[i + 1] : undefined;
  const ed = LIB ? "Editions" : "Versions";
  // the book's overview (book-overviews.ts), unless it is still marked a draft
  const overview = book ? overviewOf(l.work, book.id) : undefined;
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd(l, title, versions)) }} />
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-3xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className={`text-sm ${a}`}>
            ← Back to reading
          </BackLink>
          <nav aria-label="Breadcrumb" className="text-xs font-medium uppercase tracking-wider text-faint">
            <Link href={DIRECTORY_PATH} className={CRUMB}>
              {DIRECTORY_NAME}
            </Link>
            {shelf && (
              <>
                {" › "}
                <Link href={traditionPageHref(shelf.religion.id)} prefetch={false} className={CRUMB}>
                  {shelf.religion.name}
                </Link>
                {/* the shelf too, unless a work's books fill several (the Bible: Old and New Testament…) */}
                {(l.kind === "book" || shelf.collections.length === 1) && (
                  <>
                    {" › "}
                    <Link href={directoryHref(shelf.religion.id, shelf.collections[0].id)} className={CRUMB}>
                      {shelf.collections[0].name}
                    </Link>
                  </>
                )}
              </>
            )}
            {l.kind === "book" && (
              <>
                {" › "}
                <Link href={`/read/${l.work}`} className={CRUMB}>
                  {workName(l.work)}
                </Link>
              </>
            )}
          </nav>
          <h1 className="font-serif text-3xl font-semibold text-ink">{name}</h1>
          {/* a Library book's author under its title (user test Dec 23, H5) */}
          {bookByline(l.work) && <p className="-mt-2 font-serif text-lg text-muted">{bookByline(l.work)}</p>}
          {/* the whole work's "Authenticity disputed" (a version's is under its credits below) */}
          {/* (a book's page only when the label covers that book: the Yezidi hymns don't carry it) */}
          {[l.kind === "book" ? workAuthenticity(l.work, l.book.id) : workPageAuthenticity(l.work, l.books.length)].map(
            (n) => n && <AuthenticityLabel key={n.work} notes={[n]} />,
          )}
          <p>{landingIntro(l, versions, SITE_NAME, known)}</p>
          {landingNotes(l).map((n) => (
            <p key={n} className="text-sm">
              {n}
            </p>
          ))}
          {/* Start reading, and Share: this page's clean address, so a message shows its preview picture (the owner, Dec 23) */}
          {/* Read in N days (book-plan-button.tsx, Dec 23): a book of 2 chapters or more; a plan under way, or its paces, wrap to a line of their own */}
          <div className="flex flex-wrap items-center gap-2">
            <Link href={serverReadHref(first)} className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-medium text-accent-ink">
              Start reading: {chapterLabel(firstBook, 1)}
            </Link>
            <SharePageButton path={pathOf(l)} title={`${name} · ${SITE_NAME}`} text={`Read ${name} on ${SITE_NAME}`} />
            {book && canPlan(l.work, book.id) && <ReadInDaysButton work={l.work} book={book.id} />}
          </div>
          <PdfLinks l={l} />
        </header>

        {overview && <BookOverview view={overviewView(overview, REF_PUBLIC)} />}

        {book ? (
          <section aria-labelledby="chapters-h" className="border-t border-line pt-6">
            <h2 id="chapters-h" className="font-serif text-xl font-semibold text-ink">
              Chapters
            </h2>
            <p className="mt-1 text-sm">
              {book.chapters === 1 ? "1 chapter:" : `All ${book.chapters} chapters:`}
            </p>
            <ChapterList work={l.work} book={book} summaries={chapterLinesOf(l.work, book.id)} />
          </section>
        ) : (
          <section aria-labelledby="books-h" className="border-t border-line pt-6">
            <h2 id="books-h" className="font-serif text-xl font-semibold text-ink">
              Books
            </h2>
            <p className="mt-1 text-sm">
              {l.books.length} books, {chapterCount(l.books).toLocaleString("en-US")} chapters:
            </p>
            <Books work={l.work} books={l.books} />
          </section>
        )}

        <section aria-labelledby="versions-h" className="border-t border-line pt-6">
          <h2 id="versions-h" className="font-serif text-xl font-semibold text-ink">
            {ed}
          </h2>
          {l.kind === "book" && !known && <p className="mt-1 text-sm">The {ed.toLowerCase()} of {theWork(l.work)}:</p>}
          <Versions versions={versions} counts={counts} of={l.books.length} />
        </section>

        {themes.length > 0 && <Themes list={themes} name={name} />}

        {(prev || next) && (
          <nav aria-label="Books" className="flex justify-between gap-4 border-t border-line pt-4 text-sm">
            {prev ? (
              <Link href={`/read/${l.work}/${prev.id}`} className={a}>
                ← {prev.name}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/read/${l.work}/${next.id}`} className={a}>
                {next.name} →
              </Link>
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
