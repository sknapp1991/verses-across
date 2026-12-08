"use client";
/**
 * The Custom look's editor (Skylar, Dec 2: "a 'customize yourself' where they can change each color and see an example
 * template as they do it ... it should be one where they all show up to give an honest perspective").
 *
 *  - Five pickers per mode (Background, Text, Buttons & links, Cards, Highlights), each a native colour input plus a
 *    hex field; everything else follows (custom-palette.ts). A Light/Dark switch edits each set; "Start from" copies a
 *    preset look's colours.
 *  - A preview at real size with every place colours show (top bar, a chapter, a Today-style card, menu rows with
 *    tradition dots, grey and faint text, a chosen pill, the traditions row, the "heard" bar, a toast). The page behind
 *    changes too, live: while the editor is open it owns <html>'s look (custom-look.ts); the editor's own controls keep
 *    the colours they had when it opened, so they stay readable whatever is picked.
 *  - A readability check of the key pairs with a one-tap "Fix contrast"; saving is allowed, with one warning first.
 *  - Cancel, Esc or tapping outside puts everything back (Esc and outside ask "Discard changes?" first when anything
 *    changed); only Save keeps it. Reset goes back to what was saved;
 *    Delete removes the custom colours (Warm comes back if Custom was on).
 * Mounted once in the root layout; opened from the Colours control (controls.tsx).
 */
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  checkSet,
  checkTokens,
  DEFAULT_CUSTOM,
  deriveCore,
  deriveTokens,
  fixContrast,
  isDarkPage,
  isHex,
  parseHexInput,
  PICK_KEYS,
  PICK_LABELS,
  presetPalette,
  START_FROM,
  startFromPalette,
  TOKEN_KEYS,
  tokenVars,
  type CustomPalette,
  type PickKey,
  type Tokens,
} from "@/lib/custom-palette";
import { isPresetPalette } from "@/lib/palette";
import { deleteCustomPalette, getSettings, setCustomPalette, settingsSaveWorks, themeIsDark, useSettings } from "@/lib/settings";
import { applyCustomLook, setColourEditorOpen } from "@/lib/custom-look";
import { pageColor, setThemeColor } from "@/lib/theme-color";
import { CheckIcon, MenuIcon, NoteIcon, SearchIcon } from "./icons";
import { Modal } from "./modal";

/* ---------- open / close ---------- */

let open = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => {
  open = v;
  setColourEditorOpen(v);
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
/** Opens the Custom colours editor. */
export const openCustomColours = () => setOpen(true);

/** Puts <html> back to the saved look (the palette, the Accent, Custom's tokens, light or dark, the browser bar). */
function applySavedLook() {
  const s = getSettings();
  const root = document.documentElement;
  const dark = themeIsDark(s.theme, window.matchMedia("(prefers-color-scheme: dark)").matches, s.uiPalette);
  root.classList.toggle("dark", dark);
  root.setAttribute("data-palette", s.uiPalette);
  if (s.uiAccent === "auto" || s.uiPalette === "custom") root.removeAttribute("data-accent");
  else root.setAttribute("data-accent", s.uiAccent);
  applyCustomLook(s.uiPalette === "custom" && s.customTokens ? s.customTokens[dark ? "dark" : "light"] : null); // (its own page sets the dark class)
  setThemeColor(pageColor(s.uiPalette, dark, s.customTokens));
}

/** Whether the open editor has changes that aren't saved (Esc and tapping outside ask first then). */
let editorDirty = false;

export function CustomColoursHost() {
  const isOpen = useSyncExternalStore(subscribe, () => open, () => false);
  const [asking, setAsking] = useState(false);
  const close = () => {
    setAsking(false);
    if (!open) return;
    setOpen(false);
    editorDirty = false;
    applySavedLook();
  };
  // Esc or a tap outside: with unsaved changes, "Discard changes?" in the editor (not a browser confirm box)
  const dismiss = () => (editorDirty ? setAsking(true) : close());
  return (
    <Modal open={isOpen} onClose={close} onDismiss={dismiss} variant="full" label="Custom colours" noSwipe>
      <Editor onClose={close} asking={asking} onKeepEditing={() => setAsking(false)} />
    </Modal>
  );
}

/* ---------- the editor ---------- */

/** The look's colours as they are now on <html> (for the editor's own controls, so they stay as they were). */
function currentVars(): CSSProperties {
  const cs = getComputedStyle(document.documentElement);
  const t: Tokens = {};
  for (const k of TOKEN_KEYS) {
    const v = cs.getPropertyValue(`--${k}`).trim();
    if (v) t[k] = v;
  }
  return tokenVars(t, true) as CSSProperties;
}

/** Where the editor starts: the saved custom colours, else the look in use (Classic, Warm…), else Warm. */
function startingPalette(): CustomPalette {
  const s = getSettings();
  if (s.customPalette) return s.customPalette;
  return isPresetPalette(s.uiPalette) ? presetPalette(s.uiPalette) : DEFAULT_CUSTOM;
}

function Editor({ onClose, asking, onKeepEditing }: { onClose: () => void; asking: boolean; onKeepEditing: () => void }) {
  const [chrome] = useState(currentVars);
  const [saved] = useState(startingPalette);
  const [palette, setPalette] = useState<CustomPalette>(saved);
  const [mode, setMode] = useState<"light" | "dark">(() => {
    const s = getSettings();
    return themeIsDark(s.theme, window.matchMedia("(prefers-color-scheme: dark)").matches, s.uiPalette) ? "dark" : "light";
  });
  const [warned, setWarned] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [fixNote, setFixNote] = useState(false);
  const [canSave] = useState(settingsSaveWorks);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const modeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hasSaved = !!useSettings().customPalette;
  const set = useDeferredValue(palette[mode]);
  const tokens = useMemo(() => deriveTokens(set), [set]);
  const results = useMemo(() => checkTokens(tokens), [tokens]);
  const fails = results.filter((r) => !r.pass);
  const other = mode === "light" ? "dark" : "light";
  const otherSet = palette[other];
  const otherFails = useMemo(() => checkTokens(deriveCore(otherSet)).filter((r) => !r.pass), [otherSet]);
  const dirty = JSON.stringify(palette) !== JSON.stringify(saved);
  useEffect(() => {
    editorDirty = dirty;
  }, [dirty]);
  useEffect(() => {
    if (confirmDelete) deleteRef.current?.focus();
  }, [confirmDelete]);
  useEffect(() => {
    if (asking) keepRef.current?.focus();
  }, [asking]);

  // the page behind follows, live (the dark class follows the edited set's own Background: applyCustomLook)
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-palette", "custom");
    root.removeAttribute("data-accent");
    applyCustomLook(tokens);
    setThemeColor(tokens.paper);
  }, [tokens]);

  // "Fix contrast": "Fixing…" paints first, then the search runs outside React's state update; if the set changed in
  // the meantime the result is dropped
  const fix = () => {
    setWarned(false);
    setFixNote(false);
    setFixing(true);
    const which = mode;
    const from = palette[which];
    requestAnimationFrame(() =>
      window.setTimeout(() => {
        const fixed = fixContrast(from);
        setPalette((p) => (p[which] === from ? { ...p, [which]: fixed } : p));
        setFixing(false);
        setFixNote(checkSet(fixed).some((r) => !r.pass));
      }, 0),
    );
  };

  const pick = (k: PickKey, v: string) => {
    setWarned(false);
    setFixNote(false);
    setPalette((p) => ({ ...p, [mode]: { ...p[mode], [k]: v } }));
  };
  const save = () => {
    if ((fails.length || otherFails.length) && !warned) {
      setWarned(true);
      return;
    }
    setCustomPalette(palette, window.matchMedia("(prefers-color-scheme: dark)").matches); // (keeps the reader's light or dark)
    onClose();
  };
  const modeId = useId();

  return (
    <div style={chrome} className="flex h-full flex-col bg-panel pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-ink">
      <header className="flex items-center gap-2 border-b border-line px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-3 text-sm text-muted hover:bg-raised hover:text-ink">
          Cancel
        </button>
        <h2 className="flex-1 text-center text-base font-semibold">
          Custom colours
        </h2>
        <button type="button" onClick={save} className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink hover:opacity-90">
          {warned ? "Save anyway" : "Save"}
        </button>
      </header>
      {asking && (
        <div role="alertdialog" aria-label="Discard changes?" className="flex flex-wrap items-center gap-2 border-b border-line bg-raised px-3 py-2 text-sm">
          <span className="flex-1 font-medium">Discard changes?</span>
          <button ref={keepRef} type="button" onClick={onKeepEditing} className="min-h-11 rounded-lg border border-line px-3 hover:bg-panel">
            Keep editing
          </button>
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-red-600/90 px-3 font-medium text-white hover:bg-red-600">
            Discard
          </button>
        </div>
      )}
      {!canSave && <p className="border-b border-line px-3 py-1.5 text-xs text-muted">Saved for this visit only: this browser isn&apos;t letting the site keep settings.</p>}

      <div className="min-h-0 flex-1 overflow-y-auto desk:grid desk:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] desk:grid-rows-[minmax(0,1fr)] desk:overflow-hidden">
        {/* the preview: on phones first (at the top, where a colour picker sheet leaves it visible), sticky while scrolling */}
        <div className="sticky top-0 z-10 max-h-[46dvh] overflow-y-auto border-b border-line desk:static desk:order-2 desk:max-h-none desk:border-b-0 desk:border-l">
          <LookPreview tokens={tokens} />
        </div>

        <div className="space-y-4 p-3 desk:order-1 desk:overflow-y-auto">
          <p className="text-sm text-muted">Pick five colours. Everything else (borders, grey text, tints, tradition colours) follows automatically.</p>

          <div className="space-y-1.5">
            <span id={modeId} className="block text-sm font-medium">
              Editing
            </span>
            <div role="radiogroup" aria-labelledby={modeId} className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-raised p-0.5">
              {(["light", "dark"] as const).map((m, i) => (
                <button
                  key={m}
                  ref={(el) => {
                    modeRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  tabIndex={mode === m ? 0 : -1}
                  onClick={() => setMode(m)}
                  onKeyDown={(e) => {
                    // (one tab stop; the arrow keys move and pick, like RadioPills in controls.tsx)
                    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
                    e.preventDefault();
                    const n = 1 - i;
                    setMode(n ? "dark" : "light");
                    modeRefs.current[n]?.focus();
                  }}
                  className={`min-h-11 rounded-[0.6rem] text-sm ${mode === m ? "bg-panel font-semibold text-ink shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
                >
                  {m === "light" ? "Light" : "Dark"}
                </button>
              ))}
            </div>
            <p className="px-1 text-xs text-faint">Light and dark each have their own colours. The light or dark setting picks which one shows.</p>
          </div>

          <div className="space-y-2">
            {PICK_KEYS.map((k) => (
              <ColourField key={`${mode}-${k}`} label={PICK_LABELS[k]} value={palette[mode][k]} onChange={(v) => pick(k, v)} />
            ))}
          </div>

          <Readability fails={fails} otherFails={otherFails} otherName={other === "dark" ? "Dark" : "Light"} warned={warned} fixing={fixing} fixNote={fixNote} onFix={fix} onFixOther={() => {
            setWarned(false);
            setMode(other);
          }} />

          <div className="space-y-1.5">
            <span className="block text-sm font-medium">Start from</span>
            <div className="flex flex-wrap gap-1.5">
              {START_FROM.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setWarned(false);
                    setFixNote(false);
                    setPalette(startFromPalette(id));
                  }}
                  className="flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 text-sm hover:border-accent"
                >
                  <span aria-hidden className="h-4 w-4 rounded-full ring-1 ring-line" style={{ background: startFromPalette(id)[mode].paper }}>
                    <span className="m-1 block h-2 w-2 rounded-full" style={{ background: startFromPalette(id)[mode].accent }} />
                  </span>
                  {name}
                </button>
              ))}
            </div>
            <p className="px-1 text-xs text-faint">Copies that look&apos;s light and dark colours, to change from there.</p>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={() => {
                setWarned(false);
                setFixNote(false);
                setPalette(saved);
              }}
              className="min-h-11 rounded-lg border border-line px-3 text-sm hover:bg-raised"
            >
              Reset
            </button>
            {hasSaved &&
              (confirmDelete ? (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  Delete your custom colours?
                  <button
                    ref={deleteRef}
                    type="button"
                    onClick={() => {
                      deleteCustomPalette();
                      onClose();
                    }}
                    className="min-h-11 rounded-lg bg-red-600/90 px-3 font-medium text-white hover:bg-red-600"
                  >
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-11 rounded-lg border border-line px-3 hover:bg-raised">
                    Keep
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 rounded-lg px-3 text-sm text-muted hover:bg-raised hover:text-ink">
                  Delete custom colours
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** One pick: the native colour input (it opens the system colour picker, iOS 15 included) and a hex field. */
function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  const bad = draft !== null && !parseHexInput(draft);
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => {
          const v = e.target.value.toLowerCase();
          if (isHex(v)) onChange(v);
        }}
        className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-raised p-1"
      />
      <label htmlFor={id} className="min-w-0 flex-1 text-sm font-medium">
        {label}
      </label>
      <input
        type="text"
        inputMode="text"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={`${label}, hex code`}
        aria-invalid={bad}
        value={shown}
        maxLength={7}
        onChange={(e) => {
          setDraft(e.target.value);
          const v = parseHexInput(e.target.value);
          if (v) onChange(v);
        }}
        onBlur={() => setDraft(null)}
        className={`h-11 w-[6.5rem] shrink-0 rounded-lg border bg-raised px-2 font-mono text-sm ${bad ? "border-red-500" : "border-line"}`}
      />
    </div>
  );
}

function Readability({
  fails,
  otherFails,
  otherName,
  warned,
  fixing,
  fixNote,
  onFix,
  onFixOther,
}: {
  fails: { label: string; ratio: number }[];
  otherFails: { label: string }[];
  otherName: string;
  warned: boolean;
  fixing: boolean;
  fixNote: boolean;
  onFix: () => void;
  onFixOther: () => void;
}) {
  return (
    <div role="status" className="space-y-2 rounded-xl border border-line bg-raised p-3">
      {fails.length ? (
        <>
          <p className="text-sm font-semibold">
            Hard to read: {fails[0].label}
            {fails.length > 1 && <span className="font-normal text-muted"> and {fails.length - 1} more</span>}
          </p>
          {fails.length > 1 && <p className="text-xs text-muted">{fails.map((f) => f.label).join(", ")}</p>}
          <button type="button" onClick={onFix} disabled={fixing} className="min-h-11 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-ink hover:opacity-90 disabled:opacity-70">
            {fixing ? "Fixing…" : "Fix contrast"}
          </button>
          {fixNote ? (
            <p className="text-sm font-medium">Couldn&apos;t fully fix: try a different colour.</p>
          ) : (
            <p className="text-xs text-faint">Makes the colour at fault a little lighter or darker, keeping its colour, until it&apos;s easy to read.</p>
          )}
        </>
      ) : (
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <CheckIcon width={16} height={16} /> Easy to read
        </p>
      )}
      {otherFails.length > 0 && (
        <p className="text-xs text-muted">
          {otherName} has {otherFails.length === 1 ? "a pair" : `${otherFails.length} pairs`} that are hard to read ({otherFails.map((f) => f.label).join(", ")}).{" "}
          <button type="button" onClick={onFixOther} className="min-h-8 font-medium text-accent underline-offset-2 hover:underline">
            Edit {otherName}
          </button>
        </p>
      )}
      {warned && <p className="text-sm font-medium">Some text will be hard to read. Tap Save anyway to keep these colours, or fix them first.</p>}
    </div>
  );
}

/* ---------- the preview ---------- */

const TRAD_ROWS: { name: string; hue: string; count: string }[] = [
  { name: "Christianity", hue: "wine", count: "66 books" },
  { name: "Judaism", hue: "blue", count: "24 books" },
  { name: "Islam", hue: "green", count: "114 surahs" },
  { name: "Hinduism", hue: "orange", count: "Vedas, Gita" },
  { name: "Buddhism", hue: "ochre", count: "Dhammapada" },
  { name: "Sikhism", hue: "sky", count: "Guru Granth" },
];

/**
 * Every place the look's colours show, at real size, with the classes the app uses (bg-paper, text-accent, …). The
 * edited tokens are set on this box itself (both --x and --color-x), so it shows the mode being edited exactly.
 */
function LookPreview({ tokens }: { tokens: Tokens }) {
  const vars = useMemo(() => tokenVars(tokens, true) as CSSProperties, [tokens]);
  const sc: CSSProperties = { ...vars, colorScheme: isDarkPage(tokens.paper) ? "dark" : "light" }; // (the set's own page decides)
  return (
    // (a picture of the look: nothing in it is a real control, so screen readers skip it)
    <div style={sc} className="bg-paper text-ink" aria-hidden="true">
      {/* top bar */}
      <div className="flex items-center gap-1 border-b border-line bg-panel px-2 py-1.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg text-ink">
          <MenuIcon />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">Psalms 23</span>
        <span className="rounded-lg border border-line bg-raised px-2 py-1 text-xs font-medium">KJV</span>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <SearchIcon />
        </span>
      </div>
      {/* the traditions row (the chosen one filled) */}
      <div className="flex gap-1 bg-trad-soft/40 px-2 py-1">
        <span className="rounded-full bg-trad px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-paper">Christianity</span>
        <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-trad">Judaism</span>
      </div>

      <div className="space-y-4 p-3">
        {/* a chapter */}
        <div className="font-serif text-[1.0625rem] leading-relaxed">
          <h3 className="mb-1 font-sans text-lg font-semibold">Psalm 23</h3>
          <p>
            <sup className="mr-0.5 font-sans text-xs font-semibold text-accent">1</sup>The LORD is my shepherd; I shall not want.{" "}
            <span className="rounded bg-glow-soft px-0.5">
              <sup className="mr-0.5 font-sans text-xs font-semibold text-accent">2</sup>He maketh me to lie down in green pastures
            </span>
            <sup className="ml-0.5 font-sans text-[0.7em] font-semibold text-accent-text">a</sup>: he leadeth me beside the still waters.{" "}
            <sup className="mr-0.5 font-sans text-xs font-semibold text-accent">3</sup>He restoreth my soul.
          </p>
          <p className="mt-1 flex items-start gap-1.5 font-sans text-xs italic text-muted">
            <NoteIcon width={14} height={14} className="mt-px shrink-0 text-accent" />
            My note: read this one slowly.
          </p>
          <p className="mt-1 font-sans text-sm">
            See also{" "}
            <span className="text-accent underline underline-offset-2">John 10:11</span>
          </p>
        </div>

        {/* a card, like Today */}
        <div className="space-y-3 rounded-2xl border border-line bg-panel p-3 shadow-sm">
          <div>
            <p className="text-sm font-semibold">Today</p>
            <p className="text-sm text-muted">Continue where you left off</p>
          </div>
          <span className="flex min-h-12 w-full items-center justify-between rounded-xl bg-accent px-4 text-accent-ink shadow-sm">
            <span className="font-semibold">Read Psalm 24</span>
            <span aria-hidden>›</span>
          </span>
          <div className="flex items-center gap-2">
            <span className="flex min-h-10 items-center rounded-lg border border-line bg-raised px-3 text-sm text-ink">Pick a plan</span>
            <ol aria-hidden className="ml-auto flex items-center gap-1.5">
              {[1, 1, 0, 2, 0].map((d, i) => (
                <li key={i} className={`block h-3 w-3 rounded-full border ${d === 1 ? "border-accent bg-accent" : d === 2 ? "border-2 border-glow bg-transparent" : "border-line bg-raised"}`} />
              ))}
            </ol>
          </div>
          {/* the "read" and "heard" bars (study groups) */}
          <div className="space-y-1">
            <span className="block h-1.5 overflow-hidden rounded-full bg-raised">
              <span className="block h-full w-2/3 rounded-full bg-accent" />
            </span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-raised">
              <span className="block h-full w-2/5 rounded-full bg-heard" />
            </span>
            <p className="text-xs text-faint">
              12 read · <span className="text-heard">8 heard</span>
            </p>
          </div>
        </div>

        {/* menu rows with tradition dots */}
        <div className="overflow-hidden rounded-xl border border-line bg-raised text-sm">
          {TRAD_ROWS.map((r, i) => (
            <div key={r.name} className={`flex min-h-10 items-center gap-2 px-3 ${i ? "border-t border-line" : ""} ${i === 0 ? "bg-accent-soft font-semibold text-accent" : ""}`}>
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--t-${r.hue})` }} />
              <span className="flex-1">{r.name}</span>
              <span className="text-xs text-faint">{r.count}</span>
            </div>
          ))}
        </div>

        {/* pills, grey and faint text */}
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent">Chosen</span>
          <span className="rounded-full border border-line px-3 py-1.5 text-sm text-muted">Other</span>
          <span className="rounded-full border border-line px-3 py-1.5 text-sm text-muted">Another</span>
        </div>
        <p className="text-sm text-muted">Grey text: hints, verse counts and labels.</p>
        <p className="text-xs text-faint">Faint text: the smallest notes and dates.</p>
        <p className="text-sm text-accent-text">Accent text: a link in a sentence.</p>

        {/* a toast */}
        <div className="flex justify-center pb-1">
          <span className="rounded-full bg-ink px-4 py-2 text-sm text-paper shadow-lg">Saved to your notes</span>
        </div>
      </div>
    </div>
  );
}
