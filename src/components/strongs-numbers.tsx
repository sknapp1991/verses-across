"use client";
/**
 * KJV+ ("Original-word numbers", settings.strongsNums): a small Strong's number after each word that has one, in every
 * Bible on screen whose words are tagged with them (KJV, WEB, ASV, BBE, BSB, Reina-Valera 1909, Segond 1910 (French),
 * Luther 1912, the Greek and the Hebrew: lib/strongs.ts TAGGED). Tap a number for the word card (word-study.tsx), with the
 * same word lit across the versions for a moment; hover one on a desktop for its original word and a short meaning.
 *
 * The number is an empty span whose digits are drawn by CSS (.sn::before, globals.css), so the verse's text is
 * unchanged: copying, tap-a-word, read-along and the word highlights all see the same characters as before. Tags load
 * after the page is on screen (an effect), so the server's HTML and the first render match.
 */
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { getSettings, updateSettings, useSettings } from "@/lib/settings";
import { aiLinked, aiNote, APPROX, lexicon, loadTags, nextSlice, numsWork, tagFolder, TAGGED, tapPad, type Tag } from "@/lib/strongs";
import { anyTagged, numKind, numLabel, numsAsked, numsName, numsStep, shortGloss, taggedPhrase, withoutNums, type NumsStep, type Mark } from "@/lib/strongs-marks";
import { getVersion } from "@/lib/catalog";
import { getLanguage } from "@/lib/languages";
import { useMode } from "@/lib/mode";
import { SITE_SIDE } from "@/lib/site";
import { Switch } from "./controls";
import { CloseIcon } from "./icons";
import { PILL_DESK_Y, PILL_H, PILL_PHONE_GAP } from "./floating-nav";
import { openWordNums } from "./word-study";
import { useReaderState } from "./use-reader-state";
import { useT, useUiLang } from "@/i18n/use-t";
import { bibleLanguageLabel, languageLabel, type Translate, type UiLang } from "@/i18n";

type BookTags = Record<string, Tag[]>;
export type StrongsMarks = { work: string; book: string; tags: Map<string, BookTags> };
const NONE: StrongsMarks = { work: "", book: "", tags: new Map() };
export const StrongsCtx = createContext<StrongsMarks>(NONE);

/*
 * This visit's ?nums= (Dec 28): kept in the tab's sessionStorage, never in the settings, so a link can show or hide the
 * numbers without changing what the reader saved (and synced to their other devices). A tap on a switch clears it.
 * The rules are lib/strongs-marks.ts numsStep (tested there); this part only reads and writes. (A duplicated tab
 * copies sessionStorage, so it keeps the visit's choice: fine, it is the same visit.)
 */
const VISIT_KEY = "va-nums-visit";
let stored: string | null | undefined; // the raw sessionStorage value; undefined: not read yet
const visitSubs = new Set<() => void>();
function readStored(): string | null {
  if (stored === undefined) {
    try {
      stored = sessionStorage.getItem(VISIT_KEY);
    } catch {
      stored = null;
    }
  }
  return stored;
}
/** Carry out a step: this visit's value, the saved setting, the address. */
function apply(step: NumsStep) {
  if (step.store !== undefined) {
    stored = step.store;
    try {
      if (step.store === null) sessionStorage.removeItem(VISIT_KEY);
      else sessionStorage.setItem(VISIT_KEY, step.store);
    } catch {
      /* private mode: kept in memory for this page */
    }
    visitSubs.forEach((f) => f());
  }
  if (step.save !== undefined) updateSettings({ strongsNums: step.save });
  // (the app's way of changing the address without a navigation, as lib/mode.ts restoreVersionsInAddress: the Next
  //  router follows the native history API; node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md)
  if (step.strip) window.history.replaceState(null, "", `${window.location.pathname}${withoutNums(window.location.search)}${window.location.hash}`);
}
const subscribeVisit = (f: () => void) => (visitSubs.add(f), () => void visitSubs.delete(f));

/** Whether the numbers show now, outside React (a verse tap): this visit's ?nums=, else the saved setting. */
export const numsShownNow = () => SITE_SIDE !== "library" && numsStep({ param: null, stored: readStored(), saved: getSettings().strongsNums }).shown;

/**
 * Are the numbers showing? This visit's ?nums= if any, else the saved setting; in both modes (Dec 28). Simple keeps
 * them off by default and keeps the column header's "#" out of sight, but a reader who switches them on (Aa Text
 * panel, Settings) sees them in Simple too. Side effect to know: strongsNums is synced (settings.ts SYNCED_SETTINGS),
 * so turning them on in Advanced on a computer also shows them on that reader's phone in Simple. Every switch shows
 * this value (server and hydration render: the saved default, off), so what it shows is what is on screen.
 */
export function useStrongsOn() {
  const { strongsNums } = useSettings();
  const raw = useSyncExternalStore(subscribeVisit, readStored, () => null);
  return SITE_SIDE !== "library" && numsStep({ param: null, stored: raw, saved: strongsNums }).shown;
}

/**
 * THE way to switch the numbers (the "#" in a column's header, the Aa Text panel, Settings): a real choice, so it is
 * saved (and replaces any ?nums= for this visit). One setting for every column and every Bible (simplest: a "#" in one
 * header turns them on in all of them, and each "#" shows it). Showing them lights the new numbers for a moment, then
 * they fade (html[data-sn-flash], globals.css; none under reduced motion).
 */
export function setStrongsNums(on: boolean) {
  apply(numsStep({ param: null, stored: readStored(), saved: getSettings().strongsNums, tap: on }));
  if (on) flashNums();
  else if (typeof document !== "undefined") document.documentElement.removeAttribute("data-sn-flash");
}

let flashTimer = 0;
function flashNums() {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  window.clearTimeout(flashTimer);
  html.setAttribute("data-sn-flash", "");
  flashTimer = window.setTimeout(() => html.removeAttribute("data-sn-flash"), 3000);
}

/**
 * ?nums=1 shows the numbers for this visit, ?nums=0 hides them; the saved setting is left alone (see VISIT_KEY), and
 * nums= leaves the address (?v= and the rest stay), so a reload or Back keeps a later tap's choice. Read on each
 * chapter (`at`), so a client-side move to a ?nums= link counts too.
 */
export function useNumsParam(at: string) {
  useEffect(() => {
    if (SITE_SIDE === "library") return;
    const param = numsAsked(window.location.search);
    if (param === null) return;
    const before = numsShownNow();
    const step = numsStep({ param, stored: readStored(), saved: getSettings().strongsNums });
    apply(step);
    if (step.shown && !before) flashNums();
  }, [at]);
}

/** The tags of the tagged versions on screen, for this book (only while the numbers are on; the same files Words mode loads). */
export function useStrongsMarks(work: string, book: string, versions: string[]): StrongsMarks {
  const on = useStrongsOn() && numsWork(work); // (the Bible, and beta-numbered originals: lib/strongs.ts BETA_LINKED)
  const list = versions.filter((v) => tagFolder(v, book)); // (AI-linked books of a column too: lib/strongs.ts AI_LINKED)
  const key = `${work}|${book}|${list.join(",")}`;
  const [got, setGot] = useState<{ key: string; value: StrongsMarks } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const [w, b, ids] = key.split("|");
    const vs = ids ? ids.split(",") : [];
    Promise.all(vs.map((v) => loadTags(v, b).then((t) => [v, t] as const))).then((all) => {
      if (!live) return;
      const tags = new Map<string, BookTags>();
      for (const [v, t] of all)
        if (t) {
          tags.set(v, t);
          // A filled book's verses are drawn under the filler's id (data-ver, reader.tsx c.shown): file them there too.
          const folder = tagFolder(v, b);
          if (folder && folder !== v) tags.set(folder, t);
        }
      setGot({ key, value: { work: w, book: b, tags } });
    });
    return () => {
      live = false;
    };
  }, [on, key]);
  return on && got?.key === key ? got.value : NONE;
}

/*
 * The numbers are put in a few verses at a time, the ones on screen first, between frames (Psalm 119 in three
 * versions is ~530 verses: marking them all in one render froze scrolling for ~0.75 s). Each verse asks for its turn
 * when its tags arrive; a slice marks at most SLICE verses, then lets the browser paint and scroll before the next.
 */
const SLICE = 12;
type Job = { v: string; run: () => void };
const queue: Job[] = [];
let pending = false;
let onScreen: Set<string> | null = null; // verse ids near the viewport, recomputed after a scroll

function nearViewport(): Set<string> {
  const out = new Set<string>();
  const h = window.innerHeight;
  for (const el of document.querySelectorAll<HTMLElement>("[data-v]")) {
    const r = el.getBoundingClientRect();
    if (r.bottom > -h / 2 && r.top < h * 1.5 && el.dataset.v) out.add(el.dataset.v);
  }
  return out;
}

function pump() {
  pending = false;
  if (!queue.length) return;
  if (!onScreen) onScreen = nearViewport();
  for (const job of nextSlice(queue, onScreen, SLICE)) {
    queue.splice(queue.indexOf(job), 1);
    job.run();
  }
  schedule();
}

let scrollHooked = false;
function schedule() {
  if (pending || !queue.length) return;
  pending = true;
  if (!scrollHooked) {
    scrollHooked = true;
    document.addEventListener("scroll", () => (onScreen = null), { capture: true, passive: true });
  }
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(pump, { timeout: 120 });
  else window.setTimeout(pump, 16); // Safari has no requestIdleCallback
}

/** This verse's tags in this version, when the numbers are showing (after the verse's turn: see above). */
export function useVerseTags(version: string, chapter: number, v: string): Tag[] | undefined {
  const tags = useContext(StrongsCtx).tags.get(version)?.[`${chapter}:${v}`];
  const [ready, setReady] = useState<Tag[] | undefined>(undefined);
  useEffect(() => {
    if (!tags) return;
    let live = true;
    const job: Job = { v, run: () => live && setReady(tags) };
    queue.push(job);
    schedule();
    return () => {
      live = false;
      const i = queue.indexOf(job);
      if (i >= 0) queue.splice(i, 1);
      setReady(undefined); // numbers off and on again: wait for a turn again, not all at once
    };
  }, [tags, v]);
  return tags && ready === tags ? tags : undefined;
}

/**
 * One number (or a few, joined) after a word: a plain, hidden-from-screen-readers span (its digits drawn by CSS).
 * No handlers of its own: the verse's tap (reader.tsx textTap) asks numberTap() whether the tap was on a number, so a tap
 * anywhere else still does what it always did. (Keyboard and screen-reader users reach the same card through Words mode,
 * an Advanced feature; in Simple the numbers are a visual extra, and no hint there points to Words mode.)
 */
export function snMark(mark: Mark, version: string, key: string) {
  return (
    <span
      key={key}
      aria-hidden
      className={`sn sn-${numKind(mark.nums).toLowerCase() || "g"}${APPROX.has(version) ? " sn-approx" : ""}`}
      data-n={numLabel(mark.nums)}
      data-nums={mark.nums.join(" ")}
      data-word={mark.word}
      data-at={mark.at}
    />
  );
}

/** The number under a tap: one whose box (digits plus padding, tapPad) holds the point, the nearest if two do. */
export function numberAt(x: number, y: number): HTMLElement | null {
  const verse = document.elementFromPoint(x, y)?.closest("[data-ver]");
  if (!verse) return null;
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  let best: HTMLElement | null = null;
  let bestD = Infinity;
  for (const el of verse.querySelectorAll<HTMLElement>(".sn")) {
    const r = el.getBoundingClientRect();
    const pad = tapPad(r.width, r.height, coarse);
    if (x < r.left - pad.x || x > r.right + pad.x || y < r.top - pad.y || y > r.bottom + pad.y) continue;
    const d = Math.abs(x - (r.left + r.right) / 2) + Math.abs(y - (r.top + r.bottom) / 2);
    if (d < bestD) {
      best = el;
      bestD = d;
    }
  }
  return best;
}

/** A verse tap: if it was on a KJV+ number, open that word's card and say so (true); otherwise leave the tap alone. */
export function numberTap(p: { x: number; y: number }, at: { work: string; book: string; chapter: number; v: string; version: string }): boolean {
  const el = numberAt(p.x, p.y);
  const nums = (el?.dataset.nums ?? "").split(" ").filter(Boolean);
  if (!el || !nums.length) return false;
  // (the tap fires after the double-tap wait: if the page scrolled meanwhile, the number under the finger may be another verse's)
  if (el.closest<HTMLElement>("[data-v]")?.dataset.v !== at.v || el.closest<HTMLElement>("[data-ver]")?.dataset.ver !== at.version) return false;
  hideTip();
  openWordNums({ ...at, word: el.dataset.word ?? "", offset: Number(el.dataset.at) || 0 }, nums);
  return true;
}

/* ---------- the hover tip (desktop) ---------- */

type Tip = { x: number; top: number; bottom: number; nums: string[]; approx: string | null; ai: string | null; lines: { n: string; lemma: string; translit: string; gloss: string }[] | null };
let tip: Tip | null = null;
const tipSubs = new Set<(t: Tip | null) => void>();
const setTip = (t: Tip | null) => {
  tip = t;
  tipSubs.forEach((l) => l(t));
};
const hideTip = () => tip && setTip(null);

/** Hovering a number with a mouse shows its original word and a short meaning just above it. Mounted once by the reader. */
export function StrongsHover() {
  const on = useStrongsOn();
  const book = useReaderState().ref.book;
  const [t, setT] = useState<Tip | null>(tip);
  useEffect(() => {
    tipSubs.add(setT);
    return () => {
      tipSubs.delete(setT);
    };
  }, []);
  useEffect(() => {
    if (!on) return;
    let timer = 0;
    let cur: HTMLElement | null = null;
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(".sn");
      if (el === cur) return;
      cur = el ?? null;
      window.clearTimeout(timer);
      if (!el) return hideTip();
      timer = window.setTimeout(() => {
        const nums = (el.dataset.nums ?? "").split(" ").filter(Boolean);
        const r = el.getBoundingClientRect();
        const ver = el.closest<HTMLElement>("[data-ver]")?.dataset.ver ?? "";
        const approx = APPROX.has(ver) ? (getVersion(ver)?.abbr ?? ver) : null;
        const base = { x: r.left + r.width / 2, top: r.top, bottom: r.bottom, nums, approx, ai: aiLinked(ver, book) ? aiNote(ver) : null };
        setTip({ ...base, lines: null });
        Promise.all(nums.map(async (n) => ({ n, e: await lexicon(n) }))).then((list) => {
          if (cur !== el) return;
          setTip({ ...base, lines: list.map(({ n, e }) => ({ n, lemma: e?.lemma ?? "", translit: e?.translit ?? "", gloss: e?.gloss || shortGloss(e?.def) })) });
        });
      }, 120);
    };
    const away = () => {
      cur = null;
      window.clearTimeout(timer);
      hideTip();
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("scroll", away, true);
    window.addEventListener("blur", away);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("scroll", away, true);
      window.removeEventListener("blur", away);
      hideTip();
    };
  }, [on, book]);
  if (!on || !t) return null;
  const below = t.top < 110; // no room above: under the number
  return (
    <div
      role="tooltip"
      className="sn-tip pointer-events-none fixed z-50 max-w-[18rem] rounded-xl border border-line bg-panel px-3 py-2 text-left font-sans text-xs shadow-xl"
      style={{
        left: Math.max(8, Math.min((typeof window === "undefined" ? 1000 : window.innerWidth) - 8 - 288, t.x - 144)),
        ...(below ? { top: t.bottom + 8 } : { bottom: (typeof window === "undefined" ? 0 : window.innerHeight) - t.top + 8 }),
      }}
    >
      {!t.lines ? (
        <span className="text-muted">{t.nums.join(" · ")}</span>
      ) : (
        t.lines.map((l) => (
          <span key={l.n} className="block py-0.5">
            <span className={`font-semibold ${l.n[0] === "H" ? "sn-ink-h" : "sn-ink-g"}`}>{l.n}</span>{" "}
            {l.lemma && (
              <span className="font-serif text-sm" lang={l.n[0] === "H" ? "he" : l.n.startsWith("VA-SAN") ? "sa" : "el"}>
                {l.lemma}
              </span>
            )}{" "}
            {l.translit && <span className="italic text-muted">{l.translit}</span>}
            {l.gloss && <span className="block text-ink">{l.gloss}</span>}
          </span>
        ))
      )}
      {t.approx && <span className="mt-1 block text-[11px] text-faint">≈ {t.approx}&rsquo;s numbers are matched by machine and can be off by a word.</span>}
      {t.ai && <span className="mt-1 block text-[11px] text-faint">{t.ai}</span>}
      <span className="mt-1 block text-[11px] text-faint">Click for the full entry</span>
    </div>
  );
}

/* ---------- the switch, and the note for machine-matched versions ---------- */

/** The tagged Bibles in words, from TAGGED (lib/strongs-marks.ts taggedPhrase). */
const taggedWords = (t: Translate, ui: UiLang) =>
  taggedPhrase(
    [...TAGGED].map((id) => {
      const v = getVersion(id);
      const code = v?.language ?? "";
      const name = getLanguage(code).name;
      return { abbr: v?.abbr ?? id, lang: code, langName: bibleLanguageLabel(ui, code, name), origName: languageLabel(ui, code, name) };
    }),
    t,
  );
const numsHint = (t: Translate, ui: UiLang) => t("nums.hint", { list: taggedWords(t, ui) });

/** "Original-word numbers": in Display options and Settings > Reading, beside "Words of Jesus in red" (both modes). */
export function StrongsToggle() {
  const on = useStrongsOn();
  const t = useT();
  const ui = useUiLang();
  if (SITE_SIDE === "library") return null;
  return <Switch checked={on} onChange={setStrongsNums} label={numsName(t)} hint={numsHint(t, ui)} />;
}

/**
 * The same switch in the reader's Aa Text panel (desktop menu, narrow panel, phone sheet), in both modes, on any Bible
 * chapter. It stays in the same place whatever versions are showing (a switch that comes and goes is harder to find
 * again); when none of the Bibles on screen has numbers, its note says which ones do.
 */
export function StrongsTextRow() {
  const on = useStrongsOn();
  const { ref, versions } = useReaderState();
  const t = useT();
  const ui = useUiLang();
  if (SITE_SIDE === "library" || !numsWork(ref.work)) return null;
  const none = !anyTagged(versions);
  return (
    <Switch
      checked={on}
      onChange={setStrongsNums}
      label={numsName(t)}
      hint={none ? t("nums.none", { list: taggedWords(t, ui) }) : numsHint(t, ui)}
    />
  );
}

/**
 * While the numbers are on and a version whose numbers are machine-matched is on screen: one quiet line saying so.
 * Advanced: it can be put away for this visit. Simple (minimal pop-ups): it shows once on this device, and the first
 * time it is seen is remembered (localStorage), so it doesn't come back on every load. Sits where the reading-levels
 * key does (not both at once), but above the floating ‹ › pill's default spot (floating-nav.tsx: 18px off the bottom on
 * a phone, centred at 94% of the height on a computer; 48px tall).
 */
const NOTE_SEEN_KEY = "va-sn-note-seen";
let noteHidden = false;
let seenAtLoad: boolean | undefined; // read once per page load, so the note that marks itself seen still shows this load
function noteSeenBefore(): boolean {
  if (seenAtLoad === undefined) {
    try {
      seenAtLoad = localStorage.getItem(NOTE_SEEN_KEY) === "1";
    } catch {
      seenAtLoad = false;
    }
  }
  return seenAtLoad;
}
/** Above the floating ‹ › pill's default spot, whichever is higher: the phone's corner or a computer's low centre. */
const ABOVE_PILL = `max(calc(${PILL_H + PILL_PHONE_GAP + 10}px + max(env(safe-area-inset-bottom), var(--tabbar-h, 0px))), calc(${Math.round((1 - PILL_DESK_Y) * 100)}vh + ${PILL_H / 2 + 12}px))`;
export function StrongsNote({ versions, raised }: { versions: string[]; raised: boolean }) {
  const on = useStrongsOn();
  const { simple } = useMode();
  const { levelMarks, wordMode } = useSettings();
  const [hidden, setHidden] = useState(noteHidden);
  const approx = versions.filter((v) => APPROX.has(v));
  const wants = on && !hidden && approx.length > 0 && levelMarks === "off" && !wordMode;
  // Simple: seen on an earlier load = never again. (Only read once the note could show, which the server and the
  // hydration render never reach: the numbers are off there.)
  const showSimple = simple && wants && !noteSeenBefore();
  useEffect(() => {
    if (!showSimple) return;
    try {
      localStorage.setItem(NOTE_SEEN_KEY, "1"); // shown now: remembered as seen
    } catch {
      /* private mode: shows each visit */
    }
  }, [showSimple]);
  if (!wants || (simple && !showSimple)) return null;
  const names = approx.map((v) => getVersion(v)?.abbr ?? v);
  return (
    <div
      role="note"
      data-no-swipe
      className={`absolute left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-panel py-1 pl-4 pr-1 text-xs text-muted shadow-lg ${
        raised ? "bottom-[calc(6rem+var(--tabbar-h,0px))]" : ""
      }`}
      style={raised ? undefined : { bottom: ABOVE_PILL }}
    >
      <span>
        <span aria-hidden className="sn-ink-g font-semibold">≈</span> {names.join(", ")}: numbers matched by machine, can be off by a word
      </span>
      <button
        type="button"
        onClick={() => {
          noteHidden = true;
          setHidden(true);
        }}
        aria-label="Hide this note"
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted after:absolute after:-inset-1.5 after:content-[''] hover:text-ink"
      >
        <CloseIcon width={12} height={12} />
      </button>
    </div>
  );
}
