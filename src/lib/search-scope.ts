/**
 * What the search panel says it searches, and the All texts tradition filter (Skylar, Dec 23: "is this text as in
 * Enoch specifically? the in-between testaments? the Bible entirely?" and "a filter for what religions").
 *
 * - scopeLabel(work): the "This text" button names the text ("Bible", "1 Enoch", "Quran"), short enough for a phone.
 * - scopeLine(work): one plain line under the switch saying exactly what is searched.
 * - traditionChips / filterTraditions: All texts results are grouped per tradition already, so the filter is a cheap
 *   pass over those groups (no new search).
 */
import { booksOfWork, catalog, DEFAULT_VERSIONS, getVersion, sideOfWork } from "./catalog";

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

/* ---------- All texts: which version of each text is searched (non-English user test, Dec 23) ---------- */

/** The writing system of each language we carry (a query is matched against versions written the same way). */
const SCRIPT_OF: Record<string, string> = {
  ru: "Cyrillic", uk: "Cyrillic", el: "Greek", he: "Hebrew", yi: "Hebrew", ar: "Arabic", fa: "Arabic", ur: "Arabic",
  hi: "Devanagari", sa: "Devanagari", bn: "Bengali", pa: "Gurmukhi", ko: "Hangul", gez: "Ethiopic",
  zh: "Han", "zh-Hans": "Han", "zh-Hant": "Han", ja: "Han",
};
const scriptOfLanguage = (lang: string) => SCRIPT_OF[lang] ?? "Latin";
const SCRIPT_TESTS: [string, RegExp][] = [
  ["Arabic", /\p{Script=Arabic}/u],
  ["Hebrew", /\p{Script=Hebrew}/u],
  ["Greek", /\p{Script=Greek}/u],
  ["Cyrillic", /\p{Script=Cyrillic}/u],
  ["Devanagari", /\p{Script=Devanagari}/u],
  ["Bengali", /\p{Script=Bengali}/u],
  ["Gurmukhi", /\p{Script=Gurmukhi}/u],
  ["Hangul", /\p{Script=Hangul}/u],
  ["Ethiopic", /\p{Script=Ethiopic}/u],
  ["Han", /\p{Script=Han}/u],
];

/** The script of a query's first non-Latin letter ("Latin" when it has none: English and the other Latin-script languages). */
export function queryScript(query: string): string {
  for (const ch of query) {
    if (!/\p{L}/u.test(ch)) continue;
    for (const [name, re] of SCRIPT_TESTS) if (re.test(ch)) return name;
  }
  return "Latin";
}

/** Letters Arabic doesn't use: Urdu's own, then those Persian and Urdu share (a query with one prefers that language's versions). */
const URDU_ONLY = /[\u0679\u0688\u0691\u06BA\u06D2\u06C1\u06BE]/;
const PERSIAN_URDU = /[\u067E\u0686\u0698\u06AF\u06A9\u06CC\u06C0]/;

/** Every scripture text that All texts searches (the Library's books have their own search). */
const EVERYWHERE_WORKS: string[] = [...new Set(catalog.religions.flatMap((r) => r.collections.flatMap((c) => c.items.map((it) => it.work))))].filter(
  (w): w is string => !!w && sideOfWork(w) !== "library",
);
/** A work's versions in preference order: its defaults, then the rest (not gap-fillers). */
const versionsOf = (w: string) =>
  [...new Set([...(DEFAULT_VERSIONS[w] ?? []), ...catalog.versions.filter((v) => v.work === w && !v.fillsGap).map((v) => v.id)])].filter((v) => !!getVersion(v));

const cache = new Map<string, string[]>();
/**
 * The versions All texts searches, one per text (book ids repeat across versions of one text, so one is enough):
 * - a query in Latin letters: each text's first English default (else its first default), as before;
 * - a query in another script (الله, प्रेम, אלהים, λογος): each text's version in that script, preferring one the
 *   reader has open, and leaving out texts with none. Before this an Arabic query searched the English Quran and
 *   English Bible and found only the (Arabic-only) Hadith.
 */
export function everywhereVersions(query: string, open: string[] = []): string[] {
  const script = queryScript(query);
  // a query mixing Latin letters with another script ("love الله") searches both sets (see queryForVersion)
  const mixed = script !== "Latin" && /\p{Script=Latin}/u.test(query);
  const order = script !== "Arabic" ? [] : URDU_ONLY.test(query) ? ["ur", "fa", "ar"] : PERSIAN_URDU.test(query) ? ["fa", "ur", "ar"] : ["ar", "fa", "ur"];
  const key = `${script}|${mixed}|${order.join(",")}|${script === "Latin" ? "" : open.join(",")}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: string[] = [];
  for (const w of EVERYWHERE_WORKS) {
    const all = versionsOf(w);
    const picks: (string | undefined)[] = [];
    if (script === "Latin" || mixed) {
      const d = DEFAULT_VERSIONS[w] ?? all;
      picks.push(d.find((v) => getVersion(v)?.language === "en") ?? d.find((v) => !!getVersion(v)));
    }
    if (script !== "Latin") {
      const same = all.filter((v) => scriptOfLanguage(getVersion(v)!.language) === script);
      // a version the reader has open first; in Arabic script, Arabic before Persian and Urdu unless the query has their letters
      const rank = (v: string) => (open.includes(v) ? 0 : 1 + Math.max(0, order.indexOf(getVersion(v)!.language)));
      picks.push(same.sort((a, b) => rank(a) - rank(b))[0]);
    }
    for (const p of picks) if (p && !out.includes(p)) out.push(p);
  }
  cache.set(key, out);
  return out;
}

/**
 * The part of an All texts query that a version can match: for a mixed query ("love الله"), the Latin-letter words in
 * a Latin-script version and the Arabic words in an Arabic one (words are ANDed, so an English verse could never hold
 * الله). A single-script query is returned as it is. "" = nothing for this version to search.
 */
export function queryForVersion(query: string, version: string): string {
  const v = getVersion(version);
  if (!v || queryScript(query) === "Latin" || !/\p{Script=Latin}/u.test(query)) return query;
  const mine = scriptOfLanguage(v.language);
  return query
    .split(/\s+/)
    .filter((part) => {
      const letter = [...part].find((ch) => /\p{L}/u.test(ch));
      return !letter || queryScript(letter) === mine;
    })
    .join(" ")
    .trim();
}
