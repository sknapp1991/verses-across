"use client";
/**
 * "Verse of the day" card at the top of the Library (and on Home's Today card, `bare`): one passage a day, with
 * today's date (Dec 1, the mobile tester); ⤮ shows a random passage from anywhere in the library (for discovering
 * texts you don't know yet); × hides the card until tomorrow.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_VERSIONS, scriptureShelves, chapterTitle, findBook, getVersion, readHref } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import { dailyFileUrl, dailyVerse, textFromDailyFile, todayKey, type Daily } from "@/lib/daily";
import { getSettings } from "@/lib/settings";
import { SITE_SIDE } from "@/lib/site";
import { CloseIcon } from "./icons";
import { dailyStart, dateLabel, isPhone } from "@/lib/simple-home";
import { useMode } from "@/lib/mode";
import { workAllowed } from "@/lib/my-scriptures";
import { getMyScriptures, religionsOfWork, useMyScriptures } from "./my-scriptures";

const KEY = "gs:daily-hidden:v1";

/**
 * Every book with an English version to show (Arabic- or Pali-only books and empty parts are skipped).
 * AI translations (kind "ai": Mencius, the Popol Vuh, the hadith trial) are left out: this card has no AI badge.
 */
const POOL = scriptureShelves.flatMap((r) =>
  r.collections.flatMap((c) =>
    c.items.flatMap((i) => {
      const v = i.work ? getVersion(DEFAULT_VERSIONS[i.work]?.[0] ?? "") : undefined;
      return i.work && i.chapters && i.status !== "coming-soon" && v?.language === "en" && v.kind !== "ai" ? [{ work: i.work, book: i.id, chapters: i.chapters }] : [];
    }),
  ),
  // a book on several shelves (Genesis: the Old Testament and the Catholic canon) is in the pool once
).filter((b, i, all) => all.findIndex((x) => x.work === b.work && x.book === b.book) === i);

/** A random verse from anywhere in the library: a readable length, not a heading or a blank. */
async function randomVerse(): Promise<{ d: Daily; text: string } | null> {
  // My scriptures: from the chosen traditions (all of them when nothing is chosen, or none of theirs is in the pool)
  const chosen = getMyScriptures();
  const mine = POOL.filter((b) => workAllowed(b.work, chosen, religionsOfWork));
  const pool = mine.length ? mine : POOL;
  for (let tries = 0; tries < 8; tries++) {
    const b = pool[Math.floor(Math.random() * pool.length)];
    const version = DEFAULT_VERSIONS[b.work]?.[0];
    if (!version) continue;
    try {
      const file = await fetchBook(b.work, version, b.book);
      const chapter = 1 + Math.floor(Math.random() * b.chapters);
      const verses = (file.chapters[String(chapter)]?.verses ?? []).filter((v) => !v.cont && v.t && v.t.length >= 40 && v.t.length <= 420);
      if (!verses.length) continue;
      const v = verses[Math.floor(Math.random() * verses.length)];
      return { d: { work: b.work, book: b.book, chapter, verse: v.v }, text: v.t };
    } catch {
      /* try another */
    }
  }
  return null;
}

/**
 * A passage's text in a version: from its small precomputed file (public/daily/, ~1 KB) when it has that version,
 * else from the book's file (the reader's own cache). One request per passage and version, shared.
 */
const texts = new Map<string, Promise<string | undefined>>();
export function dailyText(d: Daily, version: string): Promise<string | undefined> {
  const key = `${d.work}/${version}/${d.book}/${d.chapter}/${d.verse}`;
  let p = texts.get(key);
  if (!p) {
    const fromBook = () => fetchBook(d.work, version, d.book).then((b) => b.chapters[String(d.chapter)]?.verses.find((v) => v.v === d.verse)?.t);
    const url = dailyFileUrl(d);
    p = url
      ? fetch(url)
          .then((r) => (r.ok ? r.json() : null))
          .then((f) => textFromDailyFile(f, d, version))
          .catch(() => undefined)
          .then((t) => t ?? fromBook())
      : fromBook();
    p.catch(() => texts.delete(key)); // (offline: a later try may work)
    texts.set(key, p);
  }
  return p;
}

/** The version the card reads a work in: the reader's own first choice, else the work's default. */
const versionOf = (work: string) => getSettings().versions[work]?.[0] ?? DEFAULT_VERSIONS[work]?.[0] ?? "";

// Home (the site's address, or /read; Library Across's Home has no card): ask for today's text as soon as this script runs, before React hydrates
// and the card's effect would (the verse is Home's largest text: test round Dec 28, LCP 11.5 s on a slow phone link).
if (typeof window !== "undefined" && SITE_SIDE === "scriptures" && (location.pathname === "/" || location.pathname === "/read")) {
  try {
    const d = dailyVerse(new Date(), getMyScriptures(), religionsOfWork);
    const v = versionOf(d.work);
    if (v) void dailyText(d, v).catch(() => undefined);
  } catch {
    /* (storage blocked: the card asks itself) */
  }
}

/** The reader's choice: "1" minimized, "0" opened (kept open); absent: the default (simple-home.ts dailyStart). */
const MIN_KEY = "gs:daily-min:v1";

/** This device is a phone (the same rule as the first visit's mode: simple-home.ts isPhone). */
function onPhone() {
  try {
    return isPhone(matchMedia("(pointer: coarse)").matches, screen.width, screen.height);
  } catch {
    return false;
  }
}

function readFlag(key: string, value: string) {
  try {
    return localStorage.getItem(key) === value;
  } catch {
    return false;
  }
}
function writeFlag(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

/**
 * Verse of the day (or a random verse) at the top of the library. Three ways to show it: open, minimized
 * to one line (stays minimized on later days), or hidden until tomorrow (a small link brings it back).
 */
export function DailyVerse({ versionsFor, onNavigate, bare = false, lazy = false }: { versionsFor: (work: string) => string[]; onNavigate?: () => void; bare?: boolean; lazy?: boolean }) {
  // bare: no margins of its own (Home's Today card places it)
  const m = bare ? "" : "mx-3 mt-3";
  // lazy (the reader's menu): nothing is fetched until the card's place is on screen (a closed menu, or Advanced,
  // where the menu hides it, never asks: test round Dec 28, every reader page fetched a 122 KB book for it)
  const [visible, setVisible] = useState(!lazy);
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (visible) return;
    const el = slot.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        setVisible(true);
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);
  const [text, setText] = useState<string | null>(null);
  const [mode, setMode] = useState<"open" | "min" | "hidden" | null>(null);
  /** A shuffled pick (null = today's verse). */
  const [pick, setPick] = useState<{ d: Daily; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  /** Today's text couldn't be read (offline, a missing verse): no card, never an empty one. */
  const [failed, setFailed] = useState(false);
  /** The reader tapped to open the verse but it couldn't be read: the strip stays, saying so (it doesn't vanish). */
  const [missed, setMissed] = useState(false);
  // My scriptures (phase 2): today's verse from the chosen traditions when the list has theirs
  const chosen = useMyScriptures();
  const { simple } = useMode();
  const today = dailyVerse(new Date(), chosen, religionsOfWork);
  const d = pick?.d ?? today;
  const versions = versionsFor(d.work);
  const version = versions[0] ?? DEFAULT_VERSIONS[today.work]?.[0];
  useEffect(() => {
    if (!visible) return;
    let live = true;
    // (a new verse, e.g. after My scriptures changed: no old text or old failure meanwhile)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting the fetched text for the new verse
    setText(null);
    setFailed(false);
    setMissed(false);
    const t = setTimeout(
      () =>
        live &&
        setMode(
          dailyStart({
            hiddenToday: readFlag(KEY, todayKey()),
            saved: readFlag(MIN_KEY, "1") ? "min" : readFlag(MIN_KEY, "0") ? "open" : null,
            bare,
            phone: onPhone(),
            simple,
          }),
        ),
      0,
    );
    dailyText(today, versionsFor(today.work)[0] ?? DEFAULT_VERSIONS[today.work]?.[0] ?? "")
      .then((t) => {
        if (!live) return;
        setFailed(!t);
        if (t) setText(t);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      clearTimeout(t);
    };
    // today's verse only changes with the date; versionsFor is recreated by the parent each render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today.work, today.book, today.chapter, today.verse, version, simple, visible]);
  const book = findBook(d.work, d.book);
  const ref = `${chapterTitle(book, d.chapter, d.book)}:${d.verse}`;
  // Today's date, on the real verse of the day only (local time, as dailyVerse picks it)
  const head = pick ? "Random verse" : `Verse of the day · ${dateLabel(new Date())}`;
  // Open, still fetching the verse's text: the open card's room is kept (3 lines of text, as most
  // verses fill), so the library list below doesn't jump down when the card arrives (layout shift).
  // Before the card knows how it shows (the server's HTML, hydration, a lazy card not yet on screen): its room is
  // kept already, in the shape it most likely takes (Home: open; the menu: one line), with nothing that depends on the
  // date (the server's day can differ from the reader's). Test round Dec 28: Home shifted 0.11 when the card arrived.
  if (!mode && !bare)
    return (
      <div ref={slot} aria-hidden className={m}>
        <span className="block min-h-11 rounded-xl border border-accent/30 bg-accent-soft/60 desk:min-h-9" />
      </div>
    );
  if (mode === "open" && failed) return null;
  if (!mode || (mode === "open" && text === null))
    return (
      <div ref={slot} aria-hidden className={`relative ${m} rounded-xl border border-accent/30 bg-accent-soft/60 p-3 desk:pr-24`}>
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-accent">{mode ? head : "\u00a0"}</span>
        <span className={`mt-1 block min-h-[4.125em] font-serif ${bare ? "text-base" : "text-sm"} leading-snug`} />
        <span className="mt-1 block text-xs font-medium text-muted">{mode ? `${ref} · ${book?.religion.name}` : "\u00a0"}</span>
        {/* (the phone's row of buttons) */}
        <span className="-mb-2 mt-1 block h-11 desk:hidden" />
      </div>
    );
  const shown = pick?.text ?? text;
  const shuffle = async () => {
    setBusy(true);
    const got = await randomVerse();
    setBusy(false);
    if (got) setPick(got);
  };
  const open = () => {
    writeFlag(KEY, null);
    writeFlag(MIN_KEY, "0"); // (opened by the reader: it stays open for them)
    // (offline, or a missing verse: an open card would show nothing, so the one-line strip stays and says so)
    if (failed && !pick) {
      setMissed(true);
      setMode("min");
    } else setMode("open");
  };
  // Phone: 44px buttons in a row under the verse (thumb-sized); a computer: small ones at the top right
  // (a phone has room for a word beside each icon: UX study, Dec 15, "icon-only buttons")
  const btn = "flex h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2 text-muted hover:bg-panel hover:text-ink disabled:opacity-50 desk:h-8 desk:w-8 desk:min-w-0 desk:px-0";
  const lbl = "text-xs desk:hidden";

  if (mode === "hidden")
    return (
      <button type="button" onClick={open} className={`${bare ? "" : "mx-3 mt-2"} flex items-center gap-1.5 rounded-lg px-1 py-1 text-xs text-faint hover:text-ink`}>
        <SunIcon /> Show verse of the day
      </button>
    );

  if (mode === "min")
    return (
      // One line, one tap (44px tall on a phone): "Verse of the day · Tue, Dec 2 · John 3:16 ▸" opens the card in place.
      <div className={m}>
        <button
          type="button"
          onClick={open}
          aria-expanded={false}
          title={missed ? "Couldn’t load the verse (offline?)" : "Show the verse"}
          className="flex min-h-11 w-full items-center gap-1.5 rounded-xl border border-accent/30 bg-accent-soft/60 px-3 text-left text-xs hover:bg-accent-soft desk:min-h-9"
        >
          <span className="shrink-0 text-accent">
            <SunIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-ink">
              {head} · {ref}
            </span>
            {missed && (
              <span role="status" className="block text-muted">
                Couldn’t load the verse
              </span>
            )}
          </span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted" aria-hidden>
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    );

  return (
    <div className={`relative ${m} rounded-xl border border-accent/30 bg-accent-soft/60 p-3 desk:pr-24`}>
      <Link href={readHref(d, versions.length ? versions : undefined, d.verse)} onClick={onNavigate} className="block">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-accent">{head}</span>
        <span className={`mt-1 line-clamp-3 block min-h-[4.125em] font-serif ${bare ? "text-base" : "text-sm"} leading-snug text-ink ${busy ? "opacity-50" : ""}`}>“{shown}”</span>
        {/* the reference reads as a link: the whole card opens the passage */}
        <span className="mt-1 block text-xs font-medium text-muted">
          <span className="text-accent underline underline-offset-2">{ref} →</span> · {book?.religion.name}
        </span>
      </Link>
      {pick && (
        <button type="button" onClick={() => setPick(null)} className="mt-1 text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
          Back to today’s verse
        </button>
      )}
      <div className="-mb-2 -mr-2 mt-1 flex justify-end desk:absolute desk:right-1 desk:top-1 desk:m-0">
        <button type="button" aria-label="Shuffle: show a random verse" title={chosen.length ? "Random verse from your scriptures" : "Random verse from anywhere in the library"} disabled={busy} onClick={shuffle} className={btn}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
          </svg>
          <span className={lbl}>Shuffle</span>
        </button>
        <button
          type="button"
          aria-label="Minimize"
          title="Minimize to one line (stays small until you open it)"
          onClick={() => {
            writeFlag(MIN_KEY, "1");
            setMode("min");
          }}
          className={btn}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M5 12h14" />
          </svg>
          <span className={lbl}>Minimize</span>
        </button>
        <button
          type="button"
          aria-label="Hide until tomorrow"
          title="Hide until tomorrow (“Show verse of the day” brings it back)"
          onClick={() => {
            writeFlag(KEY, todayKey());
            setMode("hidden");
          }}
          className={btn}
        >
          <CloseIcon width={14} height={14} />
          <span className={lbl}>Hide</span>
        </button>
      </div>
    </div>
  );
}

const SunIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
