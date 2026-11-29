/**
 * The finds' ornaments (src/lib/finds.ts), drawn as SVG around (0, 0) at about 14 units across, inside a frame that
 * shows the rarity: a plain ring (common), a ring with four dots (uncommon), a double ring (rare), a gold ring with
 * rays (legendary). Artwork colours only (they read in both themes). `c` maps a colour (greys for a locked look).
 */
import { useId, type ReactNode } from "react";
import { RARITY, type Find } from "@/lib/finds";

const r1 = (n: number) => Math.round(n * 10) / 10;
const ink = { stroke: "#000000", strokeOpacity: 0.3, strokeWidth: 0.7 };

function Shape({ f, c, shine }: { f: Find; c: (hex: string) => string; shine: string }) {
  const a = c(f.art.a);
  const b = c(f.art.b);
  const gloss = <ellipse cx={-3} cy={-3.5} rx={2.6} ry={1.8} fill="#ffffff" fillOpacity={0.6} transform="rotate(-30 -3 -3.5)" />;
  switch (f.art.shape) {
    case "bead":
      return (
        <g>
          <circle r={8} fill={a} {...ink} />
          <circle r={8} fill={`url(#${shine})`} />
          <path d="M-8 0 H8" stroke={b} strokeWidth={1.2} strokeOpacity={0.7} />
          {gloss}
        </g>
      );
    case "pearl":
      return (
        <g>
          <circle r={8} fill={a} {...ink} />
          <circle r={8} fill={`url(#${shine})`} />
          <circle cx={-2.6} cy={-2.8} r={2.4} fill={b} fillOpacity={0.9} />
          <circle cx={2.8} cy={3} r={1.1} fill={c("#d4a017")} fillOpacity={0.5} />
        </g>
      );
    case "drop":
      return (
        <g>
          <path d="M0 -10 C5 -3 8 1 8 4.5 C8 9 4.5 11 0 11 C-4.5 11 -8 9 -8 4.5 C-8 1 -5 -3 0 -10Z" fill={a} {...ink} />
          <path d="M0 -10 C5 -3 8 1 8 4.5 C8 9 4.5 11 0 11 C-4.5 11 -8 9 -8 4.5 C-8 1 -5 -3 0 -10Z" fill={`url(#${shine})`} />
          <path d="M-3.5 2 C-3.5 -1 -2 -3 -0.5 -5" fill="none" stroke={b} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      );
    case "coin":
      return (
        <g>
          <circle r={9} fill={a} {...ink} />
          <circle r={7} fill="none" stroke={b} strokeWidth={0.9} />
          <circle r={4.6} fill="none" stroke={b} strokeWidth={0.7} />
          <circle r={2.2} fill="none" stroke={b} strokeWidth={0.6} />
          <circle r={9} fill={`url(#${shine})`} />
        </g>
      );
    case "star": {
      let d = "";
      for (let i = 0; i < 16; i++) {
        const rr = i % 2 ? 4 : i % 4 ? 8 : 11;
        const t = ((-90 + i * 22.5) * Math.PI) / 180;
        d += `${i ? "L" : "M"}${r1(rr * Math.cos(t))} ${r1(rr * Math.sin(t))}`;
      }
      return (
        <g>
          <path d={d + "Z"} fill={a} stroke={c("#7a520c")} strokeWidth={0.7} strokeLinejoin="round" />
          <circle r={3} fill={b} />
        </g>
      );
    }
    case "shell":
      return (
        <g>
          <path d="M0 10 C-6 9 -10 4 -10 -1 C-10 -6 -6 -10 0 -10 C6 -10 10 -6 10 -1 C10 4 6 9 0 10Z" fill={a} {...ink} />
          <path d="M0 -8 V8" stroke={b} strokeWidth={1.4} />
          {[-6, -3.5, 3.5, 6].map((x) => (
            <path key={x} d={`M${x} ${-5 + Math.abs(x) / 3} L${x * 0.25} 0 L${x} ${5 - Math.abs(x) / 3}`} fill="none" stroke={b} strokeWidth={0.7} />
          ))}
          <circle r={10} fill={`url(#${shine})`} fillOpacity={0.6} />
        </g>
      );
    case "feather":
      return (
        <g transform="rotate(-25)">
          <path d="M0 -12 C6 -7 6 4 0 12 C-6 4 -6 -7 0 -12Z" fill={a} {...ink} />
          <path d="M0 -12 C6 -7 6 4 0 12" fill={b} fillOpacity={0.6} />
          <path d="M0 -11 V13" stroke={c("#3a2a1a")} strokeWidth={0.9} />
          {[-6, -2, 2, 6].map((y) => (
            <path key={y} d={`M0 ${y} L-4 ${y - 3} M0 ${y + 1} L4 ${y - 2}`} stroke={c("#3a2a1a")} strokeOpacity={0.45} strokeWidth={0.6} />
          ))}
        </g>
      );
    case "egg":
      return (
        <g>
          <path d="M0 -11 C6 -11 8 0 8 3 C8 8 4.5 11 0 11 C-4.5 11 -8 8 -8 3 C-8 0 -6 -11 0 -11Z" fill={a} {...ink} />
          {[
            [-3, -3],
            [2, 1],
            [-1, 5],
            [4, -5],
            [-4, 2],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={0.8} fill={b} />
          ))}
          {gloss}
        </g>
      );
    case "acorn":
      return (
        <g>
          <path d="M-6 -1 C-6 7 -2 11 0 12 C2 11 6 7 6 -1Z" fill={b} {...ink} />
          <path d="M-8 -1 C-8 -7 8 -7 8 -1Z" fill={a} {...ink} />
          <path d="M-6 -3 H6 M-5 -5 H5" stroke="#000000" strokeOpacity={0.25} strokeWidth={0.6} />
          <path d="M0 -6 C0 -9 1 -10 2 -11" fill="none" stroke={a} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
    case "cone":
      return (
        <g>
          <path d="M0 -11 C6 -8 8 0 6 6 C4 10 -4 10 -6 6 C-8 0 -6 -8 0 -11Z" fill={a} {...ink} />
          {[-6, -2, 2, 6].map((y, i) => (
            <path key={y} d={`M${-5 + i * 0.3} ${y} Q0 ${y + 3} ${5 - i * 0.3} ${y}`} fill="none" stroke={b} strokeWidth={1.1} />
          ))}
          <path d="M-2 -11 C-4 -14 -6 -13 -7 -15 M2 -11 C4 -14 6 -13 7 -15" stroke={b} strokeWidth={1.2} fill="none" />
        </g>
      );
    case "key":
      return (
        <g transform="rotate(-35)">
          <circle cx={0} cy={-6} r={4.6} fill="none" stroke={a} strokeWidth={2.6} />
          <circle cx={0} cy={-6} r={4.6} fill="none" stroke={b} strokeWidth={0.8} />
          <path d="M0 -1.4 V11 M0 6 H4 M0 9 H3" stroke={a} strokeWidth={2.4} strokeLinecap="square" />
          <path d="M0 -1.4 V11" stroke={b} strokeWidth={0.7} />
        </g>
      );
    case "lamp":
      return (
        <g>
          <path d="M0 -12 C3 -8 2 -5 0 -4 C-2 -5 -3 -8 0 -12Z" fill={b} />
          <path d="M-10 2 C-10 -2 -4 -3 0 -3 C5 -3 9 -2 11 -5 C11 0 8 6 0 6 C-6 6 -10 5 -10 2Z" fill={a} {...ink} />
          <path d="M-4 6 L-5 9 H5 L4 6" fill={a} {...ink} />
        </g>
      );
    case "rings":
      return (
        <g fill="none" strokeWidth={2}>
          <circle cx={-4} cy={-2} r={5} stroke={a} />
          <circle cx={4} cy={-2} r={5} stroke={b} />
          <circle cx={0} cy={4.5} r={5} stroke={c("#d4a017")} />
        </g>
      );
    case "sunrise":
      return (
        <g>
          <circle r={9.5} fill={a} />
          <path d="M-8 3 A8 8 0 0 1 8 3Z" fill={b} />
          {[-60, -30, 0, 30, 60].map((d) => (
            <path key={d} d="M0 -5 V-8.5" stroke={b} strokeWidth={1.2} strokeLinecap="round" transform={`translate(0 3) rotate(${d})`} />
          ))}
          <path d="M-9 3.5 H9 M-6 6 H6" stroke={c("#7a4d8f")} strokeWidth={0.9} strokeLinecap="round" />
        </g>
      );
    case "knot":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M-8 0 C-8 -9 8 -9 8 0 C8 9 -8 9 -8 0Z M0 -8 C9 -8 9 8 0 8 C-9 8 -9 -8 0 -8Z" stroke={a} strokeWidth={2.4} />
          <path d="M-8 0 C-8 -9 8 -9 8 0 C8 9 -8 9 -8 0Z M0 -8 C9 -8 9 8 0 8 C-9 8 -9 -8 0 -8Z" stroke={b} strokeWidth={0.8} />
        </g>
      );
    case "scroll":
      return (
        <g>
          <rect x={-7} y={-8} width={14} height={16} fill={b} {...ink} />
          <rect x={-9} y={-10} width={18} height={3.4} rx={1.7} fill={a} {...ink} />
          <rect x={-9} y={6.6} width={18} height={3.4} rx={1.7} fill={a} {...ink} />
          <path d="M-4.5 -3 H4.5 M-4.5 0 H4.5 M-4.5 3 H2" stroke={c("#5a4a3a")} strokeWidth={0.8} />
        </g>
      );
    case "quill":
      return (
        <g transform="rotate(30)">
          <path d="M0 -13 C7 -8 5 3 0 9 C-3 3 -4 -7 0 -13Z" fill={a} {...ink} />
          <path d="M0 -12 C1 -2 0.5 6 0 12" fill="none" stroke={b} strokeWidth={1} />
          <path d="M-0.6 9 L0 13 L0.6 9" fill={c("#2a2a2a")} />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d="M-8 6 C-8 -4 -5 -9 0 -9 C5 -9 8 -4 8 6 L10 8 H-10Z" fill={a} {...ink} />
          <path d="M-8 6 C-8 -4 -5 -9 0 -9 C5 -9 8 -4 8 6 L10 8 H-10Z" fill={`url(#${shine})`} />
          <circle cy={10} r={2} fill={b} />
          <path d="M-4 -2 C-4 -5 -2 -6 0 -6" fill="none" stroke={b} strokeWidth={1.1} />
        </g>
      );
    case "compass":
      return (
        <g>
          <circle r={9.5} fill={a} {...ink} />
          <circle r={7.6} fill={c("#f6ead0")} />
          <path d="M0 -7 L2 0 L0 7 L-2 0Z" fill={b} stroke={a} strokeWidth={0.5} />
          <path d="M-7 0 L0 -1.6 L7 0 L0 1.6Z" fill={c("#5a6b7d")} />
          <circle r={1.1} fill={a} />
        </g>
      );
    case "moon":
      return (
        <g>
          <path d="M3 -10 A10 10 0 1 0 3 10 A8 8 0 1 1 3 -10Z" fill={a} {...ink} />
          <circle cx={-4} cy={-2} r={1.2} fill={b} fillOpacity={0.5} />
          <circle cx={-3} cy={4} r={0.9} fill={b} fillOpacity={0.5} />
        </g>
      );
    case "clasp":
      return (
        <g>
          <rect x={-9} y={-6} width={18} height={12} rx={2} fill={a} {...ink} />
          <rect x={-6.5} y={-3.5} width={13} height={7} rx={1} fill="none" stroke={b} strokeWidth={1} />
          <circle r={2.2} fill={b} />
          <path d="M9 -2 H12 V2 H9" fill="none" stroke={a} strokeWidth={1.6} />
        </g>
      );
    case "flower":
      return (
        <g>
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cy={-5.4} rx={3.6} ry={5.4} fill={a} transform={`rotate(${d})`} {...ink} />
          ))}
          <circle r={2.6} fill={b} />
        </g>
      );
    case "stone":
      return (
        <g>
          <path d="M-9 1 C-9 -5 -3 -8 2 -7.5 C7 -7 10 -3 9.5 2 C9 7 4 9 -1 8.5 C-6 8 -9 5 -9 1Z" fill={a} {...ink} />
          <path d="M-5 -3 C-2 -5 2 -5 4 -4" fill="none" stroke={b} strokeWidth={1.1} strokeLinecap="round" />
        </g>
      );
    case "glass":
      return (
        <g>
          <path d="M-8 -3 L-3 -9 L5 -8 L9 -1 L6 7 L-2 9 L-8 4Z" fill={a} stroke={b} strokeWidth={0.9} strokeLinejoin="round" />
          <path d="M-3 -9 L0 -1 L9 -1 M0 -1 L-2 9 M0 -1 L-8 4" fill="none" stroke={b} strokeOpacity={0.8} strokeWidth={0.6} />
          <path d="M-5 -3 L-2.5 -6" stroke="#ffffff" strokeOpacity={0.8} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

/** The ornament in its rarity frame, around (0, 0); about 30 units across. */
export function FindOrnament({ f, c = (h) => h, uid }: { f: Find; c?: (hex: string) => string; uid: string }) {
  const rim = c(RARITY[f.rarity].hex);
  const frame: ReactNode[] = [<circle key="bg" r={13.5} fill={c("#fbf6ea")} stroke={rim} strokeWidth={1.6} />];
  if (f.rarity === "uncommon") for (const d of [0, 90, 180, 270]) frame.push(<circle key={d} cx={r1(13.5 * Math.cos((d * Math.PI) / 180))} cy={r1(13.5 * Math.sin((d * Math.PI) / 180))} r={1.8} fill={rim} />);
  if (f.rarity === "rare") frame.push(<circle key="in" r={11.6} fill="none" stroke={rim} strokeWidth={0.8} />);
  if (f.rarity === "legendary") {
    for (let i = 0; i < 12; i++) {
      const t = (i * 30 * Math.PI) / 180;
      frame.unshift(<path key={`ray${i}`} d={`M${r1(14 * Math.cos(t))} ${r1(14 * Math.sin(t))} L${r1(18.5 * Math.cos(t))} ${r1(18.5 * Math.sin(t))}`} stroke={rim} strokeWidth={1.6} strokeLinecap="round" />);
    }
    frame.push(<circle key="in" r={11.6} fill="none" stroke={rim} strokeWidth={0.6} strokeDasharray="1 1.4" />);
  }
  return (
    <g>
      {frame}
      <g transform="scale(0.95)">
        <Shape f={f} c={c} shine={`${uid}fs`} />
      </g>
    </g>
  );
}

/** The gradient every ornament's shine uses (once per SVG). */
export function FindDefs({ uid }: { uid: string }) {
  return (
    <radialGradient id={`${uid}fs`} cx="0.36" cy="0.3" r="0.75">
      <stop offset="0" stopColor="#ffffff" stopOpacity={0.45} />
      <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.06} />
      <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
    </radialGradient>
  );
}

/** One find on its own (the Finds drawer, the toast). `hidden`: not found yet, drawn as a grey silhouette. */
export function FindArt({ f, size = 48, hidden = false, className = "" }: { f: Find; size?: number; hidden?: boolean; className?: string }) {
  const uid = `fa${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const grey = () => "#b9b4aa";
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} className={`block shrink-0 ${className}`} aria-hidden focusable="false">
      <defs>
        <FindDefs uid={uid} />
      </defs>
      {hidden ? (
        <g>
          <circle r={13.5} fill="none" stroke="#b9b4aa" strokeWidth={1.4} strokeDasharray="2 2" />
          <text y={5} textAnchor="middle" fontSize={14} fontFamily="Georgia, serif" fill={grey()}>
            ?
          </text>
        </g>
      ) : (
        <FindOrnament f={f} uid={uid} />
      )}
    </svg>
  );
}
