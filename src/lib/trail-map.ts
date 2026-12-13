/**
 * Study paths v3's trail map (my brother, hub 67f64799: "This is a study 'path', so let's go with that theme"): the
 * whole path drawn as a footpath of stepping stones, one stone a lesson, with a waymark (a cairn) closing each part.
 * This module is only the geometry and the states, pure and deterministic (the same path always draws the same trail,
 * on the server and in the browser): components/study-trail.tsx draws it, scripts/test-trail-map.mts checks it.
 *
 * Two shapes of the same trail: `verticalTrail` (the desktop's left column, winding down the page, the week names
 * beside it) and `horizontalTrail` (the phone's strip under the top bar, winding left to right).
 * Coordinates are in the SVG's own units (viewBox 0 0 width height), rounded to tenths.
 *
 * Polish (my brother, hub 1f114941: "it looks raggedy and janky"): the trail is one analytic curve sampled closely (no
 * kinks at the stones or the week joins), footfalls are spaced by length along it and alternate sides, and stones are
 * smooth pebbles (an ellipse with a slight turn), drawn with a highlight and a shadow.
 */

export type Pt = { x: number; y: number };
/** One day's stone, a smooth pebble: day number n (from 1), week w and day d (from 0), its centre, radii and turn. */
export type TrailStone = { n: number; w: number; d: number; x: number; y: number; rx: number; ry: number; rot: number };
/** The cairn closing week w. */
export type Waymark = { w: number; x: number; y: number };
/** A part's name beside the trail: "Part 2" and the title in up to two lines, on the side the trail isn't. */
export type WeekLabel = { w: number; x: number; y: number; anchor: "start" | "end"; lines: string[] };
/** `spine`: the trail's centre line, sampled every 8 units (for placing things beside it: floraSpots). */
export type TrailGeo = {
  width: number;
  height: number;
  trail: string;
  stones: TrailStone[];
  waymarks: Waymark[];
  labels: WeekLabel[];
  footfalls: Footfall[];
  spine: Pt[];
};

const r1 = (x: number) => Math.round(x * 10) / 10;

/** A small seeded random number in [0, 1) (mulberry32): the same seed, the same stone, every time. */
export function seeded(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** An irregular rounded stone around (cx, cy): seven points on a tilted ellipse, each pushed in or out a little (v3's
 * stones; the trail now draws smooth pebbles, kept for anything else that wants a rough stone). */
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

/** A footfall along the trail: its centre and the way the trail runs there (degrees), for a small oval print. */
export type Footfall = { x: number; y: number; a: number };

/**
 * Points every `step` units of length along a smooth line (its dense samples), with the direction there: footfalls
 * the same distance apart however the trail bends, each a little to the left or right of the centre in turn.
 */
export function footfalls(line: Pt[], step = 13, side = 3.2): Footfall[] {
  const out: Footfall[] = [];
  let need = step / 2;
  let k = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    let len = Math.hypot(b.x - a.x, b.y - a.y);
    if (!len) continue;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    let at = 0;
    while (len - at >= need) {
      at += need;
      const s = k % 2 ? side : -side;
      out.push({ x: r1(a.x + ux * at - uy * s), y: r1(a.y + uy * at + ux * s), a: Math.round((Math.atan2(uy, ux) * 180) / Math.PI) });
      k++;
      need = step;
    }
    need -= len - at;
    len = 0;
  }
  return out;
}

/** A smooth pebble at (x, y): its radii and a slight turn (degrees), the same for the same day every time. */
const pebble = (n: number, x: number, y: number, rx: number, ry: number): TrailStone => ({
  n: 0,
  w: 0,
  d: 0,
  x: r1(x),
  y: r1(y),
  rx: r1(rx + (seeded(n * 3) - 0.5) * 2),
  ry: r1(ry + (seeded(n * 5) - 0.5) * 1.5),
  rot: Math.round((seeded(n * 13) - 0.5) * 24),
});

/**
 * The desktop's trail, top to bottom: for each week a label row, its stones and its cairn. `sizes`: each week's number
 * of days; `titles`: each week's title. The trail is one curve, x = a gentle sine of y, drawn from close samples, so it
 * has no corners anywhere (week joins included); the stones and cairns sit on it. Each week's label sits on the side
 * away from the trail at that height.
 */
export function verticalTrail(sizes: number[], titles: string[] = []): TrailGeo {
  const width = 300;
  const cx = 150;
  const amp = 58;
  const fx = (y: number) => cx + amp * Math.sin(y * 0.0105 + 0.4);
  const stones: TrailStone[] = [];
  const waymarks: Waymark[] = [];
  const labels: WeekLabel[] = [];
  let y = 18;
  let n = 0;
  sizes.forEach((count, w) => {
    // the label row: the trail passes on one side, the name sits on the other
    y += 26;
    const right = fx(y + 10) < cx;
    labels.push({ w, x: right ? width - 8 : 8, y: y - 8, anchor: right ? "end" : "start", lines: [`Part ${w + 1}`, ...wrapTitle(titles[w] ?? "")] });
    y += 22;
    for (let d = 0; d < count; d++) {
      n++;
      y += 46;
      stones.push({ ...pebble(n, fx(y), y, 15.5, 11.5), n, w, d });
    }
    y += 56;
    waymarks.push({ w, x: r1(fx(y)), y: r1(y) });
    y += 14;
  });
  const height = Math.ceil(y + 24);
  const line: Pt[] = [];
  for (let yy = 0; yy < height; yy += 8) line.push({ x: fx(yy), y: yy });
  line.push({ x: fx(height), y: height });
  return { width, height, trail: smoothPath(line), stones, waymarks, labels, footfalls: footfalls(line), spine: line.map((p) => ({ x: r1(p.x), y: r1(p.y) })) };
}

/**
 * The phone's strip, left to right: each part a short "Part n" over its first stone, then its stones, then its cairn,
 * on one gentle curve (y = a sine of x).
 */
export function horizontalTrail(sizes: number[]): TrailGeo {
  // (tall enough that a stone's 44px button never pokes out of the strip)
  const height = 92;
  const cy = 52;
  const amp = 9;
  const fy = (x: number) => cy + amp * Math.sin(x * 0.024);
  const stones: TrailStone[] = [];
  const waymarks: Waymark[] = [];
  const labels: WeekLabel[] = [];
  let x = 6;
  let n = 0;
  sizes.forEach((count, w) => {
    for (let d = 0; d < count; d++) {
      n++;
      x += 44;
      if (d === 0) labels.push({ w, x: r1(x - 14), y: 14, anchor: "start", lines: [`Part ${w + 1}`] });
      stones.push({ ...pebble(n, x, fy(x), 13.5, 10.5), n, w, d });
    }
    x += 48;
    waymarks.push({ w, x: r1(x), y: r1(fy(x)) });
    x += 6;
  });
  const width = Math.ceil(x + 30);
  const line: Pt[] = [];
  for (let xx = 0; xx < width; xx += 8) line.push({ x: xx, y: fy(xx) });
  line.push({ x: width, y: fy(width) });
  return {
    width,
    height,
    trail: smoothPath(line),
    stones,
    waymarks,
    labels,
    footfalls: footfalls(line, 12, 2.6),
    spine: line.map((p) => ({ x: r1(p.x), y: r1(p.y) })),
  };
}

/* ---------------- plants on the verge ---------------- */

/**
 * Where a plant stands beside the trail (my brother, hub 1f114941: "add flora to the path"): (x, y) is the foot of the
 * plant, which grows up about 26 units from there; `s` its scale, `flip` mirrored. `i`: which of the path's plants.
 */
export type FloraSpot = { i: number; x: number; y: number; s: number; flip: boolean };

/** A word's seed: the same path id, the same plants in the same places. */
export const seedOf = (id: string) => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** The room a week's label takes (an estimate of its text box, a little generous). */
export function labelBox(l: WeekLabel): { x0: number; y0: number; x1: number; y1: number } {
  const w = Math.max(l.lines[0].length * 9, ...l.lines.slice(1).map((x) => x.length * 6.9));
  const x0 = l.anchor === "start" ? l.x : l.x - w;
  return { x0: x0 - 3, y0: l.y - 13, x1: x0 + w + 3, y1: l.y + 14 * (l.lines.length - 1) + 6 };
}

/** The plant's own room: a circle around the middle of its height (its button is a little smaller). */
export const FLORA_R = 15;
const floraMid = (p: Pt) => ({ x: p.x, y: p.y - 12 });

/**
 * `count` plants spread along the trail's verge, deterministic for `seed`: each near its share of the trail's length,
 * on either side, never over a stone or a cairn (or their buttons), the lamp beside any stone, a week's label, another
 * plant, or the edge. A plant that finds no room is left out (the overview still lists every plant).
 */
export function floraSpots(g: TrailGeo, count: number, seed: number): FloraSpot[] {
  const out: FloraSpot[] = [];
  const sp = g.spine;
  if (sp.length < 3 || count < 1) return out;
  const vertical = g.height > g.width;
  const far = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) >= r;
  const boxes = g.labels.map(labelBox);
  const fits = (foot: Pt) => {
    const m = floraMid(foot);
    if (m.x < FLORA_R + 2 || m.x > g.width - FLORA_R - 2 || foot.y - 26 < 2 || foot.y > g.height - 2) return false;
    if (!g.stones.every((st) => far(m, st, FLORA_R + 21) && far(m, { x: st.x + (vertical ? 23 : 16), y: st.y - (vertical ? 17 : 21) }, FLORA_R + 12)))
      return false;
    if (!g.waymarks.every((w) => far(m, { x: w.x, y: w.y - 4 }, FLORA_R + 24))) return false;
    if (!out.every((o) => far(m, floraMid(o), FLORA_R * 2 + 8))) return false;
    return boxes.every((b) => {
      const dx = Math.max(b.x0 - m.x, 0, m.x - b.x1);
      const dy = Math.max(b.y0 - m.y, 0, m.y - b.y1);
      return Math.hypot(dx, dy) >= FLORA_R;
    });
  };
  for (let i = 0; i < count; i++) {
    const t = 0.06 + (0.88 * (i + 0.5)) / count;
    const at = Math.round(t * (sp.length - 1));
    const side0 = seeded(seed * 7 + i) < 0.5 ? 1 : -1;
    let found: Pt | null = null;
    for (let k = 0; k <= 40 && !found; k++) {
      const j = at + (k % 2 ? 1 : -1) * Math.ceil(k / 2);
      if (j < 1 || j > sp.length - 2) continue;
      const dx = sp[j + 1].x - sp[j - 1].x;
      const dy = sp[j + 1].y - sp[j - 1].y;
      const len = Math.hypot(dx, dy) || 1;
      for (const side of [side0, -side0]) {
        for (const off of [34, 42, 50]) {
          const p = { x: sp[j].x - (dy / len) * off * side, y: sp[j].y + (dx / len) * off * side };
          if (fits(p)) {
            found = p;
            break;
          }
        }
        if (found) break;
      }
    }
    if (found) out.push({ i, x: r1(found.x), y: r1(found.y), s: r1(0.9 + seeded(seed * 11 + i) * 0.2), flip: seeded(seed * 17 + i) < 0.5 });
  }
  return out;
}

/* ---------------- states ---------------- */

/** `current`: the lesson to do next (the first not done); lessons at your own pace, no "today" (my brother, hub bcb361d0, Dec 13). */
export type StoneState = { n: number; done: boolean; current: boolean; here: boolean };
export type TrailState = { stones: StoneState[]; waymarks: { w: number; lit: boolean }[]; lit: number; allLit: boolean };

/**
 * Which stones are lit (done), which is the current lesson, and where the lamp stands (`here`: the day open, or the day waiting).
 * A week's cairn is lit once every day of that week is done; `allLit` when the whole path is.
 */
export function trailState(sizes: number[], isDone: (n: number) => boolean, current: number | null, here: number | null): TrailState {
  const stones: StoneState[] = [];
  const waymarks: { w: number; lit: boolean }[] = [];
  let n = 0;
  sizes.forEach((count, w) => {
    let all = count > 0;
    for (let d = 0; d < count; d++) {
      n++;
      const done = isDone(n);
      if (!done) all = false;
      stones.push({ n, done, current: n === current, here: n === here });
    }
    waymarks.push({ w, lit: all });
  });
  const lit = stones.filter((s) => s.done).length;
  return { stones, waymarks, lit, allLit: stones.length > 0 && lit === stones.length };
}

/** A stone's name for screen readers: "Lesson 7: When the heavens were unnamed, done" (", next lesson", ", you are here"). */
export function stoneLabel(n: number, title: string, s: { done: boolean; current: boolean; here: boolean }): string {
  return `Lesson ${n}: ${title}${s.done ? ", done" : ""}${s.current ? ", next lesson" : ""}${s.here ? ", you are here" : ""}`;
}
