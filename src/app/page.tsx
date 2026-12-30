/**
 * "/": the site's main address (the canonical, the sitemap's first entry, the installed app's start page).
 * The server's HTML is a plain Home: the title (with what the site is), a short intro, the main ways in, and every
 * tradition linked to its own page (/traditions/<id>; else its place in the "All scriptures" directory) and the well-known
 * texts to theirs (real links, so search engines and a first paint have
 * something; docs/seo-plan.md plan #3 and #6), plus the site's structured data (WebSite + Organization). In the
 * browser, src/components/root-home.tsx then shows the full app's Home here (Simple's and Advanced's), or (Advanced's
 * "Open on: where I left off", and #sync= / #group= links) goes on to the reader.
 * Before Dec 1 this page was an empty client redirect.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { chapterTitle, DEFAULT_LOCATION, findBook, readHref, sideOfWork } from "@/lib/catalog";
import { SITE_NAME, SITE_SIDE, SITE_TAGLINE } from "@/lib/site";
import { firstPick, homeLine } from "@/lib/simple-home";
import { directory, directoryBookCount, DIRECTORY_NAME, DIRECTORY_PATH, traditionPageHref } from "@/lib/directory";
import { workLandingPath, workName } from "@/lib/landing";
import { jsonLdHtml, pageMetadata, siteJsonLd } from "@/lib/page-meta";
import { RootHome } from "@/components/root-home";
import { SocialRow } from "@/components/social-row";

const library = SITE_SIDE === "library";
const start = library ? DEFAULT_LOCATION : firstPick(undefined, "");
const startTitle = chapterTitle(findBook(start.work, start.book), start.chapter, start.book);
const TRADITIONS = directory();
const BOOKS = directoryBookCount(TRADITIONS); // a book on several shelves or traditions once

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_NAME, description: SITE_TAGLINE, path: "/", ogTitle: SITE_NAME }),
  // the layout's "%s · Verses Across" would say the name twice
  title: { absolute: `${SITE_NAME}: ${homeLine(library, false).replace(/\.$/, "")}` },
};

/**
 * Well-known texts, each linked to its own page (/read/<work>), so the plain Home links into the library itself, not
 * only its list (docs/seo-plan.md 1.6: "no page links to the works"). Verses Across only; a work missing from the
 * catalog, or without a page of its own, is left out.
 */
const POPULAR = library
  ? []
  : ["bible", "tanakh", "quran", "gita", "dhammapada", "tao-te-ching", "ggs", "upanishads", "analects", "yoga-sutras", "talmud", "enoch", "meqabyan", "zohar", "meditations", "gilgamesh"].flatMap((w) => {
      const href = sideOfWork(w) === "scriptures" ? workLandingPath(w) : null;
      return href ? [{ href, name: workName(w) }] : [];
    });

const LINKS: { href: string; title: string; text: string }[] = library
  ? [
      { href: readHref(start), title: "Start reading", text: `${startTitle}, or pick any book from the list.` },
      { href: DIRECTORY_PATH, title: DIRECTORY_NAME, text: `Every book on ${SITE_NAME}, shelf by shelf.` },
      { href: "/themes#library", title: "Themes", text: "Story themes across the books: love, war, home, the journey…" },
    ]
  : [
      { href: readHref(start), title: "Start reading", text: `${startTitle}, or pick any scripture from the list: the Bible, Quran, Torah, Gita and more.` },
      { href: "/start", title: "New here? Start here", text: "Which version is easiest to read, where to begin, and how to keep going, for the Bible and the other scriptures here." },
      { href: DIRECTORY_PATH, title: DIRECTORY_NAME, text: "Every tradition and every book on the site, from the Bible and the Quran to the Pali Canon and the Avesta." },
      { href: "/themes", title: "Themes", text: "Big themes across the scriptures, with the passages that speak to them." },
      { href: "/bible-history", title: "How the Bible came to be", text: "How the books were written, chosen and argued over." },
      { href: "/differences", title: "Why Bibles differ", text: "Where the King James and modern translations part ways, verse by verse, and why." },
      { href: "/articles", title: "Articles", text: "Essays and research on the scriptures, with new ones often." },
      { href: "/study-lab", title: "Study lab", text: "Maps, word journeys, echoes and short guided courses." },
    ];

export default function Root() {
  return (
    <RootHome>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteJsonLd()) }} />
      {/* The same frame as the app (src/components/app-shell.tsx ShellFallback), so Home's title doesn't move when the
          app takes over. .root-static: hidden before the first paint for a reader who will be sent on (globals.css). */}
      <div className="root-static flex h-app flex-col">
        <div className="flex h-14 shrink-0 items-center border-b border-line bg-panel px-4">
          <span className="font-serif text-lg font-semibold text-ink">{SITE_NAME}</span>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="hidden w-72 shrink-0 border-r border-line bg-panel desk:block lg:w-80" />
          <main className="min-w-0 flex-1 overflow-y-auto bg-paper">
            <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 md:px-8 md:pt-10">
              {/* One heading that says what the site is (the app's Home has the same two lines: home-page.tsx) */}
              <h1 className="min-w-0 font-serif text-4xl font-semibold leading-tight text-ink md:text-5xl">
                {SITE_NAME}
                <span className="sr-only">: </span>
                {/* (both modes' lines, as the app's Home: CSS shows the reader's before the first paint, so nothing moves) */}
                <span className="adv-only mt-1.5 block font-sans text-base font-normal leading-snug text-muted md:text-lg">{homeLine(library, false)}</span>
                <span className="simple-only mt-1.5 block font-sans text-base font-normal leading-snug text-muted md:text-lg">{homeLine(library, true)}</span>
              </h1>
              {/* (the app's Home replaces everything below once JavaScript runs: .root-links keeps its room, hidden) */}
              <div className="root-links max-w-3xl">
                <p className="mt-4 max-w-prose text-sm leading-relaxed text-muted">
                  {library
                    ? `${BOOKS} classic books on ${TRADITIONS.length} shelves, free to read with read-aloud, word help and notes. No ads, no sign-up.`
                    : `${BOOKS} texts from ${TRADITIONS.length} traditions, from the Bible, the Torah and the Quran to the Bhagavad Gita, the Dhammapada and the Tao Te Ching, with many of the original texts beside English translations. Free, no ads, no sign-up.`}
                </p>
                <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {LINKS.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="flex min-h-24 flex-col gap-1 rounded-2xl border border-line bg-panel p-4 shadow-sm hover:border-accent">
                        <span className="font-serif text-lg font-semibold text-ink">{l.title}</span>
                        <span className="text-sm text-muted">{l.text}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <h2 className="mt-8 font-serif text-xl font-semibold text-ink">{library ? "The shelves" : "The traditions"}</h2>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {TRADITIONS.map((t) => (
                    <li key={t.id}>
                      <Link href={traditionPageHref(t.id)} prefetch={false} className="text-accent underline-offset-2 hover:underline">
                        {t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                {POPULAR.length > 0 && (
                  <>
                    <h2 className="mt-8 font-serif text-xl font-semibold text-ink">Well-known texts</h2>
                    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                      {POPULAR.map((w) => (
                        <li key={w.href}>
                          <Link href={w.href} prefetch={false} className="text-accent underline-offset-2 hover:underline">
                            {w.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <SocialRow className="mt-8" />
                {/* About last, in a footer of its own, as on the app's Home (home-page.tsx; my brother, hub 44c5dfa9).
                    Send feedback is a form that needs the app, so it shows once the app's Home takes over. */}
                <footer aria-label={`About ${SITE_NAME}`} className="mt-6 border-t border-line pt-3 text-center text-sm">
                  <Link href="/about" className="inline-flex min-h-11 items-center px-2 text-muted underline-offset-2 hover:text-ink hover:underline">
                    About {SITE_NAME}: who made it, where the texts come from, and your privacy
                  </Link>
                </footer>
              </div>
            </div>
          </main>
        </div>
      </div>
    </RootHome>
  );
}
