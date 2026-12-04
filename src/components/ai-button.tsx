"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { minimizeAi, openAi, useAiChat } from "@/lib/ai-chat";
import { usePrivate } from "@/lib/privacy";
import { askFromSearch, askHintDue, cleanHintStore, HINT_SHOW_MS, HINT_TEXT, isHomePath, OTHER_NOTE_SELECTOR, type HintStore } from "@/lib/helper-showcase";
import { CloseIcon, SparkIcon } from "./icons";

/**
 * Top-bar "Ask" button (Skylar, Dec 2: next to Search and Listen, in both modes, phones and computers): opens /
 * restores the helper. Phone: the icon with "Ask" under it, like the bar's other labelled buttons; computer: the icon
 * and "Ask". Hidden until a helper service is set up, and in Private mode. (data-helper-button: the helper's own
 * "highlight" points here, src/lib/helper-actions.ts.) Its own module (Dec 3), apart from the helper's window
 * (ai-window.tsx), which the app shell loads only after the first paint (app-shell.tsx, next/dynamic).
 * Also here (Dec 3, helper-showcase.ts): the one-time "Lost? Ask me." bubble, and /read?ask=… (the not-found page's
 * "Ask the helper to find it") opening the helper with that question filled in.
 */
export function AiButton() {
  const { ready, open, minimized, busy } = useAiChat();
  const privateMode = usePrivate();
  const btn = useRef<HTMLButtonElement>(null);
  const on = !!ready && !privateMode;
  // ?ask=… : open with the question in the box, and take it off the address (a reload doesn't ask again)
  useEffect(() => {
    if (!on) return;
    const q = askFromSearch(window.location.search);
    if (!q) return;
    openAi(q);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("ask");
      window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    } catch {
      /* ignore */
    }
  }, [on]);
  if (!on) return null; // Private mode: no helper
  const showing = open && !minimized;
  return (
    <>
      <button
        ref={btn}
        type="button"
        data-helper-button
        onClick={() => (showing ? minimizeAi() : openAi())}
        aria-label={showing ? "Minimize the helper" : "Ask the helper"}
        aria-pressed={showing}
        title="Ask the helper: about what you're reading, or where anything is in the app"
        className={`relative flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-raised hover:text-ink desk:h-11 desk:w-auto desk:flex-row desk:gap-1.5 desk:border desk:border-line desk:px-3 ${
          showing ? "bg-accent-soft text-accent" : open ? "text-accent desk:bg-raised" : "text-muted desk:bg-raised"
        }`}
      >
        <SparkIcon />
        <span aria-hidden className="text-[10px] font-medium leading-none desk:text-sm desk:font-normal">
          Ask
        </span>
        {open && minimized && (
          <span className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ${busy ? "animate-pulse" : ""}`} aria-hidden />
        )}
      </button>
      <AskHint anchor={btn} helperOpen={open && !minimized} />
    </>
  );
}

/* ---------- the one-time bubble ---------- */

const HINT_KEY = "va-ask-hint:v1";
const ASK_KEY = "gs:ai:v1"; // ai-chat.ts: written the first time the helper is opened
let shownThisVisit = false;

/** This device's bubble record, or null when storage can't be read (then it never shows). */
function readHint(): { store: HintStore; askUsed: boolean } | null {
  try {
    const raw = localStorage.getItem(HINT_KEY);
    return { store: cleanHintStore(raw ? JSON.parse(raw) : null), askUsed: localStorage.getItem(ASK_KEY) !== null };
  } catch {
    return null;
  }
}
function writeHint(s: HintStore): boolean {
  try {
    localStorage.setItem(HINT_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

/**
 * "Lost? Ask me. I'll pull it up." under the Ask button: once per visit, on at most 3 visits, never with another note
 * on screen (helper-showcase.ts askHintDue). It fades after ~8 s; ✕ (or using Ask) means never again.
 */
function AskHint({ anchor, helperOpen }: { anchor: RefObject<HTMLButtonElement | null>; helperOpen: boolean }) {
  const pathname = usePathname();
  const [pos, setPos] = useState<{ top: number; right: number; arrow: number } | null>(null);
  const [fading, setFading] = useState(false);
  const openRef = useRef(helperOpen);
  useEffect(() => {
    openRef.current = helperOpen;
  }, [helperOpen]);

  // Waiting: check every half second on this page (the timer starts again on a new page).
  useEffect(() => {
    if (shownThisVisit) return;
    const started = Date.now();
    let sawOther = false; // another note on this page, even one since closed: not on this page (one note per visit to it)
    const t = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const h = readHint();
      const el = anchor.current;
      const due = askHintDue({
        store: h?.store ?? null,
        askUsed: h?.askUsed ?? true,
        shownThisVisit,
        helperReady: !!el && el.offsetParent !== null, // (the button is on screen)
        helperOpen: openRef.current,
        otherNote: (sawOther = sawOther || !!document.querySelector(OTHER_NOTE_SELECTOR)),
        onHome: isHomePath(window.location.pathname),
        msOnPage: Date.now() - started,
      });
      if (!due || !h || !el) return;
      // Counted first: if that can't be saved (storage blocked), it never shows
      if (!writeHint({ ...h.store, shown: h.store.shown + 1 })) return;
      window.clearInterval(t);
      shownThisVisit = true;
      const r = el.getBoundingClientRect();
      const right = Math.max(12, window.innerWidth - r.right - 4);
      setPos({ top: r.bottom + 8, right, arrow: Math.max(12, window.innerWidth - right - (r.left + r.width / 2) - 6) });
    }, 500);
    return () => window.clearInterval(t);
  }, [pathname, anchor]);

  // Showing: fade after a while; go at once if another note, the helper, or a new page comes up.
  const shown = !!pos;
  useEffect(() => {
    if (!shown) return;
    const fade = window.setTimeout(() => setFading(true), HINT_SHOW_MS);
    const watch = window.setInterval(() => {
      if (openRef.current || document.querySelector(OTHER_NOTE_SELECTOR)) setPos(null);
    }, 400);
    return () => {
      window.clearTimeout(fade);
      window.clearInterval(watch);
    };
  }, [shown]);
  useEffect(() => {
    if (!fading) return;
    const t = window.setTimeout(() => setPos(null), 400);
    return () => window.clearTimeout(t);
  }, [fading]);
  const firstPath = useRef(pathname);
  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    setPos(null); // a new page: the bubble belonged to the last one
  }, [pathname]);

  if (!pos) return null;
  const close = () => {
    const h = readHint();
    if (h) writeHint({ ...h.store, closed: true });
    setPos(null);
  };
  return (
    <div
      role="status"
      data-no-swipe
      style={{ top: pos.top, right: pos.right }}
      className={`ask-hint fixed z-[46] flex max-w-[16rem] items-center gap-1 rounded-xl border border-line bg-panel py-1 pl-3 pr-1 text-sm text-ink shadow-lg motion-safe:transition-opacity motion-safe:duration-300 print:hidden ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <span aria-hidden style={{ right: pos.arrow }} className="absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-line bg-panel" />
      <button
        type="button"
        onClick={() => {
          setPos(null);
          openAi();
        }}
        className="min-h-9 text-left hover:text-accent"
      >
        {HINT_TEXT}
      </button>
      <button type="button" onClick={close} aria-label="Close the tip" title="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-raised hover:text-ink">
        <CloseIcon width={14} height={14} />
      </button>
    </div>
  );
}
