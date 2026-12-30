"use client";
/**
 * Guided reading (was Plans & Goals; same panel id "plans", so old links, the menu and the helper still open it):
 * a segmented control, For you · Plans · Paths · Themes (guided-reading.tsx, lib/guided.ts). The Plans tab is the old
 * panel unchanged: start a reading plan, see today's reading, tick chapters off (the "studied" mark), and set daily
 * or weekly goals or a date to finish a book (Goals stay here).
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { chapterTitle, DEFAULT_VERSIONS, findBook, readHref, type BookRef } from "@/lib/catalog";
import { useMode } from "@/lib/mode";
import {
  dayNote,
  isOwnPlan,
  planDays,
  catchUp,
  pickUpPlan,
  planRows,
  planStanding,
  PLANS,
  STARTER_PLANS,
  recordFinished,
  removeCustomPlan,
  startPlan,
  startedPlanDefs,
  stopPlan,
  useCustomPlans,
  useStartedPlans,
  type PlanDef,
} from "@/lib/plans";
import { useStudy } from "@/lib/study";
import { closePanel, toast } from "@/lib/ui-store";
import { CalendarIcon } from "./icons";
import { GuidedTabs, ForYouTab, PathsTab, ThemesTab } from "./guided-reading";
import { guidedTabs, type GuidedTab } from "@/lib/guided";
import { SITE_SIDE } from "@/lib/site";
import { Goals, Ring } from "./progress-panel";
import { useReaderState } from "./use-reader-state";
import { TipsFold } from "./start-here";
import { useMyScriptures } from "./my-scriptures";
import { startersOrdered } from "@/lib/starter-plans";
import { PanelHeader } from "./panel-header";
import { noteBookPlanDays, planDone, setPlanTick } from "@/lib/book-plan-progress";
import { stopAsks } from "@/lib/book-plans";
import { tNow } from "@/i18n/use-t";
import type { PlanRef } from "@/lib/reading-plans";

// (a day that reads only part of a chapter, M'Cheyne's Psalm 119: "Psalm 119:1–24")
const label = (r: PlanRef) => chapterTitle(findBook(r.work, r.book), r.chapter, r.book) + (r.part ? `:${r.part}` : "");

export function PlansPanel({ onNavigate }: { onNavigate?: () => void }) {
  const [tab, setTab] = useState<GuidedTab>("foryou"); // opens on "For you"; each tab keeps its own look
  const shown = guidedTabs(SITE_SIDE === "library").includes(tab) ? tab : "foryou";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader icon={<CalendarIcon width={18} height={18} />} title="Guided reading" onClose={() => closePanel("plans")} closeLabel="Close Guided reading" />
      <div className="pt-2">
        <GuidedTabs tab={shown} onTab={setTab} />
      </div>
      <div role="tabpanel" aria-label={shown} className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain py-3">
        {shown === "foryou" && <ForYouTab onNavigate={onNavigate} onTab={setTab} />}
        {shown === "plans" && <PlansTab onNavigate={onNavigate} />}
        {shown === "paths" && <PathsTab onNavigate={onNavigate} />}
        {shown === "themes" && <ThemesTab />}
      </div>
    </div>
  );
}

function PlansTab({ onNavigate }: { onNavigate?: () => void }) {
  // the plan just started here: its card shows "Read Day 1 · …" so Start leads straight into reading
  const [fresh, setFresh] = useState<string | null>(null);
  const started = useStartedPlans();
  const mine = useCustomPlans();
  // a plan started on the other site shows here too (its readings open there); only new ones are this site's.
  // The reader's own plans (made with the helper) are listed first; they are started when saved.
  // (book plans, "Read in N days", come after the reader's own: book-plans.ts)
  const active = useMemo(() => startedPlanDefs(started, mine), [started, mine]);
  const others = PLANS.filter((p) => !p.starter && !started[p.id]);
  // "New here? Start here": the starters not started yet, the reader's own tradition first
  const chosen = useMyScriptures();
  const order = startersOrdered(chosen).map((x) => x.id);
  const starters = STARTER_PLANS.filter((p) => !started[p.id]).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return (
    <div className="space-y-6 px-2">
        <div className="px-2">
          <Goals />
        </div>
        <section aria-label="Reading plans" className="space-y-4">
      {active.map((p) => (
        <ActivePlan key={p.id} plan={p} start={started[p.id].start} onNavigate={onNavigate} fresh={fresh === p.id} />
      ))}
      {starters.length > 0 && (
        <div>
          <h3 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-faint">New here? Start here</h3>
          <PlanRows plans={starters} onStart={(p) => { setFresh(p.id); }} />
        </div>
      )}
      <div>
        <h3 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-faint">{active.length ? "More plans" : "Start a reading plan"}</h3>
        <PlanRows plans={others} onStart={(p) => { setFresh(p.id); }} />
        <p className="px-2 pt-2 text-xs text-faint">Progress uses the “studied” tick on each chapter, so ticking a chapter anywhere counts.</p>
      </div>
        </section>
    </div>
  );
}

function PlanRows({ plans, onStart }: { plans: PlanDef[]; onStart: (p: PlanDef) => void }) {
  const start = (p: PlanDef) => {
    startPlan(p.id);
    onStart(p);
    toast(tNow("toast.started", { name: p.name }));
  };
  const button = (p: PlanDef) => (
    <button
      type="button"
      onClick={() => start(p)}
      aria-label={`Start ${p.name}`}
      className="min-h-10 shrink-0 rounded-lg border border-accent px-3 text-sm font-medium text-accent hover:bg-accent-soft"
    >
      Start
    </button>
  );
  return (
    <ul className="divide-y divide-line/70">
      {planRows(plans).map((row) =>
        Array.isArray(row) ? (
          // one title, a choice of order under it (each with its own Start)
          <li key={row[0].group?.id} className="px-2 py-2.5">
            <span className="block font-medium">{row[0].group?.title}</span>
            <ul className="mt-1 space-y-2">
              {row.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 border-l-2 border-line pl-2.5">
                    <span className="block text-sm text-ink">{p.group?.choice}</span>
                    <span className="block text-xs text-muted">{p.blurb}</span>
                  </span>
                  {button(p)}
                </li>
              ))}
            </ul>
          </li>
        ) : (
          <li key={row.id} className="flex items-center gap-3 px-2 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{row.name}</span>
              <span className="block text-xs text-muted">{row.blurb}</span>
            </span>
            {button(row)}
          </li>
        ),
      )}
    </ul>
  );
}

function ActivePlan({ plan, start, onNavigate, fresh }: { plan: PlanDef; start: number; onNavigate?: () => void; fresh?: boolean }) {
  useStudy(); // re-render when chapters are ticked
  const { ref, versions } = useReaderState();
  const days = useMemo(() => planDays(plan), [plan]);
  // (a book plan counts only what was read since it began: book-plan-progress.ts planDone)
  const done = planDone(plan, start);
  // Show the first day not finished yet (catch up at your own pace); "on track" compares with the calendar.
  const { finished, total, next, behind } = planStanding(days, start, done);
  // a book plan's days read count for XP (depth.ts notePlanDay; ticked here or anywhere)
  useEffect(() => {
    if (plan.bookPlan && finished > 0) noteBookPlanDays(plan, start, days);
  }, [plan, start, days, finished]);
  const today = next >= 0 ? days[next] : null;
  // The chapters the last "Mark day N as read" ticked, so it can be undone.
  const [undo, setUndo] = useState<{ day: number; refs: BookRef[]; at: number } | null>(null);
  const markDay = () => {
    if (!today) return;
    const refs = today.filter((r) => !done(r));
    refs.forEach((r) => setPlanTick(plan, start, r, true));
    setUndo({ day: next + 1, refs, at: next + 1 });
  };
  const undoMark = () => {
    undo?.refs.forEach((r) => setPlanTick(plan, start, r, false));
    setUndo(null);
  };
  const href = (r: BookRef) => readHref(r, r.work === ref.work ? versions : DEFAULT_VERSIONS[r.work]);
  const [open, setOpen] = useState(false);
  const [askStop, setAskStop] = useState(false);

  // Simple mode (Dec 1): no "behind", just what's left to read at your own pace
  const { simple } = useMode();
  const later = simple
    ? behind > 0
      ? ` · ${behind} reading${behind === 1 ? "" : "s"} to catch up, whenever suits you`
      : ""
    : behind > 0
      ? ` · ${behind} day${behind === 1 ? "" : "s"} behind, no rush`
      : behind < 0
        ? " · ahead of schedule"
        : " · on track";
  // the first reading of the day not ticked yet (the primary button right after Start)
  const go = today ? (today.find((r) => !done(r)) ?? today[0]) : null;
  const pace = today ? `Day ${next + 1}${later}` : "Finished: well done! 🎉";
  return (
    // one look with the goals: a ring, the name and the pace; open it for the day's chapters (hub 777e6ee4)
    <section className="rounded-xl border border-line">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2 text-left">
        <span className="relative">
          <Ring value={total ? finished / total : 0} />
          {!today && <span className="absolute inset-0 flex items-center justify-center text-sm text-accent">✓</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-ink">{plan.name}</span>
          <span className="block text-xs text-muted">
            {pace} · {finished}/{total} days
          </span>
        </span>
        <span aria-hidden className={`shrink-0 text-faint transition ${open ? "rotate-90" : ""}`}>
          ›
        </span>
      </button>
      {fresh && today && go && (
        <div className="px-3 pb-3">
          <Link
            href={href(go)}
            onClick={() => {
              onNavigate?.();
              closePanel("plans"); // (on a wide screen the panel sits beside the text: closing it leaves the reading clear)
            }}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-accent px-4 text-accent-ink shadow-sm hover:opacity-90"
          >
            <span className="min-w-0 truncate font-semibold">
              Read Day {next + 1} · {label(go)}
            </span>
            <span aria-hidden>→</span>
          </Link>
        </div>
      )}
      {open && (
      <div className="border-t border-line px-3 pb-2 pt-1">
      {today ? (
        <>
          {plan.order && (
            <p className="mt-1.5 text-xs text-faint">
              Order: {plan.order}
              {plan.repeats && ". A chapter that comes up twice is ticked each time, counting from the day you started."}
            </p>
          )}
          {dayNote(plan, next) && <p className="mt-1.5 text-sm text-muted">{dayNote(plan, next)}</p>}
          <ul className="mt-1.5 space-y-1">
            {today.map((r) => {
              const ok = done(r);
              return (
                <li key={`${r.book}/${r.chapter}`} className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={ok ? `Untick ${label(r)}` : `Tick ${label(r)} as read`}
                    onClick={() => setPlanTick(plan, start, r, !ok)}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-sm ${ok ? "border-accent bg-accent text-accent-ink" : "border-line"}`}
                  >
                    {ok ? "✓" : ""}
                  </button>
                  <Link href={href(r)} onClick={onNavigate} className={`min-h-9 flex-1 content-center text-sm font-medium ${ok ? "text-muted line-through" : "text-accent"}`}>
                    {label(r)}
                  </Link>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={markDay} className="mt-2 min-h-9 w-full rounded-lg border border-line text-sm hover:border-faint">
            Mark day {next + 1} as read
          </button>
          {/* missed days: read on from here whenever, or make this day today's (the plan's last day moves later with it) */}
          {behind > 0 && !plan.bookPlan && (
            <p className="mt-2 text-xs text-muted">
              {catchUp(next).before}{" "}
              <button
                type="button"
                onClick={() => {
                  pickUpPlan(plan.id, next);
                  toast(catchUp(next).done);
                }}
                className="min-h-10 font-semibold text-accent underline-offset-2 hover:underline"
              >
                {catchUp(next).button}
              </button>{" "}
              {catchUp(next).after}
            </p>
          )}
        </>
      ) : null}
      {/* Only while it still applies (gone once anything else is ticked or unticked). */}
      {undo && undo.at === (next >= 0 ? next : days.length) && (
        <p role="status" className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-accent-soft px-3 py-1.5 text-sm text-ink">
          <span>Day {undo.day} marked as read.</span>
          <button type="button" onClick={undoMark} className="min-h-8 rounded-md px-2 font-semibold text-accent hover:underline">
            Undo
          </button>
        </p>
      )}
      {plan.starter && <TipsFold planId={plan.id} />}
      {askStop ? (
        // a book plan under way: stopping is asked inline (two taps), since a new plan of the book starts from day 1
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
          <span>Stop this plan? Your ticks stay, but a new plan later starts from day 1.</span>
          <button
            type="button"
            onClick={() => {
              stopPlan(plan.id);
              toast(tNow("toast.stopped", { name: plan.name }));
            }}
            className="min-h-10 font-semibold text-accent hover:underline"
          >
            Yes, stop
          </button>
          <button type="button" onClick={() => setAskStop(false)} className="min-h-10 text-faint hover:text-ink hover:underline">
            Keep it
          </button>
        </p>
      ) : (
      <button
        type="button"
        onClick={() => {
          if (plan.bookPlan && stopAsks(next)) return setAskStop(true);
          // finished: still counts after stopping (not a book plan: those are the reader's to restart at will, so their
          // XP is per day read instead, depth.ts notePlanDay)
          if (!today && !plan.bookPlan) recordFinished(plan.id, start);
          // the reader's own plan has nothing to restart from, so stopping it deletes it (after asking)
          if (isOwnPlan(plan)) {
            if (!window.confirm(`Delete your plan “${plan.name}”? Your ticks on its chapters are kept.`)) return;
            removeCustomPlan(plan.id);
            toast(tNow("toast.deleted", { name: plan.name }));
            return;
          }
          stopPlan(plan.id);
          toast(tNow("toast.stopped", { name: plan.name }));
        }}
        className="mt-1 min-h-10 text-xs text-faint underline-offset-2 hover:text-ink hover:underline"
      >
        {isOwnPlan(plan) ? "Delete this plan" : "Stop this plan"}
      </button>
      )}
      </div>
      )}
    </section>
  );
}
