/**
 * The verse of the day's text, one small file per entry of the current list (src/lib/daily.ts LIST):
 * public/daily/<DAILY_HASH>/<n>.json = { work, book, chapter, verse, t: { <version>: text } }, with every English
 * version of the work that has the passage, and the work's default version. Home's Today card and the Simple menu's
 * card read these (~1 KB) instead of the passage's whole book file (122 KB for Rig Veda 10: test round, Dec 28).
 * A reader who reads the work in another version still gets it from the book file (daily-verse.tsx).
 *
 * Older folders (an earlier list) are removed. Run after changing the list:
 *   npx tsx scripts/build-daily-verses.mts
 * scripts/test-daily-verses.mts checks the folder is there and current.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DAILY_HASH, DAILY_LIST, type Daily, type DailyFile } from "../src/lib/daily";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(path.join(ROOT, "data", "catalog.json"), "utf8")) as {
  versions: { id: string; work: string; language: string; fillsGap?: unknown }[];
};
const { SITE_SIDE } = await import("../src/lib/site");
// Library Across: its build prunes the scriptures (scripts/prune-site.mts), so there are no texts to read, and its
// pages never show the verse of the day (the Today card and the menu's card are Verses Across only).
if (SITE_SIDE === "library") {
  console.log("daily-verses: skipped (Library Across shows no verse of the day)");
  process.exit(0);
}
const { DEFAULT_VERSIONS } = await import("../src/lib/catalog");

/** The versions a file carries: the work's default first, then its other English ones. */
export function versionsOf(work: string): string[] {
  const def = DEFAULT_VERSIONS[work]?.[0];
  const en = catalog.versions.filter((v) => v.work === work && v.language === "en" && !v.fillsGap).map((v) => v.id);
  return [...new Set([...(def ? [def] : []), ...en])];
}

function textIn(d: Daily, version: string): string | undefined {
  const f = path.join(ROOT, "public", "texts", d.work, version, `${d.book}.json`);
  if (!existsSync(f)) return undefined;
  const book = JSON.parse(readFileSync(f, "utf8")) as { chapters: Record<string, { verses: { v: string; t?: string }[] }> };
  const t = book.chapters[String(d.chapter)]?.verses.find((v) => v.v === d.verse)?.t;
  return t || undefined;
}

export function buildFile(d: Daily): DailyFile {
  const t: Record<string, string> = {};
  for (const v of versionsOf(d.work)) {
    const x = textIn(d, v);
    if (x) t[v] = x;
  }
  const def = DEFAULT_VERSIONS[d.work]?.[0];
  if (!def || !t[def]) throw new Error(`no text in the default version: ${d.work}/${def}/${d.book} ${d.chapter}:${d.verse}`);
  return { work: d.work, book: d.book, chapter: d.chapter, verse: d.verse, t };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = path.join(ROOT, "public", "daily");
  const dir = path.join(base, DAILY_HASH);
  let files: DailyFile[];
  try {
    files = DAILY_LIST.map(buildFile);
  } catch (e) {
    // (a missing text fails the build: an old folder kept silently would be for another list, and Home would read every
    // day's verse from its book file again)
    console.error(`daily-verses: ${(e as Error).message}`);
    process.exit(1);
  }
  if (existsSync(base)) for (const old of readdirSync(base)) if (old !== DAILY_HASH) rmSync(path.join(base, old), { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  files.forEach((f, i) => writeFileSync(path.join(dir, `${i}.json`), JSON.stringify(f)));
  const bytes = files.reduce((n, f) => n + JSON.stringify(f).length, 0);
  console.log(`daily-verses: ${files.length} files in public/daily/${DAILY_HASH} (${Math.round(bytes / files.length)} bytes each on average)`);
}
