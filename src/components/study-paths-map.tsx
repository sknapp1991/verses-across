"use client";
/**
 * The map of all study paths (my brother, hub 1f114941: "a converging of all paths to the center"): every path a trail
 * coming in from its card at the edge and meeting the others at one lit centre, the lamp, with Psalm 119:105 under it.
 * Each trail carries its own stones, lit by your progress, and a small cairn after each week.
 *
 * Desktop (lg and up): the trails round the light, the drawing sized to fit the space it's given. Phones: the cards
 * stacked down the right, each trail running down its own lane and into the light at the bottom. Both are drawn; CSS
 * shows one, so nothing changes after hydration. The geometry is lib/path-converge.ts (tested).
 *
 * The cards are the real buttons, in the paths' order; the drawing is aria-hidden. Choosing one "walks in": a short
 * zoom toward its trail (paths-zoom in globals.css, none with reduced motion), then the path itself. Coming back out
 * (`from`: the path you were on), the map zooms out from that trail.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { convergeDown, convergeRadial, type ConvergeMap } from "@/lib/path-converge";
import { Cairn, GlowDef, Lamp, Pebble, TrailBand } from "./trail-art";

export type MapItem = {
  id: string;
  title: string;
  /** "20 lessons · 7 of 20 lit" */
  meta: string;
  /** "Start", "Continue: Day 8", "Look back" */
  action: string;
  sizes: number[];
  isDone: (n: number) => boolean;
};

const reduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
/** A layout effect in the browser (measured before the first paint), a plain effect on the server (no warning). */
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
/** Smaller than this, the desktop map stops shrinking and scrolls instead (the cards' text stays readable). */
const MIN_K = 0.75;

function MapDrawing({ m, items, glow }: { m: ConvergeMap; items: MapItem[]; glow: string }) {
  const radial = m.width > 500;
  const band = radial ? 7 : 6;
  return (
    <svg aria-hidden focusable="false" viewBox={`0 0 ${m.width} ${m.height}`} width={m.width} height={m.height} className="absolute inset-0 block">
      <defs>
        <GlowDef id={glow} />
      </defs>
      <circle cx={m.centre.x} cy={m.centre.y} r={radial ? 110 : 80} fill={`url(#${glow})`} opacity={0.75} />
      {m.trails.map((t) => {
        const it = items[t.i];
        let n = 0;
        const weekLit = it.sizes.map((count) => {
          let all = count > 0;
          for (let d = 0; d < count; d++) if (!it.isDone(++n)) all = false;
          return all;
        });
        const allLit = weekLit.length > 0 && weekLit.every(Boolean);
        return (
          <g key={it.id}>
            <TrailBand d={t.d} prints={t.footfalls} band={band} lit={allLit} />
            {t.cairns.map((c) => (
              <Cairn key={`c${c.w}`} x={c.x} y={c.y} lit={weekLit[c.w]} s={radial ? 0.36 : 0.32} />
            ))}
            {t.stones.map((s) => {
              const on = it.isDone(s.n);
              return (
                <g key={s.n}>
                  {on && <circle cx={s.x} cy={s.y} r={9} fill={`url(#${glow})`} opacity={0.6} />}
                  <Pebble x={s.x} y={s.y} rx={radial ? 5 : 4.6} ry={radial ? 3.9 : 3.6} lit={on} />
                </g>
              );
            })}
          </g>
        );
      })}
      <Lamp x={m.centre.x} y={m.centre.y} glow={glow} s={radial ? 2.4 : 2} />
    </svg>
  );
}

function Cards({ m, items, choose, compact, refs }: { m: ConvergeMap; items: MapItem[]; choose: (i: number) => void; compact: boolean; refs: React.RefObject<(HTMLButtonElement | null)[]> }) {
  return (
    <>
      {m.trails.map((t) => {
        const it = items[t.i];
        return (
          <button
            key={it.id}
            ref={(el) => {
              refs.current[t.i] = el;
            }}
            type="button"
            onClick={() => choose(t.i)}
            className="absolute flex flex-col justify-center gap-1 rounded-xl border border-line bg-panel px-4 py-3 text-left shadow-sm hover:border-accent hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            style={{ left: t.card.x, top: t.card.y, width: t.card.w, height: t.card.h }}
          >
            <span className={`block font-serif font-semibold leading-snug text-ink ${compact ? "text-base" : "text-lg"}`}>{it.title}</span>
            <span className="block text-xs text-muted">{it.meta}</span>
            <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-ink">
              {it.action} <span aria-hidden>→</span>
            </span>
          </button>
        );
      })}
    </>
  );
}

const Caption = ({ m, wide }: { m: ConvergeMap; wide: boolean }) => (
  <p
    className="pointer-events-none absolute -translate-x-1/2 text-center font-serif text-sm italic leading-snug text-muted"
    style={{ left: m.centre.x, top: m.centre.y + (wide ? 58 : 46), width: wide ? 272 : 256 }}
  >
    &ldquo;Thy word is a lamp unto my feet, and a light unto my path.&rdquo;
    <span className="mt-0.5 block font-sans text-xs not-italic text-faint">Psalm 119:105</span>
  </p>
);

/**
 * The drawing at its own design size (the cards and caption in pixels on it), scaled as a whole by `k`, inside a box
 * of the scaled size; the zoom (walking in, coming back out) is on that box.
 */
function Scaled({ m, k, zoom, origin, children }: { m: ConvergeMap; k: number | null; zoom: number | null; origin: number | null; children: React.ReactNode }) {
  const o = origin !== null ? m.trails[origin] : null;
  return (
    <div
      className="paths-zoom relative shrink-0"
      style={{
        width: m.width * (k ?? 1),
        height: m.height * (k ?? 1),
        // (hidden until measured: no first frame at the wrong size)
        visibility: k === null ? "hidden" : undefined,
        transform: zoom !== null ? "scale(2.2)" : "scale(1)",
        // the zoom stays aimed at the trail walked into or come back from, both ways
        transformOrigin: o ? `${pct(o.focus.x, m.width)} ${pct(o.focus.y, m.height)}` : "50% 50%",
        opacity: zoom !== null ? 0 : 1,
      }}
    >
      <div className="absolute top-0 left-0" style={{ width: m.width, height: m.height, transform: `scale(${k ?? 1})`, transformOrigin: "0 0" }}>
        {children}
      </div>
    </div>
  );
}

export function StudyPathsMap({ items, onChoose, from }: { items: MapItem[]; onChoose: (id: string) => void; from: string | null }) {
  const sizes = items.map((x) => x.sizes);
  const wide = convergeRadial(sizes);
  const tall = convergeDown(sizes);
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "");
  // the zoom: toward a trail while walking in; from a trail while coming back out (then eased back to the whole map)
  const fromI = from ? items.findIndex((x) => x.id === from) : -1;
  const [zoom, setZoom] = useState<number | null>(() => (fromI >= 0 && !reduced() ? fromI : null));
  const [origin, setOrigin] = useState<number | null>(fromI >= 0 ? fromI : null);
  const [walking, setWalking] = useState(false);
  const wideCards = useRef<(HTMLButtonElement | null)[]>([]);
  const tallCards = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    // back from a path: its card takes focus (the hidden layout's card can't, so the one on screen does)
    if (fromI >= 0) {
      wideCards.current[fromI]?.focus({ preventScroll: true });
      tallCards.current[fromI]?.focus();
    }
    if (zoom === null || walking) return;
    // coming back out: two frames at the zoomed-in place, then the transition back to the whole map
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setZoom(null));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
    // (only on arriving)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const choose = (i: number) => {
    if (walking) return;
    if (reduced()) return onChoose(items[i].id);
    setWalking(true);
    setOrigin(i);
    setZoom(i);
    timer.current = window.setTimeout(() => onChoose(items[i].id), 380);
  };

  // each layout's scale, measured before the first paint: the desktop fits its box (not below MIN_K: then it
  // scrolls), the phone fits the width
  const fit = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [kWide, setKWide] = useState<number | null>(null);
  const [kTall, setKTall] = useState<number | null>(null);
  useIsoLayoutEffect(() => {
    const measure = () => {
      const f = fit.current;
      if (f && f.clientWidth > 0) setKWide(Math.max(MIN_K, Math.min(1.25, f.clientWidth / wide.width, f.clientHeight / wide.height)));
      const t = strip.current;
      if (t && t.clientWidth > 0) setKTall(Math.min(1.3, t.clientWidth / tall.width));
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    if (fit.current) ro?.observe(fit.current);
    if (strip.current) ro?.observe(strip.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [wide.width, wide.height, tall.width]);

  return (
    <div className={`lg:flex lg:min-h-0 lg:flex-1 lg:flex-col ${walking ? "pointer-events-none" : ""}`}>
      {/* desktop: round the light (scrolls if the window is too small for it) */}
      <div ref={fit} className="hidden min-h-0 flex-1 overflow-auto lg:flex">
        <div className="m-auto">
          <Scaled m={wide} k={kWide} zoom={zoom} origin={origin}>
            <MapDrawing m={wide} items={items} glow={`${uid}-w`} />
            <Caption m={wide} wide />
            <Cards m={wide} items={items} choose={choose} compact={wide.compact} refs={wideCards} />
          </Scaled>
        </div>
      </div>
      {/* phones: down the screen to the light */}
      <div ref={strip} className="mx-auto w-full max-w-md overflow-hidden lg:hidden">
        <Scaled m={tall} k={kTall} zoom={zoom} origin={origin}>
          <MapDrawing m={tall} items={items} glow={`${uid}-t`} />
          <Caption m={tall} wide={false} />
          <Cards m={tall} items={items} choose={choose} compact={false} refs={tallCards} />
        </Scaled>
      </div>
    </div>
  );
}
