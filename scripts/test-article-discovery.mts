/**
 * Getting articles found (recs-articles-dec23 #1 and #3):
 * - "Go deeper" beyond the Bible (scripts/build-go-deeper.mts): an article's links to /read/<work>/<book>/<chapter>
 *   map to that chapter for every work the catalog has; at most three articles a chapter, most citations first; not on
 *   Library Across's works; public/go-deeper.json stays small and only names published articles;
 * - the meta description: article.json "description" (≤155 characters), else the summary cut at a word;
 * - the RSS feed (src/lib/article-feed.ts): published only, newest first, absolute links, well-formed XML;
 * - articles in the site search (src/lib/article-search.ts + public/articles/search.json).
 *
 *   npx tsx scripts/test-article-discovery.mts      (after npx tsx scripts/build-articles.mts)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { bookNames, GO_DEEPER_MAX, goDeeperMap, linkedChapters, workBooks } from "./build-go-deeper.mjs";
import { sideOfWork } from "../src/lib/catalog";
import { DESCRIPTION_MAX, shortDescription, type ArticleSummary } from "../src/lib/articles";
import { articleFeedResponse, articleFeedXml, FEED_MAX, FEED_PATH, rssDate, xmlText } from "../src/lib/article-feed";
import { articleTerms, matchArticles, type ArticleSearchEntry } from "../src/lib/article-search";
import { articlesDescription, articlesSummary, filterArticles, isFiltered, listedArticles, NO_FILTERS } from "../src/lib/articles-browse";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { TRADITION_PAGE_IDS } from "../src/lib/tradition-ids";
import { doorwayForQuery, doorwayHref, doorwayOfTradition, isTraditionDoorway, START_HERE_PATH, TRADITION_DOORWAYS } from "../src/lib/tradition-doorways";

let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const ROOT = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
const json = (f: string) => JSON.parse(read(f));

// ── Go deeper: the mapping ───────────────────────────────────────────────────────────────────────────────────────
const books = new Map([
  ["quran/quran", 114],
  ["gita/gita", 18],
  ["tipitaka/mn", 152],
  ["hadith/nawawi", 42],
  ["ggs/raag-aasaa", 400],
]);
eq(linkedChapters('<a href="/read/quran/quran/2#v255">2:255</a>', books), ["quran/quran/2"], "a verse link -> its chapter");
eq(linkedChapters('<a href="/read/quran/quran/2">Al-Baqara</a>', books), ["quran/quran/2"], "a chapter link counts");
eq(linkedChapters('<a href="/read/hadith/nawawi/1?v=hadith-en-ai">Nawawi 1</a>', books), ["hadith/nawawi/1"], "a ?v= link");
eq(linkedChapters('<a href="/read/tipitaka/mn/22">MN 22</a> <a href="/read/ggs/raag-aasaa/127">x</a>', books), ["tipitaka/mn/22", "ggs/raag-aasaa/127"], "every link, in order");
eq(linkedChapters('<a href="/read/bible/gen/3#v5">Genesis 3:5</a>', books), [], "Bible links are left to the text matcher (as before)");
eq(linkedChapters('<a href="/read/gita/gita/19">x</a> <a href="/read/gita/gita/0">x</a>', books), [], "a chapter the book doesn't have is dropped");
eq(linkedChapters('<a href="/read/gita/nope/2">x</a> <a href="/read/unknown/gita/2">x</a>', books), [], "a book or work the catalog doesn't have is dropped");
eq(linkedChapters('<a href="https://example.com/read/gita/gita/2">x</a> <a href="/read/gita">x</a>', books), [], "outside links and work pages are not chapters");

const names = bookNames();
const art = (slug: string, html: string) => ({ slug, title: slug.toUpperCase(), html });
const m = goDeeperMap(
  [
    art("a", '<p>Genesis 3:5 and Genesis 3:6</p><a href="/read/quran/quran/2#v1">x</a>'),
    art("b", '<a href="/read/quran/quran/2#v1">x</a><a href="/read/quran/quran/2#v2">x</a><a href="/read/quran/quran/2">x</a>'),
    art("c", '<a href="/read/quran/quran/2">x</a><a href="/read/quran/quran/2">x</a>'),
    art("d", '<a href="/read/quran/quran/2">x</a>'),
    art("e", "<p>nothing cited</p>"),
  ],
  names,
  books,
  ["bible/gen/3", "bible/exo/14"],
);
eq(m.ch["quran/quran/2"]?.a, ["b", "c", "a"], `most citations first, then by slug, at most ${GO_DEEPER_MAX}`);
eq(m.ch["bible/gen/3"], { a: ["a"], p: 1 }, "Bible chapters keyed bible/<book>/<ch>, with their places");
eq(m.ch["bible/exo/14"], { p: 1 }, "places alone");
eq(Object.keys(m.titles).sort(), ["a", "b", "c"], "titles only for articles that are shown (d is fourth, e cites nothing)");

// the real catalog: Library Across's works are left out
const vaBooks = workBooks((w) => sideOfWork(w) === "library");
ok(vaBooks.has("quran/quran") && vaBooks.has("tipitaka/mn") && vaBooks.has("jaina/uttaradhyayana") && vaBooks.has("tanakh/gen"), "the catalog's scripture books are there");
ok(!vaBooks.has("freud-intro/freud-intro") && !vaBooks.has("varieties/varieties"), "Library Across's books (psychology) are left out");

// the built file
const go = json("public/go-deeper.json") as { titles: Record<string, string>; ch: Record<string, { a?: string[]; p?: 1 }> };
const index = json("public/articles/index.json") as ArticleSummary[];
const published = new Set(index.filter((a) => a.status === "published").map((a) => a.slug));
const keys = Object.keys(go.ch);
ok(keys.every((k) => /^[a-z0-9-]+\/[a-z0-9-]+\/\d+$/.test(k)), "every key is <work>/<book>/<chapter>");
ok(keys.every((k) => k.startsWith("bible/") || go.ch[k].p === undefined), "places only on Bible chapters");
ok(keys.every((k) => (go.ch[k].a ?? []).length <= GO_DEEPER_MAX), `at most ${GO_DEEPER_MAX} articles a chapter`);
ok(keys.every((k) => (go.ch[k].a ?? []).every((s) => published.has(s) && go.titles[s])), "only published articles, each with its title");
ok(keys.every((k) => k.startsWith("bible/") || vaBooks.has(k.split("/").slice(0, 2).join("/"))), "every work/book key is a Verses Across book");
ok(keys.some((k) => !k.startsWith("bible/") && go.ch[k].a?.length), "chapters beyond the Bible have articles");
ok(go.ch["quran/quran/2"]?.a?.includes("fasting") ?? false, "Fasting is under the Qur'an's Surah 2 (it quotes 2:183)");
const size = Buffer.byteLength(JSON.stringify(go));
ok(size < 80_000, `go-deeper.json stays small (${size} bytes)`);

// the reader's component
const comp = read("src/components/go-deeper.tsx");
ok(!/work !== "bible"\) return/.test(comp), "the component no longer stops at non-Bible works");
ok(comp.includes("map.ch?.[`${work}/${book}/${chapter}`]"), "the component looks chapters up by work/book/chapter");
ok(/hit\?\.p && work === "bible"/.test(comp), "Time and place stays a Bible-only link");
ok(/\.slice\(0, 3\)/.test(comp), "the component shows at most three articles");

// ── descriptions ─────────────────────────────────────────────────────────────────────────────────────────────────
eq(shortDescription("Short enough."), "Short enough.", "a short summary is kept whole");
const long = "word ".repeat(60).trim();
const cut = shortDescription(long);
ok(Array.from(cut).length <= DESCRIPTION_MAX && cut.endsWith("…") && !cut.includes("wor…") && cut.endsWith("word…"), `cut at a word boundary with … (${cut.length})`);
ok(!/[,;:]…$/.test(shortDescription("alpha beta, ".repeat(20))), "no comma left before the …");
for (const d of readdirSync(path.join(ROOT, "data", "articles"), { withFileTypes: true })) {
  if (!d.isDirectory() || !existsSync(path.join(ROOT, "data", "articles", d.name, "article.json"))) continue;
  const a = json(`data/articles/${d.name}/article.json`) as { status: string; description?: string };
  if (a.status === "draft") continue;
  ok(typeof a.description === "string" && Array.from(a.description).length <= DESCRIPTION_MAX && a.description.trim().length > 40, `${d.name}: its own description, ≤${DESCRIPTION_MAX} characters`);
}
ok(index.every((a) => !!a.description && Array.from(a.description).length <= DESCRIPTION_MAX), "every built article has its description");
const page = read("src/app/articles/[slug]/page.tsx");
ok(/description: meta\.description \|\|/.test(page) && /const description = a\.description \|\| shortDescription\(a\.summary\)/.test(page), "the article page uses the description (meta tags and JSON-LD)");
ok(!/description: a\.summary/.test(page), "the full summary is no longer the meta description");

// ── the feed ─────────────────────────────────────────────────────────────────────────────────────────────────────
const fx = (slug: string, date: string, status: ArticleSummary["status"], title = slug): ArticleSummary => ({
  slug, title, date, status, volume: 1, traditions: ["Judaism"], themes: [], summary: `About ${title} & <more>.`, depths: {},
});
const xml = articleFeedXml([fx("old", "2026-11-01", "published"), fx("draft-ish", "", "review"), fx("new", "2026-12-20", "published", "Fish & Loaves"), fx("prev", "2026-12-21", "review")], "https://versesacross.com");
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((x) => x[1]);
eq(items.length, 2, "only published articles");
ok(items[0].includes("<link>https://versesacross.com/articles/new</link>") && items[1].includes("/articles/old</link>"), "newest first, absolute links");
ok(items[0].includes("<title>Fish &amp; Loaves</title>") && items[0].includes("&lt;more&gt;"), "text escaped");
ok(items[0].includes(`<pubDate>${rssDate("2026-12-20")}</pubDate>`) && rssDate("2026-12-20") === "Sun, 20 Dec 2026 00:00:00 GMT", "RFC 822 dates");
ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>') && xml.includes(`<atom:link href="https://versesacross.com${FEED_PATH}" rel="self" type="application/rss+xml"/>`), "XML declaration and atom:link self");
ok(xml.includes(`<lastBuildDate>${rssDate("2026-12-20")}</lastBuildDate>`), "lastBuildDate is the newest article's day (stable builds)");
eq(xmlText("a\u0001b'\""), "ab&apos;&quot;", "control characters dropped, quotes escaped");
/** Well-formed: tags balance, every & starts an entity. */
function wellFormed(x: string) {
  const body = x.replace(/^<\?xml[^>]*\?>/, "");
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(body)) return false;
  const stack: string[] = [];
  for (const t of body.matchAll(/<(\/?)([a-zA-Z][\w:.-]*)[^>]*?(\/?)>/g)) {
    if (t[3]) continue;
    if (t[1]) {
      if (stack.pop() !== t[2]) return false;
    } else stack.push(t[2]);
  }
  return stack.length === 0;
}
ok(wellFormed(xml), "the test feed is well-formed");
const real = articleFeedXml(index, "https://versesacross.com");
ok(wellFormed(real), "the real feed is well-formed");
eq((real.match(/<item>/g) ?? []).length, Math.min(FEED_MAX, published.size), "the real feed has every published article");
ok(![...real.matchAll(/<link>([^<]*)<\/link>/g)].some((l) => !l[1].startsWith("https://versesacross.com/")), "every link absolute");
const route = read("src/app/articles/feed.xml/route.ts");
ok(/export const dynamic = "force-static"/.test(route) && /articleFeedResponse\(SITE_SIDE,/.test(route), "the route: static, answered by articleFeedResponse for this site");
{
  const va = articleFeedResponse("scriptures", index);
  const lib = articleFeedResponse("library", index);
  ok(va.status === 200 && /application\/rss\+xml/.test(va.headers.get("content-type") ?? ""), "Verses Across: 200, RSS content type");
  ok(lib.status === 404 && !(await lib.text()).includes("<rss"), "Library Across: 404, no feed");
}
ok(/"application\/rss\+xml": \[\{ url: FEED_PATH/.test(read("src/app/articles/page.tsx")) && /"application\/rss\+xml": \[\{ url: FEED_PATH/.test(page), "the Articles pages link the feed (rel=alternate)");

// ── articles in the site search ──────────────────────────────────────────────────────────────────────────────────
const entries: ArticleSearchEntry[] = [
  { slug: "fasting", title: "Fasting: Yom Kippur, Lent, Ramadan", description: "Why traditions go without food.", summary: "People have gone without food.", tags: ["fasting", "Islam"] },
  { slug: "waters", title: "The Waters", description: "The deep, the flood and the river.", summary: "Noah and Utnapishtim, baptism and the Ganges.", tags: ["water"] },
  { slug: "serpent", title: "The Serpent", description: "Poison and cure.", summary: "Eden's serpent and Moses' bronze serpent; the flood of chaos.", tags: ["Islam"] },
];
eq(matchArticles(entries, "fast").map((a) => a.slug), ["fasting"], "a word's start finds the title");
eq(matchArticles(entries, "RAMADÁN").map((a) => a.slug), ["fasting"], "case and accents ignored");
eq(matchArticles(entries, "flood").map((a) => a.slug), ["waters", "serpent"], "summary/description words count; the better match first");
eq(matchArticles(entries, "islam").map((a) => a.slug), ["fasting", "serpent"], "traditions and themes count");
eq(matchArticles(entries, "flood noah").map((a) => a.slug), ["waters"], "every word must be found");
eq(matchArticles(entries, "the"), [], "a common word alone finds nothing");
eq(articleTerms("the of a"), [], "common words alone are not a search");
eq(matchArticles(entries, "x"), [], "one letter is not a search");
const list = json("public/articles/search.json") as ArticleSearchEntry[];
eq(list.length, published.size, "search.json lists every published article");
ok(list.every((e) => published.has(e.slug)), "search.json lists only published articles");
ok(Buffer.byteLength(JSON.stringify(list)) < 60_000, `search.json stays small (${Buffer.byteLength(JSON.stringify(list))} bytes)`);
eq(matchArticles(list, "fasting")[0]?.slug, "fasting", "the real list: 'fasting' finds Fasting");
eq(matchArticles(list, "matrix")[0]?.slug, "pop-matrix", "the real list: 'matrix' finds The Matrix");
const panel = read("src/components/search-panel.tsx");
ok(/SITE_SIDE === "scriptures" && !onLibrary/.test(panel) && panel.includes("href={`/articles/${a.slug}`}"), "the search panel lists articles on Verses Across, linking to /articles/<slug>");

// ── "Start here: the world's traditions" (hub 70070689): the doorways set apart ──────────────────────────────────
{
  const doorways = [...published].filter((s) => s.startsWith("tradition-")).sort();
  eq(TRADITION_DOORWAYS.map((t) => t.slug).sort(), doorways, "the section lists every published doorway, once");
  eq(doorways.length, 23, "23 doorways");
  eq(TRADITION_DOORWAYS.filter((t) => t.slug !== "tradition-kabbalah").map((t) => t.id), [...TRADITION_PAGE_IDS], "one for each tradition page, in the menu's order (plus Kabbalah, inside Judaism)");
  eq(doorwayOfTradition("judaism")?.slug, "tradition-judaism", "Judaism's page still opens Judaism's doorway, not Kabbalah's");
  eq(TRADITION_DOORWAYS.filter((t) => doorwayForQuery(t.name)?.slug !== t.slug).map((t) => t.name), [], "each name finds its own doorway");
  eq(TRADITION_DOORWAYS.flatMap((t) => t.also.filter((n) => doorwayForQuery(n)?.slug !== t.slug)), [], "so do its other names, none shared");
  eq(["Buddhism", "Sikh", "the Jewish religion", "What is Islam?", "Bah\u00e1\u2019\u00ed", "DAOISM"].map((q) => doorwayForQuery(q)?.slug.slice(10)), ["buddhism", "sikhism", "judaism", "islam", "bahai", "taoism"], "as people type them");
  eq(["", "the", "fasting", "Buddhism and fasting", "John 3:16", "romans"].filter((q) => doorwayForQuery(q)), [], "other searches name no tradition");
  for (const q of ["Buddhism", "Sikh", "Jewish", "Christianity", "Greek religion"])
    eq(filterArticles(index, { ...NO_FILTERS, q }).filter((a) => a.status === "published")[0]?.slug, doorwayForQuery(q)!.slug, `the Articles page's search: '${q}' lists its doorway first`);
  eq(["Bah\u00e1\u02bc\u00ed", "Bah\u00e1\u02bb\u00ed Faith", "Sikhi", "Daoists", "tao", "the Tao", "dao", "Roman religion", "Egyptian religion", "ancient Egypt"].map((q) => doorwayForQuery(q)?.slug.slice(10)), ["bahai", "bahai", "sikhism", "taoism", "taoism", "taoism", "taoism", "greek-roman", "egypt-near-east", "egypt-near-east"], "more spellings");
  eq(["baha", "Bah\u00e1", "egypt", "Egyptian", "greek", "roman", "diaspora", "welsh", "finnish", "tao te ching"].filter((q) => doorwayForQuery(q)), [], "too wide a word names no tradition");
  const slugs = (f: Partial<typeof NO_FILTERS>) => {
    const filters = { ...NO_FILTERS, ...f };
    return listedArticles(filterArticles(index, filters), filters).filter((a) => a.status === "published").map((a) => a.slug).filter(isTraditionDoorway);
  };
  eq(slugs({}), [], "nothing filtered: the doorways are in their strip, not listed again");
  eq(slugs({ vol: 9 }).length, 23, "Volume 9 chosen: all 23 listed with the results");
  eq(slugs({ deep: true }).length, index.filter((a) => a.status === "published" && isTraditionDoorway(a.slug) && a.depths.long).length, "the Extensive filter keeps those that have one");
  ok(slugs({ deep: true }).length > 0, "and there are some");
  ok(!isFiltered(NO_FILTERS) && isFiltered({ ...NO_FILTERS, vol: 9 }) && isFiltered({ ...NO_FILTERS, deep: true }), "what counts as filtered");
  const at = (s: string) => panel.indexOf(s);
  ok(at("{door && (") > 0 && at("{door && (") < at('aria-label="Themes"') && at("{door && (") < at('aria-label="Articles"'), "the search panel: the doorway's row is above themes and articles");
  const landing = read("src/components/articles-landing.tsx");
  ok(landing.includes('aria-labelledby="traditions"') && landing.indexOf('aria-labelledby="traditions"') < landing.indexOf("<Feature a="), "the Articles page: the section is at the top");
  // the search glitch (hub e81cf735): typing then clearing a search, or Escape, made the box above the search vanish and
  // come back, so the search box jumped. Nothing above the search box may depend on the search or the filters now.
  {
    const above = landing.slice(landing.indexOf("<header"), landing.indexOf('aria-labelledby="browse"'));
    ok(above.length > 0 && !/filtered|\bq\b|activeFilters/.test(above), "the Articles page: nothing above the search box hides or shows with a search or filter");
    ok(/doorways > 0 && \(\s*<section aria-labelledby="traditions"/.test(landing) && landing.includes("<TraditionDoorwayTiles"), "the Articles page: the doorway tiles always show (not on `filtered`)");
    // round 2: "About each one" opens in place (no new page), its lines and links in the HTML even when closed
    ok(landing.includes("<TraditionDoorwayAbout articles={published} />") && /hidden=\{!about\}/.test(landing) && !/href=\{START_HERE_PATH\}[^>]*>\s*About each one/.test(landing), "the Articles page: About each one opens a panel in place, not /traditions");
    const doors = read("src/components/tradition-doorways.tsx");
    const aboutSrc = doors.slice(doors.indexOf("export function TraditionDoorwayAbout"));
    ok(/href=\{`\/articles\/\$\{t\.slug\}`\}/.test(aboutSrc) && /a\.description \?\? a\.summary/.test(aboutSrc) && !/use(State|Effect)/.test(doors), "the panel: each doorway's line and its link (no hooks: /traditions renders the same file on the server)");
    ok(/const feature = !library \?/.test(landing), "the feature stays while searching (only Library view hides it)");
    ok(/e\.key === "Escape" && q[\s\S]{0,80}setQ\(""\)/.test(landing), "Escape clears the search, the same in every browser");
    ok(/<div className="min-h-screen">/.test(landing), "the list under the search keeps at least a screen's height (a short result can't pull the page up)");
  }
  // what is here now (hub e81cf735): the lede and the meta description come from the published list, not fixed words
  {
    const pub = index.filter((a) => a.status === "published");
    const sum = articlesSummary(pub);
    eq(sum.doorways, pub.filter((a) => isTraditionDoorway(a.slug)).length, "summary: the doorways counted from the list");
    eq(sum.count, pub.length, "summary: every published article counted");
    ok(sum.themes.length === 2 && sum.themes.every((t) => pub.some((a) => (a.spine || a.title).toLowerCase() === t)), `summary: its example themes are published articles (${sum.themes.join(", ")})`);
    ok(sum.series.some((x) => x.label === "On Truth") && sum.series.some((x) => x.films), "summary: the series come from the list (On Truth; the films series)");
    const desc = articlesDescription(pub);
    ok(desc.length <= DESCRIPTION_MAX && desc.includes(`${sum.doorways} of the world's traditions`), `meta description from the list, at most ${DESCRIPTION_MAX} characters (${desc.length})`);
    ok(!articlesDescription(pub.filter((a) => !isTraditionDoorway(a.slug))).includes("Doorways"), "meta description: no doorways, no doorway claim");
    const pageSrc = read("src/app/articles/page.tsx");
    ok(pageSrc.includes("articlesDescription(PUBLISHED)") && !/\b20 of the world/.test(pageSrc), "/articles: the meta description is built, not hard-coded");
    ok(landing.includes("articlesSummary(published)") && !/from the serpent to fasting|across all of\s+them/.test(landing), "the lede: built from the list, no overclaim");
  }
  ok(/<TraditionDoorwayGrid articles=\{PUBLISHED\} detail/.test(read("src/app/traditions/page.tsx")) && /path: START_HERE_PATH/.test(read("src/app/traditions/page.tsx")), "/traditions: the grid, with its own metadata");
  for (const f of ["src/components/tradition-landing.tsx", "src/components/directory-page.tsx"])
    ok(read(f).includes("doorwayHref(door, SITE_SIDE)") && read(f).includes("Start here →"), `${f}: the "New to …? Start here" link`);
  eq(doorwayHref(TRADITION_DOORWAYS[0], "library"), "https://versesacross.com/articles/tradition-christianity", "from Library Across the link goes to Verses Across");
  const urls = (side: "scriptures" | "library") => sitemapParts(side).flatMap((p) => p.entries.map((e) => e.url));
  ok(urls("scriptures").some((u) => u.endsWith(START_HERE_PATH)) && !urls("library").some((u) => u.endsWith(START_HERE_PATH)), "sitemap: /traditions on Verses Across only");
  eq(TRADITION_DOORWAYS.filter((t) => !urls("scriptures").some((u) => u.endsWith(`/articles/${t.slug}`))).map((t) => t.slug), [], "sitemap: the doorways keep their addresses");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
