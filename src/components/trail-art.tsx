/**
 * The study trail's drawing pieces, shared by a path's trail map (study-trail.tsx) and the map of all paths
 * (the old converging map, study-paths-map.tsx, now study-world-map.tsx): the worn path itself, smooth pebbles, cairns and the lamp, in the --trail-* colours
 * (globals.css). Polished after my brother's "it looks raggedy and janky" (hub 1f114941): a soft verge either side of a
 * clean band, small even footfalls, pebbles with a highlight and a shadow, and the number set in the middle.
 * All decoration: put them inside an aria-hidden <svg>.
 */
import type { ReactNode } from "react";
import { seeded, type Footfall } from "@/lib/trail-map";

/** The amber glow (a radial gradient) the lit stones, cairns and the lamp share; `id` must be unique on the page. */
export function GlowDef({ id }: { id: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" style={{ stopColor: "var(--trail-glow)", stopOpacity: 0.85 }} />
      <stop offset="0.55" style={{ stopColor: "var(--trail-glow)", stopOpacity: 0.3 }} />
      <stop offset="1" style={{ stopColor: "var(--trail-glow)", stopOpacity: 0 }} />
    </radialGradient>
  );
}

/** The path: a soft verge, a clean band, and footfalls along it; `lit`: the whole path walked (an amber thread). */
export function TrailBand({ d, prints, band, lit = false }: { d: string; prints: Footfall[]; band: number; lit?: boolean }) {
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const fr = Math.max(1.2, band * 0.16);
  return (
    <g>
      <path d={d} style={{ ...line, stroke: "var(--trail-earth)", strokeWidth: band * 2.1, strokeOpacity: 0.28 }} />
      <path d={d} style={{ ...line, stroke: "var(--trail-earth)", strokeWidth: band, strokeOpacity: 0.95 }} />
      <g style={{ fill: "var(--trail-dust)", fillOpacity: 0.55 }}>
        {prints.map((f, i) => (
          <ellipse key={i} cx={f.x} cy={f.y} rx={fr * 1.35} ry={fr * 0.85} transform={`rotate(${f.a} ${f.x} ${f.y})`} />
        ))}
      </g>
      {lit && <path d={d} style={{ ...line, stroke: "var(--trail-lit)", strokeWidth: Math.max(1.5, band * 0.28), strokeOpacity: 0.75 }} />}
    </g>
  );
}

/**
 * A smooth pebble: a turned ellipse with a soft shadow under it and a highlight on its upper left; amber when `lit`.
 * `label` (the day number) sits in its middle, upright. `worn`: a few faint specks and a fine line, from this seed, so
 * each stone looks weathered and no two alike. `fill`: another stone colour (the cairns' grey).
 */
export function Pebble({
  x,
  y,
  rx,
  ry,
  rot = 0,
  lit,
  today = false,
  label,
  worn,
  fill,
}: {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot?: number;
  lit: boolean;
  today?: boolean;
  label?: string | number;
  worn?: number;
  fill?: string;
}) {
  const r = (k: number) => seeded((worn ?? 0) * 97 + k);
  return (
    <g>
      <g transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
        <ellipse cx={x} cy={y + ry * 0.16} rx={rx} ry={ry} style={{ fill: "var(--trail-shade)" }} />
        <ellipse
          cx={x}
          cy={y}
          rx={rx}
          ry={ry}
          style={{
            fill: lit ? "var(--trail-lit)" : (fill ?? "var(--trail-stone)"),
            stroke: lit || today ? "var(--trail-lit-edge)" : "var(--trail-stone-edge)",
            strokeWidth: today ? Math.max(1.4, rx * 0.15) : Math.max(0.6, rx * 0.075),
          }}
        />
        {worn !== undefined && (
          <g style={{ fill: lit ? "var(--trail-lit-edge)" : "var(--trail-stone-edge)", opacity: 0.32 }}>
            {[0, 1, 2].map((k) => (
              <circle key={k} cx={x + (r(k) - 0.5) * rx * 1.2} cy={y + (0.15 + r(k + 5) * 0.45) * ry} r={Math.max(0.45, rx * 0.04)} />
            ))}
            <path
              d={`M${x + rx * (0.2 + r(9) * 0.3)} ${y + ry * 0.55} q${rx * 0.12} ${-ry * 0.25} ${rx * 0.32} ${-ry * 0.32}`}
              style={{ fill: "none", stroke: lit ? "var(--trail-lit-edge)" : "var(--trail-stone-edge)", strokeWidth: 0.6, strokeLinecap: "round" }}
            />
          </g>
        )}
        <ellipse cx={x - rx * 0.3} cy={y - ry * 0.4} rx={rx * 0.46} ry={ry * 0.26} style={{ fill: "var(--trail-shine)" }} />
      </g>
      {label !== undefined && (
        <text
          x={x}
          y={y}
          dy="0.35em"
          textAnchor="middle"
          style={{ fontSize: Math.round(ry * 0.95), fontWeight: 650, fontVariantNumeric: "tabular-nums", fill: lit ? "#4a3108" : "var(--trail-ink)" }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * A cairn: four stacked stones in the cairns' grey (each with its shadow, highlight and wear), a shadow on the ground
 * and a tuft of grass and moss at its foot; `s` its scale (1: about 34 across); amber when the week is done.
 */
export function Cairn({ x, y, lit, s = 1 }: { x: number; y: number; lit: boolean; s?: number }) {
  const stone = (cx: number, cy: number, rx: number, ry: number, rot: number, k: number) => (
    <Pebble x={x + cx * s} y={y + cy * s} rx={rx * s} ry={ry * s} rot={rot} lit={lit} worn={s >= 0.6 ? k : undefined} fill="var(--trail-cairn)" />
  );
  const blade = { fill: "none", stroke: "var(--trail-leaf)", strokeWidth: 1.1 * s, strokeLinecap: "round" } as const;
  return (
    <g>
      <ellipse cx={x} cy={y + 14 * s} rx={20 * s} ry={4 * s} style={{ fill: "var(--trail-shade)" }} />
      {stone(0, 8, 17, 7, -3, 11)}
      {stone(-1.5, -2.5, 13, 6, 4, 12)}
      {stone(1, -11.5, 9.5, 5, -5, 13)}
      {stone(-0.5, -18.5, 5.5, 3.4, 6, 14)}
      {/* moss on the bottom stone's shoulder, and grass at its foot */}
      <ellipse cx={x - 9 * s} cy={y + 4.5 * s} rx={5 * s} ry={1.8 * s} style={{ fill: "var(--trail-leaf)", opacity: lit ? 0.35 : 0.55 }} />
      {s >= 0.6 && (
        <g style={blade}>
          <path d={`M${x - 15 * s} ${y + 14 * s} q${-1 * s} ${-5 * s} ${-4 * s} ${-8 * s}`} />
          <path d={`M${x - 13 * s} ${y + 14 * s} q${0.5 * s} ${-6 * s} ${2 * s} ${-9 * s}`} />
          <path d={`M${x - 11 * s} ${y + 14 * s} q${1 * s} ${-3 * s} ${3.5 * s} ${-5 * s}`} />
          <path d={`M${x + 14 * s} ${y + 14 * s} q${1 * s} ${-4 * s} ${4 * s} ${-6 * s}`} />
          <path d={`M${x + 16 * s} ${y + 14 * s} q${0 * s} ${-4 * s} ${-1.5 * s} ${-7 * s}`} />
        </g>
      )}
    </g>
  );
}

/** The lamp ("Thy word is a lamp unto my feet"): a small lantern in its glow, `s` its scale (1: about 12 across). */
export function Lamp({ x, y, glow, s = 1 }: { x: number; y: number; glow: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={16} fill={`url(#${glow})`} />
      {/* handle, cap, glass, flame */}
      <path d="M-3.5 -9.5 A3.5 3.5 0 0 1 3.5 -9.5" style={{ fill: "none", stroke: "var(--trail-lit-edge)", strokeWidth: 1.3, strokeLinecap: "round" }} />
      <path d="M-5.5 -6 H5.5 L4 -8.5 H-4 Z" style={{ fill: "var(--trail-lit-edge)" }} />
      <rect x={-5} y={-6} width={10} height={11} rx={2} style={{ fill: "var(--trail-lit)", stroke: "var(--trail-lit-edge)", strokeWidth: 1.1 }} />
      <path d="M-5.5 5 H5.5 L4.5 7 H-4.5 Z" style={{ fill: "var(--trail-lit-edge)" }} />
      <path d="M0 -3.6 C1.8 -1.2 1.8 1.4 0 2.6 C-1.8 1.4 -1.8 -1.2 0 -3.6 Z" fill="#fff6d2" />
    </g>
  );
}

/* ---------------- plants on the verge (flora, hub 1f114941) ---------------- */

const LEAF = { fill: "var(--trail-leaf)", stroke: "var(--trail-leaf-edge)", strokeWidth: 0.6, strokeLinejoin: "round" } as const;
const STEM = { fill: "none", stroke: "var(--trail-leaf-edge)", strokeWidth: 1.1, strokeLinecap: "round" } as const;
const WOOD = { fill: "none", stroke: "var(--trail-dust)", strokeWidth: 1.4, strokeLinecap: "round" } as const;
const BLOOM = { fill: "var(--trail-bloom)", stroke: "var(--trail-stone-edge)", strokeWidth: 0.45 } as const;
const FRUIT = { fill: "var(--trail-fruit)" } as const;

/** A narrow leaf from (x, y), `len` long, turned `a` degrees from straight up. */
const leaf = (x: number, y: number, len: number, w: number, a: number, k: number | string) => (
  <path key={k} d={`M0 0 Q${w / 2} ${-len / 2} 0 ${-len} Q${-w / 2} ${-len / 2} 0 0Z`} transform={`translate(${x} ${y}) rotate(${a})`} style={LEAF} />
);
/** A five-petalled blossom at (x, y). */
const blossom = (x: number, y: number, r: number, k: number | string) => (
  <g key={k}>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      return <circle key={i} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={r} style={BLOOM} />;
    })}
    <circle cx={x} cy={y} r={r * 0.5} style={FRUIT} />
  </g>
);

/** Each plant, drawn around its foot at (0, 0), about 26 high and 24 wide. */
const PLANTS: Record<string, ReactNode> = {
  olive: (
    <>
      <path d="M0 0 C1 -8 3 -15 5 -25" style={WOOD} />
      {[
        [1, -6, -55],
        [1.4, -9, 48],
        [2.4, -13, -58],
        [3, -16, 44],
        [3.8, -19.5, -48],
        [4.4, -22, 36],
        [5, -25, 4],
      ].map(([x, y, a], i) => leaf(x, y, 8, 2.6, a, i))}
      <ellipse cx={-1.6} cy={-12} rx={1.5} ry={2} style={FRUIT} />
      <ellipse cx={7.4} cy={-17.5} rx={1.5} ry={2} style={FRUIT} />
    </>
  ),
  fig: (
    <>
      <path d="M0 0 Q1 -6 0 -11" style={WOOD} />
      <path
        d="M0 -11 C-4 -11 -9 -13 -10 -17 C-11 -20 -8 -21 -7 -19 C-9 -24 -6 -28 -3 -26 C-2 -30 2 -30 3 -26 C6 -28 9 -24 7 -19 C8 -21 11 -20 10 -17 C9 -13 4 -11 0 -11Z"
        style={LEAF}
      />
      <path d="M0 -11 V-27 M0 -13 L-7 -19 M0 -13 L7 -19" style={{ ...STEM, strokeWidth: 0.6 }} />
      <path d="M5 -10 C8 -9 8.5 -4 5.5 -3 C2.5 -4 2.5 -9 5 -10Z" style={FRUIT} />
    </>
  ),
  vine: (
    <>
      <path d="M0 0 C-3 -6 3 -10 0 -16 C-2 -20 1 -23 3 -24" style={WOOD} />
      <path
        d="M-1 -13 C-3 -13 -6 -14 -7 -16.5 C-7.6 -18.5 -5.6 -19 -5 -18 C-6.2 -21 -4.2 -23.5 -2.2 -22 C-1.6 -24.5 1 -24.5 1.6 -22 C3.4 -23 5 -21 4 -18.6 C4.6 -19.6 6.6 -19 6 -16.6 C5 -14 2 -13 -1 -13Z"
        transform="translate(-4 2)"
        style={LEAF}
      />
      {[
        [5, -12],
        [7.4, -12],
        [4, -9.8],
        [6.3, -9.8],
        [8.5, -9.8],
        [5.2, -7.6],
        [7.4, -7.6],
        [6.3, -5.4],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.25} style={FRUIT} />
      ))}
      <path d="M3 -24 c2 0 3 -2 1.5 -3 c-1 -0.5 -1.5 0.5 -0.5 1" style={{ ...STEM, strokeWidth: 0.7 }} />
    </>
  ),
  wheat: (
    <>
      {["M0 0 Q-1 -12 -4 -21", "M0 0 Q0 -13 1 -25", "M0 0 Q1 -11 5 -20"].map((d) => (
        <path key={d} d={d} style={{ ...WOOD, strokeWidth: 0.9 }} />
      ))}
      <path d="M0 -2 Q-5 -7 -8 -9" style={STEM} />
      {[
        [-4, -21, -14],
        [1, -25, 2],
        [5, -20, 18],
      ].map(([x, y, a], j) => (
        <g key={j} transform={`translate(${x} ${y}) rotate(${a})`} style={{ fill: "var(--trail-lit-edge)" }}>
          {[0, 2.3, 4.6].map((dy) => (
            <g key={dy}>
              <ellipse cx={-1.1} cy={dy} rx={0.9} ry={1.7} transform={`rotate(-25 -1.1 ${dy})`} />
              <ellipse cx={1.1} cy={dy} rx={0.9} ry={1.7} transform={`rotate(25 1.1 ${dy})`} />
            </g>
          ))}
          <path d="M0 -1 V-5" style={{ fill: "none", stroke: "var(--trail-lit-edge)", strokeWidth: 0.5 }} />
        </g>
      ))}
    </>
  ),
  hyssop: (
    <>
      {[
        [-7, -17],
        [-3.5, -22],
        [0, -24],
        [3.5, -21],
        [7, -16],
      ].map(([x, y], i) => (
        <g key={i}>
          <path d={`M0 0 Q${x * 0.3} ${y * 0.5} ${x} ${y}`} style={{ ...STEM, strokeWidth: 0.8 }} />
          {leaf(x * 0.35, y * 0.45, 3.4, 1.6, -40, "a")}
          {leaf(x * 0.45, y * 0.6, 3.4, 1.6, 40, "b")}
          {[
            [0, 0],
            [-1.2, 1.4],
            [1.2, 1.4],
          ].map(([dx, dy], k) => (
            <circle key={k} cx={x + dx} cy={y + dy} r={1.05} style={BLOOM} />
          ))}
        </g>
      ))}
    </>
  ),
  cedar: (
    <>
      <path d="M0 1 V-24" style={{ ...WOOD, strokeWidth: 1.7 }} />
      {[
        [-6, 11.5, 2.8],
        [-11.5, 9.5, 2.6],
        [-17, 7, 2.3],
        [-21.5, 4.6, 2],
        [-25, 2.2, 1.6],
      ].map(([y, rx, ry]) => (
        <ellipse key={y} cx={0} cy={y} rx={rx} ry={ry} style={LEAF} />
      ))}
    </>
  ),
  almond: (
    <>
      <path d="M0 0 C-1 -8 2 -14 0 -24 M1 -12 L7 -18 M0.5 -7 L-5 -12" style={WOOD} />
      {blossom(0, -24, 1.7, 1)}
      {blossom(7, -18, 1.7, 2)}
      {blossom(-5, -12.5, 1.5, 3)}
      {blossom(2.6, -15, 1.3, 4)}
    </>
  ),
  acacia: (
    <>
      <path d="M0 0 L0 -11 M0 -10 L-5 -17 M0 -11 L5 -18 M0 -11 L0 -18" style={WOOD} />
      <path d="M-12 -18 Q-6 -25 0 -24.5 Q6 -25 12 -18 Q0 -16 -12 -18Z" style={LEAF} />
    </>
  ),
  reed: (
    <>
      {["M-4 0 Q-5 -12 -8 -20", "M2 0 Q3 -12 6 -21", "M5 0 Q6 -8 9 -14", "M-6 0 Q-8 -6 -11 -9"].map((d) => (
        <path key={d} d={d} style={STEM} />
      ))}
      <path d="M-1 0 Q-1 -12 -2 -21" style={{ ...STEM, strokeWidth: 1.2 }} />
      <g style={{ ...STEM, strokeWidth: 0.6 }}>
        {[
          [-7, -25],
          [-4.5, -26.5],
          [-2, -27],
          [0.6, -26.4],
          [3, -24.6],
        ].map(([x, y]) => (
          <path key={x} d={`M-2 -21 L${x} ${y}`} />
        ))}
      </g>
    </>
  ),
  mustard: (
    <>
      <path d="M0 0 Q0 -10 0 -22 M0 -10 Q-4 -14 -6 -19 M0 -14 Q4 -17 6 -22" style={STEM} />
      {leaf(-1, -2, 7, 4, -55, "a")}
      {leaf(1, -3, 6, 3.4, 50, "b")}
      {[
        [0, -23],
        [-6, -20],
        [6, -23],
        [-1.4, -21.4],
        [1.4, -21.8],
        [-7, -18.6],
        [5, -21.4],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.15} style={{ fill: "var(--trail-lit)", stroke: "var(--trail-lit-edge)", strokeWidth: 0.4 }} />
      ))}
    </>
  ),
  palm: (
    <>
      <path d="M0 0 Q-1 -10 2 -18" style={{ ...WOOD, strokeWidth: 2.4 }} />
      <path d="M-1.3 -4 h2.4 M-1 -8 h2.4 M-0.3 -12 h2.4 M0.6 -15.5 h2.4" style={{ ...WOOD, stroke: "var(--trail-stone-edge)", strokeWidth: 0.5 }} />
      {["M2 -18 Q-5 -22 -10 -16", "M2 -18 Q-3 -25 -8 -25", "M2 -18 Q4 -27 9 -25", "M2 -18 Q9 -22 12 -15", "M2 -18 Q2 -26 0 -27"].map((d) => (
        <path key={d} d={d} style={{ ...STEM, stroke: "var(--trail-leaf)", strokeWidth: 2 }} />
      ))}
      <circle cx={3.4} cy={-15.6} r={1.1} style={FRUIT} />
      <circle cx={1.6} cy={-15} r={1.1} style={FRUIT} />
    </>
  ),
  lotus: (
    <>
      <path d="M-12 0.5 Q0 -1.5 12 0.5" style={{ fill: "none", stroke: "var(--trail-stone-edge)", strokeWidth: 0.7, strokeLinecap: "round" }} />
      <path d="M6 -1 m-5 0 a5 1.7 0 1 0 10 0 a5 1.7 0 1 0 -10 0 M6 -1 L9 -2.2" style={LEAF} />
      <path d="M-2 0 Q-2 -5 -2 -9" style={STEM} />
      <path d="M-2 -9 Q-10 -11 -9.5 -18 Q-4.5 -15 -2 -9Z M-2 -9 Q6 -11 5.5 -18 Q0.5 -15 -2 -9Z" style={BLOOM} />
      <path d="M-2 -9 Q-6.5 -13.5 -2 -23 Q2.5 -13.5 -2 -9Z" style={BLOOM} />
    </>
  ),
  bodhi: (
    <>
      <path d="M0 0 Q-1 -5 0 -9" style={WOOD} />
      <path d="M0 -9 C-3 -11 -9 -10 -9 -15 C-9 -20 -3 -22 0 -28 C3 -22 9 -20 9 -15 C9 -10 3 -11 0 -9Z" style={LEAF} />
      <path d="M0 -9 V-26 M0 -13 L-5 -16 M0 -13 L5 -16 M0 -17 L-4 -20 M0 -17 L4 -20" style={{ ...STEM, strokeWidth: 0.5 }} />
    </>
  ),
  carob: (
    <>
      <path d="M0 0 Q2 -12 1 -24" style={WOOD} />
      {[
        [1.4, -10, -70],
        [1.8, -12, 70],
        [1.6, -17, -65],
        [1.4, -19, 65],
        [1, -24, 0],
      ].map(([x, y, a], i) => leaf(x, y, 6, 4, a, i))}
      <path d="M0.6 -6 q-5 1 -8.5 6 M1 -7 q-3 3 -3.6 8" style={{ fill: "none", stroke: "var(--trail-ink)", strokeWidth: 1.9, strokeLinecap: "round" }} />
    </>
  ),
  gourd: (
    <>
      <path d="M-11 0 Q-4 -6 0 -6 Q6 -6 8 -12 Q9 -15 7 -16" style={STEM} />
      <path d="M-2 -8 C-11 -9 -12 -21 -5 -24 C-2 -25 1 -23 1 -21 C3 -24 9 -23 9 -17 C9 -11 3 -9 -2 -8Z" style={LEAF} />
      <path d="M-2 -8 L-3 -21 M-2 -9 L5 -18" style={{ ...STEM, strokeWidth: 0.5 }} />
      <path d="M7 -9 C5 -9 5 -6.5 6 -5.6 C3 -4.6 3 0 7 0 C11 0 11 -4.6 8 -5.6 C9 -6.5 9 -9 7 -9Z" style={{ ...LEAF, fill: "var(--trail-bloom)" }} />
    </>
  ),
};

/** The plant ids that have a drawing (any other id gets a plain sprig). */
export const DRAWN_PLANTS = Object.keys(PLANTS);

/** A plant whose foot is at (x, y): `s` its scale, `flip` mirrored. Decoration: inside an aria-hidden <svg>. */
export function PlantArt({ id, x, y, s = 1, flip = false }: { id: string; x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={0.6} rx={7.5} ry={1.6} style={{ fill: "var(--trail-shade)" }} />
      {PLANTS[id] ?? (
        <>
          <path d="M0 0 Q0 -10 1 -20" style={STEM} />
          {leaf(0.3, -8, 7, 3, -50, "a")}
          {leaf(0.6, -13, 7, 3, 50, "b")}
        </>
      )}
    </g>
  );
}
