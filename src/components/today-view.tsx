"use client";
/**
 * Today (private lab, my brother's ticket fc612d6f, Dec 7): everything due today in one place. Study paths (the next
 * lesson, at your own pace: nothing due, hub bcb361d0, Dec 13), reading plans (today's reading), and on a founder's device the learning paths' tasks for today, each with a
 * tick; then the lists that aren't daily: Study later and the article you were reading. "All done for today ✓" once
 * every daily thing is ticked. Each tool's own idea of today is used as it is (lib/today.ts says where each comes from).
 * Loaded only after the Founder gate (founder-gate.tsx), like the rest of the private lab; the learning paths' code
 * loads only here, after that.
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import articleIndex from "../../public/articles/index.json";
import { DEFAULT_VERSIONS, readHref, type BookRef } from "@/lib/catalog";
import { planDays, startedPlanDefs, useCustomPlans, useStartedPlans } from "@/lib/plans";
import { getItem, toggle, useStudy } from "@/lib/study";
import { loadPaths, markDayDone, migrateStoredReadMarks, PATHS_EVENT, type Saved } from "@/lib/study-path-progress";
import { dayReadingIds, STUDY_PATHS } from "@/lib/study-paths";
import { LAB_EVENT, readEarned, setLabEntries } from "@/lib/lab-badges";
import { useArticleSpots } from "@/lib/landing-data";
import { depthHref } from "@/lib/articles-browse";
import { ymd } from "@/lib/local-day";
import { laterLabel, laterList, plansToday, refsLabel, studyPathsToday, todayStatus, todayTitle } from "@/lib/today";
import type { LearningPath, TodayTask } from "@/lib/learning-paths";
import { LabTopBar } from "./lab-top-bar";
import { useNow } from "./use-now";
import { planDone, setPlanTick } from "@/lib/book-plan-progress";

const card = "rounded-2xl border border-line bg-panel p-4 sm:p-5";
type LearningLib = typeof import("@/lib/learning-paths");

/** The study paths' record on this device, following ticks made here, in the reader's bar or in another tab. */
function useSavedPaths(): Saved | null {
  const [s, setS] = useState<Saved | null>(null);
  useEffect(() => {
    const load = () => setS(loadPaths());
    migrateStoredReadMarks(dayReadingIds); // (read marks kept by position on Dec 7, moved to reading ids once)
    load();
    window.addEventListener(PATHS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(PATHS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return s;
}

/** The lab's store (learning paths' ticks live there as "lp:" entries), following changes and sync. */
function useLabStore(): Record<string, string> | null {
  const [s, setS] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const load = () => setS(readEarned());
    load();
    window.addEventListener(LAB_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(LAB_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return s;
}

function Section({ id, title, count, children }: { id: string; title: string; count: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`${card} space-y-3`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className="font-serif text-xl font-semibold text-ink">
          {title}
        </h2>
        <span className="shrink-0 text-sm text-muted">{count}</span>
      </div>
      {children}
    </section>
  );
}

/** A round tick for one thing due today. */
function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-base ${on ? "border-accent bg-accent text-accent-ink" : "border-line text-faint hover:bg-raised"}`}
    >
      ✓
    </button>
  );
}

const doneCount = (xs: { done: boolean }[]) => xs.filter((x) => x.done).length;

export function TodayView() {
  const now = useNow();
  const today = ymd(new Date(now));
  const saved = useSavedPaths();
  const store = useLabStore();
  const study = useStudy();
  const started = useStartedPlans();
  const mine = useCustomPlans();
  const spots = useArticleSpots();

  // the learning paths' rules: loaded here, after the gate (this page is only reachable through it)
  const [lp, setLp] = useState<LearningLib | null>(null);
  useEffect(() => {
    let live = true;
    void import("@/lib/learning-paths").then((m) => live && setLp(m));
    return () => {
      live = false;
    };
  }, []);

  /* study paths */
  const paths = useMemo(() => (saved ? studyPathsToday(saved, STUDY_PATHS) : []), [saved]);

  /* reading plans (Plans & Goals' own list: the reader's own plans first) */
  const planList = useMemo(() => {
    const defs = startedPlanDefs(started, mine);
    return defs.map((plan) => ({ plan, start: started[plan.id].start, days: planDays(plan), isDone: planDone(plan, started[plan.id].start) }));
  }, [mine, started]);
  const studied = (r: BookRef) => !!getItem("studied", r);
  // (study.items changes when a chapter is ticked anywhere)
  const plans = useMemo(() => (study.ready ? plansToday(planList, studied, now) : []), [planList, study, now]);
  // "Mark day N as read" ticks the day's chapters not ticked yet; Undo takes back just those (as Plans & Goals does)
  // (a book plan ticks for itself: book-plan-progress.ts setPlanTick; other plans the plain "studied" tick)
  const [undo, setUndo] = useState<{ plan: string; day: number; refs: BookRef[] } | null>(null);
  const markPlanDay = (plan: string, day: number, refs: BookRef[]) => {
    const p = planList.find((x) => x.plan.id === plan);
    const isDone = p?.isDone ?? studied;
    const ticked = refs.filter((r) => !isDone(r));
    ticked.forEach((r) => (p ? setPlanTick(p.plan, p.start, r, true) : toggle("studied", r)));
    setUndo({ plan, day, refs: ticked });
  };
  const undoPlanDay = () => {
    const p = planList.find((x) => x.plan.id === undo?.plan);
    undo?.refs.forEach((r) => (p ? setPlanTick(p.plan, p.start, r, false) : getItem("studied", r) && toggle("studied", r)));
    setUndo(null);
  };

  /* learning paths (founders; this page is behind the gate) */
  const learning = useMemo(() => {
    if (!lp || !store) return null;
    const all: LearningPath[] = lp.PATHS.concat(lp.ownPaths(store));
    const on = all.filter((p) => !!lp.enrolmentOf(store, p.id));
    if (!on.length) return null;
    // the learning page's own rules: how many a day (todayCount), what to pick (todayPicks), what was ticked (ticksOn)
    const n = lp.todayCount(store);
    const picks: TodayTask[] = lp.todayPicks(store, on, today, n);
    const tickedToday = lp.ticksOn(store, today);
    return { n, tickedToday, done: tickedToday >= n || picks.length === 0, picks: picks.slice(0, Math.max(0, n - tickedToday)) };
  }, [lp, store, today]);

  /* lists */
  const later = useMemo(() => laterList(study.items.values()), [study]);
  const article = spots.last ? (articleIndex as { slug: string; title: string }[]).find((a) => a.slug === spots.last!.slug) : undefined;

  // (study paths aren't daily now: no lesson is due, so they never hold up "All done for today")
  const daily = [...plans.map((p) => ({ done: p.done })), ...(learning ? [{ done: learning.done }] : [])];
  // every source read (this device's records, the study items, the learning paths' code): until then, no verdict
  const status = todayStatus(!!saved && !!store && study.ready && !!lp, daily);
  const left = status.left;

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">{todayTitle(now)}</h1>
          <p aria-live="polite" className="text-muted">
            {status.kind === "loading" ? (
              "Gathering today…"
            ) : status.kind === "all-done" ? (
              <span className="font-semibold text-ink">
                <span aria-hidden className="mr-1 text-accent">
                  ✓
                </span>
                All done for today
              </span>
            ) : status.kind === "left" ? (
              `${left} ${left === 1 ? "thing" : "things"} for today. A little at a time.`
            ) : (
              paths.length > 0
                ? "Nothing due today. Your study paths go at your own pace, below."
                : "Nothing daily is going yet. Start a reading plan, and today's part shows here. Study paths go at your own pace."
            )}
          </p>
        </header>

        {paths.length > 0 && (
          <Section id="today-paths" title="Study paths" count="at your own pace">
            <ul className="space-y-2">
              {paths.map((p) => {
                const path = STUDY_PATHS.find((x) => x.id === p.id)!;
                return (
                  <li key={p.id} className="flex items-start gap-3">
                    <Tick on={false} onClick={() => markDayDone(p.id, path, p.lesson, true)} label={`Mark lesson ${p.lesson} done`} />
                    <Link href={p.href} className="min-w-0 flex-1 rounded-lg py-1 hover:underline">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{p.name}</span>
                      <span className="block text-ink">
                        Next: Lesson {p.lesson} · {p.title}
                      </span>
                      <span className="block text-xs text-muted">
                        {p.done} of {p.total} lessons done
                        {p.readings && p.readings.total > 0 && ` · ${p.readings.read} of ${p.readings.total} ${p.readings.total === 1 ? "reading" : "readings"}`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        {plans.length > 0 && (
          <Section id="today-plans" title="Reading plans" count={`${doneCount(plans)} of ${plans.length} done`}>
            <ul className="space-y-2">
              {plans.map((p) => (
                <li key={p.id} className="flex items-start gap-3">
                  {p.done ? (
                    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent bg-accent text-base text-accent-ink">
                      ✓
                    </span>
                  ) : (
                    <Tick on={false} onClick={() => markPlanDay(p.id, p.day, p.refs)} label={`Mark day ${p.day} as read`} />
                  )}
                  {p.done && p.nextLine ? (
                    <span className="min-w-0 flex-1 py-1">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{p.name}</span>
                      <span className="block text-muted">Read for today. {p.nextLine}.</span>
                    </span>
                  ) : (
                    <Link href={readHref(p.go, DEFAULT_VERSIONS[p.go.work])} className="min-w-0 flex-1 rounded-lg py-1 hover:underline">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{p.name}</span>
                      {p.done && <span className="block text-muted">Read for today.</span>}
                      <span className={`block ${p.done ? "text-sm text-muted" : "text-ink"}`}>
                        Day {p.day} of {p.total}: {refsLabel(p.refs)}
                      </span>
                      {p.behind > 0 && (
                        <span className="block text-xs text-muted">
                          {p.behind} {p.behind === 1 ? "day" : "days"} to catch up, no rush
                        </span>
                      )}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            {undo && (
              <p role="status" className="flex items-center justify-between gap-2 rounded-lg bg-accent-soft px-3 py-1.5 text-sm text-ink">
                <span>Day {undo.day} marked as read.</span>
                <button type="button" onClick={undoPlanDay} className="min-h-9 rounded-md px-2 font-semibold text-accent hover:underline">
                  Undo
                </button>
              </p>
            )}
          </Section>
        )}

        {learning && (
          <Section id="today-learning" title="Learning paths" count={`${Math.min(learning.tickedToday, learning.n)} of ${learning.n} ticked`}>
            {learning.done ? (
              <p className="text-ink">
                <span aria-hidden className="mr-1 text-accent">
                  ✓
                </span>
                {learning.tickedToday ? "Today's tasks are ticked." : "Everything in this week's focus is ticked."}
              </p>
            ) : (
              <ul className="space-y-2">
                {learning.picks.map((x) => (
                  <li key={`${x.pid}-${x.s}-${x.w}-${x.t}`} className="flex items-start gap-3">
                    <Tick on={false} onClick={() => lp && setLabEntries({ [lp.KEYS.tick(x.pid, x.s, x.w, x.t)]: today })} label={`Tick: ${x.text}`} />
                    <span className="min-w-0 flex-1 py-1">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{x.path}</span>
                      <span className="block text-ink">{x.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {(later.total > 0 || article) && (
          <section aria-label="When you have a moment" className="space-y-3">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-faint">When you have a moment</h2>
            {article && spots.last && (
              <Link href={depthHref(article.slug, spots.last.depth)} className={`${card} block hover:bg-raised`}>
                <span className="block text-xs font-semibold uppercase tracking-wide text-accent">Continue reading</span>
                <span className="block font-serif text-lg font-semibold text-ink">{article.title}</span>
                <span className="block text-xs text-muted">{Math.round(spots.last.frac * 100)}% through</span>
              </Link>
            )}
            {later.total > 0 && (
              <Section id="today-later" title="Study later" count={`${later.total}`}>
                <ul className="space-y-1">
                  {later.list.map((it) => (
                    <li key={it.id}>
                      <Link href={readHref(it, DEFAULT_VERSIONS[it.work], it.verse)} className="flex min-h-10 items-center rounded-lg px-2 text-accent hover:bg-raised">
                        {laterLabel(it)}
                      </Link>
                    </li>
                  ))}
                </ul>
                {later.total > later.list.length && <p className="text-xs text-muted">And {later.total - later.list.length} more in My Study.</p>}
              </Section>
            )}
          </section>
        )}

        <p className="text-xs text-faint">Everything here is read from this device. Ticks made here are the same ticks as on each tool&rsquo;s own page.</p>
      </div>
    </main>
  );
}
