/**
 * One plain line per chapter, "written with AI" (docs/chapter-summaries-plan.md), shown beside the chapter links on a
 * book's own page (chapter-list.tsx). One file per book, data/chapter-summaries/<work>/<book>.json: {"1": "line"}.
 * Checked by scripts/check-chapter-summaries.mts.
 *
 * Server only (landing-page.tsx): don't import this into a browser component.
 *
 * CHAPTER_LINES_PUBLIC: while false, no page shows a line. A book's lines also need its
 * checkedBy set (a second reader), whatever the flag says. Otherwise the pages draw the number grid as before.
 */
import gen from "../../data/chapter-summaries/bible/gen.json";
import mrk from "../../data/chapter-summaries/bible/mrk.json";
import dhp from "../../data/chapter-summaries/dhammapada/dhp.json";
import quran from "../../data/chapter-summaries/quran/quran.json";

export const CHAPTER_LINES_PUBLIC: boolean = false;
/** A line's length limit, in characters. */
export const MAX_LINE = 90;

export type ChapterLines = Readonly<Record<string, string>>;

export type ChapterSummaries = {
  work: string;
  book: string;
  /** Who read the lines against the chapters: null until a second reader has. */
  checkedBy: string | null;
  lines: ChapterLines;
};

export const CHAPTER_SUMMARIES: readonly ChapterSummaries[] = [
  { work: "bible", book: "gen", checkedBy: null, lines: gen },
  { work: "bible", book: "mrk", checkedBy: null, lines: mrk },
  { work: "dhammapada", book: "dhp", checkedBy: null, lines: dhp },
  { work: "quran", book: "quran", checkedBy: null, lines: quran },
];

/** A book's lines, when the site shows them: the flag is on and a second reader is named. */
export function chapterLinesOf(
  work: string,
  book: string,
  show: boolean = CHAPTER_LINES_PUBLIC,
  all: readonly ChapterSummaries[] = CHAPTER_SUMMARIES,
): ChapterSummaries | undefined {
  return show ? all.find((s) => s.work === work && s.book === book && !!s.checkedBy) : undefined;
}
