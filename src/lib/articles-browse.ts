/**
 * The /articles landing page's state, kept out of the component so it can be tested (scripts/test-articles.mts):
 * the filters, choosing a volume, the order and the ox-plough grid (Articles v3), and
 * the depth links on each card (Short / Medium / Extensive open the article at that depth).
 */
import { doorwayForQuery, isTraditionDoorway } from "./tradition-doorways";
import { DEPTH_LABEL, DEPTHS, POP_SERIES, volumeName, type ArticleSummary, type Depth } from "./articles";
import { allSeries } from "./article-reading";

export type ArticleFilters = { q: string; vol: number; trad: string; series: string; deep: boolean };
export const NO_FILTERS: ArticleFilters = { q: "", vol: 0, trad: "", series: "", deep: false };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function filterArticles(articles: ArticleSummary[], f: ArticleFilters) {
  const words = norm(f.q.trim()).split(/\s+/).filter(Boolean);
  const door = doorwayForQuery(f.q)?.slug; // a tradition's name: its doorway first
  const found = articles.filter((a) => {
    if (f.vol && a.volume !== f.vol) return false;
    if (f.trad && !a.traditions.includes(f.trad)) return false;
    if (f.series && a.series !== f.series) return false;
    if (f.deep && !a.depths.long) return false;
    if (!words.length) return true;
    const hay = norm([a.title, a.subtitle, a.summary, a.series ?? "", ...a.themes, ...a.traditions, volumeName(a.volume)].join(" "));
    return a.slug === door || words.every((w) => hay.includes(w));
  });
  return door ? [...found.filter((a) => a.slug === door), ...found.filter((a) => a.slug !== door)] : found;
}

/**
 * A search or any filter is on. (The "Start here" strip of tradition doorways shows either way since hub e81cf735;
 * this decides only whether the doorways are listed again with the results, listedArticles below.)
 */
export const isFiltered = (f: ArticleFilters) => !!(f.q.trim() || f.vol || f.trad || f.series || f.deep);

/**
 * The articles listed under the search box: with nothing filtered, the doorways are only in the "Start here" strip,
 * not listed again; with a search or filter on they are listed with the other matches (a volume, the Extensive filter).
 */
export const listedArticles = (shown: ArticleSummary[], f: ArticleFilters) => (isFiltered(f) ? shown : shown.filter((a) => !isTraditionDoorway(a.slug)));

/** Clicking a volume: choose it, or (when it is already the one shown) go back to all. */
export const toggleVolume = (current: number, n: number) => (current === n ? 0 : n);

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

/* ---------- Articles v3 (hub b7f7ef6bd6e44c97): newest first, other orders, and the ox-plough grid ---------- */

/** The list's order: newest first (the publish day), or grouped by volume or by tradition. */
export type ArticleSort = "newest" | "volume" | "tradition";
export const SORTS: { id: ArticleSort; label: string }[] = [
  { id: "newest", label: "Newest first" },
  { id: "volume", label: "By volume" },
  { id: "tradition", label: "By tradition" },
];

/** Newest first by publish day (an empty day, in review, sorts last); then by title. */
export const byNewest = <T extends Pick<ArticleSummary, "date" | "title">>(list: T[]) =>
  [...list].sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title));

/** The newest published article (the big feature at the top), if any. */
export const newestPublished = (list: ArticleSummary[]) => byNewest(list.filter((a) => a.status === "published" && a.date))[0];

export type ArticleGroup = { key: string; label: string; note?: string; items: ArticleSummary[] };

/**
 * The list in its chosen order: one group (newest first), or a group per volume (in volume order, with its scope)
 * or per tradition (an article under its first tradition, so no card shows twice), newest first inside each.
 */
export function groupArticles(list: ArticleSummary[], sort: ArticleSort, volumes: { n: number; name: string; scope: string }[]): ArticleGroup[] {
  const sorted = byNewest(list);
  if (sort === "newest") return sorted.length ? [{ key: "all", label: "All articles", items: sorted }] : [];
  const groups = new Map<string, ArticleGroup>();
  for (const a of sorted) {
    const key = sort === "volume" ? String(a.volume) : a.traditions[0] ?? "Other";
    let g = groups.get(key);
    if (!g) {
      const v = volumes.find((x) => x.n === a.volume);
      g = sort === "volume" ? { key, label: v?.name ?? volumeName(a.volume), note: v?.scope, items: [] } : { key, label: key, items: [] };
      groups.set(key, g);
    }
    g.items.push(a);
  }
  const out = [...groups.values()];
  return sort === "volume" ? out.sort((a, b) => Number(a.key) - Number(b.key)) : out.sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * Where the i-th article (0 = newest) sits in a grid of `cols` columns laid out as the ox ploughs (boustrophedon, my
 * brother's idea): row 1 left to right, row 2 right to left, and so on. 1-based grid row and column. The page keeps
 * the newest-first order in the HTML (screen readers, tab order) and places each card with these.
 */
export function plowCell(i: number, cols: number) {
  const c = Math.max(1, Math.floor(cols));
  const row = Math.floor(i / c);
  const at = i % c;
  return { row: row + 1, col: (row % 2 ? c - 1 - at : at) + 1 };
}

/** The grid's column counts and the widths they start at (articles-landing.tsx's classes: 1, sm: 2, lg: 3). */
export const PLOW_COLUMNS = [
  { cols: 1, minPx: 0 },
  { cols: 2, minPx: 640 },
  { cols: 3, minPx: 1024 },
];

/* ---------- What is here now (hub e81cf735): the Articles page's lede and its meta description, from the published list ---------- */

export type ArticlesSummary = { doorways: number; themes: string[]; series: { label: string; films: boolean }[]; count: number };

/** "The Serpent" -> "the serpent"; "The World Tree" -> "the world tree" (a spine, for the middle of a sentence). */
const inSentence = (s: string) => s.toLowerCase();

/**
 * What the published list holds: how many tradition doorways; two themes followed through the most traditions (not a
 * doorway, not in a series), by their spine names; the series (On Truth, Pop culture Bible…); and the count.
 */
export function articlesSummary(published: ArticleSummary[]): ArticlesSummary {
  const series = allSeries(published);
  const inSeries = new Set(series.flatMap((s) => s.members.map((a) => a.slug)));
  const themes = published
    .filter((a) => !isTraditionDoorway(a.slug) && !inSeries.has(a.slug) && !a.series && a.traditions.length >= 4)
    .sort((a, b) => b.traditions.length - a.traditions.length || a.slug.localeCompare(b.slug))
    .slice(0, 2)
    .map((a) => inSentence(a.spine || a.title.split(":")[0]));
  return {
    doorways: published.filter((a) => isTraditionDoorway(a.slug)).length,
    themes,
    series: series.map((s) => ({ label: s.label, films: s.label === POP_SERIES })),
    count: published.length,
  };
}

/** The /articles meta description, from the same summary (at most DESCRIPTION_MAX characters with today's list). */
export function articlesDescription(published: ArticleSummary[]) {
  const s = articlesSummary(published);
  const films = s.series.some((x) => x.films);
  const start = s.doorways ? `Doorways into ${s.doorways} of the world's traditions, themes traced through their scriptures and symbols` : "Themes traced through the world's scriptures and symbols";
  return `${start}${films ? ", and film deep dives" : ""}. Each in up to three depths.`;
}
