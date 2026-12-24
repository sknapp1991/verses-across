// Checks for the Study lab landing, v4 (my brother's second review on hub 2e7c22cb, Dec 24; docs/study-lab-design-v3.md
// section 4b). Renders src/components/study-lab-landing.tsx on the server (the first visit, before hydration) and reads
// its source and CSS. The hydrated behaviour (the jump's light, the hover's "Open", empty areas) is measured by
// scripts/preview-lab-landing.mts in headless Edge.
//   npx tsx scripts/test-lab-landing.mts
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { LAB_GROUPS, PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { ORIGINS } from "../src/lib/site";

let checks = 0, fails = 0;
const ok = (cond: unknown, name: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.log("FAIL", name);
  }
};
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const src = read("src/components/study-lab-landing.tsx");
const css = read("src/app/globals.css");
const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const { StudyLabLanding, NEXT_DOOR_THEMES, GROUP_COLOUR } = await import("../src/components/study-lab-landing");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const html = renderToString(
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/study-lab" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(StudyLabLanding, { articles: [] }))))),
);
const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&rsquo;/g, "'").replace(/\s+/g, " ");

// 1. "let landing page explain what study lab is better"; the Articles button is gone
const { countWord, unlightAll } = await import("../src/components/study-lab-landing");
ok(countWord(PUBLIC_LAB_PAGES.length) === "Seven" && text.includes(`${countWord(PUBLIC_LAB_PAGES.length)} tools for looking closer at the scriptures: where a chapter happens on a map, what a Hebrew or Greek word meant, where one text quotes another, and short guided courses.`), "the top says what the lab is, with the real number of tools");
ok(text.includes("For anyone reading here; no Hebrew or Greek needed. Most tools begin with a \u201cStart here\u201d, and your progress and badges are kept in this browser."), "and who it's for (most tools have a Start here: Speed reader has none)");
ok(!/essays that read across traditions/.test(text) && !/ARTICLES_CROSS|<CrossLink/.test(src), "no Articles pill");

// 3. Find your way: every group's full note, nothing cut off with an ellipsis
for (const g of LAB_GROUPS) ok(text.includes(g.note), `Find your way and the group show ${g.name}'s full note`);
ok(!/\btruncate\b|line-clamp|text-ellipsis/.test(code), "no ellipsis or line clamp anywhere on the landing");
for (const t of PUBLIC_LAB_PAGES) ok(text.includes(t.note), `${t.title}: its full note`);
ok(/function jumpTo\(/.test(src) && /scrollIntoView\(\{ behavior: still \? "auto" : "smooth"/.test(src) && /\.focus\(\{ preventScroll: true \}\)/.test(src) && /setAttribute\("data-flash", ""\)/.test(src), "a jump scrolls, moves focus and lights the group");
ok(/prefers-reduced-motion: reduce\)"\)\.matches/.test(src), "the jump is instant with reduced motion");
ok(/\.lab-flash\[data-flash\]::before \{ opacity: 1; transition: none; \}/.test(css) && /transition: opacity 1\.1s ease-out;/.test(css), "the light comes on at once and fades out");
// two quick jumps: turning every light off first leaves only the last group lit (a fake page: three groups, two lit)
{
  const attrs = [new Set(["data-flash"]), new Set(["data-flash"]), new Set<string>()];
  const els = attrs.map((a) => ({ removeAttribute: (n: string) => a.delete(n) }));
  unlightAll({ querySelectorAll: () => els.filter((_, i) => attrs[i].has("data-flash")) } as unknown as ParentNode);
  ok(attrs.every((a) => !a.has("data-flash")), "unlightAll turns every lit group off");
}
ok(/window\.clearTimeout\(flashTimer\);\s*unlightAll\(\);[\s\S]{0,80}el\.setAttribute\("data-flash", ""\);\s*flashTimer = window\.setTimeout\(unlightAll, 1400\)/.test(src), "a jump clears the old light and timer before lighting the new group");
ok(/lab-flash scroll-mt-28/.test(src), "a lit group lands below the tab bar (scroll-mt-28)");
ok((html.match(/href="#lab-group-/g) ?? []).length === LAB_GROUPS.length, "one Find your way link per group (one list for every width)");
for (const g of LAB_GROUPS) ok(html.includes(`id="lab-group-${g.id}"`) && !!GROUP_COLOUR[g.id], `${g.name}: a section to land on, and a colour`);

// 4. Continue: one card, one link, "Open" on hover, no separate buttons; no saying boxes; no deep links
ok((src.match(/className="lab-main /g) ?? []).length === 1, "one main card");
ok(!/Read deeper<\/|>Begin|"Begin"/.test(code), "no separate Begin/Open or Read deeper buttons");
ok(/\.lab-main:hover \.lab-open, \.lab-main:focus-visible \.lab-open \{ opacity: 1; \}/.test(css), "hovering (or focusing) the card says Open");
ok(/\.lab-clip \{ isolation: isolate;/.test(css), "pictures clip cleanly in their rounded box");
ok(!/god-helps|writing-wall|whole-world-blind|LAB_TRY|TryThis/.test(src), "no Pop culture saying boxes or other examples");
const hrefs = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))].filter((h) => !/^https:\/\/versesacross\.com\/|\.css|\.webp|fonts/.test(h));
const tools = new Set<string>(PUBLIC_LAB_PAGES.map((t) => t.href));
const allowed = (h: string) => tools.has(h) || h === "/" || h === "/read" || h === "/themes" || h === ORIGINS.library || h.startsWith("#lab-group-") || h === "/study-lab" || h === "/articles";
ok(hrefs.length > 8 && hrefs.every(allowed), `the landing links only to tools and top-level places: ${hrefs.filter((h) => !allowed(h)).join(", ") || "ok"}`);
ok(!hrefs.some((h) => /[?]/.test(h) || /^\/[a-z-]+\/./.test(h)), "no address deep inside a tool");

ok(/min-h-\[15rem\][^"]*sm:min-h-\[11\.25rem\]/.test(src), "the main card holds its tallest tool's height (no jump after hydration)");
ok(/function LensRow\(/.test(src) && /<LensRow \/>/.test(src) && /sm:hidden/.test(src), "phones get the lenses in one short row");
ok(/\.lab-top \{[^}]*grid-template-areas: "intro right" "find right"/.test(css) && src.indexOf("lab-top-right") < src.indexOf("lab-top-find"), "phones: the main card before Find your way; computers: Find your way under the name");
ok(!/lab-clip[^"]*shadow/.test(src), "no shadow inside .lab-clip's mask (it would be clipped)");
// the group colours: one source (GROUP_COLOUR); the CSS wash uses the same four
{
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ");
  const wash = /\.lab-wash \{[\s\S]*?\}/.exec(css)?.[0] ?? "";
  const washRgb = [...wash.matchAll(/rgba\((\d+, \d+, \d+),/g)].map((m) => m[1]).sort();
  ok(JSON.stringify(washRgb) === JSON.stringify(Object.values(GROUP_COLOUR).map((c) => rgb(c.c)).sort()), "the wash's colours are the four group colours");
  ok(Object.values(GROUP_COLOUR).every((c) => c.soft.startsWith(`rgba(${rgb(c.c)},`)), "each group's soft colour is its colour");
  ok(/const tones = LAB_GROUPS\.map\(\(g\) => \(GROUP_COLOUR\[g\.id\]/.test(src) && !/#[0-9a-f]{6}/i.test(code.replace(/export const GROUP_COLOUR[\s\S]*?\n\};/, "")), "no colour written twice in the component");
}

// 5-6. Try today on a card; the lab's own look, not the trail
ok(/today=\{today === h\}/.test(src) && /Try today/.test(src) && !/min-h-\[3\.5rem\]/.test(src), "Try today is a tag on one tool's card, not a floating row");
ok(!/Cairn|Lamp|lab-walk|--trail-/.test(code), "no cairns, path or lamp");

// 7. the two sites at the bottom
ok(ORIGINS.library === "https://libraryacross.com" && html.includes(`href="${ORIGINS.library}"`) && />Library Across</.test(html) && />Verses Across</.test(html), "Library Across beside Verses Across at the bottom");

// 8. Next door: Themes, with real themes in its cloud
const themes = JSON.parse(read("public/themes/index.json")) as { name: string; side?: string }[];
const names = new Set(themes.filter((t) => (t.side ?? "scriptures") === "scriptures").map((t) => t.name));
ok(NEXT_DOOR_THEMES.length >= 6 && NEXT_DOOR_THEMES.every((n) => names.has(n)), `the cloud's themes are real (${NEXT_DOOR_THEMES.filter((n) => !names.has(n)).join(", ") || "all"})`);
ok(/over 60 themes/.test(text) === names.size > 60, "'over 60 themes' is true");
ok(html.includes('href="/themes"'), "Next door links /themes");

// rules: Safari 15.6, 44px, hydration
ok(!/\.at\(|structuredClone|\(\?<[=!]|:has\(|color-mix|findLast/.test(code), "nothing Safari 15.6 lacks");
ok(!/\b(bg|text|ring|border|from|to|via)-[a-z]+(-\d+)?\/\d+/.test(code), "no Tailwind /NN colour opacity classes");
ok(!/localStorage|sessionStorage|Math\.random|new Date\(/.test(code), "no storage, randomness or clock while rendering (hydration)");
ok((code.match(/min-h-11/g) ?? []).length >= 3, "the links and buttons keep 44px targets");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
process.exit(0);
