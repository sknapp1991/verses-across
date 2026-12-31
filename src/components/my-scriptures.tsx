"use client";
/**
 * My scriptures (Simple mode refinement, phase 2, Skylar Dec 1): the reader picks which traditions show. The rules are
 * in src/lib/my-scriptures.ts (checked by scripts/test-simple-mode.mts); this file has the catalog side and the
 * pieces on screen:
 *  - ScripturePicker: the faith traditions as chips (Everything first), philosophy, mythology and more in a row of their
 *    own, and each chosen tradition's own step (Christianity: which Bible + add-ons; Hinduism: Gita + Shruti, epics...);
 *  - ScripturesCard: Home's one-time inline card in Simple for new readers (never a modal; at most one Home visit);
 *  - ShowingLine: "Showing: Christianity · Edit" at the top of the menu's Scriptures list (Edit opens the picker in place).
 * Settings has the same picker (settings-panel.tsx).
 *
 * Library Across: hidden. Its four top shelves (Literature, Fiction, Freethought, Psychology) are too few to need a
 * filter, and a "My shelves" version would be a different feature; the setting is kept but has no effect there.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { scriptureShelves } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { getSettings, setScriptureScope, updateSettings, useSettings } from "@/lib/settings";
import { BASES, PRESETS, addonsFor, applyOption, cleanOff, effectiveChoice, effectiveOff, hasStep, offIn, optionOf, optionsFor, pickerRows, scopeName, showingFull, showingLabel, tapAddon, toggleChoice, type Scope } from "@/lib/my-scriptures";
import { setBibleCanon } from "./bible-canon";
import { traditionTag } from "@/lib/palette";
import { CheckIcon, CloseIcon } from "./icons";
import { StartHereLink } from "./start-here";
import { useT } from "@/i18n/use-t";

/** My scriptures is a Verses Across feature (see above). */
export const MY_SCRIPTURES_ON = SITE_SIDE === "scriptures";

/** The traditions on offer: the scripture shelves, in the catalog's (and the menu's) order. */
export const TRADITION_LIST: { id: string; name: string }[] = scriptureShelves.map((r) => ({ id: r.id, name: r.name }));
export const TRADITION_IDS = TRADITION_LIST.map((t) => t.id);
const NAMES = new Map(TRADITION_LIST.map((t) => [t.id, t.name]));
export const traditionName = (id: string) => NAMES.get(id);

/** The traditions each work is shelved under (1 Enoch is on two). */
const WORK_RELIGIONS = new Map<string, string[]>();
for (const r of scriptureShelves)
  for (const c of r.collections)
    for (const it of c.items)
      if (it.work) {
        const list = WORK_RELIGIONS.get(it.work) ?? [];
        if (!list.includes(r.id)) list.push(r.id);
        WORK_RELIGIONS.set(it.work, list);
      }
export const religionsOfWork = (work: string): readonly string[] => WORK_RELIGIONS.get(work) ?? [];

/** The reader's choice, as it applies (empty = everything; always empty on Library Across). Outside React. */
export const getMyScriptures = (): string[] => (MY_SCRIPTURES_ON ? effectiveChoice(getSettings().myScriptures, TRADITION_IDS) : []);
/** The reader's choice, as it applies (empty = everything; always empty on Library Across). */
export function useMyScriptures(): string[] {
  const { myScriptures } = useSettings();
  return useMemo(() => (MY_SCRIPTURES_ON ? effectiveChoice(myScriptures, TRADITION_IDS) : []), [myScriptures]);
}

/** The add-ons that are off, as they apply (empty with no tradition chosen; always empty on Library Across). Outside React. */
export const getAddonsOff = (): string[] => (MY_SCRIPTURES_ON ? effectiveOff(getMyScriptures(), getSettings().addonsOff) : []);
/** The add-ons that are off, as they apply (the menu narrows its shelves by these). */
export function useAddonsOff(): string[] {
  const { myScriptures, addonsOff } = useSettings();
  return useMemo(() => (MY_SCRIPTURES_ON ? effectiveOff(effectiveChoice(myScriptures, TRADITION_IDS), addonsOff) : []), [myScriptures, addonsOff]);
}
/** The saved choice as the picker edits it (the add-ons kept even while no tradition is picked). */
export function useScope(): Scope {
  const trads = useMyScriptures();
  const { addonsOff } = useSettings();
  return useMemo(() => ({ trads, off: cleanOff(addonsOff) }), [trads, addonsOff]);
}
/**
 * Saves a choice: the traditions and add-ons at once; a Bible choice also sets the Bible canon (bible-canon.tsx), only
 * while Christianity is in the choice (or everything is). `asked`: whether this answers Home's one-time card (the card
 * itself saves each tap with false, so it stays up while the reader picks).
 */
export function saveScope(s: Scope, asked = true) {
  setScriptureScope(s.trads, s.off, asked);
  if (s.canon && (!s.trads.length || s.trads.includes("christianity"))) setBibleCanon(s.canon);
}

/**
 * What would you like to read? (picker redesign, Skylar Dec 31: every faith on the same footing.) Everything (no
 * filter) on its own above; row one: the faith traditions as chips, in the menu's order; row two, apart: philosophy, mythology and the rest (never called
 * scripture). A chip only picks or drops its tradition. Picking one that has choices of its own opens its step right
 * under its row (Christianity: which Bible, then the add-ons; Hinduism: the Gita, then Shruti, the epics...); a
 * chosen tradition's step folds to one line ("Christianity · Protestant Bible") that opens it again (focus follows: the
 * step's heading, then the line again on Close). One step is open at a time, so a phone scrolls little. The line at
 * the end names the whole choice. `value` / `onChange`: the choice being made (every caller saves each tap at once).
 * Nothing picked = everything.
 */
export function ScripturePicker({ value, onChange, labelledBy }: { value: Scope; onChange: (next: Scope) => void; labelledBy?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  // focus after a folded line and its step swap places (the step's heading, or back to the line on Close)
  const focusTo = useRef<string | null>(null);
  const setFocusTo = (sel: string) => (focusTo.current = sel);
  const rootRef = useRef<HTMLDivElement>(null);
  // (after the render that swapped them)
  useEffect(() => {
    if (!focusTo.current) return;
    rootRef.current?.querySelector<HTMLElement>(focusTo.current)?.focus();
    focusTo.current = null;
  });
  const ids = useId();
  const everything = PRESETS.find((p) => p.id === "everything")!.scope;
  const tap = (id: string) => {
    const was = value.trads.includes(id);
    onChange({ ...value, trads: toggleChoice(value.trads, id) });
    if (!was && hasStep(id)) setOpen(id);
    else if (was && open === id) setOpen(null);
  };
  const chip = (id: string) => {
    const on = value.trads.includes(id);
    return (
      <button
        key={id}
        type="button"
        aria-pressed={on}
        data-trad={id}
        onClick={() => tap(id)}
        title={SHORT.has(id) ? traditionName(id) : undefined}
        className={`flex min-h-11 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-left text-sm ${
          on ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line bg-raised text-muted hover:border-faint hover:text-ink"
        }`}
      >
        {traditionTag(id) && (
          <span className="trad-tag" aria-hidden="true">
            {traditionTag(id)}
          </span>
        )}
        {/* (the catalog's short name, so a phone's rows stay few: "Taoism & Folk"; the full name for screen readers) */}
        <span aria-hidden={SHORT.has(id) || undefined}>{SHORT.get(id) ?? traditionName(id)}</span>
        {SHORT.has(id) && <span className="sr-only">{traditionName(id)}</span>}
        {on && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
      </button>
    );
  };
  // the steps of a row's chosen traditions, right under that row
  const steps = (row: readonly string[]) =>
    row
      .filter((id) => value.trads.includes(id) && hasStep(id))
      .map((id) =>
        open === id ? (
          <TraditionStep
            key={id}
            trad={id}
            value={value}
            onChange={onChange}
            onClose={() => {
              setOpen(null);
              setFocusTo(`[data-fold="${id}"]`);
            }}
          />
        ) : (
          <button
            key={id}
            type="button"
            aria-expanded={false}
            data-fold={id}
            onClick={() => {
              setOpen(id);
              setFocusTo(`[data-step-heading="${id}"]`);
            }}
            className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-line bg-raised px-3 py-1.5 text-left text-sm text-ink hover:border-faint"
          >
            <span className="min-w-0 flex-1 truncate">
              <span className="font-semibold">{traditionName(id)}</span>
              <span className="text-muted"> · {foldDetail(id, value.off)}</span>
            </span>
            <span className="shrink-0 text-xs font-medium text-accent-text">Choose ▾</span>
          </button>
        ),
      );
  return (
    <div ref={rootRef} role="group" aria-labelledby={labelledBy} className="space-y-3">
      {/* Everything: no filter, apart from both rows */}
      <button
        type="button"
        aria-pressed={!value.trads.length}
        data-preset="everything"
        onClick={() => {
          onChange(everything);
          setOpen(null);
        }}
        className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-1 text-left text-sm ${
          !value.trads.length ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line bg-raised text-muted hover:border-faint hover:text-ink"
        }`}
      >
        <span>Everything (no filter)</span>
        {!value.trads.length && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
      </button>
      <div role="group" aria-labelledby={`${ids}-faiths`}>
        <h3 id={`${ids}-faiths`} className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-faint">
          Faith traditions
        </h3>
        <div className="flex flex-wrap gap-2">{ROWS.faiths.map(chip)}</div>
      </div>
      {steps(ROWS.faiths)}
      {ROWS.more.length > 0 && (
        <div role="group" aria-labelledby={`${ids}-more`}>
          <h3 id={`${ids}-more`} className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-faint">
            Philosophy, mythology &amp; more
          </h3>
          <div className="flex flex-wrap gap-2">{ROWS.more.map(chip)}</div>
        </div>
      )}
      {steps(ROWS.more)}
      <p className="text-sm text-ink" aria-live="polite">
        <span className="text-muted">Showing: </span>
        {showingFull(value.trads, traditionName, "Everything", value.off)}
      </p>
      <p className="text-xs text-faint">Everything stays one tap away: search still finds it all, and the menu has a Show all row.</p>
    </div>
  );
}

/** The picker's rows (my-scriptures.ts pickerRows): the faith traditions, then philosophy, mythology and more. */
const ROWS = pickerRows(TRADITION_IDS);
/** A folded step's line after the tradition's name: "All of Hinduism", "Protestant Bible", "without Epics" (never the name twice). */
function foldDetail(trad: string, off: readonly string[]): string {
  const name = traditionName(trad) ?? trad;
  if (!offIn(trad, off).length) return `All of ${name}`;
  const full = scopeName(trad, off, traditionName, true) ?? name;
  return full.startsWith(`${name} (`) ? full.slice(name.length + 2, -1) : full;
}

/** The catalog's short names, for the chips. */
const SHORT = new Map(scriptureShelves.filter((r) => r.short).map((r) => [r.id, r.short as string]));

/**
 * One tradition's own choices, under its row: its one-tap choices when it has several (Christianity's Bibles, with
 * "All of Christianity"), what it always shows, and its add-ons (behind "Choose books yourself" when there are one-tap
 * choices and one of them is picked, so the step stays short). A tradition with no base (African & Diaspora,
 * Indigenous) lists its parts to pick from, at least one on.
 */
function TraditionStep({ trad, value, onChange, onClose }: { trad: string; value: Scope; onChange: (next: Scope) => void; onClose: () => void }) {
  const name = traditionName(trad) ?? trad;
  const options = optionsFor(trad);
  const picked = optionOf(trad, value.off);
  const [fine, setFine] = useState(false);
  const base = BASES[trad];
  const showAddons = options.length < 2 || fine || picked === undefined;
  return (
    <div role="group" aria-label={`${name}: what to include`} data-step={trad} className="space-y-1.5 rounded-xl border border-line bg-raised p-2.5">
      <div className="flex items-center gap-2">
        <h4 tabIndex={-1} data-step-heading={trad} className="min-w-0 flex-1 text-xs font-semibold uppercase tracking-wide text-faint outline-none">
          {name}: what to include
        </h4>
        <button type="button" aria-expanded onClick={onClose} className="-my-1 flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-medium text-accent-text hover:bg-panel">
          Close
        </button>
      </div>
      {options.length >= 2 && (
        <div className="flex flex-wrap gap-2">
          {[...options.map((p) => ({ id: p.id, label: p.short })), { id: "all", label: `All of ${name}` }].map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={picked === o.id}
              data-option={o.id}
              onClick={() => onChange(applyOption(value, trad, o.id))}
              className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1 text-left text-sm ${
                picked === o.id ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line bg-panel text-muted hover:border-faint hover:text-ink"
              }`}
            >
              {o.label}
              {picked === o.id && <CheckIcon width={14} height={14} className="shrink-0 text-accent" aria-hidden />}
            </button>
          ))}
        </div>
      )}
      {options.length >= 2 && picked && options.find((p) => p.id === picked) && <p className="text-xs text-muted">{options.find((p) => p.id === picked)!.hint}</p>}
      {/* the base is always there: the Bible, the Tanakh, the Qur'an, the Gita... (a one-tap choice's hint says it already) */}
      {!showAddons ? null : base ? (
        <p className="text-sm text-muted">
          {base.label} <span className="text-faint">(always)</span>
        </p>
      ) : (
        <p className="text-sm text-muted">Pick one or more:</p>
      )}
      {!showAddons ? (
        <button type="button" aria-expanded={false} onClick={() => setFine(true)} className="flex min-h-11 items-center rounded-lg px-1 text-sm font-medium text-accent-text hover:bg-panel">
          Choose books yourself ▾
        </button>
      ) : (
        addonsFor(trad).map((a) => {
          const on = !value.off.includes(a.id);
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={on}
              data-addon={a.id}
              onClick={() => onChange({ ...value, off: tapAddon(value.off, a.id) })}
              className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-sm ${on ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:border-faint hover:text-ink"}`}
            >
              <span className="min-w-0 flex-1">
                <span className={on ? "font-semibold" : ""}>
                  {base ? "+ " : ""}
                  {a.label}
                </span>
                <span className="block text-xs text-muted">{a.hint}</span>
              </span>
              {on && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
            </button>
          );
        })
      )}
    </div>
  );
}

/** The picker as a setting (Settings; the menu's Edit): every tap is saved at once. */
export function MyScripturesControl() {
  const scope = useScope();
  const id = useId();
  return (
    <div className="space-y-2">
      <p id={id} className="text-sm text-muted">
        What would you like to read? Pick the traditions you read, then choose which of their books show. The menu,
        Home, the verse of the day, themes and search follow it. Search still finds everything.
      </p>
      <ScripturePicker value={scope} onChange={saveScope} labelledBy={id} />
    </div>
  );
}

let cardsUp = 0;
/**
 * Home's one-time card (Simple, new readers; my-scriptures.ts homeNote decides). Inline, never a modal. Each tap is
 * saved at once; Done closes the card (none picked = everything); ✕ skips. Once shown, leaving Home counts
 * as answered (at most one Home visit), like Simple mode's heads-up note.
 */
export function ScripturesCard() {
  // every tap is saved at once, as in Settings (Fable, Dec 31: a pick left unsaved was lost on leaving Home), without
  // answering the card yet, so it stays up while the reader picks; Done (or leaving Home) answers it
  const value = useScope();
  const pick = (next: Scope) => saveScope(next, false);
  const id = useId();
  // Folded to one line first, so Verse of the day and Start reading aren't pushed down the phone (UX study, Dec 15)
  const [open, setOpen] = useState(false);
  // Leaving Home with the card still up: it has been seen (never shown again). After a tick, and only if no card is
  // on screen then (React's development double mount mustn't count as leaving).
  useEffect(() => {
    cardsUp++;
    return () => {
      cardsUp--;
      setTimeout(() => {
        if (cardsUp === 0 && !getSettings().scripturesAsked) updateSettings({ scripturesAsked: true });
      }, 0);
    };
  }, []);
  const done = () => {
    updateSettings({ scripturesAsked: true });
    document.getElementById("home-today")?.focus();
  };
  const skip = (
    <button
      type="button"
      onClick={() => {
        // Skip: only "asked" (a choice synced from another device, or made in Settings, stays as it is)
        updateSettings({ scripturesAsked: true });
        document.getElementById("home-today")?.focus();
      }}
      aria-label="Skip"
      title="Skip"
      className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-faint hover:bg-raised hover:text-ink"
    >
      <CloseIcon width={16} height={16} />
    </button>
  );
  if (!open)
    return (
      <section aria-labelledby={id} data-one-note className="relative mb-4 rounded-2xl border border-line bg-panel shadow-sm">
        <h2 id={id} className="sr-only">
          What would you like to read?
        </h2>
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="flex min-h-12 w-full items-center gap-2 rounded-2xl py-2 pl-3 pr-12 text-left text-sm"
        >
          <span className="min-w-0 flex-1 truncate text-muted">{`Showing ${value.trads.length ? showingLabel(value.trads, traditionName, undefined, value.off) : "everything"}`}</span>
          <span className="shrink-0 font-medium text-accent-text">Choose which</span>
        </button>
        {skip}
      </section>
    );
  return (
    <section aria-labelledby={id} data-one-note className="relative mb-4 rounded-2xl border border-line bg-panel p-3 shadow-sm sm:p-4">
      <h2 id={id} className="pr-10 font-serif text-lg font-semibold text-ink">
        What would you like to read?
      </h2>
      <p className="mb-3 mt-0.5 pr-10 text-sm text-muted">Pick what you read. Everything stays one tap away, and you can change it anytime in Settings.</p>
      {skip}
      <ScripturePicker value={value} onChange={pick} labelledBy={id} />
      {/* new to scripture? a short starter plan for what is picked above (several picked: a small chooser) */}
      <StartHereLink trads={value.trads} before={() => updateSettings({ scripturesAsked: true })} className="mt-1" />
      <button
        type="button"
        onClick={done}
        className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-sm hover:opacity-90 sm:w-auto"
      >
        {/* (each tap is already saved: this only closes the card; none picked = everything) */}
        {value.trads.length ? "Done" : "Show everything"}
      </button>
    </section>
  );
}

/**
 * "Showing: Christianity · Edit" at the top of the menu's Scriptures list. Edit opens the same picker in place (each
 * tap saved at once), and Done folds it away.
 */
/**
 * The list's own heading with its filter on the same line, right above the traditions it filters (Skylar, Dec 2:
 * "should it be closer to the scriptures"): "SCRIPTURES ........ Christianity ▾". Tapping the label opens the picker
 * in place; with the filter off (Library Across) it's the plain heading.
 */
export function ShowingLine({ heading = "Scriptures", filter = true }: { heading?: string; filter?: boolean }) {
  const chosen = useMyScriptures();
  const scope = useScope();
  const off = useAddonsOff();
  const [editing, setEditing] = useState(false);
  const id = useId();
  const on = filter && MY_SCRIPTURES_ON;
  const t = useT();
  const label = showingLabel(chosen, traditionName, t("side.all"), off);
  return (
    <div className="px-4 pt-2">
      <div className="flex min-h-11 items-center gap-2">
        <h2 id={id} className="text-[11px] font-semibold uppercase tracking-wider text-faint">
          {heading}
        </h2>
        {on && (
          <button
            type="button"
            aria-expanded={editing}
            onClick={() => setEditing((e) => !e)}
            className="-mr-2 ml-auto flex min-h-11 min-w-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-accent-text hover:bg-raised"
          >
            <span className="sr-only">{t("side.shown")}</span>
            <span className="min-w-0 max-w-[13rem] truncate">{editing ? t("common.done") : label}</span>
            {!editing && <span aria-hidden>▾</span>}
          </button>
        )}
      </div>
      {on && editing && (
        <div className="pb-2">
          <ScripturePicker value={scope} onChange={saveScope} labelledBy={id} />
        </div>
      )}
    </div>
  );
}
