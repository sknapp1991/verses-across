/**
 * The new landing pages' rules (hub 3f0f602e):
 * - the Article badges (src/lib/article-badge-rules.ts) from read ticks and reflection answers, and the six more of hub
 *   4de9ca22 (also from highlights and Study guide saves): each earned exactly at its threshold, kept in the lab's store;
 * - every public Study lab tool is in exactly one rail group (src/lib/study-lab.ts LAB_GROUPS);
 * - the reader's "Go deeper" Bible citations (scripts/build-go-deeper.mts) find "Book C:V" and nothing looser (the other
 *   works' links: scripts/test-article-discovery.mts);
 * - the new pages are the pages (public on hub 3f0f602e): server-rendered, no preview switch left.
 *
 *   npx tsx scripts/test-article-badges.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ARTICLE_BADGES, articleBadgeProgress, articleCounts, newlyEarned, VOLUME_MIN, weekOf } from "../src/lib/article-badge-rules";
import { LAB_GROUPS, PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { ALL_LAB_BADGES, LAB_EARNED, readEarned, rememberEarned, setEarnedFromSync } from "../src/lib/lab-badges";
import { mergeEntries } from "../src/lib/sync-merge";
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

// ids: the first five never change (an earned one is kept by its id), all unique, never a lab badge's
const FIRST_FIVE = ["article-first", "article-volume", "article-depths", "article-reflections", "article-weeks"];
const MORE = ["article-five", "article-three-volumes", "article-series", "article-ponder", "article-highlights", "article-gathered"];
ok(ARTICLE_BADGES.map((b) => b.id).join() === [...FIRST_FIVE, ...MORE].join(), "the five first badges keep their ids and places; the six new ones follow");
ok(new Set(ARTICLE_BADGES.map((b) => b.id)).size === ARTICLE_BADGES.length, "Article badge ids are unique");
ok(ARTICLE_BADGES.every((b) => b.id.startsWith("article-") && !ALL_LAB_BADGES.some((l) => l.id === b.id)), "Article badge ids never clash with lab badge ids");
ok(ARTICLE_BADGES.every((b) => b.name && b.icon && b.how.endsWith(".") && b.href === "/articles"), "every Article badge has a name, an icon, a one-line how and a link");

/* ---- the six more (hub 4de9ca22) ---- */
// a published list like the real one: volumes 1, 7 and 9; On Truth in three parts; one Pop culture Bible article
const pub = [
  { slug: "t1", volume: 9, title: "On Truth, Part 1: What Is Truth?" },
  { slug: "t2", volume: 9, title: "On Truth, Part 2: The Crucible of Truth" },
  { slug: "t3", volume: 9, title: "On Truth, Part 3: Past Yes and No" },
  { slug: "pop", volume: 7, title: "The Bible behind a film", series: "Pop culture Bible" },
  { slug: "v1a", volume: 1, title: "Clean and pure" },
  { slug: "v1b", volume: 1, title: "Rhythm" },
  { slug: "v1c", volume: 1, title: "Worship" },
];
const day = "2026-12-01";
const reads = (...slugs: string[]) => Object.fromEntries(slugs.map((s) => [s, { medium: day }]));
const earns = (prog: Record<string, { have: number; need: number }>, id: string) => newlyEarned(prog, {}).indexOf(id) >= 0;

// nothing kept: none of the six
p = articleBadgeProgress(pub, {}, {}, {});
for (const id of MORE) ok(!earns(p, id), `${id}: not earned with nothing kept`);
ok(MORE.every((id) => p[id].have === 0), "the six start at 0");

// Five articles: 4 no, 5 yes; a preview article (not in the list) and a blank tick don't count
p = articleBadgeProgress(pub, { ...reads("t1", "t2", "pop", "v1a"), preview: { medium: day }, v1b: { medium: "" } }, {});
ok(p["article-five"].have === 4 && p["article-five"].need === 5 && !earns(p, "article-five"), "five: 4 published (plus a preview and a blank) is 4 of 5");
p = articleBadgeProgress(pub, reads("t1", "t2", "pop", "v1a", "v1b"), {});
ok(p["article-five"].have === 5 && earns(p, "article-five"), "five: 5 different articles earns it");
p = articleBadgeProgress(pub, { t1: { short: day, medium: day, long: day }, t2: { short: day, medium: day } }, {});
ok(p["article-five"].have === 2, "five: depths of one article count once");

// Three volumes: a fixed 3, whatever is published
p = articleBadgeProgress(pub, reads("t1", "t2", "t3", "v1a"), {});
ok(p["article-three-volumes"].have === 2 && p["article-three-volumes"].need === 3 && !earns(p, "article-three-volumes"), "three volumes: 2 volumes is 2 of 3");
p = articleBadgeProgress(pub, reads("t1", "v1a", "pop"), {});
ok(p["article-three-volumes"].have === 3 && earns(p, "article-three-volumes"), "three volumes: a third volume earns it");
const more = [...pub, { slug: "v2", volume: 2, title: "Animals" }, { slug: "v4", volume: 4, title: "Stars" }, { slug: "v5", volume: 5, title: "Numbers" }];
p = articleBadgeProgress(more, reads("t1", "v1a", "pop"), {});
ok(p["article-three-volumes"].need === 3 && earns(p, "article-three-volumes"), "three volumes: more volumes published don't move the target");
p = articleBadgeProgress(pub, { ...reads("t1", "v1a"), preview: { medium: day } }, {});
ok(p["article-three-volumes"].have === 2, "three volumes: a preview article's volume doesn't count");

// The whole series: 3 published parts of one series read
p = articleBadgeProgress(pub, reads("pop", "t1"), {});
ok(p["article-series"].need === 3 && p["article-series"].have === 1 && !earns(p, "article-series"), "series: one part each of two series is 1 of 3");
p = articleBadgeProgress(pub, reads("t1", "t3"), {});
ok(p["article-series"].have === 2 && p["article-series"].need === 3 && !earns(p, "article-series"), "series: 2 parts of On Truth is 2 of 3");
p = articleBadgeProgress(pub, reads("t1", "t2", "t3"), {});
ok(p["article-series"].have === 3 && earns(p, "article-series"), "series: 3 parts of On Truth earn it");
p = articleBadgeProgress(pub, reads("pop", "v1a", "v1b", "v1c"), {});
ok(p["article-series"].have === 1 && !earns(p, "article-series"), "series: stand-alone articles aren't a series");
p = articleBadgeProgress([...pub, { slug: "pop2", volume: 7, title: "Another film", series: "Pop culture Bible" }, { slug: "pop3", volume: 7, title: "A third film", series: "Pop culture Bible" }], reads("pop", "pop2", "pop3"), {});
ok(earns(p, "article-series"), "series: a series field counts too (3 Pop culture Bible articles)");
p = articleBadgeProgress(pub.filter((a) => a.slug !== "t3"), { ...reads("t1", "t2"), t3: { medium: day } }, {});
ok(p["article-series"].have === 2 && !earns(p, "article-series"), "series: a part that isn't published doesn't count");

// Ponderer: answers in 5 different articles (keys "slug/q/…"); more answers in one article count once
const ans = (...slugs: string[]) => Object.fromEntries(slugs.map((s, i) => [`${s}/q/question ${i}`, "an answer"]));
p = articleBadgeProgress(pub, {}, { ...ans("t1", "t2", "t3", "pop"), "t1/q/another": "more", "v1a/q/x": "  ", "preview/q/x": "yes" });
ok(p["article-ponder"].have === 4 && !earns(p, "article-ponder"), "ponder: 4 articles (repeats, blanks and previews don't add)");
p = articleBadgeProgress(pub, {}, ans("t1", "t2", "t3", "pop", "v1a"));
ok(p["article-ponder"].have === 5 && earns(p, "article-ponder"), "ponder: answers in 5 articles earn it");
ok(!earns(articleBadgeProgress(pub, {}, Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`t1/q/${i}`, "x"]))), "article-ponder"), "ponder: 9 answers in one article don't");

// Ten highlights: marks with a passage
const marks = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`t1/${i}`, { id: `t1/${i}`, slug: "t1", quote: `passage ${i}`, color: "yellow", at: i }]));
p = articleBadgeProgress(pub, {}, {}, { marks: { ...marks(9), junk: { quote: " " }, also: 5 } });
ok(p["article-highlights"].have === 9 && !earns(p, "article-highlights"), "highlights: 9 (plus junk) is 9 of 10");
p = articleBadgeProgress(pub, {}, {}, { marks: marks(10) });
ok(p["article-highlights"].have === 10 && earns(p, "article-highlights"), "highlights: 10 earn it");
const previewMark = { id: "preview/1", slug: "preview", quote: "in review", color: "yellow", at: 1 };
p = articleBadgeProgress(pub, {}, {}, { marks: { ...marks(9), "preview/1": previewMark, "nos/1": { quote: "no slug" } } });
ok(p["article-highlights"].have === 9 && !earns(p, "article-highlights"), "highlights: ones in a preview article (or with no article) don't count");

// Gatherer: 25 verses, words, names or books saved (themes, related articles and passages don't count)
const saves = (n: number, kind: string) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${kind}${i}`, { id: `${kind}${i}`, kind, label: "x", slug: "t1", articleTitle: "T", at: i }]));
p = articleBadgeProgress(pub, {}, {}, { saved: { ...saves(10, "verse"), ...saves(14, "word"), ...saves(5, "theme"), ...saves(5, "article"), ...saves(5, "text") } });
ok(p["article-gathered"].have === 24 && !earns(p, "article-gathered"), "gathered: 24 verses and words (themes, articles, passages aside)");
p = articleBadgeProgress(pub, {}, {}, { saved: { ...saves(10, "verse"), ...saves(10, "word"), ...saves(3, "name"), ...saves(2, "book") } });
ok(p["article-gathered"].have === 25 && earns(p, "article-gathered"), "gathered: 25 earn it");
const previewSave = { id: "pv", kind: "verse", label: "x", slug: "preview", articleTitle: "In review", at: 1 };
p = articleBadgeProgress(pub, {}, {}, { saved: { ...saves(24, "verse"), pv: previewSave } });
ok(p["article-gathered"].have === 24 && !earns(p, "article-gathered"), "gathered: a save from a preview article doesn't count");

// the old call (no extras) still works, and the first five read the same as before
p = articleBadgeProgress(arts, { a: { short: "2026-12-01", medium: "2026-12-02", long: "2026-12-03" } }, {});
ok(p["article-highlights"].have === 0 && p["article-gathered"].have === 0 && p["article-depths"].have === 3, "no extras: 0 highlights and saves, the old badges unchanged");

/* ---- kept and synced in the lab's store (va-lab-earned:v1, the "lab" area) ---- */
class Mem {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
}
const local = new Mem();
const g = globalThis as Record<string, unknown>;
g.localStorage = local;
g.window = { localStorage: local, dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} };
local.setItem(LAB_EARNED, JSON.stringify({ "article-first": "2026-11-01", "first-journey": "2026-11-02" }));
rememberEarned(MORE);
const kept = readEarned();
ok(MORE.every((id) => /^\d{4}-\d{2}-\d{2}$/.test(kept[id] ?? "")), "the six are remembered in va-lab-earned:v1 with the day");
ok(kept["article-first"] === "2026-11-01" && kept["first-journey"] === "2026-11-02", "badges earned before keep their ids and days");
ok(Number(JSON.parse(local.getItem("va-stamps:v1") ?? "{}").lab) > 0, "remembering them marks the lab area changed (sync uploads it)");
// what sync sends for the lab area (sync.ts localValues: id -> JSON day) merges and comes back on another device
const values = Object.fromEntries(Object.entries(kept).map(([k, v]) => [k, JSON.stringify(v)]));
const merged = mergeEntries(values, null, {}, { stamp: 5 });
ok(MORE.every((id) => merged[id] && merged[id].v === JSON.stringify(kept[id])), "the six go through sync's merge entry by entry");
local.setItem(LAB_EARNED, "{}");
setEarnedFromSync(Object.fromEntries(Object.entries(merged).map(([k, e]) => [k, JSON.parse(e.v as string) as string])));
ok(MORE.every((id) => readEarned()[id] === kept[id]), "another device keeps them from sync");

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
{
  // (the loader's name doesn't matter: whatever `go` calls must be the function that fetches /go-deeper.json)
  const loader = /const go = \(\) => void (\w+)\(\)/.exec(go)?.[1] ?? "";
  const fetches = !!loader && new RegExp(`(?:const|let|function)\\s+${loader}\\b[^;]*?fetch\\("\\/go-deeper\\.json"\\)`).test(go);
  ok(/useEffect\(\(\) => \{\s*if \(!on\) return;[\s\S]*requestIdleCallback\(go[\s\S]*setTimeout\(go/.test(go) && fetches && /const on = SITE_SIDE === "scriptures"/.test(go), "Go deeper fetches its JSON after paint (when idle; a timeout on Safari 15.6), on Verses Across only");
}
ok(/buildGoDeeper\(\)/.test(src("scripts/build-articles.mts")), "build-articles runs build-go-deeper, so go-deeper.json follows the articles");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
