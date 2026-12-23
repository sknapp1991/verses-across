"use client";
/**
 * "Read this book in N days" (Dec 23): a button any page can mount for one book (a book's landing page, the library).
 * Closed, it is one button. Open, it shows a few paces (Simple mode: three) right there, no popup, with what each
 * means ("about 2 chapters a day, last day Tue, Jan 6") and Start. A plan counts only what's read since it began, so a
 * finished book can be read again ("Read it again"). Mid-plan, a new pace keeps the days read; starting over from today
 * is asked inline (two taps). Once a plan for the book is under way it shows the
 * day to read next with a Read button, "catch up whenever suits you" if days are waiting (never a streak, never "behind"
 * in Simple mode), and a finish note at the end. Days are split by the size of each chapter's text when it loads
 * (book-plans.ts splitByWeight), else evenly. One-chapter works show nothing.
 *
 * No toast here: some pages that mount it have none (share-page-button.tsx), so everything it says is inline.
 */
import Link from "next/link";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { canPlan, chapterSize, chaptersIn, chooserFor, paceOptions, spanLabel, splitFor, stopAsks, type PaceOption, type StartMode } from "@/lib/book-plans";
import { noteBookPlanDays, planDone, skipReadToday, useBookPlan } from "@/lib/book-plan-progress";
import { defaultVersionIds, findBook, readHref, type BookRef } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import { addDays, shortDay } from "@/lib/local-day";
import { useMode } from "@/lib/mode";
import { planStanding, startBookPlan, stopPlan } from "@/lib/plans";
import { useStudy } from "@/lib/study";
import { CalendarIcon } from "./icons";
import { useNow } from "./use-now";

const noSubscribe = () => () => {};

/** Each chapter's size from the book's text (one request, shared with the reader's cache), or null if it can't load in time. */
async function chapterWeights(work: string, book: string, version: string, n: number): Promise<number[] | null> {
  try {
    const file = await Promise.race([fetchBook(work, version, book), new Promise<null>((res) => setTimeout(() => res(null), 3000))]);
    if (!file) return null;
    const w: number[] = [];
    for (let c = 1; c <= n; c++) w.push(chapterSize(file.chapters[String(c)]));
    return w.some((x) => x > 0) ? w : null;
  } catch {
    return null;
  }
}

export function ReadInDaysButton({ work, book, versions, className = "" }: { work: string; book: string; versions?: string[]; className?: string }) {
  const entry = findBook(work, book);
  const n = chaptersIn(work, book);
  const { simple } = useMode();
  const { items, ready } = useStudy(); // (re-renders when chapters are ticked)
  // the saved plan and ticks are this device's: until they're read, a quiet placeholder the button's size (no flash)
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  // a two-tap question shown inline: start over from today, or stop the plan
  const [confirm, setConfirm] = useState<"over" | "stop" | null>(null);
  const plan = useBookPlan(work, book);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const options = paceOptions(n, simple);
  // the pace the button offers first: the middle of the day counts (Genesis: 30 days; Psalms: 60)
  const dayOpts = options.filter((o) => o.pace.kind === "days");
  const first = Math.max(0, options.indexOf(dayOpts[Math.floor(dayOpts.length / 2)]));
  const [chosen, setChosen] = useState<number | null>(null);
  const legend = useId();
  const now = useNow();
  // a book plan's days read count for XP (depth.ts notePlanDay: once each, a few a day)
  useEffect(() => {
    if (plan) noteBookPlanDays(plan.def, plan.start, plan.days);
  }, [plan, items]);
  if (!entry || !canPlan(work, book) || !options.length) return null;

  const vers = versions?.length ? versions : defaultVersionIds(work);
  const href = (r: BookRef) => readHref(r, vers);
  const at = Math.min(chosen ?? first, options.length - 1);
  const pick: PaceOption = options[at];
  // where the plan stands (a book plan counts only what's read since it began: planDone)
  const st = plan ? planStanding(plan.days, plan.start, planDone(plan.def, plan.start), now) : null;
  // what Start does here (book-plans.ts chooserFor): a first plan, read it again, a new pace mid-plan…
  const how = chooserFor(st ? st.next : null);
  // a new pace mid-plan keeps the start day, so the last day is counted from it
  const lastDay = addDays(how.mode === "pace" && plan ? plan.start : now, pick.days - 1);

  const start = async (mode: StartMode) => {
    setBusy(true);
    const weights = pick.pace.kind === "days" && vers[0] ? await chapterWeights(work, book, vers[0], n) : null;
    const entry = startBookPlan(work, book, splitFor(pick.pace, n, weights), mode);
    skipReadToday(work, book, entry); // (read earlier today, before this plan began: not ticked for it)
    setBusy(false);
    setOpen(false);
    setConfirm(null);
  };
  const link = "min-h-10 text-faint underline-offset-2 hover:text-ink hover:underline";

  const chooser = (
    <fieldset className="space-y-2" aria-labelledby={legend}>
      <legend id={legend} className="text-sm font-medium text-ink">
        Read {entry.name} in…
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={i === at}
            onClick={() => setChosen(i)}
            className={`min-h-10 rounded-lg border px-3 text-sm ${i === at ? "border-accent bg-accent-soft font-medium text-ink" : "border-line text-muted hover:border-faint"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">
        {n / pick.days <= 1 ? "A chapter a day" : `About ${Math.round((n / pick.days) * 10) / 10} chapters a day`} · {pick.days} days, the last one{" "}
        {shortDay(lastDay)}. Miss a day and nothing is lost: pick up where you left off.
      </p>
      {how.mode === "pace" && <p className="text-xs text-muted">Your days read so far stay read; the rest follow the new pace.</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void start(how.mode)}
          className="min-h-10 flex-1 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink shadow-sm hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "Making your plan…" : how.label}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setConfirm(null);
          }}
          className="min-h-10 rounded-lg border border-line px-3 text-sm text-muted hover:border-faint"
        >
          Not now
        </button>
      </div>
      {/* mid-plan only: start over from today, asked inline (two taps, no popup) */}
      {how.startOver &&
        (confirm === "over" ? (
          <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
            <span>Start over from today? Days read in this plan won’t count toward the new one.</span>
            <button type="button" disabled={busy} onClick={() => void start("again")} className="min-h-10 font-semibold text-accent hover:underline">
              Yes, start over
            </button>
            <button type="button" onClick={() => setConfirm(null)} className={link}>
              Keep my plan
            </button>
          </p>
        ) : (
          <button type="button" onClick={() => setConfirm("over")} className={`${link} text-xs`}>
            Start over from today instead
          </button>
        ))}
    </fieldset>
  );

  // until this device's plan is read: a quiet placeholder, the button's size; the card's size once a plan is known
  if (!mounted) return <span aria-hidden className={`inline-block min-h-11 min-w-[9.5rem] rounded-lg border border-line bg-raised opacity-50 ${className}`} />;
  if (plan && !ready) return <span aria-hidden className={`block min-h-[8.5rem] w-full rounded-xl border border-line bg-panel opacity-50 ${className}`} />;

  // no plan for this book yet: one button, the paces open under it
  if (!plan || !st) {
    return (
      // (open, it takes a line of its own: in a row of buttons it wraps under them)
      <div className={`space-y-2 ${open ? "w-full" : ""} ${className}`}>
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={false}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-raised px-4 font-medium text-ink hover:border-faint"
          >
            <CalendarIcon width={18} height={18} aria-hidden />
            Read in {options[first].days} days
          </button>
        ) : (
          <div className="rounded-xl border border-line bg-panel p-3">{chooser}</div>
        )}
      </div>
    );
  }

  const { def, start: began, days } = plan;
  const isDone = planDone(def, began);
  const today = st.next >= 0 ? days[st.next] : null;
  const go = today ? (today.find((r) => !isDone(r)) ?? today[0]) : null;
  const catchUp = st.behind > 0 ? (simple ? `${st.behind} reading${st.behind === 1 ? "" : "s"} to catch up, whenever suits you` : `${st.behind} day${st.behind === 1 ? "" : "s"} to catch up, no rush`) : null;

  return (
    <section aria-label={`Your plan: ${def.name}`} className={`w-full space-y-2 rounded-xl border border-line bg-panel p-3 ${className}`}>
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <CalendarIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />
        {def.name}
      </p>
      {today && go ? (
        <>
          <p className="text-xs text-muted">
            Day {st.next + 1} of {st.total}: {spanLabel(today)} · {st.finished} of {st.total} days read
            {catchUp ? ` · ${catchUp}` : ""}
          </p>
          <Link href={href(go)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-accent px-4 text-accent-ink shadow-sm hover:opacity-90">
            <span className="min-w-0 truncate font-semibold">Read day {st.next + 1}</span>
            <span aria-hidden>→</span>
          </Link>
        </>
      ) : (
        <p className="text-sm text-muted">You’ve read all of {entry.name}. Well done. 🎉</p>
      )}
      {open ? (
        <div className="border-t border-line pt-2">{chooser}</div>
      ) : confirm === "stop" ? (
        // stopping a plan under way: asked inline (two taps); a new plan later counts from its own start
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
          <span>Stop this plan? Your ticks stay, but a new plan later starts from day 1.</span>
          <button
            type="button"
            onClick={() => {
              stopPlan(def.id);
              setConfirm(null);
            }}
            className="min-h-10 font-semibold text-accent hover:underline"
          >
            Yes, stop
          </button>
          <button type="button" onClick={() => setConfirm(null)} className={link}>
            Keep it
          </button>
        </p>
      ) : (
        <div className="flex flex-wrap gap-x-4 text-xs">
          <button type="button" onClick={() => setOpen(true)} className={link}>
            {today ? "Change the pace" : "Read it again"}
          </button>
          <button type="button" onClick={() => (stopAsks(st.next) ? setConfirm("stop") : stopPlan(def.id))} className={link}>
            {today ? "Stop this plan" : "Close this plan"}
          </button>
        </div>
      )}
    </section>
  );
}
