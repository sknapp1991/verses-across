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
import { openIn, studyTarget } from "@/lib/browser-tabs";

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

/** Name this browser tab, unless it already has a name (DomainMove names a site's tab after the site). */
export function nameWindow(name: string) {
  try {
    if (!window.name) window.name = name;
  } catch {
    /* fine without */
  }
}

/** Open an article or Study lab page in the study tab (buttons that aren't links: the More sheet's tiles); `here`: in
 * this window instead (installed app, pop-ups blocked, already the study tab). */
export function openStudy(href: string, here: () => void) {
  openIn(studyTarget(), href, here);
}
