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
import { useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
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
import { SITE_SIDE } from "@/lib/site";

/** `extra`: buttons before light/dark (the new Study lab index's badges button). */
const noop = () => () => {};

export function LabTopBar({ extra }: { extra?: ReactNode } = {}) {
  const privateHome = useContext(LabHome);
  const path = usePathname() ?? "";
  // shown inside another page's window (Ask AI's profile window, hub 1e7e3859): no bar of its own, and the visit
  // isn't counted twice (the page around it already counts)
  const framed = useSyncExternalStore(noop, () => window.self !== window.top, () => false);
  // the public tool you were last in, for the Study lab index's "Continue" (lab-last.ts; public tools only)
  useEffect(() => {
    if (window.self === window.top) noteLabVisit(path);
  }, [path]);
  // time on a lab page counts toward the level, like reading time (my brother, hub b7a80a20; activity.ts)
  useEffect(() => (window.self === window.top ? studyLabOpened() : undefined), []);
  const home = privateHome ?? "/study-lab";
  // on an index, the other way out: the private index links to the public lab, the public one needs nothing
  const onIndex = path === home;
  const allHref = onIndex ? (privateHome ? "/study-lab" : undefined) : home;
  const allLabel = onIndex ? "Study lab" : "All tools";
  if (framed) return null;
  return (
    <SlimTopBar
      fallback={onIndex ? "/read" : home}
      allHref={allHref}
      allLabel={allLabel}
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
