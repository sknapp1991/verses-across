/**
 * Study paths v3's trail map (my brother, hub 67f64799: "This is a study 'path', so let's go with that theme"): the
 * whole path drawn as a footpath of stepping stones, one stone a day, with a waymark (a cairn) closing each week.
 * This module is only the geometry and the states, pure and deterministic (the same path always draws the same trail,
 * on the server and in the browser): components/study-trail.tsx draws it, scripts/test-trail-map.mts checks it.
 *
 * Two shapes of the same trail: `verticalTrail` (the desktop's left column, winding down the page, the week names
 * beside it) and `horizontalTrail` (the phone's strip under the top bar, winding left to right).
 * Coordinates are in the SVG's own units (viewBox 0 0 width height), rounded to tenths.
 */

export type Pt = { x: number; y: number };
/** One day's stone: day number n (from 1), week w and day d (from 0), its centre and its outline (an SVG path). */
export type TrailStone = { n: number; w: number; d: number; x: number; y: number; shape: string };
/** The cairn closing week w. */
export type Waymark = { w: number; x: number; y: number };
/** A week's name beside the trail: "Week 2" and the title in up to two lines, on the side the trail isn't. */
export type WeekLabel = { w: number; x: number; y: number; anchor: "start" | "end"; lines: string[] };
export type TrailGeo = { width: number; height: number; trail: string; stones: TrailStone[]; waymarks: Waymark[]; labels: WeekLabel[] };

const r1 = (x: number) => Math.round(x * 10) / 10;

/** A small seeded random number in [0, 1) (mulberry32): the same seed, the same stone, every time. */
export function seeded(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** An irregular rounded stone around (cx, cy): seven points on a tilted ellipse, each pushed in or out a little. */
export function stoneShape(cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const k = 7;
  const tilt = (seeded(seed * 13 + 1) - 0.5) * 0.8;
  const pts = Array.from({ length: k }, (_, i) => {
    const a = tilt + (i / k) * Math.PI * 2;
    const j = 0.86 + seeded(seed * 31 + i) * 0.26;
    return { x: cx + Math.cos(a) * rx * j, y: cy + Math.sin(a) * ry * j };
  });
  const mid = (a: Pt, b: Pt) => `${r1((a.x + b.x) / 2)} ${r1((a.y + b.y) / 2)}`;
  let d = `M${mid(pts[k - 1], pts[0])}`;
  for (let i = 0; i < k; i++) d += `Q${r1(pts[i].x)} ${r1(pts[i].y)} ${mid(pts[i], pts[(i + 1) % k])}`;
  return `${d}Z`;
}

/** The smooth line through the points as cubic Béziers (Catmull-Rom): [from, control 1, control 2, to] each. */
export function smoothSegments(p: Pt[]): [Pt, Pt, Pt, Pt][] {
  const out: [Pt, Pt, Pt, Pt][] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    out.push([p1, { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2]);
  }
  return out;
}

/** A smooth line through the points (Catmull-Rom as cubic Béziers), as an SVG path. */
export function smoothPath(p: Pt[]): string {
  if (!p.length) return "";
  let d = `M${r1(p[0].x)} ${r1(p[0].y)}`;
  for (const [, c1, c2, p2] of smoothSegments(p)) d += `C${r1(c1.x)} ${r1(c1.y)} ${r1(c2.x)} ${r1(c2.y)} ${r1(p2.x)} ${r1(p2.y)}`;
  return d;
}

/** Points along that same smooth line, about every `step` units (for walking it: the lab landing's footfalls). */
export function sampleSmooth(p: Pt[], step = 4): Pt[] {
  const out: Pt[] = [];
  smoothSegments(p).forEach(([p1, c1, c2, p2], i) => {
    const n = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / step));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      out.push({
        x: u * u * u * p1.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p2.x,
        y: u * u * u * p1.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p2.y,
      });
    }
  });
  return out;
}

/** A week title in lines of at most `max` characters, two lines at most (the second ends in "…" if it had to stop). */
export function wrapTitle(title: string, max = 20): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= max) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return lines;
  const second = lines.slice(1).join(" ");
  if (second.length <= max) return [lines[0], second];
  // cut at the last whole word that leaves room for the "…"
  const cut = second.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return [lines[0], `${(sp > 0 ? cut.slice(0, sp) : cut).trimEnd()}…`];
}

/**
 * The desktop's trail, top to bottom: for each week a label row, its stones and its cairn. `sizes`: each week's number
 * of days; `titles`: each week's title. The trail sways from side to side (a sine with a little jitter at each
 * stone); each week's label sits on the side away from the trail at that height.
 */
export function verticalTrail(sizes: number[], titles: string[] = []): TrailGeo {
  const width = 300;
  const cx = 150;
  const amp = 62;
  const at = (t: number) => cx + amp * Math.sin(t * 0.85 + 0.5);
  const stones: TrailStone[] = [];
  const waymarks: Waymark[] = [];
  const labels: WeekLabel[] = [];
  const pts: Pt[] = [];
  let y = 18;
  let t = 0;
  let n = 0;
  pts.push({ x: at(-0.6), y: 0 });
  sizes.forEach((count, w) => {
    // the label row: the trail passes on one side, the name sits on the other
    y += 26;
    const tx = at(t);
    pts.push({ x: tx, y });
    const right = tx < cx;
    labels.push({ w, x: right ? width - 8 : 8, y: y - 8, anchor: right ? "end" : "start", lines: [`Week ${w + 1}`, ...wrapTitle(titles[w] ?? "")] });
    t += 1;
    y += 22;
    for (let d = 0; d < count; d++) {
      n++;
      y += 44;
      const x = r1(at(t) + (seeded(n * 7) - 0.5) * 12);
      const sy = r1(y + (seeded(n * 11) - 0.5) * 6);
      stones.push({ n, w, d, x, y: sy, shape: stoneShape(x, sy, 15 + seeded(n * 3) * 3, 11 + seeded(n * 5) * 2, n) });
      pts.push({ x, y: sy });
      t += 1;
    }
    y += 56;
    const wx = r1(at(t));
    waymarks.push({ w, x: wx, y: r1(y) });
    pts.push({ x: wx, y });
    t += 1.2;
    y += 14;
  });
  const height = Math.ceil(y + 24);
  pts.push({ x: at(t), y: height });
  return { width, height, trail: smoothPath(pts), stones, waymarks, labels };
}

/**
 * The phone's strip, left to right: each week a short "Week n" over its first stone, then its stones, then its cairn.
 */
export function horizontalTrail(sizes: number[]): TrailGeo {
  // (tall enough that a stone's 44px button never pokes out of the strip)
  const height = 92;
  const cy = 50;
  const amp = 12;
  const at = (t: number) => cy + amp * Math.sin(t * 1.1);
  const stones: TrailStone[] = [];
  const waymarks: Waymark[] = [];
  const labels: WeekLabel[] = [];
  const pts: Pt[] = [{ x: 0, y: at(-1) }];
  let x = 6;
  let t = 0;
  let n = 0;
  sizes.forEach((count, w) => {
    for (let d = 0; d < count; d++) {
      n++;
      x += 44;
      const sx = r1(x + (seeded(n * 7) - 0.5) * 6);
      const y = r1(at(t) + (seeded(n * 11) - 0.5) * 4);
      if (d === 0) labels.push({ w, x: r1(sx - 14), y: 12, anchor: "start", lines: [`Week ${w + 1}`] });
      stones.push({ n, w, d, x: sx, y, shape: stoneShape(sx, y, 13 + seeded(n * 3) * 2, 10 + seeded(n * 5) * 1.5, n) });
      pts.push({ x: sx, y });
      t += 1;
    }
    x += 48;
    const wy = r1(at(t));
    waymarks.push({ w, x: r1(x), y: wy });
    pts.push({ x, y: wy });
    t += 1;
    x += 6;
  });
  const width = Math.ceil(x + 30);
  pts.push({ x: width, y: at(t) });
  return { width, height, trail: smoothPath(pts), stones, waymarks, labels };
}

/* ---------------- states ---------------- */

export type StoneState = { n: number; done: boolean; today: boolean; here: boolean };
export type TrailState = { stones: StoneState[]; waymarks: { w: number; lit: boolean }[]; lit: number; allLit: boolean };

/**
 * Which stones are lit (done), which is today's, and where the lamp stands (`here`: the day open, or the day waiting).
 * A week's cairn is lit once every day of that week is done; `allLit` when the whole path is.
 */
export function trailState(sizes: number[], isDone: (n: number) => boolean, today: number | null, here: number | null): TrailState {
  const stones: StoneState[] = [];
  const waymarks: { w: number; lit: boolean }[] = [];
  let n = 0;
  sizes.forEach((count, w) => {
    let all = count > 0;
    for (let d = 0; d < count; d++) {
      n++;
      const done = isDone(n);
      if (!done) all = false;
      stones.push({ n, done, today: n === today, here: n === here });
    }
    waymarks.push({ w, lit: all });
  });
  const lit = stones.filter((s) => s.done).length;
  return { stones, waymarks, lit, allLit: stones.length > 0 && lit === stones.length };
}

/** A stone's name for screen readers: "Day 7: When the heavens were unnamed, done" (", today", ", you are here"). */
export function stoneLabel(n: number, title: string, s: { done: boolean; today: boolean; here: boolean }): string {
  return `Day ${n}: ${title}${s.done ? ", done" : ""}${s.today ? ", today" : ""}${s.here ? ", you are here" : ""}`;
}
