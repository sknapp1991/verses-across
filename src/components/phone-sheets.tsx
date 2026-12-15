"use client";
/**
 * Phone: Original words (Interlinear) and Commentary as docked two-position sheets, the same as Related verses
 * (snap-sheet.tsx): a low title bar so the book stays in view, or the full panel. Opened from the verse menu they start
 * open. Mounted by the reader (beside XrefPanel) so they sit over the text; wide screens keep them in the side dock.
 * Only one sheet is ever docked: opening one of these drops Related verses, and turning Related verses on closes these.
 */
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useMediaQuery, useSettings, WIDE_QUERY } from "@/lib/settings";
import { useCommentaryRef } from "@/lib/commentary-store";
import { closePanel, useUi } from "@/lib/ui-store";
import { InterlinearPanel, useInterlinearRef } from "./interlinear-panel";
import { SnapSheet } from "./snap-sheet";
import { closeXref } from "./xref-panel";

// (the same lazy chunk app-shell loads for the side dock: fetched only when Commentary first opens)
const CommentaryPanel = dynamic(() => import("./commentary-panel").then((m) => m.CommentaryPanel), {
  ssr: false,
  loading: () => <p className="px-3 py-3 text-sm text-muted">Loading…</p>,
});

export function PhoneSheets({ raised }: { raised: boolean }) {
  const { panel, shownAt } = useUi();
  const { xrefMode } = useSettings();
  const wide = useMediaQuery(WIDE_QUERY, true);
  const inter = useInterlinearRef();
  const comm = useCommentaryRef();
  const id = panel === "interlinear" || panel === "commentary" ? panel : null;

  // One docked sheet at a time: whichever was asked for last keeps the screen (shownAt counts the asks).
  useEffect(() => {
    if (wide || !id || !xrefMode) return;
    if ((shownAt[id] ?? 0) >= (shownAt.xref ?? 0)) closeXref();
    else closePanel();
  }, [wide, id, xrefMode, shownAt]);

  const at = (r: { book: string; chapter: number; verse: string } | null) => (r ? `${r.book}/${r.chapter}:${r.verse}` : "");
  return (
    <>
      <SnapSheet id="interlinear" label="Original words" shown={!wide && panel === "interlinear"} raised={raised} pulseKey={at(inter)} onClose={() => closePanel("interlinear")}>
        {({ peek, toggle }) => <InterlinearPanel phone peek={peek} onToggle={toggle} />}
      </SnapSheet>
      <SnapSheet id="commentary" label="Commentary" shown={!wide && panel === "commentary"} raised={raised} pulseKey={at(comm)} onClose={() => closePanel("commentary")}>
        {({ peek, toggle }) => <CommentaryPanel phone peek={peek} onToggle={toggle} />}
      </SnapSheet>
    </>
  );
}
