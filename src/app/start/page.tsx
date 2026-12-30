import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { serverReadHref } from "@/lib/catalog";
import { pageMetadata } from "@/lib/page-meta";
import { ORIGINS, SITE_SIDE } from "@/lib/site";
import { GUIDE_TRADS, START_PATH, START_TITLE } from "@/lib/start-guide";
import { hubIds, hubPath } from "@/lib/tradition-hubs";
import { TRADITION_PAGES } from "@/lib/traditions";
import { STUDY_PATHS } from "@/lib/study-paths";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { StartGuide, type OtherTradition } from "@/components/start-guide";

/**
 * /start, "New here? Start here" (the owner's request, Dec 29): for someone who struggles to understand what they read. Which
 * version reads most easily (only the versions we carry), where people commonly start, how to keep going, and the
 * site's tools that help. The Bible first, then the Torah, Quran, Gita, Dhammapada, Guru Granth Sahib and Tao Te Ching
 * (src/lib/start-guide.ts), and every other tradition's first suggested reading from its own page's data. Verses
 * Across only (Library Across sends visitors here). English only for now, like the other info pages.
 */
export const metadata: Metadata = pageMetadata({
  title: START_TITLE,
  description:
    "New to the Bible, or to any scripture? Which version is easiest to read, where to begin, and how to keep going, for the Bible, Torah, Quran, Gita, Dhammapada, Guru Granth Sahib, Tao Te Ching and more.",
  path: START_PATH,
});

/** The traditions without a guide of their own, in the library menu's order, each with its page's first reading. */
const OTHERS: OtherTradition[] = hubIds("scriptures")
  .filter((id) => !GUIDE_TRADS.has(id))
  .map((id) => {
    const p = TRADITION_PAGES[id];
    const s = p.startHere[0];
    return {
      id,
      name: p.name,
      href: hubPath(id),
      pick: s ? { label: s.label, href: serverReadHref({ work: s.work, book: s.book, chapter: s.chapter }), why: s.why } : undefined,
    };
  });

/** The study paths' titles, for the guides that suggest one. */
const PATH_TITLES: Record<string, string> = Object.fromEntries(STUDY_PATHS.map((p) => [p.id, p.title]));

const a = "font-medium text-accent-text underline underline-offset-2 hover:text-ink";

export default function StartPage() {
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}${START_PATH}`);
  return (
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted">
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-3xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink md:text-4xl">{START_TITLE}</h1>
          <p className="text-lg text-ink">Not understanding at first is normal. Almost everyone starts there, even people who have been reading for years.</p>
          <p>
            Read a little, slowly, and come back to it. Understanding grows by returning. Pick what you want to read, and here is
            which version is easiest, where to begin, and how to keep going.
          </p>
        </header>

        <StartGuide others={OTHERS} pathTitles={PATH_TITLES} />

        <section aria-labelledby="help-h" className="space-y-3 border-t border-line pt-6">
          <h2 id="help-h" className="font-serif text-xl font-semibold text-ink">
            Help along the way
          </h2>
          <ul className="space-y-2.5">
            <li>
              <span className="font-semibold text-ink">Ask.</span> The Ask button at the top is an AI helper. Ask what a verse means,
              who someone is, or where something is on the site. It can be wrong, so check what it says against the text.
            </li>
            <li>
              <span className="font-semibold text-ink">Tap a verse</span> to see related verses, highlight it or write a note.
            </li>
            <li>
              <span className="font-semibold text-ink">The original words.</span> In many Bibles, the King James among them, Words
              mode (in Advanced) lets you tap a word to see the Hebrew or Greek behind it and what it means.
            </li>
            <li>
              <span className="font-semibold text-ink">Simple or Advanced.</span> Phones start in Simple: one version and the
              basics. Advanced adds versions side by side and the study tools. Switch in Settings; nothing is lost.
            </li>
            <li>
              <span className="font-semibold text-ink">Go deeper</span> when you&rsquo;re ready:{" "}
              <Link href="/study-lab" prefetch={false} className={a}>
                the Study lab
              </Link>{" "}
              (maps, word journeys, short courses),{" "}
              <Link href="/study-paths" prefetch={false} className={a}>
                study paths
              </Link>
              ,{" "}
              <Link href="/differences" prefetch={false} className={a}>
                why Bibles differ
              </Link>{" "}
              and{" "}
              <Link href="/bible-history" prefetch={false} className={a}>
                how the Bible came to be
              </Link>
              .
            </li>
            <li>
              <span className="font-semibold text-ink">People help too.</span> A friend, a teacher, or a community that reads it
              together. Questions are easier with someone beside you.
            </li>
          </ul>
        </section>
        <p className="border-t border-line pt-4 text-sm">
          Also:{" "}
          <Link href="/traditions" prefetch={false} className={a}>
            short introductions to each tradition
          </Link>{" "}
          ·{" "}
          <Link href="/scriptures" prefetch={false} className={a}>
            every scripture on the site
          </Link>
        </p>
      </div>
    </main>
  );
}
