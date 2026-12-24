/**
 * What the search panel says it searches, and the All texts tradition filter (Skylar, Dec 23: "is this text as in
 * Enoch specifically? the in-between testaments? the Bible entirely?" and "a filter for what religions").
 *
 * - scopeLabel(work): the "This text" button names the text ("Bible", "1 Enoch", "Quran"), short enough for a phone.
 * - scopeLine(work): one plain line under the switch saying exactly what is searched.
 * - traditionChips / filterTraditions: All texts results are grouped per tradition already, so the filter is a cheap
 *   pass over those groups (no new search).
 */
import { booksOfWork, catalog } from "./catalog";

const workName = (work: string) => catalog.works.find((w) => w.id === work)?.name ?? work;

/** A work's short name for the "This text" button: "The Quran" → "Quran", "Tanakh (Hebrew Bible)" → "Tanakh". */
export function scopeLabel(work: string): string {
  if (work === "bible") return "Bible";
  let n = workName(work)
    .replace(/^The\s+/, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
  // "Josephus: Antiquities and Wars of the Jews" → "Josephus"; "Diodorus Siculus, The Library of History" → "Diodorus Siculus"
  const cut = n.search(/[:,]/);
  if (cut > 2) n = n.slice(0, cut).trim();
  return n || work;
}


/**
 * Shelves whose texts people might take for part of the Bible (the Apocrypha & Deuterocanon, the Ethiopian canon's
 * extra books): their line says plainly that this site searches them separately from the Bible (several are in the Ethiopian Orthodox Bible, so not "not the Bible"). Not the Fathers, City of God etc.
 */
const BIBLE_ADJACENT = new Set(["apocrypha", "ethiopian-ot", "ethiopian-nt"]);
const bibleAdjacent = (work: string) =>
  catalog.religions.some((r) => r.id === "christianity" && r.collections.some((c) => BIBLE_ADJACENT.has(c.id) && c.items.some((i) => i.work === work)));

/**
 * The plain line under the switch, for "This text": what exactly is searched (two lines at most on a 360px phone).
 * Many texts here are partial (the Lotus Sutra abridged, Jatakas 1-40, the Masnavi's Book I…) and the catalog has no
 * mark for that, so the line counts what is on this site rather than saying "all of".
 */
export function scopeLine(work: string): string {
  if (work === "bible") return "Both Testaments, plus the Apocrypha where a version has it. Enoch, Jubilees: separate, in All texts.";
  if (work === "tanakh") return "The Tanakh: Torah, Prophets and Writings.";
  const books = booksOfWork(work);
  const chapters = books.reduce((n, b) => n + (b.chapters ?? 0), 0);
  const what = books.length > 1 ? `its ${books.length} books on this site` : chapters > 1 ? `its ${chapters} chapters on this site` : "the text on this site";
  // the name without a trailing bracket ("Pali Canon (Tipiṭaka)" → "Pali Canon"), so long names still fit
  const name = workName(work).replace(/\s*\([^)]*\)\s*$/, "");
  return `${name}: ${what}${bibleAdjacent(work) ? ", kept separate from the Bible" : ""}.`;
}

export type TraditionGroup = { id: string; name: string; count: number };
export type TraditionChip = { id: string; name: string; count: number; on: boolean };

/**
 * The tradition chips for All texts: every tradition with results (in the results' order), plus any chosen one that
 * has none this time (shown with 0, so it can still be switched off).
 */
export function traditionChips(tree: TraditionGroup[], chosen: string[]): TraditionChip[] {
  const chips: TraditionChip[] = tree.map((r) => ({ id: r.id, name: r.name, count: r.count, on: chosen.includes(r.id) }));
  for (const id of chosen) {
    if (chips.some((c) => c.id === id)) continue;
    const r = catalog.religions.find((x) => x.id === id);
    if (r) chips.push({ id, name: r.name, count: 0, on: true });
  }
  return chips;
}

/** The groups of the chosen traditions (all of them when none is chosen), and how many verses they hold. */
export function filterTraditions<T extends TraditionGroup>(tree: T[], chosen: string[]): { shown: T[]; count: number } {
  const shown = chosen.length ? tree.filter((r) => chosen.includes(r.id)) : tree;
  return { shown, count: shown.reduce((n, r) => n + r.count, 0) };
}

/** Tapping a tradition chip: adds or removes it; "All" (null) clears the choice. */
export function toggleTradition(chosen: string[], id: string | null): string[] {
  if (id === null) return [];
  return chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id];
}

/** The "All" chip's count: every grouped hit (so it adds up to the chips, a book on two shelves counted once). */
export const groupedTotal = (tree: TraditionGroup[]) => tree.reduce((n, r) => n + r.count, 0);

/** A two-option radio group's arrow keys: any arrow moves to the other option; other keys do nothing (null). */
export function radioArrow(key: string, current: boolean): boolean | null {
  return ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key) ? !current : null;
}

/**
 * What a box of results shows while the next search's results load: the new ones once they are in, else the previous
 * ones (no flicker while typing), and nothing when the box is empty.
 */
export function latestOr<T>(key: string, got: { key: string; list: T[] } | null): T[] {
  if (!key) return [];
  return got?.list ?? [];
}
