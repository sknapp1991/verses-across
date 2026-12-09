/**
 * Ask AI names open our own pages (roadmap OL, step 1; hub 8c87ee80):
 * - the public map (src/lib/own-pages.ts): every tradition page and every listed book resolves, spelled any way
 *   (case, accents, apostrophes, underscores, a leading "the"); branches and people who share a book's name don't;
 *   books exist in the catalog and open their first chapter; no name points at two pages;
 * - the founder map (src/lib/own-pages-lab.ts): every council, creed and sacred tree resolves, "Council of Chalcedon"
 *   only through it, at the lab page's anchor (#c-<id>, #t-<id>);
 * - founders only: useLabPageIndex runs the founder check and loads the map with import(); no public file imports the
 *   map, the councils, the trees or the lab's address statically, or names the lab's address;
 * - the card: our page first, "Open on <site>", Wikipedia only when we have no text; no en or em dashes in the new
 *   text; no lookbehind (old Safari).
 *
 *   npx tsx scripts/test-own-pages.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { findBook } from "../src/lib/catalog";
import { ENTRIES } from "../src/lib/councils";
import { BOOK_NAMES, TRADITION_NAMES, normName, ownPage, ownPageCounts, ownPageText, publicOwnPage } from "../src/lib/own-pages";
import { COUNCIL_NAMES, TREE_NAMES, labPageIndex } from "../src/lib/own-pages-lab";
import { COUNCILS_PATH, PRIVATE_LAB_SEGMENT, TREES_PATH } from "../src/lib/private-lab";
import { TRADITION_PAGE_IDS } from "../src/lib/tradition-ids";
import { ALL_TREES } from "../src/lib/trees";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");

// --- the public map: traditions
const key = (title: string, text?: string) => publicOwnPage(title, text)?.key ?? null;
ok(key("Buddhism") === "tradition:buddhism", "Buddhism opens our Buddhism page");
ok(publicOwnPage("Buddhism")?.href === "/read?tradition=buddhism", "at the tradition page's address");
for (const id of TRADITION_PAGE_IDS) {
  ok((TRADITION_NAMES[id] ?? []).length > 0, `${id}: has a name`);
  for (const n of TRADITION_NAMES[id] ?? []) ok(key(n) === `tradition:${id}`, `"${n}" opens ${id}`);
}
for (const [s, k] of [
  ["Bahá'í Faith", "tradition:bahai"],
  ["Baha'i Faith", "tradition:bahai"],
  ["Bahá’í Faith", "tradition:bahai"],
  ["Daoism", "tradition:taoism"],
  ["the Quran", "book:quran/quran"],
  ["Qur’an", "book:quran/quran"],
  ["Tao_Te_Ching", "book:tao-te-ching/ttc"],
  ["Bhagavad-Gita", "book:gita/gita"],
  ["Epic_of_Gilgamesh", "book:gilgamesh/gilgamesh"],
  ["BOOK OF ENOCH", "book:enoch/1en"],
] as const)
  ok(key(s) === k, `"${s}" opens ${k} (got ${key(s)})`);
ok(key("Siddhartha Gautama", "Buddhism") === "tradition:buddhism", "the shown text is tried after the title");
ok(key("Gautama Buddha", "Buddha") === null, "a person is not the tradition");
for (const s of ["Theravada", "Mahayana", "Sunni Islam", "Mencius", "Zhuangzi", "Confucius", "Laozi", "Bible", "Mount Sinai", "Jerusalem"])
  ok(key(s) === null, `"${s}" has no page of ours (got ${key(s)})`);

// --- the public map: books
for (const b of BOOK_NAMES) {
  const e = findBook(b.work, b.book);
  ok(!!e && (e.chapters ?? 0) >= 1, `${b.work}/${b.book}: in the catalog`);
  const p = publicOwnPage(b.names[0]);
  ok(!!p && p.key === `book:${b.work}/${b.book}`, `"${b.names[0]}" opens ${b.work}/${b.book}`);
  ok(!!p && p.href.endsWith(`/read/${b.work}/${b.book}/1`), `${b.work}/${b.book}: opens chapter 1 (${p?.href})`);
  ok(!!p?.extract && p.extract.length > 20, `${b.work}/${b.book}: a line of our own`);
  ok(p?.site === "Verses Across" || p?.site === "Library Across", `${b.work}/${b.book}: names its site`);
}

// --- no name points at two pages
{
  const seen = new Map<string, string>();
  const all: [string, string][] = [
    ...TRADITION_PAGE_IDS.flatMap((id) => TRADITION_NAMES[id].map((n) => [n, `tradition:${id}`] as [string, string])),
    ...BOOK_NAMES.flatMap((b) => b.names.map((n) => [n, `book:${b.work}/${b.book}`] as [string, string])),
  ];
  for (const [n, k] of all) {
    const nk = normName(n);
    ok(!seen.has(nk) || seen.get(nk) === k, `"${n}" points at one page (${seen.get(nk)} and ${k})`);
    seen.set(nk, k);
  }
}

// --- tradition text loads with the card
{
  const p = await ownPageText(publicOwnPage("Buddhism")!);
  ok(p.title === "Buddhism" && !!p.description && !!p.extract && p.extract.length > 100, "a tradition's card shows its page's tagline and intro");
}

// --- the founder map
const lab = labPageIndex();
ok(labPageIndex() === lab, "the founder map is built once");
ok(publicOwnPage("Council of Chalcedon") === null, "Council of Chalcedon is not in the public map");
ok(ownPage("Council of Chalcedon", "Chalcedon") === null, "nor found without the founder map");
{
  const p = ownPage("Council of Chalcedon", "Chalcedon", lab);
  ok(p?.key === "council:chalcedon" && p.href === `${COUNCILS_PATH}#c-chalcedon` && p.lab === true, "with it, Council of Chalcedon opens Councils and creeds at #c-chalcedon");
  ok(!!p?.extract && !!p.description, "with the question, outcome, date and place");
}
ok(ownPage("Nicene Creed", "Nicene Creed", lab)?.key === "council:niceno-constantinopolitan", "Nicene Creed");
ok(ownPage("First Council of Nicaea", "Nicaea", lab)?.key === "council:nicaea-1", "First Council of Nicaea");
ok(ownPage("Second Vatican Council", "Vatican II", lab)?.key === "council:vatican-2", "Vatican II");
ok(ownPage("Yggdrasil", "Yggdrasil", lab)?.href === `${TREES_PATH}#t-yggdrasil`, "Yggdrasil opens Sacred trees at #t-yggdrasil");
ok(ownPage("Bodhi Tree", "Bodhi tree", lab)?.key === "tree:bodhi", "the Bodhi tree");
ok(ownPage("Buddhism", "Buddhism", lab)?.key === "tradition:buddhism", "public pages still win with the founder map");
for (const e of ENTRIES) ok(lab[normName(e.name)]?.key === `council:${e.id}`, `${e.id}: found by its own name`);
for (const t of ALL_TREES) ok(lab[normName(t.name)]?.key === `tree:${t.id}`, `${t.id}: found by its own name`);
for (const id of Object.keys(COUNCIL_NAMES)) ok(ENTRIES.some((e) => e.id === id), `COUNCIL_NAMES: ${id} is an entry`);
for (const id of Object.keys(TREE_NAMES)) ok(ALL_TREES.some((t) => t.id === id), `TREE_NAMES: ${id} is a tree`);
for (const [id, names] of [...Object.entries(COUNCIL_NAMES).map(([i, n]) => [`council:${i}`, n] as const), ...Object.entries(TREE_NAMES).map(([i, n]) => [`tree:${i}`, n] as const)])
  for (const n of names) ok(lab[normName(n)]?.key === id, `"${n}" opens ${id} (got ${lab[normName(n)]?.key})`);
for (const k of Object.keys(lab)) ok(publicOwnPage(k) === null, `"${k}": a founder name doesn't shadow a public one`);

// --- founders only, loaded after the check
const gate = read("src/components/founder-gate.tsx");
{
  const at = gate.indexOf("export function useLabPageIndex");
  const next = gate.indexOf("\nexport ", at + 1);
  const hook = gate.slice(at, next < 0 ? undefined : next);
  ok(at >= 0 && hook.includes("const ok = useFounder();"), "useLabPageIndex runs the founder check");
  ok(hook.includes('const open = SITE_SIDE === "scriptures" && ok === true;') && hook.includes("if (!open) return;"), "open only when the check passed");
  ok(hook.includes('import("@/lib/own-pages-lab")'), "the founder map loads with import() after the check");
  ok(hook.includes("return open ? idx : null;"), "everyone else gets null");
}
const win = read("src/components/ai-window.tsx");
ok(win.includes("const labPages = useLabPageIndex();") && win.includes("<LabPagesContext.Provider value={labPages}>"), "Ask AI hands the founder map to its names");
const staticImports = (src: string) =>
  src
    .replace(/^import type [^;]*;/gm, "")
    .split("\n")
    .filter((l) => /^import\b/.test(l) || /^\s*} from /.test(l))
    .join("\n");
const LAB = /["'](@\/lib\/|\.\.?\/(lib\/)?)(private-lab|own-pages-lab|councils|trees)["']/;
for (const f of ["src/components/entity-link.tsx", "src/components/ai-window.tsx", "src/components/founder-gate.tsx", "src/lib/own-pages.ts"]) {
  const src = read(f);
  ok(!LAB.test(staticImports(src)), `${f}: no static import of the lab, its map, the councils or the trees`);
  ok(!src.includes(PRIVATE_LAB_SEGMENT), `${f}: doesn't name the lab's address`);
}
const walk = (d: string): string[] =>
  readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(tsx?|mts)$/.test(e.name) ? [`${d}/${e.name}`] : []));
const LAB_DATA_OK: Record<string, string[]> = {
  councils: ["src/components/councils-view.tsx", "src/lib/own-pages-lab.ts"],
  trees: ["src/components/trees-view.tsx", "src/lib/own-pages-lab.ts"],
  "own-pages-lab": [],
};
for (const f of walk("src"))
  for (const [mod, allowed] of Object.entries(LAB_DATA_OK))
    if (!allowed.includes(f)) ok(!new RegExp(`["'](@/lib/|\\.\\.?/(lib/)?)${mod}["']`).test(staticImports(read(f))), `${f}: doesn't import ${mod} statically`);

// --- the card
const ent = read("src/components/entity-link.tsx");
ok(ent.includes("const own = ownPage(title, text, lab);"), "a marked name looks for a page of ours first");
ok(/if \(own\)[\s\S]{0,200}ownPageText\(own\)/.test(ent), "our page's text, not a Wikipedia lookup, when we have one");
ok(/if \(!p\.extract\) void summary\(title\)/.test(ent), "Wikipedia only when we have no text of our own");
ok(ent.includes("Open on {page.site} →"), "the card's link: Open on <site>");
{
  const card = ent.slice(ent.indexOf("function OwnCard"), ent.indexOf("/** Only one card at a time"));
  const texts: string[] = [...(card.match(/>[^<>{}]*</g) ?? []), ...(card.match(/"[^"\n]*"/g) ?? [])];
  ok(card.length > 0 && !texts.some((x) => /[\u2013\u2014]/.test(x)), "the card: no en or em dashes in its text");
}
for (const f of ["src/lib/own-pages.ts", "src/lib/own-pages-lab.ts", "scripts/test-own-pages.mts", "scripts/outside-links.mts"])
  ok(!/[\u2013\u2014]/.test(read(f)), `${f}: no en or em dashes`);
for (const f of ["src/lib/own-pages.ts", "src/lib/own-pages-lab.ts", "src/components/entity-link.tsx"]) ok(!/\(\?<[=!]/.test(read(f)), `${f}: no lookbehind`);

const c = ownPageCounts();
console.log(`public: ${c.traditions} tradition pages (${c.traditionNames} names), ${c.books} books (${c.bookNames} names); founders: ${Object.keys(lab).length} names for ${ENTRIES.length} councils and creeds and ${ALL_TREES.length} trees`);
console.log(fails ? `${fails} of ${checks} checks failed` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
