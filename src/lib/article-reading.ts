/**
 * Pure rules behind the article page's reading aids (my brother's ticket: all ten suggestions of
 * docs/articles-review.md). Kept apart from the components so scripts/test-articles.mts can check them without a
 * browser. Nothing here touches storage or the network: the callers pass in what this device has kept.
 */
import type { ArticleSummary, Depth } from "./articles";

/** What this device keeps of the articles read: { slug: { depth: "YYYY-MM-DD" } } (va-article-read:v1). */
export type ReadMap = Record<string, Partial<Record<string, string>> | undefined>;

/** Read in any depth. */
export const isRead = (read: ReadMap, slug: string) => Object.values(read[slug] ?? {}).some(Boolean);

/** The read map after ticking (or unticking) one depth of one article: a new object, the old one unchanged. */
export function withRead(read: ReadMap, slug: string, depth: Depth, on: boolean, day: string): ReadMap {
  const all = { ...read };
  const mine = { ...(all[slug] ?? {}) };
  if (on) mine[depth] = day;
  else delete mine[depth];
  if (Object.keys(mine).length) all[slug] = mine;
  else delete all[slug];
  return all;
}

/**
 * Reading an article again (my brother, hub 0a1e0aaf, Dec 12: "can i select read/studied again and that date also
 * shown? similar to verses"): the read map keeps the latest day; the earlier days of each "slug|depth" are kept here
 * (va-article-rereads:v1, synced as h:<slug>|<depth>), oldest first.
 */
export const REREADS = "va-article-rereads:v1";
export type Rereads = Record<string, string[] | undefined>;
const rid = (slug: string, depth: Depth) => `${slug}|${depth}`;

/**
 * The earlier days one depth of one article was read (oldest first, each once), not counting the latest; with
 * `latest`, only days before it (two devices' syncs can briefly disagree).
 */
export const earlierReads = (rereads: Rereads, slug: string, depth: Depth, latest?: string): string[] =>
  [...new Set(rereads[rid(slug, depth)] ?? [])].filter((d) => typeof d === "string" && (!latest || d < latest)).sort();

/** Read again today: the latest day moves into the earlier ones (once a day at most), today becomes the latest. */
export function withReadAgain(read: ReadMap, rereads: Rereads, slug: string, depth: Depth, day: string): { read: ReadMap; rereads: Rereads } {
  const last = read[slug]?.[depth];
  const next = { ...rereads };
  // only an earlier day moves back (a clock set backwards must not put the latest before the earlier ones)
  if (last && last < day) next[rid(slug, depth)] = [...earlierReads(rereads, slug, depth, day).filter((d) => d !== last), last].sort();
  return { read: withRead(read, slug, depth, true, day), rereads: next };
}

/** Undo the latest read: the day before it (if any) becomes the latest again; else the depth is unread. */
export function withUndoRead(read: ReadMap, rereads: Rereads, slug: string, depth: Depth): { read: ReadMap; rereads: Rereads } {
  const earlier = earlierReads(rereads, slug, depth);
  const next = { ...rereads };
  if (!earlier.length) {
    delete next[rid(slug, depth)];
    return { read: withRead(read, slug, depth, false, ""), rereads: next };
  }
  const prev = earlier[earlier.length - 1];
  if (earlier.length > 1) next[rid(slug, depth)] = earlier.slice(0, -1);
  else delete next[rid(slug, depth)];
  return { read: withRead(read, slug, depth, true, prev), rereads: next };
}

/* ---------- series ---------- */

/** "On Truth, Part 2: The Crucible of Truth" → "On Truth", 2. */
const PART = /^(.+?)[,:]?\s+Part\s+(\d+)\b/i;

/**
 * The series an article belongs to: its own `series` field (the Pop culture Bible), else a title with "Part N" (the
 * three Truth articles). null for a stand-alone article.
 */
export function seriesKey(a: Pick<ArticleSummary, "title" | "series">): { key: string; label: string; part?: number } | null {
  const m = a.title.match(PART);
  if (a.series) return { key: `s:${a.series}`, label: a.series, part: m ? Number(m[2]) : undefined };
  if (m) return { key: `t:${m[1].trim().toLowerCase()}`, label: m[1].trim(), part: Number(m[2]) };
  return null;
}

export type Series = { key: string; label: string; members: ArticleSummary[] };

/** In reading order: by part where there are parts, then by date, then by title. */
function order(list: ArticleSummary[]) {
  return [...list].sort(
    (x, y) =>
      (seriesKey(x)?.part ?? Infinity) - (seriesKey(y)?.part ?? Infinity) ||
      (x.date || "9999").localeCompare(y.date || "9999") ||
      x.title.localeCompare(y.title),
  );
}

/** Every series with at least two articles in `all`, in reading order (largest series first, then by name). */
export function allSeries(all: ArticleSummary[]): Series[] {
  const m = new Map<string, Series>();
  for (const a of all) {
    const k = seriesKey(a);
    if (!k) continue;
    const s = m.get(k.key) ?? { key: k.key, label: k.label, members: [] };
    s.members.push(a);
    m.set(k.key, s);
  }
  return [...m.values()]
    .filter((s) => s.members.length > 1)
    .map((s) => ({ ...s, members: order(s.members) }))
    .sort((x, y) => y.members.length - x.members.length || x.label.localeCompare(y.label));
}

/** The series `slug` is in (among `all`), or null. */
export function seriesOf(slug: string, all: ArticleSummary[]): Series | null {
  return allSeries(all).find((s) => s.members.some((a) => a.slug === slug)) ?? null;
}

export type SeriesProgress = { label: string; part: number; total: number; read: number };

/** "Part 2 of 3 in On Truth · 1 read": where this article sits in its series and how many of it this reader read. */
export function seriesProgress(slug: string, all: ArticleSummary[], read: ReadMap): SeriesProgress | null {
  const s = seriesOf(slug, all);
  if (!s) return null;
  return {
    label: s.label,
    part: s.members.findIndex((a) => a.slug === slug) + 1,
    total: s.members.length,
    read: s.members.filter((a) => isRead(read, a.slug)).length,
  };
}

/** The line under the title: "Part 2 of 3 in On Truth · 1 read". */
export function seriesLine(p: SeriesProgress) {
  return `Part ${p.part} of ${p.total} in ${p.label}${p.read ? ` · ${p.read} read` : ""}`;
}

/* ---------- Up next ---------- */

export type UpNext = { a: ArticleSummary; why: "series" | "related" };

/**
 * The one article the end of an article points to:
 * 1. the next part of its series (read or not: a series is read in order);
 * 2. else the first related article not read yet (the build's order: the most shared first);
 * 3. else an earlier part of the series not read yet;
 * 4. else nothing (Further study still lists the rest).
 * Only articles in `all` (the published library, or the previews on a preview page) count.
 */
export function upNext(article: { slug: string; related?: { slug: string }[] }, all: ArticleSummary[], read: ReadMap): UpNext | null {
  const bySlug = new Map(all.map((a) => [a.slug, a]));
  const s = seriesOf(article.slug, all);
  const at = s ? s.members.findIndex((a) => a.slug === article.slug) : -1;
  if (s && at < s.members.length - 1) return { a: s.members[at + 1], why: "series" };
  for (const r of article.related ?? []) {
    const a = bySlug.get(r.slug);
    if (a && a.slug !== article.slug && !isRead(read, a.slug)) return { a, why: "related" };
  }
  const earlier = s?.members.find((a) => a.slug !== article.slug && !isRead(read, a.slug));
  return earlier ? { a: earlier, why: "series" } : null;
}

/* ---------- resume where you left off ---------- */

/** Where a reader was in one depth of one article: how far down (0–1 of the scrollable height) and the section. */
export type ResumeSpot = { frac: number; section?: string; at: number };
/** localStorage: { "slug|depth": ResumeSpot } (this device only; not synced). */
export const RESUME_KEY = "va-article-resume:v1";
/** How many articles' spots are kept (the oldest go first). */
export const RESUME_LIMIT = 60;
/** Past this the reader reached the end: nothing to resume. */
export const RESUME_END = 0.97;
/** Spots older than this are forgotten. */
export const RESUME_MAX_AGE = 180 * 86_400_000;

export const resumeId = (slug: string, depth: Depth) => `${slug}|${depth}`;

/**
 * Where to scroll back to, or null when there is nothing worth offering: no spot, a spot less than a screen down
 * (the reader barely started), past the end, or a very old one.
 */
export function resumeTarget(spot: ResumeSpot | undefined | null, scrollHeight: number, clientHeight: number, now = Date.now()): number | null {
  if (!spot || typeof spot.frac !== "number" || !Number.isFinite(spot.frac)) return null;
  if (spot.frac >= RESUME_END || now - (spot.at || 0) > RESUME_MAX_AGE) return null;
  const y = Math.round(Math.max(0, spot.frac) * Math.max(0, scrollHeight - clientHeight));
  return y > clientHeight ? y : null;
}

/** The store after saving one spot (a new object; at most RESUME_LIMIT spots, the newest kept). */
export function withSpot(store: Record<string, ResumeSpot>, id: string, spot: ResumeSpot | null, limit = RESUME_LIMIT): Record<string, ResumeSpot> {
  const next = { ...store };
  if (spot) next[id] = spot;
  else delete next[id];
  const ids = Object.keys(next);
  if (ids.length <= limit) return next;
  const keep = new Set(ids.sort((a, b) => next[b].at - next[a].at).slice(0, limit));
  return Object.fromEntries(Object.entries(next).filter(([k]) => keep.has(k)));
}

/* ---------- Aa: text size and line spacing on the article page ---------- */

export const TYPE_KEY = "va-article-type:v1"; // localStorage: ArticleType (this device)
export const ARTICLE_SIZES = [
  { id: 0, label: "Small", rem: 0.9375 },
  { id: 1, label: "Standard", rem: 1 },
  { id: 2, label: "Large", rem: 1.125 },
  { id: 3, label: "Larger", rem: 1.25 },
] as const;
export const ARTICLE_LINES = { normal: { label: "Normal", value: 1.625 }, roomy: { label: "Roomy", value: 1.9 } } as const;
export type ArticleType = { size: number; line: keyof typeof ARTICLE_LINES };
export const DEFAULT_TYPE: ArticleType = { size: 1, line: "normal" };

/** A stored choice made safe: anything unknown falls back to the defaults. */
export function cleanType(raw: unknown): ArticleType {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<ArticleType>;
  const size = typeof r.size === "number" && ARTICLE_SIZES.some((s) => s.id === r.size) ? r.size : DEFAULT_TYPE.size;
  const line = r.line === "roomy" || r.line === "normal" ? r.line : DEFAULT_TYPE.line;
  return { size, line };
}

/* ---------- Start here ---------- */

/**
 * The hand-picked "Start here" row on /articles (src/lib/articles-start-here.ts): the slugs that are published, in
 * the order given, each once, at most `max`; and what is wrong with the list (a slug unknown, not published yet, or
 * twice), for the test.
 */
export function startHere(slugs: readonly string[], index: ArticleSummary[], max = 4): { list: ArticleSummary[]; problems: string[] } {
  const bySlug = new Map(index.map((a) => [a.slug, a]));
  const seen = new Set<string>();
  const list: ArticleSummary[] = [];
  const problems: string[] = [];
  for (const s of slugs) {
    const a = bySlug.get(s);
    if (seen.has(s)) problems.push(`${s}: listed twice`);
    else if (!a) problems.push(`${s}: no such article`);
    else if (a.status !== "published") problems.push(`${s}: not published yet`);
    else if (list.length < max) list.push(a);
    seen.add(s);
  }
  if (slugs.length > max) problems.push(`more than ${max} articles (only the first ${max} show)`);
  return { list, problems };
}

/* ---------- highlights and notes in the text (docs/articles-review.md, 7) ---------- */

/**
 * A highlighted passage, with or without a note. Kept with the reflection answers (va-article-marks:v1, synced like
 * them as "h:<id>" entries), listed in My Study → Articles. The passage is found again by its words (and the few
 * words before it, when it occurs more than once), so it shows in every depth that has the same sentence.
 */
export type ArticleMark = {
  id: string;
  slug: string;
  articleTitle: string;
  /** the depth it was made in (where My Study opens it) */
  depth: Depth;
  quote: string;
  /** up to 32 characters before the passage: tells repeated passages apart */
  prefix?: string;
  /** a highlight colour id (study.ts HIGHLIGHTS) */
  color: string;
  note?: string;
  at: number;
};
export const MARKS_KEY = "va-article-marks:v1"; // localStorage: { [id]: ArticleMark }
/** The longest passage one mark keeps (a few sentences). */
export const MARK_MAX = 800;

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** A short stable id for a mark: the article and its passage. */
export function markId(slug: string, quote: string, prefix = "") {
  let h = 2166136261;
  for (const ch of `${squash(prefix).slice(-32)}|${squash(quote)}`) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return `${slug}/${h.toString(36)}`;
}

/**
 * Where a passage is in a text: [start, end) offsets into `text` itself, or null. Runs of white space count as one
 * space on both sides (the page's text has line breaks between paragraphs that a selection may not). With a prefix,
 * the occurrence it follows wins; else the first.
 */
export function findQuote(text: string, quote: string, prefix?: string): [number, number] | null {
  const q = squash(quote);
  if (!q) return null;
  // the text with white space squashed, and where each squashed character came from
  let flat = "";
  const from: number[] = [];
  let space = true; // (leading space dropped)
  for (let i = 0; i < text.length; i++) {
    const ws = /\s/.test(text[i]);
    if (ws && space) continue;
    flat += ws ? " " : text[i];
    from.push(i);
    space = ws;
  }
  const hits: number[] = [];
  for (let at = flat.indexOf(q); at >= 0; at = flat.indexOf(q, at + 1)) hits.push(at);
  if (!hits.length) return null;
  const p = squash(prefix ?? "");
  const pick = (p && hits.find((h) => squash(flat.slice(Math.max(0, h - p.length - 2), h)).endsWith(p))) || hits[0];
  return [from[pick], from[pick + q.length - 1] + 1];
}

/** The Download PDF choice's "with" button: what this reader has of their own in the article. */
export function pdfMineLabel(answers: boolean, marks: boolean) {
  const parts = [answers && "answers", marks && "notes & highlights"].filter(Boolean);
  return parts.length ? `With my ${parts.join(", ")}` : "";
}

/* ---------- article cards: a hook line ---------- */

/** The summary's first sentence (at most ~140 characters, cut at a word): the card's one-line hook. */
export function hookOf(summary: string, max = 140) {
  const s = squash(summary);
  const m = s.match(/^.+?[.!?](?=\s+[A-Z“"‘']|$)/);
  const first = m ? m[0] : s;
  if (first.length <= max) return first;
  return `${first.slice(0, max).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")}…`;
}
