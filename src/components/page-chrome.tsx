"use client";
/**
 * The info pages' back link, swipe-back and "Back to top" button (ticket ff8c9d5b, Nov 14).
 * Back from a page opened on the home page goes back to the home page, scrolled where it was (home-page.tsx keeps
 * its scroll and notes which page a tile opened). Opened any other way, Back goes to `fallback` as before.
 */
import { onStudyPage, openIn, readerTarget } from "@/lib/browser-tabs";
import { isReaderPath } from "@/lib/section-last";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LAST_READING, NAV_STEPS, PREV_PATH } from "./nav-steps";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

export const FROM_HOME = "va-from-home"; // sessionStorage: the path a home-page tile opened
export const HOME_RETURN = "va-home-return"; // sessionStorage: set when going back home (restore its scroll)

function fromHome() {
  try {
    return sessionStorage.getItem(FROM_HOME) === location.pathname;
  } catch {
    return false;
  }
}

const noSubscribe = () => () => {};

function useGoBack(fallback: string) {
  const router = useRouter();
  return () => {
    // Home again (scrolled where it was), not one step back: that may be a #part of this page or a page opened from it.
    if (fromHome()) {
      try {
        sessionStorage.setItem(HOME_RETURN, "1");
      } catch {}
      router.push("/read");
    } else router.push(fallback);
  };
}

/** "← Back to reading", or "← Home" when the page was opened from the home page. */
export function BackLink({ fallback, className, children }: { fallback: string; className?: string; children: ReactNode }) {
  const goBack = useGoBack(fallback);
  const home = useSyncExternalStore(noSubscribe, fromHome, () => false); // read on the client only
  return (
    <a
      href={home ? "/read" : fallback}
      // a taller touch area round the small text (~32px, over WCAG's 24px; a11y pass, Dec 23), its padding cancelled by
      // the margin so the page doesn't move, and kept short of what sits above and below
      className={`inline-block -my-1.5 py-1.5 ${className ?? ""}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        goBack();
      }}
    >
      {home ? "← Home" : children}
    </a>
  );
}

/**
 * Home (in orange) and "← Previous page" (in grey) side by side: back to whatever you were doing, not only to the
 * home page (my brother's ticket e555be87, Nov 23). With nothing to go back to (a link opened in a new tab), Previous
 * page goes to `fallback`.
 */
export function HomeAndBack({ fallback, children }: { fallback: string; children?: ReactNode }) {
  const router = useRouter();
  return (
    <nav aria-label="Go back" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm print:hidden">
      <Link
        href="/read"
        onClick={() => {
          // (opened from the home page: back there scrolled where it was)
          try {
            if (fromHome()) sessionStorage.setItem(HOME_RETURN, "1");
          } catch {}
        }}
        className="font-medium text-accent underline-offset-2 hover:underline"
      >
        ⌂ Home
      </Link>
      <button
        type="button"
        onClick={() => {
          // one step back only when the page before is one of ours (nav-steps.tsx), else this page's fallback
          let steps = 0;
          try {
            steps = Number(sessionStorage.getItem(NAV_STEPS) ?? "0");
          } catch {}
          if (steps > 1 && window.history.length > 1) router.back();
          // (from an article or lab page, a reader address opens in the reader's tab: browser-tabs.ts)
          else if (onStudyPage() && isReaderPath(fallback.split(/[?#]/)[0])) openIn(readerTarget(), fallback, () => router.push(fallback));
          else router.push(fallback);
        }}
        className="text-muted underline-offset-2 hover:text-ink hover:underline"
      >
        ← Previous page
      </button>
      {children}
    </nav>
  );
}

/**
 * Put inside the page's scrolling <main>: swipe left to right to go back; a see-through "Back to top" button once
 * the page is scrolled; a link to a part inside a closed section opens that section.
 */
export function PageChrome({ fallback, top = true }: { fallback: string; top?: boolean }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const goBack = useGoBack(fallback);
  const back = useRef(goBack);
  useEffect(() => {
    back.current = goBack;
  });

  useEffect(() => {
    const main = anchor.current?.closest("main");
    if (!main) return;
    const onScroll = () => setShown(main.scrollTop > 600);
    main.addEventListener("scroll", onScroll, { passive: true });

    // Swipe back: a mostly sideways swipe to the right, not on a control or something that scrolls sideways.
    let x0 = 0,
      y0 = 0,
      t0 = 0,
      on = false;
    const onStart = (e: TouchEvent) => {
      const t = e.target as HTMLElement;
      on = e.touches.length === 1 && !t.closest("input, textarea, select, button, summary, [data-no-swipe], .overflow-x-auto");
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = Date.now();
    };
    const onEnd = (e: TouchEvent) => {
      if (!on) return;
      on = false;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (dx > 80 && Math.abs(dy) < dx * 0.5 && Date.now() - t0 < 800 && !getSelection()?.toString()) back.current();
    };
    main.addEventListener("touchstart", onStart, { passive: true });
    main.addEventListener("touchend", onEnd);

    // #part inside a folded section: unfold it (Fold listens), then scroll there. Also when the same link is tapped again.
    const openHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      const fold = el.closest("[data-fold]");
      if (fold && fold.getAttribute("data-open") !== "1") {
        fold.dispatchEvent(new CustomEvent("va-unfold"));
        setTimeout(() => el.scrollIntoView(), 50);
      }
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest('a[href^="#"]');
      if (link) setTimeout(openHash, 0);
    };
    openHash();
    window.addEventListener("hashchange", openHash);
    main.addEventListener("click", onClick);
    return () => {
      main.removeEventListener("scroll", onScroll);
      main.removeEventListener("touchstart", onStart);
      main.removeEventListener("touchend", onEnd);
      window.removeEventListener("hashchange", openHash);
      main.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <>
      <span ref={anchor} hidden />
      <BackToReading />
      {top && shown && (
        <button
          type="button"
          onClick={() => anchor.current?.closest("main")?.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-[calc(1.25rem+max(env(safe-area-inset-bottom),var(--tabbar-h,0px)))] right-4 z-30 min-h-11 rounded-full border border-line bg-raised/60 px-4 py-2 text-sm font-medium text-ink shadow-lg backdrop-blur-md hover:bg-raised/90 print:hidden lg:right-auto lg:left-1/2 lg:-translate-x-1/2"
        >
          ↑ Back to top
        </button>
      )}
    </>
  );
}

/**
 * "← Luke 23": a bubble at the bottom left of the info pages and articles, back to the chapter being read in this tab
 * (my brother's ticket 25de3898: after a "Not in every Bible" link there was no easy way back). One step back when
 * that chapter was the page just before (the very spot), else straight to it. Hidden when nothing was read yet.
 * Dec 28 test round: it covered text on phones and followed the reader to unrelated pages, so it shows only on the page
 * opened straight from the reading (gone after one more step away), has a × to put it away, and sits above the tab bar.
 */
export const PILL_OFF = "va-back-pill-off"; // sessionStorage: "<page path>|<reading url>|<step>" of a pill put away

/** Whether the bubble belongs on this page: opened straight from the reading, and not put away on this visit. */
export function pillShows(here: string, prev: string, to: { url: string; path: string }, off: string, step: string): boolean {
  if (prev !== to.path || here === to.path) return false;
  return off !== `${here}|${to.url}|${step}`;
}

function BackToReading() {
  const router = useRouter();
  const [to, setTo] = useState<{ url: string; path: string; title: string } | null>(null);
  // (the history's length on arrival: a #part link tapped here adds steps, and then one step back stays on this page)
  const arrived = useRef(0);
  useEffect(() => {
    arrived.current = window.history.length;
    // After this navigation's trail is written (nav-steps.tsx runs its effect in the layout, after this one).
    const t = setTimeout(() => {
      try {
        const v = JSON.parse(sessionStorage.getItem(LAST_READING) ?? "null");
        if (!v?.url || !v?.title || !v?.path) return;
        const prev = sessionStorage.getItem(PREV_PATH) ?? "";
        const off = sessionStorage.getItem(PILL_OFF) ?? "";
        const step = sessionStorage.getItem(NAV_STEPS) ?? "";
        if (pillShows(location.pathname, prev, v, off, step)) setTo(v);
      } catch {
        /* nothing to go back to */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  if (!to) return null;
  const putAway = () => {
    try {
      sessionStorage.setItem(PILL_OFF, `${location.pathname}|${to.url}|${sessionStorage.getItem(NAV_STEPS) ?? ""}`);
    } catch {}
    setTo(null);
  };
  return (
    <div className="fixed bottom-[calc(1.25rem+max(env(safe-area-inset-bottom),var(--tabbar-h,0px)))] left-4 z-30 flex max-w-[calc(50vw-1.5rem)] animate-[chip-in_200ms_ease-out] items-center rounded-full border border-accent/50 motion-reduce:animate-none bg-panel/90 text-sm font-medium text-ink shadow-lg backdrop-blur-md print:hidden lg:max-w-xs">
      <button
        type="button"
        onClick={() => {
          let prev = "";
          try {
            prev = sessionStorage.getItem(PREV_PATH) ?? "";
          } catch {}
          if (prev === to.path && window.history.length > 1 && window.history.length === arrived.current) router.back();
          else router.push(to.url);
        }}
        title={`Back to ${to.title}, where you were reading`}
        className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-l-full py-2 pl-3 pr-1 hover:text-accent"
      >
        <span aria-hidden className="text-accent">
          ←
        </span>
        <span className="truncate">
          <span className="sr-only">Back to </span>
          {to.title}
        </span>
      </button>
      <button
        type="button"
        onClick={putAway}
        aria-label={`Hide the way back to ${to.title}`}
        title="Hide"
        className="flex h-11 w-10 shrink-0 items-center justify-center rounded-r-full text-base text-muted hover:text-ink"
      >
        <span aria-hidden>×</span>
      </button>
    </div>
  );
}

/** A section that folds away: its heading holds the fold button (ticket ff8c9d5b). Starts open. */
export function Fold({ id, title, small = false, children }: { id: string; title: string; small?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const unfold = () => setOpen(true);
    el?.addEventListener("va-unfold", unfold);
    return () => el?.removeEventListener("va-unfold", unfold);
  }, []);
  return (
    <section ref={ref} id={id} data-fold data-open={open ? "1" : "0"} className={`scroll-mt-4 ${small ? "space-y-3" : "space-y-4"}`}>
      <h2 className={`font-serif font-semibold text-ink ${small ? "text-xl" : "text-2xl"}`}>
        <button type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 text-left">
          <span aria-hidden className={`text-base text-accent transition-transform ${open ? "rotate-90" : ""}`}>
            ▸
          </span>
          {title}
        </button>
      </h2>
      <div id={`${id}-body`} hidden={!open} className={small ? "space-y-3" : "space-y-4"}>
        {children}
      </div>
    </section>
  );
}
