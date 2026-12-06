import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { ORIGINS, SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { PageChrome } from "@/components/page-chrome";
import { ArticlesIndexBar } from "@/components/article-top-bar";
import { ArticlesBrowser, LibraryViewToggle } from "@/components/articles-browser";
import index from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";
import { startHere } from "@/lib/article-reading";
import { START_HERE, START_HERE_NOTE } from "@/lib/articles-start-here";
import { ArticlesLanding } from "@/components/articles-landing";
import { LandingSwitch } from "@/components/landing-switch";

/** Only published articles are listed (previews in review: /articles?preview=1 loads them in the browser). */
const PUBLISHED = (index as ArticleSummary[]).filter((a) => a.status === "published");
/** "New here? Start with these" (src/lib/articles-start-here.ts, chosen by hand): the published ones, in order. */
const START = startHere(START_HERE, index as ArticleSummary[]).list;

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Articles",
    ogTitle: "Articles on the world's scriptures",
    description:
      "Articles on the world's scriptures, symbols and ideas, each in up to three depths: a short read, a medium one and an extensive study.",
    path: "/articles",
  }),
  ...(PUBLISHED.length ? {} : { robots: { index: false, follow: true } }), // indexed once the first article is up
};


/**
 * Articles (ROADMAP AR, my brother's design, hub 5e5cf67c): published articles with search and filters, and the ten
 * volumes. Articles: data/articles/<slug>/ → scripts/build-articles.mts → public/articles/.
 */
export default function ArticlesPage() {
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}/articles`); // a Verses Across page
  const start = START.map((a) => ({ slug: a.slug, note: START_HERE_NOTE[a.slug] }));
  // the redesign (hub 3f0f602e) in preview: founder devices and ?preview=new only (src/lib/landing-preview.ts)
  return <LandingSwitch current={<CurrentArticlesPage start={start} />} next={<ArticlesLanding articles={PUBLISHED} startHere={start} />} />;
}

/** The Articles page everyone sees until the redesign goes public. */
function CurrentArticlesPage({ start }: { start: { slug: string; note?: string }[] }) {
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <ArticlesIndexBar />
      <PageChrome fallback="/read" />
      <div className="mx-auto max-w-4xl space-y-8 px-4 pb-16 pt-6 leading-relaxed md:px-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-serif text-3xl font-semibold text-ink">Articles</h1>
            <LibraryViewToggle />
          </div>
          <p>
            Articles on the world&rsquo;s scriptures, symbols and ideas: what the traditions say, where they meet and where they
            differ. Each comes in up to three depths: a short read, a medium one and an extensive study. Switch at the top of an article.
          </p>
        </header>
        <ArticlesBrowser articles={PUBLISHED} startHere={start} />
      </div>
    </main>
  );
}
