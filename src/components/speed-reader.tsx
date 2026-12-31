"use client";
/**
 * Speed reader (study lab, hub 7a62bb28): any chapter on the site flashed one word at a time (rapid serial visual
 * presentation), from 60 to 1500 words a minute. Each word's focus letter, about a third of the way in, sits at the
 * same spot every time, so the eye never has to move. Longer stops at the end of a sentence or a clause. Pausing shows
 * the verse in full, exactly as written, with the word marked. Arabic and other joined scripts are shown whole (never
 * cut into pieces), right to left where they are written that way. Visual reading only: no sound.
 * The last text, place, speed and the comprehension option are kept on this device.
 * Honest about what it does (Dec 22, docs/psychology-for-people-and-ai.md rec. 10; Rayner et al. 2016): reading faster
 * costs understanding, so it says so up front, starts at a modest 250 words a minute, and always has a plain Pause.
 *
 * Refresh (Dec 23, my brother's hub 2b39107e "refresh and user improvement of speed reader"):
 *  - a way in from any chapter: the reader's Aa panel / sheet has "Speed read this chapter" (speed-read-row.tsx), which
 *    opens ?r=work/version/book/chapter; the older ?ch=psa.23 (Study lab "Try this") still works;
 *  - what is being read is one line ("Genesis 1 · KJV", Change), so on a phone the words are on the first screen;
 *  - big Play / Pause and back / forward a sentence, speed − and + beside them, a place slider you can drag;
 *  - a gentle start (the first words after Play stay a little longer) on top of the pauses at punctuation and long words;
 *  - two ways to show the text: One word (flashed in place) or Phrases (the verse stays still and a few words at a
 *    time are lit, nothing flashes): Phrases is chosen by itself when the device asks for reduced motion;
 *  - "Read normally from here" opens the chapter in the reader at the verse; "Picking up where you left off";
 *  - keys: Space, ← →, ↑ ↓ for speed, Home, Esc, hold S; a quiet spoken status for screen readers (the flashing word
 *    itself is hidden from them: words announced one by one at speed are noise).
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { adjacentChapters, booksOfWork, chapterTitle, findBook, getVersion, readHref } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import { getLanguage } from "@/lib/languages";
import { labBest } from "@/lib/lab-badges";
import {
  graphemes,
  parseSpeedRead,
  phraseEnd,
  rampFactor,
  sentenceBack,
  sentenceForward,
  splitWord,
  stepMs,
  stepWpm,
  tokenize,
  verseStartIndex,
  versionsInOrder,
  workGroups,
  type Token,
  type Verse,
} from "@/lib/speed-reader";
import { LabTopBar } from "./lab-top-bar";
import { NextIcon, PrevIcon } from "./icons";

const STORE = "va-speed-reader";
const PRESETS = [150, 250, 400, 600, 1000];
const MIN_WPM = 60;
const MAX_WPM = 1500;
/** No word is shown for less than this, so very high speeds stay steady. */
const FLOOR_MS = 35;
/** Where the focus letter sits, from the start of the line. */
const FOCUS_AT = 38;

type Pick = { work: string; version: string; book: string; chapter: number };
/** One word flashed in place, or the verse kept still with a short phrase lit (nothing flashes). */
type Mode = "word" | "phrase";
const DEFAULT_PICK: Pick = { work: "bible", version: "kjv", book: "gen", chapter: 1 };
const keyOf = (p: Pick) => `${p.work}/${p.version}/${p.book}/${p.chapter}`;

type Load =
  | { key: string; status: "error"; message: string }
  | { key: string; status: "ok"; verses: Verse[]; tokens: Token[]; mean: number; cum: number[] };

/**
 * About how fast adults read English non-fiction silently, used for "time saved": Brysbaert (2019), "How many words do
 * we read per minute? A review and meta-analysis of reading rate", Journal of Memory and Language 109, 104047
 * (doi:10.1016/j.jml.2019.104047): 238 words a minute, most adults between about 175 and 300.
 */
const USUAL_WPM = 238;
/** The short citation shown beside it. */
const USUAL_SOURCE = "Brysbaert, 2019, a review of 190 reading studies";

/** One stretch read in a session: a chapter from where you started to where you stopped. */
type Item = { seg: number; title: string; from: number; to: number; fromLabel: string; toLabel: string; words: number; ms: number };

/** "Genesis 1, verses 1-31" (or "verse 4" when it stayed in one verse). */
const itemTitle = (it: Item) => `${it.title}, ${it.from === it.to ? `verse ${it.fromLabel}` : `verses ${it.fromLabel}-${it.toLabel}`}`;

/** Time saved against the usual pace; a slower reading shows as extra time. */
function savedText(words: number, ms: number) {
  const d = (words / USUAL_WPM) * 60000 - ms;
  return d >= 0 ? `${formatTime(d)} saved` : `${formatTime(-d)} extra`;
}

/** One finished reading of a chapter, rated at the speed actually read. */
type Rating = { round: number; title: string; wpm: number; rating: number };

/** A pick that the catalog can serve: unknown parts fall back to the work's first book, usual version, chapter 1. */
function validPick(p: Partial<Pick>): Pick | null {
  if (!p.work) return null;
  const books = booksOfWork(p.work);
  const versions = versionsInOrder(p.work);
  if (!books.length || !versions.length) return null;
  const version = versions.some((v) => v.id === p.version) ? p.version! : versions[0].id;
  const book = books.find((b) => b.id === p.book) ?? books[0];
  const max = book.chapters ?? 1;
  const chapter = typeof p.chapter === "number" && p.chapter >= 1 && p.chapter <= max ? Math.floor(p.chapter) : 1;
  return { work: p.work, version, book: book.id, chapter };
}

function fontFor(lang: string): CSSProperties | undefined {
  if (lang === "he" || lang === "yi") return { fontFamily: 'var(--font-hebrew), "SBL Hebrew", "Ezra SIL", serif' };
  if (lang === "ar" || lang === "fa" || lang === "ur") return { fontFamily: 'var(--font-arabic), "Noto Naskh Arabic", serif' };
  if (lang === "el") return { fontFamily: "var(--font-greek), var(--font-serif)" };
  return undefined;
}

/** The clock, read only inside the reading timer's effect and callbacks. */
const now = () => Date.now();

const clampWpm = (n: number) => Math.max(MIN_WPM, Math.min(MAX_WPM, Math.round(n)));

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m % 60).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/* ---------------- the word box ---------------- */

function Flash({ word, dir, lang }: { word: string; dir: "ltr" | "rtl"; lang: string }) {
  const parts = splitWord(word);
  const len = graphemes(word).length;
  const size = len > 16 ? "text-xl sm:text-3xl" : len > 12 ? "text-2xl sm:text-4xl" : len > 9 ? "text-3xl sm:text-5xl" : "text-4xl sm:text-6xl";
  // A word shown whole (Arabic, Indic) grows smaller with length and, as a last resort, wraps instead of being cut off.
  const wholeSize = len > 28 ? "text-base sm:text-2xl" : len > 20 ? "text-lg sm:text-3xl" : len > 14 ? "text-xl sm:text-4xl" : len > 9 ? "text-2xl sm:text-5xl" : "";
  const tick: CSSProperties = { insetInlineStart: `calc(${FOCUS_AT}% + 0.28em)` };
  return (
    <span dir={dir} lang={lang} className={`absolute inset-0 block ${size}`} style={fontFor(lang)}>
      <span aria-hidden className="absolute top-8 h-3 w-0.5 bg-accent" style={tick} />
      <span aria-hidden className="absolute bottom-4 h-3 w-0.5 bg-accent" style={tick} />
      {parts ? (
        <span className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 whitespace-nowrap py-2 leading-normal">
          <span className="flex shrink-0 justify-end text-ink" style={{ width: `${FOCUS_AT}%` }}>
            <span>{parts.before}</span>
          </span>
          <span className="min-w-0 flex-1 overflow-hidden text-start">
            <span className="font-semibold text-accent">{parts.focus}</span>
            <span className="text-ink">{parts.after}</span>
          </span>
        </span>
      ) : (
        <span
          className={`absolute inset-x-0 top-1/2 block -translate-y-1/2 px-3 py-2 text-center leading-normal text-ink [overflow-wrap:anywhere] ${wholeSize}`}
        >
          {word}
        </span>
      )}
    </span>
  );
}

/** The verse exactly as written, the current word marked. */
function Context({ text, s, e, dir, lang, big = false }: { text: string; s: number; e: number; dir: "ltr" | "rtl"; lang: string; big?: boolean }) {
  return (
    <p dir={dir} lang={lang} className={`font-serif leading-relaxed text-ink ${big ? "text-xl sm:text-2xl" : "text-lg"}`} style={fontFor(lang)}>
      {text.slice(0, s)}
      <mark className="rounded bg-accent-soft px-0.5 text-ink">{text.slice(s, e)}</mark>
      {text.slice(e)}
    </p>
  );
}

/* ---------------- the page ---------------- */

export function SpeedReader() {
  const groups = useMemo(() => workGroups(), []);
  const [pick, setPick] = useState<Pick>(DEFAULT_PICK);
  const key = keyOf(pick);
  const [load, setLoad] = useState<Load | null>(null);
  const [pos, setPos] = useState<{ key: string; i: number }>({ key: keyOf(DEFAULT_PICK), i: 0 });
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [wpm, setWpm] = useState(250);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const [stats, setStats] = useState({ words: 0, ms: 0 });
  /** "Clear session" asks for a second tap before it wipes anything. */
  const [confirmClear, setConfirmClear] = useState(false);
  /** The stretches read this session, and the current one's number (a new one on each chapter pick or re-read). */
  const [items, setItems] = useState<Item[]>([]);
  const [seg, setSeg] = useState(0);
  const [check, setCheck] = useState(false);
  const [ratings, setRatings] = useState<Rating[]>([]);
  /** Counts finished readings, so a re-read can be rated again. */
  const [round, setRound] = useState(0);
  /** This reading of this chapter: words and time, for the speed actually read. */
  const [chap, setChap] = useState({ key: "", words: 0, ms: 0 });
  /** How much of the current word was already shown before a pause or a speed change. */
  const partRef = useRef<{ key: string; i: number; frac: number } | null>(null);
  const [restored, setRestored] = useState(false);
  const [mode, setMode] = useState<Mode>("word");
  /** The reader picked the mode themselves (only then is it kept: an automatic choice follows the device each visit). */
  const [modeChosen, setModeChosen] = useState(false);
  /** Phrases were chosen for this reader because the device asks for reduced motion (said beside the choice). */
  const [calm, setCalm] = useState(false);
  /** The text / version / book / chapter pickers, folded into one line until "Change". */
  const [showPick, setShowPick] = useState(false);
  /** The chapter whose saved place was picked up on arrival (a quiet "where you left off" until Play). */
  const [resumed, setResumed] = useState<string | null>(null);
  /** Words (or phrases) shown since Play, for the gentle start; a jump starts it again. */
  const rampRef = useRef(0);
  const mainRef = useRef<HTMLElement>(null);
  const areaRef = useRef<HTMLElement>(null);
  /** A verse to start at once its chapter has loaded (?at=). */
  const startAt = useRef<{ key: string; verse: string } | null>(null);

  const book = findBook(pick.work, pick.book);
  const version = getVersion(pick.version);
  const lang = version?.language ?? "en";
  const dir = version?.dir ?? "ltr";
  const versions = useMemo(() => versionsInOrder(pick.work), [pick.work]);
  const books = useMemo(() => booksOfWork(pick.work), [pick.work]);
  const chapters = book?.chapters ?? 1;

  const ready = load?.key === key && load.status === "ok" ? load : null;
  const loadError = load?.key === key && load.status === "error" ? load.message : null;
  const tokens = ready?.tokens ?? [];
  const idx = pos.key === key ? Math.max(0, Math.min(pos.i, tokens.length - 1)) : 0;
  const token: Token | undefined = tokens[idx];
  const verse = token && ready ? ready.verses[token.verse] : undefined;
  const word = token && verse ? verse.t.slice(token.s, token.e) : "";
  const finished = doneKey === key;
  const title = chapterTitle(book, pick.chapter);
  // The grid's verse number, with the source's own number in brackets where it differs (a text shown as published:
  // "Luke 1:46 (46a, 48a, 46b, 47, 48b)"; two extra rows after Mark 16:20 would otherwise both read "Mark 16:9").
  const reference = verse ? `${title}:${verse.v}${verse.n ? ` (${verse.n})` : ""}` : title;
  const next = adjacentChapters({ work: pick.work, book: pick.book, chapter: pick.chapter }).next;

  // The last pick, place, speed and options, after hydration.
  useEffect(() => {
    let saved: Pick | null = null;
    let savedAt = 0;
    let modeSaved: Mode | null = null;
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Pick> & { i?: number; wpm?: number; check?: boolean; mode?: Mode };
        const p = validPick(s);
        if (p && groups.some((g) => g.works.some((w) => w.id === p.work))) {
          saved = p;
          // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the saved pick once, after hydration
          setPick(p);
          if (keyOf(p) === `${s.work}/${s.version}/${s.book}/${s.chapter}` && typeof s.i === "number") {
            savedAt = s.i;
            setPos({ key: keyOf(p), i: s.i });
            if (s.i > 0) setResumed(keyOf(p));
          }
        }
        if (typeof s.wpm === "number") setWpm(clampWpm(s.wpm));
        if (typeof s.check === "boolean") setCheck(s.check);
        if (s.mode === "word" || s.mode === "phrase") modeSaved = s.mode;
      }
    } catch {
      /* (no storage here: start at Genesis 1) */
    }
    // Never chosen: a device that asks for reduced motion starts with Phrases (nothing flashes).
    if (modeSaved) {
      setMode(modeSaved);
      setModeChosen(true);
    } else if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setMode("phrase");
      setCalm(true);
    }
    // ?r=work/version/book/chapter (&at=verse), from the reader's "Speed read this chapter", or ?ch=psa.23 (the Study
    // lab index's "Try this"): that chapter, in that version (or the usual one), then out of the address, so a reload
    // keeps what the reader picks next. The same chapter as last time keeps its place (unless a verse is asked for).
    const asked = parseSpeedRead(window.location.search);
    const known = asked && groups.some((g) => g.works.some((w) => w.id === asked.work));
    const p = asked && known ? validPick(asked) : null;
    if (asked && p && p.book === asked.book && p.chapter === asked.chapter) {
      const same = saved && keyOf(saved) === keyOf(p) && !asked.verse;
      setPick(p);
      setPos({ key: keyOf(p), i: same ? savedAt : 0 });
      if (!same) setResumed(null);
      if (asked.verse) startAt.current = { key: keyOf(p), verse: asked.verse };
    }
    if (asked) {
      try {
        window.history.replaceState(window.history.state, "", window.location.pathname);
      } catch {
        /* (the address keeps its query: harmless) */
      }
    }
    setRestored(true);
  }, [groups]);

  // Keep the place: whenever paused, and while reading every 20 words (in Phrases, each new phrase, at most once a
  // second); and when the page closes or is left. The mode is kept only once the reader has picked it.
  const saveRef = useRef<string | null>(null);
  const savedAtRef = useRef(0);
  useEffect(() => {
    if (!restored || !ready) return;
    const json = JSON.stringify({ ...pick, i: idx, wpm, check, ...(modeChosen ? { mode } : {}) });
    saveRef.current = json;
    const t = now();
    const due = !playing || idx % 20 === 0 || (mode === "phrase" && t - savedAtRef.current >= 1000);
    if (!due) return;
    savedAtRef.current = t;
    try {
      localStorage.setItem(STORE, json);
    } catch {
      /* (private mode: nothing kept) */
    }
  }, [restored, ready, pick, idx, wpm, check, playing, mode, modeChosen]);
  useEffect(() => {
    const flush = () => {
      try {
        if (saveRef.current) localStorage.setItem(STORE, saveRef.current);
      } catch {
        /* (private mode) */
      }
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  // The chapter's text (each book file is fetched once and shared with the reader's cache).
  useEffect(() => {
    if (!restored) return; // (the saved or asked-for chapter first: never Genesis 1 on the way)
    let live = true;
    fetchBook(pick.work, pick.version, pick.book)
      .then((b) => {
        const ch = b.chapters[String(pick.chapter)];
        if (!ch) throw new Error("This chapter isn't in this version.");
        const verses = (ch.verses ?? []) as Verse[];
        const t = tokenize(verses);
        if (!t.length) throw new Error("This chapter has no text in this version.");
        const cum = [0];
        for (const k of t) cum.push(cum[cum.length - 1] + k.weight);
        if (!live) return;
        setLoad({ key, status: "ok", verses, tokens: t, mean: cum[t.length] / t.length, cum });
        // ?at=: start at that verse
        if (startAt.current?.key === key) {
          const vi = verses.findIndex((v) => v.v === startAt.current?.verse);
          if (vi >= 0) setPos({ key, i: verseStartIndex(t, vi) });
          startAt.current = null;
        }
      })
      .catch((e: unknown) => {
        if (!live) return;
        const msg = String((e as Error)?.message ?? e);
        setPlaying(false); // (a next chapter that can't load doesn't stay on "Pause")
        const offline = typeof navigator !== "undefined" && !navigator.onLine;
        setLoad({
          key,
          status: "error",
          message: offline
            ? "You seem to be offline. Chapters you have opened before, or saved in Downloads, can still be read."
            : msg.includes("Not available") ? "This book isn't in this version. Try another version." : msg,
        });
      });
    return () => {
      live = false;
    };
  }, [restored, key, pick.work, pick.version, pick.book, pick.chapter]);

  // Play (again) starts gently.
  useEffect(() => {
    if (playing) rampRef.current = 0;
  }, [playing]);

  /**
   * The running clock between steps: the step that comes next (key, word), when it was due to start (so a late timer
   * makes the next one shorter and the real pace stays the speed shown), and the wall time already counted.
   */
  const flowRef = useRef<{ key: string; i: number; due: number; counted: number } | null>(null);

  // The last word lit with this one: itself, or the end of its phrase in Phrases.
  const stepTo = mode === "phrase" && ready && token ? phraseEnd(tokens, idx) : idx;

  // One timer at a time: each word (or phrase) schedules the next, and any change (pause, speed, a jump) clears it.
  // Pauses scale by the chapter's mean so the average pace is the speed chosen; the first few steps after Play stay a
  // little longer (rampFactor). A step cut short by a pause or a speed change keeps what was already shown, and its
  // time still counts.
  useEffect(() => {
    if (!playing || !ready || !token) {
      flowRef.current = null;
      return;
    }
    const t0 = now();
    const flow = flowRef.current && flowRef.current.key === key && flowRef.current.i === idx ? flowRef.current : null;
    flowRef.current = null;
    // Continuing from the step before: start from when it was due (unless far behind, e.g. a throttled tab), and count
    // time from where it stopped counting. Otherwise from now.
    const begin = flow && t0 - flow.due < 250 ? flow.due : t0;
    const counted = flow ? flow.counted : t0;
    const full = stepMs(ready.tokens, idx, stepTo, slow ? wpm / 2 : wpm, ready.mean, FLOOR_MS, rampFactor(rampRef.current));
    const part = partRef.current;
    const doneFrac = part && part.key === key && part.i === idx ? part.frac : 0;
    const due = begin + full * (1 - doneFrac);
    let fired = false;
    const vi = token.verse;
    const label = ready.verses[vi].n ?? ready.verses[vi].v;
    const add = (words: number, ms: number) => {
      setItems((list) => {
        const last = list[list.length - 1];
        if (last && last.seg === seg) {
          const lower = words > 0 && vi < last.from;
          const higher = words > 0 && vi > last.to;
          const it: Item = {
            ...last,
            words: last.words + words,
            ms: last.ms + ms,
            from: lower ? vi : last.from,
            fromLabel: lower ? label : last.fromLabel,
            to: higher ? vi : last.to,
            toLabel: higher ? label : last.toLabel,
          };
          return [...list.slice(0, -1), it];
        }
        if (!words) return list; // (a pause before the first word isn't a reading yet)
        return [...list, { seg, title, from: vi, to: vi, fromLabel: label, toLabel: label, words, ms }];
      });
      setStats((st) => ({ words: st.words + words, ms: st.ms + ms }));
      setChap((c) => (c.key === key ? { key, words: c.words + words, ms: c.ms + ms } : { key, words, ms }));
    };
    const id = setTimeout(
      () => {
        fired = true;
        partRef.current = null;
        rampRef.current++;
        const t = now();
        add(stepTo - idx + 1, t - counted); // (real elapsed time: the average, time saved and the badge use it)
        if (stepTo + 1 >= ready.tokens.length) {
          setPlaying(false);
          setDoneKey(key);
          setRound((r) => r + 1);
        } else {
          flowRef.current = { key, i: stepTo + 1, due, counted: t };
          setPos({ key, i: stepTo + 1 });
        }
      },
      Math.max(0, due - t0),
    );
    return () => {
      clearTimeout(id);
      if (fired) return;
      const t = now();
      const shown = Math.max(0, t - begin);
      partRef.current = { key, i: idx, frac: Math.min(1, doneFrac + (full > 0 ? shown / full : 1)) };
      add(0, t - counted);
    };
  }, [playing, ready, token, idx, stepTo, wpm, slow, key, seg, title]);

  // An unanswered "tap again to clear" goes back to normal after a few seconds.
  useEffect(() => {
    if (!confirmClear) return;
    const id = setTimeout(() => setConfirmClear(false), 4000);
    return () => clearTimeout(id);
  }, [confirmClear]);

  // A hidden tab pauses.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") setPlaying(false);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const jump = (i: number) => {
    if (!tokens.length) return;
    rampRef.current = 0;
    setResumed(null);
    setDoneKey(null);
    setPos({ key, i: Math.max(0, Math.min(tokens.length - 1, i)) });
  };

  const toggle = () => {
    if (!ready) return;
    setResumed(null);
    if (finished) {
      setDoneKey(null);
      setChap({ key, words: 0, ms: 0 });
      setSeg((n) => n + 1);
      setPos({ key, i: 0 });
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const back = () => jump(sentenceBack(tokens, idx));
  const toStart = () => {
    setPlaying(false);
    jump(0);
  };
  const toVerseStart = () => {
    let j = idx;
    while (j > 0 && tokens[j - 1].verse === tokens[idx].verse) j--;
    jump(j);
  };
  const clearSession = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    setStats({ words: 0, ms: 0 });
    setRatings([]);
    setItems([]);
    setSeg((n) => n + 1);
    setChap({ key, words: 0, ms: 0 });
  };
  const forward = () => jump(sentenceForward(tokens, idx));
  const faster = (d: 1 | -1) => setWpm((w) => stepWpm(w, d, MIN_WPM, MAX_WPM));

  const choose = (p: Pick | null, play = false) => {
    if (!p) return;
    setPlaying(play);
    setDoneKey(null);
    setChap({ key: keyOf(p), words: 0, ms: 0 });
    setSeg((n) => n + 1);
    setPick(p);
    setPos({ key: keyOf(p), i: 0 });
  };

  // Space plays and pauses, ← → move a sentence, ↑ ↓ change the speed, Home goes to the start, Esc pauses, holding S
  // reads at half speed.
  useEffect(() => {
    const isField = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    };
    // Only when focus is in the reader or on nothing in particular (the page itself), so the keys still scroll and
    // work everywhere else on the page.
    const ours = (t: EventTarget | null) => {
      const el = t as Node | null;
      return !el || el === document.body || el === document.documentElement || el === mainRef.current || !!areaRef.current?.contains(el);
    };
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || isField(e.target) || !ours(e.target)) return;
      if (e.key === " " || e.key === "Spacebar") {
        if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return; // (the button itself answers)
        e.preventDefault();
        if (!e.repeat) toggle();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        // (in a right-to-left text, left is forward)
        e.preventDefault();
        if ((e.key === "ArrowRight") === (dir === "ltr")) forward();
        else back();
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        faster(e.key === "ArrowUp" ? 1 : -1);
      } else if (e.key === "Home") {
        e.preventDefault();
        toStart();
      } else if (e.key === "Escape") {
        if (playing) setPlaying(false);
      } else if (e.key === "s" || e.key === "S") setSlow(true);
    };
    const up = (e: KeyboardEvent) => {
      if (!ours(e.target) && !slow) return;
      if (e.key === "s" || e.key === "S") setSlow(false);
    };
    const blur = () => setSlow(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  });

  const progress = tokens.length > 1 ? idx / (tokens.length - 1) : 0;
  const avg = stats.ms > 1000 ? Math.round(stats.words / (stats.ms / 60000)) : 0;
  const chapWpm = chap.key === key && chap.ms > 1000 ? Math.round(chap.words / (chap.ms / 60000)) : wpm;
  // a whole chapter read (at least 9 words in 10 of it this time through) at its real speed, for the study lab's badges
  useEffect(() => {
    if (finished && ready && chap.key === key && chap.ms > 1000 && chap.words >= ready.tokens.length * 0.9) labBest("wpm", chapWpm);
  }, [finished, ready, chap, key, chapWpm]);
  const askRating = finished && check && !ratings.some((r) => r.round === round);
  const lastRating = finished ? ratings.find((r) => r.round === round) : undefined;
  const left = ready ? ((ready.cum[tokens.length] - ready.cum[idx]) / ready.mean) * (60000 / wpm) : 0;
  const noFocus = (e: MouseEvent) => e.preventDefault(); // (a click doesn't keep focus, so Space stays play / pause)

  const btn = "min-h-11 rounded-xl border border-line px-3 text-sm font-medium text-ink hover:bg-raised disabled:opacity-50";
  const big = "flex min-h-14 min-w-14 items-center justify-center rounded-2xl border border-line px-3 text-base font-medium text-ink hover:bg-raised disabled:opacity-50";
  const select = "min-h-11 w-full rounded-lg border border-line bg-raised px-2 text-sm text-ink";
  const phrase = mode === "phrase";
  const readHere = verse ? readHref({ work: pick.work, book: pick.book, chapter: pick.chapter }, [pick.version], verse.v) : undefined;
  // What a screen reader hears when it changes (never each word: that would be noise at any speed)
  const status = !ready ? "" : playing ? `Reading ${title}` : finished ? `End of ${title}` : idx > 0 ? `Paused at ${reference}` : "";

  return (
    <main ref={mainRef} className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Speed reader</p>
          <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">Read at the pace you choose</h1>
          <p className="text-sm text-muted sm:text-base">
            Words appear one by one in the same place, so your eyes can stay still, or a few at a time in the still verse. Start slow, then raise the speed a little at a time. Pause
            whenever you like to see the whole verse.
          </p>
          {/* (Dec 22, rec. 10: honest about the trade) */}
          <p className="rounded-lg bg-raised px-3 py-2 text-sm text-muted">
            Reading faster means taking in less: research on speed reading finds that understanding drops as speed goes up. It&rsquo;s best for
            going back over a passage you already know, not for a first reading.
          </p>
        </header>

        {/* What to read: one line, the pickers behind "Change" */}
        <section className="rounded-2xl border border-line bg-panel p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 text-sm text-ink">
              <span className="font-semibold">{title}</span>
              <span className="text-muted"> · {version?.abbr ?? pick.version}</span>
            </p>
            <button
              type="button"
              onClick={() => setShowPick((v) => !v)}
              onMouseDown={noFocus}
              aria-expanded={showPick}
              aria-controls="sr-pick"
              className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-accent-text hover:bg-raised"
            >
              {showPick ? "Done" : "Change"}
            </button>
          </div>
          {showPick && (
            <div id="sr-pick" className="mt-2 grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Text</span>
                <select value={pick.work} onChange={(e) => choose(validPick({ work: e.target.value }))} className={select}>
                  {groups.map((g) => (
                    <optgroup key={g.shelf} label={g.shelf}>
                      {g.works.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Version</span>
                <select value={pick.version} onChange={(e) => choose({ ...pick, version: e.target.value })} className={select}>
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.abbr}: {v.name} ({getLanguage(v.language).name})
                    </option>
                  ))}
                </select>
              </label>
              {books.length > 1 && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-muted">Book</span>
                  <select value={pick.book} onChange={(e) => choose({ ...pick, book: e.target.value, chapter: 1 })} className={select}>
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Chapter</span>
                <select value={pick.chapter} onChange={(e) => choose({ ...pick, chapter: Number(e.target.value) })} className={select}>
                  {Array.from({ length: chapters }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {chapterTitle(book, n)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </section>

        {/* The reader */}
        <section ref={areaRef} className="space-y-3" aria-label="Reader">
          <p role="status" aria-live="polite" className="sr-only">
            {status}
          </p>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium text-muted">{reference}</span>
            <span className="text-faint">{phrase ? "Phrases" : "One word"} · {wpm} wpm</span>
          </div>
          {/* Tap the box to play or pause (the Play button below says the same for keyboards and screen readers). The
              flashing word is hidden from screen readers; Phrases shows the verse itself, which they can read. */}
          <div
            onClick={toggle}
            onMouseDown={noFocus}
            className={`relative w-full cursor-pointer select-none overflow-hidden rounded-2xl border border-line bg-panel ${phrase ? "min-h-44 sm:min-h-52" : "h-44 sm:h-52"}`}
          >
            {verse && (
              <span aria-hidden className="absolute start-4 top-2 text-xs text-faint" dir="ltr">
                {verse.n ?? verse.v}
              </span>
            )}
            {ready && word && verse && token ? (
              phrase ? (
                <div className="px-5 pb-5 pt-7">
                  <Context text={verse.t} s={token.s} e={tokens[stepTo]?.e ?? token.e} dir={dir} lang={lang} big />
                </div>
              ) : (
                <span aria-hidden>
                  <Flash word={word} dir={dir} lang={lang} />
                </span>
              )
            ) : (
              <span className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-muted">{loadError ?? "Loading…"}</span>
            )}
          </div>

          {/* Where you are in the chapter: drag or tap to move */}
          <div className="space-y-1">
            <input
              type="range"
              dir={dir}
              min={0}
              max={Math.max(0, tokens.length - 1)}
              step={1}
              value={ready ? idx : 0}
              disabled={!ready}
              onChange={(e) => jump(Number(e.target.value))}
              aria-label="Place in the chapter"
              aria-valuetext={ready ? `Word ${idx + 1} of ${tokens.length}, ${reference}` : "Loading"}
              className="block h-11 w-full"
              style={{ accentColor: "var(--accent)" }}
            />
            <div className="flex justify-between text-xs text-faint">
              <span>
                Word {ready ? idx + 1 : 0} of {tokens.length} · {Math.round(progress * 100)}%
              </span>
              {ready && <span>about {formatTime(left)} left</span>}
            </div>
          </div>

          {resumed === key && !playing && idx > 0 && verse && (
            <p className="text-center text-sm text-muted">
              Picking up where you left off, at verse {verse.n ?? verse.v}.{" "}
              <button type="button" onClick={toStart} onMouseDown={noFocus} className="min-h-11 font-medium text-accent-text underline underline-offset-2">
                Start over
              </button>
            </p>
          )}

          {/* The main controls: big, for thumbs */}
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <button type="button" onClick={back} onMouseDown={noFocus} disabled={!ready} className={big} aria-label="Back a sentence" title="Back a sentence">
              {dir === "rtl" ? <NextIcon width={22} height={22} /> : <PrevIcon width={22} height={22} />}
            </button>
            <button
              type="button"
              onClick={toggle}
              onMouseDown={noFocus}
              disabled={!ready}
              className="min-h-14 min-w-32 rounded-2xl bg-accent px-6 text-base font-semibold text-accent-ink disabled:opacity-50"
            >
              {playing ? "Pause" : finished ? "Read again" : idx > 0 ? "Continue" : "Play"}
            </button>
            <button type="button" onClick={forward} onMouseDown={noFocus} disabled={!ready} className={big} aria-label="Forward a sentence" title="Forward a sentence">
              {dir === "rtl" ? <PrevIcon width={22} height={22} /> : <NextIcon width={22} height={22} />}
            </button>
          </div>

          {/* Speed, right by Play */}
          <div className="flex items-center justify-center gap-2" role="group" aria-label="Speed">
            <button type="button" onClick={() => faster(-1)} onMouseDown={noFocus} disabled={wpm <= MIN_WPM} className={big} aria-label="Slower">
              <span aria-hidden className="text-xl">−</span>
            </button>
            <span className="min-w-28 text-center text-sm text-ink" aria-live="polite">
              <span className="text-lg font-semibold">{wpm}</span> words a minute
            </span>
            <button type="button" onClick={() => faster(1)} onMouseDown={noFocus} disabled={wpm >= MAX_WPM} className={big} aria-label="Faster">
              <span aria-hidden className="text-xl">+</span>
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {readHere && (
              <Link href={readHere} className={`${btn} inline-flex items-center`}>
                Read normally from here
              </Link>
            )}
            <button type="button" onClick={toVerseStart} onMouseDown={noFocus} disabled={!ready} className={btn}>
              Back to the verse&rsquo;s start
            </button>
            <button
              type="button"
              onMouseDown={noFocus}
              onPointerDown={() => setSlow(true)}
              onPointerUp={() => setSlow(false)}
              onPointerLeave={() => setSlow(false)}
              onPointerCancel={() => setSlow(false)}
              onContextMenu={(e) => e.preventDefault()}
              disabled={!ready}
              className={`${btn} touch-none select-none ${slow ? "bg-accent-soft" : ""}`}
            >
              {slow ? "Half speed" : "Hold to slow down"}
            </button>
          </div>
          <p className="hidden text-center text-xs text-faint md:block">
            Keys: Space to play or pause, ← → a sentence{dir === "rtl" ? " (← goes forward in this right-to-left text)" : ""}, ↑ ↓ speed, Home to the
            start, Esc to pause, hold S to slow down.
          </p>

          {finished && (
            <div className="space-y-3 rounded-2xl border border-line bg-panel p-4 text-center">
              <p className="font-serif text-lg text-ink">End of {title}</p>
              {askRating && (
                <div className="space-y-2">
                  <p className="text-sm text-muted">How much did you take in? (1 = very little, 5 = all of it)</p>
                  <div className="flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onMouseDown={noFocus}
                        onClick={() => setRatings((r) => [...r, { round, title, wpm: chapWpm, rating: n }])}
                        className="min-h-11 min-w-11 rounded-xl border border-line text-sm font-semibold text-ink hover:bg-raised"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {lastRating && (
                <p className="text-sm text-muted">
                  Noted: {lastRating.rating} of 5 at {lastRating.wpm} words a minute. Understanding tends to drop as the speed goes up, so compare a
                  few speeds to find your own pace.
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {next && (
                  <button
                    type="button"
                    onMouseDown={noFocus}
                    onClick={() => choose(validPick({ ...pick, book: next.book, chapter: next.chapter }), true)}
                    className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink"
                  >
                    Next chapter →
                  </button>
                )}
                <button type="button" onMouseDown={noFocus} onClick={toggle} className={btn}>
                  Read again
                </button>
              </div>
            </div>
          )}

          {!playing && !phrase && verse && token && !finished && (
            <div className="space-y-1 rounded-2xl border border-line bg-panel p-4">
              <p className="text-xs font-medium text-muted">{reference}</p>
              <Context text={verse.t} s={token.s} e={token.e} dir={dir} lang={lang} />
            </div>
          )}
        </section>

        {/* How it shows */}
        <section className="space-y-2 rounded-2xl border border-line bg-panel p-4">
          <p id="sr-mode" className="text-sm font-medium text-ink">
            How the words show
          </p>
          <div role="group" aria-labelledby="sr-mode" className="grid grid-cols-2 gap-2">
            {(
              [
                ["word", "One word", "Flashed in one place"],
                ["phrase", "Phrases", "The verse stays still, a few words lit"],
              ] as const
            ).map(([id, name, note]) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onMouseDown={noFocus}
                onClick={() => {
                  setMode(id);
                  setModeChosen(true);
                  setCalm(false);
                  rampRef.current = 0;
                }}
                className={`min-h-14 rounded-xl border px-3 py-2 text-left ${mode === id ? "border-accent bg-accent-soft" : "border-line hover:bg-raised"}`}
              >
                <span className="block text-sm font-semibold text-ink">{name}</span>
                <span className="block text-xs text-muted">{note}</span>
              </button>
            ))}
          </div>
          {calm && <p className="text-xs text-muted">Your device asks for less motion, so Phrases is on: nothing flashes.</p>}
          {/* (Dec 23 review: Chinese has no spaces, and the cut is by count, not by word) */}
          {lang === "zh" && (
            <p className="text-xs text-muted">
              Chinese has no spaces, so it is cut into pieces of two or three characters by count, not by word, and a piece can split a word. It
              reads best in Phrases, where the whole verse stays in view.
            </p>
          )}
        </section>

        {/* Speed */}
        <section className="space-y-3 rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="sr-wpm" className="text-sm font-medium text-ink">
              Speed
            </label>
            <span className="text-sm text-ink">
              <span className="font-semibold">{wpm}</span> words a minute
            </span>
          </div>
          <input
            id="sr-wpm"
            type="range"
            min={MIN_WPM}
            max={MAX_WPM}
            step={10}
            value={wpm}
            onChange={(e) => setWpm(clampWpm(Number(e.target.value)))}
            className="block h-11 w-full"
            style={{ accentColor: "var(--accent)" }}
          />
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onMouseDown={noFocus}
                onClick={() => setWpm(p)}
                aria-pressed={wpm === p}
                className={`min-h-11 rounded-lg border px-3 text-xs font-medium ${wpm === p ? "border-accent bg-accent text-accent-ink" : "border-line text-ink hover:bg-raised"}`}
              >
                {p}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">
            For comparison, adults reading English non-fiction silently average roughly {USUAL_WPM} words a minute ({USUAL_SOURCE}). Each word waits a little longer at a comma, longer at
            the end of a sentence, and a touch longer when it is long; the first words after Play go a little slower.
          </p>
          {ready && 60000 / wpm / ready.mean < FLOOR_MS && (
            <p className="text-xs text-muted">At this speed the shortest words are held for {FLOOR_MS} thousandths of a second, so the pace stays steady.</p>
          )}
          {wpm > USUAL_WPM && (
            <p className="text-xs text-muted">This is faster than an average silent reading pace, so expect to take in less. Good for skimming; slow down for close reading.</p>
          )}
          <label className="flex min-h-11 items-start gap-2 text-sm text-ink">
            <input type="checkbox" checked={check} onChange={(e) => setCheck(e.target.checked)} className="mt-1" style={{ accentColor: "var(--accent)" }} />
            <span>After each chapter, ask me how much I took in</span>
          </label>
        </section>
        {/* This session */}
        <section className="space-y-2 rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">This session</p>
            <button
              type="button"
              onClick={clearSession}
              onMouseDown={noFocus}
              disabled={!stats.words && !stats.ms && !ratings.length && !items.length}
              className={`min-h-11 rounded-lg border px-3 text-xs font-medium disabled:opacity-50 ${confirmClear ? "border-accent bg-accent text-accent-ink" : "border-line text-ink hover:bg-raised"}`}
            >
              {confirmClear ? "Tap again to clear" : "Clear session"}
            </button>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div>
              <dt className="text-xs text-faint">Words</dt>
              <dd className="text-lg font-semibold text-ink">{stats.words.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Time</dt>
              <dd className="text-lg font-semibold text-ink">{formatTime(stats.ms)}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Average</dt>
              <dd className="text-lg font-semibold text-ink">{avg ? `${avg} wpm` : "-"}</dd>
            </div>
          </dl>
          {items.length > 0 && (
            <div className="space-y-2 border-t border-line pt-2">
              <ul className="space-y-2">
                {items.map((it) => (
                  <li key={it.seg} className="text-xs">
                    <span className="block font-medium text-ink">{itemTitle(it)}</span>
                    <span className="block text-muted">
                      {it.words.toLocaleString()} words · {formatTime(it.ms)} · {it.ms > 1000 ? `${Math.round(it.words / (it.ms / 60000))} wpm` : "-"} ·{" "}
                      {savedText(it.words, it.ms)}
                    </span>
                  </li>
                ))}
              </ul>
              {items.length > 1 && (
                <p className="border-t border-line pt-2 text-xs">
                  <span className="font-medium text-ink">Total: </span>
                  <span className="text-muted">
                    {items.reduce((n, it) => n + it.words, 0).toLocaleString()} words · {formatTime(items.reduce((n, it) => n + it.ms, 0))} ·{" "}
                    {savedText(
                      items.reduce((n, it) => n + it.words, 0),
                      items.reduce((n, it) => n + it.ms, 0),
                    )}
                  </span>
                </p>
              )}
              <p className="text-[11px] text-faint">Time saved is compared with roughly {USUAL_WPM} words a minute, the average for adults reading English non-fiction silently ({USUAL_SOURCE}). It doesn&rsquo;t count what was missed along the way.</p>
            </div>
          )}
          {ratings.length > 0 && (
            <ul className="space-y-1 border-t border-line pt-2 text-xs text-muted">
              {ratings.map((r) => (
                <li key={r.round}>
                  {r.title}: {r.rating} of 5 at {r.wpm} wpm
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="space-y-1 text-xs text-faint">
          <p>Texts are shown exactly as they appear on the site. Arabic and other joined scripts are shown a whole word at a time.</p>
          {version?.attribution && <p>{version.attribution}</p>}
        </footer>
      </div>
    </main>
  );
}
