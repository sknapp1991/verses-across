/**
 * The world behind the Study paths landing map (my brother, hub bcb361d0, Dec 13: "look more like a map... old style
 * maps like the LOTR or Game of Thrones intros"). The hand-authored data is data/study-map/world.json (a 1600x1000
 * design canvas: coast, river, lake, zones, glyph regions, and each path's homebase and route). This file holds its types,
 * the loader, and the pure geometry the drawing (components/study-world-map.tsx) and its test use:
 *   - smooth curves through the routes' control points, with a small deterministic hand wobble (seeded, never
 *     Math.random at render, so the server and the browser draw the same map),
 *   - one waymarker per lesson, spaced evenly by length along the route,
 *   - the scattered glyphs (mountains, hills, trees, reeds), kept off the routes, the river, the sea and the signs.
 * Hooks for later (nothing draws them yet beyond the mist): zones[].revealed (fog of war) and landmarks (herbs, animals
 * and places, each linking to verses, articles and lab pages).
 * Plain arithmetic only (Safari 15.6).
 */
import raw from "../../data/study-map/world.json";

export type Pt = { x: number; y: number };
export type Terrain = "trail" | "road" | "lane" | "bank";
export type HomeKind = "harbour" | "garden" | "hill-town" | "village";

export type Zone = {
  id: string;
  name: string;
  /** false: still under mist ("Unexplored"); fog of war will reveal it later */
  revealed: boolean;
  label: { x: number; y: number; rot: number; arc: number };
  mist?: { cx: number; cy: number; rx: number; ry: number };
};
export type Feature = { kind: "mountains" | "hills" | "forest" | "reeds"; cx: number; cy: number; rx: number; ry: number; count: number; size: number; gap: number; seed: number };
/** A herb, animal or place along the paths, for later (links to verses, articles and lab pages). */
export type Landmark = { id: string; kind: "herb" | "animal" | "place"; x: number; y: number; name: string; links: { verses: string[]; articles: string[]; lab: string[] } };
export type WorldPath = {
  id: string;
  terrain: Terrain;
  home: { x: number; y: number; kind: HomeKind };
  sign: { x: number; y: number; flip: boolean };
  route: [number, number][];
};
export type World = {
  name: string;
  width: number;
  height: number;
  coast: [number, number][];
  river: { name: string; points: [number, number][]; widthSource: number; widthMouth: number };
  lakes: { name: string; cx: number; cy: number; rx: number; ry: number; seed: number }[];
  zones: Zone[];
  seaLabels: { text: string; x: number; y: number; rot: number }[];
  features: Feature[];
  paths: WorldPath[];
  landmarks: Landmark[];
  compass: { x: number; y: number };
  cartouche: { x: number; y: number; w: number; h: number };
};

export const WORLD = raw as unknown as World;

/* ---------------- seeded noise ---------------- */

/** A small seeded generator (mulberry32): the same numbers for the same seed, on the server and in the browser. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A string to a seed (so a path id gives its own wobble). */
export function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ---------------- curves ---------------- */

const pt = (p: [number, number]): Pt => ({ x: p[0], y: p[1] });

/** A Catmull-Rom curve through the points (open), `per` samples a segment: smooth, with no corners at the points. */
export function smooth(points: Pt[], per = 12, closed = false): Pt[] {
  const n = points.length;
  if (n < 3) return points.slice();
  const out: Pt[] = [];
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

/** The line moved sideways by a slow, seeded wobble (a hand-drawn line): `amp` units at most, a new wobble every `knot` samples. */
export function wobble(line: Pt[], seed: number, amp = 1.4, knot = 5): Pt[] {
  if (line.length < 3 || amp === 0) return line;
  const r = rng(seed);
  const knots: number[] = [];
  for (let i = 0; i <= Math.ceil(line.length / knot) + 1; i++) knots.push((r() - 0.5) * 2 * amp);
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const k = i / knot, k0 = Math.floor(k), f = k - k0;
    const w = knots[k0] * (1 - f) + knots[k0 + 1] * f;
    return { x: p.x - (dy / len) * w, y: p.y + (dx / len) * w };
  });
}

const f1 = (v: number) => Math.round(v * 10) / 10;
/** An SVG path's `d` through the points. */
export function toD(line: Pt[], close = false): string {
  if (!line.length) return "";
  let d = `M${f1(line[0].x)} ${f1(line[0].y)}`;
  for (let i = 1; i < line.length; i++) d += `L${f1(line[i].x)} ${f1(line[i].y)}`;
  return close ? `${d}Z` : d;
}

export type Measured = { line: Pt[]; cum: number[]; length: number };
export function measure(line: Pt[]): Measured {
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
  return { line, cum, length: cum[cum.length - 1] };
}

/** The point at arc length s along a measured line, and the index of the sample just before it. */
export function pointAt(m: Measured, s: number): Pt & { i: number } {
  const t = Math.max(0, Math.min(m.length, s));
  let lo = 0, hi = m.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (m.cum[mid] <= t) lo = mid;
    else hi = mid;
  }
  const span = m.cum[hi] - m.cum[lo] || 1;
  const f = (t - m.cum[lo]) / span;
  return { x: m.line[lo].x + (m.line[hi].x - m.line[lo].x) * f, y: m.line[lo].y + (m.line[hi].y - m.line[lo].y) * f, i: lo };
}

/* ---------------- a path's route and waymarkers ---------------- */

export type Stone = { n: number; x: number; y: number; /** the route's sample just before it (to ink the way walked) */ i: number; /** the last lesson of a part */ partEnd: boolean };
export type Route = { id: string; line: Pt[]; length: number; d: string; stones: Stone[] };

/**
 * A path's route as drawn: the control points smoothed and given a hand wobble, then one waymarker per lesson, evenly
 * by length, the first a little in from the homebase and the last short of the end. `sizes`: lessons in each part.
 */
export function routeOf(p: WorldPath, sizes: number[]): Route {
  const count = sizes.reduce((a, b) => a + b, 0);
  const ctl = [{ x: p.home.x, y: p.home.y }, ...p.route.map(pt)];
  const line = wobble(smooth(ctl, 14), seedOf(p.id), 1.6, 6);
  const m = measure(line);
  const stones: Stone[] = [];
  const ends = new Set<number>();
  let run = 0;
  for (const s of sizes) ends.add((run += s));
  for (let k = 1; k <= count; k++) {
    const s = count === 1 ? m.length * 0.5 : m.length * (0.07 + 0.91 * ((k - 1) / (count - 1)));
    const q = pointAt(m, s);
    stones.push({ n: k, x: q.x, y: q.y, i: q.i, partEnd: ends.has(k) && k < count });
  }
  return { id: p.id, line, length: m.length, d: toD(line), stones };
}

/* ---------------- the land ---------------- */

/** The coast as drawn (smooth, wobbled): an open line from the top edge, down the west and along the south. */
export function coastLine(w: World = WORLD): Pt[] {
  return wobble(smooth(w.coast.map(pt), 10), 3, 2.2, 5);
}

/** The land as a closed outline (the coast, then up the right edge and back along the top). */
export function landOutline(w: World = WORLD): Pt[] {
  const c = coastLine(w);
  const first = c[0], last = c[c.length - 1];
  return [{ x: first.x, y: -40 }, ...c, { x: w.width + 40, y: last.y }, { x: w.width + 40, y: -40 }];
}

export function inside(poly: Pt[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

/** The river's centre line, smooth, source to mouth. */
export function riverLine(w: World = WORLD): Pt[] {
  return smooth(w.river.points.map(pt), 14);
}

/** The distance from a point to a line (its samples, so near enough for clearances). */
export function distTo(line: Pt[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)));
  }
  return best;
}

export type Glyph = { kind: Feature["kind"]; x: number; y: number; s: number; v: number };

/**
 * The scattered glyphs: each region's count, spread (a minimum gap), on land, off the river and lake, clear of every
 * route, homebase and sign, and of the glyphs placed before. Seeded: the same map every time. Sorted from the back
 * (top) to the front, so nearer ones draw over farther ones.
 */
export function scatter(w: World = WORLD, routes: Route[] = w.paths.map((p) => routeOf(p, [20]))): Glyph[] {
  const land = landOutline(w);
  const river = riverLine(w);
  const out: Glyph[] = [];
  for (const f of w.features) {
    const r = rng(f.seed);
    let placed = 0;
    for (let tries = 0; tries < f.count * 60 && placed < f.count; tries++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      const x = f.cx + Math.cos(a) * d * f.rx, y = f.cy + Math.sin(a) * d * f.ry;
      const s = f.size * (0.82 + r() * 0.4), v = Math.floor(r() * 3);
      const clear = f.kind === "mountains" ? 26 : f.kind === "hills" ? f.size * 0.95 + 8 : f.size * 1.1 + 6;
      if (x < 30 || x > w.width - 30 || y < 30 || y > w.height - 30 || !inside(land, x, y) || !inside(land, x - 40, y + 30)) continue;
      if (distTo(river, x, y) < 22 + s * 0.5) continue;
      if (w.lakes.some((l) => ((x - l.cx) / (l.rx + 24)) ** 2 + ((y - l.cy) / (l.ry + 24)) ** 2 < 1)) continue;
      if (routes.some((rt) => distTo(rt.line, x, y) < clear)) continue;
      if (w.paths.some((p) => Math.hypot(x - p.home.x, y - p.home.y) < 70 || Math.hypot(x - p.sign.x - (p.sign.flip ? -60 : 60), y - p.sign.y + 20) < 90)) continue;
      if (Math.hypot(x - w.compass.x, y - w.compass.y) < 70) continue;
      if (w.zones.some((z) => z.label.y > 0 && Math.abs(x - z.label.x) < 120 && Math.abs(y - z.label.y) < 24 && z.revealed)) continue;
      if (out.some((g) => g.kind === f.kind && Math.hypot(g.x - x, g.y - y) < f.gap)) continue;
      out.push({ kind: f.kind, x, y, s, v });
      placed++;
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

/**
 * A line moved to the seaward side by `d` (the ripples off the coast): the coast runs down the west and east along the
 * south, so "outwards" is to the right of its direction on the screen.
 */
export function offsetLine(line: Pt[], d: number): Pt[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)];
    const dx = b.x - a.x, dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: p.x - (dy / l) * d, y: p.y + (dx / l) * d };
  });
}

/** The river as a tapering ribbon (a closed outline): thin at its source in the mountains, wide at the sea. */
export function riverRibbon(w: World = WORLD): Pt[] {
  const c = riverLine(w);
  const m = measure(c);
  const left: Pt[] = [], right: Pt[] = [];
  const r = rng(5);
  let wob = 0;
  c.forEach((p, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const t = m.cum[i] / m.length;
    wob += (r() - 0.5) * 0.5;
    wob *= 0.9;
    const half = (w.river.widthSource + (w.river.widthMouth - w.river.widthSource) * Math.pow(t, 1.15)) / 2;
    left.push({ x: p.x - (dy / l) * (half + wob), y: p.y + (dx / l) * (half + wob) });
    right.push({ x: p.x + (dy / l) * (half - wob), y: p.y - (dx / l) * (half - wob) });
  });
  return [...left, ...right.reverse()];
}

/** The lake's outline: a wobbled ellipse. */
export function lakeOutline(l: World["lakes"][number]): Pt[] {
  const r = rng(l.seed);
  const pts: Pt[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.9 + r() * 0.2;
    pts.push({ x: l.cx + Math.cos(a) * l.rx * k, y: l.cy + Math.sin(a) * l.ry * k });
  }
  return smooth(pts, 6, true);
}
