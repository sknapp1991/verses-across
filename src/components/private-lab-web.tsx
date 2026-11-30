"use client";
/**
 * The private lab index's picture views (my brother, hub f2aa834b): Web plus eight more (Constellation, Orbit,
 * Timeline river, Map, Tree of life, Theme clouds, Bookshelf, Bloom). This is the one shared engine; each view only
 * supplies target layouts (src/lib/private-lab-layouts.ts), an optional background (private-lab-decor.tsx) and,
 * optionally, its own formations for the Morph cycle. Links come from src/lib/private-lab-web.ts (built by
 * scripts/build-lab-web.mts), solid for real links and dashed for themes.
 *
 * How it moves (all built in, no library):
 * - formations (Morph on): every 10 s the targets ease over ~3.5 s to the view's next formation, then float there.
 *   Paused while dragging or while a page is selected (a change the user asked for, like a new sun, still finishes).
 *   Switching views eases the shapes from where they are to the new view.
 * - turning: a view may slowly turn (Orbit's rings, Bloom's slow rotation) or sway (the tree); it stands still with
 *   Morph off, while a page is selected, and in reduced motion.
 * - floating: each node wanders around its target on a sum of slow sines with random phases (a few % of the canvas),
 *   pulled by soft springs with water-like damping; links between neighbours tug loosely, and nodes keep their spacing.
 * - shapes: each node is a blob (8 radial points joined by smooth cubic curves) whose radii breathe on their own slow
 *   sines (frozen when Morph is off); a selected node smooths toward a circle and grows a little. Garland (the game) is
 *   a flower in every view. On the Bookshelf the shapes become upright book spines with their titles up the spine.
 * Positions, outlines and the background's moving parts are written straight to the SVG from one requestAnimationFrame
 * loop (no React render per frame); it pauses when the tab is hidden or the view is off-screen. Reduced motion: static
 * shapes and layouts, no drift, morph, turning or twinkle.
 *
 * The preview sits in a side column on wide screens and under the canvas otherwise, never over the shapes.
 * Phone: tall canvas, 44 px hit areas, tap highlights and a second tap opens, minor labels only when highlighted.
 * Desktop: hover highlights (with a grace period to reach the preview), a click opens. Keyboard: Tab through the nodes
 * (focus highlights, with a visible ring), Enter opens. Orbit: picking another page makes it the sun first.
 * Safari 15.6 safe (no newer APIs), theme tokens only.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  GROW,
  LAYOUTS,
  VIEW_STYLE,
  bottomOf,
  labelAlways,
  nodeSizes,
  radiusOf,
  rotated,
  topOf,
  type Formation,
  type Pt,
} from "@/lib/private-lab-layouts";
import { DEGREE, EDGES, GAME_I, MOST_LINKED, N, NEIGHBOURS, PAGES, VIEWS, placedLine, type CanvasView } from "@/lib/private-lab-views";
import { LabDecor, type DecorTick } from "./private-lab-decor";

const BLOB_POINTS = 8;
const FLOWER_POINTS = 10;
const HOLD_MS = 6500; // float time after a change; with MORPH_MS a new formation starts every 10 s (my brother, hub f2aa834b)
const MORPH_MS = 3500;
const GRACE_MS = 800;
const HOVER_DELAY_MS = 150;
type Size = { w: number; h: number; phone: boolean; tall: boolean };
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
  /** 0 = blob, 1 = book spine (half width sw, half height sh) */
  spine: number;
  sw: number;
  sh: number;
};
type Sim = { nodes: SimNode[]; w: number; h: number; view: CanvasView; base: Pt[]; turn: number };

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

/** A circle as a path (the rings start round; the frame loop turns them square round a book spine). */
const ringD = (r: number) => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`;

/** A book spine: a rectangle with softly rounded corners. */
function spinePath(sw: number, sh: number): string {
  const r = Math.min(4, sw * 0.4);
  const f = (n: number) => n.toFixed(1);
  return `M${f(-sw + r)} ${f(-sh)}H${f(sw - r)}Q${f(sw)} ${f(-sh)} ${f(sw)} ${f(-sh + r)}V${f(sh - r)}Q${f(sw)} ${f(sh)} ${f(sw - r)} ${f(sh)}H${f(-sw + r)}Q${f(-sw)} ${f(sh)} ${f(-sw)} ${f(sh - r)}V${f(-sh + r)}Q${f(-sw)} ${f(-sh)} ${f(-sw + r)} ${f(-sh)}Z`;
}

/** The node's outline at time t (amp 0 = a circle). Garland is a flower with alternating petals; on the shelf a spine. */
function shapeOf(i: number, node: SimNode, t: number, amp: number): string {
  const grow = 1 + (GROW - 1) * node.smooth;
  const sp = node.spine;
  if (sp > 0.985) return spinePath(node.sw * (1 + (grow - 1) * 0.5), node.sh * (1 + (grow - 1) * 0.3));
  const flower = i === GAME_I;
  const n = flower ? FLOWER_POINTS : BLOB_POINTS;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + (flower ? t * 0.00004 : 0);
    const petal = flower ? (k % 2 ? 0.7 + 0.15 * node.smooth : 1) : 1;
    const rr = node.r * grow * petal * (1 + amp * Math.sin(t * node.bf[k] + node.bp[k]));
    let x = Math.cos(a) * rr;
    let y = Math.sin(a) * rr;
    if (sp > 0) {
      // the matching point on the spine's outline (the unit square's, stretched)
      const c = Math.cos((k / n) * Math.PI * 2);
      const s = Math.sin((k / n) * Math.PI * 2);
      const m = Math.max(Math.abs(c), Math.abs(s));
      x += ((c / m) * node.sw - x) * sp;
      y += ((s / m) * node.sh - y) * sp;
    }
    xs.push(x);
    ys.push(y);
  }
  return smoothPath(xs, ys);
}

export function PrivateLabWeb({ view = "web", morph = true }: { view?: CanvasView; morph?: boolean }) {
  const router = useRouter();
  const style = VIEW_STYLE[view];
  const info = VIEWS.find((v) => v.id === view);
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const nodeEls = useRef<(SVGGElement | null)[]>([]);
  const shapeEls = useRef<(SVGPathElement | null)[]>([]);
  const labelEls = useRef<(SVGTextElement | null)[]>([]);
  const selRing = useRef<SVGPathElement>(null);
  const focusRing = useRef<SVGPathElement>(null);
  const ringedRef = useRef<number | null>(null);
  const edgeEls = useRef<(SVGLineElement | null)[]>([]);
  const decorTick = useRef<DecorTick | null>(null);
  const sim = useRef<Sim | null>(null);
  const wake = useRef<() => void>(() => {});
  const toggleBud = useRef<() => void>(() => {});
  const drag = useRef<{ i: number; pointer: number; sx: number; sy: number; moved: boolean; type: string } | null>(null);
  const activeRef = useRef<number | null>(null);
  const morphRef = useRef(morph);
  const clearTimer = useRef(0);
  const [size, setSize] = useState<Size | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [ringed, setRinged] = useState<number | null>(null); // keyboard focus (focus-visible), shown apart from hover
  const [coarse, setCoarse] = useState(false);
  const [canHover, setCanHover] = useState(true);
  const [focus, setFocus] = useState(MOST_LINKED); // the Orbit view's sun
  const hoverTimer = useRef(0);
  const panel = useRef<HTMLElement>(null);
  const orbit = view === "orbit";
  const focusKey = orbit ? focus : -1;
  const tall = style.tall;

  useEffect(() => {
    activeRef.current = active;
    wake.current();
  }, [active]);
  useEffect(() => {
    ringedRef.current = ringed;
    wake.current();
  }, [ringed]);
  // a new view starts with nothing selected
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the view prop changed: drop the old selection
    setActive(null);
  }, [view]);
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
      const h = Math.round(
        phone ? (tall ? Math.min(680, Math.max(500, vh * 0.78)) : Math.min(640, Math.max(420, vh * 0.7))) : Math.min(vh * 0.8, Math.max(480, w * 0.62)),
      );
      // a phone's address bar changes the height while scrolling: ignore small height changes
      setSize((s) => (s && s.w === w && s.tall === tall && Math.abs(s.h - h) < 80 ? s : { w, h, phone, tall }));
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
  }, [tall]);

  // the view's layout for this size (and, on Orbit, this sun)
  const layout = useMemo(() => {
    if (!size) return null;
    const sizes = nodeSizes(size.phone, style.allLabels);
    return { ...size, sizes, L: LAYOUTS[view]({ w: size.w, h: size.h, phone: size.phone, sizes, focus: focusKey < 0 ? MOST_LINKED : focusKey }) };
  }, [size, view, focusKey, style.allLabels]);

  // the motion: rebuilt for each layout, easing from where the shapes are now
  useLayoutEffect(() => {
    if (!layout) return;
    const { w, h, sizes, L } = layout;
    const prev = sim.current;
    const motionQuery = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = !!motionQuery && motionQuery.matches;
    const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
    const sx = prev ? w / prev.w : 1;
    const sy = prev ? h / prev.h : 1;
    const nodes: SimNode[] = PAGES.map((_, i) => {
      const { r, cr, padX } = sizes[i];
      const old = prev?.nodes[i];
      const pts = i === GAME_I ? FLOWER_POINTS : BLOB_POINTS;
      return {
        x: old ? old.x * sx : w / 2,
        y: old ? old.y * sy : h / 2,
        vx: 0,
        vy: 0,
        r,
        cr,
        padX,
        held: false,
        ox: 0,
        oy: 0,
        gx: 0,
        gy: 0,
        wf: old ? old.wf : [rnd(0.00022, 0.00034), rnd(0.00011, 0.00019), rnd(0.0002, 0.00031), rnd(0.0001, 0.00017)],
        wp: old ? old.wp : [rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)],
        bf: old ? old.bf : Array.from({ length: pts }, () => rnd(0.0006, 0.0013)),
        bp: old ? old.bp : Array.from({ length: pts }, () => rnd(0, 6.28)),
        smooth: old ? old.smooth : 0,
        spine: old ? old.spine : 0,
        sw: old ? old.sw : r,
        sh: old ? old.sh : r,
      };
    });
    const F = L.formations;
    const SEQ = L.sequence;
    const home = F[SEQ[0]];
    const sameView = !!prev && prev.view === view;
    for (const el of labelEls.current) el?.removeAttribute("data-mode"); // re-place every title on the first draw
    const s: Sim = { nodes, w, h, view, base: [], turn: sameView ? prev.turn : 0 };
    sim.current = s;

    // formation state
    let to: Formation = home;
    let toName = SEQ[0];
    let from: Pt[] = prev ? prev.base.map((p) => ({ x: p.x * sx, y: p.y * sy })) : home.pts.map((p) => ({ ...p }));
    let progress = prev && !reduced ? 0 : 1; // reduced motion: no fly-over, the new layout just appears
    let forced = true; // the first ease into a view or a new sun runs even while a page is selected
    let held = 0;
    let step = 0;
    let wasMorph = morphRef.current;
    let clock = 0;
    const cur: Pt[] = from.map((p) => ({ ...p }));
    s.base = cur;
    const angles = new Array<number>(N).fill(0);
    let sway = 0;
    const setSpines = (f: Formation) => {
      if (!f.spine) return;
      for (let i = 0; i < N; i++) {
        nodes[i].sw = f.spine[i].w;
        nodes[i].sh = f.spine[i].h;
      }
    };
    setSpines(to);
    if (!prev)
      for (let i = 0; i < N; i++) {
        nodes[i].x = nodes[i].gx = cur[i].x;
        nodes[i].y = nodes[i].gy = cur[i].y;
        if (to.spine) nodes[i].spine = 1;
      }
    const begin = (name: string, user = false) => {
      from = cur.map((p) => ({ ...p }));
      to = F[name];
      toName = name;
      progress = reduced ? 1 : 0;
      held = 0;
      forced = user;
      setSpines(to);
      for (const n of nodes) n.ox = n.oy = 0;
    };
    toggleBud.current = () => {
      const next = toName === "bud" ? "bloom" : "bud";
      if (!F[next]) return;
      step = Math.max(0, SEQ.indexOf(next));
      begin(next, true);
      wake.current();
    };

    const ampX = w * (layout.phone ? 0.03 : 0.028);
    const ampY = h * 0.03;
    const clampNode = (n: SimNode) => {
      if (n.spine > 0.5) {
        // a book: keep the whole spine inside
        n.x = Math.min(w - n.sw - 4, Math.max(n.sw + 4, n.x));
        n.y = Math.min(h - n.sh - 4, Math.max(n.sh + 4, n.y));
        return;
      }
      n.x = Math.min(w - n.padX, Math.max(n.padX, n.x));
      n.y = Math.min(bottomOf(n, h), Math.max(topOf(n), n.y));
    };
    const target = (i: number, t: number, drift: number): Pt => {
      const n = nodes[i];
      const calm = reduced ? 0 : drift * (1 - 0.85 * n.smooth); // the selected node holds still enough to read and click
      n.gx = cur[i].x + calm * ampX * (Math.sin(t * n.wf[0] + n.wp[0]) * 0.65 + Math.sin(t * n.wf[1] + n.wp[1]) * 0.35);
      n.gy = cur[i].y + calm * ampY * (Math.sin(t * n.wf[2] + n.wp[2]) * 0.65 + Math.sin(t * n.wf[3] + n.wp[3]) * 0.35);
      return { x: n.gx + n.ox, y: n.gy + n.oy };
    };

    let last = 0;
    let energy = 1;
    let live = false; // moving and not held still by a selection or a drag (the background's twinkle and ripple)
    const tickAll = (t: number, dt: number) => {
      const paused = !!drag.current || activeRef.current !== null;
      const moving = !reduced && morphRef.current;
      live = moving && !paused;
      if (moving && !paused) {
        clock += dt;
        if (to.spin) s.turn += dt;
      }
      // formations
      if (morphRef.current) wasMorph = true;
      else if (wasMorph) {
        wasMorph = false;
        if (toName !== SEQ[0]) {
          step = 0;
          begin(SEQ[0]);
        }
      }
      if (progress < 1) {
        if (!paused || forced) progress = Math.min(1, progress + dt / MORPH_MS);
      } else if (moving && SEQ.length > 1) {
        held = paused ? 0 : held + dt; // after a pause, float a full while before the next change
        if (held > HOLD_MS) {
          step = (step + 1) % SEQ.length;
          begin(SEQ[step]);
        }
      }
      const e = ease(progress);
      const rot = L.rotate;
      const sw = L.sway;
      sway = sw && !reduced ? sw.amp * Math.sin(clock * 0.0007) : 0;
      for (let i = 0; i < N; i++) {
        angles[i] = rot ? s.turn * rot.rates[i] : 0;
        let p = to.pts[i];
        if (rot && angles[i]) p = rotated(p, rot, angles[i]);
        if (sw && sway) p = rotated(p, { cx: sw.cx, cy: sw.cy, sx: 1, sy: 1 }, sway);
        cur[i].x = from[i].x + (p.x - from[i].x) * e;
        cur[i].y = from[i].y + (p.y - from[i].y) * e;
      }
      // forces: pull to the floating target, loose links, spacing
      const k = dt / 16.7;
      const drift = to.drift ?? 1;
      const spacing = to.spacing ?? 1;
      const fx = new Array<number>(N).fill(0);
      const fy = new Array<number>(N).fill(0);
      for (let i = 0; i < N; i++) {
        const g = target(i, t, drift);
        fx[i] += (g.x - nodes[i].x) * 0.012;
        fy[i] += (g.y - nodes[i].y) * 0.012;
      }
      for (const ed of EDGES) {
        const a = nodes[ed.i];
        const b = nodes[ed.j];
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const d = Math.max(Math.sqrt(ex * ex + ey * ey), 1);
        const rest = Math.hypot(cur[ed.j].x + b.ox - cur[ed.i].x - a.ox, cur[ed.j].y + b.oy - cur[ed.i].y - a.oy);
        const f = (d - rest) * 0.003;
        fx[ed.i] += (ex / d) * f;
        fy[ed.i] += (ey / d) * f;
        fx[ed.j] -= (ex / d) * f;
        fy[ed.j] -= (ey / d) * f;
      }
      if (spacing > 0)
        for (let i = 0; i < N; i++) {
          for (let j = i + 1; j < N; j++) {
            let ex = nodes[j].x - nodes[i].x;
            let ey = nodes[j].y - nodes[i].y;
            if (ex * ex + ey * ey < 1) {
              ex = Math.cos(i * 7 + j) || 0.5;
              ey = Math.sin(i * 7 + j) || 0.5;
            }
            const d = Math.sqrt(ex * ex + ey * ey);
            const min = (nodes[i].cr + nodes[j].cr) * spacing;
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
      const wantSpine = to.spine ? 1 : 0;
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        const want = activeRef.current === i ? 1 : 0;
        n.smooth += (want - n.smooth) * Math.min(1, 0.12 * k);
        // spines grow in as the books arrive, and go as soon as they leave
        const spineGoal = wantSpine && progress > 0.6 ? 1 : wantSpine ? n.spine : 0;
        n.spine += (spineGoal - n.spine) * Math.min(1, 0.07 * k);
        if (Math.abs(spineGoal - n.spine) < 0.002) n.spine = spineGoal;
        energy += Math.abs(want - n.smooth) + Math.abs(spineGoal - n.spine);
        if (n.held) {
          n.vx = n.vy = 0;
          continue;
        }
        n.vx = (n.vx + fx[i] * k) * damp;
        n.vy = (n.vy + fy[i] * k) * damp;
        n.x += n.vx * k;
        n.y += n.vy * k;
        clampNode(n);
        energy += Math.abs(n.vx) + Math.abs(n.vy);
      }
    };

    const labelY = (i: number) => sizes[i].r * GROW + (layout.phone ? 13 : 15);
    const lastD: string[] = new Array<string>(N).fill("");
    const lastRing = ["", ""];
    /** The selection ring (k 0) and the keyboard ring (k 1): a circle, or a rectangle round a book spine. */
    const ringPath = (i: number, gap: number) => {
      const n = nodes[i];
      if (n.spine > 0.6) {
        const a = n.sw + gap;
        const b = n.sh + gap;
        return `M${(-a).toFixed(1)} ${(-b).toFixed(1)}H${a.toFixed(1)}V${b.toFixed(1)}H${(-a).toFixed(1)}Z`;
      }
      const r = n.r * GROW + gap;
      return `M${(-r).toFixed(1)} 0A${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${r.toFixed(1)} 0A${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-r).toFixed(1)} 0Z`;
    };
    const draw = (t: number) => {
      const amp = reduced ? 0.1 : 0.13;
      const shapeT = reduced || !morphRef.current ? 0 : t;
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        nodeEls.current[i]?.setAttribute("transform", `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);
        const d = shapeOf(i, n, shapeT, amp * (1 - n.smooth));
        if (d !== lastD[i] || !shapeEls.current[i]?.getAttribute("d")) {
          shapeEls.current[i]?.setAttribute("d", d);
          lastD[i] = d;
        }
        // the title runs up the spine on the shelf, under the shape elsewhere
        const label = labelEls.current[i];
        if (label) {
          const mode = n.spine > 0.6 ? "up" : "under";
          if (label.getAttribute("data-mode") !== mode) {
            label.setAttribute("data-mode", mode);
            if (mode === "up") {
              label.setAttribute("transform", "rotate(-90)");
              label.setAttribute("y", "4");
            } else {
              label.removeAttribute("transform");
              label.setAttribute("y", labelY(i).toFixed(1));
            }
          }
        }
      }
      [activeRef.current, ringedRef.current].forEach((i, k) => {
        const el = (k ? focusRing : selRing).current;
        if (i === null || !el) return;
        const d = ringPath(i, k ? 10 : 5);
        if (d !== lastRing[k] || el.getAttribute("d") !== d) {
          el.setAttribute("d", d);
          lastRing[k] = d;
        }
      });
      const onlyLit = VIEW_STYLE[view].edges === "active";
      const act = activeRef.current;
      EDGES.forEach((ed, k) => {
        const line = edgeEls.current[k];
        if (!line) return;
        if (onlyLit && ed.i !== act && ed.j !== act) return; // hidden
        line.setAttribute("x1", nodes[ed.i].x.toFixed(1));
        line.setAttribute("y1", nodes[ed.i].y.toFixed(1));
        line.setAttribute("x2", nodes[ed.j].x.toFixed(1));
        line.setAttribute("y2", nodes[ed.j].y.toFixed(1));
      });
      decorTick.current?.({ clock, live, sway, angles, nodes });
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
      toggleBud.current = () => {};
    };
  }, [layout, view]);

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
  /** Orbit: make this page the sun (the others re-form around it). */
  const recentre = (i: number) => {
    setFocus(i);
    select(i);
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
    // Orbit: a page that isn't the sun becomes the sun first
    if (orbit && d.i !== focus && !(d.type === "mouse" && (e.ctrlKey || e.metaKey))) {
      recentre(d.i);
      if (d.type !== "mouse") showPanel();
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
      if (orbit && i !== focus) recentre(i);
      else open(i);
    }
  };

  const phone = size?.phone ?? false;
  const hot = active !== null ? NEIGHBOURS[active] : null;
  const card = active !== null ? PAGES[active] : null;
  const placed = active !== null ? placedLine(view, active) : null;
  const linkedWith =
    active !== null
      ? EDGES.filter((e) => e.i === active || e.j === active).map((e) => {
          const other = PAGES[e.i === active ? e.j : e.i].short;
          return e.kind === "thematic" && e.label ? `${other} (${e.label})` : other;
        })
      : [];
  const extra = layout?.L.extra;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {info?.hint}{" "}
        {orbit
          ? !canHover
            ? "Tap a page to make it the sun, tap the sun to see it, and again to open it."
            : "Click a page to make it the sun, click the sun to open it."
          : !canHover
            ? "Tap a page to see what it links to, tap it again to open it."
            : "Hover a page to see what it links to, click to open it."}{" "}
        Drag to move one.{view === "web" ? " Solid lines are links between pages, dashed lines are related themes, and bigger shapes have more links." : ""}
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
              aria-label={`The lab's pages, ${info?.name ?? "Web"} view: each page is a link`}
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
              <LabDecor key={view} extra={extra} w={size.w} h={size.h} tickRef={decorTick} onHeart={() => toggleBud.current()} />
              <g aria-hidden="true" pointerEvents="none">
                {EDGES.map((e, k) => {
                  const lit = active !== null && (e.i === active || e.j === active);
                  const cls = lit
                    ? "stroke-accent"
                    : style.edges === "active"
                      ? "hidden"
                      : active !== null || style.edges === "dim"
                        ? "stroke-line"
                        : "stroke-faint";
                  return (
                    <line
                      key={`${e.a}-${e.b}`}
                      ref={(el) => {
                        edgeEls.current[k] = el;
                      }}
                      className={cls}
                      strokeWidth={lit ? 2.25 : style.edges === "dim" ? 1 : 1.25}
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
                const sun = orbit && i === focus;
                const shape = on
                  ? "fill-accent stroke-accent"
                  : near
                    ? "fill-accent-soft stroke-accent"
                    : dim
                      ? "fill-raised stroke-line"
                      : game
                        ? "fill-panel stroke-accent"
                        : style.star || sun
                          ? "fill-accent stroke-accent"
                          : "fill-accent-soft stroke-accent";
                return (
                  <g
                    key={p.id}
                    ref={(el) => {
                      nodeEls.current[i] = el;
                    }}
                    role="link"
                    tabIndex={0}
                    aria-label={`${p.title}${game ? " (a game)" : ""}, ${DEGREE[i]} ${DEGREE[i] === 1 ? "link" : "links"}${sun ? ", the sun" : ""}`}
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
                    {style.star && !game && <circle r={r * 1.75} className="fill-raised dark:fill-accent-soft" pointerEvents="none" />}
                    {on && <path ref={selRing} d={ringD(r * GROW + 5)} fill="none" className="stroke-accent" strokeWidth={1.5} />}
                    {ringed === i && <path ref={focusRing} d={ringD(r * GROW + 10)} fill="none" className="stroke-ink" strokeWidth={2} strokeDasharray="4 3" />}
                    <path
                      ref={(el) => {
                        shapeEls.current[i] = el;
                      }}
                      className={shape}
                      strokeWidth={on || near ? 2.5 : game ? 1.75 : 1.5}
                      strokeDasharray={game && !on ? "3 3" : undefined}
                      strokeLinejoin="round"
                    />
                    {(labelAlways(i, phone, style.allLabels) || on || near) && (
                      <text
                        ref={(el) => {
                          labelEls.current[i] = el;
                        }}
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
          {card && active !== null ? (
            <>
              <p className="font-serif text-lg font-semibold text-ink">{card.title}</p>
              {placed && <p className="mt-0.5 text-xs font-semibold text-accent">{placed}</p>}
              <p className="mt-1 line-clamp-3 text-sm text-muted lg:line-clamp-none">{card.note}</p>
              {linkedWith.length > 0 && <p className="mt-2 text-xs text-faint">Linked with: {linkedWith.join(", ")}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={card.href}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink hover:underline"
                >
                  Open {card.short} →
                </Link>
                {orbit && active !== focus && (
                  <button
                    type="button"
                    onClick={() => recentre(active)}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-panel px-4 text-sm font-semibold text-ink hover:bg-paper"
                  >
                    Make it the sun
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">{canHover ? "Hover or tab to a page to see it here." : "Tap a page to see it here."}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
