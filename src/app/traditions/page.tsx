import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { ORIGINS, SITE_NAME, SITE_ORIGIN, SITE_SIDE } from "@/lib/site";
import { jsonLdHtml, pageMetadata } from "@/lib/page-meta";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { TraditionDoorwayGrid } from "@/components/tradition-doorways";
import { START_HERE_PATH, START_HERE_TITLE, TRADITION_DOORWAYS } from "@/lib/tradition-doorways";
import index from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";

const PUBLISHED = (index as ArticleSummary[]).filter((a) => a.status === "published");

export const metadata: Metadata = pageMetadata({
  title: START_HERE_TITLE,
  description:
    "New to a religion or tradition? Short introductions to Christianity, Judaism, Islam, Hinduism, Buddhism, Sikhism and more, each with where to start reading.",
  path: START_HERE_PATH,
});

/** /traditions: the 20 tradition doorway articles on one page (my brother, hub 70070689). Verses Across only. */
export default function TraditionsPage() {
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}${START_HERE_PATH}`);
  const list = TRADITION_DOORWAYS.filter((t) => PUBLISHED.some((a) => a.slug === t.slug));
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_ORIGIN}${START_HERE_PATH}`,
    url: `${SITE_ORIGIN}${START_HERE_PATH}`,
    name: START_HERE_TITLE,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_ORIGIN}/` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: list.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${SITE_ORIGIN}/articles/${t.slug}` })),
    },
  };
  return (
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(ld) }} />
      <PageChrome fallback="/articles" />
      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-2">
          <BackLink fallback="/articles" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">{START_HERE_TITLE}</h1>
          <p className="max-w-3xl">
            New to a tradition? Each of these is a short way in, drawn from its own texts: what it holds, how it is practised, and where
            to start reading.
          </p>
        </header>
        <TraditionDoorwayGrid articles={PUBLISHED} detail />
        <p className="border-t border-line pt-4 text-sm">
          Also: <Link href="/articles" className="underline underline-offset-2 hover:text-ink">all articles</Link> ·{" "}
          <Link href="/scriptures" className="underline underline-offset-2 hover:text-ink">all scriptures</Link>
        </p>
      </div>
    </main>
  );
}
