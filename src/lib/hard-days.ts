/**
 * Hard days (/hard-days; docs/psychology-for-people-and-ai.md, rec. 9): which passages show for the reader's chosen
 * scriptures (My scriptures, its add-ons and the Bible canon). Pure: no React, no storage, no catalog, so
 * scripts/test-hard-days.mts can check it. `allowed` is what helper/scope.ts allowedBooks gives: the "work/book" ids
 * inside the reader's choice, or null for everything (no choice made).
 *
 * The data and its resolving are in study-paths.ts (HARD_DAYS, resolvedCalmPath); the page is components/hard-days.tsx.
 */

type Pickable = { book: string };

/**
 * The reading to show for an entry: the first of its readings (the same passage in different works) that is inside the
 * reader's choice, or null when none is. With no choice, the first.
 */
export function pickReading<T extends Pickable>(readings: readonly T[], allowed: ReadonlySet<string> | null): T | null {
  if (!allowed) return readings[0] ?? null;
  return readings.find((r) => allowed.has(r.book)) ?? null;
}

/**
 * A part's entries as shown: inside the choice, or (`showAll`, "Show all traditions") every entry, still in the
 * reader's own edition where there is one. `hidden`: how many entries the choice leaves out.
 */
export function sectionView<E extends { readings: readonly Pickable[] }>(
  entries: readonly E[],
  allowed: ReadonlySet<string> | null,
  showAll: boolean,
): { shown: { entry: E; reading: E["readings"][number] }[]; hidden: number } {
  const shown: { entry: E; reading: E["readings"][number] }[] = [];
  let hidden = 0;
  for (const entry of entries) {
    const mine = pickReading(entry.readings, allowed);
    if (mine) shown.push({ entry, reading: mine });
    else {
      hidden++;
      if (showAll && entry.readings.length) shown.push({ entry, reading: entry.readings[0] });
    }
  }
  return { shown, hidden };
}

/** How many entries in the whole path the reader's choice leaves out (0: nothing to offer). */
export const hiddenTotal = (sections: readonly { entries: readonly { readings: readonly Pickable[] }[] }[], allowed: ReadonlySet<string> | null) =>
  sections.reduce((n, s) => n + sectionView(s.entries, allowed, false).hidden, 0);

/** The part a link names ("#grief"), or null. */
export const sectionFromHash = (hash: string, ids: readonly string[]): string | null => {
  const id = hash.replace(/^#/, "");
  return ids.includes(id) ? id : null;
};
