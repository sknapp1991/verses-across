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
  const at = src.indexOf('title="Themes" href="/themes#library"');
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
  [/Next up: /, "next chapter"],
  [/What to read next/, "Library Across's what to read next"],
  [/openTour\(\)/, "the tour"],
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

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
