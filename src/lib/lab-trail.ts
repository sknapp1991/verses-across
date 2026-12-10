/**
 * The Study lab landing's trail (hub 67f64799: "give the Study lab landing page a face lift too, like articles"): one
 * worn footpath winding down the page, a cairn marking each of the four tool groups (study-lab.ts LAB_GROUPS), passing
 * each group's cards row by row. A cousin of the Articles vine (plow-vine.ts) and of the Study paths' stepping stones
 * (trail-map.ts, whose smooth line this reuses), not a copy: earth and footfalls instead of a stem and leaves.
 *
 * Pure geometry, so it can be tested (scripts/test-lab-trail.mts): the page measures the cairns and the cards (in the
 * groups' order) and passes them in; out come the path, its footfalls and where it ends (the lamp).
 *
 * - Wide (2+ columns): the page has a lane down each side. From a cairn the trail drops down its lane to the group's
 *   first row of cards, crosses the row through the cards (it shows in the gaps; the cards sit over it), comes out in
 *   the other lane, and so on row by row. To reach the next cairn on the far side it crosses in the open space between
 *   the groups.
 * - One column (a phone): straight down the left lane, swaying a little, past each cairn and beside each card.
 */
import { sampleSmooth, smoothPath, type Pt } from "./trail-map";

/** A card's box (relative to the drawing) and how far down it the trail meets it (its picture's middle). */
export type TrailBox = { x: number; y: number; w: number; h: number; ay: number };
/** A group: its cairn's centre and its cards' boxes, in reading order. */
export type TrailStop = { cairn: Pt; cards: TrailBox[] };
/** A footfall: a small print at (x, y), turned `a` degrees along the path; `at` (0–1) how far along it is. */
export type Footfall = { x: number; y: number; a: number; at: number };
export type LabTrail = { d: string; points: Pt[]; footfalls: Footfall[]; end: Pt; oneColumn: boolean };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The cards in rows (the same top), top to bottom: each row's height for the trail and its cards' centres, left to right. */
export function rowsOf(cards: TrailBox[]): { y: number; bottom: number; xs: number[] }[] {
  const rows: { top: number; y: number; bottom: number; xs: number[] }[] = [];
  for (const c of cards) {
    let row = rows.find((r) => Math.abs(r.top - c.y) < 4);
    if (!row) rows.push((row = { top: c.y, y: c.y + c.ay, bottom: c.y + c.h, xs: [] }));
    row.xs.push(c.x + c.w / 2);
    row.bottom = Math.max(row.bottom, c.y + c.h);
  }
  return rows
    .sort((a, b) => a.top - b.top)
    .map((r) => ({ y: r.y, bottom: r.bottom, xs: r.xs.sort((a, b) => a - b) }));
}

/**
 * The trail's turning points. `lanes`: the x of the left and right lanes; `top` and `bottom`: where it enters and
 * leaves the drawing. One column when no row holds two cards (or `oneColumn`).
 */
export function trailPoints(stops: TrailStop[], lanes: { left: number; right: number }, top: number, bottom: number, oneColumn?: boolean): Pt[] {
  if (!stops.length) return [];
  const rows = stops.map((s) => rowsOf(s.cards));
  const single = oneColumn ?? rows.every((rs) => rs.every((r) => r.xs.length < 2));
  const pts: Pt[] = [];
  if (single) {
    // down the left lane, a gentle sway, past every cairn and beside every card
    const x = lanes.left;
    let i = 0;
    const sway = () => (i++ % 2 ? 5 : -5);
    pts.push({ x, y: top });
    stops.forEach((s, g) => {
      pts.push({ x, y: s.cairn.y });
      for (const r of rows[g]) pts.push({ x: x + sway(), y: r.y });
    });
    pts.push({ x, y: bottom });
    return pts;
  }
  const mid = (lanes.left + lanes.right) / 2;
  const laneOf = (side: number) => (side < 0 ? lanes.left : lanes.right);
  let side = stops[0].cairn.x < mid ? -1 : 1;
  pts.push({ x: laneOf(side), y: top });
  stops.forEach((s, g) => {
    const cairnSide = s.cairn.x < mid ? -1 : 1;
    if (g > 0 && cairnSide !== side) {
      // across the open space above this group's cairn, to its side
      const prev = rows[g - 1];
      const above = prev.length ? prev[prev.length - 1].bottom : stops[g - 1].cairn.y;
      const y = (above + s.cairn.y - 24) / 2;
      pts.push({ x: laneOf(side), y }, { x: laneOf(cairnSide), y });
      side = cairnSide;
    }
    pts.push({ x: s.cairn.x, y: s.cairn.y });
    for (const r of rows[g]) {
      pts.push({ x: laneOf(side), y: r.y });
      for (const x of side < 0 ? r.xs : [...r.xs].reverse()) pts.push({ x, y: r.y });
      side = -side;
      pts.push({ x: laneOf(side), y: r.y });
    }
  });
  pts.push({ x: laneOf(side), y: bottom });
  return pts.map((p) => ({ x: r1(p.x), y: r1(p.y) }));
}

/**
 * Footfalls every `step` px along the smooth line through `pts` (the same Catmull-Rom curve smoothPath draws), left
 * and right in turn, `spread` px off the middle of the path.
 */
export function footfalls(pts: Pt[], step = 20, spread = 3.5): Footfall[] {
  if (pts.length < 2) return [];
  // sample the curve finely (trail-map.ts sampleSmooth: the same curve smoothPath draws), then walk it
  const fine = sampleSmooth(pts, 4);
  let total = 0;
  for (let i = 1; i < fine.length; i++) total += Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y);
  const out: Footfall[] = [];
  let walked = 0;
  let next = step / 2;
  let foot = 0;
  for (let i = 1; i < fine.length; i++) {
    const a = fine[i - 1];
    const b = fine[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    while (seg > 0 && walked + seg >= next) {
      const t = (next - walked) / seg;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const off = (foot++ % 2 ? 1 : -1) * spread;
      out.push({
        x: r1(a.x + (b.x - a.x) * t - Math.sin(ang) * off),
        y: r1(a.y + (b.y - a.y) * t + Math.cos(ang) * off),
        a: Math.round((ang * 180) / Math.PI),
        at: total ? Math.round((next / total) * 1000) / 1000 : 0,
      });
      next += step;
    }
    walked += seg;
  }
  return out;
}

/** The footfalls in `n` batches by how far along they are (the walk-in fades a batch at a time). */
export function footfallBatches(f: Footfall[], n = 12): { at: number; items: Footfall[] }[] {
  const out: { at: number; items: Footfall[] }[] = [];
  for (const x of f) {
    const k = Math.min(n - 1, Math.floor(x.at * n));
    (out[k] ??= { at: k / n, items: [] }).items.push(x);
  }
  return out.filter(Boolean);
}

/** The whole trail: its path, footfalls and end (where the lamp stands). null with no groups. */
export function labTrail(stops: TrailStop[], lanes: { left: number; right: number }, top: number, bottom: number, oneColumn?: boolean): LabTrail | null {
  const points = trailPoints(stops, lanes, top, bottom, oneColumn);
  if (points.length < 2) return null;
  const single = oneColumn ?? stops.every((s) => rowsOf(s.cards).every((r) => r.xs.length < 2));
  return { d: smoothPath(points), points, footfalls: footfalls(points), end: points[points.length - 1], oneColumn: single };
}
