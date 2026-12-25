"use client";
/**
 * Progress: your level (1–60), time spent reading and listening, verses and chapters, streaks, study
 * groups and badges. Goals live with the reading plans (Plans & Goals, plans-panel.tsx).
 * All counted on this device (src/lib/activity.ts); nothing is sent anywhere.
 */
import { ProgressGlyph, ProgressIconPicker } from "./trophy-icon";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { dayKey, fmtDuration, periodStart, startActivityTracking, totals, useActivity, type Activity } from "@/lib/activity";
import { addGoalMet, BADGES, deviceCountsKey, depthXpOf, parseCounts, subscribeDeviceCounts, earned, goalsMetCount, levelOf, markLevel, markSeen, MAX_LEVEL, seenBadges, seenLevel, XP_RULES, xpOf, type Stats } from "@/lib/achievements";
import { keepDepth } from "@/lib/depth";
import { finishedPlans, useStartedPlans } from "@/lib/plans";
import { catalog, chapterTitle, DEFAULT_VERSIONS, findBook, readHref, scriptureShelves } from "@/lib/catalog";
import Link from "next/link";
import { OTHER_NAME, SITE_NAME, SITE_SIDE } from "@/lib/site";
import { shelvesOf } from "@/lib/side";
import { addGoal, getGoals, goalProgress, METRICS, removeGoal, useGoals, type Metric } from "@/lib/goals";
import { StreakIcon } from "./streak-icon";
import { getItem, toggle, useStudy } from "@/lib/study";
import { closePanel, openPanel, toast } from "@/lib/ui-store";
import { useSettings, useStreakView } from "@/lib/settings";
import { isStreakBadge } from "@/lib/streak-view";
import { pendingRepair, repairLine, repairWorthTelling, writeCare } from "@/lib/streak-care";
import { TrashIcon } from "./icons";
import { useReaderState } from "./use-reader-state";
import { startSync } from "@/lib/sync";
import { startGroups } from "@/lib/groups";
import { statsNow } from "@/lib/stats-now";
import { PanelHeader } from "./panel-header";
import { KeptBadgeMedals } from "./issued-badge";
import { GarlandSlot } from "./founder-gate";
import { LAB_BADGES, LAB_EVENT, labStatus, type LabStatus } from "@/lib/lab-badges";
import { useMode } from "@/lib/mode";

type Period = "day" | "yesterday" | "week" | "month" | "year" | "all";
const PERIODS: { id: Period; label: string }[] = [
  { id: "day", label: "Today" },
  { id: "yesterday", label: "Yesterday" }, // (my brother's ticket 3f244553)
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
  { id: "all", label: "All time" },
];
let lastPeriod: Period = "week";
/** The days a period covers: from (inclusive) and, for Yesterday, to. */
function rangeOf(p: Period): { from: string; to?: string } {
  if (p === "all") return { from: "" };
  if (p === "yesterday") {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return { from: dayKey(d), to: dayKey(d) };
  }
  return { from: periodStart(p) };
}

export function ProgressPanel() {
  const a = useActivity();
  const { items } = useStudy();
  const [period, setPeriod] = useState<Period>(lastPeriod);
  useEffect(() => {
    lastPeriod = period;
  }, [period]);
  const stats = useStats();
  const t = useMemo(() => {
    const { from, to } = rangeOf(period);
    return totals(a, from || undefined, to);
  }, [a, period]);
  const studiedIn = useMemo(() => {
    const { from, to = "9999" } = rangeOf(period);
    const inRange = (k: string) => k >= from && k <= to;
    let n = 0;
    // each time through counts, re-reads too ("Studied it again")
    for (const it of items.values())
      if (it.kind === "studied") {
        if (inRange(dayKey(it.createdAt))) n++;
        for (const t of Array.isArray(it.again) ? it.again : []) if (inRange(dayKey(t))) n++;
      }
    return n;
  }, [items, period]);
  // Books finished in this period: every chapter studied (or heard), the last of them within the period.
  const booksIn = useMemo(() => {
    const { from, to = "9999" } = rangeOf(period);
    const finishedIn = (perBook: Map<string, string[]>) => {
      let n = 0;
      for (const [k, days] of perBook) {
        const [w, b] = k.split("/");
        const total = findBook(w, b)?.chapters ?? 0;
        const last = days.sort()[days.length - 1];
        if (total > 0 && days.length >= total && last >= from && last <= to) n++;
      }
      return n;
    };
    const studied = new Map<string, string[]>();
    for (const it of items.values())
      if (it.kind === "studied") {
        const k = `${it.work}/${it.book}`;
        studied.set(k, [...(studied.get(k) ?? []), dayKey(it.createdAt)]);
      }
    const heard = new Map<string, string[]>();
    for (const [c, day] of totals(a).heard) {
      const k = c.split("/").slice(0, 2).join("/");
      heard.set(k, [...(heard.get(k) ?? []), day]);
    }
    return { studied: finishedIn(studied), heard: finishedIn(heard) };
  }, [items, a, period]);
  // (Dec 22) Show / Quiet / Hidden: Hidden takes the streak out of Progress (headline and streak badges); days read stay
  const streakView = useStreakView();
  const shownBadges = streakView === "hidden" ? BADGES.filter((b) => !isStreakBadge(b.id)) : BADGES;
  const got = shownBadges.filter((b) => earned(b, stats));
  const daysRead = useMemo(() => ({ all: totals(a).days, month: totals(a, periodStart("month")).days }), [a]);
  // (Dec 22) Quiet: a repair from sync is told here, once, instead of as a note over the page (streak-watcher.tsx)
  const [repair, setRepair] = useState<string[] | null>(null);
  useEffect(() => {
    if (streakView !== "quiet") return;
    const days = pendingRepair();
    if (!days) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a one-time note read from storage after hydration
    setRepair(days);
    writeCare({ repair: undefined });
  }, [streakView]);

  return (
    <div className="flex h-full flex-col">
      <PanelHeader icon={<ProgressGlyph size={18} />} iconAction={<ProgressIconPicker />} title="Progress" onClose={() => closePanel("progress")} closeLabel="Close Progress" />

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-3">
        <LevelCard stats={stats} />
        {/* Garland (private preview: only a founder's device sees it until launch; founder-gate.tsx) */}
        <GarlandSlot level={levelOf(xpOf(stats)).level} xp={xpOf(stats)} />
        <button
          type="button"
          onClick={() => openPanel("plans")}
          className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line px-4 text-sm hover:bg-raised"
        >
          <span>Reading plans and goals</span>
          <span className="text-accent">Guided reading →</span>
        </button>

        {/* Streak headline (Hidden, Dec 22: the days read instead, which a rest never takes away) */}
        {streakView === "hidden" ? (
          <div className="rounded-xl border border-line bg-raised px-4 py-3">
            <p className="font-serif text-2xl font-semibold leading-tight text-ink">
              {daysRead.month} {daysRead.month === 1 ? "day" : "days"} read this month
            </p>
            <p className="text-xs text-muted">
              {daysRead.all} {daysRead.all === 1 ? "day" : "days"} in all
            </p>
          </div>
        ) : (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-raised px-4 py-3">
          <StreakIcon days={stats.streak} changeable className="text-3xl" />
          <div>
            <p className="font-serif text-2xl font-semibold leading-tight text-ink">
              {stats.streak} {stats.streak === 1 ? "day" : "days"}
            </p>
            <p className="text-xs text-muted">
              {stats.streak ? "in a row" : "Read or listen for a minute to start a streak"}
              {stats.bestStreak > stats.streak ? ` · best ${stats.bestStreak}` : ""}
            </p>
            {repair && repairWorthTelling(stats.streak) && <p className="mt-1 text-xs text-ink">{repairLine(repair, stats.streak)}</p>}
          </div>
        </div>
        )}

        <section className="space-y-3" aria-label="Your reading">
          <div role="tablist" aria-label="Period" className="flex gap-1 overflow-x-auto">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={`min-h-9 shrink-0 rounded-full px-3 text-sm ${period === p.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {/* Reading and studying on the left, listening in the middle (ticket 049c25a8), both together on the right
              (my brother's ticket 3f244553). */}
          <div className="grid grid-cols-3 gap-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">📖 Reading</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">🎧 Listening</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-faint"><span aria-hidden>Σ </span>Total</p>
            <Tile label="Time reading" value={fmtDuration(t.read)} />
            <Tile label="Time listening" value={fmtDuration(t.listen)} />
            <Tile label="Total time" value={fmtDuration(t.read + t.listen)} total />
            <Tile label="Verses read" value={t.verses.toLocaleString()} />
            <Tile label="Verses heard" value={t.versesHeard.toLocaleString()} />
            <Tile label="Verses in all" value={(t.verses + t.versesHeard).toLocaleString()} total />
            <Tile label="Chapters read" value={t.chapters.toLocaleString()} />
            <Tile label="Chapters heard" value={t.chaptersHeard.toLocaleString()} />
            <Tile label="Chapters in all" value={(t.chapters + t.chaptersHeard).toLocaleString()} total />
            <Tile label="Chapters studied" value={studiedIn.toLocaleString()} />
            <Tile label="Books heard" value={booksIn.heard.toLocaleString()} />
            <Tile label={`${TRAD}${period === "day" ? " today" : ""}`} value={String(traditionsIn(t.works))} total />
            <Tile label="Books studied" value={booksIn.studied.toLocaleString()} />
          </div>
          {period !== "day" && period !== "yesterday" && <Chart key={period} a={a} period={period} />}
        </section>

        <button
          type="button"
          onClick={() => openPanel("groups")}
          className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line px-4 text-sm hover:bg-raised"
        >
          <span>Read with friends or family</span>
          <span className="text-accent">Study groups →</span>
        </button>

        <section className="space-y-2" aria-label="Badges">
          <h3 className="flex items-baseline justify-between text-xs font-semibold uppercase tracking-wide text-faint">
            Badges <span className="font-normal normal-case tracking-normal">{got.length} of {shownBadges.length}</span>
          </h3>
          <ul className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-4">
            {shownBadges.map((b) => {
              const on = earned(b, stats);
              const v = Math.min(b.value(stats), b.target);
              return (
                <li
                  key={b.id}
                  title={`${b.name}: ${b.how}${on ? " ✓" : ` (${fmtProgress(v)} of ${b.target.toLocaleString()})`}`}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center ${on ? "border-accent/60 bg-accent-soft" : "border-line"}`}
                >
                  <span className={`text-2xl ${on ? "" : "opacity-30 grayscale"}`} aria-hidden>
                    {b.icon}
                  </span>
                  <span className={`text-[11px] leading-tight ${on ? "font-medium text-ink" : "text-faint"}`}>{b.name}</span>
                  {!on && (
                    <span className="h-1 w-10/12 overflow-hidden rounded-full bg-line" aria-label={`${fmtProgress(v)} of ${b.target}`}>
                      <span className="block h-full rounded-full bg-accent/70" style={{ width: `${(v / b.target) * 100}%` }} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {SITE_SIDE === "scriptures" && <LabBadges />}

        <p className="pb-2 text-xs text-faint">
          Counted on your devices only (and shared only with groups you join). Reading time counts while a chapter is open and you’re using it; verses count once
          they’ve been on screen for two seconds. Listening counts each verse the player reaches, and a chapter once every verse in it has played (it can be over several visits); a book is
          heard (or studied) when every chapter is. Mark chapters as studied at the end of each chapter.
        </p>
      </div>
    </div>
  );
}

const fmtProgress = (v: number) => (v % 1 ? v.toFixed(1) : v.toLocaleString());

/**
 * The Study lab's badges (lib/lab-badges.ts) as their own group (my brother, Nov 28; Verses Across only, where the lab
 * is): earned ones bright, the others faint with how to earn them and how far along; each opens its lab page.
 */
function LabBadges() {
  const [status, setStatus] = useState<Record<string, LabStatus> | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => void labStatus().then((x) => live && setStatus(x), () => live && setStatus({}));
    load();
    window.addEventListener(LAB_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(LAB_EVENT, load);
    };
  }, []);
  const got = status ? LAB_BADGES.filter((b) => status[b.id]?.earned).length : 0;
  return (
    <section className="space-y-2" aria-label="Study lab badges">
      <h3 className="flex items-baseline justify-between text-xs font-semibold uppercase tracking-wide text-faint">
        Study lab {status && <span className="font-normal normal-case tracking-normal">{got} of {LAB_BADGES.length}</span>}
      </h3>
      {!status ? (
        <p role="status" className="text-sm text-faint">
          Loading…
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
          {LAB_BADGES.map((b) => {
            const st = status[b.id];
            const on = !!st?.earned;
            return (
              <li key={b.id}>
                <Link
                  href={b.href}
                  onClick={() => closePanel()}
                  title={`${b.name}: ${b.how}${on ? " ✓" : ""}`}
                  className={`flex h-full flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center hover:bg-raised ${on ? "border-accent bg-accent-soft" : "border-line"}`}
                >
                  <span className={`text-2xl leading-normal ${on ? "" : "opacity-30 grayscale"}`} aria-hidden>
                    {b.icon}
                  </span>
                  <span className={`text-[11px] leading-tight ${on ? "font-medium text-ink" : "text-faint"}`}>
                    {b.name}
                    {on && <span className="sr-only"> (earned)</span>}
                  </span>
                  {!on && <span className="text-[10px] leading-tight text-faint">{b.how}</span>}
                  {!on && st && st.need > 1 && (
                    <span className="text-[10px] tabular-nums text-faint">
                      {st.have.toLocaleString()} of {st.need.toLocaleString()}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Breadth: traditions on Verses Across, shelves on Library Across (each counts this site's own shelves). */
const siteShelves = shelvesOf(SITE_SIDE);
const TRAD_ONE = SITE_SIDE === "library" ? "Shelf" : "Tradition";
const TRAD = SITE_SIDE === "library" ? "Shelves" : "Traditions";
function traditionsIn(works: Set<string>) {
  const rel = new Set<string>();
  for (const r of siteShelves) for (const c of r.collections) for (const i of c.items) if (i.work && works.has(i.work)) rel.add(r.id);
  return rel.size;
}

function Tile({ label, value, total = false }: { label: string; value: string; total?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-line px-2 py-2 ${total ? "bg-raised" : ""}`}>
      <p className="text-[11px] leading-tight text-muted">{label}</p>
      <p className="font-serif text-base font-semibold leading-snug tabular-nums text-ink min-[400px]:text-lg">{value}</p>
    </div>
  );
}

type Bar = { label: string; long: string; mins: number; from: string; to: string; month?: Date };

/**
 * Minutes per day (week, month) or per month (year, all time). Tap a bar for that day's or month's numbers; a month
 * opens to its days (my brother's ticket 3f244553: more detail from the chart).
 */
function Chart({ a, period }: { a: Activity; period: Exclude<Period, "day" | "yesterday"> }) {
  const [month, setMonth] = useState<Date | null>(null); // a month opened to its days
  const [pick, setPick] = useState<number | null>(null);
  const bars = useMemo(() => {
    const out: Bar[] = [];
    const now = new Date();
    const dayBar = (d: Date, label: string): Bar => {
      const k = dayKey(d);
      const day = a.days[k];
      return { label, long: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }), mins: day ? Math.round((day.r + day.l) / 60) : 0, from: k, to: k };
    };
    if (month) {
      const n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= n; i++) {
        const d = new Date(month.getFullYear(), month.getMonth(), i);
        if (d > now) break;
        out.push(dayBar(d, i === 1 || i % 5 === 0 ? String(i) : ""));
      }
    } else if (period === "week" || period === "month") {
      const n = period === "week" ? 7 : 30;
      for (let i = n - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        out.push(dayBar(d, period === "week" ? d.toLocaleDateString(undefined, { weekday: "narrow" }) : i % 5 === 0 ? String(d.getDate()) : ""));
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const prefix = dayKey(d).slice(0, 7);
        let s = 0;
        for (const [k, day] of Object.entries(a.days)) if (k.startsWith(prefix)) s += day.r + day.l;
        const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        out.push({ label: d.toLocaleDateString(undefined, { month: "narrow" }), long: d.toLocaleDateString(undefined, { month: "long", year: "numeric" }), mins: Math.round(s / 60), from: dayKey(d), to: dayKey(last), month: d });
      }
    }
    return out;
  }, [a, period, month]);
  const max = Math.max(1, ...bars.map((b) => b.mins));
  const caption = month
    ? `Minutes a day, ${month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}`
    : period === "week" ? "Minutes a day, last 7 days" : period === "month" ? "Minutes a day, last 30 days" : "Minutes a month, last 12 months";
  const chosen = pick !== null ? bars[pick] : null;
  const t = chosen ? totals(a, chosen.from, chosen.to) : null;
  return (
    <figure className="space-y-1">
      <figcaption className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>{caption}</span>
        {month ? (
          <button type="button" onClick={() => (setMonth(null), setPick(null))} className="min-h-8 rounded-md px-2 font-medium text-accent hover:underline">
            ← All months
          </button>
        ) : (
          <span className="tabular-nums text-faint">max {max} min</span>
        )}
      </figcaption>
      <div
        role="group"
        className="flex h-24 cursor-pointer items-end gap-[2px] border-b border-line"
        aria-label={`${caption}: tap a bar for its numbers`}
        onClick={(e) => {
          // a mouse or finger: the bar under it, however thin; a key press: the focused bar
          const el = (e.target as HTMLElement).closest("[data-i]") as HTMLElement | null;
          const box = e.currentTarget.getBoundingClientRect();
          const i = e.detail === 0 && el ? Number(el.dataset.i) : Math.min(bars.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * bars.length)));
          setPick(pick === i ? null : i);
        }}
      >
        {bars.map((b, i) => (
          <button
            key={i}
            type="button"
            data-i={i}
            aria-pressed={pick === i}
            aria-label={`${b.long}: ${b.mins} min`}
            title={`${b.long}: ${b.mins} min`}
            className="group relative flex h-full flex-1 items-end"
          >
            <span
              className={`block w-full rounded-t-[4px] ${pick === i ? "bg-ink" : "bg-accent group-hover:opacity-80"}`}
              style={{ height: b.mins ? `${Math.max(3, (b.mins / max) * 100)}%` : pick === i ? 2 : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="flex gap-[2px] text-center text-[10px] text-faint" aria-hidden>
        {bars.map((b, i) => (
          <span key={i} className="flex-1">
            {b.label}
          </span>
        ))}
      </div>
      {chosen && t ? (
        <div aria-live="polite" className="mt-2 rounded-xl border border-line bg-raised px-3 py-2 text-sm">
          <p className="flex items-baseline justify-between gap-2">
            <strong className="text-ink">{chosen.long}</strong>
            {chosen.month && (
              <button type="button" onClick={() => (setMonth(chosen.month!), setPick(null))} className="min-h-8 shrink-0 text-xs font-medium text-accent hover:underline">
                Show its days →
              </button>
            )}
          </p>
          <p className="mt-1 text-muted">
            <span aria-hidden>📖 </span>Reading {fmtDuration(t.read)} · {t.verses.toLocaleString()} verses · {t.chapters.toLocaleString()} chapters
          </p>
          <p className="text-muted">
            <span aria-hidden>🎧 </span>Listening {fmtDuration(t.listen)} · {t.versesHeard.toLocaleString()} verses · {t.chaptersHeard.toLocaleString()} chapters
          </p>
          <p className="text-muted">
            Total {fmtDuration(t.read + t.listen)} · {traditionsIn(t.works)} {(traditionsIn(t.works) === 1 ? TRAD_ONE : TRAD).toLowerCase()}
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-faint">Tap a bar for its numbers{month || period === "week" || period === "month" ? "" : "; a month opens to its days"}.</p>
      )}
    </figure>
  );
}

export function Ring({ value, size = 40 }: { value: number; size?: number }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={4} />
      {value > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" strokeDasharray={`${c * Math.min(1, value)} ${c}`} />}
    </svg>
  );
}

/**
 * A "Finish a book" goal, opened: the chapters to study today to finish on time (the next ones not studied yet, as
 * many as a day needs), each ticked here or opened to read (my brother's ticket 777e6ee4: like the reading plans).
 */
/** Days left until the end of `by` (YYYY-MM-DD), at least 1. */
const daysUntil = (by: string) => Math.max(1, Math.ceil((Date.parse(`${by}T23:59:59`) - Date.now()) / 86_400_000));

function BookGoalToday({ work, book, by }: { work: string; book: string; by: string }) {
  useStudy(); // re-render when chapters are ticked
  const { ref, versions } = useReaderState();
  const entry = findBook(work, book);
  if (!entry?.chapters) return null;
  const all = Array.from({ length: entry.chapters }, (_, i) => ({ work, book, chapter: i + 1 }));
  const left = all.filter((r) => !getItem("studied", r));
  const days = daysUntil(by);
  const today = left.slice(0, Math.max(1, Math.ceil(left.length / days)));
  return (
    <div className="border-t border-line px-3 py-2">
      <p className="text-xs text-muted">Today, to finish on time:</p>
      <ul className="mt-1 space-y-1">
        {today.map((r) => (
          <li key={r.chapter} className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Tick ${chapterTitle(entry, r.chapter)} as studied`}
              onClick={() => toggle("studied", r)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line text-sm"
            />
            <Link
              href={readHref(r, r.work === ref.work ? versions : DEFAULT_VERSIONS[r.work] ?? [])}
              onClick={() => closePanel()}
              className="min-h-9 flex-1 content-center text-sm font-medium text-accent"
            >
              {chapterTitle(entry, r.chapter)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Goals: in Plans & Goals. */
export function Goals() {
  const a = useActivity();
  const goals = useGoals();
  const { items } = useStudy();
  const [adding, setAdding] = useState(false);
  const [openGoal, setOpenGoal] = useState<string | null>(null);
  return (
    <section className="space-y-2" aria-label="Goals">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">Goals</h3>
      {goals.length === 0 && !adding && <p className="text-sm text-muted">Set a daily or weekly goal, or a date to finish a book.</p>}
      <ul className="space-y-2">
        {goals.map((g) => {
          const p = goalProgress(g, a, items);
          return (
            <li key={g.id} className="rounded-xl border border-line">
              <div className="flex items-center gap-3 px-3 py-2">
                <button
                  type="button"
                  onClick={() => g.type === "book" && setOpenGoal(openGoal === g.id ? null : g.id)}
                  aria-expanded={g.type === "book" ? openGoal === g.id : undefined}
                  disabled={g.type !== "book"}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
                >
                  <span className="relative">
                    <Ring value={p.target ? p.value / p.target : 0} />
                    {p.done && <span className="absolute inset-0 flex items-center justify-center text-sm text-accent">✓</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">{p.label}</span>
                    <span className="block text-xs text-muted">{p.detail}</span>
                  </span>
                  {g.type === "book" && !p.done && (
                    <span aria-hidden className={`shrink-0 text-faint transition ${openGoal === g.id ? "rotate-90" : ""}`}>
                      ›
                    </span>
                  )}
                </button>
                <button type="button" onClick={() => removeGoal(g.id)} aria-label={`Remove goal: ${p.label}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-raised hover:text-ink">
                  <TrashIcon width={16} height={16} />
                </button>
              </div>
              {g.type === "book" && openGoal === g.id && !p.done && <BookGoalToday work={g.work} book={g.book} by={g.by} />}
            </li>
          );
        })}
      </ul>
      {adding ? <AddGoal onDone={() => setAdding(false)} /> : (
        <button type="button" onClick={() => setAdding(true)} className="min-h-10 w-full rounded-xl border border-dashed border-line text-sm text-muted hover:bg-raised hover:text-ink">
          + Add a goal
        </button>
      )}
    </section>
  );
}

function AddGoal({ onDone }: { onDone: () => void }) {
  const { ref } = useReaderState();
  const [kind, setKind] = useState<"amount" | "book">("amount");
  const [metric, setMetric] = useState<Metric>("time");
  const [period, setPeriod] = useState<"day" | "week">("day");
  const [target, setTarget] = useState(15);
  const in30 = new Date();
  in30.setDate(in30.getDate() + 30);
  const [by, setBy] = useState(dayKey(in30));
  // the book: the one open now by default, or any other picked here (my brother's ticket 0a7d88e7)
  const [pick, setPick] = useState<{ work: string; book: string } | null>(null);
  const target_ = pick ?? { work: ref.work, book: ref.book };
  const book = findBook(target_.work, target_.book);
  const shelves = SITE_SIDE === "library" ? catalog.religions.filter((r) => !scriptureShelves.includes(r)) : scriptureShelves;
  // the collection the chosen book is on (for the first list), and its books (for the second)
  const collKey = (rid: string, cid: string) => `${rid}/${cid}`;
  const where =
    shelves.flatMap((r) => r.collections.filter((c) => c.items.some((it) => it.work === target_.work && it.id === target_.book)).map((c) => collKey(r.id, c.id)))[0] ?? "";
  const [coll, setColl] = useState<string>("");
  const shownColl = coll || where;
  const collItems = (() => {
    const [rid, cid] = shownColl.split("/");
    return (shelves.find((r) => r.id === rid)?.collections.find((c) => c.id === cid)?.items ?? []).filter((it) => it.work && it.chapters && it.status !== "coming-soon");
  })();
  const minutes = metric === "time" || metric === "read" || metric === "listen";
  const field = "h-10 rounded-lg border border-line bg-raised px-2 text-base md:text-sm";
  const save = () => {
    if (kind === "book") {
      if (!book) return;
      addGoal({ type: "book", work: target_.work, book: target_.book, by, from: dayKey() });
    } else {
      if (!(target > 0)) return;
      addGoal({ type: "amount", metric, period, target: Math.round(target) });
    }
    toast("Goal set");
    onDone();
  };
  return (
    <div className="space-y-3 rounded-xl border border-line bg-raised/50 p-3 text-sm">
      <div className="flex gap-1">
        {(["amount", "book"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-9 flex-1 rounded-full px-3 ${kind === k ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}>
            {k === "amount" ? "Daily or weekly" : "Finish a book"}
          </button>
        ))}
      </div>
      {kind === "amount" ? (
        <div className="flex flex-wrap items-center gap-2">
          <input type="number" min={1} max={10000} value={target} onChange={(e) => setTarget(Number(e.target.value))} aria-label="Target" className={`${field} w-20`} />
          <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)} aria-label="What to count" className={`${field} min-w-0 flex-1`}>
            {METRICS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.unit === "min" ? `min of ${m.label.toLowerCase()}` : m.unit}
              </option>
            ))}
          </select>
          <select value={period} onChange={(e) => setPeriod(e.target.value as "day" | "week")} aria-label="How often" className={field}>
            <option value="day">a day</option>
            <option value="week">a week</option>
          </select>
          {!minutes && metric === "chapters" && <p className="w-full text-xs text-faint">A chapter counts once you’ve read it for 30 seconds.</p>}
        </div>
      ) : (
        <div className="space-y-2">
          {/* which book: the open one to start with; any other from these two lists */}
          <div className="flex flex-wrap gap-2">
            <select
              value={shownColl}
              onChange={(e) => {
                setColl(e.target.value);
                const [rid, cid] = e.target.value.split("/");
                const first = shelves.find((r) => r.id === rid)?.collections.find((c) => c.id === cid)?.items.find((it) => it.work && it.chapters && it.status !== "coming-soon");
                if (first?.work) setPick({ work: first.work, book: first.id });
              }}
              aria-label="Collection"
              className={`${field} min-w-0 flex-1`}
            >
              {!shownColl && <option value="">Pick a collection…</option>}
              {shelves.map((r) => (
                <optgroup key={r.id} label={r.name}>
                  {r.collections.map((c) => (
                    <option key={c.id} value={collKey(r.id, c.id)}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {collItems.length > 0 && (
              <select
                value={book && collItems.some((it) => it.work === target_.work && it.id === target_.book) ? `${target_.work}/${target_.book}` : ""}
                onChange={(e) => {
                  const [w, b] = e.target.value.split("/");
                  if (w && b) setPick({ work: w, book: b });
                }}
                aria-label="Book"
                className={`${field} min-w-0 flex-1`}
              >
                {!collItems.some((it) => it.work === target_.work && it.id === target_.book) && <option value="">Pick a book…</option>}
                {collItems.map((it) => (
                  <option key={`${it.work}/${it.id}`} value={`${it.work}/${it.id}`}>
                    {it.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {book ? (
            <label className="flex flex-wrap items-center gap-2">
              <span>
                Study all {book.chapters} chapters of <strong className="text-ink">{book.name}</strong> by
              </span>
              <input type="date" value={by} min={dayKey()} onChange={(e) => setBy(e.target.value)} className={field} />
              <span className="w-full text-xs text-faint">
                Chapters count when you mark them as studied. For more books, set one goal for each.
              </span>
            </label>
          ) : (
            <p className="text-muted">Pick a book above.</p>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={kind === "book" && !book} className="min-h-10 flex-1 rounded-lg bg-accent font-medium text-accent-ink disabled:opacity-50">
          Set goal
        </button>
        <button type="button" onClick={onDone} className="min-h-10 rounded-lg px-4 text-muted hover:bg-raised">
          Cancel
        </button>
      </div>
    </div>
  );
}

/* ---------- running in the background: tracking, celebrations, the top-bar ring ---------- */

const MET = "va-goals-met:v1";
/** Set once the Study lab badges' XP has been counted into the announced level (no celebration for that). */
const LAB_XP = "va-lab-xp-counted:v1";
function labXpCounted() {
  try {
    return localStorage.getItem(LAB_XP) === "1";
  } catch {
    return true; // storage blocked: nothing is announced anyway
  }
}
function markLabXpCounted() {
  try {
    localStorage.setItem(LAB_XP, "1");
  } catch {
    /* private mode */
  }
}
/** Set once depth's XP (Dec 23, depth.ts) has been counted into the announced level: no "Level up!" for the catch-up. */
const DEPTH_XP = "va-depth-xp-counted:v1";
function depthXpCounted() {
  try {
    return localStorage.getItem(DEPTH_XP) === "1";
  } catch {
    return true; // storage blocked: nothing is announced anyway
  }
}
function markDepthXpCounted() {
  try {
    localStorage.setItem(DEPTH_XP, "1");
  } catch {
    /* private mode */
  }
}

/** True once this page load found a first run (no badges or level seen yet): the rest of that visit announces nothing. */
let quietThisVisit = false;

/** The quiet note for a new level. */
export const levelNote = (level: number, title: string, max: boolean) => (max ? `Highest level reached: ${title}` : `Level ${level}: ${title}`);

/** Starts activity tracking and announces new badges and goals met (once each). */
export function ProgressWatcher() {
  const a = useActivity();
  const { items, ready } = useStudy();
  const started = useStartedPlans();
  const counts = useSyncExternalStore(subscribeDeviceCounts, deviceCountsKey, () => ""); // (re-check badges when they change)
  // Simple mode (src/lib/mode.ts): no badges or levels on screen, so none are announced; nothing is marked as seen,
  // so back in Advanced the ones earned meanwhile are celebrated then. Goals (Plans & Goals stays) still are.
  const { simple } = useMode();
  // Calm progress (Dec 15): "Show reading progress" off in Settings announces no levels or badges either
  const { showProgress } = useSettings();
  // (Dec 22) streak badges are announced only with the streak on Show (still marked seen, so none pile up for later)
  const streakView = useStreakView();
  useEffect(() => {
    startActivityTracking();
    startSync();
    startGroups();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      // (Dec 23) depth already done on the study pages is kept, add-only (depth.ts), in every mode; nothing is announced
      // for it here beyond the usual level and badge notes
      keepDepth(a);
      if (!simple && showProgress) {
        const stats = statsNow(a, items, started);
        const now = BADGES.filter((b) => earned(b, stats)).map((b) => b.id);
        const seen = seenBadges();
        const lvl = levelOf(xpOf(stats)).level;
        const was = seenLevel();
        if (seen === null || was === null) {
          // first run: don't announce what was already done
          markSeen(now);
          markLevel(lvl);
          quietThisVisit = true; // (nothing is announced during a reader's first visit)
          return;
        }
        if (quietThisVisit) {
          markSeen(now);
          markLevel(lvl);
          return;
        }
        // The Study lab badges' XP (Nov 28) arrives all at once for a reader who already had some: catch the level up
        // once, quietly, instead of an unexplained "Level up!" on the first visit after it shipped. Later ones celebrate.
        if (!labXpCounted()) {
          const withoutLab = levelOf(xpOf(stats) - 100 * stats.labBadges).level;
          markLabXpCounted();
          if (lvl > was && withoutLab <= was) {
            markLevel(lvl);
            return;
          }
        }
        // The same for depth's XP (Dec 23): a reader with study paths behind them gets it all at once, so the
        // level catches up once, quietly. Later level-ups celebrate as before.
        if (!depthXpCounted()) {
          const withoutDepth = levelOf(xpOf(stats) - depthXpOf(stats)).level;
          markDepthXpCounted();
          if (lvl > was && withoutDepth <= was) {
            markLevel(lvl);
            return;
          }
        }
        if (lvl > was) {
          markLevel(lvl);
          // a quiet note, never a pop-up over the page (calm progress, Dec 15)
          toast(levelNote(lvl, levelOf(xpOf(stats)).title, lvl === MAX_LEVEL), 4500);
          return; // a badge earned at the same moment is announced on the next check, a few seconds later
        }
        const fresh = BADGES.filter((b) => now.includes(b.id) && !seen.has(b.id) && (streakView === "show" || !isStreakBadge(b.id)));
        if (!fresh.length && now.some((id) => !seen.has(id))) markSeen(now); // (only streak badges new: kept quiet)
        if (fresh.length) {
          markSeen(now);
          toast(`${fresh[0].icon} Badge earned: ${fresh[0].name}${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ""}`, 5000);
          return;
        }
      }
      let met: Record<string, string> = {};
      try {
        met = JSON.parse(localStorage.getItem(MET) ?? "{}");
      } catch {
        /* ignore */
      }
      for (const g of getGoals()) {
        const p = goalProgress(g, a, items);
        const when = g.type === "book" ? "done" : periodStart(g.period);
        if (p.done && met[g.id] !== when) {
          met[g.id] = when;
          try {
            localStorage.setItem(MET, JSON.stringify(met));
          } catch {
            /* ignore */
          }
          addGoalMet();
          toast(`🎯 Goal reached: ${p.label}`, 5000);
          break;
        }
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [a, items, ready, started, counts, simple, showProgress, streakView]);
  return null;
}

/** Today's progress toward the first goal (0–1), or null without a goal. */
export function useGoalRing(): number | null {
  const a = useActivity();
  const goals = useGoals();
  const { items } = useStudy();
  const g = goals.find((x) => x.type === "amount") ?? goals[0];
  if (!g) return null;
  const p = goalProgress(g, a, items);
  return p.target ? Math.min(1, p.value / p.target) : 0;
}

/* ---------- stats with plans and goals (src/lib/stats-now.ts); the level card ---------- */

const noSubscribe = () => () => {};
const finishedKey = () => finishedPlans().join("|");

/**
 * Everything counted, with finished plans and goals reached (for badges and the level). The two counts
 * kept in storage are read the hydration-safe way (0 while the server-rendered page is taken over).
 */
export function useStats(): Stats {
  const a = useActivity();
  const { items } = useStudy();
  const started = useStartedPlans();
  const goalsMet = useSyncExternalStore(noSubscribe, goalsMetCount, () => 0);
  const finished = useSyncExternalStore(noSubscribe, finishedKey, () => "");
  // articles, reflections, groups: zeros on the hydration render, then live (PROGRESS_EVENT)
  const counts = useSyncExternalStore(subscribeDeviceCounts, deviceCountsKey, () => "");
  return useMemo(
    () => statsNow(a, items, started, finished ? finished.split("|") : [], goalsMet, parseCounts(counts)),
    [a, items, started, finished, goalsMet, counts],
  );
}

/** The current level (1–60), for the top-bar trophy. */
export function useLevel() {
  const stats = useStats();
  return levelOf(xpOf(stats));
}

function LevelCard({ stats }: { stats: Stats }) {
  const [how, setHow] = useState(false);
  const xp = xpOf(stats);
  const l = levelOf(xp);
  return (
    <section aria-label="Level" className="space-y-2 rounded-xl border border-line bg-raised px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-accent font-serif text-xl font-semibold tabular-nums text-accent" aria-hidden>
          {l.level}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-xl font-semibold leading-tight text-ink">
            Level {l.level}{" "}
            <span className="text-base font-normal text-muted">
              · {l.title}
              {l.ranks > 1 ? `, rank ${l.rank} of ${l.ranks}` : ""}
            </span>
          </p>
          <p className="text-xs text-muted">
            {l.to ? `${(l.to - xp).toLocaleString()} XP to level ${l.level + 1}` : "The highest level. Well done!"}
            {l.next ? ` · ${l.next.title} at level ${l.next.at}` : ""}
          </p>
        </div>
      </div>
      {/* the two sites are separate apps, so their levels can differ (one sync code on both joins the reading) */}
      <p className="text-xs text-muted">
        This level counts your reading on {SITE_NAME}. {OTHER_NAME} counts its own, unless both use the same sync code.
      </p>
      {/* badges the team gave this reader (signed, not revoked); nothing for everyone else */}
      <KeptBadgeMedals />
      <div
        role="progressbar"
        aria-label={`Experience toward level ${Math.min(MAX_LEVEL, l.level + 1)}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(l.progress * 100)}
        className="h-2.5 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none" style={{ width: `${Math.max(2, l.progress * 100)}%` }} />
      </div>
      <p className="flex justify-between text-[11px] tabular-nums text-faint">
        <span>{xp.toLocaleString()} XP</span>
        <span>{l.to ? `${l.to.toLocaleString()} XP` : `Level ${MAX_LEVEL}`}</span>
      </p>
      <button type="button" aria-expanded={how} onClick={() => setHow(!how)} className="min-h-8 text-xs text-accent underline-offset-2 hover:underline">
        {how ? "Hide how to earn XP" : "How to earn XP"}
      </button>
      {how && (
        <ul className="space-y-0.5 text-xs text-muted">
          {XP_RULES.filter((r) => !r.depth && !r.hidden && (!r.vaOnly || SITE_SIDE === "scriptures")).map((r) => (
            <li key={r.label} className="flex justify-between gap-2">
              <span>{r.label}</span>
              <span className="shrink-0 tabular-nums">+{r.xp.toLocaleString()}</span>
            </li>
          ))}
          {/* (Dec 23) depth: slower, deeper study, each thing counted once (depth.ts) */}
          <li className="pt-1.5 font-medium text-ink">Going deeper</li>
          {XP_RULES.filter((r) => r.depth && !r.hidden && (!r.vaOnly || SITE_SIDE === "scriptures")).map((r) => (
            <li key={r.label} className="flex justify-between gap-2">
              <span>{r.label}</span>
              <span className="shrink-0 tabular-nums">+{r.xp.toLocaleString()}</span>
            </li>
          ))}
          <li className="pt-1 text-faint">Levels go from 1 to {MAX_LEVEL}; each one takes a little more than the last.</li>
        </ul>
      )}
    </section>
  );
}
