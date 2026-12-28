"use client";
/**
 * KJV+ ("Original-word numbers", settings.strongsNums): a small Strong's number after each word that has one, in every
 * Bible on screen whose words are tagged with them (KJV, WEB, ASV, BBE, Reina-Valera 1909, Luther
 * 1912, the Greek and the Hebrew: lib/strongs.ts TAGGED). Tap a number for the word card (word-study.tsx), with the
 * same word lit across the versions for a moment; hover one on a desktop for its original word and a short meaning.
 *
 * The number is an empty span whose digits are drawn by CSS (.sn::before, globals.css), so the verse's text is
 * unchanged: copying, tap-a-word, read-along and the word highlights all see the same characters as before. Tags load
 * after the page is on screen (an effect), so the server's HTML and the first render match.
 */
import { createContext, useContext, useEffect, useState } from "react";
import { updateSettings, useSettings } from "@/lib/settings";
import { APPROX, lexicon, loadTags, nextSlice, TAGGED, tapPad, type Tag } from "@/lib/strongs";
import { numKind, numLabel, shortGloss, type Mark } from "@/lib/strongs-marks";
import { getVersion } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { Switch } from "./controls";
import { CloseIcon } from "./icons";
import { openWordNums } from "./word-study";

type BookTags = Record<string, Tag[]>;
export type StrongsMarks = { work: string; book: string; tags: Map<string, BookTags> };
const NONE: StrongsMarks = { work: "", book: "", tags: new Map() };
export const StrongsCtx = createContext<StrongsMarks>(NONE);

/** Are the numbers showing? (On, and not in Simple mode: the original words are an Advanced feature, as Words mode is.) */
export function useStrongsOn() {
  const { strongsNums, uiMode } = useSettings();
  return strongsNums && uiMode !== "simple" && SITE_SIDE !== "library";
}

/** The tags of the tagged versions on screen, for this book (only while the numbers are on; the same files Words mode loads). */
export function useStrongsMarks(work: string, book: string, versions: string[]): StrongsMarks {
  const on = useStrongsOn() && work === "bible";
  const list = versions.filter((v) => TAGGED.has(v));
  const key = `${book}|${list.join(",")}`;
  const [got, setGot] = useState<{ key: string; value: StrongsMarks } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const [b, ids] = key.split("|");
    const vs = ids ? ids.split(",") : [];
    Promise.all(vs.map((v) => loadTags(v, b).then((t) => [v, t] as const))).then((all) => {
      if (!live) return;
      const tags = new Map<string, BookTags>();
      for (const [v, t] of all) if (t) tags.set(v, t);
      setGot({ key, value: { work: "bible", book: b, tags } });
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
 * anywhere else still does what it always did. (Keyboard and screen-reader users reach the same card through Words mode.)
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

type Tip = { x: number; top: number; bottom: number; nums: string[]; approx: string | null; lines: { n: string; lemma: string; translit: string; gloss: string }[] | null };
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
        const base = { x: r.left + r.width / 2, top: r.top, bottom: r.bottom, nums, approx };
        setTip({ ...base, lines: null });
        Promise.all(nums.map(async (n) => ({ n, e: await lexicon(n) }))).then((list) => {
          if (cur !== el) return;
          setTip({ ...base, lines: list.map(({ n, e }) => ({ n, lemma: e?.lemma ?? "", translit: e?.translit ?? "", gloss: shortGloss(e?.def) })) });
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
  }, [on]);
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
              <span className="font-serif text-sm" lang={l.n[0] === "H" ? "he" : "el"}>
                {l.lemma}
              </span>
            )}{" "}
            {l.translit && <span className="italic text-muted">{l.translit}</span>}
            {l.gloss && <span className="block text-ink">{l.gloss}</span>}
          </span>
        ))
      )}
      {t.approx && <span className="mt-1 block text-[11px] text-faint">≈ {t.approx}&rsquo;s numbers are matched by machine and can be off by a word.</span>}
      <span className="mt-1 block text-[11px] text-faint">Click for the full entry</span>
    </div>
  );
}

/* ---------- the switch, and the note for machine-matched versions ---------- */

/** "Original-word numbers (KJV+)": in Display options, the More sheet and Settings, beside "Words of Jesus in red". */
export function StrongsToggle() {
  const { strongsNums, uiMode } = useSettings();
  if (SITE_SIDE === "library" || uiMode === "simple") return null;
  return (
    <Switch
      checked={strongsNums}
      onChange={(on) => updateSettings({ strongsNums: on })}
      label="Original-word numbers (KJV+)"
      hint="A small Strong’s number after each word: tap it for the Hebrew or Greek word behind it. In the KJV, WEB, ASV, BBE, Spanish and German Bibles and the Greek and Hebrew"
    />
  );
}

/**
 * While the numbers are on and a version whose numbers are machine-matched is on screen: one quiet line saying so,
 * which can be put away for this visit. Sits where the reading-levels key does (not both at once).
 */
let noteHidden = false;
export function StrongsNote({ versions, raised }: { versions: string[]; raised: boolean }) {
  const on = useStrongsOn();
  const { levelMarks, wordMode } = useSettings();
  const [hidden, setHidden] = useState(noteHidden);
  const approx = versions.filter((v) => APPROX.has(v));
  if (!on || hidden || !approx.length || levelMarks !== "off" || wordMode) return null;
  const names = approx.map((v) => getVersion(v)?.abbr ?? v);
  return (
    <div
      role="note"
      data-no-swipe
      className={`absolute left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-panel py-1 pl-4 pr-1 text-xs text-muted shadow-lg ${
        raised ? "bottom-[calc(6rem+var(--tabbar-h,0px))]" : "bottom-[calc(1rem+max(env(safe-area-inset-bottom),var(--tabbar-h,0px)))]"
      }`}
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
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
      >
        <CloseIcon width={12} height={12} />
      </button>
    </div>
  );
}
