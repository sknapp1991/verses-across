// Checks for the Home makeover (src/components/home-page.tsx; my brother, hub af30dc19), on the source: the "Go deeper"
// strip (Articles, Study lab, Themes; each with a painting that exists in public/ and one plain line), no separate
// Themes or Articles tile beside it, and every way in Home had before the makeover still there. The hydrated page (heights,
// screenshots, hydration, 44px targets) is scripts/preview-home.mts.
//   npx tsx scripts/test-home.mts
import { existsSync, readFileSync } from "node:fs";

const src = readFileSync("src/components/home-page.tsx", "utf8");
const css = readFileSync("src/app/globals.css", "utf8");
let pass = 0;
let fail = 0;
const ok = (c: boolean, what: string) => {
  if (c) pass++;
  else {
    fail++;
    console.log("FAIL", what);
  }
};

// the strip: three cards in this order, each painting on disk, each with a line
const block = /export const GO_DEEPER[^=]*=\s*\[([\s\S]*?)\n\];/.exec(src)?.[1] ?? "";
const cards = [...block.matchAll(/\{ href: "([^"]+)", title: "([^"]+)", line: "([^"]+)", img: "([^"]+)"/g)].map((m) => ({ href: m[1], title: m[2], line: m[3], img: m[4] }));
ok(cards.map((c) => c.href).join() === "/articles,/study-lab,/themes", `Go deeper: Articles, Study lab, Themes (got ${cards.map((c) => c.href).join()})`);
for (const c of cards) {
  ok(existsSync(`public${c.img}`), `${c.title}: its painting ${c.img} exists`);
  ok(c.line.length > 10 && c.line.length <= 80, `${c.title}: one plain line (${c.line.length} characters)`);
}
ok(/id="home-deeper"/.test(src) && /<GoDeeper \/>/.test(src), "the strip is on Home, with its heading");
// it replaced the Themes and Articles tiles: no other link to them on Verses Across's Home (Library Across keeps a Themes row)
ok(!/<Tile[^>]*title="Themes"/.test(src), "no separate Themes tile");
ok(!/<Tile[^>]*title="Articles"/.test(src), "no separate Articles tile");
ok((src.match(/href="\/articles"/g) ?? []).length === 0, "no stray /articles link outside the strip");
{
  const at = src.indexOf('title={t("home.themes")} href="/themes#library"');
  ok(at > 0 && src.lastIndexOf("{library && (", at) > at - 160, "Library Across: Themes stays, as a row");
}
ok(/\{!library && <GoDeeper \/>\}/.test(src), "the strip only on Verses Across (no Articles or Study lab on Library Across)");

// nothing dropped: everything Home had before the makeover
const keep: [RegExp, string][] = [
  [/<TodayCard /, "the Today card (verse of the day, Continue / Start reading, plan step, week dots)"],
  [/<ModeSwitch \/>/, "the Simple | Advanced switch"],
  [/<SimpleHeadsUp /, "Simple mode's one-time note"],
  [/<ScripturesCard \/>/, "the My scriptures card"],
  [/<SimpleGroupCard \/>/, "Simple's group card"],
  [/<GroupsTile \/>/, "the Study groups tile"],
  [/<SuggestionsTile /, "Suggestions"],
  [/<ExploreRow \/>/, "the Explore row"],
  [/openPanel\("plans"\)/, "pick a reading plan"],
  // (the words come from the interface language now, i18n/strings/home.ts: home.nextUp, home.readNext)
  [/t\("home\.nextUp"/, "next chapter"],
  [/title=\{t\("home\.readNext"\)\}/, "Library Across's what to read next"],
  [/href=\{DIRECTORY_PATH\}/, "All scriptures"],
  [/href="\/bible-history"/, "How the Bible came to be"],
  [/href="\/differences"/, "Why Bibles differ"],
  [/href="\/about"/, "About"],
  [/openFeedback\(\)/, "Send feedback"],
  [/<SisterCard \/>/, "the sister site's card"],
  [/<SocialRow /, "the social row"],
  [/requestColoursNews\("home"\)/, "the colours news card"],
  [/va-home-scroll/, "coming back lands where Home was scrolled"],
];
for (const [re, what] of keep) ok(re.test(src), `kept: ${what}`);

// the look: its own CSS block, the wash and the trail
const start = css.indexOf("/* ===== Home makeover");
const end = css.indexOf("/* ===== end Home makeover ===== */");
ok(start >= 0 && end > start, "globals.css has the Home makeover block");
const mine = css.slice(start, end);
ok(/\.hm-wash \{/.test(mine) && /\.hm-trail \{/.test(mine), "the wash and the trail down the page");
ok(/prefers-reduced-motion/.test(mine), "reduced motion");
ok(!/color-mix|:has\(/.test(mine.replace(/\/\*[\s\S]*?\*\//g, "")), "no color-mix or :has() (Safari 15.6)");
ok(!/\.at\(|structuredClone|findLast|\(\?<[=!]/.test(src), "no Array.at, structuredClone, findLast or lookbehind (Safari 15.6)");
ok(!/(bg|text|border|ring)-[a-z-]+\/\d+/.test(src.replace(/\/\/.*$/gm, "")), "no Tailwind /NN colour opacity (color-mix)");

// Explore's tiles with the traditions' paintings (my brother, hub af30dc19): the doorway art of each tradition page, on
// disk; decorative; the whole tile the link; compact on a phone; the hover zoom off with reduced motion (.lab-zoom)
{
  const block = /export const TRADITION_ART[^=]*=\s*\{([\s\S]*?)\n\};/.exec(src)?.[1] ?? "";
  const art = Object.fromEntries([...block.matchAll(/^\s*"?([a-z-]+)"?: "([^"]+)",?$/gm)].map((m) => [m[1], m[2]]));
  for (const t of ["christianity", "judaism", "islam", "buddhism"]) ok(!!art[t], `Explore: ${t} has a painting`);
  // every tradition a tile can show (the colours' list in globals.css) has one, and each is its doorway article's cover
  const trads = [...css.matchAll(/^\[data-trad="([a-z-]+)"\]/gm)].map((m) => m[1]);
  ok(trads.length >= 20, `the traditions (${trads.length})`);
  // Traditions whose doorway article (and so its header painting) isn't written yet: listed here so the gap stays
  // visible; their tiles show without a picture meanwhile. Remove a name once its doorway is published.
  const DOORWAY_PENDING: string[] = [];
  for (const t of DOORWAY_PENDING) ok(trads.includes(t) && !art[t], `Explore: ${t}'s doorway is still pending (remove it from DOORWAY_PENDING when its painting lands)`);
  for (const t of trads) {
    if (DOORWAY_PENDING.includes(t)) continue;
    const a = art[t];
    ok(!!a && existsSync(`public/article-img/${a}.webp`), `Explore: ${t}'s painting is on disk (${a})`);
    if (!a) continue;
    ok(existsSync(`public/article-img/${a}-sm.webp`), `Explore: ${t}'s phone thumbnail is on disk (${a}-sm; npx tsx scripts/build-explore-thumbs.mts)`);
    const folder = a.split("/")[0];
    const meta = existsSync(`data/articles/${folder}/article.json`) ? (JSON.parse(readFileSync(`data/articles/${folder}/article.json`, "utf8")) as { cover?: string }) : {};
    ok(meta.cover === `${a.split("/")[1]}.webp`, `Explore: ${t} uses its doorway page's own header (${folder} ${meta.cover})`);
  }
  const row = src.slice(src.indexOf("function ExploreRow"), src.indexOf("export function HomePage"));
  ok(/<img src=\{art\} alt="" /.test(row), "Explore: the painting is decorative (alt=\"\")");
  ok(row.indexOf("<Link") < row.indexOf("<img") && row.indexOf("<img") < row.indexOf("</Link>"), "Explore: the whole tile is the link");
  ok(/grid-cols-\[2\.75rem_minmax\(0,1fr\)\][^"]*sm:flex sm:flex-col/.test(row) && /h-11 w-11[^"]*sm:aspect-\[16\/9\]/.test(row), "Explore: a small picture beside the words on a phone, across the top from 640px");
  ok(/min-h-11/.test(row), "Explore: 44px at least");
  ok(/lab-zoom/.test(row) && /prefers-reduced-motion: reduce\)[\s\S]{0,200}\.lab-zoom/.test(css), "Explore: the hover zoom is off with reduced motion");
  ok(/\.hm-explore-art \{\s*-webkit-mask-image: linear-gradient/.test(css), "Explore: the soft fade, with Safari 15's -webkit- mask");
  ok(/loading="lazy"/.test(row), "Explore: the paintings load lazily");
  ok(/<source media=\{PHONE_ONLY\} srcSet=\{thumbOf\(art\)\}/.test(row) && /PHONE_ONLY = "not all and \(min-width: 40rem\)"/.test(src), "Explore: a phone loads the small copy, 640px and up the full painting");
  // (Fable's re-check: rounded corners in Warm too, no paper band under the fade, the phone's dot rule in plain CSS)
  ok(/overflow-hidden p-2 sm:flex/.test(row) && /sm:bg-transparent/.test(row), "Explore: the tile clips the painting to its corners; no paper behind the fade from 640px");
  ok(/@media \(max-width: 639\.98px\) \{\s*html\[data-palette\] \.hm-explore-dot \{\s*display: none;/.test(mine) && !/max-sm:/.test(src), "Explore: the dot hides on a phone by a plain media rule in the makeover block");
}

// the layout of the ways in (my brother, hub 44c5dfa9): the tour up top under Today; More keeps the directory, the
// Bible's history and why Bibles differ together; About and Send feedback in a footer, the last thing on the page
{
  // (the tour: the link under the mode switch at the top of Home, in both modes now: today-card.tsx ModeSwitch)
  const today = readFileSync("src/components/today-card.tsx", "utf8");
  const sw = today.slice(today.indexOf("export function ModeSwitch"), today.indexOf("/* ---------- the one-time note"));
  ok(/onClick=\{\(\) => openTour\(\)\}[\s\S]{0,200}tabIndex=\{mode === null \? -1 : undefined\}[\s\S]{0,120}mode === null \? "invisible"[\s\S]{0,80}min-h-11/.test(sw) && /t\(mode === "simple" \? "set\.tour30" : "set\.tour"\)/.test(sw), "the tour: up top under the mode switch, both modes, 44px (its room kept but invisible and unfocusable until the mode is known: no shift, no mismatch)");
  const top = src.slice(src.indexOf("hm-top-intro"), src.indexOf('className="hm-top-today'));
  ok(/<ModeSwitch \/>/.test(top), "the mode switch (with the tour) is in Home's first screen");
  const more = src.slice(src.indexOf('aria-labelledby="home-more"'), src.indexOf("</section>", src.indexOf('aria-labelledby="home-more"')));
  ok(more.indexOf("DIRECTORY_PATH") > 0 && more.indexOf('href="/bible-history"') > more.indexOf("DIRECTORY_PATH") && more.indexOf('href="/differences"') > more.indexOf('href="/bible-history"'), "More: all scriptures, how the Bible came to be, why Bibles differ, together and in that order");
  ok(!/openTour|href="\/about"|openFeedback/.test(more), "More: no tour, About or feedback rows");
  const tail = src.slice(src.indexOf("<SocialRow"));
  const foot = tail.slice(tail.indexOf("<footer"), tail.indexOf("</footer>"));
  ok(/href="\/about"/.test(foot) && /openFeedback\(\)/.test(foot) && /className=\{FOOT\}/.test(foot), "footer: About and Send feedback, after the social row");
  ok(/\s*<\/footer>\s*<\/div>\s*<\/div>\s*<\/div>\s*\);\s*\}/.test(tail), "footer: the last thing in Home");
  ok(/const FOOT = "inline-flex min-h-11/.test(src), "footer: 44px links");
  ok((src.match(/href="\/about"/g) ?? []).length === 1 && (src.match(/openFeedback\(\)/g) ?? []).length === 1 && !/openTour/.test(src), "each way in once: About and feedback in the footer, the tour only up top");
  const root = readFileSync("src/app/page.tsx", "utf8");
  ok(!/href: "\/about"/.test(root) && /<footer[^>]*>\s*<Link href="\/about"/.test(root), "the plain \"/\": About in a footer at the end, not among the cards");
}

// the verse of the day left the Advanced menu (my brother, hub 87b47407); Home's Today card keeps it in both modes
{
  const side = readFileSync("src/components/sidebar.tsx", "utf8");
  ok(/<div className=\{SIMPLE\}>\s*<DailyVerse /.test(side), "menu: the verse of the day only in Simple mode (hidden by CSS before the first paint)");
  ok(/!library && <DailyVerse bare /.test(readFileSync("src/components/today-card.tsx", "utf8")), "Home: the Today card keeps the verse of the day");
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
