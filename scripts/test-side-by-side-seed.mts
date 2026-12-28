/**
 * Side by side's first HTML (test round Dec 28: the verses showed 5 s after the first paint on a slow phone, as the
 * chapters were fetched in the browser). src/app/side-by-side/page.tsx now reads each column's chapter (the work's
 * default version) on the server and seeds the page with it (chapter-store ChapterSeed). This renders the page's
 * component to HTML the way the server does, with the chapters seeded as page.tsx seeds them, and checks:
 *  - every column's verses are in the HTML (no "Loading…"), its head too;
 *  - without a seed it still renders (each column says Loading, as before), so a missing book never breaks the page;
 *  - a phone's header: the passages' names are for screen readers only below 768px (the tabs name them) and the AI
 *    note has its short form.
 *
 *   npx tsx scripts/test-side-by-side-seed.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const { SideBySide } = await import("../src/components/side-by-side");
const { ChapterSeed } = await import("../src/lib/chapter-store");
const { parseSideBySide } = await import("../src/lib/theme-compare");
const { defaultVersionIds } = await import("../src/lib/catalog");
type Chapter = import("../src/lib/schema").Chapter;

let fails = 0;
const ok = (cond: unknown, what: string) => {
  if (!cond) {
    fails++;
    console.log("FAIL", what);
  }
};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const render = (el: ReturnType<typeof createElement>) =>
  renderToString(
    createElement(
      AppRouterContext.Provider,
      { value: router as never },
      createElement(PathnameContext.Provider, { value: "/side-by-side" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, el))),
    ),
  );

const s = parseSideBySide({ a: "bible/mat/6:14", b: "dhammapada/dhp/1:5", theme: "forgiveness" });
ok(s && s.refs.length === 2, "the two refs parse");
if (s) {
  // as page.tsx: each column's chapter in its work's default version (here from public/texts, there from the site's files)
  const chapters: Chapter[] = s.refs.map((r) => {
    const version = defaultVersionIds(r.work)[0];
    const book = JSON.parse(readFileSync(path.join(ROOT, "public", "texts", r.work, version, `${r.book}.json`), "utf8"));
    return { work: r.work, version, book: r.book, chapter: r.chapter, ...book.chapters[String(r.chapter)] } as Chapter;
  });
  const theme = { id: "forgiveness", name: "Forgiveness" };
  const html = render(createElement(ChapterSeed, { chapters, children: createElement(SideBySide, { refs: s.refs, theme }) }));
  for (const c of chapters) {
    const first = c.verses.find((v) => v.t && !v.cont)!.t!.slice(0, 30).replace(/&/g, "&amp;").replace(/'/g, "&#x27;").replace(/"/g, "&quot;");
    ok(html.includes(first), `${c.work} ${c.book} ${c.chapter}: its first verse is in the HTML ("${first}")`);
  }
  ok(!html.includes("Loading "), "no column is loading");
  ok((html.match(/class="sbs-verse /g) ?? []).length >= 20, "the verses are rendered");
  ok(/id="sbs-h-0"/.test(html) && /id="sbs-h-1"/.test(html), "each column's head");
  ok(/<h1 class="sr-only [^"]*md:not-sr-only/.test(html), "phone: the passages' names are for screen readers (the tabs show them)");
  ok(html.includes("From a theme’s lists, not paired by hand."), "phone: the short note");
  ok(html.includes("These passages come from a theme’s lists") && html.includes("found by AI comparing meaning"), "computer: the full note (chosen classics or found by AI)");

  const bare = render(createElement(SideBySide, { refs: s.refs, theme }));
  ok((bare.match(/Loading /g) ?? []).length === 2, "without a seed: each column says Loading (as before)");
}

console.log(fails ? `${fails} failed` : "all passed");
process.exit(fails ? 1 : 0);
