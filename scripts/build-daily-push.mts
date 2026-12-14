/**
 * The daily verse notification's text (Skylar's OK, Dec 14): public/daily-push.json, read by the service worker
 * (public/sw.js, "push") when the morning push arrives. The push itself carries no text (nothing to encrypt, nothing
 * about the reader), so the worker looks up the day here: the same lists and order as the Verse of the day card
 * (src/lib/daily.ts dailyOnDay, without My scriptures, which the worker can't see), in each work's default version.
 *
 * Run by `npm run build`; also by hand: npx tsx scripts/build-daily-push.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DAILY_LIST, DAILY_LIST_V1, LIST_V2_START, type Daily } from "../src/lib/daily";
import { DEFAULT_VERSIONS, chapterTitle, findBook, readHref } from "../src/lib/catalog";
import { SITE_SIDE } from "../src/lib/site";

const ROOT = path.resolve(import.meta.dirname, "..");
const MAX = 220; // a notification shows about 2-4 lines; longer verses are cut at a word with "…"

type Entry = { ref: string; text: string; url: string };

function entry(d: Daily): Entry {
  const version = DEFAULT_VERSIONS[d.work]?.[0];
  if (!version) throw new Error(`no default version for ${d.work}`);
  const file = JSON.parse(readFileSync(path.join(ROOT, "public", "texts", d.work, version, `${d.book}.json`), "utf8"));
  const v = (file.chapters[String(d.chapter)]?.verses ?? []).find((x: { v: string }) => x.v === d.verse);
  if (!v?.t) throw new Error(`missing text: ${d.work}/${version}/${d.book} ${d.chapter}:${d.verse}`);
  let text = String(v.t).replace(/\s+/g, " ").trim();
  if (text.length > MAX) text = text.slice(0, text.lastIndexOf(" ", MAX - 1)) + "…";
  text = text.replace(/[,;:]…?$/, "…"); // a verse that ends mid-sentence ("with hardship goeth ease,") trails off
  const book = findBook(d.work, d.book);
  return { ref: `${chapterTitle(book, d.chapter, d.book)}:${d.verse}`, text, url: readHref(d, undefined, d.verse) };
}

if (SITE_SIDE === "library") {
  console.log("daily-push: skipped (Library Across has no notifications)");
  process.exit(0);
}
// The file is also in git: if a text is missing on a build machine, the committed copy is kept (and the build goes on).
let out;
try {
  out = { v2Start: LIST_V2_START, v1: DAILY_LIST_V1.map(entry), v2: DAILY_LIST.map(entry) };
} catch (e) {
  console.warn(`daily-push: kept the committed public/daily-push.json (${(e as Error).message})`);
  process.exit(0);
}
writeFileSync(path.join(ROOT, "public", "daily-push.json"), JSON.stringify(out));
console.log(`daily-push.json: ${out.v1.length} + ${out.v2.length} verses`);
