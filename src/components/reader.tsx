"use client";
import { noteChapterThemes } from "@/lib/chapter-themes";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { TextMenuButton, TextSettingsButton, ViewToggle, WidthButton } from "./controls";
import { SkipFrontMatter } from "./skip-front-matter";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, Fragment, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { alignVerses, rangeLabel, type AlignedRow } from "@/lib/align";
import { GoDeeper } from "./go-deeper";
import { adjacentChapters, catalog, chapterTitle, DEFAULT_VERSIONS, findBook, gapFillFor, gapFillPlanned, getVersion, isLiteratureWork, booksOfWork, readHref, shownVersion, WORK_NOTES, type BookRef } from "@/lib/catalog";
import { chapterKey, loadChapter, setGapFill, useChapters, type ChapterEntry } from "@/lib/chapter-store";
import { getLanguage } from "@/lib/languages";
import { joinAbbrs, seoChapterName } from "@/lib/seo-shared";
import type { Verse, Version } from "@/lib/schema";
import {
  FONT_MAX,
  FONT_MIN,
  versionColor,
  PHONE_LANDSCAPE_QUERY,
  updateSettings,
  useMediaQuery,
  useSettings,
  useViewMode,
  WIDE_QUERY, readerInk } from "@/lib/settings";
import { ChevronDown, ChevronLeft, ChevronRight, GripIcon, LanguagesIcon, PauseIcon, PlayIcon } from "./icons";
import { useColumnDrag } from "./use-column-drag";
import { openSearch } from "./search-store";
import { InstructedText, NoteLine, VerseBox, VerseCtx, VerseText, type Marks, type VerseActions } from "./verse-parts";
import { VerseMenu, verseReference, type VerseText as VerseTextInfo } from "./verse-menu";
import { VerseQuick, type QuickAt } from "./verse-quick";
import { pickWord, WordStudy } from "./word-study";
import { LevelLegend, useLevelMarks } from "./reading-levels";
import { RedLetterCtx, useRedLetter, VerseWords } from "./red-letter";
import { numberTap, numsShownNow, setStrongsNums, StrongsCtx, StrongsHover, StrongsNote, useNumsParam, useStrongsMarks, useStrongsOn } from "./strongs-numbers";
import { numsButtonFor, numsButtonLabel, numsName } from "@/lib/strongs-marks";
import { BETA_VERSIONS } from "@/lib/strongs";
import { DiffMark, OmittedMark, useOmitted } from "./diff-mark";
import { StudiedBox } from "./studied-box";
import { ChapterReflection } from "./chapter-reflection";
import { PlanNextButton, PlanWalkBar } from "./plan-walk-bar";
import { FloatingNav } from "./floating-nav";
import { TapModesButton } from "./tap-modes";
import { BackChip } from "./back-chip";
import { useMode } from "@/lib/mode";
import { pickOneVersion } from "@/lib/mode-versions";
import { showXref, XrefPanel } from "./xref-panel";
import { PhoneSheets } from "./phone-sheets";
import { StudyDrawer, StudyDrawerButton } from "./study-drawer";
import { selectStudyVerse, useStudyDrawerShowing } from "@/lib/study-drawer";
import { wordAt } from "./use-gestures";
import { chapterMarks, getItem, highlightBg, setHighlight, toggle, useStudy } from "@/lib/study";
import { openSheet, openVerseMenu, toast } from "@/lib/ui-store";
import { setReadingContext } from "@/lib/ai-chat";
import { getPosition, savePosition } from "@/lib/reading-position";
import { ReadAlongBar, ReadAlongSpacer, useReadAlong, type ReadAlong } from "./audio-player";
import { useReaderState } from "./use-reader-state";
import { countOnce } from "@/lib/count";
import { useSpeech } from "@/lib/speech";
import { gestureLock, useChapterSwipe, useScrollIdle, type SwipeHint } from "./use-chapter-swipe";
import { sideOfWork } from "@/lib/side";
import { SimilarBooks } from "./similar-books";
import { ColoursNewsAtChapterEnd } from "./colours-news";
import { FROM_HOME } from "./page-chrome";
import { ShowNotesButton, VersionNote } from "./version-note";
import { TranslatorNoteMark } from "./translation-notes";
import { directoryHref, traditionPageHref } from "@/lib/directory";
import { StudyPathBar } from "./study-path-bar";
import { bookLandingPath } from "@/lib/landing";
import { AuthenticityLabel } from "./authenticity-label";
import { authenticityNotes } from "@/lib/authenticity";
import { AS_PUBLISHED_LABEL, asPublishedNote } from "@/lib/as-published";
import { BookMoodBackdrop, BookMoodHeader, moodVars, useBookMood, useMoodKeep } from "./book-mood";
import { useBookLabel, useT, useUiLang } from "@/i18n/use-t";
import { languageLabel, type MsgKey, type Translate } from "@/i18n";
/** useLayoutEffect in the browser, useEffect on the server (no warning there). */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** `shown`: the version whose text is in the column (the AI gap filler where it stands in for a missing book). */
type Col = { version: Version; entry: ChapterEntry; retry: () => void; book: string; shown: Version };

/**
 * The chapter just entered by scrolling on (continuous scroll), so its saved position isn't restored,
 * and how far past its heading the reader had already scrolled (kept, so the page doesn't jump).
 */
let continuedInto: string | null = null;
let continuedOffset = 0;

/**
 * Where a chapter opens. Going to a chapter (a link: library, ‹ ›, search; a swipe; ← / →) opens it at
 * verse 1. Coming back to it (opening the app, a reload, Back / Forward) returns to the verse you were
 * at. A link with #verse always goes to that verse.
 */
let goingTo: string | null = null; // "bible/psa/24": the chapter just asked for by a link, swipe or key
const chapterOf = (href: string) => /\/read\/([^/?#]+\/[^/?#]+\/[^/?#]+)/.exec(href)?.[1] ?? null;
function goTo(href: string) {
  goingTo = chapterOf(href);
}
if (typeof document !== "undefined")
  document.addEventListener(
    "click",
    (e) => {
      // Only a plain click that navigates here (not a new tab or window), to another chapter.
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self")) return;
      const to = chapterOf(new URL(a.href, location.href).pathname);
      goingTo = to && to !== chapterOf(location.pathname) ? to : null;
    },
    true,
  );
/** Decided once per chapter visit (the jump effect runs several times while the columns load). */
let resumeDecided: { chapter: string; resume: boolean } = { chapter: "", resume: false };
function shouldResume(chapter: string) {
  if (resumeDecided.chapter !== chapter) {
    resumeDecided = { chapter, resume: goingTo !== chapter };
    goingTo = null;
  }
  return resumeDecided.resume;
}

/**
 * Continuous scroll: the start of the next chapter, shown below this one. When its heading reaches the
 * top of the screen we move on to that chapter, which then shows at the top: the same picture, now the
 * real (tappable) chapter. While read-aloud is playing we wait, so reading isn't interrupted.
 */
/**
 * How far through the chapter: a thin bar under the top bar that fills to the end of this chapter's text (the next
 * chapter flowing below doesn't count), and while scrolling, a small note with the percentage and the minutes left
 * at an average reading pace (230 words a minute), in the bottom corner.
 */
function ReadingProgress({ scroller, end, chapter, versions }: { scroller: RefObject<HTMLDivElement | null>; end: RefObject<HTMLDivElement | null>; chapter: string; versions: number }) {
  const bar = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    let frame = 0;
    let hide = 0;
    // the chapter's words, counted once (the text above the Studied box)
    let words = 0;
    const count = () => {
      const stop = end.current;
      let n = 0;
      for (const el of sc.querySelectorAll<HTMLElement>("[data-text]")) {
        if (stop && el.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_PRECEDING) break; // past this chapter
        n += (el.textContent ?? "").split(/\s+/).length;
      }
      return Math.round(n / Math.max(1, versions)); // one version's words (several are shown side by side)
    };
    const update = (showNote: boolean) => {
      frame = 0;
      const stop = end.current;
      if (!stop || !bar.current) return;
      // (down the page in every view: side-by-side columns scroll down too)
      const endAt = stop.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop; // the text's end, in scroll px
      const span = endAt - sc.clientHeight * 0.85; // done when the last lines are on screen
      let f = span > 0 ? sc.scrollTop / span : 1;
      f = Math.max(0, Math.min(1, f));
      bar.current.style.transform = `scaleX(${f})`;
      if (!note.current) return;
      if (!words) words = count();
      const left = Math.round(((1 - f) * words) / 230);
      note.current.textContent = f >= 0.995 ? "End of chapter" : `${Math.round(f * 100)}%${words > 150 ? ` · ${left < 1 ? "under a minute" : `${left} min`} left` : ""}`;
      if (showNote) {
        // Sit above the read-aloud player (its bar, or the tucked chip in the same corner) instead of on top of it.
        const n = note.current;
        n.style.transform = "";
        // (and above the floating chapter buttons, which sit just above the player on a phone): a few passes, since
        // clearing one can put it on the other
        const box = n.getBoundingClientRect();
        const avoid = [...document.querySelectorAll<HTMLElement>("[data-audio-dock], [data-note-avoid]")].map((el) => el.getBoundingClientRect()).filter((p) => p.height);
        let lift = 0;
        for (let pass = 0; pass < 3; pass++) {
          const top = box.top - lift, bottom = box.bottom - lift;
          const hit = avoid.filter((p) => p.left < box.right && p.right > box.left && p.top < bottom && p.bottom > top);
          if (!hit.length) break;
          lift += bottom - Math.min(...hit.map((p) => p.top)) + 8;
        }
        if (lift) n.style.transform = `translateY(-${Math.round(lift)}px)`;
        n.style.opacity = "1";
        clearTimeout(hide);
        hide = window.setTimeout(() => note.current && (note.current.style.opacity = "0"), 1100);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(() => update(true));
    };
    update(false);
    const settle = window.setTimeout(() => update(false), 600); // after the text and pictures are laid out
    sc.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sc.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(hide);
      clearTimeout(settle);
    };
  }, [scroller, end, chapter, versions]);
  return (
    <>
      {/* z-[15]: over the sticky column headers (z-10), under the top bar's menus (z-30): at z-40 this line showed
          through an open Versions or Display options menu (hub affa2012) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-[3px] bg-line/40">
        <div ref={bar} className="h-full origin-left bg-accent/80 transition-transform duration-150 ease-out" style={{ transform: "scaleX(0)" }} />
      </div>
      <div
        ref={note}
        aria-hidden
        className="pointer-events-none absolute bottom-[calc(0.75rem+max(env(safe-area-inset-bottom),var(--tabbar-h,0px)))] right-3 z-40 rounded-full border border-line bg-panel/95 px-2.5 py-1 text-xs tabular-nums text-muted opacity-0 shadow-sm transition-opacity duration-300"
      />
    </>
  );
}

function NextChapterFlow({
  next,
  versions,
  scroller,
  column,
  hold,
  onGo,
}: {
  next: BookRef;
  versions: string[];
  scroller: RefObject<HTMLDivElement | null>;
  column: boolean;
  hold: boolean;
  /** `past`: how far the reader has scrolled beyond the next chapter's heading. */
  onGo: (past: number) => void;
}) {
  const names = useBookLabel();
  const keys = versions.map((v) => chapterKey(next.work, v, next.book, next.chapter));
  const entries = useChapters(keys);
  const rows = useMemo(() => alignVerses(entries.map((e) => (e.status === "ok" ? e.data : undefined))), [entries]);
  const book = findBook(next.work, next.book);
  const settings = useSettings();
  const box = useRef<HTMLDivElement>(null);
  const go = useRef(onGo);
  useEffect(() => {
    go.current = onGo;
  });
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || hold) return;
    let done = false;
    let idle = 0;
    // Only the reader's own scrolling counts (a touch, wheel or key started it), never the position this
    // chapter was just set to: otherwise a long carried-over offset could run on through short chapters.
    let armed = false;
    const arm = () => {
      armed = true;
    };
    // Move on only once scrolling has come to rest with the next chapter's heading at or above the top:
    // switching during a flick stops the phone's momentum and the page jumps.
    const settle = () => {
      const el = box.current;
      if (done || !el || !armed) return;
      const top = sc.getBoundingClientRect().top;
      const past = top - el.getBoundingClientRect().top; // px scrolled past its heading
      if (past >= -1) {
        done = true;
        // Measured from the first verse (the real chapter's heading is taller: it has the buttons), so the
        // lines being read stay exactly where they are; negative while still inside the heading. At most the
        // preview's own length (a flick into the space after it lands at the preview's end, not further).
        // Column view lines up cells (the real chapter aligns its [data-v] cells), stacked view lines up the text.
        const cells = el.querySelectorAll<HTMLElement>("[data-pv-cell]");
        const texts = cells.length ? cells : el.querySelectorAll<HTMLElement>(".reader-text");
        const first = texts[0];
        const last = texts[texts.length - 1];
        const span = first && last ? last.getBoundingClientRect().bottom - first.getBoundingClientRect().top : 0;
        go.current(first ? Math.min(top - first.getBoundingClientRect().top, span) : Math.max(0, past) - 1e6);
      }
    };
    const onScroll = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 180);
    };
    const inputs = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
    inputs.forEach((t) => sc.addEventListener(t, arm, { passive: true }));
    sc.addEventListener("scroll", onScroll, { passive: true });
    sc.addEventListener("scrollend", settle);
    return () => {
      window.clearTimeout(idle);
      inputs.forEach((t) => sc.removeEventListener(t, arm));
      sc.removeEventListener("scroll", onScroll);
      sc.removeEventListener("scrollend", settle);
    };
  }, [scroller, hold]);
  if (!book) return null;
  const vers = versions.map((id) => getVersion(id));
  const multi = versions.length > 1;
  // the line a version prints before verse 1 (the Arabic basmala), as in the chapter itself
  const heads = entries.map((e) => (e?.status === "ok" ? e.data.head : undefined));
  return (
    <div ref={box} aria-hidden>
      <div className={`border-t border-line ${column ? "sticky left-0 w-[var(--rw)]" : ""}`}>
        <ChapterHeader title={chapterTitle(names.item(book), next.chapter)} bookRef={next} versions={versions} preview titleOnly />
      </div>
      {column ? (
        // The same grid as the chapter itself (ColumnView): every version side by side at the same column
        // widths, its label on top, a placeholder line while a version loads — so the switch doesn't jump.
        <div className="grid min-w-full" style={{ gridTemplateColumns: `repeat(${versions.length}, minmax(var(--colmin), 1fr))` }}>
          {vers.map((v, i) => (
            <div key={versions[i]} className="border-b border-line px-4 py-2 text-sm md:px-5">
              {v && <VersionLabel version={v} />}
            </div>
          ))}
          {heads.some(Boolean) &&
            versions.map((id, i) => (
              <div key={`head-${id}`} className={heads[i] ? "border-b border-line/60 px-3 py-[var(--verse-pad,0.625rem)] md:px-4" : ""}>
                {heads[i] && vers[i] && <ChapterHead text={heads[i]!} version={vers[i]!} />}
              </div>
            ))}
          {rows.slice(0, 12).flatMap((row) =>
            versions.map((id, i) => (
              <div key={`${row.v}-${id}`} data-pv-cell className="border-b border-line/60 px-3 py-[var(--verse-pad,0.625rem)] md:px-4">
                {entries[i]?.status === "ok" ? (
                  <p lang={vers[i]?.language} dir={vers[i]?.dir} className="reader-text" style={{ color: readerInk(vers[i] ? versionColor(settings, vers[i]!) : undefined, settings.textContrast) }}>
                    {!row.cells[i]?.cont && <span className="mr-1 font-sans text-[0.62em] font-semibold text-accent">{row.v}</span>}
                    {row.cells[i]?.ins ? <InstructedText verse={row.cells[i]!} mark={false} /> : row.cells[i]?.t}
                  </p>
                ) : (
                  <SkeletonLine />
                )}
              </div>
            )),
          )}
        </div>
      ) : (
        // The same layout as the chapter itself (StackedView): version labels, language colours, and a
        // placeholder line for a version still loading, so nothing pops in or moves when it becomes real.
        <ol className="mx-auto max-w-[var(--stackw)] divide-y divide-line/70 px-3 md:px-6">
          {versions.map((id, i) =>
            heads[i] && vers[i] ? (
              <li key={`head-${id}`} className="px-1 py-[var(--verse-pad-s,0.75rem)]">
                {multi && (
                  <div className="mb-0.5 flex items-center text-[11px] uppercase tracking-wide">
                    <VersionLabel version={vers[i]!} compact />
                  </div>
                )}
                <ChapterHead text={heads[i]!} version={vers[i]!} />
              </li>
            ) : null,
          )}
          {rows.slice(0, 12).map((row) => (
            <li key={row.v} className="rounded-sm px-1 py-[var(--verse-pad-s,0.75rem)]">
              <div className="min-w-0 space-y-2">
                {versions.map((id, i) => {
                  const v = vers[i];
                  if (!v || entries[i]?.status === "error") return null;
                  return (
                    <div key={id} className={i > 0 ? "text-ink/85" : ""}>
                      {multi && (
                        <div className="mb-0.5 flex items-center text-[11px] uppercase tracking-wide">
                          <VersionLabel version={v} compact />
                        </div>
                      )}
                      {entries[i]?.status === "ok" ? (
                        <p lang={v.language} dir={v.dir} className="reader-text" style={{ color: readerInk(versionColor(settings, v), settings.textContrast) }}>
                          {i === 0 && <span className="mr-1 font-sans text-xs font-semibold text-accent">{row.v}</span>}
                          {row.cells[i]?.ins ? <InstructedText verse={row.cells[i]!} mark={false} /> : row.cells[i]?.t}
                        </p>
                      ) : (
                        <SkeletonLine />
                      )}
                    </div>
                  );
                })}
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="h-[60dvh]" />
    </div>
  );
}

/**
 * `themes`: the themes this chapter's verses are in, found by the server for the chapter it rendered (`chapter`:
 * "work/book/n"); shown under the chapter only while that chapter is the one open.
 */
export function ReaderView({ themes }: { themes?: { chapter: string; list: { id: string; name: string }[] } } = {}) {
  const { ref, entry: book, versions, setVersions } = useReaderState();
  // the book's painting and colour (book-mood.tsx): in the page for every book with art, shown only under
  // html[data-mood="on"] (preview ?mood=1 for now; Settings > Reading turns it off), so its room is there from the first paint
  const mood = useBookMood(ref.work, ref.book);
  const moodKeep = useMoodKeep(mood); // (a Custom look: parts under 4.5 keep the look's own colour)
  // (the verse menu's "Themes in this chapter" shows only for a chapter with themes: lib/chapter-themes.ts)
  useEffect(() => {
    if (themes) noteChapterThemes(themes.chapter, themes.list.length > 0);
  }, [themes]);
  // Reading again: an info page opened from here (or after here) goes back here, not to the home page (page-chrome.tsx).
  useEffect(() => {
    try {
      sessionStorage.removeItem(FROM_HOME);
    } catch {}
  }, []);
  // Anonymous counts (lib/count.ts): a chapter read for 2 s, and a read-along that starts playing.
  const versionsKey = versions.join(",");
  useEffect(() => {
    const t = setTimeout(() => countOnce("view", `${ref.work}/${ref.book}/${ref.chapter}`, ref.work, versionsKey.split(",")), 2000);
    return () => clearTimeout(t);
  }, [ref.work, ref.book, ref.chapter, versionsKey]);
  const speech = useSpeech();
  useEffect(() => {
    if (speech.status !== "playing" || !speech.chapterKey) return;
    countOnce("play", speech.chapterKey, speech.chapterKey.split("/")[0], speech.version ? [speech.version] : versionsKey.split(","));
  }, [speech.status, speech.chapterKey, speech.version, versionsKey]);
  const view = useViewMode();
  const settings = useSettings();
  // continuous scroll: its own switch on each side (the Library's books flow as one long scroll by default)
  const flow = sideOfWork(ref.work) === "library" ? settings.continuousLibrary : settings.continuousScroll;
  const { fontSize } = settings;
  const wide = useMediaQuery(WIDE_QUERY, true);
  const landscape = useMediaQuery(PHONE_LANDSCAPE_QUERY, false);
  const router = useRouter();
  const scroller = useRef<HTMLDivElement>(null);
  // where this chapter's text ends (the Studied box below it): the progress bar measures up to here
  const chapterEnd = useRef<HTMLDivElement>(null);
  // Size readout while pinching: "Text 18", "Text 10 · smallest".
  const [pinchSize, setPinchSize] = useState<number | null>(null);
  const pinchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  usePinchToZoomText(scroller, fontSize, (n) => {
    setPinchSize(n);
    clearTimeout(pinchTimer.current);
    pinchTimer.current = setTimeout(() => setPinchSize(null), 1200);
  });

  const valid = !!book && Number.isInteger(ref.chapter) && ref.chapter >= 1 && ref.chapter <= (book.chapters ?? 0);
  const keys = valid ? versions.map((v) => chapterKey(ref.work, v, ref.book, ref.chapter)) : [];
  // The same array while every entry is the same (loading the next chapter in the background makes a new one),
  // so the verse rows below keep their identity and their memoised rows don't re-render.
  const entries = useSameItems(useChapters(keys));
  const keysJoined = keys.join("|");
  const cols: Col[] = useMemo(() => {
    const ks = keysJoined ? keysJoined.split("|") : [];
    return (versionsKey ? versionsKey.split(",") : []).map((id, i) => {
      const entry: ChapterEntry = entries[i] ?? { status: "loading" };
      const version = getVersion(id)!;
      return {
        version,
        entry,
        retry: () => loadChapter(ks[i], { retry: true }),
        book: ks[i]?.split("/")[2] ?? "",
        shown: shownVersion(version, entry.status === "ok" ? entry.gap : undefined),
      };
    });
  }, [versionsKey, keysJoined, entries]);
  const rows = useMemo(() => alignVerses(entries.map((e) => (e.status === "ok" ? e.data : undefined))), [entries]);
  const { prev, next } = valid ? adjacentChapters(ref) : {};
  const allLoaded = entries.length > 0 && entries.every((e) => e.status === "ok");
  const content = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<SwipeHint>(null);
  const [quick, setQuick] = useState<QuickAt | null>(null);
  const closeQuick = useCallback(() => setQuick(null), []);
  const [idle, setIdle] = useState(true);
  const chapterId = `${ref.work}/${ref.book}/${ref.chapter}`;
  useScrollIdle(scroller, (isIdle) => {
    setIdle(isIdle);
    // Remember the first verse on screen, to come back to it later.
    const sc = scroller.current;
    if (!isIdle || !sc) return;
    const top = sc.getBoundingClientRect().top + 48;
    const el = [...sc.querySelectorAll<HTMLElement>("[id^='v'][data-v]")].find((x) => x.getBoundingClientRect().bottom > top);
    if (el?.dataset.v) savePosition(chapterId, sc.scrollTop < 40 ? "1" : el.dataset.v);
  });
  useChapterSwipe({
    scroller,
    content,
    mode: settings.chapterSwipe,
    column: view === "column",
    canPrev: !!prev,
    canNext: !!next,
    onHint: setHint,
    onGo: (dir) => {
      const to = dir === "prev" ? prev : next;
      if (to) {
        goTo(readHref(to, versions));
        router.push(readHref(to, versions));
      }
    },
  });
  const ra = useReadAlong({ cols, rows, bookRef: ref, next, versions, scroller, setVersions });
  const red = useRedLetter(ref.work, ref.book, versions);
  // KJV+ numbers (strongs-numbers.tsx): they split the verse's text nodes, so the underlines and word lights re-measure
  const sn = useStrongsMarks(ref.work, ref.book, versions);
  useNumsParam(`${ref.work}/${ref.book}/${ref.chapter}`); // ?nums=1 / ?nums=0: this visit only, not saved
  useLevelMarks(scroller, `${rows.length}|${red.size}|${sn.tags.size}|${ref.book}|${ref.chapter}|${versions.join(",")}`);
  const wordRowsKey = useMemo(() => ({ rows, sn, red }), [rows, sn, red]);
  const study = useStudy();
  // Each verse keeps its marks object while its own marks are unchanged: highlighting one verse re-renders that verse.
  const marks = useSameMarks(useMemo(() => chapterMarks(study.items, ref.work, ref.book, ref.chapter), [study.items, ref.work, ref.book, ref.chapter]));

  // Study Lab drawer (desktop, study-drawer.tsx): tapping a verse's text shows it there while the drawer is open.
  const drawer = useStudyDrawerShowing();
  // The handlers change every render (they read the latest state); the context gets one object that stays the
  // same and calls the latest ones, so the verses don't all re-render on every render of the reader.
  const latest: VerseActions = {
    boxTap(v, rect) {
      if (drawer) selectStudyVerse({ ...ref, verse: v });
      if (!rect) return openVerseMenu({ ...ref, verse: v });
      setQuick((q) => (q?.verse === v ? null : { verse: v, rect: { left: rect.left, top: rect.top, bottom: rect.bottom, width: rect.width } }));
    },
    boxDouble(v) {
      const r = { ...ref, verse: v };
      const on = toggle("later", r);
      toast(on ? `${verseReference(r)} saved to Study later` : `Removed ${verseReference(r)} from Study later`);
    },
    openMenu: (v, focus) => {
      if (drawer) selectStudyVerse({ ...ref, verse: v });
      openVerseMenu({ ...ref, verse: v, focus });
    },
    textTap(v, version, p) {
      const r = { ...ref, verse: v };
      if (drawer) selectStudyVerse({ ...r, version });
      // KJV+: a tap on one of the small original-word numbers opens its word card (any other tap is unchanged)
      if (numsShownNow() && numberTap(p, { work: ref.work, book: ref.book, chapter: ref.chapter, v, version })) return;
      if (settings.wordMode && settings.uiMode !== "simple") void pickWord(p.x, p.y, { work: ref.work, book: ref.book, chapter: ref.chapter, v, version });
      else if (settings.xrefMode) showXref(r);
      else if (settings.highlightMode) {
        const cur = getItem("highlight", r)?.color;
        setHighlight(r, cur === settings.highlightColor ? null : settings.highlightColor);
      } else if (ra.speech.open && ra.supported) ra.readFrom(v, version); // read in the language tapped
      else if (!drawer) openVerseMenu({ ...r, version }); // (drawer open: the verse is already shown there)
    },
    textDouble(p, version) {
      const w = wordAt(p.x, p.y);
      if (w) openSearch(w, [version]);
    },
  };
  const handlers = useRef(latest);
  useEffect(() => {
    handlers.current = latest;
  });
  const [actions] = useState<VerseActions>(() => ({
    boxTap: (v, rect) => handlers.current.boxTap(v, rect),
    boxDouble: (v) => handlers.current.boxDouble(v),
    openMenu: (v, focus) => handlers.current.openMenu(v, focus),
    textTap: (v, version, p) => handlers.current.textTap(v, version, p),
    textDouble: (p, version) => handlers.current.textDouble(p, version),
  }));
  /** Text of one verse in every loaded column (for copy and Ask in…). */
  const textsFor = (v: string): VerseTextInfo[] => {
    const row = rows.find((r) => r.v === v);
    if (!row) return [];
    return row.cells.flatMap((cell, i) => {
      const ver = cols[i]?.shown;
      if (!cell || cell.cont || !cell.t || !ver) return [];
      return [{ id: ver.id, abbr: ver.abbr, name: ver.name, language: getLanguage(ver.language).name, text: cell.t, dir: ver.dir, lang: ver.language }];
    });
  };

  // Prefetch the next chapter once this one is on screen.
  useEffect(() => {
    if (!allLoaded || !next) return;
    const t = setTimeout(() => versions.forEach((v) => loadChapter(chapterKey(next.work, v, next.book, next.chapter))), 400);
    return () => clearTimeout(t);
  }, [allLoaded, next, versions]);

  // Tell the AI companion what is on screen (it reads this when a question is sent).
  useEffect(() => {
    if (!allLoaded || !book) return;
    const vers = cols.map((c) => c.shown);
    setReadingContext({
      at: { work: ref.work, book: ref.book, chapter: ref.chapter },
      reference: chapterTitle(book, ref.chapter),
      work: catalog.works.find((w) => w.id === ref.work)?.name ?? ref.work,
      versions: vers.map((v) => ({ id: v.id, abbr: v.abbr, name: v.name, language: getLanguage(v.language).name })),
      passage: () =>
        rows
          .map((r) => {
            const parts = r.cells.flatMap((c, i) => (c && !c.cont && c.t ? [`${vers[i].abbr}: ${c.t}`] : []));
            return parts.length ? `${r.v}. ${parts.join(" | ")}` : "";
          })
          .filter(Boolean)
          .join("\n"),
    });
  }, [allLoaded, rows, book, ref.work, ref.book, ref.chapter, cols]);
  useEffect(() => () => setReadingContext(null), []);

  // Jump to #v16 once every column's text is there (so later columns don't push the verse away).
  // Remembered per chapter + hash, so following a search result to another chapter jumps again.
  // Read, not just passed through: the chapter's beginning was on screen and it was open a while. Only then
  // does scrolling on into the next chapter mark it as studied (a #v30 link, or a fast scroll, doesn't).
  const readFrom = useRef<{ key: string; sawTop: boolean; at: number }>({ key: "", sawTop: false, at: 0 });
  useEffect(() => {
    const sc = scroller.current;
    const key = `${ref.work}/${ref.book}/${ref.chapter}`;
    readFrom.current = { key, sawTop: false, at: Date.now() };
    if (!sc) return;
    const look = () => {
      if (sc.scrollTop < 150) readFrom.current.sawTop = true;
    };
    const t = window.setTimeout(look, 600); // after any restored position is applied
    sc.addEventListener("scroll", look, { passive: true });
    return () => {
      window.clearTimeout(t);
      sc.removeEventListener("scroll", look);
    };
  }, [ref.work, ref.book, ref.chapter]);
  const jumped = useRef("");
  const arrived = useRef(""); // the chapter already shown (so it is put at the top only once, on arrival)
  useEffect(() => {
    if (!allLoaded || !rows.length) return;
    // A link to another verse of this same chapter changes only the #hash (no re-render): links send
    // "va-jump" (see jumpToHash) so the view still moves.
    const onJump = () => {
      jumped.current = "";
      run();
    };
    window.addEventListener("va-jump", onJump);
    window.addEventListener("popstate", onJump);
    run();
    return () => {
      window.removeEventListener("va-jump", onJump);
      window.removeEventListener("popstate", onJump);
    };
    function run() {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const firstLook = arrived.current !== `${ref.work}/${ref.book}/${ref.chapter}`;
    arrived.current = `${ref.work}/${ref.book}/${ref.chapter}`;
    // Arrived by scrolling on from the previous chapter: stay at the top (where the reader already is).
    if (!hash && continuedInto === `${ref.work}/${ref.book}/${ref.chapter}`) {
      continuedInto = null;
      // A visit of its own: coming back to the chapter before (Back) then resumes where you were.
      resumeDecided = { chapter: `${ref.work}/${ref.book}/${ref.chapter}`, resume: true };
      goingTo = null;
      jumped.current = `${ref.work}/${ref.book}/${ref.chapter}#`;
      // The same spot the reader was at in the preview: as far past this chapter's heading as before.
      // (continuedOffset = px past the first verse's top; at or before the heading: stay at the top)
      const sc = scroller.current;
      const first = sc?.querySelector<HTMLElement>("[data-v]");
      if (sc && first && continuedOffset > -1e5) {
        const firstAt = first.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
        sc.scrollTop = Math.max(0, firstAt + continuedOffset);
      }
      continuedOffset = 0;
      return;
    }
    // No #verse in the link: coming back → where you were in this chapter; going to it → verse 1.
    const resume = shouldResume(`${ref.work}/${ref.book}/${ref.chapter}`);
    const saved = hash || !resume ? null : getPosition(`${ref.work}/${ref.book}/${ref.chapter}`);
    const id = hash || (saved && saved !== "1" ? `v${saved}` : "");
    const key = `${ref.work}/${ref.book}/${ref.chapter}#${id}`;
    if (!id) {
      // Make sure a new chapter starts at the top (not at the last chapter's scroll position).
      // Only on arriving at the chapter (not when a #verse is dropped within it, e.g. Back after a verse link).
      if (firstLook && scroller.current) scroller.current.scrollTop = 0;
      jumped.current = key;
      return;
    }
    if (jumped.current === key) return;
    if (!hash) {
      const el = document.getElementById(id);
      if (el) {
        jumped.current = key;
        el.scrollIntoView({ block: "start" });
      }
      return;
    }
    // "#v30" = one verse (centred); "#v30-35" = a passage: its first verse at the top, so it reads
    // downwards in order, and every verse of it marked.
    const range = /^v(\d+[a-z]?)(?:-(\d+))?$/.exec(id);
    const first = range ? `v${range[1]}` : id;
    const el = document.getElementById(first);
    if (el) {
      jumped.current = key;
      el.scrollIntoView({ block: range?.[2] ? "start" : "center" });
      // Phone, with the cross references sheet over the lower half: put the verse in the visible part above it
      // (UX study, Dec 15: the jumped-to verse sat hidden behind the sheet).
      const sheet = document.querySelector<HTMLElement>('section[data-snap-sheet]');
      const sc = scroller.current;
      if (sheet && sc) {
        // (data-top = where the sheet settles; its own rect is mid-animation just after it drops to the low bar)
        const room = (Number(sheet.dataset.top) || sheet.getBoundingClientRect().top) - sc.getBoundingClientRect().top;
        if (room > 120) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - Math.min(room * 0.3, 140);
      }
      document.querySelectorAll(".is-target").forEach((n) => n.classList.remove("is-target"));
      const from = range ? parseInt(range[1], 10) : NaN;
      const to = range?.[2] ? parseInt(range[2], 10) : from;
      const cells = range
        ? [...document.querySelectorAll<HTMLElement>("[data-v]")].filter((n) => {
            const v = parseInt(n.dataset.v ?? "", 10);
            return v >= from && v <= to;
          })
        : [];
      (cells.length ? cells : [el]).forEach((n) => n.classList.add("is-target"));
    }
    }
  }, [rows, allLoaded, ref.work, ref.book, ref.chapter]);

  // ← / → keys move between chapters (desktop).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable], dialog")) return;
      const to = e.key === "ArrowLeft" ? prev : e.key === "ArrowRight" ? next : undefined;
      if (to) {
        goTo(readHref(to, versions));
        router.push(readHref(to, versions));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, versions, router]);

  // The tab names the versions actually shown (the page's own title names the defaults when the address has
  // no ?v= and the reader uses this person's saved versions instead).
  const tabTitle = book
    ? `${seoChapterName(book, ref.chapter)} – ${joinAbbrs(versions.map(getVersion).filter((v): v is Version => !!v))} · ${SITE_NAME}`
    : "";
  useEffect(() => {
    if (tabTitle) document.title = tabTitle;
  }, [tabTitle]);
  // The reading area's inner width in px (--readw), behind the column widths and the full-width rows (--rw: globals.css,
  // .reader-scroll). Measured rather than 100cqw: Safari 15.6 has no container units (the whole grid rule was dropped, so
  // the columns fell into one), and Chrome's 100cqw counts the scrollbar (a ~10px sideways scroll with columns).
  // (a layout effect: set before the first paint, so Safari 15.6 never shows a frame at the window's width)
  useIsoLayoutEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const set = (w: number) => {
      if (w > 0) sc.style.setProperty("--readw", `${Math.floor(w)}px`);
    };
    const cs = getComputedStyle(sc);
    set(sc.getBoundingClientRect().width - (sc.offsetWidth - sc.clientWidth) - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0));
    if (typeof ResizeObserver === "undefined") return;
    // (the content box, unrounded: without the scrollbar and padding)
    const ro = new ResizeObserver((entries) => set(entries[0].contentRect.width));
    ro.observe(sc);
    return () => ro.disconnect();
  }, [valid]);

  const names = useBookLabel(); // (a hook: before the early return)
  if (!valid || !book) return <NotFound />;

  const title = chapterTitle(book && names.item(book), ref.chapter);
  const subtitle = entries.flatMap((e) => (e.status === "ok" && e.data.title ? [e.data.title] : [])).filter((t, i, a) => a.indexOf(t) === i && !(isLiteratureWork(ref.work) && title.toLowerCase().endsWith(t.toLowerCase()))).join(" · ");
  // Column width: phone portrait shows one column per swipe unless the user picked a width;
  // phone landscape and desktop use the saved width (or a sensible default) so 2–3 columns fit.
  const colMin = landscape
    ? `${settings.colWidthLandscape ?? 14}rem`
    : wide
      ? settings.colWidth
        ? `${settings.colWidth}rem`
        : `max(11rem, min(17rem, calc(var(--rw) / ${Math.max(1, Math.min(3, versions.length))})))`
      : settings.colWidth
        ? `${settings.colWidth}rem`
        : "calc(var(--rw) * 0.85)";
  const style = {
    "--reader-size": `calc(${fontSize}px * var(--zoom, 1))`, // (the app's Zoom scales the reading text too)
    "--colmin": colMin,
    "--stackw": `${settings.stackWidth ?? 48}rem`,
    "--reader-align": settings.textAlign,
    "--reader-leading": settings.lineSpacing,
    // (the typeface and letter and word spacing are set on <html>, before the first paint: text-spacing.ts readingVars,
    // theme-script.ts and app-shell.tsx; Dec 24. Not here: this render starts from the server's defaults, so the text
    // that comes with the page would show in the default face for a moment.)
    // (× --simple-room: a little more room in Simple mode, set by globals.css from html[data-mode] before the first paint)
    "--verse-pad": `calc(${(0.625 * settings.paraSpacing).toFixed(3)}rem * var(--simple-room, 1))`,
    "--verse-pad-s": `calc(${(0.75 * settings.paraSpacing).toFixed(3)}rem * var(--simple-room, 1))`,
  } as CSSProperties;
  const column = view === "column";

  return (
    <>
    {/* the reading on the left; the Study Lab drawer docks beside it (desktop), never over it */}
    <div className="absolute inset-0 flex">
    <div className={`relative min-w-0 flex-1${mood ? " book-mood" : ""}`} style={mood && moodVars(mood)} data-mood-keep={moodKeep || undefined}>
    <div className="absolute inset-0 flex flex-col">
    {/* Desktop: the chapter's name and the text settings stay at the top while the text scrolls. */}
    <ReaderToolbar title={title} subtitle={subtitle} bookRef={ref} versions={versions} prev={prev} next={next} />
    {/* opened from a study path's day: tick the day done here, and get back to the path (study-path-bar.tsx) */}
    <StudyPathBar bookRef={ref} />
    {/* today's reading in a started plan: where this chapter sits, and Next (can be closed for the visit) */}
    <PlanWalkBar bookRef={ref} versions={versions} />
    <div className="relative min-h-0 flex-1">
    {/* under the chapter's toolbar: how far through the chapter */}
    {allLoaded && <ReadingProgress scroller={scroller} end={chapterEnd} chapter={chapterId} versions={cols.length} />}
    {mood && <BookMoodBackdrop art={mood} />}
    <div
      ref={scroller}
      style={style}
      data-bt-scroll // the bottom tab bar slides away while this scrolls down (bottom-tabs.tsx)
      data-contrast={settings.textContrast}
      className={`reader-scroll @container absolute inset-0 touch-pan-x touch-pan-y overflow-auto overscroll-contain ${
        column ? "snap-x snap-mandatory desk:snap-none" : ""
      }`}
    >
      <div ref={content}>
      {mood && (
        <div className={column ? "sticky left-0 w-[var(--rw)]" : ""}>
          <BookMoodHeader art={mood} title={title} />
        </div>
      )}
      <div className={column ? "sticky left-0 w-[var(--rw)] desk:hidden" : "desk:hidden"}>
        <ChapterHeader title={title} subtitle={subtitle} bookRef={ref} versions={versions} prev={prev} next={next} titleOnly />
      </div>
      <ChapterBar bookRef={ref} versions={versions} prev={prev} next={next} column={column} />
      <div className={column ? "sticky left-0 w-[var(--rw)] px-3 desk:w-auto" : "px-3"}>
        <SkipFrontMatter work={ref.work} book={ref.book} chapter={ref.chapter} entry={book} versions={versions} />
      </div>

      <ListenCtx.Provider value={ra}>
      <VerseCtx.Provider value={actions}>
      <RedLetterCtx.Provider value={red}>
      <StrongsCtx.Provider value={sn}>
        {column ? (
          <ColumnView
            cols={cols}
            rows={rows}
            marks={marks}
            bible={ref.work === "bible"}
            onReorder={(from, to) => {
              const next = [...versions];
              const [x] = next.splice(from, 1);
              next.splice(to, 0, x);
              setVersions(next);
            }}
          />
        ) : (
          <StackedView cols={cols} rows={rows} marks={marks} />
        )}
      </StrongsCtx.Provider>
      </RedLetterCtx.Provider>
      </VerseCtx.Provider>
      </ListenCtx.Provider>

      <div ref={chapterEnd} className={column ? "sticky left-0 w-[var(--rw)]" : ""}>
        {allLoaded && <StudiedBox bookRef={ref} title={title} />}
        {/* an optional reflection: one gentle question and a private note (Dec 22, chapter-reflection.tsx) */}
        {allLoaded && <ChapterReflection key={chapterId} bookRef={ref} title={title} />}
        {/* the one-time "choose your colours" card may show once this end of the chapter is in view (never mid-chapter) */}
        {allLoaded && <ColoursNewsAtChapterEnd key={chapterId} />}
        {/* the end of a Library book: books like it */}
        {allLoaded && sideOfWork(ref.work) === "library" && ref.chapter === (findBook(ref.work, ref.book)?.chapters ?? 0) && <SimilarBooks work={ref.work} />}
        {themes?.chapter === chapterId && themes.list.length > 0 && <ChapterThemes list={themes.list} />}
        {allLoaded && <GoDeeper work={ref.work} book={ref.book} chapter={ref.chapter} />}
        {allLoaded && <PlanNextButton bookRef={ref} versions={versions} />}
        <ChapterNav prev={prev} next={next} versions={versions} />
        <Attribution versions={cols.map((c) => c.shown)} />
        {!(flow && next) && <ReadAlongSpacer ra={ra} />}
      </div>
      {flow && next && (
        <NextChapterFlow
          next={next}
          versions={versions}
          scroller={scroller}
          column={column}
          hold={ra.speech.status === "playing"}
          onGo={(past) => {
            // The chapter just finished by scrolling on: marked as studied (unless that's switched off).
            const read = readFrom.current.sawTop && Date.now() - readFrom.current.at > 20_000;
            if (settings.autoStudied && allLoaded && read && !getItem("studied", ref)) {
              toggle("studied", ref);
              toast(`${title} marked as studied`);
            }
            continuedInto = `${next.work}/${next.book}/${next.chapter}`;
            continuedOffset = past;
            router.push(readHref(next, versions), { scroll: false });
          }}
        />
      )}
      {flow && next && <ReadAlongSpacer ra={ra} />}
      {/* room for the docked sheet (phone: Related verses, Original words, Commentary), and the bottom tab bar when it is on (--tabbar-room: kept
          while the bar is slid away, so the text doesn't jump), so the last verses scroll above them */}
      <div aria-hidden style={{ height: "calc(var(--sheet-dock, 0px) + var(--tabbar-room, 0px))" }} />
      </div>
    </div>
    </div>
    </div>
    <SwipeHintView hint={hint} prev={prev} next={next} />
    <BackChip chapterKey={`${ref.work}/${ref.book}/${ref.chapter}`} />
    {pinchSize !== null && (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded-full bg-ink px-4 py-1.5 text-sm font-medium tabular-nums text-paper shadow-lg"
      >
        Text {pinchSize}
        {pinchSize <= FONT_MIN ? " · smallest" : pinchSize >= FONT_MAX ? " · largest" : ""}
      </div>
    )}
    {settings.floatingNav && (
      <FloatingNav prev={prev} next={next} versions={versions} faint={!idle || !!hint} raised={ra.speech.open} />
    )}
    {ra.speech.open && <ReadAlongBar ra={ra} />}
    <XrefPanel bookRef={ref} versions={versions} raised={ra.speech.open} />
    <PhoneSheets raised={ra.speech.open} />
    <VerseMenu textsFor={textsFor} versions={versions} onReadFrom={ra.supported ? ra.readFrom : undefined} />
    <LevelLegend raised={ra.speech.open} />
    <StrongsNote versions={versions} raised={ra.speech.open} />
    <StrongsHover />
    <WordStudy scroller={scroller} rowsKey={wordRowsKey} versions={versions} raised={ra.speech.open} />
    <VerseQuick
      at={quick}
      bookRef={ref}
      onClose={closeQuick}
      onListen={ra.supported ? (v) => ra.readFrom(v) : undefined}
      onMenu={(v, focus) => openVerseMenu({ ...ref, verse: v, focus })}
    />
    </div>
    <StudyDrawer chapter={ref} scroller={scroller} />
    </div>
    </>
  );
}

/** "‹ Genesis 1" / "Genesis 3 ›" while swiping; turns solid once letting go will change chapter. */
function SwipeHintView({ hint, prev, next }: { hint: SwipeHint; prev?: BookRef; next?: BookRef }) {
  const refLabel = useRefLabel();
  const tr = useT();
  if (!hint) return null;
  const to = hint.dir === "prev" ? prev : next;
  if (!to) return null;
  const ready = hint.progress >= 1;
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute top-1/2 z-30 -translate-y-1/2 rounded-full px-4 py-2 text-sm font-semibold shadow-lg transition-colors ${
        hint.dir === "prev" ? "left-3" : "right-3"
      } ${ready ? "bg-accent text-accent-ink" : "border border-line bg-panel text-muted"}`}
      style={{ opacity: 0.35 + hint.progress * 0.65 }}
    >
      {hint.dir === "prev" ? `‹ ${refLabel(to)}` : `${refLabel(to)} ›`}
      <span className="block text-center text-[11px] font-normal">{ready ? tr("reader.swipeLetGo") : tr("reader.swipeKeep")}</span>
    </div>
  );
}

/** A chapter's name as shown (a Bible book's in the interface language). */
function useRefLabel() {
  const names = useBookLabel();
  return (r: BookRef) => {
    const book = findBook(r.work, r.book);
    return chapterTitle(book && names.item(book), r.chapter, r.book);
  };
}

function ChapterHeader({
  title,
  subtitle,
  bookRef,
  versions,
  prev,
  next,
  preview = false,
  titleOnly = false,
}: {
  /** The next chapter's preview under this one (continuous scroll): no buttons of its own. */
  preview?: boolean;
  /** Only the names: the versions chip and the buttons are in the pinned ChapterBar below it. */
  titleOnly?: boolean;
  title: string;
  /** The chapter's own name(s) from the versions shown, e.g. a sutta title in English · Pāli. */
  subtitle?: string;
  bookRef: BookRef;
  versions: string[];
  prev?: BookRef;
  next?: BookRef;
}) {
  const book = findBook(bookRef.work, bookRef.book)!;
  const names = useBookLabel();
  const tr = useT();
  const abbrs = versions.map((id) => getVersion(id)?.abbr ?? id);
  return (
    // Phone landscape (short): one row — the name, the versions chip and the buttons — so the text starts sooner.
    <div className="mx-auto flex max-w-5xl items-end justify-between gap-3 px-4 pb-3 pt-4 pland:items-center pland:py-1.5 md:px-8 md:pt-8">
      <div className="min-w-0 pland:flex pland:flex-wrap pland:items-center pland:gap-x-3">
        {preview ? (
          <p className="truncate text-xs font-medium uppercase tracking-wider text-faint pland:hidden">
            {names.tradition(book.religion.id, book.religion.name)} · {names.section(book.collection.id, book.collection.name)}
          </p>
        ) : (
          // Where the book sits, as real links (docs/seo-plan.md: crawlable breadcrumbs): the tradition's own page
          // (/traditions/<id>, src/lib/tradition-hubs.ts; else its place in "All scriptures"), the shelf in "All scriptures"
          <nav aria-label={tr("reader.breadcrumb")} className="truncate text-xs font-medium uppercase tracking-wider text-faint pland:hidden">
            <Link href={traditionPageHref(book.religion.id)} prefetch={false} className="hover:text-muted hover:underline">
              {names.tradition(book.religion.id, book.religion.name)}
            </Link>
            {" · "}
            <Link href={directoryHref(book.religion.id, book.collection.id)} className="hover:text-muted hover:underline">
              {names.section(book.collection.id, book.collection.name)}
            </Link>
          </nav>
        )}
        {/* One <h1> per page: the chapter's name; the next chapter's preview under it is an <h2> */}
        {preview ? (
          <h2 className="book-mood-title font-serif text-2xl font-semibold pland:text-xl md:text-3xl">{title}</h2>
        ) : (
          <h1 className="book-mood-title font-serif text-2xl font-semibold pland:text-xl md:text-3xl">{title}</h1>
        )}
        {subtitle && <p className="mt-0.5 font-serif text-base text-muted pland:mt-0 md:text-lg">{subtitle}</p>}
        {!preview && WORK_NOTES[bookRef.work] && (
          <p className="mt-1 max-w-prose text-xs italic text-muted pland:hidden">{WORK_NOTES[bookRef.work]}</p>
        )}
        {/* "Authenticity disputed" for the work or a version on screen (lib/authenticity.ts); a later column's note is Advanced only */}
        {!preview && (
          <AuthenticityLabel
            notes={authenticityNotes(bookRef.work, versions.slice(0, 1), bookRef.book)}
            advOnly={authenticityNotes(bookRef.work, versions, bookRef.book).filter((n) => n.version && n.version !== versions[0])}
            className="mt-1 pland:hidden"
          />
        )}
        {/* The versions being read: tap to add, remove or reorder them (the sheet opens at that section). */}
        {!preview && !titleOnly && (
          <button
            type="button"
            onClick={() => openSheet("versions")}
            aria-label={tr("reader.versionsLabel", { list: abbrs.join(", ") })}
            className="mt-1 flex min-h-10 max-w-full items-center pland:mt-0"
          >
            <span className="flex h-8 max-w-full items-center gap-1.5 rounded-full border border-line bg-raised pl-2.5 pr-2 text-xs font-semibold text-muted">
              <LanguagesIcon width={14} height={14} className="shrink-0 text-accent" />
              <span className="truncate">
              {/* (Simple mode shows one version: the others' names are .adv-only, hidden from the first paint) */}
              {abbrs.map((a, i) => (i ? <span key={a} className="adv-only"> · {a}</span> : a))}
            </span>
              <ChevronDown width={12} height={12} className="shrink-0 text-faint" />
            </span>
          </button>
        )}
      </div>
      {/* data-chapter-nav: while these are on screen, the floating ‹ › pill steps aside. */}
      {!titleOnly && (
      <div className="flex shrink-0 gap-1" data-chapter-nav>
        {!preview && (
          <button
            type="button"
            onClick={() => openSheet("text")}
            aria-label={tr("ctl.textSettings")}
            title={tr("reader.textSettingsTitle")}
            className="flex h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-raised px-2 text-muted hover:text-ink"
          >
            <span aria-hidden className="font-serif text-base font-semibold leading-none">Aa</span>
          </button>
        )}
        <NavIcon to={prev} versions={versions} label="Previous chapter" icon={<ChevronLeft />} />
        <NavIcon to={next} versions={versions} label="Next chapter" icon={<ChevronRight />} />
      </div>
      )}
    </div>
  );
}

/**
 * The way back to a book's own page (its introduction and chapter list), for a reader who arrived deep in it from an
 * article or a shared link. Pinned with the chapter arrows on both layouts, so it never scrolls away. Nothing for a
 * work of one chapter (its "page" is the chapter itself).
 */
function ContentsLink({ bookRef, small = false }: { bookRef: BookRef; small?: boolean }) {
  const book = findBook(bookRef.work, bookRef.book);
  const names = useBookLabel();
  const href = bookLandingPath(bookRef.work, bookRef.book);
  if (!book || !href || ((book.chapters ?? 0) <= 1 && booksOfWork(bookRef.work).length === 1)) return null;
  return <ContentsLinkInner href={href} name={names.book(bookRef.work, bookRef.book, book.name).split(" · ")[0]} small={small} />;
}
function ContentsLinkInner({ href, name, small }: { href: string; name: string; small: boolean }) {
  const t = useT();
  return (
    <Link
      href={href}
      aria-label={t("reader.contentsLabel", { name })}
      title={t("reader.contentsTitle", { name })}
      className={
        small
          ? "relative flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-raised text-xs font-medium text-muted after:absolute after:-inset-1 after:content-[''] hover:text-ink @min-[48rem]:w-auto @min-[48rem]:px-2.5"
          : "flex h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-line bg-raised px-1 text-muted hover:text-ink max-[339px]:w-11 max-[339px]:px-0"
      }
    >
      <svg width={small ? 16 : 18} height={small ? 16 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
        <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
      </svg>
      <span aria-hidden className={small ? "sr-only @min-[48rem]:not-sr-only" : "text-[10px] font-medium leading-none max-[339px]:sr-only"}>
        {t("reader.contents")}
      </span>
    </Link>
  );
}

/** Height of the pinned ChapterBar on a phone (Column view's version labels stick just below it). */
const BAR_TOP = "top-[57px] pland:top-[45px] desk:top-0";

/**
 * Phone: the versions chip (versions & languages), Aa (text settings) and the chapter arrows, pinned to the
 * top of the text while it scrolls, so they're always one tap away.
 */
function ChapterBar({ bookRef, versions, prev, next, column }: { bookRef: BookRef; versions: string[]; prev?: BookRef; next?: BookRef; column: boolean }) {
  const tr = useT();
  const abbrs = versions.map((id) => getVersion(id)?.abbr ?? id);
  return (
    <div
      data-no-swipe
      className={`sticky top-0 z-20 h-[57px] border-b border-line bg-paper/95 backdrop-blur pland:h-[45px] desk:hidden ${column ? "left-0 w-[var(--rw)]" : ""}`}
    >
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-2 px-3 md:px-8">
        <button
          type="button"
          onClick={() => openSheet("versions")}
          aria-label={tr("reader.versionsLabel", { list: abbrs.join(", ") })}
          className="flex min-h-11 min-w-0 items-center"
        >
          <span className="flex h-8 max-w-full items-center gap-1.5 rounded-full border border-line bg-raised pl-2.5 pr-2 text-xs font-semibold text-muted">
            <LanguagesIcon width={14} height={14} className="shrink-0 text-accent max-[339px]:hidden" />
            <span className="truncate">{abbrs.join(" · ")}</span>
            <ChevronDown width={12} height={12} className="shrink-0 text-faint max-[339px]:hidden" />
          </span>
        </button>
        {/* data-chapter-nav: while these are on screen, the floating ‹ › pill steps aside. */}
        <div className="flex shrink-0 gap-0.5 min-[400px]:gap-1" data-chapter-nav>
          <ContentsLink bookRef={bookRef} />
          <TapModesButton />
          <button
            type="button"
            onClick={() => openSheet("text")}
            aria-label={tr("ctl.textSettings")}
            title={tr("reader.textSettingsTitle")}
            className="flex h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-raised px-2 text-muted hover:text-ink"
          >
            <span aria-hidden className="font-serif text-base font-semibold leading-none">Aa</span>
          </button>
          <NavIcon to={prev} versions={versions} label="Previous chapter" icon={<ChevronLeft />} />
          <NavIcon to={next} versions={versions} label="Next chapter" icon={<ChevronRight />} />
        </div>
      </div>
    </div>
  );
}

/**
 * Desktop: a slim bar above the text that doesn't scroll away: where you are (tradition · collection,
 * chapter) and the text settings (columns or stacked, width, alignment, size, colours), plus the
 * chapter arrows. Its pop-ups open over the text.
 */
function ReaderToolbar({ title, subtitle, bookRef, versions, prev, next }: { title: string; subtitle?: string; bookRef: BookRef; versions: string[]; prev?: BookRef; next?: BookRef }) {
  const book = findBook(bookRef.work, bookRef.book)!;
  const names = useBookLabel();
  const tr = useT();
  return (
    // A container: when the reading area is narrow (panels open beside it) the settings fold into one button,
    // so the bar stays one row.
    // (z-[26]: its pop-ups, the version picker among them, open over the floating ‹ › pill, z-[25] in floating-nav.tsx,
    // and stay under the top bar's pop-ups, z-30)
    <div data-no-swipe data-reader-toolbar className="@container relative z-[26] hidden shrink-0 border-b border-line bg-paper desk:block">
    <div className="flex items-center gap-3 px-4 py-1.5 md:px-6">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium uppercase leading-4 tracking-wider text-faint">
          {names.tradition(book.religion.id, book.religion.name)} · {names.section(book.collection.id, book.collection.name)}
        </p>
        {/* (not a heading: the chapter's own name below is the page's one <h1>) */}
        <p className="book-mood-title truncate font-serif text-xl font-semibold leading-tight" title={subtitle ? `${title} · ${subtitle}` : title}>
          {title}
          {subtitle && <span className="ml-2 font-serif text-base font-normal text-muted">{subtitle}</span>}
        </p>
      </div>
      <div role="group" aria-label={tr("ctl.textSettings")} className="hidden shrink-0 items-center gap-1 @min-[48rem]:flex">
        <ViewToggle compact />
        <WidthButton />
        <TextMenuButton />
      </div>
      <div className="flex shrink-0 @min-[48rem]:hidden">
        <TextSettingsButton />
      </div>
      {/* the tap-a-verse modes stay reachable when the text settings fold into one button */}
      <div className="hidden shrink-0 desk:flex">
        <TapModesButton />
      </div>
      <StudyDrawerButton />
      <ContentsLink bookRef={bookRef} small />
      <div className="flex shrink-0 items-center gap-1">
        <span aria-hidden className="mx-1 h-6 w-px bg-line" />
        <NavIcon to={prev} versions={versions} label="Previous chapter" icon={<ChevronLeft />} small />
        <NavIcon to={next} versions={versions} label="Next chapter" icon={<ChevronRight />} small />
      </div>
    </div>
    </div>
  );
}

// (the arrows' names in the interface language: the call sites name them in English)
const NAV_KEYS: Record<string, MsgKey> = { "Previous chapter": "reader.prev", "Next chapter": "reader.next" };
function NavIcon({ to, versions, label, icon, small = false }: { to?: BookRef; versions: string[]; label: string; icon: React.ReactNode; small?: boolean }) {
  const t = useT();
  const refLabel = useRefLabel();
  const cls = `flex ${small ? "h-9 w-9" : "h-11 w-11"} items-center justify-center rounded-lg border border-line bg-raised`;
  if (!to)
    return (
      <span className={`${cls} opacity-40`} aria-hidden>
        {icon}
      </span>
    );
  return (
    <Link href={readHref(to, versions)} aria-label={`${NAV_KEYS[label] ? t(NAV_KEYS[label]) : label}: ${refLabel(to)}`} title={refLabel(to)} className={`${cls} text-muted hover:text-ink`}>
      {icon}
    </Link>
  );
}

/** ▶ next to a version name: listen to that version (⏸ while it is the one playing). */
const ListenCtx = createContext<ReadAlong | null>(null);
function VersionPlay({ id, verse, label }: { id: string; verse?: string; label: string }) {
  const ra = useContext(ListenCtx);
  if (!ra?.supported) return null;
  const s = ra.speech;
  const active = s.open && s.version === id && s.status === "playing" && (!verse || s.verse === verse);
  return (
    <button
      type="button"
      data-no-swipe
      onClick={(e) => {
        e.stopPropagation();
        ra.playVersion(id, active ? undefined : verse);
      }}
      aria-label={active ? `Pause ${label}` : `Listen to ${label}${verse ? ` from verse ${verse}` : ""}`}
      title={ra.hasRecording(id) ? `Listen to ${label} (recorded voice)` : `Listen to ${label}`}
      className={`relative ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full align-middle after:absolute after:-inset-2 after:content-[''] ${
        active ? "bg-accent text-accent-ink" : "text-accent hover:bg-accent-soft"
      }`}
    >
      {active ? <PauseIcon width={11} height={11} /> : <PlayIcon width={11} height={11} />}
    </button>
  );
}

/**
 * "#" beside a tagged Bible's name in its column header (Dec 28, the owner: the numbers one tap from the text): the
 * original-word numbers on or off. One setting for every column (strongs-numbers.tsx setStrongsNums), so each "#"
 * shows the same state and any of them switches all. Advanced only: .adv-only hides it in Simple before the first paint
 * (Simple keeps the header plain; its switch is in the Aa Text panel). One stable name with aria-pressed (screen readers
 * hear "Original-word numbers, pressed"); the hover tip says what a click will do. A 24 px mark with a 44 px tap area
 * that starts at its own left edge (the ▶ or ⓘ before it keeps all of its own) and reaches 20 px into the space after
 * it; before hydration it renders "off", as the server does.
 */
function NumsButton() {
  const on = useStrongsOn(); // (this visit's ?nums= or the saved setting: what is on screen)
  const t = useT();
  if (SITE_SIDE === "library") return null;
  const tip = numsButtonLabel(on, t);
  return (
    <button
      type="button"
      data-no-swipe
      data-nums-button
      aria-pressed={on}
      aria-label={numsName(t)}
      title={tip}
      onClick={(e) => {
        e.stopPropagation();
        setStrongsNums(!on);
      }}
      className={`adv-only relative ml-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-sans text-[13px] font-bold leading-none transition-colors motion-reduce:transition-none after:absolute after:-inset-y-2.5 after:left-0 after:-right-5 after:content-[''] ${
        on ? "border-accent bg-accent-soft text-accent" : "border-line text-faint hover:border-accent hover:text-accent"
      }`}
    >
      <span aria-hidden>#</span>
    </button>
  );
}

function VersionLabel({ version, compact = false }: { version: Version; compact?: boolean }) {
  const lang = getLanguage(version.language);
  const langName = languageLabel(useUiLang(), version.language, lang.name);
  const tr = useT();
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5" title={`${version.name} (${version.yearNote ?? version.year}) — ${langName}`}>
      <span className="font-semibold text-ink">{version.abbr}</span>
      {/* Never cut short ("Spa…"): the name wraps under the abbreviation when the column is narrow. */}
      {!compact && <span className="whitespace-nowrap text-faint">{langName}</span>}
      {version.kind === "ai" && (
        <span className="rounded bg-accent-soft px-1 text-[10px] font-bold uppercase text-accent">{tr("reader.aiBadge")}</span>
      )}
    </span>
  );
}

/** The unnumbered line a version prints before verse 1 (the basmala over a surah in the Arabic Qur'an). */
function ChapterHead({ text, version }: { text: string; version: Version }) {
  const settings = useSettings();
  const tr = useT();
  return (
    <p
      lang={version.language}
      dir={version.dir}
      data-chapter-head
      className="reader-text"
      // inline: the unlayered .reader-text rule (text-align: var(--reader-align)) beats Tailwind's text-center
      style={{ color: readerInk(versionColor(settings, version), settings.textContrast), textAlign: "center" }}
      title={tr("reader.headTitle")}
    >
      {text}
    </p>
  );
}

/** A loaded column's chapter head, if it has one. */
const headOf = (c: Col) => (c.entry.status === "ok" ? c.entry.data.head : undefined);

function contLabel(tr: Translate, cont: string, chapter: number) {
  const [c, v] = cont.split(":");
  return Number(c) === chapter ? tr("reader.joinedV", { v }) : tr("reader.joinedRef", { ref: cont });
}

function Cell({ verse, version, chapter, box }: { verse: Verse | null; version: Version; chapter: number; box?: React.ReactNode }) {
  const color = versionColor(useSettings(), version);
  const tr = useT();
  if (!verse)
    return (
      <span className="text-faint" title={tr("reader.notPresent")}>
        {box}—
      </span>
    );
  if (verse.cont)
    return (
      <span className="text-sm italic text-faint" title={tr("reader.joinedTitle")}>
        {box}↑ {contLabel(tr, verse.cont, chapter)}
      </span>
    );
  return (
    <VerseText v={verse.v} version={version.id} lang={version.language} dir={version.dir} color={color}>
      {box}
      {verse.n ? (
        <span className="mr-1 select-none font-sans text-[0.65em] font-semibold text-faint" title={tr("reader.numbered", { n: verse.n, abbr: version.abbr })}>
          ({verse.n})
        </span>
      ) : (
        verse.to && (
          <span className="mr-1 select-none font-sans text-[0.65em] font-semibold text-faint" title={tr("reader.asOne", { abbr: version.abbr })}>
            ({rangeLabel(verse, chapter)})
          </span>
        )
      )}
      {/* Poems keep their line breaks (only literature texts have them). */}
      {verse.ins ? (
        <InstructedText verse={verse} />
      ) : (
        <span data-text className="whitespace-pre-line">
          <VerseWords t={verse.t} version={version.id} chapter={chapter} v={verse.v} />
        </span>
      )}
      {/* Translator's notes on AI translations (translation-notes.tsx): a quiet "tn" when this verse has one */}
      <TranslatorNoteMark version={version} chapter={chapter} v={verse.v} />
    </VerseText>
  );
}

function ColumnView({
  cols,
  rows,
  marks,
  bible,
  onReorder,
}: {
  cols: Col[];
  rows: AlignedRow[];
  marks: Map<string, Marks>;
  bible: boolean;
  onReorder: (from: number, to: number) => void;
}) {
  const { drag, handlers } = useColumnDrag(onReorder);
  const tr = useT();
  const n = cols.length;
  // One version with a chosen column width: keep that width (centred) instead of filling the screen, but
  // never narrower than a comfortable reading width (a width set small to fit five columns elsewhere
  // would otherwise squeeze a one-version book into a thin strip).
  const { colWidth, stackWidth } = useSettings();
  const wideScreen = useMediaQuery(WIDE_QUERY, true);
  // (one version: the Reading width slider sets it, exactly, centred; Auto fills the page. Hub ad620ded.)
  // Simple mode, one version (UX study, Dec 15): a comfortable reading width, centred, whatever the screen.
  const { simple } = useMode();
  const simpleSingle = simple && n === 1 && wideScreen;
  const fixedSingle = simpleSingle || (n === 1 && stackWidth != null && wideScreen);
  // Several versions with a chosen width (computer): each column is exactly that wide, centred, so the slider can
  // make them narrower than the page as well as wider (ticket 19916b22); "Auto" fills the page as before.
  const fixedMulti = n > 1 && colWidth != null && wideScreen;
  const loading = rows.length === 0 && cols.some((c) => c.entry.status === "loading");
  const chapter = cols.find((c) => c.entry.status === "ok")?.entry;
  const chNum = chapter?.status === "ok" ? chapter.data.chapter : 0;
  const omitted = useOmitted(rows, cols.every((c) => c.entry.status !== "loading"));
  const stuck = cols.every((c) => c.entry.status === "error");
  const gapRow = (after: string) =>
    omitted.get(after) && (
      <div role="row" className="contents">
        <div role="cell" style={{ gridColumn: "1 / -1" }} className="border-b border-line/60 px-3 md:px-4">
          <OmittedMark {...omitted.get(after)!} />
        </div>
      </div>
    );
  return (
    <div
      role="table"
      aria-label={tr("reader.parallel")}
      data-columns={n}
      className="grid min-w-full"
      style={{
        // "safe": wider than the screen (3 wide columns), start at the left edge instead of spilling off both sides
        justifyContent: fixedSingle || fixedMulti ? "safe center" : undefined,
        gridTemplateColumns: simpleSingle
          ? "minmax(0, min(100%, 46rem))"
          : fixedSingle
          ? "minmax(0, min(100%, var(--stackw)))"
          : fixedMulti
            ? `repeat(${n}, var(--colmin))`
            : `repeat(${n}, minmax(var(--colmin), 1fr))`,
      }}
    >
      <div role="row" className="contents">
        {cols.map((c, i) => (
          <div
            role="columnheader"
            key={c.version.id}
            {...(cols.length > 1 ? handlers(i) : {})}
            title={cols.length > 1 ? "Drag to move this column (touch: press and hold, then drag)" : undefined}
            className={`${i > 0 ? "adv-only " : ""}sticky ${BAR_TOP} z-10 snap-start select-none border-b border-line bg-paper/95 px-4 py-2 text-sm backdrop-blur md:px-5 ${
              cols.length > 1 ? "cursor-grab active:cursor-grabbing" : ""
            } ${drag?.from === i ? "opacity-50" : ""} ${drag && drag.over === i && drag.from !== i ? "outline-2 -outline-offset-2 outline-dashed outline-accent" : ""}`}
          >
            <span className="flex items-center">
              {cols.length > 1 && <GripIcon width={14} height={14} className="mr-1 shrink-0 text-faint" aria-hidden />}
              <VersionLabel version={c.version} />
              {c.shown === c.version && <VersionPlay id={c.version.id} label={c.version.abbr} />}
              {c.entry.status === "ok" && c.entry.data.note && <ShowNotesButton name={c.shown.name} />}
              {(bible || BETA_VERSIONS.has(c.version.id)) && numsButtonFor(c.version.id) && <NumsButton />}
            </span>
            {c.entry.status === "error" && <ColumnError col={c} stuck={stuck && i === 0} />}
            {c.entry.status === "ok" && c.entry.gap && <GapNote col={c} />}
            {/* one line, More / Less, × hides them all (version-note.tsx; my brother, Nov 28: they took 5-9 lines) */}
            {c.entry.status === "ok" && c.entry.data.note && <VersionNote note={c.entry.data.note} name={c.shown.name} ai={c.shown.kind === "ai"} />}
            {c.entry.status === "ok" && c.entry.data.note && <TranslatorNoteMark version={c.shown} chapter={c.entry.data.chapter} v="note" />}
          </div>
        ))}
      </div>
      {/* The line a version prints before verse 1 (the Arabic basmala), only when a version that is shown has one:
          Simple mode shows the first column only (the others are .adv-only). Columns without one get an empty
          grid slot, no border. */}
      {!loading && cols.some((c, i) => (i === 0 || !simple) && headOf(c)) && (
        <div role="row" className="contents">
          {cols.map((c, i) => {
            const head = headOf(c);
            return head ? (
              <div role="cell" key={c.version.id} className={`${i > 0 ? "adv-only " : ""}border-b border-line/60 px-3 py-[var(--verse-pad,0.625rem)] md:px-4`}>
                <ChapterHead text={head} version={c.shown} />
              </div>
            ) : (
              <div role="cell" key={c.version.id} aria-hidden className={i > 0 ? "adv-only" : ""} />
            );
          })}
        </div>
      )}
      {loading
        ? cols.map((c, i) => (
            <div key={c.version.id} className={`${i > 0 ? "adv-only " : ""}px-4 py-3 md:px-5`}>
              <Skeleton />
            </div>
          ))
        : (
          <>
            {gapRow("")}
            {rows.map((row) => (
              <Fragment key={row.v}>
                <ColumnRow row={row} cols={cols} m={marks.get(row.v)} chNum={chNum} />
                {gapRow(row.v)}
              </Fragment>
            ))}
          </>
        )}
    </div>
  );
}

/** One verse across the columns. Memoised: a tap on one verse (a highlight, a note) re-renders that row only. */
const ColumnRow = memo(function ColumnRow({ row, cols, m, chNum }: { row: AlignedRow; cols: Col[]; m: Marks | undefined; chNum: number }) {
  const bg = highlightBg(m?.highlight?.color);
  return (
    <div role="row" className="contents">
      {row.cells.map((verse, i) => (
        <div
          role="cell"
          key={cols[i].version.id}
          // display:contents rows have no box, so the anchor lives on the first cell
          id={i === 0 ? `v${row.v}` : undefined}
          data-v={row.v}
          style={bg ? { background: bg } : undefined}
          className={`${i > 0 ? "adv-only " : ""}verse-flash snap-start scroll-mt-12 border-b border-line/60 px-3 py-[var(--verse-pad,0.625rem)] md:px-4`}
        >
          {cols[i].entry.status === "loading" ? (
            <SkeletonLine />
          ) : cols[i].entry.status === "error" ? null : (
            <Cell verse={verse} version={cols[i].shown} chapter={chNum} box={<VerseBox v={row.v} label={row.v} size="sm" m={m} />} />
          )}
          {i === 0 && <NoteLine v={row.v} m={m} />}
          {i === 0 && <DiffMark v={row.v} />}
        </div>
      ))}
    </div>
  );
});

function StackedView({ cols, rows, marks }: { cols: Col[]; rows: AlignedRow[]; marks: Map<string, Marks> }) {
  const multi = cols.length > 1;
  const errors = cols.filter((c) => c.entry.status === "error");
  const loading = rows.length === 0 && cols.some((c) => c.entry.status === "loading");
  const first = cols.find((c) => c.entry.status === "ok")?.entry;
  const chNum = first?.status === "ok" ? first.data.chapter : 0;
  const firstOk = Math.max(0, cols.findIndex((c) => c.entry.status !== "error"));
  const omitted = useOmitted(rows, cols.every((c) => c.entry.status !== "loading"));
  const stuck = errors.length === cols.length;
  const gapItem = (after: string) =>
    omitted.get(after) && (
      <li className="px-1">
        <OmittedMark {...omitted.get(after)!} />
      </li>
    );
  return (
    <div className="mx-auto max-w-[var(--stackw)] px-3 md:px-6">
      {cols.map((c) =>
        c.entry.status === "ok" && c.entry.gap ? (
          <div key={`gap-${c.version.id}`} className="mb-3 rounded-lg border border-line bg-raised px-3 py-2 text-sm">
            <VersionLabel version={c.version} compact /> <GapNote col={c} inline />
          </div>
        ) : null,
      )}
      {errors.map((c, i) => (
        <div key={c.version.id} className="mb-3 rounded-lg border border-line bg-raised px-3 py-2 text-sm">
          <VersionLabel version={c.version} compact /> <ColumnError col={c} inline stuck={stuck && i === 0} />
        </div>
      ))}
      {cols.map((c) =>
        c.entry.status === "ok" && c.entry.data.note ? (
          <div key={`note-${c.version.id}`} className="mb-3 rounded-lg border border-line bg-raised px-3 py-2 text-xs text-muted">
            <span className="flex items-center">
              <VersionLabel version={c.version} compact />
              <ShowNotesButton name={c.shown.name} />
            </span>
            <VersionNote note={c.entry.data.note} name={c.shown.name} ai={c.shown.kind === "ai"} boxed />
            <TranslatorNoteMark version={c.shown} chapter={c.entry.data.chapter} v="note" />
          </div>
        ) : null,
      )}
      {/* only for versions that are shown: Simple mode hides every version but the first (.adv-only, as StackedRow) */}
      {!loading &&
        cols.map((c, i) => {
          const head = headOf(c);
          return head ? (
            <div key={`head-${c.version.id}`} className={`${i > 0 ? "adv-only " : ""}border-b border-line/70 px-1 py-[var(--verse-pad-s,0.75rem)]`}>
              {multi && (
                <div className="mb-0.5 flex items-center text-[11px] uppercase tracking-wide">
                  <VersionLabel version={c.shown} compact />
                </div>
              )}
              <ChapterHead text={head} version={c.shown} />
            </div>
          ) : null;
        })}
      {loading ? (
        <Skeleton />
      ) : (
        <ol className="divide-y divide-line/70">
          {gapItem("")}
          {rows.map((row) => (
            <Fragment key={row.v}>
              <StackedRow row={row} cols={cols} m={marks.get(row.v)} chNum={chNum} firstOk={firstOk} multi={multi} />
              {gapItem(row.v)}
            </Fragment>
          ))}
        </ol>
      )}
    </div>
  );
}

/** One verse in every version, one under another. Memoised like ColumnRow. */
const StackedRow = memo(function StackedRow({
  row,
  cols,
  m,
  chNum,
  firstOk,
  multi,
}: {
  row: AlignedRow;
  cols: Col[];
  m: Marks | undefined;
  chNum: number;
  firstOk: number;
  multi: boolean;
}) {
  const bg = highlightBg(m?.highlight?.color);
  return (
    <li id={`v${row.v}`} data-v={row.v} style={bg ? { background: bg } : undefined} className="verse-flash scroll-mt-4 rounded-sm px-1 py-[var(--verse-pad-s,0.75rem)]">
      <div className="min-w-0 space-y-2">
        {row.cells.map((verse, i) => {
          const c = cols[i];
          if (c.entry.status === "error") return null;
          return (
            <div key={c.version.id} className={i > 0 ? "adv-only text-ink/85" : ""}>
              {multi && (
                <div className="mb-0.5 flex items-center text-[11px] uppercase tracking-wide">
                  <VersionLabel version={c.shown} compact />
                  {verse && !verse.cont && c.shown === c.version && <VersionPlay id={c.version.id} verse={row.v} label={c.version.abbr} />}
                </div>
              )}
              {c.entry.status === "loading" ? (
                <SkeletonLine />
              ) : (
                <Cell
                  verse={verse}
                  version={c.shown}
                  chapter={chNum}
                  // Small verse number inline at the start of the first text (more room for words).
                  box={i === firstOk ? <VerseBox v={row.v} label={row.v} size="sm" m={m} /> : undefined}
                />
              )}
            </div>
          );
        })}
        <NoteLine v={row.v} m={m} />
        <DiffMark v={row.v} />
      </div>
    </li>
  );
});

/** `items` itself, or the array from the last render when every item is the same one. */
function useSameItems<T>(items: T[]): T[] {
  const [held, setHeld] = useState(items);
  if (held !== items && !(held.length === items.length && held.every((x, i) => x === items[i]))) {
    setHeld(items);
    return items;
  }
  return held;
}

/** A chapter's marks, each verse keeping its object from the last render while its own items are unchanged. */
function useSameMarks(fresh: Map<string, Marks>): Map<string, Marks> {
  const [held, setHeld] = useState({ src: fresh, out: fresh });
  if (held.src === fresh) return held.out;
  const out = new Map<string, Marks>();
  fresh.forEach((m, v) => {
    const old = held.out.get(v);
    const kinds = Object.keys(m) as (keyof Marks)[];
    const same = !!old && Object.keys(old).length === kinds.length && kinds.every((k) => old[k] === m[k]);
    out.set(v, same ? old : m);
  });
  setHeld({ src: fresh, out });
  return out;
}

/**
 * A book no column has (Leviticus in Luzzatto, shown alone): a way forward, "Read it in JPS 1917". The first of the
 * work's default versions that really has the chapter (each is tried in turn). Simple switches to it; Advanced adds it
 * as the first column.
 */
function ReadInstead({ book, candidates }: { book: string; candidates: string[] }) {
  const { ref, versions, allVersions, setVersions } = useReaderState();
  const { simple } = useMode();
  const t = useT();
  const [id, ...rest] = candidates;
  const [entry] = useChapters(id ? [chapterKey(ref.work, id, book, ref.chapter)] : []);
  if (!id || !entry) return null;
  if (entry.status === "error") return <ReadInstead book={book} candidates={rest} />;
  const version = getVersion(id);
  if (entry.status !== "ok" || !version) return null;
  return (
    <button
      type="button"
      data-no-swipe
      onClick={(e) => {
        e.stopPropagation();
        // (Simple never shortens the saved list: the pick moves to its front, as the version chooser does)
        if (simple) setVersions(pickOneVersion(allVersions, id));
        else setVersions([id, ...versions], { keepSaved: true });
      }}
      className="my-1 flex min-h-11 items-center rounded-lg bg-accent px-4 font-sans text-sm font-semibold normal-case tracking-normal text-accent-ink"
    >
      {t("gap.readIn", { name: version.abbr })}
    </button>
  );
}

function ColumnError({ col, inline = false, stuck = false }: { col: Col; inline?: boolean; stuck?: boolean }) {
  const { ref, versions } = useReaderState();
  const t = useT();
  const ui = useUiLang();
  if (col.entry.status !== "error") return null;
  // Not an error: this version simply doesn't contain the book (e.g. Tobit in a Protestant Bible).
  if (/not available in this version/i.test(col.entry.message)) {
    // Roadmap row AX: offer our labelled AI translation of the missing book, in this version's language.
    const gap = gapFillFor(col.version.id, col.book);
    const planned = gap ? undefined : gapFillPlanned(col.version.id, col.book);
    return (
      <span className={`${inline ? "" : "mt-1 block"} text-xs font-normal normal-case tracking-normal text-faint`}>
        {t("gap.notIncluded")}
        {gap?.fillsGap && (
          <>
            {" "}
            <button type="button" onClick={() => setGapFill(col.version.id, true)} className="min-h-8 font-semibold text-accent underline underline-offset-2">
              {ui === "en" ? gap.fillsGap.offer : t("gap.offer", { lang: languageLabel(ui, gap.language, getLanguage(gap.language).name) })}
            </button>
          </>
        )}
        {/* Never shown since Dec 28 2026 (GAP_PLANNED in catalog.ts is empty); kept for a future planned language. */}
        {planned && <> · {t("reader.aiComing", { lang: planned })}</>}
        {stuck && <ReadInstead book={col.book} candidates={(DEFAULT_VERSIONS[ref.work] ?? []).filter((v) => !versions.includes(v))} />}
      </span>
    );
  }
  return (
    <span className={`${inline ? "" : "mt-1 flex"} items-center gap-2 text-xs text-red-700 dark:text-red-400`} role="alert">
      {t("reader.loadFailed", { msg: col.entry.message })}{" "}
      <button type="button" onClick={col.retry} className="min-h-8 font-semibold underline underline-offset-2">
        {t("reader.retry")}
      </button>
    </span>
  );
}

/**
 * Always shown (not dismissable like version notes) over a column that shows our AI gap filler instead of the
 * version's own text, saying it is not part of that version (roadmap row AX). "Hide" goes back to the version's text.
 */
function GapNote({ col, inline = false }: { col: Col; inline?: boolean }) {
  const t = useT();
  if (col.entry.status !== "ok" || !col.entry.gap) return null;
  const gap = getVersion(col.entry.gap);
  return (
    <span className={`${inline ? "" : "mt-1 block"} text-xs font-normal normal-case tracking-normal text-muted`} role="note">
      <strong className="font-semibold">{t("gap.notPart", { name: col.version.name })}</strong> {gap?.fillsGap?.note ?? gap?.name}{" "}
      <button type="button" onClick={() => setGapFill(col.version.id, false)} className="min-h-8 underline underline-offset-2">
        {t("gap.hide")}
      </button>
    </span>
  );
}

function SkeletonLine() {
  return <span className="block h-4 w-full animate-pulse rounded bg-line/70" aria-hidden />;
}
function Skeleton() {
  const tr = useT();
  return (
    <div className="space-y-3 py-4" aria-label={tr("verse.loading")} role="status">
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className="block h-4 animate-pulse rounded bg-line/70" style={{ width: `${70 + ((i * 37) % 30)}%` }} />
      ))}
    </div>
  );
}

/** "Appears in themes: Forgiveness · Mercy and compassion", each a link to its theme page (server-rendered too). */
function ChapterThemes({ list }: { list: { id: string; name: string }[] }) {
  const tr = useT();
  return (
    <p className="mx-auto max-w-3xl px-4 pt-6 text-sm leading-relaxed text-muted md:px-8">
      {tr("reader.themes")}{" "}
      {list.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && " · "}
          <Link href={`/themes/${t.id}`} className="text-accent underline-offset-2 hover:underline">
            {t.name}
          </Link>
        </Fragment>
      ))}
    </p>
  );
}

function ChapterNav({ prev, next, versions }: { prev?: BookRef; next?: BookRef; versions: string[] }) {
  const refLabel = useRefLabel();
  const tr = useT();
  const cls = "flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-line bg-raised px-4 text-sm hover:border-faint";
  return (
    <nav aria-label={tr("reader.chapterNav")} data-chapter-nav className="mx-auto flex max-w-3xl gap-3 px-4 pb-4 pt-8 md:px-8">
      {prev ? (
        <Link href={readHref(prev, versions)} className={cls}>
          <ChevronLeft className="shrink-0 text-faint" />
          <span className="truncate">{refLabel(prev)}</span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
      {next ? (
        <Link href={readHref(next, versions)} className={`${cls} justify-end text-right`}>
          <span className="truncate">{refLabel(next)}</span>
          <ChevronRight className="shrink-0 text-faint" />
        </Link>
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  );
}

/**
 * The versions' credits and licences, folded into one quiet line at the end of the chapter (tap to read
 * them): always there as the licences ask, without a block of small print between chapters while scrolling.
 */
function Attribution({ versions }: { versions: Version[] }) {
  const tr = useT();
  return (
    <footer className="mx-auto max-w-3xl px-4 pb-10 pt-2 text-xs leading-relaxed text-faint md:px-8">
      <details className="group">
        <summary className="flex min-h-9 cursor-pointer list-none items-center justify-center gap-1 select-none hover:text-muted [&::-webkit-details-marker]:hidden">
          {tr("reader.credits", { list: versions.map((v) => v.abbr).join(" · ") })}
          <ChevronDown width={12} height={12} className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-1 pt-1">
      {versions.map((v) => (
        <p key={v.id}>
          <span className="font-semibold">{v.abbr}</span> — {v.name} ({v.yearNote ?? v.year}). {v.license}.{" "}
          {v.attribution}{" "}
          <a href={v.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-muted">
            {tr("reader.source")}
          </a>
          {v.kind === "ai" && (
            <>
              {" · "}
              <Link href="/about/ai-translations" className="underline underline-offset-2 hover:text-muted">
                {tr("reader.aiMethods")}
              </Link>
            </>
          )}
          {/* downloads, licence and the credit to copy (src/app/reuse/[version]; the owner, Dec 30) */}
          {" · "}
          <Link href={`/reuse/${v.id}`} prefetch={false} className="underline underline-offset-2 hover:text-muted">
            Reuse this text
          </Link>
          {/* a text whose licence allows no changes: shown word for word (src/lib/as-published.ts) */}
          {v.asPublished && (
            <>
              <br />
              <span className="font-semibold">{AS_PUBLISHED_LABEL}.</span> {asPublishedNote(v)}
            </>
          )}
        </p>
      ))}
      {versions[0]?.work === "bible" && <p>Verse numbers follow the English (KJV) system so versions line up; a version’s own number is shown where it differs.</p>}
      {versions[0] && ["tipitaka", "abhidhamma"].includes(versions[0].work) && <p>Numbers in the margin count the paragraphs of each discourse; SuttaCentral’s own segment numbering is the same in every language, so the versions line up exactly.</p>}
        </div>
      </details>
    </footer>
  );
}

function NotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="font-serif text-2xl font-semibold">Passage not found</h1>
      <p className="text-muted">That book or chapter isn’t in the library (yet).</p>
      <Link href="/" className="rounded-lg bg-accent px-4 py-3 font-medium text-accent-ink">
        Go to Genesis 1
      </Link>
    </div>
  );
}

export function ReaderFallback() {
  return (
    <div className="absolute inset-0 mx-auto max-w-3xl px-4 pt-8 md:px-8">
      <Skeleton />
    </div>
  );
}

/**
 * Two-finger pinch on the reading area changes the text size (instead of zooming the whole page).
 * The new size is saved like the A−/A+ buttons.
 */
function usePinchToZoomText(ref: RefObject<HTMLDivElement | null>, fontSize: number, onPinch?: (size: number) => void) {
  const size = useRef(fontSize);
  const cb = useRef(onPinch);
  useEffect(() => {
    cb.current = onPinch;
  });
  useEffect(() => {
    size.current = fontSize;
  }, [fontSize]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { dist: number; size: number } | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) start = { dist: dist(e.touches), size: size.current };
    };
    const onMove = (e: TouchEvent) => {
      if (!start || e.touches.length !== 2) return;
      e.preventDefault(); // keep the browser from zooming the page
      if (gestureLock.swipe) return; // a two-finger chapter swipe, not a pinch
      const ratio = dist(e.touches) / start.dist;
      if (Math.abs(ratio - 1) < 0.08) return; // small wobble while swiping with two fingers
      const next = Math.round(Math.min(FONT_MAX, Math.max(FONT_MIN, start.size * ratio)));
      if (next !== size.current) updateSettings({ fontSize: next });
      cb.current?.(next); // shows the size readout (also when already at the smallest/largest)
    };
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) start = null;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [ref]);
}
