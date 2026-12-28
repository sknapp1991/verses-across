import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { TraditionLanding } from "@/components/tradition-landing";
import { hubSectionChips, TraditionHubMore } from "@/components/tradition-hub";
import { catalog } from "@/lib/catalog";
import { themeLinksForWorks } from "@/lib/landing-server";
import { jsonLdHtml } from "@/lib/page-meta";
import { ORIGINS, SITE_NAME, SITE_ORIGIN, SITE_SIDE } from "@/lib/site";
import { hasHub, hubPath } from "@/lib/tradition-hubs";
import { hubArticles, hubDescription, hubJsonLd, hubMetadata, hubStudyPaths, hubWorks } from "@/lib/tradition-hub-data";
import { START_HERE_PATH, START_HERE_TITLE } from "@/lib/tradition-doorways";
import { TRADITION_PAGES } from "@/lib/traditions";

/**
 * /traditions/<id>: a tradition's own page, the address search engines get for it (docs/seo-plan.md; the owner's yes,
 * Dec 28). The overview my brother designed (tradition-landing.tsx, the same one the app opens beside the menu at
 * /read?tradition=<id>, which names this address as its main copy), then every text of the tradition here, its
 * articles, themes and study paths (tradition-hub.tsx). Which traditions have one: src/lib/tradition-hubs.ts; any
 * other id is a real 404. Verses Across only (Library Across forwards to it).
 * Rendered per request, as the works' pages are: it reads its passages' text and /themes/refs.json through the static
 * files binding.
 */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const pageOf = (id: string) => (hasHub(id, "scriptures") ? TRADITION_PAGES[id] : null);
const namesOf = (id: string, name: string) => [name, ...catalog.religions.filter((r) => r.id === id).map((r) => r.name)];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const page = pageOf(id);
  if (!page) notFound();
  if (SITE_SIDE !== "scriptures") return {};
  return hubMetadata(page, SITE_SIDE);
}

export default async function TraditionHubPage({ params }: Props) {
  const { id } = await params;
  const page = pageOf(id);
  if (!page) notFound();
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}${hubPath(id)}`);
  const works = hubWorks(id, SITE_SIDE);
  const themes = await themeLinksForWorks(works.map((w) => w.work));
  const articles = hubArticles(id, namesOf(id, page.name));
  const paths = hubStudyPaths(id);
  const ld = hubJsonLd({
    id,
    name: page.name,
    description: hubDescription(page.tagline, works, page.startHere.map((x) => x.work)),
    works,
    siteName: SITE_NAME,
    origin: SITE_ORIGIN,
    listPath: START_HERE_PATH,
    listName: START_HERE_TITLE,
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(ld) }} />
      <TraditionLanding page={page} hub more={hubSectionChips({ works, articles, themes, paths })}>
        <TraditionHubMore name={page.name} works={works} articles={articles} themes={themes} paths={paths} />
      </TraditionLanding>
    </>
  );
}
