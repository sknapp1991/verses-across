"use client";
/**
 * My learning paths (private lab, hub d5c84c05). Pick the paths you're on with a pace and a start date; each shows its current week as a focus card with tick boxes, the
 * week's self-check and a notes box; Today picks 1 to 3 tasks across them so the list never gets long. A streak of
 * weeks, a progress ring per path, the full path with stages, weeks and free materials, four badges, and a form to add
 * a path of your own.
 * Data and rules: src/lib/learning-paths.ts. Progress is kept in the lab's earned store (lab-badges.ts setLabEntries,
 * "lp:" keys) so it syncs across devices with the lab badges. Founder-gated (founder-gate.tsx).
 * Old Safari safe: no :has, color-mix, structuredClone or .at; native checkboxes and date input.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LAB_EVENT, readEarned, rememberEarned, setLabEntries } from "@/lib/lab-badges";
import {
  KEYS,
  LEARNING_BADGES,
  LIMITS,
  clampWeeks,
  noteText,
  noteValue,
  toBlocks,
  PACES,
  PATHS,
  badgesMet,
  calendarWeeks,
  enrolmentOf,
  isLearningKey,
  ownPaths,
  pathCounts,
  standing,
  streaks,
  todayCount,
  todayPicks,
  weeksOf,
  ymd,
  type LearningPath,
  type Pace,
  type WeekRef,
} from "@/lib/learning-paths";
import { LabTopBar } from "./lab-top-bar";
import { StoryReaderSection } from "./story-reader-section";

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The learning entries and badge days from the lab store, kept current with changes here, in other tabs and from sync. */
function useStore(): Record<string, string> {
  const pick = () => {
    const all = readEarned();
    const out: Record<string, string> = {};
    for (const k of Object.keys(all)) if (isLearningKey(k) || k.indexOf("learn-") === 0) out[k] = all[k];
    return out;
  };
  const [store, setStore] = useState<Record<string, string>>(pick);
  useEffect(() => {
    const load = () => setStore(pick());
    window.addEventListener(LAB_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(LAB_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return store;
}

const card = "rounded-2xl border border-line bg-panel p-4 sm:p-5";
const button = "inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-raised px-4 text-sm font-medium text-ink hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";
const primary = "inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const input = "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

function Ring({ done, total, size = 44 }: { done: number; total: number; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const f = total ? done / total : 0;
  const pct = Math.round(f * 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${pct}% done (${done} of ${total} tasks)`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={4} className="text-line" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={`${c * f} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="text-accent"
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-current text-ink" fontSize={size * 0.26}>
        {pct}%
      </text>
    </svg>
  );
}

function Tick({ on, onChange, children }: { on: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-raised">
      <input type="checkbox" checked={on} onChange={onChange} className="mt-0.5 h-5 w-5 shrink-0 accent-accent" />
      <span className={on ? "text-muted line-through decoration-faint" : "text-ink"}>{children}</span>
    </label>
  );
}

/** A week's notes: saved as you pause typing and when you leave the box. */
function NoteBox({ value, onSave, label }: { value: string; onSave: (v: string) => boolean; label: string }) {
  const [text, setText] = useState(value);
  const [status, setStatus] = useState<"saved" | "saving" | "failed">("saved");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ text, value, onSave });
  useEffect(() => {
    latest.current = { text, value, onSave };
  });
  // a note changed on another device (sync) while this box isn't being edited
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (status === "saved") setText(value);
  }
  const save = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const { text: t, value: v, onSave: f } = latest.current;
    setStatus(t === v || f(t) ? "saved" : "failed");
  };
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        const { text: t, value: v, onSave: f } = latest.current;
        if (t !== v) f(t);
      }
    },
    [],
  );
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-muted">
        {label}
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setStatus("saving");
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(save, 900);
          }}
          onBlur={save}
          rows={3}
          maxLength={LIMITS.noteChars}
          className="mt-1 block w-full rounded-xl border border-line bg-paper p-3 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          placeholder="What went well, what was hard, what to try next…"
        />
      </label>
      <p className="text-xs text-faint" aria-live="polite">
        {status === "failed"
          ? "Couldn't save on this device (private browsing, or storage full). Copy your note somewhere safe."
          : status === "saving"
            ? "Saving…"
            : text
              ? "Saved on this device (and synced if sync is on)."
              : ""}
      </p>
    </div>
  );
}

/** One week's tasks, self-check and notes. */
function WeekBody({ p, r, store, today }: { p: LearningPath; r: WeekRef; store: Record<string, string>; today: string }) {
  const toggle = (t: number) => {
    const k = KEYS.tick(p.id, r.s, r.w, t);
    setLabEntries({ [k]: store[k] ? null : today });
  };
  const nk = KEYS.note(p.id, r.s, r.w);
  return (
    <div className="space-y-3">
      <ul className="space-y-1">
        {r.week.tasks.map((task, t) => (
          <li key={t}>
            <Tick on={!!store[KEYS.tick(p.id, r.s, r.w, t)]} onChange={() => toggle(t)}>
              {task}
            </Tick>
          </li>
        ))}
      </ul>
      <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-ink">
        <span className="font-semibold">Self-check: </span>
        {r.week.check}
      </p>
      <NoteBox key={nk} value={noteText(store[nk])} onSave={(v) => setLabEntries({ [nk]: v.trim() ? noteValue(v) : null })} label={`Notes for week ${r.n + 1}`} />
    </div>
  );
}

const weekLabel = (p: LearningPath, r: WeekRef, total: number) =>
  `${p.stages.length > 1 ? `Stage ${r.s + 1}: ${r.stage.title} · ` : ""}Week ${r.n + 1} of ${total}`;

function scheduleLine(st: ReturnType<typeof standing>, start: string) {
  if (st.finished) return "Path finished. Well done.";
  if (st.notStarted) return `Starts ${start}. You can look ahead now.`;
  if (st.ahead > 0) return `${st.ahead} week${st.ahead > 1 ? "s" : ""} ahead of your plan.`;
  if (st.ahead < 0) return `Your plan says week ${st.scheduled + 1}. No rush: pick up where you are.`;
  return "Right on your plan.";
}

/* ---------------- choosing a path ---------------- */

function StartForm({ p, today, onDone, current }: { p: LearningPath; today: string; onDone: () => void; current?: { pace: Pace; start: string } }) {
  const [pace, setPace] = useState<Pace>(current?.pace ?? "standard");
  const [start, setStart] = useState(current?.start ?? today);
  const weeks = weeksOf(p).length;
  return (
    <form
      className="space-y-3 rounded-xl border border-line bg-paper p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return;
        setLabEntries({ [KEYS.on(p.id)]: JSON.stringify({ pace, start }) });
        onDone();
      }}
    >
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium text-muted">Pace</legend>
        {(Object.keys(PACES) as Pace[]).map((k) => (
          <label key={k} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-raised">
            <input type="radio" name={`pace-${p.id}`} checked={pace === k} onChange={() => setPace(k)} className="mt-1 h-5 w-5 shrink-0 accent-accent" />
            <span>
              <span className="font-medium text-ink">{PACES[k].name}</span>{" "}
              <span className="text-sm text-muted">
                ({calendarWeeks(weeks, k)} week{calendarWeeks(weeks, k) > 1 ? "s" : ""} in all). {PACES[k].note}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="block text-sm font-medium text-muted">
        Start date
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={`${input} mt-1`} required />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primary}>
          {current ? "Save" : "Start this path"}
        </button>
        <button type="button" className={button} onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/* ---------------- add your own ---------------- */

function OwnForm({ today, onDone }: { today: string; onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [weeks, setWeeks] = useState("4");
  const [tasks, setTasks] = useState("");
  const [err, setErr] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const blocks = toBlocks(tasks);
        if (!name.trim()) return setErr("Give the path a name.");
        if (!blocks.length) return setErr("Add at least one task.");
        // one block repeats every week; several blocks are the weeks in order (the last one repeats if there are fewer)
        const n = clampWeeks(weeks);
        const id = `own-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
        const ok = setLabEntries({
          [KEYS.own(id)]: JSON.stringify({ name: name.trim().slice(0, LIMITS.nameChars), goal: goal.trim().slice(0, LIMITS.goalChars), n, blocks: blocks.slice(0, n) }),
          [KEYS.on(id)]: JSON.stringify({ pace: "standard", start: today }),
        });
        if (!ok) return setErr("Couldn't save on this device (private browsing, or storage full).");
        setName("");
        setGoal("");
        setTasks("");
        setErr("");
        onDone(id);
      }}
    >
      <label className="block text-sm font-medium text-muted">
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} className={`${input} mt-1`} maxLength={LIMITS.nameChars} placeholder="e.g. Sourdough baking" />
      </label>
      <label className="block text-sm font-medium text-muted">
        Goal
        <input value={goal} onChange={(e) => setGoal(e.target.value)} className={`${input} mt-1`} maxLength={LIMITS.goalChars} placeholder="What you want to be able to do at the end" />
      </label>
      <label className="block text-sm font-medium text-muted">
        Weeks
        <input type="number" inputMode="numeric" min={1} max={LIMITS.ownWeeks} value={weeks} onChange={(e) => setWeeks(e.target.value)} className={`${input} mt-1 max-w-[8rem]`} />
      </label>
      <label className="block text-sm font-medium text-muted">
        Tasks, one per line
        <textarea
          value={tasks}
          onChange={(e) => setTasks(e.target.value)}
          rows={6}
          className="mt-1 block w-full rounded-xl border border-line bg-paper p-3 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          placeholder={"Bake one loaf, timing each step (3 hours)\nRead about hydration (20 minutes)"}
        />
        <span className="mt-1 block text-xs text-faint">One list repeats every week. For different weeks, leave a blank line between each week&rsquo;s tasks. Up to {LIMITS.ownTasks} tasks a week, {LIMITS.taskChars} characters each.</span>
      </label>
      {err && (
        <p className="text-sm text-accent-text" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className={primary}>
        Add and start it today
      </button>
    </form>
  );
}

/* ---------------- the page ---------------- */

export function LearningPathsView() {
  const store = useStore();
  const [today, setToday] = useState(() => ymd(new Date()));
  // a new day while the page stays open (or comes back from the background)
  useEffect(() => {
    const check = () => setToday(ymd(new Date()));
    const onVis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", check);
    const id = window.setInterval(check, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", check);
      window.clearInterval(id);
    };
  }, []);
  const [open, setOpen] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const full = useRef<HTMLElement>(null);

  const all = useMemo(() => PATHS.concat(ownPaths(store)), [store]);
  const mine = useMemo(() => all.filter((p) => !!enrolmentOf(store, p.id)), [all, store]);
  const n = todayCount(store);
  const picks = useMemo(() => todayPicks(store, mine, today, n), [store, mine, today, n]);
  const streak = useMemo(() => streaks(store, today, all), [store, today, all]);

  // remember a badge once met (kept and synced with the lab's badges, even if ticks are cleared later)
  useEffect(() => {
    const fresh = badgesMet(store, all, today).filter((id) => !store[id]);
    if (fresh.length) rememberEarned(fresh);
  }, [store, all, today]);

  // bring the full path into view when one is opened
  const [openTick, setOpenTick] = useState(0);
  useEffect(() => {
    if (openTick) full.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }, [openTick]);
  const openPath = (id: string) => {
    setOpen(id);
    setOpenTick((t) => t + 1);
  };
  const stopPath = (p: LearningPath) => {
    const msg = p.own ? `Delete "${p.name}" with its ticks and notes?` : `Stop "${p.name}"? Your ticks and notes stay, so you can pick it up again.`;
    if (!window.confirm(msg)) return;
    const changes: Record<string, string | null> = { [KEYS.on(p.id)]: null };
    if (p.own) {
      changes[KEYS.own(p.id)] = null;
      for (const k of Object.keys(store)) if (k.indexOf(`lp:t:${p.id}:`) === 0 || k.indexOf(`lp:n:${p.id}:`) === 0) changes[k] = null;
      if (open === p.id) setOpen(null);
    }
    setLabEntries(changes);
  };
  const openP = open ? all.find((p) => p.id === open) ?? null : null;

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">My learning paths</h1>
          <p className="text-muted">
            A few things at a time, one week at a time. Choose your paths, and each one shows just this week. Today picks a short list across them, so you
            always know what to do next.
          </p>
        </header>

        {/* streak and badges */}
        <section aria-label="Streak and badges" className={`${card} space-y-3`}>
          <p className="text-ink">
            <span className="text-2xl font-semibold">{streak.current}</span>{" "}
            {streak.current === 1 ? "week" : "weeks"} in a row with something ticked
            {streak.best > streak.current && <span className="text-sm text-muted"> (best: {streak.best})</span>}
          </p>
          <ul className="flex flex-wrap gap-2">
            {LEARNING_BADGES.map((b) => {
              const got = store[b.id];
              return (
                <li key={b.id} title={b.how} className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm ${got ? "border-accent bg-accent-soft text-ink" : "border-line text-faint"}`}>
                  <span aria-hidden className={got ? "" : "opacity-40 grayscale"}>
                    {b.icon}
                  </span>
                  <span>
                    {b.name}
                    <span className="sr-only">{got ? `, earned ${got}` : `, not yet: ${b.how}`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* today */}
        <section aria-labelledby="lp-today" className={`${card} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="lp-today" className="font-serif text-2xl font-semibold text-ink">
              Today
            </h2>
            <div role="group" aria-label="How many tasks today" className="flex gap-1">
              {[1, 2, 3].map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={n === k}
                  onClick={() => setLabEntries({ [KEYS.today]: String(k) })}
                  className={`min-h-11 min-w-11 rounded-xl border text-sm font-medium ${n === k ? "border-accent bg-accent text-accent-ink" : "border-line bg-raised text-ink"}`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
          {!mine.length ? (
            <p className="text-muted">Choose a path below to get started.</p>
          ) : !picks.length ? (
            <p className="text-muted">Everything in this week&rsquo;s focus is ticked. Rest, or look ahead in a path.</p>
          ) : (
            <ul className="space-y-1">
              {picks.map((x) => (
                <li key={`${x.pid}-${x.s}-${x.w}-${x.t}`}>
                  <Tick on={false} onChange={() => setLabEntries({ [KEYS.tick(x.pid, x.s, x.w, x.t)]: today })}>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{x.path}</span>
                    {x.text}
                  </Tick>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* this week, per path */}
        {mine.length > 0 && (
          <section aria-labelledby="lp-week" className="space-y-4">
            <h2 id="lp-week" className="font-serif text-2xl font-semibold text-ink">
              This week
            </h2>
            {mine.map((p) => {
              const e = enrolmentOf(store, p.id)!;
              const st = standing(store, p, e, today);
              const r = st.weeks[st.focus];
              const c = pathCounts(store, p);
              return (
                <article key={p.id} className={`${card} space-y-3`}>
                  <div className="flex items-start gap-3">
                    <Ring done={c.done} total={c.total} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-semibold text-ink">
                        <span aria-hidden>{p.icon} </span>
                        {p.name}
                      </h3>
                      <p className="text-sm text-muted">{weekLabel(p, r, st.weeks.length)}</p>
                      <p className="text-sm text-faint">
                        {PACES[e.pace].name} pace · {scheduleLine(st, e.start)}
                      </p>
                    </div>
                  </div>
                  <p className="font-medium text-ink">This week: {r.week.title}</p>
                  <WeekBody p={p} r={r} store={store} today={today} />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={button} onClick={() => openPath(p.id)}>
                      Open the full path
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* the full path */}
        {openP && (
          <section ref={full} aria-labelledby="lp-full" className={`${card} scroll-mt-16 space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 id="lp-full" className="font-serif text-2xl font-semibold text-ink">
                <span aria-hidden>{openP.icon} </span>
                {openP.name}
              </h2>
              <button type="button" className={button} onClick={() => setOpen(null)}>
                Close
              </button>
            </div>
            {openP.goal && (
              <p className="text-ink">
                <span className="font-semibold">Goal: </span>
                {openP.goal}
              </p>
            )}
            {openP.notice && <p className="text-sm text-muted">{openP.notice}</p>}
            {openP.materials.length > 0 && (
              <details className="rounded-xl border border-line bg-paper p-3">
                <summary className="min-h-11 cursor-pointer py-2 font-medium text-ink">Free materials ({openP.materials.length})</summary>
                <ul className="mt-2 space-y-3">
                  {openP.materials.map((m) => (
                    <li key={m.url + m.title}>
                      <a href={m.url} target="_blank" rel="noopener noreferrer" className="font-medium text-accent-text underline underline-offset-2">
                        {m.title}
                      </a>
                      <p className="text-sm text-muted">{m.why}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <StoryReaderSection p={openP} store={store} today={today} />
            {openP.stages.map((stage, s) => {
              const refs = weeksOf(openP).filter((r) => r.s === s);
              const e = enrolmentOf(store, openP.id);
              return (
                <div key={s} className="space-y-2">
                  <h3 className="text-lg font-semibold text-ink">
                    {openP.stages.length > 1 ? `Stage ${s + 1}: ` : ""}
                    {stage.title}{" "}
                    <span className="text-sm font-normal text-muted">
                      ({refs.length} week{refs.length > 1 ? "s" : ""}
                      {e && e.pace === "accelerated" ? `, about ${calendarWeeks(refs.length, "accelerated")} at the accelerated pace` : ""})
                    </span>
                  </h3>
                  {refs.map((r) => {
                    const done = r.week.tasks.filter((_, t) => !!store[KEYS.tick(openP.id, r.s, r.w, t)]).length;
                    return (
                      <details key={r.n} className="rounded-xl border border-line bg-paper px-3">
                        <summary className="flex min-h-11 cursor-pointer items-center gap-2 py-2 text-ink">
                          <span className="flex-1">
                            Week {r.n + 1}: {r.week.title}
                          </span>
                          <span className="text-sm text-muted">
                            {done}/{r.week.tasks.length}
                          </span>
                        </summary>
                        <div className="pb-3">
                          <WeekBody p={openP} r={r} store={store} today={today} />
                        </div>
                      </details>
                    );
                  })}
                </div>
              );
            })}
          </section>
        )}

        {/* choose paths */}
        <section aria-labelledby="lp-paths" className="space-y-4">
          <h2 id="lp-paths" className="font-serif text-2xl font-semibold text-ink">
            My paths
          </h2>
          <ul className="space-y-3">
            {all.map((p) => {
              const e = enrolmentOf(store, p.id);
              const c = pathCounts(store, p);
              const weeks = weeksOf(p).length;
              return (
                <li key={p.id} className={`${card} space-y-3`}>
                  <div className="flex items-start gap-3">
                    {e ? <Ring done={c.done} total={c.total} /> : <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center text-2xl">{p.icon}</span>}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-ink">
                        {p.name}
                        {p.suggested && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted">Suggested</span>}
                        {p.own && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted">Yours</span>}
                      </h3>
                      {p.goal && <p className="text-sm text-muted">{p.goal}</p>}
                      {p.notice && <p className="text-xs text-faint">{p.notice}</p>}
                      <p className="text-xs text-faint">
                        {p.stages.length > 1 ? `${p.stages.length} stages, ` : ""}
                        {weeks} week{weeks > 1 ? "s" : ""} at the standard pace
                        {e ? ` · on it: ${PACES[e.pace].name.toLowerCase()} pace, from ${e.start}` : ""}
                      </p>
                    </div>
                  </div>
                  {starting === p.id ? (
                    <StartForm key={p.id} p={p} today={today} current={e ?? undefined} onDone={() => setStarting(null)} />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {e ? (
                        <>
                          <button type="button" className={button} onClick={() => openPath(p.id)}>
                            Open
                          </button>
                          <button type="button" className={button} onClick={() => setStarting(p.id)}>
                            Pace and start date
                          </button>
                          <button type="button" className={button} onClick={() => stopPath(p)}>
                            {p.own ? "Delete" : "Stop"}
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className={primary} onClick={() => setStarting(p.id)}>
                            Start this path
                          </button>
                          <button type="button" className={button} onClick={() => openPath(p.id)}>
                            Look inside
                          </button>
                          {p.own && (
                            <button type="button" className={button} onClick={() => stopPath(p)}>
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* add your own */}
        <section aria-labelledby="lp-own" className={`${card} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="lp-own" className="font-serif text-2xl font-semibold text-ink">
              Add your own path
            </h2>
            {!adding && (
              <button type="button" className={button} onClick={() => setAdding(true)}>
                Add a path
              </button>
            )}
          </div>
          {adding ? (
            <OwnForm
              today={today}
              onDone={() => {
                setAdding(false);
              }}
            />
          ) : (
            <p className="text-sm text-muted">Anything you want to learn: a name, a goal, how many weeks and the tasks. It shows up with the others.</p>
          )}
        </section>

        <p className="text-xs text-faint">
          Your paths, ticks and notes are kept on this device with the lab&rsquo;s badges, and go to your other devices when sync is on. Links open other free
          sites in a new tab.
        </p>
      </div>
    </main>
  );
}
