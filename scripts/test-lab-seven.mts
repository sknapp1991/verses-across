/**
 * The public Study lab keeps seven (my brother, Dec 2), the other six wait in the private lab:
 * - the public list (src/lib/study-lab.ts) is exactly the seven, and none of the six;
 * - each of the six pages renders only through the Founder gate, at its same top-level address, still noindex, and the
 *   gate knows how to load it; the private lab's Pending releases list holds the six (ready) and every private page;
 * - the helper can't open the six (paths.ts whitelist), and its prompt and open_page description name none of them;
 * - their lab badges rest: not on the shelf, still counted for XP once earned;
 * - the six more lab badges (hub 4de9ca22): public tools only, each earned exactly at its threshold, kept and synced in
 *   va-lab-earned:v1 with the others, and the twelve before them keep their ids.
 *
 *   npx tsx scripts/test-lab-seven.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { GRADUATING_PAGES, PENDING_RELEASES, PRIVATE_PAGES, READY_STATUS } from "../src/lib/private-lab";
import { ALLOWED_PAGES, safeInternalPath } from "../src/lib/helper/paths";
import { HELPER_SYSTEM } from "../src/lib/helper/prompt";
import { ALL_LAB_BADGES, LAB_BADGES, LAB_EARNED, RESTING_LAB_BADGES, labStatus, noteLab, readEarned, setEarnedFromSync } from "../src/lib/lab-badges";
import { STUDY_PATHS } from "../src/lib/study-paths";
import { mergeEntries } from "../src/lib/sync-merge";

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

const SEVEN = ["/pop-culture-bible", "/time-and-place", "/study-paths", "/word-journeys", "/aleph-alpha-alif", "/echoes", "/speed-reader"];
const SIX = ["/translation-lab", "/learn-alphabets", "/memorize", "/slow-reading", "/literary-shape", "/commentary"];

// the public list
const pub = PUBLIC_LAB_PAGES.map((p) => p.href as string);
ok(pub.length === 7, `public lab has 7 tools (has ${pub.length})`);
ok([...pub].sort().join() === [...SEVEN].sort().join(), `public lab is exactly the seven (${pub.join(", ")})`);
for (const h of SIX) ok(!pub.includes(h), `${h} not in the public lab`);
ok(read("src/app/study-lab/page.tsx").includes("<StudyLabLanding"), "the Study lab index is the landing page");
ok(/PUBLIC_LAB_PAGES\.(find|filter|length)/.test(read("src/components/study-lab-landing.tsx")), "the Study lab index lists PUBLIC_LAB_PAGES");

// the six: gated at their same address, noindex, loadable by the gate
ok(GRADUATING_PAGES.map((p) => p.href as string).sort().join() === [...SIX].sort().join(), "GRADUATING_PAGES is the six");
const gate = read("src/components/founder-gate.tsx");
for (const p of GRADUATING_PAGES) {
  const page = read(`src/app${p.href}/page.tsx`);
  ok(page.includes(`<FounderGate page="${p.gate}" />`), `${p.href}: wrapped in the Founder gate`);
  ok(!/from "@\/components\/(translation-lab|learn-alphabets|memorize|slow-reading|literary-shape|commentary)"/.test(page), `${p.href}: does not import its tool directly`);
  ok(/robots: \{ index: false, follow: false/.test(page), `${p.href}: noindex kept`);
  ok(gate.includes(`"${p.gate}": () => import(`) || gate.includes(`${p.gate}: () => import(`), `${p.href}: the gate loads it`);
}

// pending releases: the six (ready) and every private page, once each
const pend = PENDING_RELEASES.map((p) => p.href);
ok(new Set(pend).size === pend.length, "pending releases: no repeats");
ok(pend.length === SIX.length + PRIVATE_PAGES.length, `pending releases: 6 + ${PRIVATE_PAGES.length} pages (has ${pend.length})`);
for (const h of SIX) ok(PENDING_RELEASES.some((p) => p.href === h && p.status === READY_STATUS), `pending releases: ${h} is "${READY_STATUS}"`);
for (const p of PRIVATE_PAGES) ok(PENDING_RELEASES.some((r) => r.href === p.href && !!r.status && r.status !== "In the private lab"), `pending releases: ${p.title} has a status`);
for (const h of SEVEN) ok(!pend.includes(h), `pending releases: ${h} is public, not pending`);

// the helper
for (const h of SIX) {
  ok(!(ALLOWED_PAGES as readonly string[]).includes(h), `helper whitelist excludes ${h}`);
  ok(safeInternalPath(h) === null, `helper can't open ${h}`);
  ok(!read("src/lib/helper/tools.ts").includes(`${h},`) && !read("src/lib/helper/tools.ts").includes(`${h})`), `helper tools.ts doesn't mention ${h}`);
}
for (const h of SEVEN) ok(safeInternalPath(h) === h, `helper can open ${h}`);
const labLine = HELPER_SYSTEM.split("\n").find((l) => l.startsWith("- Study lab (/study-lab"));
ok(!!labLine, "helper prompt has its Study lab line");
for (const name of ["translation lab", "learn the alphabets", "memorize", "slow reading", "literary shape", "classic commentary"])
  ok(!labLine?.toLowerCase().includes(name), `helper's Study lab line doesn't name ${name}`);
for (const name of ["pop culture bible", "time and place", "study paths", "word journeys", "letters as numbers", "echoes", "speed reader"])
  ok(!!labLine?.toLowerCase().includes(name), `helper's Study lab line names ${name}`);

// badges
for (const b of ALL_LAB_BADGES) {
  const moved = SIX.includes(b.href);
  ok(moved === RESTING_LAB_BADGES.has(b.id), `badge ${b.id}: resting exactly when its page moved`);
  ok(moved !== LAB_BADGES.some((x) => x.id === b.id), `badge ${b.id}: ${moved ? "not " : ""}on the shelf`);
}
ok(read("src/lib/achievements.ts").includes("ALL_LAB_BADGES.filter"), "XP still counts every earned lab badge");

/* ---- the six more (hub 4de9ca22) ---- */
const TWELVE = ["first-journey", "seven-translations", "aleph-bet", "alpha-beta", "alif-ba", "path-walked", "by-heart", "still-waters", "cartographer", "echo-hunter", "swift-reader", "letters-as-numbers"];
const MORE = ["word-wanderer", "hebrew-and-greek", "two-paths", "path-journal", "far-traveler", "echo-trail"];
ok(ALL_LAB_BADGES.map((b) => b.id).join() === [...TWELVE, ...MORE].join(), "the twelve keep their ids and places; the six new ones follow");
ok(new Set(ALL_LAB_BADGES.map((b) => b.id)).size === ALL_LAB_BADGES.length, "lab badge ids are unique");
for (const id of MORE) {
  const b = ALL_LAB_BADGES.find((x) => x.id === id)!;
  ok(SEVEN.includes(b.href) && !RESTING_LAB_BADGES.has(id) && LAB_BADGES.some((x) => x.id === id), `${id}: a public tool's, on the shelf`);
  ok(!!b.name && !!b.icon && b.how.endsWith("."), `${id}: a name, an icon and a one-line how`);
}

class Mem {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const local = new Mem();
const g = globalThis as Record<string, unknown>;
g.localStorage = local;
g.window = { localStorage: local, dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} };
const status = async (id: string) => (await labStatus())[id];
const earnedAt = async (id: string, have: number, need: number) => {
  const s = await status(id);
  return !!s && s.earned && s.have === have && s.need === need;
};
const notYet = async (id: string, have: number, need: number) => {
  const s = await status(id);
  return !!s && !s.earned && s.have === have && s.need === need && !readEarned()[id];
};

// nothing kept: none earned
local.clear();
for (const id of MORE) ok(await notYet(id, 0, (await status(id))!.need), `${id}: not earned with nothing kept`);

// Word wanderer: 10 different words (one opened twice counts once)
local.clear();
for (let i = 1; i <= 9; i++) noteLab("journeys", `H${String(i).padStart(4, "0")}`);
noteLab("journeys", "H0001");
ok(await notYet("word-wanderer", 9, 10), "word wanderer: 9 words is 9 of 10");
ok(await notYet("hebrew-and-greek", 1, 2), "hebrew and greek: Hebrew words only is 1 of 2");
noteLab("journeys", "G0026");
ok(await earnedAt("word-wanderer", 10, 10), "word wanderer: the 10th word earns it");
ok(await earnedAt("hebrew-and-greek", 2, 2), "hebrew and greek: a Greek word too earns it");
local.clear();
noteLab("journeys", "G0026");
noteLab("journeys", "G3056");
ok(await notYet("hebrew-and-greek", 1, 2), "hebrew and greek: Greek words only is 1 of 2");

// Far traveler: 250 places; Echo trail: 75 pairs (the first tiers come on the way)
local.clear();
for (let i = 0; i < 249; i++) noteLab("places", `place-${i}`);
ok(await notYet("far-traveler", 249, 250), "far traveler: 249 places is 249 of 250");
ok((await status("cartographer"))!.earned, "(Cartographer, at 100, earned on the way)");
noteLab("places", "place-0");
ok(await notYet("far-traveler", 249, 250), "far traveler: a place opened again doesn't count");
noteLab("places", "place-249");
ok(await earnedAt("far-traveler", 250, 250), "far traveler: the 250th place earns it");
for (let i = 0; i < 74; i++) noteLab("echoes", `gen|b${i}`);
ok(await notYet("echo-trail", 74, 75), "echo trail: 74 pairs is 74 of 75");
noteLab("echoes", "gen|b74");
ok(await earnedAt("echo-trail", 75, 75), "echo trail: the 75th pair earns it");

// Two paths: every day of 2 paths; Path journal: 7 answers to days the paths have
const allDone = (p: (typeof STUDY_PATHS)[number]) => Object.fromEntries(p.weeks.flatMap((w, wi) => w.days.map((_, di) => [`${wi}-${di}`, true])));
const [p1, p2] = STUDY_PATHS;
const lastKey = `${p2.weeks.length - 1}-${p2.weeks[p2.weeks.length - 1].days.length - 1}`;
const almost = { ...allDone(p2) };
delete almost[lastKey];
local.clear();
local.setItem("study-paths:v1", JSON.stringify({ paths: { [p1.id]: { done: allDone(p1), notes: {} }, [p2.id]: { done: almost, notes: {} }, nope: { done: { "0-0": true } } } }));
ok(STUDY_PATHS.length >= 2, "there are at least 2 Study paths");
ok(await notYet("two-paths", 1, 2), "two paths: one whole path and one a day short is 1 of 2");
local.setItem("study-paths:v1", JSON.stringify({ paths: { [p1.id]: { done: allDone(p1), notes: {} }, [p2.id]: { done: allDone(p2), notes: {} } } }));
ok(await earnedAt("two-paths", 2, 2), "two paths: the second whole path earns it");
const notes = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`0-${i}`, "a few lines"]));
local.clear();
local.setItem("study-paths:v1", JSON.stringify({ paths: { [p1.id]: { done: {}, notes: { ...notes(4), "9-9": "no such day", "0-4": "  " } }, [p2.id]: { done: {}, notes: notes(2) }, nope: { done: {}, notes: notes(5) } } }));
ok(await notYet("path-journal", 6, 7), "path journal: 6 real answers (blanks, unknown days and paths aside) is 6 of 7");
local.setItem("study-paths:v1", JSON.stringify({ paths: { [p1.id]: { done: {}, notes: notes(5) }, [p2.id]: { done: {}, notes: notes(2) } } }));
ok(await earnedAt("path-journal", 7, 7), "path journal: the 7th answer earns it");

// kept once earned (the page's data cleared later), next to the badges earned before, and synced entry by entry
local.clear();
local.setItem(LAB_EARNED, JSON.stringify({ cartographer: "2026-11-20", "article-first": "2026-11-21" }));
for (let i = 0; i < 10; i++) noteLab("journeys", `H${i + 1}`);
await labStatus();
local.removeItem("va-lab:v1");
ok(await earnedAt("word-wanderer", 0, 10), "word wanderer: still earned after the page's counts are cleared");
const kept = readEarned();
ok(kept.cartographer === "2026-11-20" && kept["article-first"] === "2026-11-21", "badges earned before keep their ids and days");
ok(Number(JSON.parse(local.getItem("va-stamps:v1") ?? "{}").lab) > 0, "a newly earned badge marks the lab area changed (sync uploads it)");
const merged = mergeEntries(Object.fromEntries(Object.entries(kept).map(([k, v]) => [k, JSON.stringify(v)])), null, {}, { stamp: 5 });
local.clear();
setEarnedFromSync(Object.fromEntries(Object.entries(merged).map(([k, e]) => [k, JSON.parse(e.v as string) as string])));
ok(await earnedAt("word-wanderer", 0, 10), "another device shows it earned from sync");

// a device that refuses to save (private mode, storage full): no LAB_EVENT, so listeners don't reload in a loop
const fired: string[] = [];
const refusing = { getItem: (k: string) => local.getItem(k), setItem: (k: string, v: string) => { if (k === LAB_EARNED) throw new Error("full"); local.setItem(k, v); }, removeItem: (k: string) => local.removeItem(k) };
g.localStorage = refusing;
g.window = { localStorage: refusing, dispatchEvent: (e: { type: string }) => (fired.push(e.type), true), addEventListener() {}, removeEventListener() {} };
local.clear();
for (let i = 0; i < 10; i++) noteLab("journeys", `H${i + 1}`);
const refused = await labStatus();
ok(refused["word-wanderer"].have === 10 && fired.indexOf("va-lab-badges") < 0, "storage refused: met but not saved, and no va-lab-badges event");
setEarnedFromSync({ "word-wanderer": "2026-12-01" });
ok(fired.indexOf("va-lab-badges") < 0, "storage refused: sync's write fires no event either");
g.localStorage = local;
g.window = { localStorage: local, dispatchEvent: (e: { type: string }) => (fired.push(e.type), true), addEventListener() {}, removeEventListener() {} };
await labStatus();
ok(fired.filter((t) => t === "va-lab-badges").length === 1, "storage saving again: one event for the newly earned badges");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
