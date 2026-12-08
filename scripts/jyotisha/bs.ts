/**
 * Brihat Samhita (Iyer 1884): the tables scripts/import-jyotisha.ts reads for this book. Two proofreaders work on it
 * at once, so the tables live in bs-part1.ts (Part I, chapters 1–47) and bs-part2.ts (Part II, chapters 48–106) and
 * are merged here. Line numbers point into data/raw/vedic-astro/b29353130/b29353130_djvu.txt.
 */
import * as A from "./bs-part1";
import * as B from "./bs-part2";

export const HEADS: Record<number, number> = { ...A.HEADS, ...B.HEADS };
export const STARTS: Record<string, string> = { ...A.STARTS, ...B.STARTS };
export const COUNTS: Record<number, number> = { ...A.COUNTS, ...B.COUNTS };
export const FIXES: Record<string, [string, string][]> = { ...A.FIXES, ...B.FIXES };
export const TITLES: Record<number, string> = { ...A.TITLES, ...B.TITLES };
export const ABSENT: string[] = [...A.ABSENT, ...B.ABSENT];
export const PROSE: number[] = [...A.PROSE, ...B.PROSE];
/** Iyer's notes and glossaries in the text (start line → end line, exclusive) and extra footnote-start lines. */
export const NOTES: Record<number, number> = { ...A.NOTES, ...B.NOTES };
export const FOOT: number[] = [...A.FOOT, ...B.FOOT];

/** Each part's table alone, for the parser (a part whose table is still empty falls back to finding headings). */
export const HEADS_PART1 = A.HEADS;
export const HEADS_PART2 = B.HEADS;
/** The line of Part II's first heading, "CILAPTER T. (48)". */
export const PART2_LINE = 14287;
