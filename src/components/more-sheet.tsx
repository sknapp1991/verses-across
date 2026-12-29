"use client";
/**
 * Phone: the More sheet (the menu's More row, or a swipe up from the bottom edge). Since phase 2 of the Simple mode
 * refinement (Dec 1) every setting is on the Settings screen (settings-panel.tsx), and this sheet holds:
 *   – the study tools that have no button of their own on a small screen, as tiles at the top
 *     (Progress, Plans & Goals, Study groups, Ask AI, Read together, Study lab; Cross references is under "Tap a verse");
 *     Simple mode (src/lib/mode.ts) keeps Plans & Goals, Share, Themes, Articles and the Study lab (and "My group" for a
 *     reader in one): simple-home.ts moreTiles decides which show; on Verses Across, Simple puts Articles, Study lab and
 *     Themes under their own "Explore" heading (exploreTiles; hub af30dc19);
 *   – Tap a verse (Highlight, Words, Cross references), and rows to Settings and to Versions & languages.
 * openSheet("text") / openSheet("versions") open the reader's two quick sheets instead (the Aa button: text, layout
 * and reading settings; the versions chip under the chapter name: versions & languages).
 */
import { openStudy } from "./link-targets";
import { ProgressGlyph } from "./trophy-icon";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { leaveSheetFor, takeReturnSheet } from "@/lib/return-to";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { ArticlesIcon, FlaskIcon } from "./icons";
import { useMode } from "@/lib/mode";
import { exploreTiles, moreTiles, type MoreTile } from "@/lib/simple-home";
import { useGroups } from "@/lib/groups";
import { useRouter } from "next/navigation";
import { closeSheet, openPanel, openSettings, openSheet, useUi, type PanelId } from "@/lib/ui-store";
import { useSettings } from "@/lib/settings";
import { openAi, useAiChat } from "@/lib/ai-chat";
import { Modal } from "./modal";
import { SpeedReadRow } from "./speed-read-row";
import {
  CalendarIcon,
  ChevronRight,
  CloseIcon,
  GearIcon,
  LanguagesIcon,
  StarIcon,
  PdfIcon,
  ShareIcon,
  SparkIcon,
  UsersIcon,
} from "./icons";
import {
  AlignControl,
  ChapterSwipeControl,
  FontSizeControl,
  ZoomRow,
  LanguageColors,
  SavedSetups,
  ThemeToggle,
  ColourSwatches,
  VersionChooser,
  ViewToggle,
  WidthControl,
  TypographyControls,
} from "./controls";
import { HighlightModeToggle } from "./highlight-mode";
import { WordModeToggle } from "./word-study";
import { XrefToggle } from "./xref-panel";
import { RedLetterToggle } from "./red-letter";
import { StrongsTextRow } from "./strongs-numbers";
import { LevelMarksControl } from "./reading-levels";
import { useLevel } from "./progress-panel";
import { usePdfBook, useShareBook, useShareHere } from "./read-together";
import { useT } from "@/i18n/use-t";

export function MoreSheet() {
  const { sheet } = useUi();
  const t = useT();
  // Leaving the reader (About, or any page outside it) closes the sheet, so it isn't open again on return.
  useEffect(() => () => closeSheet(), []);
  // Back from a page the More sheet sent you to (Themes, Articles…) reopens More (src/lib/return-to.ts).
  const pathname = usePathname();
  useEffect(() => {
    const again = takeReturnSheet();
    if (again !== null) openSheet(again);
  }, [pathname]);
  return (
    <Modal
      open={sheet != null}
      onClose={closeSheet}
      variant="sheet"
      label={t(sheet === "text" ? "more.textLabel" : sheet === "versions" ? "more.versionsLabel" : "more.label")}
    >
      {sheet != null && <Body section={sheet} />}
    </Modal>
  );
}

function Body({ section }: { section: string }) {
  const { xrefMode } = useSettings();
  const t = useT();
  // The Aa button shows only the text settings, the versions chip only versions & languages (each a short sheet of
  // its own); the menu's More row (or a swipe up) shows the tools and the way to Settings.
  const only = section === "text" || section === "versions" ? section : null;
  useEffect(() => {
    if (!section || only) return;
    const el = document.getElementById(`more-${section}`);
    el?.scrollIntoView({ block: "start" });
  }, [section, only]);
  return (
    <div className="flex max-h-[88dvh] flex-col">
      <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1 pt-2">
        <h2 className="font-serif text-lg font-semibold">
          {t(only === "text" ? "more.text" : only === "versions" ? "more.versions" : "more.more")}
        </h2>
        <button
          type="button"
          onClick={closeSheet}
          aria-label={t("common.close")}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
        {!only && <Tiles />}

        {/* Every setting is on the Settings screen now (settings-panel.tsx); this sheet points there. */}
        {!only && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => openSettings()}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-line bg-raised px-3 text-left hover:border-faint"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent" aria-hidden>
                <GearIcon width={18} height={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">{t("more.settings")}</span>
                <span className="block truncate text-xs text-muted">{t("more.settingsHint")}</span>
              </span>
              <ChevronRight width={18} height={18} className="shrink-0 text-faint" />
            </button>
            <button
              type="button"
              onClick={() => openSheet("versions")}
              className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line bg-raised px-3 text-left hover:border-faint"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent" aria-hidden>
                <LanguagesIcon width={18} height={18} />
              </span>
              <span className="min-w-0 flex-1 font-medium text-ink">{t("more.versions")}</span>
              <ChevronRight width={18} height={18} className="shrink-0 text-faint" />
            </button>
          </div>
        )}

        {only === "text" && (
          <Section id="text" title={t("more.text")} hideTitle>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{t("more.sizeTheme")}</span>
              <div className="flex items-center gap-2">
                <FontSizeControl />
                <ThemeToggle />
              </div>
            </div>
            {/* the six looks, 2 taps from reading (Dec 15 study); tap the chosen one again for light/dark */}
            <div className="space-y-1">
              <span id="aa-colours" className="block text-sm font-medium">{t("more.colours")}</span>
              <ColourSwatches labelledBy="aa-colours" hint moreLink />
            </div>
            <ViewToggle full heading />
            {/* the width right under the layout, as in the Aa panel (hub 814f3560) */}
            <WidthControl />
            <TypographyControls />
            <AlignControl />
            <LevelMarksControl />
            <LanguageColors />
            <ZoomRow />
          </Section>
        )}

        {!only && (
          <Section
            id="modes"
            title={t("more.tapVerse")}
            hint={t("more.tapVerseHint")}
          >
            <div className="grid grid-cols-3 gap-2">
              <HighlightModeToggle tile />
              <WordModeToggle tile />
              <XrefToggle tile onToggle={(on) => on && closeSheet()} />
            </div>
            {xrefMode && (
              <p className="text-xs text-muted">
                {t("more.xrefOn")}
              </p>
            )}
          </Section>
        )}

        {only === "text" && (
          <Section id="reading" title={t("more.reading")}>
            <RedLetterToggle />
            <StrongsTextRow />
            <ChapterSwipeControl />
            {/* the one way into the Speed reader from a chapter (Dec 23, hub 2b39107e) */}
            <SpeedReadRow />
          </Section>
        )}

        {only === "text" && (
          <button
            type="button"
            onClick={() => openSettings("reading")}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm hover:border-faint"
          >
            {t("more.moreInSettings")}
          </button>
        )}

        {only === "versions" && (
          <Section id="versions" title={t("more.versions")} hideTitle>
            <SavedSetups />
            <VersionChooser />
          </Section>
        )}
      </div>
    </div>
  );
}

/** A labelled card of settings. */
function Section({
  id,
  title,
  hint,
  hideTitle = false,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  /** The sheet's own heading already says it (Aa / versions chip sheets): kept for screen readers only. */
  hideTitle?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={`more-${id}`}
      aria-labelledby={`more-${id}-h`}
      className="scroll-mt-2 space-y-1.5"
    >
      <h3
        id={`more-${id}-h`}
        className={hideTitle ? "sr-only" : "px-1 text-[11px] font-semibold uppercase tracking-wider text-faint"}
      >
        {title}
      </h3>
      <div className="space-y-4 rounded-2xl border border-line bg-raised/40 p-3">
        {hint && <p className="text-xs text-muted">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

/* ---------- the tools ---------- */

function Tiles() {
  const router = useRouter();
  // Simple mode (src/lib/mode.ts): no Progress, Study groups or Ask AI tile (it stays in a verse's menu); Read together
  // shows as "Share". Which tiles show: simple-home.ts moreTiles (scripts/test-simple-mode.mts checks it).
  const { simple } = useMode();
  const t = useT();
  const inGroup = useGroups().length > 0;
  const ai = useAiChat();
  const { privateMode } = useSettings();
  const scriptures = SITE_SIDE === "scriptures";
  const shown = new Set(moreTiles({ simple, inGroup, ai: !!ai.ready && !privateMode, scriptures }));
  // (Simple on Verses Across: Articles, Study lab and Themes under "Explore", below the tools; hub af30dc19)
  const explore = exploreTiles({ simple, scriptures }).filter((id) => shown.has(id));
  const inGrid = (id: MoreTile) => shown.has(id) && !explore.includes(id);
  // Articles, the Study lab and Themes open in the study tab (link-targets.ts); Library Across has no study tab.
  const study = (href: string) => () => {
    leaveSheetFor("");
    closeSheet();
    if (scriptures) openStudy(href, () => router.push(href));
    else router.push(href);
  };
  const place: Record<"themes" | "articles" | "lab", React.ReactNode> = {
    themes: (
      <Tile
        key="themes"
        icon={<StarIcon />}
        label={t("more.themes")}
        title={t("more.themesTitle")}
        onClick={study("/themes")}
      />
    ),
    // Articles (my brother, hub 0ce4b4a3): Verses Across only (on Library Across /articles leaves the site)
    articles: (
      <Tile key="articles" icon={<ArticlesIcon />} label={t("more.articles")} title={t("bar.articlesTitle")} onClick={study("/articles")} />
    ),
    // The Study lab (my brother, Nov 28): Verses Across only; in Simple mode too since Dec 23 (recs-study-lab-dec23.md #1)
    lab: (
      <Tile key="lab" icon={<FlaskIcon />} label={t("more.lab")} title={t("more.labTitle")} onClick={study("/study-lab")} />
    ),
  };
  const share = useShareHere();
  // Share on a book with its own page: a small choice, this chapter or the whole book (the owner, Dec 23); else one tap
  const book = useShareBook();
  const pdf = usePdfBook();
  const [shareChoice, setShareChoice] = useState(false);
  const chapterChoice = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (shareChoice) chapterChoice.current?.focus();
  }, [shareChoice]);
  const go = (id: PanelId) => {
    closeSheet();
    openPanel(id);
  };
  // (grid dense: the tiles after Share fill its row, and the This chapter / whole book row sits under it, no gap)
  return (
    <>
    <div
      role="group"
      aria-label={t("more.tools")}
      className="grid grid-flow-row-dense grid-cols-3 gap-2"
    >
      {shown.has("progress") && <ProgressTile />}
      <Tile
        icon={<CalendarIcon />}
        label={t("bar.guided")}
        onClick={() => go("plans")}
      />
      {/* (Simple mode: only for a reader in a group, as "My group"; Dec 1) */}
      {shown.has("groups") && (
        <Tile
          icon={<UsersIcon />}
          label={t(simple ? "more.myGroup" : "more.groups")}
          onClick={() => go("groups")}
        />
      )}
      {shown.has("ask") && (
        <Tile
          icon={<SparkIcon />}
          label={t("more.ask")}
          onClick={() => {
            closeSheet();
            openAi();
          }}
        />
      )}
      {/* (Simple mode too since Dec 23, as "Share": the owner wanted an easy way to share a book from the app) */}
      <Tile
        icon={<ShareIcon />}
        label={t(simple ? "more.share" : "more.readTogether")}
        title={book ? t("more.shareBookTitle", { book: book.name }) : t("more.shareTitle")}
        expanded={book ? shareChoice : undefined}
        onClick={() => {
          if (book) return setShareChoice((o) => !o);
          closeSheet();
          void share();
        }}
      />
      {book && shareChoice && (
        <div role="group" aria-label={t("more.whatToShare")} className="col-span-3 grid grid-cols-2 gap-2">
          <button
            ref={chapterChoice}
            type="button"
            onClick={() => {
              closeSheet();
              void share();
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-line bg-raised px-2 text-sm font-medium text-ink"
          >
            <ShareIcon width={16} height={16} /> {t("more.thisChapter")}
          </button>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              void book.share();
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-line bg-raised px-2 text-sm font-medium text-ink"
          >
            <ShareIcon width={16} height={16} /> <span className="truncate">{t("more.wholeBook", { book: book.name })}</span>
          </button>
        </div>
      )}
      {pdf && (
        <Tile
          icon={<PdfIcon />}
          label={t("more.pdf")}
          title={t("more.pdfTitle", { book: pdf.name })}
          onClick={() => {
            closeSheet();
            router.push(pdf.href);
          }}
        />
      )}
      {inGrid("themes") && place.themes}
      {inGrid("articles") && place.articles}
      {inGrid("lab") && place.lab}
    </div>
    {explore.length > 0 && (
      <section aria-labelledby="more-explore-h" className="space-y-1.5">
        <h3 id="more-explore-h" className="px-1 text-[11px] font-semibold uppercase tracking-wider text-faint">
          {t("more.explore")}
        </h3>
        <div className="grid grid-cols-3 gap-2">{explore.map((id) => place[id as keyof typeof place])}</div>
      </section>
    )}
    </>
  );
}

function Tile({
  icon,
  label,
  title,
  expanded,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  title?: string;
  /** a tile that opens a choice under it (Share) */
  expanded?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-expanded={expanded}
      className="relative flex h-16 flex-col items-center justify-center gap-1 rounded-xl border border-line bg-raised px-1 text-xs font-medium text-ink hover:border-faint"
    >
      <span className="relative text-accent" aria-hidden>
        {icon}
        {children}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

/** Progress: the trophy with the progress to the next level as a ring and the level in the corner, like the desktop button. */
function ProgressTile() {
  const { level, progress } = useLevel();
  const { showProgress } = useSettings(); // (off: the trophy alone, no ring or level)
  const t = useT();
  const ring = !showProgress ? 0 : level >= 60 ? 1 : progress;
  const c = 2 * Math.PI * 15;
  const goal = t("more.toNext", { pct: Math.round(ring * 100) });
  return (
    <button
      type="button"
      onClick={() => {
        closeSheet();
        openPanel("progress");
      }}
      aria-label={showProgress ? t("more.progressLevel", { level, site: SITE_NAME, goal }) : t("more.progressLabel")}
      className="relative flex h-16 flex-col items-center justify-center gap-1 rounded-xl border border-line bg-raised px-1 text-xs font-medium text-ink hover:border-faint"
    >
      <span
        className="relative flex h-8 w-8 items-center justify-center text-accent"
        aria-hidden
      >
        <ProgressGlyph size={17} />
        {ring != null && ring > 0 && (
          <svg
            viewBox="0 0 34 34"
            className="pointer-events-none absolute inset-0 -rotate-90"
          >
            <circle
              cx="17"
              cy="17"
              r="15"
              fill="none"
              stroke="var(--line)"
              strokeWidth="2"
            />
            <circle
              cx="17"
              cy="17"
              r="15"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={`${c * ring} ${c}`}
            />
          </svg>
        )}
        {showProgress && (
          <span className="absolute -bottom-1 -right-1.5 min-w-[1.1rem] rounded-full border border-raised bg-accent px-1 text-center text-[10px] font-bold leading-4 tabular-nums text-accent-ink">
            {level}
          </span>
        )}
      </span>
      <span aria-hidden>{t("menu.progress")}</span>
    </button>
  );
}
