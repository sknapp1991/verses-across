import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ORIGINS, SITE_SIDE } from "@/lib/site";
import { SITE } from "@/lib/seo-shared";
import index from "../../../../public/articles/index.json";
import { shelfCopy, shortDescription, type Article, type ArticleSummary } from "@/lib/articles";
import { FEED_PATH, FEED_TITLE } from "@/lib/article-feed";
import { ArticleReader } from "@/components/article-reader";
import { TRADITION_DOORWAYS } from "@/lib/tradition-doorways";
import { hasHub, hubPath } from "@/lib/tradition-hubs";
import { TRADITION_PAGES } from "@/lib/traditions";

const ARTICLES = index as ArticleSummary[];
/** The article's share picture, made at build time (scripts/build-article-og.tsx). */
const ogImage = (slug: string) => `/og/articles/${slug}.png`;
type Props = { params: Promise<{ slug: string }> };

/** A doorway article's tradition page (/traditions/<id>), linked at its end; Kabbalah's is Judaism's. */
function traditionOf(slug: string): { href: string; name: string } | undefined {
  const door = TRADITION_DOORWAYS.find((d) => d.slug === slug);
  return door && hasHub(door.id) ? { href: hubPath(door.id), name: TRADITION_PAGES[door.id].name } : undefined;
}

/** Published articles and those in review (unlisted, noindex previews). Drafts are never built. */
export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return {};
  // its own share picture (scripts/build-article-og.tsx; docs/seo-plan.md: the page's openGraph replaced the site's image)
  const image = { url: ogImage(a.slug), width: 1200, height: 630, alt: `${a.title}: an article on Verses Across` };
  // the short line for search results and share cards (recs-articles-dec23 #3); the page itself shows the full summary
  const description = a.description || shortDescription(a.summary);
  return {
    title: a.title,
    description,
    alternates: { canonical: `/articles/${a.slug}`, types: { "application/rss+xml": [{ url: FEED_PATH, title: FEED_TITLE }] } },
    // a shared link shows the article, not the site's general card (my brother's question f677e0d7)
    openGraph: { type: "article", title: a.title, description, url: `${SITE}/articles/${a.slug}`, siteName: "Verses Across", publishedTime: a.date || undefined, modifiedTime: a.modified || a.date || undefined, tags: [...a.traditions, ...a.themes], images: [image] },
    twitter: { card: "summary_large_image", title: a.title, description, images: [image] },
    ...(a.status === "published" ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const meta = ARTICLES.find((x) => x.slug === slug);
  if (!meta) notFound();
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}/articles/${slug}`);
  const article = (await import(`../../../../public/articles/${slug}.json`)).default as Article;
  // the bookcase: published articles (a preview also shows the other previews)
  // (each a shelf copy: only what the bookcase, Up next and series progress read, so the page carries no summaries)
  const library = ARTICLES.filter((a) => a.status === "published" || (meta.status !== "published" && a.status === "review")).map(shelfCopy);
  // structured data: search engines read it as an article (title, summary, date, topics)
  const ld =
    meta.status === "published"
      ? {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: meta.title,
          description: meta.description || shortDescription(meta.summary),
          datePublished: meta.date,
          dateModified: meta.modified || meta.date,
          url: `${SITE}/articles/${meta.slug}`,
          mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE}/articles/${meta.slug}` },
          keywords: [...meta.traditions, ...meta.themes].join(", "),
          // signed by the team, as on the page (docs/seo-plan.md: no person named)
          author: { "@type": "Organization", name: "The Verses Across team", url: `${SITE}/about` },
          publisher: { "@type": "Organization", name: "Verses Across", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/icon-512.png` } },
          image: { "@type": "ImageObject", url: `${SITE}${ogImage(meta.slug)}`, width: 1200, height: 630 },
        }
      : null;
  // opened at another depth (?depth=, from a card's depth links): hide only the article's text until the reader has
  // switched, so the default depth doesn't flash first (globals.css). A failsafe shows it after 1.5 s regardless.
  const have = (["short", "medium", "long"] as const).filter((d) => meta.depths[d]);
  const fallback = have.includes("medium") ? "medium" : have[0];
  const depthScript = `(function(){try{var d=new URLSearchParams(location.search).get("depth");if(!d||d===${JSON.stringify(fallback)}||${JSON.stringify(have)}.indexOf(d)<0)return;var h=document.documentElement;h.setAttribute("data-depth-pending","");setTimeout(function(){h.removeAttribute("data-depth-pending")},1500)}catch(e){}})()`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: depthScript }} />
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <ArticleReader article={article} library={library} tradition={traditionOf(meta.slug)} />
    </>
  );
}
