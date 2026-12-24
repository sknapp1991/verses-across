"use client";
/**
 * Interactive verse pieces shared by Column and Stacked views.
 *
 * Verse box (the verse number): tap = small box (favorite, study later, highlight, listen…), double-tap = study
 * later, long-press / right-click = full menu.
 * Verse text: tap = highlight (in highlight mode) / read aloud from here (player open) / menu;
 *             double-tap a word = search for it.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { removeItem, type StudyItem, type StudyKind } from "@/lib/study";
import { toast } from "@/lib/ui-store";
import { readerInk, useSettings } from "@/lib/settings";
import type { Verse } from "@/lib/schema";
import { versePieces } from "@/lib/verse-lines";
import { ClockIcon, NoteIcon, StarIcon, TrashIcon } from "./icons";
import { useTapGestures, type TapPoint } from "./use-gestures";

/** The id of the one hidden how-to the verse numbers point to (rendered by VerseQuick, once per reader). */
export const VERSE_BOX_HELP_ID = "verse-box-help";
export const VERSE_BOX_HELP = "Opens favorite, study later, highlight, listen and note. Long-press or right-click for all options.";

export type Marks = Partial<Record<StudyKind, StudyItem>>;

/**
 * The verse handlers. The reader keeps this object the same from render to render (its handlers read the latest
 * state), so a tap that changes one verse doesn't re-render every verse of a long chapter; each verse's marks come
 * in as a prop (`m`) instead.
 */
export type VerseActions = {
  boxTap: (v: string, rect: DOMRect | undefined) => void;
  boxDouble: (v: string) => void;
  openMenu: (v: string, focus?: "note") => void;
  textTap: (v: string, version: string, p: TapPoint) => void;
  textDouble: (p: TapPoint, version: string) => void;
};

export const VerseCtx = createContext<VerseActions | null>(null);
const useVerse = () => useContext(VerseCtx)!;

export function VerseBox({ v, label, size = "md", m }: { v: string; label: string; size?: "sm" | "md"; m?: Marks }) {
  const a = useVerse();
  const el = useRef<HTMLButtonElement>(null);
  const keyAt = useRef(0);
  const upAt = useRef(0);
  // The how-to hint (VERSE_BOX_HELP) is said once, on the page's first verse number only, not on every verse
  useEffect(() => {
    const b = el.current;
    if (b && document.querySelector("[data-verse-box]") === b) b.setAttribute("aria-describedby", VERSE_BOX_HELP_ID);
  }, []);
  const g = useTapGestures({
    onTap: () => a.boxTap(v, el.current?.getBoundingClientRect()),
    onDouble: () => a.boxDouble(v),
    onLong: () => a.openMenu(v),
  });
  const fav = !!m?.favorite;
  // The box can sit inside the verse text (Column view): keep its taps from reaching the text.
  const stop =
    <E extends React.SyntheticEvent>(fn: (e: E) => void) =>
    (e: E) => {
      e.stopPropagation();
      fn(e);
    };
  return (
    <button
      ref={el}
      type="button"
      onPointerDown={stop(g.onPointerDown)}
      onPointerUp={(e) => {
        e.stopPropagation();
        upAt.current = Date.now();
        g.onPointerUp(e);
      }}
      onPointerMove={stop(g.onPointerMove)}
      onPointerCancel={stop(g.onPointerCancel)}
      onContextMenu={stop(g.onContextMenu)}
      onKeyDown={(e) => {
        e.stopPropagation();
        keyAt.current = Date.now();
        g.onKeyDown(e);
      }}
      // A screen reader's activate (VoiceOver / TalkBack double-tap) can arrive as a bare click with no pointer events
      // (detail 0): open the small box then too. Real taps (detail 1+) are handled by the gestures above.
      onClick={(e) => {
        e.stopPropagation();
        // (not the click a browser may add after Enter or Space, or after a tap, which the handlers above have already
        // handled: opening twice would close the box again)
        const now = Date.now();
        if (e.detail === 0 && now - keyAt.current > 600 && now - upAt.current > 500) a.boxTap(v, el.current?.getBoundingClientRect());
      }}
      data-no-swipe
      data-verse-box={v}
      // a short name, said for every verse; the how-to is said once, as a hint on the first number (the effect above)
      aria-label={`Verse ${label}${fav ? ", favorite" : ""}${m?.later ? ", study later" : ""}, options`}
      aria-haspopup="dialog"
      title="Tap: favorite, highlight, listen… · Double-tap: study later · Long-press or right-click: more"
      className={`relative inline-flex shrink-0 select-none items-center justify-center gap-0.5 rounded-md font-sans font-semibold tabular-nums text-accent transition-colors hover:bg-accent-soft after:absolute after:-inset-2.5 after:content-[''] ${
        // (the touch area, a11y pass Dec 23: the small inline number is ~15px; its invisible ::after reaches ~27px
        // wide and ~39px tall, over the gap between verses; on the right it stops at the margin (mr-1), short of the
        // first letter)
        size === "sm" ? "mr-1 h-[1.35em] min-w-[1.35em] px-0.5 align-[0.12em] text-[0.62em] after:-left-2 after:-right-1 after:-inset-y-3" : "h-8 min-w-8 px-1 text-xs"
      } touch-manipulation`}
    >
      {label}
      {/* Marks sit beside the number (never on top of it): ★ favorite, clock = study later. */}
      {fav && <StarIcon width={size === "sm" ? "0.95em" : 12} height={size === "sm" ? "0.95em" : 12} fill="currentColor" strokeWidth={1.5} className="shrink-0" />}
      {m?.later && <ClockIcon width={size === "sm" ? "0.95em" : 12} height={size === "sm" ? "0.95em" : 12} strokeWidth={2.4} className="shrink-0" />}
    </button>
  );
}

/**
 * A verse with printed instructions (`ins`, the prayer book): the words as usual, each instruction on its own line in
 * small italic muted type, announced as an instruction. `mark={false}` for copies that aren't the text being read
 * (the next chapter's preview).
 */
export function InstructedText({ verse, mark = true }: { verse: Verse; mark?: boolean }) {
  return versePieces(verse).map((p, i) =>
    p.ins ? (
      <span key={i} className="my-1 block font-sans text-[0.78em] italic leading-snug text-muted">
        <span className="sr-only select-none">Instruction: </span>
        {p.text}
      </span>
    ) : (
      // ([data-text] holds only the verse's words: word highlighting and word taps count over these pieces)
      <span key={i} data-text={mark ? true : undefined} className="whitespace-pre-line">
        {p.text}
      </span>
    ),
  );
}

/** The verse text with tap gestures. */
export function VerseText({
  v,
  version,
  lang,
  dir,
  color,
  children,
}: {
  v: string;
  version: string;
  lang: string;
  dir: "ltr" | "rtl";
  color?: string;
  children: ReactNode;
}) {
  const a = useVerse();
  const { textContrast } = useSettings();
  const g = useTapGestures({
    onTap: (p) => a.textTap(v, version, p),
    onDouble: (p) => a.textDouble(p, version),
  });
  return (
    <span
      lang={lang}
      dir={dir}
      data-ver={version}
      className="reader-text block cursor-pointer touch-manipulation"
      style={{ color: readerInk(color, textContrast) }}
      onPointerDown={g.onPointerDown}
      onPointerUp={g.onPointerUp}
      onPointerMove={g.onPointerMove}
      onPointerCancel={g.onPointerCancel}
      // Right-click (desktop): the verse's options, as on the verse number — unless some text is
      // selected, so the browser's own menu (Copy…) still works on a selection.
      onContextMenu={(e) => {
        if (window.getSelection()?.toString().trim()) return;
        e.preventDefault();
        a.openMenu(v);
      }}
    >
      {children}
    </span>
  );
}

/**
 * Note preview under a verse: tap to edit; long notes show "… more" to read them in full; the bin
 * deletes it right here (asks once, so a stray tap can't lose a note).
 */
export function NoteLine({ v, m }: { v: string; m?: Marks }) {
  const a = useVerse();
  const item = m?.note;
  const note = item?.text;
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  // Which note is asking "Delete?" (by id, so it never carries over to another verse or chapter).
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const confirming = !!item && confirmId === item.id;
  const setConfirming = (on: boolean) => setConfirmId(on && item ? item.id : null);
  const textRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = textRef.current;
    if (el && !open) setLong(el.scrollHeight > el.clientHeight + 1);
  }, [note, open]);
  if (!note || !item) return null;
  if (confirming)
    return (
      <div role="group" aria-label="Delete this note?" className="mt-1 flex w-full flex-wrap items-center gap-2 font-sans text-xs text-muted">
        <NoteIcon width={14} height={14} className="shrink-0 text-accent" />
        <span className="mr-auto">Delete this note?</span>
        <button
          type="button"
          onClick={() => {
            void removeItem(item.id);
            toast("Note deleted");
          }}
          className="min-h-8 rounded-lg bg-red-600/90 px-3 font-medium text-white hover:bg-red-600"
        >
          Delete
        </button>
        <button type="button" autoFocus onClick={() => setConfirming(false)} className="min-h-8 rounded-lg border border-line px-3 font-medium text-ink hover:bg-raised">
          Keep
        </button>
      </div>
    );
  return (
    <div className="mt-1 flex w-full items-start gap-1.5 font-sans text-xs italic text-muted">
      <NoteIcon width={14} height={14} className="mt-px shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        <button type="button" onClick={() => a.openMenu(v, "note")} className="block w-full text-left hover:text-ink" title="Edit note">
          <span ref={textRef} className={`block whitespace-pre-line ${open ? "" : "line-clamp-2"}`}>
            {note}
          </span>
        </button>
        {(long || open) && (
          <button type="button" onClick={() => setOpen((o) => !o)} className="mt-0.5 not-italic font-medium text-accent hover:underline">
            {open ? "Show less" : "… more"}
          </button>
        )}
      </span>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label="Delete note"
        title="Delete note"
        className="-my-1.5 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg not-italic text-faint hover:bg-raised hover:text-ink"
      >
        <TrashIcon width={15} height={15} />
      </button>
    </div>
  );
}
