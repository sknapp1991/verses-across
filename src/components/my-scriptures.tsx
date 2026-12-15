"use client";
/**
 * My scriptures (Simple mode refinement, phase 2, Skylar Dec 1): the reader picks which traditions show. The rules are
 * in src/lib/my-scriptures.ts (checked by scripts/test-simple-mode.mts); this file has the catalog side and the
 * pieces on screen:
 *  - ScripturePicker: colour chips with the tradition tags (palette.ts), multi-select, and "Show me everything";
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
import { getSettings, setMyScriptures, updateSettings, useSettings } from "@/lib/settings";
import { effectiveChoice, showingLabel, toggleChoice } from "@/lib/my-scriptures";
import { traditionTag } from "@/lib/palette";
import { CheckIcon, CloseIcon } from "./icons";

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

/**
 * The chips. `value` / `onChange`: the choice being made (the caller saves it: Settings at once, Home's card on
 * Done). An empty value is "everything", shown as its own pressed button.
 */
export function ScripturePicker({ value, onChange, labelledBy }: { value: string[]; onChange: (next: string[]) => void; labelledBy?: string }) {
  const everything = value.length === 0;
  return (
    <div className="space-y-2">
      <div role="group" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
        {TRADITION_LIST.map((t) => {
          const on = value.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              data-trad={t.id}
              onClick={() => onChange(toggleChoice(value, t.id))}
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
      <button
        type="button"
        aria-pressed={everything}
        onClick={() => onChange([])}
        className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm ${everything ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line text-muted hover:border-faint hover:text-ink"}`}
      >
        Show me everything
        {everything && <CheckIcon width={16} height={16} className="shrink-0 text-accent" aria-hidden />}
      </button>
    </div>
  );
}

/** The picker as a setting (Settings; the menu's Edit): every tap is saved at once. */
export function MyScripturesControl() {
  const chosen = useMyScriptures();
  const id = useId();
  return (
    <div className="space-y-2">
      <p id={id} className="text-sm text-muted">
        Pick the traditions you read. The menu, Home, the verse of the day, themes and search follow it. Search still finds
        everything.
      </p>
      <ScripturePicker value={chosen} onChange={setMyScriptures} labelledBy={id} />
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
  const [value, setValue] = useState<string[]>(() => getSettings().myScriptures);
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
  const done = (next: string[]) => {
    setMyScriptures(next);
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
          Which scriptures do you read?
        </h2>
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="flex min-h-12 w-full items-center gap-2 rounded-2xl py-2 pl-3 pr-12 text-left text-sm"
        >
          <span className="min-w-0 flex-1 truncate text-muted">{value.length ? `Showing ${showingLabel(value, traditionName)}` : "Showing all scriptures"}</span>
          <span className="shrink-0 font-medium text-accent-text">Choose which</span>
        </button>
        {skip}
      </section>
    );
  return (
    <section aria-labelledby={id} data-one-note className="relative mb-4 rounded-2xl border border-line bg-panel p-3 shadow-sm sm:p-4">
      <h2 id={id} className="pr-10 font-serif text-lg font-semibold text-ink">
        Which scriptures do you read?
      </h2>
      <p className="mb-3 mt-0.5 pr-10 text-sm text-muted">Pick one or more and we&apos;ll keep the menu and Home to those. Change it anytime in Settings.</p>
      {skip}
      <ScripturePicker value={value} onChange={setValue} labelledBy={id} />
      <button
        type="button"
        onClick={() => done(value)}
        className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-sm hover:opacity-90 sm:w-auto"
      >
        {/* (none picked: an explicit "everything", the same as Show me everything) */}
        {value.length ? "Done" : "Show everything"}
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
  const [editing, setEditing] = useState(false);
  const id = useId();
  const on = filter && MY_SCRIPTURES_ON;
  const label = showingLabel(chosen, traditionName, "All");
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
            <span className="sr-only">Scriptures shown: </span>
            <span className="min-w-0 max-w-[13rem] truncate">{editing ? "Done" : label}</span>
            {!editing && <span aria-hidden>▾</span>}
          </button>
        )}
      </div>
      {on && editing && (
        <div className="pb-2">
          <ScripturePicker value={chosen} onChange={setMyScriptures} labelledBy={id} />
        </div>
      )}
    </div>
  );
}
