"use client";
/**
 * A lesson's "Where these come from" (my brother, hub 4b59c69a, Dec 23): a small real map of the places its readings are
 * pinned to (src/lib/study-geo.ts), and the same in words. Going to the next lesson flies the map there: from the
 * Levant to Babylon, out to India, back again (a short glide on the viewBox; at once with reduced motion).
 *
 * The map itself is a picture (aria-hidden, no pan or zoom: nothing to get stuck in while scrolling a lesson); the
 * words under it say everything it shows. In Simple mode the block starts folded to one line, so the lesson stays
 * uncluttered, and the map's drawing is only fetched once it is opened. Your choice to fold or open it is kept on this
 * device.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMode } from "@/lib/mode";
import { REGION_BY_ID, SURE_WORD, fitPlaces, insideMap, lessonPlaces, type Box, type Place } from "@/lib/study-geo";
import type { ResolvedReading } from "@/lib/study-paths";
import { FINE_PPU, GeoBase, Labels, RegionGlows, placeLabels, seaLabels, startPlaces, useGeo, xy, type Geo, type Label } from "./study-geo-base";

const KEY = "va-lesson-map:v1";
const ASPECT = 2;
const reduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const n1 = (v: number) => Math.round(v * 10) / 10;

function readOpen(): boolean | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "1" ? true : v === "0" ? false : null;
  } catch {
    return null;
  }
}

export function StudyLessonMap({ readings, initialGeo }: { readings: ResolvedReading[]; /** for previews (no fetch) */ initialGeo?: Geo }) {
  const here = useMemo(() => lessonPlaces(readings), [readings]);
  const places = useMemo(() => here.map((h) => h.place), [here]);
  const { simple } = useMode();
  // folded or open: your choice, else open in Advanced and folded in Simple
  const [choice, setChoice] = useState<boolean | null>(null);
  // (folded until mounted: before then neither the saved choice nor the mode is known, and an open map would fetch)
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's choice is only readable after hydration
    setChoice(readOpen());
    setMounted(true);
  }, []);
  const open = mounted && (choice ?? !simple);
  const toggle = () => {
    const v = !open;
    setChoice(v);
    try {
      localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
      /* (private mode: kept for this visit) */
    }
  };

  if (!here.length) return null;
  const names = here.map((h) => h.place.name).join(" · ");
  return (
    <section aria-label="Where these readings come from" className="sm-lesson">
      <button type="button" onClick={toggle} aria-expanded={open} className="sm-lesson-head">
        <span aria-hidden className="sm-lesson-caret">
          {open ? "▾" : "▸"}
        </span>
        <span className="sm-lesson-kicker">Where these come from</span>
        <span className="sm-lesson-names">{names}</span>
      </button>
      {open && (
        <>
          <LessonMapPicture places={places} initialGeo={initialGeo} />
          <ul className="sm-lesson-list">
            {here.map((h) => (
              <li key={h.place.id}>
                <span className="sm-lesson-place">
                  {h.place.name}
                  <span className="sm-lesson-region"> · {REGION_BY_ID[h.place.region].name}</span>
                </span>
                {h.readings.map((r, i) => (
                  <span key={i} className="sm-lesson-why">
                    <span className="sm-lesson-label">{r.label}: </span>
                    {r.pin.why}
                    {r.pin.sure < 2 && <span className="sm-sure"> ({SURE_WORD[r.pin.sure]})</span>}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function LessonMapPicture({ places, initialGeo }: { places: Place[]; initialGeo?: Geo }) {
  const target = useMemo(() => insideMap(fitPlaces(places, ASPECT, 70)), [places]);
  const [vb, setVb] = useState<Box>(target);
  const cur = useRef<Box>(target);
  useEffect(() => {
    const from = cur.current;
    const to = target;
    if (reduced() || (from.x === to.x && from.y === to.y && from.w === to.w)) {
      cur.current = to;
      // (the view follows the lesson: at once, with reduced motion)
      setVb(to);
      return;
    }
    // a glide: out a little and in again, on the log of the width, ~0.8 s
    const t0 = performance.now();
    const dur = 800;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const span = Math.hypot(to.x + to.w / 2 - from.x - from.w / 2, to.y + to.h / 2 - from.y - from.h / 2);
      const lw = Math.log(from.w) + (Math.log(to.w) - Math.log(from.w)) * e;
      // (far apart: pull back to see both on the way)
      const lift = Math.log(Math.max(1, Math.min(4, span / Math.max(from.w, to.w)))) * Math.sin(Math.PI * e);
      const w = Math.exp(lw + lift);
      const cx = from.x + from.w / 2 + (to.x + to.w / 2 - from.x - from.w / 2) * e;
      const cy = from.y + from.h / 2 + (to.y + to.h / 2 - from.y - from.h / 2) * e;
      const b = { x: cx - w / 2, y: cy - w / ASPECT / 2, w, h: w / ASPECT };
      cur.current = b;
      setVb(b);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  // pixels per map unit, from the picture's width on screen (the labels keep their size in pixels)
  const boxRef = useRef<HTMLDivElement>(null);
  const [px, setPx] = useState(640);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => el.clientWidth > 10 && setPx(el.clientWidth);
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);
  const ppu = px / vb.w;
  const geo = useGeo(ppu >= FINE_PPU, initialGeo);
  const regions = Array.from(new Set(places.map((p) => p.region)));
  const ids = new Set(places.map((p) => p.id));
  const starts = startPlaces(new Set(regions)).filter((p) => !ids.has(p.id));
  const labels: Label[] = [
    ...places.map((p) => {
      const [x, y] = xy(p);
      return { key: `p-${p.id}`, x, y, text: p.name, px: 15, cls: "sm-place-label", dot: true };
    }),
    ...starts.map((p) => {
      const [x, y] = xy(p);
      return { key: `s-${p.id}`, x, y, text: p.name, px: 12, cls: "sm-start-label", dot: true };
    }),
    ...seaLabels(ppu),
  ];
  const placed = placeLabels(labels, ppu, vb.x, vb.y, vb.w, vb.h);
  return (
    <div ref={boxRef} className="sm-lesson-map">
      <svg aria-hidden focusable="false" viewBox={`${n1(vb.x)} ${n1(vb.y)} ${n1(vb.w)} ${n1(vb.h)}`} className="sm-lesson-svg">
        <GeoBase geo={geo} uid="lesson" fine={ppu >= FINE_PPU} />
        <RegionGlows ids={regions} uid="lesson" />
        {starts.map((p) => {
          const [x, y] = xy(p);
          return <circle key={p.id} cx={x} cy={y} r={4 / ppu} className="sm-start" vectorEffect="non-scaling-stroke" />;
        })}
        {places.map((p) => {
          const [x, y] = xy(p);
          return (
            <g key={p.id}>
              {p.area && <circle cx={x} cy={y} r={22 / ppu} className="sm-area" vectorEffect="non-scaling-stroke" />}
              <circle cx={x} cy={y} r={8 / ppu} className="sm-pin sm-pin-cur" vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
        <Labels list={placed} ppu={ppu} />
      </svg>
    </div>
  );
}
