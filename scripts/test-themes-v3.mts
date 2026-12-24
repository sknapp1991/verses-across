/**
 * Themes on the Study lab v3 layout (my brother, hub d8512f88; docs/study-lab-design-v3.md 5.7), checked without
 * next build:
 *  - the plain logic (src/lib/themes-browse.ts): group ids, the cloud's sizes, "next theme in this group", ?view=
 *  - /themes's server HTML (ThemesIndex): every theme's link and name, the groups, Start here, the AI labels
 *  - a theme page's server HTML (ThemeToolPage): the question as H1, a rail entry and a column per tradition, every
 *    shown passage, next in group, related, previous / next, the way back
 *  - the links into Themes from elsewhere (reader, drawer, Pop culture, sitemap) all name themes that exist
 *  - round 4: no header rules, reader links by the two-tab rule (the other site's in a new tab), the finder (books
 *    alone, short forms, typos), eased bands, the wash and its trail, the pop, reduced motion
 *  - Safari 15.6: none of the newer APIs or Tailwind's color-mix classes in the files this round touched
 *
 *   npx tsx scripts/test-themes-v3.mts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import index from "../public/themes/index.json";
import { ThemesIndex, ThemesList, WORD_EFFECTS, wordEffect } from "../src/components/themes-list";
import { ThemeToolPage } from "../src/components/theme-view";
import { loadThemeRefsStrict, type ThemeSummary } from "../src/lib/themes";
import { loadThemeServer, relatedThemesServer, themeSeed } from "../src/lib/themes-server";
import { themeQueryTitle } from "../src/lib/theme-titles";
import { GROUP_TONES, cloudSizes, findChapter, groupSlug, groupTone, nearBooks, nextInGroup, readFinder, readThemesView, suggestBooks, themeCounts, themeGroups, themeWayOn, typoDistance, writeThemesView } from "../src/lib/themes-browse";
import { ALL as ALL_BOOKS } from "../src/lib/ref-jump";
import { isStudyPath } from "../src/lib/section-last";
import { chapterThemes, themesUnder, type ThemeRefs } from "../src/lib/theme-titles";
import { hasGroupMark } from "../src/components/theme-marks";
import { readListParams, writeListParams } from "../src/lib/lab-list";
import { sitemapParts } from "../src/lib/sitemap-parts";

const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
/** A page component's server HTML inside a stand-in app router (as scripts/preview-themes.mts does). */
const render = (C: unknown, props: unknown, at: string) =>
  renderToString(
    createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C as ComponentType<never>, props as never))))),
  );

let n = 0;
const ok = (cond: unknown, what: string) => {
  assert.ok(cond, what);
  n++;
};
const eq = <T,>(a: T, b: T, what: string) => {
  assert.deepEqual(a, b, what);
  n++;
};
const decode = (s: string) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<!-- -->/g, "");

const ALL = index as ThemeSummary[];
const scr = ALL.filter((t) => (t.side ?? "scriptures") === "scriptures");
const lib = ALL.filter((t) => t.side === "library");

/* ---- the plain logic ---- */
eq(groupSlug("Love and mercy"), "love-and-mercy", "group slug");
eq(groupSlug("  God & the world! "), "god-the-world", "group slug, punctuation");
const groups = themeGroups(scr);
eq(groups.length, new Set(scr.map((t) => t.group)).size, "every group once");
eq(groups[0].label, scr[0].group, "groups in the list's order");
ok(new Set(groups.map((g) => g.id)).size === groups.length, "group ids are unique");
const sizes = cloudSizes(scr);
const vals = [...sizes.values()];
ok(vals.every((v) => v >= 0 && v <= 4), "sizes 0..4");
eq(Math.max(...vals), 4, "the most traditions: the biggest size");
eq(Math.min(...vals), 0, "the fewest: the smallest");
const most = scr.slice().sort((a, b) => b.traditions - a.traditions)[0];
eq(sizes.get(most.id), 4, `${most.name} is biggest`);
eq(cloudSizes([scr[0], { ...scr[1], traditions: scr[0].traditions }]).get(scr[0].id), 2, "all the same: the middle size");
eq(cloudSizes(lib).size, lib.length, "Library themes sized by books");
eq(themeCounts(ALL.filter((t) => t.id === "forgiveness")[0]), "17 traditions · 8 books · 81 passages", "counts line (the ticket's example, with the books back)");
ok(/^\d+ books? · \d+ passages?$/.test(themeCounts(lib[0])), "Library counts in books");
// next in group: same group, same side, round to the first
for (const t of scr) {
  const nx = nextInGroup(ALL, t.id);
  const same = scr.filter((x) => x.group === t.group);
  if (same.length < 2) ok(!nx, `${t.id}: alone in its group`);
  else {
    ok(nx && nx.group === t.group && nx.id !== t.id && (nx.side ?? "scriptures") === "scriptures", `${t.id}: next in its group`);
    if (same.indexOf(t) === same.length - 1) eq(nx!.id, same[0].id, `${t.id}: last goes round to the first`);
  }
}
eq(nextInGroup(ALL, "nope"), undefined, "unknown theme: none");
// walking "next in group" visits the whole group
const lm = scr.filter((x) => x.group === "Love and mercy");
const seen = new Set<string>();
let at = lm[0].id;
for (let i = 0; i < lm.length; i++) {
  seen.add(at);
  at = nextInGroup(ALL, at)!.id;
}
eq(seen.size, lm.length, "next in group walks the whole group");
// the address
eq(readThemesView(""), null, "no ?view: by the screen");
eq(readThemesView("?view=list"), "list", "?view=list");
eq(readThemesView("?view=bogus"), null, "unknown view: by the screen");
eq(readThemesView("?view=cloud"), "cloud", "?view=cloud");
eq(writeThemesView("?g=love-and-mercy", "list"), "?g=love-and-mercy&view=list", "view written after the others");
eq(writeThemesView("?g=x&view=list#browse", "cloud"), "?g=x#browse", "cloud leaves it out, hash kept");
eq(writeThemesView("", "cloud"), "", "nothing to write");
eq(writeThemesView("?view=list", "cloud", true), "?view=cloud", "a phone's cloud is written (the list is its default)");
eq(writeThemesView("?g=x#browse", "cloud", true), "?g=x&view=cloud#browse", "a phone's cloud, with the rest kept");
eq(writeThemesView("", "list", true), "?view=list", "a phone's list is still written");
eq(readThemesView(writeThemesView("", "cloud", true)), "cloud", "a phone's cloud survives a reload");
eq(writeThemesView(writeListParams("?view=list", "life-and-death", 2), "list"), "?g=life-and-death&p=2&view=list", "with ?g= and ?p=");
eq(readListParams("?g=life-and-death&p=2", groups.map((g) => g.id)), { group: "life-and-death", page: 2 }, "?g= read back");
eq(readListParams("?g=nope", groups.map((g) => g.id)).group, "all", "unknown group: All");

/* ---- /themes ---- */
const html = decode(render(ThemesIndex, { themes: scr }, "/themes"));
for (const t of scr) ok(html.includes(`href="/themes/${t.id}"`) && html.includes(`>${t.name}<`), `index: ${t.id} linked by name`);
for (const g of groups) ok(html.includes(g.label), `index: group ${g.label}`);
ok(html.includes("One theme, across traditions"), "index: the hero title");
ok(html.includes("/lab-img/trees/more.webp"), "index: the painting");
// (round 5, my brother: "Move from your reading/themes in a book and chapter to the bottom": the browser is step 2 and
// the finder step 3, at the foot; round 4 had put the finder above the browser)
ok(/Start here[\s\S]*Forgiveness[\s\S]*Browse by group[\s\S]*Themes in a book or chapter/.test(html), "index: the three steps in order");
ok(html.indexOf('id="browse"') < html.indexOf('id="in-a-chapter"') && html.lastIndexOf("<section", html.indexOf('id="in-a-chapter"')) > html.lastIndexOf('id="browse"'), "index: the finder comes after the browser, at the foot");
ok(html.includes('href="/themes/forgiveness"'), "index: step 1 opens Forgiveness");
ok(html.includes('href="#browse"') && html.includes('id="browse"'), "index: step 2 goes to the browser");
ok(html.includes('id="in-a-chapter"') && html.includes('id="th-find-input"'), "index: the chapter finder");
ok(html.includes("one-line description was written with AI") && html.includes("Descriptions written with AI"), "index: AI labels (About, and by the cloud)");
ok(html.includes('href="/coming-soon"'), "index: the 'coming' link");
ok(html.includes('id="scriptures"'), "index: the old #scriptures anchor");
// both views, CSS picking by width, so a phone's first paint is already the list
ok(html.includes('class="th-list th-pre-list"') && html.includes('class="th-pre-cloud"'), "index: the server renders the list and the cloud");
ok(html.includes("Search the themes") && html.includes('id="th-spotlight"'), "index: both views are whole");
ok(!/aria-pressed="(true|false)"[^>]*>(Cloud|List)</.test(html) && html.includes("th-pre-cloud-btn") && html.includes("th-pre-list-btn"), "index: the toggle's pressed look is CSS's until the browser picks");
ok(/<div><script>\(function\(\)\{var v=/.test(html) || /<script>\(function\(\)\{var v=new URLSearchParams/.test(html), "index: ?view= is read before the first paint");
const css = readFileSync("src/app/globals.css", "utf8");
ok(/\.th-pre-cloud \{ display: none; \}/.test(css) && /min-width: 768px\) \{\s+\.th-pre-list \{ display: none; \}/.test(css), "index: CSS shows the list below md, the cloud from md");
ok(css.includes('[data-view="cloud"] .th-pre-cloud { display: block; }') && css.includes('[data-view="list"] .th-pre-list { display: block; }'), "index: ?view= beats the width");
ok(css.includes(".th-pre-list section > ul > li:nth-child(n + 3) { display: none; }"), "index: a phone's first paint previews two a group, as hydrated");

/* ---- the chapter finder's range check ---- */
for (const q of ["MN 999", "MN 153", "SN 12.999", "AN 4.999", "Psalm 151", "John 22", "John 99:3", "Quran 115", "Genesis 0", "1 Cor 17"]) eq(findChapter(q)?.exists, false, `${q}: no such chapter`);
for (const q of ["MN 10", "MN 152", "SN 12.2", "Psalm 150", "John 15", "John 3:16", "Quran 2"]) eq(findChapter(q)?.exists, true, `${q}: a chapter`);
eq([findChapter("MN 999")!.chapter, findChapter("MN 999")!.item.chapters], [999, 152], "MN 999: the number asked, and how many there are");
for (const q of ["nonsense", "Nowhere 3", "AN 99.5", ""]) eq(findChapter(q), null, `"${q}": no book made out`);

/* ---- a hung or failed refs.json isn't kept ---- */
{
  const real = globalThis.fetch;
  let calls = 0;
  let mode: "hang" | "fail" | "ok" = "hang";
  globalThis.fetch = ((_: unknown, init?: RequestInit) => {
    calls++;
    if (mode === "hang") return new Promise((_ok, no) => init?.signal?.addEventListener("abort", () => no(new Error("aborted"))));
    return Promise.resolve(new Response(mode === "ok" ? '{"a":["b"]}' : "", { status: mode === "ok" ? 200 : 500 }));
  }) as typeof fetch;
  const failed = (p: Promise<unknown>) => p.then(() => false, () => true);
  ok(await failed(loadThemeRefsStrict(20)), "refs: a hung load fails");
  mode = "fail";
  ok(await failed(loadThemeRefsStrict(20)), "refs: a failed load fails");
  eq(calls, 2, "refs: the retry after a timeout fetched again");
  mode = "ok";
  eq(await loadThemeRefsStrict(20), { a: ["b"] }, "refs: and the next one loads");
  await loadThemeRefsStrict(20);
  eq(calls, 3, "refs: a good load is kept");
  globalThis.fetch = real;
}
ok(!html.includes("Loading"), "index: nothing loading in the server HTML");
const libHtml = decode(render(ThemesIndex, { themes: lib }, "/themes"));
for (const [name, h] of [["index", html], ["Library index", libHtml]] as const) {
  // (since Dec 24, hub af30dc19: the Articles | Study lab | Themes tabs, the one /study-lab link; these render as a
  // Verses Across build, and Library Across draws no tabs: scripts/test-nav-themes.mts --library)
  ok(!h.includes("All tools") && (h.match(/href="\/study-lab"/g) ?? []).length === 1 && h.includes('aria-label="Articles, Study lab or Themes"'), `${name}: no lab chrome; the three section tabs`);
  ok(!h.includes('role="status" aria-live="polite" class="sticky'), `${name}: the spotlight doesn't re-announce`);
}
ok(!libHtml.includes('id="th-find-input"') && !libHtml.includes("Themes in a chapter"), "Library index: no chapter finder (it would link to the scriptures)");
ok(!libHtml.includes("lab-img/trees/more.webp"), "Library index: no lampstand painting");
// (round 5, my brother: "dont have forgiveness highlighted by default": the spotlight waits with a prompt)
ok(/<div id="th-spotlight" aria-hidden="true" class="th-spot-empty[^"]*">[\s\S]*?Hover over a theme to see it here/.test(html), "index: the spotlight starts as a prompt");
ok(!/data-lit/.test(html), "index: no word lit at first");
ok(libHtml.includes("One theme, across the books") && lib.every((t) => libHtml.includes(`href="/themes/${t.id}"`)), "Library index: its own title, every theme");

/* ---- a theme page ---- */
for (const id of ["forgiveness", "sacrifice"]) {
  const s = scr.filter((t) => t.id === id)[0];
  const full = (await loadThemeServer(id))!;
  const seed = themeSeed(full);
  const heading = themeQueryTitle(full, 4);
  const related = (await relatedThemesServer(s, ALL)).map((r) => ({ id: r.id, name: r.name }));
  const nextGroup = nextInGroup(ALL, id)!;
  const page = decode(
    render(ThemeToolPage, { theme: s, heading, initial: seed, related, nextGroup: { id: nextGroup.id, name: nextGroup.name }, next: { id: "x-next", name: "Next one" } }, `/themes/${id}`),
  );
  ok(new RegExp(`<h1[^>]*>${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</h1>`).test(page), `${id}: the question as H1`);
  ok(page.includes(s.text), `${id}: the description`);
  for (const tr of seed.traditions) {
    ok(page.includes(`id="tr-${tr.id}"`) && page.includes(`href="#tr-${tr.id}"`), `${id}: ${tr.id} has a column and a rail entry`);
    for (const p of tr.passages) ok(page.includes(p.text), `${id}: ${p.ref} in the HTML (folded on a phone, still there)`);
  }
  for (const b of seed.books) ok(page.includes(b.passages[0].text), `${id}: book ${b.work}`);
  ok(page.includes(`href="/themes/${nextGroup.id}"`) && page.includes(`Next theme in ${s.group}`), `${id}: next in group`);
  for (const r of related) ok(page.includes(`href="/themes/${r.id}"`), `${id}: related ${r.id}`);
  ok(page.includes('href="/themes/x-next"'), `${id}: next`);
  ok(page.includes('href="/themes"') && page.includes("← All themes"), `${id}: the way back`);
  ok(page.includes("description was written with AI"), `${id}: AI label`);
  ok(page.includes("md:grid-cols-2") && page.includes("xl:grid-cols-3"), `${id}: columns across the width (a grid)`);
  ok(!page.includes("All tools") && (page.match(/href="\/study-lab"/g) ?? []).length === 1 && page.includes('aria-label="Articles, Study lab or Themes"'), `${id}: no lab chrome (Themes isn't a lab tool); the three section tabs`);
  ok(page.includes('href="/themes"') && page.includes(">All themes<"), `${id}: the bar's All themes`);
  ok(page.includes('alt="A great banyan'), `${id}: the painting is described`);
  // a phone shows the first passage of each tradition, a computer three; the rest are in the HTML, folded
  const phoneFolded = (page.match(/class="th-passage space-y-0.5 hidden md:block"/g) ?? []).length;
  eq(phoneFolded, seed.traditions.reduce((k, tr) => k + Math.max(0, Math.min(3, tr.passages.length) - 1), 0), `${id}: passages 2-3 folded on a phone`);
  // a phone shows six traditions, then "Show all N traditions"; three Library books, then "N more books"
  const trFolded = [...page.matchAll(/<article id="tr-[^"]+"[^>]*class="([^"]*)"/g)].filter((m) => m[1].includes("hidden md:block")).length;
  eq(trFolded, Math.max(0, seed.traditions.length - 6), `${id}: traditions after the sixth folded on a phone`);
  ok(seed.traditions.length <= 6 || page.includes(`Show all ${seed.traditions.length} traditions`), `${id}: "Show all" traditions button`);
  const bkFolded = [...page.matchAll(/<article id="bk-[^"]+"[^>]*class="([^"]*)"/g)].filter((m) => m[1].includes("hidden md:block")).length;
  eq(bkFolded, Math.max(0, seed.books.length - 3), `${id}: books after the third folded on a phone`);
  ok(seed.books.length <= 3 || page.includes(`${seed.books.length - 3} more books`), `${id}: "N more books" button`);
  const allFolded = (page.match(/class="th-passage space-y-0.5 hidden"/g) ?? []).length;
  eq(allFolded, seed.traditions.filter((tr) => tr.passages.length > 3).length, `${id}: the 4th folded on a computer too (still in the HTML)`);
}

/* ---- a Library theme page (Library Across) ---- */
{
  const s = lib[0];
  const full = (await loadThemeServer(s.id))!;
  const seed = themeSeed(full);
  const page = decode(render(ThemeToolPage, { theme: s, heading: s.name, initial: seed, related: [] }, `/themes/${s.id}`));
  ok(page.includes(`>${s.name}</h1>`), `library ${s.id}: H1`);
  ok(!page.includes("All tools") && (page.match(/href="\/study-lab"/g) ?? []).length === 1, `library ${s.id}: no lab chrome; the section tabs' one /study-lab link (a Verses Across build)`);
  ok(!page.includes("lab-img/trees/more.webp") && !page.includes("painting was made with AI"), `library ${s.id}: no lampstand painting`);
  for (const b of seed.books) ok(page.includes(b.passages[0].text), `library ${s.id}: book ${b.work}`);
  ok(!page.includes('id="th-s"') || page.indexOf('id="th-l-sec"') < page.indexOf('id="th-s"'), `library ${s.id}: its books first`);
  ok(/\/read\/lit-|libraryacross\.com\/read\//.test(page), `library ${s.id}: book passages link into the reader`);
}

/* ---- the Guided reading panel's Themes tab: the plain list, as before ---- */
{
  const plain = decode(render(ThemesList, { themes: scr }, "/read/bible/jhn/3"));
  for (const t of scr) ok(plain.includes(`href="/themes/${t.id}"`), `panel list: ${t.id}`);
  ok(!plain.includes("Show the themes as") && !plain.includes("Groups of themes") && !plain.includes('id="scriptures"'), "panel list: no cloud, rail, toggle or anchor");
  const src = readFileSync("src/components/themes-list.tsx", "utf8");
  const body = src.slice(src.indexOf("export function ThemesList"));
  ok(!/readListParams|writeListParams|ThemesView|location\.search/.test(body), "panel list: never reads or writes the reader's ?g= / ?p= / ?view=");
  ok(/<ThemesList themes=\{THEMES\} \/>/.test(readFileSync("src/components/guided-reading.tsx", "utf8")), "Guided reading still embeds ThemesList");
}
// Themes' own bar: the Articles | Study lab | Themes tabs since Dec 24 (a deliberate change, hub af30dc19; they draw
// nothing on Library Across), Themes marked; the pages name the study tab themselves (round 4, useReaderTab), so the tabs
// don't do it twice. More in scripts/test-nav-themes.mts.
ok(/section=\{\{ here: "themes"[^}]*studyTab: false \}\}/.test(readFileSync("src/components/themes-top-bar.tsx", "utf8")), "Themes' bar has the section tabs, Themes marked, study tab left to the pages");

/* ---- links into Themes from elsewhere ---- */
const ids = new Set(ALL.map((t) => t.id));
const refs = JSON.parse(readFileSync("public/themes/refs.json", "utf8")) as Record<string, string[]>;
const missing = new Set<string>();
for (const list of Object.values(refs)) for (const id of list) if (!ids.has(id)) missing.add(id);
eq([...missing], [], "refs.json (reader's 'Appears in themes', study drawer) names only real themes");
const names = JSON.parse(readFileSync("public/themes/names.json", "utf8")) as Record<string, string>;
eq(Object.keys(names).filter((id) => !ids.has(id)), [], "names.json: real themes only");
const popSrc = readFileSync("src/lib/pop-culture.ts", "utf8");
const popThemes = [...popSrc.matchAll(/theme: "([a-z0-9-]+)"/g)].map((m) => m[1]);
ok(popThemes.length > 0, "Pop culture has theme links");
eq(popThemes.filter((id) => !ids.has(id)), [], "Pop culture's theme links name real themes");
// the static links to the index (home tile, search, sidebar, the lab's "next door"…) and to theme pages by id
for (const f of ["src/components/home-page.tsx", "src/components/search-panel.tsx", "src/components/sidebar.tsx", "src/components/study-lab-landing.tsx", "src/app/not-found.tsx", "src/components/more-sheet.tsx"])
  ok(/["`]\/themes["#`]/.test(readFileSync(f, "utf8")), `${f} still links /themes`);
ok(readFileSync("src/lib/study-drawer-data.ts", "utf8").includes("href: `/themes/${id}`"), "study drawer links /themes/<id>");
ok(readFileSync("src/components/reader.tsx", "utf8").includes("href={`/themes/${t.id}`}"), "reader's 'Appears in themes' links /themes/<id>");
// the sitemap lists every theme of the site
for (const side of ["scriptures", "library"] as const) {
  const sm = sitemapParts(side).filter((p) => p.id === "themes").flatMap((p) => p.entries);
  const mine = ALL.filter((t) => (t.side ?? "scriptures") === side);
  eq(mine.filter((t) => !sm.some((e) => e.url.endsWith(`/themes/${t.id}`))).map((t) => t.id), [], `sitemap (${side}) lists every theme`);
}

/* ---- round 3 (my brother, hub d8512f88 again) ---- */
{
  // colour and a drawing per group, on both sites; neighbours in the list never share a colour
  for (const list of [scr, lib]) {
    const gs = themeGroups(list);
    for (const g of gs) {
      ok(!!GROUP_TONES[g.id], `group ${g.label}: a colour of its own`);
      ok(hasGroupMark(g.id), `group ${g.label}: a drawing of its own`);
    }
    const tones = gs.map((g, i) => groupTone(g.label, i));
    ok(tones.every((t, i) => i === 0 || t !== tones[i - 1]), `groups (${list[0].side}): neighbours differ in colour`);
    eq(new Set(tones).size, tones.length, `groups (${list[0].side}): every group's colour is its own`);
  }
  ok(/^(wine|blue|green|orange|violet|ochre|sky|olive|magenta|slate)$/.test(groupTone("Something new", 3)), "a new group still gets a tone");
  const css = readFileSync("src/app/globals.css", "utf8");
  const block = css.slice(css.indexOf("/* ===== Themes, round 3"), css.indexOf("/* ===== end Themes, round 3 ===== */"));
  ok(block.length > 500, "CSS: the Themes round 3 block");
  for (const t of ["wine", "blue", "green", "orange", "violet", "ochre", "sky", "olive", "magenta", "slate"]) ok(block.includes(`[data-thg="${t}"] { --g: var(--t-${t}); --g-soft: var(--t-${t}-soft); }`), `CSS: tone ${t}`);
  ok(/prefers-reduced-motion: reduce\)[\s\S]*\.th-flash\.lab-flash::before \{ transition: none; \}/.test(block), "CSS: reduced motion, no fades or nudges");
  ok(!/color-mix|:has\(/.test(block.replace(/\/\*[\s\S]*?\*\//g, "")), "CSS: no color-mix, no :has (outside comments)");
  // the cloud and the list in the server HTML: each group's colour and drawing
  for (const g of groups) ok(new RegExp(`<section data-thg="${GROUP_TONES[g.id]}" class="th-group"`).test(html), `index: ${g.label} in its colour`);
  ok((html.match(/class="th-group-icon"/g) ?? []).length === groups.length, "index: a round drawing by each group's name");
  ok(html.includes('class="th-list th-pre-list"') && /class="th-row group/.test(html), "index: the list's rows");
  ok(/<div class="relative space-y-14">/.test(html), "index: the content is positioned (the Start step's jump can't scroll the document)");

  // the way on: each theme once
  const n1 = { id: "a", name: "A" }, n2 = { id: "b", name: "B" }, n3 = { id: "c", name: "C" };
  const rel = [n1, n2, n3, { id: "d", name: "D" }, { id: "e", name: "E" }, { id: "f", name: "F" }, { id: "g", name: "G" }];
  const w = themeWayOn(rel, n1, n2, n2);
  eq(w.next, undefined, "way on: next is dropped when it is the next in the group");
  eq(w.prev, n1, "way on: previous kept");
  eq(w.related.map((x) => x.id), ["c", "d", "e", "f", "g"], "way on: related leaves out previous and next, keeps five");
  eq(themeWayOn([n1, { id: "x", name: "a" }], undefined, undefined, undefined).related.map((x) => x.id), ["a"], "way on: the same name twice, once");
  eq(themeWayOn([], n2, n3, n2).prev, undefined, "way on: previous dropped when it is the next in the group");
  for (const t of ALL) {
    const same = ALL.filter((x) => x.side === t.side);
    const i = same.indexOf(t);
    const named = (x?: ThemeSummary) => (x ? { id: x.id, name: x.name } : undefined);
    const way = themeWayOn((await relatedThemesServer(t, ALL, 8)).map((r) => ({ id: r.id, name: r.name })), named(same[i - 1]), named(same[i + 1]), named(nextInGroup(ALL, t.id)));
    const ids = [...way.related, way.prev, way.next, way.nextGroup].filter((x): x is { id: string; name: string } => !!x).map((x) => x.id);
    if (new Set(ids).size !== ids.length || ids.indexOf(t.id) >= 0) ok(false, `${t.id}: the foot names a theme twice (${ids.join(",")})`);
    n++;
    if (way.related.length < Math.min(5, same.length - 1 - ids.length + way.related.length)) ok(false, `${t.id}: related came up short`);
  }

  // Love (the page my brother named): colours, new-tab links, the foot
  const love = scr.filter((t) => t.id === "love")[0];
  const full = (await loadThemeServer("love"))!;
  const seed = themeSeed(full);
  const same = scr;
  const i = same.indexOf(love);
  const named = (x?: ThemeSummary) => (x ? { id: x.id, name: x.name } : undefined);
  const way = themeWayOn((await relatedThemesServer(love, ALL, 8)).map((r) => ({ id: r.id, name: r.name })), named(same[i - 1]), named(same[i + 1]), named(nextInGroup(ALL, "love")));
  const page = decode(render(ThemeToolPage, { theme: love, heading: themeQueryTitle(full, 4), initial: seed, ...way }, "/themes/love"));
  for (const tr of seed.traditions) {
    ok(new RegExp(`<article id="tr-${tr.id}" data-trad="${tr.id}"[^>]*class="trad-landing th-trad th-flash`).test(page), `love: ${tr.id} wears its hue and pattern`);
    ok(new RegExp(`<li class="shrink-0" data-trad="${tr.id}"><a href="#tr-${tr.id}"`).test(page), `love: ${tr.id}'s rail dot in its hue`);
  }
  // every link's attributes, its address first (React writes them in either order)
  const anchors = (h: string) => [...h.matchAll(/<a ([^>]*)>/g)].map((m) => [/href="([^"]*)"/.exec(m[1])?.[1] ?? "", m[1]] as const);
  const away = anchors(page).filter((m) => /^https:\/\/(libraryacross|versesacross)\.com/.test(m[0]));
  ok(away.length >= 3, `love: the Library's books link to Library Across (${away.length})`);
  for (const m of away) ok(/target="_blank"/.test(m[1]) && /rel="noopener"/.test(m[1]), `love: ${m[1]} opens in a new tab`);
  ok(page.includes("(opens in a new tab)"), "love: the new tab is said to screen readers");
  const here = anchors(page).filter((m) => m[0].indexOf("/read/") === 0);
  // (round 4: this site's passages go to the reader's named tab, as an article's verses do: no target in the HTML, the
  // click listener (link-targets.ts) names the tab; so no "_blank" and no ↗ on them)
  ok(here.length > 10 && here.every((m) => !/target=/.test(m[1])), `love: (${here.length}, ${here.filter((m) => /target=/.test(m[1])).length} with a target) this site's passages carry no target of their own`);
  ok((page.match(/\(opens in a new tab\)/g) ?? []).length === away.length, "love: only the other site's links say 'new tab'");
  ok(anchors(page).filter((m) => m[0].indexOf("/themes") === 0).every((m) => !/target=/.test(m[1])), "love: theme-to-theme links stay in the tab");
  const foot = page.slice(page.indexOf('id="related-themes-nav"'));
  const footIds = [...foot.matchAll(/href="\/themes\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  eq(footIds.length, new Set(footIds).size, `love: the foot names each theme once (${footIds.join(",")})`);
  ok(!/Next theme in[\s\S]*Next theme in/.test(foot), "love: one 'Next theme' button");
  ok(/<div class="relative space-y-14">/.test(page), "love: the content is positioned (jumps can't scroll the document)");
  // a Library theme: whichever site this is (the test runs as Verses Across), links to the other open in a new tab and
  // this site's stay (on Library Across the scriptures' echoes are the ones that leave)
  const ls = lib.filter((t) => t.id === "revenge")[0] ?? lib[0];
  const lfull = (await loadThemeServer(ls.id))!;
  const lpage = decode(render(ThemeToolPage, { theme: ls, heading: ls.name, initial: themeSeed(lfull), related: [] }, `/themes/${ls.id}`));
  const lAway = anchors(lpage).filter((m) => /^https:\/\/(libraryacross|versesacross)\.com/.test(m[0]));
  ok(lAway.length > 0, `library ${ls.id}: links to the other site`);
  for (const m of lAway) ok(/target="_blank"/.test(m[1]) && /rel="noopener"/.test(m[1]), `library ${ls.id}: ${m[1]} opens in a new tab`);
  ok(anchors(lpage).filter((m) => m[0].indexOf("/read/") === 0).every((m) => !/target=/.test(m[1])), `library ${ls.id}: this site's go by the reader-tab rule (no target of their own)`);
  // the rail: the shared one, with the new options off unless asked
  const shell = readFileSync("src/components/lab/tool-shell.tsx", "utf8");
  ok(/spy: mode = "one", flash = false/.test(shell), "tool-shell: the rail's new lighting and flash are opt-in");
  ok(!/IntersectionObserver\(/.test(shell), "tool-shell: the rail measures (no observer's narrow band)");
}

/* ---- round 4 (my brother, hub d8512f88 once more) ---- */
{
  const css = readFileSync("src/app/globals.css", "utf8");
  const r3 = css.slice(css.indexOf("/* ===== Themes, round 3"), css.indexOf("/* ===== end Themes, round 3 ===== */"));
  const r4 = css.slice(css.indexOf("/* ===== Themes, round 4"), css.indexOf("/* ===== end Themes, round 4 ===== */"));
  const r4code = r4.replace(/\/\*[\s\S]*?\*\//g, "");
  ok(r4.length > 2000, "CSS: the Themes round 4 block");
  // 1. "remove the little bar in the headers": the cloud's rule, and the same kind under the list's and a theme page's headings
  ok(!html.includes("th-group-rule") && !/\.th-group-rule/.test(r3 + r4code), "1: no rule in the cloud's group headers");
  ok(!/\.th-list section\[data-thg\] > div:first-child/.test(r3) && !/left bottom \/ 100% 2px/.test(r3), "1: no rule under the list's group headings");
  ok(/\.th-sec-head \{ padding-bottom: 0\.25rem; \}/.test(r3), "1: no rule under a theme page's section headings");
  ok((html.match(/class="th-group-count"/g) ?? []).length === groups.length, "1: each group header keeps its count");
  // 2. links into the reader: the two-tab design, as Articles. The behaviour (the Themes tab stays, the reader opens in
  // its own tab, the installed app keeps one window) is checked in a real browser: scripts/preview-themes.mts round 4.
  // Here, the server's HTML: this site's passages carry no target of their own (a click names the reader's tab), the
  // other site's open a new tab (checked with Love above).
  const listSrc = readFileSync("src/components/themes-list.tsx", "utf8");
  const finderSrc = listSrc.slice(listSrc.indexOf("export function ChapterFinder"), listSrc.indexOf("export function ThemesList"));
  ok(isStudyPath("/themes", []) && isStudyPath("/themes/forgiveness", []) && !isStudyPath("/themesx", []), "2: Themes pages are study-tab pages (from the reader they open in the study tab)");
  // 3. the finder: books alone, short forms, misspellings, choices, nothing; this site's only
  const f = (q: string) => readFinder(q);
  const bookOf = (q: string) => { const a = f(q); return a.kind === "book" || a.kind === "chapter" ? `${a.book.work}/${a.book.id}${a.kind === "chapter" ? ` ${a.chapter}${a.exists ? "" : " past"}` : ""}${a.typed ? " guessed" : ""}` : a.kind; };
  eq(bookOf("Proverbs"), "bible/pro", "3: Proverbs alone is the book");
  eq(bookOf("malachi"), "bible/mal", "3: malachi alone is the book");
  eq(bookOf("Malachi 3"), "bible/mal 3", "3: Malachi 3");
  eq(bookOf("mal 3"), "bible/mal 3", "3: mal 3");
  eq(bookOf("1 cor 13"), "bible/1co 13", "3: 1 cor 13");
  eq(bookOf("1 cor"), "bible/1co", "3: 1 cor alone");
  eq(bookOf("jn 3"), "bible/jhn 3", "3: jn 3 (a short form)");
  eq(bookOf("John 15"), "bible/jhn 15", "3: John 15, as before");
  eq(bookOf("MN 10"), "tipitaka/mn 10", "3: MN 10, as before");
  eq(bookOf("provrbs"), "bible/pro guessed", "3: provrbs -> Proverbs (Did you mean)");
  eq(bookOf("porverbs 3"), "bible/pro 3 guessed", "3: porverbs 3 -> Proverbs 3 (swapped letters)");
  eq(bookOf("isiah 53"), "bible/isa 53 guessed", "3: isiah 53 -> Isaiah 53");
  eq(bookOf("Revelations 21"), "bible/rev 21", "3: Revelations 21 is the Bible's Revelation");
  eq(bookOf("John 99"), "bible/jhn 99 past", "3: John 99: no such chapter");
  eq(f("xyzzy").kind, "none", "3: nothing like a book");
  const none = f("xyzzy");
  ok(none.kind === "none" && none.options.length >= 4 && none.options[0].name === "Proverbs", "3: nothing found offers books to try");
  eq(f("").kind, "none", "3: empty");
  eq(typoDistance("porverbs", "proverbs"), 1, "3: swapped neighbours count once");
  eq(typoDistance("provrbs", "proverbs"), 1, "3: a dropped letter");
  ok(suggestBooks("pro")[0].name === "Proverbs" && suggestBooks("mal")[0].name === "Malachi", "3: chips while typing, the Bible's first");
  ok(suggestBooks("prov").length === 1, "3: Tanakh's Proverbs isn't a second Proverbs chip");
  ok(nearBooks("ab").length === 0, "3: no guesses from two letters");
  // every Bible book by its name, and with any one letter dropped (a planted typo per letter): found
  const bible = ALL_BOOKS.filter((h) => h.item.work === "bible" && h.item.chapters);
  let named = 0, dropped = 0, tries = 0;
  for (const h of bible) {
    const a = f(h.item.name);
    if (a.kind === "book" && a.book.id === h.item.id) named++;
    const nm = h.item.name;
    if (nm.replace(/\W/g, "").length < 5) continue;
    for (let i = 1; i < nm.length; i++) {
      if (!/[a-z]/i.test(nm[i])) continue;
      tries++;
      const r = f(nm.slice(0, i) + nm.slice(i + 1));
      if ((r.kind === "book" && r.book.id === h.item.id) || (r.kind === "choose" && r.options.some((o) => o.work === "bible" && o.id === h.item.id))) dropped++;
    }
  }
  eq(named, bible.length, `3: every Bible book found by its name (${named}/${bible.length})`);
  ok(dropped / tries >= 0.98, `3: a Bible book with a letter dropped is found (${dropped}/${tries})`);
  // a book's themes and its chapters with themes, from the real refs.json
  const refs = JSON.parse(readFileSync("public/themes/refs.json", "utf8")) as ThemeRefs;
  const ids = scr.map((t) => t.id);
  const pro = themesUnder(refs, "bible/pro", new Set(ids), ids);
  ok(pro.length >= 5, `3: Proverbs has themes across the book (${pro.length})`);
  ok(Array.from({ length: 31 }, (_, i) => chapterThemes(refs, `bible/pro/${i + 1}`, new Set(ids), ids).length).some((n) => n > 0), "3: some of Proverbs' chapters have themes");
  // the box, friendlier: a visible label, examples in the placeholder, chips, a hint about spelling
  ok(/<label for="th-find-input"[^>]*>A book, or a book and a chapter<\/label>/.test(html), "3: a visible label");
  ok(html.includes('placeholder="Proverbs, John 15, Psalm 23…"'), "3: examples in the placeholder");
  ok(/Try:[\s\S]*>Proverbs<\/button>[\s\S]*>John 15<\/button>[\s\S]*>Malachi<\/button>/.test(html), "3: example chips");
  ok(html.includes("Spelling needn’t be exact") || html.includes("Spelling needn&rsquo;t be exact"), "3: says spelling needn't be exact");
  ok(/class="th-chip [^"]*min-h-11/.test(html) && /th-ch inline-flex h-11 min-w-11/.test(finderSrc), "3: chips and chapter tiles are 44px");
  ok(/<input id="th-find-input"[^>]*maxLength="80"/.test(html) || /<input[^>]*id="th-find-input"[^>]*maxLength="80"/i.test(html), "3: the box takes 80 characters at most");
  ok(/id="th-find-out" tabindex="-1"/.test(html) && !/id="th-find-out"[^>]*aria-live/.test(html), "3: the answer takes focus, without aria-live as well");
  ok(/Did you mean/.test(finderSrc) && /We couldn&rsquo;t find a book called/.test(finderSrc), "3: 'Did you mean' and a helpful none-found");
  // 4. smoother gradients: eased masks (many stops), no two-stop "to nothing" bands left in round 3
  ok(!/transparent 7rem|transparent 8rem|var\(--panel\) 9rem/.test(r3), "4: round 3's two-stop bands are gone");
  const bandMask = /\.th-group::after[\s\S]*?mask-image: linear-gradient\(180deg,([^;]*)\);/.exec(r4code);
  ok(!!bandMask && (bandMask[1].match(/rgba\(/g) ?? []).length >= 8, "4: the bands fade by an eased mask (8+ stops)");
  ok(/\.th-trad::after/.test(r4code) && /\.th-book::after/.test(r4code) && /#th-spotlight\[data-thg\]::after/.test(r4code) && /\.th-list section\[data-thg\]::after/.test(r4code), "4: groups, list, spotlight, traditions and books share the fade");
  ok(/\.th-word::before[\s\S]*radial-gradient\(closest-side/.test(r4code) && /\.th-row::after[\s\S]*linear-gradient\(90deg/.test(r4code), "4: hover fills are soft-edged (word glow, row fade)");
  eq((r4code.match(/(^|[^-])mask-image:/g) ?? []).length, (r4code.match(/-webkit-mask-image:/g) ?? []).length, "4: every mask has its -webkit- twin (Safari 15.6)");
  // 5. the wash: after the bar (which stays the shell's first child), the groups' colours; a theme page's in its group's
  ok(/<div aria-hidden="true" class="th-wash-at"><span class="th-wash"><\/span><\/div><header/.test(html), "5: /themes has the wash, right before the hero");
  ok(/\.th-wash \{[\s\S]*radial-gradient[\s\S]*radial-gradient[\s\S]*radial-gradient[\s\S]*radial-gradient/.test(r4code) && /html:not\(\.dark\) \.th-wash \{ opacity/.test(r4code), "5: the wash's blend, softer in light mode");
  ok(/\.th-wash-at ~ header > div:first-child > span \{ display: none; \}/.test(r4code) && /-webkit-mask-composite: source-in; mask-composite: intersect;/.test(r4code), "5: the painting fades into the wash (no paper edge)");
  ok(/\.th-wash-at ~ div::before \{[\s\S]*?22%[\s\S]*?40%[\s\S]*?60%[\s\S]*?80%[\s\S]*?98%/.test(r4code) && /\.th-wash-at\[data-thg\] ~ div::before/.test(r4code) && /\.th-wash-at ~ div \{ isolation: isolate; \}/.test(r4code), "5: a trail of colour the whole way down (index and theme pages)");
  // 6. the pop: groups rise in turn, words of a chosen group too, the spotlight's drawing; all still with reduced motion
  ok(/@keyframes th-rise/.test(r4code) && /\.th-group \{ animation: th-rise/.test(r4code), "6: the groups rise in");
  ok((html.match(/class="th-group" style="--gi:\d+"/g) ?? []).length === groups.length, "6: each group's place for the stagger");
  ok(/<GroupMark id=\{groupSlug\(lit\.group\)\} size=\{120\} className="th-spot-mark" \/>/.test(listSrc), "6: the spotlight's large faint drawing (once a theme is chosen)");
  const still = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(r4code)?.[1] ?? "";
  ok(/\.th-group, \.th-group-one \.th-word-in, \.th-spot-in \{ animation: none; \}/.test(still) && /\.th-word::before, \.th-word::after, \.th-row::after/.test(still), "6: reduced motion: no rising, fading or drawing in");
  ok(!/color-mix|:has\(/.test(r4code), "CSS round 4: no color-mix, no :has");
}
{
  // a theme page: its group's wash, no rule above Related themes
  const love = scr.filter((t) => t.id === "love")[0];
  const full = (await loadThemeServer("love"))!;
  const page = decode(render(ThemeToolPage, { theme: love, heading: love.name, initial: themeSeed(full), related: [{ id: "forgiveness", name: "Forgiveness" }] }, "/themes/love"));
  ok(new RegExp(`<div aria-hidden="true" class="th-wash-at" data-thg="${groupTone(love.group)}"><span class="th-wash th-wash-one"></span></div><header`).test(page), "5: a theme page's wash in its group's colour");
  ok(!/id="related-themes-nav"[^>]*><span aria-hidden="true" class="mb-5 block h-px"/.test(page), "1: no rule over Related themes");
}

/* ---- round 5 (my brother, hub d8512f88 again) ---- */
{
  const css = readFileSync("src/app/globals.css", "utf8");
  const r5 = css.slice(css.indexOf("/* ===== Themes, round 5"), css.indexOf("/* ===== end Themes, round 5 ===== */"));
  const r5code = r5.replace(/\/\*[\s\S]*?\*\//g, "");
  const listSrc = readFileSync("src/components/themes-list.tsx", "utf8");
  // 4. each word its own hover, by its id (the same on the server and in the browser), all four in use, mixed
  const fx = scr.map((t) => wordEffect(t.id));
  for (const e of WORD_EFFECTS) ok(fx.filter((x) => x === e).length >= scr.length / 8, `5.4: the ${e} effect is used (${fx.filter((x) => x === e).length} of ${scr.length})`);
  for (const g of groups) {
    const inG = scr.filter((t) => groupSlug(t.group) === g.id).map((t) => wordEffect(t.id));
    ok(new Set(inG).size >= Math.min(3, inG.length), `5.4: ${g.label}: its words mix their effects (${inG.join(",")})`);
  }
  ok(scr.every((t) => new RegExp(`<a data-fx="${wordEffect(t.id)}" class="th-word[^"]*" href="/themes/${t.id}"`).test(html)), "5.4: every cloud word carries its effect in the server HTML");
  ok(/\[data-fx="right"\]::after \{ transform-origin: right center; \}/.test(r5code) && /\[data-fx="centre"\]::after \{ transform-origin: center; \}/.test(r5code), "5.4: lines from the right and from the centre");
  ok(/\[data-fx="ring"\]::after \{ display: none; \}/.test(r5code) && /\[data-fx="ring"\]:hover, \.th-word\[data-fx="ring"\]:focus-visible \{ transform: translateY\(-2px\); \}/.test(r5code), "5.4: the fourth: a lift inside a ring");
  const still = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(r5code)?.[1] ?? "";
  ok(/transition: none/.test(still) && /transform: none/.test(still), "5.4: reduced motion: no lift, no growing ring");
  ok(!/color-mix|:has\(/.test(r5code), "CSS round 5: no color-mix, no :has");
  // 3. the spotlight beside the cloud, its top on the rail's line, stuck below the bar
  ok(/lg:grid-cols-\[14rem_minmax\(0,1fr\)_16rem\]/.test(listSrc) && /id="th-spotlight-col" className="[^"]*md:sticky md:top-\[var\(--tool-top,[^"]*md:max-h-\[var\(--tool-room,[^"]*md:self-start/.test(listSrc), "5.3: rail | cloud | spotlight in one grid; the spotlight sticks with the measured offsets");
  ok(/<nav aria-label="Groups of themes"[\s\S]*?id="th-spotlight-col"/.test(html), "5.3: the spotlight follows the rail and the cloud in the page");
}

/* ---- Safari 15.6 and the color-mix rule, in this round's files ---- */
for (const f of ["src/components/themes-list.tsx", "src/components/theme-view.tsx", "src/components/theme-marks.tsx", "src/components/lab/tool-shell.tsx", "src/components/lab/item-browser.tsx", "src/lib/themes-browse.ts", "src/app/themes/page.tsx", "src/app/themes/[id]/page.tsx"]) {
  const src = readFileSync(f, "utf8");
  ok(!/\.at\(|structuredClone|findLast|:has\(|\(\?<[=!]/.test(src), `${f}: no Array.at / structuredClone / findLast / :has / lookbehind`);
  ok(!/\b(?:bg|text|border|ring|decoration|from|to|via|fill|stroke|outline|divide|shadow)-[a-z-]+(?:-\d+)?\/\d+\b/.test(src), `${f}: no Tailwind /NN colour opacity (color-mix)`);
}

console.log(`ok test-themes-v3: ${n} checks`);
// (the router stand-in and the catalog leave handles open: done is done)
process.exit(0);
