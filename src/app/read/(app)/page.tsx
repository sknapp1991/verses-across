import type { Metadata } from "next";
import { HomePage } from "@/components/home-page";
import { TraditionLanding } from "@/components/tradition-landing";
import { SITE_SIDE } from "@/lib/site";
import { hasTraditionPage } from "@/lib/tradition-ids";
import { TRADITION_PAGES } from "@/lib/traditions";
import { hasHub } from "@/lib/tradition-hubs";
import { hubMetadata } from "@/lib/tradition-hub-data";

type Props = { searchParams: Promise<{ tradition?: string | string[] }> };

/** ?tradition=<id>: that tradition's landing page (my brother, hub 7de366c3), in the main area beside the menu. */
async function traditionOf(searchParams: Props["searchParams"]) {
  if (SITE_SIDE !== "scriptures") return null;
  const t = (await searchParams).tradition;
  const id = Array.isArray(t) ? t[0] : t;
  return id && hasTraditionPage(id) ? TRADITION_PAGES[id] : null;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = await traditionOf(searchParams);
  if (page)
    return hasHub(page.id)
      ? {
          // the same page has its own address, /traditions/<id> (src/app/traditions/[id]): search engines are pointed
          // there (its main copy), and this one, the app's way to open it beside the menu, folds into it
          ...hubMetadata(page, SITE_SIDE),
        }
      : {
          title: `${page.name}: an overview`,
          description: page.tagline,
          // (an address with ?tradition= and no page of its own: kept out of search)
          robots: { index: false, follow: true },
        };
  return {
    title: "Home",
    description:
      SITE_SIDE === "library"
        ? "Continue reading, take the tour, find themes and books like the ones you love."
        : "Continue reading, take the tour, explore themes and reading plans across the world's scriptures.",
    // The site's address ("/") is the one search engines know; this page is the app's own home screen.
    robots: { index: false, follow: true },
  };
}

// Rendered per request: the reading frame (src/app/read/(app)/layout.tsx) reads the address with useSearchParams and has no
// Suspense boundary (so bad chapter addresses can return a real 404), which a page built ahead of time would need.
export const dynamic = "force-dynamic";

/** The home page, inside the reading frame (src/app/read/(app)/layout.tsx); or a tradition's landing page. */
export default async function ReadHome({ searchParams }: Props) {
  const page = await traditionOf(searchParams);
  return page ? <TraditionLanding page={page} /> : <HomePage />;
}
