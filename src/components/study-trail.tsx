"use client";
/**
 * Study paths v3's trail map (my brother, hub 67f64799: "This is a study 'path', so let's go with that theme"): the whole
 * path as a footpath of stepping stones, one a day, each week closed by a waymark (a cairn) that holds the week's study
 * group question. Days done are lit in the lamp's amber, today's stone breathes (still with reduced motion), and a
 * small lamp stands where you are ("Thy word is a lamp unto my feet, and a light unto my path", Psalm 119:105).
 *
 * The drawing is decoration (aria-hidden); every stone and cairn is a real button laid over it at the same spot, in
 * the trail's order, so Tab walks the path. `vertical`: the desktop's left column (scrolls inside itself); else the
 * phone's strip (scrolls sideways). Either keeps the lamp's stone in view, without smooth scrolling.
 * The geometry is lib/trail-map.ts (pure, tested by scripts/test-trail-map.mts); the colours are globals.css --trail-*.
 */
import { useEffect, useId, useRef, useState } from "react";
import { horizontalTrail, stoneLabel, trailState, verticalTrail, type TrailGeo, type TrailState } from "@/lib/trail-map";
import { Cairn, GlowDef, Lamp, Pebble, TrailBand } from "./trail-art";

type Props = {
  sizes: number[];
  dayTitles: string[];
  weekTitles: string[];
  isDone: (n: number) => boolean;
  /** today's day (null: none due, or not started) */
  today: number | null;
  /** where the lamp stands: the day open, or the day waiting */
  here: number | null;
  /** the week whose cairn is open in the panel */
  week: number | null;
  onStone: (n: number) => void;
  onWaymark: (w: number) => void;
  vertical?: boolean;
};

export function StudyTrail({ sizes, dayTitles, weekTitles, isDone, today, here, week, onStone, onWaymark, vertical = false }: Props) {
  const g: TrailGeo = vertical ? verticalTrail(sizes, weekTitles) : horizontalTrail(sizes);
  const s: TrailState = trailState(sizes, isDone, today, here);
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
  const btn = "absolute -ml-[22px] -mt-[22px] h-11 w-11 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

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
            <text key={l.w} x={l.x} y={l.y} textAnchor={l.anchor} style={{ fill: "var(--trail-ink)" }}>
              {l.lines.map((line, i) => (
                <tspan
                  key={i}
                  x={l.x}
                  dy={i === 0 ? 0 : 14}
                  style={i === 0 ? { fontSize: 9.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase" } : { fontSize: 12.5, fontFamily: "var(--font-serif, Georgia, serif)" }}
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
                {week === m.w && <circle cx={m.x} cy={m.y - 2} r={24} style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 2 }} />}
                <Cairn x={m.x} y={m.y} lit={lit} s={vertical ? 1 : 0.85} />
              </g>
            );
          })}

          {g.stones.map((st) => {
            const x = s.stones[st.n - 1];
            return (
              <g key={st.n}>
                {x?.done && <circle cx={st.x} cy={st.y} r={st.rx + 9} fill={`url(#${glow})`} opacity={0.55} />}
                {x?.today && <circle className="trail-breathe" cx={st.x} cy={st.y} r={st.rx + 12} fill={`url(#${glow})`} />}
                <Pebble x={st.x} y={st.y} rx={st.rx} ry={st.ry} rot={st.rot} lit={!!x?.done} today={!!x?.today} label={st.n} />
              </g>
            );
          })}

          {lampAt && <Lamp x={lampAt.x + (vertical ? 23 : 16)} y={lampAt.y - (vertical ? 17 : 21)} glow={glow} s={vertical ? 1 : 0.9} />}
        </svg>

        {/* the real buttons, over the drawing, in the trail's order: one tab stop, the arrow keys walk it */}
        <div role="group" aria-label="The trail: arrow keys move between days and waymarks" onKeyDown={onKey} data-trail>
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
                  aria-label={`Week ${w + 1} waymark: ${weekTitles[w] ?? ""}, a question for a study group${s.waymarks[w]?.lit ? ", week done" : ""}`}
                  aria-pressed={week === w}
                  className={btn}
                  style={pos(m.x, m.y)}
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
              />
            );
          })}
        </div>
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
