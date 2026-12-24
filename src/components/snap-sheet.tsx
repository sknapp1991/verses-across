"use client";
/**
 * The phone's docked sheet with two resting places (Related verses, Original words, Commentary): PEEK = just a title bar
 * low on the screen so the book stays in view; OPEN = the full panel. Drag the bar or handle (or pull the list down from
 * its top) to move between them; a clear swipe down on the low bar closes it. Lifted out of xref-panel.tsx so the three
 * panels share one set of gestures; only one is ever docked at a time (phone-sheets.tsx sees to that).
 * The sheet owns --sheet-dock (the room the reader leaves under its last verse) and data-top (where it settles).
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useMediaQuery } from "@/lib/settings";
import { getSnap, setSnap, useSnap, type Snap } from "@/lib/snap-sheet";
import { tabbarPx, useTabbarTick } from "@/lib/tabbar";
import { ChevronDown } from "./icons";

const PEEK_H = 60; // px of title bar showing in PEEK (above the safe area)
const RAISE_PX = 112; // the sheet's lift while read-along is open (bottom-28)

/** The chevron button a docked sheet's header carries (peek: raise it; open: lower it to the bar). */
export function SheetChevron({ peek, onToggle, noun }: { peek: boolean; onToggle: () => void; noun: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={peek ? `Show ${noun}` : "Lower to the bottom bar"}
      aria-expanded={!peek}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-accent-soft hover:text-ink"
    >
      <ChevronDown width={20} height={20} className={peek ? "rotate-180" : ""} />
    </button>
  );
}

export function SnapSheet({
  id,
  label,
  shown,
  raised,
  pulseKey,
  onClose,
  children,
}: {
  id: string;
  label: string;
  shown: boolean;
  raised: boolean;
  /** Changes when the sheet's subject does (another verse): a short ring on the bar while it is docked low. */
  pulseKey: string;
  onClose: () => void;
  children: (s: { peek: boolean; toggle: () => void }) => ReactNode;
}) {
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)", false);
  const tabTick = useTabbarTick(); // (the bottom tab bar slid away or came back: the sheet drops or rises with it)
  const snap = useSnap(id);
  const [off, setOff] = useState<number | null>(null); // px from the open position while a finger drags
  const [pulse, setPulse] = useState(false);
  const el = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose; // (the swipe-down handler is set up once: it calls the latest close)
  });

  // Docked: the sheet's settled top (data-top, for the reader's jump logic: the transform is mid-animation right
  // after a tap) and the room the reader leaves under its last verse (--sheet-dock).
  useLayoutEffect(() => {
    const n = el.current;
    const root = document.documentElement;
    // (a sheet that isn't showing leaves the variable alone: it belongs to whichever sheet is docked)
    if (!shown || !n) return;
    const pad = parseFloat(getComputedStyle(n).paddingBottom) || 0;
    const lift = raised ? RAISE_PX : 0;
    const visible = snap === "peek" ? PEEK_H + pad : n.offsetHeight;
    // (the bottom tab bar, when it is showing, holds the sheet up by its height: bottom-tabs.tsx)
    n.dataset.top = String(window.innerHeight - tabbarPx() - lift - visible);
    root.style.setProperty("--sheet-dock", `${visible + lift}px`);
    return () => void root.style.removeProperty("--sheet-dock");
  }, [shown, snap, raised, tabTick]);

  // Another verse while docked low: a short ring on the bar instead of opening the sheet.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    if (getSnap(id) !== "peek" || !pulseKey) return;
    // (set from a timer, not in the effect body: a synchronous setState here re-renders in a cascade)
    const on = setTimeout(() => setPulse(true), 0);
    const offT = setTimeout(() => setPulse(false), 700);
    return () => {
      clearTimeout(on);
      clearTimeout(offT);
    };
  }, [pulseKey, id]);

  // Dragging: the title bar / handle (pointer), or the list itself when it is scrolled to the top and pulled down (touch).
  useEffect(() => {
    const n = el.current;
    if (!shown || !n) return;
    const travel = () => n.offsetHeight - PEEK_H - (parseFloat(getComputedStyle(n).paddingBottom) || 0);
    const settle = (from: Snap, dy: number, t: number) => {
      const fromOff = from === "peek" ? t : 0;
      const now = Math.min(t, Math.max(0, fromOff + dy));
      setOff(null);
      // a clear downward swipe on the low bar closes the sheet (same as X); from OPEN it only goes down to the bar.
      // 40px keeps a wobble while tapping the bar from closing it.
      if (from === "peek" && dy > 40) return close.current();
      // a clear flick wins; otherwise whichever end is nearer
      setSnap(id, Math.abs(dy) > 40 ? (dy < 0 ? "open" : "peek") : now < t / 2 ? "open" : "peek");
    };
    const run = (startY: number, onMoveSrc: (f: (y: number) => void, end: () => void) => void) => {
      const from = getSnap(id);
      const t = travel();
      let dy = 0;
      onMoveSrc(
        (y) => {
          dy = y - startY;
          setOff(Math.min(t, Math.max(0, (from === "peek" ? t : 0) + dy)));
        },
        () => (Math.abs(dy) < 6 ? (setOff(null), from === "peek" && setSnap(id, "open")) : settle(from, dy, t)),
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      const top = e.clientY - n.getBoundingClientRect().top;
      if (!(t.closest("header") || top < 28) || t.closest("button, a, input, select, textarea")) return;
      run(e.clientY, (move, end) => {
        const onMove = (ev: PointerEvent) => move(ev.clientY);
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          end();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      });
    };
    // The list scrolls natively; only a pull down from its very top turns into a drag (non-passive so it can stop the scroll).
    let list: { y: number; el: HTMLElement; on: boolean } | null = null;
    let listMove: ((y: number) => void) | null = null;
    let listEnd: (() => void) | null = null;
    const onTouchStart = (e: TouchEvent) => {
      const l = (e.target as HTMLElement).closest<HTMLElement>("[data-sheet-list]");
      list = getSnap(id) === "open" && l && l.scrollTop <= 0 ? { y: e.touches[0].clientY, el: l, on: false } : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!list) return;
      const y = e.touches[0].clientY;
      if (!list.on) {
        if (y - list.y < 10 || list.el.scrollTop > 0) return;
        list.on = true;
        run(y, (m, end) => ((listMove = m), (listEnd = end)));
      }
      e.preventDefault();
      listMove?.(y);
    };
    const onTouchEnd = () => {
      if (list?.on) listEnd?.();
      list = null;
    };
    n.addEventListener("pointerdown", onPointerDown);
    n.addEventListener("touchstart", onTouchStart, { passive: true });
    n.addEventListener("touchmove", onTouchMove, { passive: false });
    n.addEventListener("touchend", onTouchEnd);
    n.addEventListener("touchcancel", onTouchEnd);
    return () => {
      n.removeEventListener("pointerdown", onPointerDown);
      n.removeEventListener("touchstart", onTouchStart);
      n.removeEventListener("touchmove", onTouchMove);
      n.removeEventListener("touchend", onTouchEnd);
      n.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [shown, id]);

  if (!shown) return null;
  const peek = snap === "peek";
  return (
    <section
      ref={el}
      aria-label={label}
      data-no-swipe
      data-snap-sheet={id}
      data-snap={snap}
      // Phone: a docked sheet with two resting places (my brother's/Skylar's ask, Dec 15): PEEK = just the title bar
      // low on the screen so the book stays in view while verses are tapped; OPEN = the full list. Drag the bar or
      // handle (or pull the list down from its top) to move between them; X closes it, and so does a clear swipe down on the low bar.
      style={{
        transform:
          off !== null ? `translateY(${off}px)` : peek ? `translateY(calc(100% - ${PEEK_H}px - env(safe-area-inset-bottom))` : "translateY(0)",
        transition: off !== null || reduce ? "none" : "transform 0.22s ease-out",
      }}
      className={`fixed inset-x-0 z-30 flex h-[68dvh] flex-col overflow-hidden rounded-t-2xl border bg-panel pb-[env(safe-area-inset-bottom)] shadow-2xl will-change-transform [&_header]:cursor-ns-resize [&_header]:touch-none [&_header]:select-none ${
        pulse ? "border-accent" : "border-line"
      } ${raised ? "bottom-[calc(7rem+var(--tabbar-h,0px))]" : "bottom-[var(--tabbar-h,0px)]"}`}
    >
      {/* the handle: a bigger grip at the top edge */}
      <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex h-6 cursor-ns-resize touch-none justify-center">
        <span className="mt-1.5 h-1.5 w-12 rounded-full bg-faint/60" />
      </div>
      {children({ peek, toggle: () => setSnap(id, peek ? "open" : "peek") })}
    </section>
  );
}
