"use client";
/**
 * The Study paths landing map (my brother, hub bcb361d0, Dec 13: "look more like a map... semi realistic, semi cartoonish...
 * old style maps like the LOTR or Game of Thrones intros"): an inked fantasy map of one small world. Each path has its own
 * homebase with a wooden trailhead sign (no boxes) and its own route across the land: the water path follows the river
 * from its harbour, the creation path wanders through a garden valley, the word path is a road over the hills, the mercy
 * path a country lane from a village well. One waymarker (a small stone) per lesson, spread evenly along the route;
 * lessons done are inked, the next one has a ring that gently pulses (not with reduced motion).
 *
 * The world is data (data/study-map/world.json) and its geometry lib/study-map.ts (tested: scripts/test-study-map.mts).
 * The drawing is hand-drawn-looking: seeded wobble (the same on the server and in the browser), coast ripples, hatched
 * mountains, tree clumps, a tapering river, dotted trails, hand-lettered zone names, a compass rose and a cartouche.
 * The mountains and the far north are under mist ("Unexplored"): hooks for the fog of war and the landmarks to come.
 *
 * It pans and zooms: drag, wheel (around the cursor), two-finger pinch, + / - / reset, double-click or double-tap, arrow
 * keys on the focused map. The view is the SVG's own viewBox (so it is the same on the server), and `z` is how far in
 * (1 = the whole map, up to 4). Pointer events only, nothing newer than Safari 15.6 has.
 *
 * Two layers over one parchment: the drawing underneath (aria-hidden, drawn once), and over it the signs and stones (the
 * only things a screen reader or the Tab key meets), which grow a little when zoomed far out so they stay readable. A plain
 * list of the paths sits under the map, so nothing depends on panning (visible on phones; for screen readers on desktop).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  coastLine,
  lakeOutline,
  landOutline,
  offsetLine,
  riverRibbon,
  rng,
  routeOf,
  scatter,
  toD,
  WORLD,
  type Glyph,
  type Pt,
  type Route,
  type WorldPath,
} from "@/lib/study-map";

export type MapItem = {
  id: string;
  title: string;
  /** "20 lessons · 7 of 20 lit" */
  meta: string;
  /** "Start", "Continue: Lesson 8", "Look back" */
  action: string;
  sizes: number[];
  isDone: (n: number) => boolean;
};

const W = WORLD.width;
const H = WORLD.height;
const ZMAX = 4;
const reduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/* ---------------- what each path says about itself ---------------- */

type Standing = { total: number; done: number; current: number | null; finished: boolean; short: string; card: string };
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
    short: finished ? "Walked" : done > 0 ? `${done} of ${total}` : "Start here",
    card: finished ? `All ${total} lessons done · ${it.action}` : done > 0 ? `Lesson ${current} of ${total} · ${it.action}` : `${total} lessons · ${it.action}`,
  };
}
/** "Creation across traditions" -> "Creation": the board is small. */
const boardName = (t: string) => t.replace(/ across traditions$/i, "");

/* ---------------- the drawing (once) ---------------- */

type Geo = {
  coast: Pt[];
  land: Pt[];
  ripples: { d: string; w: number; o: number; dash: string }[];
  shade: string;
  ribbon: string;
  lakes: { d: string; rx: number; cx: number; cy: number; ry: number }[];
  glyphs: Glyph[];
  lines: { id: string; d: string; terrain: WorldPath["terrain"] }[];
  routes: Route[];
};
let geoCache: Geo | null = null;
function geo(): Geo {
  if (geoCache) return geoCache;
  const routes = WORLD.paths.map((p) => routeOf(p, [20]));
  const coast = coastLine();
  const ripples = [
    { d: 14, w: 1.5, o: 0.7, dash: "46 10 14 12" },
    { d: 30, w: 1.2, o: 0.5, dash: "26 14 40 18" },
    { d: 50, w: 1, o: 0.34, dash: "14 22 30 26" },
    { d: 74, w: 0.9, o: 0.2, dash: "10 30 22 40" },
  ].map((r) => ({ d: toD(offsetLine(coast, r.d)), w: r.w, o: r.o, dash: r.dash }));
  return (geoCache = {
    coast,
    land: landOutline(),
    ripples,
    shade: toD(offsetLine(coast, -8)),
    ribbon: toD(riverRibbon(), true),
    lakes: WORLD.lakes.map((l) => ({ d: toD(lakeOutline(l), true), rx: l.rx, ry: l.ry, cx: l.cx, cy: l.cy })),
    glyphs: scatter(WORLD, routes),
    lines: routes.map((r, i) => ({ id: r.id, d: r.d, terrain: WORLD.paths[i].terrain })),
    routes,
  });
}

const n1 = (v: number) => Math.round(v * 10) / 10;

function Mountain({ g }: { g: Glyph }) {
  const { x, y, s } = g;
  const k = g.v === 0 ? -0.1 : g.v === 1 ? 0.05 : 0;
  const px = x + k * s, py = y - s;
  const out = `M${n1(x - 0.78 * s)} ${n1(y)}L${n1(px)} ${n1(py)}L${n1(px + 0.25 * s)} ${n1(py + 0.2 * s)}L${n1(x + 0.84 * s)} ${n1(y)}`;
  let hatch = "";
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const ax = px + (x + 0.12 * s - px) * t, ay = py + (y - py) * t;
    const bx = px + 0.25 * s + (x + 0.84 * s - px - 0.25 * s) * t, by = py + 0.2 * s + (y - py - 0.2 * s) * t;
    hatch += `M${n1(ax)} ${n1(ay)}L${n1(bx)} ${n1(by)}`;
  }
  // a smaller peak beside it, for a range
  const sx = x - 0.62 * s, ss = s * 0.5;
  const small = `M${n1(sx - 0.6 * ss)} ${n1(y)}L${n1(sx)} ${n1(y - ss)}L${n1(sx + 0.7 * ss)} ${n1(y)}`;
  return (
    <g>
      <path d={`${out}Z`} className="sw-land-fill sw-line" strokeWidth={1.7} />
      <path d={`M${n1(px)} ${n1(py)}L${n1(x + 0.12 * s)} ${n1(y)}`} className="sw-line" strokeWidth={1.2} />
      <path d={hatch} className="sw-line" strokeWidth={0.95} opacity={0.75} />
      {g.v === 2 && <path d={small} className="sw-land-fill sw-line" strokeWidth={1.3} />}
    </g>
  );
}
function Hill({ g }: { g: Glyph }) {
  const { x, y, s } = g;
  const top = y - 0.8 * s;
  // a rolling hill: the crest inked, the base left open, short strokes down the shaded flank
  const crest = `M${n1(x - s)} ${n1(y)}C${n1(x - 0.8 * s)} ${n1(top + 0.1 * s)} ${n1(x - 0.3 * s)} ${n1(top)} ${n1(x + 0.05 * s)} ${n1(top + 0.05 * s)}C${n1(x + 0.5 * s)} ${n1(top + 0.1 * s)} ${n1(x + 0.8 * s)} ${n1(y - 0.3 * s)} ${n1(x + 1.05 * s)} ${n1(y)}`;
  let hatch = "";
  for (let i = 0; i < 5; i++) {
    const hx = x + (0.08 + i * 0.17) * s;
    hatch += `M${n1(hx)} ${n1(top + (0.16 + i * 0.03) * s + i * 0.05 * s)}v${n1(0.22 * s + i * 0.02 * s)}`;
  }
  return (
    <g>
      <path d={`${crest}Z`} className="sw-land-fill" />
      <path d={crest} className="sw-line" strokeWidth={1.7} />
      <path d={hatch} className="sw-line" strokeWidth={1} opacity={0.65} />
      <path d={`M${n1(x - 0.55 * s)} ${n1(y + 2)}h${n1(0.9 * s)}`} className="sw-line" strokeWidth={0.8} opacity={0.35} />
    </g>
  );
}
function Tree({ g }: { g: Glyph }) {
  const { x, y, s } = g;
  const r = s * 0.5;
  const crown = `M${n1(x - r)} ${n1(y)}C${n1(x - r * 1.5)} ${n1(y - r * 0.4)} ${n1(x - r * 1.1)} ${n1(y - r * 1.5)} ${n1(x - r * 0.3)} ${n1(y - r * 1.3)}C${n1(x - r * 0.2)} ${n1(y - r * 2.1)} ${n1(x + r * 1.1)} ${n1(y - r * 2)} ${n1(x + r * 0.9)} ${n1(y - r * 1.1)}C${n1(x + r * 1.7)} ${n1(y - r * 1.1)} ${n1(x + r * 1.5)} ${n1(y - r * 0.1)} ${n1(x + r)} ${n1(y)}Z`;
  return (
    <g>
      <path d={`M${n1(x)} ${n1(y)}L${n1(x)} ${n1(y + r * 0.9)}`} className="sw-line" strokeWidth={1.4} />
      <path d={crown} className="sw-land-fill sw-line" strokeWidth={1.4} />
      <path d={`M${n1(x - r * 0.1)} ${n1(y - r * 0.7)}q${n1(r * 0.4)} ${n1(-r * 0.3)} ${n1(r * 0.7)} ${n1(r * 0.1)}`} className="sw-line" strokeWidth={0.8} opacity={0.7} />
    </g>
  );
}
function Reeds({ g }: { g: Glyph }) {
  const { x, y, s } = g;
  let d = "";
  for (let i = -1; i <= 1; i++) d += `M${n1(x + i * s * 0.28)} ${n1(y)}q${n1(i * s * 0.1)} ${n1(-s * 0.5)} ${n1(i * s * 0.26)} ${n1(-s * 0.95)}`;
  return (
    <g>
      <path d={d} className="sw-line" strokeWidth={1.2} />
      <path d={`M${n1(x - s * 0.7)} ${n1(y + 2)}h${n1(s * 1.4)}M${n1(x - s * 0.4)} ${n1(y + 5)}h${n1(s * 0.8)}`} className="sw-line" strokeWidth={0.8} opacity={0.6} />
    </g>
  );
}
const glyph = (g: Glyph, i: number) =>
  g.kind === "mountains" ? <Mountain key={i} g={g} /> : g.kind === "hills" ? <Hill key={i} g={g} /> : g.kind === "forest" ? <Tree key={i} g={g} /> : <Reeds key={i} g={g} />;

function House({ x, y, s = 1, v = 0 }: { x: number; y: number; s?: number; v?: number }) {
  const w = 15 * s, h = 10 * s, rh = 8 * s;
  return (
    <g>
      <path d={`M${n1(x)} ${n1(y)}h${n1(w)}v${n1(-h)}h${n1(-w)}z`} className="sw-land-fill sw-line" strokeWidth={1.3} />
      <path d={`M${n1(x - 2.5 * s)} ${n1(y - h)}L${n1(x + w / 2 + (v ? 1.5 : 0))} ${n1(y - h - rh)}L${n1(x + w + 2.5 * s)} ${n1(y - h)}Z`} className="sw-roof sw-line" strokeWidth={1.3} />
      <path d={`M${n1(x + w * 0.4)} ${n1(y)}v${n1(-h * 0.5)}h${n1(w * 0.2)}v${n1(h * 0.5)}`} className="sw-line" strokeWidth={0.9} />
    </g>
  );
}

function Home({ p }: { p: WorldPath }) {
  const { x, y, kind } = p.home;
  if (kind === "harbour")
    return (
      <g>
        <path d={`M${x - 34} ${y + 14}L${x - 86} ${y + 22}M${x - 34} ${y + 19}L${x - 84} ${y + 27}`} className="sw-line" strokeWidth={2} />
        <path d={`M${x - 110} ${y + 26}q10 9 22 0z`} className="sw-roof sw-line" strokeWidth={1.2} />
        <path d={`M${x - 99} ${y + 26}v-17l9 12`} className="sw-line" strokeWidth={1} />
        <House x={x - 30} y={y - 4} s={1.05} />
        <House x={x - 6} y={y - 12} s={1.1} v={1} />
        <House x={x + 20} y={y - 2} />
        <House x={x - 16} y={y + 14} s={0.9} v={1} />
        <House x={x + 12} y={y + 18} s={0.95} />
        <path d={`M${x + 36} ${y + 10}q8-4 16 0M${x + 40} ${y + 17}q6-3 12 0`} className="sw-line" strokeWidth={0.8} opacity={0.6} />
      </g>
    );
  if (kind === "garden")
    return (
      <g>
        <path d={`M${x - 46} ${y - 26}h92v52h-92z`} className="sw-line" strokeWidth={1.4} strokeDasharray="5 3" />
        {[-14, 0, 14].map((o) => (
          <path key={o} d={`M${x - 38} ${y + o}h76`} className="sw-line" strokeWidth={0.9} strokeDasharray="1 4" strokeLinecap="round" />
        ))}
        <path d={`M${x - 20} ${y - 22}v44M${x + 4} ${y - 22}v44`} className="sw-line" strokeWidth={0.7} opacity={0.5} strokeDasharray="1 5" />
        <House x={x - 74} y={y + 8} s={1.1} />
        <Tree g={{ kind: "forest", x: x + 62, y: y - 4, s: 18, v: 0 }} />
        <Tree g={{ kind: "forest", x: x + 54, y: y + 24, s: 15, v: 0 }} />
        <Tree g={{ kind: "forest", x: x - 52, y: y - 40, s: 15, v: 0 }} />
      </g>
    );
  if (kind === "hill-town")
    return (
      <g>
        <path d={`M${x - 70} ${y + 26}Q${x - 18} ${y - 44} ${x + 70} ${y + 26}Z`} className="sw-land-fill sw-line" strokeWidth={1.6} />
        <path d={`M${x - 46} ${y + 16}q30 -24 80 -4M${x - 58} ${y + 23}q40 -20 100 -6`} className="sw-line" strokeWidth={0.8} opacity={0.6} />
        <House x={x - 44} y={y + 14} s={0.85} />
        <House x={x - 22} y={y + 2} s={0.9} v={1} />
        <House x={x + 30} y={y + 12} s={0.85} />
        <House x={x + 8} y={y + 22} s={0.8} v={1} />
        {/* the tower, and the library under it */}
        <path d={`M${x - 8} ${y - 6}V${y - 44}h18V${y - 6}Z`} className="sw-land-fill sw-line" strokeWidth={1.5} />
        <path d={`M${x - 10} ${y - 44}v-6h4v3h4v-3h4v3h4v-3h4v6Z`} className="sw-land-fill sw-line" strokeWidth={1.2} />
        <path d={`M${x + 1} ${y - 38}v8M${x + 1} ${y - 50}V${y - 64}l12 4l-12 4`} className="sw-line" strokeWidth={1.1} />
      </g>
    );
  return (
    <g>
      <path d={`M${x - 60} ${y + 8}H${x + 60}M${x} ${y - 36}V${y + 50}`} className="sw-line" strokeWidth={2.2} strokeDasharray="9 5" />
      <House x={x - 52} y={y - 4} />
      <House x={x - 36} y={y + 28} s={0.95} v={1} />
      <House x={x + 22} y={y - 14} s={1.05} v={1} />
      <House x={x + 34} y={y + 30} />
      <House x={x - 20} y={y - 28} s={0.9} />
      {/* the well */}
      <circle cx={x} cy={y + 8} r={7.5} className="sw-land-fill sw-line" strokeWidth={1.4} />
      <circle cx={x} cy={y + 8} r={3.4} className="sw-water-fill sw-line" strokeWidth={0.9} />
      <path d={`M${x - 8} ${y + 8}v-12M${x + 8} ${y + 8}v-12M${x - 11} ${y - 4}L${x} ${y - 12}L${x + 11} ${y - 4}`} className="sw-line" strokeWidth={1.1} />
    </g>
  );
}

function Compass({ x, y }: { x: number; y: number }) {
  const pt = (a: number, r: number) => `${n1(x + Math.sin(a) * r)} ${n1(y - Math.cos(a) * r)}`;
  const long = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
  return (
    <g>
      <circle cx={x} cy={y} r={52} className="sw-line" strokeWidth={1.6} />
      <circle cx={x} cy={y} r={44} className="sw-line" strokeWidth={0.8} strokeDasharray="2 4" />
      {[1, 3, 5, 7].map((i) => {
        const a = (i * Math.PI) / 4;
        return <path key={i} d={`M${pt(a, 6)}L${pt(a + 0.35, 18)}L${pt(a, 40)}L${pt(a - 0.35, 18)}Z`} className="sw-land-fill sw-line" strokeWidth={1.1} />;
      })}
      {long.map((a, i) => (
        <g key={i}>
          <path d={`M${pt(a, 66)}L${pt(a + 0.3, 12)}L${x} ${y}Z`} className="sw-ink-fill sw-line" strokeWidth={1.2} />
          <path d={`M${pt(a, 66)}L${pt(a - 0.3, 12)}L${x} ${y}Z`} className="sw-land-fill sw-line" strokeWidth={1.2} />
        </g>
      ))}
      <text x={x} y={y - 74} textAnchor="middle" className="sw-hand" fontSize={22}>
        N
      </text>
    </g>
  );
}

function Cartouche() {
  const { x, y, w, h } = WORLD.cartouche;
  return (
    <g>
      <path d={`M${x} ${y + 8}Q${x + w / 2} ${y - 6} ${x + w} ${y + 8}L${x + w + 8} ${y + h / 2}L${x + w} ${y + h - 8}Q${x + w / 2} ${y + h + 6} ${x} ${y + h - 8}L${x - 8} ${y + h / 2}Z`} className="sw-board-fill sw-line" strokeWidth={2.2} />
      <path d={`M${x + 10} ${y + 16}Q${x + w / 2} ${y + 6} ${x + w - 10} ${y + 16}M${x + 10} ${y + h - 16}Q${x + w / 2} ${y + h - 6} ${x + w - 10} ${y + h - 16}`} className="sw-line" strokeWidth={0.9} />
      <text x={x + w / 2} y={y + h / 2 + 2} textAnchor="middle" className="sw-hand" fontSize={27} letterSpacing="0.05em">
        The Study Paths
      </text>
      <text x={x + w / 2} y={y + h / 2 + 24} textAnchor="middle" className="sw-hand" fontSize={13} opacity={0.8}>
        one lesson at a time
      </text>
    </g>
  );
}

/** The part of the map that never changes: parchment, sea, land, river, glyphs, trails, homebases. Drawn once. */
function StaticLayer() {
  const g = geo();
  return (
    <>
      <defs>
        <clipPath id="swclip">
          <rect width={W} height={H} />
        </clipPath>
        <radialGradient id="swburn" cx="50%" cy="50%" r="72%">
          <stop offset="62%" stopColor="var(--map-burn)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--map-burn)" stopOpacity="0.55" />
        </radialGradient>
        <radialGradient id="swmist">
          <stop offset="0%" stopColor="var(--map-mist)" stopOpacity="0.96" />
          <stop offset="55%" stopColor="var(--map-mist)" stopOpacity="0.88" />
          <stop offset="100%" stopColor="var(--map-mist)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath="url(#swclip)">
        <rect width={W} height={H} className="sw-sea-fill" />
        {g.ripples.map((r, i) => (
          <path key={i} d={r.d} className="sw-line" strokeWidth={r.w} opacity={r.o} strokeDasharray={r.dash} />
        ))}
        <path d={toD(g.land, true)} className="sw-land-fill" />
        <path d={g.shade} className="sw-line" strokeWidth={5} opacity={0.12} />
        <path d={g.shade} className="sw-line" strokeWidth={1} opacity={0.5} strokeDasharray="2 6" />
        <path d={toD(g.coast)} className="sw-line" strokeWidth={2.6} />

        {g.lakes.map((l, i) => (
          <g key={i}>
            <path d={l.d} className="sw-water-fill sw-line" strokeWidth={1.8} />
            <path d={`M${l.cx - l.rx * 0.5} ${l.cy - l.ry * 0.2}q${l.rx * 0.18} -5 ${l.rx * 0.4} 0M${l.cx - l.rx * 0.1} ${l.cy + l.ry * 0.3}q${l.rx * 0.2} -5 ${l.rx * 0.45} 0M${l.cx + l.rx * 0.2} ${l.cy - l.ry * 0.35}q${l.rx * 0.15} -4 ${l.rx * 0.3} 0`} className="sw-line" strokeWidth={0.9} opacity={0.6} />
          </g>
        ))}
        <path d={g.ribbon} className="sw-water-fill sw-line" strokeWidth={1.6} />

        {g.glyphs.map(glyph)}

        {g.lines.map((l) => (
          <path key={l.id} d={l.d} className={`sw-route sw-route-${l.terrain}`} />
        ))}
        {WORLD.paths.map((p) => (
          <Home key={p.id} p={p} />
        ))}
        <Compass x={WORLD.compass.x} y={WORLD.compass.y} />
        <Cartouche />
        {WORLD.zones
          .filter((z) => !z.revealed && z.mist)
          .map((z, i) => (
            <g key={z.id}>
              <ellipse cx={z.mist!.cx} cy={z.mist!.cy} rx={z.mist!.rx} ry={z.mist!.ry} fill="url(#swmist)" />
              <MistWisps cx={z.mist!.cx} cy={z.mist!.cy} rx={z.mist!.rx} ry={z.mist!.ry} seed={40 + i} />
            </g>
          ))}
        <rect width={W} height={H} fill="url(#swburn)" />
        <rect x={12} y={12} width={W - 24} height={H - 24} className="sw-line" strokeWidth={3} />
        <rect x={20} y={20} width={W - 40} height={H - 40} className="sw-line" strokeWidth={1} />
      </g>
    </>
  );
}

/** A few loose curls of mist, inked lightly over the fog. */
function MistWisps({ cx, cy, rx, ry, seed }: { cx: number; cy: number; rx: number; ry: number; seed: number }) {
  const r = rng(seed);
  let d = "";
  for (let i = 0; i < 9; i++) {
    const x = cx + (r() - 0.5) * rx * 1.4, y = cy + (r() - 0.5) * ry * 1.3, l = 50 + r() * 70;
    d += `M${n1(x)} ${n1(y)}q${n1(l * 0.3)} ${n1(-14 - r() * 8)} ${n1(l * 0.6)} ${n1(-2)}t${n1(l * 0.5)} ${n1(2)}`;
  }
  return <path d={d} className="sw-line" strokeWidth={1.1} opacity={0.38} strokeLinecap="round" />;
}

/* ---------------- the labels, signs and stones (they grow when zoomed far out) ---------------- */

function ZoneLabels({ b }: { b: number }) {
  return (
    <g aria-hidden>
      {WORLD.zones.map((z) => {
        const { x, y, rot, arc } = z.label;
        const id = `swl-${z.id}`;
        const size = (z.revealed ? 30 : 24) * b;
        return (
          <g key={z.id} transform={`rotate(${rot} ${x} ${y})`}>
            <path id={id} d={`M${x - 260} ${y}Q${x} ${y - arc * 2} ${x + 260} ${y}`} fill="none" />
            <text className={`sw-hand sw-zone ${z.revealed ? "" : "sw-unexplored"}`} fontSize={size}>
              <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
                {z.revealed ? z.name : "Unexplored"}
              </textPath>
            </text>
          </g>
        );
      })}
      {WORLD.seaLabels.map((s) => (
        <text key={s.text} x={s.x} y={s.y} transform={`rotate(${s.rot} ${s.x} ${s.y})`} textAnchor="middle" className="sw-hand sw-sea" fontSize={26 * b}>
          {s.text}
        </text>
      ))}
    </g>
  );
}

function Sign({
  p,
  it,
  st,
  b,
  onChoose,
  onTip,
  refEl,
}: {
  p: WorldPath;
  it: MapItem;
  st: Standing;
  b: number;
  onChoose: () => void;
  onTip: (on: boolean) => void;
  refEl: (el: SVGGElement | null) => void;
}) {
  const name = boardName(it.title);
  const bw = name.length * 9.4 + 26;
  const dir = p.sign.flip ? -1 : 1;
  const board = `M${2 * dir} -58H${bw * dir}L${(bw + 13) * dir} -44L${bw * dir} -30H${2 * dir}Z`;
  const tagW = st.short.length * 7.7 + 16;
  const act = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChoose();
    }
  };
  return (
    <g
      ref={refEl}
      transform={`translate(${p.sign.x} ${p.sign.y}) scale(${b})`}
      role="button"
      tabIndex={0}
      aria-label={`${it.title}: ${st.card}`}
      className="sw-sign sw-hit"
      onClick={onChoose}
      onKeyDown={act}
      onMouseEnter={() => onTip(true)}
      onMouseLeave={() => onTip(false)}
      onFocus={() => onTip(true)}
      onBlur={() => onTip(false)}
    >
      <ellipse cx={0} cy={3} rx={13} ry={4} className="sw-shadow" />
      <rect x={-2.4} y={-60} width={4.8} height={63} rx={1.2} className="sw-wood sw-line" strokeWidth={1.3} />
      <path d={board} className="sw-wood sw-board sw-line" strokeWidth={1.7} />
      <path d={`M${6 * dir} -52H${(bw - 4) * dir}`} className="sw-line" strokeWidth={0.7} opacity={0.35} />
      <text x={(p.sign.flip ? -13 : 13) * 1} y={-38.5} fontSize={17} textAnchor={p.sign.flip ? "end" : "start"} className="sw-board-text">
        {name}
      </text>
      <path d={`M${(p.sign.flip ? -6 : 6) * 1} -30v6`} className="sw-line" strokeWidth={1} />
      <rect x={p.sign.flip ? -6 - tagW : 6} y={-25} width={tagW} height={17} rx={2} className="sw-wood sw-tag sw-line" strokeWidth={1.2} />
      <text x={(p.sign.flip ? -6 - tagW : 6) + tagW / 2} y={-12.5} fontSize={11.5} textAnchor="middle" className="sw-board-text">
        {st.short}
      </text>
      {/* a bigger target for a finger, and for the pointer to stay "over" the sign */}
      <rect x={p.sign.flip ? -(bw + 16) : -4} y={-62} width={bw + 20} height={68} fill="transparent" />
    </g>
  );
}

function Stones({ r, it, st, b, showNums, onLesson }: { r: Route; it: MapItem; st: Standing; b: number; showNums: boolean; onLesson: (n: number) => void }) {
  // the way walked: inked from the homebase to the last lesson done
  let lastDone = -1;
  for (const s of r.stones) if (it.isDone(s.n)) lastDone = s.i;
  const walked = lastDone >= 0 ? toD(r.line.slice(0, lastDone + 2)) : "";
  return (
    <g>
      {walked && <path d={walked} className="sw-walked" />}
      {r.stones.map((s) => {
        const done = it.isDone(s.n);
        const cur = st.current === s.n;
        const label = `${it.title}, lesson ${s.n}${done ? ", done" : cur ? ", next" : ""}`;
        return (
          <g
            key={s.n}
            transform={`translate(${n1(s.x)} ${n1(s.y)}) scale(${b})`}
            role="button"
            tabIndex={0}
            aria-label={label}
            className="sw-stone sw-hit"
            onClick={() => onLesson(s.n)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onLesson(s.n);
              }
            }}
          >
            <title>{`Lesson ${s.n}`}</title>
            <circle r={13} fill="transparent" />
            {cur && <circle r={12.5} className="sw-ring sw-pulse" />}
            {s.partEnd && <ellipse cx={0} cy={-9} rx={4.2} ry={2.8} className={done ? "sw-stone-done sw-line" : "sw-stone-open sw-line"} strokeWidth={1.2} />}
            <ellipse rx={7.2} ry={5.8} className={`${done ? "sw-stone-done" : cur ? "sw-stone-cur" : "sw-stone-open"} sw-line`} strokeWidth={1.5} />
            {showNums && (
              <text y={3.1} textAnchor="middle" fontSize={8.6} className={done ? "sw-num sw-num-done" : "sw-num"}>
                {s.n}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/* ---------------- pan and zoom ---------------- */

type View = { z: number; cx: number; cy: number };
type Size = { w: number; h: number };
const ppu0Of = (s: Size) => Math.min(s.w / W, s.h / H);
function clampView(v: View, s: Size): View {
  const z = clamp(v.z, 1, ZMAX);
  const ppu = ppu0Of(s) * z;
  const vw = s.w / ppu, vh = s.h / ppu;
  return { z, cx: vw >= W ? W / 2 : clamp(v.cx, vw / 2, W - vw / 2), cy: vh >= H ? H / 2 : clamp(v.cy, vh / 2, H - vh / 2) };
}
/** The first view: the whole map; on a tall phone screen, as wide as fits the height, so the signs can be read. */
function firstView(s: Size): View {
  if (s.w >= s.h) return { z: 1, cx: W / 2, cy: H / 2 };
  return clampView({ z: s.h / H / ppu0Of(s), cx: 660, cy: H / 2 }, s);
}

export function StudyWorldMap({ items, onChoose, from, initialSize }: { items: MapItem[]; onChoose: (id: string, lesson?: number) => void; from: string | null; initialSize?: Size }) {
  const shown = useMemo(() => WORLD.paths.map((p) => ({ p, it: items.find((x) => x.id === p.id) })).filter((x): x is { p: WorldPath; it: MapItem } => !!x.it), [items]);
  const routes = useMemo(() => shown.map(({ p, it }) => routeOf(p, it.sizes)), [shown]);
  const stands = shown.map(({ it }) => standing(it));
  const drawing = useMemo(() => <StaticLayer />, []);

  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>(initialSize ?? { w: W, h: H });
  const [view, setViewState] = useState<View>(() => firstView(initialSize ?? { w: W, h: H }));
  const viewRef = useRef(view);
  const sizeRef = useRef(size);
  const measured = useRef(false);
  const setView = useCallback((v: View) => {
    const c = clampView(v, sizeRef.current);
    viewRef.current = c;
    setViewState(c);
  }, []);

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
        const v = firstView({ w, h });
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
  }, [setView]);

  const ppu0 = ppu0Of(size);
  const ppu = ppu0 * view.z;
  const vw = size.w / ppu, vh = size.h / ppu;
  const vx = view.cx - vw / 2, vy = view.cy - vh / 2;
  /** Signs and stones grow when zoomed far out (a phone, the whole map) so they stay readable. */
  const boost = clamp(0.6 / ppu, 1, 2.4);
  const showNums = ppu * boost >= 1.2;

  /** Zoom to `z` keeping the map point (ax, ay) under the screen point (sx, sy). */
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
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // pointers: one drags, two pinch; a drag that moved is not a click
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ ax: number; ay: number; sx: number; sy: number } | null>(null);
  const pinch = useRef<{ d0: number; z0: number } | null>(null);
  const dragged = useRef(false);
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const start = useRef({ x: 0, y: 0 });

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest?.(".sw-ctl")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const l = local(e);
    ptrs.current.set(e.pointerId, l);
    if (ptrs.current.size === 1) {
      dragged.current = false;
      start.current = l;
      const a = worldAt(l.x, l.y);
      drag.current = { ax: a.x, ay: a.y, sx: l.x, sy: l.y };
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
      // the point under the middle of the fingers stays under it
      if (!drag.current) {
        const a = worldAt(mid.x, mid.y);
        drag.current = { ax: a.x, ay: a.y, sx: mid.x, sy: mid.y };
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
      // (the anchor is taken again, so the map doesn't jump by the 5 pixels)
      const a = worldAt(l.x, l.y);
      drag.current = { ax: a.x, ay: a.y, sx: l.x, sy: l.y };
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
      // (a drag that moved is not a click: cleared once the click that follows it has come and gone)
      window.setTimeout(() => {
        dragged.current = false;
      }, 60);
      try {
        box.current?.releasePointerCapture(e.pointerId);
      } catch {
        /* (not captured) */
      }
      // a double tap on a phone (a double click does it for a mouse)
      if (had && e.type === "pointerup" && e.pointerType !== "mouse" && !dragged.current) {
        const t = e.timeStamp, prev = lastTap.current;
        if (prev && t - prev.t < 320 && Math.hypot(l.x - prev.x, l.y - prev.y) < 30) {
          zoomIn(l.x, l.y);
          lastTap.current = null;
        } else lastTap.current = { t, x: l.x, y: l.y };
      }
    } else if (ptrs.current.size === 1) {
      // one finger left: it carries on as a drag from where it is
      const [rest] = Array.from(ptrs.current.values());
      const a = worldAt(rest.x, rest.y);
      drag.current = { ax: a.x, ay: a.y, sx: rest.x, sy: rest.y };
    }
  };
  const zoomIn = (sx: number, sy: number) => {
    if (viewRef.current.z >= ZMAX - 0.05) setView(firstView(sizeRef.current));
    else zoomBy(2, sx, sy);
  };
  const onDouble = (e: React.MouseEvent) => {
    if ((e.target as Element).closest?.(".sw-hit,.sw-ctl")) return;
    const l = local(e);
    zoomIn(l.x, l.y);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const v = viewRef.current;
    const step = 0.14;
    const move = (dx: number, dy: number) => setView({ ...v, cx: v.cx + dx * vw * step, cy: v.cy + dy * vh * step });
    if (e.key === "ArrowLeft") move(-1, 0);
    else if (e.key === "ArrowRight") move(1, 0);
    else if (e.key === "ArrowUp") move(0, -1);
    else if (e.key === "ArrowDown") move(0, 1);
    else if (e.key === "+" || e.key === "=") zoomBy(1.4);
    else if (e.key === "-" || e.key === "_") zoomBy(1 / 1.4);
    else if (e.key === "0") setView(firstView(sizeRef.current));
    else return;
    e.preventDefault();
  };

  // walking into a path (a short zoom and fade toward its sign) and coming back out to the map
  const [phase, setPhase] = useState<"idle" | "leave" | "arrive">(() => (from && !reduced() ? "arrive" : "idle"));
  // (coming back from a path: the zoom is aimed at that path's sign)
  const [aim, setAim] = useState<{ x: number; y: number } | null>(() => {
    const a = from && !reduced() ? WORLD.paths.find((x) => x.id === from) : null;
    const v0 = firstView(initialSize ?? { w: W, h: H });
    const s0 = initialSize ?? { w: W, h: H };
    const pp0 = ppu0Of(s0) * v0.z;
    return a ? { x: (a.sign.x - (v0.cx - s0.w / pp0 / 2)) * pp0, y: (a.sign.y - (v0.cy - s0.h / pp0 / 2)) * pp0 } : null;
  });
  const signs = useRef<Record<string, SVGGElement | null>>({});
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (from) signs.current[from]?.focus({ preventScroll: true });
    if (phase !== "arrive") return;
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setPhase("idle"));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
    // (only on arriving)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const choose = (id: string, lesson?: number) => {
    if (dragged.current || phase === "leave") return;
    if (reduced()) return onChoose(id, lesson);
    const p = WORLD.paths.find((x) => x.id === id)!;
    const at = lesson ? routes[shown.findIndex((x) => x.p.id === id)]?.stones[lesson - 1] ?? p.sign : p.sign;
    setAim({ x: (at.x - vx) * ppu, y: (at.y - vy) * ppu });
    setPhase("leave");
    timer.current = window.setTimeout(() => onChoose(id, lesson), 340);
  };

  // the small card over a sign: its path, where you are in it
  const [tip, setTip] = useState<string | null>(null);
  const tipAt = tip ? shown.findIndex((x) => x.p.id === tip) : -1;

  const cardW = 230;
  const card = tipAt >= 0 ? shown[tipAt] : null;
  const cardX = card ? clamp((card.p.sign.x - vx) * ppu + (card.p.sign.flip ? -cardW + 20 : -16), 8, Math.max(8, size.w - cardW - 8)) : 0;
  const cardY = card ? clamp((card.p.sign.y - vy) * ppu + 14 * boost, 8, Math.max(8, size.h - 96)) : 0;

  const hot = phase !== "idle";
  const vb = `${n1(vx)} ${n1(vy)} ${n1(vw)} ${n1(vh)}`;
  return (
    <div className="sw-wrap">
      <div
        ref={box}
        className="sw-map"
        role="group"
        aria-label="Map of the study paths. Arrow keys move the map, plus and minus zoom, zero shows all of it."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDoubleClick={onDouble}
        style={{ pointerEvents: phase === "leave" ? "none" : undefined }}
      >
        <div
          className="paths-zoom sw-stage"
          style={{
            transform: hot ? "scale(1.7)" : "scale(1)",
            transformOrigin: aim ? `${aim.x}px ${aim.y}px` : "50% 50%",
            opacity: hot ? 0 : 1,
          }}
        >
          <svg aria-hidden focusable="false" viewBox={vb} className="sw-svg">
            {drawing}
          </svg>
          <svg viewBox={vb} className="sw-svg sw-top" role="group" aria-label="Trailhead signs and waymarkers">
            <ZoneLabels b={boost} />
            {shown.map(({ p, it }, i) => (
              <Stones key={p.id} r={routes[i]} it={it} st={stands[i]} b={boost} showNums={showNums} onLesson={(n) => choose(p.id, n)} />
            ))}
            {shown.map(({ p, it }, i) => (
              <Sign
                key={p.id}
                p={p}
                it={it}
                st={stands[i]}
                b={boost}
                onChoose={() => choose(p.id)}
                onTip={(on) => setTip((cur) => (on ? p.id : cur === p.id ? null : cur))}
                refEl={(el) => {
                  signs.current[p.id] = el;
                }}
              />
            ))}
          </svg>
        </div>
        <div className="sw-grain" aria-hidden />
        {card && (
          <div className="sw-card" role="presentation" style={{ left: cardX, top: cardY, width: cardW }}>
            <span className="sw-card-title">{card.it.title}</span>
            <span className="sw-card-line">{stands[tipAt].card}</span>
          </div>
        )}
        <div className="sw-ctls">
          <button type="button" className="sw-ctl" aria-label="Zoom in" onClick={() => zoomBy(1.5)} disabled={view.z >= ZMAX - 0.01}>
            +
          </button>
          <button type="button" className="sw-ctl" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.5)} disabled={view.z <= 1.01}>
            &minus;
          </button>
          <button type="button" className="sw-ctl" aria-label="Show the whole map" onClick={() => setView(firstView(sizeRef.current))}>
            <span aria-hidden>&#x2316;</span>
          </button>
        </div>
        <p className="sw-hint" aria-hidden>
          Drag to roam &middot; scroll or pinch to zoom
        </p>
      </div>
      {/* the same paths as a plain list: nothing depends on panning (shown on phones; read by screen readers on desktop) */}
      <ul className="sw-list lg:sr-only">
        {shown.map(({ p, it }, i) => (
          <li key={p.id}>
            <button type="button" onClick={() => choose(p.id)} className="sw-list-btn">
              <span className="sw-list-title">{it.title}</span>
              <span className="sw-list-meta">
                {stands[i].card}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
