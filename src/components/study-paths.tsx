"use client";
/**
 * Study paths (/study-paths, part of the Study lab): guided four-week courses that read across
 * traditions. A path shows its weeks and days with ticks, a progress bar, "Start this path" (keeps the start date)
 * and "Today" (the first day not done yet). A day shows its readings' text right there (Study paths v2, my brother's
 * hub ticket 67f64799: study-path-passage.tsx; each still opens in the reader), a short note on why they sit together,
 * one reflection question with a private answer box, and one "Done with today" button that ticks the day (and marks
 * its readings read) and opens the next day. Opening a path you're on goes straight to today's day while it isn't
 * done. Each week has a folded question for a study group. Everything you do here is kept only on this device (localStorage, through
 * src/lib/study-path-progress.ts, which the reader's Study path bar uses too). The course content is in src/lib/study-paths.ts.
 *
 * A reading opened from a day carries ?path=<id>&day=<n>, so the reader shows a bar to tick the day done and come
 * back (study-path-bar.tsx, my brother's ticket fc612d6f). Coming back (/study-paths?path=<id>&day=<n>) opens that
 * path and scrolls to the next day not done, highlighted; with &view=day it opens day n itself.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ResolvedDay, ResolvedPath } from "@/lib/study-paths";
import {
  dayAt,
  dayCount,
  dayKey,
  dayNumber,
  doneCount,
  EMPTY,
  afterDone,
  focusAfter,
  restartFromToday,
  REST_LINE,
  startedOn,
  todayOf,
  whenLabel,
  loadPaths,
  parsePathDay,
  PATHS_EVENT,
  setActive,
  updatePaths,
  stateOf,
  migrateStoredReadMarks,
  withDayDone,
  withDayFinished,
  withPathDay,
  type PathState,
  type Saved,
  type WeekDay,
} from "@/lib/study-path-progress";
import { LabTopBar } from "./lab-top-bar";
import { TAB_HERE } from "@/lib/tab-kinds";
import { useNow } from "./use-now";
import { RefText } from "./ref-link";
import { StudyPathPassage } from "./study-path-passage";

const toKey = (at: WeekDay | null) => (at ? dayKey(at.w, at.d) : null);

/** "tomorrow", "Tue, Dec 8" ("today" and "yesterday" too). */
const whenText = (st: PathState, n: number, now: number) => whenLabel(st, n, now) ?? "";

function niceDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function Progress({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="h-2 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-muted">
        {done} of {total} days done
      </p>
    </div>
  );
}

function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm ${
        on ? "border-accent bg-accent text-accent-ink" : "border-line text-faint hover:bg-raised"
      }`}
    >
      ✓
    </button>
  );
}

/* ---------------- one day ---------------- */

/**
 * The day to open, opening a path: today's day while it isn't done. Null otherwise (not started, finished, a rest
 * day, or today's day done): the path's own page shows then, with "Done for today" and the days to catch up or read
 * ahead one tap away.
 */
function currentDay(path: ResolvedPath, st: PathState, now: number): WeekDay | null {
  const t = todayOf(path, st, now);
  if (!t.started || t.finished || t.today === null || t.todayDone) return null;
  return dayAt(path, t.today);
}

function DayView({
  path,
  w,
  d,
  st,
  onDone,
  onNote,
  go,
  back,
  notice,
  focusOnOpen,
  now,
}: {
  path: ResolvedPath;
  w: number;
  d: number;
  st: PathState;
  /** "Done" (true: then on to the next day, or back to the path's list), or taking the tick back (false). */
  onDone: (done: boolean, then?: "next" | "path") => void;
  onNote: (text: string) => void;
  go: (w: number, d: number) => void;
  back: () => void;
  /** What just happened, shown at the top ("Day 4 done. Day 5 is for tomorrow"). */
  notice: string | null;
  /** Opened by a button here (not on arrival): move focus to the day's title. */
  focusOnOpen: boolean;
  now: number;
}) {
  const n = dayNumber(path, w, d);
  const t = todayOf(path, st, now);
  // a day still to come, opened to read ahead
  const ahead = t.started && n > (t.today ?? t.due) ? whenText(st, n, now) : null;
  const isToday = t.started && !t.finished && n === t.today;
  const after = st.done[dayKey(w, d)] ? afterDone(path, st, n, now) : null;
  const day: ResolvedDay = path.weeks[w].days[d];
  const k = dayKey(w, d);
  const done = !!st.done[k];
  const flat = path.weeks.flatMap((wk, wi) => wk.days.map((_, di) => ({ w: wi, d: di })));
  const i = flat.findIndex((x) => x.w === w && x.d === d);
  const prev = i > 0 ? flat[i - 1] : null;
  const next = i < flat.length - 1 ? flat[i + 1] : null;
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // (preventScroll: the page has already been put back at the top, at once, so reduced motion is respected)
    if (focusOnOpen) title.current?.focus({ preventScroll: true });
  }, [w, d, focusOnOpen]);
  // "Done with today" on a day that stays open (the last one): focus moves to the line that replaces the button
  const finishing = useRef(false);
  const doneLine = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (done && finishing.current) doneLine.current?.focus();
    finishing.current = false;
  }, [done, w, d]);

  // ← / → keys on a keyboard (not while typing), and a sideways swipe on a phone, change the day (hub 67f64799)
  useEffect(() => {
    const typing = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || typing(e.target)) return;
      const to = e.key === "ArrowLeft" ? prev : e.key === "ArrowRight" ? next : null;
      if (!to) return;
      e.preventDefault();
      go(to.w, to.d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, go]);
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const el = e.target as HTMLElement;
    // not from a text box, or from anything that scrolls sideways or is being selected
    touch.current = e.touches.length === 1 && !el.closest("textarea,input,select,[data-no-swipe]") ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s0 = touch.current;
    touch.current = null;
    if (!s0 || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - s0.x;
    const dy = e.changedTouches[0].clientY - s0.y;
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5 || Date.now() - s0.t > 600 || (sel && !sel.isCollapsed)) return;
    const to = dx < 0 ? next : prev;
    if (to) go(to.w, to.d);
  };

  const navBtn = "inline-flex min-h-10 items-center rounded-lg border border-line px-3 text-sm text-ink hover:bg-raised";
  return (
    <article className="space-y-5" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <nav aria-label="Days" className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={back} className="min-h-10 text-sm text-accent hover:underline">
          ← {path.title}
        </button>
        <span className="flex gap-2">
          {prev && (
            <button type="button" onClick={() => go(prev.w, prev.d)} aria-label={`Previous day (day ${n - 1})`} className={navBtn}>
              ← Day {n - 1}
            </button>
          )}
          {next && (
            <button type="button" onClick={() => go(next.w, next.d)} aria-label={`Next day (day ${n + 1})`} className={navBtn}>
              Day {n + 1} →
            </button>
          )}
        </span>
      </nav>
      {/* this week's days as numbered dots: done ones ticked, this one filled; tap to jump */}
      <ol aria-label={`Week ${w + 1}`} className="flex flex-wrap items-center gap-2" data-no-swipe>
        {path.weeks[w].days.map((dd, di) => {
          const dn = dayNumber(path, w, di);
          const ok = !!st.done[dayKey(w, di)];
          const here = di === d;
          return (
            <li key={di}>
              <button
                type="button"
                onClick={() => go(w, di)}
                aria-current={here ? "step" : undefined}
                aria-label={`Day ${dn}: ${dd.title}${ok ? " (done)" : ""}`}
                className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2 text-sm font-semibold ${
                  here ? "border-accent bg-accent text-accent-ink" : ok ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-accent"
                }`}
              >
                {ok && !here ? <span aria-hidden>✓</span> : dn}
              </button>
            </li>
          );
        })}
      </ol>
      {/* always there (empty when there's nothing to say), so screen readers hear a change rather than a new region */}
      <p role="status" className={notice ? "rounded-xl bg-accent-soft px-4 py-2 text-sm text-ink" : "sr-only"}>
        {notice && (
          <>
            <span aria-hidden className="mr-1 text-accent">
              ✓
            </span>
            {notice}
          </>
        )}
      </p>
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">
          Day {n} of {dayCount(path)} · Week {w + 1}: {path.weeks[w].title}
        </p>
        <h2 ref={title} tabIndex={-1} className="font-serif text-2xl font-semibold text-ink outline-none">
          {day.title}
        </h2>
        {ahead && <p className="text-sm text-muted">For {ahead}. Reading ahead is fine: it counts.</p>}
        {isToday && <p className="text-sm text-muted">Today&rsquo;s day.</p>}
      </header>

      {/* the readings, right here (v2): no trip to the reader and back for a few verses */}
      <section aria-label="Readings" className="space-y-4">
        {day.readings.map((r) => {
          const href = withPathDay(r.href, path.id, n);
          return (
            <section key={r.id} aria-label={r.label} className="space-y-2 rounded-xl border border-line bg-panel px-4 py-3">
              <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <h3 className="font-medium text-ink">
                  {r.label}
                  <span className="ml-2 text-xs font-normal text-muted">{r.tradition}</span>
                </h3>
                {/* for context: the whole chapter, the other versions, the notes (the reader's bar brings you back) */}
                <Link href={href} className="text-xs text-accent underline-offset-2 hover:underline">
                  Open in the reader
                </Link>
              </header>
              <StudyPathPassage parts={r.parts} href={href} label={r.label} />
            </section>
          );
        })}
        {day.article && (
          <Link href={day.article.href} className="block rounded-xl border border-line bg-panel px-4 py-3 hover:bg-raised">
            <span className="block font-medium text-ink">{day.article.title}</span>
            <span className="block text-xs text-muted">Article on Verses Across (optional)</span>
          </Link>
        )}
      </section>

      <section className="space-y-1 rounded-xl bg-accent-soft px-4 py-3">
        <h3 className="text-sm font-semibold text-ink">Why these together</h3>
        <p className="text-sm leading-relaxed text-ink"><RefText text={day.note} /></p>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-ink">Reflect</h3>
        <p className="font-serif text-lg leading-snug text-ink">{day.question}</p>
        <label className="block">
          <span className="sr-only">Your answer</span>
          <textarea
            value={st.notes[k] ?? ""}
            onChange={(e) => onNote(e.target.value)}
            rows={4}
            placeholder="Write a few lines, if you like."
            className="w-full rounded-xl border border-line bg-panel px-3 py-2 text-base text-ink placeholder:text-faint focus:border-accent focus:outline-none"
          />
        </label>
        <p className="text-xs text-faint">Your answer stays private: it is kept only on this device and never sent anywhere.</p>
      </section>

      {/* the one button of the day: ticks it (and its readings) and opens the next day */}
      {!done ? (
        // two ways on from Done (hub 67f64799): the next day, or back to the path's list of days
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              finishing.current = true;
              onDone(true, "next");
            }}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 font-semibold text-accent-ink"
          >
            {next ? (isToday ? "Done, next day" : `Done with day ${n}, next day`) : isToday ? "Done with today" : `Done with day ${n}`}
            {next && <span aria-hidden>→</span>}
          </button>
          <button
            type="button"
            onClick={() => onDone(true, "path")}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-panel px-4 font-semibold text-ink hover:border-accent sm:flex-none"
          >
            <span aria-hidden>←</span> Done, back to the path
          </button>
        </div>
      ) : (
        <div className="space-y-2 rounded-xl border border-line bg-panel px-4 py-3">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span ref={doneLine} tabIndex={-1} className="font-semibold text-ink outline-none">
              <span aria-hidden className="mr-1 text-accent">
                ✓
              </span>
              {after ? after.text : `Day ${n} done`}
            </span>
            <button type="button" onClick={() => onDone(false)} className="min-h-9 text-xs text-muted underline underline-offset-2 hover:text-ink">
              Mark not done
            </button>
          </p>
          {after?.next != null && (
            <button
              type="button"
              onClick={() => {
                const at = dayAt(path, after.next!);
                if (at) go(at.w, at.d);
              }}
              className="min-h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink"
            >
              {after.link === "ahead" ? `Read ahead: day ${after.next}` : `Go to day ${after.next}`} →
            </button>
          )}
          <button type="button" onClick={back} className="ml-2 min-h-10 rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:border-accent">
            <span aria-hidden>← </span>Back to the path
          </button>
        </div>
      )}
    </article>
  );
}

/* ---------------- one path ---------------- */

function PathView({
  path,
  st,
  onStart,
  onReset,
  onTick,
  open,
  back,
  focus,
  onRestart,
  now,
}: {
  path: ResolvedPath;
  st: PathState;
  onStart: () => void;
  onReset: () => void;
  onTick: (w: number, d: number) => void;
  open: (w: number, d: number) => void;
  back: () => void;
  /** Back from the reader: the day to scroll to and highlight ("w-d"). */
  focus: string | null;
  onRestart: () => void;
  now: number;
}) {
  const total = dayCount(path);
  const done = doneCount(path, st);
  // today's day by the calendar (my brother, Dec 7: ticking a day no longer makes the next one "today")
  const t = todayOf(path, st, now);
  const todayAt = t.today !== null ? dayAt(path, t.today) : null;
  const openN = (n: number) => {
    const at = dayAt(path, n);
    if (at) open(at.w, at.d);
  };
  // the inline "are you sure?" for Restart and Clear (no window.confirm: dialogs block the page)
  const [asking, setAsking] = useState<"restart" | "clear" | null>(null);
  const focusRow = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // (block "center": Safari 15.6 knows the options form; no smooth scrolling, so it lands at once)
    if (focus) focusRow.current?.scrollIntoView({ block: "center" });
  }, [focus]);
  return (
    <article className="space-y-5">
      <button type="button" onClick={back} className="text-sm text-accent hover:underline">
        ← All paths
      </button>
      <header className="space-y-2">
        <h2 className="font-serif text-2xl font-semibold text-ink">{path.title}</h2>
        <p className="text-muted">{path.blurb}</p>
        <p className="text-xs text-faint">4 weeks, 5 days a week (Monday to Friday; weekends are for rest or catching up). Each day: a few readings, a short note, one question.</p>
      </header>

      <div className="space-y-3 rounded-xl border border-line bg-panel px-4 py-4">
        <Progress done={done} total={total} />
        {!st.start ? (
          <button type="button" onClick={onStart} className="min-h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink">
            Start this path
          </button>
        ) : t.finished ? (
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <p className="font-semibold text-ink">
              <span aria-hidden className="mr-1 text-accent">
                ✓
              </span>
              Path finished
            </p>
            <button type="button" onClick={() => openN(total)} className="min-h-10 rounded-lg border border-line px-3 text-sm text-ink hover:bg-raised">
              Look back at the last day
            </button>
          </div>
        ) : (
          <div className="space-y-2" aria-live="polite">
            {t.doneForToday ? (
              <div className="space-y-1">
                {t.rest ? (
                  <p className="font-semibold text-ink">{REST_LINE}</p>
                ) : (
                  <p className="font-semibold text-ink">
                    <span aria-hidden className="mr-1 text-accent">
                      ✓
                    </span>
                    Done for today
                  </p>
                )}
                {t.upNext !== null && (
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span>
                      Next: Day {t.upNext}, {whenText(st, t.upNext, now)}
                    </span>
                    <button type="button" onClick={() => openN(t.upNext!)} className="text-accent underline-offset-2 hover:underline">
                      Read ahead
                    </button>
                  </p>
                )}
              </div>
            ) : t.today !== null && todayAt ? (
              <button type="button" onClick={() => openN(t.today!)} className="min-h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink">
                Today: Day {t.today} · {path.weeks[todayAt.w].days[todayAt.d].title}
              </button>
            ) : null}
            {t.catchUp.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
                <span>
                  {t.catchUp.length} {t.catchUp.length === 1 ? "day" : "days"} to catch up, whenever suits you
                </span>
                <button type="button" onClick={() => openN(t.catchUp[0])} className="text-accent underline-offset-2 hover:underline">
                  Start with Day {t.catchUp[0]}
                </button>
              </p>
            )}
            <p className="text-xs text-muted">Started {niceDate(startedOn(st))}</p>
          </div>
        )}
      </div>

      {path.weeks.map((wk, wi) => (
        <section key={wk.title} className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-accent">
            Week {wi + 1}: {wk.title}
          </h3>
          <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">
            {wk.days.map((day, di) => {
              const k = dayKey(wi, di);
              const n = dayNumber(path, wi, di);
              const isToday = !!st.start && !t.finished && n === t.today;
              // a day still to come: its date ("tomorrow", "Thu, Dec 10"); still openable, to read ahead
              const later = !!st.start && n > (t.today ?? t.due) ? whenText(st, n, now) : null;
              const lit = focus === k;
              return (
                <li
                  key={k}
                  ref={lit ? focusRow : undefined}
                  aria-current={lit ? "step" : undefined}
                  className={`flex items-center gap-3 px-3 py-2 ${lit ? "bg-accent-soft ring-2 ring-inset ring-accent" : ""}`}
                >
                  <Tick on={!!st.done[k]} onClick={() => onTick(wi, di)} label={st.done[k] ? "Mark as not done" : "Mark as done"} />
                  <button type="button" onClick={() => open(wi, di)} className="min-w-0 flex-1 py-1 text-left">
                    <span className="block text-xs text-faint">
                      Day {di + 1}
                      {isToday && <span className="ml-2 font-semibold text-accent">Today</span>}
                      {later && <span className="ml-2">· {later}</span>}
                    </span>
                    <span className="block truncate text-ink">{day.title}</span>
                  </button>
                  <span aria-hidden className="text-faint">
                    ›
                  </span>
                </li>
              );
            })}
          </ol>
          <details className="rounded-xl border border-line bg-panel px-4 py-3 text-sm">
            <summary className="cursor-pointer font-medium text-ink">For a study group</summary>
            <p className="mt-2 leading-relaxed text-ink">{wk.group}</p>
          </details>
        </section>
      ))}

      {(st.start || done > 0) && (
        <section aria-label="Path settings" className="space-y-2 border-t border-line pt-4 text-sm">
          {asking ? (
            <div role="group" aria-label="Are you sure?" className="space-y-2 rounded-xl border border-line bg-panel px-4 py-3">
              <p className="text-ink">
                {asking === "restart"
                  ? "Restart from today? Your ticks and answers stay; the first day you haven't done becomes today's, and the rest follow a day at a time."
                  : "Clear your ticks, start date and answers for this path?"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (asking === "restart") onRestart();
                    else onReset();
                    setAsking(null);
                  }}
                  className="min-h-10 rounded-lg bg-accent px-4 font-semibold text-accent-ink"
                >
                  {asking === "restart" ? "Restart from today" : "Clear"}
                </button>
                <button type="button" onClick={() => setAsking(null)} className="min-h-10 rounded-lg border border-line px-4 text-ink hover:bg-raised">
                  Keep as it is
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {st.start && !t.finished && (
                <button type="button" onClick={() => setAsking("restart")} className="min-h-9 text-muted underline underline-offset-2 hover:text-ink">
                  Restart from today
                </button>
              )}
              <button type="button" onClick={() => setAsking("clear")} className="min-h-9 text-xs text-faint underline hover:text-muted">
                Clear my progress and answers for this path
              </button>
            </div>
          )}
        </section>
      )}
    </article>
  );
}

/* ---------------- the page ---------------- */

export function StudyPaths({ paths }: { paths: ResolvedPath[] }) {
  const [saved, setSaved] = useState<Saved>({ paths: {} });
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [openDay, setOpenDay] = useState<WeekDay | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  // v2: what "Done with today" just did (shown on the day it opened), and whether that day's title takes focus
  const [notice, setNotice] = useState<string | null>(null);
  const [focusDay, setFocusDay] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const now = useNow();

  useEffect(() => {
    // Here on the Study paths page: the reader's bar no longer follows a day (a reading opened from here sets it again).
    setActive(null);
    // read marks kept by position on Dec 7 (a few hours): moved to reading ids, once, with these days' readings
    migrateStoredReadMarks((pid, w, d) => paths.find((x) => x.id === pid)?.weeks[w]?.days[d]?.readings.map((r) => r.id) ?? null);
    let s = loadPaths();
    // Back from the reader's Study path bar: /study-paths?path=<id>&day=<n>[&view=day]. Read from the address here,
    // after hydration (no useSearchParams: this page is built ahead of time), then taken out of the address.
    const back = parsePathDay(window.location.search);
    const openIt = new URLSearchParams(window.location.search).get("view") === "day";
    const p = back && paths.find((x) => x.id === back.path);
    const at = p && back ? dayAt(p, back.day) : null;
    if (back) {
      try {
        window.history.replaceState(window.history.state, "", window.location.pathname);
      } catch {
        /* (the address keeps its query: harmless) */
      }
    }
    if (p && at) s = updatePaths((x) => ({ ...x, open: p.id }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's record is only readable after hydration
    setSaved(s);
    const restored = s.open ? paths.find((x) => x.id === s.open) : undefined;
    if (restored) setOpenPath(restored.id);
    if (p && at && back) {
      if (openIt) setOpenDay(at);
      else setFocus(toKey(focusAfter(p, stateOf(s, p.id), back.day)));
    } else if (restored) {
      // v2: a path you're on opens on today's day while it isn't done
      const cur = currentDay(restored, stateOf(s, restored.id), Date.now());
      if (cur) setOpenDay(cur);
    }
  }, [paths]);

  // Ticked elsewhere (the reader's bar, another tab): show it.
  useEffect(() => {
    const reload = () => setSaved(loadPaths());
    window.addEventListener(PATHS_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(PATHS_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, []);

  /** Every change starts from the record as saved now (updatePaths), never from this page's older copy. */
  const update = (fn: (s: Saved) => Saved) => setSaved(updatePaths(fn));

  const stOf = (id: string): PathState => stateOf(saved, id);
  const setPath = (id: string, fn: (st: PathState) => PathState) => update((s) => ({ ...s, paths: { ...s.paths, [id]: fn(stateOf(s, id)) } }));

  const toTop = () => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  };
  /** A path opens on the day waiting for you, if one is (else its own page: weeks, ticks, Start). */
  const choosePath = (id: string | null) => {
    const p = id ? paths.find((x) => x.id === id) : undefined;
    setOpenPath(id);
    const cur = p ? currentDay(p, stOf(p.id), now) : null;
    setOpenDay(cur);
    setFocus(null);
    setNotice(null);
    setFocusDay(!!cur); // a day opened: focus goes to its title
    update((s) => ({ ...s, open: id ?? undefined }));
    toTop();
  };
  const goDay = (w: number, d: number, note: string | null = null) => {
    setOpenDay({ w, d });
    setFocus(null);
    setNotice(note);
    setFocusDay(true);
    toTop();
  };
  /**
   * "Done with today": the day ticked (its readings marked read too), then on to the next day not done (wrapping
   * back to one still to catch up), with a line saying what happened. The last one: stays, saying the path is finished.
   */
  const finishDay = (p: ResolvedPath, w: number, d: number) => {
    // (the last day stays open: the day view moves focus to its "Path finished" line)
    const s = updatePaths((x) => withDayFinished(x, p.id, w, d, p.weeks[w].days[d].readings.map((r) => r.id), true));
    setSaved(s);
    const st = stateOf(s, p.id);
    const n = dayNumber(p, w, d);
    const a = afterDone(p, st, n, now);
    const to = focusAfter(p, st, n);
    if (!to || (to.w === w && to.d === d)) {
      setNotice(a.text);
      return;
    }
    const k = dayNumber(p, to.w, to.d);
    const line =
      a.link === "ahead" ? `${a.text}: here it is, if you'd like to read ahead.` : k < n ? `Day ${n} done. Day ${k} is still to catch up.` : `${a.text}.`;
    goDay(to.w, to.d, line);
  };

  const path = openPath ? paths.find((p) => p.id === openPath) : undefined;

  // Another study path's tab, tapped here (tabs.tsx, hub 531db170): same address, so it opens in place, as the address
  // would on arriving (the effect above). Not one of these paths or days: left to the tab row (it loads the address).
  useEffect(() => {
    const on = (e: Event) => {
      const href = String((e as CustomEvent<string>).detail ?? "");
      const search = href.includes("?") ? href.slice(href.indexOf("?")) : "";
      const back = parsePathDay(search);
      const p = back ? paths.find((x) => x.id === back.path) : undefined;
      const at = p && back ? dayAt(p, back.day) : null;
      if (!p || !at || !back) return;
      e.preventDefault();
      const s = updatePaths((x) => ({ ...x, open: p.id }));
      setSaved(s);
      setOpenPath(p.id);
      setNotice(null);
      if (new URLSearchParams(search).get("view") === "day") {
        setOpenDay(at);
        setFocus(null);
        setFocusDay(true);
      } else {
        setOpenDay(null);
        setFocus(toKey(focusAfter(p, stateOf(s, p.id), back.day)));
      }
      if (mainRef.current) mainRef.current.scrollTop = 0;
    };
    window.addEventListener(TAB_HERE, on);
    return () => window.removeEventListener(TAB_HERE, on);
  }, [paths]);

  // This path's tab (one per path): the day open, or the day it's at, so its tab comes back there. The list: no tab.
  const tabDay = path ? (openDay ?? currentDay(path, stOf(path.id), now)) : null;
  const tabN = path && tabDay ? dayNumber(path, tabDay.w, tabDay.d) : 1;
  const tab = path
    ? { href: `/study-paths?path=${encodeURIComponent(path.id)}&day=${tabN}${openDay ? "&view=day" : ""}`, label: openDay ? `${path.title} · Day ${tabN}` : path.title }
    : null;

  return (
    <main ref={mainRef} className="h-app overflow-y-auto bg-paper">
      <LabTopBar tab={tab} />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Study paths</p>
          {!path && (
            <>
              <h1 className="font-serif text-3xl font-semibold text-ink">Read across traditions, a little each day</h1>
              <p className="text-muted">
                Each path is a four-week course: five days a week, a few short readings from different traditions, a note on
                why they sit together, and one question to think over. Each week also has a question for a study group.
              </p>
              <p className="text-xs text-faint">
                The notes compare; they do not rank. Every text is shown in the reader exactly as written, in its own words.
              </p>
            </>
          )}
        </header>

        {!path &&
          paths.map((p) => {
            const st = stOf(p.id);
            const total = dayCount(p);
            const done = doneCount(p, st);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => choosePath(p.id)}
                className="block w-full space-y-2 rounded-xl border border-line bg-panel px-4 py-4 text-left hover:bg-raised"
              >
                <span className="block font-serif text-xl font-semibold text-ink">{p.title}</span>
                <span className="block text-sm text-muted">{p.blurb}</span>
                {st.start || done > 0 ? (
                  <Progress done={done} total={total} />
                ) : (
                  <span className="block text-xs text-faint">{total} days · not started</span>
                )}
              </button>
            );
          })}

        {path && !openDay && (
          <PathView
            path={path}
            st={stOf(path.id)}
            onStart={() => {
              setPath(path.id, (st) => ({ ...st, start: new Date().toISOString() }));
              goDay(0, 0); // v2: straight into day 1
            }}
            onReset={() => update((s) => ({ ...s, paths: { ...s.paths, [path.id]: EMPTY } }))}
            onRestart={() => update((s) => restartFromToday(s, path.id, path))}
            now={now}
            onTick={(w, d) => update((s) => withDayDone(s, path.id, w, d, !stateOf(s, path.id).done[dayKey(w, d)]))}
            open={(w, d) => goDay(w, d)}
            back={() => choosePath(null)}
            focus={focus}
          />
        )}

        {path && openDay && (
          <DayView
            path={path}
            w={openDay.w}
            d={openDay.d}
            st={stOf(path.id)}
            onDone={(on, then) => {
              if (!on) return update((s) => withDayDone(s, path.id, openDay.w, openDay.d, false));
              if (then === "path") {
                // ticked, then back to the path's days (the next one waiting is highlighted there)
                const s = updatePaths((x) => withDayFinished(x, path.id, openDay.w, openDay.d, path.weeks[openDay.w].days[openDay.d].readings.map((r) => r.id), true));
                setSaved(s);
                setOpenDay(null);
                setNotice(null);
                setFocus(toKey(focusAfter(path, stateOf(s, path.id), dayNumber(path, openDay.w, openDay.d))));
                toTop();
                return;
              }
              finishDay(path, openDay.w, openDay.d);
            }}
            onNote={(text) => setPath(path.id, (st) => ({ ...st, notes: { ...st.notes, [dayKey(openDay.w, openDay.d)]: text } }))}
            go={(w, d) => goDay(w, d)}
            notice={notice}
            focusOnOpen={focusDay}
            now={now}
            back={() => {
              setOpenDay(null);
              setNotice(null);
              toTop();
            }}
          />
        )}

        <footer className="space-y-1 pt-4 text-xs text-faint">
          <p>
            Each day&rsquo;s readings are shown right on the day, in the first version you chose in the reader for that
            scripture (the Bible, the Quran, the Gita…; else the site&rsquo;s own), and open in the reader for the whole
            chapter. Hebrew Bible passages are from the
            Tanakh (JPS 1917), so a few psalm verse numbers differ by one from Christian Bibles.
          </p>
          <p>Your ticks, start dates and answers are saved only in this browser.</p>
        </footer>
      </div>
    </main>
  );
}
