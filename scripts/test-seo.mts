/**
 * Checks for the SEO round (docs/seo-plan.md). Run: npx tsx scripts/test-seo.mts
 *
 *  - the sitemap parts (src/lib/sitemap-parts.ts): every address exactly once, the same set as the one-file sitemap
 *    had (plus the directory page), no ?v=, no part id clashing, every part under 50,000, both sites
 *  - the 404 rule for reader addresses (parseChapter: unknown work or book, chapter out of range, odd numbers, case)
 *  - the ?v= link rule (catalog.ts plainLinkVersions / bareLinkVersions / serverReadHref)
 *  - the directory (src/lib/directory.ts): every readable book of the site linked, layers in order, anchors unique
 */
import { bareLinkVersions, booksOfWork, catalog, DEFAULT_VERSIONS, defaultVersionIds, isLiteratureWork, plainLinkVersions, serverReadHref, sideOfWork, sortVersions } from "../src/lib/catalog";
import { chapterPath, parseChapter, SITE } from "../src/lib/seo-shared";
import { PAGE_PARTS, partOf, partPath, sitemapIndexXml, sitemapPartXml, sitemapParts } from "../src/lib/sitemap-parts";
import { dirBooks, directory, directoryBookCount } from "../src/lib/directory";
import { chapterJsonLd } from "../src/lib/seo";
import type { Side } from "../src/lib/site";
import themes from "../public/themes/index.json";
import articleIndex from "../public/articles/index.json";
import type { ArticleSummary } from "../src/lib/articles";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

/* ---- sitemap parts ---- */
const DIRECTORY: Record<Side, string> = { scriptures: "/scriptures", library: "/books" };
/** The one-file sitemap as src/app/sitemap.ts built it before Dec 2 (its address list), plus the directory page. */
function oldSitemap(side: Side): string[] {
  const articles = articleIndex as ArticleSummary[];
  const urls = [`${SITE}/`, `${SITE}/about`, `${SITE}/coming-soon`, `${SITE}/whats-new`, `${SITE}/themes`];
  if (side === "scriptures") urls.push(`${SITE}/differences`, `${SITE}/bible-history`);
  if (side === "scriptures")
    articles.filter((a) => a.status === "published").forEach((a, i) => urls.push(...(i ? [] : [`${SITE}/articles`]), `${SITE}/articles/${a.slug}`));
  urls.push(...themes.filter((t) => ((t as { side?: string }).side ?? "scriptures") === side).map((t) => `${SITE}/themes/${t.id}`));
  for (const w of catalog.works.filter((w) => sideOfWork(w.id) === side))
    for (const b of booksOfWork(w.id)) {
      const last = isLiteratureWork(w.id) ? 1 : b.chapters!;
      for (let c = 1; c <= last; c++) urls.push(`${SITE}${chapterPath({ work: w.id, book: b.id, chapter: c })}`);
    }
  urls.push(`${SITE}${DIRECTORY[side]}`);
  return urls;
}

const traditionIds = new Set(catalog.religions.map((r) => r.id));
check("no tradition id clashes with a page part id", PAGE_PARTS.filter((p) => traditionIds.has(p)), []);

for (const side of ["scriptures", "library"] as Side[]) {
  const parts = sitemapParts(side);
  const all = parts.flatMap((p) => p.entries.map((e) => e.url));
  const seen = new Map<string, number>();
  for (const u of all) seen.set(u, (seen.get(u) ?? 0) + 1);
  check(`${side}: every address once`, [...seen].filter(([, n]) => n > 1).map(([u]) => u).slice(0, 5), []);
  const want = new Set(oldSitemap(side));
  check(`${side}: same addresses as the one-file sitemap (+ the directory)`, { missing: [...want].filter((u) => !seen.has(u)).slice(0, 5), extra: all.filter((u) => !want.has(u)).slice(0, 5) }, { missing: [], extra: [] });
  check(`${side}: part ids unique`, new Set(parts.map((p) => p.id)).size, parts.length);
  check(`${side}: part ids are url-safe`, parts.filter((p) => !/^[a-z0-9-]+$/.test(p.id)).map((p) => p.id), []);
  check(`${side}: no empty part`, parts.filter((p) => !p.entries.length).map((p) => p.id), []);
  check(`${side}: every part under 50,000`, parts.filter((p) => p.entries.length > 50000).map((p) => p.id), []);
  check(`${side}: no ?v= or # in any address`, all.filter((u) => /[?#]/.test(u)).slice(0, 3), []);
  check(`${side}: dates look like dates`, parts.flatMap((p) => p.entries.filter((e) => e.lastModified && !/^\d{4}-\d{2}-\d{2}/.test(e.lastModified)).map((e) => e.url)), []);
  check(`${side}: "pages" first, with the home page first`, [parts[0]?.id, parts[0]?.entries[0]?.url], ["pages", `${SITE}/`]);
  console.log(`${side}: ${all.length} addresses in ${parts.length} parts (${parts.map((p) => `${p.id} ${p.entries.length}`).join(", ")})`);
}
{
  // the routes: /sitemap.xml (index) and /sitemap/<id>.xml (src/app/sitemap/[part]/route.ts)
  const parts = sitemapParts("scriptures");
  check("part param christianity.xml", partOf(parts, "christianity.xml")?.id, "christianity");
  check("part param without .xml → none", partOf(parts, "christianity"), null);
  check("unknown part → none", partOf(parts, "nope.xml"), null);
  check("part param pages.xml", partOf(parts, "pages.xml")?.id, "pages");
  const index = sitemapIndexXml(parts);
  const locs = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check("index lists every part's address", locs, parts.map((p) => `${SITE}${partPath(p.id)}`));
  check("index is a sitemapindex", /^<\?xml[^>]*\?>\n<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(index), true);
  check("articles part has dates in the index", /articles\.xml<\/loc><lastmod>\d{4}-\d{2}-\d{2}/.test(index), parts.some((p) => p.id === "articles"));
  const xml = sitemapPartXml(partOf(parts, "pages.xml")!);
  check("part is a urlset", /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(xml), true);
  check("part lists its addresses", [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), parts[0].entries.map((e) => e.url));
  check("every route param round-trips", parts.filter((p) => partOf(parts, `${p.id}.xml`) !== p).map((p) => p.id), []);
}
{
  // a book shelved twice (1 Enoch) is listed once, in its first tradition's part
  const parts = sitemapParts("scriptures");
  const enoch = parts.filter((p) => p.entries.some((e) => e.url.endsWith("/read/enoch/1en/1"))).map((p) => p.id);
  check("1 Enoch 1 in one part", enoch.length, 1);
  check("John 3 in christianity", parts.find((p) => p.entries.some((e) => e.url === `${SITE}/read/bible/jhn/3`))?.id, "christianity");
  check("the Quran in islam", parts.find((p) => p.entries.some((e) => e.url === `${SITE}/read/quran/quran/2`))?.id, "islam");
}

/* ---- the 404 rule for reader addresses ---- */
const ok = (w: string, b: string, c: string) => !!parseChapter(w, b, c);
check("John 3", ok("bible", "jhn", "3"), true);
check("John 21 (last)", ok("bible", "jhn", "21"), true);
check("John 22 (one past)", ok("bible", "jhn", "22"), false);
check("John 99", ok("bible", "jhn", "99"), false);
check("John 0", ok("bible", "jhn", "0"), false);
check("John -1", ok("bible", "jhn", "-1"), false);
check("John 3.5", ok("bible", "jhn", "3.5"), false);
check("John abc", ok("bible", "jhn", "abc"), false);
check("John (empty)", ok("bible", "jhn", ""), false);
check("John 03 (leading zero)", ok("bible", "jhn", "03"), false);
check("John +3", ok("bible", "jhn", "+3"), false);
check("John 3e0", ok("bible", "jhn", "3e0"), false);
check("John 3.0", ok("bible", "jhn", "3.0"), false);
check("John ' 3'", ok("bible", "jhn", " 3"), false);
check("book by name (john)", ok("bible", "john", "3"), false);
check("upper case", ok("BIBLE", "JHN", "3"), false);
check("unknown work", ok("nope", "jhn", "1"), false);
check("meqabyan/1/1 (no book '1')", ok("meqabyan", "1", "1"), false);
check("1 Meqabyan 1", ok("meqabyan", "1mq", "1"), true);
check("Surah 114", ok("quran", "quran", "114"), true);
check("Surah 115", ok("quran", "quran", "115"), false);
check("Thomas 1 (one page)", ok("thomas", "gth", "1"), true);
check("Thomas 2", ok("thomas", "gth", "2"), false);
// every sitemap address passes the rule (nothing listed would 404)
{
  const bad: string[] = [];
  for (const side of ["scriptures", "library"] as Side[])
    for (const p of sitemapParts(side))
      for (const e of p.entries) {
        const m = /\/read\/([^/]+)\/([^/]+)\/([^/]+)$/.exec(e.url);
        if (m && !ok(m[1], m[2], m[3])) bad.push(e.url);
      }
  check("every sitemap chapter passes the 404 rule", bad.slice(0, 3), []);
}

/* ---- the ?v= link rule ---- */
check("bible defaults → no ?v=", plainLinkVersions("bible", ["kjv", "web", "rvr1909"]), undefined);
check("bible defaults, other order → kept", plainLinkVersions("bible", ["web", "kjv", "rvr1909"]), ["web", "kjv", "rvr1909"]);
check("bible, one of the defaults → kept", plainLinkVersions("bible", ["kjv"]), ["kjv"]);
check("bible, other versions → kept", plainLinkVersions("bible", ["kjv", "asv"]), ["kjv", "asv"]);
check("none → none", plainLinkVersions("bible", undefined), undefined);
check("empty list → empty (no ?v=)", serverReadHref({ work: "bible", book: "jhn", chapter: 3 }, []), "/read/bible/jhn/3");
check("a work with no defaults entry: its first version", plainLinkVersions("enoch", defaultVersionIds("enoch")), undefined);
check("serverReadHref, defaults", serverReadHref({ work: "bible", book: "jhn", chapter: 3 }, DEFAULT_VERSIONS.bible, "16"), "/read/bible/jhn/3#v16");
check("serverReadHref, tipitaka defaults", serverReadHref({ work: "tipitaka", book: "an10", chapter: 79 }, ["sc-en", "sc-pli"], "1"), "/read/tipitaka/an10/79#v1");
check("serverReadHref, chosen versions keep ?v=", serverReadHref({ work: "bible", book: "jhn", chapter: 3 }, ["kjv", "asv"]), "/read/bible/jhn/3?v=kjv,asv");
check("saved versions are the bare address's (Advanced)", bareLinkVersions(["kjv", "asv"], ["kjv", "asv"]), undefined);
check("defaults while other versions are saved → kept", bareLinkVersions(["kjv", "web", "rvr1909"], ["kjv", "asv"]), ["kjv", "web", "rvr1909"]);
check("nothing to compare with → kept", bareLinkVersions(["kjv"], []), ["kjv"]);
// the defaults as DEFAULT_VERSIONS writes them (a few works in another order than the display's) also get no ?v=
check("every work's defaults → no ?v= (both orders)", Object.entries(DEFAULT_VERSIONS).filter(([w, ids]) => plainLinkVersions(w, ids) || plainLinkVersions(w, sortVersions(ids))).map(([w]) => w), []);
/* ---- the directory ---- */
for (const side of ["scriptures", "library"] as Side[]) {
  const dir = directory(side);
  const linked = new Set(dir.flatMap((t) => t.layers.flatMap((l) => l.groups.flatMap((g) => g.shelves.flatMap((s) => s.books.map((b) => `${b.work}/${b.book}`))))));
  const readable = catalog.works.filter((w) => sideOfWork(w.id) === side).flatMap((w) => booksOfWork(w.id).map((b) => `${w.id}/${b.id}`));
  check(`${side} directory: every readable book linked`, readable.filter((k) => !linked.has(k)).slice(0, 5), []);
  const anchors = dir.flatMap((t) => [t.anchor, ...t.layers.flatMap((l) => l.groups.flatMap((g) => g.shelves.map((s) => s.anchor)))]);
  const bookAnchors = dirBooks(dir).filter((b) => b.anchor);
  check(`${side} directory: one anchor per book`, bookAnchors.length, new Set(readable).size);
  anchors.push(...bookAnchors.map((b) => b.anchor!));
  check(`${side} directory: book count counts each book once`, directoryBookCount(dir), linked.size);
  check(`${side} directory: anchors unique`, anchors.length - new Set(anchors).size, 0);
  const hrefs = dir.flatMap((t) => t.layers.flatMap((l) => l.groups.flatMap((g) => g.shelves.flatMap((s) => s.books.map((b) => b.href)))));
  check(`${side} directory: links have no ?v=`, hrefs.filter((h) => h.includes("?")).slice(0, 3), []);
}
{
  const christianity = directory("scriptures").find((t) => t.id === "christianity")!;
  // the deuterocanon and the Ethiopian canon sit between the Testaments (layerAfter), teaching last
  check("christianity layer order", christianity.layers.map((l) => l.layer), ["scripture", "beyond", "scripture", "teaching"]);
  // (Christianity names its "beyond" layer itself: data/catalog.json layers)
  check("christianity labels", christianity.layers.map((l) => l.label), ["Scripture", "Deuterocanon, wider canons & apocrypha", "Scripture", "Teaching & commentary"]);
  check("Ethiopian canon as one section", christianity.layers[1].groups.filter((g) => g.section).map((g) => [g.section, g.shelves.length]), [["Ethiopian Orthodox canon", 2]]);
  const sikh = directory("scriptures").find((t) => t.id === "sikhism")!;
  check("a scripture-only tradition shows no layer label", sikh.layers.map((l) => l.label), [null]);
  check("Genesis 1 link", christianity.layers[0].groups[0].shelves[0].books[0].href, "/read/bible/gen/1");
}

/* ---- the chapters' structured-data breadcrumb: no two crumbs with one address (chapter 1 too) ---- */
{
  const crumbs = (w: string, b: string, c: string) =>
    (chapterJsonLd(w, b, c)!["@graph"][0] as { itemListElement: { item: string }[] }).itemListElement.map((x) => x.item);
  const j1 = crumbs("bible", "jhn", "1");
  check("John 1 crumbs distinct", new Set(j1).size, j1.length);
  check("John 1 book crumb → the directory", j1[1], `${SITE}/scriptures#b-bible-jhn`);
  const t1 = crumbs("tao-te-ching", "ttc", "1");
  check("Tao Te Ching 1 crumbs distinct", new Set(t1).size, t1.length);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
