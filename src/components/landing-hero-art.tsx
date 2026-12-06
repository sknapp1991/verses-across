/**
 * The small line drawings at the top of the new Articles and Study lab landing pages (hub 3f0f602e): calm, in the
 * theme's own colours (currentColor for the lines, the accent for the light), no pictures of people. Decorative only.
 */
const common = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Articles: an open book with soft rays of light rising from its pages. */
export function BookLightArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 120" aria-hidden focusable="false" className={className}>
      <g {...common} stroke="var(--accent)" strokeWidth="1.5" opacity="0.75">
        <path d="M120 52V14" />
        <path d="M108 54L92 22" />
        <path d="M132 54l16-32" />
        <path d="M98 60L70 36" />
        <path d="M142 60l28-24" />
        <circle cx="120" cy="10" r="1.6" fill="var(--accent)" stroke="none" />
        <circle cx="88" cy="16" r="1.2" fill="var(--accent)" stroke="none" />
        <circle cx="152" cy="16" r="1.2" fill="var(--accent)" stroke="none" />
      </g>
      <g {...common} stroke="currentColor" strokeWidth="1.75">
        {/* the two pages, curving from the spine */}
        <path d="M120 66c-14-8-38-10-62-6v42c24-4 48-2 62 6" />
        <path d="M120 66c14-8 38-10 62-6v42c-24-4-48-2-62 6" />
        <path d="M120 66v42" />
        {/* the cover beneath */}
        <path d="M52 64v44c26-3 52 0 68 6 16-6 42-9 68-6V64" opacity="0.6" />
      </g>
      <g {...common} stroke="currentColor" strokeWidth="1" opacity="0.45">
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
