/**
 * A crash after a deploy reloads once onto the new build (src/lib/new-build.ts; crash report of Dec 24, "Cannot read
 * properties of undefined (reading 'flatMap')" six minutes after a deploy): the reload rule, and the pieces it relies on.
 *
 *   npx tsx scripts/test-new-build.mts
 */
import { readFileSync } from "node:fs";
import { shouldReload } from "../src/lib/new-build";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};

ok(shouldReload("4ee702ab6", "e1f1a34c4", null), "a newer build reloads");
ok(!shouldReload("4ee702ab6", "4ee702ab6", null), "same build: no reload (a real bug, not a deploy)");
ok(!shouldReload("4ee702ab6", "e1f1a34c4", "e1f1a34c4"), "only once per build: no reload loop");
ok(shouldReload("4ee702ab6", "5d0489187", "e1f1a34c4"), "a later deploy may reload again");
ok(!shouldReload("local", "e1f1a34c4", null), "local builds never reload");
ok(!shouldReload("4ee702ab6", "local", null), "a local server never triggers it");
ok(!shouldReload("4ee702ab6", undefined, null), "no answer: no reload");
ok(!shouldReload("4ee702ab6", "<html>", null), "a page instead of JSON: no reload");

const src = (p: string) => readFileSync(p, "utf8");
ok(/reloadIfNewBuild\(\)/.test(src("src/app/error.tsx")), "the crash page checks for a new build");
const version = src("src/app/api/version/route.ts");
ok(/NEXT_PUBLIC_BUILD/.test(version) && /no-store/.test(version), "/api/version answers with the live build, uncached");
const sw = src("public/sw.js");
ok(/if \(p\.startsWith\("\/api\/"\)[^\n]*\) return;/.test(sw), "the service worker leaves /api/ (so /api/version) to the network");
ok(/reloadIfNewBuild\(\)/.test(src("src/app/global-error.tsx")), "a crash in the root layout checks for a new build too");
const nb = src("src/lib/new-build.ts");
ok(/AbortController/.test(nb) && /isTyping\(\)/.test(nb), "the check gives up after a few seconds and never reloads under someone typing");
ok(/NEXT_PUBLIC_BUILD/.test(src("next.config.ts")), "next.config sets the build the page compares with");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
