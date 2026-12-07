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
};

/** "David Hume" → "david-hume", "Hernán Cortés" → "hernan-cortes". */
export const personSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
