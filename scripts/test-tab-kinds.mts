/**
 * Tabs, books only again, and the Articles | Study lab switcher (hub 531db170):
 * - the article / lab tabs saved by the Dec 9 build ("a:/…", "p:/…", "f:/…") are dropped from the settings when they
 *   load, never sent to Library Across, and never counted by the pre-paint script in layout.tsx;
 * - each section tab remembers the last page seen there (lib/section-last.ts): only paths on this site, an article for
 *   Articles, founder-only lab pages only on a founder's device; the section you're in goes to its landing page;
 * - which links open in the study tab or the reader's tab.
 *
 *   npx tsx scripts/test-tab-kinds.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanTabs, isBookTab, MAX_TABS, withoutPageTabs } from "../src/lib/tab-kinds";
import { cleanLast, GRADUATING, isReaderPath, isStudyPath, LANDING, safePath, sectionHref, withSpot, type SectionLast } from "../src/lib/section-last";
import { GRADUATING_PAGES } from "../src/lib/private-lab";
import { siteWindowName } from "../src/lib/browser-tabs";
import { studyTabName } from "../src/components/link-targets";
import { PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { SCRIPTURE_WORK_IDS } from "../src/lib/catalog";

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
const root = path.join(import.meta.dirname, "..");
const src = (f: string) => readFileSync(path.join(root, f), "utf8");

/* ---------- the old page tabs go ---------- */
const saved = ["bible/mat/5", "a:/articles/truth-1?depth=short", "p:/study-paths?path=a&day=2", "f:/lab-x/people", "a://evil", "tanakh/gen/1"];
eq(cleanTabs(saved), ["bible/mat/5", "tanakh/gen/1"], "books only after loading");
eq(cleanTabs(["bible/mat", "a:/articles/x", "p:/echoes"]), ["bible/mat"], "recent ids: books only");
ok(isBookTab("lit-x/y/3") && !isBookTab("p:/echoes"), "isBookTab");
eq(
  withoutPageTabs({ tabs: ["bible/mat/5", "a:/articles/x", "f:/lab-x"], tabsRecent: ["a:/articles/x", "bible/mat"], tabLabels: { "a:/articles/x": "X" }, theme: "dark" }),
  { tabs: ["bible/mat/5"], tabsRecent: ["bible/mat"], theme: "dark" },
  "settings sent to the other site: no page tabs, their ids or names",
);
eq(MAX_TABS, 60, "MAX_TABS");
const settings = src("src/lib/settings.ts");
ok(/tabs: Array\.isArray\(p\.tabs\) \? cleanTabs\(/.test(settings) && /tabsRecent: Array\.isArray\(p\.tabsRecent\) \? cleanTabs\(/.test(settings), "settings.ts: tabs and tabsRecent cleaned on load");
ok(!/tabLabels:/.test(settings) && /pageTabsStale/.test(settings), "settings.ts: tabLabels gone, and old page tabs saved away at once");
ok(/settingsWithoutPageTabs/.test(src("src/components/domain-move.tsx")), "domain-move.tsx strips page tabs");
const fb = src("src/lib/feedback.ts");
ok(/"tabLabels"/.test(fb) && /startsWith\("f:"\)/.test(fb) && !/section-last|va-section-last/.test(fb), "feedback: no old page tab names, no founder tabs, no section record");
ok(!/va-section-last/.test(src("src/components/domain-move.tsx")), "the section record is never forwarded");

// the pre-paint script: books only, page tabs never counted (on either site)
const layout = src("src/app/layout.tsx");
ok(/slice\(0,\$\{JSON\.stringify\(MAX_TABS\)\}\)/.test(layout), "layout.tsx: the pre-paint script uses MAX_TABS");
const m = /lib=\$\{[^}]+\},(n=0;for\(.*?n\+\+;)var D=document\.documentElement;if\(n>1\)/.exec(layout);
ok(!!m, "layout.tsx: the counting loop is where it was");
if (m) {
  const count = (tabs: string[], lib: boolean) => new Function("t", "S", "lib", `var ${m[1]}return n;`)(tabs, SCRIPTURE_WORK_IDS, lib) as number;
  eq(count(["bible/mat/5", "a:/articles/x", "p:/echoes"], false), 1, "Verses Across: page tabs aren't books");
  eq(count(["a:/articles/x", "p:/echoes", "lit-x/y/1"], true), 1, "Library Across: nor there");
  eq(count(["bible/mat/5", "tanakh/gen/1"], false), 2, "books as before");
}

/* ---------- the section tabs ---------- */
for (const bad of ["//evil.example/x", "/\\evil.example", "/x\\y", "/a b", "/x\ny", "javascript:alert(1)", "https://evil.example", "", "x"])
  ok(!safePath(bad), `not a path here: ${JSON.stringify(bad)}`);
ok(safePath("/study-paths?path=a&day=2&view=day") && safePath("/articles/x?depth=short"), "paths here");

let last: SectionLast = {};
last = withSpot(last, "articles", "/articles/truth-1?depth=short#top", 1);
eq(last.articles, { href: "/articles/truth-1?depth=short", at: 1 }, "an article remembered (without the #)");
eq(withSpot(last, "articles", "/echoes", 2), last, "the Articles tab keeps articles only");
eq(withSpot(last, "lab", "/articles/x", 2), last, "the Study lab tab keeps no article");
eq(withSpot(last, "lab", "//evil.example", 2), last, "nor another site");
last = withSpot(last, "lab", "/study-paths?path=a&day=3&view=day", 3);
eq(withSpot(last, "lab", "/study-paths?path=a&day=3&view=day", 9), last, "the same page again: nothing saved");

eq(sectionHref("lab", "articles", last, false), "/study-paths?path=a&day=3&view=day", "from an article: the Study lab tab goes back to the study path's day");
eq(sectionHref("articles", "lab", last, false), "/articles/truth-1?depth=short", "from the lab: the Articles tab goes back to the article");
eq(sectionHref("articles", "articles", last, false), LANDING.articles, "the section you're in: its landing page");
eq(sectionHref("lab", "lab", last, true), LANDING.lab, "the lab you're in: /study-lab");
eq(sectionHref("articles", "lab", {}, false), "/articles", "nothing seen: the landing page");
eq(sectionHref("lab", "articles", {}, true), "/study-lab", "nothing seen: the lab's landing page");

const withF = withSpot(last, "founder", "/lab-x/people", 4);
eq(sectionHref("lab", "articles", withF, false), "/study-paths?path=a&day=3&view=day", "a founder page: not on another device");
eq(sectionHref("lab", "articles", withF, true), "/lab-x/people", "a founder's device: the founder page, seen last");
eq(sectionHref("lab", "articles", withSpot(withF, "lab", "/echoes", 5), true), "/echoes", "a public page seen after it wins");

eq(
  cleanLast({ articles: { href: "/echoes", at: 1 }, lab: { href: "//evil", at: 1 }, founder: { href: "/lab-x", at: "1" }, junk: { href: "/x", at: 1 } }),
  {},
  "stored nonsense dropped",
);
eq(cleanLast({ lab: { href: "/echoes?x=1", at: 2 } }), { lab: { href: "/echoes?x=1", at: 2 } }, "stored record kept");
eq(cleanLast("nope"), {}, "not an object");

/* ---------- which browser tab ---------- */
const labPaths = PUBLIC_LAB_PAGES.map((p) => p.href);
for (const p of ["/articles", "/articles/truth-1", "/study-lab", "/study-paths", "/echoes", "/word-journeys/", "/commentary", "/pop-culture-bible/god-helps", "/themes", "/themes/forgiveness"]) ok(isStudyPath(p, labPaths), `study tab: ${p}`);
for (const p of ["/", "/read/bible/mat/5", "/themesx", "/themes/a/b", "/articlesx", "/about"]) ok(!isStudyPath(p, labPaths), `not the study tab: ${p}`);
ok(isReaderPath("/read/bible/mat/5") && isReaderPath("/read") && isReaderPath("/") && !isReaderPath("/reading") && !isReaderPath("/articles"), "reader paths");
eq([...GRADUATING].sort(), GRADUATING_PAGES.map((p) => p.href).sort(), "section-last GRADUATING = private-lab GRADUATING_PAGES");
for (const h of GRADUATING) ok(isStudyPath(h, labPaths), `study tab: graduating ${h}`);
eq(siteWindowName("www.versesacross.com"), "site-versesacross.com", "the reader's tab: the name DomainMove gives it");
const shell = src("src/components/app-shell.tsx");
ok(/useLinkTargets\(toStudy/.test(shell) && !/nameWindow/.test(shell), "the reader: study links to the study tab; the reader's tab keeps the site's name");
const dm = src("src/components/domain-move.tsx");
ok(/window\.name = siteWindowName\(window\.location\.host\)/.test(dm) && /window\.open\("", siteWindowName\(/.test(dm), "DomainMove names tabs with the shared helper");
ok(!/va-verses|va-reader/.test(src("src/components/article-reader.tsx") + src("src/components/article-study.tsx") + src("src/components/ref-link.tsx")), "verse links: the one reader target, no other tab names");
const bt = src("src/lib/browser-tabs.ts");
ok(/display-mode: standalone/.test(bt) && /readerTarget\(\): string \| null \{\n\s*return standalone\(\) \? null/.test(bt) && /studyTarget\(\): string \| null \{\n\s*return standalone\(\) \? null/.test(bt), "installed app: no targets");
ok(/useLinkTargets\(toReader/.test(src("src/components/section-tabs.tsx")), "article and lab pages: reader links to the reader's tab");
ok(!/noopener/.test(src("src/components/link-targets.ts").replace(/No rel=noopener[^.]*\./, "")), "no noopener (it would stop the named tab being reused)");
ok(!/from "[^"]*private-lab"/.test(src("src/lib/section-last.ts")) && !/lab-2bv/.test(src("src/lib/section-last.ts")), "the reader's bundle never imports the private lab's address");

// which name a tab takes when a study page asks to be the study tab (link-targets.ts studyTabName; Fable, Dec 24: a study
// page opened straight into a fresh tab carried the site's name from DomainMove, so its verse links replaced it)
{
  const H = "versesacross.com";
  const SITE = siteWindowName(H);
  for (const p of ["/articles", "/articles/truth-1", "/study-lab", "/echoes", "/themes", "/themes/forgiveness", "/pop-culture-bible/god-helps"]) {
    eq(studyTabName(SITE, "va-study", H, p, false), "va-study", `study tab: ${p} takes over the site-named tab`);
    eq(studyTabName("", "va-study", H, p, false), "va-study", `study tab: ${p} names an unnamed tab`);
    eq(studyTabName("va-study", "va-study", H, p, false), null, `study tab: ${p} leaves the study tab as it is`);
    eq(studyTabName(SITE, "va-study", H, p, true), null, `study tab: ${p} in the installed app: one window, no renaming`);
    eq(studyTabName("other-name", "va-study", H, p, false), null, `study tab: ${p} leaves a name given elsewhere`);
  }
  for (const p of ["/", "/read/bible/jhn/3", "/about", "/themesx"]) eq(studyTabName(SITE, "va-study", H, p, false), null, `the reader keeps its name: ${p}`);
  eq(studyTabName(siteWindowName("libraryacross.com"), "va-study", H, "/articles", false), null, "the other site's name is left be");
  ok(/nameWindow\(STUDY_WINDOW\)/.test(src("src/components/section-tabs.tsx")) && /nameWindow\(STUDY_WINDOW\)/.test(src("src/components/themes-list.tsx")), "Articles, the Study lab and Themes all ask through nameWindow");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
