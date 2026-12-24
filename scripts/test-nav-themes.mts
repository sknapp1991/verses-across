// Checks for the Articles | Study lab | Themes navigation (my brother, hub af30dc19: "I agree with all your
// suggestions"): the three section tabs on Articles, the Study lab and Themes (section-tabs.tsx, section-last.ts), the
// menu's Themes shortcut (sidebar.tsx), the More sheet's "Explore" group in Simple mode (more-sheet.tsx,
// simple-home.ts exploreTiles) and the verse menu's "Themes in this chapter" (verse-menu.tsx, chapter-themes.ts, the
// finder's ?ch= in themes-list.tsx). Library Across keeps all of it as it was.
// Part 1 runs in node (logic, server HTML, source rules; Library Across in a child run with NEXT_PUBLIC_SITE=library).
// Part 2 hydrates the bars in headless Edge (no dev server, no build; as scripts/preview-themes.mts does) and saves
// screenshots to docs/nav-themes-shots/: each section's bar on a computer and a 360px phone, light and dark, plus the
// More sheet and the verse menu.
//   npx tsx scripts/test-nav-themes.mts              (VA_PREVIEW_TMP: a folder of its own for the Edge profile)
//   npx tsx scripts/test-nav-themes.mts --no-shots   (part 1 only)
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createElement, type ComponentType } from "react";
import { renderToString } from "react-dom/server";

const root = process.cwd();
const args = process.argv.slice(2);
const libraryRun = args.includes("--library");
const noShots = args.includes("--no-shots");
let checks = 0;
let fails = 0;
const ok = (c: boolean, what: string) => {
  checks++;
  if (!c) {
    fails++;
    console.log("FAIL", what);
  }
};
const eq = (a: unknown, b: unknown, what: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)})`);
const src = (f: string) => readFileSync(f, "utf8");

const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (C: ComponentType<never>, props: unknown, at: string) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C, props as never)))));
const html = (C: ComponentType<never>, props: unknown, at: string) => renderToString(tree(C, props, at));
const NAV = 'aria-label="Articles, Study lab or Themes"';

/* ---------- Library Across (a child run): nothing new shows ---------- */
if (libraryRun) {
  const { SITE_SIDE } = await import("../src/lib/site");
  ok(SITE_SIDE === "library", "child run: Library Across");
  const { ThemesTopBar } = await import("../src/components/themes-top-bar");
  for (const [p, at] of [[{ index: true }, "/themes"], [{ spot: "/themes/coming-of-age" }, "/themes/coming-of-age"]] as const) {
    const h = html(ThemesTopBar as ComponentType<never>, p, at);
    ok(!h.includes(NAV) && !h.includes('href="/articles"') && !h.includes('href="/study-lab"'), `Library Across ${at}: no tabs, no Articles or Study lab link`);
    ok(h.includes("All themes") === !("index" in p), `Library Across ${at}: the bar as it was ("All themes" off the index)`);
  }
  // the whole pages, as Library Across serves them (Fable, Dec 24): the index and a theme's page
  {
    type TS = import("../src/lib/themes").ThemeSummary;
    const lib = (JSON.parse(src("public/themes/index.json")) as TS[]).filter((t) => t.side === "library");
    ok(lib.length > 0, "Library Across has themes");
    const { ThemesIndex } = await import("../src/components/themes-list");
    const { ThemeToolPage } = await import("../src/components/theme-view");
    const { loadThemeServer, themeSeed } = await import("../src/lib/themes-server");
    const pages: [string, string][] = [["/themes", html(ThemesIndex as ComponentType<never>, { themes: lib }, "/themes")]];
    for (const t of lib.slice(0, 3)) {
      const full = await loadThemeServer(t.id);
      pages.push([`/themes/${t.id}`, html(ThemeToolPage as ComponentType<never>, { theme: t, heading: t.name, initial: full ? themeSeed(full) : null, related: [] }, `/themes/${t.id}`)]);
    }
    for (const [at, h] of pages) {
      ok(h.length > 2000, `Library Across ${at}: the page renders`);
      ok(!h.includes(NAV) && !h.includes('href="/articles"') && !h.includes('href="/study-lab"') && !h.includes("All tools"), `Library Across ${at}: no tabs, no Articles or Study lab link`);
      ok(!h.includes('id="th-find-input"'), `Library Across ${at}: no chapter finder`);
    }
  }
  const { exploreTiles, moreTiles } = await import("../src/lib/simple-home");
  eq(exploreTiles({ simple: true, scriptures: false }), [], "Library Across More sheet: no Explore group");
  ok(moreTiles({ simple: true, inGroup: false, ai: true, scriptures: false }).includes("themes"), "Library Across More sheet: Themes stays a tile");
  console.log(`${checks - fails}/${checks} Library Across checks passed`);
  process.exit(fails ? 1 : 0);
}

/* ---------- 1. the tabs' memory (section-last.ts) ---------- */
const { SECTIONS, LANDING, cleanLast, sectionHref, withSpot, isStudyPath } = await import("../src/lib/section-last");
eq(SECTIONS, ["articles", "lab", "themes"], "three tabs, in order");
eq(LANDING.themes, "/themes", "Themes' landing page");
{
  let last = withSpot({}, "themes", "/themes/forgiveness", 1);
  eq(last.themes?.href, "/themes/forgiveness", "a theme page is kept as the Themes tab's place");
  eq(withSpot(last, "themes", "/articles/truth-1", 2), last, "an article is never kept in the Themes slot");
  eq(withSpot(last, "lab", "/themes/love", 2), last, "a Themes page is never kept in the lab slot");
  eq(withSpot(last, "articles", "/themes", 2), last, "nor in the articles slot");
  eq(withSpot(last, "themes", "/themesx", 2), last, "/themesx is not a Themes page");
  eq(withSpot(last, "themes", "/themes/a/b", 2), last, "/themes/a/b is not a Themes page");
  for (const h of ["/themes", "/themes/a/b", "/themes?x=1", "/themesx"]) eq(withSpot({}, "lab", h, 2), {}, `the lab slot refuses ${h} (anything starting /themes)`);
  eq(withSpot(last, "themes", "//evil.example/themes", 2), last, "another site's address is refused");
  last = withSpot(last, "articles", "/articles/truth-1?depth=short", 3);
  last = withSpot(last, "lab", "/echoes", 4);
  eq(sectionHref("themes", "articles", last, false), "/themes/forgiveness", "from an article: the Themes tab goes back to the theme");
  eq(sectionHref("themes", "lab", last, false), "/themes/forgiveness", "from the lab: the same");
  eq(sectionHref("themes", "themes", last, false), "/themes", "on Themes: the Themes tab goes to all themes");
  eq(sectionHref("articles", "themes", last, false), "/articles/truth-1?depth=short", "from Themes: the Articles tab goes back to the article");
  eq(sectionHref("lab", "themes", last, false), "/echoes", "from Themes: the Study lab tab goes back to the tool");
  eq(sectionHref("themes", "articles", {}, false), "/themes", "nothing seen: all themes");
  // what an older version wrote still reads, and a Themes address under the wrong slot is dropped
  eq(cleanLast({ articles: { href: "/articles/x", at: 1 }, lab: { href: "/echoes", at: 2 } }), { articles: { href: "/articles/x", at: 1 }, lab: { href: "/echoes", at: 2 } }, "the two-tab record still reads");
  eq(cleanLast({ themes: { href: "/themes/love#x", at: 1 }, lab: { href: "/themes/love", at: 2 } }), { themes: { href: "/themes/love", at: 1 } }, "a stored Themes place reads; the wrong slot is dropped");
  eq(cleanLast({ themes: { href: "/echoes", at: 1 } }), {}, "a lab page in the Themes slot is dropped");
  ok(isStudyPath("/themes", []) && isStudyPath("/themes/forgiveness", []), "Themes is a study-tab page (moving between the three tabs stays in the study tab)");
}

/* ---------- 2. the tabs on each section's bar (server HTML) ---------- */
const { SectionTabs } = await import("../src/components/section-tabs");
const tabsOf = (h: string) => {
  const nav = h.slice(h.indexOf(`<nav ${NAV}`), h.indexOf("</nav>", h.indexOf(`<nav ${NAV}`)));
  return [...nav.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ text: m[2], href: /href="([^"]*)"/.exec(m[1])?.[1], current: /aria-current="([^"]*)"/.exec(m[1])?.[1] ?? null, cls: /class="([^"]*)"/.exec(m[1])?.[1] ?? "" }));
};
for (const here of ["articles", "lab", "themes"] as const) {
  const h = html(SectionTabs as ComponentType<never>, { here, spot: LANDING[here] }, LANDING[here]);
  const t = tabsOf(h);
  eq(t.map((x) => x.text), ["Articles", "Study lab", "Themes"], `${here}: the three tabs, in order`);
  eq(t.map((x) => x.current), ["articles", "lab", "themes"].map((s) => (s === here ? "page" : null)), `${here}: only its own tab is marked (aria-current)`);
  ok(t.every((x) => /\bmin-w-0\b/.test(x.cls) && /whitespace-nowrap/.test(x.cls)), `${here}: tabs shrink to their column, labels on one line`);
  ok(/grid h-11 [^"]*grid-cols-3/.test(h), `${here}: 44px tall, three equal columns on a phone`);
  ok(t.every((x) => /focus-visible:ring-2/.test(x.cls)), `${here}: a visible keyboard focus ring`);
}
{
  const h = html(SectionTabs as ComponentType<never>, { here: "themes", spot: "/themes/forgiveness" }, "/themes/forgiveness");
  eq(tabsOf(h).map((x) => x.current), [null, null, "true"], "a theme's page: the Themes tab marked (true: the tab goes to all themes, not this page)");
}
const { ThemesTopBar } = await import("../src/components/themes-top-bar");
{
  const idx = html(ThemesTopBar as ComponentType<never>, { index: true }, "/themes");
  ok(idx.includes(NAV), "/themes: the tabs under Themes' bar");
  eq(tabsOf(idx).map((x) => x.current), [null, null, "page"], "/themes: Themes marked");
  ok(idx.includes("Share") && idx.includes("Colours"), "/themes: Share and Colours kept");
  ok(!idx.includes("All themes"), "/themes: no All themes link on the index (as before)");
  const page = html(ThemesTopBar as ComponentType<never>, { spot: "/themes/forgiveness" }, "/themes/forgiveness");
  ok(page.includes("All themes") && page.includes(NAV), "a theme's page: All themes and the tabs");
}
{
  const { ArticlesIndexBar } = await import("../src/components/article-top-bar");
  const h = html(ArticlesIndexBar as ComponentType<never>, {}, "/articles");
  eq(tabsOf(h).map((x) => x.current), ["page", null, null], "/articles: Articles marked, Themes beside it");
  const { LabTopBar } = await import("../src/components/lab-top-bar");
  const l = html(LabTopBar as ComponentType<never>, { spot: "/study-lab" }, "/study-lab");
  eq(tabsOf(l).map((x) => [x.text, x.current]), [["Articles", null], ["Study lab", "page"], ["Themes", null]], "/study-lab: Study lab marked, Themes beside it");
}
// the study tab: Articles and the lab name it through the tabs; Themes' pages do it themselves (useReaderTab), once
{
  const tabs = src("src/components/section-tabs.tsx");
  ok(/if \(!studyTab\) return;\s*nameWindow\(STUDY_WINDOW\);\s*return enterStudyPage\(\);/.test(tabs), "the tabs name the study tab unless the page does");
  ok(/useLinkTargets\(toReader, SITE_SIDE === "scriptures" && studyTab\)/.test(tabs), "reader links to the reader's tab, once");
  ok(/studyTab: false/.test(src("src/components/themes-top-bar.tsx")), "Themes' bar leaves it to the page");
  ok(/useReaderTab\(\);/.test(src("src/components/themes-list.tsx")) && /useReaderTab\(\);/.test(src("src/components/theme-view.tsx")), "both Themes pages still call useReaderTab (Library Across too)");
  ok(/<ThemesTopBar spot=\{`\/themes\/\$\{t\.id\}`\} \/>/.test(src("src/components/theme-view.tsx")), "a theme's page tells the tab its address");
}

/* ---------- 3. the menu's shortcuts (sidebar.tsx) ---------- */
{
  const s = src("src/components/sidebar.tsx");
  ok(/SITE_SIDE === "scriptures" \? \(\["articles", "lab", "themes"\] as const\)/.test(s), "Shortcuts: Themes after Articles and the Study lab, Verses Across only");
  ok(/themes: \{ label: "Themes", icon: <StarIcon width=\{18\} height=\{18\} \/>, href: "\/themes", cls: DESK_ADV \}/.test(s), "Shortcuts: Themes is a link, on a computer in Advanced (as Articles and the Study lab)");
  ok(/settings: \{ label: "Settings",.*cls: SITE_SIDE === "scriptures" \? "menu-wide-adv" : undefined \}/.test(s), "Shortcuts: Settings takes the last row's two columns on Verses Across");
  ok(/@media \(min-width: 768px\) and \(min-height: 501px\) \{\s*html:not\(\[data-mode="simple"\]\) \.menu-wide-adv \{\s*grid-column: span 2 \/ span 2;/.test(src("src/app/globals.css")), "globals.css: .menu-wide-adv only on a computer in Advanced");
  // nine rows on a computer in Advanced (home, My Study, Guided, Group, Progress, Articles, Study lab, Themes, Settings;
  // More is phone-only): Settings spanning two makes five even rows
  const { menuRows } = await import("../src/lib/my-scriptures");
  eq(menuRows(true).filter((r) => r !== "more").length + 4, 9, "Shortcuts: nine on a computer in Advanced, so the wide Settings evens the grid");
}

/* ---------- 4. the More sheet's Explore group (simple-home.ts, more-sheet.tsx) ---------- */
{
  const { exploreTiles, moreTiles } = await import("../src/lib/simple-home");
  eq(exploreTiles({ simple: true, scriptures: true }), ["articles", "lab", "themes"], "Simple: Explore holds Articles, Study lab, Themes (the tabs' order)");
  eq(exploreTiles({ simple: false, scriptures: true }), [], "Advanced: no Explore group (the tiles as before)");
  for (const g of [true, false]) {
    const all = moreTiles({ simple: true, inGroup: g, ai: true, scriptures: true });
    ok(exploreTiles({ simple: true, scriptures: true }).every((t) => all.includes(t)), `Simple${g ? " in a group" : ""}: every Explore tile is one the sheet shows`);
    ok(all.filter((t) => !exploreTiles({ simple: true, scriptures: true }).includes(t)).length <= 3, `Simple${g ? " in a group" : ""}: the tools above fit one row of three`);
  }
  const m = src("src/components/more-sheet.tsx");
  ok(/if \(scriptures\) openStudy\(href, \(\) => router\.push\(href\)\);\s*else router\.push\(href\);/.test(m), "More: Articles, Study lab and Themes open in the study tab (Library Across: here)");
  ok(/onClick=\{study\("\/themes"\)\}/.test(m) && /onClick=\{study\("\/articles"\)\}/.test(m) && /onClick=\{study\("\/study-lab"\)\}/.test(m), "More: all three go through the study tab");
  ok(/<section aria-labelledby="more-explore-h"/.test(m) && /id="more-explore-h"[^>]*>\s*Explore\s*</.test(m), "More: the Explore group is a labelled section");
}

/* ---------- 5. the verse menu's Themes row (verse-menu.tsx, chapter-themes.ts, themes-list.tsx ?ch=) ---------- */
{
  const { chapterHasThemes, chapterThemesHref, noteChapterThemes } = await import("../src/lib/chapter-themes");
  eq(chapterHasThemes("bible/jhn/3"), undefined, "a chapter not shown yet: unknown");
  noteChapterThemes("bible/jhn/3", true);
  noteChapterThemes("bible/gen/36", false);
  eq([chapterHasThemes("bible/jhn/3"), chapterHasThemes("bible/gen/36")], [true, false], "the reader's note is read back");
  eq(chapterThemesHref("bible/jhn/3"), "/themes?ch=bible/jhn/3#in-a-chapter", "the row's link: the finder at the chapter");
  ok(isStudyPath(new URL("http://x" + chapterThemesHref("bible/jhn/3")).pathname, []), "it opens in the study tab (a /themes path)");
  const { finderBookFor, readChapterParam } = await import("../src/lib/themes-browse");
  eq(readChapterParam("?ch=bible/jhn/3"), { work: "bible", book: "jhn", chapter: 3 }, "?ch= read");
  eq(readChapterParam(new URL("http://x" + chapterThemesHref("tanakh/pro/3")).search), { work: "tanakh", book: "pro", chapter: 3 }, "the link's own address reads back");
  for (const bad of ["", "?ch=", "?ch=bible/jhn", "?ch=bible/jhn/0", "?ch=../x/1", "?ch=bible/jhn/3/4", "?ch=<b>/a/1", "?g=x"]) eq(readChapterParam(bad), null, `?ch= refused: ${JSON.stringify(bad)}`);
  eq(finderBookFor("bible", "jhn")?.name, "John", "the finder's book: John");
  ok(finderBookFor("bible", "nope") === null, "no such book: null");
  // a chapter the menu would offer really has themes in the finder's own reading of refs.json
  const { chapterThemes } = await import("../src/lib/theme-titles");
  const refs = JSON.parse(src("public/themes/refs.json")) as Record<string, string[]>;
  const ix = (JSON.parse(src("public/themes/index.json")) as { id: string; side?: string }[]).filter((t) => (t.side ?? "scriptures") === "scriptures").map((t) => t.id);
  // (picked from the data at test time, not named here: the themes build can change which chapters have some)
  const allowed = new Set(ix);
  const withThemes = Object.keys(refs).map((k) => k.slice(0, k.lastIndexOf(":"))).filter((ch) => ch.indexOf("bible/") === 0 && chapterThemes(refs, ch, allowed, ix).length > 0)[0];
  ok(!!withThemes, `a Bible chapter with themes, from refs.json (${withThemes})`);
  const john = finderBookFor("bible", "jhn")!;
  let without = "";
  for (let c = 1; c <= john.chapters && !without; c++) if (chapterThemes(refs, `bible/jhn/${c}`, allowed, ix).length === 0) without = `bible/jhn/${c}`;
  ok(!!without, `a chapter of John with none, from refs.json (${without}): the menu leaves the row out there`);
  if (withThemes) {
    const [w, b, c] = withThemes.split("/");
    const book = finderBookFor(w, b);
    ok(!!book && Number(c) <= book.chapters, `the finder can open ${withThemes} from ?ch=`);
  }
  // a chapter past the end of the book: the finder shows the book with "no such chapter" (themes-list.tsx)
  eq(readChapterParam("?ch=bible/jhn/9999"), { work: "bible", book: "jhn", chapter: 9999 }, "?ch= past the end reads (the page checks the range)");
  ok(/if \(c\.chapter > b\.chapters\) showBook\(b, undefined, c\.chapter\);\s*else showChapter\(b, c\.chapter\);/.test(src("src/components/themes-list.tsx")), "past the end: the book view with the past-the-end note");
  ok(/const run = \(text: string\) => \{\s*dropChapterParam\(\);/.test(src("src/components/themes-list.tsx")) && /const pick = \(b: FinderBook, chapter: number\) => \{\s*dropChapterParam\(\);/.test(src("src/components/themes-list.tsx")), "the reader's first own search drops ?ch= from the address");
  const v = src("src/components/verse-menu.tsx");
  ok(/const themesHere = SITE_SIDE === "scriptures" && chapterHasThemes\(chapterKey\) === true;/.test(v), "verse menu: the row only on Verses Across, only for a chapter known to have themes");
  ok(v.indexOf("{themesHere && (") > v.indexOf("Report it") && v.indexOf("{themesHere && (") < v.indexOf("(lab.map || lab.echoes) && ("), "verse menu: the row sits just above the Study lab line (which stays last)");
  ok(/href=\{chapterThemesHref\(chapterKey\)\}[\s\S]{0,200}closeVerseMenu\(\)/.test(v) && /min-h-11[^"]*"[\s\S]{0,200}Themes in this chapter/.test(v), "verse menu: a 44px link that closes the menu");
  ok(/noteChapterThemes\(themes\.chapter, themes\.list\.length > 0\)/.test(src("src/components/reader.tsx")), "the reader notes its chapter's themes");
  ok(/readChapterParam\(window\.location\.search\)/.test(src("src/components/themes-list.tsx")), "the finder opens on ?ch= (in an effect: no address read while rendering)");
  ok(/useLinkTargets\(toStudy/.test(src("src/components/app-shell.tsx")), "the reader's study links (this one too) open in the study tab");
}

/* ---------- 6. Safari 15.6 and render-time reads, in the files this touched ---------- */
const TOUCHED = ["src/lib/section-last.ts", "src/components/section-tabs.tsx", "src/components/themes-top-bar.tsx", "src/components/theme-view.tsx", "src/components/themes-list.tsx", "src/lib/themes-browse.ts", "src/lib/simple-home.ts", "src/components/more-sheet.tsx", "src/components/sidebar.tsx", "src/components/verse-menu.tsx", "src/lib/chapter-themes.ts", "src/components/reader.tsx", "src/components/article-top-bar.tsx"];
for (const f of TOUCHED) {
  const s = src(f);
  ok(!/\.at\(|structuredClone|findLast|\(\?<[=!]|:has\(/.test(s), `${f}: no Array.at, structuredClone, findLast, lookbehind or :has()`);
}
for (const f of ["src/components/section-tabs.tsx", "src/components/themes-top-bar.tsx", "src/lib/chapter-themes.ts"]) {
  ok(!/\b(?:bg|text|border|ring|from|to|via|fill|stroke)-[a-z-]+\/\d+/.test(src(f)), `${f}: no Tailwind /NN colour classes`);
  ok(!/localStorage|window\.|document\./.test(src(f).replace(/useEffect\(\(\) => \{[\s\S]*?\}, \[[^\]]*\]\);/g, "").replace(/const reread = useCallback\([\s\S]*?\}, \[[^\]]*\]\);/, "")), `${f}: no window or storage read while rendering`);
}

/* ---------- 7. Library Across, in its own run ---------- */
{
  const r = spawnSync(process.execPath, [...process.execArgv, process.argv[1], "--library"], { env: { ...process.env, NEXT_PUBLIC_SITE: "library" }, encoding: "utf8" });
  process.stdout.write(r.stdout ?? "");
  process.stderr.write(r.stderr ?? "");
  ok(r.status === 0, "Library Across run passed");
}
console.log(`${checks - fails}/${checks} checks passed (part 1)`);
if (noShots) process.exit(fails ? 1 : 0);

/* =================== 2. in a browser: hydrated bars, screenshots =================== */
const { compile } = await import("@tailwindcss/node");
const { Scanner } = await import("@tailwindcss/oxide");
const { build } = await import("esbuild");
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
const WebSocket = (await import("ws")).default;
const outDir = "docs/nav-themes-shots";
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-nav-themes");
mkdirSync(tmp, { recursive: true });
mkdirSync(outDir, { recursive: true });

// filler under each bar, so the bar sits on a page as it does on the site
const FILLER = (title: string) => createElement("div", { className: "mx-auto max-w-3xl space-y-4 px-4 py-10 md:px-8" }, createElement("h1", { className: "font-serif text-3xl font-semibold text-ink" }, title), ...[1, 2, 3, 4, 5, 6].map((i) => createElement("p", { key: i, className: "text-muted" }, "Every tradition has words for this. Here they are side by side, with the passages that carry them most.")));
const { ThemesIndex } = await import("../src/components/themes-list");
const VA_THEMES = (JSON.parse(src("public/themes/index.json")) as { side?: string }[]).filter((t) => (t.side ?? "scriptures") === "scriptures");
const { ArticlesIndexBar } = await import("../src/components/article-top-bar");
const { LabTopBar } = await import("../src/components/lab-top-bar");
const shell = (bar: ReturnType<typeof createElement>, title: string) => createElement("main", { className: "h-app overflow-y-auto bg-paper text-muted" }, bar, FILLER(title));
const PAGES: Record<string, { at: string; c: string; ssr: string | null }> = {
  "/articles": { at: "/articles", c: "articles", ssr: renderToString(tree((() => shell(createElement(ArticlesIndexBar), "Articles")) as ComponentType<never>, {}, "/articles")) },
  "/study-lab": { at: "/study-lab", c: "lab", ssr: renderToString(tree((() => shell(createElement(LabTopBar as ComponentType<{ spot?: string }>, { spot: "/study-lab" }), "Study lab")) as ComponentType<never>, {}, "/study-lab")) },
  "/themes": { at: "/themes", c: "themes", ssr: renderToString(tree((() => shell(createElement(ThemesTopBar, { index: true }), "Themes")) as ComponentType<never>, {}, "/themes")) },
  "/themes/forgiveness": { at: "/themes/forgiveness", c: "theme", ssr: renderToString(tree((() => shell(createElement(ThemesTopBar, { spot: "/themes/forgiveness" }), "Forgiveness")) as ComponentType<never>, {}, "/themes/forgiveness")) },
  // client-only (they open on a tap): the More sheet and the verse menu
  "/__more": { at: "/read/bible/jhn/3", c: "more", ssr: null },
  "/__verse": { at: "/read/bible/jhn/15", c: "verse", ssr: null },
  // the whole Themes index (its finder), for ?ch=
  "/__finder": { at: "/themes", c: "finder", ssr: renderToString(tree(ThemesIndex as ComponentType<never>, { themes: VA_THEMES }, "/themes")) },
};
const imp = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
const entry = path.join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { createElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { ArticlesIndexBar } from ${imp("src/components/article-top-bar")};
import { LabTopBar } from ${imp("src/components/lab-top-bar")};
import { ThemesTopBar } from ${imp("src/components/themes-top-bar")};
import { MoreSheet } from ${imp("src/components/more-sheet")};
import { VerseMenu } from ${imp("src/components/verse-menu")};
import { openSheet, openVerseMenu } from ${imp("src/lib/ui-store")};
import { noteChapterThemes } from ${imp("src/lib/chapter-themes")};
import { ThemesIndex } from ${imp("src/components/themes-list")};
const FILLER = (title) => createElement("div", { className: "mx-auto max-w-3xl space-y-4 px-4 py-10 md:px-8" }, createElement("h1", { className: "font-serif text-3xl font-semibold text-ink" }, title), ...[1, 2, 3, 4, 5, 6].map((i) => createElement("p", { key: i, className: "text-muted" }, "Every tradition has words for this. Here they are side by side, with the passages that carry them most.")));
const shell = (bar, title) => createElement("main", { className: "h-app overflow-y-auto bg-paper text-muted" }, bar, FILLER(title));
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const w = window;
const errors = (w.__E = []);
const at = w.__AT;
const params = at.indexOf("/read/") === 0 ? { work: "bible", book: "jhn", chapter: "3" } : {};
const wrap = (el) => createElement(AppRouterContext.Provider, { value: router }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: params }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) }, el))));
const C = w.__C;
const el =
  C === "articles" ? shell(createElement(ArticlesIndexBar), "Articles")
  : C === "lab" ? shell(createElement(LabTopBar, { spot: "/study-lab" }), "Study lab")
  : C === "themes" ? shell(createElement(ThemesTopBar, { index: true }), "Themes")
  : C === "theme" ? shell(createElement(ThemesTopBar, { spot: "/themes/forgiveness" }), "Forgiveness")
  : C === "more" ? createElement("main", { className: "h-app bg-paper" }, createElement(MoreSheet))
  : C === "finder" ? createElement(ThemesIndex, { themes: w.__P })
  : createElement("main", { className: "h-app bg-paper" }, createElement(VerseMenu, { versions: ["kjv"], textsFor: () => [{ abbr: "KJV", language: "English", text: "For God so loved the world.", dir: "ltr", lang: "en", id: "kjv" }] }));
if (C === "more" || C === "verse") {
  noteChapterThemes("bible/jhn/15", true);
  createRoot(document.getElementById("root")).render(wrap(el));
  w.__open = () => (C === "more" ? openSheet() : openVerseMenu({ key: "bible/jhn/15:13", kind: "book", label: "John 15:13", work: "bible", book: "jhn", chapter: 15, verse: "13" }));
} else {
  hydrateRoot(document.getElementById("root"), wrap(el), { onRecoverableError: (e) => errors.push(String((e && e.message) || e)) });
}
w.__H = true;
`,
);
await build({
  entryPoints: [entry],
  bundle: true,
  outfile: path.join(tmp, "bundle.js"),
  format: "esm",
  platform: "browser",
  target: "safari15",
  jsx: "automatic",
  tsconfig: path.join(root, "tsconfig.json"),
  nodePaths: [path.join(root, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_SITE": '"scriptures"', "process.env": "{}" },
  logLevel: "error",
  loader: { ".json": "json" },
});
const compiler = await compile(src("src/app/globals.css"), { base: path.join(root, "src/app"), onDependency: () => {} });
const scanner = new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] });
const css = compiler.build(scanner.scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/themes")).text().catch(() => "");
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const links = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join("\n");
const pageHtml = (p: { at: string; c: string; ssr: string | null }, mode: "simple" | "adv", dark: boolean) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>localStorage.setItem("gs:settings:v1",${JSON.stringify(JSON.stringify({ uiMode: mode === "simple" ? "simple" : "advanced" }))})</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});${mode === "simple" ? 'document.documentElement.setAttribute("data-mode","simple")' : 'document.documentElement.removeAttribute("data-mode")'}</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${p.ssr ?? ""}</div><script>window.__C=${JSON.stringify(p.c)};window.__AT=${JSON.stringify(p.at)};window.__P=${p.c === "finder" ? JSON.stringify(VA_THEMES).replace(/</g, "\\u003c") : "null"}</script><script type="module" src="/__bundle.js"></script></body></html>`;
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const p = PAGES[u.pathname];
  if (p) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(pageHtml(p, u.searchParams.get("__mode") === "simple" ? "simple" : "adv", u.searchParams.get("__dark") !== "0"));
  }
  if (u.pathname === "/__bundle.js") {
    res.writeHead(200, { "content-type": "text/javascript" });
    return res.end(readFileSync(path.join(tmp, "bundle.js")));
  }
  if (u.pathname.startsWith("/api/")) {
    res.writeHead(404);
    return res.end();
  }
  const f = path.join(root, "public", decodeURIComponent(u.pathname));
  if (f.startsWith(path.join(root, "public")) && existsSync(f) && statSync(f).isFile()) {
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" });
    return res.end(readFileSync(f));
  }
  try {
    const r = await fetch(`https://versesacross.com${u.pathname}${u.search}`);
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") ?? "application/octet-stream" });
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.writeHead(502);
    res.end();
  }
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => existsSync(p))!;
const dbg = 9200 + Math.floor(Math.random() * 500);
const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${dbg}`, `--user-data-dir=${path.join(tmp, "edge")}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ver: unknown = null;
for (let i = 0; i < 50 && !ver; i++) {
  await sleep(200);
  ver = await fetch(`http://127.0.0.1:${dbg}/json/version`).then((r) => r.json(), () => null);
}
const tabs = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
const ws = new WebSocket(tabs.filter((t) => t.type === "page")[0].webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((done) => ws.once("open", done));
let seq = 0;
const waiting = new Map<number, (v: unknown) => void>();
const logs: string[] = [];
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m)) as { id?: number; result?: unknown; error?: unknown; method?: string; params?: { exceptionDetails?: { exception?: { description?: string }; text?: string }; type?: string; args?: { value?: unknown; description?: string }[] } };
  if (msg.method === "Runtime.exceptionThrown") logs.push(`exception: ${msg.params?.exceptionDetails?.exception?.description ?? msg.params?.exceptionDetails?.text}`.slice(0, 300));
  if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") logs.push(`console.error: ${(msg.params.args ?? []).map((a) => a.value ?? a.description).join(" ")}`.slice(0, 300));
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)!(msg.result);
    waiting.delete(msg.id);
  }
});
const cdp = <T = Record<string, unknown>,>(method: string, params: Record<string, unknown> = {}) =>
  new Promise<T>((done) => {
    const n = ++seq;
    waiting.set(n, done as (v: unknown) => void);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evalJs = async <T,>(expr: string): Promise<T> => {
  const r = await cdp<{ result: { value: T }; exceptionDetails?: unknown }>("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
};
await cdp("Page.enable");
await cdp("Runtime.enable");
type View = { name: string; w: number; h: number; phone: boolean };
const PHONE: View = { name: "phone", w: 360, h: 740, phone: true };
const DESK: View = { name: "desk", w: 1440, h: 900, phone: false };
async function open(v: View, url: string, reduce = false) {
  const light = new URL(url).searchParams.get("__dark") === "0";
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: light ? "light" : "dark" }, { name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  await cdp("Page.navigate", { url });
  await sleep(1200);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(500);
}
async function shot(file: string) {
  await sleep(300);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  console.log("  shot", path.join(outDir, file));
}
const TABS_JS = `[...document.querySelectorAll('nav[aria-label="Articles, Study lab or Themes"] a')]`;
type Measure = { n: number; texts: string[]; current: (string | null)[]; minH: number; fits: boolean; sideways: boolean; hydration: string[]; transition: string[] };
const measure = () =>
  evalJs<Measure>(`(() => { const a = ${TABS_JS}; const s = document.querySelector("main.overflow-y-auto") || document.scrollingElement; return {
    n: a.length, texts: a.map((x) => x.textContent), current: a.map((x) => x.getAttribute("aria-current")),
    minH: Math.min(...a.map((x) => x.getBoundingClientRect().height)),
    fits: a.every((x) => x.scrollWidth <= x.clientWidth + 1),
    sideways: document.documentElement.scrollWidth > window.innerWidth || s.scrollWidth > s.clientWidth + 1,
    hydration: window.__E || ["not hydrated"],
    transition: a.map((x) => getComputedStyle(x).transitionDuration) }; })()`);
const SECTIONS_SHOWN = [
  { path: "/articles", name: "articles", current: ["page", null, null] },
  { path: "/study-lab", name: "study-lab", current: [null, "page", null] },
  { path: "/themes", name: "themes", current: [null, null, "page"] },
  { path: "/themes/forgiveness", name: "theme-page", current: [null, null, "true"] },
];
for (const s of SECTIONS_SHOWN) {
  for (const v of [DESK, PHONE]) {
    for (const dark of [false, true]) {
      for (const mode of ["adv", "simple"] as const) {
        if (mode === "simple" && (v !== PHONE || dark)) continue; // (Simple: the phone, light; the tabs are the same in both)
        await open(v, `${base}${s.path}?__mode=${mode}&__dark=${dark ? 1 : 0}`);
        const m = await measure();
        const tag = `${s.name} ${v.name} ${dark ? "dark" : "light"} ${mode}`;
        eq(m.texts, ["Articles", "Study lab", "Themes"], `${tag}: three tabs`);
        eq(m.current, s.current, `${tag}: the current section marked`);
        ok(m.minH >= 44, `${tag}: 44px targets (${m.minH}px)`);
        ok(m.fits, `${tag}: every label fits its tab`);
        ok(!m.sideways, `${tag}: no sideways scroll`);
        eq(m.hydration, [], `${tag}: hydrates with no mismatch`);
        if (mode === "adv") await shot(`${s.name}-${v.name}-${dark ? "dark" : "light"}.png`);
      }
    }
  }
}
// keyboard: Tab from the top reaches the three tabs in order, each with a visible ring; reduced motion: no transitions
{
  await open(DESK, `${base}/themes?__dark=0`, true);
  // (real Tab presses, through the protocol)
  const got: string[] = [];
  for (let i = 0; i < 14; i++) {
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    const t = await evalJs<string>(`(() => { const a = document.activeElement; return a && a.closest('nav[aria-label="Articles, Study lab or Themes"]') ? a.textContent + "|" + (getComputedStyle(a).boxShadow !== "none") : ""; })()`);
    if (t) got.push(t);
  }
  eq(got.slice(0, 3), ["Articles|true", "Study lab|true", "Themes|true"], "keyboard: Tab reaches Articles, Study lab, Themes in order, each with a focus ring");
  const m = await measure();
  ok(m.transition.every((t) => t === "0s"), `reduced motion: the tabs don't animate (${m.transition.join()})`);
  await shot("themes-desk-light-keyboard-focus.png");
}
// the menu's wide Settings: two columns on a computer in Advanced, one in Simple and on a phone (globals.css)
for (const [v, mode, want] of [[DESK, "adv", "span 2 / span 2"], [DESK, "simple", "auto"], [PHONE, "adv", "auto"]] as const) {
  await open(v, `${base}/articles?__mode=${mode}&__dark=0`);
  const g = await evalJs<string>(`(() => { const ul = document.createElement("ul"); ul.className = "grid grid-cols-2"; const li = document.createElement("li"); li.className = "menu-wide-adv"; ul.appendChild(li); document.body.appendChild(ul); const s = getComputedStyle(li).gridColumnStart + " / " + getComputedStyle(li).gridColumnEnd; ul.remove(); return s; })()`);
  ok(want === "auto" ? g === "auto / auto" : g === want, `menu Settings on ${v.name} ${mode}: ${g}`);
}
// the More sheet on a phone in Simple: Explore with the three; in Advanced the tiles as before
for (const [mode, dark] of [["simple", false], ["simple", true], ["adv", false]] as const) {
  await open(PHONE, `${base}/__more?__mode=${mode}&__dark=${dark ? 1 : 0}`);
  await evalJs("window.__open()");
  await sleep(700);
  const r = await evalJs<{ explore: string[]; tools: string[]; minH: number }>(`(() => { const sec = document.querySelector('section[aria-labelledby="more-explore-h"]'); const ex = sec ? [...sec.querySelectorAll("button")] : []; return { explore: ex.map((b) => b.textContent.trim()), tools: [...document.querySelectorAll('[aria-label="Study tools"] > button')].map((b) => b.textContent.trim()), minH: Math.min(...ex.map((b) => b.getBoundingClientRect().height), 999) }; })()`);
  if (mode === "simple") {
    eq(r.explore, ["Articles", "Study lab", "Themes"], `More sheet Simple ${dark ? "dark" : "light"}: Explore holds the three`);
    ok(!r.tools.some((t) => ["Articles", "Study lab", "Themes"].includes(t)), "More sheet Simple: not twice among the tools");
    ok(r.minH >= 44, `More sheet Simple: 44px tiles (${r.minH})`);
  } else {
    eq(r.explore, [], "More sheet Advanced: no Explore group");
    ok(["Themes", "Articles", "Study lab"].every((t) => r.tools.includes(t)), "More sheet Advanced: the three tiles as before");
  }
  await shot(`more-sheet-phone-${mode}-${dark ? "dark" : "light"}.png`);
}
// the verse menu: "Themes in this chapter", to the finder at John 15
for (const [v, dark] of [[PHONE, false], [PHONE, true], [DESK, false]] as const) {
  await open(v, `${base}/__verse?__dark=${dark ? 1 : 0}`);
  await evalJs("window.__open()");
  await sleep(700);
  const r = await evalJs<{ href: string | null; h: number }>(`(() => { const a = [...document.querySelectorAll("a")].filter((x) => x.textContent.trim() === "Themes in this chapter")[0]; if (a) a.scrollIntoView({ block: "center" }); return { href: a ? a.getAttribute("href") : null, h: a ? a.getBoundingClientRect().height : 0 }; })()`);
  eq(r.href, "/themes?ch=bible/jhn/15#in-a-chapter", `verse menu ${v.name} ${dark ? "dark" : "light"}: the Themes row`);
  ok(r.h >= 44, `verse menu: a 44px link (${r.h})`);
  await shot(`verse-menu-${v.name}-${dark ? "dark" : "light"}.png`);
}
// the finder opened by the verse menu's link: a chapter with themes, a chapter past the end, and ?ch= dropped on the
// reader's own first search (Fable, Dec 24)
{
  const refs = JSON.parse(src("public/themes/refs.json")) as Record<string, string[]>;
  const { chapterThemes } = await import("../src/lib/theme-titles");
  const ix = VA_THEMES.map((t) => (t as { id: string }).id);
  const ch = Object.keys(refs).map((k) => k.slice(0, k.lastIndexOf(":"))).filter((c) => c.indexOf("bible/") === 0 && chapterThemes(refs, c, new Set(ix), ix).length > 0)[0];
  const out = `(new Promise((ok) => setTimeout(ok, 1500))).then(() => { const o = document.querySelector("#th-find-out"); return { text: o ? o.textContent : "", themes: o ? o.querySelectorAll('a[href^="/themes/"]').length : 0, q: document.getElementById("th-find-input").value, search: location.search }; })`;
  await open(PHONE, `${base}/__finder?ch=${ch}&__dark=0`);
  const a = await evalJs<{ text: string; themes: number; q: string; search: string }>(out);
  ok(a.themes > 0 && /\d/.test(a.q), `?ch=${ch}: the finder shows its themes (${a.themes}, "${a.q}")`);
  await shot("finder-opened-on-a-chapter-phone-light.png");
  await open(PHONE, `${base}/__finder?ch=bible/jhn/9999&__dark=0`);
  const b = await evalJs<{ text: string; themes: number; q: string; search: string }>(out);
  ok(/no chapter 9999 in John/.test(b.text) && !/href="\/read\/bible\/jhn\/9999/.test(b.text), `?ch=bible/jhn/9999: the book with the past-the-end note (${b.text.slice(0, 90)})`);
  await evalJs(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Proverbs 3"); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 100)); i.form.requestSubmit(); })()`);
  const c = await evalJs<{ text: string; themes: number; q: string; search: string }>(out);
  ok(!/[?&]ch=/.test(c.search) && /__dark=0/.test(c.search), `the first own search drops ?ch= and keeps the rest (${c.search})`);
}
ok(!logs.some((l) => /exception|Hydration|did not match/i.test(l)), `no page errors${logs.length ? ": " + logs.slice(0, 5).join(" || ") : ""}`);
if (logs.length) console.log("console:", logs.slice(0, 8).join("\n  "));
ws.close();
edge.kill();
server.close();
console.log(`${checks - fails}/${checks} checks passed`);
process.exit(fails ? 1 : 0);
