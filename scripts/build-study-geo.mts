/**
 * Study paths: the real map under the paths (my brother, hub 4b59c69a, Dec 23). Writes two files the map fetches only
 * when it is shown:
 * - public/study-map/world.json: land, coastline, big lakes and the great rivers of the traditions, from the Maya
 *   highlands to Japan, at world level.
 * - public/study-map/detail.json: the same at a finer level inside DETAIL_BOXES (src/lib/study-geo.ts), for the
 *   lesson maps that zoom into one region (the Sea of Galilee, the Nile delta, the Aegean islands).
 * Both are SVG path data in the map's own units (study-geo.ts `project`, Web Mercator).
 *
 * Source (public domain, https://www.naturalearthdata.com), downloaded once (gitignored; also used by
 * build-places.mts and build-world.mts): data/raw/places/naturalearth/ne_10m_{land,lakes,rivers_lake_centerlines}.geojson
 *
 * Run: npx tsx scripts/build-study-geo.mts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { DETAIL_BOXES, GEO, GEO_H, GEO_W, project, type BBox, type Box, type GeoFile } from "../src/lib/study-geo";

const RAW = "data/raw/places/naturalearth";
const OUT = "public/study-map";

type Pt = number[];
type Feature = { properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } | null };
const load = (f: string) => (JSON.parse(readFileSync(f, "utf8")) as { features: Feature[] }).features;

/** Sutherland-Hodgman against a lon/lat box. */
function clipRing(ring: Pt[], [W, S, E, N]: BBox): Pt[] {
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p[0] >= W, (a, b) => [W, a[1] + ((b[1] - a[1]) * (W - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= E, (a, b) => [E, a[1] + ((b[1] - a[1]) * (E - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= S, (a, b) => [a[0] + ((b[0] - a[0]) * (S - a[1])) / (b[1] - a[1]), S]],
    [(p) => p[1] <= N, (a, b) => [a[0] + ((b[0] - a[0]) * (N - a[1])) / (b[1] - a[1]), N]],
  ];
  let out = ring;
  for (const [inside, cut] of edges) {
    const input = out;
    out = [];
    for (let k = 0; k < input.length; k++) {
      const cur = input[k];
      const prev = input[(k + input.length - 1) % input.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(cut(prev, cur));
        out.push(cur);
      } else if (inside(prev)) out.push(cut(prev, cur));
    }
    if (!out.length) break;
  }
  return out;
}

/** Douglas-Peucker. `pin`: points never dropped (crop-line points, so the coast runs split cleanly). */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let worst = -1, at = -1;
    for (let k = a + 1; k < b; k++) {
      const d = len ? Math.abs(dy * pts[k][0] - dx * pts[k][1] + bx * ay - by * ax) / len : Math.hypot(pts[k][0] - ax, pts[k][1] - ay);
      if (d > worst) {
        worst = d;
        at = k;
      }
    }
    if (at >= 0 && worst > tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, k) => keep[k]);
}

const area = (r: Pt[]) => Math.abs(r.reduce((s, [x, y], k) => s + x * r[(k + 1) % r.length][1] - r[(k + 1) % r.length][0] * y, 0) / 2);
const touches = (ring: Pt[], [W, S, E, N]: BBox) => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of ring) {
    a = Math.min(a, x);
    b = Math.min(b, y);
    c = Math.max(c, x);
    d = Math.max(d, y);
  }
  return c >= W && a <= E && d >= S && b <= N;
};

/** SVG path data, relative moves, rounded to `dp` decimals. */
function toD(runs: Pt[][], closed: boolean, dp: number): string {
  const f = 10 ** dp;
  const r = (v: number) => Math.round(v * f) / f;
  let d = "";
  for (const run of runs) {
    let px = 0, py = 0, first = true;
    let m = 0;
    for (const p of run) {
      const x = r(p[0]), y = r(p[1]);
      if (first) d += `M${x} ${y}`;
      else if (x !== px || y !== py) {
        d += `l${r(x - px)} ${r(y - py)}`;
        m++;
      }
      first = false;
      px = x;
      py = y;
    }
    if (closed) d += "z";
    void m;
  }
  return d.replace(/ -/g, "-");
}

/** On the crop line (degrees), within a hair. */
const onEdge = (p: Pt, [W, S, E, N]: BBox) => Math.abs(p[0] - W) < 1e-9 || Math.abs(p[0] - E) < 1e-9 || Math.abs(p[1] - S) < 1e-9 || Math.abs(p[1] - N) < 1e-9;

/**
 * A clipped ring's coastline: the ring cut wherever two neighbours both lie on the crop line (that edge is the crop,
 * not a coast). Returns open runs, in degrees.
 */
function coastRuns(ring: Pt[], box: BBox): Pt[][] {
  const n = ring.length;
  const cut = (k: number) => onEdge(ring[k], box) && onEdge(ring[(k + 1) % n], box);
  let start = -1;
  for (let k = 0; k < n; k++) if (cut(k)) start = k;
  if (start < 0) return [[...ring, ring[0]]];
  const runs: Pt[][] = [];
  let cur: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const k = (start + i) % n;
    cur.push(ring[k]);
    if (cut(k)) {
      if (cur.length >= 2) runs.push(cur);
      cur = [];
    }
  }
  if (cur.length >= 2) runs.push(cur);
  return runs;
}

const proj = (p: Pt): Pt => project(p[0], p[1]);

function polys(features: Feature[], box: BBox, tol: number, minArea: number, keep: (f: Feature) => boolean = () => true) {
  const fill: Pt[][] = [];
  const coast: Pt[][] = [];
  for (const f of features) {
    if (!f.geometry || !keep(f)) continue;
    const ps = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as Pt[][][];
    for (const poly of ps)
      for (const ring of poly) {
        if (!touches(ring, box)) continue;
        const c = clipRing(ring, box);
        if (c.length < 3) continue;
        const p = c.map(proj);
        if (area(p) < minArea) continue;
        const s = simplify([...p, p[0]], tol).slice(0, -1);
        if (s.length < 3) continue;
        fill.push(s);
        for (const run of coastRuns(c, box)) {
          const sr = simplify(run.map(proj), tol);
          if (sr.length >= 2) coast.push(sr);
        }
      }
  }
  return { fill, coast };
}

function lines(features: Feature[], box: BBox, tol: number, keep: (f: Feature) => boolean) {
  const [W, S, E, N] = box;
  const out: Pt[][] = [];
  for (const f of features) {
    if (!f.geometry || !keep(f)) continue;
    const parts = (f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates) as Pt[][];
    for (const part of parts) {
      // (split where the line leaves the box)
      let cur: Pt[] = [];
      const flush = () => {
        if (cur.length >= 2) {
          const s = simplify(cur.map(proj), tol);
          if (s.length >= 2) out.push(s);
        }
        cur = [];
      };
      for (const p of part) {
        if (p[0] >= W && p[0] <= E && p[1] >= S && p[1] <= N) cur.push(p);
        else flush();
      }
      flush();
    }
  }
  return out;
}

const name = (f: Feature) => String(f.properties.name ?? "");
const rank = (f: Feature) => Number(f.properties.scalerank);
const land = load(`${RAW}/ne_10m_land.geojson`);
const lakeF = load(`${RAW}/ne_10m_lakes.geojson`).filter((f) => !/reservoir/i.test(String(f.properties.featurecla ?? "")));
const riverF = load(`${RAW}/ne_10m_rivers_lake_centerlines.geojson`).filter((f) => !/canal/i.test(name(f)));

/** The great rivers of the traditions (and a few that frame them). */
const WORLD_RIVERS =
  /^(Nile|Rosetta Branch|Damietta Branch|El Bahr el Abyad|Euphrates|Firat|Al Furat|Tigris|Dicle|Dijlah|Shatt al Arab|Indus|Ganges|Ganga|Yamuna|Brahmaputra|Huang|Huang He|Yellow|Yangtze|Chang Jiang|Danube|Donau|Amu Darya|Syr Darya|Volga|Usumacinta)$/i;
const DETAIL_RIVERS = new RegExp(WORLD_RIVERS.source.replace(/\)\$$/, "|Jordan|Orontes|Tiber|Sutlej|Beas|Ravi|Chenab|Jhelum|Gandak|Ghaghara|Son|Gomti|Wei|Luo|Kamo|Yodo|Kizil|Menderes|Buyuk Menderes|Motagua|Chixoy|Negro|Kemijoki|Oulujoki)$"), "i");

function write(file: string, g: GeoFile) {
  const s = JSON.stringify(g);
  writeFileSync(`${OUT}/${file}`, s);
  console.log(`${file}: ${(s.length / 1024).toFixed(0)} KB (${(gzipSync(s).length / 1024).toFixed(0)} KB gzipped)`);
}

mkdirSync(OUT, { recursive: true });

/* ---- the world level ---- */
const CROP: BBox = [GEO.west, GEO.south, GEO.east, GEO.north];
{
  const TOL = 1.1;
  const l = polys(land, CROP, TOL, 6);
  const lk = polys(lakeF, CROP, TOL, 10, (f) => rank(f) <= 1);
  const rv = lines(riverF, CROP, TOL, (f) => WORLD_RIVERS.test(name(f)) && rank(f) <= 6);
  write("world.json", { land: toD(l.fill, true, 0), coast: toD(l.coast, false, 0), lakes: toD(lk.fill, true, 0), rivers: toD(rv, false, 0) });
}

/* ---- the detail level ---- */
{
  const TOL = 0.22;
  const fill: Pt[][] = [], coast: Pt[][] = [], lakes: Pt[][] = [], rivers: Pt[][] = [];
  const boxes: Box[] = [];
  for (const b of DETAIL_BOXES) {
    const l = polys(land, b, TOL, 0.15);
    fill.push(...l.fill);
    coast.push(...l.coast);
    // lakes: the named ones a reader would know (the Sea of Galilee, the Dead Sea, Lake Van...), not every pond
    lakes.push(...polys(lakeF, b, TOL, 0.3, (f) => rank(f) <= 6).fill);
    rivers.push(...lines(riverF, b, TOL, (f) => DETAIL_RIVERS.test(name(f)) && rank(f) <= 9));
    const [x0, y0] = project(b[0], b[3]);
    const [x1, y1] = project(b[2], b[1]);
    boxes.push({ x: Math.round(x0 * 10) / 10, y: Math.round(y0 * 10) / 10, w: Math.round((x1 - x0) * 10) / 10, h: Math.round((y1 - y0) * 10) / 10 });
  }
  write("detail.json", { land: toD(fill, true, 1), coast: toD(coast, false, 1), lakes: toD(lakes, true, 1), rivers: toD(rivers, false, 1), boxes });
}
console.log(`map: ${GEO_W.toFixed(0)} x ${GEO_H.toFixed(0)} units`);
