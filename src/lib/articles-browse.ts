/**
 * The /articles landing page's state, kept out of the component so it can be tested (scripts/test-articles.mts):
 * the filters, the ten volumes' buttons (my brother's ask, Dec 2: show what you are hovering and what is chosen) and
 * the depth links on each card (Short / Medium / Extensive open the article at that depth).
 */
import { DEPTH_LABEL, DEPTHS, volumeName, type ArticleSummary, type Depth } from "./articles";

export type ArticleFilters = { q: string; vol: number; trad: string; series: string; deep: boolean };
export const NO_FILTERS: ArticleFilters = { q: "", vol: 0, trad: "", series: "", deep: false };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function filterArticles(articles: ArticleSummary[], f: ArticleFilters) {
  const words = norm(f.q.trim()).split(/\s+/).filter(Boolean);
  return articles.filter((a) => {
    if (f.vol && a.volume !== f.vol) return false;
    if (f.trad && !a.traditions.includes(f.trad)) return false;
    if (f.series && a.series !== f.series) return false;
    if (f.deep && !a.depths.long) return false;
    if (!words.length) return true;
    const hay = norm([a.title, a.subtitle, a.summary, a.series ?? "", ...a.themes, ...a.traditions, volumeName(a.volume)].join(" "));
    return words.every((w) => hay.includes(w));
  });
}

/** Clicking a volume: choose it, or (when it is already the one shown) go back to all. */
export const toggleVolume = (current: number, n: number) => (current === n ? 0 : n);

/** A volume button's words: its count (or "Coming soon"), the hover/tooltip line, and whether it has nothing yet. */
export function volumeStatus(v: { n: number; name: string }, count: number, current: number) {
  const empty = count === 0;
  const countLabel = empty ? "Coming soon" : `${count} article${count === 1 ? "" : "s"}`;
  const selected = current === v.n;
  const hint = empty ? `${v.name}: no articles yet, coming soon` : selected ? `Showing ${v.name} (${countLabel}). Choose again to show all` : `Show ${v.name} (${countLabel})`;
  return { empty, selected, countLabel, hint };
}

/** The "Showing: Volume 1 · Pillars of the Soul" line above the list. */
export const showingLabel = (vol: number) => `Volume ${vol} · ${volumeName(vol)}`;

/**
 * A depth's own address. The article page reads ?depth= (article-reader.tsx pickDepth) and its canonical stays the
 * bare /articles/<slug> (app/articles/[slug]/page.tsx), so these links never make a second indexable page.
 */
export const depthHref = (slug: string, d: Depth) => `/articles/${slug}?depth=${d}`;

/** The depth links on a card: "Short · 3 min" → /articles/<slug>?depth=short, in Short / Medium / Extensive order. */
export const depthLinks = (a: Pick<ArticleSummary, "slug" | "depths">) =>
  DEPTHS.filter((d) => a.depths[d]).map((d) => ({ depth: d, label: `${DEPTH_LABEL[d]} · ${a.depths[d]!.minutes} min`, href: depthHref(a.slug, d) }));

/*
 * The depth a link asked for, handed to the article page on a client-side navigation. On such a navigation the
 * reader's first render can't read the new address yet (the URL changes after the new page commits; and
 * useSearchParams would make the prerendered article client-rendered up to a Suspense boundary, its text out of the
 * HTML), so a depth link leaves its choice here and the reader takes it synchronously: the right depth from the first
 * frame, no flash. A fresh load doesn't use this (the server renders the default; the inline script hides the text
 * until the switch).
 */
let intent: { slug: string; depth: Depth; at: number } | null = null;
/** How long a link's choice waits for its page (a navigation that never arrives must not pick a later visit's depth). */
export const DEPTH_INTENT_MS = 10_000;
export const setDepthIntent = (slug: string, depth: Depth, now = Date.now()) => {
  intent = { slug, depth, at: now };
};
/** The depth a link asked for this article, or null. (Read in a render, so it doesn't clear itself: see below.) */
export function depthIntent(slug: string, now = Date.now()): Depth | null {
  const i = intent;
  return i && i.slug === slug && now - i.at <= DEPTH_INTENT_MS ? i.depth : null;
}
/** Used up: the reader clears it once mounted (an effect, so React's double render in development still sees it). */
export const clearDepthIntent = () => {
  intent = null;
};

/** The reader's first depth on a client-side navigation: the link's choice, then the reader's saved one, then the default. */
export function firstDepth(have: Depth[], asked: Depth | null, saved: string | null): Depth {
  if (asked && have.includes(asked)) return asked;
  if (saved && have.includes(saved as Depth)) return saved as Depth;
  return have.includes("medium") ? "medium" : have[0];
}
