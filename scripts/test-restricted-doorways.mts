/**
 * Doorway pages for texts their communities keep private (src/lib/restricted-doorways.ts, data/doorways):
 * - each page exists, renders, and offers no text, "Start reading" or chapter link to it;
 * - nothing restricted is in the catalog or data/texts;
 * - every outside link is on the reviewed list below (adding one is a deliberate change to this list);
 * - the directory, the tradition pages and the sitemap lead to them;
 * - no newer web APIs (Safari 15.6).
 *
 *   npx tsx scripts/test-restricted-doorways.mts
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { catalog } from "../src/lib/catalog";
import { resolveLanding } from "../src/lib/landing";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { TRADITION_PAGES } from "../src/lib/traditions";
import { DOORWAYS, doorwayPath, doorwaysOf } from "../src/lib/restricted-doorways";
import { DoorwayPage } from "../src/components/doorway-page";
import { DirectoryPage } from "../src/components/directory-page";

/** The only outside addresses a doorway may link to: the community's own public page, or scholarship and guidelines. */
const ALLOWED = [
  "https://www.americandruzefoundation.org/about-the-druze/",
  "https://aiatsis.gov.au/research/ethical-research/code-ethics",
  "https://creative.gov.au/investment-and-development/protocols-and-resources/protocols-for-using-first-nations-cultural-and-intellectual-property-in-the-arts",
];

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
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const router = { push() {}, replace() {}, back() {}, forward() {}, refresh() {}, prefetch() {} };
const render = (el: React.ReactElement) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router as never }, el));

// --- the three the plan lists
ok(JSON.stringify(DOORWAYS.map((d) => d.id)) === JSON.stringify(["druze-epistles-of-wisdom", "alawite-sacred-books", "aboriginal-secret-sacred"]), "the reviewed doorways, no others");
ok(readdirSync(path.join(root, "data/doorways")).length === DOORWAYS.length, "every file in data/doorways is used");

// --- nothing restricted is published
const RESTRICTED = /druze|alawi|alawite|nusayr|hikma|epistles-of-wisdom|majmu|secret-sacred/i;
const ids = [
  ...catalog.works.map((w) => w.id),
  ...catalog.versions.map((v) => v.id),
  ...catalog.religions.flatMap((r) => r.collections.flatMap((c) => [c.id, ...c.items.flatMap((i) => [i.id, i.work ?? ""])])),
  ...readdirSync(path.join(root, "data/texts")),
];
ok(ids.length > 1000 && !ids.some((id) => RESTRICTED.test(id)), `no restricted text id in the catalog or data/texts (${ids.filter((id) => RESTRICTED.test(id)).join(", ")})`);

// --- each page
const route = read("src/app/read/(landing)/[work]/page.tsx");
ok(/findDoorway\(work\)/.test(route) && /<DoorwayPage d=\{door\} \/>/.test(route) && /doorwayMetadata\(door\)/.test(route), "/read/<id> serves the doorway");
ok(existsSync(path.join(root, "src/components/doorway-page.tsx")), "the page component exists");
for (const d of DOORWAYS) {
  ok(/^[a-z0-9-]+$/.test(d.id) && !resolveLanding(d.id), `${d.id}: its address is no work's`);
  const html = render(createElement(DoorwayPage, { d }));
  ok(html.includes("<h1") && html.includes("The text is not published here."), `${d.id}: renders and says the text isn't here`);
  ok(!/Start reading|data-chapter/.test(html), `${d.id}: no Start reading button or chapter grid`);
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  const outside = hrefs.filter((h) => /^(https?:)?\/\//.test(h));
  ok(outside.every((h) => ALLOWED.includes(h)), `${d.id}: every outside link is allowed (${outside.filter((h) => !ALLOWED.includes(h)).join(", ")})`);
  ok(d.links.length + d.books.length > 0 && d.links.every((l) => ALLOWED.includes(l.url)), `${d.id}: has sources, all allowed`);
  ok(d.here.every((x) => /^\/read\/[a-z0-9-]+$/.test(x.href) && !!resolveLanding(x.href.slice(6))), `${d.id}: "read here" links are real pages`);
  const words = JSON.stringify(d);
  ok((words.match(/https?:\/\//g) ?? []).length === d.links.length, `${d.id}: no address hidden in the words`);
  ok(!/forger|\bforged\b|leak|expos[eé]/i.test(words), `${d.id}: calm wording`);
  ok(!/[\u2013\u2014!]/.test(words), `${d.id}: no dashes or exclamation marks`);
  ok(catalog.religions.some((r) => r.id === d.religion), `${d.id}: under a real tradition`);
  // the plan's rule: nothing quoted that is longer than a title (no quotation blocks either)
  const said = [d.title, d.summary, d.text, d.why, ...d.about, ...d.books, ...d.links.map((l) => l.note), ...d.here.map((x) => x.note)];
  const quotes = said.flatMap((s) => [...s.matchAll(/["\u201c]([^"\u201c\u201d]*)["\u201d]/g)].map((m) => m[1]));
  ok(!/<(blockquote|q)\b/.test(html) && quotes.every((q) => q.length <= d.title.length), `${d.id}: no quote longer than a title (${quotes.join(" | ")})`);
  ok(!/majmu/i.test(words) && !/nusayr/i.test(d.title + d.community), `${d.id}: no book name people search for, no outsiders' name in the headings`);
  ok(d.here.length > 0 || !html.includes("What you can read here"), `${d.id}: no empty "read here" heading`);
}
const all = DOORWAYS.map((d) => doorwayPath(d.id));

// --- where readers find them
const dir = render(createElement(DirectoryPage));
ok(all.every((p) => dir.includes(`href="${p}"`)), "the All scriptures page links every doorway");
for (const r of new Set(DOORWAYS.map((d) => d.religion))) {
  const page = TRADITION_PAGES[r as keyof typeof TRADITION_PAGES];
  ok(!!page && page.sections.some((s) => s.id === "canon") && doorwaysOf(r).length > 0, `${r}: has a tradition page with the section that lists them`);
}
const landingSrc = read("src/components/tradition-landing.tsx");
ok(/s\.id === "canon" && doorwaysOf\(page\.id\)/.test(landingSrc) && /href=\{doorwayPath\(d\.id\)\}/.test(landingSrc), "the tradition pages link them");
const urls = (side: "scriptures" | "library") => sitemapParts(side).flatMap((p) => p.entries.map((e) => new URL(e.url).pathname));
const va = urls("scriptures");
ok(all.every((p) => va.filter((u) => u === p).length === 1), "Verses Across' sitemap lists each once");
ok(!urls("library").some((u) => all.includes(u)), "Library Across' sitemap has none");
for (const d of DOORWAYS) ok(!!sitemapParts("scriptures").find((p) => p.id === d.religion)?.entries.some((e) => e.url.endsWith(doorwayPath(d.id))), `${d.id}: in its tradition's sitemap part`);

// --- Safari 15.6
const src = ["src/lib/restricted-doorways.ts", "src/components/doorway-page.tsx", "src/components/directory-page.tsx", "src/components/tradition-landing.tsx", "src/app/read/(landing)/[work]/page.tsx", "src/lib/authenticity.ts", "src/components/landing-page.tsx"].map(read).join("\n");
ok(!/\(\?<[=!]|structuredClone|\.at\(|\.toSorted\(|\.findLast\(|Object\.hasOwn|:has\(|has-\[/.test(src), "no newer web APIs (lookbehind, Array.at, structuredClone, :has)");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
