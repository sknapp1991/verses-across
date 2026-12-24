// Checks for src/lib/article-ui.ts (the article page's paging, hide-on-scroll bar and PDF choice) and
// src/lib/article-reading.ts (read state, series progress, Up next, resume, Aa, Start here).
// Run: npx tsx scripts/test-articles.mts
import { readFileSync } from "node:fs";
import { BAR_DOWN_TOLERANCE, BAR_TOP_ZONE, nextBarState, pageOf, pdfAsksAboutAnswers, type BarState } from "../src/lib/article-ui";
import {
  allSeries, cleanType, DEFAULT_TYPE, findQuote, hookOf, isRead, markId, pdfMineLabel, RESUME_MAX_AGE, resumeId, resumeTarget, seriesKey, seriesLine, seriesOf, seriesProgress, startHere, upNext, withRead, withSpot,
} from "../src/lib/article-reading";
import { coverColours, coverSvg, motifOf, TRADITION_COLOURS, VOLUME_MOTIF } from "../src/lib/article-cover";
import { clearDepthIntent, DEPTH_INTENT_MS, depthHref, depthIntent, depthLinks, filterArticles, firstDepth, NO_FILTERS, setDepthIntent, toggleVolume } from "../src/lib/articles-browse";
import { VOLUMES } from "../src/lib/articles";
import { byNewest, groupArticles, newestPublished, plowCell, PLOW_COLUMNS } from "../src/lib/articles-browse";
import { vineColumns, vinePath, type VineBox } from "../src/lib/plow-vine";
import { articleCover, articlePictures, markdown } from "./build-articles.mjs";
import { START_HERE, START_HERE_NOTE } from "../src/lib/articles-start-here";
import { aiLine, shelfCopy, type Article, type ArticleSummary } from "../src/lib/articles";
import { articleSources, creditOf, linkedCites, versionFor, yearOf } from "./article-sources.mjs";
import { catalog, findBook as catalogBook, getVersion } from "../src/lib/catalog";
import { articlePlainText, articleTextFile, articleTextHref, sentences, snippetFor, snippetTerms } from "../src/lib/article-snippet";
import { existsSync, readdirSync, statSync } from "node:fs";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${g}, want ${w}`); }
};

/* paging the related articles */
const five = ["a", "b", "c", "d", "e"];
check("first page", pageOf(five, 0), { items: ["a", "b"], page: 0, pages: 3, hasPrev: false, hasNext: true });
check("middle page", pageOf(five, 1), { items: ["c", "d"], page: 1, pages: 3, hasPrev: true, hasNext: true });
check("last page, partly full", pageOf(five, 2), { items: ["e"], page: 2, pages: 3, hasPrev: true, hasNext: false });
check("past the end clamps", pageOf(five, 9).page, 2);
check("negative clamps", pageOf(five, -3).page, 0);
check("NaN is the first page", pageOf(five, NaN).page, 0);
check("two items: one page, no buttons", pageOf(["a", "b"], 0), { items: ["a", "b"], page: 0, pages: 1, hasPrev: false, hasNext: false });
check("empty list", pageOf([], 0), { items: [], page: 0, pages: 1, hasPrev: false, hasNext: false });
check("a list that shrank", pageOf(["a", "b", "c"], 4).items, ["c"]);
check("other page size", pageOf(five, 1, 3).items, ["d", "e"]);

/* the hide-on-scroll bar */
const run = (ys: number[], max = Infinity) => {
  let s: BarState = { hidden: false, lastY: 0 };
  return ys.map((y) => (s = nextBarState(s, y, max)).hidden);
};
check("shown at the top", run([0]), [false]);
check("in the top zone, even going down", run([10, 30, BAR_TOP_ZONE]), [false, false, false]);
check("a scroll down hides", run([200]), [true]);
check("any scroll up shows", run([200, 199]), [true, false]);
check("down again hides", run([200, 150, 150 + BAR_DOWN_TOLERANCE]), [true, false, true]);
check("small steps down add up", run([100, 104, 108, 112, 116]), [true, true, true, true, true]);
check("small steps from shown add up", run([200, 150, 154, 158, 162]), [true, false, false, false, true]);
check("standing still keeps it", run([300, 300, 300]), [true, true, true]);
check("back to the top shows", run([500, 600, 20]), [true, true, false]);
check("iOS bounce above the top shows", run([300, -40]), [true, false]);
check("iOS bounce past the bottom is not a scroll-up", run([900, 1000, 1060, 1000], 1000), [true, true, true, true]);

/* Download PDF: ask only when there is an answer */
check("no questions: no choice", pdfAsksAboutAnswers([]), false);
check("empty answers: no choice", pdfAsksAboutAnswers(["", "  ", "\n"]), false);
check("one answer: the choice", pdfAsksAboutAnswers(["", "I think so"]), true);

/* ---------- article-reading.ts: read state, series, Up next, resume, Aa, Start here ---------- */
const A = (slug: string, title: string, extra: Partial<ArticleSummary> = {}): ArticleSummary => ({
  slug, title, volume: 1, traditions: [], themes: [], status: "published", date: "2026-11-20", summary: "", depths: { medium: { words: 2000, minutes: 10 } }, ...extra,
});
const t1 = A("truth-part-1", "On Truth, Part 1: What Is Truth?");
const t2 = A("truth-part-2", "On Truth, Part 2: The Crucible of Truth");
const t3 = A("truth-part-3", "On Truth, Part 3: Past Yes and No");
const w = A("worship", "What Do You Worship?");
const c = A("clean-vs-pure", "Clean, Pure, and the Pork Question");
const pd = A("pop-dune", "The Bible behind Dune", { series: "Pop culture Bible", date: "2026-11-25" });
const pm = A("pop-matrix", "The Bible behind The Matrix", { series: "Pop culture Bible", date: "2026-11-21" });
const lib = [t3, w, t1, pd, c, t2, pm];

/* read state */
check("unread", isRead({}, "worship"), false);
check("read in one depth", isRead({ worship: { short: "2026-12-01" } }, "worship"), true);
check("an empty record is not read", isRead({ worship: {} }, "worship"), false);
const r1 = withRead({}, "worship", "medium", true, "2026-12-02");
check("mark read", r1, { worship: { medium: "2026-12-02" } });
check("mark another depth keeps the first", withRead(r1, "worship", "long", true, "2026-12-03"), { worship: { medium: "2026-12-02", long: "2026-12-03" } });
check("undo the last depth drops the article", withRead(r1, "worship", "medium", false, "x"), {});
check("withRead leaves the old map alone", r1, { worship: { medium: "2026-12-02" } });

/* series */
check("a Part N title is a series", seriesKey(t2), { key: "t:on truth", label: "On Truth", part: 2 });
check("a series field wins", seriesKey(pd)?.label, "Pop culture Bible");
check("a stand-alone article", seriesKey(w), null);
check("series in part order", seriesOf("truth-part-3", lib)?.members.map((a) => a.slug), ["truth-part-1", "truth-part-2", "truth-part-3"]);
check("a series without parts goes by date", seriesOf("pop-dune", lib)?.members.map((a) => a.slug), ["pop-matrix", "pop-dune"]);
check("a series of one is no series", seriesOf("truth-part-1", [t1, w]), null);
check("all series, biggest first", allSeries(lib).map((s) => s.label), ["On Truth", "Pop culture Bible"]);
const readT1 = { "truth-part-1": { medium: "2026-12-01" } };
check("series progress", seriesProgress("truth-part-2", lib, readT1), { label: "On Truth", part: 2, total: 3, read: 1 });
check("series line", seriesLine({ label: "On Truth", part: 2, total: 3, read: 1 }), "Part 2 of 3 in On Truth · 1 read");
check("series line, none read", seriesLine({ label: "On Truth", part: 1, total: 3, read: 0 }), "Part 1 of 3 in On Truth");
check("no series, no progress", seriesProgress("worship", lib, {}), null);

/* Up next */
const rel = (...s: string[]) => s.map((slug) => ({ slug }));
check("next part of the series", upNext({ slug: "truth-part-1", related: rel("worship") }, lib, {}), { a: t2, why: "series" });
check("next part even when read", upNext({ slug: "truth-part-1" }, lib, { "truth-part-2": { medium: "x" } })?.a.slug, "truth-part-2");
check("last part: the first unread related", upNext({ slug: "truth-part-3", related: rel("worship", "clean-vs-pure") }, lib, { worship: { short: "x" } }), { a: c, why: "related" });
check("last part, related all read: an earlier part not read", upNext({ slug: "truth-part-3", related: rel("worship") }, lib, { worship: { short: "x" }, "truth-part-1": { short: "x" } }), { a: t2, why: "series" });
check("stand-alone: first unread related", upNext({ slug: "worship", related: rel("truth-part-1", "clean-vs-pure") }, lib, readT1)?.a.slug, "clean-vs-pure");
check("related not in the library is skipped", upNext({ slug: "worship", related: rel("enoch-8", "clean-vs-pure") }, lib, {})?.a.slug, "clean-vs-pure");
check("never itself", upNext({ slug: "worship", related: rel("worship") }, lib, {}), null);
check("everything read: nothing", upNext({ slug: "worship", related: rel("clean-vs-pure") }, lib, { "clean-vs-pure": { long: "x" } }), null);

/* resume */
const now = Date.UTC(2026, 11, 2);
check("no spot", resumeTarget(undefined, 5000, 800, now), null);
check("less than a screen down: nothing", resumeTarget({ frac: 0.1, at: now }, 5000, 800, now), null);
check("further down: the spot", resumeTarget({ frac: 0.5, at: now }, 5000, 800, now), 2100);
check("at the end: nothing", resumeTarget({ frac: 0.99, at: now }, 5000, 800, now), null);
check("a very old spot: nothing", resumeTarget({ frac: 0.5, at: now - RESUME_MAX_AGE - 1 }, 5000, 800, now), null);
check("a broken spot: nothing", resumeTarget({ frac: NaN, at: now }, 5000, 800, now), null);
check("a short page (shorter text size): nothing", resumeTarget({ frac: 0.5, at: now }, 1200, 800, now), null);
check("resume id", resumeId("worship", "long"), "worship|long");
const spots = withSpot({ a: { frac: 0.2, at: 1 }, b: { frac: 0.3, at: 3 } }, "c", { frac: 0.4, at: 2 }, 2);
check("spots: the oldest go first", Object.keys(spots).sort(), ["b", "c"]);
check("spots: remove one", withSpot({ a: { frac: 0.2, at: 1 } }, "a", null), {});

/* Aa */
check("type defaults", cleanType(null), DEFAULT_TYPE);
check("type kept", cleanType({ size: 3, line: "roomy" }), { size: 3, line: "roomy" });
check("type unknown values fall back", cleanType({ size: 9, line: "huge" }), DEFAULT_TYPE);

/* Start here: the list in the repo is valid, and the rules hold */
const index = JSON.parse(readFileSync(new URL("../public/articles/index.json", import.meta.url), "utf8")) as ArticleSummary[];
const sh = startHere(START_HERE, index);
check("Start here: no problems in src/lib/articles-start-here.ts", sh.problems, []);
check("Start here: three or four articles", sh.list.length >= 3 && sh.list.length <= 4, true);
check("Start here: every pick has a note", START_HERE.every((s) => !!START_HERE_NOTE[s]), true);
const shBad = startHere(["worship", "worship", "nope", "x-review", "clean-vs-pure"], [w, c, A("x-review", "X", { status: "review" })]);
check("Start here: published ones in order", shBad.list.map((a) => a.slug), ["worship", "clean-vs-pure"]);
check("Start here: problems named", shBad.problems, ["worship: listed twice", "nope: no such article", "x-review: not published yet", "more than 4 articles (only the first 4 show)"]);

/* highlights: finding a passage again */
const body = "Truth is one.\n\n  The sages call it by many names.\nTruth is one, they say.";
check("a passage in one paragraph", findQuote(body, "The sages call it"), [17, 34]);
check("across a paragraph break", body.slice(...findQuote(body, "is one. The sages")!), "is one.\n\n  The sages");
check("the first of two", findQuote(body, "Truth is one")?.[0], 0);
check("the one after its prefix", findQuote(body, "Truth is one", "by many names.")?.[0], body.lastIndexOf("Truth is one"));
check("an unknown prefix: the first", findQuote(body, "Truth is one", "nothing like it")?.[0], 0);
check("not there", findQuote(body, "Truth is two"), null);
check("an empty passage", findQuote(body, "   "), null);
check("ids: stable", markId("worship", "Truth is one", "x"), markId("worship", " Truth  is one ", "x"));
check("ids: the prefix tells repeats apart", markId("worship", "Truth is one", "a") !== markId("worship", "Truth is one", "b"), true);
check("ids: per article", markId("worship", "Truth is one").startsWith("worship/"), true);
check("PDF label: answers", pdfMineLabel(true, false), "With my answers");
check("PDF label: notes", pdfMineLabel(false, true), "With my notes & highlights");
check("PDF label: both", pdfMineLabel(true, true), "With my answers, notes & highlights");
check("PDF label: nothing", pdfMineLabel(false, false), "");

/* cards: the hook and the cover */
check("hook: the first sentence", hookOf("We see the world in pairs: light and dark. The traditions say more."), "We see the world in pairs: light and dark.");
check("hook: one sentence stays", hookOf("A sculptor carves a horse."), "A sculptor carves a horse.");
check("hook: a long sentence is cut at a word", hookOf(`${"word ".repeat(60)}end.`, 40).endsWith("…") && hookOf(`${"word ".repeat(60)}end.`, 40).length <= 41, true);
check("hook: not cut at an abbreviation's lower-case next word", hookOf("See e.g. the text. Then more."), "See e.g. the text.");
check("cover: a colour per tradition, at most four", coverColours(["Judaism", "Christianity", "Islam", "Hinduism", "Buddhism"]).length, 4);
check("cover: known colours", coverColours(["Islam"]), [TRADITION_COLOURS.Islam]);
check("cover: an unknown tradition still gets one", /^#[0-9a-f]{6}$/.test(coverColours(["Jainism"])[0]), true);
check("cover: none listed still draws", coverColours([]).length, 1);
const svg = coverSvg({ slug: "worship", traditions: ["Judaism", "Islam"] }, { w: 480, h: 120, ground: "var(--raised)", ring: "var(--line)" });
check("cover: an SVG with theme colours and two circles", svg.startsWith("<svg") && svg.includes("var(--raised)") && (svg.match(/fill-opacity/g) ?? []).length === 2, true);
check("cover: same article, same picture", svg, coverSvg({ slug: "worship", traditions: ["Judaism", "Islam"] }, { w: 480, h: 120, ground: "var(--raised)", ring: "var(--line)" }));
const tallSvg = coverSvg({ slug: "truth-part-1", traditions: ["Judaism", "Christianity", "Islam", "Hinduism"] }, { w: 480, h: 630, ground: "#fff", ring: "#eee", px: true });
const circles = [...tallSvg.matchAll(/cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)" style="fill:#/g)].map((m) => m.slice(1).map(Number));
check("cover: every circle on the picture", circles.every(([x, y, r]) => x - r >= 0 && x + r <= 480 && y - r >= 0 && y + r <= 630), true);

/* ---------- the landing page: the ten volumes, the filters, the depth links (articles-browse.ts) ---------- */
const vlib = [A("p1", "Pillar one"), A("p2", "Pillar two", { volume: 1, traditions: ["Islam"] }), A("f1", "Flora one", { volume: 3, depths: { short: { words: 500, minutes: 3 }, long: { words: 9000, minutes: 40 } } })];
check("volume: choose one", toggleVolume(0, 3), 3);
check("volume: choose another", toggleVolume(3, 1), 1);
check("volume: the same again shows all", toggleVolume(3, 3), 0);
check("filter: a volume", filterArticles(vlib, { ...NO_FILTERS, vol: 1 }).map((a) => a.slug), ["p1", "p2"]);
check("filter: all volumes", filterArticles(vlib, NO_FILTERS).length, 3);
check("filter: an empty volume shows nothing", filterArticles(vlib, { ...NO_FILTERS, vol: 2 }), []);
check("filter: volume and tradition", filterArticles(vlib, { ...NO_FILTERS, vol: 1, trad: "Islam" }).map((a) => a.slug), ["p2"]);
check("filter: has an Extensive read", filterArticles(vlib, { ...NO_FILTERS, deep: true }).map((a) => a.slug), ["f1"]);
check("filter: search by the volume's name, any case and accent", filterArticles(vlib, { ...NO_FILTERS, q: "  FLÓRA " }).map((a) => a.slug), ["f1"]);
check("depth link", depthHref("worship", "long"), "/articles/worship?depth=long");
check("depth links: only the depths it has, in order", depthLinks(vlib[2]), [
  { depth: "short", label: "Short · 3 min", href: "/articles/f1?depth=short" },
  { depth: "long", label: "Extensive · 40 min", href: "/articles/f1?depth=long" },
]);
// a client-side navigation from a depth link: the reader's first render takes the link's depth
check("intent: none yet", depthIntent("f1", 1000), null);
setDepthIntent("f1", "long", 1000);
check("intent: for its article", depthIntent("f1", 1500), "long");
check("intent: read twice (React's double render) still there", depthIntent("f1", 1500), "long");
check("intent: not for another article", depthIntent("p1", 1500), null);
check("intent: too old", depthIntent("f1", 1000 + DEPTH_INTENT_MS + 1), null);
clearDepthIntent();
check("intent: cleared once used", depthIntent("f1", 1500), null);
check("first depth: the link's", firstDepth(["short", "medium", "long"], "long", "short"), "long");
check("first depth: a depth it lacks falls to the saved one", firstDepth(["short", "medium"], "long", "short"), "short");
check("first depth: then the default", firstDepth(["short", "medium"], null, "bogus"), "medium");
check("first depth: no medium, the first", firstDepth(["short", "long"], null, null), "short");
// the depth links are safe for search engines only while the article page's canonical stays the bare article
const slugPage = readFileSync(new URL("../src/app/articles/[slug]/page.tsx", import.meta.url), "utf8");
check("depth links: the article's canonical has no ?depth", /canonical: `\/articles\/\$\{a\.slug\}`/.test(slugPage), true);
const reader = readFileSync(new URL("../src/components/article-reader.tsx", import.meta.url), "utf8");
check("depth links: the reader reads ?depth=", reader.includes('.get("depth")'), true);

/* ---------- covers: a motif per volume, a variation per article ---------- */
const opts = { w: 560, h: 100, ground: "var(--raised)", ring: "var(--line)" };
const tr3 = ["Judaism", "Christianity", "Islam"];
check("cover: every volume has its own motif", new Set(VOLUMES.map((v) => VOLUME_MOTIF[v.n])).size, 10);
check("cover: no volume, circles", motifOf(undefined), "circles");
for (const v of VOLUMES) {
  const one = coverSvg({ slug: "same-slug", traditions: tr3, volume: v.n }, opts);
  check(`cover v${v.n}: the same slug, the same SVG`, one, coverSvg({ slug: "same-slug", traditions: tr3, volume: v.n }, opts));
  const others = ["other-slug", "a-third", "x"].map((s) => coverSvg({ slug: s, traditions: tr3, volume: v.n }, opts));
  check(`cover v${v.n}: different slugs, different SVGs`, others.every((o) => o !== one) && new Set(others).size === 3, true);
  check(`cover v${v.n}: only the traditions' colours and the theme's`, [...one.matchAll(/#[0-9a-f]{6}/gi)].every((m) => coverColours(tr3).includes(m[0])), true);
  check(`cover v${v.n}: opacities to two decimals`, [...one.matchAll(/opacity:([\d.]+)/g)].every((m) => /^\d(\.\d{1,2})?$/.test(m[1])), true);
  check(`cover v${v.n}: small, no fetches`,one.length < 9000 && !/href=|https?:\/\/(?!www\.w3\.org)/.test(one), true);
  check(`cover v${v.n}: the share picture is deterministic too`, coverSvg({ slug: "s", traditions: tr3, volume: v.n }, { w: 480, h: 630, ground: "#fff", ring: "#eee", px: true }), coverSvg({ slug: "s", traditions: tr3, volume: v.n }, { w: 480, h: 630, ground: "#fff", ring: "#eee", px: true }));
}
check("cover: volumes differ for one slug", new Set(VOLUMES.map((v) => coverSvg({ slug: "worship", traditions: tr3, volume: v.n }, opts))).size, 10);
check("cover: no NaN anywhere", VOLUMES.every((v) => [1, 2, 3, 4].every((n) => !coverSvg({ slug: `n${n}`, traditions: tr3.slice(0, n), volume: v.n }, opts).includes("NaN"))), true);


/* ---------- Articles v3 (hub b7f7ef6bd6e44c97): covers, newest first, the ox-plough grid and its vine ---------- */
const pics = '![A lute](/article-img/eden/lute.webp "The lute")\r\ntext\n![A cup](/article-img/eden/cup.webp)\n![Other](/article-img/other/x.webp "x")';
check("pictures: found in order, CRLF too", articlePictures(pics).map((p) => p.src), ["/article-img/eden/lute.webp", "/article-img/eden/cup.webp", "/article-img/other/x.webp"]);
check("cover: the first in the Medium read", articleCover("eden", { short: '![S](/article-img/eden/s.webp "s")', medium: pics }), { src: "/article-img/eden/lute.webp", alt: "A lute", caption: "The lute" });
check("cover: article.json picks one it shows", articleCover("eden", { medium: pics }, "cup.webp"), { src: "/article-img/eden/cup.webp", alt: "A cup" });
check("cover: a pick it doesn't show falls back", articleCover("eden", { medium: pics }, "nope.webp")?.src, "/article-img/eden/lute.webp");
check("cover: then the Extensive, then the Short", articleCover("eden", { short: "![S](/article-img/eden/s.webp)", long: "![L](/article-img/eden/l.webp)" })?.src, "/article-img/eden/l.webp");
check("cover: only its own folder", articleCover("eden", { medium: "![Other](/article-img/other/x.webp)" }), undefined);
check("cover: none, no cover", articleCover("eden", { medium: "just text" }), undefined);
const built = JSON.parse(readFileSync(new URL("../public/articles/index.json", import.meta.url), "utf8")) as ArticleSummary[];
check("cover: keeps its caption for the banner", articleCover("eden", { medium: pics })?.caption, "The lute");
check("cover: left out of the text, the others kept", [markdown(pics, "/article-img/eden/lute.webp").html.includes("lute.webp"), markdown(pics, "/article-img/eden/lute.webp").html.includes("cup.webp")], [false, true]);
check("eden-what-if: article.json picks the three paths", built.find((a) => a.slug === "eden-what-if")?.cover?.src, "/article-img/eden-what-if/three-paths-tree.webp");
for (const a of built.filter((x) => x.cover)) {
  const full = JSON.parse(readFileSync(new URL(`../public/articles/${a.slug}.json`, import.meta.url), "utf8")) as { tiers: Record<string, { html: string }> };
  check(`${a.slug}: its cover isn't shown twice`, Object.values(full.tiers).some((t) => t.html.includes(`src="${a.cover!.src}"`)), false);
}
check("index.json: every cover is the article's own", built.every((a) => !a.cover || a.cover.src.startsWith(`/article-img/${a.slug}/`)), true);

const dated = (slug: string, date: string, status: ArticleSummary["status"] = "published", extra: Partial<ArticleSummary> = {}) =>
  ({ slug, title: slug.toUpperCase(), volume: 1, traditions: ["Judaism"], themes: [], status, date, summary: "", depths: {}, ...extra }) as ArticleSummary;
const mix = [dated("old", "2026-11-01"), dated("rev", "", "review"), dated("new", "2026-12-09"), dated("mid", "2026-12-01"), dated("soon", "2026-12-20", "review")];
check("newest first, no day last", byNewest(mix).map((a) => a.slug), ["soon", "new", "mid", "old", "rev"]);
check("feature: the newest published", newestPublished(mix)?.slug, "new");
check("feature: none published", newestPublished([dated("r", "2026-12-01", "review")]), undefined);
const vols = [dated("a", "2026-12-01", "published", { volume: 7 }), dated("b", "2026-12-05", "published", { volume: 1, traditions: ["Islam", "Judaism"] }), dated("c", "2026-12-03", "published", { volume: 7, traditions: ["Christianity"] })];
check("by volume: in volume order, newest first inside", groupArticles(vols, "volume", VOLUMES).map((g) => [g.label, g.items.map((a) => a.slug)]), [["Pillars of the Soul", ["b"]], ["Parables, Myths & Narratives", ["c", "a"]]]);
check("by tradition: under the first one, no repeats", groupArticles(vols, "tradition", VOLUMES).map((g) => [g.label, g.items.map((a) => a.slug)]), [["Christianity", ["c"]], ["Islam", ["b"]], ["Judaism", ["a"]]]);
check("newest: one group", groupArticles(vols, "newest", VOLUMES).map((g) => g.items.map((a) => a.slug)), [["b", "c", "a"]]);
check("newest: nothing, no group", groupArticles([], "newest", VOLUMES), []);

// as the ox ploughs: 3 columns -> 1 2 3 / 6 5 4 / 7 8
const cells = (n: number, cols: number) => Array.from({ length: n }, (_, i) => plowCell(i, cols)).map((c) => `${c.row}.${c.col}`);
check("plough, 3 columns", cells(8, 3), ["1.1", "1.2", "1.3", "2.3", "2.2", "2.1", "3.1", "3.2"]);
check("plough, 3 columns, a short back row starts at the right", cells(5, 3), ["1.1", "1.2", "1.3", "2.3", "2.2"]);
check("plough, 2 columns", cells(5, 2), ["1.1", "1.2", "2.2", "2.1", "3.1"]);
check("plough, 1 column", cells(3, 1), ["1.1", "2.1", "3.1"]);
check("plough: every cell once", new Set(cells(30, 3)).size, 30);
check("plough: the page's breakpoints", PLOW_COLUMNS.map((c) => c.cols), [1, 2, 3]);
const landingSrc = readFileSync(new URL("../src/components/articles-landing.tsx", import.meta.url), "utf8");
check("plough: the grid's classes match the breakpoints", /sm:grid-cols-2 [^"]*lg:grid-cols-3/.test(landingSrc) && /sm:\[grid-row-start:var\(--r2\)\][\s\S]*lg:\[grid-column-start:var\(--c3\)\]/.test(landingSrc), true);

// the vine: boxes laid out as the page would (300×400 cards, 32px gaps)
const grid = (n: number, cols: number): VineBox[] =>
  Array.from({ length: n }, (_, i) => {
    const c = plowCell(i, cols);
    return { x: 32 + (c.col - 1) * 332, y: (c.row - 1) * 440, w: 300, h: 400, ay: 84 };
  });
for (const [n, cols] of [[1, 1], [4, 1], [3, 3], [7, 3], [8, 3], [5, 2], [2, 2]] as const) {
  const v = vinePath(grid(n, cols))!;
  check(`vine ${n} cards/${cols} cols: columns seen`, v.cols, Math.min(n, cols));
  check(`vine ${n}/${cols}: a path, no NaN`, v.d.startsWith("M") && !/NaN|Infinity/.test(v.d + v.curl + JSON.stringify(v.leaves)), true);
  check(`vine ${n}/${cols}: leaves along it, in order`, v.leaves.length > 0 && v.leaves.every((l, i, all) => l.at >= 0 && l.at <= 1 && (!i || l.at >= all[i - 1].at - 0.2)), true);
  const xs = [...v.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[1]));
  check(`vine ${n}/${cols}: stays near the grid`, Math.min(...xs) > -60 && Math.max(...xs) < 32 + cols * 332 + 60, true);
}
check("vine: no cards, none", vinePath([]), null);
check("vine: one column runs down the side", [...vinePath(grid(3, 1))!.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].every((m) => Number(m[1]) < 32), true);
// 7 cards in 3 columns: rows turn at the right (after 3) and the left (after 6), ending past the 7th to the right
const v7 = vinePath(grid(7, 3))!;
check("vine: the oldest's flower is past its right edge", v7.bud.x > 32 + 300 && v7.bud.x < 32 + 332, true);
check("vine: columns from boxes", vineColumns(grid(7, 3)), 3);
// the knots (hub e81cf735): where the vine goes into or out of a card, on that card's edge; every card threaded
{
  const g = grid(7, 3);
  const k = vinePath(g, 64)!.knots;
  const onEdge = (x: number, y: number, b: VineBox) => (Math.abs(x - b.x) < 6 || Math.abs(x - b.x - b.w) < 6 || Math.abs(y - b.y) < 6 || Math.abs(y - b.y - b.h) < 6) && x > b.x - 6 && x < b.x + b.w + 6;
  check("knots: every card has one in and one out", g.map((_, i) => k.filter((n) => n.i === i).length), [2, 2, 2, 2, 2, 2, 2]);
  check("knots: on their card's edge", k.every((n) => onEdge(n.x, n.y, g[n.i])), true);
  check("knots: in order along the vine", k.every((n, i) => !i || n.at >= k[i - 1].at), true);
  check("knots: none on one column", vinePath(grid(3, 1))!.knots, []);
  const xs = (m: number) => [...vinePath(g, m)!.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((x) => Number(x[1]));
  check("vine: a wider margin reaches further into the edges", Math.min(...xs(64)) < Math.min(...xs(28)) && Math.max(...xs(64)) > Math.max(...xs(28)), true);
}


/* ---------- Trust (recs-articles-dec23 #5): the Sources list, the AI line under the byline, Report a mistake ---------- */
{
  check("aiLine: the first sentence", aiLine("Drafted with AI from the plan, then checked. Scripture is quoted from KJV."), "Drafted with AI from the plan, then checked.");
  check("aiLine: an initial is not a sentence end", aiLine("Edited with AI by R. H. Charles's readers. More here."), "Edited with AI by R. H. Charles's readers.");
  check("aiLine: one sentence stays whole", aiLine("Written with AI."), "Written with AI.");
  check("aiLine: none", aiLine(undefined), "");
  check("creditOf: a translator", creditOf({ name: "X (Pickthall)", translator: "Marmaduke Pickthall", kind: "native" }), "tr. Marmaduke Pickthall");
  check("creditOf: written in English", creditOf({ name: "Varieties", translator: "William James (written in English)", kind: "native" }), "by William James");
  check("creditOf: a committee uses the version's name", creditOf({ name: "King James Version", translator: "Translators commissioned by King James I", kind: "native" }), "King James Version");
  check("creditOf: AI says so", creditOf({ name: "Hadith (AI)", translator: "AI translation (Claude, Anthropic) from the Arabic", kind: "ai" }), "AI translation (Claude, Anthropic) from the Arabic");
  check("yearOf: a note holding the year", yearOf({ year: 1769, yearNote: "1611 translation, 1769 Oxford standard text" }), "1611 translation, 1769 Oxford standard text");
  check("yearOf: a note without the year", yearOf({ year: 2017, yearNote: "Koren Noé Talmud, Sefaria edition" }), "2017");
  check("versionFor: ?v= wins", versionFor("yoga-sutras", "ys", "woods")?.id, "woods");
  check("versionFor: the AI note names Taylor", versionFor("mishnah", "pirkei-avot", undefined, "quoted from Taylor's Pirkei Avot")?.id, "taylor");
  check("versionFor: the Qur'an in English, not the Arabic", versionFor("quran", "quran")?.id, "pickthall");
  check("versionFor: a bare link credits the translation it opens, not the one the note names", versionFor("yoga-sutras", "ys", undefined, "Woods's and Vivekananda's Yoga Sutras", true)?.id, "johnston");
  check("versionFor: a written reference, several named: the default among them first", versionFor("yoga-sutras", "ys", undefined, "Johnston's and Vivekananda's Yoga Sutras")?.id, "johnston");
  check("creditOf: a retelling is not a translation", creditOf(getVersion("spence")!), "retold by Lewis Spence");
  check("creditOf: who told the stories is kept", creditOf(getVersion("parker")!), "collected by K. Langloh Parker, as told by the Yuwaalaraay (Euahlayi) people");
  check("creditOf: retold and collected books never say tr.", ["ogumefu", "mclaughlin", "matthews", "spence", "parker"].filter((id) => creditOf(getVersion(id)!).startsWith("tr.")), []);
  check("creditOf: the Ante-Nicene Fathers don't repeat the title", creditOf(getVersion("anf")!).includes("Ante-Nicene"), false);
  check("versionFor: a work with no English version: none", versionFor("no-such-work", "x"), undefined);
  const made = articleSources('<p>See <a href="/read/quran/quran/2#v255">2:255</a> and Genesis 1:1, John 3:16, and Mark III No 11.</p>', [], "");
  check("articleSources: a link and written references, most cited first", made.sources.map((x) => x.work), ["bible", "quran"]);
  check("articleSources: 'No 11' is not a book", made.sources.some((x) => x.work === "legends-jews"), false);
  check("articleSources: nothing cited, an empty list", articleSources("<p>No scripture here.</p>").sources, []);
  const jps = articleSources('<p><a href="/read/tanakh/gen/1">Genesis 1</a>; Exodus 20:2.</p>');
  check("articleSources: with the JPS Tanakh quoted, Hebrew Bible references are the Tanakh's", jps.sources.map((x) => x.version), ["jps1917"]);

  // every built article: each listed source is a real work, version and chapter; no empty lists are written
  const built = JSON.parse(readFileSync("public/articles/index.json", "utf8")) as ArticleSummary[];
  let listed = 0, empty = 0;
  const unreal: string[] = [], missed: string[] = [];
  for (const meta of built) {
    const art = JSON.parse(readFileSync(`public/articles/${meta.slug}.json`, "utf8")) as Article;
    for (const [d, t] of Object.entries(art.tiers)) {
      if (!t) continue;
      if (t.sources && !t.sources.length) empty++;
      for (const x of t.sources ?? []) {
        listed++;
        const v = getVersion(x.version);
        const r = /^\/read\/([^/]+)\/([^/?#]+)\/(\d+)/.exec(x.href);
        const b = r ? catalogBook(r[1], r[2]) : undefined;
        if (!catalog.works.some((w) => w.id === x.work) || !v || v.work !== x.work || v.language !== "en" || !x.credit || !r || r[1] !== x.work || !b || Number(r[3]) > (b.chapters ?? 0))
          unreal.push(`${meta.slug}/${d}: ${x.work} ${x.version} ${x.href}`);
      }
      // every linked chapter's work is in the list (when a translation could be named)
      for (const c of linkedCites(t.html)) {
        if (!catalogBook(c.work, c.book) || !versionFor(c.work, c.book, c.v, art.aiNote ?? "")) continue;
        if (!(t.sources ?? []).some((x) => x.work === c.work)) missed.push(`${meta.slug}/${d}: ${c.work}`);
      }
    }
  }
  check("Sources: every built article lists some", listed > built.length, true);
  check("Sources: no empty list is written", empty, 0);
  check("Sources: every listed work, version and chapter exists", unreal.slice(0, 5), []);
  check("Sources: every linked work is listed", [...new Set(missed)].slice(0, 5), []);
  check("Sources: Fasting lists Pickthall's Qur'an", (JSON.parse(readFileSync("public/articles/fasting.json", "utf8")) as Article).tiers.medium?.sources?.find((x) => x.work === "quran")?.credit, "tr. Marmaduke Pickthall");
  check("aiLine: every article's note gives a line that says AI", built.filter((x) => x.aiNote && !/\bAI\b/.test(aiLine(x.aiNote))).map((x) => x.slug), []);

  // the page: the AI line sits under the byline (before the text), the full note stays at the end; Sources after the
  // text; Report a mistake opens the report form about this article (nothing is sent until the reader presses Send)
  const reader = readFileSync("src/components/article-reader.tsx", "utf8");
  const at = (s: string) => reader.indexOf(s);
  check("AI line: under the byline", at("min read") > 0 && at("data-ai-line") > at("min read") && at("data-ai-line") < at("<ArticleBody"), true);
  check("AI line: links to the full note at the end", /href="#about-this-article"/.test(reader) && at('id="about-this-article"') > at("<ArticleBody") && /\{article\.aiNote && <p>\{article\.aiNote\}<\/p>\}/.test(reader), true);
  check("Sources: after the text", at("<ArticleSources") > at("<ArticleBody"), true);
  check("Report a mistake: the report form, about this article", /openFeedback\(\{ topic: "text", article: \{ slug: article\.slug/.test(reader), true);
  check("Footer: no 'public-domain' claim over a list with modern and AI translations", /public-domain translations on this site/.test(reader), false);
  check("Bookcase fold: a plain link without JavaScript", /caseOpen \? \([\s\S]{0,120}<Bookcase[\s\S]{0,200}href="\/articles"/.test(reader), true);
  check("Bookcase: one copy at a time, none in the server's HTML", (reader.match(/<Bookcase /g) ?? []).length === 2 && /wide === true && <Bookcase/.test(reader) && /caseOpen \? \(\s*<Bookcase/.test(reader), true);
  const sourcesSrc = readFileSync("src/components/article-sources.tsx", "utf8");
  check("Sources: nothing rendered for an empty list", /if \(!sources\?\.length\) return null;/.test(sourcesSrc), true);
  const shelf = shelfCopy(built[0]);
  check("shelfCopy: no summary, AI note or cover on the bookcase's copies", [shelf.summary, "aiNote" in shelf, "cover" in shelf, "description" in shelf], ["", false, false, false]);
}

/* ---------- The Articles landing, round 2 (hub e81cf735, my brother's second review) ---------- */
{
  const land = readFileSync("src/components/articles-landing.tsx", "utf8");
  const css = readFileSync("src/app/globals.css", "utf8");
  const alBlock = css.slice(css.indexOf("/* ===== Articles landing refresh"), css.indexOf("/* ===== end Articles landing refresh ===== */"));
  const head = land.slice(land.indexOf("<header"), land.indexOf("</header>"));
  // 1. the background wash, like the Study lab's, in the volumes' tones; light and dark
  check("r2 wash: behind the top", /className="al-wash pointer-events-none absolute/.test(land) && /\.al-wash \{[\s\S]*radial-gradient/.test(alBlock) && /html:not\(\.dark\) \.al-wash/.test(alBlock), true);
  // 3. no Study lab pill
  check("r2: no Study lab pill on the Articles landing", /<CrossLink|LAB_CROSS|hands-on tools/.test(land), false);
  // 4. the header: the name, a plain explanation, the paintings fan and the volumes' spectrum (no lens art)
  check("r2 header: name, explanation, fan, spectrum", /<h1[^>]*>Articles<\/h1>/.test(head) && head.includes("<ArticlesFanArt paintings={fan}") && head.includes("<VolumeSpectrum") && !/BookLightArt|LabLensArt/.test(land), true);
  check("r2 header: the fan from the server's list (not Library view or this device), so no hydration change", /const fan = useMemo\(\(\) => \{[\s\S]{0,400}\}, \[published\]\)/.test(land), true);
  check("r2 header: the fan's paintings are the articles' own covers", /a\.cover!\.src/.test(land), true);
  // 5. the volume and tradition fades kept as they were
  check("r2: the group bands' fade kept", /background: linear-gradient\(180deg, var\(--gcs\) 0, var\(--paper\) 14rem\);/.test(alBlock) && /className=\{`al-group al-hue-\$\{v \|\| \(gi % 10\) \+ 1\}`\}/.test(land), true);
  // 2. the doorways: medium tiles in two rows of ten from 1024px; About each one opens in place
  check("r2 doorways: two rows of ten from 1024px", /@media \(min-width: 1024px\) \{[\s\S]{0,160}\.al-doors \{ grid-template-columns: repeat\(10, minmax\(0, 1fr\)\)/.test(alBlock), true);
  check("r2 doorways: About each one is a button that opens a panel in place", /aria-expanded=\{about\}[\s\S]{0,80}aria-controls=\{aboutId\}/.test(land) && /id=\{aboutId\}\s+hidden=\{!about\}/.test(land) && land.includes("<TraditionDoorwayAbout"), true);
  check("r2 doorways: the panel keeps a crawlable link to /traditions", /<Link href=\{START_HERE_PATH\}/.test(land.slice(land.indexOf("id={aboutId}"))), true);
  check("r2 doorways: Escape closes the panel, focus back on its button", /e\.key === "Escape"[\s\S]{0,120}setAbout\(false\);\s*aboutBtn\.current\?\.focus\(\)/.test(land), true);
  // 6. Read on the card's top line
  const cardSrc = land.slice(land.indexOf("function ArticleCard("));
  check("r2 Read: in the card's one-line top row, after the date", /<p className="al-meta text-xs">[\s\S]{0,600}\{read && <ReadMark \/>\}\s*<\/p>/.test(cardSrc), true);
  check("r2 Read: the top row doesn't wrap; the volume gives way, Read doesn't", /\.al-meta \{[^}]*white-space: nowrap/.test(alBlock) && /\.al-meta-vol \{[^}]*text-overflow: ellipsis/.test(alBlock) && /\.al-read \{[^}]*flex: none/.test(alBlock), true);
  // 7. the search synopsis: from the article's own text, fetched on demand, shown on hover/focus or under the card on touch
  check("r2 synopsis: on each result while searching", /\{terms\.length > 0 && <Synopsis a=\{a\} terms=\{terms\} \/>\}/.test(land), true);
  check("r2 synopsis: the article's own text, fetched once on hover, focus or view", /loadArticleText\(a\.slug\)/.test(land) && /addEventListener\("pointerenter"/.test(land) && /addEventListener\("focusin"/.test(land) && /IntersectionObserver/.test(cardSrc.slice(0, 1) + land.slice(land.indexOf("function Synopsis"))), true);
  check("r2 synopsis: no match in the text says where it was found (title, series, theme, tradition, volume), never a made-up place", /Found in the title/.test(land) && /Found in the series name/.test(land) && !/Listed under/.test(land), true);
  check("r2 synopsis: a card already under the pointer starts its fetch", /li\.matches\(":hover"\)\) soon\(\)/.test(land), true);
  check("r2 synopsis: no AI, no API", /\/api\//.test(land.slice(land.indexOf("function Synopsis"), land.indexOf("function ArticleCard"))), false);
  check("r2 synopsis: over the painting with a mouse, under the summary on touch", /@media \(hover: hover\) \{[\s\S]{0,200}\.al-syn \{[\s\S]{0,120}position: absolute/.test(alBlock) && /\.group:hover \.al-syn, \.group:focus-within \.al-syn \{ opacity: 1/.test(alBlock), true);
  check("r2: reduced motion stills the fan, the panel and the synopsis", /prefers-reduced-motion: reduce\) \{[\s\S]*\.al-fan-card[\s\S]*\.al-about:not\(\[hidden\]\) \{ animation: none; \}/.test(alBlock), true);
  check("r2: Safari 15.6 (no :has, color-mix, lookbehind in the new code)", /:has\(|color-mix/.test(alBlock.replace(/\/\*[\s\S]*?\*\//g, "")) || /\(\?<[=!]/.test(readFileSync("src/lib/article-snippet.ts", "utf8")), false);

  // the snippet maker
  check("snippetTerms: lower case, accents off, no repeats", snippetTerms("  Love  LÖVE love "), ["love"]);
  check("articlePlainText: paragraphs a line, headings and figures out, entities decoded", articlePlainText('<h2 id="x">Heading here</h2><p>Bread is &quot;ordinary&quot;, yet it is everywhere around us.</p><figure><img src="a"><figcaption>A field ripe for the harvest.</figcaption></figure><p>Read the book itself, free: a link here and there.</p>'), 'Bread is "ordinary", yet it is everywhere around us.');
  check("sentences: a reference goes back to its sentence", sentences("The test is fruit. (Matthew 7:16) In the New Testament the test is love."), ["The test is fruit. (Matthew 7:16)", "In the New Testament the test is love."]);
  const sn = (t: string, q: string) => snippetFor(t, snippetTerms(q))?.parts.map((p) => (p.hit ? `[${p.t}]` : p.t)).join("") ?? null;
  check("snippetFor: the whole word marked", sn("He said it plainly. For God so loved the world.", "love"), "For God so [loved] the world.");
  check("snippetFor: a whole word beats a longer one", sn("A lovely day by the sea. Love is patient, love is kind.", "love"), "[Love] is patient, [love] is kind.");
  check("snippetFor: the sentence holding every word wins", sn("Bread falls from the sky. This study walks through bread and harvest together.", "bread harvest"), "This study walks through [bread] and [harvest] together.");
  check("snippetFor: accents ignored", sn("Zoë loved the river that ran past the house.", "zoe") === "[Zoë] loved the river that ran past the house.", true);
  check("snippetFor: nothing found, null", sn("Nothing to see in this one sentence.", "love"), null);
  const long = `${"Words before the place in a long sentence ".repeat(8)}where love comes in ${"and many more words after it to run on ".repeat(8)}.`;
  const cut = sn(long, "love")!;
  check("snippetFor: a long sentence cut around the match, … where cut", cut.length < 260 && cut.startsWith("\u2026") && cut.endsWith("\u2026") && cut.includes("[love]"), true);
  // the text files: one per built article, small, from its fullest depth
  {
    const idx = JSON.parse(readFileSync("public/articles/index.json", "utf8")) as ArticleSummary[];
    // exactly the published articles: none for one in review (its text isn't public yet)
    const pubSlugs = idx.filter((a) => a.status === "published").map((a) => a.slug).sort();
    const files = readdirSync("public/articles/text").map((f) => f.replace(/\.txt$/, "")).sort();
    check("text files: exactly the published articles", files, pubSlugs);
    check("text files: none for an article in review", idx.filter((a) => a.status !== "published" && existsSync(`public${articleTextHref(a.slug)}`)).map((a) => a.slug), []);
    check("both writers skip articles in review", /if \(article\.status !== "published"\) continue;/.test(readFileSync("scripts/build-articles.mts", "utf8")) && /if \(a\.status !== "published"\) continue;/.test(readFileSync("scripts/build-article-text.mts", "utf8")) && /rmSync\(path\.join\(OUT, "text"\)/.test(readFileSync("scripts/build-article-text.mts", "utf8")), true);
    const big = idx.filter((a) => existsSync(`public${articleTextHref(a.slug)}`) && statSync(`public${articleTextHref(a.slug)}`).size > 48_000).map((a) => a.slug);
    check("text files: each small (under 48 KB before compression)", big, []);
    const first = idx.filter((a) => a.status === "published")[0];
    const one = JSON.parse(readFileSync(`public/articles/${first.slug}.json`, "utf8")) as Article;
    check("text files: up to date with the built article", readFileSync(`public${articleTextHref(first.slug)}`, "utf8"), articleTextFile(one));
    check("build-articles writes them", /articleTextFile\(article\)/.test(readFileSync("scripts/build-articles.mts", "utf8")), true);
  }
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
