"use client";
/**
 * Garland in Progress (my brother: "accessed [from the] progress tab, large clickable icon ... while under 5, shows as
 * grayed icon, showing what unlocks at each level"). From level 5 it opens the Garland page; below 5 it's drawn in
 * greys and opens the unlock table. Loaded only for a founder's device until launch (founder-gate.tsx GarlandSlot).
 * The founder's "see it as a level 3 reader" preview (garland.ts PREVIEW_KEY) shows here too.
 */
import Link from "next/link";
import { useState } from "react";
import { GarlandArt } from "./garland-art";
import { LockedGarland, SAMPLE } from "./garland-unlocks";
import { Modal } from "./modal";
import { xpForLevel } from "@/lib/achievements";
import { EMPTY, GARLAND_MIN_LEVEL, SAMPLE_FOUND, sampleDesign, shown, useGarland, type Design } from "@/lib/garland";
import { useFinds } from "@/lib/finds";
import { GARLAND_PATH } from "@/lib/private-lab";
import { closePanel } from "@/lib/ui-store";

/** Never dressed: every field as EMPTY has it and nothing hung (then a sample garland stands in). */
const untouched = (d: Design) =>
  !d.items.length &&
  !d.finds.some(Boolean) &&
  (Object.keys(EMPTY) as (keyof Design)[]).every((k) => k === "items" || k === "finds" || k === "seasons" || k === "at" || k === "v" || k === "centreRef" || d[k] === EMPTY[k]);

export function GarlandEntry({ level: real, xp: realXp }: { level: number; xp: number }) {
  const { design, preview } = useGarland();
  const found = useFinds();
  const [open, setOpen] = useState(false);
  const level = preview?.level ?? real;
  const locked = level < GARLAND_MIN_LEVEL;
  const art = (
    <span className="w-24 shrink-0">
      {locked ? (
        <GarlandArt design={SAMPLE} level={GARLAND_MIN_LEVEL} mono />
      ) : preview?.sample ? (
        <GarlandArt design={shown(sampleDesign(level, preview.backdrop), level, Number.MAX_SAFE_INTEGER, SAMPLE_FOUND).design} level={level} />
      ) : (
        <GarlandArt design={untouched(design) ? SAMPLE : shown(design, level, preview ? xpForLevel(level) : realXp, found).design} level={untouched(design) ? GARLAND_MIN_LEVEL : level} />
      )}
    </span>
  );
  const words = (
    <span className="min-w-0 flex-1 text-left">
      <span className={`block font-serif text-xl font-semibold ${locked ? "text-muted" : "text-ink"}`}>Garland</span>
      <span className="block text-sm text-muted">{locked ? `Opens at level ${GARLAND_MIN_LEVEL}. Tap to see what each level unlocks.` : "Dress it with your XP: leaves, flowers, ribbons and verses."}</span>
      {preview !== null && <span className="mt-0.5 block text-[11px] text-faint">{preview.sample ? `Preview: a sample at level ${preview.level}` : `Preview: as a level ${preview.level} reader`}</span>}
    </span>
  );
  const box = "flex min-h-24 w-full items-center gap-3 rounded-xl border border-line px-3 py-2";
  if (!locked)
    return (
      <Link href={GARLAND_PATH} onClick={() => closePanel("progress")} className={`${box} bg-raised hover:bg-panel`} aria-label="Garland: open your garland">
        {art}
        {words}
        <span aria-hidden className="text-accent">
          →
        </span>
      </Link>
    );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${box} bg-panel hover:bg-raised`} aria-label={`Garland: opens at level ${GARLAND_MIN_LEVEL}. See what each level unlocks`}>
        {art}
        {words}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} variant="card" label="Garland">
        {open && (
          <div className="space-y-4 p-5">
            <LockedGarland level={level} />
            <button type="button" onClick={() => setOpen(false)} className="min-h-11 w-full rounded-xl border border-line text-sm font-medium text-ink hover:bg-raised">
              Close
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}
