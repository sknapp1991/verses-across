/**
 * What a saved tab (settings `tabs`) is. The reader's tab row holds books and, on Verses Across, the articles and Study
 * lab pages you open too (my brother, hub 531db170: "so it is easier to cycle back and forth"):
 *   "bible/mat/5"                          a book, at its chapter (work/book/chapter)
 *   "a:/articles/<slug>[?depth=…]"         an article (the depth it was read at)
 *   "p:/study-paths?path=…&day=…&view=day" a public Study lab page, with the address it was left at
 *   "f:/<private lab>/…"                   a founder-only lab page (private lab, or a tool waiting to graduate): shown
 *                                          only on a device that passes the founder check (founder-gate.tsx)
 * A page tab's text never has "/" before its ":", so it can't be read as a book (and older code, which tests the part
 * before the first "/" against the catalog's works, just skips it).
 *
 * One tab per book, per article and per lab page: `tabId` names that one (a book: "work/book"; a page: its kind and
 * path, plus `?path=` when the address has one, so each study path gets its own tab). `tabsRecent` and `tabLabels`
 * are keyed by it. Plain functions, no React or catalog: safe in scripts (scripts/test-tab-kinds.mts) and the server.
 */

/** Open tabs kept (books of every tradition, articles and Study lab pages); past this the oldest is closed. Here, not in
 * settings.ts ("use client"), so the pre-paint script in layout.tsx (a server file) reads the number itself. */
export const MAX_TABS = 60;

export type TabKind = "book" | "article" | "lab" | "founder";

const PAGE_PREFIX: Record<string, TabKind> = { a: "article", p: "lab", f: "founder" };

/** Anything that starts like a page tab (valid or not): never a book. */
const PAGE_LIKE = /^[apf]:/;
/**
 * A page tab as saved: kind, ":", then a path on this site: one "/" (never "//" or "/\", which a browser reads as
 * another site), and no backslash, space or control character anywhere.
 */
const PAGE_TAB = /^[apf]:\/(?![/\\])[^\s\\\x00-\x1f]*$/;

/** Is this saved tab usable? Books as they always were; a page tab only as PAGE_TAB says (settings.ts drops the rest). */
export const validTab = (t: string) => !PAGE_LIKE.test(t) || PAGE_TAB.test(t);

/** The saved tabs that can be used; on Library Across (`pages` false) books only. */
export const cleanTabs = (tabs: string[], pages = true) => tabs.filter((t) => validTab(t) && (pages || !PAGE_LIKE.test(t)));

/** Settings as sent to the other site (domain-move.tsx): its tab row has no articles or lab pages. */
export function withoutPageTabs<T extends { tabs?: unknown; tabsRecent?: unknown; tabLabels?: unknown }>(s: T): T {
  const out = { ...s };
  const books = (x: unknown) => (Array.isArray(x) ? x.filter((t) => typeof t === "string" && !PAGE_LIKE.test(t)) : x);
  if ("tabs" in out) out.tabs = books(out.tabs);
  if ("tabsRecent" in out) out.tabsRecent = books(out.tabsRecent);
  delete out.tabLabels;
  return out;
}

export function tabKind(t: string): TabKind {
  const m = /^([apf]):\//.exec(t);
  return m && PAGE_TAB.test(t) ? PAGE_PREFIX[m[1]] : "book";
}

export const isBookTab = (t: string) => tabKind(t) === "book";

/** A page tab's address ("/articles/x?depth=short"); "" for a book. */
export const pageHref = (t: string) => (isBookTab(t) ? "" : t.slice(2)); // (valid page tabs only: a path on this site)

/** The page tab for an address: `kind` "a", "p" or "f", `href` a path (with its query) starting with "/". */
export function pageTab(kind: "a" | "p" | "f", href: string): string | null {
  const t = `${kind}:${href.split("#")[0]}`;
  return PAGE_TAB.test(t) ? t : null;
}

/** The tab's identity: "work/book" for a book; kind + path (+ "?path=<id>") for a page. */
export function tabId(t: string): string {
  if (isBookTab(t)) return t.split("/").slice(0, 2).join("/");
  const href = pageHref(t);
  const q = href.indexOf("?");
  const path = q < 0 ? href : href.slice(0, q);
  let sub: string | null = null;
  if (q >= 0) {
    try {
      sub = new URLSearchParams(href.slice(q + 1)).get("path");
    } catch {
      sub = null;
    }
  }
  return `${t.slice(0, 2)}${path.replace(/\/+$/, "") || "/"}${sub ? `?path=${sub}` : ""}`;
}

/** The pathname of a page tab ("/study-paths"); "" for a book. */
export const pagePath = (t: string) => pageHref(t).split("?")[0];

/** The tab row's groups for the page kinds (ids can't meet a tradition's id: those never start with "@"). */
export const ARTICLES_GROUP = { id: "@articles", name: "Articles" };
export const LAB_GROUP = { id: "@lab", name: "Study lab" };
export const pageGroup = (t: string) => (tabKind(t) === "article" ? ARTICLES_GROUP : LAB_GROUP);

/** A last-resort name for a page tab with no saved label: its last path segment, "word-journeys" → "Word journeys". */
export function fallbackLabel(t: string): string {
  if (tabKind(t) === "article") return "Article";
  const seg = pagePath(t).split("/").filter(Boolean).pop() ?? "";
  let name = seg;
  try {
    name = decodeURIComponent(seg);
  } catch {
    /* a stray "%": the segment as it is */
  }
  const words = name.replace(/[-_]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "Study lab";
}

export type TabState = { tabs: string[]; tabsRecent: string[]; tabLabels: Record<string, string> };

/** Labels for the open tabs only (a closed tab's name goes with it). */
export function keepLabels(tabs: string[], labels: Record<string, string>): Record<string, string> {
  const ids = new Set(tabs.map(tabId));
  const out: Record<string, string> = {};
  for (const k of Object.keys(labels)) if (ids.has(k)) out[k] = labels[k];
  return out;
}

/**
 * Open `t` (or move its tab there: a book to this chapter, a page to this address), most recent first; past `max`
 * the oldest tab goes. Returns null when nothing changes (so nothing is saved).
 */
export function withTab(s: TabState, t: string, max: number, label?: string): TabState | null {
  const id = tabId(t);
  const recent = [id, ...s.tabsRecent.filter((b) => b !== id)].slice(0, max);
  const i = s.tabs.findIndex((x) => tabId(x) === id);
  const labelChanges = !!label && s.tabLabels[id] !== label;
  if (i >= 0 && s.tabs[i] === t && s.tabsRecent[0] === id && !labelChanges) return null;
  let tabs: string[];
  if (i >= 0) {
    tabs = [...s.tabs];
    tabs[i] = t;
  } else tabs = [...s.tabs, t].slice(-max); // new: added at the end; past the limit, the oldest one closes
  const labels = label ? { ...s.tabLabels, [id]: label } : s.tabLabels;
  return { tabs, tabsRecent: recent, tabLabels: keepLabels(tabs, labels) };
}

/**
 * Sent on window (detail: the address) when a tab opens another page at the address on screen (two study paths, both
 * /study-paths): a page that can show it itself calls preventDefault (study-paths.tsx); else the address is loaded.
 */
export const TAB_HERE = "va-tab-here";
