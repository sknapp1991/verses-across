/**
 * Time and place (study lab): the two wider maps.
 * - public/places/beyond-map.json: a low-detail land, lake and river outline for "Beyond the Bible" (Arabia to
 *   Bengal), in the projection BEYOND_PROJ (src/lib/time-and-place-beyond.ts).
 * - public/places/globe.json: the world's land for the Globe view, as longitude/latitude rings to 0.1°.
 *
 * Sources (public domain, https://www.naturalearthdata.com), downloaded once (gitignored):
 * - data/raw/places/naturalearth/ne_10m_{land,lakes,rivers_lake_centerlines}.geojson (also used by build-places.mts)
 * - data/raw/places/naturalearth110/ne_110m_land.geojson
 *   (https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson)
 *
 * Run: npx tsx scripts/build-world.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { BEYOND_PROJ, beyondProject, type GlobeFile } from "../src/lib/time-and-place-beyond";
import type { MapOutline, WaterLabel } from "../src/lib/time-and-place";

const RAW = "data/raw/places";
const OUT = "public/places";

type Ring = number[][];
type Feature = { properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } | null };
const load = (f: string) => (JSON.parse(readFileSync(f, "utf8")) as { features: Feature[] }).features;

const [W, S, E, N] = BEYOND_PROJ.bbox;
const projF = (lon: number, lat: number) => [(lon - W) * BEYOND_PROJ.k * BEYOND_PROJ.cos, (N - lat) * BEYOND_PROJ.k];

function clipRing(ring: Ring): Ring {
  const edges: [(p: number[]) => boolean, (a: number[], b: number[]) => number[]][] = [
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

/** Douglas-Peucker with one tolerance. */
function simplify(pts: number[][], tol: number): number[][] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    let worst = -1;
    let at = -1;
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

function toPath(rings: number[][][], closed: boolean): string {
  let d = "";
  for (const r of rings) {
    let px = 0;
    let py = 0;
    let first = true;
    for (const [x0, y0] of r) {
      const x = Math.round(x0);
      const y = Math.round(y0);
      if (first) d += `M${x} ${y}`;
      else if (x !== px || y !== py) d += `l${x - px} ${y - py}`;
      first = false;
      px = x;
      py = y;
    }
    if (closed) d += "z";
  }
  return d;
}

const area = (r: number[][]) =>
  Math.abs(r.reduce((s, [x, y], k) => s + x * r[(k + 1) % r.length][1] - r[(k + 1) % r.length][0] * y, 0) / 2);
const near = (ring: Ring) => ring.some(([lon, lat]) => lon >= W - 5 && lon <= E + 5 && lat >= S - 5 && lat <= N + 5);

function polygons(features: Feature[], tol: number, keep: (f: Feature) => boolean = () => true) {
  const rings: number[][][] = [];
  for (const f of features) {
    if (!f.geometry || !keep(f)) continue;
    const polys = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[][];
    for (const poly of polys)
      for (const ring of poly) {
        if (!near(ring)) continue;
        const c = clipRing(ring);
        if (c.length < 3) continue;
        const s = simplify(c.map(([lon, lat]) => projF(lon, lat)), tol);
        if (s.length >= 3 && area(s) >= tol * tol * 4) rings.push(s);
      }
  }
  return rings;
}
function lines(features: Feature[], tol: number, keep: (f: Feature) => boolean) {
  const out: number[][][] = [];
  for (const f of features) {
    if (!f.geometry || !keep(f)) continue;
    const parts = (f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[];
    for (const part of parts) {
      const inside = part.filter(([lon, lat]) => lon >= W && lon <= E && lat >= S && lat <= N);
      if (inside.length < 2) continue;
      const s = simplify(
        inside.map(([lon, lat]) => projF(lon, lat)),
        tol,
      );
      if (s.length >= 2) out.push(s);
    }
  }
  return out;
}

const named = (f: Feature) => String(f.properties.name ?? "");
const land = polygons(load(`${RAW}/naturalearth/ne_10m_land.geojson`), 4);
const lakes = polygons(
  load(`${RAW}/naturalearth/ne_10m_lakes.geojson`),
  4,
  (f) => Number(f.properties.scalerank) <= 2 && !/reservoir/i.test(String(f.properties.featurecla ?? "")),
);
const RIVERS = /^(Indus|Ganges|Ganga|Yamuna|Brahmaputra|Ravi|Beas|Sutlej|Chenab|Jhelum|Gandak|Ghaghara|Son|Euphrates|Tigris|Al Furat|Dicle|Firat|Narmada|Godavari|Krishna|Kaveri)$/i;
const rivers = lines(load(`${RAW}/naturalearth/ne_10m_rivers_lake_centerlines.geojson`), 4, (f) => RIVERS.test(named(f)) && !/canal/i.test(named(f)));

const label = (n: string, lon: number, lat: number, k: WaterLabel["k"], z = 9999): WaterLabel => {
  const [x, y] = beyondProject(lon, lat);
  return { n, x, y, k, z };
};
const outline: MapOutline = {
  land: toPath(land, true),
  lakes: toPath(lakes, true),
  rivers: toPath(rivers, false),
  labels: [
    label("Arabian Sea", 64, 15, "sea"),
    label("Bay of Bengal", 88.5, 15, "sea"),
    label("Red Sea", 38.6, 20, "sea"),
    label("Persian Gulf", 51.5, 27, "sea"),
    label("Mediterranean Sea", 32.3, 33.6, "sea", 3000),
    label("Indus", 69.2, 27, "river", 4000),
    label("Ganges", 84.5, 25.55, "river", 4000),
    label("Yamuna", 78.3, 27.2, "river", 1500),
  ],
};
const os = JSON.stringify(outline);
writeFileSync(`${OUT}/beyond-map.json`, os);
console.log(`beyond-map.json: ${(os.length / 1024).toFixed(0)} KB (${(gzipSync(os).length / 1024).toFixed(0)} KB gzipped)`);

/* ---------------- the globe ---------------- */

const globe: GlobeFile = { land: [] };
for (const f of load(`${RAW}/naturalearth110/ne_110m_land.geojson`)) {
  if (!f.geometry) continue;
  const polys = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[][];
  for (const poly of polys) {
    const ring = poly[0];
    if (ring.every(([, lat]) => lat < -60)) continue; // (Antarctica: off the view, and awkward on a globe)
    const flat: number[] = [];
    for (const [lon, lat] of ring) flat.push(Math.round(lon * 10) / 10, Math.round(lat * 10) / 10);
    if (flat.length >= 8) globe.land.push(flat);
  }
}
const gs = JSON.stringify(globe);
writeFileSync(`${OUT}/globe.json`, gs);
console.log(`globe.json: ${globe.land.length} rings, ${(gs.length / 1024).toFixed(0)} KB (${(gzipSync(gs).length / 1024).toFixed(0)} KB gzipped)`);
