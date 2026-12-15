"use client";
/**
 * The one-time "New: choose your colours" card (Skylar, Dec 1, with the colour palettes, src/lib/palette.ts).
 *
 *  - Who: readers who were here before palettes (palette.ts coloursNewsDue: the same signal that starts them on
 *    Classic), once per device. A first visit never sees it.
 *  - When: never mid-chapter. On Home (home-page.tsx asks on opening), or when the end of a chapter comes into view
 *    (ColoursNewsAtChapterEnd, in the reader's end-of-chapter area, once the chapter has been open 15 s), whichever
 *    comes first.
 *  - What: a small bottom sheet, not a blocking modal (no overlay; the page stays usable): the three palettes as
 *    swatches that switch at once, a line about Home's Today card with a "See Home" link, "Keep this one" and ✕.
 *  - Seen: closing it, or picking a colour here or in the settings (settings.ts setPalette), marks it seen. Per device.
 *  - It sits above the safe area and above the read-aloud player (anything marked data-audio-dock / data-note-avoid).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { coloursNewsShows, type NewsPlace } from "@/lib/palette";
import { updateSettings, useSettings } from "@/lib/settings";
import { ColourSwatches } from "./controls";
import { CloseIcon } from "./icons";

/* Where the card has been asked for, and on which page (it only opens on that page: Home's request never opens it
   on a chapter that "/" goes on to, and a request is forgotten once the reader leaves without closing it). */
let asked: { place: NewsPlace; path: string } | null = null;
let listeners: (() => void)[] = [];
const subscribe = (fn: () => void) => {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((f) => f !== fn);
  };
};
/** Asks for the card at a place where it may show (palette.ts coloursNewsShows decides), on the page open now. */
export function requestColoursNews(place: NewsPlace): void {
  const path = window.location.pathname;
  if (asked && asked.path === path && asked.place === place) return;
  asked = { place, path };
  listeners.forEach((f) => f());
}
const READ_MS = 15_000;
/** In the reader's end-of-chapter area: asks for the card once that area comes into view (only while it's due). */
export function ColoursNewsAtChapterEnd() {
  const { coloursNewsSeen } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (coloursNewsSeen || !el || typeof IntersectionObserver === "undefined") return;
    // A short chapter shows its end at once: wait until it has been open a while (READ_MS), so it reads as "after".
    const opened = Date.now();
    let visible = false;
    let timer = 0;
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      window.clearTimeout(timer);
      if (!visible) return;
      const wait = READ_MS - (Date.now() - opened);
      if (wait <= 0) requestColoursNews("chapter-end");
      else timer = window.setTimeout(() => visible && requestColoursNews("chapter-end"), wait);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [coloursNewsSeen]);
  return <div ref={ref} aria-hidden="true" className="h-px" />;
}

const noSubscribe = () => () => {};

/** The card itself, once in the app (app-shell.tsx). */
export function ColoursNews() {
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const { coloursNewsSeen } = useSettings();
  const req = useSyncExternalStore(subscribe, () => asked, () => null);
  const pathname = usePathname() ?? "";
  // The page it opened on: it shows only there. Leaving the page (into a chapter, say) puts it away without marking it
  // seen, and forgets the request, so it comes back at the next Home or chapter's end.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const due = mounted && !coloursNewsSeen;
  useEffect(() => {
    if (openAt !== null && openAt !== pathname) {
      if (asked && asked.path !== pathname) asked = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- following the address (usePathname)
      setOpenAt(null);
      return;
    }
    // Opens once when due and asked for on this page; then stays until closed (picking a colour marks it seen but
    // keeps it open, so the other swatches can be tried). Never on top of the install card (install-app.tsx).
    if (openAt === null && req && req.path === pathname && coloursNewsShows(due, req.place) && !document.querySelector(".install-card")) setOpenAt(pathname);
  }, [due, req, pathname, openAt]);
  if (openAt === null || openAt !== pathname) return null;
  return (
    <Card
      onClose={() => {
        asked = null;
        setOpenAt(null);
      }}
    />
  );
}

function Card({ onClose }: { onClose: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [lift, setLift] = useState(0);
  const onHome = ["/", "/read"].includes(usePathname() ?? "");
  // What had the focus before it showed: it goes back there when the card is closed.
  const before = useRef<Element | null>(null);
  const close = () => {
    updateSettings({ coloursNewsSeen: true });
    onClose();
    const el = before.current;
    if (el instanceof HTMLElement && el.isConnected) el.focus({ preventScroll: true });
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });  // Focus to the title when it shows (it says what this is; the page underneath stays usable).
  useEffect(() => {
    before.current = document.activeElement;
    title.current?.focus({ preventScroll: true });
  }, []);
  // Esc closes it while the focus is in it (not when a dialog or the install card is on top: those take Esc).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open], .install-card") || !box.current?.contains(document.activeElement)) return;
      closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  // Above the read-aloud player and the floating chapter buttons (they come and go, so checked now and then).
  useEffect(() => {
    const measure = () => {
      const el = box.current;
      if (!el) return;
      const me = el.getBoundingClientRect();
      const tops = [...document.querySelectorAll<HTMLElement>("[data-audio-dock], [data-note-avoid]")]
        .map((n) => n.getBoundingClientRect())
        .filter((r) => r.height && r.left < me.right && r.right > me.left && r.bottom > window.innerHeight / 2)
        .map((r) => r.top);
      // (at most 40% of the screen up, so the card always stays in view)
      const next = tops.length ? Math.min(Math.round(window.innerHeight * 0.4), Math.max(0, Math.round(window.innerHeight - Math.min(...tops)))) : 0;
      setLift((l) => (l === next ? l : next));
    };
    measure();
    const t = window.setInterval(measure, 700);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("resize", measure);
    };
  }, []);
  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="false"
      aria-labelledby="colours-news-title"
      style={{ bottom: `calc(max(0.75rem, env(safe-area-inset-bottom), var(--tabbar-h, 0px)) + ${lift}px)` }}
      className="news-card fixed inset-x-3 z-40 mx-auto max-w-md rounded-2xl border border-line bg-panel p-4 shadow-xl print:hidden"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink"
      >
        <CloseIcon width={16} height={16} />
      </button>
      <h2 id="colours-news-title" ref={title} tabIndex={-1} className="pr-10 font-serif text-lg font-semibold text-ink outline-none">
        New: choose your colours
      </h2>
      <div className="mt-3">
        <ColourSwatches labelledBy="colours-news-title" />
      </div>
      <p className="mt-3 text-sm text-muted">
        Home now has a Today card with your verse and where you left off.
        {!onHome && (
          <>
            {" "}
            <Link href="/read" className="font-medium text-accent-text underline underline-offset-2 hover:no-underline">
              See Home
            </Link>
          </>
        )}
      </p>
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={close} className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink hover:opacity-90">
          Keep this one
        </button>
      </div>
    </div>
  );
}
