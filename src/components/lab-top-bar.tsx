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
 * Share (hub fee6cfd5) is the first button on the right on every tool: the page's address as it is now (bar-share-button.tsx).
 *
 * All tools goes to /study-lab, or to the private lab's index on a private page. The private address never appears in
 * a public bundle: founder-gate.tsx loads it after the founder check and hands it down through LabHome.
 */
import { useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { BarPopup, SlimTopBar } from "./article-top-bar";
import { BarShareButton } from "./bar-share-button";
import { LabHome } from "./lab-home";
import { ColoursControl } from "./controls";
import { PaletteIcon } from "./icons";
import { noteLabVisit } from "@/lib/lab-last";
import { studyLabOpened } from "@/lib/activity";

/**
 * `extra`: buttons before light/dark (the new Study lab index's badges button). `spot`: the address the Study lab tab
 * comes back to (section-tabs.tsx, hub 531db170), when the page knows it better than its address does (a study path at
 * its day); left out, this page's address, read again as you leave (a lab page that keeps its place there).
 */
export function LabTopBar({ extra, spot, share = true }: { extra?: ReactNode; spot?: string; /** false on a page with a Share of its own that sends more (a Pop culture card's page: its answer too) */ share?: boolean } = {}) {
  const privateHome = useContext(LabHome);
  const path = usePathname() ?? "";
  // (the address with its query, once in the browser: the server renders none)
  const [auto, setAuto] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address's query is only readable in the browser
    setAuto(path + window.location.search);
  }, [path]);
  // the public tool you were last in, for the Study lab index's "Continue" (lab-last.ts; public tools only)
  useEffect(() => noteLabVisit(path), [path]);
  // time on a lab page counts toward the level, like reading time (my brother, hub b7a80a20; activity.ts)
  useEffect(() => studyLabOpened(), []);
  const home = privateHome ?? "/study-lab";
  // on an index, the other way out: the private index links to the public lab, the public one needs nothing
  const onIndex = path === home;
  // "All tools" stays; the bar's "Articles" link went (the Articles | Study lab tabs show it, my brother, hub 531db170)
  const allHref = onIndex ? (privateHome ? "/study-lab" : undefined) : home;
  const allLabel = onIndex ? "Study lab" : "All tools";
  return (
    <SlimTopBar
      fallback={onIndex ? "/read" : home}
      allHref={allHref}
      allLabel={allLabel}
      section={{ here: "lab", spot: spot ?? auto, founderPage: !!privateHome, live: spot === undefined }}
    >
      {/* Share first, in the same place as an article's (hub fee6cfd5); not on the private lab's pages */}
      {share && !privateHome && <BarShareButton />}
      {extra}
      <BarPopup id="lab-colours" label="Colours" title="Colours: the site's looks" wide icon={<PaletteIcon width={20} height={20} />}>
        {() => <ColoursControl />}
      </BarPopup>
    </SlimTopBar>
  );
}
