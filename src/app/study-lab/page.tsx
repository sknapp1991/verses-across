import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { LabBadgesShelf } from "@/components/lab-badges-shelf";
import { PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { LabTopBar } from "@/components/lab-top-bar";
import { LandingSwitch } from "@/components/landing-switch";
import { StudyLabLanding } from "@/components/study-lab-landing";
import index from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";

/**
 * The study lab (my brother's ticket 7a62bb28, Nov 26): the study layers in one place. Linked from the top bar's Study
 * lab tab since Nov 28 (Verses Across, Advanced mode); still noindex and not in the sitemap: "visible tab but hidden
 * from search view for now".
 */
export const metadata: Metadata = {
  title: "Study lab",
  description: "Deeper ways into the texts.",
  robots: { index: false, follow: false },
};

/** The public lab's seven tools (src/lib/study-lab.ts). */
const LAYERS = PUBLIC_LAB_PAGES;
/** The published articles, just enough for the Article badges in the new page's badges button. */
const ARTICLES = (index as ArticleSummary[]).filter((a) => a.status === "published").map((a) => ({ slug: a.slug, volume: a.volume, depths: a.depths }));

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  // the redesign (hub 3f0f602e) in preview: founder devices and ?preview=new only (src/lib/landing-preview.ts)
  return <LandingSwitch current={<CurrentLab />} next={<StudyLabLanding articles={ARTICLES} />} />;
}

/** The Study lab index everyone sees until the redesign goes public. */
function CurrentLab() {
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Study lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Deeper ways in</h1>
          <p className="text-muted">Study layers being tried out before they join the rest of the site.</p>
        </header>
        <ul className="space-y-3">
          {LAYERS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="block rounded-2xl border border-line bg-panel p-4 hover:bg-raised">
                <span className="block font-serif text-xl font-semibold text-ink">{l.title} →</span>
                <span className="mt-1 block text-sm text-muted">{l.note}</span>
              </Link>
            </li>
          ))}
        </ul>
        <LabBadgesShelf />
        <p className="text-xs text-faint">
          <Link href="/" className="text-accent hover:underline">
            Verses Across
          </Link>
        </p>
      </div>
    </main>
  );
}
