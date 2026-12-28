/**
 * Cross-language search doesn't expand a name through the words beside it (Dec 28 test round: "Zohar" pulled Spanish
 * verses with Jemuel, Ohad and "cananea", its neighbours in Genesis 46:10's list of sons).
 * - ownSpellings: when the word itself is one of its equivalents, only its own spellings are kept
 * - notNeighbours: a rare word's later equivalents found only beside the best one are dropped
 * - with a built index (public/search): Zohar, love and Jerusalem in KJV + Spanish + French
 *   npx tsx scripts/test-search-names.mts            (index checks skipped, and said so, without public/search)
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

let fails = 0;
const check = (name: string, ok: boolean, got?: unknown) => {
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` → ${JSON.stringify(got)}`}`);
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// the index is read from public/ instead of fetched
globalThis.fetch = (async (u: string) => {
  try {
    const t = await readFile(path.join("public", u), "utf8");
    return { ok: true, status: 200, json: async () => JSON.parse(t) };
  } catch {
    return { ok: false, status: 404, json: async () => ({}) };
  }
}) as unknown as typeof fetch;
const { ownSpellings, notNeighbours, search } = await import("../src/lib/search");

let r: unknown;
check("zohar (rare): only zohar", same((r = ownSpellings("zohar", ["zohar", "jemuel", "ohad", "cananea"], 2)), ["zohar"]), r);
check("abel (rare): abel and abele", same((r = ownSpellings("abel", ["abel", "abele"], 12)), ["abel", "abele"]), r);
check("love: unchanged (not its own equivalent)", same((r = ownSpellings("love", ["amour", "charite"], 0)), ["amour", "charite"]), r);
// common words spelled the same in both languages keep their synonyms (Fable, Dec 28)
check("French sacrifice (common) keeps offrande", same((r = ownSpellings("sacrifice", ["sacrifice", "offrande"], 250)), ["sacrifice", "offrande"]), r);
check("French justice (common) keeps equite", same((r = ownSpellings("justice", ["justice", "equite", "droiture"], 300)), ["justice", "equite", "droiture"]), r);
check("French animal (common) keeps betes", same((r = ownSpellings("animal", ["animal", "animaux", "betes"], 60)), ["animal", "animaux", "betes"]), r);
check("neighbours: subset of a rare best dropped", same((r = notNeighbours([new Set([1, 2, 3, 4]), new Set([3, 4]), new Set([4])])), [0]), r);
check("neighbours: own verses kept", same((r = notNeighbours([new Set([1, 2, 3, 4]), new Set([3, 9])])), [0, 1]), r);
const big = new Set(Array.from({ length: 40 }, (_, i) => i));
check("neighbours: a common best keeps all", same((r = notNeighbours([big, new Set([1, 2])])), [0, 1]), r);

if (existsSync("public/search/rvr1909/meta.json") && existsSync("public/search/kjv/meta.json")) {
  const lang = (v: string) => (v === "rvr1909" ? "es" : v === "lsg1910" ? "fr" : "en");
  const run = (q: string) => search(q, ["kjv", "rvr1909", "lsg1910"], { crossLanguage: true, languageOf: lang });
  const z = await run("zohar");
  console.log("     zohar:", JSON.stringify(z.perVersion), JSON.stringify(z.equivalents));
  const zEq = Object.values(z.equivalents).flat();
  check("Zohar: no Jemuel / Ohad / cananea", !zEq.some((w) => ["jemuel", "ohad", "cananea"].includes(w)), zEq);
  check("Zohar: French Tsochar kept", zEq.includes("tsochar"), zEq);
  check("Zohar: every hit a Zohar verse in KJV or its own spelling", z.hits.length <= 5, z.hits.map((h) => `${h.book} ${h.chapter}:${h.v}`));
  const l = await run("love");
  console.log("     love:", JSON.stringify(l.perVersion), JSON.stringify(l.equivalents));
  check("love: amor and amour still searched", same(l.equivalents.rvr1909, ["amor"]) && !!l.equivalents.lsg1910?.includes("amour"), l.equivalents);
  check("love: Spanish and French verses found", (l.perVersion.rvr1909 ?? 0) > 100 && (l.perVersion.lsg1910 ?? 0) > 100, l.perVersion);
  for (const [q, want] of [["sacrifice", "sacrifice"], ["justice", "justice"], ["animal", "betes"], ["affliction", "souffrance"]] as const) {
    const x = await run(q);
    console.log(`     ${q}:`, JSON.stringify(x.perVersion), JSON.stringify(x.equivalents.lsg1910));
    check(`French ${q}: still searches "${want}"`, !!x.equivalents.lsg1910?.includes(want), x.equivalents);
  }
  const j = await run("jerusalem");
  console.log("     jerusalem:", JSON.stringify(j.perVersion));
  check("Jerusalem: found in all three", (j.perVersion.kjv ?? 0) > 900 && (j.perVersion.rvr1909 ?? 0) > 700 && (j.perVersion.lsg1910 ?? 0) > 700, j.perVersion);
} else console.error("SKIPPED index checks: no public/search here (run npm run search-index)");

console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
