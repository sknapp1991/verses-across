"use client";
import { useEffect, type RefObject } from "react";

/**
 * Closes a small pop-up box on a click or tap outside `wrap` (the button and its box), or on Escape (focus then goes
 * back to `back`, the button that opened it). Like the reader's top-bar pop-ups (top-bar.tsx TopPopover).
 * pointerdown: Safari 13+, so fine on the Safari 15.6 my brother tests with.
 */
export function useDismiss(open: boolean, close: () => void, wrap: RefObject<HTMLElement | null>, back?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    // a modal on top (the Custom colours editor, a native <dialog open> elsewhere) owns its clicks and Escape
    const underModal = () => [...document.querySelectorAll("dialog[open]")].some((d) => !d.contains(wrap.current));
    const onDown = (e: PointerEvent) => {
      if (underModal()) return;
      if (wrap.current && !wrap.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || underModal()) return;
      close();
      back?.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, wrap, back]);
}
