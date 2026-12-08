"use client";
/**
 * A profile opened from Ask AI (my brother, hub 1e7e3859: "a proper profile window in likeness to the ring button for
 * a tradition"): a window over the page, so the chapter you're reading stays where it is. A header band in the
 * person's tradition hue with that tradition's pattern (the tradition pages' .trad-hero, globals.css), then sections
 * that fold open, and a footer with "Open full profile" and Close. On a phone it is a bottom sheet.
 *
 * Founders only, and nothing private in this file: the one <ProfileWindowHost /> is mounted by the Ask AI window only
 * after the founder check (founder-gate.tsx useProfileIndex), the lab's address comes from the caller (the profile
 * index, itself loaded after the check), and the people and character data load with import() only once a window
 * opens (profile-window-body.tsx). `openProfileWindow` can be called from anywhere (the Profiles row, a name's card).
 * Plain code for old Safari.
 */
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { ProfileTarget } from "@/lib/profile-match";
import type { ProfileBodyProps } from "./profile-window-body";

const OPEN = "va-profile-window";
type Detail = { target: ProfileTarget; opener: HTMLElement | null };

/**
 * Open the profile window, or false when the click should just follow the link (a new tab, ctrl or cmd). `opener`:
 * where focus goes back on close, when it isn't the link clicked (a name's card closes as the window opens).
 */
export function openProfileWindow(
  e: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; button: number; preventDefault(): void; currentTarget?: EventTarget | null },
  target: ProfileTarget,
  opener?: HTMLElement | null,
) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return false;
  e.preventDefault();
  const from = opener ?? (e.currentTarget instanceof HTMLElement ? e.currentTarget : null);
  window.dispatchEvent(new CustomEvent<Detail>(OPEN, { detail: { target, opener: from } }));
  return true;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ProfileWindowHost() {
  const [open, setOpen] = useState<Detail | null>(null);
  const [Body, setBody] = useState<ComponentType<ProfileBodyProps> | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<Detail>).detail;
      // the first opener is kept while one profile leads to another inside the window
      if (!opener.current) opener.current = d.opener ?? (document.activeElement as HTMLElement | null);
      setOpen(d);
    };
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);

  // the people and character data: only once a window opens
  const opened = !!open;
  useEffect(() => {
    if (!opened || Body) return;
    let live = true;
    void import("./profile-window-body").then((m) => live && setBody(() => m.ProfileBody));
    return () => {
      live = false;
    };
  }, [opened, Body]);

  const close = useCallback((refocus = true) => {
    setOpen(null);
    const back = opener.current;
    opener.current = null;
    // back to the link that opened it, if it is still on the page (a name's card may have closed)
    if (refocus && back && document.body.contains(back)) back.focus();
  }, []);

  useEffect(() => {
    if (!opened) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      // Tab stays inside the window
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.prototype.slice.call(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)) as HTMLElement[];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (at === last || !panel.current.contains(at))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [opened, close]);

  if (!open) return null;
  const t = open.target;
  // another profile from inside the window (a family member, a related person): same window, its own address
  const show = (next: ProfileTarget) => {
    setOpen({ target: next, opener: open.opener });
    if (scroller.current) scroller.current.scrollTop = 0;
    panel.current?.focus();
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 sm:items-center sm:p-6 print:hidden"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={`${t.name}: profile`}
        tabIndex={-1}
        className="profile-win flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-paper shadow-2xl outline-none sm:max-h-[85vh] sm:max-w-2xl sm:rounded-2xl"
      >
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {Body ? (
            <Body key={t.key} target={t} onNavigate={() => close(false)} onShow={show} />
          ) : (
            <div className="px-5 pb-6 pt-7">
              <p className="font-serif text-2xl font-semibold text-ink">{t.name}</p>
              <p className="mt-2 text-sm text-muted">Opening the profile…</p>
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 border-t border-line bg-paper px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <Link
            href={t.href}
            onClick={() => close(false)}
            className="min-w-0 flex-1 truncate text-sm font-medium text-accent underline-offset-2 hover:underline"
          >
            Open full profile →
          </Link>
          <button
            type="button"
            onClick={() => close()}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-sm text-ink hover:bg-raised"
          >
            <span aria-hidden className="text-lg leading-none">×</span> Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
