import type { Chapter, Verse } from "./schema";

export type AlignedRow = { v: string; cells: (Verse | null)[] };

function verseOrder(a: string, b: string) {
  return parseInt(a) - parseInt(b) || a.localeCompare(b);
}

/**
 * A verse whose cell covers later verses (`to`, e.g. Rodwell's Qur'an 2:1 "to":"2") stands for them as well.
 * Some imports wrote a `cont` slot for each covered verse; others (Rodwell, Sale, the Tao Te Ching Chinese,
 * Thibaut, …) did not. Fill the missing slots here so a covered verse reads "joined with v. 1" instead of
 * looking absent ("Not present in this version" told readers a translator had left out part of the text).
 * Only same-chapter ranges can be filled from one chapter; a cross-chapter range ("40:5") relies on the next
 * chapter's own `cont` slots. A verse the version really has is never replaced.
 * Bounds: a `to` at or below its verse, or more than MAX_SPAN past it (the longest real one is 6), is a slip and
 * is ignored, so a bad `to` can't add rows. A range may end past the version's last listed verse: that is real
 * (Rodwell 16:127 "to":"128", the Tao Te Ching's 1 "to":"4"), so the last verse id is not a bound.
 */
const MAX_SPAN = 50;
export function rangeSlots(chapter: Chapter | undefined): Map<string, Verse> {
  const m = new Map<string, Verse>();
  for (const v of chapter?.verses ?? []) m.set(v.v, v);
  if (!chapter) return m;
  for (const v of chapter.verses) {
    if (!v.to || v.cont || v.to.includes(":")) continue;
    const from = parseInt(v.v);
    const to = parseInt(v.to);
    if (!(to > from) || to - from > MAX_SPAN) continue;
    for (let k = from + 1; k <= to; k++) {
      const id = String(k);
      if (!m.has(id)) m.set(id, { v: id, t: "", cont: `${chapter.chapter}:${v.v}` });
    }
  }
  return m;
}

/**
 * Line up several versions of one chapter by canonical verse id.
 * All chapter files are already in the work's canonical versification (the importer applies
 * data/versification/<version>.json), so alignment is a union of verse ids. A version without
 * a verse gets `null` (rendered as a gap) — text is never shifted to fill a hole. A verse inside
 * another verse's range (`to`) gets a continuation cell pointing at that verse (see rangeSlots).
 * Columns that are still loading are passed as `undefined` and also yield `null` cells.
 */
export function alignVerses(columns: (Chapter | undefined)[]): AlignedRow[] {
  const ids = new Set<string>();
  const maps = columns.map((c) => {
    const m = rangeSlots(c);
    for (const id of m.keys()) ids.add(id);
    return m;
  });
  return [...ids].sort(verseOrder).map((v) => ({ v, cells: maps.map((m) => m.get(v) ?? null) }));
}

/** The label for a ranged cell when the version gives no number of its own: "1–2", or "39:30–40:5" across chapters. */
export function rangeLabel(verse: Verse, chapter: number): string | undefined {
  if (!verse.to || verse.cont) return undefined;
  return verse.to.includes(":") ? `${chapter}:${verse.v}–${verse.to}` : `${verse.v}–${verse.to}`;
}
