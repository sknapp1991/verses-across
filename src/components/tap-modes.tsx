"use client";
/**
 * The "Tap a verse" modes (Highlight, Words, Cross refs) one tap away: on a phone beside Aa in the pinned
 * chapter bar, on a computer above the text (they left the top bar, Nov 21). The button shows the mode that's on (lit up); tap it
 * for a small card with the three switches. They're also in the More sheet (the menu's More row).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSettings } from "@/lib/settings";
import { HighlightModeToggle } from "./highlight-mode";
import { WordModeToggle } from "./word-study";
import { XrefToggle } from "./xref-panel";
import { MarkerIcon, WordsIcon } from "./icons";
import { useT } from "@/i18n/use-t";

const TapIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    <path d="M9 11V5.5a1.5 1.5 0 013 0V10m0-1.5a1.5 1.5 0 013 0V11m0-1a1.5 1.5 0 013 0v4.5a6 6 0 01-6 6h-.6a6 6 0 01-4.7-2.3L4.4 15a1.5 1.5 0 012.3-1.9L9 15" />
  </svg>
);
const XrefIcon = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M7 4h4v6H7zM13 14h4v6h-4zM9 10v4h4" />
  </svg>
);

export function TapModesButton() {
  const { highlightMode, wordMode: wordSetting, xrefMode, uiMode } = useSettings();
  const wordMode = wordSetting && uiMode !== "simple"; // (Simple mode has no Words mode; the setting is kept)
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({ top: 0, right: 16 }); // the card: just under the button, lined up with its right edge
  const box = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const on = highlightMode || wordMode || xrefMode;
  const t = useT();
  const name = highlightMode ? t("reader.tap.highlight") : wordMode ? t("reader.tap.words") : xrefMode ? t("reader.tap.xref") : null;

  // Close on a tap outside or Esc.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !card.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box}>
      <button
        type="button"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; // (the app's Zoom)
          const w = Math.min(18 * rem, window.innerWidth - 32); // the card's width (18rem, or the screen less 2rem)
          // under the button's right edge, but never off either side of the screen
          setAt({ top: r.bottom + 6, right: Math.min(Math.max(16, window.innerWidth - r.right), window.innerWidth - w - 16) });
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-label={name ? t("reader.tapLabelOn", { name }) : t("reader.tapLabel")}
        title={t("reader.tapTitle")}
        className={`flex h-11 min-w-11 items-center justify-center gap-1 rounded-lg border px-2 desk:h-9 desk:w-9 desk:px-0 ${
          on ? "border-accent bg-accent-soft text-accent" : "border-line bg-raised text-muted hover:text-ink"
        }`}
      >
        {highlightMode ? <MarkerIcon /> : wordMode ? <WordsIcon /> : xrefMode ? <XrefIcon /> : <TapIcon />}
        {/* a word beside the hand on a phone (UX study: the icon alone didn't say what it was); the computer's bar keeps the icon */}
        <span className="text-xs font-medium max-[399px]:hidden desk:hidden">{t("reader.tapShort")}</span>
      </button>
      {open &&
        // Drawn at page level: the pinned bar's blur would otherwise become the card's frame.
        createPortal(
        <div
          ref={card}
          role="group"
          aria-label={t("more.tapVerse")}
          // Right edge under the button's (never closer than 16 px to the screen's edge, so it can't run off).
          style={{ top: at.top, right: at.right }}
          className="fixed z-30 w-[min(18rem,calc(100vw-2rem))] space-y-2 rounded-2xl border border-line bg-panel p-3 shadow-xl"
        >
          <p className="text-xs text-muted">{t("reader.tapHint")}</p>
          <div className="grid grid-cols-3 gap-2" onClick={() => setOpen(false)}>
            <HighlightModeToggle tile />
            <WordModeToggle tile />
            <XrefToggle tile />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
