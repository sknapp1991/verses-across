"use client";
/**
 * Guided reading (Dec 15, "big idea C"): the tabs of the Plans & Goals panel (plans-panel.tsx, panel id "plans" kept so
 * every old link and the helper still open it). "For you" is a short calm list of cards: where you are in a plan (or
 * where to start), one study path, one theme, one suggestion from what you read, and "make your own plan". Paths and
 * Themes list what the Study paths and Themes pages hold and open them. Picking rules: lib/guided.ts.
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { chapterTitle, DEFAULT_VERSIONS, findBook, readHref, type BookRef } from "@/lib/catalog";
import { GUIDED_LABEL, guidedTabs, ownPlanPrompt, pathFits, pickFitting, suggestPlan, type GuidedTab } from "@/lib/guided";
import { lastRead } from "@/lib/last-read";
import { ALL_PLANS, customPlanDef, PLANS, planDays, planStanding, STARTER_PLANS, startPlan, useCustomPlans, useStartedPlans, type PlanDef } from "@/lib/plans";
import { SITE_SIDE } from "@/lib/site";
import { getItem, useStudy } from "@/lib/study";
import { HARD_DAYS, STUDY_PATHS, type StudyPath } from "@/lib/study-paths";
import { dayCount, loadPaths, pathPageHref, PATHS_EVENT, progressOf, stateOf } from "@/lib/study-path-progress";
import { startersFor } from "@/lib/starter-plans";
import { toast } from "@/lib/ui-store";
import themeIndex from "../../public/themes/index.json";
import type { ThemeSummary } from "@/lib/themes";
import { AskHelperButton } from "./ask-helper-button";
import { BUILD_PLAN_PROMPT } from "@/lib/helper-showcase";
import { Ring } from "./progress-panel";
import { religionsOfWork, useMyScriptures } from "./my-scriptures";
import { ThemesList } from "./themes-list";
import { useReaderState } from "./use-reader-state";

const library = SITE_SIDE === "library";
const THEMES = (themeIndex as ThemeSummary[]).filter((t) => (t.side ?? "scriptures") === SITE_SIDE);
const label = (r: BookRef) => chapterTitle(findBook(r.work, r.book), r.chapter, r.book);
const bookName = (work: string, book: string) => findBook(work, book)?.name.split(" · ")[0] ?? book;

/** The segmented control at the top of the panel (a tab list: arrow keys are not needed for four short buttons). */
export function GuidedTabs({ tab, onTab }: { tab: GuidedTab; onTab: (t: GuidedTab) => void }) {
  return (
    <div role="tablist" aria-label="Guided reading" className="mx-2 flex rounded-xl border border-line bg-raised p-1 text-sm">
      {guidedTabs(library).map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={tab === t}
          onClick={() => onTab(t)}
          className={`min-h-10 flex-1 rounded-lg px-1 ${tab === t ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:text-ink"}`}
        >
          {GUIDED_LABEL[t]}
        </button>
      ))}
    </div>
  );
}

const cardCls = "block w-full rounded-xl border border-line px-3 py-3 text-left hover:border-accent";
function Card({ kind, children }: { kind: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-faint">{kind}</h3>
      {children}
    </section>
  );
}

/** "Continue: <plan> · Day N · x of y read": the most recently started plan not finished, with a one-tap Read button. */
function ContinueCard({ plan, start, onNavigate }: { plan: PlanDef; start: number; onNavigate?: () => void }) {
  useStudy(); // re-render when chapters are ticked
  const { ref, versions } = useReaderState();
  const days = useMemo(() => planDays(plan), [plan]);
  const done = (r: BookRef) => !!getItem("studied", r);
  const { finished, total, next } = planStanding(days, start, done);
  const today = next >= 0 ? days[next] : null;
  if (!today) return null;
  const go = today.find((r) => !done(r)) ?? today[0];
  return (
    <div className="space-y-2 rounded-xl border border-line px-3 py-3">
      <span className="flex items-center gap-3">
        <Ring value={total ? finished / total : 0} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-ink">Continue: {plan.name}</span>
          <span className="block text-xs text-muted">
            Day {next + 1} · {finished} of {total} read
          </span>
        </span>
      </span>
      <Link
        href={readHref(go, go.work === ref.work ? versions : DEFAULT_VERSIONS[go.work])}
        onClick={onNavigate}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-accent px-4 text-accent-ink shadow-sm hover:opacity-90"
      >
        <span className="min-w-0 truncate font-semibold">
          Read Day {next + 1} · {label(go)}
        </span>
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}

/** Study path progress on this device, read after hydration (the Study paths page and bar change it; PATHS_EVENT says so). */
function usePathSaved() {
  const [saved, setSaved] = useState(() => ({ paths: {} } as ReturnType<typeof loadPaths>));
  useEffect(() => {
    const read = () => setSaved(loadPaths());
    read();
    window.addEventListener(PATHS_EVENT, read);
    return () => window.removeEventListener(PATHS_EVENT, read);
  }, []);
  return saved;
}

export function ForYouTab({ onNavigate, onTab }: { onNavigate?: () => void; onTab: (t: GuidedTab) => void }) {
  const chosen = useMyScriptures();
  const started = useStartedPlans();
  const mine = useCustomPlans();
  const saved = usePathSaved();
  const [last, setLast] = useState<BookRef | null>(null);
  const [day] = useState(() => Math.floor(Date.now() / 86_400_000)); // (once per opening)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the last book read lives in this browser's settings
    setLast(lastRead());
  }, []);

  // (1) the plan in progress, else the starter for the reader's chosen scripture
  const own = useMemo(() => mine.map(customPlanDef), [mine]);
  const active = [...own, ...ALL_PLANS].filter((p) => started[p.id]).sort((a, b) => started[b.id].start - started[a.id].start);
  const unfinished = active.find((p) => {
    const days = planDays(p);
    return planStanding(days, started[p.id].start, (r) => !!getItem("studied", r)).next >= 0;
  });
  const starter = STARTER_PLANS.length ? startersFor(chosen).map((s) => STARTER_PLANS.find((p) => p.id === s.id)).find((p) => p && !started[p.id]) : undefined;

  // (2) one study path: one under way, else the first that stays inside the chosen scriptures
  const path = library
    ? null
    : pickFitting(
        STUDY_PATHS,
        (p) => pathFits(p, chosen, religionsOfWork),
        (p) => {
          const pr = progressOf(p, stateOf(saved, p.id));
          return pr.started && !pr.finished;
        },
      );
  // (3) one theme, a new one each day (a theme page reads across every tradition, so it needs no fitting)
  const theme = THEMES.length ? THEMES[day % THEMES.length] : null;
  // (4) one suggestion from what they read
  const sug = suggestPlan({
    last,
    order: PLANS.filter((p) => !p.starter).map((p) => p.id),
    started: Object.keys(started),
    chosen,
    religionsOf: religionsOfWork,
  });
  const sugPlan = sug ? PLANS.find((p) => p.id === sug.id) : null;

  return (
    <div className="space-y-5 px-2">
      <Card kind={unfinished ? "Where you are" : "New here? Start here"}>
        {unfinished ? (
          <ContinueCard plan={unfinished} start={started[unfinished.id].start} onNavigate={onNavigate} />
        ) : starter ? (
          <div className="space-y-2 rounded-xl border border-line px-3 py-3">
            <span className="block text-sm font-medium text-ink">{starter.name}</span>
            <span className="block text-xs text-muted">{starter.blurb}</span>
            <button
              type="button"
              onClick={() => {
                startPlan(starter.id);
                toast(`Started: ${starter.name}. Day 1 is ready.`);
              }}
              className="min-h-10 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink hover:opacity-90"
            >
              Start
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => onTab("plans")} className={cardCls}>
            <span className="block text-sm font-medium text-ink">Pick a reading plan</span>
            <span className="block text-xs text-muted">Read a little each day, at your own pace.</span>
          </button>
        )}
      </Card>

      {path && (
        <Card kind="A study path">
          <PathCard path={path.item} saved={saved} onNavigate={onNavigate} />
          {path.outside && <p className="px-1 text-xs text-faint">This path reads across traditions, beyond the scriptures you chose.</p>}
        </Card>
      )}

      {theme && (
        <Card kind="A theme">
          <Link href={`/themes/${theme.id}`} onClick={onNavigate} className={cardCls}>
            <span className="block font-serif text-base font-semibold text-ink">{theme.name}</span>
            <span className="block text-xs text-muted">{theme.text}</span>
          </Link>
        </Card>
      )}

      {sug && sugPlan && (
        <Card kind="Suggested">
          <button
            type="button"
            onClick={() => {
              startPlan(sugPlan.id);
              toast(`Started: ${sugPlan.name}. Day 1 is ready.`);
            }}
            className={cardCls}
          >
            <span className="block text-sm font-medium text-ink">
              {sug.because && last ? `Because you read ${bookName(last.work, last.book)}: ` : ""}
              {sugPlan.name}
            </span>
            <span className="block text-xs text-muted">{sugPlan.blurb} Tap to start.</span>
          </button>
        </Card>
      )}

      {/* (the helper opens; nothing shows without a helper, as everywhere else). Verses Across: the plan interview, with a preview
          before anything is saved (helper-cards.tsx); Library Across keeps the plain question in the box */}
      {library ? (
        <AskHelperButton prefill={ownPlanPrompt(library)} before={onNavigate} className={`${cardCls} border-dashed`}>
          <span className="block text-sm font-medium text-ink">Make your own plan</span>
          <span className="block text-xs text-muted">Ask the helper: “{ownPlanPrompt(library)}”.</span>
        </AskHelperButton>
      ) : (
        <AskHelperButton prefill={BUILD_PLAN_PROMPT} send before={onNavigate} className={`${cardCls} border-dashed`}>
          <span className="block text-sm font-medium text-ink">Build my plan</span>
          <span className="block text-xs text-muted">The helper asks a few quick questions, then shows you a plan to save or change.</span>
        </AskHelperButton>
      )}
    </div>
  );
}

function PathCard({ path, saved, onNavigate }: { path: StudyPath; saved: ReturnType<typeof loadPaths>; onNavigate?: () => void }) {
  const pr = progressOf(path, stateOf(saved, path.id));
  return (
    <Link href={pathPageHref(path.id, pr.current ?? 1)} onClick={onNavigate} className={cardCls}>
      <span className="block font-serif text-base font-semibold text-ink">{path.title}</span>
      <span className="block text-xs text-muted">{path.blurb}</span>
      <span className="block pt-1 text-xs font-medium text-accent">
        {pr.finished ? "Finished: well done" : pr.started ? `Lesson ${pr.current} of ${pr.total} next →` : `${dayCount(path)} lessons, at your own pace →`}
      </span>
    </Link>
  );
}

/** The Paths tab: every study path with where you are in it; each opens the Study paths page at its next lesson. */
export function PathsTab({ onNavigate }: { onNavigate?: () => void }) {
  const saved = usePathSaved();
  return (
    <div className="space-y-3 px-2">
      <p className="px-1 text-sm text-muted">Courses of short lessons that read across the scriptures, at your own pace.</p>
      <ul className="space-y-2">
        {STUDY_PATHS.map((p) => (
          <li key={p.id}>
            <PathCard path={p} saved={saved} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
      <Link href="/study-paths" onClick={onNavigate} className="inline-block px-1 text-sm font-medium text-accent hover:underline">
        Open the map of all study paths →
      </Link>
      {/* Hard days (/hard-days): not a course, so no lessons or progress here; a quiet card of its own */}
      <Link href="/hard-days" onClick={onNavigate} className={cardCls}>
        <span className="block font-serif text-base font-semibold text-ink">{HARD_DAYS.title}</span>
        <span className="block text-xs text-muted">Passages for grief, fear, loneliness, anger, guilt and exhaustion, across the traditions.</span>
      </Link>
    </div>
  );
}

/** The Themes tab: the same list as the Themes page (themes-list.tsx). */
export function ThemesTab() {
  return (
    <div className="px-2">
      <ThemesList themes={THEMES} />
    </div>
  );
}
