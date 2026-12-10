/**
 * The two browser tabs of Verses Across (hub 531db170, option B): the reader's own tab, and one study tab for the
 * articles and the Study lab (section-last.ts STUDY_WINDOW). Called only in the browser (clicks, effects).
 *
 * The reader's tab is the one DomainMove names after the site ("site-versesacross.com", one tab per site, ticket
 * 83ae5216): links into the reader target that name rather than renaming the tab. An installed app (standalone) has no
 * browser tabs to speak of: everything stays in its one window there (the Articles | Study lab switcher still works).
 */
import { STUDY_WINDOW } from "./section-last";

/** A site's tab name, as DomainMove gives it (and forwardTo opens it): "site-" + host without "www.". */
export const siteWindowName = (host: string) => `site-${host.replace(/^www\./, "")}`;

/** The installed app (home screen / PWA): one window, no named tabs. */
export function standalone(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

/** The reader's tab, for a link into the reader from an article or lab page; null: stay in this window. */
export function readerTarget(): string | null {
  return standalone() ? null : siteWindowName(window.location.host);
}

/** The study tab, for a link to an article or lab page from the reader; null: stay in this window. */
export function studyTarget(): string | null {
  return standalone() ? null : STUDY_WINDOW;
}

/** An article or Study lab page is on screen (section-tabs.tsx counts itself in while mounted). */
let studyPages = 0;
export function enterStudyPage(): () => void {
  studyPages++;
  return () => {
    studyPages--;
  };
}
export const onStudyPage = () => studyPages > 0;

/**
 * Open `href` in the tab named `name` and bring it forward; `here` when there's no such tab to use (no name, this tab
 * is that tab already, pop-ups blocked).
 */
export function openIn(name: string | null, href: string, here: () => void) {
  if (!name || window.name === name) return here();
  const w = window.open(href, name);
  if (!w) here();
  else w.focus();
}
