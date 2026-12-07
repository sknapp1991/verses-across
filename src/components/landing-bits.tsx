"use client";
/**
 * Small pieces shared by the new Articles and Study lab landing pages (hub 3f0f602e): the progress ring,
 * the "New" tag, the "What's inside" line on a card, and the card's hover classes.
 * Safari 15.6: transforms, box-shadow and :focus-within only (no :has, no color-mix in our own CSS).
 */
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";

/**
 * A card that lifts a little and shows an accent edge on hover or keyboard focus inside it; still under
 * prefers-reduced-motion (the edge and shadow stay, the movement goes).
 */
export const LIVE_CARD =
  "group relative overflow-hidden rounded-2xl border border-line bg-panel shadow-sm transition duration-200 ease-out hover:-translate-y-0.5 hover:border-accent hover:shadow-lg focus-within:border-accent focus-within:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/** The accent edge on the card's left side (put first inside a LIVE_CARD). */
export function AccentEdge() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1 bg-accent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
    />
  );
}

/** A small ring showing how far through (0–1), with the percentage for screen readers. */
/** `unit`: what the percentage is of ("read" for an article, "done" for a badge). */
export function ProgressRing({ frac, size = 36, label, unit = "read" }: { frac: number; size?: number; label: string; unit?: string }) {
  const f = Math.max(0, Math.min(1, frac));
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const pct = Math.round(f * 100);
  return (
    <span role="img" aria-label={`${label}: ${pct}% ${unit}`} title={`${pct}% ${unit}`} className="inline-flex shrink-0 items-center justify-center rounded-full bg-panel" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(c * f).toFixed(2)} ${c.toFixed(2)}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * 0.28} fill="var(--ink)">
          {pct}
        </text>
      </svg>
    </span>
  );
}

export function NewTag() {
  return <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-paper">New</span>;
}

/**
 * "What's inside": a button that opens a few more lines under a card (above the card's whole-card link, so it can be
 * tapped on its own). Keyboard and screen reader friendly (aria-expanded, aria-controls).
 */
export function WhatsInside({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="relative z-10">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-xs font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
      >
        What&rsquo;s inside
        <span aria-hidden className={`inline-block transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div id={id} hidden={!open} className="space-y-1.5 pb-1 text-xs leading-relaxed">
        {children}
      </div>
    </div>
  );
}

/** A left-rail item on desktop, a chip in a sideways-scrolling row below 1024px. */
export const RAIL_ITEM =
  "flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none lg:w-full lg:shrink lg:rounded-xl lg:px-3 lg:py-2";
export const railItemState = (on: boolean) => (on ? "border-accent bg-accent-soft text-ink" : "border-line bg-panel text-ink hover:border-accent lg:border-transparent lg:bg-transparent lg:hover:bg-panel");

/**
 * The pill under a landing's title that goes to the other landing (hub 21f5c6fa): "Study lab: hands-on tools for going
 * deeper →" on Articles, "Articles: essays that read across traditions →" on the Study lab (src/lib/cross-links.ts).
 */
export function CrossLink({ href, name, line }: { href: string; name: string; line: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl border border-line bg-panel px-4 py-2 text-sm shadow-sm outline-none transition duration-200 hover:border-accent hover:shadow-md focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
    >
      <span className="min-w-0">
        <span className="font-semibold text-ink">{name}:</span> {line}
      </span>
      <span aria-hidden className="shrink-0 text-accent transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none">
        →
      </span>
    </Link>
  );
}
