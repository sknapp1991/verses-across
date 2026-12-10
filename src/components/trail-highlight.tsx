"use client";
/**
 * The trail and the panel point at each other (my brother, hub 1f114941: "when i hover over each one, have the
 * corresponding stone on left side glow"): hovering or focusing a day's row (the week's days, the overview's weeks,
 * the day's "Day n") lights its stone on the trail, and hovering or focusing a stone or a cairn lights its row.
 *
 * Two contexts, so only what draws the highlight re-renders when it moves (the setter never changes). Highlights are
 * drawn without changing any size (no layout shift); a short fade, none with reduced motion (globals.css .trail-hl).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** A day (`n`, from 1) or a whole week (`w`, from 0) pointed at, or nothing. */
export type TrailHl = { n?: number; w?: number } | null;
type SetHl = (h: TrailHl | ((cur: TrailHl) => TrailHl)) => void;

const HlCtx = createContext<TrailHl>(null);
const SetCtx = createContext<SetHl>(() => {});

export function TrailHighlight({ children }: { children: ReactNode }) {
  const [hl, setHl] = useState<TrailHl>(null);
  return (
    <SetCtx.Provider value={setHl}>
      <HlCtx.Provider value={hl}>{children}</HlCtx.Provider>
    </SetCtx.Provider>
  );
}

export const useTrailHl = () => useContext(HlCtx);
/** The setter alone (it never changes, so a component that only points doesn't re-render as the highlight moves). */
export const useSetTrailHl = () => useContext(SetCtx);

const same = (a: TrailHl, b: TrailHl) => !!a && !!b && a.n === b.n && a.w === b.w;

/** Pointer and focus handlers that point at `target` while the pointer or focus is on the element. */
export function useHlHandlers(target: { n?: number; w?: number }) {
  const set = useContext(SetCtx);
  const { n, w } = target;
  return useMemo(() => {
    const me = { n, w };
    const on = () => set(me);
    const off = () => set((cur) => (same(cur, me) ? null : cur));
    return { onMouseEnter: on, onMouseLeave: off, onFocus: on, onBlur: off };
  }, [set, n, w]);
}

/** Whether day n (in week w) is pointed at: the day itself, or its whole week. */
export const dayLit = (hl: TrailHl, n: number, w?: number) => !!hl && (hl.n === n || (hl.w !== undefined && hl.w === w && hl.n === undefined));

/** The ring a row's day badge wears while its stone is pointed at (a shadow: no layout shift). */
export const HL_RING = "0 0 0 3px rgba(255, 180, 58, 0.5)";

/** A small piece of text or a wrapper that lights day n / week w while hovered or focused within (and shows when lit). */
export function HlSpan({ n, w, children, className }: { n?: number; w?: number; children: ReactNode; className?: string }) {
  const hl = useTrailHl();
  const h = useHlHandlers({ n, w });
  const lit = n !== undefined ? dayLit(hl, n) : !!hl && hl.w === w && hl.n === undefined;
  return (
    <span {...h} data-hl={lit || undefined} className={`trail-hl-text ${className ?? ""}`}>
      {children}
    </span>
  );
}

/** Clears the highlight when `k` changes (the row pointed at may be gone without a blur, e.g. after a click opened a day). */
export function HlReset({ k }: { k: string }) {
  const set = useContext(SetCtx);
  useEffect(() => set(null), [k, set]);
  return null;
}
