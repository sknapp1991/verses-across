/**
 * The art at the top of the Articles landing (the paintings fan and the volumes' spectrum, below) and the Study lab's
 * small line drawing (hub 3f0f602e): calm, in the theme's own colours. Decorative only.
 */
import type { CSSProperties } from "react";

const common = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/*
 * Articles (hub e81cf735 round 2, my brother: "Update the main articles header and render to be better aligned with
 * the redesign of study lab. but in its own uniqueness"): the Study lab has lenses; Articles has its own paintings,
 * fanned like pages in a hand, newest in front, each edged in its volume's colour; and under the name the ten volumes'
 * colours as a spectrum. Fixed positions (CSS: "Articles landing refresh", al-fan*), so server and browser draw the
 * same. The fan opens a little wider on hover (not with reduced motion). Decorative only: every article is linked below.
 */
export type FanPainting = { src: string; volume: number };

/** Where each painting sits in the fan, from the back left to the back right; the newest is in the middle, in front. */
const FAN = [
  { r: -15, x: -64, z: 1 },
  { r: -7.5, x: -33, z: 3 },
  { r: 0, x: 0, z: 5 },
  { r: 7.5, x: 33, z: 4 },
  { r: 15, x: 64, z: 2 },
];
/** The order the paintings take their places: newest in the middle, then alternately left and right. */
const FAN_ORDER = [2, 1, 3, 0, 4];

export function ArticlesFanArt({ paintings, className = "" }: { paintings: FanPainting[]; className?: string }) {
  const placed = paintings.slice(0, FAN.length).map((p, i) => ({ p, at: FAN[FAN_ORDER[i]] }));
  return (
    <div aria-hidden className={`al-fan ${className}`}>
      <span className="al-fan-glow" />
      {placed.map(({ p, at }) => (
        <span
          key={p.src}
          className={`al-fan-card al-hue-${p.volume}`}
          style={{ "--r": `${at.r}deg`, "--x": `${at.x}%`, zIndex: at.z } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp */}
          <img src={p.src} alt="" decoding="async" />
        </span>
      ))}
    </div>
  );
}

/** The ten volumes' colours in a row (the colours of the cards' dots and the "By volume" bands). Decorative. */
export function VolumeSpectrum({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`al-spectrum ${className}`}>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
        <span key={n} className={`al-hue-${n}`} />
      ))}
    </span>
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
