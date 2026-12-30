/**
 * "New here? Start here" (/start, src/lib/start-guide.ts, src/app/start/page.tsx; the owner, Dec 29).
 *
 *   npx tsx scripts/test-start-guide.mts
 *
 * 1. The data: every version is in the catalog and belongs to the work its link opens; every reference (steps, side by
 *    side, per-version chapters) exists; every starter plan and study path exists; every painting is in public/.
 * 2. The sample verses are the site's own text, word for word (read from data/texts).
 * 3. The #hash rules and startHref.
 * 4. The page, rendered on the server as the build does: the title, every guide (the Bible shown, the rest hidden until
 *    picked), the other traditions' list, the links that matter, and its metadata.
 * 5. Linked from: the sitemap (Verses Across only), Home's More row (in all four interface languages), Settings' Help,
 *    /traditions, the tradition pages, the helper's open_page list.
 * 6. Safari 15.6 and wording: no :has(), color-mix, Array.at, structuredClone, lookbehind or Tailwind /NN colours in the
 *    new files; no "best Bible"-style claims.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { findBook, getVersion } from "../src/lib/catalog";
import { GUIDES, GUIDE_TRADS, guideFromHash, OTHERS_ID, startHref, START_PATH, type GuideRef } from "../src/lib/start-guide";
import { starterById } from "../src/lib/starter-plans";
import { STUDY_PATHS } from "../src/lib/study-paths";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { safeInternalPath } from "../src/lib/helper/paths";
import { hubIds } from "../src/lib/tradition-hubs";

let passed = 0;
let failed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}
const read = (f: string) => readFileSync(f, "utf8");

const resolves = (r: GuideRef) => {
  const b = findBook(r.work, r.book);
  return !!b && !!b.chapters && r.chapter >= 1 && r.chapter <= b.chapters;
};
const verseText = (work: string, version: string, book: string, chapter: number, verse: string) => {
  const f = `data/texts/${work}/${version}/${book}/${chapter}.json`;
  if (!existsSync(f)) return undefined;
  return (JSON.parse(read(f)) as { verses: { v: string; t: string }[] }).verses.find((v) => v.v === verse)?.t;
};

/* ---- 1. the data ---- */
check("the Bible comes first", GUIDES[0].id, "bible");
check("guide ids are unique", new Set(GUIDES.map((g) => g.id)).size, GUIDES.length);
check("tradition ids are unique", GUIDE_TRADS.size, GUIDES.length);
for (const g of GUIDES) {
  check(`${g.id}: its tradition has a page`, hubIds("scriptures").includes(g.trad as never), true);
  check(`${g.id}: has versions and steps`, g.versions.length > 0 && g.steps.length > 0, true);
  check(`${g.id}: painting exists`, existsSync(path.join("public", g.img)), true);
  for (const v of g.versions) {
    const ver = getVersion(v.id);
    check(`${g.id}: version ${v.id} is in the catalog`, !!ver, true);
    const at = v.at ?? g.steps[0].ref;
    check(`${g.id}: version ${v.id} opens a chapter of its own work`, ver?.work, at.work);
    check(`${g.id}: version ${v.id}'s chapter exists`, resolves(at), true);
    check(`${g.id}: version ${v.id}'s line is one or two short sentences`, v.line.length > 0 && v.line.length <= 260, true);
  }
  for (const s of g.steps) check(`${g.id}: step ${s.title} resolves`, resolves(s.ref), true);
  check(`${g.id}: first step is in the guide's work`, g.steps[0].ref.work, g.work);
  if (g.stepVersion) check(`${g.id}: step version ${g.stepVersion} is the work's`, getVersion(g.stepVersion)?.work, g.work);
  if (g.sideBySide) {
    check(`${g.id}: side-by-side chapter resolves`, resolves(g.sideBySide.ref), true);
    for (const v of g.sideBySide.versions) check(`${g.id}: side-by-side version ${v} is the work's`, getVersion(v)?.work, g.sideBySide.ref.work);
  }
  if (g.starter) check(`${g.id}: starter ${g.starter} exists and reads the work`, starterById(g.starter)?.work, g.work);
  if (g.path) check(`${g.id}: study path ${g.path} exists`, STUDY_PATHS.some((p) => p.id === g.path), true);
  /* ---- 2. the sample verses, word for word ---- */
  if (g.sample) {
    const r = g.sample.ref;
    for (const q of g.sample.quotes) {
      check(`${g.id}: sample ${q.version} is in the catalog`, getVersion(q.version)?.work, r.work);
      check(`${g.id}: sample ${q.version} ${g.sample.label} is our text`, q.text, verseText(r.work, q.version, r.book, r.chapter, r.verse));
    }
  }
}
check("the Bible guide has a starter plan and the first-week path", [GUIDES[0].starter, GUIDES[0].path], ["start-bible-14", "first-week-bible"]);

/* ---- 3. the #hash rules ---- */
check("#quran", guideFromHash("#quran"), "quran");
check("#islam (a tradition id) opens the Quran", guideFromHash("#islam"), "quran");
check("#christianity opens the Bible", guideFromHash("#christianity"), "bible");
check("#others", guideFromHash("#others"), OTHERS_ID);
check("#nothing-here", guideFromHash("#nothing-here"), undefined);
check("no hash", guideFromHash(""), undefined);
check("a malformed hash (/start#%) opens nothing, no error", guideFromHash("#%"), undefined);
check("startHref for Sikhism", startHref("sikhism"), "/start#granth");
check("startHref for Shinto (no guide of its own)", startHref("shinto"), "/start#others");

/* ---- 4. the page ---- */
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const mod = (await import(pathToFileURL(path.resolve("src/app/start/page.tsx")).href)) as {
  default: () => ReactElement;
  metadata: { title?: unknown; description?: unknown; alternates?: { canonical?: unknown } };
};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const html = renderToString(
  createElement(
    AppRouterContext.Provider,
    { value: router as never },
    createElement(
      PathnameContext.Provider,
      { value: START_PATH },
      createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, mod.default())),
    ),
  ),
);
const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&rsquo;/g, "\u2019").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ");
check("page: one h1, the title", (html.match(/<h1[\s>]/g) ?? []).length === 1 && text.includes("New here? Start here"), true);
check("page: encouragement first", text.includes("Not understanding at first is normal."), true);
for (const g of GUIDES) {
  const tag = html.match(new RegExp(`<section[^>]*id="${g.id}"[^>]*>`))?.[0] ?? "";
  check(`page: ${g.id} guide is there`, !!tag && text.includes(g.title), true);
  check(`page: ${g.id} guide ${g.id === "bible" ? "shown" : "hidden"} before a pick`, / hidden=""/.test(tag), g.id !== "bible");
}
check("page: the other traditions' list (Shinto, Jainism)", /id="others"/.test(html) && text.includes("Shinto") && text.includes("Jainism"), true);
check("page: three steps per guide", (html.match(/Pick a version you can read/g) ?? []).length, GUIDES.length);
for (const href of [
  "/read/bible/mrk/1?v=web",
  "/read/bible/jhn/1?v=web,kjv",
  "/read/bible/mrk/1?v=bbe",
  "/read/quran/quran/1", // (Pickthall and the Arabic are the Quran's defaults: the bare address)
  "/study-paths?path=first-week-bible&amp;day=1",
  "/traditions/christianity",
  "/differences",
  "/study-lab",
])
  check(`page links ${href}`, html.includes(`href="${href}"`), true);
check("page: without JavaScript every guide shows (noscript style)", html.includes("section[data-guide][hidden]{display:block!important}"), true);
check("page: the study path's title from its file", text.includes("A first week with the Bible"), true);
check("page: the reading plans button", text.includes("Reading plans, including the Bible in a year (in Bible order or M'Cheyne's)"), true);
check("page: the Ask helper is called AI and fallible", /AI helper.*can be wrong/.test(text), true);
check("metadata title", mod.metadata.title, "New here? Start here");
check("metadata canonical", String(mod.metadata.alternates?.canonical ?? "").endsWith("/start"), true);

/* ---- 5. linked from ---- */
const urls = (side: "scriptures" | "library") => sitemapParts(side).flatMap((p) => p.entries.map((e) => e.url));
check("sitemap: /start on Verses Across", urls("scriptures").some((u) => u.endsWith("/start")), true);
check("sitemap: no /start on Library Across", urls("library").some((u) => u.endsWith("/start")), false);
check("helper may open /start", safeInternalPath("/start"), "/start");
for (const f of ["src/i18n/strings/home.ts", "src/i18n/strings/fr/home.ts", "src/i18n/strings/pt/home.ts"]) {
  const s = read(f);
  const n = f.endsWith("/home.ts") && !/\/(fr|pt)\//.test(f) ? 2 : 1; // (en and es share the first file)
  check(`${f}: home.start and home.startLine`, [(s.match(/"home\.start":/g) ?? []).length, (s.match(/"home\.startLine":/g) ?? []).length], [n, n]);
}
check("Home's More row", /title=\{t\("home\.start"\)\} href=\{START_PATH\}/.test(read("src/components/home-page.tsx")), true);
check("Settings' Help link", read("src/components/settings-panel.tsx").includes('href="/start"'), true);
check("/traditions links it", read("src/app/traditions/page.tsx").includes('href="/start"'), true);
check("tradition pages link it", read("src/components/tradition-landing.tsx").includes("startHref(page.id)"), true);
check("the server's Home links it", read("src/app/page.tsx").includes('href: "/start"'), true);

/* ---- 6. Safari 15.6 and wording ---- */
/** A file without its comments (the comments may name what they avoid). */
const code = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
const files = ["src/lib/start-guide.ts", "src/components/start-guide.tsx", "src/app/start/page.tsx"];
for (const f of files) {
  const s = code(f);
  check(`${f}: no :has()`, /:has\(/.test(s), false);
  check(`${f}: no color-mix`, /color-mix/.test(s), false);
  check(`${f}: no Array.at / structuredClone / findLast`, /\.at\(|structuredClone|findLast/.test(s), false);
  check(`${f}: no lookbehind`, /\(\?<[=!]/.test(s), false);
  check(`${f}: no Tailwind /NN colour classes`, /\b(?:bg|text|border|ring|from|to|via)-[a-z-]+\/\d{1,3}\b/.test(s), false);
  check(`${f}: no container units`, /\d(?:cqw|cqh|cqi|cqb)\b/.test(s), false);
}
const words = code("src/lib/start-guide.ts") + code("src/app/start/page.tsx");
check("no 'best Bible / best translation / most accurate' claims", /best (bible|translation|version)|most accurate|the right (bible|version)/i.test(words), false);

console.log(`${passed} passed, ${failed} failed`);
// (exit either way: the page's client modules leave timers running that would keep the process alive)
process.exit(failed ? 1 : 0);
