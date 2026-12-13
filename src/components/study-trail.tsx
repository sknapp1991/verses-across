"use client";
/**
 * Study paths v3's trail map (my brother, hub 67f64799: "This is a study 'path', so let's go with that theme"): the whole
 * path as a footpath of stepping stones, one a lesson, each part closed by a waymark (a cairn) that holds the part's study
 * group question. Lessons done are lit in the lamp's amber, the next lesson's stone breathes (still with reduced motion), and a
 * small lamp stands where you are ("Thy word is a lamp unto my feet, and a light unto my path", Psalm 119:105).
 *
 * The drawing is decoration (aria-hidden); every stone and cairn is a real button laid over it at the same spot, in
 * the trail's order, so Tab walks the path. `vertical`: the desktop's left column (scrolls inside itself); else the
 * phone's strip (scrolls sideways). Either keeps the lamp's stone in view, without smooth scrolling.
 * The geometry is lib/trail-map.ts (pure, tested by scripts/test-trail-map.mts); the colours are globals.css --trail-*.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { floraSpots, horizontalTrail, seedOf, stoneLabel, trailState, verticalTrail, type TrailGeo, type TrailState } from "@/lib/trail-map";
import { Cairn, GlowDef, Lamp, Pebble, PlantArt, TrailBand } from "./trail-art";
import { dayLit, useSetTrailHl, useTrailHl, type TrailHl } from "./trail-highlight";

type Props = {
  sizes: number[];
  dayTitles: string[];
  weekTitles: string[];
  isDone: (n: number) => boolean;
  /** the lesson to do next, the first not done (null: not started, or finished) */
  current: number | null;
  /** where the lamp stands: the day open, or the day waiting */
  here: number | null;
  /** the week whose cairn is open in the panel */
  week: number | null;
  onStone: (n: number) => void;
  onWaymark: (w: number) => void;
  vertical?: boolean;
  /** The path's id (its plants' places come from it) and the plants along its verge, in order. */
  pathId?: string;
  plants?: { id: string; name: string }[];
  /** The plant whose lesson is open. */
  plantOpen?: string | null;
  onPlant?: (id: string, from: HTMLElement) => void;
};

export function StudyTrail({
  sizes,
  dayTitles,
  weekTitles,
  isDone,
  current,
  here,
  week,
  onStone,
  onWaymark,
  vertical = false,
  pathId = "",
  plants = [],
  plantOpen = null,
  onPlant,
}: Props) {
  // the geometry and the plants' places, worked out again only when the path's shape changes (not on every hover)
  const sizesKey = sizes.join(",");
  const titlesKey = weekTitles.join("\n");
  const g: TrailGeo = useMemo(() => {
    const sz = sizesKey ? sizesKey.split(",").map(Number) : [];
    return vertical ? verticalTrail(sz, titlesKey ? titlesKey.split("\n") : []) : horizontalTrail(sz);
  }, [vertical, sizesKey, titlesKey]);
  const s: TrailState = trailState(sizes, isDone, current, here);
  const flora = useMemo(() => floraSpots(g, plants.length, seedOf(pathId)), [g, plants.length, pathId]);
  // the panel's row pointed at lights its stone (and the stone pointed at lights its row): trail-highlight.tsx
  const hl: TrailHl = useTrailHl();
  const setHl = useSetTrailHl();
  const point = (h: TrailHl) => ({
    onMouseEnter: () => setHl(h),
    onFocus: () => setHl(h),
    onMouseLeave: () => setHl((cur) => (cur && h && cur.n === h.n && cur.w === h.w ? null : cur)),
    onBlur: () => setHl((cur) => (cur && h && cur.n === h.n && cur.w === h.w ? null : cur)),
  });
  const weekHl = (w: number) => !!hl && hl.w === w && hl.n === undefined;
  const glow = `trail-glow-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const scroller = useRef<HTMLDivElement>(null);
  const hereBtn = useRef<HTMLButtonElement>(null);
  // the desktop column or the phone strip coming into view (a window resized past lg): find the lamp again
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const mq = typeof window.matchMedia === "function" ? window.matchMedia("(min-width: 64rem)") : null;
    if (!mq) return;
    const on = () => setShown((x) => x + 1);
    if (mq.addEventListener) mq.addEventListener("change", on);
    else mq.addListener(on); // (older Safari)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", on);
      else mq.removeListener(on);
    };
  }, []);

  // keep the lamp's stone in view (at once: no smooth scrolling, so reduced motion needs nothing more)
  useEffect(() => {
    const el = scroller.current;
    const b = hereBtn.current;
    if (!el || !b) return;
    if (vertical) {
      const top = b.offsetTop - el.clientHeight / 2;
      if (b.offsetTop < el.scrollTop + 40 || b.offsetTop > el.scrollTop + el.clientHeight - 40) el.scrollTop = Math.max(0, top);
    } else {
      const left = b.offsetLeft - el.clientWidth / 2;
      if (b.offsetLeft < el.scrollLeft + 40 || b.offsetLeft > el.scrollLeft + el.clientWidth - 40) el.scrollLeft = Math.max(0, left);
    }
  }, [here, vertical, shown]);

  // positions: a share of the drawing in the column (it scales to the column's width), pixels in the strip
  const pos = (x: number, y: number) => (vertical ? { left: `${(x / g.width) * 100}%`, top: `${(y / g.height) * 100}%` } : { left: x, top: y });
  const lampAt = here !== null ? g.stones[here - 1] : undefined;

  // One tab stop for the whole trail (a roving tabindex): ← → ↑ ↓ walk the stones and cairns in order, Home / End
  // jump to the ends, Enter or Space opens. The keys stop here, so the page's own ← / → (change the day) don't also run.
  const items = sizes.flatMap((_, w) => [...g.stones.filter((st) => st.w === w).map((st) => `s${st.n}`), ...(g.waymarks[w] ? [`w${w}`] : [])]);
  const [active, setActive] = useState<string | null>(null);
  const cur = active && items.includes(active) ? active : here !== null ? `s${here}` : (items[0] ?? null);
  const btns = useRef(new Map<string, HTMLButtonElement>());
  const onKey = (e: React.KeyboardEvent) => {
    const i = cur ? items.indexOf(cur) : -1;
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? Math.min(items.length - 1, i + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? Math.max(0, i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? items.length - 1
      : null;
    if (to === null || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    setActive(items[to]);
    btns.current.get(items[to])?.focus();
  };
  const reg = (k: string) => (el: HTMLButtonElement | null) => {
    if (el) btns.current.set(k, el);
    else btns.current.delete(k);
  };
  // the plants' own roving tab stop
  const [plantAt, setPlantAt] = useState(0);
  const plantBtns = useRef(new Map<number, HTMLButtonElement>());
  const onPlantKey = (e: React.KeyboardEvent) => {
    const last = flora.length - 1;
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? Math.min(last, plantAt + 1)
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? Math.max(0, plantAt - 1)
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (to === null || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    setPlantAt(to);
    plantBtns.current.get(to)?.focus();
  };
  const btn =
    "absolute z-10 -ml-[22px] -mt-[22px] h-11 w-11 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

  return (
    <div
      ref={scroller}
      data-no-swipe
      className={vertical ? "h-full overflow-y-auto overscroll-contain" : "overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:thin]"}
    >
      <div className="relative" style={vertical ? undefined : { width: g.width, height: g.height }}>
        <svg
          aria-hidden
          focusable="false"
          viewBox={`0 0 ${g.width} ${g.height}`}
          width={vertical ? "100%" : g.width}
          height={vertical ? undefined : g.height}
          className="block"
        >
          <defs>
            <GlowDef id={glow} />
          </defs>
          {/* the worn path: a soft verge, a clean band, even footfalls; an amber thread once the whole path is walked */}
          <TrailBand d={g.trail} prints={g.footfalls} band={vertical ? 13 : 10} lit={s.allLit} />

          {g.labels.map((l) => (
            // a halo in the page's colour, so the footpath or a plant behind a letter never blurs it
            <text
              key={l.w}
              x={l.x}
              y={l.y}
              textAnchor={l.anchor}
              style={{ fill: "var(--trail-ink)", stroke: "var(--paper)", strokeWidth: 3.5, strokeLinejoin: "round", paintOrder: "stroke" }}
            >
              {l.lines.map((line, i) => (
                <tspan
                  key={i}
                  x={l.x}
                  dy={i === 0 ? 0 : 14}
                  style={i === 0 ? { fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" } : { fontSize: 12.5, fontFamily: "var(--font-serif, Georgia, serif)" }}
                >
                  {line}
                </tspan>
              ))}
            </text>
          ))}

          {g.waymarks.map((m) => {
            const lit = s.waymarks[m.w]?.lit ?? false;
            return (
              <g key={`w${m.w}`}>
                {lit && <circle cx={m.x} cy={m.y} r={28} fill={`url(#${glow})`} opacity={0.6} />}
                <circle className="trail-hl" cx={m.x} cy={m.y - 4} r={30} fill={`url(#${glow})`} opacity={weekHl(m.w) ? 0.8 : 0} />
                {week === m.w && <circle cx={m.x} cy={m.y - 4} r={25} style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 2 }} />}
                <circle
                  className="trail-hl"
                  cx={m.x}
                  cy={m.y - 4}
                  r={week === m.w ? 28.5 : 25}
                  style={{ fill: "none", stroke: "var(--trail-lit-edge)", strokeWidth: 1.6, strokeDasharray: "3 3" }}
                  opacity={weekHl(m.w) ? 1 : 0}
                />
                <Cairn x={m.x} y={m.y} lit={lit} s={vertical ? 1 : 0.85} />
              </g>
            );
          })}

          {g.stones.map((st) => {
            const x = s.stones[st.n - 1];
            return (
              <g key={st.n}>
                {x?.done && <circle cx={st.x} cy={st.y} r={st.rx + 9} fill={`url(#${glow})`} opacity={0.55} />}
                {x?.current && <circle className="trail-breathe" cx={st.x} cy={st.y} r={st.rx + 12} fill={`url(#${glow})`} />}
                {/* pointed at from the panel (or hovered): a glow and a ring, faded in, no size change */}
                <g className="trail-hl" opacity={dayLit(hl, st.n, st.w) ? 1 : 0}>
                  <circle cx={st.x} cy={st.y} r={st.rx + 13} fill={`url(#${glow})`} opacity={hl?.n === st.n ? 0.9 : 0.5} />
                  {hl?.n === st.n && <circle cx={st.x} cy={st.y} r={st.rx + 5} style={{ fill: "none", stroke: "var(--trail-lit-edge)", strokeWidth: 1.8 }} />}
                </g>
                <Pebble x={st.x} y={st.y} rx={st.rx} ry={st.ry} rot={st.rot} lit={!!x?.done} today={!!x?.current} label={st.n} worn={st.n} />
              </g>
            );
          })}

          {flora.map((f) => (
            <PlantArt key={f.i} id={plants[f.i].id} x={f.x} y={f.y} s={(vertical ? 1.1 : 0.8) * f.s} flip={f.flip} />
          ))}

          {lampAt && <Lamp x={lampAt.x + (vertical ? 23 : 16)} y={lampAt.y - (vertical ? 17 : 21)} glow={glow} s={vertical ? 1 : 0.9} />}
        </svg>

        {/* the real buttons, over the drawing, in the trail's order: one tab stop, the arrow keys walk it */}
        <div role="group" aria-label="The trail: arrow keys move between lessons and waymarks" onKeyDown={onKey} data-trail>
          {items.map((k) => {
            if (k[0] === "w") {
              const w = Number(k.slice(1));
              const m = g.waymarks[w];
              return (
                <button
                  key={k}
                  ref={reg(k)}
                  type="button"
                  tabIndex={k === cur ? 0 : -1}
                  onClick={() => {
                    setActive(k);
                    onWaymark(w);
                  }}
                  aria-label={`Part ${w + 1} waymark: ${weekTitles[w] ?? ""}, a question for a study group${s.waymarks[w]?.lit ? ", part done" : ""}`}
                  aria-pressed={week === w}
                  className={btn}
                  style={pos(m.x, m.y)}
                  {...point({ w })}
                />
              );
            }
            const st = g.stones[Number(k.slice(1)) - 1];
            const x = s.stones[st.n - 1];
            return (
              <button
                key={k}
                ref={(el) => {
                  reg(k)(el);
                  if (x.here) hereBtn.current = el;
                }}
                type="button"
                tabIndex={k === cur ? 0 : -1}
                onClick={() => {
                  setActive(k);
                  onStone(st.n);
                }}
                aria-label={stoneLabel(st.n, dayTitles[st.n - 1] ?? "", x)}
                aria-current={x.here ? "step" : undefined}
                className={btn}
                style={pos(st.x, st.y)}
                {...point({ n: st.n })}
              />
            );
          })}
        </div>

        {/* the plants: one more tab stop (the arrow keys walk them); each opens a short lesson */}
        {flora.length > 0 && onPlant && (
          <div role="group" aria-label="Plants along the trail: arrow keys move between them" onKeyDown={onPlantKey} data-trail-plants>
            {flora.map((f, i) => {
              const pl = plants[f.i];
              return (
                <button
                  key={pl.id}
                  ref={(el) => {
                    if (el) plantBtns.current.set(i, el);
                    else plantBtns.current.delete(i);
                  }}
                  type="button"
                  tabIndex={i === plantAt ? 0 : -1}
                  onClick={(e) => {
                    setPlantAt(i);
                    onPlant(pl.id, e.currentTarget);
                  }}
                  aria-label={`${pl.name}: a short lesson`}
                  aria-haspopup="dialog"
                  aria-expanded={plantOpen === pl.id}
                  // (the phone's strip: a full 44px to tap, under the stones' buttons where they meet, so a stone always wins)
                  className={`absolute rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${vertical ? "-ml-4 -mt-4 h-8 w-8 hover:bg-[rgba(157,178,122,0.2)]" : "-ml-[22px] -mt-[22px] h-11 w-11"}`}
                  style={pos(f.x, f.y - (vertical ? 12 : 10))}
                />
              );
            })}
          </div>
        )}
      </div>
      {vertical && (
        <p className="px-6 pt-2 pb-6 text-center font-serif text-sm italic leading-snug text-muted">
          &ldquo;Thy word is a lamp unto my feet, and a light unto my path.&rdquo;
          <span className="mt-0.5 block font-sans text-xs not-italic text-faint">Psalm 119:105</span>
        </p>
      )}
    </div>
  );
}
