/**
 * The Articles' badges (hub 3f0f602e, my brother: "good with all"): the rules alone, worked out from what the articles
 * already keep on this device (the read ticks in va-article-read:v1, the reflection answers in
 * va-article-answers:v1 and, since hub 4de9ca22, the highlights in va-article-marks:v1 and the Study guide saves in
 * va-article-saved:v1). No storage and no browser here, so scripts/test-article-badges.mts can check them.
 * Earned ones are remembered next to the Study lab's (lab-badges.ts rememberEarned: the same va-lab-earned:v1 store,
 * synced entry by entry as the "lab" area), so a badge stays once won.
 * Old Safari safe: no .at, no flatMap needed, no Intl.Segmenter.
 */
import { DEPTHS } from "./articles";
import { seriesKey } from "./article-reading";

export type ArticleBadge = { id: string; name: string; icon: string; how: string; href: string };

/**
 * The Article badges (ids start with "article-" so they never meet a lab badge's id). Ids never change once out: an
 * earned one is kept by its id. New ones go at the end.
 */
export const ARTICLE_BADGES: ArticleBadge[] = [
  { id: "article-first", name: "First article", icon: "📖", how: "Read your first article (tick it read at the end).", href: "/articles" },
  { id: "article-volume", name: "A whole volume", icon: "📚", how: "Read every article in one volume that has at least 3.", href: "/articles" },
  { id: "article-depths", name: "All three depths", icon: "🪜", how: "Read one article in all three depths: Short, Medium and Extensive.", href: "/articles" },
  { id: "article-reflections", name: "Five reflections", icon: "✍️", how: "Write 5 answers to the reflection questions at the end of articles.", href: "/articles" },
  { id: "article-weeks", name: "Four weeks of reading", icon: "🗓️", how: "Read articles in 4 different weeks.", href: "/articles" },
  // more (my brother, hub 4de9ca22): each from what the articles already keep (reads, answers, highlights, saves)
  { id: "article-five", name: "Five articles", icon: "🔖", how: "Read 5 different articles.", href: "/articles" },
  { id: "article-every-volume", name: "Every volume", icon: "🗃️", how: "Read an article in every volume that has articles out.", href: "/articles" },
  { id: "article-series", name: "The whole series", icon: "🔗", how: "Read every part of a series, like On Truth.", href: "/articles" },
  { id: "article-ponder", name: "Ponderer", icon: "🪶", how: "Answer a reflection question in 5 different articles.", href: "/articles" },
  { id: "article-highlights", name: "Ten highlights", icon: "🖍️", how: "Highlight 10 passages in articles.", href: "/articles" },
  { id: "article-gathered", name: "Gatherer", icon: "🧺", how: "Save 25 verses, words, names or books from articles' Study guides.", href: "/articles" },
];

export type BadgeProgress = { have: number; need: number };
type ReadMap = Record<string, Partial<Record<string, string>> | undefined>;
type Listed = { slug: string; volume: number; title?: string; series?: string };
/** What else the articles keep that some badges count: highlights (va-article-marks:v1) and Study guide saves (va-article-saved:v1). */
export type ArticleExtras = { marks?: Record<string, unknown>; saved?: Record<string, unknown> };

/** Study guide saves that count for "Gatherer": verses and terms (not themes, related articles or passages). */
const GATHER_KINDS = ["verse", "word", "name", "book"];
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** A volume counts for "A whole volume" only with at least this many published articles. */
export const VOLUME_MIN = 3;

/**
 * The article counts both the Article badges and Progress (achievements.ts deviceCounts: "First article", "Deep
 * dive", the reflection badges) use, so the two can't disagree. `reads`: depths ticked read, each counting once;
 * `articles`: articles read in any depth; `deep`: articles read in all three depths; `maxDepths`: the most depths read
 * of one article; `reflections`: answers that aren't blank.
 */
export function articleCounts(read: ReadMap, answers: Record<string, unknown>) {
  const per = Object.values(read).map((x) => Object.values(x ?? {}).filter(Boolean).length);
  return {
    reads: per.reduce((a, b) => a + b, 0),
    articles: per.filter((n) => n > 0).length,
    deep: per.filter((n) => n >= DEPTHS.length).length,
    maxDepths: per.reduce((a, b) => Math.max(a, b), 0),
    reflections: Object.values(answers).filter((v) => typeof v === "string" && v.trim().length > 0).length,
  };
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The Monday (YYYY-MM-DD) that starts the week of a YYYY-MM-DD day; "" for anything else. */
export function weekOf(day: string): string {
  const m = DAY.exec(day);
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (isNaN(d.getTime())) return "";
  const back = (d.getUTCDay() + 6) % 7; // Monday 0 … Sunday 6
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** Of the groups (each a list of slugs), the one closest to read in full (ties: fewest left); null if there are none. */
function closest(groups: string[][], isRead: (slug: string) => boolean): BadgeProgress | null {
  let best: BadgeProgress | null = null;
  for (const g of groups) {
    const done = g.filter(isRead).length;
    const r = done / g.length;
    const b = best ? best.have / best.need : -1;
    if (!best || r > b || (r === b && g.length - done < best.need - best.have)) best = { have: done, need: g.length };
  }
  return best;
}

/**
 * Each Article badge's progress (have of need). `articles`: the published ones (only a volume with VOLUME_MIN or more
 * counts for the whole-volume badge); `read`: { slug: { depth: day } }; `answers`: { key: text }; `extras`: the
 * highlights and Study guide saves. The newer badges (hub 4de9ca22) count only articles in `articles`, so a review
 * preview or an article taken down doesn't count.
 */
export function articleBadgeProgress(articles: Listed[], read: ReadMap, answers: Record<string, unknown>, extras: ArticleExtras = {}): Record<string, BadgeProgress> {
  const c = articleCounts(read, answers);
  const isRead = (slug: string) => Object.values(read[slug] ?? {}).some(Boolean);

  // a whole volume: of the volumes with VOLUME_MIN+ articles, the one closest to done (ties: fewest left to read)
  const byVol = new Map<number, { all: number; done: number }>();
  for (const a of articles) {
    const v = byVol.get(a.volume) ?? { all: 0, done: 0 };
    v.all++;
    if (isRead(a.slug)) v.done++;
    byVol.set(a.volume, v);
  }
  let vol: BadgeProgress | null = null;
  byVol.forEach((v) => {
    if (v.all < VOLUME_MIN) return;
    const r = v.done / v.all;
    const best = vol ? vol.have / vol.need : -1;
    if (!vol || r > best || (r === best && v.all - v.done < vol.need - vol.have)) vol = { have: v.done, need: v.all };
  });

  const weeks = new Set<string>();
  for (const slug of Object.keys(read))
    for (const day of Object.values(read[slug] ?? {})) {
      const w = typeof day === "string" ? weekOf(day) : "";
      if (w) weeks.add(w);
    }

  // the newer ones: published articles only
  const listed = new Set(articles.map((a) => a.slug));
  const readListed = articles.filter((a) => isRead(a.slug));
  const vols = new Set(articles.map((a) => a.volume));
  const volsRead = new Set(readListed.map((a) => a.volume));
  // a series: two or more published articles sharing a series field or a "…, Part N" title (article-reading.ts seriesKey)
  const bySeries = new Map<string, string[]>();
  for (const a of articles) {
    const k = seriesKey({ title: a.title ?? "", series: a.series });
    if (k) bySeries.set(k.key, (bySeries.get(k.key) ?? []).concat(a.slug));
  }
  const series = closest([...bySeries.values()].filter((g) => g.length > 1), isRead);
  // reflections in different articles: answer keys are "slug/q/…"
  const pondered = new Set<string>();
  for (const [k, v] of Object.entries(answers)) {
    const slug = k.split("/")[0];
    if (typeof v === "string" && v.trim() && listed.has(slug)) pondered.add(slug);
  }
  const highlights = Object.values(rec(extras.marks)).filter((m) => typeof rec(m).quote === "string" && (rec(m).quote as string).trim().length > 0).length;
  const gathered = Object.values(rec(extras.saved)).filter((x) => GATHER_KINDS.indexOf(String(rec(x).kind)) >= 0).length;

  return {
    "article-first": { have: Math.min(c.articles, 1), need: 1 },
    // (no volume big enough yet: shown as not started, never earned)
    "article-volume": vol ?? { have: 0, need: VOLUME_MIN },
    "article-depths": { have: Math.min(c.maxDepths, DEPTHS.length), need: DEPTHS.length },
    "article-reflections": { have: Math.min(c.reflections, 5), need: 5 },
    "article-weeks": { have: Math.min(weeks.size, 4), need: 4 },
    "article-five": { have: Math.min(readListed.length, 5), need: 5 },
    // (nothing published yet: not started, never earned)
    "article-every-volume": vols.size ? { have: volsRead.size, need: vols.size } : { have: 0, need: 1 },
    // (no series of two yet: not started, never earned)
    "article-series": series ?? { have: 0, need: 2 },
    "article-ponder": { have: Math.min(pondered.size, 5), need: 5 },
    "article-highlights": { have: Math.min(highlights, 10), need: 10 },
    "article-gathered": { have: Math.min(gathered, 25), need: 25 },
  };
}

/** The ids met now that weren't earned before (to remember with today's date). */
export function newlyEarned(progress: Record<string, BadgeProgress>, earned: Record<string, string>): string[] {
  return ARTICLE_BADGES.filter((b) => {
    const p = progress[b.id];
    return p && p.have >= p.need && !earned[b.id];
  }).map((b) => b.id);
}
