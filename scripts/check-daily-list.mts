/**
 * Checks the verse-of-the-day lists (src/lib/daily.ts): every entry must resolve to real, non-empty text in
 * public/texts (the English version a daily short shows, plus the other versions make-shorts.mjs adds), a verse
 * short enough for a short (<= 400 characters; the original v1 entries only warn), no duplicates in either list, and no two neighbours from the same
 * work in v2 (including the wrap from the last back to the first). Prints each entry; exits 1 on any failure.
 *
 *   npx tsx scripts/check-daily-list.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DAILY_LIST, DAILY_LIST_V1, type Daily } from "../src/lib/daily";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX = 400;
const catalog = JSON.parse(readFileSync(path.join(ROOT, "data", "catalog.json"), "utf8")) as {
  versions: { id: string; work: string; language: string }[];
};
// the versions a daily short shows per work (scripts/make-shorts.mjs: VOTD_VERSIONS, else the work's first English one)
const VOTD: Record<string, string[] | null> = { bible: null, tanakh: ["jps1917", "mt"], quran: ["pickthall", "tanzil"], gita: ["besant", "sanskrit"], dhammapada: ["sujato", "pli"], mishnah: ["kulp", "mishnah-he"] };
const NT = new Set(["mat", "mrk", "luk", "jhn", "act", "rom", "1co", "2co", "gal", "eph", "php", "col", "1th", "2th", "1ti", "2ti", "tit", "phm", "heb", "jas", "1pe", "2pe", "1jn", "2jn", "3jn", "jud", "rev"]);
function versionsFor(d: Daily): string[] {
  const v = VOTD[d.work];
  if (v) return v;
  if (d.work === "bible") return ["kjv", "rvr1909", NT.has(d.book) ? "greek" : "hebrew"];
  return catalog.versions.filter((x) => x.work === d.work && x.language === "en").slice(0, 1).map((x) => x.id);
}
function verseText(work: string, version: string, d: Daily): string | null {
  try {
    const j = JSON.parse(readFileSync(path.join(ROOT, "public", "texts", work, version, `${d.book}.json`), "utf8"));
    return j.chapters[String(d.chapter)]?.verses.find((x: { v: string }) => x.v === d.verse)?.t ?? null;
  } catch {
    return null;
  }
}

let failed = 0;
const fail = (msg: string) => {
  failed++;
  console.log(`  FAIL ${msg}`);
};
const key = (d: Daily) => `${d.work}/${d.book}/${d.chapter}:${d.verse}`;
const V1_KEYS = new Set(DAILY_LIST_V1.map(key));

function checkList(name: string, list: readonly Daily[], verbose: boolean) {
  console.log(`== ${name}: ${list.length} entries`);
  const seen = new Set<string>();
  const perWork: Record<string, number> = {};
  list.forEach((d, i) => {
    perWork[d.work] = (perWork[d.work] ?? 0) + 1;
    if (seen.has(key(d))) fail(`${name}[${i}] duplicate ${key(d)}`);
    seen.add(key(d));
    const vs = versionsFor(d);
    vs.forEach((v, k) => {
      const t = verseText(d.work, v, d);
      if (!t || !t.trim()) return fail(`${name}[${i}] ${key(d)} (${v}): missing or empty`);
      if (k === 0) {
        if (t.length > MAX) {
          // the original v1 passages stay as they were (some shorts are scheduled from them): a warning, not a failure
          if (V1_KEYS.has(key(d))) console.log(`  warn ${name}[${i}] ${key(d)} (${v}): ${t.length} chars, over ${MAX} (original v1 entry, kept)`);
          else fail(`${name}[${i}] ${key(d)} (${v}): ${t.length} chars, over ${MAX}`);
        }
        if (verbose) console.log(`${String(i).padStart(3)} ${d.work} ${d.book} ${d.chapter}:${d.verse} [${t.length}] ${t.replace(/\s+/g, " ").slice(0, 100)}`);
      }
    });
  });
  console.log("  per work:", Object.entries(perWork).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(", "));
  return perWork;
}

checkList("v1", DAILY_LIST_V1, false);
checkList("v2", DAILY_LIST, true);
DAILY_LIST.forEach((d, i) => {
  const n = DAILY_LIST[(i + 1) % DAILY_LIST.length];
  if (d.work === n.work) fail(`v2[${i}] and the next entry are both ${d.work}`);
});
// v2 must be v1 plus new entries: nothing from v1 dropped
const v2keys = new Set(DAILY_LIST.map(key));
for (const d of DAILY_LIST_V1) if (!v2keys.has(key(d))) fail(`v1 entry ${key(d)} is not in v2`);

console.log(failed ? `\n${failed} FAILED` : "\nall good");
process.exit(failed ? 1 : 0);
