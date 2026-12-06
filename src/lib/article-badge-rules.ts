/**
 * The Articles' badges (hub 3f0f602e, my brother: "good with all"): the rules alone, worked out from what the articles
 * already keep on this device (the read ticks in va-article-read:v1 and the reflection answers in
 * va-article-answers:v1). No storage and no browser here, so scripts/test-article-badges.mts can check them.
 * Earned ones are remembered next to the Study lab's (lab-badges.ts rememberEarned: the same va-lab-earned:v1 store,
 * synced entry by entry as the "lab" area), so a badge stays once won.
 * Old Safari safe: no .at, no flatMap needed, no Intl.Segmenter.
 */
import { DEPTHS } from "./articles";

export type ArticleBadge = { id: string; name: string; icon: string; how: string; href: string };

/** The five Article badges (ids start with "article-" so they never meet a lab badge's id). */
export const ARTICLE_BADGES: ArticleBadge[] = [
  { id: "article-first", name: "First article", icon: "📖", how: "Read your first article (tick it read at the end).", href: "/articles" },
  { id: "article-volume", name: "A whole volume", icon: "📚", how: "Read every article in one volume.", href: "/articles" },
  { id: "article-depths", name: "All three depths", icon: "🪜", how: "Read one article in all three depths: Short, Medium and Extensive.", href: "/articles" },
  { id: "article-reflections", name: "Five reflections", icon: "✍️", how: "Write 5 answers to the reflection questions at the end of articles.", href: "/articles" },
  { id: "article-weeks", name: "Four weeks of reading", icon: "🗓️", how: "Read articles in 4 different weeks.", href: "/articles" },
];

export type BadgeProgress = { have: number; need: number };
type ReadMap = Record<string, Partial<Record<string, string>> | undefined>;
type Listed = { slug: string; volume: number; depths: Partial<Record<string, unknown>> };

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

/**
 * Each Article badge's progress (have of need). `articles`: the published ones (a volume counts only when it has at
 * least one); `read`: { slug: { depth: day } }; `answers`: { key: text } (blank answers don't count).
 */
export function articleBadgeProgress(articles: Listed[], read: ReadMap, answers: Record<string, unknown>): Record<string, BadgeProgress> {
  const isRead = (slug: string) => Object.values(read[slug] ?? {}).some(Boolean);
  const readSlugs = Object.keys(read).filter(isRead);

  // a whole volume: the volume closest to done (by share read), its read count against its size
  const byVol = new Map<number, { all: number; done: number }>();
  for (const a of articles) {
    const v = byVol.get(a.volume) ?? { all: 0, done: 0 };
    v.all++;
    if (isRead(a.slug)) v.done++;
    byVol.set(a.volume, v);
  }
  // (ties: the one with the fewest left to read)
  let vol: BadgeProgress | null = null;
  byVol.forEach((v) => {
    const r = v.done / v.all;
    const best = vol ? vol.have / vol.need : -1;
    if (!vol || r > best || (r === best && v.all - v.done < vol.need - vol.have)) vol = { have: v.done, need: v.all };
  });

  // all three depths of one article (only articles that have all three can earn it)
  let depths = 0;
  for (const a of articles) {
    if (!DEPTHS.every((d) => a.depths[d])) continue;
    const mine = read[a.slug] ?? {};
    depths = Math.max(depths, DEPTHS.filter((d) => !!mine[d]).length);
  }

  const reflections = Object.values(answers).filter((v) => typeof v === "string" && v.trim().length > 0).length;

  const weeks = new Set<string>();
  for (const slug of readSlugs)
    for (const day of Object.values(read[slug] ?? {})) {
      const w = typeof day === "string" ? weekOf(day) : "";
      if (w) weeks.add(w);
    }

  return {
    "article-first": { have: Math.min(readSlugs.length, 1), need: 1 },
    "article-volume": vol ?? { have: 0, need: 1 },
    "article-depths": { have: depths, need: DEPTHS.length },
    "article-reflections": { have: Math.min(reflections, 5), need: 5 },
    "article-weeks": { have: Math.min(weeks.size, 4), need: 4 },
  };
}

/** The ids met now that weren't earned before (to remember with today's date). */
export function newlyEarned(progress: Record<string, BadgeProgress>, earned: Record<string, string>): string[] {
  return ARTICLE_BADGES.filter((b) => {
    const p = progress[b.id];
    return p && p.have >= p.need && !earned[b.id];
  }).map((b) => b.id);
}
