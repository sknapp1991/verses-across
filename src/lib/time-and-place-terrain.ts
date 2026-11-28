/**
 * Terrain for Time and place (study lab): where the shaded-relief images sit on the map, and the coarse elevation grid
 * used for height profiles. Both are built by scripts/build-terrain.mts from NOAA's ETOPO1 global relief model
 * (public domain). Plain data and maths, safe on the server and in old Safari.
 */
import { PROJ, project } from "./time-and-place";

/** A grid of ETOPO1 cells: west and north edges are cell centres; d is the cell size in degrees. */
export type GridSpec = { west: number; south: number; east: number; north: number; d: number };

/** The two shaded-relief images: the whole map (5 arc-minutes) and the Levant (1 arc-minute). */
export const RELIEF: { src: string; grid: GridSpec }[] = [
  { src: "/places/relief-wide.png", grid: { west: PROJ.bbox[0], south: PROJ.bbox[1], east: PROJ.bbox[2], north: PROJ.bbox[3], d: 1 / 12 } },
  {
    src: "/places/relief-levant.png",
    grid: { west: PROJ.detailBox[0], south: PROJ.detailBox[1], east: PROJ.detailBox[2], north: PROJ.detailBox[3], d: 1 / 60 },
  },
];

/** Where an image of the grid's cells sits on the map, in map units (cell centres on the grid points). */
export function reliefBox(g: GridSpec) {
  const [x0, y0] = project(g.west - g.d / 2, g.north + g.d / 2);
  const [x1, y1] = project(g.east + g.d / 2, g.south - g.d / 2);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The elevation grid for profiles: the land of Israel, Jordan and southern Lebanon at 1 arc-minute (about 1.8 km). */
export const PROFILE_GRID: GridSpec = { west: 34, south: 29, east: 37, north: 34, d: 1 / 60 };

/** public/places/elevation.json: metres, rows from north to south, west to east. */
export type ElevationFile = { w: number; h: number; z: number[] };

export const FEET_PER_M = 3.28084;

/** Height in metres at a point (bilinear between the four nearest cells), or null outside the grid. */
export function heightAt(file: ElevationFile, lon: number, lat: number): number | null {
  const g = PROFILE_GRID;
  const fx = (lon - g.west) / g.d;
  const fy = (g.north - lat) / g.d;
  if (fx < 0 || fy < 0 || fx > file.w - 1 || fy > file.h - 1) return null;
  const x0 = Math.min(file.w - 2, Math.floor(fx));
  const y0 = Math.min(file.h - 2, Math.floor(fy));
  const tx = fx - x0;
  const ty = fy - y0;
  const z = (x: number, y: number) => file.z[y * file.w + x];
  return (
    z(x0, y0) * (1 - tx) * (1 - ty) + z(x0 + 1, y0) * tx * (1 - ty) + z(x0, y0 + 1) * (1 - tx) * ty + z(x0 + 1, y0 + 1) * tx * ty
  );
}

export type Profile = {
  /** Distance from the start (km) and height (m). */
  pts: { km: number; m: number }[];
  climb: number;
  drop: number;
  min: number;
  max: number;
};

/** Heights along the straight line from a to b ([lon, lat]), sampled every few hundred metres. */
export function profileBetween(file: ElevationFile, a: [number, number], b: [number, number], km: number): Profile | null {
  const n = Math.max(24, Math.min(240, Math.round(km * 3)));
  const pts: { km: number; m: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const m = heightAt(file, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
    if (m === null) return null;
    pts.push({ km: km * f, m });
  }
  let climb = 0;
  let drop = 0;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    min = Math.min(min, pts[i].m);
    max = Math.max(max, pts[i].m);
    if (i) {
      const d = pts[i].m - pts[i - 1].m;
      if (d > 0) climb += d;
      else drop -= d;
    }
  }
  return { pts, climb, drop, min, max };
}
