/**
 * The garland drawn as inline SVG (src/lib/garland.ts): a wreath or an arch on a strand (thread, wood, linen, wool,
 * silk, copper, bronze, tin, silver, gold; plain, braided or filigree), with places for pieces (leaves, flowers,
 * pinned verses, rare ornaments, season ornaments), special places where finds hang, and the milestones: a
 * centerpiece (20), flanking plants (30), illuminated with a second ring and a stand or frame (40), candles (45),
 * stained-glass lanterns (50), a crown or halo (55) and the Masterwork border with the reader's name (60).
 *
 * Every shape is a path; metals use gradients like the badge medals (issued-badge.tsx), so it looks the same in every
 * browser. The colours are the artwork's own, so it reads in light and dark themes; `mono` draws it in greys (a
 * garland not yet unlocked). `animate` turns on the moving light and the candle flicker (callers pass false when the
 * reader prefers reduced motion, and for the saved image).
 */
import { useId, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { FindDefs, FindOrnament } from "./find-art";
import { BackdropScene } from "./garland-backdrop";
import { backdropOf, colourHex, INNER_FIRST, innerSlotsAt, MILESTONE, outerSlotsAt, pieceOf, progression, type Design, type GarlandItem } from "@/lib/garland";
import { findOf } from "@/lib/finds";

const r1 = (n: number) => Math.round(n * 10) / 10;
const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Where the vine runs. `shape` names its form (FORMS); positions along it are given in degrees, SVG style (90 = down):
 * round shapes run 0-360 with the ribbon at 90 (the bottom), open ones (the arches) 180-360. On the circle a degree is
 * the angle itself; on the other forms it's a share of the line's length, so places sit evenly along any shape.
 */
type Geo = { shape: string; cx: number; cy: number; r: number; from: number; to: number; closed: boolean };
type Pt = { x: number; y: number };
/** Each form at unit size (about -1 to 1), traced over its degrees. */
const FORMS: Record<string, (deg: number) => Pt> = {
  circle: (d) => ({ x: Math.cos(rad(d)), y: Math.sin(rad(d)) }),
  // the classic heart curve, point at the bottom (90), the dip at the top (270)
  heart: (d) => {
    const t = rad(d - 270);
    const s = Math.sin(t);
    return { x: (16 * s * s * s) / 16, y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 - 0.16 };
  },
  // two arcs meeting in points at the top and the bottom
  almond: (d) => {
    const k = 0.3;
    const a = Math.acos(k);
    const right = d <= 90 || d > 270;
    const off = right ? (d > 270 ? d - 360 : d) : d - 180;
    const psi = (off / 90) * a + (right ? 0 : Math.PI);
    return { x: 1.15 * ((right ? -k : k) + Math.cos(psi)), y: 1.15 * Math.sin(psi) };
  },
  // two arches side by side, meeting over a middle post
  gate: (d) => ({ x: Math.cos(rad(d)), y: -(0.55 * Math.abs(Math.sin(rad(d))) + 0.42 * Math.abs(Math.sin(rad(2 * d)))) }),
  rosette: (d) => {
    const r = 1 + 0.085 * Math.cos(rad(8 * d + 90));
    return { x: r * Math.cos(rad(d)), y: r * Math.sin(rad(d)) };
  },
};
const GEOS: Record<string, Geo> = {
  wreath: { shape: "circle", cx: 200, cy: 196, r: 135, from: 0, to: 360, closed: true },
  knot: { shape: "circle", cx: 200, cy: 196, r: 135, from: 0, to: 360, closed: true },
  arch: { shape: "circle", cx: 200, cy: 300, r: 165, from: 180, to: 360, closed: false },
  heart: { shape: "heart", cx: 200, cy: 196, r: 150, from: 0, to: 360, closed: true },
  almond: { shape: "almond", cx: 200, cy: 200, r: 142, from: 0, to: 360, closed: true },
  gate: { shape: "gate", cx: 200, cy: 300, r: 170, from: 180, to: 360, closed: false },
  rosette: { shape: "rosette", cx: 200, cy: 196, r: 128, from: 0, to: 360, closed: true },
};
function geometry(shape: string): Geo {
  return GEOS[shape] ?? GEOS.wreath;
}
/** The second ring (level 40): inside the first. */
const innerOf = (g: Geo): Geo => ({ ...g, r: g.r - (g.closed ? 42 : 46) });
/** Each place on the vine: the round shapes leave a gap at the bottom for the ribbon; the arches spread over their span. */
export function slotAngles(shape: string, n: number, offset = 0): number[] {
  const closed = geometry(shape).closed;
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(!closed ? 180 + (180 * (i + 0.5 + offset)) / n : 110 + (320 * (i + 0.5 + offset)) / n);
  return out;
}
/** A form measured along its length (made once per form): sample points and the running length. */
type Table = { from: number; span: number; pts: Pt[]; len: number[] };
const TABLES: Record<string, Table> = {};
function tableOf(g: Geo): Table {
  const key = `${g.shape}${g.from}`;
  const hit = TABLES[key];
  if (hit) return hit;
  const f = FORMS[g.shape] ?? FORMS.circle;
  const N = 720;
  const span = g.to - g.from;
  const pts: Pt[] = [];
  const len: number[] = [0];
  for (let i = 0; i <= N; i++) {
    pts.push(f(g.from + (span * i) / N));
    if (i) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  return (TABLES[key] = { from: g.from, span, pts, len });
}
/** The point at a degree along the line and its outward direction (unit). */
function frameAt(g: Geo, deg: number): { p: Pt; n: Pt } {
  if (g.shape === "circle") {
    const c = Math.cos(rad(deg));
    const s = Math.sin(rad(deg));
    return { p: { x: c, y: s }, n: { x: c, y: s } };
  }
  const T = tableOf(g);
  let f = (deg - T.from) / T.span;
  f = g.closed ? f - Math.floor(f) : Math.max(0, Math.min(1, f));
  const want = f * T.len[T.len.length - 1];
  let lo = 0;
  let hi = T.len.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (T.len[mid] < want) lo = mid;
    else hi = mid;
  }
  const seg = T.len[hi] - T.len[lo] || 1;
  const u = (want - T.len[lo]) / seg;
  const a = T.pts[lo];
  const b = T.pts[hi];
  // the direction of travel, from a little either side (smooths the points of the heart and the almond)
  const i0 = Math.max(0, lo - 2);
  const i1 = Math.min(T.pts.length - 1, hi + 2);
  const tx = T.pts[i1].x - T.pts[i0].x;
  const ty = T.pts[i1].y - T.pts[i0].y;
  const tl = Math.hypot(tx, ty) || 1;
  return { p: { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, n: { x: ty / tl, y: -tx / tl } };
}
const at = (g: Geo, deg: number, dr = 0) => {
  const { p, n } = frameAt(g, deg);
  return { x: g.cx + g.r * p.x + dr * n.x, y: g.cy + g.r * p.y + dr * n.y };
};
/** The outward direction at a degree, as an angle (what the pieces and leaves turn by). */
const facing = (g: Geo, deg: number) => {
  if (g.shape === "circle") return deg;
  const { n } = frameAt(g, deg);
  return (Math.atan2(n.y, n.x) * 180) / Math.PI;
};

function vinePath(g: Geo, wave: number, turns: number, phase: number, dr = 0) {
  let d = "";
  for (let a = g.from; a <= g.to + 0.01; a += 1.5) {
    const p = at(g, a, dr + wave * Math.sin(rad(a * turns + phase)));
    d += `${d ? "L" : "M"}${r1(p.x)} ${r1(p.y)}`;
  }
  return g.closed ? d + "Z" : d;
}

export type Paint = { c: (hex: string) => string; gold: string; goldDark: string; shade: string; shine: string; pearl: string; uid: string; animate: boolean };

/* ---------------- the strand ---------------- */

type Look =
  | { kind: "fibre" | "wood" | "weave" | "wool" | "silk"; base: string; dark: string; light: string; w: number }
  | { kind: "metal"; base: string; dark: string; light: string; w: number; stops: string[] };
/** How each strand material is drawn (garland.ts STRANDS). */
const STRAND_LOOK: Record<string, Look> = {
  thread: { kind: "fibre", base: "#b8996a", dark: "#6e5634", light: "#e8d6b0", w: 3 },
  wood: { kind: "wood", base: "#8b5a2b", dark: "#4f3013", light: "#c08a56", w: 6.5 },
  linen: { kind: "weave", base: "#ece2c8", dark: "#a8976d", light: "#fbf7ec", w: 6.5 },
  wool: { kind: "wool", base: "#b8473d", dark: "#76261f", light: "#e8897b", w: 7.5 },
  silk: { kind: "silk", base: "#8a3a7e", dark: "#4a1442", light: "#f2b8e3", w: 5 },
  copper: { kind: "metal", base: "#b86b3a", dark: "#4e220f", light: "#f6c19a", w: 6, stops: ["#f6c19a", "#b86b3a", "#5a2a14", "#e39a6a", "#fbd9c0", "#8a4320"] },
  bronze: { kind: "metal", base: "#9c7a3c", dark: "#3f2b0e", light: "#e8cf8e", w: 6, stops: ["#e8cf8e", "#9c7a3c", "#4a3312", "#c9a35a", "#f2e1b0", "#6d5222"] },
  tin: { kind: "metal", base: "#a2a8ae", dark: "#4d5257", light: "#dfe3e6", w: 6, stops: ["#d5d9dc", "#a2a8ae", "#6c7176", "#b9bec2", "#e1e4e6", "#80868b"] },
  silver: { kind: "metal", base: "#c9d0d8", dark: "#5a626d", light: "#ffffff", w: 6.5, stops: ["#ffffff", "#c9d0d8", "#78818c", "#e8edf2", "#ffffff", "#9aa3ae"] },
  gold: { kind: "metal", base: "#e0b030", dark: "#6e4a08", light: "#fff4c7", w: 7, stops: ["#fff4c7", "#f1c94f", "#a87412", "#e9bc45", "#fbe7a1", "#8a5c0c"] },
};
const lookOf = (id: string) => STRAND_LOOK[id] ?? STRAND_LOOK.thread;

function StrandDefs({ look, p }: { look: Look; p: Paint }) {
  const { c, uid } = p;
  if (look.kind === "metal")
    return (
      <linearGradient id={`${uid}m`} x1="0" y1="0" x2="1" y2="1">
        {look.stops.map((s, i) => (
          <stop key={i} offset={String(i / (look.stops.length - 1))} stopColor={c(s)} />
        ))}
      </linearGradient>
    );
  if (look.kind === "silk")
    return (
      <linearGradient id={`${uid}m`} x1="0" y1="0" x2="1" y2="0.6">
        {[look.dark, look.base, look.light, look.base, look.dark, look.light, look.base].map((s, i) => (
          <stop key={i} offset={String(i / 6)} stopColor={c(s)} />
        ))}
      </linearGradient>
    );
  if (look.kind === "weave")
    return (
      <pattern id={`${uid}m`} width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={4} height={4} fill={c(look.base)} />
        <path d="M0 1 H2 M2 3 H4 M1 0 V2 M3 2 V4" stroke={c(look.dark)} strokeWidth={0.8} />
      </pattern>
    );
  return null;
}

/** One run of strand along a path, in its material. */
function Run({ d, look, w, p }: { d: string; look: Look; w: number; p: Paint }) {
  const { c } = p;
  const line = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const fill = look.kind === "metal" || look.kind === "silk" || look.kind === "weave" ? `url(#${p.uid}m)` : c(look.base);
  switch (look.kind) {
    case "fibre":
      return (
        <g>
          <path d={d} {...line} stroke={c(look.dark)} strokeWidth={w + 0.8} />
          <path d={d} {...line} stroke={fill} strokeWidth={w} />
          <path d={d} {...line} stroke={c(look.dark)} strokeWidth={w * 0.55} strokeDasharray="1.6 2.2" strokeLinecap="butt" />
        </g>
      );
    case "wood":
      return (
        <g>
          <path d={d} {...line} stroke={c(look.dark)} strokeWidth={w + 1.4} />
          <path d={d} {...line} stroke={fill} strokeWidth={w} />
          <path d={d} {...line} stroke={c(look.dark)} strokeOpacity={0.55} strokeWidth={w * 0.18} strokeDasharray="18 5 5 9" />
          <path d={d} {...line} stroke={c(look.light)} strokeOpacity={0.7} strokeWidth={w * 0.14} strokeDasharray="7 15" strokeDashoffset={6} />
        </g>
      );
    case "weave":
      return (
        <g>
          <path d={d} {...line} stroke={c(look.dark)} strokeWidth={w + 1.2} />
          <path d={d} {...line} stroke={fill} strokeWidth={w} />
        </g>
      );
    case "wool":
      return (
        <g>
          <path d={d} {...line} stroke={c(look.dark)} strokeWidth={w + 1.6} strokeDasharray="0.8 1.2" />
          <path d={d} {...line} stroke={fill} strokeWidth={w} />
          <path d={d} {...line} stroke={c(look.light)} strokeWidth={w * 0.5} strokeDasharray="0.6 3" />
          <path d={d} {...line} stroke={c(look.dark)} strokeOpacity={0.5} strokeWidth={w * 0.3} strokeDasharray="3 5" strokeDashoffset={2} />
        </g>
      );
    default:
      // silk and the metals: a sheen along it and a bright edge
      return (
        <g>
          <path d={d} {...line} stroke={c(look.dark)} strokeWidth={w + 1.3} />
          <path d={d} {...line} stroke={fill} strokeWidth={w} />
        </g>
      );
  }
}

/** The whole strand of one ring in its craft: one smooth run, three plaited, or a run with filigree scrollwork. */
function Strand({ g, strand, craft, p, scale = 1, knot = false, density = 1 }: { g: Geo; strand: string; craft: string; p: Paint; scale?: number; knot?: boolean; density?: number }) {
  const look = lookOf(strand);
  const w = look.w * scale;
  const shiny = look.kind === "metal" || look.kind === "silk";
  const hi = shiny ? <path d={vinePath(g, 0, 0, 0, -w * 0.22)} fill="none" stroke="#ffffff" strokeOpacity={look.kind === "silk" ? 0.45 : 0.6} strokeWidth={Math.max(0.7, w * 0.16)} strokeLinecap="round" /> : null;
  if (knot) {
    // the knot ring: two strands crossing twelve times, each going over at every other crossing
    const amp = w * 1.6 + 5;
    const turns = 6;
    const bw = w * 0.8;
    const over: ReactNode[] = [];
    for (let k = 0; k < 12; k += 2) {
      const mid = (k * 180) / turns;
      const part = { ...g, from: mid - 7, to: mid + 7, closed: false };
      over.push(
        <g key={k}>
          <path d={vinePath(part, amp, turns, 0)} fill="none" stroke="#000000" strokeOpacity={0.28} strokeWidth={bw + 3} strokeLinecap="butt" />
          <Run d={vinePath(part, amp, turns, 0)} look={look} w={bw} p={p} />
        </g>,
      );
    }
    return (
      <g>
        <Run d={vinePath(g, amp, turns, 0)} look={look} w={bw} p={p} />
        <Run d={vinePath(g, amp, turns, 180)} look={look} w={bw} p={p} />
        {over}
        {shiny && <path d={vinePath(g, amp, turns, 180, -0.6)} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={0.7} />}
      </g>
    );
  }
  if (craft === "braided") {
    const turns = g.closed ? 40 : 20;
    const bw = w * 0.62;
    return (
      <g>
        {[0, 120, 240].map((ph) => (
          <Run key={ph} d={vinePath(g, w * 0.55, turns, ph)} look={look} w={bw} p={p} />
        ))}
        {/* each crossing: a little shadow so the plait reads */}
        <path d={vinePath(g, w * 0.55, turns, 0)} fill="none" stroke="#000000" strokeOpacity={0.18} strokeWidth={0.6} strokeDasharray="2 6" />
        {shiny && <path d={vinePath(g, w * 0.55, turns, 120, -0.6)} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.7} strokeDasharray="3 5" />}
      </g>
    );
  }
  const main = (
    <g>
      <Run d={vinePath(g, 0, 0, 0)} look={look} w={w} p={p} />
      {hi}
    </g>
  );
  if (craft !== "filigree") return main;
  // filigree: two fine wires twisting along it, curled scrolls on both sides and beads between them
  const fine = look.kind === "metal" ? `url(#${p.uid}m)` : p.c(look.light);
  const wire = { fill: "none", stroke: fine, strokeWidth: Math.max(0.8, 1.1 * scale), strokeLinecap: "round" as const };
  const step = (g.closed ? 12 : 9) * density;
  const scrolls: ReactNode[] = [];
  for (let a = g.from + step / 2, i = 0; a < g.to - 1; a += step, i++) {
    const pt = at(g, a);
    scrolls.push(
      <g key={a} transform={`translate(${r1(pt.x)} ${r1(pt.y)}) rotate(${r1(facing(g, a) + 90)}) scale(${r1(scale * 100) / 100})`}>
        <path d={`M0 ${-w / 2} C-1 -8 5 -12 9 -9 C12 -7 10 -3 7.5 -4.5 C6 -5.5 7 -7.5 8.5 -7`} {...wire} transform={i % 2 ? "scale(-1 1)" : undefined} />
        <path d={`M0 ${w / 2} C-1 8 5 12 9 9 C12 7 10 3 7.5 4.5 C6 5.5 7 7.5 8.5 7`} {...wire} transform={i % 2 ? undefined : "scale(-1 1)"} />
        <circle cx={0} cy={-w / 2 - 1.6} r={1.2} fill={fine} />
        <circle cx={0} cy={w / 2 + 1.6} r={1.2} fill={fine} />
      </g>,
    );
  }
  return (
    <g>
      {main}
      <path d={vinePath(g, w * 0.32, g.closed ? 56 : 28, 0)} {...wire} strokeWidth={0.8 * scale} />
      <path d={vinePath(g, w * 0.32, g.closed ? 56 : 28, 180)} {...wire} strokeWidth={0.8 * scale} />
      {scrolls}
    </g>
  );
}

/* ---------------- the small leaves along the vine ---------------- */

const OLIVE = "M0 0 C3 -4 3 -11 0 -15 C-3 -11 -3 -4 0 0Z";
const IVY = "M0 0 C-6 -2 -9 -8 -5 -10 C-6 -14 -2 -16 0 -13 C2 -16 6 -14 5 -10 C9 -8 6 -2 0 0Z";
const LAUREL = "M0 0 C4.5 -5 4.5 -13 0 -19 C-4.5 -13 -4.5 -5 0 0Z";

function VineLeaves({ g, vine, colour, p, sparse = 1, grow = 1, size = 1 }: { g: Geo; vine: string; colour: string; p: Paint; sparse?: number; grow?: number; size?: number }) {
  const step = (vine === "twine" ? 30 : g.closed ? 14 : 11) * sparse * grow;
  const shape = vine === "ivy" ? IVY : vine === "olive" ? OLIVE : LAUREL;
  const fill = vine === "gilded" ? p.gold : p.c(colour);
  const out: ReactNode[] = [];
  let i = 0;
  for (let a = g.from + step / 2; a < g.to; a += step, i++) {
    const pt = at(g, a);
    const rot = facing(g, a) + (i % 2 ? 135 : -135);
    const sc = (vine === "twine" ? 0.8 : sparse > 1 ? 0.85 : 1) * size;
    out.push(
      <g key={a} transform={`translate(${r1(pt.x)} ${r1(pt.y)}) rotate(${r1(rot)}) scale(${r1(sc * 100) / 100})`}>
        <path d={shape} fill={fill} stroke={vine === "gilded" ? p.goldDark : "#000000"} strokeOpacity={vine === "gilded" ? 0.8 : 0.18} strokeWidth={0.7} />
        {/* the leaf's own light and its midrib */}
        <path d={shape} fill={`url(#${p.uid}lf)`} />
        <path d={vine === "ivy" ? "M0 -1 V-11" : vine === "olive" ? "M0 -1 V-13" : "M0 -1 V-17"} stroke="#000000" strokeOpacity={0.2} strokeWidth={0.5} />
        {vine === "laurel" || vine === "gilded" ? (
          <g transform="rotate(38) scale(0.8)">
            <path d={LAUREL} fill={fill} stroke="#000000" strokeOpacity={0.15} strokeWidth={0.7} />
            <path d={LAUREL} fill={`url(#${p.uid}lf)`} />
          </g>
        ) : null}
      </g>,
    );
  }
  return <g>{out}</g>;
}

/* ---------------- the pieces ---------------- */

const LEAF_R = "M0 0 C7 -5 9 -16 4 -26 C-2 -18 -3 -8 0 0Z";
const LEAF_L = "M0 0 C-7 -5 -9 -16 -4 -26 C2 -18 3 -8 0 0Z";
const starPath = (points: number, outer: number, inner: number) => {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = rad(-90 + (i * 180) / points);
    d += `${i ? "L" : "M"}${r1(r * Math.cos(a))} ${r1(r * Math.sin(a))}`;
  }
  return d + "Z";
};
const STAR = starPath(5, 15, 6.2);
const RAYS = (() => {
  let d = "";
  for (let i = 0; i < 12; i++) {
    const a = rad(i * 30);
    const b = rad(i * 30 + 9);
    const c = rad(i * 30 - 9);
    d += `M${r1(15 * Math.cos(a))} ${r1(15 * Math.sin(a))}L${r1(9 * Math.cos(b))} ${r1(9 * Math.sin(b))}L${r1(9 * Math.cos(c))} ${r1(9 * Math.sin(c))}Z`;
  }
  return d;
})();

/** A little flame (the lamp, the diya, the candles); it flickers when animating. */
function Flame({ p, size = 1, dur = "1.7s" }: { p: Paint; size?: number; dur?: string }) {
  return (
    <g transform={`scale(${size})`}>
      <circle cy={-6} r={9} fill={`url(#${p.uid}fl)`} />
      <g>
        {p.animate && <animateTransform attributeName="transform" type="scale" values="1 1;0.9 1.1;1.05 0.94;0.96 1.06;1 1" dur={dur} repeatCount="indefinite" />}
        <path d="M0 -14 C3.5 -9 4 -4 0 0 C-4 -4 -3.5 -9 0 -14Z" fill={p.c("#ffb43a")} />
        <path d="M0 -9 C1.8 -6 2 -3 0 -1 C-2 -3 -1.8 -6 0 -9Z" fill={p.c("#fff4c7")} />
      </g>
    </g>
  );
}

function PieceShape({ it, angle, p }: { it: GarlandItem; angle: number; p: Paint }) {
  const col = p.c(colourHex(it.colour));
  const dark = { stroke: "#000000", strokeOpacity: 0.25, strokeWidth: 0.8 };
  const green = p.c("#3f7d4a");
  switch (it.piece) {
    case "leaf":
    case "gold-leaf": {
      const fill = it.piece === "gold-leaf" ? p.gold : col;
      return (
        <g transform={`rotate(${r1(angle + 90)})`}>
          <path d={LEAF_R} fill={fill} transform="rotate(24)" {...dark} />
          <path d={LEAF_R} fill={`url(#${p.uid}lf)`} transform="rotate(24)" />
          <path d={LEAF_L} fill={fill} transform="rotate(-24)" {...dark} />
          <path d={LEAF_L} fill={`url(#${p.uid}lf)`} transform="rotate(-24)" />
          <path d="M0 0 L2.5 -22 M0 0 L-2.5 -22" fill="none" stroke="#000000" strokeOpacity={0.22} strokeWidth={0.8} />
        </g>
      );
    }
    case "fern":
      return (
        <g transform={`rotate(${r1(angle + 90)})`}>
          <path d="M0 2 C1 -10 0 -20 -2 -30" fill="none" stroke={col} strokeWidth={1.6} />
          {[6, 12, 18, 24].map((y, i) => (
            <g key={y} transform={`translate(${r1(-y / 15)} ${-y})`}>
              <ellipse cx={5 - i * 0.6} cy={0} rx={6 - i} ry={2.2} fill={col} transform="rotate(-25)" {...dark} />
              <ellipse cx={-5 + i * 0.6} cy={0} rx={6 - i} ry={2.2} fill={col} transform="rotate(25)" {...dark} />
            </g>
          ))}
        </g>
      );
    case "berry":
      return (
        <g>
          <path d={LEAF_R} fill={green} transform={`rotate(${r1(angle + 60)}) scale(0.7)`} {...dark} />
          {[
            [-6, -3],
            [6, -3],
            [0, 6],
          ].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r={6.5} fill={col} {...dark} />
              <circle cx={x - 2} cy={y - 2.2} r={1.8} fill="#ffffff" fillOpacity={0.55} />
            </g>
          ))}
        </g>
      );
    case "daisy":
      return (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
            <ellipse key={r} cx={0} cy={-9} rx={3.8} ry={9} fill={col} transform={`rotate(${r})`} {...dark} />
          ))}
          <circle r={17} fill={`url(#${p.shine})`} fillOpacity={0.6} />
          <circle r={5.5} fill={p.c("#f2c23a")} stroke={p.c("#9c6a10")} strokeWidth={0.9} />
          <circle r={5.5} fill={`url(#${p.shine})`} />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d="M0 -16 C2 -12 1 -9 0 -7" fill="none" stroke={green} strokeWidth={1.6} />
          <path d={LEAF_R} fill={green} transform="translate(0 -13) rotate(70) scale(0.45)" />
          <path d="M-10 10 C-10 -2 -6 -8 0 -8 C6 -8 10 -2 10 10 L6.6 7 L3.3 10.5 L0 7 L-3.3 10.5 L-6.6 7 Z" fill={col} {...dark} />
          <path d="M-10 10 C-10 -2 -6 -8 0 -8 C6 -8 10 -2 10 10 L6.6 7 L3.3 10.5 L0 7 L-3.3 10.5 L-6.6 7 Z" fill={`url(#${p.shade})`} />
        </g>
      );
    case "rose":
      return (
        <g>
          <path d={LEAF_R} fill={green} transform="rotate(120) scale(0.6)" {...dark} />
          <path d={LEAF_L} fill={green} transform="rotate(-120) scale(0.6)" {...dark} />
          <circle r={11.5} fill={col} {...dark} />
          <circle r={11.5} fill={`url(#${p.shine})`} />
          <path d="M0 -2 C3 -2 3 2 0 2 C-4 2 -5 -4 0 -5 C6 -5 7 4 0 6.5 C-7 7 -10 -3 -4.5 -8 M4 -8.5 C9 -6 10 1 7 5" fill="none" stroke="#000000" strokeOpacity={0.3} strokeWidth={1.1} strokeLinecap="round" />
        </g>
      );
    case "lily":
      return (
        <g transform={`rotate(${r1(angle + 90)})`}>
          <path d={LEAF_R} fill={green} transform="rotate(150) scale(0.55)" {...dark} />
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <g key={r} transform={`rotate(${r})`}>
              <path d="M0 0 C4 -5 4 -11 0 -15 C-4 -11 -4 -5 0 0Z" fill={col} {...dark} />
              <path d="M0 0 C4 -5 4 -11 0 -15 C-4 -11 -4 -5 0 0Z" fill={`url(#${p.uid}lf)`} />
            </g>
          ))}
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <path key={`s${r}`} d="M0 0 L0 -7" stroke={p.c("#9c6a10")} strokeWidth={0.8} transform={`rotate(${r + 30})`} />
          ))}
          <circle r={2.4} fill={p.c("#f2c23a")} />
        </g>
      );
    case "pomegranate":
    case "season-rosh":
      return (
        <g>
          <path d={LEAF_R} fill={green} transform="rotate(-50) scale(0.5)" />
          <path d="M-4 -10 L-5 -15 L-2 -12 L0 -16 L2 -12 L5 -15 L4 -10Z" fill={p.c("#8e1f2c")} {...dark} />
          <circle cy={1} r={11.5} fill={p.c("#b3253a")} {...dark} />
          <circle cy={1} r={11.5} fill={`url(#${p.shine})`} />
        </g>
      );
    case "verse":
      return (
        <g>
          <path d="M0 -24 L0 -14" stroke={p.gold} strokeWidth={1.4} />
          <circle r={16} fill={p.gold} />
          <circle r={15.2} fill="none" stroke={p.goldDark} strokeOpacity={0.6} strokeWidth={0.8} strokeDasharray="1 1.6" />
          <circle r={12.4} fill={col} />
          <circle r={12.4} fill={`url(#${p.shine})`} />
          <path d="M-8 -4 C-5 -6 -2 -6 0 -4 C2 -6 5 -6 8 -4 L8 5 C5 3 2 3 0 5 C-2 3 -5 3 -8 5 Z" fill={p.c("#fbf3dc")} stroke={p.gold} strokeWidth={0.9} strokeLinejoin="round" />
          <path d="M0 -4 L0 5" stroke={p.goldDark} strokeWidth={0.8} />
        </g>
      );
    case "pearl":
      return (
        <g>
          <circle r={10} fill={`url(#${p.pearl})`} stroke="#000000" strokeOpacity={0.2} strokeWidth={0.7} />
          <circle cx={-3.4} cy={-3.6} r={2.6} fill="#ffffff" fillOpacity={0.85} />
        </g>
      );
    case "star":
      return (
        <g>
          <path d={STAR} fill={p.gold} stroke={p.goldDark} strokeWidth={0.9} strokeLinejoin="round" />
          <path d={STAR} fill={`url(#${p.shine})`} />
        </g>
      );
    case "sun":
      return (
        <g>
          <path d={RAYS} fill={p.gold} stroke={p.goldDark} strokeWidth={0.6} strokeLinejoin="round" />
          <circle r={8.2} fill={p.gold} stroke={p.goldDark} strokeWidth={0.9} />
          <circle r={8.2} fill={`url(#${p.shine})`} />
        </g>
      );
    case "gem":
      return (
        <g stroke={p.gold} strokeWidth={0.9} strokeLinejoin="round">
          <path d="M0 -15 L12 0 L0 15 L-12 0 Z" fill={col} />
          <path d="M0 -15 L12 0 L0 0 Z M0 0 L-12 0 L0 15 Z" fill="#000000" fillOpacity={0.2} stroke="none" />
          <path d="M0 -15 L-12 0 L0 0 Z" fill="#ffffff" fillOpacity={0.28} stroke="none" />
          <path d="M-5 -6 L-4.2 -4.2 L-2.4 -3.4 L-4.2 -2.6 L-5 -0.8 L-5.8 -2.6 L-7.6 -3.4 L-5.8 -4.2Z" fill="#ffffff" fillOpacity={0.9} stroke="none" />
        </g>
      );
    case "crystal":
      return (
        <g transform={`rotate(${r1(angle + 90)})`} strokeLinejoin="round">
          <path d="M0 -18 L6 -9 L6 9 L0 15 L-6 9 L-6 -9Z" fill={p.c("#bfe3f2")} stroke={p.c("#4a7f96")} strokeWidth={0.9} />
          <path d="M0 -18 L0 15 M-6 -9 L0 -5 L6 -9" fill="none" stroke={p.c("#4a7f96")} strokeWidth={0.6} />
          <path d="M0 -18 L-6 -9 L-6 9 L0 15Z" fill="#ffffff" fillOpacity={0.35} />
          <path d="M-3.6 -8 L-3.6 6" stroke="#ffffff" strokeOpacity={0.85} strokeWidth={1.1} strokeLinecap="round" />
        </g>
      );
    case "orb":
      return (
        <g>
          <circle r={12} fill={p.gold} stroke={p.goldDark} strokeWidth={0.9} />
          <circle r={12} fill={`url(#${p.shine})`} />
          <path d="M-12 0 C-6 4 6 4 12 0" fill="none" stroke={p.goldDark} strokeWidth={2.2} />
          {[-7, 0, 7].map((x) => (
            <circle key={x} cx={x} cy={x === 0 ? 3 : 2.2} r={1.6} fill={p.c(x ? "#26519c" : "#b3253a")} />
          ))}
          <ellipse cx={-4.5} cy={-6} rx={3.6} ry={2} fill="#ffffff" fillOpacity={0.7} transform="rotate(-30 -4.5 -6)" />
        </g>
      );
    /* the season ornaments (seasons.ts) */
    case "season-advent":
      return (
        <g>
          <path d={starPath(8, 15, 6)} fill={p.c("#fbf0c8")} stroke={p.goldDark} strokeWidth={0.8} strokeLinejoin="round" />
          <circle r={4} fill={p.gold} />
        </g>
      );
    case "season-easter":
      return (
        <g transform={`rotate(${r1(angle + 90)})`}>
          <path d="M0 4 V16" stroke={green} strokeWidth={1.6} />
          <path d="M0 4 C-9 0 -11 -10 -8 -16 C-5 -10 -2 -9 0 -9 C2 -9 5 -10 8 -16 C11 -10 9 0 0 4Z" fill={p.c("#fbf8f0")} stroke={p.c("#a89f90")} strokeWidth={0.8} />
          <path d="M0 -9 C-2 -13 0 -17 0 -18 C0 -17 2 -13 0 -9Z" fill={p.c("#fbf8f0")} stroke={p.c("#a89f90")} strokeWidth={0.8} />
          <path d="M0 0 V-8" stroke={p.c("#d9a520")} strokeWidth={1} />
        </g>
      );
    case "season-ramadan":
      return (
        <g>
          <path d="M0 -18 V-13" stroke={p.goldDark} strokeWidth={1.2} />
          <path d="M-5 -13 H5 L7 -9 H-7Z" fill={p.gold} />
          <path d="M-7 -9 H7 L8 8 L0 13 L-8 8Z" fill={p.c("#1f3f6f")} stroke={p.gold} strokeWidth={1} />
          <path d="M2.5 -4 A5 5 0 1 0 2.5 5 A4 4 0 1 1 2.5 -4Z" fill={p.c("#ffd770")} />
        </g>
      );
    case "season-passover":
      return (
        <g>
          <path d="M-9 -11 H9 C9 -2 5 3 0 3 C-5 3 -9 -2 -9 -11Z" fill={p.gold} stroke={p.goldDark} strokeWidth={0.8} />
          <path d="M-8 -8 H8 C7.5 -2 4 1 0 1 C-4 1 -7.5 -2 -8 -8Z" fill={p.c("#7a1f2c")} />
          <path d="M0 3 V10 M-6 12 H6" stroke={p.goldDark} strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case "season-diwali":
      return (
        <g>
          <g transform="translate(0 -4)">
            <Flame p={p} size={0.75} dur="1.3s" />
          </g>
          <path d="M-13 -3 C-10 5 10 5 13 -3 C13 7 6 11 0 11 C-6 11 -13 7 -13 -3Z" fill={p.c("#b5653a")} stroke={p.c("#6a3515")} strokeWidth={0.8} />
          <path d="M-9 4 H9" stroke={p.c("#f2c23a")} strokeWidth={1} strokeDasharray="1.5 1.5" />
        </g>
      );
    case "season-vesak":
      return (
        <g>
          {[-60, -30, 0, 30, 60].map((r) => (
            <path key={r} d="M0 6 C5 0 5 -8 0 -14 C-5 -8 -5 0 0 6Z" fill={p.c(r ? "#f2a7bd" : "#f7c8d6")} transform={`rotate(${r} 0 6)`} stroke={p.c("#b5577a")} strokeWidth={0.7} />
          ))}
          <path d="M-10 7 C-4 11 4 11 10 7" fill="none" stroke={green} strokeWidth={2} strokeLinecap="round" />
          <circle cy={-1} r={9} fill={`url(#${p.uid}fl)`} />
        </g>
      );
    case "season-nowruz":
      return (
        <g>
          {[-6, -3, 0, 3, 6].map((x, i) => (
            <path key={x} d={`M${x} 2 C${x - 1} -6 ${x + (i % 2 ? 2 : -2)} -10 ${x + (i % 2 ? 3 : -3)} -15`} fill="none" stroke={p.c("#5fae4a")} strokeWidth={1.6} strokeLinecap="round" />
          ))}
          <path d="M-10 2 H10 L7 10 H-7Z" fill={p.c("#d8d0c0")} stroke={p.c("#8a8478")} strokeWidth={0.8} />
          <path d="M-10 4 H10" stroke={p.c("#b3253a")} strokeWidth={2} />
        </g>
      );
    case "season-gurpurab":
      return (
        <g>
          <path d="M-12 -6 C-6 4 6 4 12 -6" fill="none" stroke={green} strokeWidth={1} />
          {[-10, -5, 0, 5, 10].map((x) => (
            <g key={x} transform={`translate(${x} ${-6 + (10 - Math.abs(x)) * 0.8})`}>
              <circle r={4.4} fill={p.c(x % 10 ? "#f29a1e" : "#f6c12a")} stroke={p.c("#b8650f")} strokeWidth={0.6} strokeDasharray="1.2 0.8" />
              <circle r={1.4} fill={p.c("#b8650f")} />
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}

/* ---------------- the ribbon ---------------- */

function Ribbon({ kind, colour, p }: { kind: string; colour: string; p: Paint }) {
  const col = p.c(colour);
  const lit = (d: string) => (
    <>
      <path d={d} fill={col} stroke="#000000" strokeOpacity={0.25} strokeWidth={0.8} />
      <path d={d} fill={`url(#${p.shade})`} />
    </>
  );
  if (kind === "knot")
    return (
      <g>
        {lit("M-4 4 L-12 26 L-6 23 L-3 29 L3 6 Z")}
        {lit("M4 4 L12 26 L6 23 L3 29 L-3 6 Z")}
        {lit("M-8 -6 H8 V7 H-8 Z")}
      </g>
    );
  if (kind === "streamers")
    return (
      <g>
        {["M-3 3 C-14 18 -2 30 -16 46", "M-1 4 C-6 20 6 32 -4 52", "M1 4 C6 20 -6 32 4 52", "M3 3 C14 18 2 30 16 46"].map((d) => (
          <g key={d}>
            <path d={d} fill="none" stroke={col} strokeWidth={5.5} strokeLinecap="round" />
            <path d={d} fill="none" stroke="#000000" strokeOpacity={0.18} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        ))}
        {lit("M-7 -7 C-3 -9 3 -9 7 -7 L7 6 C3 8 -3 8 -7 6 Z")}
      </g>
    );
  // the bow
  return (
    <g>
      {lit("M-3 3 L-14 36 L-8 33 L-4 39 L2 5 Z")}
      {lit("M3 3 L14 36 L8 33 L4 39 L-2 5 Z")}
      {lit("M0 0 C-14 -17 -35 -13 -31 2 C-28 14 -12 8 0 0 Z")}
      {lit("M0 0 C14 -17 35 -13 31 2 C28 14 12 8 0 0 Z")}
      {lit("M-6 -6 C-2 -8 2 -8 6 -6 L6 6 C2 8 -2 8 -6 6 Z")}
    </g>
  );
}

/* ---------------- the milestones ---------------- */

/** Level 20: the centerpiece, drawn about 64 units across around (0, 0). */
function Centre({ kind, label, p }: { kind: string; label?: string; p: Paint }) {
  const { c } = p;
  const dark = { stroke: "#000000", strokeOpacity: 0.3, strokeWidth: 0.9 };
  if (kind === "book")
    return (
      <g>
        <path d="M-32 -16 C-20 -22 -8 -20 0 -14 C8 -20 20 -22 32 -16 L32 18 C20 12 8 14 0 20 C-8 14 -20 12 -32 18Z" fill={c("#7a2a1f")} {...dark} />
        <path d="M-29 -17 C-18 -22 -8 -19 0 -13 L0 17 C-8 11 -18 10 -29 14Z" fill={c("#fbf3dc")} {...dark} />
        <path d="M29 -17 C18 -22 8 -19 0 -13 L0 17 C8 11 18 10 29 14Z" fill={c("#f6ead0")} {...dark} />
        {[-10, -4, 2, 8].map((y) => (
          <g key={y} stroke={c("#8a7350")} strokeWidth={0.8} strokeOpacity={0.7}>
            <path d={`M-25 ${y - 2} C-17 ${y - 5} -9 ${y - 3} -4 ${y}`} fill="none" />
            <path d={`M25 ${y - 2} C17 ${y - 5} 9 ${y - 3} 4 ${y}`} fill="none" />
          </g>
        ))}
        <path d="M6 -14 V26 L9 22 L12 26 V-16" fill={c("#b3364a")} />
        <path d="M-29 -17 C-18 -22 -8 -19 0 -13 C8 -19 18 -22 29 -17" fill="none" stroke={p.gold} strokeWidth={1.2} />
      </g>
    );
  if (kind === "dove")
    return (
      <g>
        <path d="M-26 6 C-18 -6 -6 -6 2 -2 C8 -14 18 -24 30 -26 C24 -16 22 -6 14 2 C18 4 22 8 24 12 C14 12 6 10 0 8 C-8 14 -18 14 -26 6Z" fill={c("#fbfaf6")} stroke={c("#8a8478")} strokeWidth={1} strokeLinejoin="round" />
        <path d="M2 -2 C8 -10 16 -16 24 -20" fill="none" stroke={c("#c9c3b6")} strokeWidth={1} />
        <circle cx={-18} cy={2} r={1.4} fill={c("#2a2a2a")} />
        <path d="M-26 6 L-31 5 L-26 3" fill={c("#d9822b")} />
        <path d="M-31 5 C-36 8 -40 14 -42 18" fill="none" stroke={c("#5b4a2f")} strokeWidth={1} />
        <path d={OLIVE} fill={c("#6f8f4a")} transform="translate(-34 10) rotate(-120) scale(0.7)" />
        <path d={OLIVE} fill={c("#6f8f4a")} transform="translate(-38 15) rotate(-60) scale(0.7)" />
      </g>
    );
  if (kind === "olive")
    return (
      <g>
        <path d="M-28 22 C-14 8 6 -6 28 -22" fill="none" stroke={c("#5b4a2f")} strokeWidth={2.2} strokeLinecap="round" />
        {[-20, -10, 0, 10, 20].map((x, i) => (
          <g key={x}>
            <path d={OLIVE} fill={c("#6f8f4a")} transform={`translate(${x} ${-x * 0.78 + 2}) rotate(${i % 2 ? -20 : 200}) scale(1.2)`} {...dark} />
            <path d={OLIVE} fill={c("#8fae7e")} transform={`translate(${x + 4} ${-x * 0.78 - 2}) rotate(${i % 2 ? 110 : 60}) scale(1.1)`} {...dark} />
          </g>
        ))}
        {[
          [-6, 12],
          [8, 0],
          [18, -8],
        ].map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx={3.4} ry={4.4} fill={c("#3b4a2a")} />
        ))}
      </g>
    );
  if (kind === "lamp")
    return (
      <g>
        <g transform="translate(22 -10)">
          <Flame p={p} size={1.1} />
        </g>
        <path d="M-30 4 C-30 -6 -12 -10 4 -10 C14 -10 20 -8 26 -12 C28 -4 22 6 8 8 L-6 10 C-18 12 -30 12 -30 4Z" fill={c("#b5653a")} {...dark} />
        <path d="M-30 4 C-30 -6 -12 -10 4 -10 C14 -10 20 -8 26 -12 C28 -4 22 6 8 8 L-6 10 C-18 12 -30 12 -30 4Z" fill={`url(#${p.shine})`} />
        <ellipse cx={-6} cy={-8} rx={8} ry={2.4} fill={c("#6a3515")} />
        <path d="M-30 2 C-40 0 -40 -12 -30 -10" fill="none" stroke={c("#b5653a")} strokeWidth={3} />
        <path d="M-12 10 L-14 18 H6 L4 10" fill={c("#8a4a26")} {...dark} />
      </g>
    );
  if (kind === "medallion")
    return (
      <g>
        <circle r={33} fill={p.gold} stroke={p.goldDark} strokeWidth={1} />
        <circle r={30} fill="none" stroke={p.goldDark} strokeWidth={0.8} strokeDasharray="1.4 2" />
        <circle r={26} fill={c("#fbf3dc")} stroke={p.goldDark} strokeWidth={0.8} />
        <path d="M-12 -12 C-8 -14 -3 -14 0 -11 C3 -14 8 -14 12 -12 L12 -2 C8 -4 3 -4 0 -1 C-3 -4 -8 -4 -12 -2Z" fill="none" stroke={p.goldDark} strokeWidth={0.9} />
        <text y={10} textAnchor="middle" fontSize={label && label.length > 14 ? 6.4 : 8} fontFamily="Georgia, 'Times New Roman', serif" fill={c("#5a3a10")}>
          {label ?? ""}
        </text>
        <path d="M-14 16 H14" stroke={p.goldDark} strokeWidth={0.6} />
      </g>
    );
  return null;
}

/** Level 30: a tall plant at the foot of each side, `flip` for the right. */
function Flank({ kind, p, flip }: { kind: string; p: Paint; flip: boolean }) {
  const { c } = p;
  const green = c("#3f7d4a");
  const dark = { stroke: "#000000", strokeOpacity: 0.22, strokeWidth: 0.8 };
  const parts: ReactNode[] = [];
  if (kind === "wheat") {
    [-14, -6, 2, 10, 18].forEach((x, i) => {
      const h = 150 + (i % 2) * 22 - Math.abs(x) * 1.2;
      const lean = x * 0.6;
      parts.push(<path key={`s${x}`} d={`M${x * 0.4} 0 C${x * 0.4} ${-h * 0.5} ${lean} ${-h * 0.8} ${lean} ${-h}`} fill="none" stroke={c("#b89a4a")} strokeWidth={1.6} />);
      for (let k = 0; k < 7; k++)
        parts.push(
          <g key={`g${x}${k}`} transform={`translate(${r1(lean)} ${r1(-h + k * 5)})`}>
            <ellipse cx={-2.6} cy={0} rx={2.2} ry={4} fill={c("#dcb85a")} transform="rotate(-25)" {...dark} />
            <ellipse cx={2.6} cy={0} rx={2.2} ry={4} fill={c("#dcb85a")} transform="rotate(25)" {...dark} />
          </g>,
        );
    });
    [
      [-22, -70],
      [20, -96],
      [-4, -52],
    ].forEach(([x, y]) =>
      parts.push(
        <g key={`p${x}`} transform={`translate(${x} ${y})`}>
          <path d={`M0 0 C0 20 ${-x * 0.3} 40 ${-x * 0.4} ${-y}`} fill="none" stroke={green} strokeWidth={1.2} />
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cy={-5} rx={5} ry={6} fill={c("#d2462c")} transform={`rotate(${d})`} {...dark} />
          ))}
          <circle r={2.6} fill={c("#2a2a2a")} />
        </g>,
      ),
    );
  } else if (kind === "roses") {
    parts.push(<path key="bush" d="M-30 0 C-34 -40 -20 -110 0 -120 C20 -110 34 -40 30 0Z" fill={c("#2f6a3a")} {...dark} />);
    for (let i = 0; i < 14; i++) {
      const y = -12 - ((i * 37) % 100);
      const x = (((i * 53) % 44) - 22) * (1 - Math.abs(y + 60) / 140);
      parts.push(<path key={`l${i}`} d={LEAF_R} fill={c(i % 2 ? "#3f7d4a" : "#5a9a5e")} transform={`translate(${r1(x)} ${y}) rotate(${(i * 67) % 360}) scale(0.55)`} {...dark} />);
    }
    [
      [-12, -96, "#b3364a"],
      [10, -78, "#e58fa3"],
      [-16, -50, "#e58fa3"],
      [14, -36, "#b3364a"],
      [0, -114, "#d2462c"],
      [-2, -62, "#b3364a"],
    ].forEach(([x, y, h]) =>
      parts.push(
        <g key={`r${x}${y}`} transform={`translate(${x} ${y})`}>
          <circle r={8} fill={c(h as string)} {...dark} />
          <circle r={8} fill={`url(#${p.shine})`} />
          <path d="M0 -1.5 C2 -1.5 2 1.5 0 1.5 C-3 1.5 -3.5 -3 0 -3.5 C4 -3.5 5 3 0 4.5" fill="none" stroke="#000000" strokeOpacity={0.3} strokeWidth={0.9} />
        </g>,
      ),
    );
  } else {
    // lilies: long leaves and three white trumpets
    [-10, 0, 10].forEach((x, i) => {
      const h = 160 - i * 18;
      parts.push(<path key={`s${x}`} d={`M${x * 0.3} 0 C${x * 0.3} ${-h * 0.6} ${x} ${-h * 0.8} ${x * 1.6} ${-h}`} fill="none" stroke={green} strokeWidth={2} />);
      parts.push(
        <g key={`f${x}`} transform={`translate(${x * 1.6} ${-h}) rotate(${x * 3 - 20})`}>
          <path d="M0 0 C-10 -4 -14 -16 -11 -24 C-7 -16 -3 -15 0 -15 C3 -15 7 -16 11 -24 C14 -16 10 -4 0 0Z" fill={c("#fbf8f0")} stroke={c("#a89f90")} strokeWidth={0.8} />
          <path d="M0 -15 C-3 -20 0 -27 0 -28 C0 -27 3 -20 0 -15Z" fill={c("#fbf8f0")} stroke={c("#a89f90")} strokeWidth={0.8} />
          <path d="M0 -2 V-14 M-2 -3 L-4 -13 M2 -3 L4 -13" stroke={c("#d9a520")} strokeWidth={0.8} />
        </g>,
      );
    });
    [-1, 1].forEach((s) =>
      [0, 1, 2].forEach((k) => parts.push(<path key={`lf${s}${k}`} d={`M0 0 C${s * 10} ${-30 - k * 20} ${s * 24} ${-60 - k * 22} ${s * (20 + k * 6)} ${-90 - k * 26} C${s * 12} ${-60 - k * 20} ${s * 4} ${-30 - k * 16} 0 0Z`} fill={c(k % 2 ? "#5a9a5e" : "#3f7d4a")} {...dark} />)),
    );
  }
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      {/* a terracotta pot for each */}
      <path d="M-26 0 H26 L20 26 H-20Z" fill={c("#b5653a")} {...dark} />
      <path d="M-29 -4 H29 V4 H-29Z" fill={c("#c97a4a")} {...dark} />
      <g>{parts}</g>
    </g>
  );
}

/** Level 45: a candle in a brass holder, standing on (0, 0). */
function Candle({ h, p, dur }: { h: number; p: Paint; dur: string }) {
  const { c } = p;
  return (
    <g>
      <path d="M-11 0 H11 L8 -5 H-8Z" fill={p.gold} stroke={p.goldDark} strokeWidth={0.7} />
      <rect x={-5.5} y={-5 - h} width={11} height={h} fill={c("#f6efdc")} stroke={c("#c9bfa6")} strokeWidth={0.8} />
      <rect x={-5.5} y={-5 - h} width={11} height={h} fill={`url(#${p.uid}cy)`} />
      <path d={`M-5.5 ${-5 - h} C-3 ${-1 - h} -1 ${-3 - h} 0 ${-5 - h} C1 ${-2 - h} 3 ${-2 - h} 5.5 ${-5 - h}`} fill={c("#fbf8f0")} />
      <path d={`M0 ${-5 - h} V${-9 - h}`} stroke={c("#2a2a2a")} strokeWidth={0.9} />
      <g transform={`translate(0 ${-8 - h})`}>
        <Flame p={p} size={0.9} dur={dur} />
      </g>
    </g>
  );
}

/** Level 50: a stained-glass lantern hanging from (0, 0). */
function Lantern({ p, len }: { p: Paint; len: number }) {
  const { c } = p;
  const panes = ["#b3364a", "#26519c", "#e0b030", "#3f8f5a"];
  return (
    <g>
      <path d="M-9 0 H9" stroke={p.gold} strokeWidth={3} strokeLinecap="round" />
      <path d={`M0 0 V${len}`} stroke={p.goldDark} strokeWidth={1.2} strokeDasharray="3 1.5" />
      <g transform={`translate(0 ${len})`}>
        <circle r={4} cy={-2} fill="none" stroke={p.gold} strokeWidth={1.6} />
        <path d="M-12 2 H12 L16 10 H-16Z" fill={p.gold} stroke={p.goldDark} strokeWidth={0.7} />
        <circle cy={34} r={26} fill={`url(#${p.uid}fl)`} />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${-16 + i * 8} 10 H${-8 + i * 8} L${-8 + i * 8 - (i < 2 ? -1 : 1)} 52 H${-16 + i * 8 + (i < 2 ? 2 : 0)}Z`} fill={c(panes[i])} stroke={c("#2a2a2a")} strokeWidth={1} />
        ))}
        <path d="M-16 10 H16 L15 52 H-15Z" fill={`url(#${p.uid}gl)`} />
        <path d="M-16 24 H16 M-16 38 H16" stroke={c("#2a2a2a")} strokeWidth={1} />
        <path d="M-12 20 L-6 30 M10 16 L4 28" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1.2} />
        <path d="M-15 52 H15 L10 58 H-10Z" fill={p.gold} stroke={p.goldDark} strokeWidth={0.7} />
        <path d="M0 58 V64" stroke={p.gold} strokeWidth={2} />
        <circle cy={66} r={2.4} fill={p.gold} />
      </g>
    </g>
  );
}

/** Level 55: a crown standing on (0, 0). */
function Crown({ p }: { p: Paint }) {
  const { c } = p;
  return (
    <g>
      <path d="M-42 0 L-46 -30 L-26 -14 L-14 -40 L0 -18 L14 -40 L26 -14 L46 -30 L42 0Z" fill={p.gold} stroke={p.goldDark} strokeWidth={1} strokeLinejoin="round" />
      <path d="M-42 0 L-46 -30 L-26 -14 L-14 -40 L0 -18 L14 -40 L26 -14 L46 -30 L42 0Z" fill={`url(#${p.shine})`} />
      <rect x={-43} y={-8} width={86} height={10} rx={2} fill={p.gold} stroke={p.goldDark} strokeWidth={0.8} />
      {[-30, -15, 0, 15, 30].map((x, i) => (
        <circle key={x} cx={x} cy={-3} r={2.8} fill={c(i % 2 ? "#26519c" : "#b3253a")} stroke={p.goldDark} strokeWidth={0.5} />
      ))}
      {[
        [-46, -30],
        [-14, -40],
        [14, -40],
        [46, -30],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={3.2} fill={`url(#${p.pearl})`} />
      ))}
    </g>
  );
}

/** Level 55, the other choice: an arch of light over the top. */
function Halo({ g, p }: { g: Geo; p: Paint }) {
  const r = g.r + (g.closed ? 52 : 44);
  const from = g.closed ? 202 : 192;
  const to = g.closed ? 338 : 348;
  const arc = (rr: number) => {
    const a = at({ ...g, r: rr }, from);
    const b = at({ ...g, r: rr }, to);
    return `M${r1(a.x)} ${r1(a.y)} A${rr} ${rr} 0 0 1 ${r1(b.x)} ${r1(b.y)}`;
  };
  const rays: ReactNode[] = [];
  for (let d = from + 4; d < to - 2; d += 6) {
    const a = at({ ...g, r: r + 6 }, d);
    const b = at({ ...g, r: r + (d % 12 < 6 ? 22 : 15) }, d);
    rays.push(<path key={d} d={`M${r1(a.x)} ${r1(a.y)} L${r1(b.x)} ${r1(b.y)}`} stroke={p.gold} strokeWidth={1.4} strokeLinecap="round" />);
  }
  return (
    <g>
      <path d={arc(r)} fill="none" stroke={p.c("#ffe6a0")} strokeOpacity={0.5} strokeWidth={22} strokeLinecap="round" />
      <path d={arc(r)} fill="none" stroke={p.gold} strokeWidth={5} strokeLinecap="round" />
      <path d={arc(r - 6)} fill="none" stroke={p.gold} strokeWidth={1.2} strokeDasharray="2 3" />
      {rays}
    </g>
  );
}

/** Level 60: an illuminated-manuscript border around the whole display, with the name lettered like a title page. */
function Masterwork({ box, title, p }: { box: { x: number; y: number; w: number; h: number }; title: string; p: Paint }) {
  const { c } = p;
  const { x, y, w, h } = box;
  const red = c("#a3242c");
  const blue = c("#26519c");
  const parts: ReactNode[] = [];
  // a scroll of vine running round the border
  const band = 14;
  const vine = (x0: number, y0: number, x1: number, y1: number, key: string) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(len / 34));
    let d = `M${r1(x0)} ${r1(y0)}`;
    const ux = (x1 - x0) / len;
    const uy = (y1 - y0) / len;
    for (let i = 1; i <= n; i++) {
      const t0 = ((i - 0.5) / n) * len;
      const t1 = (i / n) * len;
      const s = i % 2 ? 5 : -5;
      d += ` Q${r1(x0 + ux * t0 - uy * s)} ${r1(y0 + uy * t0 + ux * s)} ${r1(x0 + ux * t1)} ${r1(y0 + uy * t1)}`;
      const lx = x0 + ux * t0 - uy * s * 1.6;
      const ly = y0 + uy * t0 + ux * s * 1.6;
      parts.push(<circle key={`${key}d${i}`} cx={r1(lx)} cy={r1(ly)} r={2} fill={i % 3 ? red : blue} />);
      parts.push(<path key={`${key}l${i}`} d={OLIVE} fill={c("#3f7d4a")} transform={`translate(${r1(x0 + ux * t1)} ${r1(y0 + uy * t1)}) rotate(${r1((Math.atan2(uy, ux) * 180) / Math.PI + (i % 2 ? 50 : -130))}) scale(0.55)`} />);
    }
    parts.push(<path key={`${key}v`} d={d} fill="none" stroke={p.gold} strokeWidth={1.4} />);
  };
  const m = band / 2 + 4;
  vine(x + m + 20, y + m, x + w - m - 20, y + m, "t");
  vine(x + m + 20, y + h - m, x + w - m - 20, y + h - m, "b");
  vine(x + m, y + m + 20, x + m, y + h - m - 20, "l");
  vine(x + w - m, y + m + 20, x + w - m, y + h - m - 20, "r");
  const corner = (cx: number, cy: number) => (
    <g key={`c${cx}${cy}`} transform={`translate(${r1(cx)} ${r1(cy)})`}>
      <circle r={14} fill={blue} stroke={p.gold} strokeWidth={2} />
      {[0, 90, 180, 270].map((d) => (
        <circle key={d} cx={r1(5 * Math.cos(rad(d)))} cy={r1(5 * Math.sin(rad(d)))} r={4.4} fill={red} stroke={p.gold} strokeWidth={0.8} />
      ))}
      <circle r={2.6} fill={p.gold} />
    </g>
  );
  const name = title.trim();
  // by code point, so a letter outside the basic plane isn't split in half
  const first = Array.from(name)[0] ?? "";
  const rest = name.slice(first.length);
  const restW = Math.min(w - 150, Math.max(10, rest.length * 15));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke={red} strokeWidth={2} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx={4} fill="none" stroke={p.gold} strokeWidth={3.5} />
      <rect x={x + band + 4} y={y + band + 4} width={w - 2 * band - 8} height={h - 2 * band - 8} rx={2} fill="none" stroke={blue} strokeWidth={1.2} />
      {parts}
      {corner(x + m, y + m)}
      {corner(x + w - m, y + m)}
      {corner(x + m, y + h - m)}
      {corner(x + w - m, y + h - m)}
      {name && (
        <g transform={`translate(${r1(x + w / 2)} ${r1(y + band + 36)})`}>
          <g transform={`translate(${r1(-(restW + 44) / 2)} 0)`}>
            <rect x={0} y={-30} width={40} height={40} fill={p.gold} stroke={red} strokeWidth={1.4} />
            <rect x={3} y={-27} width={34} height={34} fill={blue} />
            <text x={20} y={2} textAnchor="middle" fontSize={30} fontWeight={700} fontFamily="Georgia, 'Times New Roman', serif" fill={c("#fbe7a1")}>
              {first}
            </text>
            {rest && (
              <text x={46} y={0} fontSize={24} fontFamily="Georgia, 'Times New Roman', serif" fill={c("#2a1a10")} letterSpacing={1.5} {...(rest.length * 15 > restW ? { textLength: restW, lengthAdjust: "spacingAndGlyphs" } : {})}>
                {rest}
              </text>
            )}
          </g>
          <path d={`M${r1(-(restW + 44) / 2)} 16 H${r1((restW + 44) / 2)}`} stroke={red} strokeWidth={1} />
          <circle cx={0} cy={16} r={2.4} fill={p.gold} />
        </g>
      )}
    </g>
  );
}

/* ---------------- the whole garland ---------------- */

const GREY = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const y = Math.round(0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
  const v = Math.round(110 + (y / 255) * 90); // a narrow, quiet band of greys
  const h = v.toString(16).padStart(2, "0");
  return `#${h}${h}${h}`;
};
/** Bead colours for the reading story: one jewel tone per book, the same every time. */
const BEADS = ["#b3364a", "#26519c", "#3f8f5a", "#d4a017", "#7a4d8f", "#d9822b", "#5f8fc4", "#8e1f2c"];
const beadOf = (key: string) => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return BEADS[h % BEADS.length];
};
/** The special places where finds hang (from the outer ring, hanging down). */
const HOOKS_WREATH = [58, 122, 32, 148, 8, 172];
const HOOKS_ARCH = [235, 305, 205, 335, 262, 278];

export function GarlandArt({
  design,
  level,
  mono = false,
  editing = false,
  selected = null,
  onSlot,
  slotLabel,
  className = "",
  label,
  animate = false,
  books = [],
  centreLabel,
  svgRef,
  background,
}: {
  design: Design;
  /** The level it's shown at (how many places each ring has). */
  level: number;
  mono?: boolean;
  /** Show the empty places and let them be tapped. */
  editing?: boolean;
  selected?: number | null;
  onSlot?: (slot: number) => void;
  slotLabel?: (slot: number) => string;
  className?: string;
  /** For screen readers; without it the drawing is decorative. */
  label?: string;
  /** The moving light and the flicker (off for reduced motion and for the saved image). */
  animate?: boolean;
  /** Books studied from start to end, for the reading story beads. */
  books?: string[];
  /** The medallion's words (its verse reference). */
  centreLabel?: string;
  svgRef?: Ref<SVGSVGElement>;
  /** A solid background (the saved image). */
  background?: string;
}) {
  const uid = `ga${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const ids = { rim: `${uid}r`, shade: `${uid}d`, shine: `${uid}s`, pearl: `${uid}p`, glow: `${uid}g`, aura: `${uid}a`, sweep: `${uid}w`, sweep2: `${uid}v`, flame: `${uid}fl` };
  const c = mono ? GREY : (hex: string) => hex;
  const p: Paint = { c, gold: `url(#${ids.rim})`, goldDark: c("#7a520c"), shade: ids.shade, shine: ids.shine, pearl: ids.pearl, uid, animate: animate && !mono };
  const g = geometry(design.shape);
  const nOuter = outerSlotsAt(level);
  const nInner = innerSlotsAt(level);
  const gi = innerOf(g);
  const outerAngles = slotAngles(design.shape, nOuter);
  const innerAngles = slotAngles(design.shape, nInner, 0.5);
  const bySlot = new Map(design.items.map((it) => [it.slot, it]));
  const span = (geo: Geo) => 2 * Math.PI * geo.r * ((geo.to - geo.from) / 360);
  const scaleOuter = Math.max(0.62, Math.min(1.3, span(g) / Math.max(1, nOuter) / 40));
  const scaleInner = Math.max(0.55, Math.min(1, span(gi) / Math.max(1, nInner) / 40));
  const look = lookOf(design.strand);
  const prog = progression(level);
  const knot = design.shape === "knot";
  const key = (slot: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSlot?.(slot);
    }
  };
  const ends = g.closed ? [at(g, 90)] : [at(g, 180), at(g, 360)];
  const illum = design.illum && level >= MILESTONE.illum;
  const top = g.closed ? 0 : 84;
  const ground = g.closed ? 404 : 404;
  const hasStage = design.stand !== "none" || design.candles || design.flanks !== "none";

  // the display's bounds grow with what it holds
  let x0 = 0;
  let x1 = 400;
  let y0 = top;
  let y1 = g.closed ? 400 : 346;
  if (hasStage) y1 = Math.max(y1, ground + 30);
  if (design.flanks !== "none") {
    x0 = -64;
    x1 = 464;
  }
  if (design.lanterns) {
    x0 = Math.min(x0, -58);
    x1 = Math.max(x1, 458);
    y0 = Math.min(y0, top - 30);
  }
  if (design.crown !== "none") y0 = Math.min(y0, top - (design.crown === "halo" ? 44 : 48));
  const master = design.master && level >= MILESTONE.master;
  const name = design.title.trim();
  const pad = master ? 34 : 0;
  const box = { x: x0 - pad, y: y0 - pad - (master && name ? 66 : 0), w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad + (master && name ? 66 : 0) };
  // v2.1: the painted backdrop, in the gilded frame from level 50, across the whole page (inside the border) at 60
  const frameRect = { x: g.closed ? 10 : 8, y: g.closed ? 8 : top + 4, w: g.closed ? 380 : 384, h: g.closed ? 382 : 346 - top };
  const scene = design.backdrop !== "plain" && level >= MILESTONE.framedScene && !mono ? backdropOf(design.backdrop) : null;
  const sceneRect = !scene
    ? null
    : level >= MILESTONE.scene
      ? master
        ? { x: box.x + 22, y: box.y + 22 + (name ? 66 : 0), w: box.w - 44, h: box.h - 44 - (name ? 66 : 0) }
        : box
      : design.stand === "frame"
        ? frameRect
        : null;

  const slotNode = (slot: number, angle: number, geo: Geo, scale: number) => {
    const it = bySlot.get(slot);
    const pt = at(geo, angle);
    const tap = editing && onSlot;
    const piece = it ? pieceOf(it.piece) : undefined;
    return (
      <g
        key={slot}
        transform={`translate(${r1(pt.x)} ${r1(pt.y)})`}
        {...(tap ? { role: "button", tabIndex: 0, "aria-label": slotLabel ? slotLabel(slot) : `Place ${slot + 1}`, "aria-pressed": selected === slot, onClick: () => onSlot(slot), onKeyDown: key(slot), style: { cursor: "pointer" } } : {})}
      >
        {tap && <circle r={22} fill="#000000" fillOpacity={0} />}
        {it && piece ? (
          <g transform={`scale(${r1(scale * 100) / 100})`}>
            {/* a soft shadow below and to the right (the light comes from the upper left) */}
            <ellipse cx={1.5} cy={3} rx={11} ry={9.5} fill={`url(#${uid}sh)`} />
            <PieceShape it={it} angle={facing(geo, angle)} p={p} />
          </g>
        ) : editing ? (
          <circle r={9} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="3 3" className="text-faint" />
        ) : null}
        {editing && selected === slot && <circle r={21} fill="none" stroke="currentColor" strokeWidth={2.4} className="text-accent" />}
      </g>
    );
  };

  // the light moving along the vine: a bright band of a gradient, turned round the ring
  const sweepDefs = (id: string, geo: Geo) => {
    const spin = g.closed ? { from: `0 ${geo.cx} ${geo.cy}`, to: `360 ${geo.cx} ${geo.cy}` } : null;
    return (
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={geo.cx} y1={geo.cy} x2={geo.cx + geo.r + 4} y2={geo.cy} gradientTransform={`rotate(${g.closed ? -55 : 300} ${geo.cx} ${geo.cy})`}>
        <stop offset="0" stopColor="#fff7d6" stopOpacity={0} />
        <stop offset="0.72" stopColor="#fff7d6" stopOpacity={0} />
        <stop offset="1" stopColor="#fffbe8" stopOpacity={0.95} />
        {p.animate &&
          (spin ? (
            <animateTransform attributeName="gradientTransform" type="rotate" from={spin.from} to={spin.to} dur="11s" repeatCount="indefinite" />
          ) : (
            <animateTransform attributeName="gradientTransform" type="rotate" values={`185 ${geo.cx} ${geo.cy};355 ${geo.cx} ${geo.cy};185 ${geo.cx} ${geo.cy}`} dur="12s" repeatCount="indefinite" />
          ))}
      </linearGradient>
    );
  };
  const flecks = (geo: Geo, step: number) => {
    const out: ReactNode[] = [];
    let i = 0;
    for (let a = geo.from + 2; a < geo.to; a += step, i++) {
      const pt = at(geo, a, (i % 2 ? 1 : -1) * (look.w / 2 + 2.2));
      out.push(<path key={a} d="M0 -2.6 L1.8 0 L0 2.6 L-1.8 0Z" fill={p.gold} transform={`translate(${r1(pt.x)} ${r1(pt.y)}) rotate(${r1(a * 3)})`} />);
    }
    return out;
  };

  const storyBeads = () => {
    if (!design.story || !books.length) return null;
    const n = Math.min(books.length, 90);
    const from = g.closed ? 104 : g.from + 3;
    const to = g.closed ? 436 : g.to - 3;
    const out: ReactNode[] = [];
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n;
      const pt = at(g, a);
      out.push(
        <g key={books[i]} transform={`translate(${r1(pt.x)} ${r1(pt.y)})`}>
          <circle r={n > 50 ? 2.4 : 3.2} fill={c(beadOf(books[i]))} stroke="#000000" strokeOpacity={0.3} strokeWidth={0.5} />
          <circle cx={-0.8} cy={-0.9} r={0.9} fill="#ffffff" fillOpacity={0.6} />
        </g>,
      );
    }
    return <g>{out}</g>;
  };

  // v2.1 progression: gold beads along the inner edge of the strand, one more every couple of levels
  const goldBeads = () => {
    if (!prog.gold) return null;
    const from = g.closed ? 100 : g.from + 2;
    const to = g.closed ? 440 : g.to - 2;
    const out: ReactNode[] = [];
    for (let i = 0; i < prog.gold; i++) {
      const pt = at(g, from + ((to - from) * (i + 0.5)) / prog.gold, -(look.w * prog.strandWeight) / 2 - (knot ? 12 : 3));
      out.push(
        <g key={i} transform={`translate(${r1(pt.x)} ${r1(pt.y)})`}>
          <circle r={2.3} fill={p.gold} stroke={p.goldDark} strokeWidth={0.4} />
          <circle cx={-0.7} cy={-0.8} r={0.8} fill="#ffffff" fillOpacity={0.75} />
        </g>,
      );
    }
    return <g>{out}</g>;
  };
  const hooks = g.closed ? HOOKS_WREATH : HOOKS_ARCH;
  const findNodes = design.finds.map((id, i) => {
    const f = id ? findOf(id) : undefined;
    if (!f) return null;
    const a = hooks[i] ?? 90;
    const pt = at(g, a, g.closed ? 12 : -10);
    const len = g.closed ? 14 : 22;
    return (
      <g key={`find${i}`} transform={`translate(${r1(pt.x)} ${r1(pt.y)})`}>
        <path d={`M0 0 V${len}`} stroke={p.goldDark} strokeWidth={1} strokeDasharray="2 1.2" />
        <circle r={2} fill={p.gold} />
        <g transform={`translate(0 ${len + 13}) scale(0.95)`}>
          <FindOrnament f={f} c={c} uid={uid} />
        </g>
      </g>
    );
  });

  const centre = (() => {
    if (design.centre === "none" || level < MILESTONE.centre) return null;
    const cy = g.closed ? g.cy : g.cy - 52;
    const s = nInner ? (g.closed ? 0.9 : 0.78) : g.closed ? 1.25 : 0.95;
    return (
      <g transform={`translate(${g.cx} ${cy}) scale(${s})`}>
        <Centre kind={design.centre} label={centreLabel} p={p} />
      </g>
    );
  })();

  return (
    <svg
      ref={svgRef}
      viewBox={`${r1(box.x)} ${r1(box.y)} ${r1(box.w)} ${r1(box.h)}`}
      className={`block ${className}`}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true, focusable: "false" })}
    >
      <defs>
        <linearGradient id={ids.rim} x1="0.15" y1="0" x2="0.85" y2="1">
          {[
            ["0", "#fff4c7"],
            ["0.22", "#f1c94f"],
            ["0.45", "#a87412"],
            ["0.62", "#e9bc45"],
            ["0.8", "#fbe7a1"],
            ["1", "#8a5c0c"],
          ].map(([o, s]) => (
            <stop key={o} offset={o} stopColor={c(s)} />
          ))}
        </linearGradient>
        <linearGradient id={ids.shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.3} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
        </linearGradient>
        <radialGradient id={ids.shine} cx="0.36" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.42} />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.06} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </radialGradient>
        <radialGradient id={ids.pearl} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor={c("#e8e1d3")} />
          <stop offset="1" stopColor={c("#a89f90")} />
        </radialGradient>
        <radialGradient id={ids.glow} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.45" stopColor={c("#ffe6a0")} stopOpacity={0.55} />
          <stop offset="0.75" stopColor={c("#ffd36b")} stopOpacity={0.22} />
          <stop offset="1" stopColor={c("#ffd36b")} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={ids.aura} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" stopColor={c("#ffd36b")} stopOpacity={0} />
          <stop offset="0.72" stopColor={c("#ffd36b")} stopOpacity={0.42} />
          <stop offset="0.86" stopColor={c("#ffe6a0")} stopOpacity={0.18} />
          <stop offset="1" stopColor={c("#ffe6a0")} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={ids.flame} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c("#fff1b8")} stopOpacity={0.8} />
          <stop offset="0.5" stopColor={c("#ffcf6b")} stopOpacity={0.25} />
          <stop offset="1" stopColor={c("#ffcf6b")} stopOpacity={0} />
        </radialGradient>
        {/* v2.1 depth: the leaves' light, glass, the candles' roundness and the soft shadows */}
        <linearGradient id={`${uid}lf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.3} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id={`${uid}gl`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.08} />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
        </linearGradient>
        <linearGradient id={`${uid}cy`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.35} />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.22} />
        </linearGradient>
        <radialGradient id={`${uid}sh`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.3" stopColor="#000000" stopOpacity={0.17} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <StrandDefs look={look} p={p} />
        {illum && sweepDefs(ids.sweep, g)}
        {illum && nInner > 0 && sweepDefs(ids.sweep2, gi)}
        <FindDefs uid={uid} />
      </defs>
      {background && <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={background} />}
      {master && <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={6} fill={c("#f4ead2")} />}

      {/* v2.1: the painted backdrop */}
      {scene && sceneRect && <BackdropScene b={scene} rect={sceneRect} p={p} />}
      {design.stand === "frame" && scene && sceneRect && (
        <g>
          <rect x={frameRect.x} y={frameRect.y} width={frameRect.w} height={frameRect.h} rx={4} fill="none" stroke={p.gold} strokeWidth={5} />
          <rect x={frameRect.x + 3} y={frameRect.y + 3} width={frameRect.w - 6} height={frameRect.h - 6} rx={3} fill="none" stroke={p.goldDark} strokeOpacity={0.7} strokeWidth={0.8} />
        </g>
      )}
      {/* level 40's frame: a velvet backing inside a gilded frame */}
      {design.stand === "frame" && !sceneRect && (
        <g>
          <rect x={g.closed ? 10 : 8} y={g.closed ? 8 : top + 4} width={g.closed ? 380 : 384} height={g.closed ? 382 : 346 - top} rx={4} fill={c("#1f2f3d")} />
          <rect x={g.closed ? 10 : 8} y={g.closed ? 8 : top + 4} width={g.closed ? 380 : 384} height={g.closed ? 382 : 346 - top} rx={4} fill={`url(#${ids.shine})`} fillOpacity={0.35} />
        </g>
      )}
      {/* the stand: a column and plinth for the wreath, two posts for the arch */}
      {design.stand === "stand" && (
        <g>
          {g.closed ? (
            <path d={`M188 300 H212 L216 ${ground} H184Z`} fill={c("#6b4423")} stroke={c("#3b230f")} strokeWidth={1} />
          ) : (
            ends.map((e) => <rect key={e.x} x={r1(e.x - 7)} y={r1(e.y)} width={14} height={r1(ground - e.y)} fill={c("#6b4423")} stroke={c("#3b230f")} strokeWidth={1} />)
          )}
          <rect x={110} y={ground} width={180} height={12} rx={2} fill={c("#6b4423")} stroke={c("#3b230f")} strokeWidth={1} />
          <rect x={94} y={ground + 12} width={212} height={12} rx={2} fill={c("#5a381c")} stroke={c("#3b230f")} strokeWidth={1} />
          <path d={`M110 ${ground + 2} H290`} stroke={p.gold} strokeWidth={1.6} />
        </g>
      )}
      {design.stand === "frame" && hasStage && <rect x={-4} y={ground} width={408} height={10} rx={2} fill={c("#6b4423")} stroke={c("#3b230f")} strokeWidth={1} />}

      {/* light behind: the glow, and level 40's golden aura */}
      {design.glow && <circle cx={g.cx} cy={g.closed ? g.cy : g.cy - 40} r={g.closed ? 196 : 200} fill={`url(#${ids.glow})`} />}
      {illum && <circle cx={g.cx} cy={g.closed ? g.cy : g.cy - 30} r={g.closed ? 200 : 210} fill={`url(#${ids.aura})`} />}
      {design.crown === "halo" && <Halo g={g} p={p} />}

      {/* level 30: the plants at each side */}
      {design.flanks !== "none" && (
        <g>
          <g transform={`translate(-22 ${ground - 26})`}>
            <Flank kind={design.flanks} p={p} flip={false} />
          </g>
          <g transform={`translate(422 ${ground - 26})`}>
            <Flank kind={design.flanks} p={p} flip />
          </g>
        </g>
      )}

      {/* the strand, then the leaves on it */}
      <Strand g={g} strand={design.strand} craft={design.craft} p={p} scale={prog.strandWeight} knot={knot} density={prog.filigreeStep} />
      {nInner > 0 && <Strand g={gi} strand={design.strand} craft={design.craft} p={p} scale={0.8 * prog.strandWeight} knot={knot} density={prog.filigreeStep} />}
      {goldBeads()}
      {illum && (
        <g>
          <g>{flecks(g, 5)}</g>
          {nInner > 0 && <g>{flecks(gi, 7)}</g>}
        </g>
      )}
      <VineLeaves g={g} vine={design.vine} colour={colourHex(design.vineColour)} p={p} grow={prog.leafStep} size={prog.leafSize} />
      {nInner > 0 && <VineLeaves g={gi} vine={design.vine} colour={colourHex(design.vineColour)} p={p} sparse={1.6} grow={prog.leafStep} size={prog.leafSize} />}
      {illum && <path d={vinePath(g, 0, 0, 0)} fill="none" stroke={`url(#${ids.sweep})`} strokeWidth={look.w + 7} strokeLinecap="round" />}
      {illum && nInner > 0 && <path d={vinePath(gi, 0, 0, 0)} fill="none" stroke={`url(#${ids.sweep2})`} strokeWidth={look.w + 5} strokeLinecap="round" />}
      {storyBeads()}
      {/* the arch hangs from two little hooks */}
      {!g.closed && ends.map((e) => <circle key={e.x} cx={r1(e.x)} cy={r1(e.y)} r={4} fill="none" stroke={c(look.dark)} strokeWidth={2} />)}

      {centre}
      {/* the finds, hanging in their special places */}
      {findNodes}
      {/* the pieces, each in its place */}
      {outerAngles.map((a, i) => slotNode(i, a, g, scaleOuter))}
      {innerAngles.map((a, i) => slotNode(INNER_FIRST + i, a, gi, scaleInner))}
      {/* the ribbon: at the foot of the wreath, at both ends of the arch */}
      {design.ribbon !== "none" &&
        ends.map((e, i) => (
          <g key={e.x} transform={`translate(${r1(e.x)} ${r1(e.y + (g.closed ? 4 : 6))}) scale(${g.closed ? 1.15 : i ? -0.8 : 0.8} ${g.closed ? 1.15 : 0.8})`}>
            <Ribbon kind={design.ribbon} colour={colourHex(design.ribbonColour)} p={p} />
          </g>
        ))}

      {/* level 45: candles on the ground, two each side */}
      {design.candles &&
        [
          [48, 40, "1.9s"],
          [86, 58, "1.5s"],
          [314, 58, "1.7s"],
          [352, 40, "2.1s"],
        ].map(([x, h, dur]) => (
          <g key={x} transform={`translate(${x} ${ground})`}>
            <Candle h={h as number} p={p} dur={dur as string} />
          </g>
        ))}
      {/* level 50: lanterns hanging at the top corners */}
      {design.lanterns &&
        [-30, 430].map((x) => (
          <g key={x} transform={`translate(${x} ${y0})`}>
            <Lantern p={p} len={top - y0} />
          </g>
        ))}
      {/* level 55: the crown over the top */}
      {design.crown === "crown" && (
        <g transform={`translate(${g.cx} ${g.closed ? 34 : top + 22}) scale(0.9)`}>
          <Crown p={p} />
        </g>
      )}
      {/* level 60: the Masterwork border */}
      {master && <Masterwork box={box} title={name} p={p} />}
    </svg>
  );
}
