"use client";
/**
 * Book mood (preview only): the reader picks up the look of the book being read, a painting at the top of the
 * chapter, its colour in the title and small accents, and a very faint wash of it behind the page. Off unless the
 * address had ?mood=1 (remembered on this device; ?mood=0 forgets it). Art and colours: src/lib/book-art.json,
 * made by scripts/book-art/palette.py. Styles: ".book-mood" in globals.css.
 */
import { useEffect, useState, type CSSProperties } from "react";
import BOOK_ART from "@/lib/book-art.json";

export type BookArt = (typeof BOOK_ART)[keyof typeof BOOK_ART];

const KEY = "va-mood-preview";
/** What the last reader on screen found, so moving between chapters doesn't draw the page twice. */
let lastOn = false;

/** The book's art when the preview is on and the book has some. Read after mount: the server never knows. */
export function useBookMood(work: string, book: string): BookArt | undefined {
  const [on, setOn] = useState(() => lastOn);
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("mood");
    let next = asked === "1";
    try {
      if (asked === "1") localStorage.setItem(KEY, "1");
      else if (asked === "0") localStorage.removeItem(KEY);
      else next = localStorage.getItem(KEY) === "1";
    } catch {}
    // (a custom colour look sets its colours inline, so palette.py can't check the mood against it; fine for the
    // preview, where the owner and my brother use their own looks. Before this goes public: check or skip custom looks.)
    lastOn = next;
    setOn(next);
  }, []);
  return on ? (BOOK_ART as Record<string, BookArt>)[`${work}/${book}`] : undefined;
}

/** Both looks' colours; globals.css picks the light or dark set (the .dark class is on <html>). */
export function moodVars({ light, dark }: BookArt): CSSProperties {
  return {
    "--mood-l": light.accent,
    "--mood-l-soft": light.soft,
    "--mood-l-ink": light.ink,
    "--mood-l-back": light.backdrop,
    "--mood-d": dark.accent,
    "--mood-d-soft": dark.soft,
    "--mood-d-ink": dark.ink,
    "--mood-d-back": dark.backdrop,
  } as CSSProperties;
}

export function BookMoodBackdrop({ art }: { art: BookArt }) {
  return <div aria-hidden className="book-mood-backdrop" style={{ backgroundImage: `url(/book-art/${art.dir}/bg.webp)` }} />;
}

/** The painting at the top of a chapter. Its height is fixed by CSS, so the text doesn't move when it loads. */
export function BookMoodHeader({ art, title }: { art: BookArt; title: string }) {
  const base = `/book-art/${art.dir}/header`;
  return (
    <div className="book-mood-head">
      <div className="book-mood-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${base}.webp`} srcSet={`${base}-sm.webp 800w, ${base}.webp 1600w`} sizes="(min-width: 1024px) 1024px, 100vw" alt="" width={1600} height={661} decoding="async" />
      </div>
      {/* (desktop only: a phone shows the chapter's own heading right under the painting) */}
      <p aria-hidden className="book-mood-title hidden px-4 pt-1 text-center font-serif text-3xl font-semibold desk:block">
        {title}
      </p>
    </div>
  );
}
