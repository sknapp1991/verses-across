"use client";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import Link from "next/link";
import { chapterTitle } from "@/lib/catalog";
import { useEffect, useRef, useState } from "react";
import { totalUnread, useGroupsUnread } from "@/lib/group-unread";
import { ArticlesIcon, CalendarIcon, FlaskIcon, LanguagesIcon, LibraryIcon, HomeIcon, MenuIcon, SearchIcon, ShareIcon, SlidersIcon, UsersIcon } from "./icons";
import { ReadTogether } from "./read-together";
import { isShowing, openSettings, togglePanel, useUi, type PanelId } from "@/lib/ui-store";
import { useMediaQuery, useSettings, WIDE_QUERY } from "@/lib/settings";
import { openSearch } from "./search-panel";
import { ChapterSwipeControl, ColoursControl, ModeControl, PrivacyControl, SavedSetups, ThemeToggle, VersionChooser, ZoomControl } from "./controls";
import { ADV, useMode } from "@/lib/mode";
import { useReaderState } from "./use-reader-state";
import { AiButton } from "./ai-window";
import { OfflineDownloadsButton } from "./downloads-dialog";
import { InstallAppButton } from "./install-app";
import { TourButton } from "./tour";
import { ListenTopButton } from "./audio-player";
import { RedLetterToggle } from "./red-letter";
import { ProgressButton } from "./progress-button";
import { MoreSheet } from "./more-sheet";
import { setPageWork } from "@/lib/side";
import { noteVisit } from "@/lib/reading-position";

export function TopBar({ onOpenLibrary, menuOnDesk = false }: { onOpenLibrary: () => void; menuOnDesk?: boolean }) {
  const { ref, entry: chapterEntry, versions, home } = useReaderState();
  const entry = home ? undefined : chapterEntry; // the home page: the site name, not a chapter
  // the side (Scriptures / Library) follows the work on screen
  useEffect(() => setPageWork(ref.work), [ref.work]);
  // remembered as the last chapter opened (the Library list's "Last read")
  useEffect(() => {
    if (!home) noteVisit(`${ref.work}/${ref.book}/${ref.chapter}`);
  }, [ref.work, ref.book, ref.chapter, home]);
  // (the Study groups button, and its unread check, only where the bar shows it: a computer)
  const wideBar = useMediaQuery(WIDE_QUERY, false);

  return (
    // Phone (Simple mode refinement, phase 2): Menu, Home, where you are, Search and Listen, each with a short label
    // under its icon; My Study, Plans, Settings and More are labelled rows at the top of the menu (sidebar.tsx MenuRows).
    // Desktop: every tool has its own button (and the left list has the same rows).
    // Simple mode (src/lib/mode.ts): the buttons marked ADV hide (by CSS, from the first paint), and the rest get a
    // little more room (globals.css, header[data-top-bar]).
    <header data-top-bar className="flex min-h-14 shrink-0 items-center gap-0 border-b border-line bg-panel px-2 pt-[env(safe-area-inset-top)] desk:gap-2 md:px-4">
      <button
        type="button"
        onClick={onOpenLibrary}
        aria-label="Menu"
        title="Menu: Home, My Study, Plans, Settings and the library"
        className={`flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-lg text-muted hover:bg-raised hover:text-ink desk:h-11 desk:w-11 ${menuOnDesk ? "" : "desk:hidden"}`}
      >
        <MenuIcon />
        <BarLabel>Menu</BarLabel>
      </button>
      {/* Phone: the home page, one tap away (the logo is desktop only). Ticket 72cd7cf4. */}
      <Link
        href="/read"
        aria-label="Home"
        aria-current={home ? "page" : undefined}
        className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-raised hover:text-ink desk:hidden ${home ? "text-accent" : "text-muted"}`}
      >
        <HomeIcon />
        <BarLabel>Home</BarLabel>
      </Link>

      <Link href="/read" className="hidden items-center gap-2 pr-2 desk:flex" aria-label={`${SITE_NAME} home`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG logo */}
        <img src="/icon.svg" alt="" width={28} height={28} className="rounded-md" />
        <span className="hidden font-serif text-lg font-semibold tracking-tight xl:inline">
          {/* each site's two colours (site.ts WORDMARK; whole class names so Tailwind finds them) */}
          <span className={SITE_SIDE === "library" ? "text-[#b45309]" : "text-[#b8935f]"}>{SITE_NAME.split(" ")[0]}</span>{" "}
          <span className={SITE_SIDE === "library" ? "text-[#4d8c6f]" : "text-[#5f8fc4]"}>Across</span>
          <sup className="ml-0.5 align-super font-sans text-[9px] font-normal text-faint">™</sup>
        </span>
      </Link>

      {/* Phone: current location as the title; tap opens the library */}
      <button
        type="button"
        onClick={onOpenLibrary}
        aria-label="Open library"
        className="min-w-0 flex-1 truncate px-1 text-left font-serif text-[17px] font-semibold desk:hidden"
      >
        <TitleKeepsNumber text={entry ? chapterTitle(entry, ref.chapter) : SITE_NAME} />
      </button>

      {/* (the Scriptures | Library switch is at the top of the Library list: on a computer the left panel, on a phone the menu) */}
      <div className="hidden flex-1 desk:block" />

      {/* Buttons in groups of related ones (a thin line between groups on a wide screen). */}
      <Group label="Search and study panels">
        <PanelButton id="search" label="Search the text" title="Search (/)" icon={<SearchIcon />} onOpen={() => openSearch()} short="Search" />
        {/* (on a phone, My Study is a row in the menu) */}
        <PanelButton id="study" label="My Study" title="My Study: favorites, notes, highlights" icon={<LibraryIcon />} className="hidden desk:flex" />
        {/* Articles (my brother, hub 0ce4b4a3, Nov 23): a page of its own, so a link; on a phone it is in the More sheet.
            Verses Across only: on Library Across /articles leaves the site. */}
        {SITE_SIDE === "scriptures" && (
          <Link
            href="/articles"
            title="Articles: essays across the traditions, in up to three depths"
            className="hidden h-11 items-center gap-2 rounded-lg border border-line bg-raised px-3 text-sm text-muted hover:text-ink desk:flex"
          >
            <ArticlesIcon width={18} height={18} />
            <span className="sr-only xl:not-sr-only">Articles</span>
          </Link>
        )}
        {/* The Study lab (my brother, Nov 28): a visible tab, but its pages stay out of search (noindex, not in the
            sitemap). Verses Across only (on Library Across the lab's pages don't exist). From 1024px up: at 768-1023
            the bar is full, so there it's in the left menu's links (sidebar.tsx); on a phone, in the More sheet. */}
        {SITE_SIDE === "scriptures" && (
          <Link
            href="/study-lab"
            title="Study lab: deeper ways into the texts, being tried out"
            className={`${ADV} hidden h-11 items-center gap-2 rounded-lg border border-line bg-raised px-3 text-sm text-muted hover:text-ink lg:flex`}
          >
            <FlaskIcon width={18} height={18} />
            <span className="sr-only xl:not-sr-only">Study lab</span>
          </Link>
        )}
      </Group>
      <Divider />
      <Group label="Progress, plans, goals and reading together">
        <span className={`${ADV} contents`}>
          <ProgressButton />
        </span>
        <PanelButton id="plans" label="Plans and goals" title="Plans & Goals: reading plans and daily goals" icon={<CalendarIcon />} className="hidden desk:flex" />
        {/* Study groups straight to their panel, and Read together (share this spot) on its own button beside it
            (my brother's ticket 62f7e444, Nov 23; they had been one menu since hub 1e79e2c3) */}
        {wideBar && (
          <span className={`${ADV} contents`}>
            <GroupsButton />
          </span>
        )}
        <span className={`${ADV} hidden desk:flex`}>
          <TopPopover label="Read together: share this page" title="Read together: send a link to this exact spot" icon={<ShareIcon />}>
            <ReadTogether />
          </TopPopover>
        </span>
      </Group>
      <Divider />
      <Group label="Listen and ask">
        <ListenTopButton />
        {/* The helper's Ask button (Skylar, Dec 2): in both modes, on phones too (globals.css narrows the phone bar's
            buttons to 40px at 360px and less and 36px at 330px and less, so Menu, Home, Search, Listen and Ask fit beside the chapter name) */}
        <AiButton />
      </Group>

      {/* Desktop controls (the text settings and the tap-a-verse modes are above the text). */}
      <Divider />
      <div className="hidden items-center gap-1 desk:flex">
        <Group label="Versions">
          <VersionsPopover count={versions.length} />
        </Group>
        <Divider />
        <Group label="More">
          <ThemeToggle />
          <TopPopover label="Display options" title={SITE_SIDE === "library" ? "Saved setups, swiping, offline and more" : "Saved setups, words of Jesus in red, swiping, offline and more"} icon={<SlidersIcon />}>
            {(close) => (
            <>
            <ModeControl />
            <ColoursControl />
            {/* the whole app's zoom (hub c3ae6ef4) */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Zoom</span>
              <ZoomControl />
            </div>
            <SavedSetups />
            <RedLetterToggle />
            <ChapterSwipeControl />
            <PrivacyControl heading />
            <OfflineDownloadsButton />
            <InstallAppButton />
            <TourButton />
            {/* (closes this pop-up first, so Settings isn't opened behind it) */}
            <button
              type="button"
              onClick={() => {
                close();
                openSettings();
              }}
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent-soft px-3 text-sm font-medium text-ink hover:opacity-90"
            >
              All settings
            </button>
            </>
            )}
          </TopPopover>
        </Group>
      </div>

      {/* The More sheet (the other tools, and a way to Settings): opened from the menu's More row, a swipe up from the
          bottom edge, and (its short Aa and versions sheets) from the reader */}
      <MoreSheet />
    </header>
  );
}

function SetupsHint() {
  return useMode().simple ? null : <p className="px-2 text-xs text-faint">Saved setups (your favourite sets of versions) are in Display options.</p>;
}

/**
 * The phone's chapter title, "1 Thessalonians 4": on a narrow screen the book's name is cut short ("1 Thessalo… 4"),
 * never the chapter number.
 */
function TitleKeepsNumber({ text }: { text: string }) {
  const m = /^(.*\S)\s+(\d+[^\s]*)$/.exec(text);
  if (!m) return <span className="block truncate">{text}</span>;
  return (
    <span className="flex min-w-0 items-baseline">
      <span className="min-w-0 truncate">{m[1]}</span>
      <span className="shrink-0">&nbsp;{m[2]}</span>
    </span>
  );
}

/** Phone: the short name under a top-bar icon (screen readers hear the button's own label, which starts with it). */
function BarLabel({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden className="text-[10px] font-medium leading-none desk:hidden">
      {children}
    </span>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0 desk:gap-1">
      {children}
    </div>
  );
}
const Divider = () => <span aria-hidden className="hidden h-7 w-px shrink-0 bg-line desk:block" />;

/** Study groups, with a dot when a group's chat has something new (hub a92da77c). */
function GroupsButton() {
  const n = totalUnread(useGroupsUnread());
  return (
    <span className="relative flex">
      <PanelButton id="groups" label={n ? `Study groups: ${n} new in the chat` : "Study groups"} title="Study groups: shared progress and a group chat" icon={<UsersIcon />} />
      {n > 0 && <span aria-hidden className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-panel bg-accent" />}
    </span>
  );
}

/** A top-bar button for a panel of the side dock (pressed while it shows). */
function PanelButton({ id, label, title, icon, onOpen, className = "flex", short }: { id: PanelId; label: string; title: string; icon: React.ReactNode; onOpen?: () => void; className?: string; short?: string }) {
  const u = useUi();
  const { xrefMode } = useSettings();
  const showing = isShowing(u, xrefMode, id);
  return (
    <button
      type="button"
      onClick={() => (!showing && onOpen ? onOpen() : togglePanel(id))}
      aria-label={label}
      aria-pressed={showing}
      title={title}
      className={`${className} ${short ? "h-12 w-12 flex-col gap-0.5 desk:h-11 desk:w-11" : "h-11 w-11"} items-center justify-center rounded-lg hover:bg-raised hover:text-ink desk:border desk:border-line ${
        showing ? "bg-accent-soft text-accent" : "text-muted desk:bg-raised"
      }`}
    >
      {icon}
      {short && <BarLabel>{short}</BarLabel>}
    </button>
  );
}

function VersionsPopover({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2 rounded-lg border border-line bg-raised px-3 text-sm hover:border-faint"
      >
        <LanguagesIcon width={18} height={18} className="text-accent" />
        <span className="hidden xl:inline">Versions</span>
        <span className="adv-only rounded-full bg-accent-soft px-1.5 text-xs font-semibold tabular-nums text-accent">{count}</span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Versions and languages"
          className="absolute right-0 top-full z-30 mt-2 flex max-h-[calc(var(--app-h,100dvh)-5rem)] w-96 flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-xl"
        >
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-3 py-4">
            <VersionChooser />
            <SetupsHint />
          </div>
          <span aria-hidden className="fade-edge fade-top" />
          <span aria-hidden className="fade-edge fade-bottom" />
        </div>
      )}
    </div>
  );
}

/**
 * A top-bar button with a pop-up under it: the button opens and closes it (like My Study), so does
 * Escape or a click outside. The pop-up never runs off the screen: it scrolls inside.
 */
function TopPopover({ label, title, icon, children }: { label: string; title: string; icon: React.ReactNode; children: React.ReactNode | ((close: () => void) => React.ReactNode) }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={label}
        title={title}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 w-11 items-center justify-center rounded-lg border border-line ${open ? "bg-accent-soft text-accent" : "bg-raised text-muted hover:text-ink"}`}
      >
        {icon}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className="absolute right-0 top-full z-30 mt-2 flex max-h-[calc(var(--app-h,100dvh)-5rem)] w-80 flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-xl"
        >
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">
            {typeof children === "function" ? children(() => setOpen(false)) : children}
          </div>
          <span aria-hidden className="fade-edge fade-top" />
          <span aria-hidden className="fade-edge fade-bottom" />
        </div>
      )}
    </div>
  );
}

