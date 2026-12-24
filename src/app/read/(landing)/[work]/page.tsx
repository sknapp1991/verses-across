import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { resolveLanding } from "@/lib/landing";
import { LandingPage, landingMetadata } from "@/components/landing-page";
import { DoorwayPage, doorwayMetadata } from "@/components/doorway-page";
import { doorwayPath, findDoorway } from "@/lib/restricted-doorways";
import { ORIGINS, SITE_SIDE } from "@/lib/site";

/**
 * /read/<work>: a work's own page (src/components/landing-page.tsx; which works have one: src/lib/landing.ts). In the
 * route group "(landing)", outside the reading app's frame (src/app/read/(app)/layout.tsx). An unknown work is a real
 * 404; a work that is one chapter, or the other site's, forwards (308).
 * Rendered per request (it reads /themes/refs.json and /offline/index.json through the static files binding), not
 * built ahead: ~1,200 pages across both sites, and the Worker's page cache is read-only (open-next.config.ts).
 */
export const dynamic = "force-dynamic";

type Props = PageProps<"/read/[work]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work } = await params;
  const door = findDoorway(work);
  if (door) return doorwayMetadata(door);
  const l = resolveLanding(work);
  if (!l) notFound();
  if (l.kind === "redirect") return {};
  return landingMetadata(l);
}

export default async function WorkPage({ params }: Props) {
  const { work } = await params;
  // a text its community keeps private: our description of it, on Verses Across only (src/lib/restricted-doorways.ts)
  const door = findDoorway(work);
  if (door) {
    if (SITE_SIDE === "library") permanentRedirect(`${ORIGINS.scriptures}${doorwayPath(door.id)}`);
    return <DoorwayPage d={door} />;
  }
  const l = resolveLanding(work);
  if (!l) notFound();
  if (l.kind === "redirect") permanentRedirect(l.to);
  return <LandingPage l={l} />;
}
