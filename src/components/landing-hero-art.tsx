/**
 * The small line drawings at the top of the new Articles and Study lab landing pages (hub 3f0f602e): calm, in the
 * theme's own colours (currentColor for the lines, the accent for the light), no pictures of people. Decorative only.
 */
const common = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/*
 * Articles (redrawn for hub e81cf735, my brother: "update little render of open book & rays"): an open book with rays
 * of light rising from its pages, each ray in one of the traditions' hues (one light, many traditions; the accent where
 * a palette has none), and a sprig of the page's vine growing from its cover. The rays lift a little on hover (CSS:
 * "Articles landing refresh", al-ray; not with reduced motion). Fixed numbers, so server and browser draw the same.
 */
const RAY_HUES = ["wine", "orange", "ochre", "green", "sky", "blue", "violet", "magenta", "olive"];
const RAYS = RAY_HUES.map((h, i) => {
  const n = RAY_HUES.length;
  const a = ((-162 + (i * 144) / (n - 1)) * Math.PI) / 180; // a fan from left to right, over the book
  const len = i % 2 ? 40 : 54;
  const w = i % 2 ? 2.6 : 3.6;
  const ox = 120;
  const oy = 60;
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  const [px, py] = [-dy, dx];
  const r = (v: number) => Math.round(v * 10) / 10;
  const p = (d: number, s: number) => `${r(ox + dx * d + px * s)} ${r(oy + dy * d + py * s)}`;
  return { hue: h, d: `M${p(14, -0.6)}L${p(len, -w)}L${p(len, w)}L${p(14, 0.6)}Z`, tip: { x: r(ox + dx * (len + 5)), y: r(oy + dy * (len + 5)) } };
});
const sprigLeaf = (x: number, y: number, a: number, s: number) => (
  <path
    transform={`translate(${x} ${y}) rotate(${a})`}
    d={`M0 0C${s * 0.28} ${-s * 0.44} ${s * 0.74} ${-s * 0.4} ${s} 0C${s * 0.72} ${s * 0.3} ${s * 0.3} ${s * 0.38} 0 0Z`}
    style={{ fill: "var(--vine-leaf)", stroke: "var(--vine)", strokeWidth: 0.8 }}
  />
);

export function BookLightArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 120" aria-hidden focusable="false" className={className}>
      {/* the glow behind the pages */}
      <circle cx="120" cy="62" r="30" fill="var(--accent)" opacity="0.08" />
      <circle cx="120" cy="62" r="16" fill="var(--accent)" opacity="0.1" />
      <g className="al-rays">
        {RAYS.map((r) => (
          <g key={r.hue} className="al-ray">
            <path d={r.d} style={{ fill: `var(--t-${r.hue}, var(--accent))`, opacity: 0.7 }} />
            <circle cx={r.tip.x} cy={r.tip.y} r="1.5" style={{ fill: `var(--t-${r.hue}, var(--accent))` }} />
          </g>
        ))}
      </g>
      {/* the vine, from the cover's corner */}
      <g {...common} style={{ stroke: "var(--vine)" }} strokeWidth="2">
        <path d="M54 106C44 108 34 104 30 96S18 86 12 90" />
        <path d="M12 90c-3 2-3 6 0 7s5-2 3-4" strokeWidth="1.4" />
      </g>
      {sprigLeaf(38, 104, 150, 12)}
      {sprigLeaf(26, 92, -120, 10)}
      {sprigLeaf(19, 88, 170, 9)}
      <g {...common} stroke="currentColor" strokeWidth="1.75" className="text-faint">
        {/* the two pages, curving from the spine, lit */}
        <path d="M120 66c-14-8-38-10-62-6v42c24-4 48-2 62 6" style={{ fill: "var(--panel)" }} />
        <path d="M120 66c14-8 38-10 62-6v42c-24-4-48-2-62 6" style={{ fill: "var(--panel)" }} />
        <path d="M120 66v42" />
        {/* the cover beneath */}
        <path d="M52 64v44c26-3 52 0 68 6 16-6 42-9 68-6V64" opacity="0.6" />
      </g>
      <g {...common} stroke="currentColor" strokeWidth="1" opacity="0.45" className="text-faint">
        <path d="M68 70c14-2 28-1 42 3M68 78c14-2 28-1 42 3M68 86c14-2 28-1 42 3M68 94c10-1 20-1 30 1" />
        <path d="M130 73c14-4 28-5 42-3M130 81c14-4 28-5 42-3M130 89c14-4 28-5 42-3M142 96c10-2 20-2 30-1" />
      </g>
    </svg>
  );
}

/** Study lab: a lens on a small stand over a bench, a few stars joined into a constellation above it. */
export function LabLensArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 120" aria-hidden focusable="false" className={className}>
      <g {...common} stroke="var(--accent)" strokeWidth="1" opacity="0.7">
        <path d="M150 18l22 10 20-14 18 16" strokeDasharray="2 4" />
        <path d="M172 28l-4 22" strokeDasharray="2 4" />
      </g>
      <g fill="var(--accent)">
        <circle cx="150" cy="18" r="2" />
        <circle cx="172" cy="28" r="2.4" />
        <circle cx="192" cy="14" r="1.8" />
        <circle cx="210" cy="30" r="2" />
        <circle cx="168" cy="50" r="1.6" />
        <circle cx="40" cy="24" r="1.2" opacity="0.6" />
        <circle cx="64" cy="12" r="1" opacity="0.6" />
      </g>
      <g {...common} stroke="currentColor" strokeWidth="1.75">
        {/* the bench */}
        <path d="M24 104h192" />
        <path d="M36 104v10M204 104v10" opacity="0.6" />
        {/* the lens on its stand, tilted up toward the stars */}
        <circle cx="118" cy="58" r="20" />
        <circle cx="118" cy="58" r="14" opacity="0.4" />
        <path d="M118 78v18M104 104l14-8 14 8" />
        {/* an open notebook and a small jar on the bench */}
        <path d="M44 100l18-6 18 6M62 94v6" />
        <path d="M168 104V86h18v18M166 86h22" />
      </g>
      <g {...common} stroke="var(--accent)" strokeWidth="1.25" opacity="0.8">
        <path d="M108 50c3-4 8-6 12-5" />
      </g>
    </svg>
  );
}
