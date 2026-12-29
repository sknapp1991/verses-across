/**
 * Which "Not in every Bible" verses (data/bible-differences-marks.json) are missing altogether from the rows on screen,
 * so the reader can say so where they would have been. A passage is named whole ("Verses 9–20").
 */
export type Omitted = { label: string; id: string };

/**
 * The marks that stand for a longer passage (data/bible-differences.json from/to/through; checked by the test):
 * its last verse in this chapter, and the name of the whole.
 */
export const PASSAGES: Record<string, { to: number; label: string }> = {
  "mrk-16-9": { to: 20, label: "Verses 9\u201320" },
  "jhn-7-53": { to: 53, label: "Verses 7:53\u20138:11" },
  "rom-16-25": { to: 27, label: "Verses 25\u201327" },
};

/**
 * Versions that do print a marked passage, at another place: the closing praise of Romans at 14:24-26 (WEB) or in
 * 14:23 (Synodal), and John 7:53 inside 8:1 (the Hebrew). With one of them on screen there is nothing "left out".
 */
export const PLACED_ELSEWHERE: Record<string, string[]> = {
  "rom-16-25": ["web", "synodal"],
  "jhn-7-53": ["hebrew"],
};

/**
 * Keyed by the id of the row each mark follows; "" when it comes before the first row. `rowIds` come only from versions
 * that have the chapter, so no rows (the book or chapter is missing) marks nothing; and a gap wider than the marked
 * verses (a fragmentary text's lacuna) is not marked either.
 */
export function omittedVerses(marks: Record<string, string>, book: string, chapter: number, rowIds: string[], versions: string[] = []): Map<string, Omitted> {
  const out = new Map<string, Omitted>();
  if (!rowIds.length) return out;
  const nums = rowIds.map((v) => parseInt(v, 10));
  const have = new Set(nums);
  const last = Math.max(...nums);
  const prefix = `${book}/${chapter}/`;
  const missing = Object.keys(marks)
    .filter((k) => k.startsWith(prefix))
    .map((k) => {
      const n = Number(k.slice(prefix.length));
      const id = marks[k];
      const passage = PASSAGES[id];
      // the whole passage only when none of its verses here is printed
      let to = passage ? passage.to : n;
      for (let v = n + 1; v <= to; v++) if (have.has(v)) to = n;
      return { n, to, id, label: passage && to === passage.to ? passage.label : undefined };
    })
    .filter((m) => Number.isInteger(m.n) && !have.has(m.n) && !PLACED_ELSEWHERE[m.id]?.some((v) => versions.includes(v)))
    .sort((a, b) => a.n - b.n);
  for (let i = 0; i < missing.length; ) {
    let j = i;
    while (j + 1 < missing.length && missing[j + 1].n === missing[j].to + 1) j++;
    const first = missing[i].n;
    const end = missing[j].to;
    // the neighbours must be there (or the chapter begin or end): otherwise more than these verses is missing
    if ((first === 1 || have.has(first - 1)) && (end >= last || have.has(end + 1))) {
      const after = rowIds.filter((v) => parseInt(v, 10) < first).pop() ?? "";
      const label = i === j && missing[i].label ? missing[i].label! : first === end ? `Verse ${first}` : `Verses ${first}\u2013${end}`;
      out.set(after, { label, id: missing[i].id });
    }
    i = j + 1;
  }
  return out;
}
