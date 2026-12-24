/**
 * The Articles | Study lab | Themes switcher on article, lab and Themes pages (Themes joined Dec 24, hub af30dc19: "I agree
 * with all your suggestions") (section-tabs.tsx; my brother, hub 531db170: "just the
 * tabs should be Articles and Study lab ... the focus point is on your current lab or article, before back to menu /
 * landing page"). Each tab remembers the last page you were on in its section, on this device only
 * (va-section-last:v1): never synced, never in a feedback report (feedback.ts sends settings only) and never sent to
 * Library Across (domain-move.tsx sends its KEYS only). Founder-only lab pages are kept apart ("founder") and used only
 * on a device that passes the founder check.
 * Plain functions (storage wrapped in try): safe in scripts (scripts/test-tab-kinds.mts) and on the server.
 */

export type Section = "articles" | "lab" | "themes";
export type Slot = "articles" | "lab" | "founder" | "themes";
export type Spot = { href: string; at: number };
export type SectionLast = Partial<Record<Slot, Spot>>;

export const SECTION_LAST = "va-section-last:v1";
export const LANDING: Record<Section, string> = { articles: "/articles", lab: "/study-lab", themes: "/themes" };
/** The tabs, in order. */
export const SECTIONS: readonly Section[] = ["articles", "lab", "themes"];

/** A path on this site: one "/" (never "//" or "/\", which a browser reads as another site), no backslash, space or control character. */
const PATH = /^\/(?![/\\])[^\s\\\x00-\x1f]*$/;
export const safePath = (h: unknown): h is string => typeof h === "string" && h.length <= 500 && PATH.test(h);

/** An article address: /articles or /articles/<slug>[?…]. */
const isArticlePath = (h: string) => /^\/articles(?:[/?]|$)/.test(h);
/** A Themes address: /themes or /themes/<id>[?…]. */
const isThemesPath = (h: string) => /^\/themes(?:\/[a-z0-9-]+)?(?:[?]|$)/.test(h);
/** Can `href` be kept in `slot`? Articles hold article addresses, Themes Themes addresses, the lab neither (nor
 * anything else starting /themes, such as /themes/a/b: Fable, Dec 24). */
const fits = (slot: Slot, h: string) => (slot === "articles" ? isArticlePath(h) : slot === "themes" ? isThemesPath(h) : !isArticlePath(h) && h.indexOf("/themes") !== 0);

/** Whatever was stored, as far as it can be trusted. */
export function cleanLast(x: unknown): SectionLast {
  const out: SectionLast = {};
  if (!x || typeof x !== "object" || Array.isArray(x)) return out;
  for (const slot of ["articles", "lab", "founder", "themes"] as Slot[]) {
    const s = (x as Record<string, unknown>)[slot] as Partial<Spot> | undefined;
    if (!s || !safePath(s.href) || typeof s.at !== "number") continue;
    if (!fits(slot, s.href.split("#")[0])) continue;
    out[slot] = { href: s.href.split("#")[0], at: s.at };
  }
  return out;
}

/** `last` with `href` as the page last seen in `slot`. Unchanged (the same object) for an address that can't be kept. */
export function withSpot(last: SectionLast, slot: Slot, href: string, at: number): SectionLast {
  const h = href.split("#")[0];
  if (!safePath(h) || !fits(slot, h)) return last;
  if (last[slot]?.href === h) return last;
  return { ...last, [slot]: { href: h, at } };
}

/**
 * Where a section's tab goes from a page in `here`: the section you're in → its landing page (the way back to the
 * list); the other → the page last seen there (for the lab, a founder-only page only on a founder's device, whichever
 * of the two was seen last), else its landing page.
 */
export function sectionHref(section: Section, here: Section, last: SectionLast, founder: boolean): string {
  if (section === here) return LANDING[section];
  if (section === "articles") return last.articles?.href ?? LANDING.articles;
  if (section === "themes") return last.themes?.href ?? LANDING.themes;
  const pub = last.lab;
  const own = founder ? last.founder : undefined;
  const pick = own && (!pub || own.at > pub.at) ? own : pub;
  return pick?.href ?? LANDING.lab;
}

export function loadLast(): SectionLast {
  try {
    return cleanLast(JSON.parse(localStorage.getItem(SECTION_LAST) ?? "null"));
  } catch {
    return {};
  }
}

/** Note the page on screen as the last one in `slot`; returns what is kept now. */
export function noteSpot(slot: Slot, href: string): SectionLast {
  const last = loadLast();
  const next = withSpot(last, slot, href, Date.now());
  if (next !== last) {
    try {
      localStorage.setItem(SECTION_LAST, JSON.stringify(next));
    } catch {
      /* storage blocked: the tabs go to the landing pages */
    }
  }
  return next;
}

/* ---------- which browser tab a link opens in (hub 531db170, option B) ---------- */

/** The browser tab the articles and Study lab open in from the reader (one, reused). The reader's own tab keeps the
 * site's name (browser-tabs.ts readerTarget). */
export const STUDY_WINDOW = "va-study";

/** Study lab tools waiting to graduate (private-lab.ts GRADUATING_PAGES), at public addresses: named here so the
 * reader's bundle never carries the private lab's own address (scripts/test-tab-kinds.mts checks the two lists agree). */
export const GRADUATING = ["/translation-lab", "/learn-alphabets", "/memorize", "/slow-reading", "/literary-shape", "/commentary"];

/** Is this path an article or Study lab page (opened from the reader in the study tab)? `labPaths`: the public tools. */
export function isStudyPath(pathname: string, labPaths: readonly string[]): boolean {
  const p = pathname.replace(/\/+$/, "") || "/";
  // (Pop culture Bible's saying pages, /pop-culture-bible/<id>, since Dec 23; Themes and a theme's page, Dec 24: my
  // brother asked why their verse links behaved differently from an article's)
  return isArticlePath(p) || p === "/study-lab" || p === "/study-paths" || labPaths.includes(p) || GRADUATING.includes(p) || /^\/pop-culture-bible\/[a-z0-9-]+$/.test(p) || p === "/themes" || /^\/themes\/[a-z0-9-]+$/.test(p);
}

/** Is this path the reader's (a chapter, the reader's start, or "/", which goes on to it)? */
export const isReaderPath = (pathname: string) => pathname === "/" || /^\/read(?:\/|$)/.test(pathname);
