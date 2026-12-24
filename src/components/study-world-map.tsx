"use client";
/**
 * The Study paths landing map, v3 (Study lab v3; my brother, hub 4b59c69a, Dec 24: "very unclear where to start, or the
 * numbers of the path. hovering over something didnt do anything... a box in the lower left... no real cohesion"): the
 * map is now only the picture. Which path shows, what is lit and what was picked belong to study-paths-landing.tsx,
 * whose side panel replaces the old lower-left card. Pins carry lesson numbers; pointing at a pin or a glowing region
 * says what is there and lights the same lessons in the panel, and the reverse.
 *
 * Before that, v2: the real world (my brother, hub 4b59c69a, Dec 23: "Love the study path map - but lets
 * make it realistic for each religion and its particular region/starting point"). It replaces the inked fantasy world
 * of Dec 13 (hub bcb361d0) and keeps its parchment colours, its pan and zoom, and its plain list underneath.
 *
 * - The ground is Natural Earth (study-geo-base.tsx), from the Maya highlands to Japan, fetched when the map shows.
 * - Each reading in a path is pinned to where its tradition began, or where its own book comes from (src/lib/study-geo.ts:
 *   Genesis at Jerusalem, the Gospels in Galilee, Revelation on Patmos, a Medinan sura at Medina, the Rig Veda in the
 *   land of the seven rivers, the Dhammapada at Shravasti, the Kojiki at Nara...). A pin a tradition only places, or a
 *   rough centre, says so in words ("by tradition", "approximate").
 * - "All paths" glows every region the paths visit, stronger where there are more lessons. A chosen path turns the glow
 *   its own colour, draws its journey lesson by lesson as arcs, fills the pins of lessons done and rings the next one.
 * - The traditions' starting points (Lumbini, Bodh Gaya, Mecca, Amritsar, Ise...) show as small open dots once zoomed in.
 *
 * Pan and zoom: drag, wheel, pinch, + / - / reset, double-click or double-tap, arrow keys on the focused map; the view is
 * the SVG viewBox. The pins are the only things the Tab key and screen readers meet in the map; everything it shows is
 * also in the text under it. Pointer events only, nothing newer than Safari 15.6 has.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GEO_H, GEO_W, REGION_BY_ID, fitPlaces, type Place, type Stop } from "@/lib/study-geo";
import { FINE_PPU, GeoBase, Labels, RegionGlows, placeLabels, regionShape, seaLabels, startPlaces, useGeo, xy, type Geo, type Label } from "./study-geo-base";

export type MapItem = {
  id: string;
  title: string;
  /** "20 lessons · 7 of 20 lit" */
  meta: string;
  /** "Start lesson 1", "Continue: lesson 8", "Look back" (study-path-progress.ts pathButton) */
  action: string;
  state: "new" | "going" | "finished";
  sizes: number[];
  isDone: (n: number) => boolean;
  /** The places the path visits (study-geo.ts pathStops), and each lesson's first place. */
  stops: Stop[];
  lessonStop: (string | null)[];
  lessonTitles: string[];
};

/** What was picked on the map: a place (a pin) or a region (a glow). */
export type Picked = { kind: "place" | "region"; id: string } | null;

/** The path's own colour (globals.css .sm-c0…): its glow, journey, pins, card and panel. */
export const pathTone = (items: { id: string }[], id: string) => {
  const i = items.findIndex((x) => x.id === id);
  return i < 0 ? "" : `sm-c${i % 4}`;
};

const W = GEO_W;
const H = GEO_H;
const ZMAX = 40;
const reduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const n1 = (v: number) => Math.round(v * 10) / 10;

/** "Creation across traditions" -> "Creation": the cards are small. */
export const shortName = (t: string) => t.replace(/ across traditions$/i, "");
export const lessonsText = (ns: number[]) => (ns.length === 1 ? `lesson ${ns[0]}` : `lessons ${ns.join(", ")}`);
/** The next lesson not done (1-based), or null when all are. */
export function nextLesson(it: MapItem): number | null {
  const total = it.sizes.reduce((a, b) => a + b, 0);
  for (let n = 1; n <= total; n++) if (!it.isDone(n)) return n;
  return null;
}

/* ---------------- the journey: arcs between a path's places, lesson by lesson ---------------- */

type Arc = { key: string; d: string; walked: boolean };
function arcsOf(it: MapItem, byId: Record<string, Place>): Arc[] {
  const seen = new Map<string, Arc>();
  for (let i = 1; i < it.lessonStop.length; i++) {
    const a = it.lessonStop[i - 1], b = it.lessonStop[i];
    if (!a || !b || a === b) continue;
    // the same curve both ways (so a path going back and forth draws one arc)
    const [p, q] = a < b ? [byId[a], byId[b]] : [byId[b], byId[a]];
    const key = `${p.id}>${q.id}`;
    const walked = it.isDone(i + 1);
    const had = seen.get(key);
    if (had) {
      had.walked = had.walked || walked;
      continue;
    }
    const [x0, y0] = xy(p), [x1, y1] = xy(q);
    const len = Math.hypot(x1 - x0, y1 - y0);
    // bend toward the north (up), by a fifth of the length
    let nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1);
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const k = len * 0.2;
    const cx = (x0 + x1) / 2 + nx * k, cy = (y0 + y1) / 2 + ny * k;
    seen.set(key, { key, d: `M${n1(x0)} ${n1(y0)}Q${n1(cx)} ${n1(cy)} ${n1(x1)} ${n1(y1)}`, walked });
  }
  return Array.from(seen.values());
}

export function placesOfPaths(items: MapItem[]) {
  const m = new Map<string, { place: Place; paths: { it: MapItem; stop: Stop }[] }>();
  for (const x of items)
    for (const s of x.stops) {
      let e = m.get(s.place.id);
      if (!e) m.set(s.place.id, (e = { place: s.place, paths: [] }));
      e.paths.push({ it: x, stop: s });
    }
  return Array.from(m.values());
}

/* ---------------- pan and zoom ---------------- */

type View = { z: number; cx: number; cy: number };
type Size = { w: number; h: number };
/** z = 1: the map covers the box (no empty sea past its edges). */
const ppu0Of = (s: Size) => Math.max(s.w / W, s.h / H);
/** A phone's box can zoom out past "cover", as far as the whole map, so a path's pins fit; wider boxes can't. */
const zMin = (s: Size) => (s.w < 640 ? Math.min(s.w / W, s.h / H) / ppu0Of(s) : 1);
function clampView(v: View, s: Size): View {
  const z = clamp(v.z, zMin(s), ZMAX);
  const ppu = ppu0Of(s) * z;
  const vw = s.w / ppu, vh = s.h / ppu;
  return { z, cx: vw >= W ? W / 2 : clamp(v.cx, vw / 2, W - vw / 2), cy: vh >= H ? H / 2 : clamp(v.cy, vh / 2, H - vh / 2) };
}
/** The view that shows these places. `path`: a chosen path's, which on a phone zooms out until every number fits. */
function viewOf(places: Place[], s: Size, path = false): View {
  if (path && s.w < 640 && places.length) {
    const xs = places.map((p) => xy(p)[0]), ys = places.map((p) => xy(p)[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    // (room round the outermost places for their numbers, in screen px)
    const ppu = Math.min((s.w - 76) / Math.max(150, x1 - x0), (s.h - 96) / Math.max(60, y1 - y0));
    return clampView({ z: ppu / ppu0Of(s), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }, s);
  }
  const b = fitPlaces(places, s.w / Math.max(1, s.h), 150);
  const ppu = Math.min(s.w / b.w, s.h / b.h);
  // (all paths: never smaller than "cover", so the map stays big on a phone)
  return clampView({ z: Math.max(1, ppu / ppu0Of(s)), cx: b.x + b.w / 2, cy: b.y + b.h / 2 }, s);
}

export function StudyWorldMap({
  items,
  sel,
  preview,
  litPlaces,
  litLesson,
  picked,
  onPick,
  onPoint,
  initialSize,
  initialGeo,
}: {
  items: MapItem[];
  /** The path the map shows ("" = all of them). */
  sel: string;
  /** A path pointed at elsewhere (its card), while all are shown: its regions glow in its colour. */
  preview?: string;
  /** Places drawn on top, brighter (pointed at or picked, here or in the panel). */
  litPlaces?: string[];
  /** The lesson pointed at in the panel: its number shows on its pins. */
  litLesson?: number;
  picked?: Picked;
  onPick?: (p: Picked) => void;
  /** Pointing at a pin or a region: the places meant (null: nothing). */
  onPoint?: (places: string[] | null) => void;
  initialSize?: Size;
  /** For previews (no fetch). */
  initialGeo?: Geo;
}) {
  const it = items.find((x) => x.id === sel) ?? null;
  const glowing = it ?? items.find((x) => x.id === preview) ?? null;

  // every place a path visits: by place, which paths and lessons
  const all = useMemo(() => placesOfPaths(items), [items]);
  const byId = useMemo(() => Object.fromEntries(all.map((e) => [e.place.id, e.place])), [all]);
  const shownPlaces = useMemo(() => (it ? it.stops.map((s) => s.place) : all.map((e) => e.place)), [it, all]);
  // the heat: lessons a region (the chosen or pointed-at path's, else every path's), 0..1 against the busiest
  const heat = useMemo(() => {
    const n: Record<string, number> = {};
    for (const x of glowing ? [glowing] : items) for (const s of x.stops) n[s.place.region] = (n[s.place.region] ?? 0) + s.lessons.length;
    const max = Math.max(1, ...Object.values(n));
    return { count: n, at: Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.sqrt(v / max)])) };
  }, [glowing, items]);
  const regions = useMemo(() => Object.keys(heat.count), [heat]);
  const arcs = useMemo(() => (it ? arcsOf(it, byId) : []), [it, byId]);
  const next = it ? nextLesson(it) : null;
  const curPlace = it && next ? it.lessonStop[next - 1] : null;

  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>(initialSize ?? { w: 1000, h: 500 });
  const [view, setViewState] = useState<View>(() => viewOf(shownPlaces, initialSize ?? { w: 1000, h: 500 }, !!it));
  const viewRef = useRef(view);
  const sizeRef = useRef(size);
  const measured = useRef(false);
  const anim = useRef<number | null>(null);
  const stopAnim = () => {
    if (anim.current !== null) cancelAnimationFrame(anim.current);
    anim.current = null;
  };
  const setView = useCallback((v: View) => {
    const c = clampView(v, sizeRef.current);
    viewRef.current = c;
    setViewState(c);
  }, []);
  /** Fly to a view: zoomed out and back in along the way (in log zoom), ~0.7 s; at once with reduced motion. */
  const flyTo = useCallback(
    (to: View) => {
      stopAnim();
      const from0 = viewRef.current;
      const goal = clampView(to, sizeRef.current);
      if (reduced()) return setView(goal);
      const t0 = performance.now();
      const dur = 700;
      const step = (t: number) => {
        const k = clamp((t - t0) / dur, 0, 1);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const lz = Math.log(from0.z) + (Math.log(goal.z) - Math.log(from0.z)) * e;
        setView({ z: Math.exp(lz), cx: from0.cx + (goal.cx - from0.cx) * e, cy: from0.cy + (goal.cy - from0.cy) * e });
        anim.current = k < 1 ? requestAnimationFrame(step) : null;
      };
      anim.current = requestAnimationFrame(step);
    },
    [setView],
  );
  useEffect(() => stopAnim, []);

  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (w < 10 || h < 10) return;
      sizeRef.current = { w, h };
      setSize({ w, h });
      if (!measured.current) {
        measured.current = true;
        const v = viewOf(shownPlaces, { w, h }, !!it);
        viewRef.current = v;
        setViewState(v);
      } else setView(viewRef.current);
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
    // (the first view is set once; choosing a path flies there)
  }, [setView]);

  const home = () => flyTo(viewOf(shownPlaces, sizeRef.current, !!it));
  // another path chosen: fly there
  const flown = useRef(sel);
  useEffect(() => {
    if (flown.current === sel) return;
    flown.current = sel;
    flyTo(viewOf(shownPlaces, sizeRef.current, !!it));
  }, [sel, it, shownPlaces, flyTo]);

  // the region under the pointer, and its name beside it
  const [zone, setZone] = useState<string | null>(null);

  const ppu0 = ppu0Of(size);
  const ppu = ppu0 * view.z;
  const vw = size.w / ppu, vh = size.h / ppu;
  const vx = view.cx - vw / 2, vy = view.cy - vh / 2;
  const geo = useGeo(ppu >= FINE_PPU, initialGeo);
  const uid = "world";

  const place = useCallback(
    (z: number, ax: number, ay: number, sx: number, sy: number) => {
      const s = sizeRef.current;
      const zz = clamp(z, zMin(s), ZMAX);
      const pp = ppu0Of(s) * zz;
      setView({ z: zz, cx: ax - sx / pp + s.w / pp / 2, cy: ay - sy / pp + s.h / pp / 2 });
    },
    [setView],
  );
  const worldAt = (sx: number, sy: number) => {
    const s = sizeRef.current, v = viewRef.current, pp = ppu0Of(s) * v.z;
    return { x: v.cx - s.w / pp / 2 + sx / pp, y: v.cy - s.h / pp / 2 + sy / pp };
  };
  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const zoomBy = (f: number, sx = sizeRef.current.w / 2, sy = sizeRef.current.h / 2) => {
    stopAnim();
    const a = worldAt(sx, sy);
    place(viewRef.current.z * f, a.x, a.y, sx, sy);
  };

  // the wheel (not passive: the page doesn't scroll while the pointer is over the map)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const r = el.getBoundingClientRect();
      zoomBy(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    // desktop Safari's trackpad pinch comes as gesture events (no ctrl+wheel there)
    // (iPhone and iPad Safari send them too, beside the pointers: there the two-finger pointer pinch already zooms)
    let g0 = 1;
    let gOn = false;
    type GestureEv = Event & { scale: number; clientX: number; clientY: number };
    const onGStart = (e: Event) => {
      e.preventDefault();
      gOn = ptrs.current.size === 0;
      g0 = viewRef.current.z;
    };
    const onGChange = (e: Event) => {
      const ge = e as GestureEv;
      e.preventDefault();
      if (!gOn) return;
      const r = el.getBoundingClientRect();
      const sx = ge.clientX - r.left, sy = ge.clientY - r.top;
      zoomBy((g0 * ge.scale) / viewRef.current.z, sx, sy);
    };
    el.addEventListener("gesturestart", onGStart);
    el.addEventListener("gesturechange", onGChange);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGStart);
      el.removeEventListener("gesturechange", onGChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // pointers: one drags, two pinch; a drag that moved is not a click
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ ax: number; ay: number } | null>(null);
  const pinch = useRef<{ d0: number; z0: number } | null>(null);
  const dragged = useRef(false);
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const start = useRef({ x: 0, y: 0 });
  // (a touch's double tap zooms in onPointerEnd; the dblclick a browser may also send after it is ignored)
  const lastPtrType = useRef("mouse");

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest?.(".sw-ctl")) return;
    lastPtrType.current = e.pointerType;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stopAnim();
    const l = local(e);
    ptrs.current.set(e.pointerId, l);
    if (ptrs.current.size === 1) {
      dragged.current = false;
      start.current = l;
      const a = worldAt(l.x, l.y);
      drag.current = { ax: a.x, ay: a.y };
    } else if (ptrs.current.size === 2) {
      const [p, q] = Array.from(ptrs.current.values());
      pinch.current = { d0: Math.max(10, Math.hypot(p.x - q.x, p.y - q.y)), z0: viewRef.current.z };
      dragged.current = true;
      drag.current = null;
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return;
    const l = local(e);
    ptrs.current.set(e.pointerId, l);
    if (ptrs.current.size >= 2 && pinch.current) {
      const [p, q] = Array.from(ptrs.current.values());
      const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (!drag.current) {
        const a = worldAt(mid.x, mid.y);
        drag.current = { ax: a.x, ay: a.y };
      }
      place(pinch.current.z0 * (d / pinch.current.d0), drag.current.ax, drag.current.ay, mid.x, mid.y);
      return;
    }
    const d0 = drag.current;
    if (!d0) return;
    if (!dragged.current && Math.hypot(l.x - start.current.x, l.y - start.current.y) > 5) {
      dragged.current = true;
      try {
        box.current?.setPointerCapture(e.pointerId);
      } catch {
        /* (no capture: the drag still follows the pointer over the map) */
      }
      const a = worldAt(l.x, l.y);
      drag.current = { ax: a.x, ay: a.y };
      return;
    }
    if (dragged.current) place(viewRef.current.z, d0.ax, d0.ay, l.x, l.y);
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const had = ptrs.current.has(e.pointerId);
    const l = local(e);
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (ptrs.current.size === 0) {
      drag.current = null;
      window.setTimeout(() => {
        dragged.current = false;
      }, 60);
      try {
        box.current?.releasePointerCapture(e.pointerId);
      } catch {
        /* (not captured) */
      }
      if (had && e.type === "pointerup" && e.pointerType !== "mouse" && !dragged.current && !(e.target as Element).closest?.(".sm-hit,.sm-zone")) {
        const t = e.timeStamp, prev = lastTap.current;
        if (prev && t - prev.t < 320 && Math.hypot(l.x - prev.x, l.y - prev.y) < 30) {
          zoomBy(2, l.x, l.y);
          lastTap.current = null;
        } else lastTap.current = { t, x: l.x, y: l.y };
      }
    } else if (ptrs.current.size === 1) {
      const [rest] = Array.from(ptrs.current.values());
      const a = worldAt(rest.x, rest.y);
      drag.current = { ax: a.x, ay: a.y };
    }
  };
  const onDouble = (e: React.MouseEvent) => {
    if ((e.target as Element).closest?.(".sm-hit,.sm-zone,.sw-ctl")) return;
    if (lastPtrType.current !== "mouse") return;
    const l = local(e);
    zoomBy(2, l.x, l.y);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && picked) {
      onPick?.(null);
      return;
    }
    if (e.target !== e.currentTarget) return;
    const v = viewRef.current;
    const step = 0.14;
    const move = (dx: number, dy: number) => {
      stopAnim();
      setView({ ...v, cx: v.cx + dx * vw * step, cy: v.cy + dy * vh * step });
    };
    if (e.key === "ArrowLeft") move(-1, 0);
    else if (e.key === "ArrowRight") move(1, 0);
    else if (e.key === "ArrowUp") move(0, -1);
    else if (e.key === "ArrowDown") move(0, 1);
    else if (e.key === "+" || e.key === "=") zoomBy(1.4);
    else if (e.key === "-" || e.key === "_") zoomBy(1 / 1.4);
    else if (e.key === "0") home();
    else return;
    e.preventDefault();
  };

  /* ---- what's drawn on top ---- */

  type Pin = { place: Place; cls: string; lessons: number[]; current: boolean; lit: boolean; aria: string };
  const litSet = new Set(litPlaces ?? []);
  const pins: Pin[] = it
    ? it.stops
        .map((s) => {
          const done = s.lessons.filter((n) => it.isDone(n)).length;
          const cls = done === s.lessons.length ? "sm-num-done" : "sm-num-open";
          const state = done === s.lessons.length ? "all done" : done > 0 ? `${done} of ${s.lessons.length} done` : "not started";
          return {
            place: s.place,
            cls,
            lessons: s.lessons,
            current: s.place.id === curPlace,
            lit: litSet.has(s.place.id),
            aria: `${s.place.name}, ${REGION_BY_ID[s.place.region].name}: ${s.traditions.join(", ")}; ${lessonsText(s.lessons)}, ${state}`,
          };
        })
        // lesson 1 drawn last (on top), the next lesson's place above all
        .sort((a, b) => Number(a.current) - Number(b.current) || b.lessons[0] - a.lessons[0])
    : all.map((e) => ({
        place: e.place,
        cls: "sm-pin-open",
        lessons: [],
        current: false,
        lit: false,
        aria: `${e.place.name}, ${REGION_BY_ID[e.place.region].name}: ${e.paths.map((p) => `${shortName(p.it.title)} (${lessonsText(p.stop.lessons)})`).join("; ")}`,
      }));
  const regionSet = new Set(regions);
  const pinIds = new Set(pins.map((p) => p.place.id));
  const starts = ppu >= 1.1 ? startPlaces(regionSet).filter((p) => !pinIds.has(p.id)) : [];

  // a phone's smaller box gets smaller numbers
  const bk = size.w < 500 ? 0.86 : 1;
  /** The number on a pin: the lesson pointed at, else the next one, else the first; "+2" for the others there. */
  const badge = (p: Pin) => {
    const n = litLesson && p.lessons.indexOf(litLesson) >= 0 ? litLesson : next && p.lessons.indexOf(next) >= 0 ? next : p.lessons[0];
    const text = p.lessons.length > 1 ? `${n} +${p.lessons.length - 1}` : `${n}`;
    return { text, w: Math.max(22, text.length * 7.4 + 10) * bk, h: 22 * bk };
  };
  // numbers never sit on each other: the next lesson's first, then in lesson order; a crowded one steps aside (screen px)
  const spots: Record<string, [number, number]> = {};
  const used: [number, number, number, number][] = [];
  if (it)
    for (const p of pins.slice().reverse()) {
      const [x, y] = xy(p.place);
      const b = badge(p);
      const sx = (x - vx) * ppu, sy = (y - vy) * ppu;
      const boxAt = ([dx, dy]: [number, number]): [number, number, number, number] => [sx + dx - b.w / 2, sy + dy - b.h / 2, sx + dx + b.w / 2, sy + dy + b.h / 2];
      const up = b.h + 2;
      const tries: [number, number][] = [[0, 0], [0, -up], [0, up], [-b.w - 2, 0], [b.w + 2, 0], [-b.w, -up], [b.w, up], [-b.w, up], [b.w, -up], [0, -2 * up], [0, 2 * up]];
      const d = tries.find((t) => {
        const a = boxAt(t);
        return !used.some((o) => a[0] < o[2] && a[2] > o[0] && a[1] < o[3] && a[3] > o[1]);
      }) ?? [0, 0];
      used.push(boxAt(d));
      spots[p.place.id] = d;
    }
  /** Where a pin's number is drawn (map units): on its place, or stepped aside. */
  const at = (p: Pin): [number, number] => {
    const [x, y] = xy(p.place);
    const d = spots[p.place.id];
    return d ? [x + d[0] / ppu, y + d[1] / ppu] : [x, y];
  };
  // (called as a function, not a component: a component made in here would remount on every pan and hover)
  const drawBadge = (p: Pin, over?: boolean) => {
    const [x, y] = at(p);
    const [px, py] = xy(p.place);
    const b = badge(p);
    const k = over ? 1.2 : 1;
    const w = (b.w * k) / ppu, h = (b.h * k) / ppu;
    return (
      <Fragment key={p.place.id}>
        {(x !== px || y !== py) && (
          <>
            <line x1={px} y1={py} x2={x} y2={y} className="sm-leader" vectorEffect="non-scaling-stroke" />
            <circle cx={px} cy={py} r={2.5 / ppu} className="sm-leader-dot" />
          </>
        )}
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} className={`sm-num ${p.cls}${over ? " sm-num-lit" : ""}`} vectorEffect="non-scaling-stroke" />
        <text x={x} y={y + (4.2 * k * bk) / ppu} textAnchor="middle" fontSize={(12 * k * bk) / ppu} className={`sm-num-text ${p.cls}`}>
          {b.text}
        </text>
      </Fragment>
    );
  };

  const labels: Label[] = [];
  // the next lesson's place first, then the rest in the path's order; then regions, starting points, seas
  const ordered = pins.slice().reverse();
  for (const p of ordered) {
    const [x, y] = at(p);
    labels.push({ key: `p-${p.place.id}`, x, y, text: p.place.name, px: 12.5, cls: "sm-place-label", dot: true, gap: it ? badge(p).w / 2 + 4 : 10 });
  }
  for (const id of regions) {
    const r = REGION_BY_ID[id];
    const s = regionShape(r);
    labels.push({ key: `r-${id}`, x: s.cx, y: s.cy - s.ry * 1.25 - 14 / ppu, text: r.name, px: 11.5, cls: "sm-region-label" });
  }
  for (const p of starts) {
    const [x, y] = xy(p);
    labels.push({ key: `s-${p.id}`, x, y, text: p.name, px: 10.5, cls: "sm-start-label", dot: true });
  }
  labels.push(...seaLabels(ppu));
  const placed = placeLabels(labels, ppu, vx, vy, vw, vh, used);

  const vb = `${n1(vx)} ${n1(vy)} ${n1(vw)} ${n1(vh)}`;
  const point = (places: string[] | null, region: string | null) => {
    setZone(region);
    onPoint?.(places);
  };
  const tap = (p: NonNullable<Picked>) => {
    if (dragged.current) return;
    onPick?.(picked && picked.kind === p.kind && picked.id === p.id ? null : p);
  };
  // glowing brighter: the region under the pointer, else the pointed-at lesson's, else the picked one
  const hot = zone
    ? [zone]
    : litLesson && it
      ? it.stops.filter((s) => s.lessons.indexOf(litLesson) >= 0).map((s) => s.place.region)
      : picked?.kind === "region"
        ? [picked.id]
        : [];
  // the pointed-at region's name, written beside the glow itself (kept inside the view)
  const zoneName = (() => {
    const r = zone ? REGION_BY_ID[zone] : undefined;
    if (!r) return null;
    const s = regionShape(r);
    const n = heat.count[r.id] ?? 0;
    const lines = [`${r.name} \u00b7 ${n} ${n === 1 ? "lesson" : "lessons"}`, r.who];
    const half = (Math.max(lines[0].length, lines[1].length) * 7 + 8) / 2 / ppu;
    const x = clamp(s.cx, vx + half, Math.max(vx + half, vx + vw - half));
    const above = s.cy - s.ry - 30 / ppu;
    const y = clamp(above < vy + 16 / ppu ? s.cy + s.ry + 24 / ppu : above, vy + 16 / ppu, vy + vh - 24 / ppu);
    return { x, y, lines };
  })();

  return (
    <div className={`sw-wrap ${glowing ? pathTone(items, glowing.id) : ""}`}>
      <div
        ref={box}
        className="sw-map sm-map"
        role="group"
        aria-label="Map of where the readings come from. Arrow keys move the map, plus and minus zoom, zero fits the places again."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDoubleClick={onDouble}
      >
        <svg aria-hidden focusable="false" viewBox={vb} className="sw-svg" preserveAspectRatio="xMidYMid slice">
          <GeoBase geo={geo} uid={uid} fine={ppu >= FINE_PPU} />
          <RegionGlows ids={regions} uid={uid} heat={heat.at} color={glowing ? "var(--path-c)" : "var(--map-lit)"} hot={hot} />
        </svg>
        <svg viewBox={vb} className="sw-svg sw-top" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Places on the map">
          {/* the glowing regions answer the pointer and a tap (the pins above carry the same for keys and screen readers) */}
          <g aria-hidden>
            {regions.map((id) => {
              const s = regionShape(REGION_BY_ID[id]);
              return (
                <ellipse
                  key={id}
                  cx={s.cx}
                  cy={s.cy}
                  rx={Math.max(s.rx, 20 / ppu)}
                  ry={Math.max(s.ry, 20 / ppu)}
                  fill="transparent"
                  className="sm-zone"
                  onPointerEnter={(e) => e.pointerType === "mouse" && point(all.filter((x) => x.place.region === id).map((x) => x.place.id), id)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && point(null, null)}
                  onClick={(e) => e.detail < 2 && tap({ kind: "region", id })}
                />
              );
            })}
          </g>
          <g aria-hidden pointerEvents="none">
            {arcs.map((a) => (
              <path key={a.key} d={a.d} className={a.walked ? "sm-arc sm-arc-walked" : "sm-arc"} vectorEffect="non-scaling-stroke" />
            ))}
            {starts.map((p) => {
              const [x, y] = xy(p);
              return <circle key={p.id} cx={x} cy={y} r={3.2 / ppu} className="sm-start" vectorEffect="non-scaling-stroke" />;
            })}
          </g>
          {/* 44px to hit, all under all the pins: a neighbour's wide area never covers a number you can see */}
          <g aria-hidden>
            {pins.map((p) => {
              const [bx, by] = at(p);
              return (
                <circle
                  key={p.place.id}
                  cx={bx}
                  cy={by}
                  r={22 / ppu}
                  fill="transparent"
                  className="sm-hit"
                  onPointerEnter={(e) => e.pointerType === "mouse" && point([p.place.id], null)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && point(null, null)}
                  onClick={() => tap({ kind: "place", id: p.place.id })}
                />
              );
            })}
          </g>
          {pins.map((p) => {
            const [x, y] = xy(p.place);
            const [bx, by] = at(p);
            return (
              <g
                key={p.place.id}
                role="button"
                tabIndex={0}
                aria-label={p.aria}
                aria-pressed={picked?.kind === "place" && picked.id === p.place.id}
                className="sm-hit sm-pin-g"
                onPointerEnter={(e) => e.pointerType === "mouse" && point([p.place.id], null)}
                onPointerLeave={(e) => e.pointerType === "mouse" && point(null, null)}
                onFocus={() => point([p.place.id], null)}
                onBlur={() => point(null, null)}
                onClick={() => tap({ kind: "place", id: p.place.id })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    tap({ kind: "place", id: p.place.id });
                  } else if (e.key === "Escape") onPick?.(null);
                }}
              >
                <circle cx={bx} cy={by} r={12 / ppu} fill="transparent" />
                {p.place.area && <circle cx={x} cy={y} r={22 / ppu} className="sm-area" vectorEffect="non-scaling-stroke" />}
                {p.current && <circle cx={bx} cy={by} r={17 / ppu} className="sw-ring sw-pulse" vectorEffect="non-scaling-stroke" />}
                {it ? drawBadge(p) : <circle cx={x} cy={y} r={6.5 / ppu} className="sm-pin sm-pin-open" vectorEffect="non-scaling-stroke" />}
              </g>
            );
          })}
          <Labels list={placed} ppu={ppu} />
          {/* the pins pointed at, drawn again on top (moving the real ones would drop keyboard focus) */}
          <g aria-hidden pointerEvents="none">
            {pins.map((p) => (p.lit ? drawBadge(p, true) : null))}
          </g>
          {zoneName && (
            <g aria-hidden pointerEvents="none" className="sm-labels">
              {zoneName.lines.map((line, i) => (
                <text key={line} x={zoneName.x} y={zoneName.y + (i * 16) / ppu} textAnchor="middle" fontSize={(i ? 12 : 14) / ppu} strokeWidth={4 / ppu} className="sm-place-label">
                  {line}
                </text>
              ))}
            </g>
          )}
        </svg>
        <div className="sw-grain" aria-hidden />

        <p className="sw-hint" aria-hidden>
          Point at or tap a glow or a pin
        </p>

        <div className="sw-ctls">
          <button type="button" className="sw-ctl" aria-label="Zoom in" onClick={() => zoomBy(1.6)} disabled={view.z >= ZMAX - 0.01}>
            +
          </button>
          <button type="button" className="sw-ctl" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.6)} disabled={view.z <= zMin(size) + 0.01}>
            &minus;
          </button>
          <button type="button" className="sw-ctl" aria-label="Fit the places again" onClick={home}>
            <span aria-hidden>&#x2316;</span>
          </button>
        </div>
      </div>
    </div>
  );
}
