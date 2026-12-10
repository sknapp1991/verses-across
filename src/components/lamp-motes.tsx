"use client";
/**
 * A faint ambient layer behind a path's panel (my brother, hub 1f114941: "can we add some faint background aspect? a
 * glimmer? a glitter? a shimmer? a floating of pixels? something related to study/paths"): motes of lamplight, like
 * dust drifting up in a lamp's beam, and a soft glow from the trail's side.
 *
 * Cheap on purpose: 24 dots in CSS (transform and opacity only, no script per frame), each at most ~7.5% opaque, sparse,
 * behind the text (never over it). Paused while the tab is hidden; with reduced motion only the still glow stays
 * (globals.css .lamp-motes). Decoration: aria-hidden, no pointer events. Same places every time (seeded), so the server
 * and the browser draw the same thing.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { seeded } from "@/lib/trail-map";

const MOTES = Array.from({ length: 24 }, (_, i) => {
  const r = (k: number) => seeded(i * 41 + k);
  const dur = 18 + r(1) * 16;
  return {
    left: `${(4 + r(2) * 92).toFixed(1)}%`,
    top: `${(12 + r(3) * 84).toFixed(1)}%`,
    size: `${(2 + r(4) * 1.8).toFixed(1)}px`,
    dur: `${dur.toFixed(1)}s`,
    delay: `${(-r(5) * dur).toFixed(1)}s`,
    drift: ["a", "b", "c"][Math.floor(r(6) * 3)],
    o: Number((0.045 + r(7) * 0.03).toFixed(3)),
  };
});

export function LampMotes() {
  const ref = useRef<HTMLDivElement>(null);
  // a hidden tab: stop (browsers mostly throttle it anyway; this makes it certain)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => {
      if (document.visibilityState === "hidden") el.setAttribute("data-paused", "");
      else el.removeAttribute("data-paused");
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return (
    <div ref={ref} aria-hidden className="lamp-motes pointer-events-none absolute inset-0 overflow-hidden">
      <div className="lamp-glow" />
      {MOTES.map((m, i) => (
        // the outer dot sets how faint (and drifts); the inner one fades in and out (no var() in keyframes: Safari 15)
        <span
          key={i}
          className={`lamp-mote lamp-mote-${m.drift}`}
          style={{ left: m.left, top: m.top, width: m.size, height: m.size, opacity: m.o, animationDuration: m.dur, animationDelay: m.delay } as CSSProperties}
        >
          <span style={{ animationDuration: m.dur, animationDelay: m.delay }} />
        </span>
      ))}
    </div>
  );
}
