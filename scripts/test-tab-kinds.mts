/**
 * The tab row's kinds of tab (hub 531db170, src/lib/tab-kinds.ts): books, articles and Study lab pages in one list.
 * - each kind is told apart, and a page tab can never be read as a book (nor counted as one by older code);
 * - one tab per book / article / lab page / study path (tabId), and opening one again moves it, never adds a second;
 * - labels follow the open tabs; the limit drops the oldest;
 * - the pre-paint script in layout.tsx counts page tabs for the row's room but not as books read (the resume rule).
 *
 *   npx tsx scripts/test-tab-kinds.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanTabs, fallbackLabel, isBookTab, keepLabels, MAX_TABS, pageGroup, pageHref, pageTab, tabId, tabKind, validTab, withoutPageTabs, withTab, type TabState } from "../src/lib/tab-kinds";
import { SCRIPTURE_WORK_IDS, tabOnThisSite } from "../src/lib/catalog";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (a: unknown, b: unknown, msg: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

// kinds
eq(tabKind("bible/mat/5"), "book", "a book");
eq(tabKind("a:/articles/truth-1?depth=short"), "article", "an article");
eq(tabKind("p:/study-paths?path=x&day=3&view=day"), "lab", "a lab page");
eq(tabKind("f:/lab-secret/people"), "founder", "a founder-only page");
eq(tabKind("a:b/c/1"), "book", "no slash after the colon: not a page tab");
ok(isBookTab("tanakh/gen/1") && !isBookTab("p:/echoes"), "isBookTab");
eq(pageHref("a:/articles/x?depth=extensive"), "/articles/x?depth=extensive", "an article's address");
eq(pageHref("bible/mat/5"), "", "a book has no page address");

// pageTab
eq(pageTab("p", "/echoes"), "p:/echoes", "pageTab");
eq(pageTab("p", "/word-journeys?w=H157#top"), "p:/word-journeys?w=H157", "pageTab drops the #");
eq(pageTab("p", "https://evil.example/x"), null, "pageTab: paths only");
eq(pageTab("p", "//evil.example/x"), null, "pageTab: no protocol-relative address");

// only a path on this site (review, Dec 9): never one a browser reads as another site
for (const bad of ["a://evil.example/x", "p:/\\evil.example", "p:/x\\y", "f:/a b", "p:/x\ny", "a:javascript:alert(1)", "p:https://evil.example"])
  ok(!validTab(bad) && tabKind(bad) === "book" && pageHref(bad) === "", `rejected: ${JSON.stringify(bad)}`);
for (const good of ["a:/articles/x?depth=short", "p:/study-paths?path=a&day=2&view=day", "f:/lab-x/people/abraham", "bible/mat/5", "lit-x/y/3"])
  ok(validTab(good), `accepted: ${good}`);
eq(pageTab("p", "/\\evil.example"), null, "pageTab: no /\\");
eq(cleanTabs(["bible/mat/5", "a://evil", "a:/articles/x", "p:/echoes"]), ["bible/mat/5", "a:/articles/x", "p:/echoes"], "cleanTabs drops a bad page tab");
eq(cleanTabs(["bible/mat/5", "a:/articles/x", "p:/echoes", "f:/lab-x"], false), ["bible/mat/5"], "Library Across: books only");
eq(
  withoutPageTabs({ tabs: ["bible/mat/5", "a:/articles/x", "f:/lab-x"], tabsRecent: ["a:/articles/x", "bible/mat"], tabLabels: { "a:/articles/x": "X" }, theme: "dark" }),
  { tabs: ["bible/mat/5"], tabsRecent: ["bible/mat"], theme: "dark" },
  "settings sent to the other site: no page tabs, their ids or labels",
);
eq(fallbackLabel("p:/bad%E0%A4%A"), "Bad%E0%A4%A", "fallback label: a stray % doesn't throw");
eq(MAX_TABS, 60, "MAX_TABS");
ok(/slice\(0,\$\{JSON\.stringify\(MAX_TABS\)\}\)/.test(readFileSync(path.join(import.meta.dirname, "..", "src", "app", "layout.tsx"), "utf8")), "layout.tsx: the pre-paint script uses MAX_TABS");

// identity
eq(tabId("bible/mat/5"), "bible/mat", "a book's id");
eq(tabId("a:/articles/truth-1?depth=short"), tabId("a:/articles/truth-1?depth=extensive"), "one tab per article, any depth");
eq(tabId("p:/word-journeys?w=H157"), tabId("p:/word-journeys"), "one tab per lab page, any query");
eq(tabId("p:/echoes/"), "p:/echoes", "a trailing slash is the same page");
ok(tabId("p:/study-paths?path=a&day=1") !== tabId("p:/study-paths?path=b&day=1"), "one tab per study path");
eq(tabId("p:/study-paths?path=a&day=1&view=day"), tabId("p:/study-paths?day=9&path=a"), "a study path's tab, any day");
ok(tabId("p:/study-lab") !== tabId("f:/study-lab"), "a founder-only tab is its own");

// groups and names
eq(pageGroup("a:/articles/x").name, "Articles", "articles' group");
eq(pageGroup("p:/echoes").name, "Study lab", "lab group");
eq(pageGroup("f:/lab-secret").name, "Study lab", "founder pages are in the lab group");
eq(fallbackLabel("p:/daily-life?x=1"), "Daily life", "fallback label");
eq(fallbackLabel("a:/articles/x"), "Article", "fallback label, article");

// withTab
const empty: TabState = { tabs: [], tabsRecent: [], tabLabels: {} };
let s = withTab(empty, "bible/mat/5", 60)!;
s = withTab(s, "a:/articles/truth-1?depth=short", 60, "Truth Pt 1")!;
s = withTab(s, "p:/study-paths?path=a&day=2&view=day", 60, "Path A · Day 2")!;
eq(s.tabs, ["bible/mat/5", "a:/articles/truth-1?depth=short", "p:/study-paths?path=a&day=2&view=day"], "three kinds in one row");
eq(s.tabsRecent, ["p:/study-paths?path=a", "a:/articles/truth-1", "bible/mat"], "most recent first, by id");
s = withTab(s, "a:/articles/truth-1?depth=extensive", 60, "Truth Pt 1")!;
eq(s.tabs[1], "a:/articles/truth-1?depth=extensive", "an article's tab moves to the new depth in place");
eq(s.tabs.length, 3, "no second tab for the same article");
s = withTab(s, "p:/study-paths?path=a&day=3&view=day", 60, "Path A · Day 3")!;
eq(s.tabLabels["p:/study-paths?path=a"], "Path A · Day 3", "the label follows");
s = withTab(s, "p:/study-paths?path=b&day=1", 60, "Path B")!;
eq(s.tabs.length, 4, "a second study path gets its own tab");
s = withTab(s, "bible/mat/6", 60)!;
eq(s.tabs[0], "bible/mat/6", "a book's tab moves to the new chapter");
eq(withTab(s, "bible/mat/6", 60), null, "nothing new: nothing saved");
eq(withTab(s, "p:/study-paths?path=b&day=1", 60, "Path B")?.tabsRecent[0], "p:/study-paths?path=b", "an older tab opened again: only the recent list changes");
const full = withTab({ tabs: ["bible/mat/1", "a:/articles/x"], tabsRecent: [], tabLabels: { "a:/articles/x": "X" } }, "p:/echoes", 2, "Echoes")!;
eq(full.tabs, ["a:/articles/x", "p:/echoes"], "past the limit the oldest goes");
const trimmed = withTab({ tabs: ["a:/articles/x", "p:/echoes"], tabsRecent: [], tabLabels: { "a:/articles/x": "X", "p:/echoes": "Echoes" } }, "bible/mat/1", 2)!;
eq(trimmed.tabLabels, { "p:/echoes": "Echoes" }, "a dropped tab's label goes with it");
eq(keepLabels(["p:/echoes?q=1"], { "p:/echoes": "Echoes", "a:/articles/gone": "Gone" }), { "p:/echoes": "Echoes" }, "keepLabels");

// older code (and the Library site) never takes a page tab for a book: the part before the first "/" isn't a work
for (const t of ["a:/articles/x", "p:/study-lab", "f:/lab-secret/people"]) {
  const work = t.split("/")[0];
  ok(!SCRIPTURE_WORK_IDS.includes(work), `${t}: not a scripture work`);
  ok(!tabOnThisSite(work), `${t}: the old book filter on Verses Across skips it`);
}

// the pre-paint script (layout.tsx): page tabs count for the row's room, only books for the resume rule
const layout = readFileSync(path.join(import.meta.dirname, "..", "src", "app", "layout.tsx"), "utf8");
const m = /var S=\$\{JSON\.stringify\(SCRIPTURE_WORK_IDS\)\},lib=\$\{[^}]+\},(n=0,m=0;for\(.*?\})var D=document\.documentElement;if\(n\+m>1\)/.exec(layout);
ok(!!m, "layout.tsx: the counting loop is where it was");
if (m) {
  const loop = m[1].replace(/\\\\/g, "\\");
  const count = (tabs: string[], lib: boolean) =>
    new Function("t", "S", "lib", `var ${loop};return [n,m];`)(tabs, SCRIPTURE_WORK_IDS, lib) as [number, number];
  eq(count(["bible/mat/5", "a:/articles/x", "p:/echoes"], false), [1, 2], "Verses Across: 1 book, 2 pages");
  eq(count(["a:/articles/x", "p:/echoes"], true), [0, 0], "Library Across: page tabs never count");
  eq(count(["bible/mat/5", "tanakh/gen/1"], false), [2, 0], "books as before");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
