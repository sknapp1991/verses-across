/**
 * The lines of a passage, as a study path day shows them (components/study-path-passage.tsx) and as
 * scripts/check-study-paths.mts checks them: one resolver, so a reading the checker passes is one the day can show.
 *
 * The verses asked for (all of them, for a whole chapter). A verse this version has combined with an earlier one
 * (`cont`: "c:v", the reader's "↑ see v. 2") brings in that cell, once, so the text is whole and in this version.
 * Pure: give it a book file's chapters (chapter-store.ts fetchBook in the browser, public/texts/... in a script).
 */
import { defaultVersionIds } from "./catalog";

/** `id`: "chapter:verse" of the cell; `label`: its number as this version prints it; `note`: why it is here. */
export type PassageLine = { id: string; label: string; t: string; note?: string };
export type PassageCell = { v: string; t: string; n?: string; to?: string; cont?: string };
export type PassageChapters = Record<string, { verses: PassageCell[] } | undefined>;

export function passageLines(chapters: PassageChapters, ch: number, verse?: string, endVerse?: string): PassageLine[] {
  const from = verse ? parseInt(verse, 10) : NaN;
  const to = endVerse ? parseInt(endVerse, 10) : from;
  const label = (x: PassageCell, c: number) => x.n ?? `${c === ch ? "" : `${c}:`}${x.v}${x.to ? `–${x.to}` : ""}`;
  const out: PassageLine[] = [];
  const seen = new Set<string>();
  for (const x of chapters[String(ch)]?.verses ?? []) {
    const n = parseInt(x.v, 10);
    if (isFinite(from) && !(n >= from && n <= (isFinite(to) ? to : from))) continue;
    if (x.cont) {
      const [c, vv] = x.cont.split(":");
      const at = chapters[c]?.verses.find((y) => y.v === vv && !y.cont && y.t);
      const id = `${c}:${vv}`;
      if (at && !seen.has(id)) {
        seen.add(id);
        out.push({ id, label: label(at, Number(c)), t: at.t, note: `Verse ${x.v} is part of ${Number(c) === ch ? `verse ${vv}` : x.cont} in this version.` });
      }
      continue;
    }
    const id = `${ch}:${x.v}`;
    if (x.t && !seen.has(id)) {
      seen.add(id);
      out.push({ id, label: label(x, ch), t: x.t });
    }
  }
  return out;
}

/** The versions a day tries for a work, in order: the reader's saved ones first, then the site's defaults. */
export const passageVersions = (work: string, saved: string[] = []) => [...new Set([...saved, ...defaultVersionIds(work)])];
