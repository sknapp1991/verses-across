"use client";
/** The "← Back to John 3:16" chip (src/lib/back-chip.ts): shown in the reader after a jump from a related verse. */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { clearBackChip, markBackChipArrived, useBackChip } from "@/lib/back-chip";
import { CloseIcon } from "./icons";

export function BackChip({ chapterKey }: { chapterKey: string }) {
  const chip = useBackChip();
  const router = useRouter();
  const here = !!chip && chip.dest === chapterKey;
  useEffect(() => {
    if (!chip) return;
    // First seen at the destination: armed. Gone from it again (next chapter, a menu link): the chip has done its job.
    if (here) markBackChipArrived();
    else if (chip.arrived) clearBackChip();
  }, [chip, here]);
  if (!chip || !here) return null;
  return (
    <div className="absolute left-1/2 top-[4.5rem] z-30 flex -translate-x-1/2 items-center rounded-full border border-line bg-panel shadow-lg desk:top-3">
      <button
        type="button"
        onClick={() => {
          clearBackChip();
          router.back(); // (the browser's own Back: returns to the exact verse, the panel still open)
        }}
        className="flex min-h-10 items-center gap-1 whitespace-nowrap rounded-l-full pl-3.5 pr-2 text-sm font-medium text-accent"
      >
        <span aria-hidden>←</span> Back to {chip.label}
      </button>
      <button type="button" onClick={clearBackChip} aria-label="Dismiss" className="flex h-10 w-9 items-center justify-center rounded-r-full text-faint hover:text-ink">
        <CloseIcon width={14} height={14} />
      </button>
    </div>
  );
}
