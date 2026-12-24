"use client";
/**
 * Globe (Time and place, study lab): the world in an orthographic projection, plain SVG (no WebGL), drag to turn it.
 * It marks where the scriptures on the site come from and the Bible lands (the map's detailed box). Tapping the Bible
 * lands, or choosing a chapter, turns the globe and zooms down into the Places map for that chapter; tapping another
 * marked region opens its set in Beyond the Bible. Land: Natural Earth 1:110m (public/places/globe.json). Respects
 * prefers-reduced-motion (no animation). Study lab v3 (hub 8d67bf83): the globe in the middle, the chapter picker and
 * the marked regions in the panel beside it (time-and-place-stage.tsx).
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PROJ } from "@/lib/time-and-place";
import { GLOBE_REGIONS, type GlobeFile } from "@/lib/time-and-place-beyond";
import { field } from "@/lib/time-and-place-axis";
import { findBook } from "@/lib/catalog";
import { loadJson } from "./time-and-place-map";
import { MapStage, PanelTitle } from "./time-and-place-stage";

const R = 200;
const RAD = Math.PI / 180;
type Rot = { lon: number; lat: number };

/** Orthographic projection about the centre c: [x, y, visible]. */
function orth(c: Rot, lon: number, lat: number): [number, number, boolean] {
  const p = lat * RAD;
  const p0 = c.lat * RAD;
  const dl = (lon - c.lon) * RAD;
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(dl);
  const x = R * Math.cos(p) * Math.sin(dl);
  const y = -R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(dl));
  return [x, y, cosc > 0];
}

/** A closed ring as a path: points behind the globe are pushed out to its edge, so a shape follows the rim. */
function ringPath(c: Rot, flat: number[]): string {
  let d = "";
  let any = false;
  for (let i = 0; i < flat.length; i += 2) {
    const p = orth(c, flat[i], flat[i + 1]);
    let x = p[0];
    let y = p[1];
    if (p[2]) any = true;
    else {
      const k = R / (Math.hypot(x, y) || 1);
      x *= k;
      y *= k;
    }
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return any ? `${d}Z` : "";
}

/** An open line (grid lines): only the visible parts. */
function linePath(c: Rot, pts: [number, number][]): string {
  let d = "";
  let pen = false;
  for (const [lon, lat] of pts) {
    const [x, y, vis] = orth(c, lon, lat);
    if (!vis) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    pen = true;
  }
  return d;
}

const GRID: [number, number][][] = (() => {
  const lines: [number, number][][] = [];
  for (let lon = -180; lon < 180; lon += 30) {
    const l: [number, number][] = [];
    for (let lat = -80; lat <= 80; lat += 5) l.push([lon, lat]);
    lines.push(l);
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const l: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 5) l.push([lon, lat]);
    lines.push(l);
  }
  return lines;
})();

/** The Bible lands box (the Places map's detailed area). */
const BIBLE_BOX: [number, number][] = (() => {
  const [w, s, e, n] = PROJ.detailBox;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) pts.push([w + ((e - w) * i) / 8, n]);
  for (let i = 1; i <= 8; i++) pts.push([e, n - ((n - s) * i) / 8]);
  for (let i = 1; i <= 8; i++) pts.push([e - ((e - w) * i) / 8, s]);
  for (let i = 1; i < 8; i++) pts.push([w, s + ((n - s) * i) / 8]);
  return pts;
})();
const BIBLE_CENTRE: Rot = { lon: (PROJ.detailBox[0] + PROJ.detailBox[2]) / 2, lat: (PROJ.detailBox[1] + PROJ.detailBox[3]) / 2 };

const clampLat = (v: number) => Math.max(-75, Math.min(75, v));
const wrap = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
const reduceMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Globe({
  books,
  book,
  chapter,
  showChapter,
  openSet,
}: {
  books: { id: string; name: string }[];
  book: string;
  chapter: number;
  showChapter: (book: string, chapter: number) => void;
  openSet: (id: string) => void;
}) {
  const [land, setLand] = useState<GlobeFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [rot, setRot] = useState<Rot>({ lon: 58, lat: 24 });
  const [scale, setScale] = useState(1);
  const [b, setB] = useState(book);
  const [c, setC] = useState(chapter);
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; rot: Rot; moved: boolean; id: number } | null>(null);
  const moved = useRef(false);
  const frame = useRef(0);

  useEffect(() => {
    let live = true;
    loadJson<GlobeFile>("/places/globe.json").then(
      (f) => {
        if (!live) return;
        setLand(f);
        setFailed(!f);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const landPaths = useMemo(() => (land ? land.land.map((r) => ringPath(rot, r)).filter(Boolean) : []), [land, rot]);
  const gridPaths = useMemo(() => GRID.map((l) => linePath(rot, l)).filter(Boolean), [rot]);
  const boxPath = useMemo(() => ringPath(rot, BIBLE_BOX.flat()), [rot]);
  const boxVisible = orth(rot, BIBLE_CENTRE.lon, BIBLE_CENTRE.lat)[2];

  /** Turn to a point and zoom in, then go. */
  const zoomTo = (to: Rot, zoom: number, done: () => void) => {
    if (busy) return;
    if (reduceMotion()) return done();
    setBusy(true);
    const from = { ...rot };
    const dLon = wrap(to.lon - from.lon);
    const t0 = performance.now();
    const turn = 600;
    const dive = 650;
    const step = (now: number) => {
      const t = now - t0;
      const e = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
      const f = e(Math.min(1, t / turn));
      setRot({ lon: from.lon + dLon * f, lat: from.lat + (to.lat - from.lat) * f });
      const g = e(Math.max(0, Math.min(1, (t - turn * 0.6) / dive)));
      setScale(Math.pow(zoom, g));
      if (t < turn * 0.6 + dive) frame.current = requestAnimationFrame(step);
      else {
        setBusy(false);
        setScale(1);
        done();
      }
    };
    frame.current = requestAnimationFrame(step);
  };
  const goBible = () => zoomTo(BIBLE_CENTRE, 9, () => showChapter(b, c));
  const goRegion = (id: string) => {
    const r = GLOBE_REGIONS.find((x) => x.id === id);
    if (!r) return;
    if (r.id === "bible") return goBible();
    if (r.set) {
      const set = r.set;
      zoomTo({ lon: r.lon, lat: r.lat }, 4, () => openSet(set));
    }
  };

  /* dragging */
  const toUnits = (el: Element) => (2 * R + 20) / (el.getBoundingClientRect().width || 1);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (busy) return;
    moved.current = false;
    drag.current = { x: e.clientX, y: e.clientY, rot: { ...rot }, moved: false, id: e.pointerId };
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 5) {
      d.moved = true;
      moved.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // (fine without)
      }
    }
    if (!d.moved) return;
    const u = toUnits(e.currentTarget);
    const k = (u / R) * (180 / Math.PI);
    setRot({ lon: wrap(d.rot.lon - dx * k), lat: clampLat(d.rot.lat + dy * k) });
  };
  const up = () => {
    drag.current = null;
  };
  const tap = (id: string) => {
    if (moved.current) return; // (the end of a drag isn't a tap)
    goRegion(id);
  };
  const onKey = (e: KeyboardEvent) => {
    const k: Record<string, [number, number]> = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] };
    const m = k[e.key];
    if (!m || busy) return;
    e.preventDefault();
    setRot((r) => ({ lon: wrap(r.lon + m[0]), lat: clampLat(r.lat + m[1]) }));
  };

  const entry = findBook("bible", b);
  const chapters = entry?.chapters ?? 1;

  const top = (
    <>
      <PanelTitle kicker="Globe" view="globe" sub="Where the scriptures on the site come from.">
        The world&apos;s scriptures
      </PanelTitle>
      <p className="text-sm text-muted">Drag to turn the globe. Tap the Bible lands to zoom into the map, or a marked region to see its places.</p>
      <div className="grid grid-cols-[1fr_5rem] gap-2">
        <label className="block">
          <span className="sr-only">Book</span>
          <select
            className={field}
            value={b}
            onChange={(e) => {
              setB(e.target.value);
              setC(1);
            }}
          >
            {books.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Chapter</span>
          <select className={field} value={c} onChange={(e) => setC(Number(e.target.value))}>
            {Array.from({ length: chapters }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button onClick={goBible} disabled={busy} className="col-span-2 min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink">
          Zoom into this chapter
        </button>
      </div>
    </>
  );

  const globe = (
    <>
      {failed && (
        <p className="text-sm text-muted">
          The globe couldn&apos;t be loaded.{" "}
          <button className="min-h-11 text-accent hover:underline" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>
        </p>
      )}

      <div
        className="mx-auto max-w-xl overflow-hidden rounded-2xl bg-panel outline-none focus-visible:ring-2 focus-visible:ring-accent"
        tabIndex={0}
        role="application"
        aria-label="Globe. Drag, or use the arrow keys, to turn it. The marked regions are listed beside the globe."
        onKeyDown={onKey}
      >
        <svg
          viewBox={`${-R - 10} ${-R - 10} ${2 * R + 20} ${2 * R + 20}`}
          className="block h-auto w-full select-none"
          style={{ touchAction: "none", cursor: busy ? "default" : "grab" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <g transform={`scale(${scale})`}>
            <circle r={R} className="fill-raised stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {gridPaths.map((d, i) => (
              <path key={i} d={d} className="fill-none stroke-line" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
            ))}
            {landPaths.map((d, i) => (
              <path key={i} d={d} className="fill-paper stroke-muted" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
            ))}
            {boxVisible && boxPath && (
              <path
                d={boxPath}
                className="cursor-pointer fill-accent stroke-accent"
                fillOpacity={0.25}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
                onClick={() => tap("bible")}
              />
            )}
            {GLOBE_REGIONS.map((r) => {
              const [x, y, vis] = orth(rot, r.lon, r.lat);
              if (!vis) return null;
              const live = r.id === "bible" || !!r.set;
              const s = 1 / scale;
              const left = r.side === "left" || x > 120;
              return (
                <g
                  key={r.id}
                  transform={`translate(${x} ${y}) scale(${s})`}
                  onClick={live ? () => tap(r.id) : undefined}
                  className={live ? "cursor-pointer" : undefined}
                >
                  {live && <circle r={8} fill="transparent" />}
                  <circle
                    r={live ? 5 : 3.5}
                    className={live ? "fill-accent stroke-paper" : "fill-muted stroke-paper"}
                    strokeWidth={1.5}
                  />
                  <text
                    x={left ? -8 : 8}
                    y={4}
                    fontSize={11}
                    textAnchor={left ? "end" : "start"}
                    className={live ? "fill-ink font-semibold" : "fill-muted"}
                    style={{ paintOrder: "stroke", stroke: "var(--paper)", strokeWidth: 3, strokeLinejoin: "round" }}
                  >
                    {r.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

    </>
  );

  const panel = (
    <>
      <ul className="space-y-1">
        {GLOBE_REGIONS.map((r) => {
          const live = r.id === "bible" || !!r.set;
          return (
            <li key={r.id}>
              {live ? (
                <button
                  onClick={() => goRegion(r.id)}
                  disabled={busy}
                  className="min-h-11 w-full rounded-xl px-2 py-1.5 text-left text-sm hover:bg-raised"
                >
                  <span className="font-semibold text-ink">{r.label}</span> <span className="text-muted">{r.works}</span>
                  <span className="text-accent"> {r.id === "bible" ? "Zoom into the map →" : "See the places →"}</span>
                </button>
              ) : (
                <p className="px-2 py-1.5 text-sm">
                  <span className="font-semibold text-ink">{r.label}</span> <span className="text-muted">{r.works}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-faint">
        The dots are rough centres of where each tradition&apos;s texts took shape, not exact places, and are shown in no order of
        importance.
      </p>
    </>
  );

  return <MapStage label="The globe: its regions" top={top} map={globe} panel={panel} />;
}
