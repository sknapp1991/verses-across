/**
 * The Study paths map (my brother, hub 1f114941: "when we zoom out... back to the main study path page - can we have a
 * converging of all paths to the center render?"): every path is a trail coming in from the edge and meeting the others
 * at one lit centre, the lamp (Psalm 119:105). Each trail carries its own stones (a day each, a small cairn after each
 * week), day 1 at the outer end by the path's card, the last day nearest the light.
 *
 * Pure and deterministic, for 1 to 8 paths (scripts/test-path-converge.mts):
 * - `convergeRadial`: the desktop map, the cards spaced evenly round an ellipse touching the edges, each trail
 *   curving in (all with the same gentle swirl) from its card to the centre.
 * - `convergeDown`: the phone map, the cards stacked down the screen, left and right in turn, each trail running down
 *   from its card and curving into the centre at the bottom.
 * Coordinates are in the drawing's units (viewBox 0 0 width height), rounded to tenths; the page lays the HTML cards
 * over the drawing at `card` (a share of the width and height, so they follow the drawing as it scales).
 */
import { footfalls, sampleSmooth, smoothPath, type Footfall, type Pt } from "./trail-map";

const r1 = (n: number) => Math.round(n * 10) / 10;

export type ConvergeStone = { n: number; x: number; y: number };
export type ConvergeCairn = { w: number; x: number; y: number };
/**
 * A card's place: `x`, `y` its box's left and top, `w`, `h` its size, all in the drawing's units (the page turns them
 * into shares of the drawing).
 */
export type CardBox = { x: number; y: number; w: number; h: number };
export type ConvergeTrail = {
  i: number;
  /** the outer end (by the card) */
  end: Pt;
  d: string;
  footfalls: Footfall[];
  stones: ConvergeStone[];
  cairns: ConvergeCairn[];
  card: CardBox;
  /** where the zoom heads when you walk into this path: the trail's middle */
  focus: Pt;
};
export type ConvergeMap = { width: number; height: number; centre: Pt; trails: ConvergeTrail[]; compact: boolean };

/** A cubic Bézier sampled closely: the points, and their running length. */
function sampleCubic(p0: Pt, c1: Pt, c2: Pt, p1: Pt, n = 80): { pts: Pt[]; len: number[] } {
  const pts: Pt[] = [];
  const len: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const u = 1 - t;
    const p = {
      x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y,
    };
    len.push(k ? len[k - 1] + Math.hypot(p.x - pts[k - 1].x, p.y - pts[k - 1].y) : 0);
    pts.push(p);
  }
  return { pts, len };
}

/** The point `s` units along the sampled line. */
function pointAt(pts: Pt[], len: number[], s: number): Pt {
  let k = 1;
  while (k < len.length - 1 && len[k] < s) k++;
  const a = pts[k - 1];
  const b = pts[k];
  const span = len[k] - len[k - 1] || 1;
  const f = Math.max(0, Math.min(1, (s - len[k - 1]) / span));
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** The running length along closely sampled points. */
const lengths = (pts: Pt[]) => pts.reduce<number[]>((a, p, k) => (a.push(k ? a[k - 1] + Math.hypot(p.x - pts[k - 1].x, p.y - pts[k - 1].y) : 0), a), []);

/** From `end` to (near) the centre in one gentle curve, bending `bend` to one side, stopping `stop` short of the light. */
function curveIn(end: Pt, centre: Pt, bend: number, stop: number): Pt[] {
  const dx = centre.x - end.x;
  const dy = centre.y - end.y;
  const dist = Math.hypot(dx, dy) || 1;
  const to = { x: centre.x - (dx / dist) * stop, y: centre.y - (dy / dist) * stop };
  const px = -dy / dist;
  const py = dx / dist;
  const c1 = { x: end.x + dx * 0.33 + px * bend, y: end.y + dy * 0.33 + py * bend };
  const c2 = { x: end.x + dx * 0.68 - px * bend * 0.35, y: end.y + dy * 0.68 - py * bend * 0.35 };
  return sampleCubic(end, c1, c2, to).pts;
}

/**
 * One trail along closely sampled points `pts` (its outer end first): its line, footfalls, and the days and cairns
 * spaced evenly along it (`sizes`: each week's days), day 1 nearest the end, a cairn after each week.
 */
function walk(i: number, pts: Pt[], sizes: number[], card: CardBox): ConvergeTrail {
  const len = lengths(pts);
  const end = pts[0];
  const L = len[len.length - 1];
  const slots: ({ n: number } | { w: number })[] = [];
  let n = 0;
  sizes.forEach((count, w) => {
    for (let d = 0; d < count; d++) slots.push({ n: ++n });
    slots.push({ w });
  });
  const s0 = Math.min(18, L * 0.08);
  const s1 = L - Math.min(10, L * 0.05);
  const stones: ConvergeStone[] = [];
  const cairns: ConvergeCairn[] = [];
  slots.forEach((slot, k) => {
    const p = pointAt(pts, len, s0 + ((s1 - s0) * k) / Math.max(1, slots.length - 1));
    if ("n" in slot) stones.push({ n: slot.n, x: r1(p.x), y: r1(p.y) });
    else cairns.push({ w: slot.w, x: r1(p.x), y: r1(p.y) });
  });
  const mid = pointAt(pts, len, L / 2);
  return {
    i,
    end: { x: r1(end.x), y: r1(end.y) },
    d: smoothPath(pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1)),
    footfalls: footfalls(pts, 9, 2),
    stones,
    cairns,
    card,
    focus: { x: r1(mid.x), y: r1(mid.y) },
  };
}

/**
 * The angle of path i of n round the centre, clockwise in reading order: an odd number starts at the top; an even
 * number starts at the upper left (two: left then right; four: the diagonals, top left first), so the cards' order
 * (and the Tab order) reads top-left first, then clockwise.
 */
export function angleOf(i: number, n: number): number {
  const start = -Math.PI / 2 - (n % 2 ? 0 : Math.PI / n);
  return start + (2 * Math.PI * i) / n;
}

/** The desktop map: `sizes[i]` is path i's days per week. */
export function convergeRadial(sizes: number[][]): ConvergeMap {
  const width = 1100;
  const height = 760;
  const centre = { x: width / 2, y: height / 2 - 20 };
  const n = sizes.length;
  const compact = n > 4;
  const cw = compact ? 210 : 250;
  const ch = compact ? 118 : 150;
  const pad = 12;
  // the cards' centres on an ellipse that keeps each card inside the drawing
  const rx = width / 2 - cw / 2 - pad;
  const ry = height / 2 - ch / 2 - pad;
  const trails = sizes.map((s, i) => {
    const a = angleOf(i, n);
    const cx = Math.max(cw / 2 + pad, Math.min(width - cw / 2 - pad, centre.x + Math.cos(a) * rx));
    const cy = Math.max(ch / 2 + pad, Math.min(height - ch / 2 - pad, centre.y + Math.sin(a) * ry));
    const card = { x: r1(cx - cw / 2), y: r1(cy - ch / 2), w: cw, h: ch };
    // the trail starts where the line from the card's centre to the light leaves the card
    const dx = centre.x - cx;
    const dy = centre.y - cy;
    const t = Math.min(Math.abs(dx) > 0.01 ? cw / 2 / Math.abs(dx) : Infinity, Math.abs(dy) > 0.01 ? ch / 2 / Math.abs(dy) : Infinity);
    const end = { x: cx + dx * t + (dx / Math.hypot(dx, dy)) * 8, y: cy + dy * t + (dy / Math.hypot(dx, dy)) * 8 };
    return walk(i, curveIn(end, centre, 42, 46), s, card);
  });
  return { width, height, centre, trails, compact };
}

/**
 * The phone map: the cards stacked down the right of the screen, each trail leaving its card to the left, running
 * down its own lane (the top card's the outermost, so no trail crosses another on the way down) and fanning into the
 * light at the bottom.
 */
export function convergeDown(sizes: number[][]): ConvergeMap {
  const width = 360;
  const slot = 172;
  const n = sizes.length;
  const height = n * slot + 250;
  const centre = { x: width / 2, y: height - 84 };
  const cw = 232;
  const ch = 140;
  const lanes = { from: 16, to: 84 };
  const trails = sizes.map((s, i) => {
    const card = { x: width - cw - 10, y: 14 + i * slot, w: cw, h: ch };
    const lane = n === 1 ? (lanes.from + lanes.to) / 2 : lanes.from + ((lanes.to - lanes.from) * i) / (n - 1);
    const y0 = card.y + ch / 2;
    // where it meets the light: round its upper left, in the lanes' order
    const a = Math.PI * (1.08 + (n === 1 ? 0.2 : (0.36 * i) / (n - 1)));
    const end = { x: centre.x + Math.cos(a) * 40, y: centre.y + Math.sin(a) * 40 };
    const controls: Pt[] = [
      { x: card.x - 6, y: y0 },
      { x: lane + Math.min(22, (card.x - 6 - lane) / 2), y: y0 + 6 },
      { x: lane, y: y0 + 46 },
      { x: lane, y: Math.max(y0 + 60, centre.y - 120) },
      { x: lane + (end.x - lane) * 0.4, y: centre.y - 36 },
      end,
    ];
    return walk(i, sampleSmooth(controls, 3), s, card);
  });
  return { width, height, centre, trails, compact: false };
}
