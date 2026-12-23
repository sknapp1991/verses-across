"use client";
/**
 * The Finds drawer on the Garland page (src/lib/finds.ts): every find, kept or not yet, with its rarity, name and line,
 * and the special places on the garland where kept ones hang. Loaded only when the drawer is first opened.
 */
import { FindArt } from "./find-art";
import { FINDS, RARITY, useFinds, type Find } from "@/lib/finds";
import { useStreakView } from "@/lib/settings";

const HOW: Record<Find["how"], string> = { milestone: "Milestones", world: "Along the way", secret: "Secrets" };

export function GarlandFinds({ hooks, hung, editable, onHang, onTakeDown }: { level: number; hooks: number; hung: string[]; editable: boolean; onHang: (id: string) => void; onTakeDown: (place: number) => void }) {
  const found = useFinds();
  // (Dec 22) with the streak Hidden, a streak find's hint doesn't name the streak
  const hideStreak = useStreakView() === "hidden";
  const full = hung.slice(0, hooks).every((f) => !!f);
  const groups: Find["how"][] = ["milestone", "world", "secret"];
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-faint">Special places ({hooks})</p>
        <ul className="flex flex-wrap gap-2">
          {Array.from({ length: hooks }, (_, i) => {
            const f = FINDS.find((x) => x.id === hung[i]);
            return (
              <li key={i} className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-raised px-2 py-1 text-sm">
                {f ? (
                  <>
                    <FindArt f={f} size={32} />
                    <span className="text-ink">{f.name}</span>
                    {editable && (
                      <button type="button" onClick={() => onTakeDown(i)} className="min-h-9 px-1 text-xs text-accent hover:underline" aria-label={`Take down ${f.name}`}>
                        Take down
                      </button>
                    )}
                  </>
                ) : (
                  <span className="px-1 text-faint">Place {i + 1}: empty</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {groups.map((how) => (
        <div key={how} className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">{HOW[how]}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {FINDS.filter((f) => f.how === how).map((f) => {
              const have = !!found[f.id];
              const on = hung.indexOf(f.id) >= 0;
              const r = RARITY[f.rarity];
              return (
                <li key={f.id} className="flex items-center gap-3 rounded-xl border border-line bg-raised p-2">
                  <FindArt f={f} size={44} hidden={!have} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">
                      {have ? f.name : "Not found yet"}{" "}
                      {have && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-muted">
                          <span aria-hidden className="inline-block h-2 w-2 rounded-full" style={{ background: r.hex }} />
                          {r.name}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted">{have ? f.line : hideStreak && /streak/i.test(f.hint) ? "Found along the way, as the days add up." : f.hint}</p>
                    {have && editable && (
                      <button
                        type="button"
                        disabled={!on && full}
                        onClick={() => (on ? onTakeDown(hung.indexOf(f.id)) : onHang(f.id))}
                        className="mt-1 min-h-9 text-xs font-medium text-accent hover:underline disabled:cursor-not-allowed disabled:text-faint disabled:no-underline"
                      >
                        {on ? "Take it down" : full ? "Every special place is full" : "Hang it"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="text-xs text-faint">Finds are kept on this device and, with a sync code, on your other devices. Each one is found once.</p>
    </div>
  );
}
