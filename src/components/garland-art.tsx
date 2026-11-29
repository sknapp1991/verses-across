/**
 * The garland drawn as inline SVG (src/lib/garland.ts): a wreath or an arch of vine with places for pieces (leaves,
 * flowers, pinned verses, rare ornaments) and a ribbon. Every shape is a path, gilded with the same gradients as the
 * badge medals (issued-badge.tsx), so it looks the same in every browser. The colours are the artwork's own, so it
 * reads in light and dark themes; `mono` draws it in greys (a garland not yet unlocked).
 */
import { useId, type KeyboardEvent, type ReactNode } from "react";
import { colourHex, pieceOf, type Design, type GarlandItem } from "@/lib/garland";

const r1 = (n: number) => Math.round(n * 10) / 10;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Where the vine runs: a full circle, or the top half of one (the arch). Angles in degrees, SVG style (90 = down). */
function geometry(shape: string) {
  return shape === "arch" ? { cx: 200, cy: 300, r: 165, from: 180, to: 360, closed: false } : { cx: 200, cy: 196, r: 135, from: 0, to: 360, closed: true };
}
/** Each place on the vine: the wreath leaves a gap at the bottom for the ribbon; the arch spreads over its span. */
export function slotAngles(shape: string, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(shape === "arch" ? 180 + (180 * (i + 0.5)) / n : 110 + (320 * (i + 0.5)) / n);
  return out;
}
const at = (g: ReturnType<typeof geometry>, deg: number, dr = 0) => ({ x: g.cx + (g.r + dr) * Math.cos(rad(deg)), y: g.cy + (g.r + dr) * Math.sin(rad(deg)) });

function vinePath(g: ReturnType<typeof geometry>, wave: number, turns: number, phase: number) {
  let d = "";
  for (let a = g.from; a <= g.to + 0.01; a += 2) {
    const p = at(g, a, wave * Math.sin(rad(a * turns + phase)));
    d += `${d ? "L" : "M"}${r1(p.x)} ${r1(p.y)}`;
  }
  return g.closed ? d + "Z" : d;
}

type Paint = { c: (hex: string) => string; gold: string; goldDark: string; shade: string; shine: string; pearl: string };

/* ---------------- the small leaves along the vine ---------------- */

const OLIVE = "M0 0 C3 -4 3 -11 0 -15 C-3 -11 -3 -4 0 0Z";
const IVY = "M0 0 C-6 -2 -9 -8 -5 -10 C-6 -14 -2 -16 0 -13 C2 -16 6 -14 5 -10 C9 -8 6 -2 0 0Z";
const LAUREL = "M0 0 C4.5 -5 4.5 -13 0 -19 C-4.5 -13 -4.5 -5 0 0Z";

function VineLeaves({ g, vine, colour, p }: { g: ReturnType<typeof geometry>; vine: string; colour: string; p: Paint }) {
  const step = vine === "twine" ? 30 : g.closed ? 14 : 11;
  const shape = vine === "ivy" ? IVY : vine === "olive" ? OLIVE : LAUREL;
  const fill = vine === "gilded" ? p.gold : p.c(colour);
  const out: ReactNode[] = [];
  let i = 0;
  for (let a = g.from + step / 2; a < g.to; a += step, i++) {
    const pt = at(g, a);
    const rot = a + (i % 2 ? 135 : -135);
    out.push(
      <g key={a} transform={`translate(${r1(pt.x)} ${r1(pt.y)}) rotate(${r1(rot)}) scale(${vine === "twine" ? 0.8 : 1})`}>
        <path d={shape} fill={fill} stroke={vine === "gilded" ? p.goldDark : "#000000"} strokeOpacity={vine === "gilded" ? 0.8 : 0.18} strokeWidth={0.7} />
        {vine === "laurel" || vine === "gilded" ? <path d={LAUREL} fill={fill} transform="rotate(38) scale(0.8)" stroke="#000000" strokeOpacity={0.15} strokeWidth={0.7} /> : null}
      </g>,
    );
  }
  return <g>{out}</g>;
}

/* ---------------- the pieces ---------------- */

const LEAF_R = "M0 0 C7 -5 9 -16 4 -26 C-2 -18 -3 -8 0 0Z";
const LEAF_L = "M0 0 C-7 -5 -9 -16 -4 -26 C2 -18 3 -8 0 0Z";
const STAR = (() => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 6.2 : 15;
    const a = rad(-90 + i * 36);
    d += `${i ? "L" : "M"}${r1(r * Math.cos(a))} ${r1(r * Math.sin(a))}`;
  }
  return d + "Z";
})();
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

function PieceShape({ it, angle, p }: { it: GarlandItem; angle: number; p: Paint }) {
  const col = p.c(colourHex(it.colour));
  const dark = { stroke: "#000000", strokeOpacity: 0.25, strokeWidth: 0.8 };
  switch (it.piece) {
    case "leaf":
    case "gold-leaf": {
      const fill = it.piece === "gold-leaf" ? p.gold : col;
      return (
        <g transform={`rotate(${r1(angle + 90)})`}>
          <path d={LEAF_R} fill={fill} transform="rotate(24)" {...dark} />
          <path d={LEAF_L} fill={fill} transform="rotate(-24)" {...dark} />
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
          <path d={LEAF_R} fill={p.c("#3f7d4a")} transform={`rotate(${r1(angle + 60)}) scale(0.7)`} {...dark} />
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
          <circle r={5.5} fill={p.c("#f2c23a")} stroke={p.c("#9c6a10")} strokeWidth={0.9} />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d="M0 -16 C2 -12 1 -9 0 -7" fill="none" stroke={p.c("#3f7d4a")} strokeWidth={1.6} />
          <path d={LEAF_R} fill={p.c("#3f7d4a")} transform="translate(0 -13) rotate(70) scale(0.45)" />
          <path d="M-10 10 C-10 -2 -6 -8 0 -8 C6 -8 10 -2 10 10 L6.6 7 L3.3 10.5 L0 7 L-3.3 10.5 L-6.6 7 Z" fill={col} {...dark} />
          <path d="M-10 10 C-10 -2 -6 -8 0 -8 C6 -8 10 -2 10 10 L6.6 7 L3.3 10.5 L0 7 L-3.3 10.5 L-6.6 7 Z" fill={`url(#${p.shade})`} />
        </g>
      );
    case "rose":
      return (
        <g>
          <path d={LEAF_R} fill={p.c("#3f7d4a")} transform="rotate(120) scale(0.6)" {...dark} />
          <path d={LEAF_L} fill={p.c("#3f7d4a")} transform="rotate(-120) scale(0.6)" {...dark} />
          <circle r={11.5} fill={col} {...dark} />
          <circle r={11.5} fill={`url(#${p.shine})`} />
          <path d="M0 -2 C3 -2 3 2 0 2 C-4 2 -5 -4 0 -5 C6 -5 7 4 0 6.5 C-7 7 -10 -3 -4.5 -8 M4 -8.5 C9 -6 10 1 7 5" fill="none" stroke="#000000" strokeOpacity={0.3} strokeWidth={1.1} strokeLinecap="round" />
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
      return <path d={STAR} fill={p.gold} stroke={p.goldDark} strokeWidth={0.9} strokeLinejoin="round" />;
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

/* ---------------- the whole garland ---------------- */

const GREY = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const y = Math.round(0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
  const v = Math.round(110 + (y / 255) * 90); // a narrow, quiet band of greys
  const h = v.toString(16).padStart(2, "0");
  return `#${h}${h}${h}`;
};

export function GarlandArt({
  design,
  slots,
  mono = false,
  editing = false,
  selected = null,
  onSlot,
  slotLabel,
  className = "",
  label,
}: {
  design: Design;
  /** How many places the vine has (the level's count). */
  slots: number;
  mono?: boolean;
  /** Show the empty places and let them be tapped. */
  editing?: boolean;
  selected?: number | null;
  onSlot?: (slot: number) => void;
  slotLabel?: (slot: number) => string;
  className?: string;
  /** For screen readers; without it the drawing is decorative. */
  label?: string;
}) {
  const uid = `ga${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const ids = { rim: `${uid}r`, shade: `${uid}d`, shine: `${uid}s`, pearl: `${uid}p`, glow: `${uid}g` };
  const c = mono ? GREY : (hex: string) => hex;
  const p: Paint = { c, gold: `url(#${ids.rim})`, goldDark: c("#7a520c"), shade: ids.shade, shine: ids.shine, pearl: ids.pearl };
  const g = geometry(design.shape);
  const angles = slotAngles(design.shape, slots);
  const bySlot = new Map(design.items.map((it) => [it.slot, it]));
  const scale = Math.max(0.62, Math.min(1.3, (2 * Math.PI * g.r * ((g.to - g.from) / 360)) / Math.max(1, slots) / 40));
  const gilded = design.vine === "gilded";
  const stem = gilded ? p.gold : c(design.vine === "twine" ? "#8a6a45" : "#5b4a2f");
  const key = (slot: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSlot?.(slot);
    }
  };
  const ends = g.closed ? [at(g, 90)] : [at(g, 180), at(g, 360)];
  return (
    <svg viewBox="0 0 400 400" className={`block ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true, focusable: "false" })}>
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
      </defs>
      {design.glow && <circle cx={g.cx} cy={g.closed ? g.cy : g.cy - 40} r={g.closed ? 196 : 200} fill={`url(#${ids.glow})`} />}
      {/* the vine: a main strand and a second one twisting round it */}
      <path d={vinePath(g, 0, 0, 0)} fill="none" stroke={stem} strokeWidth={gilded ? 6 : 5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={vinePath(g, 5, 9, 0)} fill="none" stroke={stem} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={vinePath(g, -4, 7, 90)} fill="none" stroke={stem} strokeOpacity={0.85} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      {gilded && <path d={vinePath(g, -1.2, 0, 0)} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.1} strokeLinecap="round" />}
      <VineLeaves g={g} vine={design.vine} colour={colourHex(design.vineColour)} p={p} />
      {/* the arch hangs from two little hooks */}
      {!g.closed && ends.map((e) => <circle key={e.x} cx={r1(e.x)} cy={r1(e.y)} r={4} fill="none" stroke={stem} strokeWidth={2} />)}
      {/* the pieces, each in its place */}
      {angles.map((a, slot) => {
        const it = bySlot.get(slot);
        const pt = at(g, a);
        const tap = editing && onSlot;
        const piece = it ? pieceOf(it.piece) : undefined;
        return (
          <g
            key={slot}
            transform={`translate(${r1(pt.x)} ${r1(pt.y)})`}
            {...(tap
              ? { role: "button", tabIndex: 0, "aria-label": slotLabel ? slotLabel(slot) : `Place ${slot + 1}`, "aria-pressed": selected === slot, onClick: () => onSlot(slot), onKeyDown: key(slot), style: { cursor: "pointer" } }
              : {})}
          >
            {tap && <circle r={24} fill="#000000" fillOpacity={0} />}
            {it && piece ? (
              <g transform={`scale(${r1(scale * 100) / 100})`}>
                <PieceShape it={it} angle={a} p={p} />
              </g>
            ) : editing ? (
              <circle r={9} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="3 3" className="text-faint" />
            ) : null}
            {editing && selected === slot && <circle r={23} fill="none" stroke="currentColor" strokeWidth={2.4} className="text-accent" />}
          </g>
        );
      })}
      {/* the ribbon: at the foot of the wreath, at both ends of the arch */}
      {design.ribbon !== "none" &&
        ends.map((e, i) => (
          <g key={e.x} transform={`translate(${r1(e.x)} ${r1(e.y + (g.closed ? 4 : 6))}) scale(${g.closed ? 1.15 : i ? -0.8 : 0.8} ${g.closed ? 1.15 : 0.8})`}>
            <Ribbon kind={design.ribbon} colour={colourHex(design.ribbonColour)} p={p} />
          </g>
        ))}
    </svg>
  );
}
