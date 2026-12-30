/**
 * Checks for the SEO round (docs/seo-plan.md). Run: npx tsx scripts/test-seo.mts
 *
 *  - the sitemap parts (src/lib/sitemap-parts.ts): every address exactly once, the same set as the one-file sitemap
 *    had (plus the directory page), no ?v=, no part id clashing, every part under 50,000, both sites
 *  - the 404 rule for reader addresses (parseChapter: unknown work or book, chapter out of range, odd numbers, case)
 *  - the ?v= link rule (catalog.ts plainLinkVersions / bareLinkVersions / serverReadHref)
 *  - the directory (src/lib/directory.ts): every readable book of the site linked, layers in order, anchors unique
 *  - the works' and books' own pages (src/lib/landing.ts): which addresses are pages, forward or 404; all in the sitemap
 *  - theme pages (src/lib/theme-titles.ts): the search-style title, the description, related themes, a chapter's themes
 */
import { bareLinkVersions, booksOfWork, catalog, findBook, DEFAULT_VERSIONS, defaultVersionIds, isLiteratureWork, plainLinkVersions, serverReadHref, sideOfWork, sortVersions } from "../src/lib/catalog";
import { chapterPath, parseChapter, SITE } from "../src/lib/seo-shared";
import { PAGE_PARTS, partOf, partPath, sitemapIndexXml, sitemapPartXml, sitemapParts } from "../src/lib/sitemap-parts";
import { dirBooks, directory, directoryBookCount } from "../src/lib/directory";
import { chapterJsonLd } from "../src/lib/seo";
import type { Side } from "../src/lib/site";
import themes from "../public/themes/index.json";
import articleIndex from "../public/articles/index.json";
import type { ArticleSummary } from "../src/lib/articles";
import { bookLandingPath, landingCrumbs, landingDescription, landingIntro, landingPaths, landingTitle, resolveLanding, shelvesOf, versionBookCounts, versionsWithBook, workLandingPath } from "../src/lib/landing";
import { chapterThemes, relatedThemes, themeMetaDescription, themeQueryTitle, themeSearchTitle, themeShape, themeSpeakers, themesUnder, themeTopic, type ThemeShape } from "../src/lib/theme-titles";
import type { Theme, ThemeSummary } from "../src/lib/themes";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { POP_PAGES, popIndexable } from "../src/lib/pop-pages";
import { stubTarget } from "../src/lib/stub-chapters";
import { DOORWAYS, doorwayPath } from "../src/lib/restricted-doorways";
import { hasHub, hubIds, hubPath, traditionWorkIds } from "../src/lib/tradition-hubs";
import { hubArticles, hubDescription, hubImage, hubJsonLd, hubMetadata, hubStudyPaths, hubTitle, hubWorks } from "../src/lib/tradition-hub-data";
import { TRADITION_PAGE_IDS } from "../src/lib/tradition-ids";
import { TRADITION_PAGES } from "../src/lib/traditions";
import { traditionPageHref } from "../src/lib/directory";
import { languagePages } from "../src/lib/language-pages";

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
  if (side === "scriptures") urls.push(`${SITE}/about/ai-translations`); // (Dec 29) the AI translations' methods page
  if (side === "scriptures") urls.push(`${SITE}/start`); // (Dec 29) "New here? Start here"
  urls.push(`${SITE}/reuse`); // (Dec 30) "Take it and build your own", both sites
  urls.push(`${SITE}/languages`, ...languagePages(side).map((p) => `${SITE}/languages/${p.slug}`)); // (Dec 30) the languages' pages, both sites
  if (side === "scriptures")
    articles.filter((a) => a.status === "published").forEach((a, i) => urls.push(...(i ? [] : [`${SITE}/articles`]), `${SITE}/articles/${a.slug}`));
  urls.push(...themes.filter((t) => ((t as { side?: string }).side ?? "scriptures") === side).map((t) => `${SITE}/themes/${t.id}`));
  for (const w of catalog.works.filter((w) => sideOfWork(w.id) === side))
    for (const b of booksOfWork(w.id)) {
      const last = isLiteratureWork(w.id) ? 1 : b.chapters!;
      // (Dec 23, E1) less the Tipitaka's note-only chapters ("see chapter 304"): noindex, canonical to that chapter
      for (let c = 1; c <= last; c++) if (stubTarget(w.id, b.id, c) === undefined) urls.push(`${SITE}${chapterPath({ work: w.id, book: b.id, chapter: c })}`);
    }
  urls.push(`${SITE}${DIRECTORY[side]}`);
  if (side === "scriptures") urls.push(`${SITE}/traditions`); // (hub 70070689) the tradition doorways on one page
  // (Dec 3) the works' and books' own pages
  urls.push(...landingPaths(side).map((l) => `${SITE}${l.path}`));
  // (Dec 23, docs/recs-study-lab-dec23.md #1) the public Study lab and Pop culture Bible's saying pages, Verses Across only
  if (side === "scriptures") urls.push(`${SITE}/study-lab`, ...PUBLIC_LAB_PAGES.map((p) => `${SITE}${p.href}`), ...POP_PAGES.filter(popIndexable).map((p) => `${SITE}/pop-culture-bible/${p.item.id}`));
  // the doorway pages for texts their communities keep private (restricted-doorways.ts), Verses Across only
  if (side === "scriptures") urls.push(...DOORWAYS.map((d) => `${SITE}${doorwayPath(d.id)}`));
  // (Dec 28) each tradition's own page, /traditions/<id> (tradition-hubs.ts), Verses Across only
  if (side === "scriptures") urls.push(...hubIds(side).map((id) => `${SITE}/traditions/${id}`));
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
  check(`${side}: same addresses as the one-file sitemap (+ the directory, + the landing pages, + the public lab)`, { missing: [...want].filter((u) => !seen.has(u)).slice(0, 5), extra: all.filter((u) => !want.has(u)).slice(0, 5) }, { missing: [], extra: [] });
  check(`${side}: part ids unique`, new Set(parts.map((p) => p.id)).size, parts.length);
  check(`${side}: part ids are url-safe`, parts.filter((p) => !/^[a-z0-9-]+$/.test(p.id)).map((p) => p.id), []);
  check(`${side}: no empty part`, parts.filter((p) => !p.entries.length).map((p) => p.id), []);
  check(`${side}: every part under 50,000`, parts.filter((p) => p.entries.length > 50000).map((p) => p.id), []);
  check(`${side}: no ?v= or # in any address`, all.filter((u) => /[?#]/.test(u)).slice(0, 3), []);
  check(`${side}: dates look like dates`, parts.flatMap((p) => p.entries.filter((e) => e.lastModified && !/^\d{4}-\d{2}-\d{2}/.test(e.lastModified)).map((e) => e.url)), []);
  // A floor, so a catalog or data mistake can't quietly shrink what search engines are told about (Dec 9: VA ~33,400, LA ~3,050).
  const floor = side === "scriptures" ? 30000 : 2500;
  check(`${side}: sitemap has at least ${floor} addresses`, all.length >= floor ? "ok" : `only ${all.length}`, "ok");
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
  // Old and New Testament first, then the deuterocanon and the Ethiopian canon, teaching last (Dec 6, hub d11fc53d)
  check("christianity layer order", christianity.layers.map((l) => l.layer), ["scripture", "beyond", "teaching"]);
  // (Christianity names its "beyond" layer itself: data/catalog.json layers)
  check("christianity labels", christianity.layers.map((l) => l.label), ["Scripture", "Deuterocanon / Apocrypha", "Teaching & commentary"]);
  check("Catholic and Ethiopian canons, each one section", christianity.layers[1].groups.filter((g) => g.section).map((g) => [g.section, g.shelves.length]), [["Catholic canon", 2], ["Ethiopian canon", 2]]);
  const sikh = directory("scriptures").find((t) => t.id === "sikhism")!;
  check("a scripture-only tradition shows no layer label", sikh.layers.map((l) => l.label), [null]);
  check("Genesis → its page", christianity.layers[0].groups[0].shelves[0].books[0].href, "/read/bible/gen");
  // (a page names a book's own shelves, not the Catholic canon that regroups them: landing.ts REGROUPED)
  const gen = findBook("bible", "gen")!;
  check("Genesis's shelves: the Old Testament only", shelvesOf([gen]).map((s) => [s.religion.id, s.collections.map((c) => c.id)]), [["christianity", ["ot"]]]);
  check("Tobit's shelves: the Apocrypha only", shelvesOf([findBook("bible", "tob")!]).map((s) => s.collections.map((c) => c.id)), [["apocrypha"]]);
  const books = dirBooks(directory("scriptures"));
  check("the Quran → the work's page (one book)", books.find((b) => b.work === "quran")?.href, "/read/quran");
  check("the Gospel of Thomas → its one chapter", books.find((b) => b.work === "thomas")?.href, "/read/thomas/gth/1");
}

/* ---- the chapters' structured-data breadcrumb: no two crumbs with one address (chapter 1 too) ---- */
{
  const crumbs = (w: string, b: string, c: string) =>
    (chapterJsonLd(w, b, c)!["@graph"][0] as { itemListElement: { item: string }[] }).itemListElement.map((x) => x.item);
  const j1 = crumbs("bible", "jhn", "1");
  check("John 1 crumbs distinct", new Set(j1).size, j1.length);
  // (Dec 28) the tradition's own page after the site
  check("John 1 crumbs: site › Christianity › Holy Bible › John › John 1", j1, [`${SITE}/`, `${SITE}/traditions/christianity`, `${SITE}/read/bible`, `${SITE}/read/bible/jhn`, `${SITE}/read/bible/jhn/1`]);
  const t1 = crumbs("tao-te-ching", "ttc", "1");
  check("Tao Te Ching 1 crumbs distinct", new Set(t1).size, t1.length);
  check("Tao Te Ching 1 crumbs: site › Taoism › its page › chapter (one book: one page)", t1, [`${SITE}/`, `${SITE}/traditions/taoism`, `${SITE}/read/tao-te-ching`, `${SITE}/read/tao-te-ching/ttc/1`]);
  check("Thomas 1 crumbs: site › Christianity › chapter (the work is that chapter)", crumbs("thomas", "gth", "1"), [`${SITE}/`, `${SITE}/traditions/christianity`, `${SITE}/read/thomas/gth/1`]);
  check("Tanakh Genesis 1 crumbs go through Judaism", crumbs("tanakh", "gen", "1")[1], `${SITE}/traditions/judaism`);
}


/* ---- the works' and books' own pages (src/lib/landing.ts) ---- */
{
  const kind = (w: string, b?: string) => {
    const l = resolveLanding(w, b, "scriptures");
    return !l ? "404" : l.kind === "redirect" ? `→ ${l.to}` : l.kind;
  };
  check("/read/bible → work page", kind("bible"), "work");
  check("/read/bible/jhn → book page", kind("bible", "jhn"), "book");
  check("/read/bible/john → 404", kind("bible", "john"), "404");
  check("/read/BIBLE → 404 (ids exact)", kind("BIBLE"), "404");
  check("/read/bible/JHN → 404", kind("bible", "JHN"), "404");
  check("/read/nope → 404", kind("nope"), "404");
  check("/read/nope/jhn → 404", kind("nope", "jhn"), "404");
  check("/read/bible/ → 404 (empty book)", kind("bible", ""), "404");
  check("/read/quran → work page (one book)", kind("quran"), "work");
  check("/read/quran/quran → /read/quran", kind("quran", "quran"), "→ /read/quran");
  check("/read/enoch/1en → /read/enoch", kind("enoch", "1en"), "→ /read/enoch");
  check("/read/thomas → its one chapter", kind("thomas"), "→ /read/thomas/gth/1");
  check("/read/thomas/gth → its one chapter", kind("thomas", "gth"), "→ /read/thomas/gth/1");
  check("/read/meqabyan/1mq → book page", kind("meqabyan", "1mq"), "book");
  check("/read/meqabyan/1 → 404", kind("meqabyan", "1"), "404");
  const lit = catalog.works.find((w) => sideOfWork(w.id) === "library" && booksOfWork(w.id).length)!.id;
  check("a Library work on Verses Across → Library Across", kind(lit), `→ https://libraryacross.com/read/${lit}`);
  check("…and its page on Library Across", resolveLanding(lit, undefined, "library")?.kind, "work");
  check("the Bible on Library Across → Verses Across", (resolveLanding("bible", "jhn", "library") as { to?: string })?.to, "https://versesacross.com/read/bible/jhn");
  check("workLandingPath(thomas) → none", workLandingPath("thomas"), null);
  check("bookLandingPath(quran, quran) → the work's", bookLandingPath("quran", "quran"), "/read/quran");
  check("bookLandingPath(bible, jhn)", bookLandingPath("bible", "jhn"), "/read/bible/jhn");
  check("bookLandingPath(bible, nope) → none", bookLandingPath("bible", "nope"), null);
  for (const side of ["scriptures", "library"] as Side[]) {
    const paths = landingPaths(side);
    // every listed page is a page (not a forward, not a 404) on its own site, and listed once
    const bad = paths.filter((p) => {
      const [, , w, b] = p.path.split("/");
      const l = resolveLanding(w, b, side);
      return !l || l.kind === "redirect";
    });
    check(`${side}: every landing path is a page`, bad.slice(0, 3).map((p) => p.path), []);
    check(`${side}: landing paths unique`, paths.length - new Set(paths.map((p) => p.path)).size, 0);
    check(`${side}: landing paths have no ?v= or #`, paths.filter((p) => /[?#]/.test(p.path)).length, 0);
    // a page for every work but those that are one chapter, and one for each book of a work of several books
    const works = catalog.works.filter((w) => sideOfWork(w.id) === side && booksOfWork(w.id).length);
    const want =
      works.filter((w) => !(booksOfWork(w.id).length === 1 && booksOfWork(w.id)[0].chapters === 1)).length +
      works.reduce((n, w) => n + (booksOfWork(w.id).length > 1 ? booksOfWork(w.id).length : 0), 0);
    check(`${side}: landing page count`, paths.length, want);
    const inSitemap = new Set(sitemapParts(side).flatMap((p) => p.entries.map((e) => e.url)));
    check(`${side}: every landing page in the sitemap`, paths.filter((p) => !inSitemap.has(`${SITE}${p.path}`)).slice(0, 3).map((p) => p.path), []);
    console.log(`${side}: ${paths.length} landing pages (${paths.filter((p) => !p.book).length} works, ${paths.filter((p) => p.book).length} books)`);
  }
  {
    // the Bible's page goes in Christianity's part; John's page too; the Quran's in Islam's
    const parts = sitemapParts("scriptures");
    const partOfUrl = (u: string) => parts.find((p) => p.entries.some((e) => e.url === `${SITE}${u}`))?.id;
    check("/read/bible in christianity", partOfUrl("/read/bible"), "christianity");
    check("/read/bible/jhn in christianity", partOfUrl("/read/bible/jhn"), "christianity");
    check("/read/quran in islam", partOfUrl("/read/quran"), "islam");
    check("/read/thomas not listed (a forward)", partOfUrl("/read/thomas"), undefined);
  }
  // facts: the title and intro say only what the catalog holds
  type Page = Exclude<ReturnType<typeof resolveLanding>, null | { kind: "redirect" }>;
  const bible = resolveLanding("bible", undefined, "scriptures") as Page;
  const john = resolveLanding("bible", "jhn", "scriptures") as Page;
  const meq = resolveLanding("meqabyan", undefined, "scriptures") as Page;
  const vs = (w: string) => catalog.versions.filter((v) => v.work === w);
  check("John's title", landingTitle(john, vs("bible").slice(0, 2)), "John (Holy Bible): 21 chapters in English");
  check("the Bible's title counts its books", /^Holy Bible: \d+ books, [\d,]+ chapters in \d+ languages$/.test(landingTitle(bible, vs("bible"))), true);
  check("Meqabyan's title", landingTitle(meq, vs("meqabyan")), `Meqabyan: 3 books, ${booksOfWork("meqabyan").reduce((n, b) => n + b.chapters!, 0)} chapters in English & Ge'ez`);
  check("John's intro", landingIntro(john, vs("bible").slice(0, 1), "Verses Across"), "John is a book of the Holy Bible, on Christianity's New Testament shelf: 21 chapters, here in 1 version (English).");
  for (const l of [bible, john, meq]) check(`description ≤ 160 (${landingTitle(l, vs(l.work))})`, landingDescription(l, vs(l.work), "Verses Across").length <= 160, true);
  // which versions have a book: from the offline index; without it, all (and not "known")
  const offline = { texts: { "bible/kjv": { books: { jhn: 1, gen: 1 } }, "bible/tisch": { books: { jhn: 1 } } } };
  const g = versionsWithBook("bible", "gen", offline);
  check("Genesis: the versions that have it", [g.versions.map((v) => v.id), g.known], [["kjv"], true]);
  check("no index: every version, unknown", [versionsWithBook("bible", "gen", null).versions.length, versionsWithBook("bible", "gen", null).known], [vs("bible").filter((v) => !v.fillsGap).length, false]);
  check("an index without the work: every version, unknown", versionsWithBook("bible", "gen", { texts: {} }).known, false);
  const counts = versionBookCounts("bible", booksOfWork("bible").filter((b) => ["gen", "jhn"].includes(b.id)), offline);
  check("books per version", [counts?.kjv, counts?.tisch, counts?.web], [2, 1, 0]);
  check("landingCrumbs for the Bible's page", landingCrumbs({ work: "bible" }, "Verses Across", SITE).map((c) => c.item), [`${SITE}/`, `${SITE}/traditions/christianity`, `${SITE}/read/bible`]);
  check("landingCrumbs for a Library Across book: no tradition page", landingCrumbs({ work: "psychological-origin-of-religion" }, "Library Across", SITE).map((c) => c.item).some((u) => u.includes("/traditions/")), false);
}

/* ---- theme pages (src/lib/theme-titles.ts) ---- */
{
  const p = (ref: string) => ({ ref, text: "x", score: 1 });
  const fake = {
    id: "fake",
    name: "Forgiveness",
    traditions: [
      { id: "secular", name: "Philosophy & Secular Thought", passages: [p("leviathan/leviathan/1:1"), p("montaigne/m/1:1")] },
      { id: "christianity", name: "Christianity", passages: [p("imitation/i/1:1"), p("imitation/i/1:2"), p("bible/mat/6:14")] },
      { id: "islam", name: "Islam", passages: [p("quran/quran/2:1"), p("quran/quran/2:2"), p("quran/quran/2:3")] },
      { id: "buddhism", name: "Buddhism", passages: [p("tipitaka/sn1/1:1"), p("tipitaka/sn1/1:2"), p("tipitaka/sn1/1:3")] },
      { id: "jainism", name: "Jainism", passages: [p("jaina/x/1:1")] },
    ],
  };
  check("speakers: most passages first, ties to the best-known, named by their text", themeSpeakers(fake).map((s) => s.name), ["the Bible", "the Quran", "the Pali Canon", "philosophers", "Jain scripture"]);
  check("title, 3 named", themeQueryTitle(fake, 3), "What the Bible, the Quran, the Pali Canon and 2 more traditions and thinkers say about forgiveness");
  check("title, 4 named", themeQueryTitle(fake, 4), "What the Bible, the Quran, the Pali Canon, philosophers and 1 more tradition say about forgiveness");
  // (philosophers and psychologists among the unnamed: "traditions and thinkers"; only a tradition left: "tradition")
  check("title, all named", themeQueryTitle(fake, 9), "What the Bible, the Quran, the Pali Canon, philosophers and Jain scripture say about forgiveness");
  check("title, one tradition", themeQueryTitle({ name: "Prayer", traditions: [fake.traditions[2]] }), "What the Quran says about prayer");
  check("topic keeps inner capitals", themeTopic("The nature of God"), "the nature of God");
  check("topic: Know yourself", themeTopic("Know yourself"), "knowing yourself");
  // the <title>: topic first, as many names as fit in 65 characters (one at least)
  check("search title, room for 3", themeSearchTitle(fake, 100), "Forgiveness: what the Bible, the Quran, the Pali Canon and 2 more traditions and thinkers say");
  check("search title, 65 → 1 name (2 would be 76 characters)", themeSearchTitle(fake), "Forgiveness: what the Bible and 4 more traditions and thinkers say");
  check("search title, tight → 1 name", themeSearchTitle(fake, 10), "Forgiveness: what the Bible and 4 more traditions and thinkers say");
  check("search title, one tradition", themeSearchTitle({ name: "Prayer", traditions: [fake.traditions[2]] }), "Prayer: what the Quran says");

  const index = themes as ThemeSummary[];
  const load = (id: string) => JSON.parse(readFileSync(`public/themes/${id}.json`, "utf8")) as Theme;
  const scripture = index.filter((t) => (t.side ?? "scriptures") === "scriptures");
  const full = new Map(index.map((t) => [t.id, load(t.id)]));
  // every scripture theme's title names only traditions in its passages, and counts the rest
  const wrong: string[] = [];
  for (const s of scripture) {
    const t = full.get(s.id)!;
    const title = themeQueryTitle(t, 3);
    const speakers = themeSpeakers(t);
    const more = /and (\d+) more (?:traditions?|thinkers?)/.exec(title);
    if (!title.endsWith(`about ${themeTopic(t.name)}`) || !speakers.slice(0, 3).every((x) => title.includes(x.name)) || (more ? Number(more[1]) : 0) !== Math.max(0, speakers.length - 3)) wrong.push(s.id);
    const st = themeSearchTitle(t);
    // topic first; over 65 characters only with a single name left
    if (!st.startsWith(`${t.name}: what `) || (st.length > 65 && st.slice(t.name.length).includes(", "))) wrong.push(`${s.id} (title)`);
    const d = themeMetaDescription(s, t);
    if (d.length > 160 || !d.startsWith(s.text.trim().slice(0, 40))) wrong.push(`${s.id} (description)`);
  }
  check("every scripture theme's title and description", wrong, []);
  check("forgiveness's title", themeQueryTitle(full.get("forgiveness")!, 4), "What the Bible, the Quran, the Mahabharata, the Talmud and 12 more traditions and thinkers say about forgiveness");

  // related themes: a synthetic set, then the real ones
  const shapes: ThemeShape[] = [
    { id: "a", refs: ["w/b/1:1", "w/b/1:2", "w/b/2:1"], groups: ["x", "y"] },
    { id: "b", refs: ["w/b/1:1"], groups: ["z"] }, // shares a passage
    { id: "c", refs: ["w/b/2:5"], groups: ["x", "y"] }, // shares a chapter and the traditions
    { id: "d", refs: ["q/q/9:9"], groups: ["x"] }, // shares a tradition only
    { id: "e", refs: ["q/q/9:8"], groups: ["q"] }, // nothing
  ];
  check("related: passages, then chapters, then traditions; nothing shared → left out", relatedThemes(shapes, "a"), ["b", "c", "d"]);
  check("related: k", relatedThemes(shapes, "a", 1), ["b"]);
  check("related: unknown → none", relatedThemes(shapes, "nope"), []);
  for (const side of ["scriptures", "library"] as const) {
    const mine = index.filter((t) => (t.side ?? "scriptures") === side);
    const sh = mine.map((t) => themeShape(full.get(t.id)!));
    const ids = new Set(mine.map((t) => t.id));
    const bad = mine.filter((t) => {
      const r = relatedThemes(sh, t.id);
      return r.length !== 5 || r.includes(t.id) || r.some((x) => !ids.has(x)) || new Set(r).size !== r.length;
    });
    check(`${side}: 5 related themes each, never itself, same site`, bad.map((t) => t.id).slice(0, 3), []);
  }

  // a chapter's (a book's, a work's) themes from refs.json
  const refs = { "bible/jhn/3:16": ["love", "faith"], "bible/jhn/3:17": ["love"], "bible/jhn/4:1": ["water"], "lit/x/1:1": ["love"], "bible/jhn/30:1": ["death"] };
  const allowed = new Set(["love", "faith", "water", "death"]);
  check("John 3's themes, most verses first", chapterThemes(refs, "bible/jhn/3", allowed, ["faith", "love", "water"]).map((t) => t.id), ["love", "faith"]);
  check("John 3 doesn't take John 30's", chapterThemes(refs, "bible/jhn/3", allowed, []).some((t) => t.id === "death"), false);
  check("only this site's themes", chapterThemes(refs, "bible/jhn/3", new Set(["faith"]), []).map((t) => t.id), ["faith"]);
  check("a chapter with none", chapterThemes(refs, "bible/gen/1", allowed, []), []);
  check("John's themes", themesUnder(refs, "bible/jhn/", allowed, ["faith", "love", "water", "death"]).map((t) => [t.id, t.passages]), [["love", 2], ["faith", 1], ["water", 1], ["death", 1]]);
  check("the Bible's themes leave out other works", themesUnder(refs, "bible/", allowed, []).length, 4);
  const real = JSON.parse(readFileSync("public/themes/refs.json", "utf8")) as Record<string, string[]>;
  const sideIds = new Set(scripture.map((t) => t.id));
  const someChapter = Object.keys(real).find((r) => r.startsWith("bible/"))!.replace(/:[^:]*$/, "");
  check(`${someChapter} has themes (real refs)`, chapterThemes(real, someChapter, sideIds, scripture.map((t) => t.id)).length > 0, true);
}


/* ---- tradition hubs, /traditions/<id> (src/lib/tradition-hubs.ts, tradition-hub-data.ts; Dec 28) ---- */
{
  const ids = hubIds("scriptures");
  const hubTradIds = TRADITION_PAGE_IDS.filter((id) => traditionWorkIds(id).some((w) => sideOfWork(w) === "scriptures"));
  check("hubs: every tradition page with a text on Verses Across", ids, hubTradIds);
  check("hubs: none on Library Across", hubIds("library"), []);
  check("hubs: Psychology (Library Across's books) has none", hasHub("psychology", "scriptures"), false);
  check("hubs: unknown or upper-case id has none", [hasHub("nope", "scriptures"), hasHub("CHRISTIANITY", "scriptures"), hasHub("", "scriptures")], [false, false, false]);
  check("hubs: at least 20", ids.length >= 20, true);
  check("hubs: every one has its page data", ids.filter((id) => !TRADITION_PAGES[id]?.name || !TRADITION_PAGES[id]?.tagline), []);
  check("hub address", hubPath("sikhism"), "/traditions/sikhism");
  check("a tradition link goes to its hub", traditionPageHref("christianity"), "/traditions/christianity");
  check("a tradition with no hub keeps the directory link", traditionPageHref("psychology").startsWith("/scriptures#") || traditionPageHref("psychology").startsWith("/books#"), true);

  // titles: unique among hubs and unlike every work's and book's page title
  const titles = ids.map((id) => hubTitle(TRADITION_PAGES[id].name, id));
  check("secular thought isn't called sacred", hubTitle("Philosophy", "secular").includes("sacred"), false);
  check("hub titles unique", new Set(titles).size, titles.length);
  check("hub titles name the tradition", ids.filter((id, i) => !titles[i].startsWith(TRADITION_PAGES[id].name)), []);
  const landingTitles = new Set(landingPaths("scriptures").map((l) => { const r = resolveLanding(l.work, l.book, "scriptures"); return r && r.kind !== "redirect" ? landingTitle(r, catalog.versions.filter((v) => v.work === l.work)) : ""; }));
  check("hub titles unlike any work/book page title", titles.filter((t) => landingTitles.has(t)), []);

  const parts = sitemapParts("scriptures");
  for (const id of ids) {
    const page = TRADITION_PAGES[id];
    const works = hubWorks(id, "scriptures");
    const d = hubDescription(page.tagline, works, page.startHere.map((x) => x.work));
    check(`${id}: has texts`, works.length > 0, true);
    check(`${id}: description 50-160 chars`, d.length >= 50 && d.length <= 160 ? "ok" : `${d.length}: ${d}`, "ok");
    check(`${id}: description names a text`, / Read .+, free\.$/.test(d) ? "ok" : d, "ok");
    check(`${id}: title under 66 chars`, hubTitle(page.name, id).length <= 65 ? "ok" : hubTitle(page.name, id), "ok");
    const meta = hubMetadata(page, "scriptures");
    check(`${id}: metadata canonical, og:url and picture`, [meta.alternates?.canonical, (meta.openGraph as { url?: string })?.url, !!(meta.openGraph as { images?: unknown[] })?.images?.length], [`/traditions/${id}`, `/traditions/${id}`, true]);
    check(`${id}: works link to their own pages (or their one chapter)`, works.filter((w) => w.href !== (workLandingPath(w.work) ?? `/read/${w.work}/${booksOfWork(w.work)[0].id}/1`)).map((w) => w.work), []);
    check(`${id}: every work linked once`, new Set(works.map((w) => w.work)).size, works.length);
    // in the sitemap: first in its tradition's part
    const part = parts.find((p) => p.id === id);
    check(`${id}: hub first in its sitemap part`, part?.entries[0]?.url, `${SITE}/traditions/${id}`);
    // structured data
    const ld = hubJsonLd({ id, name: page.name, description: d, works, siteName: "Verses Across", origin: SITE, listPath: "/traditions", listName: "Traditions" });
    const crumbs = ld["@graph"][0] as { "@type": string; itemListElement: { position: number; item: string }[] };
    const cp = ld["@graph"][1] as { "@type": string; "@id": string; url: string; mainEntity: { itemListElement: { position: number; item: { "@type": string; url: string } }[] } };
    check(`${id}: JSON-LD shape`, [crumbs["@type"], crumbs.itemListElement.map((c) => c.position), crumbs.itemListElement[2].item, cp["@type"], cp["@id"], cp.url], ["BreadcrumbList", [1, 2, 3], `${SITE}/traditions/${id}`, "CollectionPage", `${SITE}/traditions/${id}`, `${SITE}/traditions/${id}`]);
    check(`${id}: JSON-LD lists its texts as Books with full addresses`, cp.mainEntity.itemListElement.filter((x, i) => x.position !== i + 1 || x.item["@type"] !== "Book" || !x.item.url.startsWith(`${SITE}/read/`)).length + (cp.mainEntity.itemListElement.length === works.length ? 0 : 1), 0);
    check(`${id}: JSON-LD round-trips`, JSON.parse(JSON.stringify(ld))["@context"], "https://schema.org");
  }
  check("no 'sacred' in any hub title (the Yezidi books are disputed; philosophy and myths aren't scripture)", ids.filter((id) => /sacred/i.test(hubTitle(TRADITION_PAGES[id].name, id))), []);
  check("mythology shelves say myths", ["greco-roman", "european", "ancient-near-east"].every((id) => hubTitle("X", id).includes("myths")), true);
  check("a long line is cut at a clause so a text fits", hubDescription(`${"word ".repeat(15)}one, two: ${"more ".repeat(20)}`.trim(), [{ work: "a", name: "Alpha", href: "/read/a", books: 1, chapters: 1 }]).endsWith("Read Alpha, free."), true);
  // links to the hubs (rendered per request) are never prefetched
  for (const f of ["src/components/reader.tsx", "src/app/page.tsx", "src/components/landing-page.tsx", "src/app/traditions/page.tsx", "src/components/directory-page.tsx", "src/components/article-reader.tsx", "src/components/home-page.tsx"]) {
    const src = readFileSync(f, "utf8");
    const links = [...src.matchAll(/<Link\s+href=\{(?:traditionPageHref|hubPath|tradition\.href)[^>]*>/g)].map((m) => m[0]);
    check(`${f}: hub links found, all prefetch={false}`, links.length > 0 && links.every((l) => l.includes("prefetch={false}")), true);
  }
  // the app's Home shows the hubs (under Explore)
  check("app Home links the hubs", /hubPath\((?:t|x)\.trad\)/.test(readFileSync("src/components/home-page.tsx", "utf8")), true);
  // "/": the plain Home is never hidden for good when the app fails to start
  check("layout: 5 s fallback un-hides the plain Home", /setTimeout\(function\(\)\{if\(!D\.hasAttribute\("data-root-up"\)\)\{D\.removeAttribute\("data-root-js"\);D\.removeAttribute\("data-resume"\)\}\},5000\)/.test(readFileSync("src/app/layout.tsx", "utf8")), true);
  check("root-home marks the app as up", /setAttribute\("data-root-up", ""\)/.test(readFileSync("src/components/root-home.tsx", "utf8")), true);
  // descriptions: the one line, then texts while it fits
  check("description adds texts that fit", hubDescription("A short line.", [{ work: "a", name: "Alpha", href: "/read/a", books: 1, chapters: 1 }]), "A short line. Read Alpha, free.");
  check("description: the page's start-here texts first", hubDescription("Line.", [{ work: "a", name: "Alpha", href: "/read/a", books: 1, chapters: 1 }, { work: "b", name: "The Beta", href: "/read/b", books: 1, chapters: 1 }], ["b"]), "Line. Read the Beta, Alpha, free.");
  check("description never over 160", hubDescription("x".repeat(200), []).length <= 160, true);
  // share picture: the doorway article's
  check("Sikhism's picture is its doorway's", hubImage("sikhism", "Sikhism")?.url, "/og/articles/tradition-sikhism.png");
  // articles: the doorway first (Judaism: Judaism, then Kabbalah), only published ones
  const jud = hubArticles("judaism", ["Judaism"]);
  check("Judaism's articles start with its two doorways", jud.slice(0, 2).map((a) => a.slug), ["tradition-judaism", "tradition-kabbalah"]);
  const pub = new Set((articleIndex as ArticleSummary[]).filter((a) => a.status === "published").map((a) => a.slug));
  check("hub articles are all published", ids.flatMap((id) => hubArticles(id, [TRADITION_PAGES[id].name]).filter((a) => !pub.has(a.slug)).map((a) => a.slug)), []);
  check("European hub finds the Norse articles' label", hubArticles("european", ["Pre-Christian Europe"]).some((a) => !a.slug.startsWith("tradition-")), (articleIndex as ArticleSummary[]).some((a) => a.status === "published" && a.traditions.includes("Norse religion")));
  // study paths: the ones that read from the tradition
  check("Judaism's study paths include the Kabbalah path", hubStudyPaths("judaism").some((p) => p.id === "kabbalah"), true);
  check("study path links open the path", hubStudyPaths("judaism").every((p) => p.href.startsWith("/study-paths?path=")), true);

  // the app's address for a tradition (/read?tradition=<id>) names the hub as its main copy, and isn't noindex
  const app = readFileSync("src/app/read/(app)/page.tsx", "utf8");
  check("/read?tradition= points to the hub (canonical)", /hasHub\(page\.id\)\s*\?\s*\{[\s\S]*?\.\.\.hubMetadata\(page, SITE_SIDE\)/.test(app), true);
  check("/read?tradition= noindex only without a hub", (app.match(/index: false/g) ?? []).length === 2 && /: \{\s*title: `\$\{page\.name\}: an overview`[\s\S]*robots: \{ index: false/.test(app), true);
  const route = readFileSync("src/app/traditions/[id]/page.tsx", "utf8");
  check("hub route: unknown id is a real 404", /if \(!page\) notFound\(\)/.test(route), true);
}

/* ---- nothing kept out of search is in the sitemap ---- */
{
  const all = sitemapParts("scriptures").flatMap((p) => p.entries.map((e) => e.url.replace(SITE, "")));
  // every page without a [parameter] in its address whose metadata says noindex (src/app/**/page.tsx)
  const NOINDEX: string[] = [];
  const walk = (dir: string, path: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      if (e.name.startsWith("[") || e.name.startsWith("_") || e.name.startsWith("@")) continue;
      const sub = e.name.startsWith("(") ? path : `${path}/${e.name}`;
      const page = `${dir}/${e.name}/page.tsx`;
      // (a noindex that holds only some of the time, "x ? {} : { robots… }" on one line, doesn't count: /articles before its first article)
      if (existsSync(page) && readFileSync(page, "utf8").split("\n").some((l) => /robots: \{ index: false/.test(l) && !/\?\s*\{\}\s*:/.test(l))) NOINDEX.push(sub || "/");
      walk(`${dir}/${e.name}`, sub);
    }
  };
  walk("src/app", "");
  check("found the noindex pages (/read, /memorize…)", ["/read", "/memorize", "/groups", "/hard-days"].every((p) => NOINDEX.includes(p)), true);
  check("no noindex page in the sitemap", all.filter((u) => NOINDEX.includes(u)), []);
  const review = (articleIndex as ArticleSummary[]).filter((a) => a.status !== "published").map((a) => `/articles/${a.slug}`);
  check("no article in review in the sitemap", all.filter((u) => review.includes(u)), []);
  check("no query addresses (?tradition=) in the sitemap", all.filter((u) => u.includes("?")), []);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
