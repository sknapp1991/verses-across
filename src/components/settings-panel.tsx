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
import { TranslatorNotesToggle } from "./translation-notes";
import { BookMoodToggle } from "./book-mood";
import { LevelMarksControl } from "./reading-levels";
import { OfflineDownloadsButton } from "./downloads-dialog";
import { InstallAppButton } from "./install-app";
import { FeedbackButton } from "./feedback-dialog";
import { openTour } from "./tour";
import { MyScripturesControl } from "./my-scriptures";
import { BibleCanonControl } from "./bible-canon";
import { DailyPushControl } from "./daily-push-control";
import { setUiLang, useT, useUiLang, useUiLangAvailable } from "@/i18n/use-t";
import { UI_LANGS } from "@/i18n/ui-lang-flag";
import type { MsgKey } from "@/i18n";

/** Each section's title and hint (keys in i18n/strings/settings.ts: set.<id> and set.<id>.hint). */
const TITLES = (id: SettingsSection): { title: MsgKey; hint: MsgKey } => ({ title: `set.${id}`, hint: `set.${id}.hint` });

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
  const t = useT();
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
        title={t("set.title")}
        // "?" opens About & help in place (UX study, Dec 15: newcomers looked for Help)
        action={
          sections.includes("about") ? (
            <button
              type="button"
              onClick={() => {
                setOpen((o) => new Set(o).add("about"));
                requestAnimationFrame(() => showSection(body.current, "about"));
              }}
              aria-label={t("set.helpLabel")}
              title={t("set.help")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-serif text-base font-semibold text-muted hover:bg-accent-soft hover:text-ink"
            >
              ?
            </button>
          ) : undefined
        }
        onClose={() => closePanel("settings")} closeLabel={t("set.close")} />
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
  const tr = useT();
  const keys = TITLES(id);
  // (Simple's About & help also holds Install and Offline downloads)
  const hint = tr(id === "about" && simpleHere ? "set.about.hintSimple" : keys.hint);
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
            <span className="block font-medium text-ink">{tr(keys.title)}</span>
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

/**
 * Interface language (Dec 28): English / Español / Português / Français, saved per device (settings.uiLang). Shown only where the switch is
 * available (i18n/ui-lang-flag.ts: this device's ?ui=es preview, until the owner turns it on for everyone). Each
 * language is named in itself, and marked with its own lang so a screen reader says it right.
 */
function InterfaceLanguage() {
  const t = useT();
  const lang = useUiLang();
  return (
    <div className="space-y-1.5">
      <Row label={t("set.uiLang")}>
        <div role="radiogroup" aria-label={t("set.uiLang")} className="flex flex-wrap gap-1 rounded-lg border border-line p-1">
          {UI_LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              lang={l.id}
              aria-checked={lang === l.id}
              onClick={() => setUiLang(l.id)}
              className={`h-11 min-w-11 rounded-md px-3 text-sm ${lang === l.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
            >
              {l.name}
            </button>
          ))}
        </div>
      </Row>
      <p className="text-xs text-muted">{t("set.uiLang.hint")}</p>
    </div>
  );
}

function SectionBody({ id, simple }: { id: SettingsSection; simple: boolean }) {
  const { libraryAccordion, libraryLayersOpen, bottomTabs, showProgress, restDays } = useSettings();
  const streakView = useStreakView();
  const helpId = useId();
  const t = useT();
  const uiLangOffered = useUiLangAvailable();
  if (id === "reading")
    return (
      <>
        {/* Interface language (Dec 28, i18n/ui-lang-flag.ts): only where it is available (this device's ?ui=es preview) */}
        {uiLangOffered && <InterfaceLanguage />}
        {/* (UX study, Dec 15: readers looked here for a language setting) */}
        <p className="rounded-lg bg-raised px-3 py-2 text-xs leading-relaxed text-muted">
          {uiLangOffered ? t("set.langNoteOffered") : t("set.langNote")}{" "}
          <button
            type="button"
            onClick={() => {
              closePanel("settings");
              openSheet("versions");
            }}
            className="font-medium text-accent underline underline-offset-2"
          >
            {t("set.seeVersions")}
          </button>
          .
        </p>
        <Row label={t("set.textSize")}>
          <FontSizeControl />
        </Row>
        {/* the book paintings (book-mood.tsx; only where book mood is available) */}
        <BookMoodToggle />
        <TypographyControls />
        {/* Easier reading, letter and word spacing (Dec 22, rec. 10; the switch Dec 24): here only, not in the Aa sheet, to keep that short on phones */}
        <TextSpacingControls />
        <RedLetterToggle />
        <StrongsToggle />
        {/* Translator's notes on AI translations (translation-notes.tsx): never chosen, on in Advanced and off in Simple */}
        <TranslatorNotesToggle />
        <ChapterSwipeControl />
        {/* Phones, Verses Across: the tab bar at the bottom (bottom-tabs.tsx); on by default */}
        {SITE_SIDE === "scriptures" && (
          <div className="desk:hidden">
            <Switch
              checked={bottomTabs}
              onChange={(on) => updateSettings({ bottomTabs: on })}
              label={t("set.bottomTabs")}
              hint={t("set.bottomTabs.hint")}
            />
          </div>
        )}
        <ZoomRow />
        {/* (calm by default: quiet, never a penalty for a missed day; off hides it all) */}
        <Switch
          checked={showProgress}
          onChange={(on) => updateSettings({ showProgress: on })}
          label={t("set.showProgress")}
          hint={t("set.showProgress.hint")}
        />
        {/* The streak, Show / Quiet / Hidden (Dec 22, b2.2): folded in here beside "Show reading progress", no new section.
            Never chosen: Simple Quiet, Advanced Show (streak-view.ts streakViewOf). */}
        <Row label={t("set.streak")}>
          <div role="group" aria-label={t("set.streak")} className="flex gap-1 rounded-lg border border-line p-1">
            {STREAK_VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={streakView === v.id}
                onClick={() => updateSettings({ streakView: v.id })}
                className={`h-11 min-w-11 rounded-md px-3 text-sm ${streakView === v.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
              >
                {t(`set.streak.${v.id}`)}
              </button>
            ))}
          </div>
        </Row>
        <p className="-mt-2 text-xs text-muted" aria-live="polite">
          {t(`set.streak.${streakView}.hint`)}
        </p>
        {/* Rest days (Dec 22): a streak skips over this many missed days in any week, automatically. Only while the
            streak shows (Skylar, Dec 31: with the streak Hidden, rest days are moot, so they fold away) */}
        {streakView !== "hidden" && (
          <>
        <Row label={t("set.restDays")}>
          <div role="group" aria-label={t("set.restDays")} className="flex gap-1 rounded-lg border border-line p-1">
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
        <p className="-mt-2 text-xs text-muted">{t("set.restDays.hint")}</p>
          </>
        )}
      </>
    );
  if (id === "display")
    return (
      <>
        {/* colours live with layout and display (Skylar, Dec 31: "makes more sense to me to be under layout and display");
            Simple's display section is just the colours */}
        <ColoursControl />
        {!simple && (
          <>
        <ViewToggle full heading />
        <WidthControl />
        <AlignControl />
        <LevelMarksControl />
        <LanguageColors />
          </>
        )}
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
          <p className="px-1 text-xs text-faint">{t(SITE_SIDE === "library" ? "set.simpleOneShelf" : "set.simpleOneTradition")}</p>
        ) : (
          <Switch
            checked={libraryAccordion}
            onChange={(on) => updateSettings({ libraryAccordion: on })}
            label={t(SITE_SIDE === "library" ? "set.oneShelf" : "set.oneTradition")}
            hint={t("set.oneOpen.hint")}
          />
        )}
        {/* Library layers (lib/library-layers.ts): Verses Across only, Advanced only (Simple keeps them closed) */}
        {!simple && SITE_SIDE !== "library" && (
          <Switch
            checked={libraryLayersOpen}
            onChange={(on) => updateSettings({ libraryLayersOpen: on })}
            label={t("set.layersOpen")}
            hint={t("set.layersOpen.hint")}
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
          {t("set.help")}
        </span>
        <button
          type="button"
          onClick={() => {
            closePanel("settings");
            openTour();
          }}
          className={btn}
        >
          {t(simple ? "set.tour30" : "set.tour")}
        </button>
        <FeedbackButton onOpen={() => closePanel("settings")} className={btn}>
          {t("set.feedback")}
        </FeedbackButton>
        <a href="mailto:support@versesacross.com" className={btn}>
          {t("set.email")}
        </a>
        <Link href="/about" onClick={() => closePanel("settings")} className={btn}>
          {t("set.aboutPrivacy")}
        </Link>
        {/* (Dec 29) the newcomers' page: which version, where to begin (src/app/start); Verses Across only */}
        {SITE_SIDE !== "library" && (
          <Link href="/start" onClick={() => closePanel("settings")} className={`${btn} col-span-2`}>
            {t("home.start")}
          </Link>
        )}
        <Link href="/whats-new" onClick={() => closePanel("settings")} className={`${btn} col-span-2`}>
          {t("set.whatsNew")}
        </Link>
        {/* helplines (Dec 22, care.ts): reachable here too, so Private mode readers (no helper) can find it */}
        <Link href="/help" onClick={() => closePanel("settings")} className={`${btn} col-span-2`}>
          {t("set.talk")}
        </Link>
        <AskHelperButton prefill={SHOW_AROUND} send before={() => closePanel("settings")} className={`${btn} col-span-2`}>
          {t("set.showAround")}
        </AskHelperButton>
        {SITE_SIDE === "scriptures" && (
          <AskHelperButton prefill={SET_ME_UP_PROMPT} send before={() => closePanel("settings")} className={`${btn} col-span-2`}>
            {t("set.setMeUp")}
          </AskHelperButton>
        )}
      </div>
    </>
  );
}
