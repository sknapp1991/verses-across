/**
 * Where the private lab's pages go in each picture view (my brother, hub f2aa834b). Each view is a pure function of the
 * canvas size: target positions for one or more formations (the Morph cycle eases between them every 10 s), plus the
 * geometry its background layer draws (src/components/private-lab-decor.tsx). The shared engine that floats, morphs
 * and highlights the shapes is src/components/private-lab-web.tsx. Plain maths, safe in scripts and in old Safari;
 * scripts/test-lab-views.mts checks every layout stays finite and inside the canvas.
 */
import {
  DEGREE,
  EDGES,
  ERAS,
  GAME_I,
  META,
  N,
  NEIGHBOURS,
  PAGES,
  PLACES,
  SKIES,
  THEMES,
  type CanvasView,
} from "./private-lab-views";

export type Pt = { x: number; y: number };
export type NodeSize = { r: number; cr: number; padX: number };

/** Outer size of a shape relative to its radius when selected (the rings and labels sit outside this). */
export const GROW = 1.15;
export const radiusOf = (i: number, phone: boolean) => (i === GAME_I ? 14 : 9 + Math.min(DEGREE[i], 12) * 1.5) * (phone ? 0.85 : 1);
/** Phone hides the labels of lightly linked pages until they are highlighted, so labels don't pile up. */
export const labelAlways = (i: number, phone: boolean, all = false) => all || !phone || DEGREE[i] >= 4 || i === GAME_I;
export const labelHalf = (i: number, phone: boolean) => PAGES[i].label.length * (phone ? 3.1 : 3.4);
/** Vertical room a node needs: its grown shape plus the focus ring above, its label below. */
export const topOf = (n: { r: number }) => n.r * GROW + 12;
export const bottomOf = (n: { r: number }, h: number) => h - n.r * GROW - 26;

/** How each view draws: edges ("dim" where they'd clutter, "active" = only the highlighted page's), labels, stars. */
export const VIEW_STYLE: Record<CanvasView, { edges: "show" | "dim" | "active"; allLabels: boolean; star: boolean; tall: boolean }> = {
  web: { edges: "show", allLabels: false, star: false, tall: false },
  constellation: { edges: "dim", allLabels: false, star: true, tall: true },
  orbit: { edges: "dim", allLabels: false, star: false, tall: true },
  river: { edges: "dim", allLabels: false, star: false, tall: true },
  map: { edges: "dim", allLabels: false, star: false, tall: true },
  tree: { edges: "dim", allLabels: false, star: false, tall: true },
  clouds: { edges: "dim", allLabels: false, star: false, tall: true },
  shelf: { edges: "active", allLabels: true, star: false, tall: true },
  bloom: { edges: "dim", allLabels: false, star: false, tall: true },
};

export function nodeSizes(phone: boolean, allLabels = false): NodeSize[] {
  return PAGES.map((_, i) => {
    const r = radiusOf(i, phone);
    const half = labelHalf(i, phone);
    return {
      r,
      cr: r * GROW + 10 + (labelAlways(i, phone, allLabels) ? half * 0.7 : 0),
      padX: Math.max(r * GROW, half) + 8, // hidden phone labels still show when highlighted
    };
  });
}

/** One target arrangement. spin: the view's rotation advances while it shows; spacing scales how far shapes keep
 * apart (0 = not at all); drift scales the floating; spine: the shapes become upright books (half sizes). */
export type Formation = { pts: Pt[]; spin?: boolean; spacing?: number; drift?: number; spine?: { w: number; h: number }[] };
/** A slow rotation about (cx, cy) in a space stretched by (sx, sy), so points on an ellipse stay on it (rad per ms). */
export type Rotate = { cx: number; cy: number; sx: number; sy: number; rates: number[] };
/** A gentle back-and-forth tilt about (cx, cy) by up to amp radians (the tree). */
export type Sway = { cx: number; cy: number; amp: number };

export type Extra =
  | { kind: "constellation"; groups: { name: string; x: number; y: number; members: number[] }[]; stars: { x: number; y: number; r: number; f: number; p: number }[] }
  | { kind: "orbit"; cx: number; cy: number; rings: { rx: number; ry: number }[] }
  | { kind: "river"; horizontal: boolean; line: { x: number; y: number; nx: number; ny: number }[]; eras: { name: string; x: number; y: number }[] }
  | {
      kind: "map";
      crop: { x: number; y: number; w: number; h: number };
      area: { w: number; h: number };
      strip: { x: number; y: number; w: number; h: number };
      anchors: { i: number; x: number; y: number }[];
    }
  | {
      kind: "tree";
      trunk: string;
      branches: string[];
      roots: string[];
      ground: { x0: number; x1: number; y: number };
      leaves: { x: number; y: number; a: number; s: number }[];
      twigs: { i: number; x: number; y: number }[];
    }
  | { kind: "clouds"; clouds: { theme: string; name: string; x: number; y: number; rx: number; ry: number; puffs: { x: number; y: number; r: number }[] }[] }
  | { kind: "shelf"; planks: { x0: number; x1: number; y: number }[] }
  | { kind: "bloom"; cx: number; cy: number; heart: number; petals: { theme: string; a: number; len: number; width: number }[] };

export type ViewLayout = { formations: Record<string, Formation>; sequence: string[]; rotate?: Rotate; sway?: Sway; extra?: Extra };
export type LayoutCtx = { w: number; h: number; phone: boolean; sizes: NodeSize[]; /** the Orbit view's sun */ focus: number };

/* ---------------- helpers ---------------- */

const clampPt = (p: Pt, s: NodeSize, w: number, h: number): Pt => ({
  x: Math.min(w - s.padX, Math.max(s.padX, p.x)),
  y: Math.min(bottomOf(s, h), Math.max(topOf(s), p.y)),
});
const clampAll = (pts: Pt[], sizes: NodeSize[], w: number, h: number) => pts.map((p, i) => clampPt(p, sizes[i], w, h));

/** A small seeded random (decorations that must look the same on every visit). */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Box = { x0: number; x1: number; y0: number; y1: number };
/** Push overlapping targets apart (pairs closer than their spacing), keeping each inside the canvas and its box. */
function relax(pts: Pt[], sizes: NodeSize[], w: number, h: number, spacing = 0.85, iters = 80, box?: (i: number) => Box | null): Pt[] {
  const p = pts.map((q) => ({ ...q }));
  for (let it = 0; it < iters; it++) {
    let moved = false;
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++) {
        let ex = p[j].x - p[i].x;
        let ey = p[j].y - p[i].y;
        if (ex * ex + ey * ey < 0.01) {
          ex = Math.cos(i * 7 + j) || 0.5;
          ey = Math.sin(i * 7 + j) || 0.5;
        }
        const d = Math.sqrt(ex * ex + ey * ey);
        const min = (sizes[i].cr + sizes[j].cr) * spacing;
        if (d >= min) continue;
        const push = (min - d) / 2;
        p[i].x -= (ex / d) * push;
        p[i].y -= (ey / d) * push;
        p[j].x += (ex / d) * push;
        p[j].y += (ey / d) * push;
        moved = true;
      }
    for (let i = 0; i < N; i++) {
      const b = box?.(i);
      if (b) {
        p[i].x = Math.min(b.x1, Math.max(b.x0, p[i].x));
        p[i].y = Math.min(b.y1, Math.max(b.y0, p[i].y));
      }
      p[i] = clampPt(p[i], sizes[i], w, h);
    }
    if (!moved) break;
  }
  return p;
}

/** Garland's spot: the place on the edge (away from the corners) farthest from every other page (and from `avoid`). */
function openEdgeSpot(pts: Pt[], sizes: NodeSize[], w: number, h: number, avoid: Pt[] = []): Pt {
  const g = sizes[GAME_I];
  const x0 = g.padX + 4;
  const x1 = w - g.padX - 4;
  const y0 = g.r * GROW + 12;
  const y1 = h - g.r * GROW - 30;
  let best: Pt = { x: w / 2, y: y0 };
  let bestD = -1;
  for (let s = 0; s <= 16; s++) {
    const u = 0.12 + (0.76 * s) / 16;
    for (const c of [
      { x: x0 + (x1 - x0) * u, y: y0 },
      { x: x0 + (x1 - x0) * u, y: y1 },
      { x: x0, y: y0 + (y1 - y0) * u },
      { x: x1, y: y0 + (y1 - y0) * u },
    ]) {
      let m = Infinity;
      for (let i = 0; i < N; i++) if (i !== GAME_I && pts[i]) m = Math.min(m, Math.hypot(c.x - pts[i].x, c.y - pts[i].y));
      for (const a of avoid) m = Math.min(m, Math.hypot(c.x - a.x, c.y - a.y));
      if (m > bestD) {
        bestD = m;
        best = c;
      }
    }
  }
  return best;
}

const membersOf = (pred: (i: number) => boolean) => PAGES.map((_, i) => i).filter(pred);

/* ---------------- Web: force layout, ring, spiral, wave ---------------- */

function webFormations({ w, h, phone, sizes }: LayoutCtx): Record<"web" | "ring" | "spiral" | "wave", Pt[]> {
  const cx = w / 2;
  const cy = h / 2;
  const padX = Math.max(...sizes.map((n) => n.padX));
  const padTop = Math.max(...sizes.map((n) => n.r)) * GROW + 10;
  const padBottom = padTop + 18;
  const clamp = (p: Pt, i: number) => clampPt(p, sizes[i], w, h);

  // the web: force layout of the linked pages
  const k = 0.95 * Math.sqrt((w * h) / N);
  let pos: Pt[] = PAGES.map((_, i) => {
    const a = (i / N) * Math.PI * 2;
    return { x: cx + Math.cos(a) * w * 0.3, y: cy + Math.sin(a) * h * 0.3 };
  });
  const free = PAGES.map((_, i) => i !== GAME_I);
  let temp = Math.max(w, h) / 6;
  for (let it = 0; it < 420; it++) {
    const dx = new Array<number>(N).fill(0);
    const dy = new Array<number>(N).fill(0);
    for (let i = 0; i < N; i++) {
      if (!free[i]) continue;
      for (let j = i + 1; j < N; j++) {
        if (!free[j]) continue;
        let ex = pos[i].x - pos[j].x;
        let ey = pos[i].y - pos[j].y;
        if (ex * ex + ey * ey < 1) {
          ex = Math.cos(i * 7 + j) || 0.5;
          ey = Math.sin(i * 7 + j) || 0.5;
        }
        const d = Math.max(Math.sqrt(ex * ex + ey * ey), 1);
        let f = (k * k) / d;
        const min = sizes[i].cr + sizes[j].cr;
        if (d < min) f += (min - d) * 2;
        dx[i] += (ex / d) * f;
        dy[i] += (ey / d) * f;
        dx[j] -= (ex / d) * f;
        dy[j] -= (ey / d) * f;
      }
    }
    for (const e of EDGES) {
      if (!free[e.i] || !free[e.j]) continue;
      const ex = pos[e.i].x - pos[e.j].x;
      const ey = pos[e.i].y - pos[e.j].y;
      const d = Math.max(Math.sqrt(ex * ex + ey * ey), 1);
      const f = ((d * d) / k) * (e.kind === "thematic" ? 0.5 : 1);
      dx[e.i] -= (ex / d) * f;
      dy[e.i] -= (ey / d) * f;
      dx[e.j] += (ex / d) * f;
      dy[e.j] += (ey / d) * f;
    }
    for (let i = 0; i < N; i++) {
      if (!free[i]) continue;
      dx[i] += (cx - pos[i].x) * 0.02 * (k / 40);
      dy[i] += (cy - pos[i].y) * 0.02 * (k / 40);
      const len = Math.max(Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]), 0.01);
      const step = Math.min(len, temp);
      pos[i] = clamp({ x: pos[i].x + (dx[i] / len) * step, y: pos[i].y + (dy[i] / len) * step }, i);
    }
    temp = Math.max(temp * 0.985, 1);
  }
  if (GAME_I >= 0) pos[GAME_I] = openEdgeSpot(pos, sizes, w, h);
  pos = clampAll(pos, sizes, w, h);

  // a loose ring, in the web's angular order (so the morph doesn't cross over itself)
  const rx = w / 2 - padX;
  const ry = h / 2 - padBottom;
  const angleOrder = PAGES.map((_, i) => i).sort((a, b) => Math.atan2(pos[a].y - cy, pos[a].x - cx) - Math.atan2(pos[b].y - cy, pos[b].x - cx));
  const ring: Pt[] = new Array<Pt>(N);
  angleOrder.forEach((i, s) => {
    const a = (s / N) * Math.PI * 2 - Math.PI / 2;
    ring[i] = clamp({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }, i);
  });

  // a spiral: the most linked pages at the centre
  const byDegree = PAGES.map((_, i) => i).sort((a, b) => DEGREE[b] - DEGREE[a]);
  const spiral: Pt[] = new Array<Pt>(N);
  byDegree.forEach((i, s) => {
    const q = Math.sqrt(s / (N - 1)); // even spacing along the arm
    const u = 0.1 + 0.9 * q;
    const a = q * Math.PI * 2 * 1.6 - Math.PI / 2;
    spiral[i] = clamp({ x: cx + Math.cos(a) * rx * u, y: cy + Math.sin(a) * ry * u }, i);
  });

  // a soft wave along the longer side, alternating sides so labels don't touch
  const along = PAGES.map((_, i) => i).sort((a, b) => (phone ? pos[a].y - pos[b].y : pos[a].x - pos[b].x));
  const wave: Pt[] = new Array<Pt>(N);
  along.forEach((i, s) => {
    const u = s / (N - 1);
    const swing = Math.sin(u * Math.PI * 2.5);
    const side = s % 2 ? 1 : -1;
    wave[i] = phone
      ? clamp({ x: cx + swing * rx * 0.45 + side * rx * 0.4, y: padTop + u * (h - padTop - padBottom) }, i)
      : clamp({ x: padX + u * (w - 2 * padX), y: cy + swing * ry * 0.55 + side * ry * 0.3 }, i);
  });

  return { web: pos, ring, spiral, wave };
}

function web(ctx: LayoutCtx): ViewLayout {
  const f = webFormations(ctx);
  return {
    formations: { web: { pts: f.web }, ring: { pts: f.ring }, spiral: { pts: f.spiral }, wave: { pts: f.wave } },
    sequence: ["web", "ring", "web", "spiral", "web", "wave"],
  };
}

/* ---------------- Constellation ---------------- */

function constellation(ctx: LayoutCtx): ViewLayout {
  const { w, h, phone, sizes } = ctx;
  const skies = SKIES.filter((s) => s.id !== "garland");
  const cols = phone ? 2 : 3;
  const rows = Math.ceil(skies.length / cols);
  const top = 26; // room for the constellation names
  const cellW = w / cols;
  const cellH = (h - top - 8) / rows;
  const pts: Pt[] = PAGES.map(() => ({ x: w / 2, y: h / 2 }));
  const centres: Pt[] = [];
  skies.forEach((s, gi) => {
    const members = membersOf((i) => META[i]?.sky === s.id);
    const col = gi % cols;
    const row = Math.floor(gi / cols);
    const gx = cellW * (col + 0.5) + (row % 2 ? 1 : -1) * cellW * 0.06;
    const gy = top + cellH * (row + 0.5) + (col % 2 ? 1 : -1) * cellH * 0.05;
    centres.push({ x: gx, y: gy });
    const rho = Math.min(cellW, cellH) * 0.3;
    members.forEach((i, m) => {
      const a = -Math.PI / 2 + (m / members.length) * Math.PI * 2 + gi * 0.7;
      const rr = rho * (0.75 + (0.25 * ((m * 7 + gi * 3) % 5)) / 4);
      pts[i] = { x: gx + Math.cos(a) * rr * (phone ? 1 : 1.15), y: gy + Math.sin(a) * rr * 0.85 };
    });
  });
  if (GAME_I >= 0) pts[GAME_I] = openEdgeSpot(pts, sizes, w, h);
  const placed = relax(pts, sizes, w, h, 0.85);
  const groups = skies.map((s, gi) => {
    const c = centres[gi];
    const members = membersOf((i) => META[i]?.sky === s.id).sort(
      (a, b) => Math.atan2(placed[a].y - c.y, placed[a].x - c.x) - Math.atan2(placed[b].y - c.y, placed[b].x - c.x),
    );
    const x = members.reduce((t, i) => t + placed[i].x, 0) / Math.max(members.length, 1);
    const y = members.length ? Math.min(...members.map((i) => placed[i].y - sizes[i].r * GROW)) - 12 : c.y;
    return { name: s.name, x: members.length ? Math.min(w - 50, Math.max(50, x)) : c.x, y: Math.max(12, y), members };
  });
  const rand = seeded(7);
  const stars = Array.from({ length: phone ? 26 : 40 }, () => ({ x: rand() * w, y: rand() * h, r: 0.6 + rand() * 1.1, f: 0.0008 + rand() * 0.0012, p: rand() * 6.28 }));
  return { formations: { sky: { pts: placed, drift: 0.6 } }, sequence: ["sky"], extra: { kind: "constellation", groups, stars } };
}

/* ---------------- Orbit ---------------- */

function orbit(ctx: LayoutCtx): ViewLayout {
  const { w, h, sizes } = ctx;
  const c = ctx.focus >= 0 && ctx.focus < N ? ctx.focus : 0;
  const cx = w / 2;
  const cy = h / 2;
  const padX = Math.max(...sizes.map((n) => n.padX));
  const padTop = Math.max(...sizes.map((n) => n.r)) * GROW + 12;
  let rx = w / 2 - padX;
  let ry = h / 2 - padTop - 18;
  ry = Math.max(40, Math.min(ry, rx * 1.5));
  rx = Math.max(40, Math.min(rx, ry * 1.6));
  const inner = [...NEIGHBOURS[c]].sort((a, b) => a - b);
  const outer = PAGES.map((_, i) => i).filter((i) => i !== c && !NEIGHBOURS[c].has(i));
  const k1 = 0.52;
  const pts: Pt[] = new Array<Pt>(N);
  pts[c] = { x: cx, y: cy };
  inner.forEach((i, s) => {
    const a = (s / inner.length) * Math.PI * 2 - Math.PI / 2;
    pts[i] = { x: cx + Math.cos(a) * rx * k1, y: cy + Math.sin(a) * ry * k1 };
  });
  outer.forEach((i, s) => {
    const a = ((s + 0.5) / outer.length) * Math.PI * 2 - Math.PI / 2;
    pts[i] = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
  });
  const rates = PAGES.map((_, i) => (i === c ? 0 : NEIGHBOURS[c].has(i) ? 0.00011 : 0.00005));
  return {
    formations: { orbit: { pts: clampAll(pts, sizes, w, h), spin: true, spacing: 0.6, drift: 0.3 } },
    sequence: ["orbit"],
    rotate: { cx, cy, sx: rx, sy: ry, rates },
    extra: { kind: "orbit", cx, cy, rings: [{ rx: rx * k1, ry: ry * k1 }, { rx, ry }] },
  };
}

/* ---------------- Timeline river ---------------- */

function river(ctx: LayoutCtx): ViewLayout {
  const { w, h, phone, sizes } = ctx;
  const horizontal = !phone;
  const cx = w / 2;
  const cy = h / 2;
  const S = 60;
  const at = (u: number): Pt =>
    horizontal
      ? { x: 24 + u * (w - 48), y: cy + Math.sin(u * Math.PI * 3) * h * 0.07 }
      : { x: cx + Math.sin(u * Math.PI * 3) * w * 0.07, y: 16 + u * (h - 40) };
  const line = Array.from({ length: S + 1 }, (_, s) => {
    const u = s / S;
    const p = at(u);
    const a = at(Math.max(0, u - 0.01));
    const b = at(Math.min(1, u + 0.01));
    const tx = b.x - a.x;
    const ty = b.y - a.y;
    const len = Math.hypot(tx, ty) || 1;
    return { x: p.x, y: p.y, nx: -ty / len, ny: tx / len };
  });
  const lineAt = (u: number) => {
    const s = Math.min(S, Math.max(0, Math.round(u * S)));
    const p = at(u);
    return { ...p, nx: line[s].nx, ny: line[s].ny };
  };
  const eras = ERAS.map((e, k) => ({ name: e.name, ...at((k + 0.5) / ERAS.length) }));
  const pts: Pt[] = PAGES.map(() => ({ x: cx, y: cy }));
  const base = horizontal ? Math.min(90, h * 0.13) : Math.min(110, w * 0.3);
  ERAS.forEach((e, k) => {
    const here = membersOf((i) => META[i]?.era === e.id).sort((a, b) => DEGREE[b] - DEGREE[a]);
    here.forEach((i, r) => {
      const side = r % 2 ? 1 : -1;
      const along = r >= 2 ? 0.035 : r === 1 ? 0.012 : -0.012;
      const dist = base * (r >= 2 ? 1.75 : 1);
      const q = lineAt((k + 0.5) / ERAS.length + along);
      pts[i] = { x: q.x + q.nx * side * dist, y: q.y + q.ny * side * dist };
    });
  });
  if (GAME_I >= 0) pts[GAME_I] = openEdgeSpot(pts, sizes, w, h, line);
  return {
    formations: { river: { pts: relax(pts, sizes, w, h, 0.8), drift: 0.5 } },
    sequence: ["river"],
    extra: { kind: "river", horizontal, line, eras },
  };
}

/* ---------------- Map ---------------- */

function map(ctx: LayoutCtx): ViewLayout {
  const { w, h, phone, sizes } = ctx;
  const stripH = phone ? 92 : 96;
  const area = { w, h: h - stripH };
  const all = Object.values(PLACES);
  const minX = Math.min(...all.map((p) => p.x));
  const maxX = Math.max(...all.map((p) => p.x));
  const minY = Math.min(...all.map((p) => p.y));
  const maxY = Math.max(...all.map((p) => p.y));
  const bw = (maxX - minX) * 1.25 + 120;
  const bh = (maxY - minY) * 1.3 + 120;
  const s = Math.min(area.w / bw, area.h / bh);
  const cw = area.w / s;
  const ch = area.h / s;
  const crop = { x: (minX + maxX) / 2 - cw / 2, y: (minY + maxY) / 2 - ch / 2, w: cw, h: ch };
  const screen = (x: number, y: number): Pt => ({ x: (x - crop.x) * s, y: (y - crop.y) * s });
  const anchors: { i: number; x: number; y: number }[] = [];
  const pts: Pt[] = PAGES.map(() => ({ x: w / 2, y: area.h / 2 }));
  const loose = membersOf((i) => !META[i]?.place || !PLACES[META[i].place!]);
  PAGES.forEach((_, i) => {
    const pl = META[i]?.place ? PLACES[META[i].place!] : undefined;
    if (!pl) return;
    const p = screen(pl.x, pl.y);
    anchors.push({ i, ...p });
    pts[i] = p;
  });
  // the "everywhere" strip: the game last, at the end
  loose.sort((a, b) => (a === GAME_I ? 1 : b === GAME_I ? -1 : a - b));
  const stripY = h - stripH + 30;
  loose.forEach((i, k) => {
    pts[i] = { x: (w * (k + 0.5)) / loose.length, y: stripY };
  });
  const inStrip = new Set(loose);
  const placed = relax(pts, sizes, w, h, 0.85, 120, (i) =>
    inStrip.has(i)
      ? { x0: 0, x1: w, y0: stripY, y1: stripY }
      : { x0: 0, x1: w, y0: 0, y1: area.h - sizes[i].r * GROW - 24 },
  );
  return {
    formations: { map: { pts: placed, drift: 0.35, spacing: 0.85 } },
    sequence: ["map"],
    extra: { kind: "map", crop, area, strip: { x: 0, y: h - stripH, w, h: stripH }, anchors },
  };
}

/* ---------------- Tree of life ---------------- */

function tree(ctx: LayoutCtx): ViewLayout {
  const { w, h, phone, sizes } = ctx;
  const cx = w / 2;
  const G = h * 0.74; // the ground
  const T = h * 0.36; // the top of the trunk
  const reach = phone ? 0.3 : 0.27;
  const f = (n: number) => n.toFixed(1);
  const branchDef: Record<"worship" | "teaching" | "people" | "life", { from: Pt; end: Pt }> = {
    worship: { from: { x: cx, y: T }, end: { x: cx - w * reach, y: h * 0.19 } },
    teaching: { from: { x: cx, y: T }, end: { x: cx + w * reach, y: h * 0.19 } },
    people: { from: { x: cx, y: T + (G - T) * 0.28 }, end: { x: cx - w * (reach + 0.05), y: h * 0.46 } },
    life: { from: { x: cx, y: T + (G - T) * 0.28 }, end: { x: cx + w * (reach + 0.05), y: h * 0.46 } },
  };
  const pts: Pt[] = PAGES.map(() => ({ x: cx, y: h / 2 }));
  const twigs: { i: number; x: number; y: number }[] = [];
  const rootTips = [
    { x: cx - w * (phone ? 0.26 : 0.17), y: h - 50 },
    { x: cx + w * (phone ? 0.26 : 0.17), y: h - 50 },
  ];
  membersOf((i) => META[i]?.tree === "root").forEach((i, k) => {
    pts[i] = rootTips[k % 2];
  });
  // the trunk, bottom to top: the family lines, the people, the kingdoms
  const trunkOrder = ["genealogies", "characters", "kingdoms"];
  membersOf((i) => META[i]?.tree === "trunk")
    .sort((a, b) => trunkOrder.indexOf(PAGES[a].id) - trunkOrder.indexOf(PAGES[b].id))
    .forEach((i, k, arr) => {
      pts[i] = { x: cx + (k % 2 ? 10 : -10), y: G - (G - T) * (0.12 + (0.72 * k) / Math.max(arr.length - 1, 1)) };
    });
  (Object.keys(branchDef) as (keyof typeof branchDef)[]).forEach((b) => {
    const { from, end } = branchDef[b];
    const dir = Math.atan2(end.y - from.y, end.x - from.x);
    const here = membersOf((i) => META[i]?.tree === b);
    const rho = Math.min(w, h) * (phone ? 0.12 : 0.1);
    here.forEach((i, m) => {
      const a = dir + (m - (here.length - 1) / 2) * 0.95;
      pts[i] = { x: end.x + Math.cos(a) * rho, y: end.y + Math.sin(a) * rho };
      twigs.push({ i, x: end.x, y: end.y });
    });
  });
  membersOf((i) => META[i]?.tree === "crown").forEach((i, k) => {
    pts[i] = { x: cx + (k % 2 ? 1 : -1) * w * 0.1, y: h * 0.08 };
    twigs.push({ i, x: cx, y: T - (T - h * 0.12) * 0.35 });
  });
  const placed = relax(pts, sizes, w, h, 0.85);
  const trunk = `M${f(cx - 14)} ${f(G)}C${f(cx - 8)} ${f(G - (G - T) * 0.5)} ${f(cx - 6)} ${f(T + 20)} ${f(cx - 3)} ${f(T)}L${f(cx + 3)} ${f(T)}C${f(cx + 6)} ${f(T + 20)} ${f(cx + 8)} ${f(G - (G - T) * 0.5)} ${f(cx + 14)} ${f(G)}Z`;
  const branches = (Object.keys(branchDef) as (keyof typeof branchDef)[]).map((b) => {
    const { from, end } = branchDef[b];
    return `M${f(from.x)} ${f(from.y)}Q${f((from.x + end.x) / 2)} ${f(from.y - Math.abs(end.x - from.x) * 0.1)} ${f(end.x)} ${f(end.y)}`;
  });
  branches.push(`M${f(cx)} ${f(T)}L${f(cx)} ${f(T - (T - h * 0.12) * 0.35)}`);
  const roots = [
    ...rootTips.map((r) => `M${f(cx)} ${f(G)}Q${f((cx + r.x) / 2)} ${f(G + 4)} ${f(r.x)} ${f(r.y)}`),
    `M${f(cx - 6)} ${f(G)}Q${f(cx - 20)} ${f(G + 20)} ${f(cx - 34)} ${f(G + 30)}`,
    `M${f(cx + 6)} ${f(G)}Q${f(cx + 22)} ${f(G + 18)} ${f(cx + 40)} ${f(G + 26)}`,
  ];
  const rand = seeded(11);
  const leaves: { x: number; y: number; a: number; s: number }[] = [];
  for (const b of Object.values(branchDef))
    for (let k = 0; k < 5; k++) {
      const t = 0.45 + rand() * 0.6;
      leaves.push({
        x: b.from.x + (b.end.x - b.from.x) * t + (rand() - 0.5) * 24,
        y: b.from.y + (b.end.y - b.from.y) * t + (rand() - 0.5) * 24,
        a: rand() * 180,
        s: 0.7 + rand() * 0.6,
      });
    }
  return {
    formations: { tree: { pts: placed, drift: 0.3 } },
    sequence: ["tree"],
    sway: { cx, cy: G, amp: 0.016 },
    extra: { kind: "tree", trunk, branches, roots, ground: { x0: cx - w * 0.36, x1: cx + w * 0.36, y: G }, leaves, twigs },
  };
}

/* ---------------- Theme clouds ---------------- */

function clouds(ctx: LayoutCtx): ViewLayout {
  const { w, h, phone, sizes } = ctx;
  const cols = phone ? 2 : 3;
  const rows = Math.ceil(THEMES.length / cols);
  const cellW = w / cols;
  const cellH = h / rows;
  const pts: Pt[] = PAGES.map(() => ({ x: w / 2, y: h / 2 }));
  const boxes: Box[] = PAGES.map(() => ({ x0: 0, x1: w, y0: 0, y1: h }));
  const list = THEMES.map((t, ti) => {
    const col = ti % cols;
    const row = Math.floor(ti / cols);
    const x = cellW * (col + 0.5);
    const y = cellH * (row + 0.5);
    const rx = cellW * 0.45;
    const ry = cellH * 0.43;
    const members = membersOf((i) => META[i]?.theme === t.id);
    const k = members.length;
    members.forEach((i, m) => {
      if (k === 1) pts[i] = { x, y: y + 6 };
      else if (phone || k === 4) {
        const gc = Math.min(2, k);
        const c = m % gc;
        const r = Math.floor(m / gc);
        const nr = Math.ceil(k / gc);
        pts[i] = { x: x + (c - (gc - 1) / 2) * rx * 0.9, y: y + 8 + (r - (nr - 1) / 2) * ry * 0.85 };
      } else {
        const a = -Math.PI / 2 + (m / k) * Math.PI * 2 + 0.4;
        pts[i] = { x: x + Math.cos(a) * rx * 0.45, y: y + 8 + Math.sin(a) * ry * 0.4 };
      }
      boxes[i] = { x0: x - rx * 0.8, x1: x + rx * 0.8, y0: y - ry * 0.45, y1: y + ry * 0.75 };
    });
    const puffs = Array.from({ length: 7 }, (_, j) => {
      const a = (j / 7) * Math.PI * 2 + ti;
      return { x: x + Math.cos(a) * rx * 0.55, y: y + Math.sin(a) * ry * 0.5, r: Math.min(rx, ry) * (0.48 + 0.08 * ((j * 3 + ti) % 3)) };
    });
    return { theme: t.id, name: t.name, x, y, rx, ry, puffs };
  });
  return {
    formations: { clouds: { pts: relax(pts, sizes, w, h, 0.8, 80, (i) => boxes[i]), drift: 0.45 } },
    sequence: ["clouds"],
    extra: { kind: "clouds", clouds: list },
  };
}

/* ---------------- Bookshelf ---------------- */

function shelf(ctx: LayoutCtx): ViewLayout {
  const { w, h, phone } = ctx;
  const shelves = phone ? 3 : 2;
  const per = Math.ceil(N / shelves);
  const top = 14;
  const shelfH = (h - top - 12) / shelves;
  const slot = Math.min((w - 24) / per, phone ? 60 : 64);
  const sw = Math.min(17, slot * 0.36);
  const maxDeg = Math.max(...DEGREE, 1);
  const charW = phone ? 6.2 : 7;
  const themeOrder = THEMES.map((t) => t.id);
  const order = PAGES.map((_, i) => i).sort((a, b) => {
    const ta = themeOrder.indexOf(META[a]?.theme ?? "game");
    const tb = themeOrder.indexOf(META[b]?.theme ?? "game");
    return ta !== tb ? ta - tb : DEGREE[b] - DEGREE[a];
  });
  const pts: Pt[] = new Array<Pt>(N);
  const spine: { w: number; h: number }[] = new Array(N);
  const planks: { x0: number; x1: number; y: number }[] = [];
  for (let s = 0; s < shelves; s++) {
    const count = Math.min(per, N - s * per);
    if (count <= 0) break;
    const y = top + (s + 1) * shelfH - 6;
    planks.push({ x0: w / 2 - (per * slot) / 2 - 10, x1: w / 2 + (per * slot) / 2 + 10, y });
    for (let m = 0; m < count; m++) {
      const i = order[s * per + m];
      let ht = shelfH * 0.5 + shelfH * 0.36 * (DEGREE[i] / maxDeg);
      ht = Math.max(ht, PAGES[i].label.length * charW + 18);
      ht = Math.min(ht, shelfH - 14);
      spine[i] = { w: sw, h: ht / 2 };
      pts[i] = { x: w / 2 + (m - (count - 1) / 2) * slot, y: y - ht / 2 - 1 };
    }
  }
  return {
    formations: { shelf: { pts, spine, drift: 0.04, spacing: 0 }, loose: { pts: webFormations(ctx).web } },
    sequence: ["shelf", "loose"],
    extra: { kind: "shelf", planks },
  };
}

/* ---------------- Bloom ---------------- */

function bloom(ctx: LayoutCtx): ViewLayout {
  const { w, h, sizes } = ctx;
  const cx = w / 2;
  const cy = h / 2;
  const padX = Math.max(...sizes.map((n) => n.padX));
  const padTop = Math.max(...sizes.map((n) => n.r)) * GROW + 12;
  const R = Math.max(60, Math.min(w / 2 - padX, h / 2 - padTop - 18));
  const open: Pt[] = new Array<Pt>(N);
  const petals = THEMES.map((t, ti) => {
    const a = -Math.PI / 2 + (ti / THEMES.length) * Math.PI * 2;
    const here = membersOf((i) => META[i]?.theme === t.id).sort((x, y) => DEGREE[y] - DEGREE[x]);
    const k = here.length;
    here.forEach((i, m) => {
      const frac = k === 1 ? 0.78 : 0.4 + (0.58 * m) / (k - 1);
      const off = k === 1 ? 0 : (m % 2 ? 1 : -1) * 0.17;
      open[i] = { x: cx + Math.cos(a + off) * R * frac, y: cy + Math.sin(a + off) * R * frac };
    });
    return { theme: t.id, a, len: R * 1.02, width: R * (k > 2 ? 0.42 : 0.3) };
  });
  const golden = Math.PI * (3 - Math.sqrt(5));
  const bud = PAGES.map((_, s) => {
    const rr = 46 + 34 * Math.sqrt((s + 0.5) / N); // leaves the centre (the open/close button) clear
    return { x: cx + Math.cos(s * golden) * rr, y: cy + Math.sin(s * golden) * rr };
  });
  const pts = clampAll(open, sizes, w, h);
  return {
    formations: {
      bloom: { pts, drift: 0.45, spacing: 0.7 },
      spin: { pts, spin: true, drift: 0.35, spacing: 0.7 },
      bud: { pts: clampAll(bud, sizes, w, h), drift: 0.12, spacing: 0.3 },
    },
    sequence: ["bloom", "spin", "bud"],
    rotate: { cx, cy, sx: 1, sy: 1, rates: PAGES.map(() => 0.00009) },
    extra: { kind: "bloom", cx, cy, heart: 15, petals },
  };
}

export const LAYOUTS: Record<CanvasView, (ctx: LayoutCtx) => ViewLayout> = {
  web,
  constellation,
  orbit,
  river,
  map,
  tree,
  clouds,
  shelf,
  bloom,
};

/** A point turned about the view's rotation (angle in radians). */
export function rotated(p: Pt, r: { cx: number; cy: number; sx: number; sy: number }, angle: number): Pt {
  if (!angle) return p;
  const ux = (p.x - r.cx) / r.sx;
  const uy = (p.y - r.cy) / r.sy;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: r.cx + (ux * c - uy * s) * r.sx, y: r.cy + (ux * s + uy * c) * r.sy };
}
