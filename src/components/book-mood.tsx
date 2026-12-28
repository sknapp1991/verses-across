"use client";
/**
 * Book mood: the reader picks up the look of the book being read, a painting at the top of the chapter, its colour in
 * the title and small accents, and a very faint wash of it behind the page. Art and colours: src/lib/book-art.json,
 * made by scripts/book-art/palette.py. Styles: ".book-mood" in globals.css.
 *
 * On or off (lib/book-mood-flag.ts): preview only for now (?mood=1, remembered on this device; ?mood=0 forgets it),
 * and Settings > Reading can turn it off. The parts are always in the page for a book with art, server-rendered;
 * html[data-mood="on"], set by the pre-paint script, is what shows them (globals.css). So the painting's room is there
 * from the first paint: nothing jumps, and a #verse link lands on its verse.
 * No picture URL is in a fetchable attribute (no <img src>, no inline background-image): the URLs ride in custom
 * properties (--mood-head, --mood-head-sm, --mood-bg) that globals.css uses only under html[data-mood="on"], so with
 * mood off nothing is downloaded, even in browsers without lazy loading (Safari before 16.4).
 */
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import BOOK_ART from "@/lib/book-art.json";
import { moodAvailable, moodOn, previewStored, readPreview } from "@/lib/book-mood-flag";
import { moodKeeps, type PageColours } from "@/lib/mood-contrast";
import { updateSettings, useSettings } from "@/lib/settings";
import { Switch } from "./controls";

export type BookArt = (typeof BOOK_ART)[keyof typeof BOOK_ART];

/** The book's art, if it has some (whether it shows is html[data-mood], kept in step here). */
export function useBookMood(work: string, book: string): BookArt | undefined {
  const { bookMood } = useSettings();
  // (the pre-paint script set it for this page load; this runs again when the Settings switch changes, and on each
  //  reader mount, which also picks up a ?mood= reached by a client-side move)
  useEffect(() => {
    const on = moodOn(bookMood, readPreview(window.location.search));
    if (on) document.documentElement.setAttribute("data-mood", "on");
    else document.documentElement.removeAttribute("data-mood");
  }, [bookMood]);
  return (BOOK_ART as Record<string, BookArt>)[`${work}/${book}`];
}

const PAGE_KEYS = { paper: "paper", panel: "panel", raised: "raised", ink: "ink", muted: "muted", faint: "faint", accentText: "accent-text", accentSoft: "accent-soft" } as const;

/**
 * With a Custom look (its colours are the reader's own, inline on <html>), which parts of the book's colours to leave
 * out, as the wrapper's data-mood-keep ("accent", "soft", "back", any of them, or ""): any pair under WCAG 4.5 against
 * the look's own colours keeps the look's colour, "back" drops the wash (lib/mood-contrast.ts). Preset looks: ""
 * (palette.py checked them all). Until this has run (server HTML, first paint) it is "pending", which a Custom look
 * treats as "keep everything" (globals.css), so the book's accent never flashes on a look it may not read on.
 */
export function useMoodKeep(art: BookArt | undefined): string {
  const [keep, setKeep] = useState("pending");
  useEffect(() => {
    if (!art) return;
    const html = document.documentElement;
    const run = () => {
      if (html.getAttribute("data-palette") !== "custom" || html.getAttribute("data-mood") !== "on") return setKeep("");
      const cs = getComputedStyle(html);
      const page: PageColours = {};
      for (const [k, v] of Object.entries(PAGE_KEYS)) page[k as keyof PageColours] = cs.getPropertyValue(`--${v}`);
      setKeep(moodKeeps(html.classList.contains("dark") ? art.dark : art.light, page).join(" "));
    };
    run();
    // (the look, light/dark or the Custom colours change on <html>)
    const watch = new MutationObserver(run);
    watch.observe(html, { attributes: true, attributeFilter: ["class", "style", "data-palette", "data-mood"] });
    return () => watch.disconnect();
  }, [art]);
  return keep;
}

/** Both looks' colours; globals.css picks the light or dark set (the .dark class is on <html>). */
export function moodVars({ light, dark, dir }: BookArt): CSSProperties {
  return {
    // (the pictures: used only under html[data-mood="on"], globals.css; a URL in a custom property is never fetched by itself)
    "--mood-head": `url(/book-art/${dir}/header.webp)`,
    "--mood-head-sm": `url(/book-art/${dir}/header-sm.webp)`,
    "--mood-bg": `url(/book-art/${dir}/bg.webp)`,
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

/** The faint wash: its picture is --mood-bg, shown only when mood is on (globals.css). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function BookMoodBackdrop({ art }: { art: BookArt }) {
  return <div aria-hidden className="book-mood-backdrop" />;
}

/**
 * The painting at the top of a chapter: a box of fixed height (CSS), so the text doesn't move when the picture loads.
 * The picture is a background from --mood-head / --mood-head-sm (the 800 or 1600 px file by screen width and pixel
 * density, globals.css), set only when mood is on. Decorative, as before (it had alt="").
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function BookMoodHeader({ art, title }: { art: BookArt; title: string }) {
  return (
    <div className="book-mood-head">
      <div className="book-mood-art">
        <div aria-hidden className="book-mood-pic" />
      </div>
      {/* (desktop only: a phone shows the chapter's own heading right under the painting) */}
      <p aria-hidden className="book-mood-title hidden px-4 pt-1 text-center font-serif text-3xl font-semibold desk:block">
        {title}
      </p>
    </div>
  );
}

const noSub = () => () => {};
/**
 * Settings > Reading (Simple and Advanced): "Book paintings", on = follow the default (book-mood-flag.ts), off = hide
 * them. Shown only where book mood is available (everyone once MOOD_DEFAULT_ON; until then a ?mood=1 preview device).
 */
export function BookMoodToggle() {
  const { bookMood } = useSettings();
  const available = useSyncExternalStore(noSub, () => moodAvailable(previewStored()), () => false);
  if (!available) return null;
  return (
    <Switch
      checked={bookMood}
      onChange={(on) => updateSettings({ bookMood: on })}
      label="Book paintings"
      hint="A painting at the top of each chapter, and the book's own colour in titles and links. Off keeps the page plain."
    />
  );
}
