"use client";
/**
 * Strong's numbers: which Hebrew / Greek word each translated word stands for (public/strongs, built by
 * scripts/build-strongs.ts), and the Strong's dictionary entries (public/lexicon).
 */

/** Versions whose source tags words with Strong's numbers. */
export const TAGGED = new Set(["kjv", "web", "asv", "bbe", "rvr1909", "lsg1910", "luther1912", "greek", "hebrew"]);
/** Machine-aligned tags: often right, sometimes off by a word. */
export const APPROX = new Set(["web", "asv", "bbe", "lsg1910"]);

/** [surface words, ...Strong's numbers] in reading order. */
export type Tag = [string, ...string[]];
type BookTags = Record<string, Tag[]>; // "ch:v" → tags

export type LexEntry = {
  lemma?: string;
  translit?: string;
  pron?: string;
  def?: string;
  kjv?: string;
  deriv?: string;
  count?: number;
  verses?: number;
  orig?: number;
};

const tagCache = new Map<string, Promise<BookTags | null>>();
export function loadTags(version: string, book: string): Promise<BookTags | null> {
  if (!TAGGED.has(version)) return Promise.resolve(null);
  const k = `${version}/${book}`;
  if (!tagCache.has(k))
    tagCache.set(
      k,
      fetch(`/strongs/${version}/${book}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<BookTags>) : null))
        .catch(() => null),
    );
  return tagCache.get(k)!;
}

const lexCache = new Map<string, Promise<Record<string, LexEntry>>>();
export async function lexicon(num: string): Promise<LexEntry | null> {
  const m = /^([GH])(\d+)$/.exec(num);
  if (!m) return null;
  const shard = `${m[1]}${Math.floor(Number(m[2]) / 200)}`;
  if (!lexCache.has(shard))
    lexCache.set(
      shard,
      fetch(`/lexicon/${shard}.json`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    );
  return (await lexCache.get(shard)!)[num] ?? null;
}

export type Span = { start: number; end: number; nums: string[] };

const LETTER = /[\p{L}\p{M}\p{N}]/u;
/** Is text[start, end) a whole word (no letter glued on either side)? */
const whole = (text: string, start: number, end: number) => !LETTER.test(text.charAt(start - 1)) && !LETTER.test(text.charAt(end));

/** The next place `surface` sits in `text` from `pos` as a whole word (exact case first, then any case), or -1. */
function findWhole(text: string, lower: string, surface: string, pos: number) {
  for (const [hay, needle] of [
    [text, surface],
    [lower, surface.toLowerCase()],
  ]) {
    for (let i = hay.indexOf(needle, pos); i >= 0; i = hay.indexOf(needle, i + 1)) if (whole(text, i, i + needle.length)) return i;
  }
  return -1;
}

/**
 * Where each tagged word sits in our verse text (searched in order; the tags follow the text). A tag matches a whole
 * word ("in" is not found inside "beginning"); a surface that only occurs inside a longer word is left out.
 */
export function spans(text: string, tags: Tag[]): Span[] {
  const out: Span[] = [];
  const lower = text.toLowerCase();
  let pos = 0;
  for (const [surface, ...nums] of tags) {
    if (!surface) continue;
    const i = findWhole(text, lower, surface, pos);
    if (i < 0) continue;
    out.push({ start: i, end: i + surface.length, nums });
    pos = i + surface.length;
  }
  return out;
}
