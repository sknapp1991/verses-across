"use client";
/**
 * Simple mode is honest about what it leaves out (UX study, Dec 15): the things Advanced adds are shown, tagged
 * "Advanced", and a tap explains them in one inline line with Switch / Not now. Never a popup: it sits in the sheet.
 */

/** The small "Advanced" tag on an item Simple mode does not have. */
export const AdvancedTag = () => (
  <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide text-accent">Advanced</span>
);

export function AdvancedAsk({ onSwitch, onCancel }: { onSwitch: () => void; onCancel: () => void }) {
  return (
    <div role="group" aria-label="Switch to Advanced mode" className="space-y-2 rounded-lg border border-accent bg-accent-soft/50 p-3 text-sm">
      <p>
        This is part of Advanced mode: several translations side by side, and the Greek/Hebrew under each word. Switch to Advanced?
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onSwitch} className="min-h-10 rounded-lg border border-accent bg-accent px-4 text-sm font-medium text-accent-ink">
          Switch
        </button>
        <button type="button" onClick={onCancel} className="min-h-10 rounded-lg border border-line px-4 text-sm text-muted hover:text-ink">
          Not now
        </button>
      </div>
      <p className="text-xs text-faint">Nothing is lost. You can switch back anytime in Settings.</p>
    </div>
  );
}
