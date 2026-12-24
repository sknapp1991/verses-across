/**
 * The vine on the Articles page (Articles v3, my brother's idea, hub b7f7ef6bd6e44c97): the newest-first grid is laid
 * out as the ox ploughs (articles-browse.ts plowCell: row 1 left to right, row 2 right to left, …) and a painted vine
 * winds from card to card along that path, turning at the row ends, from the newest to the oldest. With one column
 * (a phone) it runs down the left side with a leaf at each card.
 *
 * Pure geometry, so it can be tested (scripts/test-articles.mts): the cards' boxes in reading order (newest first,
 * measured in the page) in, an SVG path and its leaves out. The cards sit above the drawing, so the vine shows in the
 * gaps between them and in the margins where it turns: a string of beads, each card on it.
 *
 * Hub e81cf735 (my brother: "make go into edges more. let it show more as the thread between tiles"): the page gives
 * it a wider margin (`m`, up to the page's edge), the turns reach further out, and a knot marks each place the vine
 * goes into or comes out of a card (drawn over the cards), so every card reads as threaded on it.
 */

/** A card's box, relative to the drawing; `ay` is how far down the card the vine meets it (its picture's middle). */
export type VineBox = { x: number; y: number; w: number; h: number; ay: number };
/** A leaf at (x, y), pointing at `a` degrees, `s` long; `at` (0–1) is how far along the vine (when it grows in). */
export type VineLeaf = { x: number; y: number; a: number; s: number; at: number };
/** Where the vine goes into or comes out of card `i` (on the card's edge); `at` as for a leaf. */
export type VineKnot = { x: number; y: number; i: number; at: number };
export type Vine = { d: string; curl: string; leaves: VineLeaf[]; knots: VineKnot[]; bud: { x: number; y: number; at: number }; cols: number };

type Pt = [number, number];
type Seg = [Pt, Pt, Pt, Pt];

const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = (p: Pt) => `${r1(p[0])} ${r1(p[1])}`;

/** A point on a cubic and its direction there (degrees). */
function onCurve([p0, c1, c2, p3]: Seg, t: number): { p: Pt; a: number } {
  const u = 1 - t;
  const p: Pt = [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
  ];
  const dx = 3 * u * u * (c1[0] - p0[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (p3[0] - c2[0]);
  const dy = 3 * u * u * (c1[1] - p0[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (p3[1] - c2[1]);
  return { p, a: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** How many columns the boxes are in: the ones on the first box's row. */
export function vineColumns(boxes: VineBox[]) {
  if (!boxes.length) return 0;
  return boxes.filter((b) => Math.abs(b.y - boxes[0].y) < 4).length;
}

/**
 * The vine for these cards (reading order), with `m` px of margin on the grid's sides for it to turn in.
 * null for no cards.
 */
export function vinePath(boxes: VineBox[], m = 28): Vine | null {
  if (!boxes.length) return null;
  const cols = vineColumns(boxes);
  const segs: Seg[] = [];
  const leaves: VineLeaf[] = [];
  // leaves are placed per segment; their `at` is fixed once the segments are all known
  const pending: { seg: number; t: number; side: number; s: number; tilt?: number }[] = [];
  const leaf = (seg: number, t: number, side: number, s = 18, tilt = 58) => pending.push({ seg, t, side, s, tilt });

  let end: Pt;
  let dir: number;
  if (cols <= 1) {
    // one column: down the left side, a leaf reaching to each card
    const x = boxes[0].x - m * 0.55;
    let cur: Pt = [x, boxes[0].y + 2];
    boxes.forEach((b, i) => {
      const y = b.y + Math.min(b.ay, b.h * 0.45);
      const dy = y - cur[1];
      const w = (i % 2 ? 1 : -1) * Math.min(7, m * 0.25);
      segs.push([cur, [x + w, cur[1] + dy / 3], [x - w, cur[1] + (2 * dy) / 3], [x, y]]);
      const k = segs.length - 1;
      if (i > 0 && dy > 80) leaf(k, 0.45, i % 2 ? 1 : -1, 10, 50); // a small one on the long stretches
      leaf(k, 1, -1, 15, 110); // toward the card: the vine runs down (90°), so 90° − 110° points right, a little up
      cur = [x, y];
    });
    const last = boxes[boxes.length - 1];
    end = [x, last.y + last.h - 6];
    segs.push([cur, [x + 5, cur[1] + (end[1] - cur[1]) / 3], [x - 5, cur[1] + (2 * (end[1] - cur[1])) / 3], end]);
    dir = 1;
  } else {
    const P: Pt[] = boxes.map((b) => [b.x + b.w / 2, b.y + b.ay]);
    const left = Math.min(...boxes.map((b) => b.x));
    const right = Math.max(...boxes.map((b) => b.x + b.w));
    // a sprout in the left margin, growing into the newest card
    const s0: Pt = [left - m * 0.85, P[0][1] + 40];
    segs.push([s0, [s0[0] - 2, P[0][1] + 8], [left - 6, P[0][1]], P[0]]);
    leaf(0, 0.08, -1, 11, 40);
    leaf(0, 0.12, 1, 9, 40);
    dir = 1;
    for (let i = 0; i + 1 < boxes.length; i++) {
      const a = P[i];
      const b = P[i + 1];
      if (Math.abs(boxes[i].y - boxes[i + 1].y) < 4) {
        // along the row: dipping a little in the gap, a pair of leaves there
        const dx = b[0] - a[0];
        dir = Math.sign(dx) || dir;
        const wob = (i % 2 ? 1 : -1) * 17;
        segs.push([a, [a[0] + dx * 0.36, a[1] + wob], [a[0] + dx * 0.64, b[1] + wob], b]);
        const k = segs.length - 1;
        leaf(k, 0.5, -1, 15);
        leaf(k, 0.5, 1, 13);
      } else {
        // the row's end: out into the margin and round, down to the next row
        const side = a[0] > (left + right) / 2 ? 1 : -1;
        const reach = (side > 0 ? right : left) + side * m * 0.85;
        const k0 = (reach - a[0]) / 0.75;
        const k1 = (reach - b[0]) / 0.75;
        segs.push([a, [a[0] + k0, a[1]], [b[0] + k1, b[1]], b]);
        const k = segs.length - 1;
        [0.3, 0.42, 0.58, 0.7].forEach((t, j) => leaf(k, t, j % 2 ? 1 : -1, j % 2 ? 12 : 15));
        dir = -side;
      }
    }
    // past the oldest card, into the space beyond it
    const lb = boxes[boxes.length - 1];
    const a = P[P.length - 1];
    end = [(dir > 0 ? lb.x + lb.w : lb.x) + dir * m * 0.7, a[1] + 8];
    segs.push([a, [a[0] + dir * lb.w * 0.3, a[1]], [end[0] - dir * 10, end[1] - 6], end]);
    leaf(segs.length - 1, 0.9, -1, 13);
  }

  // a tendril curling at the end
  const c: Pt = [end[0] + dir * 6, end[1] - 7];
  const start = Math.atan2(end[1] - c[1], end[0] - c[0]);
  const curl = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    const ang = start + dir * t * Math.PI * 1.7;
    const rad = 9.2 * (1 - t * 0.72);
    return `${i ? "L" : "M"}${pt([c[0] + Math.cos(ang) * rad, c[1] + Math.sin(ang) * rad])}`;
  }).join("");

  const n = segs.length;
  // the knots (several columns): segment 0 runs into card 0, segment k from card k-1 into card k, the last out of the oldest
  const knots: VineKnot[] = [];
  if (cols > 1) {
    const inside = (p: Pt, b: VineBox) => p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h;
    const STEPS = 96;
    segs.forEach((seg, k) => {
      const from = k === 0 ? undefined : boxes[k - 1];
      const to = boxes[k];
      let was = from ? inside(seg[0], from) : false;
      let entered = false;
      for (let j = 1; j <= STEPS; j++) {
        const t = j / STEPS;
        const p = onCurve(seg, t).p;
        if (from && was && !inside(p, from)) {
          knots.push({ x: r1(p[0]), y: r1(p[1]), i: k - 1, at: Math.min(1, (k + t) / n) });
          was = false;
        }
        if (to && !entered && inside(p, to)) {
          knots.push({ x: r1(p[0]), y: r1(p[1]), i: k, at: Math.min(1, (k + t) / n) });
          entered = true;
        }
      }
    });
  }
  for (const l of pending) {
    const { p, a } = onCurve(segs[l.seg], l.t);
    leaves.push({ x: r1(p[0]), y: r1(p[1]), a: Math.round(a + l.side * (l.tilt ?? 58)), s: l.s, at: Math.min(1, (l.seg + l.t) / n) });
  }
  const d = `M${pt(segs[0][0])}` + segs.map(([, c1, c2, p3]) => `C${pt(c1)} ${pt(c2)} ${pt(p3)}`).join("");
  return { d, curl, leaves, knots, bud: { x: r1(end[0]), y: r1(end[1]), at: 1 }, cols };
}

/** A leaf's outline, pointing along +x from (0, 0), `s` long; and its middle vein. */
export const leafPath = (s: number) =>
  `M0 0C${r1(s * 0.28)} ${r1(-s * 0.44)} ${r1(s * 0.74)} ${r1(-s * 0.4)} ${s} 0C${r1(s * 0.72)} ${r1(s * 0.3)} ${r1(s * 0.3)} ${r1(s * 0.38)} 0 0Z`;
export const veinPath = (s: number) => `M${r1(s * 0.12)} 0Q${r1(s * 0.5)} ${r1(-s * 0.05)} ${r1(s * 0.86)} 0`;
