"use client";
/**
 * Home's top (Simple mode refinement, phase 1, Skylar Dec 1): the Simple | Advanced switch, Simple mode's one-time
 * note, and the Today card: the verse of the day with today's date, a big Continue reading (or Start reading) button,
 * today's step of a started reading plan, and in Simple mode this week's reading as seven dots (Sun-Sat). Everything
 * comes from this device's own data (settings, plans, the "studied" ticks, reading activity); nothing is sent.
 * Gentle by design: missed days are just empty dots, never "streak lost"; no levels or badges in Simple mode. The dots hide with Settings > "Show reading progress".
 * The pure parts (dates, dots, the first pick) are in src/lib/simple-home.ts (checked by scripts/test-simple-mode.mts).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { chapterTitle, DEFAULT_LOCATION, DEFAULT_VERSIONS, findBook, readHref, type BookRef } from "@/lib/catalog";
import { chapterRange } from "@/lib/passage-ref";
import { getSettings, useSettings } from "@/lib/settings";
import { SITE_SIDE } from "@/lib/site";
import { headsUpDone, markHeadsUpDone, setMode, useMode } from "@/lib/mode";
import { dayNote, planDays, startedPlanDefs, useCustomPlans, useStartedPlans, type PlanDef } from "@/lib/plans";
import { useStudy } from "@/lib/study";
import { useActivity } from "@/lib/activity";
import { dotSpoken, firstPick, isReadingDay, weekDots, weekLine, welcomeBack } from "@/lib/simple-home";
import { showStartHere, starterById, tipsDue } from "@/lib/starter-plans";
import { useMyScriptures } from "./my-scriptures";
import { planDone } from "@/lib/book-plan-progress";
import { BeforeYouStart, StartHereLink } from "./start-here";
import { AskHelperButton } from "./ask-helper-button";
import { SET_ME_UP_PROMPT } from "@/lib/helper-showcase";
import { openLibraryList, openPanel } from "@/lib/ui-store";
import { openTour } from "./tour";
import { DailyVerse } from "./daily-verse";
import { CalendarIcon, CloseIcon } from "./icons";
import { useBookLabel, useT } from "@/i18n/use-t";
import { t as tEn, type Translate } from "@/i18n";
import type { CatalogItem } from "@/lib/schema";

const library = SITE_SIDE === "library";
const noSubscribe = () => () => {};
/**
 * False on the server and on a hydration render, true after: what depends on this device's settings (the mode, the
 * last chapter) shows only then, in room kept for it, so a hard load never shows Advanced's or a default's state first.
 */
const useMounted = () => useSyncExternalStore(noSubscribe, () => true, () => false);
const versionsOf = (work: string) => getSettings().versions[work] ?? DEFAULT_VERSIONS[work] ?? [];

/* ---------- Simple | Advanced ---------- */

/**
 * The mode switch at the top of Home (both modes): a radio group, arrow keys move between the two. A quiet tour link
 * sits under it: "Take a 30-second tour" in Simple (Simple never opens the tour by itself: tour.tsx), "Take the tour"
 * in Advanced (since Dec 24, my brother, hub 44c5dfa9: "move take the tour section up top"; it was a row in More).
 */
export function ModeSwitch() {
  const mounted = useMounted();
  const t = useT();
  const { mode: saved } = useMode();
  const mode = mounted ? saved : null;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const modes = ["simple", "advanced"] as const;
  const pick = (i: number) => {
    setMode(modes[i]);
    refs.current[i]?.focus();
  };
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
    <div className="flex items-center gap-2">
      <span id="home-mode-label" className="text-sm text-muted">
        {t("today.mode")}
      </span>
      <div id="home-mode-switch" role="radiogroup" aria-labelledby="home-mode-label" className="flex rounded-xl border border-line bg-raised p-0.5">
        {modes.map((m, i) => {
          const on = mode === m;
          return (
            <button
              key={m}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (mode === null && i === 0) ? 0 : -1}
              onClick={() => setMode(m)}
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                  e.preventDefault();
                  pick(1 - i);
                }
              }}
              className={`min-h-11 min-w-[5.5rem] rounded-[0.6rem] px-3 text-sm ${on ? "bg-panel font-semibold text-ink shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
            >
              {t(m === "simple" ? "today.simple" : "today.advanced")}
            </button>
          );
        })}
      </div>
    </div>
      {/* (its room is kept before the mode is known, so Home's top doesn't grow by a row on load: test round Dec 28,
          layout shift) */}
      <button
        type="button"
        onClick={() => openTour()}
        data-hm-target=""
        aria-hidden={mode === null || undefined}
        tabIndex={mode === null ? -1 : undefined}
        className={`${mode === null ? "invisible" : ""} min-h-11 text-sm text-accent underline-offset-2 hover:underline`}
      >
        {t(mode === "simple" ? "set.tour30" : "set.tour")}
      </button>
    </div>
  );
}

/* ---------- the one-time note ---------- */

let noteListeners: (() => void)[] = [];
const subscribeNote = (fn: () => void) => {
  noteListeners.push(fn);
  return () => {
    noteListeners = noteListeners.filter((f) => f !== fn);
  };
};

/**
 * Simple mode, the first Home visit: a quiet line (no pop-up). It never shows again once its ✕ is pressed, once that
 * Home visit ends, or once the reader switches modes (mode.ts markHeadsUpDone; stored per browser).
 */
export function SimpleHeadsUp({ blocked = false }: { blocked?: boolean }) {
  const { simple } = useMode();
  const t = useT();
  const done = useSyncExternalStore(subscribeNote, headsUpDone, () => true);
  // (blocked: Home's scriptures card is up, or was this visit; one note at a time, my-scriptures.ts homeNote)
  const show = simple && !done && !blocked;
  // Leaving Home after it showed: it has been seen.
  useEffect(() => {
    if (show) return () => markHeadsUpDone();
  }, [show]);
  if (!show) return null;
  const dismiss = () => {
    markHeadsUpDone();
    noteListeners.forEach((f) => f());
    // (the note is gone: focus goes to the mode switch it was about)
    document.querySelector<HTMLElement>('#home-mode-switch [aria-checked="true"]')?.focus();
  };
  return (
    <div role="note" data-one-note className="relative mb-4 rounded-xl border border-line bg-raised py-2.5 pl-3 pr-12 text-sm text-muted">
      {t("today.simpleNote")}
      <button
        type="button"
        onClick={dismiss}
        aria-label={t("today.hideNote")}
        title={t("home.hide")}
        className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-faint hover:bg-panel hover:text-ink"
      >
        <CloseIcon width={14} height={14} />
      </button>
    </div>
  );
}

/* ---------- the Today card ---------- */

/** "Start reading" for a brand-new reader: their Suggestions tradition or their language (simple-home.ts firstPick). */
function useFirstPick(): BookRef & { label: string } {
  const key = useSyncExternalStore(
    noSubscribe,
    () => {
      if (library) return "";
      let trad: string | undefined;
      try {
        const v = JSON.parse(localStorage.getItem("va-suggest:v1") ?? "{}") as Record<string, unknown>; // (home-suggestions.tsx)
        trad = typeof v.trad === "string" ? v.trad : undefined;
      } catch {
        /* private mode */
      }
      return JSON.stringify(firstPick(trad, navigator.language));
    },
    () => "",
  );
  return useMemo(() => {
    const p = key ? (JSON.parse(key) as ReturnType<typeof firstPick>) : null;
    if (!p || !findBook(p.work, p.book)) return { ...DEFAULT_LOCATION, label: chapterTitle(findBook(DEFAULT_LOCATION.work, DEFAULT_LOCATION.book), DEFAULT_LOCATION.chapter) };
    return p;
  }, [key]);
}

/** "John 3", "Matthew 1–3", "Psalm 1, Psalm 2…": a plan day's chapters, short. */
function dayLabel(refs: BookRef[], item: <T extends CatalogItem>(e: T) => T = (e) => e, t: Translate = tEn) {
  const first = refs[0];
  const found = findBook(first.work, first.book);
  const entry = found ? item(found) : undefined;
  const sameBook = refs.every((r) => r.work === first.work && r.book === first.book);
  const run = sameBook && refs.every((r, i) => r.chapter === first.chapter + i);
  if (refs.length === 1 || !sameBook || !run) return refs.length === 1 ? chapterTitle(entry, first.chapter, first.book) : t("today.andMore", { first: chapterTitle(entry, first.chapter, first.book), n: refs.length - 1 });
  return chapterRange(first, first.chapter, refs[refs.length - 1].chapter); // a Library book: both ends by its labels
}

/** Today's reading of the most recently started plan on this site (the first day not finished, as Plans & Goals shows it). */
function PlanStep() {
  const started = useStartedPlans();
  const { ready } = useStudy(); // (re-renders when a chapter is ticked)
  const own = useCustomPlans(); // (the reader's own plans count too)
  const plan = useMemo(() => {
    const mine = startedPlanDefs(started, own, true);
    return mine.sort((a, b) => started[b.id].start - started[a.id].start)[0] as PlanDef | undefined;
  }, [started, own]);
  const days = useMemo(() => (plan ? planDays(plan) : []), [plan]);
  if (!plan || !ready || !days.length) return null;
  const done = planDone(plan, started[plan.id].start); // (a book plan: only what was read since it began)
  const next = days.findIndex((d) => !d.every(done));
  if (next < 0) return null; // (finished: Plans & Goals says so)
  const day = days[next];
  const go = day.find((r) => !done(r)) ?? day[0];
  const note = dayNote(plan, next);
  return <PlanStepCard plan={plan} next={next} total={days.length} day={day} go={go} note={note} />;
}
function PlanStepCard({ plan, next, total, day, go, note }: { plan: PlanDef; next: number; total: number; day: BookRef[]; go: BookRef; note: string | null | undefined }) {
  const t = useT();
  const names = useBookLabel();
  return (
    <>
    <div className="flex items-center gap-3 rounded-xl border border-accent/60 bg-accent-soft px-3 py-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-panel text-accent">
        <CalendarIcon width={16} height={16} />
      </span>
      <Link href={readHref(go, versionsOf(go.work))} className="min-w-0 flex-1 py-1 text-sm hover:underline">
        <span className="block truncate text-xs text-muted">{plan.name}</span>
        <span className="block font-medium text-ink">
          {t("today.day", { n: next + 1, total, what: dayLabel(day, names.item, t) })}
        </span>
        {/* a starter plan's one-line note on the day (quiet) */}
        {note && <span className="mt-0.5 block text-xs text-muted">{note}</span>}
      </Link>
      <button type="button" onClick={() => openPanel("plans")} className="min-h-11 shrink-0 rounded-lg px-2 text-xs text-muted hover:bg-raised hover:text-ink">
        {t("today.plan")}
      </button>
    </div>
    {plan.starter && starterById(plan.id) && tipsDue(plan.id, next, []) && <BeforeYouStart planId={plan.id} dayIndex={next} />}
    </>
  );
}

/** This week's reading, Sunday to Saturday: a filled dot for each day with reading (this device's activity, and synced devices'). */
function WeekDots() {
  const a = useActivity();
  const now = new Date();
  const active = new Set(Object.entries(a.days).filter(([, d]) => isReadingDay(d)).map(([k]) => k));
  const dots = weekDots(active, now);
  const readToday = dots.some((d) => d.when === "today" && d.filled);
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <ol aria-label={t("today.week")} className="flex items-center gap-1.5">
        {dots.map((d) => (
          <li key={d.key} title={d.label} className="flex flex-col items-center gap-0.5">
            <span
              aria-hidden
              className={`block h-3 w-3 rounded-full border ${d.filled ? "border-accent bg-accent" : d.when === "today" ? "border-accent bg-transparent" : "border-line bg-raised"}`}
            />
            <span className={`text-[10px] leading-none ${d.when === "today" ? "font-semibold text-ink" : "text-faint"}`} aria-hidden>
              {d.label[0]}
            </span>
            <span className="sr-only">{dotSpoken(d)}</span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">
        {weekLine(dots)}
        {readToday && <span className="text-ink"> · {t("today.readToday")}</span>}
      </p>
    </div>
  );
}

export function TodayCard({ last }: { last: BookRef | null }) {
  const mounted = useMounted();
  const t = useT();
  const names = useBookLabel();
  const { simple } = useMode();
  const pick = useFirstPick();
  const lastEntry = last ? findBook(last.work, last.book) : undefined;
  const start = last && lastEntry ? last : pick;
  const found = findBook(start.work, start.book);
  const startEntry = found ? names.item(found) : undefined;
  const resume = !!(last && lastEntry);
  const { showProgress } = useSettings();
  const a = useActivity();
  const chosen = useMyScriptures();
  const started = useStartedPlans();
  const own = useCustomPlans();
  const now = new Date();
  const active = new Set(Object.entries(a.days).filter(([, d]) => isReadingDay(d)).map(([k]) => k));
  // "Welcome back. Pick up here." for a reader who has been away a day or more (never says what was missed)
  const back = mounted && resume && welcomeBack(active, now);
  const startHere = mounted && showStartHere({ hasLast: resume, anyPlanStarted: Object.keys(started).length > 0 || own.length > 0, library });
  return (
    <section id="home-today" tabIndex={-1} aria-label={t("today.label")} className="space-y-3 outline-none rounded-2xl border border-line bg-panel p-3 shadow-sm sm:p-4">
      {/* an active plan's Day card comes first: it is what the reader chose to do today */}
      <PlanStep />
      {!library && <DailyVerse bare versionsFor={versionsOf} />}
      {/* (until mounted: the button's room, without a chapter that may not be this reader's) */}
      <Link
        href={readHref(start, versionsOf(start.work))}
        aria-hidden={!mounted || undefined}
        tabIndex={mounted ? undefined : -1}
        className={`${mounted ? "" : "invisible"} flex w-full items-center justify-between gap-3 rounded-xl bg-accent px-4 text-left text-accent-ink shadow-sm hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${simple ? "min-h-16 py-3" : "min-h-12 py-2"}`}
      >
        <span className="min-w-0">
          <span className={`block font-semibold ${simple ? "text-lg" : "text-base"}`}>{resume ? t("today.continue") : t("today.start", { what: pick.label })}</span>
          <span className="block truncate text-sm opacity-90">{resume ? (back ? t("today.welcomeBack", { place: chapterTitle(startEntry, start.chapter, start.book) }) : chapterTitle(startEntry, start.chapter, start.book)) : t("today.goodPlace")}</span>
        </span>
        <span aria-hidden className="shrink-0 text-xl">
          →
        </span>
      </Link>
      {mounted && !resume && (
        <button type="button" onClick={openLibraryList} className="-mt-1 min-h-11 px-1 text-sm text-muted underline-offset-2 hover:text-ink hover:underline">
          {t("today.pickAnother")}
        </button>
      )}
      {startHere && <StartHereLink trads={chosen} className="-mt-1" />}
      {/* a brand-new reader: the helper can set the app up for them, asking a few questions first (nothing without a helper, or in Private mode) */}
      {startHere && (
        <AskHelperButton prefill={SET_ME_UP_PROMPT} send className="-mt-1 block min-h-11 text-left text-sm font-medium text-accent-text underline-offset-2 hover:underline">
          {t("set.setMeUp")}
        </AskHelperButton>
      )}
      {simple && showProgress && <WeekDots />}
    </section>
  );
}
