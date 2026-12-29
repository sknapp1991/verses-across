"use client";
/**
 * Strong's numbers: which Hebrew / Greek word each translated word stands for (public/strongs, built by
 * scripts/build-strongs.ts), and the Strong's dictionary entries (public/lexicon).
 */

/**
 * Versions whose Strong's numbers we show (KJV+ numbers, Words-mode links, the word card's renderings).
 * WEB and ASV were hidden on Dec 28 (eBible's machine alignment put "God" = H8064, heaven, in WEB Gen 1:1) and came
 * back the same day only after scripts/realign-strongs.ts re-tagged them (and BBE) from the KJV's hand tagging and
 * scripts/test-strongs-key.mts measured them at 95%+ on a hand answer key (WEB 97.7%, ASV 98.0%, BBE 97.4% of
 * content words). Every version here must pass that test.
 * Louis Segond 1910 (lsg1910) was hidden the same day (grammar words carried wrong numbers: "je", "mon", "manquerai"
 * = H3068, the LORD, in Ps 23:1; content words 94.8%) and came back once realign-strongs.ts tagged the French text
 * afresh (grammar words never tagged; word habits learned from the whole Bible and through the KJV's hand tagging):
 * 97.7% of 914 tagged content words on a hand key of Gen 1, Ps 23, John 1, Rom 8 (99.0% on the held-back half).
 * The Berean Standard Bible (bsb) came the same day from its publisher's own translation tables (public domain;
 * scripts/build-bsb-strongs.ts), so it is tagged by the translators, not machine-matched, and is not in APPROX:
 * 97.4% (1,016 of 1,043 scored words) on its key for the same four chapters as first frozen, before any key entry was
 * changed (that is the figure to quote). After reading the misses, two key entries were removed and three changed where
 * the key had followed the KJV's Greek text, which the BSB does not translate: 97.9% (1,018 of 1,040) on today's tags.
 * The key's non-copied answers were written by an AI helper from the Hebrew/Greek, not reviewed by a person
 * (scripts/test-strongs-key.mts).
 * Diodati (Italian, diodati), the Synodal (Russian, synodal) and the Bíblia Livre (Portuguese, blivre) were added
 * Dec 28 the same way as Louis Segond (realign-strongs.ts: each language's grammar words never tagged; word habits
 * learned from the whole Bible and through the KJV), each measured on its own key of the same four chapters, answered
 * from the Hebrew/Greek by an AI helper (Claude) before any tags existed, not reviewed by a person. Tuned on Gen 1 +
 * John 1 only; Ps 23 + Rom 8 held back:
 *   Diodati 96.7% of 900 tagged content words (held-back half 97.6%; 96.5% on the first, untuned run);
 *   Synodal 96.4% of 898 (held-back 97.2%; 93.7% before tuning: learning stem = first 4 letters, Greek pronoun numbers);
 *   Bíblia Livre 95.6% of 937 (held-back 97.0%; tuned half 95.0%, the closest to the bar). Its key accepts only G3708
 *   for the "see" verbs where the other keys also accept G1492 (two spellings of one verb), so it is the strictest key.
 * Grammar words never carry a number in any of these: test-strongs-key.mts checks with its own word lists (GATE),
 * not the tagger's (Dec 29, after "nè", "чрез", "dele" were found tagged).
 * Drop a version from here, not its files, if its numbers are ever found wrong again.
 */
export const TAGGED = new Set(["kjv", "web", "asv", "bbe", "bsb", "lsg1910", "diodati", "synodal", "blivre", "rvr1909", "luther1912", "greek", "hebrew"]);
/** Machine-aligned tags: often right, sometimes off by a word. */
export const APPROX = new Set(["web", "asv", "bbe", "lsg1910", "diodati", "synodal", "blivre"]);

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

/** Strong's derivation note for "Comes from: …": its own leading "from" dropped ("from H7218" → "H7218"). */
export function derivText(deriv: string | undefined): string {
  return (deriv ?? "").replace(/^\s*from\s+/i, "").trim();
}

/**
 * Strong's "KJV renders it" list in plain words. Strong's marks a rendering that is only part of a phrase (an idiom,
 * or a word added around it) with X or + ("[idiom]" in our Hebrew data); those get a * after them instead, and
 * phrase says whether any did (the card then explains the *).
 */
export function kjvRenderings(kjv: string | undefined): { text: string; phrase: boolean } {
  const src = (kjv ?? "").trim();
  // top-level items (commas inside brackets belong to their item: "chief(-est place, man, things)")
  const items: string[] = [];
  let depth = 0, from = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) items.push(src.slice(from, i)), (from = i + 1);
  }
  items.push(src.slice(from));
  const MARK = /\[(?:idiom|phrase)\]|(^|[\s(])[X+](?=\s)/g;
  let phrase = false;
  const out = items.map((raw, i) => {
    const end = i === items.length - 1 && /\.\s*$/.test(raw) ? "." : "";
    const item = end ? raw.replace(/\.\s*$/, "") : raw;
    if (!item.match(MARK)) return raw.trim();
    phrase = true;
    const clean = item.replace(MARK, "$1").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\(\)/g, "").replace(/\s+/g, " ").trim();
    return `${clean}*${end}`;
  });
  return { text: out.join(", "), phrase };
}

/** KJV+ verses waiting for their numbers: those near the screen first, otherwise in the order they asked; the next max. */
export function nextSlice<T extends { v: string }>(waiting: T[], near: Set<string> | null, max: number): T[] {
  const first = near ? waiting.filter((j) => near.has(j.v)) : [];
  const rest = near ? waiting.filter((j) => !near.has(j.v)) : waiting;
  return [...first, ...rest].slice(0, max);
}

/** How far past a KJV+ number's own box (about 26×12 px) a tap still counts: on touch, enough for a ~32 px target. */
export function tapPad(w: number, h: number, coarse: boolean) {
  const target = coarse ? 32 : 0;
  return { x: Math.max(4, (target - w) / 2), y: Math.max(4, (target - h) / 2) };
}
