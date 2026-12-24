"use client";
/**
 * The Study paths landing map, v2: the real world (my brother, hub 4b59c69a, Dec 23: "Love the study path map - but lets
 * make it realistic for each religion and its particular region/starting point"). It replaces the inked fantasy world
 * of Dec 13 (hub bcb361d0) and keeps its parchment colours, its pan and zoom, and its plain list underneath.
 *
 * - The ground is Natural Earth (study-geo-base.tsx), from the Maya highlands to Japan, fetched when the map shows.
 * - Each reading in a path is pinned to where its tradition began, or where its own book comes from (src/lib/study-geo.ts:
 *   Genesis at Jerusalem, the Gospels in Galilee, Revelation on Patmos, a Medinan sura at Medina, the Rig Veda in the
 *   land of the seven rivers, the Dhammapada at Shravasti, the Kojiki at Nara...). A pin a tradition only places, or a
 *   rough centre, says so in words ("by tradition", "approximate").
 * - "All paths" lights every region the paths visit. Choosing a path flies the map to its places: one pin a place, the
 *   path's journey drawn lesson by lesson as arcs between them, inked where the lessons are done, and a ring at the next
 *   lesson's place. A pin opens a card: the place, why the readings sit there, and its lessons, each a way in.
 * - The traditions' starting points (Lumbini, Bodh Gaya, Mecca, Amritsar, Ise...) show as small open dots once zoomed in.
 *
 * Pan and zoom: drag, wheel, pinch, + / - / reset, double-click or double-tap, arrow keys on the focused map; the view is
 * the SVG viewBox. The pins are the only things the Tab key and screen readers meet in the map; everything it shows is
 * also in the text under it. Pointer events only, nothing newer than Safari 15.6 has.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GEO_H, GEO_W, REGION_BY_ID, SURE_WORD, fitPlaces, type Place, type Stop } from "@/lib/study-geo";
import { FINE_PPU, GeoBase, Labels, RegionGlows, placeLabels, regionShape, seaLabels, startPlaces, useGeo, xy, type Geo, type Label } from "./study-geo-base";

export type MapItem = {
  id: string;
  title: string;
  /** "20 lessons · 7 of 20 lit" */
  meta: string;
  /** "Start", "Continue: Lesson 8", "Look back" */
  action: string;
  sizes: number[];
  isDone: (n: number) => boolean;
  /** The places the path visits (study-geo.ts pathStops), and each lesson's first place. */
  stops: Stop[];
  lessonStop: (string | null)[];
  lessonTitles: string[];
};

const W = GEO_W;
const H = GEO_H;
const ZMAX = 40;
const reduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const n1 = (v: number) => Math.round(v * 10) / 10;

/* ---------------- each path's standing ---------------- */

type Standing = { total: number; done: number; current: number | null; finished: boolean; card: string };
function standing(it: MapItem): Standing {
  const total = it.sizes.reduce((a, b) => a + b, 0);
  let done = 0;
  let current: number | null = null;
  for (let n = 1; n <= total; n++) {
    if (it.isDone(n)) done++;
    else if (current === null) current = n;
  }
  const finished = total > 0 && done === total;
  return {
    total,
    done,
    current,
    finished,
    card: finished ? `All ${total} lessons done · ${it.action}` : done > 0 ? `Lesson ${current} of ${total} · ${it.action}` : `${total} lessons · ${it.action}`,
  };
}
/** "Creation across traditions" -> "Creation": the tabs are small. */
const shortName = (t: string) => t.replace(/ across traditions$/i, "");
const lessonsText = (ns: number[]) => (ns.length === 1 ? `lesson ${ns[0]}` : `lessons ${ns.join(", ")}`);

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

/* ---------------- pan and zoom ---------------- */

type View = { z: number; cx: number; cy: number };
type Size = { w: number; h: number };
/** z = 1: the map covers the box (no empty sea past its edges). */
const ppu0Of = (s: Size) => Math.max(s.w / W, s.h / H);
function clampView(v: View, s: Size): View {
  const z = clamp(v.z, 1, ZMAX);
  const ppu = ppu0Of(s) * z;
  const vw = s.w / ppu, vh = s.h / ppu;
  return { z, cx: vw >= W ? W / 2 : clamp(v.cx, vw / 2, W - vw / 2), cy: vh >= H ? H / 2 : clamp(v.cy, vh / 2, H - vh / 2) };
}
/** The view that shows these places (all of the paths' places when none). */
function viewOf(places: Place[], s: Size): View {
  const b = fitPlaces(places, s.w / Math.max(1, s.h), 150);
  const ppu = Math.min(s.w / b.w, s.h / b.h);
  return clampView({ z: ppu / ppu0Of(s), cx: b.x + b.w / 2, cy: b.y + b.h / 2 }, s);
}

export function StudyWorldMap({
  items,
  onChoose,
  from,
  initialSize,
  initialGeo,
}: {
  items: MapItem[];
  onChoose: (id: string, lesson?: number) => void;
  from: string | null;
  initialSize?: Size;
  /** For previews (no fetch). */
  initialGeo?: Geo;
}) {
  // which path the map shows ("" = all of them); coming back from a path, that one
  const [sel, setSel] = useState<string>(() => (from && items.some((x) => x.id === from) ? from : ""));
  const it = items.find((x) => x.id === sel) ?? null;
  const stands = useMemo(() => new Map(items.map((x) => [x.id, standing(x)])), [items]);

  // every place a path visits: by place, which paths and lessons
  const all = useMemo(() => {
    const m = new Map<string, { place: Place; paths: { it: MapItem; stop: Stop }[] }>();
    for (const x of items)
      for (const s of x.stops) {
        let e = m.get(s.place.id);
        if (!e) m.set(s.place.id, (e = { place: s.place, paths: [] }));
        e.paths.push({ it: x, stop: s });
      }
    return Array.from(m.values());
  }, [items]);
  const byId = useMemo(() => Object.fromEntries(all.map((e) => [e.place.id, e.place])), [all]);
  const shownPlaces = useMemo(() => (it ? it.stops.map((s) => s.place) : all.map((e) => e.place)), [it, all]);
  const regions = useMemo(() => Array.from(new Set(shownPlaces.map((p) => p.region))), [shownPlaces]);
  const arcs = useMemo(() => (it ? arcsOf(it, byId) : []), [it, byId]);
  const st = it ? stands.get(it.id)! : null;
  const curPlace = it && st && st.current ? it.lessonStop[st.current - 1] : null;

  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>(initialSize ?? { w: 1000, h: 500 });
  const [view, setViewState] = useState<View>(() => viewOf(shownPlaces, initialSize ?? { w: 1000, h: 500 }));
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
        const v = viewOf(shownPlaces, { w, h });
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

  const [open, setOpen] = useState<string | null>(null);
  const choosePath = (id: string) => {
    setSel(id);
    setOpen(null);
    const x = items.find((y) => y.id === id);
    flyTo(viewOf(x ? x.stops.map((s) => s.place) : all.map((e) => e.place), sizeRef.current));
  };
  const home = () => flyTo(viewOf(shownPlaces, sizeRef.current));

  const ppu0 = ppu0Of(size);
  const ppu = ppu0 * view.z;
  const vw = size.w / ppu, vh = size.h / ppu;
  const vx = view.cx - vw / 2, vy = view.cy - vh / 2;
  const geo = useGeo(ppu >= FINE_PPU, initialGeo);
  const uid = "world";

  const place = useCallback(
    (z: number, ax: number, ay: number, sx: number, sy: number) => {
      const s = sizeRef.current;
      const zz = clamp(z, 1, ZMAX);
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
      // (over the place card: the card scrolls, the map stays)
      if ((e.target as Element).closest?.(".sm-card")) return;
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
    if ((e.target as Element).closest?.(".sw-ctl,.sm-card")) return;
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
      if (had && e.type === "pointerup" && e.pointerType !== "mouse" && !dragged.current && !(e.target as Element).closest?.(".sm-hit")) {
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
    if ((e.target as Element).closest?.(".sm-hit,.sw-ctl,.sm-card")) return;
    if (lastPtrType.current !== "mouse") return;
    const l = local(e);
    zoomBy(2, l.x, l.y);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      closeCard();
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

  type Pin = { place: Place; label: string; cls: string; r: number; current: boolean; aria: string };
  const pins: Pin[] = it
    ? it.stops.map((s) => {
        const done = s.lessons.filter((n) => it.isDone(n)).length;
        const cls = done === s.lessons.length ? "sm-pin-done" : done > 0 ? "sm-pin-part" : "sm-pin-open";
        const state = done === s.lessons.length ? "all done" : done > 0 ? `${done} of ${s.lessons.length} done` : "not started";
        return {
          place: s.place,
          label: s.place.name,
          cls,
          r: 6 + Math.min(4, s.lessons.length * 0.6),
          current: s.place.id === curPlace,
          aria: `${s.place.name}, ${REGION_BY_ID[s.place.region].name}: ${s.traditions.join(", ")}; ${lessonsText(s.lessons)}, ${state}`,
        };
      })
    : all.map((e) => ({
        place: e.place,
        label: e.place.name,
        cls: "sm-pin-open",
        r: 5 + e.paths.length * 1.2,
        current: false,
        aria: `${e.place.name}, ${REGION_BY_ID[e.place.region].name}: ${e.paths.map((p) => `${shortName(p.it.title)} (${lessonsText(p.stop.lessons)})`).join("; ")}`,
      }));
  const regionSet = new Set(regions);
  const pinIds = new Set(pins.map((p) => p.place.id));
  const starts = ppu >= 1.1 ? startPlaces(regionSet).filter((p) => !pinIds.has(p.id)) : [];

  const labels: Label[] = [];
  // the next lesson's place first, then the rest in the path's order; then regions, starting points, seas
  const ordered = pins.slice().sort((a, b) => Number(b.current) - Number(a.current));
  for (const p of ordered) {
    const [x, y] = xy(p.place);
    labels.push({ key: `p-${p.place.id}`, x, y, text: p.label, px: 12.5, cls: "sm-place-label", dot: true });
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
  const placed = placeLabels(labels, ppu, vx, vy, vw, vh);

  const card = open ? all.find((e) => e.place.id === open) ?? null : null;
  const vb = `${n1(vx)} ${n1(vy)} ${n1(vw)} ${n1(vh)}`;
  // the card takes focus when it opens (by click, tap or key), and gives it back to its pin when it closes
  const pinEls = useRef<Record<string, SVGGElement | null>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const closeCard = () => {
    const id = open;
    setOpen(null);
    const el = id ? pinEls.current[id] : null;
    if (el && el.isConnected) el.focus({ preventScroll: true });
  };
  const tapPin = (id: string) => {
    if (dragged.current) return;
    if (open === id) closeCard();
    else setOpen(id);
  };
  useEffect(() => {
    if (open) (cardRef.current?.querySelector<HTMLElement>(".sm-lesson-btn") ?? cardRef.current)?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div className="sw-wrap">
      {/* which path the map shows */}
      <div className="sm-bar">
        <div role="group" aria-label="Show on the map" className="sm-tabs">
          {[{ id: "", label: "All paths" }, ...items.map((x) => ({ id: x.id, label: shortName(x.title) }))].map((t) => (
            <button key={t.id || "all"} type="button" aria-pressed={sel === t.id} onClick={() => choosePath(t.id)} className="sm-tab">
              {t.label}
            </button>
          ))}
        </div>
        {it && st && (
          <div className="sm-go">
            <span className="sm-go-meta">{st.finished ? "The whole path is lit" : st.done > 0 ? `${st.done} of ${st.total} lit` : `${st.total} lessons`}</span>
            <button type="button" onClick={() => onChoose(it.id)} className="sm-go-btn">
              {it.action === "Start" ? "Start the path" : it.action} <span aria-hidden>→</span>
            </button>
          </div>
        )}
      </div>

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
          <RegionGlows ids={regions} uid={uid} />
        </svg>
        <svg viewBox={vb} className="sw-svg sw-top" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Places on the map">
          <g aria-hidden>
            {arcs.map((a) => (
              <path key={a.key} d={a.d} className={a.walked ? "sm-arc sm-arc-walked" : "sm-arc"} vectorEffect="non-scaling-stroke" />
            ))}
            {starts.map((p) => {
              const [x, y] = xy(p);
              return (
                <circle key={p.id} cx={x} cy={y} r={3.2 / ppu} className="sm-start" vectorEffect="non-scaling-stroke">
                  <title>{`${p.name}: ${p.start}`}</title>
                </circle>
              );
            })}
          </g>
          {pins.map((p) => {
            const [x, y] = xy(p.place);
            const r = p.r / ppu;
            return (
              <g
                key={p.place.id}
                ref={(el) => {
                  pinEls.current[p.place.id] = el;
                }}
                role="button"
                tabIndex={0}
                aria-label={p.aria}
                aria-expanded={open === p.place.id}
                className="sm-hit sm-pin-g"
                onClick={() => tapPin(p.place.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    tapPin(p.place.id);
                  }
                }}
              >
                <circle cx={x} cy={y} r={Math.max(r, 14 / ppu)} fill="transparent" />
                {p.place.area && <circle cx={x} cy={y} r={r * 2.4} className="sm-area" vectorEffect="non-scaling-stroke" />}
                {p.current && <circle cx={x} cy={y} r={r + 5 / ppu} className="sw-ring sw-pulse" vectorEffect="non-scaling-stroke" />}
                <circle cx={x} cy={y} r={r} className={`sm-pin ${p.cls}`} vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
          <Labels list={placed} ppu={ppu} />
        </svg>
        <div className="sw-grain" aria-hidden />

        {card && (
          <div ref={cardRef} tabIndex={-1} className="sm-card" role="group" aria-label={`${card.place.name}: its readings and lessons`}>
            <button type="button" className="sm-card-x" aria-label="Close" onClick={closeCard}>
              ×
            </button>
            <p className="sm-card-title">{card.place.name}</p>
            <p className="sm-card-region">
              {REGION_BY_ID[card.place.region].name}
              {card.place.start ? ` · ${card.place.start}` : ""}
            </p>
            {(it ? card.paths.filter((p) => p.it.id === it.id) : card.paths).map(({ it: x, stop }) => (
              <div key={x.id} className="sm-card-path">
                {!it && <p className="sm-card-ptitle">{shortName(x.title)}</p>}
                {stop.pins.map((pn) => (
                  <p key={pn.why} className="sm-card-why">
                    {pn.why}
                    {pn.sure < 2 && <span className="sm-sure"> ({SURE_WORD[pn.sure]})</span>}
                  </p>
                ))}
                <ul className="sm-card-lessons">
                  {stop.lessons.map((n) => (
                    <li key={n}>
                      <button type="button" onClick={() => onChoose(x.id, n)} className="sm-lesson-btn">
                        <span aria-hidden className={x.isDone(n) ? "sm-dot sm-dot-done" : "sm-dot"} />
                        Lesson {n}: {x.lessonTitles[n - 1]}
                        {x.isDone(n) && <span className="sr-only"> (done)</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="sw-ctls">
          <button type="button" className="sw-ctl" aria-label="Zoom in" onClick={() => zoomBy(1.6)} disabled={view.z >= ZMAX - 0.01}>
            +
          </button>
          <button type="button" className="sw-ctl" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.6)} disabled={view.z <= 1.01}>
            &minus;
          </button>
          <button type="button" className="sw-ctl" aria-label="Fit the places again" onClick={home}>
            <span aria-hidden>&#x2316;</span>
          </button>
        </div>
        {!card && (
          <p className="sw-hint" aria-hidden>
            Tap a place &middot; drag to roam &middot; pinch to zoom
          </p>
        )}
      </div>
      <p className="sm-credit">Map: Natural Earth. Places are where each tradition began, or where its book is set or comes from; &ldquo;by tradition&rdquo; and &ldquo;approximate&rdquo; mark the less certain ones.</p>

      {/* the same in words: nothing depends on the map */}
      {it ? (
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
      ) : null}
      <ul className="sw-list lg:sr-only">
        {items.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => onChoose(x.id)} className="sw-list-btn">
              <span className="sw-list-title">{x.title}</span>
              <span className="sw-list-meta">
                {stands.get(x.id)!.card} &middot; {x.stops.length} places
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
