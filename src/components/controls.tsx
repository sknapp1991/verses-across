"use client";
import { useEffect, useId, useRef, useState } from "react";
import { DEFAULT_VERSIONS, getVersion, versionsForWork } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { getLanguage, LANGUAGES } from "@/lib/languages";
import {
  COL_MAX,
  COL_MIN,
  DEFAULT_PALETTE,
  FONT_MAX,
  FONT_MIN,
  getSettings,
  PHONE_LANDSCAPE_QUERY,
  setAccent,
  setPalette,
  STACK_MAX,
  STACK_MIN,
  updateSettings,
  useMediaQuery,
  useSettings,
  useViewMode,
  versionColor,
  LINE_SPACINGS,
  PARA_SPACINGS,
  READER_FONTS,
  type ReaderFont,
  type TextAlign,
  type TextContrast,
  WIDE_QUERY,
  ZOOM_MAX,
  ZOOM_MIN,
} from "@/lib/settings";
import type { Version } from "@/lib/schema";
import { easierReadingPatch, isEasierReading, LETTER_SPACINGS, SPACING_NAMES, spacingRowsShown, WORD_SPACINGS } from "@/lib/text-spacing";
import { CheckIcon, CloseIcon, ColumnsIcon, GripIcon, MoonIcon, PaletteIcon, PencilIcon, RowsIcon, SunIcon, WidthIcon } from "./icons";
import { useReaderState } from "./use-reader-state";
import { SpeedReadRow } from "./speed-read-row";
import { AdvancedAsk, AdvancedTag } from "./advanced-ask";
import { openSettings, toast } from "@/lib/ui-store";
import { LevelMarksControl } from "./reading-levels";
import { StrongsTextRow } from "./strongs-numbers";
import { sideOfWork } from "@/lib/side";
import { setMode, useMode } from "@/lib/mode";
import { pickOneVersion } from "@/lib/mode-versions";
import { effectiveOpenOn } from "@/lib/simple-home";
import { themeIsDark } from "@/lib/settings";
import { openCustomColours } from "./custom-colours";
import { ACCENT_SWATCH, MAIN_PALETTES, PALETTE_PREVIEW, paletteForcesDark, UI_ACCENTS, type UiAccent, type UiPalette } from "@/lib/palette";
import { disableDailyPush } from "@/lib/push";
import { tNow, useT, useUiLang } from "@/i18n/use-t";
import { languageHeading, plural, type MsgKey } from "@/i18n";

/** An on/off switch (a sliding pill), used for the yes/no settings. */
export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (on: boolean) => void; label: React.ReactNode; hint?: React.ReactNode }) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      aria-describedby={hint ? `${id}-h` : undefined}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left"
    >
      <span className="text-sm">
        <span id={`${id}-l`} className="font-medium">
          {label}
        </span>
        {hint && (
          <span id={`${id}-h`} className="block text-xs text-faint">
            {hint}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors motion-reduce:transition-none ${
          checked ? "border-accent bg-accent" : "border-line bg-line"
        }`}
      >
        <span
          className={`absolute left-0 h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${checked ? "translate-x-[1.3rem]" : "translate-x-0.5"}`}
        />
      </span>
    </button>
  );
}

/** True when the reader shows one version (always in Simple): columns, stacking and column width do nothing then. */
function useOneVersion() {
  return useReaderState().versions.length <= 1;
}

/** (`heading`: a "Layout" title above it, which goes with it when there is nothing to choose) */
export function ViewToggle({ full = false, compact = false, heading = false }: { full?: boolean; compact?: boolean; heading?: boolean }) {
  const view = useViewMode();
  const one = useOneVersion();
  const t = useT();
  if (one) return null; // (UX study, Dec 15: Columns / Stacked with one version just confused readers)
  const opts = [
    { id: "column" as const, label: t("ctl.columns"), Icon: ColumnsIcon },
    { id: "stacked" as const, label: t("ctl.stacked"), Icon: RowsIcon },
  ];
  const group = (
    <div role="group" aria-label={t("ctl.layout")} className={`flex rounded-lg border border-line bg-raised p-0.5 ${full ? "w-full" : ""}`}>
      {opts.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => updateSettings({ view: id })}
          title={label}
          aria-label={compact ? t("ctl.viewOf", { label }) : undefined}
          className={`flex ${compact ? "h-8 px-2" : "h-11 px-3"} flex-1 items-center justify-center gap-1.5 rounded-md text-sm ${
            view === id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"
          }`}
        >
          <Icon width={18} height={18} />
          <span className={full ? "" : compact ? "hidden 2xl:inline" : "hidden xl:inline"}>{label}</span>
        </button>
      ))}
    </div>
  );
  return heading ? (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.layout")}</h3>
      {group}
    </div>
  ) : (
    group
  );
}

/**
 * Zoom −/+ for the whole app, 5% a step (my brother's ticket c3ae6ef4): fit more on the screen, or less, like a
 * browser's zoom. Tap the number to go back to 100%.
 */
export function ZoomControl() {
  const { appZoom } = useSettings();
  const t = useT();
  const set = (n: number) => {
    const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, n));
    updateSettings({ appZoom: z });
    const root = document.documentElement;
    if (z === 100) root.style.removeProperty("--zoom");
    else root.style.setProperty("--zoom", String(z / 100));
    window.dispatchEvent(new Event("resize")); // (anything that measures the screen measures again)
  };
  // (the buttons are sized in px, not rem, so the zoom never makes them too small to tap)
  const btn = "flex h-[44px] w-[44px] items-center justify-center rounded-md text-[18px] text-muted hover:text-ink disabled:opacity-40";
  return (
    <div role="group" aria-label={t("ctl.zoom")} className="flex items-center rounded-lg border border-line bg-raised p-0.5">
      <span role="status" className="sr-only">
        {t("ctl.zoomN", { n: appZoom })}
      </span>
      <button type="button" onClick={() => set(appZoom - 5)} disabled={appZoom <= ZOOM_MIN} aria-label={t("ctl.zoomOut")} className={btn}>
        −
      </button>
      <button
        type="button"
        onClick={() => set(100)}
        aria-label={appZoom !== 100 ? t("ctl.zoomBack", { n: appZoom }) : t("ctl.zoomN", { n: 100 })}
        title={appZoom !== 100 ? t("ctl.back100") : undefined}
        className="h-[44px] w-[52px] text-center text-[13px] tabular-nums text-faint hover:text-ink"
      >
        {appZoom}%
      </button>
      <button type="button" onClick={() => set(appZoom + 5)} disabled={appZoom >= ZOOM_MAX} aria-label={t("ctl.zoomIn")} className={btn}>
        +
      </button>
    </div>
  );
}

export function FontSizeControl({ compact = false }: { compact?: boolean }) {
  const { fontSize } = useSettings();
  const t = useT();
  const set = (n: number) => updateSettings({ fontSize: Math.min(FONT_MAX, Math.max(FONT_MIN, n)) });
  return (
    <div role="group" aria-label={t("ctl.textSize")} className="flex items-center rounded-lg border border-line bg-raised p-0.5">
      <button
        type="button"
        onClick={() => set(fontSize - 2)}
        disabled={fontSize <= FONT_MIN}
        aria-label={t("ctl.smaller")}
        className={`flex ${compact ? "h-8 w-8" : "h-11 w-11"} items-center justify-center rounded-md text-sm text-muted hover:text-ink disabled:opacity-40`}
      >
        A−
      </button>
      <span
        className={`${compact ? "w-6" : "w-8"} text-center text-xs tabular-nums text-faint`}
        aria-live="polite"
        title={fontSize <= FONT_MIN ? t("ctl.smallest") : fontSize >= FONT_MAX ? t("ctl.largest") : undefined}
      >
        {fontSize}
      </span>
      <button
        type="button"
        onClick={() => set(fontSize + 2)}
        disabled={fontSize >= FONT_MAX}
        aria-label={t("ctl.larger")}
        className={`flex ${compact ? "h-8 w-8" : "h-11 w-11"} items-center justify-center rounded-md text-base font-medium text-muted hover:text-ink disabled:opacity-40`}
      >
        A+
      </button>
    </div>
  );
}

export function ThemeToggle() {
  // The Night look is always dark (palette.ts paletteForcesDark): the button says so and does nothing.
  const night = paletteForcesDark(useSettings().uiPalette);
  const t = useT();
  return (
    <button
      type="button"
      // The current theme (incl. "system") is whatever class is on <html> right now.
      onClick={() => updateSettings({ theme: document.documentElement.classList.contains("dark") ? "light" : "dark" })}
      disabled={night}
      aria-label={night ? t("ctl.nightAria") : t("ctl.toggleDark")}
      title={night ? t("ctl.nightTitle") : t("ctl.lightDark")}
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-raised text-muted hover:text-ink disabled:opacity-50 disabled:hover:text-muted"
    >
      <SunIcon className="hidden dark:block" />
      <MoonIcon className="dark:hidden" />
    </button>
  );
}

function VersionRow({ v, checked, onChange, disableUncheck }: { v: Version; checked: boolean; onChange: (c: boolean) => void; disableUncheck: boolean }) {
  const t = useT();
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-raised ${
        checked && disableUncheck ? "cursor-default" : ""
      }`}
      title={checked && disableUncheck ? t("ctl.keepOne") : undefined}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={checked && disableUncheck}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-accent/60 ${
          checked ? "border-accent bg-accent text-accent-ink" : "border-faint"
        }`}
      >
        {checked && <CheckIcon width={14} height={14} strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-medium">{v.abbr}</span> <span className="text-muted">— {v.name}</span>
        <RecommendedTag id={v.id} work={v.work} />
        <span className="block text-xs text-faint">
          {v.yearNote ?? v.year} · {v.license}
        </span>
      </span>
    </label>
  );
}

/** Readable on both light and dark backgrounds. */
const SWATCHES = [
  "#d55e00", "#e69f00", "#b45309", "#a16207", "#4d7c0f", "#009e73",
  "#0e7490", "#0072b2", "#2563eb", "#4f46e5", "#7c3aed", "#be185d",
  "#dc2626", "#9f1239", "#6b7280", "#78716c", "#5b8a72", "#c2410c",
];

/**
 * Colour button with an in-app palette (saves on tap, closes on tap elsewhere) — no OS colour window
 * to confirm or close. "More…" still opens the full system picker.
 */
function ColorPicker({ value, onPick, label, children }: { value: string; onPick: (c: string) => void; label: string; children: React.ReactNode }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const t = useT();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!at) return;
    const away = (e: PointerEvent) => {
      if (!pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setAt(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAt(null);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [at]);
  const open = () => {
    // The button is display:contents (no box of its own): measure the swatch inside it.
    const el = (btn.current!.firstElementChild as HTMLElement | null) ?? btn.current!;
    const r = el.getBoundingClientRect();
    const w = 228, h = 176;
    setAt({ x: Math.max(8, Math.min(window.innerWidth - w - 8, r.left)), y: r.bottom + h + 8 > window.innerHeight ? r.top - h - 4 : r.bottom + 4 });
  };
  return (
    <>
      <button ref={btn} type="button" aria-label={label} aria-expanded={!!at} onClick={() => (at ? setAt(null) : open())} className="contents">
        {children}
      </button>
      {at && (
        <div
          ref={pop}
          role="dialog"
          aria-label={label}
          className="fixed z-[60] w-[228px] rounded-xl border border-line bg-panel p-2 shadow-xl"
          style={{ left: at.x, top: at.y }}
        >
          <div className="grid grid-cols-6 gap-1.5">
            {SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => {
                  onPick(c);
                  setAt(null);
                }}
                className={`h-8 w-8 rounded-md border-2 ${value.toLowerCase() === c ? "border-ink" : "border-transparent"}`}
                style={{ background: c }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onPick("");
              setAt(null);
            }}
            className={`mt-2 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg text-xs hover:bg-raised ${value ? "text-muted" : "font-medium text-ink"}`}
          >
            <span className="h-4 w-4 rounded border border-line bg-ink" aria-hidden />
            {t("ctl.normalColour")}
          </button>
          <label className="flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-xs text-muted hover:bg-raised">
            <input type="color" value={value || "#888888"} onChange={(e) => onPick(e.target.value)} className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0" />
            {t("ctl.moreColours")}
          </label>
        </div>
      )}
    </>
  );
}

/** Colour block for one version; picking a colour turns coloured text on. */
function VersionColorSwatch({ id, language, abbr }: { id: string; language: string; abbr: string }) {
  const s = useSettings();
  const own = s.versionColors[id];
  const t = useT();
  const effective = own || (s.palette[language] ?? DEFAULT_PALETTE[language]) || "";
  return (
    <ColorPicker
      value={effective}
      label={t("ctl.textColourOf", { abbr })}
      onPick={(c) => updateSettings({ versionColors: { ...getSettings().versionColors, [id]: c }, langColors: true })}
    >
      <span className="flex h-11 w-9 shrink-0 cursor-pointer items-center justify-center" title={own ? t("ctl.colourOfTap", { abbr }) : t("ctl.pickColourFor", { abbr })}>
        <span
          className={`h-6 w-6 rounded-md border ${!s.langColors ? "border-dashed border-faint" : effective ? "border-transparent" : "border-line bg-ink"}`}
          style={{ background: s.langColors && effective ? effective : undefined }}
        />
      </span>
    </ColorPicker>
  );
}

/** A language's name in the interface language, capitalised, for headings and rows ("Francés", "Anglais"; English as is). */
function useLangName() {
  const ui = useUiLang();
  return (code: string, name: string) => languageHeading(ui, code, name);
}

/**
 * The chosen versions in display order. Reorder by dragging the handle (mouse or touch) or with ▲/▼;
 * the order is saved in the URL (?v=) and on the device.
 */
function OrderList({ versions, setVersions }: { versions: string[]; setVersions: (ids: string[]) => void }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<{ id: string; over: number } | null>(null);
  const t = useT();
  const langName = useLangName();
  const move = (from: number, to: number) => {
    if (to < 0 || to >= versions.length || from === to) return;
    const next = [...versions];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    setVersions(next);
  };
  const indexAt = (clientY: number) => {
    const rows = [...(listRef.current?.children ?? [])] as HTMLElement[];
    const i = rows.findIndex((r) => clientY < r.getBoundingClientRect().top + r.offsetHeight / 2);
    return i === -1 ? rows.length - 1 : i;
  };
  if (versions.length < 2) return null;
  return (
    <section aria-label={t("ctl.columnOrder")}>
      <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.yourColumns")}</h3>
      <ol ref={listRef} className="space-y-1">
        {versions.map((id, i) => {
          const v = getVersion(id);
          if (!v) return null;
          const dragging = drag?.id === id;
          return (
            <li
              key={id}
              className={`flex min-h-11 items-center gap-1 rounded-lg border px-1 ${
                dragging ? "border-accent bg-accent-soft" : drag && drag.over === i ? "border-dashed border-accent" : "border-line bg-raised"
              }`}
            >
              <button
                type="button"
                aria-label={t("ctl.dragReorder", { abbr: v.abbr })}
                className="flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center text-faint active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ id, over: i });
                }}
                onPointerMove={(e) => drag && setDrag({ id, over: indexAt(e.clientY) })}
                onPointerUp={() => {
                  if (drag) move(i, drag.over);
                  setDrag(null);
                }}
                onPointerCancel={() => setDrag(null)}
              >
                <GripIcon />
              </button>
              <span className="w-5 text-center text-xs tabular-nums text-faint">{i + 1}</span>
              <VersionColorSwatch id={id} language={v.language} abbr={v.abbr} />
              <span className="min-w-0 flex-1 truncate text-sm">
                <span className="font-medium">{v.abbr}</span> <span className="text-faint">{langName(v.language, getLanguage(v.language).name)}</span>
              </span>
              <button type="button" aria-label={t("ctl.moveUp", { abbr: v.abbr })} disabled={i === 0} onClick={() => move(i, i - 1)} className="flex h-11 w-9 items-center justify-center text-muted disabled:opacity-30">
                ▲
              </button>
              <button type="button" aria-label={t("ctl.moveDown", { abbr: v.abbr })} disabled={i === versions.length - 1} onClick={() => move(i, i + 1)} className="flex h-11 w-9 items-center justify-center text-muted disabled:opacity-30">
                ▼
              </button>
              <button type="button" aria-label={t("ctl.remove", { abbr: v.abbr })} onClick={() => setVersions(versions.filter((x) => x !== id))} className="flex h-11 w-9 items-center justify-center text-muted hover:text-ink">
                <CloseIcon width={16} height={16} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Saved setups: versions, order, colours, text size, view and widths, one tap to switch. (Advanced mode only: they are sets of versions.) */
export function SavedSetups() {
  return useMode().simple ? null : <SavedSetupsFull />;
}
/**
 * Saved setups are off for now (my brother, hub 1b9d6fa1: "clunky when switching between multiple literatures,
 * versions, texts"); only "Reset to default" shows. Setups already saved stay in settings, so turning this back on
 * brings them back.
 */
export const SETUPS_ON = false;
/** A new setup's id (the time it was saved; only ever called from a tap). */
const newSetupId = () => `${Date.now()}`;
function SavedSetupsFull() {
  const s = useSettings();
  const t = useT();
  const { ref, versions, setVersions } = useReaderState();
  const [name, setName] = useState("");
  const [naming, setNaming] = useState(false);
  /** The setup being renamed, and its new name. */
  const [renaming, setRenaming] = useState<{ id: string; text: string } | null>(null);
  const rename = () => {
    if (!renaming) return;
    const text = renaming.text.trim();
    if (text) updateSettings({ setups: s.setups.map((x) => (x.id === renaming.id ? { ...x, name: text } : x)) });
    setRenaming(null);
  };
  const suggested = versions.map((id) => getVersion(id)?.abbr ?? id).join(" / ");
  const mine = s.setups.filter((x) => x.work === ref.work);
  /** What a setup stores, taken from the current view. */
  const snapshot = () => ({
    work: ref.work,
    versions,
    view: s.view,
    fontSize: s.fontSize,
    langColors: s.langColors,
    palette: s.palette,
    versionColors: s.versionColors,
    colWidth: s.colWidth,
    colWidthLandscape: s.colWidthLandscape,
    stackWidth: s.stackWidth,
  });
  // Compare field by field (key order differs between a saved setup and a fresh snapshot).
  const same = (x: (typeof mine)[number]) => {
    const now = snapshot();
    return (Object.keys(now) as (keyof typeof now)[]).every((k) => JSON.stringify(x[k]) === JSON.stringify(now[k]));
  };
  const active = mine.find((x) => x.id === s.activeSetup);
  const changed = !!active && !same(active);
  const save = () => {
    const setup = { id: newSetupId(), name: name.trim() || suggested, ...snapshot() };
    updateSettings({ setups: [...s.setups, setup], activeSetup: setup.id });
    setName("");
    setNaming(false);
  };
  /** Overwrite the setup in use with the current look (keeps its name). */
  const update = () => {
    if (!active) return;
    updateSettings({ setups: s.setups.map((x) => (x.id === active.id ? { ...x, ...snapshot() } : x)) });
  };
  const apply = (x: (typeof mine)[number]) => {
    const { view, fontSize, langColors, palette, versionColors, colWidth, colWidthLandscape, stackWidth } = x;
    updateSettings({ view, fontSize, langColors, palette, versionColors, colWidth, colWidthLandscape, stackWidth, activeSetup: x.id });
    const valid = x.versions.filter((id) => getVersion(id));
    if (valid.length) setVersions(valid);
  };
  /** Back to the app's default look (keeps saved setups, highlights, notes). */
  const reset = () => {
    updateSettings({
      view: null,
      fontSize: 18,
      langColors: false,
      palette: {},
      versionColors: {},
      colWidth: null,
      colWidthLandscape: null,
      stackWidth: null,
      readerFont: "reading",
      lineSpacing: LINE_SPACINGS.normal,
      paraSpacing: 1,
      textContrast: "normal",
      letterSpacing: 0,
      wordSpacing: 0,
      textAlign: "start",
      activeSetup: null,
    });
    setVersions(DEFAULT_VERSIONS[ref.work] ?? versionsForWork(ref.work).slice(0, 1).map((v) => v.id));
  };
  if (!SETUPS_ON)
    return (
      <button
        type="button"
        onClick={reset}
        className="min-h-10 w-full rounded-lg border border-line px-3 text-sm text-muted hover:border-faint hover:text-ink"
        title={t("ctl.resetLookTitle")}
      >
        {t("ctl.resetLook")}
      </button>
    );
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.savedSetups")}</h3>
      {mine.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {mine.map((x) =>
            renaming?.id === x.id ? (
              <form
                key={x.id}
                className="flex min-h-10 items-center gap-1 rounded-full border border-accent bg-raised pl-3 pr-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  rename();
                }}
              >
                <input
                  autoFocus
                  value={renaming.text}
                  onChange={(e) => setRenaming({ id: x.id, text: e.target.value })}
                  onBlur={rename}
                  onKeyDown={(e) => e.key === "Escape" && setRenaming(null)}
                  aria-label={t("ctl.newNameFor", { name: x.name })}
                  className="h-8 w-40 bg-transparent text-base outline-none md:text-sm"
                />
                <button type="submit" className="h-8 rounded-full bg-accent px-3 text-xs font-medium text-accent-ink">
                  OK
                </button>
              </form>
            ) : (
            <span
              key={x.id}
              className={`flex min-h-10 items-center rounded-full border text-sm ${x.id === s.activeSetup ? "border-accent bg-accent-soft text-accent" : "border-line bg-raised"}`}
            >
              <button type="button" onClick={() => apply(x)} className="flex min-h-10 items-center gap-1.5 pl-3 pr-1" title={t("ctl.switchTo", { name: x.name })}>
                <span className="flex">
                  {x.versions.slice(0, 4).map((id) => {
                    const v = getVersion(id);
                    const c = v && x.langColors ? x.versionColors[id] || x.palette[v.language] || DEFAULT_PALETTE[v.language] : "";
                    return <span key={id} className="-ml-1 h-3 w-3 rounded-full border border-paper first:ml-0" style={{ background: c || "var(--faint)" }} />;
                  })}
                </span>
                {x.name}
              </button>
              <button
                type="button"
                onClick={() => setRenaming({ id: x.id, text: x.name })}
                aria-label={t("ctl.renameSetup", { name: x.name })}
                title={t("ctl.rename")}
                className="flex h-10 w-7 items-center justify-center text-faint hover:text-ink"
              >
                <PencilIcon width={13} height={13} />
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ setups: s.setups.filter((y) => y.id !== x.id) })}
                aria-label={t("ctl.deleteSetup", { name: x.name })}
                className="flex h-10 w-8 items-center justify-center text-faint hover:text-ink"
              >
                <CloseIcon width={14} height={14} />
              </button>
            </span>
            ),
          )}
        </div>
      )}
      {naming ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={suggested}
            aria-label={t("ctl.setupName")}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-raised px-3 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
          />
          <button type="submit" className="h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink">
            {t("ctl.save")}
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setNaming(true)}
          className="min-h-11 w-full rounded-lg border border-dashed border-line text-sm text-muted hover:border-faint hover:text-ink"
        >
          {t(s.langColors ? "ctl.saveNewColours" : "ctl.saveNew", { suggested, px: s.fontSize })}
        </button>
      )}
      <div className="flex flex-wrap gap-2">
        {changed && (
          <button
            type="button"
            onClick={update}
            className="min-h-10 flex-1 rounded-lg bg-accent px-3 text-sm font-medium text-accent-ink"
            title={t("ctl.saveInto", { name: active!.name })}
          >
            {t("ctl.saveChanges", { name: active!.name })}
          </button>
        )}
        <button
          type="button"
          onClick={reset}
          className="min-h-10 flex-1 rounded-lg border border-line px-3 text-sm text-muted hover:border-faint hover:text-ink"
          title={t("ctl.resetTitle")}
        >
          {t("ctl.reset")}
        </button>
      </div>
    </div>
  );
}

/** Swipe-to-change-chapter setting and the floating ‹ › buttons. */
export function ChapterSwipeControl() {
  const { chapterSwipe, floatingNav, continuousScroll, continuousLibrary, autoStudied } = useSettings();
  // each side keeps its own choice: the Library's books flow as one long scroll by default
  const onLibrary = sideOfWork(useReaderState().ref.work) === "library"; // the side of the page being read (as the reader uses)
  const flow = onLibrary ? continuousLibrary : continuousScroll;
  const t = useT();
  const opts = [
    { id: "one" as const, label: t("ctl.oneFinger") },
    { id: "two" as const, label: t("ctl.twoFingers") },
    { id: "off" as const, label: t("ctl.off") },
  ];
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.swipe")}</h3>
      <div role="radiogroup" aria-label={t("ctl.swipe")} className="flex rounded-lg border border-line bg-raised p-0.5">
        {opts.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={chapterSwipe === o.id}
            onClick={() => updateSettings({ chapterSwipe: o.id })}
            className={`h-11 flex-1 rounded-md px-2 text-sm ${chapterSwipe === o.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-faint">
        {chapterSwipe === "off"
          ? t("ctl.swipeOffHint")
          : t(chapterSwipe === "two" ? "ctl.swipeTwoHint" : "ctl.swipeHint")}
      </p>
      <Switch
        checked={flow}
        onChange={(on) => updateSettings(onLibrary ? { continuousLibrary: on } : { continuousScroll: on })}
        label={onLibrary ? t("ctl.continuousLibrary") : t("ctl.continuous")}
        hint={onLibrary ? t("ctl.continuousLibraryHint") : t("ctl.continuousHint")}
      />
      {flow && (
        <Switch
          checked={autoStudied}
          onChange={(on) => updateSettings({ autoStudied: on })}
          label={t("ctl.autoStudied")}
          hint={t("ctl.autoStudiedHint")}
        />
      )}
      {/* Phones have the ‹ › in the pinned bar above the text; the floating pair is for wider screens. */}
      <div className="hidden desk:block">
        <Switch checked={floatingNav} onChange={(on) => updateSettings({ floatingNav: on })} label={t("ctl.floatingNav")} />
      </div>
    </div>
  );
}

/** Private mode (src/lib/privacy.ts): one switch that stops everything that would send data off the device. */
export function PrivacyControl({ heading = false }: { heading?: boolean }) {
  const { privateMode } = useSettings();
  const t = useT();
  return (
    <div className="space-y-2">
      {heading && <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.privacy")}</h3>}
      <Switch
        checked={privateMode}
        onChange={(on) => {
          updateSettings({ privateMode: on });
          if (on) disableDailyPush().catch(() => {}); // the daily verse notification stops too (push.ts)
        }}
        label={t("ctl.private")}
        hint={t("ctl.privateHint")}
      />
      <p className="text-xs text-faint">
        {t("ctl.privateNote")}
      </p>
    </div>
  );
}

/** Column width (Column view; separate value in phone landscape) or reading width (Stacked view). */
export function WidthControl() {
  const view = useViewMode();
  const s = useSettings();
  const landscape = useMediaQuery(PHONE_LANDSCAPE_QUERY, false);
  // One version in Column view on a computer: its one column is a reading width, like Stacked (my brother's ticket
  // ad620ded: the column slider did nothing there, the single column being at least 44rem wide)
  const { versions } = useReaderState();
  const { simple } = useMode();
  const wideScreen = useMediaQuery(WIDE_QUERY, true);
  const single = view === "column" && versions.length === 1 && wideScreen && !landscape;
  const t = useT();
  const column = view === "column" && !single;
  const key = column ? (landscape ? "colWidthLandscape" : "colWidth") : "stackWidth";
  const [min, max, auto] = column ? [COL_MIN, COL_MAX, landscape ? 14 : 17] : [STACK_MIN, STACK_MAX, 48];
  // On "Auto" the slider starts at the columns' real width (they fill the page), so the first move doesn't jump
  // (ticket 19916b22): measured from the reader's first column, in rem.
  // Kept in state and re-measured whenever the first column resizes: tapping Auto re-lays the columns AFTER this
  // render, so measuring during render read the old width and the slider only moved on a second tap.
  const [measured, setMeasured] = useState<number | null>(null);
  const isAuto = s[key] == null;
  useEffect(() => {
    if (!column || !isAuto) return;
    // The first column can re-mount (versions changed in the same sheet) or not exist yet: re-find it each time.
    let el: HTMLElement | null = null;
    let frame = 0;
    let tries = 0;
    const ro = new ResizeObserver(() => read());
    const read = () => {
      if (!el || !el.isConnected) {
        if (el) ro.unobserve(el);
        el = document.querySelector<HTMLElement>("[role=columnheader]");
        if (!el) {
          if (tries++ < 120) frame = requestAnimationFrame(read); // ~2 s, then the MutationObserver below takes over
          return;
        }
        ro.observe(el);
      }
      const w = el.getBoundingClientRect().width;
      if (w <= 0) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setMeasured(Math.round(w / rem));
    };
    read();
    const mo = new MutationObserver(() => {
      if (!el || !el.isConnected) {
        cancelAnimationFrame(frame);
        read();
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mo.disconnect();
    };
  }, [column, isAuto, landscape]);
  const value = s[key] ?? Math.min(max, Math.max(min, (column ? measured : null) ?? auto));
  // While dragging, the settings sheet turns see-through (except this slider) to preview the text behind.
  const peek = (on: boolean) => {
    if (on) document.documentElement.dataset.peek = "1";
    else delete document.documentElement.dataset.peek;
  };
  // Simple mode with its one version: the reading width is fixed (reader.tsx ColumnView), nothing to set.
  if (simple && versions.length <= 1) return null;
  return (
    <div className="peek-keep space-y-1">
      <div className="flex items-center justify-between">
        <label htmlFor="width-range" className="text-xs font-semibold uppercase tracking-wide text-faint">
          {column ? (landscape ? t("ctl.colWidthLandscape") : t("ctl.colWidth")) : t("ctl.readWidth")}
          <span className="ml-2 font-normal normal-case tracking-normal tabular-nums">
            {isAuto ? t("ctl.autoLower") : `${value} rem`}
          </span>
        </label>
        <button type="button" onClick={() => updateSettings({ [key]: null })} className="min-h-8 text-xs text-accent underline-offset-2 hover:underline">
          {t("ctl.auto")}
        </button>
      </div>
      <input
        id="width-range"
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => updateSettings({ [key]: Number(e.target.value) })}
        onPointerDown={() => peek(true)}
        onPointerUp={() => peek(false)}
        onPointerCancel={() => peek(false)}
        onTouchEnd={() => peek(false)}
        onBlur={() => peek(false)}
        className="h-11 w-full accent-[var(--accent)]"
      />
      <p className="text-[11px] text-faint">{t("ctl.dragPreview")}</p>
    </div>
  );
}

const ALIGNS: { id: TextAlign; label: MsgKey; lines: [number, number][] }[] = [
  { id: "start", label: "ctl.left", lines: [[4, 20], [4, 14], [4, 18], [4, 11]] },
  { id: "center", label: "ctl.center", lines: [[4, 20], [7, 17], [5, 19], [8, 16]] },
  { id: "end", label: "ctl.right", lines: [[4, 20], [10, 20], [6, 20], [13, 20]] },
  { id: "justify", label: "ctl.justified", lines: [[4, 20], [4, 20], [4, 20], [4, 13]] },
];

/** Verse text alignment: left, center, right or justified. */
export function AlignControl() {
  const { textAlign } = useSettings();
  const t = useT();
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.alignment")}</h3>
      <div role="radiogroup" aria-label={t("ctl.alignment")} className="flex rounded-lg border border-line bg-raised p-0.5">
        {ALIGNS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={textAlign === a.id}
            onClick={() => updateSettings({ textAlign: a.id })}
            title={t(a.label)}
            className={`flex h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] ${
              textAlign === a.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"
            }`}
          >
            <svg width={18} height={14} viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              {a.lines.map(([x1, x2], i) => (
                <path key={i} d={`M${x1} ${2 + i * 4.5}H${x2}`} />
              ))}
            </svg>
            {t(a.label)}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-faint">{t("ctl.rtlNote")}</p>
    </div>
  );
}

/**
 * A small button in the reading area's toolbar with a panel under it. Escape, a click outside or the
 * button closes it. The panel sits above the text (the toolbar is outside the scrolling text).
 */
export function ToolPopover({ label, title, icon, text, children, wide = false }: { label: string; title: string; icon: React.ReactNode; text?: string; children: React.ReactNode; wide?: boolean }) {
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
    <div ref={wrap} className="relative" data-no-swipe>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        title={title}
        className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-line px-2 text-sm desk:h-9 desk:min-w-9 ${open ? "bg-accent-soft text-accent" : "bg-raised text-muted hover:text-ink"}`}
      >
        {icon}
        {text && <span className="hidden 2xl:inline">{text}</span>}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={`absolute right-0 top-full z-40 mt-2 flex max-h-[calc(var(--app-h,100dvh)-10rem)] ${wide ? "w-96" : "w-80"} max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-line bg-panel text-left shadow-xl`}
        >
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">{children}</div>
          <span aria-hidden className="fade-edge fade-top" />
          <span aria-hidden className="fade-edge fade-bottom" />
        </div>
      )}
    </div>
  );
}

const AlignGlyph = ({ id }: { id: TextAlign }) => {
  const a = ALIGNS.find((x) => x.id === id) ?? ALIGNS[0];
  return (
    <svg width={18} height={14} viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      {a.lines.map(([x1, x2], i) => (
        <path key={i} d={`M${x1} ${2 + i * 4.5}H${x2}`} />
      ))}
    </svg>
  );
};

/** Reading toolbar: column width (Column view) or reading width (Stacked view). */
export function WidthButton() {
  const column = useViewMode() === "column";
  const { simple } = useMode();
  const one = useOneVersion();
  const t = useT();
  if (simple && one) return null;
  return (
    <ToolPopover label={column ? t("ctl.colWidth") : t("ctl.readWidth")} title={column ? t("ctl.colWidth") : t("ctl.readWidth")} text={t("ctl.width")} icon={<WidthIcon width={18} height={18} />}>
      <WidthControl />
    </ToolPopover>
  );
}

/** Reading toolbar: text alignment (the button shows the current one). */
export function AlignButton() {
  const { textAlign } = useSettings();
  const t = useT();
  const name = t(ALIGNS.find((a) => a.id === textAlign)?.label ?? "ctl.left");
  return (
    <ToolPopover label={t("ctl.alignmentIs", { name })} title={t("ctl.alignTitle")} text={t("ctl.align")} icon={<AlignGlyph id={textAlign} />}>
      <AlignControl />
    </ToolPopover>
  );
}

// (labels are i18n keys: Literata, Serif, Sans and Mono are typeface names and stay as they are)
const FONTS: { id: ReaderFont; label: MsgKey }[] = [
  { id: "reading", label: "ctl.fontDefault" },
  { id: "literata", label: "ctl.fontLiterata" },
  { id: "readable", label: "ctl.fontReadable" },
  { id: "serif", label: "ctl.fontSerif" },
  { id: "sans", label: "ctl.fontSans" },
  { id: "mono", label: "ctl.fontMono" },
];
const SPACINGS: { id: keyof typeof LINE_SPACINGS; label: MsgKey }[] = [
  { id: "tight", label: "ctl.tight" },
  { id: "normal", label: "ctl.normal" },
  { id: "loose", label: "ctl.loose" },
];
const CONTRASTS: { id: TextContrast; label: MsgKey }[] = [
  { id: "soft", label: "ctl.soft" },
  { id: "normal", label: "ctl.normal" },
  { id: "strong", label: "ctl.strong" },
];
const PARA_NAMES: MsgKey[] = ["ctl.tightest", "ctl.tight", "ctl.normal", "ctl.roomy", "ctl.roomiest"];
/** text-spacing.ts SPACING_NAMES, step by step ("Off", "A little", "More", "Most"). */
const SPACING_KEYS: MsgKey[] = ["ctl.off", "ctl.aLittle", "ctl.more", "ctl.most"];

/** A row of choices with one picked (font, line spacing, contrast). */
function Choices<T extends string | number>({ label, items, value, onPick, render }: { label: string; items: { id: T; label: string }[]; value: T; onPick: (id: T) => void; render?: (it: { id: T; label: string }) => React.ReactNode }) {
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{label}</h3>
      <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-lg border border-line bg-raised p-0.5">
        {items.map((it) => (
          <button
            key={String(it.id)}
            type="button"
            role="radio"
            aria-checked={value === it.id}
            onClick={() => onPick(it.id)}
            className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-xs ${
              value === it.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"
            }`}
          >
            {render ? render(it) : it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * How the reading text looks (hub 1e79e2c3, Nov 21): typeface, line spacing, space between verses and text
 * contrast. Shared by the desktop Text menu, the narrow-screen panel and the phone's Aa sheet.
 */
export function TypographyControls() {
  const { readerFont, lineSpacing, paraSpacing, textContrast } = useSettings();
  const spacing = (Object.keys(LINE_SPACINGS) as (keyof typeof LINE_SPACINGS)[]).find((k) => LINE_SPACINGS[k] === lineSpacing) ?? "normal";
  const at = PARA_SPACINGS.indexOf(paraSpacing as (typeof PARA_SPACINGS)[number]);
  const step = at < 0 ? PARA_SPACINGS.indexOf(1) : at;
  const setStep = (i: number) => updateSettings({ paraSpacing: PARA_SPACINGS[Math.max(0, Math.min(PARA_SPACINGS.length - 1, i))] });
  const t = useT();
  const tr = <T extends string>(list: { id: T; label: MsgKey }[]) => list.map((x) => ({ id: x.id, label: t(x.label) }));
  return (
    <>
      <Choices
        label={t("ctl.font")}
        items={tr(FONTS)}
        value={readerFont}
        onPick={(id) => updateSettings({ readerFont: id })}
        render={(it) => (
          <>
            {/* (Readable's sample is drawn in its own face only once picked, so the font file is fetched only then;
                until then the plain sans stands in, which it resembles) */}
            <span aria-hidden className="text-lg leading-none text-ink" style={{ fontFamily: it.id === "readable" && readerFont !== "readable" ? READER_FONTS.sans : READER_FONTS[it.id] }}>
              Aa
            </span>
            {it.label}
          </>
        )}
      />
      <Choices label={t("ctl.lineSpacing")} items={tr(SPACINGS)} value={spacing} onPick={(id) => updateSettings({ lineSpacing: LINE_SPACINGS[id] })} />
      <div className="space-y-1">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.paraSpace")}</h3>
        <div role="group" aria-label={t("ctl.paraSpace")} className="flex items-center rounded-lg border border-line bg-raised p-0.5">
          <button type="button" onClick={() => setStep(step - 1)} disabled={step <= 0} aria-label={t("ctl.paraLess")} className="flex h-11 w-12 items-center justify-center rounded-md text-lg text-muted hover:text-ink disabled:opacity-40">
            −
          </button>
          <span aria-live="polite" className="flex-1 text-center text-sm">
            {t(PARA_NAMES[step])}
          </span>
          <button type="button" onClick={() => setStep(step + 1)} disabled={step >= PARA_SPACINGS.length - 1} aria-label={t("ctl.paraMore")} className="flex h-11 w-12 items-center justify-center rounded-md text-lg text-muted hover:text-ink disabled:opacity-40">
            +
          </button>
        </div>
      </div>
      <Choices label={t("ctl.contrast")} items={tr(CONTRASTS)} value={textContrast} onPick={(id) => updateSettings({ textContrast: id })} />
    </>
  );
}

/**
 * Letter and word spacing (Dec 22, docs/psychology-for-people-and-ai.md rec. 10; text-spacing.ts): four steps each, off by
 * default, up to WCAG 1.4.12's values and a little past. In Settings > Reading (both modes); synced.
 * Dec 24 (reading access): an "Easier reading" switch first (the Readable font with a little more space, one tap);
 * Simple shows only the switch, Advanced the switch and the fine rows (text-spacing.ts spacingRowsShown).
 */
export function TextSpacingControls() {
  const { letterSpacing, wordSpacing, readerFont } = useSettings();
  const { simple } = useMode();
  const state = { readerFont, letterSpacing, wordSpacing };
  const t = useT();
  // (SPACING_NAMES are the English words, kept in step with SPACING_KEYS)
  const steps = (list: readonly number[]) => list.map((id, i) => ({ id, label: SPACING_KEYS[i] ? t(SPACING_KEYS[i]) : SPACING_NAMES[i] }));
  return (
    <>
      <Switch
        checked={isEasierReading(state)}
        onChange={(on) => updateSettings(easierReadingPatch(on))}
        label={t("ctl.easier")}
        hint={t("ctl.easierHint")}
      />
      {spacingRowsShown(simple, state) && (
        <>
          <Choices label={t("ctl.letterSpacing")} items={steps(LETTER_SPACINGS)} value={letterSpacing} onPick={(id) => updateSettings({ letterSpacing: id })} />
          <Choices label={t("ctl.wordSpacing")} items={steps(WORD_SPACINGS)} value={wordSpacing} onPick={(id) => updateSettings({ wordSpacing: id })} />
          {(letterSpacing > 0 || wordSpacing > 0) && (
            <p className="-mt-1 text-xs text-muted">{t("ctl.spacingNote")}</p>
          )}
        </>
      )}
    </>
  );
}

/** Zoom, kept low and explained: Text size is the one most readers want (UX study, Dec 15: two size controls confused). */
export function ZoomRow() {
  const t = useT();
  return (
    <div className="space-y-1 border-t border-line pt-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.zoom")}</h3>
        <ZoomControl />
      </div>
      <p className="text-xs text-faint">{t("ctl.zoomNote")}</p>
    </div>
  );
}

/**
 * Desktop reading toolbar: everything about how the text looks in one Aa menu (size, font, spacing, contrast,
 * alignment, reading levels, colours). Columns/stacked and width keep their own buttons.
 */
export function TextMenuButton() {
  const t = useT();
  return (
    <ToolPopover label={t("ctl.textMenu")} title={t("ctl.textMenu")} text={t("ctl.text")} wide icon={<span aria-hidden className="font-serif text-base font-semibold leading-none">Aa</span>}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.textSize")}</h3>
        <FontSizeControl />
      </div>
      <TypographyControls />
      <AlignControl />
      <LevelMarksControl />
      {/* the original-word numbers, one tap from the text in both modes (Dec 28; the "#" in a column's header too) */}
      <StrongsTextRow />
      <LanguageColors />
      <ZoomRow />
      <SpeedReadRow />
    </ToolPopover>
  );
}

/** Reading toolbar when the reading area is narrow: every text setting in one panel. */
export function TextSettingsButton() {
  const t = useT();
  return (
    <ToolPopover label={t("ctl.textSettings")} title={t("ctl.textSettingsTitle")} wide icon={<span aria-hidden className="font-serif text-base font-semibold leading-none">Aa</span>}>
      <ViewToggle full heading />
      {/* the width right under the layout (columns or stacked): like things together (hub 814f3560) */}
      <WidthControl />
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{t("ctl.textSize")}</h3>
        <FontSizeControl />
      </div>
      <TypographyControls />
      <AlignControl />
      <LevelMarksControl />
      {/* the original-word numbers, one tap from the text in both modes (Dec 28; the "#" in a column's header too) */}
      <StrongsTextRow />
      <LanguageColors />
      <ZoomRow />
      <SpeedReadRow />
    </ToolPopover>
  );
}

/** Reading toolbar: text and language colours. */
export function ColoursButton() {
  const { langColors } = useSettings();
  const t = useT();
  return (
    <ToolPopover label={t("ctl.colours")} title={langColors ? t("ctl.coloursOn") : t("ctl.colours")} text={t("ctl.coloursShort")} wide icon={<PaletteIcon width={18} height={18} className={langColors ? "text-accent" : ""} />}>
      <LanguageColors />
    </ToolPopover>
  );
}

/** Colour each language's text; each colour can be changed. */
export function LanguageColors() {
  const s = useSettings();
  const one = useOneVersion();
  const t = useT();
  const langName = useLangName();
  if (one) return null; // (colours tell columns apart: nothing to tell apart with one version)
  return (
    <div className="space-y-2">
      <Switch
        checked={s.langColors}
        onChange={(on) => updateSettings({ langColors: on })}
        label={t("ctl.colouredText")}
        hint={t("ctl.colouredTextHint")}
      />
      {/* (my brother, hub 449aef59: less to read) the versions on screen first; language colours folded below */}
      {s.langColors && (
        <div className="space-y-2">
          <SelectedVersionColors />
          <details className="rounded-lg border border-line">
            <summary className="flex min-h-10 cursor-pointer select-none items-center px-3 text-sm text-muted hover:text-ink">
              {t("ctl.byLanguage")}
            </summary>
            <p className="px-3 text-[11px] text-faint">{t("ctl.byLanguageNote")}</p>
            <div className="grid grid-cols-2 gap-1 p-1">
          {LANGUAGES.map((l) => {
            const color = s.palette[l.code] ?? DEFAULT_PALETTE[l.code] ?? "";
            return (
              <div key={l.code} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-raised">
                <ColorPicker
                  value={color}
                  label={t("ctl.colourOf", { name: langName(l.code, l.name) })}
                  onPick={(c) => updateSettings({ palette: { ...getSettings().palette, [l.code]: c } })}
                >
                  <span
                    className={`h-7 w-7 shrink-0 cursor-pointer rounded border border-line ${color ? "" : "bg-ink"}`}
                    style={{ background: color || undefined }}
                    title={color ? undefined : t("ctl.normalTextColour")}
                  />
                </ColorPicker>
                <span className="min-w-0 truncate" style={{ color: color || undefined }}>
                  {langName(l.code, l.name)}
                </span>
              </div>
            );
          })}
            </div>
          </details>
          <button
            type="button"
            onClick={() => updateSettings({ palette: {}, versionColors: {} })}
            className="min-h-10 w-full rounded-lg text-sm text-accent hover:bg-raised"
          >
            {t("ctl.resetColours")}
          </button>
        </div>
      )}
    </div>
  );
}

/** Version colours for the columns being read (also in the order list). */
function SelectedVersionColors() {
  const { versions } = useReaderState();
  const s = useSettings();
  const t = useT();
  return (
    <div className="space-y-1">
      <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-faint">{t("ctl.onScreen")}</p>
      <div className="grid grid-cols-2 gap-1">
        {versions.map((id) => {
          const v = getVersion(id);
          if (!v) return null;
          return (
            <div key={id} className="flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm hover:bg-raised">
              <VersionColorSwatch id={id} language={v.language} abbr={v.abbr} />
              <span className="min-w-0 flex-1 truncate" style={{ color: versionColor(s, v) }}>
                {v.abbr}
              </span>
              {s.versionColors[id] && (
                <button
                  type="button"
                  aria-label={t("ctl.useLangColourFor", { abbr: v.abbr })}
                  title={t("ctl.useLangColour")}
                  onClick={() => {
                    const next = { ...s.versionColors };
                    delete next[id];
                    updateSettings({ versionColors: next });
                  }}
                  className="flex h-9 w-7 items-center justify-center text-faint hover:text-ink"
                >
                  <CloseIcon width={14} height={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Greek and Hebrew texts are the originals: the choosers list them first, as one group (UX study, Dec 15). */
const ORIGINAL_LANGS = ["el", "he"];
const ORIGINALS_TITLE: MsgKey = "ctl.originals";

/**
 * Newcomer help in the picker (UX study, Dec 15): WEB is marked Recommended (the most readable modern public-domain
 * English Bible here), and the English Bible's versions are grouped Modern / Literal / Classic. Other works and
 * languages stay one flat list. Returns null when there's nothing to group.
 */
const RECOMMENDED_VERSIONS = new Set(["web"]);
const ENGLISH_GROUPS: [string, string[]][] = [
  ["Modern", ["web", "bsb", "bbe"]],
  ["Literal", ["ylt", "darby"]],
];
/** The group names' i18n keys (the English names stay the groups' React keys). */
const GROUP_KEYS: Record<string, MsgKey> = { Modern: "ctl.modern", Literal: "ctl.literal", Classic: "ctl.classic" };
function groupEnglish(vs: Version[], lang: string): { label: string; items: Version[] }[] | null {
  if (lang !== "en" || SITE_SIDE === "library" || !vs.length || vs[0].work !== "bible") return null;
  const used = new Set<string>();
  const out = ENGLISH_GROUPS.map(([label, ids]) => {
    const items = ids.map((id) => vs.find((v) => v.id === id)).filter((v): v is Version => !!v);
    items.forEach((v) => used.add(v.id));
    return { label, items };
  });
  out.push({ label: "Classic", items: vs.filter((v) => !used.has(v.id)) });
  return out.filter((g) => g.items.length);
}
function RecommendedTag({ id, work }: { id: string; work: string }) {
  const t = useT();
  if (work !== "bible" || !RECOMMENDED_VERSIONS.has(id) || SITE_SIDE === "library") return null;
  return <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 align-middle text-[11px] font-medium text-accent">{t("ctl.recommended")}</span>;
}
function GroupLabel({ label }: { label: string }) {
  const t = useT();
  return <h4 className="mb-0.5 mt-2 px-2 text-[11px] font-medium text-faint">{GROUP_KEYS[label] ? t(GROUP_KEYS[label]) : label}</h4>;
}

/** Choose which versions/languages appear as columns. Used in the desktop popover and the mobile sheet. */
export function VersionChooser() {
  const t = useT();
  return (
    <>
      {SITE_SIDE !== "library" && <p className="px-1 pb-2 text-xs text-faint">{t("ctl.freeOnly")}</p>}
      {useMode().simple ? <OneVersionChooser /> : <FullVersionChooser />}
    </>
  );
}

/**
 * Simple mode: pick the one version to read. The chosen one moves to the front of the saved versions (or joins them
 * at the front), so the others are still there, in their order, back in Advanced mode.
 */
function OneVersionChooser() {
  const { ref, versions, allVersions, setVersions } = useReaderState();
  const all = versionsForWork(ref.work);
  const current = versions[0];
  const originals = all.filter((v) => ORIGINAL_LANGS.includes(v.language));
  const t = useT();
  const langName = useLangName();
  const row = (v: (typeof all)[number]) => {
    const on = v.id === current;
    return (
      <button
        key={v.id}
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => !on && setVersions(pickOneVersion(allVersions, v.id))}
        className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-raised ${on ? "bg-accent-soft" : ""}`}
      >
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-accent bg-accent text-accent-ink" : "border-faint"}`}>
          {on && <CheckIcon width={12} height={12} strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-medium">{v.abbr}</span> <span className="text-muted">— {v.name}</span>
          <RecommendedTag id={v.id} work={v.work} />
        </span>
      </button>
    );
  };
  return (
    <div className="space-y-1" role="radiogroup" aria-label={t("ctl.version")}>
      {originals.length > 0 && (
        <section aria-label={t(ORIGINALS_TITLE)}>
          <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-faint">{t(ORIGINALS_TITLE)}</h3>
          {originals.map(row)}
        </section>
      )}
      {LANGUAGES.filter((lang) => !ORIGINAL_LANGS.includes(lang.code) && all.some((v) => v.language === lang.code)).map((lang) => (
        <section key={lang.code} aria-label={langName(lang.code, lang.name)}>
          <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-faint">{langName(lang.code, lang.name)}</h3>
          {(groupEnglish(all.filter((v) => v.language === lang.code), lang.code) ?? [{ label: "", items: all.filter((v) => v.language === lang.code) }]).map((g) => (
            <div key={g.label}>
              {g.label && <GroupLabel label={g.label} />}
              {g.items.map(row)}
            </div>
          ))}
        </section>
      ))}
      <SeveralVersionsRow />
    </div>
  );
}

/** Simple's picker is one-choice: a clear row (not a footnote) says where several translations live, and switches (UX study, Dec 15). */
function SeveralVersionsRow() {
  const [ask, setAsk] = useState(false);
  const t = useT();
  return (
    <div className="space-y-2 pt-2">
      <button
        type="button"
        aria-expanded={ask}
        onClick={() => setAsk((a) => !a)}
        className="flex min-h-12 w-full items-center gap-2 rounded-lg border border-line px-3 text-left text-sm hover:bg-raised"
      >
        <span className="min-w-0 flex-1">{t("ctl.severalRow")}</span>
        <AdvancedTag />
      </button>
      {ask && <AdvancedAsk onSwitch={() => setMode("advanced")} onCancel={() => setAsk(false)} />}
    </div>
  );
}

/** Simple or Advanced (src/lib/mode.ts): in Settings (Mode) and Display options; Home has its own switch. */
export function ModeControl() {
  const { mode } = useMode();
  const t = useT();
  return (
    <div className="space-y-1.5">
      <RadioPills
        label={t("ctl.mode")}
        value={mode}
        options={[
          ["simple", t("ctl.simple")],
          ["advanced", t("ctl.advanced")],
        ]}
        onPick={setMode}
        className="grid-cols-2"
      />
      <p className="px-1 text-xs text-faint">
        {mode === "simple"
          ? t("ctl.simpleHint")
          : t("ctl.advancedHint")}
      </p>
      {/* what Advanced adds, in plain words (UX study, Dec 15: "shows everything again" told newcomers nothing) */}
      {mode === "simple" && (
        <ul className="list-disc space-y-0.5 pl-6 pr-1 text-xs text-faint">
          <li>{t("ctl.adv1")}</li>
          <li>{t("ctl.adv2")}</li>
          <li>{t("ctl.adv3")}</li>
          <li>{t("ctl.adv4")}</li>
        </ul>
      )}
      <OpenOnControl />
    </div>
  );
}

/**
 * "Open on" (Dec 1): what the site's address ("/", and the installed app) opens: Home, or the chapter left off at.
 * Unset, it follows the mode (Simple: Home; Advanced: where I left off; simple-home.ts effectiveOpenOn); picking one
 * keeps it whatever the mode. Per device.
 */
function OpenOnControl() {
  const { mode } = useMode();
  const { openOn } = useSettings();
  const on = effectiveOpenOn(openOn, mode);
  const id = useId();
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
      <span id={id} className="text-sm font-medium">
        {t("ctl.openOn")}
      </span>
      <RadioPills
        labelledBy={id}
        value={on}
        options={[
          ["home", t("ctl.home")],
          ["resume", t("ctl.resume")],
        ]}
        onPick={(v) => {
          if (v !== on) updateSettings({ openOn: v });
        }}
        className="grid-cols-2"
      />
    </div>
  );
}

/** The looks' names and hints (palette.ts PALETTE_PREVIEW has the English) and the accents' names (ACCENT_NAMES). */
const PALETTE_KEYS: Record<UiPalette, { name: MsgKey; hint: MsgKey }> = {
  warm: { name: "ctl.pal.warm", hint: "ctl.pal.warmHint" },
  calm: { name: "ctl.pal.calm", hint: "ctl.pal.calmHint" },
  classic: { name: "ctl.pal.classic", hint: "ctl.pal.classicHint" },
  sepia: { name: "ctl.pal.sepia", hint: "ctl.pal.sepiaHint" },
  night: { name: "ctl.pal.night", hint: "ctl.pal.nightHint" },
  olive: { name: "ctl.pal.olive", hint: "ctl.pal.oliveHint" },
  seashell: { name: "ctl.pal.seashell", hint: "ctl.pal.seashellHint" },
  custom: { name: "ctl.pal.custom", hint: "ctl.pal.customHint" },
};
const ACCENT_KEYS: Record<UiAccent, MsgKey> = { auto: "ctl.auto", teal: "ctl.acc.teal", indigo: "ctl.acc.indigo", wine: "ctl.acc.wine", forest: "ctl.acc.forest", amber: "ctl.acc.amber", slate: "ctl.acc.slate" };

/** A palette's tiny preview (palette.ts PALETTE_PREVIEW): its page colour, its accent and two tradition dots, light or
 * dark as the site shows now. Fixed colours, so each swatch shows its own palette whatever is in use. */
export function PaletteSwatch({ p }: { p: UiPalette }) {
  const { customPalette } = useSettings();
  // Custom shows the reader's own colours once saved (page, button, highlight, card), with a pencil badge
  const own = p === "custom" && customPalette;
  const { light, dark } = own
    ? { light: [customPalette.light.paper, customPalette.light.accent, customPalette.light.glow, customPalette.light.panel], dark: [customPalette.dark.paper, customPalette.dark.accent, customPalette.dark.glow, customPalette.dark.panel] }
    : PALETTE_PREVIEW[p];
  const box = (c: readonly string[], cls: string) => (
    <span aria-hidden="true" className={`${cls} relative h-7 w-14 shrink-0 items-center justify-center gap-1 rounded-md ring-1 ring-line`} style={{ background: c[0] }}>
      <span className="h-2.5 w-4 rounded-full" style={{ background: c[1] }} />
      <span className="h-2 w-2 rounded-full" style={{ background: c[2] }} />
      <span className="h-2 w-2 rounded-full" style={{ background: c[3] }} />
      {p === "custom" && (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-paper ring-1 ring-paper">
          <PencilIcon width={10} height={10} strokeWidth={2.4} />
        </span>
      )}
    </span>
  );
  return (
    <>
      {box(light, "flex dark:hidden")}
      {box(dark, "hidden dark:flex")}
    </>
  );
}

/** The six main looks (palette.ts MAIN_PALETTES: Warm, Calm, Sepia, Night, Olive Umber, Seashell) as swatch buttons
 * (RadioPills: one tab stop, arrow keys). A pick shows at once. Classic and Custom are not on this row: they live under
 * "Customize" (CustomizeColours below). Three to a row in a narrow panel, all six in one row where there is room (a
 * container query). */
export function ColourSwatches({ labelledBy, hint = false, moreLink = false }: { labelledBy: string; hint?: boolean; moreLink?: boolean }) {
  const { uiPalette, theme } = useSettings();
  const osDark = useMediaQuery("(prefers-color-scheme: dark)");
  const dark = themeIsDark(theme, osDark, uiPalette);
  const night = paletteForcesDark(uiPalette);
  const t = useT();
  const name = t(PALETTE_KEYS[uiPalette].name);
  // Tapping the look you already have flips light/dark (the owner's idea). From Auto, the first flip is the explicit
  // opposite of what is showing now, not back to Auto. Night is always dark, so it only says so.
  const pick = (p: UiPalette) => {
    if (p !== uiPalette) return setPalette(p);
    if (night) return toast(tNow("ctl.nightAlways"));
    updateSettings({ theme: dark ? "light" : "dark" });
    toast(tNow(dark ? "ctl.lightOn" : "ctl.darkOn")); // (the toast is a polite live region, so screen readers hear it)
  };
  return (
    <div className="@container">
    <RadioPills
      labelledBy={labelledBy}
      value={uiPalette}
      options={MAIN_PALETTES.map(
        (p) =>
          [
            p,
            <span key={p} className="flex flex-col items-center gap-1 py-1.5">
              <PaletteSwatch p={p} />
              {t(PALETTE_KEYS[p].name)}
              {/* the mode now showing, on the chosen card only (aria-hidden: the hint line says it in words) */}
              {p === uiPalette && (
                <span aria-hidden="true" className="absolute right-1 top-1 text-muted">
                  {dark ? <MoonIcon width={12} height={12} /> : <SunIcon width={12} height={12} />}
                </span>
              )}
            </span>,
          ] as const,
      )}
      onPick={pick}
      className="grid-cols-3 @[30rem]:grid-cols-6"
      pillClassName="relative min-h-11 px-1 text-sm"
    />
    {hint && (
      <p className="px-1 pt-1.5 text-xs text-faint">
        {night ? t("ctl.nightHint") : t(dark ? "ctl.lookDark" : "ctl.lookLight", { name })}
      </p>
    )}
    {moreLink && (
      <button type="button" onClick={() => openSettings("reading")} className="flex min-h-11 items-center px-1 text-sm font-medium text-accent underline-offset-2 hover:underline">
        {t("ctl.moreColourOptions")}
      </button>
    )}
    </div>
  );
}

/** Custom (and Classic, for a reader who has it saved) as swatch cards inside Customize. Custom switches at once when it
 * has saved colours (tapping it again, or "Edit colours", opens its editor, custom-colours.tsx); with none saved it
 * opens the editor, and is chosen when the editor saves. */
function OwnColourSwatches({ labelledBy }: { labelledBy: string }) {
  const { uiPalette, customPalette } = useSettings();
  const own: UiPalette[] = uiPalette === "classic" ? ["classic", "custom"] : ["custom"];
  const t = useT();
  return (
    <div className="@container">
      <RadioPills
        labelledBy={labelledBy}
        value={uiPalette}
        options={own.map(
          (p) =>
            [
              p,
              <span key={p} className="flex flex-col items-center gap-1 py-1.5">
                <PaletteSwatch p={p} />
                {t(PALETTE_KEYS[p].name)}
              </span>,
            ] as const,
        )}
        onPick={(p) => (p === "custom" && (!customPalette || uiPalette === "custom") ? openCustomColours() : setPalette(p))}
        className="grid-cols-3 @[30rem]:grid-cols-6"
        pillClassName="min-h-11 px-1 text-sm"
      />
    </div>
  );
}

/** An accent's dot: its light colour on a light page, its dark one on a dark page. */
function AccentDot({ a }: { a: Exclude<UiAccent, "auto"> }) {
  const { light, dark } = ACCENT_SWATCH[a];
  const t = useT();
  return (
    <>
      <span aria-hidden="true" className="block h-6 w-6 rounded-full ring-1 ring-line dark:hidden" style={{ background: light }} />
      <span aria-hidden="true" className="hidden h-6 w-6 rounded-full ring-1 ring-line dark:block" style={{ background: dark }} />
      <span className="sr-only">{t(ACCENT_KEYS[a])}</span>
    </>
  );
}

/**
 * Accent (Dec 2, palette.ts): Auto (the look's own) or one of six action colours, as a quiet row of dots (RadioPills:
 * one tab stop, arrow keys; every target at least 44px). Four to a row in a narrow panel, all seven where there is room.
 */
export function AccentSwatches({ labelledBy }: { labelledBy: string }) {
  const { uiAccent } = useSettings();
  const t = useT();
  return (
    <div className="@container">
      <RadioPills
        labelledBy={labelledBy}
        value={uiAccent}
        options={UI_ACCENTS.map((a) => [a, a === "auto" ? <span key={a}>{t("ctl.auto")}</span> : <AccentDot key={a} a={a} />] as const)}
        onPick={setAccent}
        className="grid-cols-4 @[22rem]:grid-cols-7"
        pillClassName="flex min-h-11 min-w-11 items-center justify-center text-xs"
      />
    </div>
  );
}

/** "Colours" (Dec 1, src/lib/palette.ts): in Settings (Reading) and Display options. Per device. */
export function ColoursControl({ showLabel = true }: { showLabel?: boolean }) {
  const { uiPalette, uiAccent, theme } = useSettings();
  const id = useId();
  const accentId = useId();
  const lightId = useId();
  const customizeId = useId();
  const ownId = useId();
  // Customize starts open when a reader has Custom, Classic or an accent; their own tap wins from then on
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const customizeOpen = userOpen ?? (uiPalette === "custom" || uiPalette === "classic" || uiAccent !== "auto");
  const night = paletteForcesDark(uiPalette);
  const t = useT();
  return (
    <div className="space-y-1.5">
      <span id={id} className={showLabel ? "block text-sm font-medium" : "sr-only"}>
        {t("ctl.coloursDark")}
      </span>
      {/* light or dark here too, so every colour choice is in one place (my brother, hub e3012803) */}
      <div className="space-y-1">
        <span id={lightId} className="block px-1 text-xs font-medium text-muted">
          {night ? t("ctl.nightAria") : t("ctl.lightOrDark")}
        </span>
        {!night && (
          <RadioPills
            labelledBy={lightId}
            value={theme}
            options={[
              ["light", t("ctl.light")],
              ["dark", t("ctl.dark")],
              ["system", t("ctl.auto")],
            ]}
            onPick={(th) => updateSettings({ theme: th })}
            className="grid-cols-3"
            pillClassName="min-h-9 px-2 text-sm"
          />
        )}
      </div>
      <ColourSwatches labelledBy={id} hint />
      <p className="px-1 text-xs text-faint">{uiPalette === "custom" ? t("ctl.ownColoursDot") : `${t(PALETTE_KEYS[uiPalette].hint)}.`}</p>
      {/* Accent and Custom (and Classic, when saved) under one disclosure; open to start with when one is in use */}
      <button
        type="button"
        aria-expanded={customizeOpen}
        aria-controls={customizeId}
        onClick={() => setUserOpen(!customizeOpen)}
        className="flex min-h-11 items-center gap-1 px-1 text-sm font-medium text-accent underline-offset-2 hover:underline"
      >
        <span aria-hidden="true" className="inline-block w-3 text-xs">
          {customizeOpen ? "\u25BE" : "\u25B8"}
        </span>
        {t("ctl.customize")}
      </button>
      {customizeOpen && (
        <div id={customizeId} className="space-y-1.5">
          <div className="space-y-1">
            <span id={ownId} className="block px-1 text-xs font-medium text-muted">
              {t("ctl.ownColours")}
            </span>
            <OwnColourSwatches labelledBy={ownId} />
          </div>
          {uiPalette === "custom" ? (
            <div className="flex flex-wrap items-center gap-x-2 px-1">
              <button type="button" onClick={openCustomColours} className="flex min-h-11 items-center gap-1 text-sm font-medium text-accent underline-offset-2 hover:underline">
                <PencilIcon width={14} height={14} /> {t("ctl.editColours")}
              </button>
            </div>
          ) : (
            /* (Custom has no Accent row: its accent is one of its own picks) */
            <div className="space-y-1 pt-1">
              <span id={accentId} className="block px-1 text-xs font-medium text-muted">
                {uiAccent === "auto" ? t("ctl.accentAuto") : t("ctl.accentIs", { name: t(ACCENT_KEYS[uiAccent]) })}
              </span>
              <AccentSwatches labelledBy={accentId} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A small radio group of pills: one tab stop (the chosen pill), arrow keys move the choice and the focus.
 * An option's content can be more than text (the Colours swatches); `pillClassName` replaces the pills' size.
 */
export function RadioPills<T extends string>({
  label,
  labelledBy,
  value,
  options,
  onPick,
  className = "",
  pillClassName = "min-h-10 px-2 text-sm",
}: {
  label?: string;
  labelledBy?: string;
  value: T;
  options: readonly (readonly [T, React.ReactNode])[];
  onPick: (v: T) => void;
  className?: string;
  pillClassName?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = Math.max(0, options.findIndex(([v]) => v === value));
  const move = (to: number) => {
    const n = (to + options.length) % options.length;
    onPick(options[n][0]);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} aria-labelledby={labelledBy} className={`grid gap-1 rounded-xl border border-line bg-raised p-1 ${className}`}>
      {options.map(([v, text], i) => (
        <button
          key={v}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === v}
          tabIndex={i === at ? 0 : -1}
          onClick={() => onPick(v)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") move(i + 1);
            else if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(i - 1);
            else return;
            e.preventDefault();
          }}
          className={`${pillClassName} rounded-lg ${value === v ? "bg-panel font-semibold text-ink shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function FullVersionChooser() {
  const { ref, versions, setVersions } = useReaderState();
  const all = versionsForWork(ref.work);
  const selected = new Set(versions);
  const lastOne = versions.length <= 1;
  const t = useT();
  const langName = useLangName();
  const toggle = (id: string, on: boolean) => {
    // New versions are added at the end; removing keeps the order of the rest.
    // (keepSaved: on an address with one version, the saved ones aren't replaced; lib/mode-versions.ts)
    setVersions(on ? [...versions, id] : versions.filter((v) => v !== id), { keepSaved: true });
  };

  return (
    <div className="space-y-4">
      <OrderList versions={versions} setVersions={setVersions} />
      {/* Languages this book has, together at the top; the rest fold into one "coming soon" line (ticket 8ff7bbd1). */}
      {all.some((v) => ORIGINAL_LANGS.includes(v.language)) && (
        <section aria-label={t(ORIGINALS_TITLE)}>
          <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-faint">{t(ORIGINALS_TITLE)}</h3>
          {all
            .filter((v) => ORIGINAL_LANGS.includes(v.language))
            .map((v) => (
              <VersionRow key={v.id} v={v} checked={selected.has(v.id)} onChange={(c) => toggle(v.id, c)} disableUncheck={lastOne} />
            ))}
        </section>
      )}
      {LANGUAGES.filter((lang) => !ORIGINAL_LANGS.includes(lang.code) && all.some((v) => v.language === lang.code)).map((lang) => {
        const vs = all.filter((v) => v.language === lang.code);
        const isBase = lang.code === "en";
        return (
          <section key={lang.code} aria-label={langName(lang.code, lang.name)}>
            <h3 className="mb-1 flex items-baseline gap-2 px-2 text-xs font-semibold uppercase tracking-wide text-faint">
              {langName(lang.code, lang.name)}
              {lang.native.toLowerCase() !== langName(lang.code, lang.name).toLowerCase() && (
                <span lang={lang.code} dir={lang.dir} className="font-normal normal-case tracking-normal">
                  {lang.native}
                </span>
              )}
              {isBase && <span className="font-normal normal-case tracking-normal">· {t("ctl.baseLanguage")}</span>}
            </h3>
            {(groupEnglish(vs, lang.code) ?? [{ label: "", items: vs }]).map((g) => (
              <div key={g.label}>
                {g.label && <GroupLabel label={g.label} />}
                {g.items.map((v) => (
                  <VersionRow key={v.id} v={v} checked={selected.has(v.id)} onChange={(c) => toggle(v.id, c)} disableUncheck={lastOne} />
                ))}
              </div>
            ))}
          </section>
        );
      })}
      {(() => {
        const soon = LANGUAGES.filter((lang) => !all.some((v) => v.language === lang.code));
        if (!soon.length) return null;
        return (
          <details className="px-2 text-xs text-faint">
            <summary className="cursor-pointer select-none py-1 hover:text-muted">
              {plural(t, "ctl.notYet", soon.length)}
            </summary>
            <p className="pt-1 leading-relaxed">{soon.map((l) => langName(l.code, l.name)).join(" · ")}</p>
          </details>
        );
      })()}
    </div>
  );
}
