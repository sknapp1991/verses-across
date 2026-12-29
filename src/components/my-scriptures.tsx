"use client";
/**
 * My scriptures (Simple mode refinement, phase 2, Skylar Dec 1): the reader picks which traditions show. The rules are
 * in src/lib/my-scriptures.ts (checked by scripts/test-simple-mode.mts); this file has the catalog side and the
 * pieces on screen:
 *  - ScripturePicker: presets first (Protestant / Catholic / Orthodox-Ethiopian Bible, Qur'an, Tanakh, Everything), then
 *    colour chips with the tradition tags (palette.ts), then add-ons inside a chosen tradition (Bible + Apocrypha + Enoch...);
 *  - ScripturesCard: Home's one-time inline card in Simple for new readers (never a modal; at most one Home visit);
 *  - ShowingLine: "Showing: Christianity · Edit" at the top of the menu's Scriptures list (Edit opens the picker in place).
 * Settings has the same picker (settings-panel.tsx).
 *
 * Library Across: hidden. Its four top shelves (Literature, Fiction, Freethought, Psychology) are too few to need a
 * filter, and a "My shelves" version would be a different feature; the setting is kept but has no effect there.
 */
import { useEffect, useId, useMemo, useState } from "react";
import { scriptureShelves } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { getSettings, setScriptureScope, updateSettings, useSettings } from "@/lib/settings";
import { PRESETS, addonsFor, cleanOff, effectiveChoice, effectiveOff, presetOf, showingLabel, toggleAddon, toggleChoice, type Scope } from "@/lib/my-scriptures";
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
/** Saves a choice: the traditions and add-ons at once; a preset also sets the Bible canon (bible-canon.tsx). */
export function saveScope(s: Scope) {
  setScriptureScope(s.trads, s.off);
  if (s.canon) setBibleCanon(s.canon);
}

/**
 * What would you like to read? Presets first (one tap, in the words people use; they only set the toggles below),
 * then the traditions as chips, then, for each chosen tradition that has them, its add-ons (Christianity: Bible base +
 * Apocrypha, Enoch & the Ethiopian books, other Christian writings). `value` / `onChange`: the choice being made (the
 * caller saves it: Settings at once, Home's card on Done). `onPreset`: what a preset tap does when that isn't the same
 * as a change (Home's card finishes at once). Nothing picked = everything.
 */
export function ScripturePicker({ value, onChange, onPreset, labelledBy }: { value: Scope; onChange: (next: Scope) => void; onPreset?: (next: Scope) => void; labelledBy?: string }) {
  const active = presetOf(value.trads, value.off)?.id;
  const chosenWithAddons = TRADITION_LIST.filter((t) => value.trads.includes(t.id) && addonsFor(t.id).length);
  return (
    <div className="space-y-3">
      <div role="group" aria-labelledby={labelledBy} className="grid gap-2 sm:grid-cols-2">
        {PRESETS.map((p) => {
          const on = active === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              data-preset={p.id}
              onClick={() => (onPreset ?? onChange)(p.scope)}
              className={`flex min-h-14 flex-col justify-center rounded-xl border px-3 py-2 text-left ${on ? "border-accent bg-accent-soft text-ink" : "border-line bg-raised text-ink hover:border-faint"}`}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="min-w-0 flex-1">{p.label}</span>
                {on && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
              </span>
              <span className="text-xs text-muted">{p.hint}</span>
            </button>
          );
        })}
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-faint">Or pick traditions yourself (which ones show)</p>
        <div role="group" aria-label="Traditions" className="flex flex-wrap gap-2">
          {TRADITION_LIST.map((t) => {
            const on = value.trads.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                data-trad={t.id}
                onClick={() => onChange({ trads: toggleChoice(value.trads, t.id), off: value.off })}
                className={`flex min-h-11 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-left text-sm ${
                  on ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line bg-raised text-muted hover:border-faint hover:text-ink"
                }`}
              >
                {traditionTag(t.id) && (
                  <span className="trad-tag" aria-hidden="true">
                    {traditionTag(t.id)}
                  </span>
                )}
                <span>{t.name}</span>
                {on && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>
      {chosenWithAddons.map((t) => (
        <div key={t.id} role="group" aria-label={`${t.name} includes`} className="space-y-1.5 rounded-xl border border-line bg-raised p-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">{t.name} includes</p>
          {/* the base is always there: the Bible, the Tanakh, the Qur'an */}
          <p className="text-sm text-muted">{BASE_LINE[t.id] ?? `${t.name}'s scripture`} <span className="text-faint">(always)</span></p>
          {addonsFor(t.id).map((a) => {
            const on = !value.off.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={on}
                data-addon={a.id}
                onClick={() => onChange({ trads: value.trads, off: toggleAddon(value.off, a.id) })}
                className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-sm ${on ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:border-faint hover:text-ink"}`}
              >
                <span className="min-w-0 flex-1">
                  <span className={on ? "font-semibold" : ""}>+ {a.label}</span>
                  <span className="block text-xs text-muted">{a.hint}</span>
                </span>
                {on && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
              </button>
            );
          })}
        </div>
      ))}
      <p className="text-xs text-faint">Everything stays one tap away: search still finds it all, and the menu has a Show all scriptures row.</p>
    </div>
  );
}

/** What each tradition's base holds, said plainly (honest counts: the Old and New Testament shelves are 39 + 27 books). */
const BASE_LINE: Record<string, string> = {
  christianity: "The Bible: Old and New Testaments (66 books)",
  judaism: "Tanakh: Torah, Prophets and Writings",
  islam: "The Qur'an",
};

/** The picker as a setting (Settings; the menu's Edit): every tap is saved at once. */
export function MyScripturesControl() {
  const scope = useScope();
  const id = useId();
  return (
    <div className="space-y-2">
      <p id={id} className="text-sm text-muted">
        What would you like to read? Tap a quick choice, or pick traditions yourself. The menu, Home, the verse of the
        day, themes and search follow it. Search still finds everything.
      </p>
      <ScripturePicker value={scope} onChange={saveScope} labelledBy={id} />
    </div>
  );
}

let cardsUp = 0;
/**
 * Home's one-time card (Simple, new readers; my-scriptures.ts homeNote decides). Inline, never a modal. Done saves
 * the chips (none picked = everything); "Show me everything" and ✕ keep everything. Once shown, leaving Home counts
 * as answered (at most one Home visit), like Simple mode's heads-up note.
 */
export function ScripturesCard() {
  const [value, setValue] = useState<Scope>(() => ({ trads: getSettings().myScriptures, off: cleanOff(getSettings().addonsOff) }));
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
  const done = (next: Scope) => {
    saveScope(next);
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
          <span className="min-w-0 flex-1 truncate text-muted">{value.trads.length ? `Showing ${showingLabel(value.trads, traditionName, undefined, value.off)}` : "Showing all scriptures"}</span>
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
      <p className="mb-3 mt-0.5 pr-10 text-sm text-muted">Tap one to start, or pick your own below. Everything stays one tap away, and you can change it anytime in Settings.</p>
      {skip}
      <ScripturePicker value={value} onChange={setValue} onPreset={done} labelledBy={id} />
      {/* new to scripture? a short starter plan for what is picked above (several picked: a small chooser) */}
      <StartHereLink trads={value.trads} before={() => saveScope(value)} className="mt-1" />
      <button
        type="button"
        onClick={() => done(value)}
        className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-sm hover:opacity-90 sm:w-auto"
      >
        {/* (none picked: an explicit "everything", the same as Show me everything) */}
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
