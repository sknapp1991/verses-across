"use client";
/**
 * The Study paths landing (Study lab v3, docs/study-lab-design-v3.md 5.1; my brother, hub 4b59c69a, Dec 24: "i liked the
 * heat map zones... very unclear where to start. or the numbers of the path. hovering over something didnt do anything...
 * a box in the lower left... no real cohesion. Lets simplify how it all works").
 *
 * The shared tool page (lab/tool-shell.tsx): Start here (pick a path, start lesson 1, follow the map), then the heat
 * map with a card a path under it, and beside it one panel: the path's lessons in order, the current one marked, "Lesson
 * 3 of 20 · Mercy path" and one Start or Continue button. On a phone the panel is a sheet at the bottom. Pointing at a
 * lesson lights its pins; pointing at (or tapping) a pin or a glow lights its lessons.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { REGION_BY_ID, SURE_WORD } from "@/lib/study-geo";
import { ToolShell, type StartStep } from "./lab/tool-shell";
import { StudyWorldMap, lessonsText, nextLesson, pathTone, placesOfPaths, shortName, type MapItem, type Picked } from "./study-world-map";

const totalOf = (it: MapItem) => it.sizes.reduce((a, b) => a + b, 0);
const doneOf = (it: MapItem) => {
  let n = 0;
  for (let i = 1; i <= totalOf(it); i++) if (it.isDone(i)) n++;
  return n;
};
/** "Creation across traditions" -> "Creation path"; "The Word" -> "The Word path". */
const pathName = (it: MapItem) => `${shortName(it.title)} path`;

export function StudyPathsLanding({
  items,
  started,
  from,
  parts,
  blurbs,
  spot,
  footer,
  onStart,
  onOpen,
  onOverview,
}: {
  items: MapItem[];
  /** Paths begun and not finished (the first is shown on arriving). */
  started: string[];
  /** The path just left. */
  from: string | null;
  /** Each path's part titles. */
  parts: Record<string, string[]>;
  blurbs: Record<string, string>;
  spot: string;
  footer: ReactNode;
  /** Begin a path at lesson 1. */
  onStart: (id: string) => void;
  /** Open a path where you are in it, or at a lesson. */
  onOpen: (id: string, lesson?: number) => void;
  /** A path's overview (its parts, its plants). */
  onOverview: (id: string) => void;
}) {
  // your choice ("" = all paths); until you make one: the path you came from, else one you're on
  const [choice, setChoice] = useState<string | null>(null);
  const sel = choice ?? (from && items.some((x) => x.id === from) ? from : (started[0] ?? ""));
  const it = items.find((x) => x.id === sel) ?? null;

  const [picked, setPicked] = useState<Picked>(null);
  const [overPlaces, setOverPlaces] = useState<string[] | null>(null); // pointed at on the map
  const [overLesson, setOverLesson] = useState<number | null>(null); // pointed at in the panel
  const [overCard, setOverCard] = useState("");
  const [sheet, setSheet] = useState(false); // the phone's sheet, opened up

  const all = useMemo(() => placesOfPaths(items), [items]);
  const pickedPlaces = useMemo(
    () => (!picked ? [] : all.filter((e) => (picked.kind === "place" ? e.place.id === picked.id : e.place.region === picked.id))),
    [picked, all],
  );
  const shownPlaces = overPlaces ?? pickedPlaces.map((e) => e.place.id);
  const has = (x: MapItem, ids: string[]) => x.stops.filter((s) => ids.indexOf(s.place.id) >= 0);
  const litPlaces = overLesson && it ? it.stops.filter((s) => s.lessons.indexOf(overLesson) >= 0).map((s) => s.place.id) : shownPlaces;
  const litLessons = new Set<number>(overLesson ? [overLesson] : it ? has(it, shownPlaces).reduce<number[]>((a, s) => a.concat(s.lessons), []) : []);

  const choose = (id: string) => {
    setChoice(id);
    setPicked(null);
    setOverLesson(null);
    setSheet(false);
  };
  const pick = (p: Picked) => {
    setPicked(p);
    if (p) setSheet(true);
  };

  // the path the Start/Continue buttons mean: the chosen one, else one you're on, else the first
  const first = it ?? items.find((x) => x.id === started[0]) ?? items[0];
  const go = (x: MapItem) => (x.state === "new" ? onStart(x.id) : onOpen(x.id));

  const steps: StartStep[] = [
    {
      label: "Pick a path",
      hint: it ? `${pathName(it)} chosen` : `${items.length} to choose from`,
      onClick: () => document.querySelector<HTMLElement>("#paths-list button")?.focus(),
    },
    {
      label: first?.action ?? "Start lesson 1",
      hint: first ? pathName(first) : undefined,
      onClick: () => first && go(first),
    },
    { label: "Follow the map", hint: "Pins are lessons", href: "#paths-map" },
  ];

  // the list follows: to the next lesson when the path or the sheet changes, to the first lit row when the map is
  // pointed at or picked (and it stays there after). Only the list scrolls.
  const list = useRef<HTMLDivElement>(null);
  const want = it ? (litLessons.size && !overLesson ? Math.min(...Array.from(litLessons)) : null) : null;
  const rest = it ? nextLesson(it) : null;
  const show = (n: number | null) => {
    const box = list.current;
    const row = box && n ? box.querySelector<HTMLElement>(`[data-lesson="${n}"]`) : null;
    if (!box || !row || !box.clientHeight) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight > box.clientHeight) box.scrollTop += top - box.clientHeight / 3;
  };
  useEffect(() => show(rest), [rest, sel, sheet]);
  useEffect(() => show(want), [want, sel, sheet]);

  const shownSheet = !!it || !!picked;
  const big = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 font-semibold";
  const link = "min-h-11 text-sm text-accent hover:underline lg:min-h-9";

  /* ---- what was picked on the map ---- */
  const pickedPaths = items.map((x) => ({ x, stops: has(x, pickedPlaces.map((e) => e.place.id)) })).filter((p) => p.stops.length && (!it || p.x.id === it.id));
  const head = picked ? (picked.kind === "region" ? REGION_BY_ID[picked.id] : pickedPlaces[0]?.place) : null;
  const info = picked && head && (
    <section aria-label={`${head.name}: its readings and lessons`} className="max-h-[30vh] overflow-y-auto border-b border-line bg-raised px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-serif text-lg font-semibold leading-tight text-ink">{head.name}</h3>
        <button type="button" aria-label="Close" onClick={() => setPicked(null)} className="-mt-2 -mr-2 h-11 w-11 shrink-0 text-xl text-muted hover:text-ink">
          ×
        </button>
      </div>
      <p className="text-xs text-muted">{"who" in head ? head.who : [REGION_BY_ID[head.region].name, head.start].filter(Boolean).join(" · ")}</p>
      {picked.kind === "place" &&
        pickedPaths.map(({ x, stops }) =>
          stops.map((s) =>
            s.pins.map((pn) => (
              <p key={`${x.id}-${pn.why}`} className="mt-1.5 text-sm leading-snug text-ink">
                {pn.why}
                {pn.sure < 2 && <span className="sm-sure"> ({SURE_WORD[pn.sure]})</span>}
              </p>
            )),
          ),
        )}
      {it ? (
        <p className="mt-1.5 text-sm text-muted">
          {pickedPaths.length ? `Lit below: ${lessonsText(Array.from(litOf(pickedPaths[0].stops)))}` : "This path has no lesson here."}
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {pickedPaths.map(({ x, stops }) => {
            const ns = litOf(stops);
            return (
              <li key={x.id} className={pathTone(items, x.id)}>
                <button type="button" onClick={() => choose(x.id)} className="flex min-h-11 w-full items-center gap-2 text-left text-sm text-ink hover:underline">
                  <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: "var(--path-c)" }} />
                  <span>
                    <span className="font-semibold">{pathName(x)}</span>: {ns.length} {ns.length === 1 ? "lesson" : "lessons"} here →
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  /* ---- the panel: where you are, the one button, the lessons ---- */
  let panel: ReactNode;
  if (it) {
    const total = totalOf(it);
    const done = doneOf(it);
    const cur = nextLesson(it);
    let n = 0;
    panel = (
      <>
        <div className="space-y-2 border-b border-line px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold leading-snug text-ink">{cur ? `Lesson ${cur} of ${total}` : `All ${total} lessons done`} · {pathName(it)}</h2>
            <button type="button" onClick={() => setSheet(!sheet)} aria-expanded={sheet} aria-controls="paths-panel-body" className="min-h-11 shrink-0 text-sm font-medium text-accent lg:hidden">
              {sheet ? "Fold ▾" : "Lessons ▴"}
            </button>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Lessons done" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            <div className="h-full rounded-full" style={{ width: `${total ? (done / total) * 100 : 0}%`, background: "var(--path-c)" }} />
          </div>
          <button type="button" onClick={() => go(it)} className={big} style={{ background: "var(--path-c)", color: "var(--path-ink)" }}>
            {it.action} <span aria-hidden>→</span>
          </button>
          <div className={`${sheet ? "flex" : "hidden lg:flex"} items-center justify-between gap-3`}>
            <button type="button" onClick={() => onOverview(it.id)} className={link}>
              About this path
            </button>
            <button type="button" onClick={() => choose("")} className={link}>
              Show all paths
            </button>
          </div>
        </div>
        {/* what was picked stays put above the list; always there, so a new pick is announced */}
        <div role="status" className={`${sheet ? "block" : "hidden"} shrink-0 lg:block`}>
          {info}
        </div>
        <div id="paths-panel-body" ref={list} className={`${sheet ? "block" : "hidden"} min-h-0 flex-1 overflow-y-auto overscroll-contain lg:block`}>
          {it.sizes.map((size, w) => (
            <section key={w} className="px-2 py-2">
              <h3 className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-faint">
                Part {w + 1} · {parts[it.id]?.[w]}
              </h3>
              <ol>
                {Array.from({ length: size }, () => {
                  const k = ++n;
                  const ok = it.isDone(k);
                  const here = k === cur;
                  const lit = litLessons.has(k);
                  const places = it.stops.filter((s) => s.lessons.indexOf(k) >= 0).map((s) => s.place.name.replace(/ \(.*\)$/, ""));
                  return (
                    <li key={k} data-lesson={k}>
                      <button
                        type="button"
                        onClick={() => onOpen(it.id, k)}
                        onMouseEnter={() => setOverLesson(k)}
                        onMouseLeave={() => setOverLesson(null)}
                        onFocus={() => setOverLesson(k)}
                        onBlur={() => setOverLesson(null)}
                        aria-current={here ? "step" : undefined}
                        data-lit={lit || undefined}
                        className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left outline-none transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${lit ? "bg-raised" : ""}`}
                        style={{ boxShadow: lit ? "inset 3px 0 0 var(--path-c)" : undefined }}
                      >
                        <span
                          aria-hidden
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums"
                          style={{ borderColor: "var(--path-c)", ...(ok || here ? { background: "var(--path-c)", color: "var(--path-ink)" } : { color: "var(--ink)" }) }}
                        >
                          {k}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block leading-snug text-ink ${here ? "font-semibold" : ""}`}>
                            <span className="sr-only">Lesson {k}: </span>
                            {it.lessonTitles[k - 1]}
                          </span>
                          <span className="block truncate text-xs text-faint">
                            {here ? "You are here · " : ""}
                            {places.join(" · ")}
                          </span>
                        </span>
                        <span aria-hidden className="text-faint">
                          {ok ? "✓" : "›"}
                        </span>
                        {ok && <span className="sr-only"> (done)</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      </>
    );
  } else {
    panel = (
      <>
        <div className="space-y-2 px-4 py-3">
          <h2 className="font-serif text-lg font-semibold text-ink">Pick a path to begin</h2>
          <p className="text-sm text-muted">The glows are where the readings come from; the brighter, the more lessons. Choose a path to see its lessons numbered on the map.</p>
          {first && (
            <button type="button" onClick={() => go(first)} className={`${big} bg-accent text-accent-ink`}>
              {first.state === "new" ? `Start with ${shortName(first.title)}` : `${first.action} · ${shortName(first.title)}`} <span aria-hidden>→</span>
            </button>
          )}
        </div>
        <div role="status" className="shrink-0">
          {info}
        </div>
      </>
    );
  }

  return (
    <ToolShell
      kicker="Study paths"
      title="Read across traditions"
      lede="One lesson at a time: a few short readings, a short note, one question."
      painting="/study-paths"
      about={
        <div className="space-y-2 text-sm text-muted">
          <p>
            Each path is a set of lessons to do at your own pace: a few short readings from different traditions, a note on why
            they sit together, and one question to think over. Each part ends at a waymark with a question for a study group.
          </p>
          <p>The notes compare; they do not rank. Every text is shown exactly as written, in its own words.</p>
        </div>
      }
      steps={steps}
      spot={spot}
      compact
    >
      <div>
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-3">
            <section id="paths-map" tabIndex={-1} aria-label="The map of the paths" className="scroll-mt-24 outline-none">
              <StudyWorldMap
                items={items}
                sel={sel}
                preview={overCard}
                litPlaces={litPlaces}
                litLesson={overLesson ?? undefined}
                picked={picked}
                onPick={pick}
                onPoint={setOverPlaces}
              />
            </section>
            <ul id="paths-list" aria-label="Paths" className="grid scroll-mt-24 grid-cols-2 gap-2 sm:grid-cols-4">
              {items.map((x) => {
                const total = totalOf(x);
                const done = doneOf(x);
                const on = x.id === sel;
                const lit = !it && shownPlaces.length > 0 && has(x, shownPlaces).length > 0;
                return (
                  <li key={x.id} className={pathTone(items, x.id)}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => choose(on ? "" : x.id)}
                      onMouseEnter={() => setOverCard(x.id)}
                      onMouseLeave={() => setOverCard("")}
                      onFocus={() => setOverCard(x.id)}
                      onBlur={() => setOverCard("")}
                      className={`h-full min-h-16 w-full rounded-2xl px-3 py-2 text-left outline-none transition hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${on || lit ? "bg-raised" : "bg-panel"}`}
                      style={{ boxShadow: on ? "0 0 0 2px var(--path-c)" : undefined }}
                    >
                      <span aria-hidden className="mb-1.5 block h-1.5 w-10 rounded-full" style={{ background: "var(--path-c)" }} />
                      <span className="block font-serif font-semibold leading-snug text-ink">{shortName(x.title)}</span>
                      <span className="block text-xs text-muted">{done === total ? "All lessons done" : done > 0 ? `${done} of ${total} done` : `${total} lessons`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {it && <p className="text-sm text-muted">{blurbs[it.id]}</p>}
            <p className="sm-credit">Map: Natural Earth. Places are where each tradition began, or where its book is set or comes from; &ldquo;by tradition&rdquo; and &ldquo;approximate&rdquo; mark the less certain ones.</p>
            {/* the same in words: nothing depends on the map */}
            {it && (
              <details className="sm-places">
                <summary>
                  Where {shortName(it.title)} goes: {it.stops.length} places
                </summary>
                <ol>
                  {it.stops.map((s) => (
                    <li key={s.place.id}>
                      <span className="sm-places-name">{s.place.name}</span>, {REGION_BY_ID[s.place.region].name} &middot; {s.traditions.join(", ")} &middot; {lessonsText(s.lessons)}
                      {s.pins.map((pn) => (
                        <span key={pn.why} className="sm-places-why">
                          {pn.why}
                          {pn.sure < 2 ? ` (${SURE_WORD[pn.sure]})` : ""}
                        </span>
                      ))}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
          {/* beside the map on a desktop; a sheet at the bottom of a phone, once there is something to say */}
          <aside
            aria-label={it ? `${pathName(it)}: its lessons` : "Where to start"}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSheet(false);
                setPicked(null);
              }
            }}
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
            className={`${it ? pathTone(items, it.id) : ""} ${shownSheet ? "flex" : "hidden lg:flex"} fixed inset-x-0 bottom-0 z-40 max-h-[75vh] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-panel shadow-[0_-6px_24px_rgba(0,0,0,0.25)] lg:sticky lg:top-20 lg:bottom-auto lg:z-auto lg:max-h-[calc(100vh-6rem)] lg:self-start lg:rounded-2xl lg:border lg:shadow-none`}
          >
            {panel}
          </aside>
        </div>
        <div className="max-w-3xl">{footer}</div>
        {/* room for the phone's sheet, so it never covers the end of the page */}
        {shownSheet && <div aria-hidden className="h-44 lg:hidden" />}
      </div>
    </ToolShell>
  );
}

/** The lessons of some stops, in order, once each. */
function litOf(stops: { lessons: number[] }[]): number[] {
  return Array.from(new Set(stops.reduce<number[]>((a, s) => a.concat(s.lessons), []))).sort((a, b) => a - b);
}
