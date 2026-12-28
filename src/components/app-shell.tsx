"use client";
import dynamic from "next/dynamic";
import { ProgressGlyph } from "./trophy-icon";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { BackupNudge } from "./backup-nudge";
import { StreakWatcher } from "./streak-watcher";
import { getSettings, themeIsDark, updateSettings, useMediaQuery, usePaletteSync, useSettings, WIDE_QUERY } from "@/lib/settings";
import { READING_VARS, readingVars } from "@/lib/text-spacing";
import { Modal } from "./modal";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import { ModeBanner } from "./highlight-mode";
import { TabBar, useTabsSync } from "./tabs";
import { BottomTabs } from "./bottom-tabs";
import { dragSlideMs, shouldDismissDrag, useEdgeSwipes } from "./use-gestures";
import { openSearch } from "./search-store";
import { ProgressPanel, ProgressWatcher } from "./progress-panel";
import { FindsSlot } from "./founder-gate";
import { SyncDialog } from "./sync-dialog";
import { DownloadsDialog } from "./downloads-dialog";
import { Tour } from "./tour";
import { FrontDoorHint } from "./front-door";
import { GroupInvite, GroupsPanel } from "./groups-section";
import { InstallCard } from "./install-app";
import { ColoursNews } from "./colours-news";
import { closePanel, LIBRARY_EVENT, openPanel, openSheet, selectXref, setSplit, useUi, type PanelId } from "@/lib/ui-store";
import { closeXref, XrefDockPanel } from "./xref-panel";
import { InterlinearPanel } from "./interlinear-panel";
import { DockPanelContext } from "./panel-header";
import { CalendarIcon, ChatIcon, CloseIcon, GearIcon, LibraryIcon, SearchIcon, UsersIcon } from "./icons";
import { DayFilledBuzz } from "./day-buzz";
import { useModeSync, useSimpleHides } from "@/lib/mode";
import { pageColor, setThemeColor } from "@/lib/theme-color";
import { applyCustomLook, colourEditorOpen } from "@/lib/custom-look";
import { useAiDockLayout, useViewportWidth } from "@/lib/ai-dock";
import { listFolds } from "@/lib/dock-layout";
import { useStudyDrawerShowing } from "@/lib/study-drawer";
import { isStudyPath } from "@/lib/section-last";
import { studyTarget } from "@/lib/browser-tabs";
import { PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { useLinkTargets } from "./link-targets";

/** From the reader, the articles and Study lab open in their own browser tab, one reused (link-targets.ts, hub 531db170). */
const LAB_PATHS = PUBLIC_LAB_PAGES.map((p) => p.href);
const toStudy = (pathname: string) => (isStudyPath(pathname, LAB_PATHS) ? studyTarget() : null);

/*
 * Loaded when first shown, not with the page (docs/seo-plan.md 1.8, speed; Dec 3): the Search, My Study, Plans &
 * Goals and Settings panels (each opens only when its button is pressed) and the helper's window (closed until "Ask").
 * Their code is fetched separately, so the first paint of the home page and every chapter parses less script. Each
 * module is imported only here (search-store.ts holds openSearch; ai-button.tsx the top bar's "Ask" button), else it
 * would stay in the page's own bundle. Same panels, same behaviour. Once the page is idle after its first paint, all
 * five files are fetched anyway (usePreloadPanels), so a panel opens at once, and works offline later (the service
 * worker keeps /_next/static files); opened before that, the panel shows a quiet "Loading…" for a moment.
 */
const loadSearch = () => import("./search-panel");
const loadStudy = () => import("./study-panel");
const loadPlans = () => import("./plans-panel");
const loadSettings = () => import("./settings-panel");
const loadAi = () => import("./ai-window");
const PANEL_LOADERS = [loadSearch, loadStudy, loadPlans, loadSettings, loadAi];

function PanelLoading() {
  return (
    <p role="status" className="p-4 text-sm text-faint">
      Loading…
    </p>
  );
}
const SearchPanel = dynamic(() => loadSearch().then((m) => m.SearchPanel), { loading: PanelLoading });
const StudyPanel = dynamic(() => loadStudy().then((m) => m.StudyPanel), { loading: PanelLoading });
const PlansPanel = dynamic(() => loadPlans().then((m) => m.PlansPanel), { loading: PanelLoading });
const SettingsPanel = dynamic(() => loadSettings().then((m) => m.SettingsPanel), { loading: PanelLoading });
// (mounted on every page, as before, once its file is in: it keeps the helper's navigation hooked up while closed)
const AiWindow = dynamic(() => loadAi().then((m) => m.AiWindow), { ssr: false });
// The Commentary panel (ROADMAP ST3): fetched only when a verse's "Commentary" first opens it (not preloaded either).
const CommentaryPanel = dynamic(() => import("./commentary-panel").then((m) => m.CommentaryPanel), { ssr: false, loading: PanelLoading });

/** After the first paint, when the browser is idle (Safari 15 has no requestIdleCallback: 2 s later), fetch the panels' files. */
function usePreloadPanels() {
  useEffect(() => {
    const run = () => PANEL_LOADERS.forEach((load) => void load().catch(() => {})); // (offline: tried again when opened)
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 5000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = setTimeout(run, 2000);
    return () => clearTimeout(t);
  }, []);
}

/**
 * Keeps the <html> dark class in sync with the saved theme (and the OS when "system"), the browser bar's colour with the
 * look and its dark state (theme-color.ts), and the app's Zoom (--zoom).
 */
function useThemeSync() {
  const { theme, appZoom, uiPalette, customTokens, readerFont, letterSpacing, wordSpacing } = useSettings();
  usePaletteSync(); // the colour palette, html[data-palette] (settings.ts)
  useEffect(() => {
    const root = document.documentElement;
    if (appZoom === 100) root.style.removeProperty("--zoom");
    else root.style.setProperty("--zoom", String(appZoom / 100));
  }, [appZoom]);
  // The reading typeface and spacing on <html> (text-spacing.ts readingVars; the pre-paint script set them first). Read
  // from the store itself, not this render: the hydrating render has the server's defaults, which would undo the first
  // paint's values for a moment.
  useEffect(() => {
    const root = document.documentElement;
    const vars = readingVars(getSettings());
    for (const k of READING_VARS) {
      const v = vars[k];
      if (v) root.style.setProperty(k, v);
      else root.style.removeProperty(k);
    }
  }, [readerFont, letterSpacing, wordSpacing]);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      if (colourEditorOpen()) return; // (the Custom colours editor owns the look while it is open)
      const dark = themeIsDark(theme, mq.matches, uiPalette);
      document.documentElement.classList.toggle("dark", dark);
      applyCustomLook(uiPalette === "custom" && customTokens ? customTokens[dark ? "dark" : "light"] : null); // (its own page sets the dark class)
      setThemeColor(pageColor(uiPalette, dark, customTokens));
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme, uiPalette, customTokens]);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  useThemeSync();
  useModeSync();
  useTabsSync();
  usePreloadPanels();
  useLinkTargets(toStudy, SITE_SIDE === "scriptures"); // (this tab keeps the site's name: DomainMove)
  const { panel, toast, tabs } = useUi();
  // The phone's bottom tab bar (bottom-tabs.tsx) is fixed over the bottom of <main>. A chapter's own scroller pads its
  // end (reader.tsx); Home and the tradition pages have none, so <main> leaves the bar's room (0 when the bar is off).
  const pathname = usePathname();
  const onChapter = /^\/read\/[^/]+\/[^/]+\/\d+/.test(pathname);
  const wide = useMediaQuery(WIDE_QUERY, true);
  const { xrefMode } = useSettings();
  // Phone, reading a chapter: Original words and Commentary dock as a two-position sheet over the text (phone-sheets.tsx,
  // mounted by the reader) instead of this modal sheet, so the book stays in view.
  const dockedPanel = !wide && onChapter && (panel === "interlinear" || panel === "commentary");
  // Room for the Library list, the reading and a side panel together (an upright iPad hasn't): with a panel open
  // on a narrower screen the list folds away and the ☰ button opens it as a drawer instead.
  // The helper docked at the right (hub c86e65d7) takes room like a side panel. With it and another side panel both
  // open, the list folds away unless the screen is very wide, so the reading keeps a usable width (dock-layout.ts,
  // the same rule the helper's width is worked out from; ai-dock.ts says when it docks).
  const vw = useViewportWidth();
  const { dockedShowing: aiDocked } = useAiDockLayout();
  const studyDrawer = useStudyDrawerShowing(); // (the reader's Study Lab drawer takes a side panel's room)
  const listFolded = wide && listFolds({ vw, sidePanel: tabs.length > 0 || xrefMode || studyDrawer, aiDocked });
  // "/" opens search (desktop keyboard shortcut).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      openSearch();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // "Or pick another" (Home's Today card): the Library list, in view or in the drawer.
  useEffect(() => {
    const on = () => {
      const input = wide && !listFolded ? document.querySelector<HTMLInputElement>('aside input[type="search"]') : null;
      if (input) input.focus();
      else setDrawerOpen(true);
    };
    window.addEventListener(LIBRARY_EVENT, on);
    return () => window.removeEventListener(LIBRARY_EVENT, on);
  }, [wide, listFolded]);
  // Phone: swipe in from the left edge for the menu, up from the bottom edge for the More sheet (tools, and a way to Settings).
  useEdgeSwipes(
    () => setDrawerOpen(true),
    () => openSheet(),
  );

  return (
    <div className="flex h-app flex-col">
      {/* Keyboard: the first Tab on a chapter offers a jump past the menus to the first verse (else ~140 Tabs on a desktop) */}
      {onChapter && <SkipToText />}
      <BackupNudge />
      <TopBar onOpenLibrary={() => setDrawerOpen(true)} menuOnDesk={listFolded} />
      {/* (the slot keeps the bar's room until it shows: globals.css, .tabbar-slot; Simple mode hides it: one book at a time) */}
      <div className="tabbar-slot shrink-0">
        <TabBar />
      </div>
      <ModeBanner />
      <div className="flex min-h-0 flex-1">
        <aside className={`hidden w-72 shrink-0 border-r border-line bg-panel lg:w-80 ${listFolded ? "" : "desk:block"}`}>
          <Sidebar />
        </aside>
        <main className="relative min-w-0 flex-1" style={onChapter ? undefined : { marginBottom: "var(--tabbar-room, 0px)" }}>
          {children}
        </main>
        {wide && <Dock />}
        {/* The helper's window: floating (fixed, so it takes no room here) or, docked, the right-most panel of this
            row, full height beside the reading and any side panel (ai-window.tsx). Always rendered here, so docking
            and floating never remount it. */}
        <AiWindow dockable />
      </div>

      <Modal open={!wide && !!panel && !dockedPanel} onClose={() => closePanel()} variant="sheet" label={panel ? PANEL_LABEL[panel] : "Panel"} noSwipe>
        {panel && (
          <ResizableSheet>
            <PanelBody panel={panel} onNavigate={() => closePanel()} />
          </ResizableSheet>
        )}
      </Modal>

      <ProgressWatcher />
      {/* (Dec 22) streak repair notes and the two one-time prompts to link devices */}
      <StreakWatcher />
      <FindsSlot />
      <SyncDialog />
      <DownloadsDialog />
      <Tour />
      <GroupInvite />
      <InstallCard />
      <ColoursNews />
      {SITE_SIDE === "scriptures" && <FrontDoorHint pathname={pathname} />}
      <DayFilledBuzz />

      {toast && <Toast key={toast.id} text={toast.text} />}

      <BottomTabs onMore={() => setDrawerOpen(true)} moreOpen={drawerOpen} />

      {/* Phone: the menu (labelled rows, then the Library list); swipe it left, ✕, Esc or tap outside to close.
          Safe areas: the installed app runs under the status bar and beside the notch held sideways. */}
      <Modal open={drawerOpen} onClose={() => setDrawerOpen(false)} variant="drawer" label={`${SITE_NAME} menu`}>
        <div className="flex h-full flex-col pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pt-[env(safe-area-inset-top)]">
          <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
            <p className="font-serif text-lg font-semibold text-ink">{SITE_NAME}</p>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised"
            >
              <CloseIcon />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      </Modal>
    </div>
  );
}

/** Toast in the browser's top layer (popover), so it shows above open dialogs too. */
function Toast({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current as (HTMLDivElement & { showPopover?: () => void }) | null;
    try {
      el?.showPopover?.();
    } catch {
      /* older browser: shown in normal flow */
    }
  }, []);
  return (
    <div
      ref={ref}
      popover="manual"
      role="status"
      aria-live="polite"
      className="toast pointer-events-none fixed inset-x-0 top-[calc(4rem+env(safe-area-inset-top))] m-0 mx-auto w-fit max-w-[90vw] rounded-full border-0 bg-ink px-4 py-2 text-center text-sm text-paper shadow-lg"
    >
      {text}
    </div>
  );
}

const PANEL_LABEL: Record<DockId, string> = {
  search: "Search",
  study: "My Study",
  progress: "Progress",
  plans: "Guided reading",
  groups: "Study groups",
  xref: "Cross references",
  interlinear: "Interlinear",
  commentary: "Commentary",
  settings: "Settings",
};
/** Shorter names for the dock's tabs, so every tab fits without scrolling. */
const TAB_LABEL: Record<DockId, string> = { search: "Search", study: "My Study", progress: "Progress", plans: "Guided reading", groups: "Groups", xref: "Cross refs", interlinear: "Interlinear", commentary: "Commentary", settings: "Settings" };
const PANEL_ICON: Record<DockId, React.ReactNode> = {
  search: <SearchIcon width={16} height={16} />,
  study: <LibraryIcon width={16} height={16} />,
  progress: <ProgressGlyph size={16} />,
  plans: <CalendarIcon width={16} height={16} />,
  groups: <UsersIcon width={16} height={16} />,
  settings: <GearIcon width={16} height={16} />,
  interlinear: <span className="w-4 text-center font-serif leading-none" aria-hidden>א</span>,
  commentary: <ChatIcon width={16} height={16} />,
  xref: (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 4h4v6H7zM13 14h4v6h-4z" />
      <path d="M11 7h3a3 3 0 013 3v4M13 17h-3a3 3 0 01-3-3v-4" />
    </svg>
  ),
};

type DockId = PanelId | "xref";

function PanelBody({ panel, onNavigate }: { panel: DockId; onNavigate?: () => void }) {
  const hides = useSimpleHides();
  if (hides(panel)) return null; // (closed by useModeSync)
  if (panel === "search") return <SearchPanel onNavigate={onNavigate} />;
  if (panel === "progress") return <ProgressPanel />;
  if (panel === "plans") return <PlansPanel onNavigate={onNavigate} />;
  if (panel === "groups") return <GroupsPanel />;
  if (panel === "xref") return <XrefDockPanel />;
  if (panel === "interlinear") return <InterlinearPanel />;
  if (panel === "commentary") return <CommentaryPanel />;
  if (panel === "settings") return <SettingsPanel />;
  return <StudyPanel onNavigate={onNavigate} />;
}

/**
 * Wide screens: the panel anchored at the right. Search, My Study, Cross references, Progress,
 * Plans & Goals and Study groups open in it as tabs (all always in view); "Side by side" shows them
 * all at once in a grid of two columns (three on a very wide screen), so each keeps a usable size.
 * Drag the left edge to resize (double-click: back to the default width).
 */
function Dock() {
  const { panel, tabs, split: splitSetting, xrefActive, shownN, shownAt } = useUi();
  const { xrefMode, panelWidth } = useSettings();
  const hides = useSimpleHides();
  const huge = useMediaQuery("(min-width: 1800px)", false);
  // Side by side: panels folded up to their title bar (the others share the room).
  // Each folded panel with the count it was folded at: a panel asked to show after that (its button, a
  // search, a verse's cross references) is open again.
  const [foldedAt, setFoldedAt] = useState<Partial<Record<DockId, number>>>({});
  const folded = (Object.keys(foldedAt) as DockId[]).filter((id) => (foldedAt[id] ?? -1) >= (shownAt[id] ?? 0));
  const open = tabs.filter((t) => !hides(t));
  const all: DockId[] = xrefMode ? [...open, "xref"] : open;
  // Side by side needs two panels; with one left it shows as a plain panel (the setting is kept).
  const split = splitSetting && all.length > 1;
  if (!all.length) return null;
  const active: DockId = xrefMode && (xrefActive || !panel) ? "xref" : (panel ?? all[0]);
  const shown = split ? all : [active];
  const cols = Math.min(shown.length, huge ? 3 : 2);
  // Panels go down the columns in turn: 1 3 5 | 2 4.
  const columns = Array.from({ length: cols }, (_, c) => shown.filter((_, i) => i % cols === c));
  const each = panelWidth ?? 384;
  const select = (id: DockId) => {
    if (split) setSplit(false);
    if (id === "xref") selectXref(true);
    else openPanel(id);
  };
  const close = (id: DockId) => {
    setFoldedAt((f) => without(f, id));
    if (id === "xref") closeXref();
    else closePanel(id);
  };
  return (
    <aside
      aria-label={split ? "Side panels" : PANEL_LABEL[active]}
      // Side by side never takes more than about half the screen, so the text keeps room to read.
      // (dock-layout.ts sideDockWidth repeats this in px: the docked helper's width allows for it; change both.)
      style={{ width: cols > 1 ? `min(${each * cols}px, max(50vw, calc(100vw - 44rem)))` : `min(${each}px, 60vw)` }}
      className="relative flex shrink-0 flex-col border-l border-line bg-panel"
    >
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          const startX = e.clientX;
          const n = cols;
          const onMove = (ev: PointerEvent) =>
            updateSettings({
              panelWidth: Math.round(
                Math.min((n > 1 ? Math.max(window.innerWidth * 0.5, window.innerWidth - 704) : window.innerWidth * 0.6) / n, Math.max(260, each - (ev.clientX - startX) / n)),
              ),
            });
          const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        }}
        onDoubleClick={() => updateSettings({ panelWidth: null })}
        title="Drag to resize (double-click to reset)"
        aria-hidden
        className="absolute inset-y-0 -left-1 z-10 w-2 cursor-ew-resize hover:bg-accent-mid"
      />
      {all.length > 1 && (
        <div className="flex shrink-0 items-stretch gap-1 border-b border-line bg-raised/60 p-1">
          {/* Every open panel has a named tab of the same width, so none is ever off screen. */}
          <div role="group" aria-label="Open panels" className="grid min-w-0 flex-1 auto-cols-fr grid-flow-col gap-1">
            {all.map((id) => {
              const on = !split && id === active;
              return (
                // Each tab is a container: when a tab gets too narrow (many panels, narrow dock) it shows just its
                // icon, and the small close X goes (each panel also has its own close button).
                <span key={id} className={`@container relative flex min-w-0 overflow-hidden rounded-lg ${on ? "bg-panel shadow-sm ring-1 ring-line" : "hover:bg-panel/60"}`}>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={split ? `Show only ${PANEL_LABEL[id]}` : `Show ${PANEL_LABEL[id]}`}
                    title={PANEL_LABEL[id]}
                    onClick={() => select(id)}
                    className={`flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 pb-1 pt-2 text-[11px] leading-tight ${
                      on ? "font-semibold text-ink" : "text-muted hover:text-ink"
                    }`}
                  >
                    <span className={on ? "text-accent" : ""}>{PANEL_ICON[id]}</span>
                    <span className="hidden max-w-full text-center @min-[4.5rem]:block">{TAB_LABEL[id]}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => close(id)}
                    aria-label={`Close ${PANEL_LABEL[id]}`}
                    title={`Close ${PANEL_LABEL[id]}`}
                    className="absolute right-0 top-0 hidden h-5 w-5 items-center justify-center rounded-md text-faint hover:bg-raised hover:text-ink @min-[4rem]:flex"
                  >
                    <CloseIcon width={11} height={11} />
                  </button>
                </span>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSplit(!splitSetting)}
            aria-pressed={split}
            aria-label={split ? "Show the panels as tabs" : "Show the open panels side by side"}
            title={split ? "Show the panels as tabs" : "Show the open panels side by side"}
            className="flex w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-line bg-panel px-1 text-center text-[11px] leading-tight text-muted hover:text-ink"
          >
            {split ? <TabsIcon /> : <SplitIcon />}
            {split ? "Tabs" : "Side by side"}
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 gap-px bg-line">
        {columns.map((col, c) => (
          <div key={c} className="flex min-h-0 min-w-0 flex-1 flex-col gap-px">
            {col.map((id) => {
              const isFolded = split && folded.includes(id);
              const toggle = () => setFoldedAt((f) => (isFolded ? without(f, id) : { ...f, [id]: shownN }));
              return (
                <DockPanelContext.Provider
                  key={id}
                  value={{ split, collapsed: isFolded, toggle }}
                >
                  <section
                    aria-label={PANEL_LABEL[id]}
                    // Folded: just the title bar. Open: shares the column; when that's short, the whole panel
                    // scrolls (its own lists still scroll inside it), so nothing is out of reach.
                    // Folded, everything under the title bar is hidden (not just clipped), so the keyboard skips it.
                    className={`min-w-0 bg-panel ${isFolded ? "h-9 shrink-0 overflow-hidden [&_header~*]:hidden" : "min-h-0 flex-1 overflow-y-auto"}`}
                  >
                    <div className={split && !isFolded ? "h-full min-h-[20rem]" : "h-full"}>
                      <PanelBody panel={id} />
                    </div>
                  </section>
                </DockPanelContext.Provider>
              );
            })}
            {/* Every panel in this column folded: the space below stays empty. */}
            {split && col.every((id) => folded.includes(id)) && <div className="flex-1 bg-panel" />}
          </div>
        ))}
      </div>
    </aside>
  );
}

function without<T extends object>(o: T, key: keyof T): T {
  const r = { ...o };
  delete r[key];
  return r;
}

const SplitIcon = () => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M9 4v16M15 4v16" />
  </svg>
);
const TabsIcon = () => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
    <rect x="3" y="8" width="18" height="12" rx="2" />
    <path d="M3 8V6a2 2 0 012-2h5l2 4" />
  </svg>
);

export function ShellFallback() {
  return (
    <div className="flex h-app flex-col">
      <div className="h-14 shrink-0 border-b border-line bg-panel" />
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-72 shrink-0 border-r border-line bg-panel desk:block lg:w-80" />
        <div className="flex-1" />
      </div>
    </div>
  );
}

/**
 * Phone: a panel's bottom sheet (Search, My Study, Cross references…). Drag its title bar (or the handle above it)
 * down: the sheet follows the finger, then on release it closes (dragged past a quarter of its height, or a quick
 * downward flick) or slides back to its open position. It never rests at an in-between height (owner, Dec 15: the old
 * free-height drag felt odd). Dragging up does nothing; the sheet is always the same height.
 */
function ResizableSheet({ children }: { children: ReactNode }) {
  const drag = useRef<{ y: number; t: number; v: number; dy: number; el: HTMLElement } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    // From the title bar or the very top edge (the handle), not from its buttons.
    const top = e.clientY - e.currentTarget.getBoundingClientRect().top;
    if (!(t.closest("header") || top < 18) || t.closest("button, a, input, select")) return;
    const el = e.currentTarget.closest("dialog") as HTMLElement | null;
    if (!el) return;
    drag.current = { y: e.clientY, t: e.timeStamp, v: 0, dy: 0, el };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dy = Math.max(0, e.clientY - d.y);
    const dt = e.timeStamp - d.t;
    if (dt > 0) d.v = (dy - d.dy) / dt; // recent speed, px/ms
    d.dy = dy;
    d.t = e.timeStamp;
    d.el.style.transition = "none";
    d.el.style.transform = `translateY(${dy}px)`;
  };
  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const ms = dragSlideMs();
    d.el.style.transition = ms ? `transform ${ms}ms ease-out` : "none";
    if (shouldDismissDrag(d.dy, d.el.offsetHeight, d.v)) {
      d.el.style.transform = "translateY(100%)";
      setTimeout(() => {
        d.el.style.transform = "";
        d.el.style.transition = "";
        closePanel();
      }, ms);
    } else {
      d.el.style.transform = "";
      if (ms) setTimeout(() => (d.el.style.transition = ""), ms);
    }
  };
  return (
    <div
      style={{ height: "80dvh" }}
      className="[&_header]:cursor-grab [&_header]:touch-none [&_header]:select-none"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {children}
    </div>
  );
}

/** First verse of the chapter on screen: its verse-number button (opens its menu), else the verse itself, else the text. */
function focusFirstVerse(): boolean {
  const sc = document.querySelector<HTMLElement>(".reader-scroll");
  if (!sc) return false;
  const verse = sc.querySelector<HTMLElement>("[data-v]");
  const target = verse?.querySelector<HTMLElement>("[data-verse-box]") ?? verse ?? sc;
  if (!target.matches("button, a[href], [tabindex]")) {
    // focusable for this jump only: gone again once focus moves on (the text area stays out of the Tab order)
    target.tabIndex = -1;
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  (verse ?? target).scrollIntoView({ block: "center" });
  target.focus({ preventScroll: true });
  return true;
}

/** "Skip to the text": hidden until it has keyboard focus, then a pill at the top left. */
function SkipToText() {
  return (
    <a
      href="#v1"
      onClick={(e) => {
        if (focusFirstVerse()) e.preventDefault();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:flex focus:min-h-11 focus:items-center focus:rounded-full focus:border focus:border-accent focus:bg-panel focus:px-4 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-lg"
    >
      Skip to the text
    </a>
  );
}
