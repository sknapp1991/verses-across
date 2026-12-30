import type { Metadata } from "next";
import Link from "next/link";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { countLine, hasBible, languagePages, languagePath, LANGUAGES_PATH, nativeShown, type LanguagePage } from "@/lib/language-pages";
import { pageMetadata } from "@/lib/page-meta";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";

/**
 * /languages (Dec 30, the owner's yes): every language this site carries, A to Z by English name, each with its own
 * name in its own script and how many texts are here, linking to its page (/languages/<code>: [code]/page.tsx; the
 * list: src/lib/language-pages.ts). A plain flowing list, not cards. Built ahead of time; both sites (Library Across
 * lists its own books' languages).
 */
const LIB = SITE_SIDE === "library";
const PAGES = languagePages(SITE_SIDE);
const BIBLE_LANGS = PAGES.filter(hasBible).length;
const n = (x: number) => x.toLocaleString("en-US");

export const metadata: Metadata = pageMetadata({
  title: LIB ? `Books in ${n(PAGES.length)} languages` : `Texts in ${n(PAGES.length)} languages, the Bible in ${n(BIBLE_LANGS)}`,
  description: LIB
    ? `Every language ${SITE_NAME} has books in, each with its own page: free to read, with where to start and each book's licence.`
    : `Read the Bible, or parts of it, free in ${n(BIBLE_LANGS)} languages, and other texts in more: every language on ${SITE_NAME}, written in its own script, with a page listing what is here, what each version covers and its licence.`,
  path: LANGUAGES_PATH,
});

const a = "underline underline-offset-2 hover:text-ink";

/** The list by first letter of the English name. */
function byLetter(pages: LanguagePage[]): [string, LanguagePage[]][] {
  const out = new Map<string, LanguagePage[]>();
  for (const p of pages) {
    const l = p.name.normalize("NFD").charAt(0).toUpperCase();
    out.set(l, [...(out.get(l) ?? []), p]);
  }
  return [...out];
}

export default function LanguagesPage() {
  const groups = byLetter(PAGES);
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-5xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="max-w-3xl space-y-3">
          <BackLink fallback="/" className={`text-sm ${a}`}>
            ← Back
          </BackLink>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Languages</p>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink md:text-4xl">
            {LIB ? `Books in ${n(PAGES.length)} languages` : `Texts in ${n(PAGES.length)} languages, the Bible in ${n(BIBLE_LANGS)}`}
          </h1>
          <p className="md:text-lg">
            {LIB
              ? "Every language we have books in. Each page lists the books, where to start and each one’s licence."
              : `A Bible, or part of one, in ${n(BIBLE_LANGS)} of them. Each language’s page lists every version we have in it, what each covers (the whole Bible, the New Testament or which books), its licence, and where to start reading. All free, no account.`}
          </p>
          <p className="text-sm">
            Names are in English, then in the language itself where its own name is known. These pages are in English; the texts are as their translators
            published them.
          </p>
        </header>

        {/* jump to a letter */}
        <nav aria-label="Jump to a letter" className="flex flex-wrap gap-x-3 gap-y-1 border-y border-line py-2 text-sm">
          {groups.map(([l]) => (
            <a key={l} href={`#letter-${l}`} className={`${a} px-1 py-2`}>
              {l}
            </a>
          ))}
        </nav>

        <div className="gap-10 sm:columns-2 lg:columns-3">
          {groups.map(([l, pages]) => (
            <section key={l} id={`letter-${l}`} aria-labelledby={`letter-${l}-h`} className="mb-6 break-inside-avoid scroll-mt-20">
              <h2 id={`letter-${l}-h`} className="mb-1 font-serif text-xl font-semibold text-accent-text">
                {l}
              </h2>
              <ul className="space-y-1.5">
                {pages.map((p) => {
                  const native = nativeShown(p);
                  return (
                    <li key={p.slug} className="leading-snug">
                      <Link href={languagePath(p.slug)} prefetch={false} className="font-medium text-ink underline-offset-2 hover:underline">
                        {p.name}
                      </Link>
                      {native && (
                        <>
                          {" "}
                          <span lang={p.lang} dir={p.dir} className="lang-name text-ink">
                            {native}
                          </span>
                        </>
                      )}
                      <span className="block text-xs text-faint">{countLine(p)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <p className="border-t border-line pt-4 text-sm">
          Want a whole text to build on? Many can be downloaded with their licence and the credit to copy:{" "}
          <Link href="/reuse" className={a}>
            take it and build your own
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
