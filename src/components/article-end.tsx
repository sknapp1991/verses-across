"use client";
/**
 * The article page's reading aids (my brother's ticket: docs/articles-review.md, suggestions 1, 3, 4 and 6):
 * - "Continue where you left off": a small pill near the top when this device has a spot further down (no pop-up);
 * - "Part 2 of 3 in On Truth · 1 read" under the title;
 * - "Finished? Mark as read" at the end (the same read ticks as before: synced, in My Study and the Bookcase);
 * - one "Up next" card: the next part of the series, else the first related article not read yet.
 * All from this device's own storage; nothing is sent anywhere.
 */
import Link from "next/link";
import { DEPTH_LABEL, DEPTHS, type ArticleSummary, type Depth } from "@/lib/articles";
import { isRead, seriesLine, type ReadMap, type SeriesProgress, type UpNext } from "@/lib/article-reading";

const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Continue where you left off (Reflection)": scrolls back to this device's spot. */
export function ResumePill({ section, onGo, onDismiss }: { section?: string; onGo: () => void; onDismiss: () => void }) {
  return (
    <div className="flex items-center gap-1 print:hidden">
      <button
        type="button"
        onClick={onGo}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-accent/50 bg-accent-soft px-4 text-sm text-ink hover:border-accent"
      >
        <span aria-hidden>↓</span>
        <span>
          Continue where you left off
          {section && <span className="text-muted"> ({section})</span>}
        </span>
      </button>
      <button type="button" onClick={onDismiss} aria-label="Start from the top instead" title="Start from the top" className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink">
        <span aria-hidden>×</span>
      </button>
    </div>
  );
}

/** Under the title: where this article sits in its series, and how many of it this reader has read. */
export function SeriesLine({ p }: { p: SeriesProgress }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <span>{seriesLine(p)}</span>
      {/* a thin bar: the parts read (decorative: the words say it) */}
      <span aria-hidden className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((p.read / p.total) * 100)}%` }} />
      </span>
    </p>
  );
}

/** The end of the article: "Finished? Mark as read" (or "Read on Dec 2 · Undo"). */
export function FinishedCard({
  depth,
  many,
  readOn,
  earlier = [],
  onMark,
  onAgain,
}: {
  depth: Depth;
  many: boolean;
  readOn?: string;
  /** earlier days it was read (oldest first), not counting readOn */
  earlier?: string[];
  onMark: (on: boolean) => void;
  /** read it again today (hub 0a1e0aaf): today becomes the latest, the old day joins the earlier ones */
  onAgain?: () => void;
}) {
  const which = many ? `the ${DEPTH_LABEL[depth]} version` : "this article";
  const today = typeof window === "undefined" ? "" : new Date().toLocaleDateString("en-CA");
  return (
    <section aria-labelledby="finished" className="rounded-2xl border border-line bg-panel p-4 print:hidden">
      <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-3">
        {readOn ? (
          <>
            <div>
              <p id="finished" className="text-ink">
                <span aria-hidden className="mr-1.5 text-accent">✓</span>
                You read {which} on {day(readOn)}
                {earlier.length ? ` (${earlier.length + 1} times)` : ""}.
              </p>
              {earlier.length > 0 && (
                <p className="mt-0.5 text-sm text-muted">Also read on {earlier.slice().reverse().map(day).join(", ")}.</p>
              )}
            </div>
            <span className="flex flex-wrap items-center gap-1">
              {onAgain && readOn !== today && (
                <button type="button" onClick={onAgain} className="min-h-11 rounded-full border border-line px-4 text-sm font-medium text-ink hover:bg-paper">
                  <span aria-hidden>↻ </span>Read again today
                </button>
              )}
              <button type="button" onClick={() => onMark(false)} className="min-h-11 rounded-full px-3 text-sm text-muted underline underline-offset-2 hover:text-ink">
                Undo
              </button>
            </span>
          </>
        ) : (
          <>
            <div>
              <p id="finished" className="font-serif text-lg text-ink">
                Finished?
              </p>
              <p className="text-sm">Mark {which} as read: it shows on the Bookcase, in your series progress and in My Study.</p>
            </div>
            <button type="button" onClick={() => onMark(true)} className="min-h-11 rounded-full bg-ink px-5 text-sm font-medium text-paper hover:opacity-90">
              <span aria-hidden>✓ </span>Mark as read
            </button>
          </>
        )}
      </div>
    </section>
  );
}

/** Minutes for a card: the depth this reader is on if the next article has it, else Medium, else its first. */
export function minutesFor(a: ArticleSummary, depth: Depth) {
  const d = a.depths[depth] ? depth : a.depths.medium ? "medium" : DEPTHS.find((x) => a.depths[x]);
  return d ? `${a.depths[d]!.minutes} min${a.depths[depth] ? "" : ` (${DEPTH_LABEL[d]})`}` : "";
}

/** One clear next step at the end. */
export function UpNextCard({ next, depth, read, series }: { next: UpNext; depth: Depth; read: ReadMap; series?: SeriesProgress | null }) {
  const { a, why } = next;
  const done = isRead(read, a.slug);
  return (
    <section aria-labelledby="up-next" className="print:hidden">
      <Link href={`/articles/${a.slug}`} className="group block rounded-2xl border-2 border-line bg-panel p-4 outline-none hover:border-accent focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent">
        <p id="up-next" className="text-xs font-semibold uppercase tracking-wide text-accent">
          {why === "series" ? `Next in ${series?.label ?? "this series"}` : "Up next"}
        </p>
        <p className="mt-1 font-serif text-xl font-semibold text-ink group-hover:underline group-hover:underline-offset-4">{a.title}</p>
        {a.subtitle && <p className="mt-1 line-clamp-2 text-sm">{a.subtitle}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
          <span>{minutesFor(a, depth)}</span>
          {done && (
            <span>
              <span aria-hidden>✓ </span>Read
            </span>
          )}
          <span aria-hidden className="ml-auto text-lg text-accent transition group-hover:translate-x-0.5 motion-reduce:transition-none">
            →
          </span>
        </p>
      </Link>
    </section>
  );
}
