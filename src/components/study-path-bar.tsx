"use client";
/**
 * The reader's Study path bar (my brother's ticket fc612d6f: "how can we easily get back to mark as done?"). A
 * reading opened from a study path's day carries ?path=<id>&day=<n> (study-paths.tsx); the bar keeps that as the
 * tab's active path day (sessionStorage, lib/study-path-progress.ts; forgotten after 12 hours, or on the Study paths
 * page), so it stays while the reader moves through the
 * day's readings ("Reading 2 of 3 →"). It shows the path, "Day N of M" and "Mark day N done", which ticks the same
 * record the Study paths page keeps; once done, "Next: Day N+1"; always "Back to the path"; × closes it.
 *
 * The address is read in an effect from window.location (no useSearchParams), so nothing here affects how the page
 * is rendered on the server. The course data (lib/study-paths.ts) is loaded only when a path day is active.
 * Shown in Simple and Advanced mode alike, under the reader's toolbar.
 */
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { BookRef } from "@/lib/catalog";
import type { ResolvedReading, StudyPath } from "@/lib/study-paths";
import {
  ACTIVE_EVENT,
  dayAt,
  dayCount,
  dayKey,
  isFinished,
  markDayDone,
  nextDay,
  parseActive,
  parsePathDay,
  parseSaved,
  PATHS_EVENT,
  pathPageHref,
  readActiveRaw,
  readSavedRaw,
  setActive,
  stateOf,
  withoutPathDay,
  withPathDay,
} from "@/lib/study-path-progress";
import { CloseIcon } from "./icons";

const onActive = (fn: () => void) => {
  window.addEventListener(ACTIVE_EVENT, fn);
  return () => window.removeEventListener(ACTIVE_EVENT, fn);
};
const onSaved = (fn: () => void) => {
  window.addEventListener(PATHS_EVENT, fn);
  window.addEventListener("storage", fn); // (ticked in another tab)
  return () => {
    window.removeEventListener(PATHS_EVENT, fn);
    window.removeEventListener("storage", fn);
  };
};
const none = () => null;

type Loaded = { paths: StudyPath[]; resolve: (r: StudyPath["weeks"][number]["days"][number]["readings"][number]) => ResolvedReading | null };

export function StudyPathBar({ bookRef }: { bookRef: BookRef }) {
  const chapterId = `${bookRef.work}/${bookRef.book}/${bookRef.chapter}`;
  // A reading opened from a study path: remember its path day for this tab, and take ?path=&day= out of the
  // address (?v= and the #verse stay), so a copied or shared address doesn't bring the bar to someone else.
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const pd = parsePathDay(search);
    if (!pd) return;
    setActive(pd);
    try {
      window.history.replaceState(window.history.state, "", withoutPathDay(pathname, search, hash));
    } catch {
      /* (the address keeps them: harmless) */
    }
  }, [chapterId]);

  const active = parseActive(useSyncExternalStore(onActive, readActiveRaw, none));
  const savedRaw = useSyncExternalStore(onSaved, readSavedRaw, none);
  const [data, setData] = useState<Loaded | null>(null);
  const want = !!active;
  useEffect(() => {
    if (!want || data) return;
    let live = true;
    import("@/lib/study-paths").then(
      (m) => live && setData({ paths: m.STUDY_PATHS, resolve: m.resolveReading }),
      () => {
        /* (offline and not cached: no bar) */
      },
    );
    return () => {
      live = false;
    };
  }, [want, data]);

  const path = active && data ? data.paths.find((p) => p.id === active.path) : undefined;
  const at = path && active ? dayAt(path, active.day) : null;
  if (!active || !path || !at || !data) return null;
  // (two or three readings: cheap enough to resolve on each render)
  const readings = path.weeks[at.w].days[at.d].readings.map(data.resolve).filter((r): r is ResolvedReading => !!r);

  const n = active.day;
  const total = dayCount(path);
  const st = stateOf(parseSaved(savedRaw), path.id);
  const done = !!st.done[dayKey(at.w, at.d)];
  const finished = isFinished(path, st);
  const next = nextDay(path, n);
  const here = readings.findIndex((r) => r.parts.work === bookRef.work && r.parts.book === bookRef.book && r.parts.chapter === bookRef.chapter);
  // the next reading of the day (the first one when the reader is somewhere else)
  const ahead = here + 1 < readings.length ? readings[here + 1] : null;
  const lastReading = readings.length > 0 && here === readings.length - 1;

  const btn = "inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm font-medium";
  const leave = () => setActive(null);

  return (
    <div data-no-swipe role="region" aria-label="Study path" className="shrink-0 border-b border-line bg-accent-soft print:hidden">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 md:px-6">
        <p className="min-w-0 flex-1 basis-40 text-sm leading-tight text-ink">
          <span className="block truncate text-[11px] font-semibold uppercase tracking-wider text-accent">Study path · {path.title}</span>
          <span className="block truncate">
            Day {n} of {total}
            {here >= 0 && readings.length > 1 && (
              <span className="text-muted">
                {" "}
                · Reading {here + 1} of {readings.length}
              </span>
            )}
          </span>
        </p>
        <div aria-live="polite" className="flex flex-wrap items-center gap-1.5">
          {!done && ahead && (
            <Link href={withPathDay(ahead.href, path.id, n)} scroll={false} className={`${btn} bg-ink text-paper hover:opacity-90`}>
              Reading {here + 2} of {readings.length}
              <span aria-hidden className="ml-1">
                →
              </span>
            </Link>
          )}
          {done ? (
            <>
              <span className="inline-flex min-h-9 items-center px-1 text-sm font-semibold text-ink">
                <span aria-hidden className="mr-1 text-accent">
                  ✓
                </span>
                {finished ? "Path finished" : `Day ${n} done`}
              </span>
              <button type="button" onClick={() => markDayDone(path.id, path, n, false)} className="min-h-9 px-1 text-xs text-muted underline underline-offset-2 hover:text-ink">
                Undo
              </button>
              {next && (
                <Link href={pathPageHref(path.id, next, true)} onClick={leave} className={`${btn} bg-accent text-accent-ink hover:opacity-90`}>
                  Next: Day {next}
                  <span aria-hidden className="ml-1">
                    →
                  </span>
                </Link>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => markDayDone(path.id, path, n, true)}
              className={`${btn} ${lastReading || !ahead ? "bg-accent text-accent-ink hover:opacity-90" : "border border-line bg-panel text-ink hover:bg-raised"}`}
            >
              <span aria-hidden className="mr-1">
                ✓
              </span>
              Mark day {n} done
            </button>
          )}
          <Link href={pathPageHref(path.id, n)} onClick={leave} className={`${btn} text-accent underline-offset-2 hover:underline`}>
            Back to the path
          </Link>
          <button
            type="button"
            onClick={leave}
            aria-label="Close the study path bar"
            title="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
