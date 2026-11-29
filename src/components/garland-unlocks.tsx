"use client";
/** What each level opens in Garland (src/lib/garland.ts unlockTable, made from its lists), and the greyed garland a reader below level 5 sees. */
import { GarlandArt } from "./garland-art";
import { cleanDesign, EVERY_LEVEL, GARLAND_MIN_LEVEL, unlockTable } from "@/lib/garland";

const UNLOCKS = unlockTable();

export function UnlockTable({ level }: { level: number }) {
  return (
    <section aria-label="What unlocks at each level" className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">What unlocks at each level</h2>
      <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
        {UNLOCKS.map((u) => {
          const open = level >= u.level;
          return (
            <li key={u.level} className="flex gap-3 px-3 py-2.5">
              <span className={`w-14 shrink-0 text-sm font-semibold tabular-nums ${open ? "text-accent" : "text-faint"}`}>Lv {u.level}</span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm ${open ? "text-ink" : "text-muted"}`}>
                  {u.items.join(" · ")}
                  {open && <span className="sr-only"> (unlocked)</span>}
                </span>
              </span>
              <span aria-hidden className={`shrink-0 text-sm ${open ? "text-accent" : "text-faint"}`}>
                {open ? "✓" : "🔒"}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-faint">{EVERY_LEVEL}</p>
    </section>
  );
}

/** A sample garland, drawn in greys: what's waiting at level 5. */
export const SAMPLE = cleanDesign({
  vine: "olive",
  vineColour: "sage",
  items: [
    { slot: 0, piece: "leaf", colour: "forest" },
    { slot: 2, piece: "berry", colour: "berry" },
    { slot: 4, piece: "leaf", colour: "sage" },
    { slot: 5, piece: "berry", colour: "berry" },
    { slot: 7, piece: "leaf", colour: "forest" },
  ],
});

export function LockedGarland({ level }: { level: number }) {
  const left = GARLAND_MIN_LEVEL - level;
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-panel p-5 text-center">
        <GarlandArt design={SAMPLE} level={GARLAND_MIN_LEVEL} mono className="w-40" />
        <p className="font-serif text-xl font-semibold text-ink">Garland opens at level {GARLAND_MIN_LEVEL}</p>
        <p className="text-sm text-muted">
          You&apos;re level {level}, so {left === 1 ? "one more level" : `${left} more levels`} to go. Keep reading and studying: every level opens something new.
        </p>
      </div>
      <UnlockTable level={level} />
    </div>
  );
}
