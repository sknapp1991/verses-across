"use client";
/**
 * Listen to the article (docs/articles-review.md, 5): the reader's own read-aloud engine (src/lib/speech.ts, the
 * browser's built-in voice: no recordings, no new network calls), one paragraph at a time, with the paragraph being
 * read lightly marked and followed down the page. The voice and speed are the ones chosen in the reader's Listen
 * settings. A headphones button in the top bar starts it (from the first paragraph on screen); while listening a small
 * player sits at the bottom (the top bar hides while reading). Lock-screen controls come from the same engine.
 * Not counted as scripture heard (no chapter key): only the listening time counts in the reader's activity.
 * Safari 15.6: speechSynthesis without addEventListener is handled in speech.ts; nothing newer is used here.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { close, getSpeech, pause, pickVoice, play, setDeviceControls, speakable, useSpeech, useSpeechSupported, useVoices } from "@/lib/speech";
import { getSettings } from "@/lib/settings";
import { SITE_NAME } from "@/lib/site";
import { CloseIcon, HeadphonesIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon } from "@/components/icons";
import { BAR_BUTTON } from "@/components/article-top-bar";
import type { Depth } from "@/lib/articles";

/** The article text's container (ArticleBody). */
export const ARTICLE_TEXT_ID = "article-text";
/** What a paragraph says aloud: its words, without answer boxes, open cards or note markers. */
const NOT_SAID = "textarea, .answer-print, .answer-blank, [aria-live], [role=region], [data-mark-note], .sr-only, [data-not-said]";

/** The text's blocks in reading order (a list item or quotation once, not again for the paragraphs inside it). */
function blocks(root: HTMLElement) {
  const out: { el: HTMLElement; text: string }[] = [];
  for (const el of root.querySelectorAll<HTMLElement>("h2, h3, p, li, blockquote")) {
    if (el.parentElement?.closest("li, blockquote, p") && root.contains(el.parentElement.closest("li, blockquote, p"))) continue;
    const copy = el.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(NOT_SAID).forEach((n) => n.remove());
    const text = speakable(copy.textContent ?? "", "en");
    if (text) out.push({ el, text });
  }
  return out;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const inView = (el: Element | null) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
};
const noop = () => () => {};

export function ArticleListen({ slug, title, depth }: { slug: string; title: string; depth: Depth }) {
  const supported = useSpeechSupported();
  const s = useSpeech();
  const voices = useVoices();
  const key = `article:${slug}|${depth}`;
  const mine = s.version === key && s.status !== "idle";
  const [count, setCount] = useState(0);

  const start = useCallback(
    (from?: number) => {
      const root = document.getElementById(ARTICLE_TEXT_ID);
      if (!root) return;
      const list = blocks(root);
      if (!list.length) return;
      list.forEach((b, i) => (b.el.dataset.say = String(i)));
      setCount(list.length);
      // a fresh start: the first paragraph on screen (below the top bar), else the top
      const first = list.findIndex((b) => b.el.getBoundingClientRect().bottom > 80);
      const at = Math.min(list.length - 1, Math.max(0, from ?? (first < 0 ? 0 : first)));
      const st = getSettings();
      play({
        items: list.map((b, i) => ({ v: String(i), text: b.text })),
        start: at,
        lang: "en",
        voice: pickVoice(voices, "en", st.ttsVoices.en),
        rate: st.ttsRate,
        plain: true, // (no "Verse 3." announcements, no pause after each paragraph: the reader's verse settings)
        version: key,
        chapterKey: "", // (not a chapter: activity.ts counts no scripture heard)
        onDone: () => close(),
        keepAwake: true,
      });
    },
    [voices, key],
  );
  const toggle = useCallback(() => {
    if (s.version === key && s.status === "playing") pause();
    else if (s.version === key && s.status === "paused" && s.verse) start(Number(s.verse));
    else start();
  }, [s.version, s.status, s.verse, key, start]);
  const step = useCallback(
    (d: number) => {
      const to = Number(s.verse ?? 0) + d;
      if (to < 0 || (count && to >= count)) return; // (at either end: nothing to step to)
      start(to);
    },
    [s.verse, start, count],
  );

  // the lock screen's buttons while this article is read; and stop reading when the page or the depth changes
  useEffect(() => {
    if (!mine) return;
    setDeviceControls({ title, artist: `${SITE_NAME} · article`, toggle, step });
  }, [mine, title, toggle, step]);
  useEffect(
    () => () => {
      if (getSpeech().version === key && getSpeech().status !== "idle") {
        setDeviceControls(null);
        close();
      }
    },
    [key],
  );

  // the paragraph being read: marked, and followed when the reader is following along
  const last = useRef<Element | null>(null);
  useEffect(() => {
    const root = document.getElementById(ARTICLE_TEXT_ID);
    root?.querySelectorAll(".article-saying").forEach((e) => e.classList.remove("article-saying"));
    if (!mine || !s.verse) {
      last.current = null;
      return;
    }
    const el = root?.querySelector(`[data-say="${s.verse}"]`) ?? null;
    el?.classList.add("article-saying");
    if (el && !inView(el) && (!last.current || inView(last.current))) el.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" });
    last.current = el;
  }, [mine, s.verse]);

  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!supported) return null;
  const playing = mine && s.status === "playing";
  const at = Number(s.verse ?? 0);
  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={mine}
        aria-label={playing ? "Pause listening" : mine ? "Go on listening" : "Listen to the article"}
        title={playing ? "Pause" : "Listen: read aloud by this device's voice"}
        className={`${BAR_BUTTON} ${mine ? "bg-accent-soft text-accent" : "bg-panel text-ink"}`}
      >
        {playing ? <PauseIcon width={18} height={18} /> : <HeadphonesIcon width={19} height={19} />}
      </button>
      {mounted &&
        mine &&
        createPortal(
          <div
            role="region"
            aria-label="Listening to the article"
            className="fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-panel p-1 text-ink shadow-xl print:hidden"
            style={{ bottom: "max(4.25rem, calc(env(safe-area-inset-bottom) + 3.5rem))" }}
          >
            <button type="button" onClick={() => step(-1)} aria-label="Previous paragraph" disabled={at <= 0} className={`${BAR_BUTTON} border-transparent bg-panel shadow-none`}>
              <PrevIcon width={18} height={18} />
            </button>
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className={`${BAR_BUTTON} border-transparent bg-ink text-paper shadow-none hover:bg-ink`}>
              {playing ? <PauseIcon width={18} height={18} /> : <PlayIcon width={18} height={18} />}
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next paragraph" disabled={!!count && at >= count - 1} className={`${BAR_BUTTON} border-transparent bg-panel shadow-none disabled:opacity-40`}>
              <NextIcon width={18} height={18} />
            </button>
            <span aria-live="off" className="px-1.5 text-xs tabular-nums text-muted max-[359px]:hidden">
              {at + 1} / {count || "…"}
            </span>
            <button
              type="button"
              onClick={() => {
                setDeviceControls(null);
                close();
              }}
              aria-label="Stop listening"
              className={`${BAR_BUTTON} border-transparent bg-panel shadow-none`}
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
