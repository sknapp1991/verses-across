/**
 * The public Study lab keeps seven (my brother, Dec 2), the other six wait in the private lab:
 * - the public list (src/lib/study-lab.ts) is exactly the seven, and none of the six;
 * - each of the six pages renders only through the Founder gate, at its same top-level address, still noindex, and the
 *   gate knows how to load it; the private lab's Pending releases list holds the six (ready) and every private page;
 * - the helper can't open the six (paths.ts whitelist), and its prompt and open_page description name none of them;
 * - their lab badges rest: not on the shelf, still counted for XP once earned.
 *
 *   npx tsx scripts/test-lab-seven.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { GRADUATING_PAGES, PENDING_RELEASES, PRIVATE_PAGES, READY_STATUS } from "../src/lib/private-lab";
import { ALLOWED_PAGES, safeInternalPath } from "../src/lib/helper/paths";
import { HELPER_SYSTEM } from "../src/lib/helper/prompt";
import { ALL_LAB_BADGES, LAB_BADGES, RESTING_LAB_BADGES } from "../src/lib/lab-badges";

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

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
