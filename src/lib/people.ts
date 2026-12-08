/**
 * People profiles (my brother, hub b81ba4ff, Dec 6: the start of a future "HistoryAcross"): every name the articles'
 * study guides know (data/articles/references.json `names`) gets a profile of its own in the private lab. The data is
 * built by scripts/build-people.mts into src/lib/people-data.ts; this file holds only the types and the slug, so the
 * founder-only Profile link on an article's name card (founder-gate.tsx ProfileSlot) can load it after the check.
 * Plain code for old Safari.
 */
import type { Depth } from "./articles";

/** An article that names the person: its title, and the depths whose study guide lists the name. */
export type PersonMention = { slug: string; title: string; depths: Depth[] };
/** A work of theirs in our library: where it opens in the reader (a version only when it is that version's work). */
export type PersonWork = { title: string; work: string; book: string; chapter: number; version?: string; note?: string };
/** The cached Wikipedia summary, as the article cards show it (CC BY-SA 4.0, credited and linked). */
export type PersonSummary = { source: "Wikipedia" | "Wiktionary"; title: string; text: string; url: string };
export type Person = {
  slug: string;
  name: string;
  aka: string[];
  summary?: PersonSummary;
  /** published articles */
  mentions: PersonMention[];
  /** articles still in review (status "review"): kept apart so a public version can show published ones only */
  review: PersonMention[];
  works: PersonWork[];
  /** our own written bio (data/people/bios-*.json), when there is one */
  bio?: PersonBio;
  /** a freely licensed picture on Wikimedia Commons (data/people/images.json, scripts/fetch-people-images.mts) */
  image?: PersonImage;
};

export type PersonKind = "person" | "deity" | "spirit" | "creature" | "legendary" | "group" | "place-thing";
export const KINDS: PersonKind[] = ["person", "deity", "spirit", "creature", "legendary", "group", "place-thing"];
export const KIND_LABEL: Record<PersonKind, string> = {
  person: "Person",
  deity: "God or goddess",
  spirit: "Spirit",
  creature: "Creature",
  legendary: "Legendary figure",
  group: "Group",
  "place-thing": "Place or thing",
};
/** The soft card colour for each kind (light and dark), for the initial card and the kind tag. */
export const KIND_TONE: Record<PersonKind | "none", string> = {
  person: "bg-[#eaf0f7] text-[#2c3e55] dark:bg-[#272c31] dark:text-[#c9d6e6]",
  deity: "bg-[#fbedd8] text-[#6b4307] dark:bg-[#38280a] dark:text-[#f3d29b]",
  spirit: "bg-[#f1ecff] text-[#4a3780] dark:bg-[#2e2641] dark:text-[#d7cbff]",
  creature: "bg-[#ddf6e9] text-[#165a3e] dark:bg-[#103324] dark:text-[#a6e6c7]",
  legendary: "bg-[#ffe9eb] text-[#7d2236] dark:bg-[#412025] dark:text-[#f5bcc6]",
  group: "bg-[#def3ff] text-[#16506e] dark:bg-[#0b2f40] dark:text-[#a9dcf5]",
  "place-thing": "bg-[#eaf3dc] text-[#435a17] dark:bg-[#263012] dark:text-[#cfe3a6]",
  none: "bg-panel text-muted",
};
/**
 * Our own bio, written for the site (data/people/bios-*.json, keyed by the exact name). Years are numbers (negative
 * for BCE) or short text ("c. 470 BCE", "5th century BCE"); null or missing when unknown. `circa`: true for both
 * years, or "born" / "died" for one. `era`: the year to place them in time (a number, the sort key), `eraNote` says
 * what it rests on: for myth figures, the earliest source that names them.
 */
export type PersonBio = {
  bio: string;
  kind: PersonKind;
  tradition: string;
  born?: number | string | null;
  died?: number | string | null;
  circa?: boolean | "born" | "died" | "both";
  era?: number | string;
  eraNote?: string;
  oneLine: string;
};
/** A Wikimedia Commons picture: hotlinked ~320 px thumbnail, its Commons page, and the credit (author, free licence). */
/** Or, where Commons has none, our own (ai: true; data/people/ai-images.json, served from public/people-img): never a
 * likeness of a real person; pageUrl, license and licenseUrl empty. */
export type PersonImage = { thumbUrl: string; pageUrl: string; artist: string; license: string; licenseUrl: string; ai?: true; alt?: string };

/**
 * A year from a bio field: a number as it is (negative = BCE), or text: "470 BCE", "c. 1483", "-470", "5th century
 * BCE" (its middle), "2nd millennium BCE". `loose`: free text (era, eraNote), where a bare number is not a year, so
 * only a year marked BCE/CE or a century counts.
 */
export function yearOf(v: unknown, loose = false): number | null {
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v !== "string" || !v.trim()) return null;
  const s = v.replace(/,/g, "");
  const big = /(\d+)(?:st|nd|rd|th)\s+(century|millennium)\s*(BCE|BC|CE|AD)?/i.exec(s);
  if (big) {
    const n = Number(big[1]);
    const mid = big[2].toLowerCase() === "century" ? n * 100 - 50 : n * 1000 - 500;
    return big[3] && /^BC/i.test(big[3]) ? -mid : mid;
  }
  const marked = /(-?\d+)\s*(BCE|BC|CE|AD)\b/i.exec(s) ?? /\b(AD|CE)\s*(\d+)/i.exec(s);
  if (marked) {
    const bce = /^BC/i.test(marked[2]);
    const n = Number(/^-?\d+$/.test(marked[1]) ? marked[1] : marked[2]);
    return bce ? -Math.abs(n) : n;
  }
  if (loose) return null;
  const bare = /^\s*(?:c\.\s*|ca\.\s*|circa\s*)?(-?\d+)\s*$/i.exec(s);
  return bare ? Number(bare[1]) : null;
}

const yr = (y: number) => String(Math.abs(y));
const sfx = (y: number) => (y < 0 ? "BCE" : "CE");

/** "c. 470–399 BCE", "1483–1546 CE", "4 BCE – 30 CE", "born 1943 CE", "died 399 BCE"; null without a year. */
export function lifeDates(b: Pick<PersonBio, "born" | "died" | "circa">): string | null {
  const born = yearOf(b.born);
  const died = yearOf(b.died);
  const cb = b.circa === true || b.circa === "both" || b.circa === "born" ? "c. " : "";
  const cd = b.circa === true || b.circa === "both" || b.circa === "died" ? "c. " : "";
  if (born !== null && died !== null) {
    if (born < 0 === died < 0) {
      const both = cb && cd;
      return both ? `c. ${yr(born)}–${yr(died)} ${sfx(died)}` : `${cb}${yr(born)}–${cd}${yr(died)} ${sfx(died)}`;
    }
    return `${cb}${yr(born)} ${sfx(born)} – ${cd}${yr(died)} ${sfx(died)}`;
  }
  if (born !== null) return `born ${cb}${yr(born)} ${sfx(born)}`;
  if (died !== null) return `died ${cd}${yr(died)} ${sfx(died)}`;
  return null;
}

const MYTH: PersonKind[] = ["deity", "spirit", "creature", "legendary", "group", "place-thing"];
/** A note that only repeats the birth year ("born 1875", "Born 1907 in Bucharest; died 1986…") adds nothing to dates. */
const echoesDates = (note: string) => /^born\b/i.test(note);

/**
 * The dates line on a card: the life dates; else, for myth figures, "earliest source: …" (eraNote); else the era as
 * text or the note as it is.
 */
export function datesLine(b: PersonBio | undefined): string {
  if (!b) return "";
  const life = lifeDates(b);
  if (life) return life;
  const note = (b.eraNote ?? "").trim();
  const era = typeof b.era === "string" ? b.era.trim() : "";
  if (note && MYTH.indexOf(b.kind) >= 0) return [era, /^earliest\b/i.test(note) ? note : `earliest source: ${note}`].filter(Boolean).join(" · ");
  return [era, note].filter(Boolean).join(" · ");
}

/** The era note under a profile's dates, when it says more than the dates do (e.g. "tradition gives 788-820 CE"). */
export function eraDetail(b: PersonBio | undefined): string {
  if (!b || !b.eraNote || !lifeDates(b) || echoesDates(b.eraNote.trim())) return "";
  return b.eraNote.trim();
}

/** The year to sort by (oldest first): the era year, else born, else died, else a year in the note; null = undated. */
export const sortYear = (p: Person): number | null =>
  !p.bio ? null : (yearOf(p.bio.era, true) ?? yearOf(p.bio.born) ?? yearOf(p.bio.died) ?? yearOf(p.bio.eraNote, true));

export type PeopleSort = "az" | "era" | "kind" | "tradition";
export const SORTS: { id: PeopleSort; label: string }[] = [
  { id: "az", label: "A–Z" },
  { id: "era", label: "By era" },
  { id: "kind", label: "By kind" },
  { id: "tradition", label: "By tradition" },
];

export const foldName = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
/** Sorted and filed by the name itself: "al-Khidr" under K. */
export const nameKey = (p: Person) => foldName(p.name).replace(/^al-/, "");
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byName = (a: Person, b: Person) => cmp(nameKey(a), nameKey(b));

/** A new list in the chosen order; ties (and everyone without the field) go A–Z, the ones without it last. */
export function sortPeople(list: Person[], sort: PeopleSort): Person[] {
  const out = list.slice();
  if (sort === "era")
    out.sort((a, b) => {
      const ya = sortYear(a);
      const yb = sortYear(b);
      if (ya === null || yb === null) return ya === yb ? byName(a, b) : ya === null ? 1 : -1;
      return ya - yb || byName(a, b);
    });
  else if (sort === "kind") {
    const at = (p: Person) => (p.bio ? KINDS.indexOf(p.bio.kind) : -1);
    out.sort((a, b) => {
      const ka = at(a) < 0 ? KINDS.length : at(a);
      const kb = at(b) < 0 ? KINDS.length : at(b);
      return ka - kb || byName(a, b);
    });
  } else if (sort === "tradition")
    out.sort((a, b) => {
      const ta = a.bio?.tradition ? foldName(a.bio.tradition) : null;
      const tb = b.bio?.tradition ? foldName(b.bio.tradition) : null;
      if (ta === null || tb === null) return ta === tb ? byName(a, b) : ta === null ? 1 : -1;
      return cmp(ta, tb) || byName(a, b);
    });
  else out.sort(byName);
  return out;
}

/** Search words over the name and other spellings; kinds and traditions: empty = all. */
export function filterPeople(list: Person[], f: { q?: string; kinds?: string[]; trads?: string[] }): Person[] {
  const words = foldName(f.q ?? "").split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if (f.kinds && f.kinds.length && !(p.bio && f.kinds.indexOf(p.bio.kind) >= 0)) return false;
    if (f.trads && f.trads.length && !(p.bio && f.trads.indexOf(p.bio.tradition) >= 0)) return false;
    if (!words.length) return true;
    const hay = foldName([p.name].concat(p.aka).join(" "));
    return words.every((w) => hay.indexOf(w) >= 0);
  });
}

/** "David Hume" → "david-hume", "Hernán Cortés" → "hernan-cortes". */
export const personSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
