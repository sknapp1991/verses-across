"use client";
/**
 * Study paths (/study-paths, part of the Study lab): guided four-week courses that read across traditions.
 *
 * v3 (my brother, hub 67f64799: "each stand alone study lab item being a core/centralized view... in a single desktop
 * screen view, any navigation is built into the widget... This is a study 'path', so let's go with that theme"):
 * - The page's entry is the map of all paths (study-paths-map.tsx): every trail meets the others at the light.
 * - A path is one screen on a desktop (lg and up): on the left its trail map (study-trail.tsx: a stepping stone a day,
 *   a cairn closing each week, a lamp where you are), on the right a panel that scrolls by itself: the path's overview,
 *   a day, or a week's study group question. On a phone the trail is a strip under the top bar and the panel below it.
 * - A day shows its readings' text right there (study-path-passage.tsx; each still opens in the reader), a short note
 *   on why they sit together, one question with a private answer box, and Done (on to the next day, or back to the
 *   path). ‹ › in the panel's header, ← / → keys and a sideways swipe change the day.
 * - Opening a path you're on goes straight to today's day while it isn't done; else the overview, with Continue.
 *
 * Everything you do here is kept only on this device (localStorage, through src/lib/study-path-progress.ts, which the
 * reader's Study path bar uses too). The course content is in src/lib/study-paths.ts.
 *
 * A reading opened from a day carries ?path=<id>&day=<n>, so the reader shows a bar to tick the day done and come
 * back (study-path-bar.tsx, my brother's ticket fc612d6f). Coming back (/study-paths?path=<id>&day=<n>) opens that
 * path with the lamp on the next day not done; with &view=day it opens day n itself.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { ResolvedDay, ResolvedPath, ResolvedPlant } from "@/lib/study-paths";
import {
  dayAt,
  dayCount,
  dayKey,
  dayNumber,
  doneCount,
  EMPTY,
  afterDone,
  focusAfter,
  firstOpen,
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
import { useNow } from "./use-now";
import { RefText } from "./ref-link";
import { StudyPathPassage } from "./study-path-passage";
import { StudyTrail } from "./study-trail";
import { FloraLesson, PlantIcon } from "./flora-lesson";
import { LampMotes } from "./lamp-motes";
import { dayLit, HL_RING, HlReset, HlSpan, TrailHighlight, useHlHandlers, useTrailHl } from "./trail-highlight";
import { StudyPathsMap, type MapItem } from "./study-paths-map";

/** "tomorrow", "Tue, Dec 8" ("today" and "yesterday" too). */
const whenText = (st: PathState, n: number, now: number) => whenLabel(st, n, now) ?? "";

function niceDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

const sizesOf = (p: ResolvedPath) => p.weeks.map((w) => w.days.length);
const doneN = (p: ResolvedPath, st: PathState) => (n: number) => {
  const at = dayAt(p, n);
  return !!at && !!st.done[dayKey(at.w, at.d)];
};

/** "7 of 20 stones lit", with a thin amber bar (a progressbar for screen readers). */
function Lit({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Days done" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--trail-lit)" }} />
      </div>
      <p className="text-xs text-muted">
        {done} of {total} stones lit
      </p>
    </div>
  );
}

/**
 * The day to open, opening a path: today's day while it isn't done. Null otherwise (not started, finished, a rest
 * day, or today's day done): the path's overview shows then, with Continue and the days to catch up or read ahead.
 */
function currentDay(path: ResolvedPath, st: PathState, now: number): WeekDay | null {
  const t = todayOf(path, st, now);
  if (!t.started || t.finished || t.today === null || t.todayDone) return null;
  return dayAt(path, t.today);
}

/**
 * The overview's Continue: `suggest` (back from the reader: the next day not done there), else today's day while it
 * isn't done, else the first day to catch up, else the next day ahead. Null before the path is started.
 */
function continueN(path: ResolvedPath, st: PathState, now: number, suggest: number | null): number | null {
  const t = todayOf(path, st, now);
  if (!t.started) return null;
  if (t.finished) return null; // (the lamp then stands on the last day)
  if (suggest !== null && dayAt(path, suggest)) return suggest;
  if (t.today !== null && !t.todayDone) return t.today;
  if (t.catchUp.length) return t.catchUp[0];
  if (t.upNext !== null) return t.upNext;
  const f = firstOpen(path, st);
  return dayNumber(path, f.w, f.d);
}

/* ---------------- one day ---------------- */

function DayView({
  path,
  w,
  d,
  st,
  onDone,
  onNote,
  go,
  toPath,
  toWeek,
  focusOnOpen,
  now,
}: {
  path: ResolvedPath;
  w: number;
  d: number;
  st: PathState;
  /** "Done" (true: then on to the next day, or back to the path), or taking the tick back (false). */
  onDone: (done: boolean, then?: "next" | "path") => void;
  onNote: (text: string) => void;
  /** Another day (`focus`: its title takes focus, for the Done buttons). */
  go: (w: number, d: number, focus?: boolean) => void;
  /** The path's overview, in this panel. */
  toPath: () => void;
  toWeek: (w: number) => void;
  /** Opened by Done or Continue (not by the trail or ‹ ›): move focus to the day's title. */
  focusOnOpen: boolean;
  now: number;
}) {
  const n = dayNumber(path, w, d);
  const total = dayCount(path);
  const t = todayOf(path, st, now);
  // a day still to come, opened to read ahead
  const ahead = t.started && n > (t.today ?? t.due) ? whenText(st, n, now) : null;
  const isToday = t.started && !t.finished && n === t.today;
  const after = st.done[dayKey(w, d)] ? afterDone(path, st, n, now) : null;
  const day: ResolvedDay = path.weeks[w].days[d];
  const k = dayKey(w, d);
  const done = !!st.done[k];
  const prev = n > 1 ? dayAt(path, n - 1) : null;
  const next = n < total ? dayAt(path, n + 1) : null;
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // (preventScroll: the panel has already been put back at the top, at once, so reduced motion is respected)
    if (focusOnOpen) title.current?.focus({ preventScroll: true });
  }, [w, d, focusOnOpen]);
  // "Done" on a day that stays open (the last one): focus moves to the line that replaces the buttons; "Mark not
  // done": back to the Done button that returns
  const finishing = useRef(false);
  const undoing = useRef(false);
  const doneLine = useRef<HTMLSpanElement>(null);
  const doneBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (done && finishing.current) doneLine.current?.focus();
    if (!done && undoing.current) doneBtn.current?.focus();
    finishing.current = false;
    undoing.current = false;
  }, [done, w, d]);

  // ← / → keys on a keyboard (not while typing, not held down, not on the trail, which has its own arrows), and a
  // sideways swipe on a phone, change the day (hub 67f64799). One listener; the latest days are read from a ref.
  const keys = useRef({ prev, next, go });
  useEffect(() => {
    keys.current = { prev, next, go };
  });
  useEffect(() => {
    const typing = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || !!el.closest("[data-trail]"));
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || typing(e.target)) return;
      const k = keys.current;
      const to = e.key === "ArrowLeft" ? k.prev : e.key === "ArrowRight" ? k.next : null;
      if (!to) return;
      e.preventDefault();
      k.go(to.w, to.d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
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

  const arrow = "inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-lg text-ink hover:border-accent disabled:opacity-30 disabled:hover:border-line";
  return (
    <article className="space-y-5" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="space-y-2">
        {/* where you are: path › week › day, each a step back; the day's arrows beside it */}
        <div className="flex items-center gap-2">
          <nav aria-label="Where you are" className="min-w-0 flex-1 text-sm text-muted">
            <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <li>
                <button type="button" onClick={toPath} className="min-h-9 text-accent hover:underline">
                  {path.title}
                </button>
              </li>
              <li aria-hidden>›</li>
              <li>
                <HlSpan w={w}>
                  <button type="button" onClick={() => toWeek(w)} className="min-h-9 hover:text-ink hover:underline">
                    Week {w + 1}: {path.weeks[w].title}
                  </button>
                </HlSpan>
              </li>
              <li aria-hidden>›</li>
              <li aria-current="page" className="font-semibold text-ink">
                <HlSpan n={n} className="px-0.5">
                  Day {n}
                </HlSpan>
              </li>
            </ol>
          </nav>
          <button type="button" onClick={() => prev && go(prev.w, prev.d)} disabled={!prev} aria-label={prev ? `Previous day (day ${n - 1})` : "Previous day"} className={arrow}>
            ‹
          </button>
          <button type="button" onClick={() => next && go(next.w, next.d)} disabled={!next} aria-label={next ? `Next day (day ${n + 1})` : "Next day"} className={arrow}>
            ›
          </button>
        </div>
        <h2 ref={title} tabIndex={-1} className="font-serif text-2xl font-semibold text-ink outline-none sm:text-3xl">
          {day.title}
        </h2>
        <p className="text-sm text-muted">
          Day {n} of {total}
          {isToday && " · today's day"}
          {done && " · done"}
          {ahead && ` · for ${ahead} (reading ahead is fine: it counts)`}
        </p>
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

      {/* Done: ticks the day (and its readings), lights its stone, and goes on */}
      {!done ? (
        // two ways on from Done (hub 67f64799): the next day, or back to the path
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            ref={doneBtn}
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
              <span aria-hidden className="mr-1" style={{ color: "var(--trail-lit-edge)" }}>
                ●
              </span>
              {after ? (after.next === null && after.text === "Path finished" ? "Path finished: the whole trail is lit" : after.text) : `Day ${n} done`}
            </span>
            <button
              type="button"
              onClick={() => {
                undoing.current = true;
                onDone(false);
              }}
              className="min-h-9 text-xs text-muted underline underline-offset-2 hover:text-ink">
              Mark not done
            </button>
          </p>
          <div className="flex flex-wrap gap-2">
            {after?.next != null && (
              <button
                type="button"
                onClick={() => {
                  const at = dayAt(path, after.next!);
                  if (at) go(at.w, at.d, true);
                }}
                className="min-h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink"
              >
                {after.link === "ahead" ? `Read ahead: day ${after.next}` : `Go to day ${after.next}`} →
              </button>
            )}
            <button type="button" onClick={toPath} className="min-h-10 rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:border-accent">
              <span aria-hidden>← </span>Back to the path
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

/* ---------------- a week's waymark ---------------- */

function WeekView({ path, w, st, open, toPath }: { path: ResolvedPath; w: number; st: PathState; open: (w: number, d: number) => void; toPath: () => void }) {
  const wk = path.weeks[w];
  const all = wk.days.every((_, di) => st.done[dayKey(w, di)]);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), [w]);
  return (
    <article className="space-y-5">
      <nav aria-label="Where you are" className="text-sm text-muted">
        <button type="button" onClick={toPath} className="min-h-9 text-accent hover:underline">
          {path.title}
        </button>
        <span aria-hidden> › </span>
        <span className="font-semibold text-ink">Week {w + 1}</span>
      </nav>
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.15em]" style={{ color: "var(--trail-ink)" }}>
          Week {w + 1} waymark{all ? " · lit" : ""}
        </p>
        <h2 ref={title} tabIndex={-1} className="font-serif text-2xl font-semibold text-ink outline-none">
          {wk.title}
        </h2>
      </header>
      <section className="space-y-2 rounded-xl border border-line bg-panel px-4 py-4">
        <h3 className="text-sm font-semibold text-ink">For a study group</h3>
        <p className="font-serif text-lg leading-snug text-ink">{wk.group}</p>
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-ink">This week&rsquo;s days</h3>
        <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">
          {wk.days.map((day, di) => (
            <DayRow key={di} n={dayNumber(path, w, di)} title={day.title} ok={!!st.done[dayKey(w, di)]} onOpen={() => open(w, di)} />
          ))}
        </ol>
      </section>
    </article>
  );
}

/** A day's row in the week view: pointing at it lights its stone on the trail, and its stone lights it. */
function DayRow({ n, title, ok, onOpen }: { n: number; title: string; ok: boolean; onOpen: () => void }) {
  const lit = dayLit(useTrailHl(), n);
  const h = useHlHandlers({ n });
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        {...h}
        className={`flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-raised motion-reduce:transition-none ${lit ? "bg-raised" : ""}`}
      >
        <span
          aria-hidden
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-shadow motion-reduce:transition-none"
          style={{
            ...(ok ? { background: "var(--trail-lit)", borderColor: "var(--trail-lit-edge)", color: "#4a3108" } : { borderColor: "var(--trail-stone-edge)" }),
            boxShadow: lit ? HL_RING : undefined,
          }}
        >
          {n}
        </span>
        <span className="min-w-0 flex-1 truncate text-ink">{title}</span>
        <span className="sr-only">{ok ? ", done" : ""}</span>
        <span aria-hidden className="text-faint">
          ›
        </span>
      </button>
    </li>
  );
}

/** A week's row in the overview: pointing at it lights its cairn and stones, and its cairn lights it. */
function WeekRow({ wi, wk, st, onOpen }: { wi: number; wk: ResolvedPath["weeks"][number]; st: PathState; onOpen: () => void }) {
  const hl = useTrailHl();
  const lit = !!hl && hl.w === wi && hl.n === undefined;
  const h = useHlHandlers({ w: wi });
  const all = wk.days.length > 0 && wk.days.every((_, di) => st.done[dayKey(wi, di)]);
  const n = wk.days.filter((_, di) => st.done[dayKey(wi, di)]).length;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        {...h}
        className={`block w-full space-y-1 rounded-xl border bg-panel px-4 py-3 text-left transition-colors hover:bg-raised motion-reduce:transition-none ${lit ? "bg-raised" : ""}`}
        style={{ borderColor: lit ? "var(--trail-lit-edge)" : "var(--line)" }}
      >
        <span className="block text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--trail-ink)" }}>
          Week {wi + 1} · {all ? "waymark lit" : `${n} of ${wk.days.length}`}
        </span>
        <span className="block font-serif text-lg font-semibold text-ink">{wk.title}</span>
        <span className="block text-sm leading-snug text-muted">{wk.group}</span>
      </button>
    </li>
  );
}

/* ---------------- the path's overview ---------------- */

function PathOverview({
  path,
  st,
  cont,
  onStart,
  onReset,
  onRestart,
  open,
  toWeek,
  back,
  focusTitle,
  now,
  onPlant,
}: {
  path: ResolvedPath;
  st: PathState;
  /** Opened by "Done, back to the path": its heading takes focus. */
  focusTitle: boolean;
  /** Continue's day (null before the start, or when finished) */
  cont: number | null;
  onStart: () => void;
  onReset: () => void;
  onRestart: () => void;
  open: (n: number) => void;
  toWeek: (w: number) => void;
  back: () => void;
  now: number;
  onPlant: (p: ResolvedPlant, from: HTMLElement) => void;
}) {
  const total = dayCount(path);
  const done = doneCount(path, st);
  // today's day by the calendar (my brother, Dec 7: ticking a day no longer makes the next one "today")
  const t = todayOf(path, st, now);
  const contAt = cont !== null ? dayAt(path, cont) : null;
  // the inline "are you sure?" for Restart and Clear (no window.confirm: dialogs block the page)
  const [asking, setAsking] = useState<"restart" | "clear" | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) title.current?.focus({ preventScroll: true });
  }, [focusTitle]);
  const big = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 font-semibold text-accent-ink sm:w-auto";
  return (
    <article className="space-y-6">
      <button type="button" onClick={back} className="min-h-9 text-sm text-accent hover:underline">
        ← All paths
      </button>
      <header className="space-y-2">
        <h2 ref={title} tabIndex={-1} className="font-serif text-3xl font-semibold text-ink outline-none">
          {path.title}
        </h2>
        <p className="text-muted">{path.blurb}</p>
        <p className="text-xs text-faint">
          {path.weeks.length} weeks, 5 days a week (Monday to Friday; weekends are for rest or catching up). Each day: a few readings, a short note, one question.
        </p>
      </header>

      <div className="space-y-3 rounded-xl border border-line bg-panel px-4 py-4">
        <Lit done={done} total={total} />
        {!st.start ? (
          <button type="button" onClick={onStart} className={big}>
            Start the path <span aria-hidden>→</span>
          </button>
        ) : t.finished ? (
          <div className="space-y-2">
            <p className="font-serif text-lg text-ink">The whole path is lit. Well walked.</p>
            <button type="button" onClick={() => open(total)} className="min-h-10 rounded-lg border border-line px-3 text-sm text-ink hover:bg-raised">
              Look back at the last day
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {t.doneForToday && (
              <p className="font-semibold text-ink">
                {t.rest ? (
                  REST_LINE
                ) : (
                  <>
                    <span aria-hidden className="mr-1" style={{ color: "var(--trail-lit-edge)" }}>
                      ●
                    </span>
                    Done for today
                  </>
                )}
              </p>
            )}
            {cont !== null && contAt && (
              <button type="button" onClick={() => open(cont)} className={big}>
                {cont === t.today ? "Today" : t.doneForToday && cont > t.due ? "Read ahead" : "Continue"}: Day {cont} · {path.weeks[contAt.w].days[contAt.d].title}
                <span aria-hidden>→</span>
              </button>
            )}
            {t.doneForToday && t.upNext !== null && <p className="text-sm text-muted">Next: Day {t.upNext}, {whenText(st, t.upNext, now)}</p>}
            {t.catchUp.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
                <span>
                  {t.catchUp.length} {t.catchUp.length === 1 ? "day" : "days"} to catch up, whenever suits you
                </span>
                {t.catchUp[0] !== cont && (
                  <button type="button" onClick={() => open(t.catchUp[0])} className="min-h-9 text-accent underline-offset-2 hover:underline">
                    Start with Day {t.catchUp[0]}
                  </button>
                )}
              </p>
            )}
            <p className="text-xs text-muted">Started {niceDate(startedOn(st))}</p>
          </div>
        )}
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">The way, week by week</h3>
        <ol className="space-y-2">
          {path.weeks.map((wk, wi) => (
            <WeekRow key={wi} wi={wi} wk={wk} st={st} onOpen={() => toWeek(wi)} />
          ))}
        </ol>
      </section>

      {path.flora.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-ink">Along the way</h3>
          <p className="text-sm text-muted">Plants these texts know, drawn beside the trail. Each has a short lesson.</p>
          <ul className="flex flex-wrap gap-2">
            {path.flora.map((pl) => (
              <li key={pl.id}>
                <button
                  type="button"
                  onClick={(e) => onPlant(pl, e.currentTarget)}
                  aria-haspopup="dialog"
                  aria-label={`${pl.name}: a short lesson`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-panel py-1 pr-3.5 pl-2 text-sm text-ink hover:bg-raised"
                >
                  <PlantIcon id={pl.id} size={22} />
                  {pl.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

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
                    title.current?.focus(); // (the buttons that had focus are gone)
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
  // a week's waymark open in the panel (its study group question)
  const [openWeek, setOpenWeek] = useState<number | null>(null);
  // back from the reader: the day the lamp and Continue point to
  const [suggest, setSuggest] = useState<number | null>(null);
  // what Done just did (the panel's status line), and whether the day opened takes focus
  const [notice, setNotice] = useState<string | null>(null);
  const [focusDay, setFocusDay] = useState(false);
  const [focusOverview, setFocusOverview] = useState(false);
  // the path just left for the map of all paths (the map zooms out from its trail)
  const [cameFrom, setCameFrom] = useState<string | null>(null);
  // the top bar's height, so the phone's trail strip sticks just under it
  const [barH, setBarH] = useState(0);
  // a plant's lesson open (and the button that opened it, for focus on closing)
  const [plantOpen, setPlantOpen] = useState<{ id: string; from: HTMLElement | null } | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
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
      else {
        const f = focusAfter(p, stateOf(s, p.id), back.day);
        if (f) setSuggest(dayNumber(p, f.w, f.d));
      }
    } else if (restored) {
      // a path you're on opens on today's day while it isn't done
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

  // the top bar (main's first child) and its height, kept as it changes (ResizeObserver where there is one)
  useEffect(() => {
    const bar = mainRef.current?.firstElementChild as HTMLElement | null;
    if (!bar) return;
    const measure = () => setBarH(bar.offsetHeight);
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(bar);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);

  /** Every change starts from the record as saved now (updatePaths), never from this page's older copy. */
  const update = (fn: (s: Saved) => Saved) => setSaved(updatePaths(fn));

  const stOf = (id: string): PathState => stateOf(saved, id);
  const setPath = (id: string, fn: (st: PathState) => PathState) => update((s) => ({ ...s, paths: { ...s.paths, [id]: fn(stateOf(s, id)) } }));

  /** The panel back at its top (the page on a phone, the right pane on a desktop), at once. */
  const toTop = () => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
    if (paneRef.current) paneRef.current.scrollTop = 0;
  };
  /** A path opens on today's day while it isn't done (else its overview). */
  // Escape or ×: back to the plant that opened it (if it's still there); a click elsewhere leaves focus where it went
  const plantFrom = plantOpen?.from ?? null;
  const closePlant = useCallback(
    (refocus: boolean) => {
      setPlantOpen(null);
      if (refocus && plantFrom && plantFrom.isConnected) setTimeout(() => plantFrom.focus(), 0);
    },
    [plantFrom],
  );

  const choosePath = (id: string | null) => {
    setPlantOpen(null);
    const p = id ? paths.find((x) => x.id === id) : undefined;
    // back out to the map: it zooms out from the path you were on
    setCameFrom(id ? null : openPath);
    setOpenPath(id);
    const cur = p ? currentDay(p, stOf(p.id), now) : null;
    setOpenDay(cur);
    setOpenWeek(null);
    setSuggest(null);
    setNotice(null);
    setFocusDay(!!cur); // a day opened: focus goes to its title
    setFocusOverview(!!p && !cur); // walked in to the overview: its heading takes focus
    update((s) => ({ ...s, open: id ?? undefined }));
    toTop();
  };
  /** Another day in the panel. `focus`: its title takes focus (Done, Continue); the trail and ‹ › keep it where it is. */
  const goDay = (w: number, d: number, focus = false, note: string | null = null) => {
    setOpenDay({ w, d });
    setOpenWeek(null);
    setNotice(note);
    setFocusDay(focus);
    toTop();
  };
  /** The path's overview in the panel (`focus`: its heading takes focus, after "Done, back to the path"). */
  const toOverview = (note: string | null = null, focus = false) => {
    setOpenDay(null);
    setOpenWeek(null);
    setNotice(note);
    setFocusOverview(focus);
    toTop();
  };
  const toWeek = (w: number) => {
    setOpenDay(null);
    setOpenWeek(w);
    setNotice(null);
    toTop();
  };
  /**
   * Done: the day ticked (its readings marked read too), then on to the next day not done (wrapping back to one still
   * to catch up), with a line saying what happened; or back to the overview. The last one: stays, the trail all lit.
   */
  const finishDay = (p: ResolvedPath, w: number, d: number, then: "next" | "path") => {
    const s = updatePaths((x) => withDayFinished(x, p.id, w, d, p.weeks[w].days[d].readings.map((r) => r.id), true));
    setSaved(s);
    const st = stateOf(s, p.id);
    const n = dayNumber(p, w, d);
    const a = afterDone(p, st, n, now);
    const to = focusAfter(p, st, n);
    const weekLit = p.weeks[w].days.every((_, di) => st.done[dayKey(w, di)]);
    const lit = weekLit && a.text !== "Path finished" ? ` Week ${w + 1}'s waymark is lit.` : "";
    if (then === "path") {
      setSuggest(to && !(to.w === w && to.d === d) ? dayNumber(p, to.w, to.d) : null);
      toOverview(a.text === "Path finished" ? "Path finished: the whole trail is lit." : `Day ${n} done.${lit}`, true);
      return;
    }
    if (!to || (to.w === w && to.d === d)) {
      setNotice(a.text === "Path finished" ? "Path finished: the whole trail is lit." : `${a.text}.${lit}`);
      return;
    }
    const k = dayNumber(p, to.w, to.d);
    const line =
      a.link === "ahead" ? `${a.text}: here it is, if you'd like to read ahead.` : k < n ? `Day ${n} done. Day ${k} is still to catch up.` : `${a.text}.`;
    goDay(to.w, to.d, true, `${line}${lit}`);
  };

  const path = openPath ? paths.find((p) => p.id === openPath) : undefined;
  const pst = path ? stOf(path.id) : EMPTY;
  const pt = path ? todayOf(path, pst, now) : null;
  const cont = path ? continueN(path, pst, now, suggest) : null;
  // the lamp: the day open, else the day Continue points to, else the first stone (or the last, when all are lit)
  const here = path ? (openDay ? dayNumber(path, openDay.w, openDay.d) : (cont ?? (pt?.finished ? dayCount(path) : 1))) : null;

  // Where the Study lab tab comes back to (section-tabs.tsx, hub 531db170): this path at the day open (or the day it's
  // at), the address this page reads on arriving; the list: the list.
  const tabDay = path ? (openDay ?? currentDay(path, pst, now)) : null;
  const tabN = path && tabDay ? dayNumber(path, tabDay.w, tabDay.d) : 1;
  const spot = path ? `/study-paths?path=${encodeURIComponent(path.id)}&day=${tabN}${openDay ? "&view=day" : ""}` : "/study-paths";

  // the map's cards: each path's title, progress and the way in
  const mapItems: MapItem[] = paths.map((p) => {
    const st = stOf(p.id);
    const total = dayCount(p);
    const done = doneCount(p, st);
    const t = todayOf(p, st, now);
    const c = continueN(p, st, now, null);
    return {
      id: p.id,
      title: p.title,
      meta: `${p.weeks.length} weeks · ${done === total ? "the whole path is lit" : st.start || done > 0 ? `${done} of ${total} lit` : `${total} days`}`,
      action: !t.started ? "Start" : t.finished ? "Look back" : c !== null ? `Continue: Day ${c}` : "Continue",
      sizes: sizesOf(p),
      isDone: doneN(p, st),
    };
  });

  const footer = (
    <footer className="space-y-1 pt-6 text-xs text-faint">
      <p>
        Each day&rsquo;s readings are shown right on the day, in the first version you chose in the reader for that scripture
        (the Bible, the Quran, the Gita…; else the site&rsquo;s own), and open in the reader for the whole chapter. Hebrew
        Bible passages (and the plants&rsquo; lessons) use the Tanakh (JPS 1917) and its Jewish verse numbers, which sometimes
        differ from Christian Bibles: many psalms by one verse, and a few chapters more (1 Kings 5:13 is KJV 1 Kings 4:33).
      </p>
      <p>Your ticks, start dates and answers are saved only in this browser.</p>
    </footer>
  );

  return (
    // --trail-col: the trail column's width on a desktop (the grid below, and the plant lesson beside it)
    <main ref={mainRef} style={{ "--trail-col": "22rem" } as CSSProperties} className="h-app overflow-y-auto bg-paper lg:flex lg:flex-col lg:overflow-hidden">
      <LabTopBar spot={spot} />

      {/* the map of all paths (hub 1f114941): every trail meets the others at the light */}
      {!path && (
        <div className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
          <header className="mx-auto w-full max-w-3xl space-y-2 px-4 pt-6 pb-2 lg:max-w-5xl lg:pt-4 lg:text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Study paths</p>
            <h1 className="font-serif text-3xl font-semibold text-ink lg:text-2xl">Read across traditions, a little each day</h1>
            <p className="text-muted lg:text-sm">
              Each path is a four-week walk: five days a week, a few short readings from different traditions, a note on why
              they sit together, and one question to think over. Each week ends at a waymark with a question for a study group.
            </p>
            <p className="text-xs text-faint">The notes compare; they do not rank. Every text is shown exactly as written, in its own words.</p>
          </header>
          <div className="px-2 py-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:px-6 lg:pb-6">
            <StudyPathsMap items={mapItems} onChoose={(id) => choosePath(id)} from={cameFrom} />
          </div>
          <div className="mx-auto w-full max-w-3xl px-4 pb-8 lg:hidden">{footer}</div>
        </div>
      )}

      {path && (
        <TrailHighlight>
          {/* a click that opened another view: the row pointed at is gone, so is its highlight */}
          <HlReset k={`${path.id}/${openDay ? `${openDay.w}-${openDay.d}` : ""}/${openWeek ?? ""}`} />
          <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[var(--trail-col)_minmax(0,1fr)]">
            {/* the trail: a strip under the top bar on a phone, the left column on a desktop */}
            <aside
              aria-label={`${path.title}: the trail, a stone a day`}
              style={{ top: barH }}
              className="sticky z-20 border-b border-line bg-paper lg:relative lg:top-auto! lg:flex lg:min-h-0 lg:flex-col lg:border-r lg:border-b-0"
            >
              {/* past the trail with one key press (shown when it has focus) */}
              <a
                href="#study-path-panel"
                onClick={(e) => {
                  e.preventDefault();
                  panelRef.current?.focus();
                }}
                className="sr-only rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30"
              >
                Skip to the day
              </a>
              <div className="hidden space-y-2 px-5 pt-4 pb-2 lg:block">
                <button type="button" onClick={() => choosePath(null)} className="min-h-9 text-sm text-accent hover:underline">
                  ← All paths
                </button>
                <button
                  type="button"
                  onClick={() => toOverview()}
                  className="block text-left font-serif text-xl font-semibold leading-tight text-ink hover:underline"
                >
                  {path.title}
                </button>
                <Lit done={doneCount(path, pst)} total={dayCount(path)} />
              </div>
              {[false, true].map((vertical) => (
                <div key={String(vertical)} className={vertical ? "hidden min-h-0 flex-1 lg:block" : "lg:hidden"}>
                  <StudyTrail
                    vertical={vertical}
                    sizes={sizesOf(path)}
                    dayTitles={path.weeks.flatMap((w) => w.days.map((d) => d.title))}
                    weekTitles={path.weeks.map((w) => w.title)}
                    isDone={doneN(path, pst)}
                    today={pt && pt.started && !pt.finished ? pt.today : null}
                    here={here}
                    week={openWeek}
                    onStone={(n) => {
                      const at = dayAt(path, n);
                      if (at) goDay(at.w, at.d);
                    }}
                    onWaymark={toWeek}
                    pathId={path.id}
                    plants={path.flora}
                    plantOpen={plantOpen?.id ?? null}
                    onPlant={(id, from) => setPlantOpen((cur) => (cur?.id === id ? null : { id, from }))}
                  />
                </div>
              ))}
            </aside>

            {/* the panel, over a faint lamplight (lamp-motes.tsx) that stays put while the panel scrolls */}
            <div className="relative lg:grid lg:min-h-0">
              <LampMotes />
              <div ref={paneRef} className="relative lg:min-h-0 lg:overflow-y-auto">
                <div id="study-path-panel" ref={panelRef} tabIndex={-1} className="mx-auto max-w-3xl space-y-4 px-4 py-6 outline-none lg:px-8">
                  {/* always there (empty when there's nothing to say), so screen readers hear a change rather than a new region */}
                  <p role="status" className={notice ? "rounded-xl bg-accent-soft px-4 py-2 text-sm text-ink" : "sr-only"}>
                    {notice && (
                      <>
                        <span aria-hidden className="mr-1" style={{ color: "var(--trail-lit-edge)" }}>
                          ●
                        </span>
                        {notice}
                      </>
                    )}
                  </p>

                  {openDay ? (
                    <DayView
                      path={path}
                      w={openDay.w}
                      d={openDay.d}
                      st={pst}
                      onDone={(on, then) => {
                        if (!on) return update((s) => withDayDone(s, path.id, openDay.w, openDay.d, false));
                        finishDay(path, openDay.w, openDay.d, then ?? "next");
                      }}
                      onNote={(text) => setPath(path.id, (st) => ({ ...st, notes: { ...st.notes, [dayKey(openDay.w, openDay.d)]: text } }))}
                      go={(w, d, focus) => goDay(w, d, focus)}
                      toPath={() => toOverview()}
                      toWeek={toWeek}
                      focusOnOpen={focusDay}
                      now={now}
                    />
                  ) : openWeek !== null && path.weeks[openWeek] ? (
                    <WeekView path={path} w={openWeek} st={pst} open={(w, d) => goDay(w, d, true)} toPath={() => toOverview()} />
                  ) : (
                    <PathOverview
                      path={path}
                      st={pst}
                      cont={cont}
                      now={now}
                      onStart={() => {
                        setPath(path.id, (st) => ({ ...st, start: new Date().toISOString() }));
                        goDay(0, 0, true); // straight onto the first stone
                      }}
                      onReset={() => {
                        update((s) => ({ ...s, paths: { ...s.paths, [path.id]: EMPTY } }));
                        setSuggest(null);
                      }}
                      onRestart={() => update((s) => restartFromToday(s, path.id, path))}
                      open={(n) => {
                        const at = dayAt(path, n);
                        if (at) goDay(at.w, at.d, true);
                      }}
                      toWeek={toWeek}
                      back={() => choosePath(null)}
                      focusTitle={focusOverview}
                      onPlant={(pl, from) => setPlantOpen({ id: pl.id, from })}
                    />
                  )}
                  {footer}
                </div>
              </div>
            </div>
          </div>
          {plantOpen && path.flora.some((x) => x.id === plantOpen.id) && (
            <FloraLesson plant={path.flora.find((x) => x.id === plantOpen.id)!} from={plantOpen.from} onClose={closePlant} />
          )}
        </TrailHighlight>
      )}
    </main>
  );
}
