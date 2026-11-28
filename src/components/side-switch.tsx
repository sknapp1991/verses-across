"use client";
/**
 * The old Scriptures | Library switch (gone since the split into two sites, Skylar Nov 10), kept for now but unused.
 * The one-time pop-up about the split was removed (my brother, Nov 28): a quiet, dismissible card on the home page
 * (home-page.tsx, SisterCard) and a line at the bottom of the left list (sidebar.tsx) point to the sister site.
 */
import { chooseSide, SIDE_NAME, useSide, type Side } from "@/lib/side";

export function SideSwitch({ onChoose, className = "" }: { onChoose?: (side: Side) => void; className?: string }) {
  const side = useSide();
  return (
    <div role="radiogroup" aria-label="Verses Across (scriptures) or Library Across (books)" data-side-switch className={`inline-flex shrink-0 rounded-full border border-line bg-raised p-0.5 ${className}`}>
      {(["scriptures", "library"] as const).map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={side === s}
          onClick={() => {
            chooseSide(s);
            onChoose?.(s);
          }}
          className={`min-h-8 rounded-full px-3 text-sm font-medium transition-colors ${side === s ? "bg-accent text-accent-ink" : "text-muted hover:text-ink"}`}
        >
          {SIDE_NAME[s]}
        </button>
      ))}
    </div>
  );
}
