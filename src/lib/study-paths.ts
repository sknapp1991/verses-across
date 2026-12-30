/**
 * Study paths (/study-paths, Study lab): guided courses of lessons that read across traditions, at your own pace (my
 * brother, hub bcb361d0, Dec 13: no schedule; the data still stores weeks of days, shown as "parts" of "lessons"). Each day
 * pairs a few chapters that are on the site, with a short neutral note on why they sit together, one reflection
 * question, and each week a question a study group could talk over. Every reading in the path files was checked with findBook
 * (the work, book and chapter exist) and every quoted line against the site's own text (Nov 26). Notes keep to what
 * the texts say: no tradition is ranked above another.
 *
 * Hebrew Bible passages link to the Tanakh (JPS 1917 + Masoretic text), so their verse numbers are the Jewish ones
 * (Psalm 19:2 = KJV 19:1); New Testament and deuterocanonical books link to the Bible.
 *
 * The paths live in data/study-paths/<id>.json (Dec 9, hub 1f114941); this file keeps their types and the resolving.
 */
import { chapterTitle, findBook, readHref } from "./catalog";
import { readingId } from "./study-path-progress";
import articleIndex from "../../public/articles/index.json";
// the paths, one file each (below: PATH_FILES); adding a path adds a line here
import pathOrder from "../../data/study-paths/index.json";
import creation from "../../data/study-paths/creation.json";
import word from "../../data/study-paths/word.json";
import mercy from "../../data/study-paths/mercy.json";
import water from "../../data/study-paths/water.json";
import kabbalah from "../../data/study-paths/kabbalah.json";
import jonathanAndDavid from "../../data/study-paths/jonathan-and-david.json";
import firstWeekBible from "../../data/study-paths/first-week-bible.json";
// the plants along the trails and their short lessons (hub 1f114941)
import floraFile from "../../data/study-paths/flora.json";
// the calm paths (below: CALM_PATH_FILES): Hard days, /hard-days
import hardDays from "../../data/study-paths/hard-days.json";

/** A chapter to read. `v` is the verses to look at (shown, and the first one is the link's anchor). */
export type Reading = { work: string; book: string; chapter: number; v?: string; label?: string; name?: string };
export type Day = { title: string; readings: Reading[]; article?: string; note: string; question: string };
export type Week = { title: string; group: string; days: Day[] };
/**
 * `length`: a path that isn't four weeks of five days says so (checked by scripts/check-study-paths.mts).
 * `flora`: the plants drawn along its trail, ids from data/study-paths/flora.json (FLORA.default when left out).
 */
export type StudyPath = { id: string; title: string; blurb: string; length?: { weeks: number; days: number }; flora?: string[]; weeks: Week[] };

/**
 * A plant along the trails (my brother, hub 1f114941): its names, a short lesson on it in the ancient world,
 * references into our own texts, and why it is on each path (`why[pathId]`, or `why["*"]`).
 */
export type Plant = { name: string; names: string; lesson: string; refs: Reading[]; why: Record<string, string> };
export const FLORA = floraFile as unknown as { default: string[]; plants: Record<string, Plant> };
/** The plant ids along a path's trail. */
export const floraOf = (p: Pick<StudyPath, "flora">): string[] => (p.flora ?? FLORA.default).filter((id) => !!FLORA.plants[id]);

/*
 * The paths themselves are data (hub 1f114941, plan item 3): one file each, data/study-paths/<id>.json, in the order
 * of data/study-paths/index.json (their order on the map). Imported here, so they are bundled at build time like the
 * catalog (no file reads at run time: Cloudflare Workers and prerender alike). Adding a path: its file, its id in
 * index.json, and one import line at the top of this file; scripts/check-study-paths.mts checks the three agree and
 * checks every reading (docs/study-paths-authoring.md).
 */

/** Every path file by id (the files' shape is checked by scripts/check-study-paths.mts, not by the compiler). */
export const PATH_FILES: Record<string, StudyPath> = { creation, word, mercy, water, kabbalah, "jonathan-and-david": jonathanAndDavid, "first-week-bible": firstWeekBible } as unknown as Record<string, StudyPath>;
/** The order on the map (data/study-paths/index.json). */
export const PATH_ORDER: string[] = pathOrder;

export const STUDY_PATHS: StudyPath[] = PATH_ORDER.map((id) => PATH_FILES[id]).filter((p): p is StudyPath => !!p);

/* ---------------- resolved for the page (server side) ---------------- */

/** `parts`: the passage, for its verse card (study-paths.tsx). */
export type ResolvedReading = { id: string; label: string; tradition: string; href: string; parts: { work: string; book: string; chapter: number; verse?: string; endVerse?: string } };
export type ResolvedDay = Omit<Day, "readings" | "article"> & { readings: ResolvedReading[]; article?: { title: string; href: string } };
export type ResolvedPlant = { id: string; name: string; names: string; lesson: string; why: string; refs: { label: string; href: string }[] };
export type ResolvedPath = Omit<StudyPath, "weeks" | "flora"> & { weeks: (Omit<Week, "days"> & { days: ResolvedDay[] })[]; flora: ResolvedPlant[] };

const COLON = new Set(["bible", "tanakh", "quran"]);

export function resolveReading(r: Reading): ResolvedReading | null {
  const b = findBook(r.work, r.book);
  if (!b || !b.chapters || r.chapter < 1 || r.chapter > b.chapters) return null; // (never shown if it went missing)
  const base = r.label ?? chapterTitle(b, r.chapter);
  let label = !r.v ? base : !r.label && COLON.has(r.work) ? `${base}:${r.v}` : `${base}, verse${/[-,]/.test(r.v) ? "s" : ""} ${r.v}`;
  if (r.name) label += ` (${r.name})`;
  const vs = r.v ? r.v.split(/[-,]/) : [];
  const anchor = vs[0];
  const last = vs.length > 1 ? vs[vs.length - 1] : undefined;
  return {
    id: readingId(r),
    label,
    tradition: b.religion.name,
    href: readHref({ work: r.work, book: r.book, chapter: r.chapter }, undefined, anchor),
    parts: { work: r.work, book: r.book, chapter: r.chapter, verse: anchor, ...(last ? { endVerse: last } : {}) },
  };
}

type ArticleMeta = { slug: string; title: string; status: string };
const PUBLISHED = new Map((articleIndex as ArticleMeta[]).filter((a) => a.status === "published").map((a) => [a.slug, a.title]));

/**
 * A day's readings as the site shows them: the ones that resolve (a book gone missing is left out). The day page
 * (through resolvedPaths), the reader's bar and the lab's Today page all count readings with this, so "1 of 2" agrees.
 */
export function resolveReadings(readings: Reading[]): ResolvedReading[] {
  return readings.map(resolveReading).filter((x): x is ResolvedReading => !!x);
}

/** The reading ids of week w, day d of a path, in order (for the read marks: study-path-progress.ts). */
export function dayReadingIds(pathId: string, w: number, d: number): string[] | null {
  const day = STUDY_PATHS.find((p) => p.id === pathId)?.weeks[w]?.days[d];
  return day ? resolveReadings(day.readings).map((r) => r.id) : null;
}

/** A path's plants, ready to show (a reference that no longer resolves is left out). */
export function resolvedFlora(p: StudyPath): ResolvedPlant[] {
  return floraOf(p).map((id) => {
    const x = FLORA.plants[id];
    return {
      id,
      name: x.name,
      names: x.names,
      lesson: x.lesson,
      why: x.why[p.id] ?? x.why["*"] ?? "",
      refs: resolveReadings(x.refs).map((r) => ({ label: r.label, href: r.href })),
    };
  });
}

export function resolvedPaths(): ResolvedPath[] {
  return STUDY_PATHS.map((p) => ({
    ...p,
    flora: resolvedFlora(p),
    weeks: p.weeks.map((w) => ({
      ...w,
      days: w.days.map(({ readings, article, ...d }) => {
        const title = article ? PUBLISHED.get(article) : undefined;
        return {
          ...d,
          readings: resolveReadings(readings),
          ...(article && title ? { article: { title, href: `/articles/${article}` } } : {}),
        };
      }),
    })),
  }));
}

/* ---------------- calm paths (Hard days) ---------------- */

/*
 * A calm path (docs/psychology-for-people-and-ai.md, rec. 9, "Hard days"): the same readings as a study path, resolved
 * and checked the same way (resolveReading, scripts/check-study-paths.mts) and shown with the same verse card
 * (study-path-passage.tsx), but in parts by feeling rather than lessons in order. Nothing is stored: no marks, no
 * progress, no trail, no badges, no reflection questions, only one short neutral line on what each passage is.
 * Not on the study path map or in STUDY_PATHS (so not in Today, lab badges or the trail). Page: /hard-days.
 *
 * An entry's `readings` are the same passage in different works (Psalm 23 in the Tanakh and in the Bible): the first
 * one inside the reader's chosen scriptures is shown (lib/hard-days.ts). `version`: the version to show first after
 * the reader's own (the Guru Granth's English, where the site's default puts the Gurmukhi first).
 */
export type CalmReading = Reading & { version?: string };
export type CalmEntry = { readings: CalmReading[]; line: string };
export type CalmSection = { id: string; title: string; entries: CalmEntry[] };
export type CalmPath = { id: string; title: string; blurb: string; sections: CalmSection[] };

/** Every calm path by id (shape checked by scripts/check-study-paths.mts). */
export const CALM_PATH_FILES: Record<string, CalmPath> = { "hard-days": hardDays } as unknown as Record<string, CalmPath>;
export const HARD_DAYS: CalmPath = CALM_PATH_FILES["hard-days"];

/** `book`: "work/book", what the reader's chosen scriptures are checked against (helper/scope.ts allowedBooks). */
export type ResolvedCalmReading = ResolvedReading & { book: string; version?: string };
export type ResolvedCalmPath = Omit<CalmPath, "sections"> & {
  sections: (Omit<CalmSection, "entries"> & { entries: { line: string; readings: ResolvedCalmReading[] }[] })[];
};

/** A calm path ready for its page (server side): a reading that doesn't resolve is left out, and so is an entry with none. */
export function resolvedCalmPath(p: CalmPath): ResolvedCalmPath {
  return {
    ...p,
    sections: p.sections.map((s) => ({
      ...s,
      entries: s.entries
        .map((e) => ({
          line: e.line,
          readings: e.readings.flatMap((r) => {
            const x = resolveReading(r);
            return x ? [{ ...x, book: `${r.work}/${r.book}`, ...(r.version ? { version: r.version } : {}) }] : [];
          }),
        }))
        .filter((e) => e.readings.length),
    })),
  };
}
