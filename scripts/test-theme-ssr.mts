/**
 * Theme pages' server HTML (src/lib/themes-server.ts, src/components/theme-view.tsx), checked without next build:
 * reads 3 themes the way the page does at build time, renders the theme view to HTML with that data (no fetch: the
 * full file never arrives here, just as in the server render), and checks there's passage text, reader links with a
 * verse anchor (#vNN), a description and breadcrumbs. Also checks the themes index lists its themes in the HTML.
 *
 *   npx tsx scripts/test-theme-ssr.mts
 */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import index from "../public/themes/index.json";
import { ThemeView } from "../src/components/theme-view";
import { ThemesList } from "../src/components/themes-list";
import { SITE_SIDE } from "../src/lib/site";
import type { ThemeSummary } from "../src/lib/themes";
import { loadThemeServer, themeDescription, themeJsonLd, themeSeed } from "../src/lib/themes-server";

const THEMES = index as ThemeSummary[];
const ids = ["forgiveness", "sacrifice", THEMES.find((t) => t.side === "library")!.id];
const decode = (s: string) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

for (const id of ids) {
  const s = THEMES.find((t) => t.id === id);
  assert.ok(s, `${id}: in the index`);
  const full = await loadThemeServer(id);
  assert.ok(full, `${id}: read from public/themes`);
  const seed = themeSeed(full);
  const html = renderToString(createElement(ThemeView, { id, librarySide: s.side === "library", initial: seed }));
  const text = decode(html);

  assert.ok(!html.includes("Loading the passages"), `${id}: no loading placeholder`);
  // every tradition's top passage, and every book's, is in the HTML
  const tops = [...seed.traditions.map((t) => t.passages[0]), ...seed.books.map((b) => b.passages[0])].filter(Boolean);
  assert.ok(tops.length > 0, `${id}: has passages`);
  for (const p of tops) assert.ok(text.includes(p.text), `${id}: passage text of ${p.ref}`);
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => decode(m[1])).filter((h) => h.includes("/read/"));
  assert.ok(links.length >= tops.length, `${id}: ${links.length} reader links for ${tops.length} top passages`);
  assert.ok(links.every((h) => /\/read\/[^/]+\/[^/]+\/\d+(\?v=[^#]+)?#v[\w.:-]+$/.test(h)), `${id}: links are /read/... with #vNN`);
  // "N more" counts come with the page: on a computer, one per tradition or book with more than it shows (Study lab
  // v3: 3 a tradition on a computer, the first on a phone with its own button for the rest, data-more="phone")
  const lib = s.side === "library";
  const more = seed.traditions.filter((t) => (lib ? t.passages.length > 0 : t.passages.length > 3) || t.more > 0).length + seed.books.filter((b) => b.more > 0).length;
  assert.equal((html.match(/data-more="(desk|all)"/g) ?? []).length, more, `${id}: "N more" buttons on a computer`);
  if (s.side !== "library") {
    const phone = seed.traditions.filter((t) => t.passages.length > 1 || t.more > 0).length + seed.books.filter((b) => b.more > 0).length;
    assert.equal((html.match(/data-more="(phone|all)"/g) ?? []).length, phone, `${id}: "N more" buttons on a phone`);
  }

  const description = themeDescription(s, full);
  // (Dec 3) the theme's own one-line description first, then what the page holds (src/lib/theme-titles.ts)
  assert.ok(description.startsWith(s.text.trim().slice(0, 40)), `${id}: description`);
  assert.ok(description.length <= 160, `${id}: description is ${description.length} chars`);
  assert.ok(!html.includes("{~"), `${id}: no {~...~} markers in the text`);
  assert.ok(!JSON.stringify(seed).includes('"score"'), `${id}: no scores in the props`);
  const ld = themeJsonLd(s);
  assert.equal(ld["@graph"][0]["@type"], "BreadcrumbList");

  const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
  console.log(`ok ${id}: ${tops.length} top passages, ${links.length} links, HTML ${kb(html.length)}, seed props ${kb(JSON.stringify(seed).length)}`);
  console.log(`   ${description}`);
  console.log(`   e.g. ${links[0]}`);
}

// The themes index: its list is in the server HTML
const mine = THEMES.filter((t) => (t.side ?? "scriptures") === SITE_SIDE);
const list = decode(renderToString(createElement(ThemesList, { themes: mine })));
for (const t of mine) assert.ok(list.includes(`href="/themes/${t.id}"`) && list.includes(t.name), `index: ${t.id}`);
console.log(`ok /themes: ${mine.length} themes in the HTML`);
// (src/lib/study.ts keeps a BroadcastChannel open at module scope: done is done)
process.exit(0);
