"use client";
/**
 * The Time and place stage (Study lab v3, docs/study-lab-design-v3.md 5.4; my brother, hub 8d67bf83): every map view
 * lays out the same way. On a computer (1024px and up) the map takes the middle at its full column width, and one panel
 * beside it holds the view's controls (`top`) and what it shows (`panel`), sticky, scrolling on its own. On a phone it
 * is one column in reading order: the controls, the map, then the rest (so a slider or a chapter picker sits above the
 * map it moves). The panel column is a plain wrapper with display: contents on a phone, so its two parts can sit either
 * side of the map; the labelled <section> inside it is always a real box (Safari 15 drops the region of an element
 * with display: contents). Sticky offsets clear the lab's sticky bar (about 94px: top-24, scroll-mt-28).
 *
 * StageTop: what the page wants at the top of every panel (a place found by search), set by the explorer.
 */
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";

/** Shown at the top of every view's panel (the explorer's "found" card), or nothing. */
export const StageTop = createContext<ReactNode>(null);

export function MapStage({ label, top, map, below, panel }: { label: string; top?: ReactNode; map: ReactNode; below?: ReactNode; panel?: ReactNode }) {
  const found = useContext(StageTop);
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div id="tp-stage" tabIndex={-1} className="order-2 min-w-0 scroll-mt-28 space-y-3 outline-none lg:order-none">
        {/* the map at most ~72% of the screen's height (4:3: its width at most 96vh) */}
        <div className="mx-auto w-full" style={{ maxWidth: "96vh" }}>
          {map}
        </div>
        {below}
      </div>
      <div className="contents lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-2xl lg:border lg:border-line lg:bg-panel lg:p-4">
        {top && <div className="order-1 min-w-0 space-y-3 lg:mb-4">{top}</div>}
        <section aria-label={label} className="order-3 min-w-0 space-y-5">
          {found}
          {panel}
        </section>
      </div>
    </div>
  );
}

/** The panel's heading: a kicker and a serif title, which takes the focus when a Start step opens the view (`view` names it). */
export function PanelTitle({ kicker, view, children, sub }: { kicker: string; view: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">{kicker}</p>
      <h2 id="tp-panel-title" data-view={view} tabIndex={-1} className="scroll-mt-24 font-serif text-2xl font-semibold leading-tight text-ink outline-none">
        {children}
      </h2>
      {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    </div>
  );
}

/** A quiet rule between the panel's parts (instead of a box round each). */
export function PanelRule() {
  return <span aria-hidden className="block h-px" style={{ background: "linear-gradient(to right, var(--line), transparent 80%)" }} />;
}

/**
 * Keeps a lit row in sight inside the panel when its pin is pointed at on the map: only the panel scrolls (never the
 * page), and only when the row is out of view.
 */
export function useRevealRow(id: string | null) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!id || id === last.current) return;
    last.current = id;
    const row = document.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(id)}"]`);
    let box = row?.parentElement ?? null;
    while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    if (!row || !box || box.tagName === "MAIN") return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight > box.clientHeight) box.scrollTop += top - box.clientHeight / 3;
  }, [id]);
}
