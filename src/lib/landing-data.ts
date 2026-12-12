"use client";
/**
 * What the new Articles and Study lab landing pages (hub 3f0f602e) read from this device: the Article badges'
 * progress (article-badge-rules.ts, remembered in lab-badges.ts' store), where you left off in an article (the
 * reader's resume spots, va-article-resume:v1) and the public lab tool you were last in (va-lab-last:v1, written by
 * the lab's top bar). All on this device; only the earned badges sync (as the lab's are).
 */
import { useEffect, useMemo, useState } from "react";
import { PUBLIC_LAB_PAGES } from "./study-lab";
import { LAB_LAST } from "./lab-last";
import { RESUME_END, RESUME_KEY, RESUME_MAX_AGE, type ResumeSpot } from "./article-reading";
import { READ, useArticleMarks, useReadArticles, useSavedRefs } from "./article-study";
import { LAB_EVENT, readEarned, rememberEarned } from "./lab-badges";
import { articleBadgeProgress, newlyEarned, type BadgeProgress } from "./article-badge-rules";
import type { Depth } from "./articles";

const ANSWERS = "va-article-answers:v1"; // (article-reader.tsx writes it)

function readJson<T>(key: string, empty: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? empty;
  } catch {
    return empty;
  }
}

/** The public lab tool last visited, if any. */
export function readLabLast(): { href: string; at: number } | null {
  const v = readJson<{ href?: unknown; at?: unknown } | null>(LAB_LAST, null);
  return v && typeof v.href === "string" && PUBLIC_LAB_PAGES.some((p) => p.href === v.href) ? { href: v.href, at: Number(v.at) || 0 } : null;
}

/** The reader's resume spots (slug|depth -> spot), only the ones still worth offering. */
function liveSpots(now: number): { slug: string; depth: Depth; spot: ResumeSpot }[] {
  const all = readJson<Record<string, ResumeSpot>>(RESUME_KEY, {});
  const out: { slug: string; depth: Depth; spot: ResumeSpot }[] = [];
  for (const [id, spot] of Object.entries(all)) {
    const [slug, depth] = id.split("|");
    if (!slug || !depth || !spot || typeof spot.frac !== "number" || !isFinite(spot.frac)) continue;
    if (spot.frac >= RESUME_END || now - (spot.at || 0) > RESUME_MAX_AGE) continue;
    out.push({ slug, depth: depth as Depth, spot });
  }
  return out;
}

export type Reading = { slug: string; depth: Depth; frac: number; at: number };

/**
 * Where this device is in the articles: the furthest spot in each started article (0–1) and the latest one (for
 * "Continue"). Empty on the server and the first paint. "Continue" skips a depth already marked read (my brother, hub
 * 0a1e0aaf, Dec 12: "if an article has already been read, lets not have it as a 'continued' reading").
 */
export function useArticleSpots(): { bySlug: Record<string, number>; last: Reading | null } {
  const [v, setV] = useState<{ bySlug: Record<string, number>; last: Reading | null }>({ bySlug: {}, last: null });
  useEffect(() => {
    const spots = liveSpots(Date.now());
    let done: Record<string, Partial<Record<string, string>> | undefined> = {};
    try {
      done = JSON.parse(localStorage.getItem(READ) || "{}") || {};
    } catch {}
    const bySlug: Record<string, number> = {};
    let last: Reading | null = null;
    for (const s of spots) {
      bySlug[s.slug] = Math.max(bySlug[s.slug] ?? 0, Math.max(0, s.spot.frac));
      if (done[s.slug]?.[s.depth]) continue;
      if (!last || s.spot.at > last.at) last = { slug: s.slug, depth: s.depth, frac: s.spot.frac, at: s.spot.at };
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's storage is only readable after hydration
    setV({ bySlug, last });
  }, []);
  return v;
}

type Listed = { slug: string; volume: number; title?: string; series?: string; depths: Partial<Record<string, unknown>> };

/** Every earned badge id (lab and articles) -> its day; follows changes here and from sync. */
export function useEarned(): Record<string, string> {
  const [e, setE] = useState<Record<string, string>>({});
  useEffect(() => {
    const load = () => setE(readEarned());
    load();
    window.addEventListener(LAB_EVENT, load);
    return () => window.removeEventListener(LAB_EVENT, load);
  }, []);
  return e;
}

/** The Article badges' progress on this device, remembering any newly earned one. */
export function useArticleBadges(articles: Listed[]): Record<string, BadgeProgress> | null {
  const read = useReadArticles();
  // highlights and Study guide saves (hub 4de9ca22): empty on the server and first paint, which only delays a badge
  const marks = useArticleMarks();
  const saved = useSavedRefs();
  const [answers, setAnswers] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    const load = () => setAnswers(readJson<Record<string, unknown>>(ANSWERS, {}));
    load();
    // answers from another tab (storage), or from sync in this tab (sync.ts fires va-article-study)
    window.addEventListener("storage", load);
    window.addEventListener("va-article-study", load);
    return () => {
      window.removeEventListener("storage", load);
      window.removeEventListener("va-article-study", load);
    };
  }, []);
  const progress = useMemo(() => (answers ? articleBadgeProgress(articles, read, answers, { marks, saved }) : null), [articles, read, answers, marks, saved]);
  useEffect(() => {
    if (progress) rememberEarned(newlyEarned(progress, readEarned()));
  }, [progress]);
  return progress;
}

/** Today's day number (for a suggestion that changes once a day), or null before hydration. */
export function useDayNumber(): number | null {
  const [d, setD] = useState<number | null>(null);
  useEffect(() => {
    const now = new Date();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the reader's own clock, after hydration
    setD(Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000));
  }, []);
  return d;
}

/** Added in the last 14 days (dates are YYYY-MM-DD); false before hydration (dayNumber null). */
export function isNew(date: string | undefined, dayNumber: number | null): boolean {
  if (!date || dayNumber === null) return false;
  const t = Date.parse(`${date}T00:00:00Z`);
  if (isNaN(t)) return false;
  const age = dayNumber - Math.floor(t / 86_400_000);
  return age >= 0 && age < 14;
}
