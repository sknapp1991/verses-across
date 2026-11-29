"use client";
/**
 * A small garland on the reader's own card in a study group (Garland v2, item 7). Drawn on this device from the
 * reader's own saved design: nothing is added to the group's shared data, so other members don't see it (yet). Only
 * loaded where Garland is open (founder-gate.tsx GroupGarlandSlot), with a switch to hide it (va-garland-card:v1).
 */
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { GarlandArt } from "./garland-art";
import { useStats } from "./progress-panel";
import { levelOf, xpOf } from "@/lib/achievements";
import { useFinds } from "@/lib/finds";
import { GARLAND_MIN_LEVEL, shown, useGarland } from "@/lib/garland";
import { GARLAND_PATH } from "@/lib/private-lab";
import { closePanel } from "@/lib/ui-store";

const KEY = "va-garland-card:v1";
const EVENT = "va-garland-card";
const subscribe = (f: () => void) => {
  window.addEventListener(EVENT, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(EVENT, f);
    window.removeEventListener("storage", f);
  };
};
const hiddenNow = () => {
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
};
function setHidden(off: boolean) {
  try {
    if (off) localStorage.setItem(KEY, "off");
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function GarlandCard() {
  const stats = useStats();
  const xp = xpOf(stats);
  const level = levelOf(xp).level;
  const { design } = useGarland();
  const found = useFinds();
  const off = useSyncExternalStore(subscribe, hiddenNow, () => true);
  if (level < GARLAND_MIN_LEVEL) return null;
  if (off)
    return (
      <button type="button" onClick={() => setHidden(false)} className="mt-1 min-h-8 text-[11px] text-accent hover:underline">
        Show my garland here
      </button>
    );
  const s = shown(design, level, xp, found);
  return (
    <div className="mt-1 flex items-center gap-2">
      <Link href={GARLAND_PATH} onClick={() => closePanel("groups")} className="block w-14 shrink-0" aria-label="Your garland: open it">
        <GarlandArt design={s.design} level={level} />
      </Link>
      <p className="min-w-0 flex-1 text-[11px] text-faint">
        Your garland, level {level}. Only you see it here for now.{" "}
        <button type="button" onClick={() => setHidden(true)} className="min-h-8 text-accent hover:underline">
          Hide
        </button>
      </p>
    </div>
  );
}
