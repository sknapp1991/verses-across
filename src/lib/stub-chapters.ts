/**
 * Note-only chapters (data/tipitaka-stubs.json, built by scripts/build-tipitaka-stubs.mts): the Tipitaka numbers that
 * fall inside a sutta numbered as a range (AN 4.334 is part of AN 4.304–783). Their pages keep working for readers
 * (the note links on), but they stay out of the sitemap and say noindex with a canonical to the chapter that holds the
 * text (SEO test Dec 23, E1). Plain data, no Next.js imports (the sitemap test uses it).
 */
import tipitaka from "../../data/tipitaka-stubs.json";

const STUBS: Record<string, Record<string, [number, number, number][]>> = { tipitaka: tipitaka as unknown as Record<string, [number, number, number][]> };

/** The chapter that holds a note-only chapter's text, or undefined when the chapter has its own text. */
export function stubTarget(work: string, book: string, chapter: number): number | undefined {
  const ranges = STUBS[work]?.[book];
  if (!ranges) return undefined;
  for (const [from, to, target] of ranges) if (chapter >= from && chapter <= to) return target;
  return undefined;
}

/** How many note-only chapters a work has (tests). */
export const stubCount = (work: string) =>
  Object.values(STUBS[work] ?? {}).reduce((n, ranges) => n + ranges.reduce((m, [from, to]) => m + to - from + 1, 0), 0);
