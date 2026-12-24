"use client";
/**
 * A version's note in the reader (the source, or the AI translation's disclaimer), which took 5-9 lines at the top
 * of each column (my brother, Nov 28). Now one line, cut short with "…", with More / Less to read it all, and an ×
 * to hide every version's note; the ⓘ beside the version's name brings them back. Hidden or shown is remembered on
 * this device (va-version-notes:v1) and applied before the first paint: the theme script (theme-script.ts) sets
 * html[data-notes="hidden"], and globals.css shows .version-note or .version-note-hidden from that, so a reader who
 * hid them never sees them appear and go. The "AI translation" label beside the name (VersionLabel in reader.tsx)
 * always stays, and with the notes hidden an AI version keeps one short line: "AI translation: may contain errors".
 */
import { useState } from "react";
import { CloseIcon } from "./icons";

const KEY = "va-version-notes:v1"; // "hidden" = every version's note hidden

function setHidden(v: boolean) {
  if (v) document.documentElement.setAttribute("data-notes", "hidden");
  else document.documentElement.removeAttribute("data-notes");
  try {
    if (v) localStorage.setItem(KEY, "hidden");
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: for this visit only */
  }
}

/** Keep a tap here from starting a column drag or a swipe. */
const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/** The note under a version's name: one line, More / Less, × hides every note. `name`: the version's name (for labels). */
export function VersionNote({ note, name, ai = false, boxed = false }: { note: string; name: string; ai?: boolean; boxed?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div data-no-swipe onPointerDown={stop} className={`version-note mt-0.5 flex items-start gap-0.5 text-xs font-normal leading-snug ${boxed ? "" : "text-faint"}`}>
        <p className={`min-w-0 flex-1 py-2 ${open ? "whitespace-pre-line" : "truncate"}`} title={open ? undefined : note}>
          {note}
        </p>
        <button
          type="button"
          onClick={(e) => (stop(e), setOpen(!open))}
          aria-expanded={open}
          aria-label={open ? `Less about ${name}` : `More about ${name}`}
          className="flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded px-1 text-[11px] font-medium text-accent hover:underline"
        >
          {open ? "Less" : "More"}
        </button>
        <button
          type="button"
          onClick={(e) => (stop(e), setHidden(true))}
          aria-label="Hide the versions' notes"
          title="Hide the versions' notes (the ⓘ beside a version's name shows them again)"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-faint hover:bg-raised hover:text-ink"
        >
          <CloseIcon width={12} height={12} />
        </button>
      </div>
      {ai && <p className="version-note-hidden mt-0.5 text-[11px] font-normal leading-snug text-faint">AI translation: may contain errors.</p>}
    </>
  );
}

/** ⓘ beside the version's name while the notes are hidden (CSS shows it then): shows them again. */
export function ShowNotesButton({ name }: { name: string }) {
  return (
    <button
      type="button"
      data-no-swipe
      onPointerDown={stop}
      onClick={(e) => (stop(e), setHidden(false))}
      aria-label={`Show the note about ${name}`}
      title="Show the versions' notes"
      className="version-note-hidden ml-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm leading-none text-faint hover:bg-raised hover:text-ink"
    >
      <span aria-hidden>ⓘ</span>
    </button>
  );
}
