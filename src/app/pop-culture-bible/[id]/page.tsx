import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { serverReadHref } from "@/lib/catalog";
import { POP_PAGES, popAnswer, popNeighbours, popPage, popPageDescription, popPagePath, popPageTitle } from "@/lib/pop-pages";
import { LabTopBar } from "@/components/lab-top-bar";

/**
 * One saying's own page (docs/recs-study-lab-dec23.md #1, my brother's "lets do it", Dec 23): "Is it in the Bible?",
 * where it comes from, the KJV's own words, and a link to read the verse. The everyday sayings and the "Did you know?"
 * sayings (src/lib/pop-pages.ts); built ahead of time, in the sitemap, Verses Across only. The full list is
 * /pop-culture-bible.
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
  return pageMetadata({ title: popPageTitle(p), description: popPageDescription(p), path: popPagePath(id), type: "article" });
}

const firstVerse = (v?: string) => (v ? v.split(/[-–]/)[0] : undefined);

export default async function Page({ params }: Props) {
  const { id } = await params;
  const p = popPage(id);
  if (!p || SITE_SIDE !== "scriptures") notFound();
  const { item } = p;
  const title = popPageTitle(p);
  const more = popNeighbours(p);
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <article className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            <Link href="/pop-culture-bible" className="hover:underline">
              Pop culture Bible
            </Link>{" "}
            · {p.section === "facts" ? "Did you know?" : "Sayings"}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
        </header>

        <p className="font-serif text-xl font-semibold text-ink">{popAnswer(p)}</p>
        <p className="text-lg text-ink">{item.note}</p>

        {item.kjv && (
          <blockquote className="border-l-2 border-accent pl-4 font-serif text-lg italic text-muted">
            &ldquo;{item.kjv}&rdquo;
            <span className="mt-1 block text-sm not-italic text-faint">
              {item.refs[0]?.label}, King James Version
            </span>
          </blockquote>
        )}

        {item.refs.length > 0 && (
          <section aria-label="Read the verses" className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">{p.section === "facts" ? "Read it for yourself" : "Where it comes from"}</h2>
            <ul className="flex flex-wrap gap-2">
              {item.refs.map((r) => (
                <li key={r.label}>
                  <Link
                    href={serverReadHref({ work: "bible", book: r.book, chapter: r.chapter }, ["kjv"], firstVerse(r.verse))}
                    className="inline-flex min-h-11 items-center rounded-xl border border-line bg-panel px-3 text-sm text-accent hover:bg-raised"
                  >
                    {r.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label="More sayings" className="space-y-2 border-t border-line pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">More {p.section === "facts" ? "sayings people think are in the Bible" : "sayings from the Bible"}</h2>
          <ul className="space-y-1">
            {more.map((m) => (
              <li key={m.item.id}>
                <Link href={popPagePath(m.item.id)} className="inline-block py-1.5 text-accent hover:underline">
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
          <p>Bible text: King James Version (public domain), quoted only in short phrases, exactly as written.</p>
        </footer>
      </article>
    </main>
  );
}
