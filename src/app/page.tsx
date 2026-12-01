/**
 * "/": the site's main address (the canonical, the sitemap's first entry, the installed app's start page).
 * The server's HTML is a plain Home: the title, a line on what the site is, and the main ways in (real links, so
 * search engines and a first paint have something). In the browser, src/components/root-home.tsx then shows the
 * full app's Home here, or (Advanced's "Open on: where I left off", and #sync= / #group= links) goes on to the reader.
 * Before Dec 1 this page was an empty client redirect.
 */
import Link from "next/link";
import { chapterTitle, DEFAULT_LOCATION, findBook, readHref } from "@/lib/catalog";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { firstPick, homeLine } from "@/lib/simple-home";
import { RootHome } from "@/components/root-home";

const library = SITE_SIDE === "library";
const start = library ? DEFAULT_LOCATION : firstPick(undefined, "");
const startTitle = chapterTitle(findBook(start.work, start.book), start.chapter, start.book);

const LINKS: { href: string; title: string; text: string }[] = library
  ? [
      { href: readHref(start), title: "Start reading", text: `${startTitle}, or pick any book from the list.` },
      { href: "/themes#library", title: "Themes", text: "Story themes across the books: love, war, home, the journey…" },
      { href: "/about", title: `About ${SITE_NAME}`, text: "Who made it, where the texts come from, and how your privacy is kept." },
    ]
  : [
      { href: readHref(start), title: "Start reading", text: `${startTitle}, or pick any scripture from the list: the Bible, Quran, Torah, Gita and more.` },
      { href: "/themes", title: "Themes", text: "Big themes across the scriptures, with the passages that speak to them." },
      { href: "/bible-history", title: "How the Bible came to be", text: "How the books were written, chosen and argued over." },
      { href: "/differences", title: "Why Bibles differ", text: "Where the King James and modern translations part ways, verse by verse, and why." },
      { href: "/articles", title: "Articles", text: "Articles, research and insights on the scriptures." },
      { href: "/about", title: `About ${SITE_NAME}`, text: "Who made it, where the texts come from, and how your privacy is kept." },
    ];

export default function Root() {
  return (
    <RootHome>
      {/* The same frame as the app (src/components/app-shell.tsx ShellFallback), so Home's title doesn't move when the
          app takes over. .root-static: hidden before the first paint for a reader who will be sent on (globals.css). */}
      <div className="root-static flex h-app flex-col">
        <div className="flex h-14 shrink-0 items-center border-b border-line bg-panel px-4">
          <span className="font-serif text-lg font-semibold text-ink">{SITE_NAME}</span>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="hidden w-72 shrink-0 border-r border-line bg-panel desk:block lg:w-80" />
          <main className="min-w-0 flex-1 overflow-y-auto bg-paper">
            <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
              <h1 className="font-serif text-3xl font-semibold text-ink">{SITE_NAME}</h1>
              <p className="mt-1 text-muted">{homeLine(library, false)}</p>
              <ul className="root-links mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {LINKS.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="flex min-h-24 flex-col gap-1 rounded-2xl border border-line bg-panel p-4 shadow-sm hover:border-accent">
                      <span className="font-serif text-lg font-semibold text-ink">{l.title}</span>
                      <span className="text-sm text-muted">{l.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </main>
        </div>
      </div>
    </RootHome>
  );
}
