"use client";
/**
 * The Study lab's top bar (my brother, Dec 2: "a top navigation bar like articles to get back to home, previous page,
 * etc. and color/light dark mode in upper right on both"): the articles' slim bar (article-top-bar.tsx SlimTopBar,
 * hides on scroll down, back on scroll up, still with reduced motion, clear of the notch) with ⌂ Home / ← Previous
 * page / All tools on the left and light/dark and Colours on the right, on the public Study lab and the private lab
 * alike. Put it first inside the page's scrolling <main>.
 *
 * "Articles" (hub 21f5c6fa) follows from 640px up (phones keep the bar short; the index has an Articles pill).
 *
 * All tools goes to /study-lab, or to the private lab's index on a private page. The private address never appears in
 * a public bundle: founder-gate.tsx loads it after the founder check and hands it down through LabHome.
 */
import { useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarPopup, SlimTopBar } from "./article-top-bar";
import { LabHome } from "./lab-home";
import { ThemeToggle } from "./theme-toggle";
import { ColoursControl } from "./controls";
import { PaletteIcon } from "./icons";
import { noteLabVisit } from "@/lib/lab-last";
import { studyLabOpened } from "@/lib/activity";
import { ARTICLES_CROSS, crossLinksOn } from "@/lib/cross-links";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { fallbackLabel, LAB_GROUP, pageTab } from "@/lib/tab-kinds";

/**
 * A lab page's name for its tab (tabs.tsx): the public tools by their Study lab name; else the page's own title (the
 * private pages are all titled "Private", so their heading instead); else its address, "daily-life" → "Daily life".
 */
function labLabel(path: string, privateHome: string | null, t: string, title: string | null): string {
  if (path === "/study-lab") return "Study lab";
  if (privateHome && path === privateHome) return "Private lab";
  const pub = PUBLIC_LAB_PAGES.find((p) => p.href === path);
  if (pub) return pub.title;
  const doc = title?.split(" · ")[0].trim();
  if (doc && doc !== "Private" && doc !== SITE_NAME) return doc;
  const h1 = document.querySelector("main h1")?.textContent?.replace(/\s+/g, " ").trim();
  if (h1) return h1.length > 40 ? `${h1.slice(0, 38).trim()}…` : h1;
  return fallbackLabel(t);
}

/**
 * The page title last seen and the lab page it was read on. Right after a client-side visit the title can still be the
 * previous page's: then it isn't used until the second look (the heading or the address name the tab meanwhile).
 */
let seenTitle = { path: "", title: "" };
function currentTitle(path: string, first: boolean): string | null {
  const title = document.title;
  if (first && seenTitle.path && seenTitle.path !== path && seenTitle.title === title) return null;
  seenTitle = { path, title };
  return title;
}

/**
 * `extra`: buttons before light/dark (the new Study lab index's badges button). `tab`: this page's tab in the tab row
 * (hub 531db170), when the page knows it better than its address does (a study path and its day; null: no tab, the
 * Study paths list); left out, the page's address and title make it, the founder-only pages as "f:" tabs.
 */
export function LabTopBar({ extra, tab }: { extra?: ReactNode; tab?: { href: string; label: string } | null } = {}) {
  const privateHome = useContext(LabHome);
  const path = usePathname() ?? "";
  const kind: "p" | "f" = privateHome ? "f" : "p";
  // From the address (with its query: a lab page keeps its place there), once in the browser; the title again a
  // moment later, as a page's title can follow its first paint on a client-side visit.
  const [auto, setAuto] = useState<{ t: string; label: string } | null>(null);
  useEffect(() => {
    if (tab !== undefined) return;
    const read = (first: boolean) => {
      const t = pageTab(kind, path + window.location.search);
      if (t) setAuto({ t, label: labLabel(path, privateHome, t, currentTitle(path, first)) });
    };
    read(true);
    const id = setTimeout(() => read(false), 800);
    return () => clearTimeout(id);
  }, [tab, kind, path, privateHome]);
  const own = tab ? pageTab(kind, tab.href) : null;
  const pageTabs = {
    tab: tab === undefined ? auto : own && tab ? { t: own, label: tab.label } : null,
    group: LAB_GROUP.id,
    live: tab === undefined ? kind : undefined,
  };
  // the public tool you were last in, for the Study lab index's "Continue" (lab-last.ts; public tools only)
  useEffect(() => noteLabVisit(path), [path]);
  // time on a lab page counts toward the level, like reading time (my brother, hub b7a80a20; activity.ts)
  useEffect(() => studyLabOpened(), []);
  const home = privateHome ?? "/study-lab";
  // on an index, the other way out: the private index links to the public lab, the public one needs nothing
  const onIndex = path === home;
  const allHref = onIndex ? (privateHome ? "/study-lab" : undefined) : home;
  const allLabel = onIndex ? "Study lab" : "All tools";
  return (
    <SlimTopBar
      fallback={onIndex ? "/read" : home}
      allHref={allHref}
      allLabel={allLabel}
      tabs={pageTabs}
      more={
        crossLinksOn(SITE_SIDE) && (
          <Link href={ARTICLES_CROSS.href} className="underline underline-offset-2 hover:text-ink max-sm:hidden!">
            {ARTICLES_CROSS.name}
          </Link>
        )
      }
    >
      {extra}
      <ThemeToggle inline />
      <BarPopup id="lab-colours" label="Colours" title="Colours: the site's looks" wide icon={<PaletteIcon width={20} height={20} />}>
        {() => <ColoursControl />}
      </BarPopup>
    </SlimTopBar>
  );
}
