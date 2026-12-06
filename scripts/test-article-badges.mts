/**
 * The new landing pages' rules (hub 3f0f602e):
 * - the five Article badges (src/lib/article-badge-rules.ts) from read ticks and reflection answers;
 * - every public Study lab tool is in exactly one rail group (src/lib/study-lab.ts LAB_GROUPS);
 * - the reader's "Go deeper" citations (scripts/build-go-deeper.mts) find "Book C:V" and nothing looser;
 * - the new pages are the pages (public on hub 3f0f602e): server-rendered, no preview switch left.
 *
 *   npx tsx scripts/test-article-badges.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ARTICLE_BADGES, articleBadgeProgress, articleCounts, newlyEarned, VOLUME_MIN, weekOf } from "../src/lib/article-badge-rules";
import { LAB_GROUPS, PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { ALL_LAB_BADGES } from "../src/lib/lab-badges";
import { bookNames, citedChapters } from "./build-go-deeper.mjs";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");

const all3 = { short: {}, medium: {}, long: {} };
const arts = [
  { slug: "a", volume: 1, depths: all3 },
  { slug: "b", volume: 1, depths: { medium: {} } },
  { slug: "f", volume: 1, depths: all3 },
  { slug: "c", volume: 2, depths: { short: {}, medium: {} } },
  { slug: "d", volume: 3, depths: all3 },
  { slug: "e", volume: 3, depths: all3 },
];

// nothing yet
let p = articleBadgeProgress(arts, {}, {});
ok(p["article-first"].have === 0 && p["article-first"].need === 1, "first: nothing read");
ok(VOLUME_MIN === 3 && p["article-volume"].have === 0 && p["article-volume"].need === 3, "volume: the only volume with 3+ articles (volume 1) is the target");
ok(p["article-depths"].have === 0 && p["article-depths"].need === 3, "depths: 0 of 3");
ok(newlyEarned(p, {}).length === 0, "nothing earned with nothing read");

// one article, one depth
p = articleBadgeProgress(arts, { a: { medium: "2026-12-01" } }, {});
ok(p["article-first"].have === 1, "first: one read");
ok(p["article-volume"].have === 1 && p["article-volume"].need === 3, "volume: 1 of the 3 in volume 1");
ok(newlyEarned(p, {}).join() === "article-first", "first article earned");
ok(newlyEarned(p, { "article-first": "2026-12-01" }).length === 0, "an earned badge isn't earned twice");

// a whole volume: a one-article volume (2) or a two-article one (3) doesn't count, volume 1 (three) does
p = articleBadgeProgress(arts, { c: { short: "2026-12-01" }, d: { long: "2026-12-01" }, e: { long: "2026-12-01" } }, {});
ok(newlyEarned(p, {}).indexOf("article-volume") < 0, "volume: small volumes read in full don't earn it");
p = articleBadgeProgress(arts, { a: { short: "2026-12-01" }, b: { medium: "2026-12-01" }, f: { long: "2026-12-02" } }, {});
ok(p["article-volume"].have === 3 && p["article-volume"].need === 3, "volume: volume 1 is complete");
ok(newlyEarned(p, {}).indexOf("article-volume") >= 0, "whole volume earned");
p = articleBadgeProgress(arts.filter((a) => a.volume !== 1), {}, {});
ok(p["article-volume"].need === 3 && p["article-volume"].have === 0, "volume: with no volume of 3 yet, not earnable");

// an unticked depth (empty string) doesn't count as read
p = articleBadgeProgress(arts, { c: { short: "" } }, {});
ok(p["article-first"].have === 0, "a blank day isn't a read");

// all three depths: only on an article that has all three
p = articleBadgeProgress(arts, { a: { short: "2026-12-01", medium: "2026-12-02", long: "2026-12-03" } }, {});
ok(p["article-depths"].have === 3, "depths: all three of a");
p = articleBadgeProgress(arts, { b: { medium: "2026-12-01" }, c: { short: "2026-12-01", medium: "2026-12-01" } }, {});
ok(p["article-depths"].have === 2 && newlyEarned(p, {}).indexOf("article-depths") < 0, "depths: two depths is 2 of 3");

// the counts are Progress's too (achievements.ts "First article", "Deep dive", reflections): one function
const cnt = articleCounts({ a: { short: "2026-12-01", medium: "2026-12-01", long: "2026-12-01" }, b: { medium: "2026-12-02" }, c: { short: "" } }, { q: "x", r: " " });
ok(cnt.reads === 4 && cnt.articles === 2 && cnt.deep === 1 && cnt.maxDepths === 3 && cnt.reflections === 1, "articleCounts: reads, articles, deep, max depths, reflections");
const ach = readFileSync(path.join(root, "src/lib/achievements.ts"), "utf8");
ok(ach.includes("articleCounts(") && ach.includes("articlesDeep: art.deep") && ach.includes("reflections: art.reflections"), "achievements.ts counts articles with articleCounts");

// reflections: blank answers don't count; capped at 5
p = articleBadgeProgress(arts, {}, { x: "yes", y: "  ", z: 3, w: "more" });
ok(p["article-reflections"].have === 2, "reflections: two real answers");
const many = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`k${i}`, "an answer"]));
p = articleBadgeProgress(arts, {}, many);
ok(p["article-reflections"].have === 5 && newlyEarned(p, {}).indexOf("article-reflections") >= 0, "reflections: 5 earns it");

// weeks: Monday-start weeks across every read day
ok(weekOf("2026-12-06") === "2026-11-30", "Sunday Dec 6 belongs to the week of Monday Nov 30");
ok(weekOf("2026-11-30") === "2026-11-30", "a Monday is its own week");
ok(weekOf("2026-12-07") === "2026-12-07", "the next Monday starts a new week");
ok(weekOf("not a day") === "", "junk has no week");
p = articleBadgeProgress(arts, { a: { short: "2026-11-30", medium: "2026-12-06" }, d: { long: "2026-12-07" } }, {});
ok(p["article-weeks"].have === 2, "weeks: three days in two weeks");
p = articleBadgeProgress(arts, { a: { short: "2026-11-02" }, b: { medium: "2026-11-09" }, d: { long: "2026-11-16" }, e: { short: "2026-11-23" } }, {});
ok(p["article-weeks"].have === 4 && newlyEarned(p, {}).indexOf("article-weeks") >= 0, "weeks: four weeks earns it");

// ids: five, unique, never a lab badge's
ok(ARTICLE_BADGES.length === 5, "five Article badges");
ok(new Set(ARTICLE_BADGES.map((b) => b.id)).size === 5, "Article badge ids are unique");
ok(ARTICLE_BADGES.every((b) => b.id.startsWith("article-") && !ALL_LAB_BADGES.some((l) => l.id === b.id)), "Article badge ids never clash with lab badge ids");

// the lab rail: every public tool in exactly one group, and nothing else
const grouped = LAB_GROUPS.flatMap((g) => g.hrefs);
for (const t of PUBLIC_LAB_PAGES) ok(grouped.filter((h) => h === t.href).length === 1, `${t.href} is in exactly one group`);
ok(grouped.every((h) => PUBLIC_LAB_PAGES.some((t) => t.href === h)), "groups list only public tools");

// Go deeper citations
const names = bookNames();
ok(citedChapters("as Genesis 3:5 says", names).join() === "gen/3", "Genesis 3:5 -> gen/3");
ok(citedChapters("see 1 Corinthians 6:19 and 1 John 4:8", names).join() === "1co/6,1jn/4", "numbered books");
ok(citedChapters("Psalm 23:1", names).join() === "psa/23", "Psalm (singular)");
ok(citedChapters("Genesis 3 tells", names).length === 0, "a bare chapter is not counted");
ok(citedChapters("Genesis 99:1", names).length === 0, "a chapter the book doesn't have is dropped");
ok(citedChapters("Surah 2:255", names).length === 0, "not a Bible book");

// public (hub 3f0f602e): the new landings are the pages themselves, rendered on the server, and nothing gates them
const src = (f: string) => readFileSync(path.join(root, f), "utf8");
const has = (f: string) => existsSync(path.join(root, f));
const articlesPage = src("src/app/articles/page.tsx");
const labPage = src("src/app/study-lab/page.tsx");
ok(/import \{ ArticlesLanding \} from "@\/components\/articles-landing"/.test(articlesPage) && articlesPage.includes("<ArticlesLanding articles={PUBLISHED}"), "/articles renders ArticlesLanding with the published list from the server");
ok(/import \{ StudyLabLanding[^}]*\} from "@\/components\/study-lab-landing"/.test(labPage) && labPage.includes("<StudyLabLanding articles={ARTICLES}"), "/study-lab renders StudyLabLanding with the articles from the server");
for (const [f, s] of [["src/app/articles/page.tsx", articlesPage], ["src/app/study-lab/page.tsx", labPage]] as const) {
  ok(!/LandingSwitch|landing-preview|next\/dynamic|ssr: false/.test(s), `${f}: no preview switch or client-only loader`);
  ok(!s.startsWith('"use client"'), `${f} is a server component`);
}
ok(articlesPage.includes("permanentRedirect(") && labPage.includes("notFound()"), "the SITE_SIDE guards stay");
for (const f of ["src/components/landing-switch.tsx", "src/lib/landing-preview.ts", "src/lib/published-articles.ts", "src/components/articles-browser.tsx"]) ok(!has(f), `${f} is gone`);
const landing = src("src/components/articles-landing.tsx");
ok(!/useArticleIndex|Loader/.test(landing), "the Articles landing takes its list from the server (no client fetch of the list)");
ok(/get\("preview"\) !== "1"\) return;[\s\S]*fetch\("\/articles\/index\.json"\)/.test(landing), "articles in review: fetched only on ?preview=1");
ok(/get\("theme"\)/.test(landing) && landing.includes("Has an Extensive read") && landing.includes("<LibraryViewToggle") && landing.includes("<Bookcase"), "search by ?theme=, the Extensive filter and Library view are kept");
const lab = src("src/components/study-lab-landing.tsx");
for (const [f, s] of [["articles-landing.tsx", landing], ["study-lab-landing.tsx", lab]] as const) {
  // localStorage only in effects or useSyncExternalStore hooks, never read while rendering (hydration)
  ok(!/localStorage|sessionStorage/.test(s), `${f} doesn't touch storage directly (hooks read it after mount)`);
}
const go = src("src/components/go-deeper.tsx");
ok(!/useNewLandings|landing-preview/.test(go), "Go deeper shows for everyone");
ok(/useEffect\(\(\) => \{\s*if \(work !== "bible"\) return;[\s\S]*requestIdleCallback\(go[\s\S]*setTimeout\(go/.test(go) && /const go = \(\) => void load\(\)/.test(go), "Go deeper fetches its JSON only for a Bible chapter, after paint (when idle; a timeout on Safari 15.6)");
ok(/buildGoDeeper\(\)/.test(src("scripts/build-articles.mts")), "build-articles runs build-go-deeper, so go-deeper.json follows the articles");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
