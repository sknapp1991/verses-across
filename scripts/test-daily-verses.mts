/**
 * The verse of the day's small files (test round Dec 28: Home's verse came from a 122 KB book file, and every reader
 * page fetched it too). Checks:
 *  - public/daily/<DAILY_HASH>/ is there and current: one file per entry of the list, each what
 *    scripts/build-daily-verses.mts would write now (run it after changing the list in src/lib/daily.ts);
 *  - dailyFileUrl / textFromDailyFile: every entry has its file; a passage not in the list has none; a file for another
 *    passage, or without the version asked for, gives nothing (the book file is read instead);
 *  - daily-verse.tsx dailyText: the small file for a version it has, the book file for one it hasn't or when the small
 *    file is missing, and one request per passage and version;
 *  - the random-verse button's accessible name starts with its visible word (WCAG label in name).
 *
 *   npx tsx scripts/test-daily-verses.mts
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DAILY_HASH, DAILY_LIST, dailyFileUrl, textFromDailyFile, type Daily } from "../src/lib/daily";
import { buildFile } from "./build-daily-verses.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let fails = 0;
const ok = (cond: unknown, what: string) => {
  if (!cond) {
    fails++;
    console.log("FAIL", what);
  }
};

// 1. the files are there and current
const dir = path.join(ROOT, "public", "daily", DAILY_HASH);
ok(existsSync(dir), `public/daily/${DAILY_HASH} exists (run npx tsx scripts/build-daily-verses.mts)`);
if (existsSync(dir)) {
  ok(readdirSync(dir).length === DAILY_LIST.length, `${DAILY_LIST.length} files (found ${readdirSync(dir).length})`);
  DAILY_LIST.forEach((d, i) => {
    const f = path.join(dir, `${i}.json`);
    if (!existsSync(f)) return ok(false, `file ${i} missing`);
    ok(readFileSync(f, "utf8") === JSON.stringify(buildFile(d)), `file ${i} (${d.work}/${d.book} ${d.chapter}:${d.verse}) is current`);
  });
  ok(readdirSync(path.join(ROOT, "public", "daily")).length === 1, "no folder of an older list is left");
}

// 2. addresses and lookups
DAILY_LIST.forEach((d, i) => ok(dailyFileUrl(d) === `/daily/${DAILY_HASH}/${i}.json`, `address of entry ${i}`));
ok(dailyFileUrl({ work: "bible", book: "gen", chapter: 1, verse: "1" }) === null || DAILY_LIST.some((d) => d.book === "gen" && d.chapter === 1 && d.verse === "1"), "a passage not in the list has no file");
const jn = DAILY_LIST.find((d) => d.work === "bible")!;
const file = buildFile(jn);
ok(textFromDailyFile(file, jn, "kjv") === file.t.kjv && !!file.t.kjv, "the KJV text from its file");
ok(textFromDailyFile(file, jn, "rvr1909") === undefined, "a version the file lacks: nothing (the book file is read)");
ok(textFromDailyFile(file, { ...jn, verse: "999" }, "kjv") === undefined, "another passage's file: nothing");
ok(textFromDailyFile(null, jn, "kjv") === undefined, "no file: nothing");
// the default version always, and English versions beside it (a reader with WEB saved gets it from the small file)
ok(!!file.t.web, "the Bible's files carry the WEB too");

// 3. dailyText: which file it reads
const asked: string[] = [];
let smallMissing = false;
(globalThis as { fetch: unknown }).fetch = async (url: string) => {
  asked.push(url);
  if (url.startsWith("/daily/")) {
    if (smallMissing) return new Response("", { status: 404 });
    return new Response(readFileSync(path.join(ROOT, "public", url), "utf8"), { status: 200 });
  }
  const m = /^\/texts\/(.+)\.json$/.exec(url);
  if (m && existsSync(path.join(ROOT, "public", "texts", `${m[1]}.json`))) return new Response(readFileSync(path.join(ROOT, "public", "texts", `${m[1]}.json`), "utf8"), { status: 200 });
  return new Response("", { status: 404 });
};
const { dailyText } = await import("../src/components/daily-verse");
const bookText = (d: Daily, v: string) => (JSON.parse(readFileSync(path.join(ROOT, "public", "texts", d.work, v, `${d.book}.json`), "utf8")).chapters[String(d.chapter)].verses as { v: string; t: string }[]).find((x) => x.v === d.verse)?.t;

const t1 = await dailyText(jn, "kjv");
ok(t1 === bookText(jn, "kjv"), "KJV: the same text as the book file");
ok(asked.length === 1 && asked[0].startsWith("/daily/"), `KJV: only the small file asked for (${asked.join(", ")})`);
await dailyText(jn, "kjv");
ok(asked.length === 1, "asked once per passage and version");
asked.length = 0;
const t2 = await dailyText(jn, "rvr1909");
ok(t2 === bookText(jn, "rvr1909") && !!t2, "Reina-Valera: the text, from the book file");
ok(asked.some((u) => u.startsWith("/texts/bible/rvr1909/")), "Reina-Valera: the book file was read");
asked.length = 0;
smallMissing = true;
const ved = DAILY_LIST.find((d) => d.work === "vedas")!;
const t3 = await dailyText(ved, "griffith");
ok(t3 === bookText(ved, "griffith") && !!t3, "small file missing: the book file still gives the text");
ok(asked.length === 2 && asked[1].startsWith("/texts/vedas/"), `small file missing: then the book (${asked.join(", ")})`);

// 4. the random-verse button: its name starts with the word it shows ("Shuffle")
const src = readFileSync(path.join(ROOT, "src", "components", "daily-verse.tsx"), "utf8");
ok(/aria-label="Shuffle[^"]*"[^>]*>[\s\S]{0,600}?<span className=\{lbl\}>Shuffle<\/span>/.test(src), "random verse: label starts with Shuffle");
ok(!/aria-label="Show a random verse"/.test(src), "the old label is gone");

console.log(fails ? `${fails} failed` : "all passed");
process.exit(fails ? 1 : 0);
