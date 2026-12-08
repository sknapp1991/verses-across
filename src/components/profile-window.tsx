"use client";
/**
 * A profile opened from Ask AI (my brother, hub 1e7e3859): a window over the page with the profile inside and an X,
 * so the chapter you're reading stays where it is. The profile page itself is shown in a frame (its own top bar hides
 * there; lab-top-bar.tsx), so it still loads only after the founder check, and this file names no lab address: the
 * address comes from the caller. `openProfileWindow` can be called from anywhere (the Profiles row, a name's card);
 * the one <ProfileWindowHost /> in the Ask AI window draws it.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

const OPEN = "va-profile-window";
type Detail = { href: string; name: string };

/** Open the profile window, or false when the click should just follow the link (a new tab, ctrl or cmd). */
export function openProfileWindow(e: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; button: number; preventDefault(): void }, href: string, name: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return false;
  e.preventDefault();
  window.dispatchEvent(new CustomEvent<Detail>(OPEN, { detail: { href, name } }));
  return true;
}

export function ProfileWindowHost() {
  const [open, setOpen] = useState<Detail | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const on = (e: Event) => setOpen((e as CustomEvent<Detail>).detail);
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-2 sm:p-6 print:hidden" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
      <div role="dialog" aria-modal="true" aria-label={`${open.name}: profile`} className="flex h-full max-h-[900px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-2xl">
        <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2">
          <p className="min-w-0 flex-1 truncate font-serif text-lg font-semibold text-ink">{open.name}</p>
          <Link href={open.href} onClick={() => setOpen(null)} className="shrink-0 text-xs text-accent underline-offset-2 hover:underline">
            Open as a page
          </Link>
          <button ref={closeBtn} type="button" onClick={() => setOpen(null)} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-lg text-muted hover:bg-raised hover:text-ink">
            ×
          </button>
        </div>
        <iframe src={open.href} title={`${open.name}: profile`} className="min-h-0 w-full flex-1 border-0 bg-paper" />
      </div>
    </div>,
    document.body,
  );
}
