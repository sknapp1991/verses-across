"use client";
/**
 * Study paths (/study-paths, part of the Study lab): guided four-week courses that read across
 * traditions. A path shows its weeks and days with ticks, a progress bar, "Start this path" (keeps the start date)
 * and "Today" (the first day not done yet). A day shows its readings (links into the reader), a short note on why
 * they sit together, one reflection question with a private answer box, and a "Done" tick. Each week has a folded
 * question for a study group. Everything you do here is kept only on this device (localStorage, through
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
  pathDayQuery,
  PATHS_EVENT,
  setActive,
  updatePaths,
  stateOf,
  migrateStoredReadMarks,
  readingsPrompt,
  readingsRead,
  withDayDone,
  withReadingRead,
  type PathState,
  type Saved,
  type WeekDay,
} from "@/lib/study-path-progress";
import { LabTopBar } from "./lab-top-bar";
import { useNow } from "./use-now";
import { foundRef, RefLink, RefText } from "./ref-link";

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

function DayView({
  path,
  w,
  d,
  st,
  onTick,
  onNote,
  onRead,
  go,
  back,
  now,
}: {
  path: ResolvedPath;
  w: number;
  d: number;
  st: PathState;
  onTick: () => void;
  onNote: (text: string) => void;
  onRead: (readingId: string, on: boolean) => void;
  go: (w: number, d: number) => void;
  back: () => void;
  now: number;
}) {
  const n = dayNumber(path, w, d);
  const t = todayOf(path, st, now);
  // a day still to come, opened to read ahead
  const ahead = t.started && n > (t.today ?? t.due) ? whenText(st, n, now) : null;
  const after = st.done[dayKey(w, d)] ? afterDone(path, st, n, now) : null;
  const day: ResolvedDay = path.weeks[w].days[d];
  const ids = day.readings.map((r) => r.id);
  const read = readingsRead(st, w, d, ids);
  // every reading read, the day not ticked yet: a gentle prompt (never ticked for you: the question still gets its turn)
  const prompt = readingsPrompt(st, w, d, ids);
  const k = dayKey(w, d);
  const done = !!st.done[k];
  const flat = path.weeks.flatMap((wk, wi) => wk.days.map((_, di) => ({ w: wi, d: di })));
  const i = flat.findIndex((x) => x.w === w && x.d === d);
  const prev = i > 0 ? flat[i - 1] : null;
  const next = i < flat.length - 1 ? flat[i + 1] : null;

  return (
    <article className="space-y-5">
      <button type="button" onClick={back} className="text-sm text-accent hover:underline">
        ← {path.title}
      </button>
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">
          Week {w + 1}, day {d + 1} · {path.weeks[w].title}
        </p>
        <h2 className="font-serif text-2xl font-semibold text-ink">{day.title}</h2>
        {ahead && <p className="text-sm text-muted">For {ahead}. Reading ahead is fine: ticking it now counts.</p>}
        {t.started && !t.finished && n === t.today && <p className="text-sm text-muted">Today&rsquo;s day.</p>}
      </header>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-ink">
          Read
          {day.readings.length > 1 && (
            <span className="ml-2 font-normal text-muted">
              {read.filter(Boolean).length} of {day.readings.length} read
            </span>
          )}
        </h3>
        <ul className="space-y-2">
          {day.readings.map((r, i) => (
            <li key={r.href} className="flex items-center gap-3">
              {/* the same tick as the weekly view: marked when opened from here (the reader's bar), or by hand */}
              <Tick on={read[i]} onClick={() => onRead(r.id, !read[i])} label={read[i] ? `Mark reading ${i + 1} as not read` : `Mark reading ${i + 1} as read`} />
              {/* hover (or a first tap on a phone) shows the passage in a card; a click opens it */}
              <RefLink r={foundRef(r.parts, r.label)} query={pathDayQuery(path.id, dayNumber(path, w, d))} className="block min-w-0 flex-1 rounded-xl border border-line bg-panel px-4 py-3 hover:bg-raised">
                <span className="block font-medium text-ink">{r.label}</span>
                <span className="block text-xs text-muted">
                  {r.tradition}
                  {read[i] && " · read"}
                </span>
              </RefLink>
            </li>
          ))}
          {day.article && (
            <li>
              <Link href={day.article.href} className="block rounded-xl border border-line bg-panel px-4 py-3 hover:bg-raised">
                <span className="block font-medium text-ink">{day.article.title}</span>
                <span className="block text-xs text-muted">Article on Verses Across (optional)</span>
              </Link>
            </li>
          )}
        </ul>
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
            rows={5}
            placeholder="Write a few lines, if you like."
            className="w-full rounded-xl border border-line bg-panel px-3 py-2 text-base text-ink placeholder:text-faint focus:border-accent focus:outline-none"
          />
        </label>
        <p className="text-xs text-faint">Your answer stays private: it is kept only on this device and never sent anywhere.</p>
      </section>

      {prompt && (
        <p aria-live="polite" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl bg-accent-soft px-4 py-2 text-sm text-ink">
          <span>
            <span aria-hidden className="mr-1 text-accent">
              ✓
            </span>
            All readings done ·
          </span>
          <button type="button" onClick={onTick} className="min-h-9 font-semibold text-accent underline-offset-2 hover:underline">
            Mark day {n} done
          </button>
        </p>
      )}
      <button
        type="button"
        onClick={onTick}
        aria-pressed={done}
        className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold ${
          done ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"
        }`}
      >
        {done ? "✓ Done" : "Mark this day done"}
      </button>
      {/* back from the reader's bar this day opens here: what comes next, by the calendar */}
      {after && (after.link === "ahead" || after.next === null) && (
        <p aria-live="polite" className="-mt-2 text-center text-sm text-muted">
          {after.text}.
        </p>
      )}

      <nav className="flex items-center justify-between gap-2 text-sm">
        {prev ? (
          <button type="button" onClick={() => go(prev.w, prev.d)} className="rounded-lg border border-line px-3 py-2 text-ink hover:bg-raised">
            ← Previous day
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" onClick={() => go(next.w, next.d)} className="rounded-lg border border-line px-3 py-2 text-ink hover:bg-raised">
            Next day →
          </button>
        ) : (
          <span />
        )}
      </nav>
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
    if (s.open && paths.some((x) => x.id === s.open)) setOpenPath(s.open);
    if (p && at && back) {
      if (openIt) setOpenDay(at);
      else setFocus(toKey(focusAfter(p, stateOf(s, p.id), back.day)));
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
  const choosePath = (id: string | null) => {
    setOpenPath(id);
    setOpenDay(null);
    setFocus(null);
    update((s) => ({ ...s, open: id ?? undefined }));
    toTop();
  };
  const goDay = (w: number, d: number) => {
    setOpenDay({ w, d });
    setFocus(null);
    toTop();
  };

  const path = openPath ? paths.find((p) => p.id === openPath) : undefined;

  return (
    <main ref={mainRef} className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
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
            onStart={() => setPath(path.id, (st) => ({ ...st, start: new Date().toISOString() }))}
            onReset={() => update((s) => ({ ...s, paths: { ...s.paths, [path.id]: EMPTY } }))}
            onRestart={() => update((s) => restartFromToday(s, path.id, path))}
            now={now}
            onTick={(w, d) => update((s) => withDayDone(s, path.id, w, d, !stateOf(s, path.id).done[dayKey(w, d)]))}
            open={goDay}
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
            onTick={() => update((s) => withDayDone(s, path.id, openDay.w, openDay.d, !stateOf(s, path.id).done[dayKey(openDay.w, openDay.d)]))}
            onNote={(text) => setPath(path.id, (st) => ({ ...st, notes: { ...st.notes, [dayKey(openDay.w, openDay.d)]: text } }))}
            onRead={(id, on) => update((s) => withReadingRead(s, path.id, openDay.w, openDay.d, id, on))}
            go={goDay}
            now={now}
            back={() => {
              setOpenDay(null);
              toTop();
            }}
          />
        )}

        <footer className="space-y-1 pt-4 text-xs text-faint">
          <p>
            Readings open in the reader in the site&rsquo;s own translations. Hebrew Bible passages open in the Tanakh (JPS
            1917), so a few psalm verse numbers differ by one from Christian Bibles.
          </p>
          <p>Your ticks, start dates and answers are saved only in this browser.</p>
        </footer>
      </div>
    </main>
  );
}
