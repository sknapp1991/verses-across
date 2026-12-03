// Checks for src/lib/article-ui.ts (the article page's paging, hide-on-scroll bar and PDF choice) and
// src/lib/article-reading.ts (read state, series progress, Up next, resume, Aa, Start here).
// Run: npx tsx scripts/test-articles.mts
import { readFileSync } from "node:fs";
import { BAR_DOWN_TOLERANCE, BAR_TOP_ZONE, nextBarState, pageOf, pdfAsksAboutAnswers, type BarState } from "../src/lib/article-ui";
import {
  allSeries, cleanType, DEFAULT_TYPE, findQuote, hookOf, isRead, markId, pdfMineLabel, RESUME_MAX_AGE, resumeId, resumeTarget, seriesKey, seriesLine, seriesOf, seriesProgress, startHere, upNext, withRead, withSpot,
} from "../src/lib/article-reading";
import { coverColours, coverSvg, TRADITION_COLOURS } from "../src/lib/article-cover";
import { START_HERE, START_HERE_NOTE } from "../src/lib/articles-start-here";
import type { ArticleSummary } from "../src/lib/articles";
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

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
