"use client";
/**
 * The private lab index's "Web" view (my brother, hub f2aa834b): the lab pages as soft floating shapes, joined where
 * the pages really link to each other (src/lib/private-lab-web.ts, built by scripts/build-lab-web.mts) plus a few dashed
 * thematic links.
 *
 * How it moves (all built in, no library):
 * - "web" layout: a Fruchterman-Reingold style force layout run once per canvas size (repulsion, springs scaled to the
 *   canvas, a weak pull to the centre, spacing that allows for labels). Garland (a game, no study links) goes to the
 *   most open spot on the edge.
 * - formations (Morph on): every 10 s the targets ease over ~3.5 s between the web, a loose ring, a spiral and a soft
 *   wave, then float there. Paused while dragging or while a page is selected.
 * - floating: each node wanders around its target on a sum of slow sines with random phases (a few % of the canvas),
 *   pulled by soft springs with water-like damping; links between neighbours tug loosely, and nodes keep their spacing.
 * - shapes: each node is a blob (8 radial points joined by smooth cubic curves) whose radii breathe on their own slow
 *   sines (frozen when Morph is off); a selected node smooths toward a circle and grows a little. Garland is a flower.
 * Positions and outlines are written straight to the SVG from requestAnimationFrame (no React render per frame); the
 * loop pauses when the tab is hidden or the view is off-screen. Reduced motion: static shapes, no drift or morph.
 *
 * The preview sits in a side column on wide screens and under the canvas otherwise, never over the web.
 * Phone: tall canvas, 44 px hit areas, tap highlights and a second tap opens, minor labels only when highlighted.
 * Desktop: hover highlights (with a grace period to reach the preview), a click opens. Keyboard: Tab through the nodes
 * (focus highlights, with a visible ring), Enter opens. Safari 15.6 safe (no newer APIs), theme tokens only.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { PRIVATE_PAGES } from "@/lib/private-lab";
import { LAB_EDGES } from "@/lib/private-lab-web";

const SHORT: Record<string, string> = {
  garland: "Garland",
  covenants: "Covenants",
  music: "Music",
  kingdoms: "Kingdoms",
  sin: "Sin",
  visions: "Visions",
  characters: "People",
  feasts: "Feasts",
  temples: "Temples",
  names: "Names of God",
  genealogies: "Genealogies",
  women: "Women",
  parables: "Parables",
  angels: "Angels",
  miracles: "Miracles",
  "daily-life": "Daily life",
  numbers: "Numbers",
  battles: "Battles",
};

const GAME = "garland";
const PAGES = PRIVATE_PAGES.map((p) => {
  const id = p.href.slice(p.href.lastIndexOf("/") + 1);
  const short = SHORT[id] ?? p.title;
  return { ...p, id, short, label: id === GAME ? `${short} (game)` : short };
});
const N = PAGES.length;
const INDEX = new Map(PAGES.map((p, i) => [p.id, i]));
const EDGES = LAB_EDGES.filter((e) => INDEX.has(e.a) && INDEX.has(e.b)).map((e) => ({ ...e, i: INDEX.get(e.a)!, j: INDEX.get(e.b)! }));
const NEIGHBOURS = PAGES.map((_, n) => new Set(EDGES.filter((e) => e.i === n || e.j === n).map((e) => (e.i === n ? e.j : e.i))));
const DEGREE = NEIGHBOURS.map((s) => s.size);
const GAME_I = INDEX.get(GAME) ?? -1;

const radiusOf = (i: number, phone: boolean) => (i === GAME_I ? 14 : 9 + Math.min(DEGREE[i], 12) * 1.5) * (phone ? 0.85 : 1);
/** Phone hides the labels of lightly linked pages until they are highlighted, so labels don't pile up. */
const labelAlways = (i: number, phone: boolean) => !phone || DEGREE[i] >= 4 || i === GAME_I;
const labelHalf = (i: number, phone: boolean) => PAGES[i].label.length * (phone ? 3.1 : 3.4);
/** Outer size of a shape relative to its radius when selected (the rings and labels sit outside this). */
const GROW = 1.15;

const BLOB_POINTS = 8;
const FLOWER_POINTS = 10;
const HOLD_MS = 6500; // float time after a change; with MORPH_MS a new formation starts every 10 s (my brother, hub f2aa834b)
const MORPH_MS = 3500;
const GRACE_MS = 800;
const HOVER_DELAY_MS = 150;
const SEQUENCE = ["web", "ring", "web", "spiral", "web", "wave"] as const;
type Formation = (typeof SEQUENCE)[number];
type Pt = { x: number; y: number };
type Size = { w: number; h: number; phone: boolean };
type SimNode = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  cr: number;
  padX: number;
  held: boolean;
  /** where the user dropped it, relative to its target (cleared at the next formation) */
  ox: number;
  oy: number;
  /** its floating target without that offset (kept fresh each frame) */
  gx: number;
  gy: number;
  /** wander: two sines per axis */
  wf: [number, number, number, number];
  wp: [number, number, number, number];
  /** outline: one sine per radial point */
  bf: number[];
  bp: number[];
  /** 0 = organic, 1 = smooth and grown (selected) */
  smooth: number;
};
type Sim = { nodes: SimNode[]; w: number; h: number; phone: boolean };
/** Vertical room a node needs: its grown shape plus the focus ring above, its label below. */
const topOf = (n: { r: number }) => n.r * GROW + 12;
const bottomOf = (n: { r: number }, h: number) => h - n.r * GROW - 26;

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** A closed smooth curve through points (Catmull-Rom as cubic Béziers). */
function smoothPath(xs: number[], ys: number[]): string {
  const n = xs.length;
  let d = `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
  for (let k = 0; k < n; k++) {
    const a = (k - 1 + n) % n;
    const b = (k + 1) % n;
    const c = (k + 2) % n;
    d += `C${(xs[k] + (xs[b] - xs[a]) / 6).toFixed(1)} ${(ys[k] + (ys[b] - ys[a]) / 6).toFixed(1)} ${(xs[b] - (xs[c] - xs[k]) / 6).toFixed(1)} ${(ys[b] - (ys[c] - ys[k]) / 6).toFixed(1)} ${xs[b].toFixed(1)} ${ys[b].toFixed(1)}`;
  }
  return `${d}Z`;
}

/** The node's outline at time t (amp 0 = a circle). Garland is a flower with alternating petals. */
function shapeOf(i: number, node: SimNode, t: number, amp: number): string {
  const flower = i === GAME_I;
  const n = flower ? FLOWER_POINTS : BLOB_POINTS;
  const xs: number[] = [];
  const ys: number[] = [];
  const grow = 1 + (GROW - 1) * node.smooth;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + (flower ? t * 0.00004 : 0);
    const petal = flower ? (k % 2 ? 0.7 + 0.15 * node.smooth : 1) : 1;
    const rr = node.r * grow * petal * (1 + amp * Math.sin(t * node.bf[k] + node.bp[k]));
    xs.push(Math.cos(a) * rr);
    ys.push(Math.sin(a) * rr);
  }
  return smoothPath(xs, ys);
}

/** Target positions for every formation at this size. */
function formations(w: number, h: number, nodes: SimNode[], phone: boolean): Record<Formation, Pt[]> {
  const cx = w / 2;
  const cy = h / 2;
  const padX = Math.max(...nodes.map((n) => n.padX));
  const padTop = Math.max(...nodes.map((n) => n.r)) * GROW + 10;
  const padBottom = padTop + 18;
  const clampX = (x: number, n: SimNode) => Math.min(w - n.padX, Math.max(n.padX, x));
  const clampY = (y: number, n: SimNode) => Math.min(bottomOf(n, h), Math.max(topOf(n), y));

  // the web: force layout of the linked pages
  const k = 0.95 * Math.sqrt((w * h) / N);
  const pos: Pt[] = PAGES.map((_, i) => {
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
        const min = nodes[i].cr + nodes[j].cr;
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
      pos[i] = { x: clampX(pos[i].x + (dx[i] / len) * step, nodes[i]), y: clampY(pos[i].y + (dy[i] / len) * step, nodes[i]) };
    }
    temp = Math.max(temp * 0.985, 1);
  }
  // Garland: the spot on the edge (away from the corners) farthest from every other page
  if (GAME_I >= 0) {
    const g = nodes[GAME_I];
    const x0 = g.padX + 4;
    const x1 = w - g.padX - 4;
    const y0 = g.r * GROW + 12;
    const y1 = h - g.r * GROW - 30;
    let best: Pt = { x: cx, y: y0 };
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
        for (let i = 0; i < N; i++) if (i !== GAME_I) m = Math.min(m, Math.hypot(c.x - pos[i].x, c.y - pos[i].y));
        if (m > bestD) {
          bestD = m;
          best = c;
        }
      }
    }
    pos[GAME_I] = best;
  }

  // a loose ring, in the web's angular order (so the morph doesn't cross over itself)
  const rx = w / 2 - padX;
  const ry = h / 2 - padBottom;
  const angleOrder = PAGES.map((_, i) => i).sort((a, b) => Math.atan2(pos[a].y - cy, pos[a].x - cx) - Math.atan2(pos[b].y - cy, pos[b].x - cx));
  const ring: Pt[] = new Array<Pt>(N);
  angleOrder.forEach((i, s) => {
    const a = (s / N) * Math.PI * 2 - Math.PI / 2;
    ring[i] = { x: clampX(cx + Math.cos(a) * rx, nodes[i]), y: clampY(cy + Math.sin(a) * ry, nodes[i]) };
  });

  // a spiral: the most linked pages at the centre
  const byDegree = PAGES.map((_, i) => i).sort((a, b) => DEGREE[b] - DEGREE[a]);
  const spiral: Pt[] = new Array<Pt>(N);
  byDegree.forEach((i, s) => {
    const q = Math.sqrt(s / (N - 1)); // even spacing along the arm
    const u = 0.1 + 0.9 * q;
    const a = q * Math.PI * 2 * 1.6 - Math.PI / 2;
    spiral[i] = { x: clampX(cx + Math.cos(a) * rx * u, nodes[i]), y: clampY(cy + Math.sin(a) * ry * u, nodes[i]) };
  });

  // a soft wave along the longer side, alternating sides so labels don't touch
  const along = PAGES.map((_, i) => i).sort((a, b) => (phone ? pos[a].y - pos[b].y : pos[a].x - pos[b].x));
  const wave: Pt[] = new Array<Pt>(N);
  along.forEach((i, s) => {
    const u = s / (N - 1);
    const swing = Math.sin(u * Math.PI * 2.5);
    const side = s % 2 ? 1 : -1;
    wave[i] = phone
      ? { x: clampX(cx + swing * rx * 0.45 + side * rx * 0.4, nodes[i]), y: clampY(padTop + u * (h - padTop - padBottom), nodes[i]) }
      : { x: clampX(padX + u * (w - 2 * padX), nodes[i]), y: clampY(cy + swing * ry * 0.55 + side * ry * 0.3, nodes[i]) };
  });

  return { web: pos, ring, spiral, wave };
}

export function PrivateLabWeb({ morph = true }: { morph?: boolean }) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const nodeEls = useRef<(SVGGElement | null)[]>([]);
  const shapeEls = useRef<(SVGPathElement | null)[]>([]);
  const edgeEls = useRef<(SVGLineElement | null)[]>([]);
  const sim = useRef<Sim | null>(null);
  const wake = useRef<() => void>(() => {});
  const drag = useRef<{ i: number; pointer: number; sx: number; sy: number; moved: boolean; type: string } | null>(null);
  const activeRef = useRef<number | null>(null);
  const morphRef = useRef(morph);
  const clearTimer = useRef(0);
  const [size, setSize] = useState<Size | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [ringed, setRinged] = useState<number | null>(null); // keyboard focus (focus-visible), shown apart from hover
  const [coarse, setCoarse] = useState(false);
  const [canHover, setCanHover] = useState(true);
  const hoverTimer = useRef(0);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    activeRef.current = active;
    wake.current();
  }, [active]);
  useEffect(() => {
    morphRef.current = morph;
    wake.current();
  }, [morph]);

  // measure the canvas (and again on resize, debounced)
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let timer = 0;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      if (!(w >= 100)) return; // not laid out yet (or hidden)
      const phone = w < 640;
      const vh = window.innerHeight || 700;
      const h = Math.round(phone ? Math.min(640, Math.max(420, vh * 0.7)) : Math.min(vh * 0.8, Math.max(480, w * 0.62)));
      // a phone's address bar changes the height while scrolling: ignore small height changes
      setSize((s) => (s && s.w === w && Math.abs(s.h - h) < 80 ? s : { w, h, phone }));
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 150);
    };
    const first = requestAnimationFrame(measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(later) : null;
    ro?.observe(el);
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(first);
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener("resize", later);
    };
  }, []);

  // the motion: rebuilt for each size, keeping the old positions scaled when resizing
  useLayoutEffect(() => {
    if (!size) return;
    const { w, h, phone } = size;
    const prev = sim.current;
    const motionQuery = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = !!motionQuery && motionQuery.matches;
    const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
    const nodes: SimNode[] = PAGES.map((_, i) => {
      const r = radiusOf(i, phone);
      const half = labelHalf(i, phone);
      const old = prev?.nodes[i];
      const pts = i === GAME_I ? FLOWER_POINTS : BLOB_POINTS;
      return {
        x: old && prev ? (old.x / prev.w) * w : w / 2,
        y: old && prev ? (old.y / prev.h) * h : h / 2,
        vx: 0,
        vy: 0,
        r,
        cr: r * GROW + 10 + (labelAlways(i, phone) ? half * 0.7 : 0),
        padX: Math.max(r * GROW, half) + 8, // hidden phone labels still show when highlighted
        held: false,
        ox: 0,
        oy: 0,
        gx: 0,
        gy: 0,
        wf: [rnd(0.00022, 0.00034), rnd(0.00011, 0.00019), rnd(0.0002, 0.00031), rnd(0.0001, 0.00017)],
        wp: [rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)],
        bf: Array.from({ length: pts }, () => rnd(0.0006, 0.0013)),
        bp: Array.from({ length: pts }, () => rnd(0, 6.28)),
        smooth: old ? old.smooth : 0,
      };
    });
    const s: Sim = { nodes, w, h, phone };
    sim.current = s;
    const F = formations(w, h, nodes, phone);
    if (!prev)
      for (let i = 0; i < N; i++) {
        nodes[i].x = nodes[i].gx = F.web[i].x;
        nodes[i].y = nodes[i].gy = F.web[i].y;
      }

    // formation state
    let base: Pt[] = F.web.map((p) => ({ ...p }));
    let from: Pt[] = base;
    let to: Pt[] = base;
    let toName: Formation = "web";
    let progress = 1;
    let held = 0;
    let step = 0;
    const begin = (name: Formation) => {
      from = base.map((p) => ({ ...p }));
      to = F[name];
      toName = name;
      progress = 0;
      held = 0;
      for (const n of nodes) n.ox = n.oy = 0;
    };

    const ampX = w * (phone ? 0.03 : 0.028);
    const ampY = h * 0.03;
    const clampNode = (n: SimNode) => {
      n.x = Math.min(w - n.padX, Math.max(n.padX, n.x));
      n.y = Math.min(bottomOf(n, h), Math.max(topOf(n), n.y));
    };
    const target = (i: number, t: number): Pt => {
      const n = nodes[i];
      const calm = reduced ? 0 : 1 - 0.85 * n.smooth; // the selected node holds still enough to read and click
      n.gx = base[i].x + calm * ampX * (Math.sin(t * n.wf[0] + n.wp[0]) * 0.65 + Math.sin(t * n.wf[1] + n.wp[1]) * 0.35);
      n.gy = base[i].y + calm * ampY * (Math.sin(t * n.wf[2] + n.wp[2]) * 0.65 + Math.sin(t * n.wf[3] + n.wp[3]) * 0.35);
      return { x: n.gx + n.ox, y: n.gy + n.oy };
    };

    let last = 0;
    let energy = 1;
    const tickAll = (t: number, dt: number) => {
      const paused = !!drag.current || activeRef.current !== null;
      // formations
      if (progress < 1) {
        if (!paused) progress = Math.min(1, progress + dt / MORPH_MS);
        const e = ease(progress);
        base = from.map((p, i) => ({ x: p.x + (to[i].x - p.x) * e, y: p.y + (to[i].y - p.y) * e }));
      } else if (!reduced && morphRef.current) {
        held = paused ? 0 : held + dt; // after a pause, float a full while before the next change
        if (held > HOLD_MS) {
          step = (step + 1) % SEQUENCE.length;
          begin(SEQUENCE[step]);
        }
      } else if (!morphRef.current && toName !== "web") {
        step = 0;
        begin("web");
      }
      // forces: pull to the floating target, loose links, spacing
      const k = dt / 16.7;
      const fx = new Array<number>(N).fill(0);
      const fy = new Array<number>(N).fill(0);
      for (let i = 0; i < N; i++) {
        const g = target(i, t);
        fx[i] += (g.x - nodes[i].x) * 0.012;
        fy[i] += (g.y - nodes[i].y) * 0.012;
      }
      for (const e of EDGES) {
        const a = nodes[e.i];
        const b = nodes[e.j];
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const d = Math.max(Math.sqrt(ex * ex + ey * ey), 1);
        const rest = Math.hypot(base[e.j].x + b.ox - base[e.i].x - a.ox, base[e.j].y + b.oy - base[e.i].y - a.oy);
        const f = (d - rest) * 0.003;
        fx[e.i] += (ex / d) * f;
        fy[e.i] += (ey / d) * f;
        fx[e.j] -= (ex / d) * f;
        fy[e.j] -= (ey / d) * f;
      }
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          let ex = nodes[j].x - nodes[i].x;
          let ey = nodes[j].y - nodes[i].y;
          if (ex * ex + ey * ey < 1) {
            ex = Math.cos(i * 7 + j) || 0.5;
            ey = Math.sin(i * 7 + j) || 0.5;
          }
          const d = Math.sqrt(ex * ex + ey * ey);
          const min = nodes[i].cr + nodes[j].cr;
          if (d >= min) continue;
          const f = (min - d) * 0.03;
          fx[i] -= (ex / d) * f;
          fy[i] -= (ey / d) * f;
          fx[j] += (ex / d) * f;
          fy[j] += (ey / d) * f;
        }
      }
      energy = 0;
      const damp = Math.pow(0.88, k);
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        const want = activeRef.current === i ? 1 : 0;
        n.smooth += (want - n.smooth) * Math.min(1, 0.12 * k);
        if (n.held) {
          n.vx = n.vy = 0;
          continue;
        }
        n.vx = (n.vx + fx[i] * k) * damp;
        n.vy = (n.vy + fy[i] * k) * damp;
        n.x += n.vx * k;
        n.y += n.vy * k;
        clampNode(n);
        energy += Math.abs(n.vx) + Math.abs(n.vy) + Math.abs(want - n.smooth);
      }
    };

    const draw = (t: number) => {
      const amp = reduced ? 0.1 : 0.13;
      const shapeT = reduced || !morphRef.current ? 0 : t;
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        nodeEls.current[i]?.setAttribute("transform", `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);
        shapeEls.current[i]?.setAttribute("d", shapeOf(i, n, shapeT, amp * (1 - n.smooth)));
      }
      EDGES.forEach((e, k) => {
        const line = edgeEls.current[k];
        if (!line) return;
        line.setAttribute("x1", nodes[e.i].x.toFixed(1));
        line.setAttribute("y1", nodes[e.i].y.toFixed(1));
        line.setAttribute("x2", nodes[e.j].x.toFixed(1));
        line.setAttribute("y2", nodes[e.j].y.toFixed(1));
      });
    };

    let raf = 0;
    let onScreen = true;
    const canRun = () => !document.hidden && onScreen;
    const frame = (t: number) => {
      raf = 0;
      const dt = last ? Math.min(50, Math.max(1, t - last)) : 16.7;
      last = t;
      tickAll(t, dt);
      draw(t);
      // reduced motion: run only while something is still settling (a drag, a release, a selection easing)
      if (canRun() && (!reduced || drag.current || energy > 0.05 || progress < 1)) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const start = () => {
      if (!raf && canRun()) raf = requestAnimationFrame(frame);
    };
    wake.current = () => {
      energy = 1;
      start();
    };
    draw(0);
    start();

    const onVisibility = () => {
      if (!document.hidden) return start();
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };
    document.addEventListener("visibilitychange", onVisibility);
    const onMotion = () => {
      reduced = !!motionQuery && motionQuery.matches;
      wake.current();
    };
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === "function") motionQuery.addEventListener("change", onMotion);
      else motionQuery.addListener(onMotion);
    }
    const io =
      typeof IntersectionObserver !== "undefined" && svg.current
        ? new IntersectionObserver((entries) => {
            onScreen = entries[entries.length - 1].isIntersecting;
            if (onScreen) start();
            else {
              cancelAnimationFrame(raf);
              raf = 0;
              last = 0;
            }
          })
        : null;
    if (io && svg.current) io.observe(svg.current);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      if (motionQuery) {
        if (typeof motionQuery.removeEventListener === "function") motionQuery.removeEventListener("change", onMotion);
        else motionQuery.removeListener(onMotion);
      }
      io?.disconnect();
      wake.current = () => {};
    };
  }, [size]);

  // how this device points: touch (coarse) lets vertical swipes on a node scroll the page; hover picks the hint text
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the device's pointer is only known in the browser
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    setCanHover(window.matchMedia("(hover: hover)").matches);
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(clearTimer.current);
      window.clearTimeout(hoverTimer.current);
    },
    [],
  );

  const open = (i: number) => router.push(PAGES[i].href);
  const openNew = (i: number) => window.open(PAGES[i].href, "_blank", "noopener");
  const select = (i: number) => {
    window.clearTimeout(clearTimer.current);
    window.clearTimeout(hoverTimer.current);
    setActive(i);
  };
  /** Phone: bring the docked preview into view after a tap, only if it's off-screen. */
  const showPanel = () =>
    requestAnimationFrame(() => {
      const el = panel.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < 0) el.scrollIntoView({ block: "nearest" });
    });
  const clearSoon = () => {
    window.clearTimeout(clearTimer.current);
    clearTimer.current = window.setTimeout(() => setActive(null), GRACE_MS);
  };
  const keep = () => window.clearTimeout(clearTimer.current);

  const toSvg = (e: ReactPointerEvent) => {
    const rect = svg.current!.getBoundingClientRect();
    const s = sim.current!;
    return { x: ((e.clientX - rect.left) * s.w) / Math.max(rect.width, 1), y: ((e.clientY - rect.top) * s.h) / Math.max(rect.height, 1) };
  };
  const onDown = (i: number) => (e: ReactPointerEvent<SVGGElement>) => {
    if (drag.current) {
      if (e.pointerType !== "mouse") return; // a second finger: keep following the first
      release(drag.current); // a mouse drag that never got its pointerup
    }
    if (e.pointerType === "mouse" && e.button === 1) {
      e.preventDefault();
      openNew(i);
      return;
    }
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { i, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, type: e.pointerType };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* fine without capture */
    }
  };
  const onMove = (e: ReactPointerEvent<SVGGElement>) => {
    const d = drag.current;
    const s = sim.current;
    if (!d || !s || d.pointer !== e.pointerId) return;
    if (!d.moved && Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 6) return;
    d.moved = true;
    const p = toSvg(e);
    const node = s.nodes[d.i];
    node.held = true;
    node.x = Math.min(s.w - node.padX, Math.max(node.padX, p.x));
    node.y = Math.min(bottomOf(node, s.h), Math.max(topOf(node), p.y));
    wake.current();
  };
  const release = (d: NonNullable<typeof drag.current>) => {
    const s = sim.current;
    drag.current = null;
    if (!s) return;
    const node = s.nodes[d.i];
    node.held = false;
    if (d.moved) {
      // stay roughly where it was dropped (until the next formation): remember the offset from its floating target
      node.ox = node.x - node.gx;
      node.oy = node.y - node.gy;
    }
    wake.current();
  };
  const onUp = (e: ReactPointerEvent<SVGGElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    release(d);
    if (d.moved) {
      if (d.type === "mouse") select(d.i);
      return;
    }
    // mouse: a click opens (Ctrl/Cmd-click in a new tab); touch and pen: the first tap selects, the second opens
    if (d.type === "mouse") return e.ctrlKey || e.metaKey ? openNew(d.i) : open(d.i);
    if (active === d.i) return open(d.i);
    select(d.i);
    showPanel();
  };
  const onCancel = () => {
    if (drag.current) release(drag.current);
  };
  const onKey = (i: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      open(i);
    }
  };

  const phone = size?.phone ?? false;
  const hot = active !== null ? NEIGHBOURS[active] : null;
  const card = active !== null ? PAGES[active] : null;
  const linkedWith =
    active !== null
      ? EDGES.filter((e) => e.i === active || e.j === active).map((e) => {
          const other = PAGES[e.i === active ? e.j : e.i].short;
          return e.kind === "thematic" && e.label ? `${other} (${e.label})` : other;
        })
      : [];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {!canHover ? "Tap a page to see what it links to, tap it again to open it. Drag to move one." : "Hover a page to see what it links to, click to open it. Drag to move one."}{" "}
        Solid lines are links between pages, dashed lines are related themes, and bigger shapes have more links.
      </p>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div ref={wrap} className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-line bg-panel lg:flex-1">
          {size ? (
            <svg
              ref={svg}
              width={size.w}
              height={size.h}
              viewBox={`0 0 ${size.w} ${size.h}`}
              role="group"
              aria-label="The lab's pages as a web: each page is a link, joined to the pages it relates to"
              className="block select-none"
            >
              <rect
                width={size.w}
                height={size.h}
                fill="transparent"
                onClick={() => {
                  window.clearTimeout(clearTimer.current);
                  setActive(null);
                }}
              />
              <g aria-hidden="true">
                {EDGES.map((e, k) => {
                  const lit = active !== null && (e.i === active || e.j === active);
                  return (
                    <line
                      key={`${e.a}-${e.b}`}
                      ref={(el) => {
                        edgeEls.current[k] = el;
                      }}
                      className={lit ? "stroke-accent" : active !== null ? "stroke-line" : "stroke-faint"}
                      strokeWidth={lit ? 2.25 : 1.25}
                      strokeDasharray={e.kind === "thematic" ? "5 5" : undefined}
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>
              {PAGES.map((p, i) => {
                const on = active === i;
                const near = !!hot && hot.has(i);
                const dim = active !== null && !on && !near;
                const r = radiusOf(i, phone);
                const game = i === GAME_I;
                const shape = on
                  ? "fill-accent stroke-accent"
                  : near
                    ? "fill-accent-soft stroke-accent"
                    : dim
                      ? "fill-raised stroke-line"
                      : game
                        ? "fill-panel stroke-accent"
                        : "fill-accent-soft stroke-accent";
                return (
                  <g
                    key={p.id}
                    ref={(el) => {
                      nodeEls.current[i] = el;
                    }}
                    role="link"
                    tabIndex={0}
                    aria-label={`${p.title}${game ? " (a game)" : ""}, ${DEGREE[i]} ${DEGREE[i] === 1 ? "link" : "links"}`}
                    className="cursor-pointer outline-none"
                    style={{ touchAction: coarse ? "pan-y" : "none" }}
                    onPointerDown={onDown(i)}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onCancel}
                    onLostPointerCapture={onCancel}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse" || drag.current) return;
                      window.clearTimeout(hoverTimer.current);
                      // passing over other pages on the way to the preview shouldn't switch it at once
                      if (active !== null && active !== i) hoverTimer.current = window.setTimeout(() => select(i), HOVER_DELAY_MS);
                      else select(i);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== "mouse" || drag.current) return;
                      window.clearTimeout(hoverTimer.current);
                      clearSoon();
                    }}
                    onFocus={(e) => {
                      select(i);
                      let visible = true;
                      try {
                        visible = e.currentTarget.matches(":focus-visible");
                      } catch {
                        /* older browser: always show the ring */
                      }
                      setRinged(visible ? i : null);
                    }}
                    onBlur={() => {
                      setRinged(null);
                      clearSoon();
                    }}
                    onKeyDown={onKey(i)}
                  >
                    <circle r={Math.max(22, r * GROW + 6)} fill="transparent" />
                    {on && <circle r={r * GROW + 5} fill="none" className="stroke-accent" strokeWidth={1.5} />}
                    {ringed === i && <circle r={r * GROW + 10} fill="none" className="stroke-ink" strokeWidth={2} strokeDasharray="4 3" />}
                    <path
                      ref={(el) => {
                        shapeEls.current[i] = el;
                      }}
                      className={shape}
                      strokeWidth={on || near ? 2.5 : game ? 1.75 : 1.5}
                      strokeDasharray={game && !on ? "3 3" : undefined}
                      strokeLinejoin="round"
                    />
                    {(labelAlways(i, phone) || on || near) && (
                      <text
                        y={r * GROW + (phone ? 13 : 15)}
                        textAnchor="middle"
                        fontSize={phone ? 11 : 12.5}
                        className={`stroke-panel ${dim ? "fill-faint" : "fill-ink"} ${on ? "font-semibold" : ""}`}
                        strokeWidth={3}
                        paintOrder="stroke"
                        strokeLinejoin="round"
                      >
                        {p.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="h-[480px]" />
          )}
        </div>
        <aside
          ref={panel}
          className="min-h-[148px] rounded-2xl border border-line bg-raised p-4 lg:w-[260px] lg:shrink-0"
          aria-live="polite"
          onPointerEnter={keep}
          onPointerLeave={(e) => e.pointerType === "mouse" && clearSoon()}
          onFocus={keep}
          onBlur={clearSoon}
        >
          {card ? (
            <>
              <p className="font-serif text-lg font-semibold text-ink">{card.title}</p>
              <p className="mt-1 line-clamp-3 text-sm text-muted lg:line-clamp-none">{card.note}</p>
              {linkedWith.length > 0 && <p className="mt-2 text-xs text-faint">Linked with: {linkedWith.join(", ")}</p>}
              <Link
                href={card.href}
                className="mt-3 inline-flex min-h-[44px] items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink hover:underline"
              >
                Open {card.short} →
              </Link>
            </>
          ) : (
            <p className="text-sm text-muted">{canHover ? "Hover or tab to a page to see it here." : "Tap a page to see it here."}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
