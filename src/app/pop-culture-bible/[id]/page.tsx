import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { serverReadHref } from "@/lib/catalog";
import { ASKED, POP_PAGES, popAnswer, popIndexable, popNeighbours, popPage, popPageDescription, popPagePath, popPageTitle, popSectionName, popVerdict, VERSION_NOTE } from "@/lib/pop-pages";
import type { PopRef } from "@/lib/pop-culture";
import { DEEP_DIVES, isReleased } from "@/lib/deep-dives";
import { LabTopBar } from "@/components/lab-top-bar";
import { SharePageButton } from "@/components/share-page-button";
import articleIndex from "../../../../public/articles/index.json";
import themeIndex from "../../../../public/themes/index.json";
import type { ArticleSummary } from "@/lib/articles";

/**
 * One item's own page (docs/recs-study-lab-dec23.md #1, my brother's "lets do it", Dec 23): "Is it in the Bible?",
 * where it comes from, the KJV's own words, and a link to read the verse. The everyday sayings and the "Did you know?"
 * sayings (src/lib/pop-pages.ts); built ahead of time, in the sitemap, Verses Across only. The full list is
 * /pop-culture-bible. Second version (hub e9c34341, docs/pop-culture-v2.md): every item has one, Beyond the Bible's
 * quote shows its own translation, a plain "Where it comes from" for origins outside our texts, a Share button, and
 * links on to the deep dive, the article and the theme where there is one.
 */
type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return SITE_SIDE === "scriptures" ? POP_PAGES.map((p) => ({ id: p.item.id })) : [];
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = popPage(id);
  if (!p) return {};
  const meta = pageMetadata({ title: popPageTitle(p), description: popPageDescription(p), path: popPagePath(id), type: "article" });
  // a film, book or song page is thin for now: followed, not indexed (pop-pages.ts popIndexable)
  return popIndexable(p) ? meta : { ...meta, robots: { index: false, follow: true } };
}

const firstVerse = (v?: string) => (v ? v.split(/[-–]/)[0] : undefined);
const PUBLISHED = new Set((articleIndex as ArticleSummary[]).filter((a) => a.status === "published").map((a) => a.slug));
const THEMES = new Map((themeIndex as { id: string; name: string }[]).map((t) => [t.id, t.name]));
const isBible = (r: PopRef) => !r.work || r.work === "bible";
const refHref = (r: PopRef) =>
  serverReadHref({ work: r.work ?? "bible", book: r.book, chapter: r.chapter }, [isBible(r) ? "kjv" : (r.version ?? "")].filter(Boolean), firstVerse(r.verse));
const MORE: Record<string, string> = {
  sayings: "More sayings from the Bible",
  facts: "More sayings people think are in the Bible",
  beyond: "More from beyond the Bible",
  themes: "More films with Bible themes",
  screen: "More films, shows and musicals",
  books: "More book titles from the Bible",
  songs: "More songs and hymns",
};

export default async function Page({ params }: Props) {
  const { id } = await params;
  const p = popPage(id);
  if (!p || SITE_SIDE !== "scriptures") notFound();
  const { item } = p;
  const title = popPageTitle(p);
  const more = popNeighbours(p);
  const bibleRef = item.refs.find(isBible);
  const otherRef = item.refs.find((r) => !isBible(r));
  const dive = item.dive ? DEEP_DIVES.find((d) => d.id === item.dive && isReleased(d)) : undefined;
  const article = item.article && PUBLISHED.has(item.article) ? item.article : undefined;
  const diveArticle = dive && PUBLISHED.has(`pop-${dive.id}`) ? `pop-${dive.id}` : undefined;
  const theme = item.theme ? THEMES.get(item.theme) : undefined;
  const asked = ASKED.has(p.section);
  return (
    <main className="h-app overflow-y-auto bg-paper">
      {/* (its own Share below sends the card's answer with the link: one Share on the page, not two) */}
      <LabTopBar share={false} />
      <article className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            <Link href="/pop-culture-bible" className="hover:underline">
              Pop culture Bible
            </Link>{" "}
            ·{" "}
            <Link href={`/pop-culture-bible?g=${p.section}`} className="hover:underline">
              {popSectionName(p.section)}
            </Link>
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
          {item.by && <p className="text-muted">{item.by}</p>}
        </header>

        <p className="font-serif text-xl font-semibold text-ink">{popAnswer(p)}</p>
        <p className="text-lg text-ink">{item.note}</p>

        {item.quote && otherRef && (
          <blockquote className="border-l-2 border-accent pl-4 font-serif text-lg italic text-muted">
            &ldquo;{item.quote}&rdquo;
            <span className="mt-1 block text-sm not-italic text-faint">
              {otherRef.label}
              {otherRef.version && VERSION_NOTE[otherRef.version] && `, ${VERSION_NOTE[otherRef.version]}`}
            </span>
          </blockquote>
        )}
        {item.kjv && bibleRef && (
          <blockquote className="border-l-2 border-accent pl-4 font-serif text-lg italic text-muted">
            &ldquo;{item.kjv}&rdquo;
            <span className="mt-1 block text-sm not-italic text-faint">{bibleRef.label}, King James Version</span>
          </blockquote>
        )}

        {item.refs.length > 0 && (
          <section aria-label="Read it for yourself" className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">{asked && popVerdict(p) !== "no" ? "Where it comes from" : "Read it for yourself"}</h2>
            <ul className="flex flex-wrap gap-2">
              {item.refs.map((r) => (
                <li key={r.label}>
                  <Link href={refHref(r)} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-panel px-3 text-sm text-accent hover:bg-raised">
                    {r.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {item.source && (
          <section aria-label="Sources" className="space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">Source</h2>
            <p className="text-sm text-muted">{item.source}</p>
          </section>
        )}

        {(dive || article || theme) && (
          <section aria-label="Go further" className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">Go further</h2>
            <ul className="space-y-1">
              {dive && (
                <li>
                  <Link href={diveArticle ? `/articles/${diveArticle}` : `/pop-culture-bible#dd-${dive.id}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
                    Deep dive: {dive.title} →
                  </Link>
                </li>
              )}
              {article && (
                <li>
                  <Link href={`/articles/${article}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
                    Read the article →
                  </Link>
                </li>
              )}
              {theme && (
                <li>
                  <Link href={`/themes/${item.theme}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
                    Theme: {theme}, across the traditions →
                  </Link>
                </li>
              )}
            </ul>
          </section>
        )}

        <SharePageButton path={popPagePath(item.id)} title={title} text={`${title} ${popAnswer(p)}`} />

        <section aria-label="More like this" className="space-y-2 border-t border-line pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">{MORE[p.section]}</h2>
          <ul className="space-y-1">
            {more.map((m) => (
              <li key={m.item.id}>
                <Link href={popPagePath(m.item.id)} className="inline-flex min-h-11 items-center text-accent hover:underline">
                  {popPageTitle(m)}
                </Link>
              </li>
            ))}
          </ul>
          <p className="pt-2">
            <Link href="/pop-culture-bible" className="text-sm font-medium text-accent hover:underline">
              Every saying, book, film and song in Pop culture Bible →
            </Link>
          </p>
        </section>

        <footer className="border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version (public domain), quoted only in short phrases, exactly as written.
            {otherRef && " Other texts are quoted briefly from the translation named, as it reads on this site."}
            {!asked && " Books, films and songs are named and described, not quoted."}
          </p>
        </footer>
      </article>
    </main>
  );
}
