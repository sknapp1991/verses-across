"use client";
/**
 * Themes' top bar (Study lab v3 look, docs/study-lab-design-v3.md 5.7): the lab's slim bar (⌂ Home / ← Previous page /
 * "All themes", Share and Colours on the right), but not the lab's. Themes is not a lab tool (design section 6), and it is on
 * Library Across too, where there is no Study lab. So: no Articles | Study lab tabs, no "All tools", no /study-lab
 * fallback, and this page isn't remembered as the Study lab tab's place. Themes is a study-tab page all the same (round
 * 4): the pages themselves (themes-list.tsx useReaderTab) name the window the study tab and send links into the reader
 * to the reader's tab, as Articles and the Study lab do.
 */
import { BarPopup, SlimTopBar } from "./article-top-bar";
import { BarShareButton } from "./bar-share-button";
import { ColoursControl } from "./controls";
import { PaletteIcon } from "./icons";

/** `index`: on /themes itself (no "All themes" link, Previous page falls back to Home). */
export function ThemesTopBar({ index = false }: { index?: boolean }) {
  return (
    <SlimTopBar fallback={index ? "/" : "/themes"} allHref={index ? undefined : "/themes"} allLabel="All themes">
      {/* Share first, as on every Study lab tool (hub fee6cfd5) */}
      <BarShareButton />
      <BarPopup id="themes-colours" label="Colours" title="Colours: the site's looks" wide icon={<PaletteIcon width={20} height={20} />}>
        {() => <ColoursControl />}
      </BarPopup>
    </SlimTopBar>
  );
}
