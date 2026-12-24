"use client";
/**
 * Articles | Study lab | Themes: three tabs under the top bar of every article, Study lab and Themes page (Themes joined
 * Dec 24, hub af30dc19; before that it was two tabs, Articles | Study lab) (my brother, hub 531db170: "just
 * the tabs should be Articles and Study lab, no separate sub tabs needed. The focus point is on your current lab or
 * article, before back to menu / landing page"). The section you're in is highlighted. Each tab goes back to the last
 * page you were on in its section (an article at its depth, a lab page with its place, e.g. a study path's day); the
 * tab of the section you're in goes to its landing page (/articles, /study-lab); nothing seen yet: the landing page.
 * What's remembered and where: lib/section-last.ts. Shown in Simple mode too (three light links, nothing to hide).
 * Verses Across only: Library Across has no Articles or Study lab, so its Themes pages keep their bar without tabs.
 * Three tabs fit a 360px phone: three equal columns of 120px, the longest label ("Study lab") about 65px.
 *
 * The articles and lab open in their own browser tab from the reader (link-targets.ts); here, a link into the reader
 * (a verse) opens in the reader's tab.
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SITE_SIDE } from "@/lib/site";
import {
  isReaderPath,
  loadLast,
  noteSpot,
  sectionHref,
  SECTIONS,
  STUDY_WINDOW,
  type Section,
  type SectionLast,
  type Slot,
} from "@/lib/section-last";
import { enterStudyPage, readerTarget } from "@/lib/browser-tabs";
import { nameWindow, useLinkTargets } from "./link-targets";

const toReader = (pathname: string) => (isReaderPath(pathname) ? readerTarget() : null);

const LABELS: Record<Section, { name: string; title: string }> = {
  articles: { name: "Articles", title: "Articles: back to the article you were reading (here already: all articles)" },
  lab: { name: "Study lab", title: "Study lab: back to the tool you were using (here already: all tools)" },
  themes: { name: "Themes", title: "Themes: back to the theme you were reading (here already: all themes)" },
};

/**
 * `here`: this page's section. `spot`: this page's address to remember (null: the section's landing, kept too: it's
 * where you were). `founderPage`: a founder-only lab page (kept apart). `live`: the page keeps its place in the
 * address, so the address is read again as you leave. `studyTab`: make this the study tab and send reader links to the
 * reader's tab (false on Themes, whose pages do that themselves, Library Across included: themes-list.tsx useReaderTab).
 */
export function SectionTabs({
  here,
  spot,
  founderPage = false,
  live = false,
  studyTab = true,
}: {
  here: Section;
  spot: string | null;
  founderPage?: boolean;
  live?: boolean;
  studyTab?: boolean;
}) {
  const slot: Slot = here === "articles" ? "articles" : here === "themes" ? "themes" : founderPage ? "founder" : "lab";
  const [last, setLast] = useState<SectionLast>({});
  const [founder, setFounder] = useState(founderPage);
  useEffect(() => {
    if (SITE_SIDE !== "scriptures") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's record is only readable in the browser
    setLast(spot ? noteSpot(slot, spot) : loadLast());
  }, [slot, spot]);
  // A founder-only lab page remembered, seen from a public page: used only if this device passes the founder check.
  const needCheck = !founderPage && !!last.founder;
  useEffect(() => {
    if (!needCheck) return;
    let alive = true;
    void import("@/lib/issued-badges")
      .then((m) => m.keptFounder())
      .then(
        (b) => alive && setFounder(!!b),
        () => alive && setFounder(false),
      );
    return () => {
      alive = false;
    };
  }, [needCheck]);
  // Leaving: the address as it is now (only while it's still this page: a page already moved on leaves it be).
  const reread = useCallback(() => {
    if (!live || !spot) return;
    const now = window.location.pathname + window.location.search;
    if (window.location.pathname === spot.split("?")[0]) noteSpot(slot, now);
  }, [live, spot, slot]);
  useEffect(() => reread, [reread]);
  // (this tab is the study tab, unless it already has a name; RefLink, Previous page and the helper send reader pages
  // to the reader's tab while a study page is on screen: browser-tabs.ts)
  useEffect(() => {
    if (!studyTab) return;
    nameWindow(STUDY_WINDOW);
    return enterStudyPage();
  }, [studyTab]);
  useLinkTargets(toReader, SITE_SIDE === "scriptures" && studyTab);
  if (SITE_SIDE !== "scriptures") return null;
  // (44px tall: the tap target; three equal columns on a phone, so the three fit a 360px screen)
  return (
    <nav aria-label="Articles, Study lab or Themes" className="border-t border-line bg-panel print:hidden">
      <div className="mx-auto grid h-11 max-w-[120rem] grid-cols-3 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:flex sm:gap-1 md:pl-6">
        {SECTIONS.map((s) => {
          const on = s === here;
          const href = sectionHref(s, here, last, founder);
          return (
            <Link
              key={s}
              href={href}
              onClick={reread}
              aria-current={on ? (spot === href || spot === null ? "page" : "true") : undefined}
              title={LABELS[s].title}
              className={`flex min-w-0 items-center justify-center whitespace-nowrap border-b-2 px-2 text-sm sm:px-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:min-w-28 ${
                on ? "border-accent font-semibold text-ink" : "border-transparent text-muted hover:bg-raised hover:text-ink"
              }`}
            >
              {LABELS[s].name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
