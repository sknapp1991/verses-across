"use client";
/**
 * Streaks that serve the person (Dec 22, docs/psychology-for-people-and-ai.md b2.3 and b2.4; the rules are in
 * src/lib/streak-care.ts):
 * - a repair: when sync brought in another device's reading that filled a gap, one quiet note, once ("Your other
 *   device's reading filled in Tuesday. Your streak is back to 41 days."). On Show it's a short note over the page; on
 *   Quiet it waits inside Progress (progress-panel.tsx); on Hidden it's dropped.
 * - two kind prompts to link devices, each shown once ever: at a 7-day streak, and when a streak of 7 or more breaks
 *   after a short gap. Only with sync off, never in Private mode, never when Hidden (Show and Quiet both: the owner's
 *   call, Dec 22). The polite pattern of backup-nudge.tsx: it waits a few seconds, and steps aside while any other
 *   note, dialog, toast or card is showing (helper-showcase.ts OTHER_NOTE_SELECTOR).
 */
import { useEffect, useState } from "react";
import { useStats } from "./progress-panel";
import { openSyncDialog } from "./sync-dialog";
import { CloseIcon } from "./icons";
import { usePrivate } from "@/lib/privacy";
import { useStreakView } from "@/lib/settings";
import { missedRun, NUDGE_TEXT, nudgeFor, pendingRepair, readCare, REPAIR_EVENT, repairLine, repairWorthTelling, studyDaysOf, writeCare, type Nudge } from "@/lib/streak-care";
import { getActivity } from "@/lib/activity";
import { OTHER_NOTE_SELECTOR } from "@/lib/helper-showcase";
import { useSettings } from "@/lib/settings";
import { useStudy } from "@/lib/study";
import { useSync } from "@/lib/sync";
import { toast } from "@/lib/ui-store";

/** Another quiet note is on screen (the backup nudge, a find, a card…): wait for a later look. */
const busy = () => typeof document !== "undefined" && !!document.querySelector(OTHER_NOTE_SELECTOR); // (dialogs, toasts, cards too)

export function StreakWatcher() {
  const stats = useStats();
  const { ready, items } = useStudy();
  const view = useStreakView();
  const { restDays } = useSettings();
  const privateMode = usePrivate();
  const sync = useSync();
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const [tick, setTick] = useState(0);

  // a repair waiting to be told (sync sends REPAIR_EVENT when it notes one)
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(REPAIR_EVENT, on);
    return () => window.removeEventListener(REPAIR_EVENT, on);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const days = pendingRepair();
      if (!days) return;
      if (view === "hidden" || !repairWorthTelling(stats.streak)) writeCare({ repair: undefined });
      else if (view === "show") {
        writeCare({ repair: undefined });
        toast(repairLine(days, stats.streak), 6000);
      } // (Quiet: Progress tells it)
    }, 2500);
    return () => clearTimeout(t);
  }, [ready, view, stats.streak, tick]);

  // the prompts to link devices (and this device's last look at the streak, to notice a break)
  useEffect(() => {
    if (!ready || nudge) return;
    const t = setTimeout(() => {
      const care = readCare();
      const last = typeof care.last === "number" ? care.last : null;
      const missed = missedRun(getActivity(), studyDaysOf(items.values()));
      const pick = nudgeFor({ current: stats.streak, last, missed, rest: restDays, syncOn: sync.on, privateMode, view, seen: { seven: care.seven, broke: care.broke } });
      if (pick && busy()) return; // (another note is up: look again later, nothing marked)
      writeCare({ last: stats.streak, ...(pick ? { [pick]: true } : {}) });
      if (pick) setNudge(pick); // (marked as shown at once: each prompt is shown once, even if the page closes)
    }, 4000);
    return () => clearTimeout(t);
  }, [ready, nudge, stats.streak, items, restDays, sync.on, privateMode, view]);

  if (!nudge || sync.on || privateMode) return null;
  const text = NUDGE_TEXT[nudge];
  const close = () => setNudge(null);
  return (
    <div
      role="status"
      data-no-swipe
      data-one-note
      className="fixed bottom-[calc(1rem+max(env(safe-area-inset-bottom),var(--tabbar-h,0px)))] left-4 z-40 w-[min(340px,calc(100vw-32px))] rounded-xl border border-line bg-panel p-3 text-sm shadow-xl"
    >
      <div className="flex items-start gap-2">
        <p className="flex-1">
          <span className="font-semibold">{text.title}</span> <span className="text-muted">{text.body}</span>
        </p>
        <button type="button" onClick={close} aria-label="Not now" className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint hover:text-ink">
          <CloseIcon width={14} height={14} />
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => {
            close();
            openSyncDialog();
          }}
          className="min-h-10 flex-1 rounded-lg bg-accent font-medium text-accent-ink"
        >
          Link devices
        </button>
        <button type="button" onClick={close} className="min-h-10 flex-1 rounded-lg border border-line text-ink hover:border-faint">
          Not now
        </button>
      </div>
    </div>
  );
}
