/**
 * The Study lab's shared list logic (src/lib/lab-list.ts, Study lab v3: docs/study-lab-design-v3.md "ItemBrowser"):
 * search folding, filtering, grouping, counts, pages and page buttons, and the ?g= / ?p= address round trip.
 * Plus the shared components' source rules (Safari 15.6, 44px targets, reduced motion).
 *
 *   npx tsx scripts/test-lab-list.mts
 */
import { readFileSync } from "node:fs";
import { ALL, clampPage, filterItems, fold, groupCounts, groupItems, pageButtons, pageCount, pageOf, phonePageButtons, readListParams, writeListParams } from "../src/lib/lab-list";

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

// fold and filter
eq(fold("  Agapē  \u201cLove\u201d "), 'agape "love"', "fold: accents, quotes, case, spaces");
type It = { id: string; t: string; g: string };
const items: It[] = Array.from({ length: 40 }, (_, i) => ({ id: `i${i}`, t: `Saying ${i} ${i % 2 ? "eye tooth" : "writing wall"}`, g: i < 25 ? "a" : i < 37 ? "b" : "zz" }));
eq(filterItems(items, "", (x) => x.t).length, 40, "empty query keeps all");
eq(filterItems(items, "TOOTH eye", (x) => x.t).length, 20, "every word, any order, any case");
eq(filterItems(items, "tooth wall", (x) => x.t).length, 0, "all words must match");
eq(filterItems(items, "\u201ceye, tooth.\u201d", (x) => x.t).length, 20, "punctuation around a query word doesn't count");
eq(filterItems(["John 3:16", "John 3 16"], "(3:16)", (x) => x), ["John 3:16"], "punctuation inside a word does");
ok(filterItems(items, "", (x) => x.t) !== items, "filter returns a new array");

// groups
const groups = [
  { id: "b", label: "B" },
  { id: "a", label: "A" },
  { id: "empty", label: "Empty" },
];
const gi = groupItems(items, groups, (x) => x.g);
eq(gi.map((x) => x.group.id), ["b", "a", "other"], "groups in the groups' order, empty dropped, unknown last as Other");
eq(gi.map((x) => x.items.length), [12, 25, 3], "group sizes");
eq(groupItems(items, groups, (x) => x.g, true).map((x) => x.group.id), ["b", "a", "empty", "other"], "keepEmpty keeps an empty group");
const c = groupCounts(items, (x) => x.g);
eq([c[ALL], c.a, c.b, c.zz], [40, 25, 12, 3], "counts with the total under all");

// pages
eq(pageCount(0, 12), 1, "an empty list has one page");
eq(pageCount(25, 12), 3, "25 in 12s: 3 pages");
eq([clampPage(0, 3), clampPage(9, 3), clampPage(NaN, 3), clampPage(2.7, 3)], [1, 3, 1, 2], "clampPage");
const p2 = pageOf(items, 2, 12);
eq([p2.page, p2.pages, p2.from, p2.to, p2.total, p2.items[0].id], [2, 4, 13, 24, 40, "i12"], "page 2 of 40 in 12s");
const p4 = pageOf(items, 99, 12);
eq([p4.page, p4.from, p4.to, p4.items.length], [4, 37, 40, 4], "a page past the end is the last page");
const p0 = pageOf([], 1, 12);
eq([p0.from, p0.to, p0.total], [0, 0, 0], "empty: Showing 0–0");

// page buttons: at most 7, first and last always, current always, gaps as null
for (let pages = 1; pages <= 30; pages++) {
  for (let page = 1; page <= pages; page++) {
    const b = pageButtons(page, pages);
    const nums = b.filter((x): x is number => x !== null);
    ok(b.length <= 7, `pageButtons(${page}, ${pages}) has at most 7 (${b.join(",")})`);
    ok(nums.includes(page) && nums[0] === 1 && nums[nums.length - 1] === pages, `pageButtons(${page}, ${pages}) has 1, the page and the last`);
    ok(nums.every((n, i) => i === 0 || n > nums[i - 1]), `pageButtons(${page}, ${pages}) ascending`);
    ok(b.every((x, i) => x !== null || (typeof b[i - 1] === "number" && typeof b[i + 1] === "number" && (b[i + 1] as number) - (b[i - 1] as number) > 1)), `pageButtons(${page}, ${pages}) gaps only where numbers are skipped`);
  }
}
eq(pageButtons(6, 12), [1, null, 5, 6, 7, null, 12], "middle");
eq(pageButtons(1, 12), [1, 2, 3, 4, 5, null, 12], "start");
eq(pageButtons(12, 12), [1, null, 8, 9, 10, 11, 12], "end");

// the address
eq(readListParams("?g=a&p=3", ["a", "b"]), { group: "a", page: 3 }, "read ?g= ?p=");
eq(readListParams("?g=nope&p=-2", ["a", "b"]), { group: ALL, page: 1 }, "unknown group and bad page fall back");
eq(readListParams("?tab=sayings", ["a"], "a"), { group: "a", page: 1 }, "fallback group");
eq(writeListParams("?tab=sayings&q=eye", "b", 2), "?tab=sayings&q=eye&g=b&p=2", "write keeps other parameters");
eq(writeListParams("?g=b&p=2", ALL, 1), "", "the defaults leave the address clean");
eq(writeListParams("?v=bible/isa/7:14", "b", 2), "?v=bible/isa/7:14&g=b&p=2", "other parameters kept as written (no %2F, %3A)");
eq(writeListParams("v=bible/isa/7:14&g=a&p=3#dd-t2", ALL, 1), "?v=bible/isa/7:14#dd-t2", "the hash is kept; old g and p dropped");
eq(writeListParams("?q=eye%20for&g=a", "a", 1, "a"), "?q=eye%20for", "an encoded value stays encoded as it was");
eq(writeListParams("#count", "b", 1), "?g=b#count", "a hash with no query");
eq(writeListParams("", "two words", 1), "?g=two%20words", "the group is encoded");
const proto = groupCounts([{ g: "constructor" }, { g: "toString" }], (x) => x.g);
eq([proto.constructor, proto.toString, proto[ALL]], [1, 1, 2], "counts: no prototype keys in the way");
const back = readListParams(writeListParams("", "a", 4), ["a"]);
eq(back, { group: "a", page: 4 }, "round trip");

// the phone's page row: first, current, last (Fable, Dec 24: the full row wrapped "›" onto its own line at 390px)
eq(phonePageButtons(1, 26), [1, null, 26], "phone pages: first page");
eq(phonePageButtons(2, 26), [1, 2, null, 26], "phone pages: second");
eq(phonePageButtons(4, 26), [1, null, 4, null, 26], "phone pages: middle");
eq(phonePageButtons(25, 26), [1, null, 25, 26], "phone pages: next to last");
eq(phonePageButtons(26, 26), [1, null, 26], "phone pages: last");
eq(phonePageButtons(99, 26), [1, null, 26], "phone pages: past the end is the last");
eq(phonePageButtons(3, 5), [1, 2, 3, 4, 5], "phone pages: five or fewer, all");
for (let n = 1; n <= 40; n++) for (let p = 1; p <= n; p++) ok(phonePageButtons(p, n).length <= 5 && phonePageButtons(p, n).indexOf(p) >= 0, `phone pages ${p}/${n}: at most 5, current shown`);

// the shared components' rules (source checks: Safari 15.6 and the UI checklist)
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
for (const f of ["src/lib/lab-list.ts", "src/components/lab/item-browser.tsx", "src/components/lab/tool-shell.tsx", "src/components/study-lab-landing.tsx"]) {
  const s = read(f);
  // (the code, not its comments, which name what to avoid)
  const code = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  ok(!/\.at\(|structuredClone|\(\?<[=!]|:has\(|color-mix/.test(code), `${f}: nothing Safari 15.6 lacks (Array.at, structuredClone, lookbehind, :has, color-mix)`);
  ok(!/localStorage|sessionStorage/.test(s), `${f}: no direct storage (hydration)`);
}
const shell = read("src/components/lab/tool-shell.tsx");
const browser = read("src/components/lab/item-browser.tsx");
ok(/aria-expanded=\{open\}/.test(shell) && /aria-controls=\{id\}/.test(shell), "Reveal: aria-expanded and aria-controls");
// (round 3, Dec 24: the rail measures on scroll instead of using an IntersectionObserver)
ok(!/new IntersectionObserver/.test(shell) && /typeof ResizeObserver !== "undefined"/.test(shell), "SectionNav needs no IntersectionObserver, and works without ResizeObserver");
ok(/const \[spy, setSpy\] = useState\(false\)/.test(shell) && /measure\(\);[\s\S]{0,120}setSpy\(true\);/.test(shell) && /aria-current=\{spy && cur \? "location" : undefined\}/.test(shell), "SectionNav: aria-current only on the section being read, and only once measuring has started");
ok(/const ids = sections\.map\(\(s\) => s\.id\)\.join\("\\n"\);/.test(shell) && /\}, \[ids, mode\]\);/.test(shell), "SectionNav: the measuring follows the ids, not a new array each render");
ok(/const choose = \(g: string\) => \{[\s\S]{0,80}toTop\(\);/.test(browser) && /const goPage = \(p: number\) => \{[\s\S]{0,40}toTop\(\);/.test(browser), "ItemBrowser: a new group and a new page both go back to the top, focused");
ok(/\) : searching \? \(/.test(browser) && /No \$\{noun\} in \$\{label\(group\)\} yet\./.test(browser), "ItemBrowser: an empty group (no search) has its own words and a way to All");
ok(/hasOther \? \[\{ id: OTHER, label: "Other" \}\]/.test(browser), "ItemBrowser: unlisted groups get an Other entry on the rail");
ok(/aria-current=\{p === page \? "page" : undefined\}/.test(browser) && /h-11 min-w-11/.test(browser), "Pager: current page marked, 44px buttons");
ok(/role="status" aria-live="polite"/.test(browser), "ItemBrowser: the count is read out");
ok(/prefers-reduced-motion: reduce/.test(browser), "ItemBrowser: no smooth scroll with reduced motion");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
