/**
 * The reader's tab row holds books only ("bible/mat/5", work/book/chapter). For one evening (Dec 9, commit 75a64898f)
 * it also held articles and Study lab pages as "a:/…", "p:/…" and "f:/…" (founder-only) tabs; my brother then chose a
 * plain Articles | Study lab switcher on those pages instead (section-tabs.tsx). Saved page tabs are dropped when the
 * settings load (settings.ts) and never sent on to Library Across (domain-move.tsx) or in a report (feedback.ts).
 * Plain functions, no React or catalog: safe in scripts (scripts/test-tab-kinds.mts) and in server files (layout.tsx).
 */

/** Open book tabs kept (across every tradition); past this the oldest is closed. Here, not in settings.ts ("use
 * client"), so the pre-paint script in layout.tsx (a server file) reads the number itself. */
export const MAX_TABS = 60;

/** A tab saved by the Dec 9 build for an article or lab page (or anything shaped like one): never a book. */
const PAGE_LIKE = /^[apf]:/;

export const isBookTab = (t: string) => !PAGE_LIKE.test(t);

/** Saved tabs (or recent ids) without the old page tabs. */
export const cleanTabs = (tabs: string[]) => tabs.filter(isBookTab);

/** Saved settings as sent to the other site (domain-move.tsx): no old page tabs, their ids or names. */
export function withoutPageTabs<T extends { tabs?: unknown; tabsRecent?: unknown; tabLabels?: unknown }>(s: T): T {
  const out = { ...s };
  const books = (x: unknown) => (Array.isArray(x) ? x.filter((t) => typeof t === "string" && isBookTab(t)) : x);
  if ("tabs" in out) out.tabs = books(out.tabs);
  if ("tabsRecent" in out) out.tabsRecent = books(out.tabsRecent);
  delete out.tabLabels;
  return out;
}
