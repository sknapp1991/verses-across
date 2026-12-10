/**
 * The study trail's drawing pieces, shared by a path's trail map (study-trail.tsx) and the map of all paths
 * (study-paths-map.tsx): the worn path itself, smooth pebbles, cairns and the lamp, in the --trail-* colours
 * (globals.css). Polished after my brother's "it looks raggedy and janky" (hub 1f114941): a soft verge either side of a
 * clean band, small even footfalls, pebbles with a highlight and a shadow, and the number set in the middle.
 * All decoration: put them inside an aria-hidden <svg>.
 */
import type { Footfall } from "@/lib/trail-map";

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
 * `label` (the day number) sits in its middle, upright.
 */
export function Pebble({ x, y, rx, ry, rot = 0, lit, today = false, label }: { x: number; y: number; rx: number; ry: number; rot?: number; lit: boolean; today?: boolean; label?: string | number }) {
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
            fill: lit ? "var(--trail-lit)" : "var(--trail-stone)",
            stroke: lit || today ? "var(--trail-lit-edge)" : "var(--trail-stone-edge)",
            strokeWidth: today ? Math.max(1.4, rx * 0.15) : Math.max(0.6, rx * 0.075),
          }}
        />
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

/** A cairn of three stones, `s` its scale (1: about 32 across); amber when the week is done. */
export function Cairn({ x, y, lit, s = 1 }: { x: number; y: number; lit: boolean; s?: number }) {
  const stone = (cx: number, cy: number, rx: number, ry: number) => <Pebble x={x + cx * s} y={y + cy * s} rx={rx * s} ry={ry * s} lit={lit} />;
  return (
    <g>
      {stone(0, 7, 16, 7)}
      {stone(-1, -4, 11.5, 6)}
      {stone(1, -13, 7, 4.5)}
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
