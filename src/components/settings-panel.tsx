"use client";
/**
 * Settings (Simple mode refinement, phase 2, Skylar Dec 1: "A Settings page"): one screen for every setting, grouped
 * like a phone's settings, each section a row that opens in place (all closed at first). It opens like the other
 * side panels (ui-store.ts openSettings): in the dock on a computer, as a sheet on a phone; from the menu's Settings
 * row, More, Display options and the tour.
 *
 * Sections (my-scriptures.ts settingsSections): Simple shows Reading, Mode, My scriptures, Privacy and About & help
 * (with Install and Offline downloads inside it, so Simple loses nothing); Advanced adds Layout & display (layout,
 * width, alignment, reading levels, language colours), Versions & languages and Offline & install. Library Across has
 * no My scriptures (my-scriptures.tsx). The Aa sheet and the versions chip in the reader keep their quick sheets.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { SITE_SIDE } from "@/lib/site";
import { useMode } from "@/lib/mode";
import { closePanel, openSheet, useUi } from "@/lib/ui-store";
import { updateSettings, useSettings, useStreakView } from "@/lib/settings";
import { STREAK_VIEWS } from "@/lib/streak-view";
import { settingsSections, type SettingsSection } from "@/lib/my-scriptures";
import { PanelHeader } from "./panel-header";
import { AskHelperButton } from "./ask-helper-button";
import { SET_ME_UP_PROMPT, SHOW_AROUND } from "@/lib/helper-showcase";
import { ChevronDown, ChevronRight, GearIcon } from "./icons";
import {
  AlignControl,
  ChapterSwipeControl,
  ColoursControl,
  FontSizeControl,
  LanguageColors,
  ModeControl,
  PrivacyControl,
  SavedSetups,
  Switch,
  TextSpacingControls,
  TypographyControls,
  VersionChooser,
  ViewToggle,
  WidthControl,
  ZoomRow,
} from "./controls";
import { RedLetterToggle } from "./red-letter";
import { StrongsToggle } from "./strongs-numbers";
import { BookMoodToggle } from "./book-mood";
import { LevelMarksControl } from "./reading-levels";
import { OfflineDownloadsButton } from "./downloads-dialog";
import { InstallAppButton } from "./install-app";
import { FeedbackButton } from "./feedback-dialog";
import { openTour } from "./tour";
import { MyScripturesControl } from "./my-scriptures";
import { BibleCanonControl } from "./bible-canon";
import { DailyPushControl } from "./daily-push-control";

const TITLES: Record<SettingsSection, { title: string; hint: string }> = {
  reading: { title: "Reading", hint: "Text size, light or dark, colours, font and spacing" },
  display: { title: "Layout & display", hint: "Columns, width, alignment, reading levels, language colours" },
  versions: { title: "Translations & languages", hint: "Which versions show" },
  mode: { title: "Mode", hint: "Simple or Advanced, and what the app opens on" },
  scriptures: { title: "My scriptures", hint: "Which traditions show, and which books your Bible has" },
  notifications: { title: "Notifications", hint: "A daily verse at the hour you pick (off unless you turn it on)" },
  privacy: { title: "Privacy", hint: "Private mode: nothing leaves this device" },
  offline: { title: "Offline & install", hint: "Read with no signal; add the app to your home screen" },
  about: { title: "About & help", hint: "The tour, feedback, help and about" },

};

/**
 * Brings a section to the top of the panel by scrolling the panel only. scrollIntoView also scrolls every ancestor,
 * the app's own overflow-hidden boxes included, which on a computer shoved the whole layout up with no way back.
 */
function showSection(body: HTMLElement | null, id: string) {
  const el = body?.querySelector(`#set-${id}`);
  if (body && el) body.scrollTop += el.getBoundingClientRect().top - body.getBoundingClientRect().top;
}

const btn = "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm hover:border-faint";

export function SettingsPanel() {
  const { simple } = useMode();
  const { settingsSection } = useUi();
  const sections = settingsSections(simple, SITE_SIDE === "library");
  // Sections start closed; one asked for (openSettings("privacy")) opens and scrolls into view.
  const [open, setOpen] = useState<Set<string>>(() => new Set(settingsSection ? [settingsSection] : []));
  const [asked, setAsked] = useState(settingsSection);
  if (settingsSection !== asked) {
    setAsked(settingsSection);
    if (settingsSection) setOpen((o) => new Set(o).add(settingsSection));
  }
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!settingsSection) return;
    const r = requestAnimationFrame(() => showSection(body.current, settingsSection));
    return () => cancelAnimationFrame(r);
  }, [settingsSection]);
  const toggle = (s: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(s)) n.delete(s);
      else n.add(s);
      return n;
    });
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader
        icon={<GearIcon width={18} height={18} />}
        title="Settings"
        // "?" opens About & help in place (UX study, Dec 15: newcomers looked for Help)
        action={
          sections.includes("about") ? (
            <button
              type="button"
              onClick={() => {
                setOpen((o) => new Set(o).add("about"));
                requestAnimationFrame(() => showSection(body.current, "about"));
              }}
              aria-label="Help: open About & help"
              title="Help"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-serif text-base font-semibold text-muted hover:bg-accent-soft hover:text-ink"
            >
              ?
            </button>
          ) : undefined
        }
        onClose={() => closePanel("settings")} closeLabel="Close Settings" />
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3">
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-raised/40">
          {sections.map((s) => (
            <Section key={s} id={s} open={open.has(s)} onToggle={() => toggle(s)} simpleHere={simple}>
              <SectionBody id={s} simple={simple} />
            </Section>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Section({ id, open, onToggle, simpleHere, children }: { id: SettingsSection; open: boolean; onToggle: () => void; simpleHere: boolean; children: React.ReactNode }) {
  const t = TITLES[id];
  // (Simple's About & help also holds Install and Offline downloads)
  const hint = id === "about" && simpleHere ? "Install, offline, the tour, feedback and help" : t.hint;
  return (
    <li id={`set-${id}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`set-${id}-body`}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-ink">{t.title}</span>
            <span className="block truncate text-xs text-muted">{hint}</span>
          </span>
          {open ? <ChevronDown width={18} height={18} className="shrink-0 text-faint" /> : <ChevronRight width={18} height={18} className="shrink-0 text-faint" />}
        </button>
      </h3>
      {open && (
        <div id={`set-${id}-body`} className="space-y-4 border-t border-line bg-panel px-3 py-3">
          {children}
        </div>
      )}
    </li>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}

function SectionBody({ id, simple }: { id: SettingsSection; simple: boolean }) {
  const { libraryAccordion, libraryLayersOpen, bottomTabs, showProgress, restDays } = useSettings();
  const streakView = useStreakView();
  const helpId = useId();
  if (id === "reading")
    return (
      <>
        {/* (UX study, Dec 15: readers looked here for a language setting) */}
        <p className="rounded-lg bg-raised px-3 py-2 text-xs leading-relaxed text-muted">
          The app&rsquo;s menus are in English for now. Scripture comes in many languages:{" "}
          <button
            type="button"
            onClick={() => {
              closePanel("settings");
              openSheet("versions");
            }}
            className="font-medium text-accent underline underline-offset-2"
          >
            see Translations &amp; languages
          </button>
          .
        </p>
        <Row label="Text size">
          <FontSizeControl />
        </Row>
        <ColoursControl />
        {/* the book paintings (book-mood.tsx; only where book mood is available) */}
        <BookMoodToggle />
        <TypographyControls />
        {/* Easier reading, letter and word spacing (Dec 22, rec. 10; the switch Dec 24): here only, not in the Aa sheet, to keep that short on phones */}
        <TextSpacingControls />
        <RedLetterToggle />
        <StrongsToggle />
        <ChapterSwipeControl />
        {/* Phones, Verses Across: the tab bar at the bottom (bottom-tabs.tsx); on by default */}
        {SITE_SIDE === "scriptures" && (
          <div className="desk:hidden">
            <Switch
              checked={bottomTabs}
              onChange={(on) => updateSettings({ bottomTabs: on })}
              label="Bottom tabs"
              hint="A bar at the bottom of the screen: Read, Search, My Study, Plans and More. The top bar then keeps just the title, Listen and Ask; Home and the library are under More."
            />
          </div>
        )}
        <ZoomRow />
        {/* (calm by default: quiet, never a penalty for a missed day; off hides it all) */}
        <Switch
          checked={showProgress}
          onChange={(on) => updateSettings({ showProgress: on })}
          label="Show reading progress (dots, levels)"
          hint="This week's dots, your level and quiet badge notes. Missing a day never costs you anything. Off hides all of it."
        />
        {/* The streak, Show / Quiet / Hidden (Dec 22, b2.2): folded in here beside "Show reading progress", no new section.
            Never chosen: Simple Quiet, Advanced Show (streak-view.ts streakViewOf). */}
        <Row label="Streak">
          <div role="group" aria-label="Streak" className="flex gap-1 rounded-lg border border-line p-1">
            {STREAK_VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={streakView === v.id}
                onClick={() => updateSettings({ streakView: v.id })}
                className={`h-11 min-w-11 rounded-md px-3 text-sm ${streakView === v.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </Row>
        <p className="-mt-2 text-xs text-muted" aria-live="polite">
          {STREAK_VIEWS.find((v) => v.id === streakView)?.hint}
        </p>
        {/* Rest days (Dec 22): a streak skips over this many missed days in any week, automatically */}
        <Row label="Rest days a week">
          <div role="group" aria-label="Rest days a week" className="flex gap-1 rounded-lg border border-line p-1">
            {[0, 1, 2].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={restDays === n}
                onClick={() => updateSettings({ restDays: n })}
                className={`h-11 min-w-11 rounded-md px-3 text-sm ${restDays === n ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
              >
                {n}
              </button>
            ))}
          </div>
        </Row>
        <p className="-mt-2 text-xs text-muted">A missed day is skipped over without breaking your streak, up to this many in any week. Reading an article or time in the Study lab counts as a day too.</p>
      </>
    );
  if (id === "display")
    return (
      <>
        <ViewToggle full heading />
        <WidthControl />
        <AlignControl />
        <LevelMarksControl />
        <LanguageColors />
      </>
    );
  if (id === "versions")
    return (
      <>
        <SavedSetups />
        <VersionChooser />
      </>
    );
  if (id === "mode")
    return (
      <>
        <ModeControl />
        {simple ? (
          <p className="px-1 text-xs text-faint">In Simple, opening a {SITE_SIDE === "library" ? "shelf" : "tradition"} in the menu closes the others.</p>
        ) : (
          <Switch
            checked={libraryAccordion}
            onChange={(on) => updateSettings({ libraryAccordion: on })}
            label={SITE_SIDE === "library" ? "Keep one shelf open" : "Keep one tradition open"}
            hint="In the menu, opening one closes the others"
          />
        )}
        {/* Library layers (lib/library-layers.ts): Verses Across only, Advanced only (Simple keeps them closed) */}
        {!simple && SITE_SIDE !== "library" && (
          <Switch
            checked={libraryLayersOpen}
            onChange={(on) => updateSettings({ libraryLayersOpen: on })}
            label="Show all layers open"
            hint="In the menu, each tradition's Beyond the canon and Teaching & commentary shelves show without a tap"
          />
        )}
      </>
    );
  if (id === "scriptures")
    return (
      <>
        <MyScripturesControl />
        {/* Which books are in your Bible? (both modes: it sits with My scriptures, which Simple shows too) */}
        <BibleCanonControl />
      </>
    );
  if (id === "notifications") return <DailyPushControl />;
  if (id === "privacy") return <PrivacyControl />;
  if (id === "offline")
    return (
      <>
        {/* (closes Settings first: on an iPhone the install steps are a card the sheet would cover) */}
        <InstallAppButton onDone={() => closePanel("settings")} />
        <OfflineDownloadsButton />
      </>
    );
  // About & help (Simple: Install and Offline downloads here too)
  return (
    <>
      {simple && (
        <>
          <InstallAppButton onDone={() => closePanel("settings")} />
          <OfflineDownloadsButton />
        </>
      )}
      <div role="group" aria-labelledby={helpId} className="grid grid-cols-2 gap-2">
        <span id={helpId} className="sr-only">
          Help
        </span>
        <button
          type="button"
          onClick={() => {
            closePanel("settings");
            openTour();
          }}
          className={btn}
        >
          {simple ? "Take a 30-second tour" : "Take the tour"}
        </button>
        <FeedbackButton onOpen={() => closePanel("settings")} className={btn}>
          Send feedback
        </FeedbackButton>
        <a href="mailto:support@versesacross.com" className={btn}>
          Email for help
        </a>
        <Link href="/about" onClick={() => closePanel("settings")} className={btn}>
          About &amp; privacy
        </Link>
        <Link href="/whats-new" onClick={() => closePanel("settings")} className={`${btn} col-span-2`}>
          What&rsquo;s new
        </Link>
        {/* helplines (Dec 22, care.ts): reachable here too, so Private mode readers (no helper) can find it */}
        <Link href="/help" onClick={() => closePanel("settings")} className={`${btn} col-span-2`}>
          Need to talk to someone?
        </Link>
        <AskHelperButton prefill={SHOW_AROUND} send before={() => closePanel("settings")} className={`${btn} col-span-2`}>
          Ask the helper to show you around
        </AskHelperButton>
        {SITE_SIDE === "scriptures" && (
          <AskHelperButton prefill={SET_ME_UP_PROMPT} send before={() => closePanel("settings")} className={`${btn} col-span-2`}>
            Help me set up
          </AskHelperButton>
        )}
      </div>
    </>
  );
}
