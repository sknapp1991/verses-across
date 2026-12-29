"use client";
/**
 * The front door (the owner's yes, Dec 28): "What brings you here?" for a first-time visitor on Home, once. The rules
 * and the answers are src/lib/front-door.ts (scripts/test-front-door.mts checks both).
 *
 * Why an overlay: Home is already painted when the door opens, so a card in the page's flow would push it down; the
 * app's own bottom sheet / centred card (modal.tsx, variant "card") sits over it and moves nothing. It is drawn only in
 * the browser, after the app's Home has taken over "/" (root-home.tsx), so the server's HTML of "/" is untouched and
 * search engines never see it. A native <dialog>: focus stays inside, Esc, a tap outside or a swipe down are "Skip".
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { DEFAULT_VERSIONS, readHref, sortVersions } from "@/lib/catalog";
import {
  BIBLE_HINT_KEY,
  BIBLE_START,
  bibleVersionFor,
  bibleHint,
  DOOR_CHOICES,
  FRONT_DOOR_KEY,
  bibleHintDue,
  doorShownThisVisit,
  doorVisit,
  markDoorShownThisVisit,
  type DoorChoice,
} from "@/lib/front-door";
import { pickOneVersion } from "@/lib/mode-versions";
import { useMode } from "@/lib/mode";
import { getSettings, updateSettings, useMediaQuery, WIDE_QUERY } from "@/lib/settings";
import { CloseIcon, ChevronRight } from "./icons";
import { Modal } from "./modal";
import { openSearch } from "./search-store";
import { useT, useUiLang } from "@/i18n/use-t";

// Read as soon as this file runs (with the first page, before the app saves anything of this visit): whether this
// page load is a first visit the door is for (front-door.ts doorVisit, which also holds the rest of the visit quiet).
if (typeof window !== "undefined") doorVisit();

const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return "blocked";
  }
};
const put = (v: string) => {
  try {
    localStorage.setItem(FRONT_DOOR_KEY, v);
  } catch {
    /* private mode */
  }
};

/** Mounted with the app's Home on "/" only (root-home.tsx). */
export function FrontDoor({ choice }: { choice: "home" | "reader" }) {
  const router = useRouter();
  const t = useT();
  // the Bible "Read the Bible" opens: the WEB in English, else the interface language's own (front-door.ts BIBLE_VERSION_UI)
  const ver = bibleVersionFor(useUiLang());
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // (doorShownThisVisit: it has opened in this page already, even if storage couldn't keep the mark)
    if (choice !== "home" || location.pathname !== "/" || !doorVisit() || doorShownThisVisit() || get(FRONT_DOOR_KEY) !== null) return;
    // a moment after Home paints, so it reads as a welcome rather than a wall; not over another dialog
    const timer = setTimeout(() => {
      if (location.pathname !== "/" || doorShownThisVisit() || document.querySelector("dialog[open]")) return;
      put("shown"); // (marked as it opens: it never comes back, answered or not)
      markDoorShownThisVisit();
      setOpen(true);
    }, 400);
    return () => clearTimeout(timer);
  }, [choice]);

  // (also the dialog's own close event, which follows an answer too: only a door still unanswered becomes "skip")
  const skip = () => {
    if (get(FRONT_DOOR_KEY) === "shown") put("skip");
    setOpen(false);
  };
  const answer = (c: DoorChoice) => {
    put(c.id);
    setOpen(false);
    if (c.id === "text") setTimeout(() => openSearch(), 60); // after the dialog has handed focus back, so the box keeps it
  };
  const readBible = (e: MouseEvent, c: DoorChoice) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // (a new tab: the link as it is)
    e.preventDefault();
    answer(c);
    // The World English Bible (or the interface language's Bible) first of the saved versions (none dropped: mode-versions.ts), in the device's own mode
    // (phones Simple, computers Advanced: mode.ts); the link's ?v=web opens it as one column in Advanced too.
    const s = getSettings();
    const full = s.versions[BIBLE_START.work]?.length ? s.versions[BIBLE_START.work] : sortVersions(DEFAULT_VERSIONS[BIBLE_START.work] ?? []);
    updateSettings({ versions: { ...s.versions, [BIBLE_START.work]: pickOneVersion(full, ver) } });
    router.push(readHref(BIBLE_START, [ver]));
  };

  return (
    <Modal open={open} onClose={skip} variant="card" label={t("door.ask")}>
      <div className="max-h-[85dvh] overflow-y-auto overscroll-contain px-5 pb-4 pt-6 desk:max-h-[80vh] desk:px-6 desk:pt-6">
        <h2 className="font-serif text-2xl font-semibold leading-tight text-ink">{t("door.ask")}</h2>
        <p className="mt-1 text-sm text-muted">{t("door.pick")}</p>
        <ul className="mt-4 flex flex-col gap-2 [@media(min-height:700px)]:gap-2.5">
          {DOOR_CHOICES.map((c) => {
            const body = <Row c={c} />;
            const cls =
              "tc-tint group flex min-h-14 w-full items-center gap-3 rounded-[1.75rem] py-2 pl-2 pr-3 text-left text-ink outline-none ring-inset ring-[var(--tc)] hover:ring-2 focus-visible:ring-2 active:brightness-110 motion-safe:transition-[filter,box-shadow] motion-safe:duration-300";
            const style = { "--tc": `var(--t-${c.tint})`, "--tc-soft": `var(--t-${c.tint}-soft)` } as CSSProperties;
            return (
              <li key={c.id}>
                {c.id === "bible" ? (
                  <a href={readHref(BIBLE_START, [ver])} onClick={(e) => readBible(e, c)} className={cls} style={style}>
                    {body}
                  </a>
                ) : c.href ? (
                  <Link href={c.href} prefetch={false} onClick={() => answer(c)} className={cls} style={style}>
                    {body}
                  </Link>
                ) : (
                  <button type="button" onClick={() => answer(c)} className={cls} style={style}>
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {/* Skip stays in reach on a short phone (375x667: the list scrolls under it) */}
        <div className="sticky -bottom-4 z-10 -mx-5 mt-1 flex justify-end bg-panel px-5 pb-1 pt-1 desk:-mx-6 desk:px-6">
          <button type="button" onClick={skip} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-muted underline-offset-2 hover:text-ink hover:underline">
            {t("door.skip")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** Overlap of a row's 1-3 thumbnails (40px each), so any number fills the same 68px slot and every title starts at one edge. */
const OVERLAP = ["", "-ml-3", "-ml-[26px]"];
function Row({ c }: { c: DoorChoice }) {
  const t = useT();
  return (
    <>
      {/* its little paintings, overlapping (decoration: the words say where it goes) */}
      <span aria-hidden className="flex w-[68px] shrink-0 items-center justify-center">
        {c.imgs.slice(0, 3).map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- tiny static thumbnails, already sized
          <img
            key={src}
            src={src}
            alt=""
            width={40}
            height={40}
            decoding="async"
            className={`h-10 w-10 rounded-full border-2 border-panel object-cover shadow-sm ${i > 0 ? OVERLAP[c.imgs.length - 1] : ""}`}
            style={{ zIndex: c.imgs.length - i }}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        {/* (the words in the interface language: i18n/strings/home.ts door.<id>.*, the same English as c.title / c.line) */}
        <span className="font-serif text-lg font-semibold leading-snug">{t(`door.${c.id}.title`)}</span>
        <span className="text-sm leading-snug">{t(`door.${c.id}.line`)}</span>
      </span>
      <ChevronRight className="shrink-0 opacity-60 motion-safe:transition-transform group-hover:translate-x-0.5" />
    </>
  );
}

/**
 * The one hint after "Read the Bible" (front-door.ts bibleHint): on John 1, once, a small card at the bottom that
 * leaves the chapter usable (like the colours news card), with "Got it", ✕ and Esc. Never while the read-aloud player
 * is open (as the install card); it sits above the phone's tab bar, the floating chapter pill and the player, wherever
 * those are (measured, as colours-news.tsx does). Mounted in the app shell.
 */
const AVOID = "[data-audio-dock], [data-note-avoid], [data-chapter-nav]";
export function FrontDoorHint({ pathname }: { pathname: string }) {
  const { simple } = useMode();
  const desk = useMediaQuery(WIDE_QUERY, true);
  const touch = useMediaQuery("(pointer: coarse)", false);
  const t = useT();
  const hint = bibleHint({ simple, desk, touch }, t);
  // the page it showed on: it goes when the reader moves on
  const [shownAt, setShownAt] = useState<string | null>(null);
  const show = shownAt !== null && shownAt === pathname;
  const box = useRef<HTMLDivElement>(null);
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (!bibleHintDue({ doorKey: get(FRONT_DOOR_KEY), hintSeen: get(BIBLE_HINT_KEY) !== null, pathname })) return;
    // after the chapter has settled; never over a dialog, another card, or the read-aloud player
    const timer = setTimeout(() => {
      if (window.location.pathname !== pathname || document.querySelector('dialog[open], .news-card, .install-card, [aria-label="Read aloud"]')) return;
      try {
        localStorage.setItem(BIBLE_HINT_KEY, "1"); // (once: marked as it shows)
      } catch {
        return; // (storage blocked: never, rather than on every chapter)
      }
      setShownAt(pathname);
    }, 2500);
    return () => clearTimeout(timer);
  }, [pathname]);
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]")) setShownAt(null);
    };
    // Above whatever sits low on the screen where the card is (the chapter pill, the player): checked now and then,
    // as they come and go
    const measure = () => {
      const el = box.current;
      if (!el) return;
      const me = el.getBoundingClientRect();
      const tops = [...document.querySelectorAll<HTMLElement>(AVOID)]
        .filter((n) => !el.contains(n) && getComputedStyle(n).opacity !== "0") // (the phone's pill steps aside while the chapter's own arrows show)
        .map((n) => n.getBoundingClientRect())
        .filter((r) => r.height && r.left < me.right && r.right > me.left && r.bottom > window.innerHeight / 2)
        .map((r) => r.top);
      const base = window.innerHeight - me.bottom - lift; // (the card's bottom gap without any lift)
      const next = tops.length ? Math.min(Math.round(window.innerHeight * 0.45), Math.max(0, Math.round(window.innerHeight - Math.min(...tops) + 8 - base))) : 0;
      setLift((l) => (l === next ? l : next));
    };
    measure();
    const iv = window.setInterval(measure, 700);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(iv);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", measure);
    };
  }, [show, lift]);
  if (!show) return null;
  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="false"
      aria-labelledby="door-hint-title"
      data-one-note
      style={{ bottom: `calc(max(0.75rem, env(safe-area-inset-bottom), var(--tabbar-h, 0px) + 0.5rem) + ${lift}px)` }}
      className="news-card fixed inset-x-3 z-40 mx-auto max-w-md rounded-[1.75rem] border border-line bg-panel py-4 pl-5 pr-3 shadow-xl print:hidden"
    >
      <button
        type="button"
        onClick={() => setShownAt(null)}
        aria-label={t("common.close")}
        className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink"
      >
        <CloseIcon width={16} height={16} />
      </button>
      <h2 id="door-hint-title" className="pr-10 font-serif text-lg font-semibold text-ink">
        {hint.title}
      </h2>
      <ol className="mt-2 space-y-1.5 pr-2 text-sm text-ink">
        {hint.steps.map((step, i) => (
          <li key={step} className="flex gap-2.5">
            <span aria-hidden className="tc-tint flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold" style={{ "--tc": "var(--t-wine)", "--tc-soft": "var(--t-wine-soft)" } as CSSProperties}>
              {i + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
        {hint.foot && <p className="text-xs text-muted">{hint.foot}</p>}
        <button type="button" onClick={() => setShownAt(null)} className="ml-auto inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-accent hover:underline">
          {t("door.gotIt")}
        </button>
      </div>
    </div>
  );
}
