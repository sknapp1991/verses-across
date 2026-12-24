"use client";
/**
 * The real map under the Study paths (my brother, hub 4b59c69a, Dec 23): Natural Earth land, coast, lakes and rivers in
 * the parchment colours of the old inked map, in the projection of src/lib/study-geo.ts. Two levels, fetched only when a
 * map is shown (public/study-map/world.json, ~28 KB gzipped; detail.json, ~41 KB, only once a map zooms into a region).
 * Inside the detail boxes the detailed drawing replaces the world one (a mask), so the coarse coast never shows past
 * the fine one. Strokes keep their width on screen at any zoom (non-scaling-stroke: Safari 15 has it).
 */
import { memo, useEffect, useState } from "react";
import { GEO_H, GEO_W, PLACES, REGIONS, SEA_LABELS, project, type GeoFile, type Place, type Region } from "@/lib/study-geo";

const cache = new Map<string, Promise<GeoFile | null>>();
function load(url: string): Promise<GeoFile | null> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<GeoFile>) : null))
      .catch(() => null);
    p.then((g) => {
      if (!g) cache.delete(url); // (a failed load is tried again next time)
    });
    cache.set(url, p);
  }
  return p;
}

export type Geo = { world: GeoFile | null; detail: GeoFile | null };

/** The world level at once; the detail level when `wantDetail` turns true (and kept after). `initial`: for previews. */
export const FINE_PPU = 1.3;
export function useGeo(wantDetail: boolean, initial?: Geo): Geo {
  const [world, setWorld] = useState<GeoFile | null>(initial?.world ?? null);
  const [detail, setDetail] = useState<GeoFile | null>(initial?.detail ?? null);
  useEffect(() => {
    if (world) return;
    let on = true;
    load("/study-map/world.json").then((g) => on && g && setWorld(g));
    return () => {
      on = false;
    };
  }, [world]);
  useEffect(() => {
    if (!wantDetail || detail) return;
    let on = true;
    load("/study-map/detail.json").then((g) => on && g && setDetail(g));
    return () => {
      on = false;
    };
  }, [wantDetail, detail]);
  return { world, detail };
}

/** The drawing: sea, land, rivers, lakes, coast. Drawn once per level (memo). `uid` keeps ids apart on one page. */
export const GeoBase = memo(function GeoBase({ geo, uid, fine }: { geo: Geo; uid: string; /** zoomed in enough for the detail level */ fine: boolean }) {
  const { world } = geo;
  const detail = fine ? geo.detail : null;
  const boxes = detail?.boxes ?? [];
  const mask = `sgm-${uid}`;
  const clip = `sgc-${uid}`;
  return (
    <g>
      <rect x={-GEO_W} y={-GEO_H} width={GEO_W * 3} height={GEO_H * 3} className="sm-sea" />
      {boxes.length > 0 && (
        <defs>
          <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={GEO_W} height={GEO_H}>
            <rect width={GEO_W} height={GEO_H} fill="#fff" />
            {/* (a hair inside the detail's own box: the two levels overlap there, so no seam shows on land) */}
            {boxes.map((b, i) => (
              <rect key={i} x={b.x + 0.4} y={b.y + 0.4} width={b.w - 0.8} height={b.h - 0.8} fill="#000" />
            ))}
          </mask>
          <clipPath id={clip}>
            {boxes.map((b, i) => (
              <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} />
            ))}
          </clipPath>
        </defs>
      )}
      {world && (
        <g mask={boxes.length ? `url(#${mask})` : undefined}>
          <Layer g={world} />
        </g>
      )}
      {detail && boxes.length > 0 && (
        <g clipPath={`url(#${clip})`}>
          <Layer g={detail} />
        </g>
      )}
    </g>
  );
});

function Layer({ g }: { g: GeoFile }) {
  return (
    <>
      <path d={g.land} className="sm-land" />
      <path d={g.rivers} className="sm-river" vectorEffect="non-scaling-stroke" />
      <path d={g.lakes} className="sm-lake" vectorEffect="non-scaling-stroke" />
      <path d={g.coast} className="sm-coast" vectorEffect="non-scaling-stroke" />
    </>
  );
}

/* ---------------- labels that never pile up ---------------- */

export type Label = { key: string; x: number; y: number; text: string; px: number; cls: string; /** beside a dot: try right, then left */ dot?: boolean; /** px from the dot's centre (7) */ gap?: number };
type Placed = Label & { anchor: "start" | "end" | "middle"; lx: number; ly: number };

/**
 * Greedy placement in screen space, in the order given (most important first): a label that would overlap one already
 * placed tries the other side of its dot, then is left out. `ppu`: screen pixels per map unit; `vx`, `vy`: the view's corner.
 */
export function placeLabels(labels: Label[], ppu: number, vx: number, vy: number, vw: number, vh: number, /** screen boxes already in use (numbered pins) */ used: [number, number, number, number][] = []): Placed[] {
  const taken = used.slice();
  const out: Placed[] = [];
  const free = (a: [number, number, number, number]) => !taken.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  for (const l of labels) {
    const sx = (l.x - vx) * ppu, sy = (l.y - vy) * ppu;
    if (sx < -40 || sy < -20 || sx > vw * ppu + 40 || sy > vh * ppu + 20) continue;
    const w = l.text.length * l.px * 0.52 + 4, h = l.px * 1.15;
    const g = l.gap ?? 7;
    const tries: { a: "start" | "end" | "middle"; box: [number, number, number, number]; dx: number }[] = l.dot
      ? [
          { a: "start", box: [sx + g, sy - h / 2, sx + g + w, sy + h / 2], dx: g },
          { a: "end", box: [sx - g - w, sy - h / 2, sx - g, sy + h / 2], dx: -g },
        ]
      : [{ a: "middle", box: [sx - w / 2, sy - h / 2, sx + w / 2, sy + h / 2], dx: 0 }];
    // (a label stays inside the view: the side that would run off the edge is not tried)
    const W = vw * ppu, H = vh * ppu;
    const t = tries.find((x) => x.box[0] >= 2 && x.box[2] <= W - 2 && x.box[1] >= 0 && x.box[3] <= H && free(x.box));
    if (!t) continue;
    taken.push(t.box);
    out.push({ ...l, anchor: t.a, lx: l.x + t.dx / ppu, ly: l.y + (l.px * 0.35) / ppu });
  }
  return out;
}

export function Labels({ list, ppu }: { list: Placed[]; ppu: number }) {
  return (
    <g aria-hidden className="sm-labels">
      {list.map((l) => (
        <text key={l.key} x={l.lx} y={l.ly} textAnchor={l.anchor} fontSize={l.px / ppu} strokeWidth={(l.cls === "sm-place-label" ? 3 : 2) / ppu} className={l.cls}>
          {l.text}
        </text>
      ))}
    </g>
  );
}

/** Seas, oceans and rivers, as labels (after the places: they give way). Rivers only when zoomed in a little. */
export function seaLabels(ppu: number): Label[] {
  const big = ppu * GEO_W;
  return SEA_LABELS.filter((s) => (s.k === "ocean" ? true : s.k === "sea" ? big > 900 : big > 2600)).map((s) => {
    const [x, y] = project(s.lon, s.lat);
    return { key: `sea-${s.n}`, x, y, text: s.n, px: s.k === "ocean" ? 13 : s.k === "sea" ? 11.5 : 10.5, cls: s.k === "river" ? "sm-river-label" : "sm-sea-label" };
  });
}

/** A region's centre and half-size in map units (for its glow and its name). */
export function regionShape(r: Region) {
  const [x0, y0] = project(r.bbox[0], r.bbox[3]);
  const [x1, y1] = project(r.bbox[2], r.bbox[1]);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 };
}

export const xy = (p: Place) => project(p.lon, p.lat);

/** The starting points of the traditions (small open dots), for the regions in `regions`. */
export function startPlaces(regions: Set<string>): Place[] {
  return PLACES.filter((p) => p.start && regions.has(p.region));
}

/**
 * Glows under the regions given: soft ellipses. The Study paths map also passes `heat` (0..1 a region: more lessons,
 * a stronger glow), `color` and `hot` (the region pointed at, brighter).
 */
export function RegionGlows({ ids, uid, heat, color = "var(--map-lit)", hot = [] }: { ids: string[]; uid: string; heat?: Record<string, number>; color?: string; hot?: string[] }) {
  const grad = `sgg-${uid}`;
  return (
    <g aria-hidden>
      <defs>
        <radialGradient id={grad}>
          <stop offset="0%" style={{ stopColor: color }} stopOpacity={heat ? 0.9 : 0.55} />
          <stop offset={heat ? "55%" : "70%"} style={{ stopColor: color }} stopOpacity={heat ? 0.5 : 0.18} />
          <stop offset="100%" style={{ stopColor: color }} stopOpacity="0" />
        </radialGradient>
      </defs>
      {REGIONS.filter((r) => ids.includes(r.id)).map((r) => {
        const s = regionShape(r);
        const rx = Math.max(s.rx, 14) * 1.25, ry = Math.max(s.ry, 14) * 1.25;
        const lit = hot.indexOf(r.id) >= 0;
        const o = heat ? (lit ? 1 : 0.55 + 0.4 * (heat[r.id] ?? 0)) : 1;
        return (
          <g key={r.id} opacity={o}>
            <ellipse cx={s.cx} cy={s.cy} rx={rx} ry={ry} fill={`url(#${grad})`} />
            {lit && <ellipse cx={s.cx} cy={s.cy} rx={rx * 0.85} ry={ry * 0.85} className="sm-zone-ring" style={{ stroke: color }} vectorEffect="non-scaling-stroke" />}
          </g>
        );
      })}
    </g>
  );
}
