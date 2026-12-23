"use client";
/**
 * Plans that walk with you (UX batch 4): in the reader, a slim line under the toolbar while the chapter is part of
 * today's reading in a started plan ("Psalms in 30 days · Day 1 · 1 of 5" and Next), and at the chapter's end a button
 * for the next reading of the plan. Ticking "Mark as studied" is the plan's own tick (same store), so there is nothing to link.
 * The bar can be closed for the rest of the visit (this tab); the button at the end stays (it is part of the chapter).
 * A "Read in N days" book plan (book-plans.ts) shows "Day 3 of 14: chapters 5–6", and reading its chapters ticks them.
 */
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { chapterTitle, DEFAULT_VERSIONS, findBook, readHref, type BookRef } from "@/lib/catalog";
import { usePlanWalk } from "@/lib/plan-walk";
import { useBookPlanAutoTick } from "@/lib/book-plan-progress";
import { CalendarIcon, ChevronRight, CloseIcon } from "./icons";

const label = (r: BookRef) => chapterTitle(findBook(r.work, r.book), r.chapter, r.book);
const hrefFor = (to: BookRef, here: BookRef, versions: string[]) => readHref(to, to.work === here.work ? versions : DEFAULT_VERSIONS[to.work]);

const OFF = "va-plan-bar-off";
const subs = new Set<() => void>();
const isOff = () => {
  try {
    return sessionStorage.getItem(OFF) === "1";
  } catch {
    return false;
  }
};
const setOff = () => {
  try {
    sessionStorage.setItem(OFF, "1");
  } catch {
    /* private mode: closed until the next page load */
  }
  subs.forEach((l) => l());
};
const subscribe = (l: () => void) => (subs.add(l), () => void subs.delete(l));

export function PlanWalkBar({ bookRef, versions }: { bookRef: BookRef; versions: string[] }) {
  // "Read in N days" (book-plans.ts): reading a planned book's chapter ticks it (even with the line closed)
  useBookPlanAutoTick(bookRef);
  const walk = usePlanWalk(bookRef);
  const off = useSyncExternalStore(subscribe, isOff, () => true); // (closed on the server: shows only after this device's data is read)
  if (!walk || off) return null;
  return (
    <div role="region" aria-label="Your reading plan" className="shrink-0 border-b border-line/70 bg-raised/60 text-xs text-muted">
    <div className="flex min-h-10 items-center gap-1 pl-3 pr-1">
      <CalendarIcon width={14} height={14} className="shrink-0 text-faint" aria-hidden />
      {walk.span ? (
        // a book plan: "Day 3 of 14: chapters 5–6" (the plan's name is the book's, already on screen)
        <span className="min-w-0 flex-1 truncate" title={walk.name}>
          Day {walk.day} of {walk.total}: {walk.span}
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate">
          {walk.name} · Day {walk.day} · {walk.pos} of {walk.count}
        </span>
      )}
      {walk.next && (
        <Link href={hrefFor(walk.next, bookRef, versions)} className="flex min-h-10 shrink-0 items-center gap-0.5 rounded-md px-2 font-medium text-accent hover:underline" title={label(walk.next)}>
          {walk.nextDay !== walk.day ? `Day ${walk.nextDay}` : "Next"}
          <ChevronRight width={12} height={12} aria-hidden />
        </Link>
      )}
      <button type="button" onClick={setOff} aria-label="Hide the plan line for now" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-faint hover:text-ink">
        <CloseIcon width={14} height={14} />
      </button>
    </div>
    {/* a starter plan's one-line note on today's reading: quiet, under the line */}
    {walk.note && <p className="px-3 pb-1.5 pl-[2.1rem] text-[11px] leading-snug text-faint">{walk.note}</p>}
    </div>
  );
}

/** At the chapter's end: the plan's next reading, above the plain previous / next chapter buttons. */
export function PlanNextButton({ bookRef, versions }: { bookRef: BookRef; versions: string[] }) {
  const walk = usePlanWalk(bookRef);
  if (!walk?.next) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 md:px-8">
      <Link
        href={hrefFor(walk.next, bookRef, versions)}
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl bg-accent px-4 text-left text-accent-ink shadow-sm hover:opacity-90"
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold">Next in your plan: {label(walk.next)}</span>
          <span className="block truncate text-xs opacity-90">
            {walk.name} · Day {walk.nextDay}
          </span>
        </span>
        <ChevronRight aria-hidden className="shrink-0" />
      </Link>
    </div>
  );
}
