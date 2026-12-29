/**
 * The "All scriptures" (Library Across: "All books") page: every tradition → layer → shelf → book of this site as
 * plain links, rendered on the server (src/lib/directory.ts; docs/seo-plan.md plan #3). Shown at /scriptures on Verses
 * Across and /books on Library Across (src/app/scriptures, src/app/books).
 */
import Link from "next/link";
import type { Metadata } from "next";
import { directory, directoryBookCount, DIRECTORY_NAME, DIRECTORY_PATH, type DirShelf } from "@/lib/directory";
import { jsonLdHtml, pageMetadata } from "@/lib/page-meta";
import { SITE_NAME, SITE_ORIGIN, SITE_SIDE } from "@/lib/site";
import { BackLink, PageChrome } from "./page-chrome";
import { AUTHENTICITY_LABEL, workAuthenticity } from "@/lib/authenticity";
import { bookByline } from "@/lib/book-match";
import { doorwayPath, doorwaysOf } from "@/lib/restricted-doorways";
import { doorwayHref, doorwayOfTradition, START_HERE_PATH, START_HERE_TITLE } from "@/lib/tradition-doorways";
import { hasHub, hubPath } from "@/lib/tradition-hubs";

const LIB = SITE_SIDE === "library";
const TRADITIONS = directory();
const BOOKS = directoryBookCount(TRADITIONS); // a book on several shelves or traditions once
const a = "underline underline-offset-2 hover:text-ink";

export const directoryMetadata: Metadata = pageMetadata({
  title: LIB ? "All books: every shelf and book" : "All scriptures: every tradition and text",
  description: LIB
    ? `Every book on ${SITE_NAME}, ${BOOKS} classics shelf by shelf: novels, poetry, drama, children's books, Freethought and Psychology. Free to read, no ads.`
    : `Every text on ${SITE_NAME}: ${BOOKS} books from ${TRADITIONS.length} traditions, the Bible, Tanakh, Quran, Bhagavad Gita, Pali Canon, Tao Te Ching and more, many side by side with the originals. Free, no ads.`,
  path: DIRECTORY_PATH,
});

function Shelf({ s, heading, inSection = false }: { s: DirShelf; heading: boolean; inSection?: boolean }) {
  const H = inSection ? "h5" : "h4";
  return (
    <section id={s.anchor} className="scroll-mt-4">
      {heading && <H className="mt-4 text-sm font-semibold text-ink">{s.name}</H>}
      {s.note && <p className="mt-1 text-xs leading-relaxed text-faint">{s.note}</p>}
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
        {s.books.map((b) => (
          <li key={`${b.work}/${b.book}`} id={b.anchor} className="scroll-mt-4">
            <Link href={b.href} className="text-accent underline-offset-2 hover:underline">
              {b.name}
            </Link>
            {/* who wrote it (and the edition, for two books of one title): user test Dec 23, H5 */}
            {bookByline(b.work) && <span className="ml-1.5 text-xs text-faint">{bookByline(b.work)}</span>}
            {/* (the reason is on the book's page, which the link opens) */}
            {workAuthenticity(b.work, b.book) && <span className="ml-1.5 text-xs text-faint">({AUTHENTICITY_LABEL.toLowerCase()})</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "New to Buddhism? Start here": the tradition's doorway article, and its own page (/traditions/<id>: overview,
 * timeline, passages; tradition-hubs.ts). A shelf with neither shows nothing.
 */
function StartHere({ id, name }: { id: string; name: string }) {
  const door = doorwayOfTradition(id);
  const hub = hasHub(id);
  if (!door && !hub) return null;
  return (
    <p className="mt-1 flex flex-wrap gap-x-5 text-sm">
      {door && (
        <Link href={doorwayHref(door, SITE_SIDE)} className="inline-flex min-h-11 items-center font-semibold text-accent underline-offset-2 hover:underline">
          New to {door.newTo}? Start here →
        </Link>
      )}
      {hub && (
        <Link href={hubPath(id)} prefetch={false} className="inline-flex min-h-11 items-center text-accent underline-offset-2 hover:underline">
          {name} in brief: beliefs, history, key passages
        </Link>
      )}
    </p>
  );
}

export function DirectoryPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_ORIGIN}${DIRECTORY_PATH}`,
    url: `${SITE_ORIGIN}${DIRECTORY_PATH}`,
    name: DIRECTORY_NAME,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_ORIGIN}/` },
  };
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(ld) }} />
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-3xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className={`text-sm ${a}`}>
            ← Back to reading
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">{DIRECTORY_NAME}</h1>
          <p>
            {LIB
              ? `Every book on ${SITE_NAME}: ${BOOKS} books on ${TRADITIONS.length} shelves. Each link opens the book's page: its chapters and editions.`
              : `Every text on ${SITE_NAME}: ${BOOKS} books from ${TRADITIONS.length} traditions, each tradition's scripture first, then the books beyond its canon and its teaching and commentary. Each link opens the book's page: its chapters and versions.`}
          </p>
          {!LIB && (
            <p className="text-sm">
              <Link href={START_HERE_PATH} className={a}>
                {START_HERE_TITLE}
              </Link>
            </p>
          )}
          <nav aria-label={LIB ? "Shelves" : "Traditions"}>
            <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
              {TRADITIONS.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.anchor}`} className={a}>
                    {t.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        {TRADITIONS.map((t) => (
          <section key={t.id} id={t.anchor} aria-labelledby={`${t.anchor}-h`} className="scroll-mt-4 border-t border-line pt-6">
            <h2 id={`${t.anchor}-h`} className="font-serif text-2xl font-semibold text-ink">
              {t.name}
            </h2>
            {t.intro && <p className="mt-1 text-sm">{t.intro}</p>}
            <StartHere id={t.id} name={t.name} />
            {t.layers.map((l, i) => (
              <div key={`${l.layer}-${i}`} className="mt-4">
                {l.label && <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{l.label}</h3>}
                {l.groups.map((g, j) =>
                  g.section ? (
                    <div key={`s-${g.section}`} className="mt-3">
                      <h4 className="text-sm font-semibold text-ink">{g.section}</h4>
                      <div className="border-l border-line pl-3">
                        {g.shelves.map((s) => (
                          <Shelf key={s.id} s={s} heading inSection />
                        ))}
                      </div>
                    </div>
                  ) : (
                    // a shelf of one book needs no heading of its own (the book's name says it)
                    <Shelf key={`${g.shelves[0].id}-${j}`} s={g.shelves[0]} heading={g.shelves[0].books.length > 1 || g.shelves[0].name !== g.shelves[0].books[0]?.name} />
                  ),
                )}
              </div>
            ))}
            {doorwaysOf(t.id).length > 0 && (
              <div className="mt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">Kept by their communities (about only, no text)</h3>
                <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                  {doorwaysOf(t.id).map((d) => (
                    <li key={d.id}>
                      <Link href={doorwayPath(d.id)} className="text-accent underline-offset-2 hover:underline">
                        {d.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))}
        <p className="border-t border-line pt-4 text-sm">
          Also: <Link href="/themes" className={a}>themes across the {LIB ? "books" : "scriptures"}</Link> ·{" "}
          <Link href="/about" className={a}>
            where the texts come from
          </Link>
        </p>
      </div>
    </main>
  );
}
