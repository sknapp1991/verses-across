/**
 * "My scriptures" and the labelled menu (Simple mode refinement, phase 2, Skylar Dec 1: "It can feel cluttered
 * sometimes if I'm only wanting to study Christianity"). Plain functions and data: no React, no storage, no catalog,
 * so scripts/test-simple-mode.mts can check them. The setting is `myScriptures` in settings.ts (religion ids from
 * data/catalog.json; empty = everything, the default), synced with the other synced settings.
 *
 * What a choice does (Verses Across only; Library Across hides My scriptures, see components/my-scriptures.tsx):
 *  - the menu's Scriptures list shows the chosen traditions (plus the one being read, so the reader is never lost),
 *    with a quiet "Show all scriptures" row at the end;
 *  - Home's Explore row shows the chosen traditions;
 *  - the verse of the day comes from the chosen traditions when the list has any of theirs;
 *  - a theme page lists the chosen traditions first, and search puts their results first (it still finds everything).
 */

/** A choice as saved: known-looking ids only, each once, at most 40. Anything else is "everything" ([]). */
export function cleanChoice(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 40);
}

/** Tap a chip: add it, or take it away. */
export const toggleChoice = (chosen: readonly string[], id: string): string[] => (chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);

/** A choice that names none of the traditions on offer counts as everything (an old id, another site's). */
export const effectiveChoice = (chosen: readonly string[], all: readonly string[]): string[] => chosen.filter((id) => all.includes(id));

/**
 * The menu's traditions, in the catalog's order: every one with no choice (or with "Show all"); else the chosen ones
 * and the one being read (`current`), so the chapter on screen always has its place in the list.
 */
export function visibleTraditions(all: readonly string[], chosen: readonly string[], current: string | null = null, showAll = false): string[] {
  const mine = effectiveChoice(chosen, all);
  if (showAll || !mine.length) return [...all];
  return all.filter((id) => mine.includes(id) || id === current);
}
/** How many traditions "Show all scriptures" would add. */
export const hiddenCount = (all: readonly string[], chosen: readonly string[], current: string | null = null) =>
  all.length - visibleTraditions(all, chosen, current).length;

/**
 * Chosen traditions first, the rest after, each part in its own order (a stable sort). `idsOf` gives an item's
 * tradition(s): an item counts as chosen when any of them is.
 */
export function chosenFirst<T>(items: readonly T[], chosen: readonly string[], idsOf: (t: T) => string | readonly string[]): T[] {
  if (!chosen.length) return [...items];
  const isMine = (t: T) => {
    const ids = idsOf(t);
    return typeof ids === "string" ? chosen.includes(ids) : ids.some((x) => chosen.includes(x));
  };
  return [...items.filter(isMine), ...items.filter((t) => !isMine(t))];
}

/**
 * Whether a work is in the chosen traditions (`religionsOf`: the traditions a work is shelved under; 1 Enoch is on
 * two). No choice: every work. A work on no scripture shelf (a Library book) never is.
 */
export function workAllowed(work: string, chosen: readonly string[], religionsOf: (work: string) => readonly string[]): boolean {
  if (!chosen.length) return true;
  return religionsOf(work).some((r) => chosen.includes(r));
}

/**
 * The verse of the day from a list (lib/daily.ts LIST), by day number: from the chosen traditions' entries when the
 * list has any, else from the whole list (a choice like Sikhism alone, with nothing of its own in the list yet).
 * The same day gives the same verse to everyone with the same choice.
 */
export function dailyFrom<T extends { work: string }>(list: readonly T[], day: number, chosen: readonly string[], religionsOf: (work: string) => readonly string[]): T {
  const mine = chosen.length ? list.filter((d) => workAllowed(d.work, chosen, religionsOf)) : [];
  const pool = mine.length ? mine : list;
  return pool[((day % pool.length) + pool.length) % pool.length];
}

/* ---------- add-ons inside a tradition, and the presets (canon / scope picker, Dec 15) ---------- */

/**
 * Many readers want "just the Bible", or the Bible with the Apocrypha, or with Enoch and the Ethiopian books, so a
 * tradition's shelves can be split into a base (always shown) and add-ons the reader switches on or off. Saved as
 * `addonsOff` in settings.ts (ids of the add-ons that are OFF): [] = every add-on on = the menu as it always was, so
 * choices saved before add-ons existed (a tradition alone, "Christianity") keep all of its shelves.
 * `cols`: the shelves (catalog collection ids) an add-on holds; `except`: every shelf of the tradition but these
 * (Judaism: Torah, Prophets and Writings are the base, the Mishnah, Talmud and the rest an add-on).
 */
/** The catalog's Latter-day Saint shelves (Christianity), read as scripture by Latter-day Saints beside the Bible. */
export const LDS_SHELVES: readonly string[] = ["lds-book-of-mormon", "lds-doctrine-and-covenants", "lds-pearl-of-great-price"];
/** The "Newer movements" shelves (Christianity, Teaching & commentary): Christian Science and the New Church. */
export const NEWER_SHELVES: readonly string[] = ["christian-science", "new-church"];

export type Addon = { id: string; trad: string; label: string; hint: string; cols?: readonly string[]; except?: readonly string[] };
export const ADDONS: readonly Addon[] = [
  // (two add-ons, not one: the catalog's "Apocrypha" shelf also holds 1 Enoch, the Gospel of Thomas and Pistis Sophia,
  // which a Catholic Bible does not; the Catholic shelves already carry the Deuterocanon in its Old Testament places)
  { id: "christianity:deuterocanon", trad: "christianity", label: "Deuterocanon (Catholic Old Testament)", hint: "Tobit, Judith, Wisdom, Sirach, Baruch, Susanna, Bel and the Dragon, 1-2 Maccabees, between the Testaments", cols: ["catholic-ot", "catholic-nt"] },
  { id: "christianity:apocrypha", trad: "christianity", label: "Apocrypha & early writings", hint: "Between the Testaments: Tobit to 4 Maccabees, 1-2 Esdras, Manasseh, 1 Enoch. Early writings: the Gospel of Thomas, Pistis Sophia, New Testament apocrypha", cols: ["apocrypha"] },
  { id: "christianity:ethiopian", trad: "christianity", label: "Enoch & the Ethiopian books", hint: "1 Enoch, Jubilees and the Meqabyan between the Testaments; the Sinodos, Book of the Covenant and Kebra Nagast beyond the canon", cols: ["ethiopian-ot", "ethiopian-nt", "ethiopian-tradition"] },
  // Latter-day Saint scripture (Dec 23): the Book of Mormon, the Doctrine and Covenants and the Pearl of Great Price,
  // its own section in Scripture after the New Testament (lib/between.ts), never beside the Apocrypha
  { id: "christianity:latter-day-saint", trad: "christianity", label: "Latter-day Saint scripture", hint: "The Book of Mormon, the Doctrine and Covenants and the Pearl of Great Price, after the New Testament", cols: LDS_SHELVES },
  { id: "christianity:writings", trad: "christianity", label: "Other Christian writings", hint: "The Church Fathers, Augustine, Aquinas, the mystics, the Protestant confessions, other classics, and the books of newer movements (Christian Science, the New Church)", cols: ["early-church", "christian-classics", "catholic-theology", "christian-mystics", "protestant-confessions", ...NEWER_SHELVES] },
  { id: "judaism:later", trad: "judaism", label: "Mishnah, Talmud & later writings", hint: "Everything after the Hebrew Bible", except: ["torah", "neviim", "ketuvim"] },
  { id: "islam:later", trad: "islam", label: "Hadith, commentary & more", hint: "Everything beside the Qur'an", except: ["quran"] },
];
const ADDON_IDS = new Set(ADDONS.map((a) => a.id));
export const addonsFor = (trad: string) => ADDONS.filter((a) => a.trad === trad);

/** Saved add-ons-off: known add-on ids only, each once. Anything else is dropped (everything on). */
export const cleanOff = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ADDON_IDS.has(x)))] : []);
/** Only a choice of traditions narrows a tradition's shelves; with none chosen ("everything") every add-on is on. */
export const effectiveOff = (chosen: readonly string[], off: readonly string[]): string[] => (chosen.length ? cleanOff(off) : []);
/**
 * Add-ons that came after readers had saved choices (Dec 23: Latter-day Saint scripture). A reader who narrowed a
 * tradition before one existed (the Protestant, Catholic or Orthodox preset, or any add-on of that tradition off) never
 * chose it, so it reads as off for them: their menu and their preset stay as they were. "Everything", or a tradition
 * with nothing off, shows it.
 *
 * Why an opt-in record (`addonsOn` in settings.ts, synced) and not only a version flag: an older cached client drops
 * the ids it doesn't know from addonsOff and syncs the list back, so "the new id is missing" can't tell an old-style
 * list from a reader who switched the add-on on. A new client records the reader's own "on" (scopeOn) every time it
 * saves a choice, older clients never touch that record, and the migration (migrateOff) is applied again, idempotently,
 * wherever a choice is read or arrives from another device. Settings saved before the record existed have none: the
 * one-time case.
 */
export const LATE_ADDONS: readonly string[] = ["christianity:latter-day-saint"];
const tradOfAddon = (id: string) => id.split(":")[0];

/**
 * addonsOff with each late add-on off when the choice was made without it (idempotent). A reader's opt-in wins: an id
 * in `on` is never off (a new client keeps the two apart at every save; this mends a device that switched it off on
 * its own before the opt-in reached it).
 */
export function migrateOff(chosen: readonly string[], off: readonly string[], on: readonly string[]): string[] {
  const out = off.filter((id) => !(LATE_ADDONS.includes(id) && on.includes(id)));
  for (const id of LATE_ADDONS) {
    const trad = tradOfAddon(id);
    const narrowedHere = out.some((x) => x !== id && tradOfAddon(x) === trad);
    if (chosen.includes(trad) && narrowedHere && !out.includes(id) && !on.includes(id)) out.push(id);
  }
  return out;
}

/** The opt-in record after a save: a late add-on that the saved choice shows (its tradition chosen, not off) is on by the reader's choice. */
export function scopeOn(chosen: readonly string[], off: readonly string[], on: readonly string[]): string[] {
  const out = new Set(on.filter((id) => LATE_ADDONS.includes(id)));
  for (const id of LATE_ADDONS) {
    if (chosen.includes(tradOfAddon(id)) && !off.includes(id)) out.add(id);
    else if (off.includes(id)) out.delete(id);
  }
  return [...out];
}

/** Saved opt-ins: late add-on ids only. */
export const cleanOn = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && LATE_ADDONS.includes(x)))] : []);

/** Tap an add-on: switch it off, or on again. */
export const toggleAddon = (off: readonly string[], id: string): string[] => toggleChoice(cleanOff(off), id);

/** The shelves of a tradition that its switched-off add-ons set aside (ids of its collections). */
export function hiddenShelves(trad: string, shelfIds: readonly string[], off: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const a of addonsFor(trad)) {
    if (!off.includes(a.id)) continue;
    for (const id of shelfIds) if (a.cols ? a.cols.includes(id) : !a.except?.includes(id)) out.add(id);
  }
  return out;
}

/**
 * A tradition's shelves with the switched-off add-ons' left out. `holdsCurrent`: a shelf that holds the book being
 * read stays (the chapter on screen always has its place in the menu); `showAll` ("Show all scriptures") keeps all.
 */
export function visibleShelves<C extends { id: string }>(trad: string, cols: readonly C[], off: readonly string[], holdsCurrent: (c: C) => boolean = () => false, showAll = false): C[] {
  if (showAll || !off.length) return [...cols];
  const hide = hiddenShelves(trad, cols.map((c) => c.id), off);
  return cols.filter((c) => !hide.has(c.id) || holdsCurrent(c));
}

/** Whether the menu is narrowed inside a tradition (some add-on of a chosen tradition is off). */
export const narrowed = (chosen: readonly string[], off: readonly string[]): boolean => effectiveOff(chosen, off).some((id) => chosen.includes(id.split(":")[0]));

/** What the picker saves: the traditions, the add-ons that are off and (for a preset) the Bible canon of library-layers.ts. */
export type Scope = { trads: string[]; off: string[]; canon?: "any" | "protestant" | "catholic" | "orthodox" | "ethiopian" };

/**
 * One-tap presets, in the words people use. They only set the toggles underneath (the reader can adjust after). Numbers
 * only where the catalog has exactly that many (66 = the 39 + 27 books of the Old and New Testament shelves); the
 * Catholic and Orthodox Bibles are named without a count because the catalog's Catholic shelves split Daniel's
 * Susanna and Bel into their own entries.
 */
export const PRESETS: readonly { id: string; label: string; short: string; hint: string; scope: Scope }[] = [
  { id: "protestant", label: "Protestant Bible (66 books)", short: "Protestant Bible", hint: "The Old and New Testaments, nothing added", scope: { trads: ["christianity"], off: ["christianity:deuterocanon", "christianity:apocrypha", "christianity:ethiopian", "christianity:latter-day-saint", "christianity:writings"], canon: "protestant" } },
  { id: "catholic", label: "Catholic Bible (with the Deuterocanon)", short: "Catholic Bible", hint: "Adds Tobit, Judith, Wisdom, Sirach, Baruch and the Maccabees between the Testaments", scope: { trads: ["christianity"], off: ["christianity:apocrypha", "christianity:ethiopian", "christianity:latter-day-saint", "christianity:writings"], canon: "catholic" } },
  { id: "orthodox", label: "Orthodox / Ethiopian Bible (with Enoch & Jubilees)", short: "Orthodox / Ethiopian Bible", hint: "Adds the Deuterocanon, 1 Enoch, Jubilees, the Meqabyan and 1-2 Esdras between the Testaments; canons vary by church", scope: { trads: ["christianity"], off: ["christianity:apocrypha", "christianity:latter-day-saint", "christianity:writings"], canon: "ethiopian" } },
  // the Latter-day Saint standard works: the Bible's 66 books (the King James Version in their printings) with the three
  // books of Latter-day Saint scripture after the New Testament
  { id: "latter-day-saint", label: "Latter-day Saint standard works", short: "Latter-day Saint scriptures", hint: "The Bible with the Book of Mormon, the Doctrine and Covenants and the Pearl of Great Price", scope: { trads: ["christianity"], off: ["christianity:deuterocanon", "christianity:apocrypha", "christianity:ethiopian", "christianity:writings"], canon: "protestant" } },
  { id: "quran", label: "Qur'an", short: "Qur'an", hint: "Just the Qur'an", scope: { trads: ["islam"], off: ["islam:later"], canon: "any" } },
  { id: "tanakh", label: "Tanakh (Hebrew Bible)", short: "Tanakh", hint: "Torah, Prophets and Writings", scope: { trads: ["judaism"], off: ["judaism:later"], canon: "any" } },
  { id: "everything", label: "Everything", short: "Everything", hint: "Every tradition, nothing set aside", scope: { trads: [], off: [], canon: "any" } },
];
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
/** The preset the current choice is exactly (traditions and add-ons), if any: that button shows as pressed. */
export function presetOf(chosen: readonly string[], off: readonly string[]) {
  const o = effectiveOff(chosen, off);
  return PRESETS.find((p) => sameSet(p.scope.trads, chosen) && sameSet(p.scope.off, o));
}

/**
 * The canon the menu uses: a saved Catholic or Orthodox canon needs the Deuterocanon add-on, an Ethiopian canon needs
 * the Ethiopian one; with that add-on off (set on another device, or after a preset) the canon reads as "any", so
 * Christianity never ends up with its Scripture shelves set aside.
 */
export function effectiveCanon<T extends string>(canon: T, chosen: readonly string[], off: readonly string[]): T | "any" {
  const o = effectiveOff(chosen, off);
  if ((canon === "catholic" || canon === "orthodox") && o.includes("christianity:deuterocanon")) return "any";
  if (canon === "ethiopian" && o.includes("christianity:ethiopian")) return "any";
  return canon;
}

/** "Showing: All scriptures", "Showing: Christianity", "Christianity and Judaism", "Christianity +2". */
export function showingLabel(chosen: readonly string[], nameOf: (id: string) => string | undefined, everything = "All scriptures", off: readonly string[] = []): string {
  const preset = chosen.length ? presetOf(chosen, off) : undefined;
  if (preset) return preset.short;
  const names = chosen.map(nameOf).filter((n): n is string => !!n);
  if (!names.length) return everything;
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]} +${names.length - 1}`;
}

/**
 * Home's Explore row: the curated four with no choice; else the chosen traditions, the curated tile where there is
 * one and `fallback` (a tradition's first book) for the rest, at most `max`, in the catalog's order (`all`).
 */
export function exploreList<T extends { trad: string }>(chosen: readonly string[], curated: readonly T[], all: readonly string[], fallback: (trad: string) => T | null, max = 4): T[] {
  const mine = effectiveChoice(chosen, all);
  if (!mine.length) return curated.slice(0, max);
  const out: T[] = [];
  for (const id of all) {
    if (!mine.includes(id)) continue;
    const t = curated.find((c) => c.trad === id) ?? fallback(id);
    if (t) out.push(t);
    if (out.length >= max) break;
  }
  return out.length ? out : curated.slice(0, max);
}

/* ---------- the one-time card on Home ---------- */

/**
 * The one-time "Which scriptures do you read?" card on Home, for new readers: due on a first visit (nothing saved
 * yet); saved settings from before the card existed (no flag) are a returning reader, who isn't asked (the menu's
 * "Showing: … · Edit" and Settings have it). Once answered, skipped or edited anywhere: never again.
 */
export function scripturesCardDue(saved: { scripturesAsked?: unknown } | null): boolean {
  if (!saved) return true;
  return saved.scripturesAsked === false;
}

/**
 * Which of Home's one-time notes shows now, one at a time and never a pop-up: the scriptures card first (Simple, on
 * Verses Across, while due), then Simple mode's heads-up note, but not in the same Home visit as the card (answering
 * the card doesn't bring up another note in its place). Advanced shows neither.
 */
export function homeNote(o: { simple: boolean; library: boolean; scripturesDue: boolean; headsUpDone: boolean; cardShownThisVisit: boolean; doorVisit?: boolean }): "scriptures" | "headsup" | null {
  if (!o.simple) return null;
  // the front door's first visit (front-door.ts doorVisit): both wait for a later visit, one prompt at a time
  if (o.doorVisit) return null;
  if (o.scripturesDue && !o.library) return "scriptures";
  if (o.cardShownThisVisit) return null;
  return o.headsUpDone ? null : "headsup";
}

/* ---------- the accordion library ---------- */

/**
 * The menu's open/closed state after tapping a tradition (`toggled`: what the reader opened or closed, by id; ids
 * not in it follow their default, `isOpen`). With `accordion` (Simple mode, or Advanced's "Keep one tradition open"),
 * opening one closes every other tradition; closing one, or anything below the top level, touches nothing else.
 */
export function accordionNext(toggled: Readonly<Record<string, boolean>>, id: string, isOpen: (id: string) => boolean, topIds: readonly string[], accordion: boolean): Record<string, boolean> {
  const opening = !isOpen(id);
  const next: Record<string, boolean> = { ...toggled, [id]: opening };
  if (accordion && opening && topIds.includes(id)) for (const t of topIds) if (t !== id) next[t] = false;
  return next;
}

/* ---------- the menu rows ---------- */

export type MenuRow = "home" | "study" | "plans" | "group" | "settings" | "more";
/** The labelled rows at the top of the menu (both modes): "My group" only for a reader in a group. */
export const menuRows = (inGroup: boolean): MenuRow[] => ["home", "study", "plans", ...(inGroup ? (["group"] as const) : []), "settings", "more"];

/* ---------- the Settings screen ---------- */

export type SettingsSection = "reading" | "display" | "mode" | "scriptures" | "notifications" | "privacy" | "offline" | "versions" | "about";
/**
 * The Settings screen's sections, in order. Simple: Reading, Mode, My scriptures, Privacy, About & help (which then
 * also holds Install and Offline downloads, so Simple loses nothing). Advanced adds Layout & display, Versions &
 * languages and Offline & install. Library Across has no My scriptures.
 */
export function settingsSections(simple: boolean, library: boolean): SettingsSection[] {
  const all: SettingsSection[] = simple ? ["reading", "display", "mode", "scriptures", "notifications", "privacy", "about"] : ["reading", "display", "versions", "mode", "scriptures", "notifications", "privacy", "offline", "about"];
  // (Notifications: the daily verse, Dec 14; Verses Across only)
  return library ? all.filter((s) => s !== "scriptures" && s !== "notifications") : all;
}

/* ---------- a day's dot filling in (Android haptics) ---------- */

/**
 * A tiny buzz (navigator.vibrate, Android; iPhones have no web vibration) when today's dot fills in: only when it was
 * seen empty first in this visit (not on load, when it is already filled), and once a day (`lastBuzz`, the day key).
 */
export const shouldBuzz = (wasFilled: boolean | null, nowFilled: boolean, lastBuzz: string | null, today: string) =>
  wasFilled === false && nowFilled && lastBuzz !== today;
