"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useSwipeToDismiss } from "./use-gestures";

/**
 * Native <dialog> modal: focus trap, Esc to close and inert background come for free.
 * variant "drawer" slides in from the left (mobile library); "sheet" rises from the bottom (mobile settings).
 */
export function Modal({
  open,
  onClose,
  variant,
  label,
  noSwipe = false,
  onDismiss,
  children,
}: {
  /** Esc and tapping outside call this instead of closing (it decides, e.g. "Discard changes?"); ✕ buttons and the
   * content's own controls still use onClose. */
  onDismiss?: () => void;
  /** No swipe-down-to-close (the content handles dragging itself, e.g. a resizable panel sheet). */
  noSwipe?: boolean;
  open: boolean;
  onClose: () => void;
  /** drawer: from the left; sheet: from the bottom; card: bottom sheet on phones, centred card on desktop; full: the
   * whole screen on phones, a large centred dialog on desktop (the Custom colours editor). */
  variant: "drawer" | "sheet" | "card" | "full";
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  // Swipe the drawer left / the sheet down to close it (in addition to ✕, Esc and tapping outside).
  useSwipeToDismiss(ref, variant === "drawer" ? "left" : "down", onClose, open && !noSwipe);

  const shape =
    variant === "drawer"
      ? "drawer m-0 h-app max-h-none w-[min(22rem,88vw)] max-w-none border-r border-line"
      : variant === "full"
        ? "sheet m-0 h-[100dvh] max-h-none w-full max-w-none pb-[env(safe-area-inset-bottom)] desk:m-auto desk:h-[min(54rem,92vh)] desk:w-[min(60rem,94vw)] desk:rounded-2xl desk:border desk:border-line desk:shadow-2xl"
        : variant === "card"
        ? "sheet mt-auto mb-0 w-full max-w-none max-h-[85dvh] rounded-t-2xl border-t border-line pb-[env(safe-area-inset-bottom)] desk:m-auto desk:max-h-[80vh] desk:w-[30rem] desk:rounded-2xl desk:border desk:shadow-2xl"
        : "sheet mt-auto mb-0 w-full max-w-none max-h-[85dvh] rounded-t-2xl border-t border-line pb-[env(safe-area-inset-bottom)]";

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`${shape} bg-panel p-0 text-ink`}
      onClose={onClose}
      onCancel={(e) => {
        if (!onDismiss) return; // (Esc: the dialog closes itself, then onClose)
        e.preventDefault();
        onDismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) (onDismiss ?? onClose)(); // backdrop click
      }}
    >
      {/* Phone sheets: a small handle at the top, the usual sign that the sheet swipes down to close. */}
      {variant !== "drawer" && variant !== "full" && <span aria-hidden className="pointer-events-none absolute left-1/2 top-1.5 z-20 h-1 w-9 -translate-x-1/2 rounded-full bg-faint/50 desk:hidden" />}
      {open ? children : null}
    </dialog>
  );
}
