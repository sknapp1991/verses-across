"use client";
/**
 * "What to highlight?" (Dec 29, for beginners unsure what to highlight): an optional key
 * that names an idea for each of the five default colours (lib/study-note-examples.ts HIGHLIGHT_KEY). It only shows
 * text: it never changes a reader's colours, their choice or their saved highlights. On /study-notes it is a list; by
 * the highlighter (highlight-mode.tsx) it is a small "?" button that opens the same list.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { highlightColour } from "@/lib/study";
import { HIGHLIGHT_KEY, HIGHLIGHT_KEY_NOTE } from "@/lib/study-note-examples";

export function HighlightKeyList({ small = false }: { small?: boolean }) {
  return (
    <div className="space-y-2">
      <ul className={small ? "space-y-1.5 text-sm" : "space-y-2"}>
        {HIGHLIGHT_KEY.map((k) => (
          <li key={k.color} className="flex items-start gap-2">
            <span aria-hidden className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: highlightColour(k.color)?.dot }} />
            <span>
              <strong className="font-semibold text-ink">
                <span className="sr-only">{highlightColour(k.color)?.label}: </span>
                {k.what}
              </strong>{" "}
              <span className="text-muted">({k.example})</span>
            </span>
          </li>
        ))}
      </ul>
      <p className={small ? "text-xs text-muted" : "text-sm text-muted"}>{HIGHLIGHT_KEY_NOTE}</p>
    </div>
  );
}

/**
 * The "?" by the highlight colours: opens the key in a small card (Escape or a tap outside closes it). `up` (the phone
 * bubble): the card is placed from the bubble itself (the nearest positioned box: this wrapper is left static), at its
 * left edge and never wider than the screen, so it stays on screen however many colours sit before the "?".
 */
export function HighlightKeyButton({ size = "h-9 w-9", up = false }: { size?: string; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
  return (
    <span ref={box} className={up ? "" : "relative"}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="What to highlight? Ideas"
        title="What to highlight?"
        className={`flex ${size} items-center justify-center rounded-full border border-line text-sm font-semibold text-muted hover:border-faint hover:text-ink`}
      >
        ?
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="What to highlight"
          className={`absolute z-40 block w-[17rem] max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-panel p-3 text-left shadow-xl ${up ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2"}`}
        >
          <span className="mb-2 block font-semibold text-ink">What to highlight?</span>
          <HighlightKeyList small />
          <Link href="/study-notes" className="mt-2 inline-flex min-h-9 items-center text-sm text-accent underline underline-offset-2">
            More ideas for notes
          </Link>
        </div>
      )}
    </span>
  );
}
