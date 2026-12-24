"use client";
/**
 * Two browser tabs (my brother, hub 531db170, option B: "the new browser tab has the article and study lab tabs"):
 * from the reader, a link to an article or a Study lab page opens in one study tab (window name "va-study", reused by
 * every later link); from an article or lab page, a link into the reader (a verse, Home) opens in the reader's tab (the
 * site-named tab, browser-tabs.ts). Links inside each side stay in their tab; the installed app stays in one window.
 *
 * One listener instead of a target on every link: on a click (capture, before Next's Link sees it) the link gets its
 * `target`, so the browser opens it as a plain link with a target, and Next's Link leaves it to the browser. Links that
 * already have a target, modified clicks (new tab, download) and other sites are left alone. No rel=noopener: both
 * tabs are this site, and noopener would stop a named tab from being found again (a new one every time).
 */
import { useEffect } from "react";
import { openIn, siteWindowName, standalone, studyTarget } from "@/lib/browser-tabs";
import { isReaderPath, isStudyPath } from "@/lib/section-last";
import { SITE_SIDE } from "@/lib/site";
import { PUBLIC_LAB_PAGES } from "@/lib/study-lab";

/** While mounted: a click on a link of this site gets the window `rule` names for its path (null: as it is). */
export function useLinkTargets(rule: (pathname: string) => string | null, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.hasAttribute("target") || a.hasAttribute("download")) return;
      if (a.origin !== window.location.origin) return;
      const name = rule(a.pathname);
      if (name && name !== window.name) a.setAttribute("target", name);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [rule, enabled]);
}

/**
 * The name a tab should take when a page asks for `name` (the study tab), or null to leave it be. A tab with no name
 * takes it; so does a tab carrying the site's own name (DomainMove names every unnamed tab after the site, before the
 * page's own code runs) when the page is an article, Study lab or Themes page (isStudyPath): otherwise a study page
 * opened straight into a fresh tab kept the reader's name, and its verse links replaced it instead of opening the
 * reader's tab (Fable, Dec 24). Left be: the installed app (one window), a reader page (the reader keeps its name), and
 * a tab with any other name (the study tab itself, or a name given elsewhere). The cost, accepted: a link back from the
 * sister site looks for the site-named tab and opens a new one; and Back from a renamed tab shows the reader in the
 * study-named tab (its reader links then open a fresh site-named tab).
 */
export function studyTabName(current: string, name: string, host: string, pathname: string, isStandalone: boolean): string | null {
  if (isStandalone) return null;
  if (!current) return name;
  if (current === name) return null;
  if (current === siteWindowName(host) && !isReaderPath(pathname) && isStudyPath(pathname, LAB_PATHS)) return name;
  return null;
}
const LAB_PATHS = PUBLIC_LAB_PAGES.map((p) => p.href);

/** Name this browser tab the study tab (studyTabName says when). Verses Across only: Library Across has no study tab,
 * and its site-named tab must keep its name so links from Verses Across find it again (Fable, Dec 24). */
export function nameWindow(name: string) {
  if (SITE_SIDE !== "scriptures") return;
  try {
    const next = studyTabName(window.name, name, window.location.host, window.location.pathname, standalone());
    if (next) window.name = next;
  } catch {
    /* fine without */
  }
}

/** Open an article or Study lab page in the study tab (buttons that aren't links: the More sheet's tiles); `here`: in
 * this window instead (installed app, pop-ups blocked, already the study tab). */
export function openStudy(href: string, here: () => void) {
  openIn(studyTarget(), href, here);
}
