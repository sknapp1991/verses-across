"use client";
/**
 * The reader's Study path bar (my brother's ticket fc612d6f: "how can we easily get back to mark as done?"). A
 * reading opened from a study path's day carries ?path=<id>&day=<n> (study-paths.tsx); the bar keeps that as the
 * tab's active path day (sessionStorage, lib/study-path-progress.ts; forgotten after 12 hours, or on the Study paths
 * page), so it stays while the reader moves through the
 * day's readings ("Reading 2 of 3 →"). It shows the path, "Day N of M" and "Mark day N done", which ticks the same
 * record the Study paths page keeps; once done, "Day N done. Day N+1 is for tomorrow" with Read ahead (or "Next: Day
 * N+1" when that day is already due, catching up; lib/study-path-progress.ts afterDone); always "Back to the path"; ×.
 *
 * The address is read in an effect from window.location (no useSearchParams), so nothing here affects how the page
 * is rendered on the server. The course data (lib/study-paths.ts) is loaded only when a path day is active.
 * Shown in Simple and Advanced mode alike, under the reader's toolbar.
 */
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { BookRef } from "@/lib/catalog";
import type { ResolvedReading, StudyPath } from "@/lib/study-paths";
import {
  ACTIVE_EVENT,
  afterDone,
  todayOf,
  whenLabel,
  dayAt,
  dayCount,
  dayKey,
  markDayDone,
  parseActive,
  markReadingRead,
  marksHere,
  migrateStoredReadMarks,
  readingHere,
  readingsPrompt,
  readingsRead,
  readingSteps,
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
import { useNow } from "./use-now";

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

type Loaded = { paths: StudyPath[]; resolveAll: (rs: StudyPath["weeks"][number]["days"][number]["readings"]) => ResolvedReading[] };
const onHash = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const readHash = () => window.location.hash;
const noHash = () => "";

export function StudyPathBar({ bookRef }: { bookRef: BookRef }) {
  const chapterId = `${bookRef.work}/${bookRef.book}/${bookRef.chapter}`;
  // A reading opened from a study path: remember its path day for this tab, and take ?path=&day= out of the
  // address (?v= and the #verse stay), so a copied or shared address doesn't bring the bar to someone else.
  // (the chapter that arrived from the path, with its path day: only that one is marked read; a chapter reached by
  // search or the next-chapter arrow, or a link for another day, never marks the active day's readings)
  const arrived = useRef<{ path: string; day: number; chapterId: string } | null>(null);
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const pd = parsePathDay(search);
    arrived.current = pd ? { ...pd, chapterId } : null;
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
  const now = useNow();
  const want = !!active;
  useEffect(() => {
    if (!want || data) return;
    let live = true;
    import("@/lib/study-paths").then(
      (m) => {
        if (!live) return;
        setData({ paths: m.STUDY_PATHS, resolveAll: m.resolveReadings });
        migrateStoredReadMarks(m.dayReadingIds); // (marks kept by position on Dec 7, moved to reading ids once)
      },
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
  // (two or three readings: cheap enough to resolve on each render)
  const readings = path && at && data ? data.resolveAll(path.weeks[at.w].days[at.d].readings) : [];
  // (the verse in the address tells apart the same chapter twice in a day)
  const hash = useSyncExternalStore(onHash, readHash, noHash);
  const here = readingHere(readings, bookRef, hash);
  const ids = readings.map((r) => r.id);
  // each reading's read mark, kept with the path by the reading's id (study-paths:v1, the same ticks the day page
  // shows): the reading this chapter arrived as, from the path, is marked read here
  const st = stateOf(parseSaved(savedRaw), active?.path ?? "");
  const read = at ? readingsRead(st, at.w, at.d, ids) : [];
  const hereId = here >= 0 ? ids[here] : "";
  const readHere = !hereId || !!read[here];
  const aDay = active?.day ?? 0;
  useEffect(() => {
    if (path && marksHere(arrived.current, { path: path.id, day: aDay }, chapterId, hereId, readHere)) markReadingRead(path.id, path, aDay, hereId);
  }, [readHere, path, aDay, hereId, chapterId]);
  if (!active || !path || !at || !data) return null;

  const n = active.day;
  const total = dayCount(path);
  const seen = read.flatMap((on, i) => (on ? [i] : []));
  // every reading read, the day not ticked: a gentle prompt (never ticked for the reader: the question comes first)
  const prompt = readingsPrompt(st, at.w, at.d, ids);
  const done = !!st.done[dayKey(at.w, at.d)];
  // after the tick: "Day 4 done. Day 5 is for tomorrow" + Read ahead, or Next when that day is already due (catching up)
  const after = afterDone(path, st, n, now);
  const t = todayOf(path, st, now);
  const when = t.started && n !== t.today ? whenLabel(st, n, now) : null;
  // the day's readings as steps, with the one before and after this one (my brother: from reading 2, a way back to 1)
  const steps = readingSteps(readings.length, here, seen);
  const stepHref = (i: number) => withPathDay(readings[i].href, path.id, n);

  const btn = "inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm font-medium";
  const leave = () => setActive(null);

  return (
    <div data-no-swipe role="region" aria-label="Study path" className="shrink-0 border-b border-line bg-accent-soft print:hidden">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 md:px-6">
        <p className="min-w-0 flex-1 basis-40 text-sm leading-tight text-ink">
          <span className="block truncate text-[11px] font-semibold uppercase tracking-wider text-accent">Study path · {path.title}</span>
          <span className="block truncate">
            Day {n} of {total}
            {when && <span className="text-muted"> · for {when}</span>}
          </span>
        </p>
        <div aria-live="polite" className="flex flex-wrap items-center gap-1.5">
          {done ? (
            <>
              <span className="inline-flex min-h-9 items-center px-1 text-sm font-semibold text-ink">
                <span aria-hidden className="mr-1 text-accent">
                  ✓
                </span>
                {after.text}
              </span>
              <button type="button" onClick={() => markDayDone(path.id, path, n, false)} className="min-h-9 px-1 text-xs text-muted underline underline-offset-2 hover:text-ink">
                Undo
              </button>
              {after.next !== null && (
                <Link
                  href={pathPageHref(path.id, after.next, true)}
                  onClick={leave}
                  className={`${btn} ${after.link === "next" ? "bg-accent text-accent-ink hover:opacity-90" : "border border-line bg-panel text-ink hover:bg-raised"}`}
                >
                  {after.link === "next" ? `Next: Day ${after.next}` : "Read ahead"}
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
              className={`${btn} ${steps.next === null || prompt ? "bg-accent text-accent-ink hover:opacity-90" : "border border-line bg-panel text-ink hover:bg-raised"}`}
            >
              <span aria-hidden className="mr-1">
                ✓
              </span>
              {prompt ? `All readings done · Mark day ${n} done` : `Mark day ${n} done`}
            </button>
          )}
          {/* back to this day's own page (done or not), not the path's list (my brother, fc612d6f) */}
          <Link href={pathPageHref(path.id, n, true)} onClick={leave} className={`${btn} text-accent underline-offset-2 hover:underline`}>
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
      {readings.length > 1 && (
        // one line, phones too: "← Reading 1 · ① ② ③ · Reading 3 →" (the steps scroll sideways if ever too long)
        <nav aria-label="This day's readings" className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap px-3 pb-1.5 text-xs md:px-6">
          {steps.prev !== null ? (
            <Link href={stepHref(steps.prev)} scroll={false} className="inline-flex min-h-8 shrink-0 items-center rounded-full px-2 font-medium text-accent hover:bg-raised">
              <span aria-hidden className="mr-0.5">
                ←
              </span>
              Reading {steps.prev + 1}
            </Link>
          ) : (
            <span className="shrink-0 pl-1 text-muted">Readings:</span>
          )}
          <ol className="flex shrink-0 items-center gap-1">
            {steps.steps.map((x) => (
              <li key={x.i}>
                <Link
                  href={stepHref(x.i)}
                  scroll={false}
                  aria-current={x.here ? "step" : undefined}
                  aria-label={`Reading ${x.i + 1} of ${readings.length}: ${readings[x.i].label}${x.seen && !x.here ? " (read)" : ""}`}
                  title={readings[x.i].label}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-full border text-sm font-semibold ${
                    x.here ? "border-accent bg-accent text-accent-ink" : x.seen ? "border-accent bg-panel text-accent" : "border-line bg-panel text-ink hover:bg-raised"
                  }`}
                >
                  {x.i + 1}
                  {x.seen && !x.here && (
                    <span aria-hidden className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-[9px] leading-none text-accent-ink">
                      ✓
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
          {steps.next !== null && (
            <Link href={stepHref(steps.next)} scroll={false} className="inline-flex min-h-8 shrink-0 items-center rounded-full bg-ink px-2.5 font-medium text-paper hover:opacity-90">
              Reading {steps.next + 1}
              <span aria-hidden className="ml-0.5">
                →
              </span>
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
