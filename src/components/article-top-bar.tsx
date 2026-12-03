"use client";
/**
 * The article page's top row (my brother's ticket, Dec 3): "⌂ Home / ← Previous page / All articles" on the left,
 * light/dark and Colours on the right. A slim bar that stays reachable: it slides away while reading down and comes
 * back on any scroll up, and at the top (article-ui.ts nextBarState). With reduced motion it shows and hides without
 * sliding. Safe-area insets keep it clear of a phone's notch and rounded corners.
 * Safari 15.6: position sticky, transforms, env() and max() only; no color-mix or backdrop blur (a solid bar).
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { HomeAndBack } from "@/components/page-chrome";
import { ThemeToggle } from "@/components/theme-toggle";
import { ColoursControl } from "@/components/controls";
import { PaletteIcon } from "@/components/icons";
import { nextBarState, type BarState } from "@/lib/article-ui";
import { useDismiss } from "@/lib/use-dismiss";

/** Colours (the site's looks and accents, the Custom look's editor) in a small pop-up under its button. */
function ColoursButton({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const set = useCallback(
    (v: boolean) => {
      setOpen(v);
      onOpenChange(v);
    },
    [onOpenChange],
  );
  const close = useCallback(() => set(false), [set]);
  useDismiss(open, close, wrap, button);
  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => set(!open)}
        aria-expanded={open}
        aria-controls="article-colours"
        aria-label="Colours"
        title="Colours: the site's looks"
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line shadow-sm outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent ${
          open ? "bg-accent-soft text-accent" : "bg-panel text-ink"
        }`}
      >
        <PaletteIcon width={20} height={20} />
      </button>
      {open && (
        <div
          id="article-colours"
          role="dialog"
          aria-label="Colours"
          className="absolute right-0 top-full z-30 mt-2 max-h-[calc(var(--app-h,100dvh)-6rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-line bg-panel p-4 text-ink shadow-xl"
        >
          <ColoursControl />
        </div>
      )}
    </div>
  );
}

export function ArticleTopBar({ scroller, fallback }: { scroller: RefObject<HTMLElement | null>; fallback: string }) {
  const [hidden, setHidden] = useState(false);
  const state = useRef<BarState>({ hidden: false, lastY: 0 });
  const pinned = useRef(false); // the Colours pop-up is open: the bar stays
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    /** A keyboard user is on one of its controls: the bar stays (:focus-visible is Safari 15.4+; older: no hold). */
    const holdsFocus = () => {
      try {
        return !!bar.current?.querySelector(":focus-visible");
      } catch {
        return false;
      }
    };
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => {
      const next = nextBarState(state.current, el.scrollTop, el.scrollHeight - el.clientHeight);
      state.current = next;
      setHidden(next.hidden && !pinned.current && !holdsFocus()); // (React skips the render when it did not change)
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [scroller]);
  const show = () => {
    state.current = { ...state.current, hidden: false };
    setHidden(false);
  };
  const onColours = useCallback((open: boolean) => {
    pinned.current = open;
    if (open) setHidden(false);
  }, []);
  return (
    <div
      // a keyboard user tabbing into the hidden bar brings it back
      ref={bar}
      onFocusCapture={show}
      className={`sticky top-0 z-30 border-b border-line bg-paper pt-[env(safe-area-inset-top)] transition-transform duration-200 ease-out motion-reduce:transition-none print:hidden ${
        hidden ? "-translate-y-full" : ""
      }`}
    >
      <div className="mx-auto flex min-h-[calc(var(--bar-h,3.3125rem)-1px)] max-w-[120rem] items-center justify-between gap-2 py-1 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] md:pl-8">
        {/* (taller tap targets for the text links, without changing HomeAndBack elsewhere) */}
        <div className="min-w-0 [&_a]:inline-block [&_a]:py-2.5 [&_button]:py-2.5">
          <HomeAndBack fallback={fallback}>
            <Link href="/articles" className="underline underline-offset-2 hover:text-ink max-[399px]:hidden!">
              All articles
            </Link>
          </HomeAndBack>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle inline />
          <ColoursButton onOpenChange={onColours} />
        </div>
      </div>
    </div>
  );
}
