"use client";
/**
 * Themes' top bar (Study lab v3 look, docs/study-lab-design-v3.md 5.7): the lab's slim bar (⌂ Home / ← Previous page /
 * "All themes", Share and Colours on the right), but not the lab's. Themes is not a lab tool (design section 6): no "All
 * tools" and no /study-lab fallback. Under it, the Articles | Study lab | Themes tabs (section-tabs.tsx; my brother, hub
 * af30dc19, Dec 24), with Themes marked and this page kept as the Themes tab's place. Themes is on Library Across too,
 * where there is no Articles or Study lab: SectionTabs draws nothing there, so its bar is as it was.
 * Themes is a study-tab page (round 4): the pages themselves (themes-list.tsx useReaderTab) name the window the study tab
 * and send links into the reader to the reader's tab, as Articles and the Study lab do, so the tabs here leave that to
 * them (studyTab false: once, not twice).
 */
import { BarPopup, SlimTopBar } from "./article-top-bar";
import { BarShareButton } from "./bar-share-button";
import { ColoursControl } from "./controls";
import { PaletteIcon } from "./icons";

/** `index`: on /themes itself (no "All themes" link, Previous page falls back to Home). `spot`: a theme's own address
 * ("/themes/forgiveness"), for the Themes tab to come back to. */
export function ThemesTopBar({ index = false, spot }: { index?: boolean; spot?: string }) {
  return (
    <SlimTopBar
      fallback={index ? "/" : "/themes"}
      allHref={index ? undefined : "/themes"}
      allLabel="All themes"
      section={{ here: "themes", spot: index ? "/themes" : (spot ?? null), studyTab: false }}
    >
      {/* Share first, as on every Study lab tool (hub fee6cfd5) */}
      <BarShareButton />
      <BarPopup id="themes-colours" label="Colours" title="Colours: the site's looks" wide icon={<PaletteIcon width={20} height={20} />}>
        {() => <ColoursControl />}
      </BarPopup>
    </SlimTopBar>
  );
}
