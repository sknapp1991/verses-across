/**
 * Charles's edition sets daggers round words he holds to be corrupt. The import leaves the signs out and keeps the
 * words, so each chapter with such a place says so in its note. The places (read on the page images) are in
 * scripts/data/charles-daggers.json: {book, chapter, verse, words, single?, after?}; "words" must stand in that verse
 * ("after": the words before them, given where they stand more than once in the verse).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, type Verse } from "./world";

type Site = { book: string; chapter: number; verse: number | string; words: string; single?: boolean; after?: string };
const sites = JSON.parse(readFileSync(path.join(ROOT, "scripts", "data", "charles-daggers.json"), "utf8")) as Site[];

/** Books of the volume that Charles did not translate himself: the sign is his edition's. */
const NOT_HIS = new Set(["pss", "3bar", "aristeas"]);

export function daggerNotes<C extends { verses: Verse[]; note?: string }>(book: string, chapters: C[]): C[] {
  for (const s of sites) if (s.book === book && !chapters[s.chapter - 1]) throw new Error(`dagger site: no chapter ${book} ${s.chapter}`);
  return chapters.map((c, i) => {
    const here = sites.filter((s) => s.book === book && s.chapter === i + 1);
    if (!here.length) return c;
    const list = here.map((s) => {
      const v = c.verses.find((x) => x.v === String(s.verse));
      if (!v || !v.t.includes(s.words) || (s.after && !v.t.replace(/\s+/g, " ").includes(`${s.after} ${s.words}`))) throw new Error(`dagger site: "${s.words}" is not in ${book} ${s.chapter}:${s.verse}`);
      return `${s.single ? "a single dagger at " : ""}"${s.words.replace(/\s*\n+\s*/g, " ")}" (verse ${s.verse}${s.after ? `, after "${s.after}"` : ""})`;
    });
    const note = `${NOT_HIS.has(book) ? "Charles's edition marks" : "Charles marks"} these words as corrupt: ${list.join("; ")}.`;
    return { ...c, note: c.note ? `${c.note} ${note}` : note };
  });
}
