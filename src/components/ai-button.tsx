"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { minimizeAi, openAi, useAiChat } from "@/lib/ai-chat";
import { usePrivate } from "@/lib/privacy";
import { askFromSearch, askHintDue, cleanHintStore, HINT_SHOW_MS, isHomePath, OTHER_NOTE_SELECTOR, type HintStore } from "@/lib/helper-showcase";
import { CloseIcon, SparkIcon } from "./icons";
import { doorVisit } from "@/lib/front-door";
import { useT } from "@/i18n/use-t";

/** Takes ?ask= off the address (a reload or a shared link doesn't ask again). */
function dropAskParam() {
  try {
    const u = new URL(window.location.href);
    if (!u.searchParams.has("ask")) return;
    u.searchParams.delete("ask");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch {
    /* ignore */
  }
}

/**
 * Top-bar "Ask" button (Skylar, Dec 2: next to Search and Listen, in both modes, phones and computers): opens /
 * restores the helper. Phone: the icon with "Ask" under it, like the bar's other labelled buttons; computer: the icon
 * and "Ask". Hidden until a helper service is set up, and in Private mode. (data-helper-button: the helper's own
 * "highlight" points here, src/lib/helper-actions.ts.) Its own module (Dec 3), apart from the helper's window
 * (ai-window.tsx), which the app shell loads only after the first paint (app-shell.tsx, next/dynamic).
 * Also here (Dec 3, helper-showcase.ts): the one-time "Lost? Ask me." bubble, and /read?ask=… (the not-found page's
 * "Ask the helper to find it") opening the helper on Home with that question filled in.
 */
export function AiButton() {
  const { ready, open, minimized, busy } = useAiChat();
  const privateMode = usePrivate();
  const t = useT();
  const btn = useRef<HTMLButtonElement>(null);
  const on = !!ready && !privateMode;
  // ?ask=… : on Home with the helper on, open with the question in the box. Private mode, no helper, or not Home:
  // just take it off the address.
  useEffect(() => {
    if (!privateMode && ready === null) return; // (not known yet)
    const q = askFromSearch(window.location.search);
    if (q && on && isHomePath(window.location.pathname)) openAi(q);
    dropAskParam();
  }, [on, ready, privateMode]);
  if (!on) return null; // Private mode: no helper
  const showing = open && !minimized;
  return (
    <>
      <button
        ref={btn}
        type="button"
        data-helper-button
        onClick={() => (showing ? minimizeAi() : openAi())}
        aria-label={t(showing ? "ask.minimize" : "ask.open")}
        aria-pressed={showing}
        title={t("ask.title")}
        className={`relative flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-raised hover:text-ink desk:h-11 desk:w-auto desk:flex-row desk:gap-1.5 desk:border desk:border-line desk:px-3 ${
          showing ? "bg-accent-soft text-accent" : open ? "text-accent desk:bg-raised" : "text-muted desk:bg-raised"
        }`}
      >
        <SparkIcon />
        <span aria-hidden className="text-[10px] font-medium leading-none desk:text-sm desk:font-normal">
          {t("ask.short")}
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
const TICK = 500;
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

type Pos = { top: number; right: number; arrow: number };
function placeUnder(el: HTMLElement): Pos {
  const r = el.getBoundingClientRect();
  const right = Math.max(12, window.innerWidth - r.right - 4);
  return { top: r.bottom + 8, right, arrow: Math.max(12, window.innerWidth - right - (r.left + r.width / 2) - 6) };
}

/**
 * "Lost? Ask me. I'll pull it up." under the Ask button: only on Home, once per visit, on at most 3 visits, never with
 * another note on screen (helper-showcase.ts askHintDue). It fades after ~8 s; ✕ or Esc (or using Ask) means never
 * again. The live region (role="status") is always there; the text goes in when the bubble shows.
 */
function AskHint({ anchor, helperOpen }: { anchor: RefObject<HTMLButtonElement | null>; helperOpen: boolean }) {
  const pathname = usePathname();
  const tr = useT();
  const [pos, setPos] = useState<Pos | null>(null);
  const [fading, setFading] = useState(false);
  const openRef = useRef(helperOpen);
  useEffect(() => {
    openRef.current = helperOpen;
  }, [helperOpen]);

  // Waiting: the time counts only while the page is in view; it starts again on a new page.
  useEffect(() => {
    if (shownThisVisit) return;
    let visibleMs = 0;
    let sawOther = false; // another note on this page, even one since closed: not on this page (one note per visit to it)
    const t = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      visibleMs += TICK;
      const h = readHint();
      const el = anchor.current;
      sawOther = sawOther || !!document.querySelector(OTHER_NOTE_SELECTOR);
      const due = askHintDue({
        store: h?.store ?? null,
        askUsed: h?.askUsed ?? true,
        shownThisVisit,
        helperReady: !!el && el.offsetParent !== null, // (the button is on screen)
        helperOpen: openRef.current,
        otherNote: sawOther || doorVisit(), // (the front door's first visit: the bubble waits for a later one)
        onHome: isHomePath(window.location.pathname),
        msOnPage: visibleMs,
      });
      if (!due || !h || !el) return;
      // Counted first: if that can't be saved (storage blocked), it never shows
      if (!writeHint({ ...h.store, shown: h.store.shown + 1 })) return;
      window.clearInterval(t);
      shownThisVisit = true;
      setPos(placeUnder(el));
    }, TICK);
    return () => window.clearInterval(t);
  }, [pathname, anchor]);

  const close = useCallback(() => {
    const h = readHint();
    if (h) writeHint({ ...h.store, closed: true });
    setPos(null);
  }, []);

  // Showing: fade after a while; go at once if another note, the helper, or a new page comes up. Follows the
  // button on a resize or a turn of the phone; Esc closes it.
  const shown = !!pos;
  useEffect(() => {
    if (!shown) return;
    const fade = window.setTimeout(() => setFading(true), HINT_SHOW_MS);
    const watch = window.setInterval(() => {
      if (openRef.current || document.querySelector(OTHER_NOTE_SELECTOR)) setPos(null);
    }, 400);
    const place = () => {
      const el = anchor.current;
      if (el && el.offsetParent !== null) setPos(placeUnder(el));
      else setPos(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("resize", place);
    window.addEventListener("orientationchange", place);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(fade);
      window.clearInterval(watch);
      window.removeEventListener("resize", place);
      window.removeEventListener("orientationchange", place);
      window.removeEventListener("keydown", onKey);
    };
  }, [shown, anchor, close]);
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

  return (
    // (always mounted, so screen readers announce the text when it goes in; no size of its own)
    <div role="status" className="fixed left-0 top-0 h-0 w-0">
      {pos && (
        <div
          data-no-swipe
          style={{ top: pos.top, right: pos.right }}
          className={`ask-hint fixed z-[46] flex max-w-[17rem] items-center gap-0.5 rounded-xl border border-line bg-panel py-0.5 pl-3 pr-0.5 text-sm text-ink shadow-lg motion-safe:transition-opacity motion-safe:duration-300 print:hidden ${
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
            className="min-h-11 text-left hover:text-accent"
          >
            {/* (HINT_TEXT, helper-showcase.ts, is the same English) */}
            {tr("ask.hint")}
          </button>
          <button type="button" onClick={close} aria-label={tr("ask.hintClose")} title={tr("common.close")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-raised hover:text-ink">
            <CloseIcon width={14} height={14} />
          </button>
        </div>
      )}
    </div>
  );
}
