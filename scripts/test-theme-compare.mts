/**
 * Compare on a theme (src/lib/theme-compare.ts): the ?with= address, row pairing, the side-by-side address, the
 * reverse index the verse menu reads (public/themes/refs.json), a verse's lighting, and a tradition's own page on a
 * theme (grouping by shelf, catalog order, which traditions get one). Run: npx tsx scripts/test-theme-compare.mts
 */
import { readFileSync } from "node:fs";
import { booksOfWork, catalog, findBook, sideOfWork } from "../src/lib/catalog";
import {
  COMPARE_ROWS,
  DEEP_MIN,
  MAX_COMPARE,
  chapterRefOf,
  chosenRows,
  deepDiveHref,
  groupByShelf,
  hasDeepDive,
  pairRows,
  parseSideBySide,
  parseSideRef,
  parseWith,
  sideBySideHref,
  themeCompareHref,
  themesForVerse,
  toggleWith,
  verseIndexFor,
  writeWith,
} from "../src/lib/theme-compare";
import type { Theme, ThemeSummary } from "../src/lib/themes";

let passed = 0;
let failed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

/* ---- ?with= ---- */
const AV = ["buddhism", "christianity", "hinduism", "islam", "judaism"];
check("with: none", parseWith("", AV), []);
check("with: two, in order", parseWith("?with=hinduism,christianity", AV), ["hinduism", "christianity"]);
check("with: no leading ?", parseWith("with=islam", AV), ["islam"]);
check("with: unknown and repeats dropped", parseWith("?with=christianity,nope,christianity,islam", AV), ["christianity", "islam"]);
check("with: at most 3", parseWith("?with=buddhism,christianity,hinduism,islam", AV), ["buddhism", "christianity", "hinduism"]);
check("with: case and spaces", parseWith("?with=%20Christianity%20,ISLAM", AV), ["christianity", "islam"]);
check("with: encoded comma", parseWith("?with=christianity%2Cislam", AV), ["christianity", "islam"]);
check("with: other params ignored", parseWith("?x=1&with=judaism&y=2", AV), ["judaism"]);
check("write: set, commas plain", writeWith("", ["christianity", "hinduism"]), "?with=christianity,hinduism");
check("write: others kept", writeWith("?x=1", ["islam"]), "?x=1&with=islam");
check("write: cleared", writeWith("?with=islam", []), "");
check("write: cleared, others kept", writeWith("?x=1&with=islam", []), "?x=1");
check("write then parse round-trips", parseWith(writeWith("?q=a", ["judaism", "islam"]), AV), ["judaism", "islam"]);
check("toggle: on", toggleWith(["a"], "b"), ["a", "b"]);
check("toggle: off", toggleWith(["a", "b"], "a"), ["b"]);
check("toggle: past the limit the first gives way", toggleWith(["a", "b", "c"], "d"), ["b", "c", "d"]);
check("limit is 3", MAX_COMPARE, 3);
check("compare href: two", themeCompareHref("forgiveness", ["christianity", "islam"]), "/themes/forgiveness?with=christianity,islam");
check("compare href: one goes to the control", themeCompareHref("forgiveness", ["islam"]), "/themes/forgiveness?with=islam#th-compare");
check("compare href: none", themeCompareHref("forgiveness", []), "/themes/forgiveness");

/* ---- rows ---- */
const TR = [
  { id: "a", name: "A", passages: [1, 2, 3] },
  { id: "b", name: "B", passages: [10] },
  { id: "c", name: "C", passages: [20, 21] },
];
const rows = pairRows(TR, ["c", "a"]);
check("rows: as many as the longest", rows.length, 3);
check("rows: chosen order, 1st with 1st", rows[0].map((c) => [c.trad, c.passage]), [["c", 20], ["a", 1]]);
check("rows: a shorter tradition's cell is empty", rows[2].map((c) => c.passage), [null, 3]);
check("rows: unknown tradition skipped", pairRows(TR, ["zz", "b"]).map((r) => r.map((c) => c.trad)), [["b"]]);
check("rows: none chosen, none", pairRows(TR, []).length, 0);
check("rows shown at first", COMPARE_ROWS, 3);

/* ---- chosen classics lead the rows (data/themes-curation.json pins, Dec 28) ---- */
const C = (ref: string, chosen?: boolean) => (chosen ? { ref, chosen: true as const } : { ref });
const CT = [
  { id: "a", name: "A", passages: [C("a1", true), C("a2", true), C("a3")] },
  { id: "b", name: "B", passages: [C("b1", true), C("b2")] },
  { id: "c", name: "C", passages: [C("c1"), C("c2")] },
];
check("chosen rows: both chosen in row 1 only", chosenRows(pairRows(CT, ["a", "b"])), { all: 1, some: 2 });
check("chosen rows: none when one tradition has none", chosenRows(pairRows(CT, ["a", "c"])), { all: 0, some: 2 });
check("chosen rows: an empty cell doesn't count as chosen", chosenRows(pairRows([CT[0], { id: "d", name: "D", passages: [C("d1", true)] }], ["a", "d"])), { all: 1, some: 2 });
check("chosen rows: no rows", chosenRows(pairRows(CT, [])), { all: 0, some: 0 });
{
  // the real files: on the golden rule, row 1 pairs each tradition's chosen classic
  const gr = JSON.parse(readFileSync("public/themes/golden-rule.json", "utf8")) as Theme;
  const r1 = pairRows(gr.traditions, ["christianity", "judaism", "confucianism"])[0];
  check("golden rule row 1: the classics", r1.map((c) => c.passage?.ref), ["bible/mat/7:12", "talmud/shabbat/31:6", "analects/analects/15:23"]);
  check("golden rule row 1: all chosen", r1.every((c) => c.passage?.chosen === true), true);
  const fl = JSON.parse(readFileSync("public/themes/flood.json", "utf8")) as Theme;
  check("flood: rows 1-2 chosen for Christianity and the Ancient Near East (Gilgamesh XI)", chosenRows(pairRows(fl.traditions, ["christianity", "ancient-near-east"])).all, 2);
}

/* ---- side by side ---- */
check("href: two refs, slashes and colon readable", sideBySideHref(["bible/mat/6:14", "dhammapada/dhp/1:5"], "forgiveness"), "/side-by-side?a=bible/mat/6:14&b=dhammapada/dhp/1:5&theme=forgiveness");
check("href: at most three", sideBySideHref(["bible/mat/6:14", "bible/mat/6:15", "bible/mat/6:16", "bible/mat/6:17"]).split("&").length, 3);
const ps = parseSideBySide({ a: "bible/mat/6:14", b: "dhammapada/dhp/1:5", theme: "forgiveness" });
check("parse: two good refs", ps?.refs.map((r) => [r.work, r.book, r.chapter, r.verse, r.trad]), [["bible", "mat", 6, "14", "christianity"], ["dhammapada", "dhp", 1, "5", "buddhism"]]);
check("parse: theme kept", ps?.theme, "forgiveness");
check("parse: label", ps?.refs[0].label, "Matthew 6:14");
check("parse: one good ref is not enough", parseSideBySide({ a: "bible/mat/6:14", b: "bible/nope/1:1" }), null);
check("parse: a chapter out of range is dropped", parseSideRef("bible/mat/29:1"), null);
check("parse: odd input", [parseSideRef("../etc/passwd"), parseSideRef("bible/mat/x:1"), parseSideRef("")], [null, null, null]);
check("parse: no verse is fine (a column moved on)", parseSideRef("bible/mat/7")?.verse, undefined);
check("parse: a lettered verse", parseSideRef("edda/poetic-edda/21:18a")?.verse ?? "(edda not in catalog)", findBook("edda", "poetic-edda") ? "18a" : "(edda not in catalog)");
check("parse: odd theme id dropped", parseSideBySide({ a: "bible/mat/6:14", b: "bible/mat/6:15", theme: "<x>" })?.theme, undefined);
check("parse: arrays take the first", parseSideBySide({ a: ["bible/mat/6:14", "x"], b: "bible/mat/6:15" })?.refs.length, 2);
check("chapter ref", chapterRefOf({ work: "bible", book: "mat", chapter: 7 }), "bible/mat/7");
// a side-by-side address survives a round trip
const rt = sideBySideHref(["bible/mat/6:14", "dhammapada/dhp/1:5"], "forgiveness");
const q = Object.fromEntries(new URLSearchParams(rt.split("?")[1]));
check("href → parse round-trips", parseSideBySide(q)?.refs.map((r) => r.ref), ["bible/mat/6:14", "dhammapada/dhp/1:5"]);

/* ---- lighting a verse ---- */
const VS = [{ v: "1" }, { v: "2", to: "4" }, { v: "3", cont: "1:2" }, { v: "5" }, { v: "6a" }, { v: "6b" }];
check("verse: itself", verseIndexFor(VS, "5"), 3);
check("verse: inside a range", verseIndexFor(VS, "3"), 1);
check("verse: a continuation slot isn't lit", verseIndexFor(VS, "3") !== 2, true);
check("verse: letter", verseIndexFor(VS, "6b"), 5);
check("verse: number of a lettered verse", verseIndexFor(VS, "6"), 4);
check("verse: missing", verseIndexFor(VS, "9"), -1);

/* ---- the reverse index (refs.json) and the verse menu ---- */
const index = JSON.parse(readFileSync("public/themes/index.json", "utf8")) as ThemeSummary[];
const refs = JSON.parse(readFileSync("public/themes/refs.json", "utf8")) as Record<string, string[]>;
let missing = 0;
let tradMismatch = 0;
let deepCount = 0;
let groupLost = 0;
let orderBad = 0;
for (const s of index) {
  const t = JSON.parse(readFileSync(`public/themes/${s.id}.json`, "utf8")) as Theme;
  for (const tr of t.traditions) {
    for (const p of tr.passages) {
      if (!(refs[p.ref] ?? []).includes(t.id)) missing++;
      // the verse menu preselects the verse's tradition by its book's shelf: it must be the theme's tradition id
      const [w, b] = p.ref.split("/");
      if (findBook(w, b)?.religion.id !== tr.id) tradMismatch++;
    }
    if (hasDeepDive(tr.passages.length)) {
      deepCount++;
      const g = groupByShelf(tr.passages);
      const flat = g.flatMap((x) => x.books.flatMap((bk) => bk.passages.map((p) => p.ref)));
      if (flat.length !== tr.passages.length || new Set(flat).size !== new Set(tr.passages.map((p) => p.ref)).size) groupLost++;
      // groups never repeat (one shelf, one group)
      if (new Set(g.map((x) => x.id)).size !== g.length) orderBad++;
    }
  }
}
check("refs.json: every theme passage is in the reverse index under its theme", missing, 0);
check("every passage's book sits under its theme tradition (the verse menu's preselect)", tradMismatch, 0);
check("tradition pages: grouping keeps every passage once", groupLost, 0);
check("tradition pages: a shelf is one group", orderBad, 0);
check("tradition pages: some exist", deepCount > 100, true);
const anyRef = Object.keys(refs).find((r) => r.indexOf("bible/") === 0)!;
const vt = themesForVerse(refs, anyRef, index);
check("verse menu: a Bible verse's themes, Christianity chosen", vt.length > 0 && vt.every((x) => x.href.indexOf("?with=christianity#th-compare") > 0), true);
check("verse menu: a verse on no theme shows nothing", themesForVerse(refs, "bible/gen/999:1", index), []);
check("verse menu: unknown theme ids left out", themesForVerse({ "bible/mat/6:14": ["nope"] }, "bible/mat/6:14", index), []);

/* ---- a tradition's page: grouping and order ---- */
check("deep dive from 3 passages", [hasDeepDive(2), hasDeepDive(DEEP_MIN), hasDeepDive(8)], [false, true, true]);
check("deep dive href", deepDiveHref("forgiveness", "christianity"), "/themes/forgiveness/christianity");
// Old Testament before New, Genesis before Psalms, chapter then verse; a book's passages together
const G = groupByShelf([
  { ref: "bible/mat/18:22" },
  { ref: "bible/psa/103:12" },
  { ref: "bible/gen/50:17" },
  { ref: "bible/mat/6:14" },
  { ref: "bible/col/3:13" },
  { ref: "bible/psa/32:1" },
]);
check("group: shelves in catalog order", G.map((g) => g.name), ["Old Testament", "New Testament"]);
check("group: books in canon order", G.map((g) => g.books.map((b) => b.book)), [["gen", "psa"], ["mat", "col"]]);
check("group: passages in reading order", G[0].books[1].passages.map((p) => p.ref), ["bible/psa/32:1", "bible/psa/103:12"]);
check("group: Matthew's two together", G[1].books[0].passages.map((p) => p.ref), ["bible/mat/6:14", "bible/mat/18:22"]);
check("group: book names", G[1].books.map((b) => b.name), [findBook("bible", "mat")?.name, findBook("bible", "col")?.name]);
check("group: an unknown book goes last, on its own", groupByShelf([{ ref: "zzz/q/1:1" }, { ref: "bible/gen/1:1" }]).map((g) => g.id), [findBook("bible", "gen")!.collection.id, "other"]);
check("group: verse 10 after verse 9", groupByShelf([{ ref: "bible/gen/1:10" }, { ref: "bible/gen/1:9" }])[0].books[0].passages.map((p) => p.ref), ["bible/gen/1:9", "bible/gen/1:10"]);
// the shelf note is the catalog's own (no new wording here)
const shelf = catalog.religions.flatMap((r) => r.collections).find((c) => c.id === G[0].id);
check("group: note is the catalog's", G[0].about, shelf?.about);
// sanity: catalog order agrees with the reader's book order within a work
const genIx = booksOfWork("bible").findIndex((b) => b.id === "gen");
const psaIx = booksOfWork("bible").findIndex((b) => b.id === "psa");
check("catalog order agrees with the reader's", genIx < psaIx, true);

// every shelf group of a tradition's page is that tradition's own (no other faith's book slips in)
let foreign = 0;
for (const s of index) {
  if ((s.side ?? "scriptures") !== "scriptures") continue;
  const t = JSON.parse(readFileSync(`public/themes/${s.id}.json`, "utf8")) as Theme;
  for (const tr of t.traditions)
    for (const g of groupByShelf(tr.passages))
      for (const bk of g.books) if (findBook(bk.work, bk.book)?.religion.id !== tr.id) foreign++;
}
check("tradition pages: every group's books belong to the tradition", foreign, 0);

// a Library book (psychology) beside a scripture: parsed here, its text loads from Library Across (chapter-store.ts)
const psy = index.filter((x) => (x.side ?? "scriptures") === "scriptures").flatMap((x) => (JSON.parse(readFileSync(`public/themes/${x.id}.json`, "utf8")) as Theme).traditions.filter((tr) => tr.id === "psychology").flatMap((tr) => tr.passages.map((p) => p.ref)))[0];
if (psy) {
  const mixed = parseSideBySide({ a: "bible/mat/6:14", b: psy });
  check("side by side: a Library book beside a scripture parses", mixed?.refs.map((r) => r.trad), ["christianity", "psychology"]);
  check("side by side: that book is on the other site", sideOfWork(mixed!.refs[1].work), "library");
}

/* ---- the tradition pages' build list: the page module's own generateStaticParams (next build can't be run here) ---- */
// ([id] has no layout, so the page must give both segments itself: a parent's params never reach it)
const page = await import("../src/app/themes/[id]/[tradition]/page");
const params = (await page.generateStaticParams()) as { id: string; tradition: string }[];
let expected = 0;
for (const s of index) {
  if ((s.side ?? "scriptures") !== "scriptures") continue;
  const t = JSON.parse(readFileSync(`public/themes/${s.id}.json`, "utf8")) as Theme;
  expected += t.traditions.filter((tr) => hasDeepDive(tr.passages.length)).length;
}
check("page params: one per scripture theme x tradition with 3+ passages", params.length, expected);
check("page params: a few hundred", params.length > 500, true);
check("page params: both segments", params.every((p) => !!p.id && !!p.tradition), true);
check("page params: forgiveness/christianity is built", params.some((p) => p.id === "forgiveness" && p.tradition === "christianity"), true);
check("page params: no Library theme", params.some((p) => (index.find((s) => s.id === p.id)?.side ?? "scriptures") !== "scriptures"), false);
check("page: unknown addresses 404", page.dynamicParams, false);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
