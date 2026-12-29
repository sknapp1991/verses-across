"use client";
/**
 * A scripture reference inside an AI answer. Desktop: hover shows the verse in a small card; click
 * opens it in the reader (the AI window stays where it was). Phone / touch: one tap shows the card (tap
 * another reference to switch, tap outside to close); a second tap, or "Open" in the card, goes to the
 * passage and lowers the AI sheet so the reader can be seen (✦ at the top brings it back).
 */
import { onStudyPage, readerTarget, standalone } from "@/lib/browser-tabs";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { memo, Suspense, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { minimizeAi } from "@/lib/ai-chat";
import { chapterTitle, DEFAULT_LOCATION, defaultVersionIds, findBook, getVersion, readHref } from "@/lib/catalog";
import { passageRef } from "@/lib/passage-ref";
import { fetchBook } from "@/lib/chapter-store";
import { findRefs, type FoundRef } from "@/lib/refs";
import { parsePathDay, setActive, withQuery } from "@/lib/study-path-progress";
import { useViewMode, WIDE_QUERY } from "@/lib/settings";
import { toggleSaved, useSavedRefs } from "@/lib/article-study";
import { getItem, toggle, useStudy } from "@/lib/study";
import { toast } from "@/lib/ui-store";
import { ClockIcon, StarIcon } from "./icons";
import { useReaderState } from "./use-reader-state";
import { tNow } from "@/i18n/use-t";

/** Only one card at a time, across all references. */
let closeOpen: (() => void) | null = null;

/** A reference already split into parts (the lab pages' own "gen 16:7-13" data), as findRefs would find it. */
export type RefParts = { work?: string; book: string; chapter: number; verse?: number | string; endChapter?: number; endVerse?: number | string };
export function foundRef(p: RefParts, label: string): FoundRef {
  const verse = p.verse !== undefined ? String(p.verse) : undefined;
  const crosses = p.endChapter !== undefined && p.endChapter > p.chapter;
  return {
    start: 0,
    end: label.length,
    label,
    ref: { work: p.work ?? "bible", book: p.book, chapter: p.chapter },
    verse,
    // "gen 16:7-13": the verses; "gen 2-3": the chapters; "gen 16:7-17:3": from its first verse
    to: verse && !crosses && p.endVerse !== undefined ? String(p.endVerse) : undefined,
    ...(!verse && crosses ? { toChapter: p.endChapter } : {}),
  };
}

/** The study lab's plain reference look (accent, underline on hover), for pages that had plain links before. */
export const LAB_REF_CLASS = "whitespace-nowrap text-accent hover:underline";

/**
 * Prose with references in it ("Genesis 3:24 does not describe them", "Gen 4:26"): each reference findRefs finds
 * becomes a RefLink, the rest stays plain text. For the study lab's notes; not for text inside a button or a link.
 */
export function RefText({ text, versions, className = LAB_REF_CLASS }: { text?: string | null; versions?: string[]; className?: string }) {
  const refs = useMemo(() => (text ? findRefs(text) : []), [text]);
  if (!text || !refs.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  for (const r of refs) {
    out.push(text.slice(at, r.start));
    out.push(<RefLink key={r.start} r={r} versions={versions} className={className} />);
    at = r.end;
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

/** The chapter open in the reader, from the address (null off the reader: a study lab page, an article). */
function readerAt(pathname: string | null) {
  const m = /^\/read\/([^/]+)\/([^/]+)\/(\d+)\/?$/.exec(pathname ?? "");
  return m ? { work: m[1], book: m[2], chapter: Number(m[3]) } : null;
}
/** A reference's address: in `only` when given; the reader's own versions for the work being read; else the defaults. */
function refHref(r: FoundRef, only: string[] | undefined, readingWork: string, chapter = r.ref.chapter, withVerse = true, query?: string) {
  const versions = only?.length ? only : r.ref.work === readingWork ? undefined : defaultVersionIds(r.ref.work);
  // "#v30-35": the reader puts verse 30 at the top and marks the whole passage.
  return withQuery(readHref({ ...r.ref, chapter }, versions, withVerse ? (r.verse && r.to ? `${r.verse}-${r.to}` : r.verse) : undefined), query);
}
const isTouch = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
const isWide = () => typeof window === "undefined" || window.matchMedia(WIDE_QUERY).matches;
const FOCUSABLE = "a[href], button:not([disabled])";

type Pos = { anchor: number; top?: number; bottom?: number; max?: number; host: Element };
type LinkProps = {
  r: FoundRef;
  target?: string;
  versions?: string[];
  className?: string;
  /** What the link shows, when it isn't just the label (a study path's reading card). */
  children?: ReactNode;
  /** More for the address (a study path's reading: "path=creation&day=3", so the reader shows the path bar). */
  query?: string;
};

/**
 * `target`: open the passage in that named browser tab instead of this page. On an article or Study lab page the
 * passage opens in the reader's tab without one (browser-tabs.ts readerTarget, hub 531db170: one tab, reused, not
 * three); the installed app keeps everything in its one window. `versions`: show and open these versions
 * (Names of God: the Vulgate beside the KJV). `className`: the link's look, when a page has its own.
 * Keyboard: focus shows the card too, Tab moves into it, Escape closes it (only it, not a dialog under it).
 * The link itself keeps its hooks few (pages have hundreds) and reads no search params, so static pages still
 * prerender; the card (RefCard), mounted only while open, reads the reader's versions and layout.
 */
export const RefLink = memo(function RefLink({ r, target, versions: only, className, children, query }: LinkProps) {
  const router = useRouter();
  const here = readerAt(usePathname());
  const readingWork = here?.work ?? DEFAULT_LOCATION.work;
  const href = refHref(r, only, readingWork, r.ref.chapter, true, query);
  const sameChapter = !!here && r.ref.work === here.work && r.ref.book === here.book && r.ref.chapter === here.chapter;
  const [pos, setPos] = useState<Pos | null>(null);
  const id = useId();
  const link = useRef<HTMLAnchorElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closer = useRef<(() => void) | null>(null);

  const hide = () => {
    clearTimeout(timer.current);
    setPos(null);
    // only this link's own closer: another link may have opened its card since
    if (closer.current && closeOpen === closer.current) closeOpen = null;
    closer.current = null;
  };
  const show = () => {
    const el = link.current;
    if (!el) return;
    if (closeOpen !== closer.current) closeOpen?.();
    const b = el.getBoundingClientRect();
    const below = window.innerHeight - b.bottom - 14;
    const above = b.top - 14;
    const host = el.closest("dialog[open]") ?? document.body;
    if (r.toChapter) {
      // A range card is tall: the side with more room, capped to it so the buttons stay on screen.
      setPos(below >= above ? { anchor: b.left, top: b.bottom + 6, max: below, host } : { anchor: b.left, bottom: window.innerHeight - b.top + 6, max: above, host });
    } else {
      // Below the link when there's room, else above it.
      setPos(window.innerHeight - b.bottom > 220 ? { anchor: b.left, top: b.bottom + 6, host } : { anchor: b.left, bottom: window.innerHeight - b.top + 6, host });
    }
    closer.current = () => setPos(null);
    closeOpen = closer.current;
  };
  const later = (f: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(f, ms);
  };
  /**
   * Same chapter: only the #hash changes, which the router doesn't treat as a navigation — so set it
   * here and tell the reader to move (reader.tsx listens for "va-jump"). Returns true when handled.
   */
  const jump = (e: React.MouseEvent, url: string, same: boolean) => {
    if (!same) return false;
    e.preventDefault();
    window.history.pushState(window.history.state, "", url.includes("#") ? url.slice(url.indexOf("#")) : "#v1");
    window.dispatchEvent(new Event("va-jump"));
    return true;
  };
  /** The named tab the passage opens in (see `target`), if any: none in the installed app. */
  const tabTarget = (): string | undefined => {
    if (standalone()) return undefined;
    return target ?? (onStudyPage() ? (readerTarget() ?? undefined) : undefined);
  };
  /** Open `url` in the shared tab (see `target`), bringing it to the front. */
  const inTab = (e: React.MouseEvent, url: string, t: string) => {
    // Ctrl/Cmd/Shift/middle click: the browser's own new tab or window, as with any link
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    hide();
    // Already in the shared tab (an article opened there): don't replace this page, use a fresh tab.
    window.open(url, window.name === t ? "_blank" : t)?.focus();
  };
  /** Go to `url` (the passage, or one chapter of a range); on a phone the AI sheet covers the reader, so tuck it away. */
  /** Really leaving for the reader with a study path day (`query`): the reader's bar follows that day. */
  const follow = () => {
    const pd = query ? parsePathDay(query) : null;
    if (pd) setActive(pd);
  };
  const go = (e: React.MouseEvent, url: string, same: boolean) => {
    const t = tabTarget();
    if (t) return inTab(e, url, t);
    goHere(e, url, same);
  };
  /** Open in this tab, whatever `target` says: the card's main action (a phone's new tab has no in-app Back). */
  const goHere = (e: React.MouseEvent, url: string, same: boolean) => {
    hide();
    follow();
    if (!isWide()) minimizeAi();
    if (jump(e, url, same)) return;
    if (isTouch()) {
      e.preventDefault();
      router.push(url, { scroll: false });
    }
  };
  /** Escape closes only the card, not an art viewer or a dialog under it. */
  const onEscape = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape" || !pos) return false;
    e.preventDefault();
    e.stopPropagation();
    hide();
    link.current?.focus();
    return true;
  };

  // A tap outside the card (and outside this link) closes it; so does scrolling the page under it, or Escape.
  useEffect(() => {
    if (!pos) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (card.current?.contains(t) || link.current?.contains(t)) return;
      hide();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    // The card is placed on screen next to the link: if the page scrolls, it would be left behind.
    const onScroll = (e: Event) => {
      if (!card.current?.contains(e.target as Node)) hide();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [pos]);
  // Leaving the page with a card open: no timer left to fire, and no stale closer.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (closer.current && closeOpen === closer.current) closeOpen = null;
    },
    [],
  );

  return (
    <>
      <Link
        ref={link}
        href={href}
        scroll={false}
        aria-expanded={!!pos}
        aria-controls={pos ? id : undefined}
        onClick={(e) => {
          if (isTouch()) {
            if (pos) return go(e, href, sameChapter); // second tap: open it
            e.preventDefault();
            show();
          } else if (tabTarget()) {
            inTab(e, href, tabTarget()!);
          } else {
            hide();
            // (a plain click; Ctrl/Cmd/Shift/middle opens another tab, whose reader reads ?path=&day= itself)
            if (!(e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) follow();
            jump(e, href, sameChapter);
          }
        }}
        onMouseEnter={() => !isTouch() && later(show, 250)}
        onMouseLeave={() => later(hide, 200)}
        onFocus={() => !isTouch() && later(show, 250)}
        onBlur={(e) => {
          // focus moving into the card keeps it open
          if (!card.current?.contains(e.relatedTarget as Node | null)) later(hide, 200);
        }}
        onKeyDown={(e) => {
          if (onEscape(e)) return;
          // Tab: into the card (it is drawn at the end of the page, so the browser's order would skip it)
          if (e.key === "Tab" && !e.shiftKey && pos) {
            const first = card.current?.querySelector<HTMLElement>(FOCUSABLE);
            if (first) {
              e.preventDefault();
              clearTimeout(timer.current);
              first.focus();
            }
          }
        }}
        className={className ?? "font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"}
      >
        {children ?? r.label}
      </Link>
      {pos &&
        createPortal(
          <Suspense fallback={null}>
            <RefCard
              id={id}
              r={r}
              only={only}
              pos={pos}
              cardRef={card}
              target={tabTarget()}
              hrefFor={(c) => (c === r.ref.chapter ? href : refHref(r, only, readingWork, c, false, query))}
              isHere={(c) => !!here && r.ref.work === here.work && r.ref.book === here.book && c === here.chapter}
              go={go}
              goHere={goHere}
              onMouseEnter={() => clearTimeout(timer.current)}
              onMouseLeave={() => !isTouch() && later(hide, 200)}
              onKeyDown={(e) => {
                if (onEscape(e) || e.key !== "Tab") return;
                // Tab off either end of the card: back to the link (Tab again moves on through the page)
                const items = Array.from(card.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
                if ((e.shiftKey && document.activeElement === items[0]) || (!e.shiftKey && document.activeElement === items[items.length - 1])) {
                  e.preventDefault();
                  link.current?.focus();
                  if (!e.shiftKey) hide();
                }
              }}
              onBlur={(e) => {
                const to = e.relatedTarget as Node | null;
                if (to && !card.current?.contains(to) && !link.current?.contains(to)) later(hide, 200);
              }}
            />
          </Suspense>,
          pos.host,
        )}
    </>
  );
}, sameLink);

/** Pages build their references in render (a new object each time): compare what they say, not the object. */
function sameLink(a: LinkProps, b: LinkProps) {
  const key = (r: FoundRef) => `${r.label}|${r.ref.work}/${r.ref.book}/${r.ref.chapter}:${r.verse ?? ""}-${r.to ?? ""}~${r.toChapter ?? ""}`;
  return (
    key(a.r) === key(b.r) &&
    a.target === b.target &&
    a.className === b.className &&
    a.children === b.children &&
    a.query === b.query &&
    (a.versions ?? []).join(",") === (b.versions ?? []).join(",")
  );
}

/** The open card: the passage in the reader's versions and layout, Open, and Favorite / Study later. */
function RefCard({
  id,
  r,
  only,
  pos,
  cardRef,
  target,
  hrefFor,
  isHere,
  go,
  goHere,
  onMouseEnter,
  onMouseLeave,
  onKeyDown,
  onBlur,
}: {
  id: string;
  r: FoundRef;
  only?: string[];
  pos: Pos;
  cardRef: React.RefObject<HTMLDivElement | null>;
  target?: string;
  hrefFor: (chapter: number) => string;
  isHere: (chapter: number) => boolean;
  go: (e: React.MouseEvent, url: string, same: boolean) => void;
  goHere: (e: React.MouseEvent, url: string, same: boolean) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onBlur: (e: React.FocusEvent) => void;
}) {
  const view = useViewMode();
  const { ref: here, versions: current } = useReaderState();
  const versions = only?.length ? only : r.ref.work === here.work && current.length ? current : defaultVersionIds(r.ref.work);
  // The card follows the reader's layout: versions side by side in Column view, one under another otherwise.
  const columns = view === "column" && versions.length > 1;
  const W = Math.min(columns ? 560 : 320, window.innerWidth - 16);
  const left = Math.max(8, Math.min(pos.anchor, window.innerWidth - W - 8));
  // "Genesis 2–3": each chapter of the range (at most three in the card)
  const chapters = Array.from({ length: r.toChapter ? Math.min(r.toChapter - r.ref.chapter + 1, 3) : 1 }, (_, i) => r.ref.chapter + i);
  const chapterName = (c: number) => chapterTitle(findBook(r.ref.work, r.ref.book), c, r.ref.book);
  return (
    <div
      ref={cardRef}
      id={id}
      role="dialog"
      aria-label={r.label}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      style={{ left, top: pos.top, bottom: pos.bottom, ...(pos.max ? { maxHeight: pos.max, display: "flex", flexDirection: "column" } : {}) }}
      className={`fixed z-[80] ${columns ? "w-[min(560px,calc(100vw-16px))]" : "w-[min(320px,calc(100vw-16px))]"} rounded-xl border border-line bg-panel p-3 text-left text-sm font-normal not-italic text-ink shadow-2xl`}
    >
      {/* A range of chapters ("Genesis 2–3", ticket b6bd30ae): the start of each (up to three), one under another. */}
      <div className={chapters.length > 1 ? "min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain" : undefined}>
        {chapters.map((c) => (
          <Preview key={c} r={{ ...r, ref: { ...r.ref, chapter: c }, toChapter: undefined }} versions={versions.slice(0, columns ? 3 : 2)} columns={columns} banded />
        ))}
        {r.toChapter && r.toChapter > chapters[chapters.length - 1] && (
          <p className="text-xs text-muted">
            …and {r.toChapter - chapters[chapters.length - 1]} more {r.toChapter - chapters[chapters.length - 1] === 1 ? "chapter" : "chapters"}, to{" "}
            {chapterName(r.toChapter)}: open them in the reader.
          </p>
        )}
      </div>
      <div className="mt-2 flex shrink-0 flex-wrap items-center gap-1.5">
        {chapters.map((c, i) => (
          <Link
            key={c}
            href={hrefFor(c)}
            scroll={false}
            onClick={(e) => goHere(e, hrefFor(c), isHere(c))}
            className={
              i === 0
                ? "inline-flex min-h-9 items-center rounded-lg bg-accent px-3 text-xs font-medium text-accent-ink"
                : "inline-flex min-h-9 items-center rounded-lg border border-accent px-3 text-xs font-medium text-accent hover:bg-accent-soft"
            }
          >
            Open {chapters.length > 1 ? chapterName(c) : r.label}
            {i === 0 ? (target ? " here" : " in the reader") : ""} →
          </Link>
        ))}
        {/* the old way, second: the shared study tab (articles), where this page stays put */}
        {target && (
          <Link
            href={hrefFor(chapters[0])}
            scroll={false}
            onClick={(e) => go(e, hrefFor(chapters[0]), isHere(chapters[0]))}
            className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs text-muted underline underline-offset-2 hover:text-ink"
          >
            Open in a new tab
          </Link>
        )}
        {r.verse && <SaveButtons r={r} />}
      </div>
    </div>
  );
}

function Preview({ r, versions, columns = false, banded = false }: { r: FoundRef; versions: string[]; columns?: boolean; banded?: boolean }) {
  const [rows, setRows] = useState<{ key: string; list: { id: string; abbr: string; v: string; t: string; dir: "ltr" | "rtl" }[] } | null>(null);
  const key = `${r.ref.work}/${r.ref.book}/${r.ref.chapter}:${r.verse ?? ""}-${r.to ?? ""}/${versions.join(",")}`;
  useEffect(() => {
    let live = true;
    const from = r.verse ? parseInt(r.verse, 10) : 1;
    const to = r.to ? parseInt(r.to, 10) : r.verse ? from : 5; // a chapter: its first five verses
    Promise.all(
      versions.map((id) =>
        fetchBook(r.ref.work, id, r.ref.book)
          .then((b) =>
            (b.chapters[String(r.ref.chapter)]?.verses ?? [])
              .filter((x) => !x.cont && x.t && parseInt(x.v, 10) >= from && parseInt(x.v, 10) <= Math.min(to, from + 9))
              .map((x) => ({ id, abbr: getVersion(id)?.abbr ?? id, v: x.v, t: x.t, dir: getVersion(id)?.dir ?? "ltr" })),
          )
          .catch(() => []),
      ),
    ).then((all) => live && setRows({ key, list: all.flat() }));
    return () => {
      live = false;
    };
  }, [key, r.ref.work, r.ref.book, r.ref.chapter, r.verse, r.to, versions]);
  const title = passageRef(r.ref, r.verse, r.to); // "John 3:16–18"; a Library book: "Frankenstein, Chapter 1, paras. 2–4"
  const list = rows?.key === key ? rows.list : null;
  return (
    <div>
      {/* Several chapters in one card: each title on a coloured bar so the chapters stand apart (ticket b6bd30ae). */}
      <p className={banded ? "rounded-md bg-accent-soft px-2 py-1 text-xs font-semibold uppercase tracking-wide text-accent" : "text-xs font-semibold uppercase tracking-wide text-faint"}>
        {title}
      </p>
      <div className="mt-1 max-h-48 space-y-1.5 overflow-y-auto overscroll-contain font-serif leading-snug">
        {!list ? (
          <p className="animate-pulse text-muted">Loading…</p>
        ) : list.length === 0 ? (
          <p className="text-muted">Couldn’t load this passage.</p>
        ) : columns ? (
          // Column view: each version in its own column, like the reader, one row per verse so a verse starts on
          // the same line in every version (the row is as tall as its longest translation).
          <div className="grid gap-x-3 gap-y-1.5" style={{ gridTemplateColumns: `repeat(${versions.length}, minmax(0, 1fr))` }}>
            {versions.map((id) => (
              <p key={`h:${id}`} className="font-sans text-[10px] font-semibold uppercase tracking-wide text-faint">
                {getVersion(id)?.abbr ?? id}
              </p>
            ))}
            {[...new Set(list.map((x) => x.v))].flatMap((v) =>
              versions.map((id) => {
                const x = list.find((y) => y.id === id && y.v === v);
                return x ? (
                  <p key={`${id}:${v}`} dir={x.dir} className="min-w-0">
                    <span className="mr-1 font-sans text-[10px] font-semibold text-faint">{x.v}</span>
                    {x.t}
                  </p>
                ) : (
                  <span key={`${id}:${v}`} />
                );
              }),
            )}
          </div>
        ) : (
          // Stacked view: verse by verse, each version under the other.
          [...new Set(list.map((x) => x.v))].map((v) => (
            <div key={v} className="space-y-0.5">
              {list
                .filter((x) => x.v === v)
                .map((x) => (
                  <p key={x.id} dir={x.dir}>
                    <span className="mr-1 font-sans text-[10px] font-semibold text-faint">
                      {versions.length > 1 ? `${x.abbr} ` : ""}
                      {x.v}
                    </span>
                    {x.t}
                  </p>
                ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** The verses a reference points to (a range: each verse, at most 30), as Study marks. */
export function versesOf(r: FoundRef) {
  const from = parseInt(r.verse!, 10);
  const to = r.to ? Math.max(from, parseInt(r.to, 10)) : from;
  return Array.from({ length: Math.min(to - from + 1, 30) }, (_, i) => ({ ...r.ref, verse: String(from + i) }));
}

/**
 * An article's study guide saves a verse as `v:<label>` (article-study.ts); the card's "Study later" marks each verse.
 * Both mean "I want to study this", so each shows as on when either is, and turning it off clears both
 * (my brother, Dec 6, hub 473d503d: "have the boxes sync").
 */
export const GUIDE_VERSE_ID = (r: FoundRef) => `v:${r.label}`;

/** Favorite / Study later for the verse (or each verse of the range) the reference points to. */
function SaveButtons({ r }: { r: FoundRef }) {
  useStudy(); // re-render when the marks change
  const saved = useSavedRefs();
  const refs = versesOf(r);
  const inGuide = !!saved[GUIDE_VERSE_ID(r)];
  const marked = (kind: "favorite" | "later") => refs.every((x) => getItem(kind, x));
  const all = (kind: "favorite" | "later") => marked(kind) || (kind === "later" && inGuide);
  const flip = (kind: "favorite" | "later") => {
    const on = !all(kind);
    for (const x of refs) if (!!getItem(kind, x) !== on) toggle(kind, x);
    if (kind === "later" && !on && inGuide) toggleSaved({ ...saved[GUIDE_VERSE_ID(r)] }, false);
    const fav = kind === "favorite";
    toast(tNow(on ? (fav ? "toast.saved.fav" : "toast.saved.later") : fav ? "toast.removed.fav" : "toast.removed.later", { what: r.label }));
  };
  const btn = (on: boolean) =>
    `inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 text-xs ${on ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink"}`;
  return (
    <>
      <button type="button" onClick={() => flip("favorite")} aria-pressed={all("favorite")} className={btn(all("favorite"))}>
        <StarIcon width={14} height={14} fill={all("favorite") ? "currentColor" : "none"} /> Favorite
      </button>
      <button type="button" onClick={() => flip("later")} aria-pressed={all("later")} className={btn(all("later"))}>
        <ClockIcon width={14} height={14} /> Study later
      </button>
    </>
  );
}
