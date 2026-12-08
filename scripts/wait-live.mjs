#!/usr/bin/env node
// Wait until a commit is live: the site's /api/version names that commit or a later one on main.
// (Nov 25, hub review: when commits land minutes apart, Workers Builds skips the older builds, so waiting on one
// commit's own build can hang; what matters is whether the live site includes it.)
// Dec 8: builds can also finish out of order, so an OLDER build can land after a newer one and roll the site back
// (the trees page went "not found" minutes after LIVE). So once the build includes the commit, it must still include
// it for --settle minutes (default 8) before LIVE; a rollback during that time goes back to waiting. With
// --page <path> --expect <text>, that page must also show the text (proof from the page, not only the version).
//   node scripts/wait-live.mjs [sha] [--site verses|library] [--minutes 40] [--settle 8] [--page /x --expect "words"]
// From Git Bash, prefix MSYS_NO_PATHCONV=1 when using --page, or it rewrites "/read/..." into a Windows path.
// Prints LIVE <build> or NOT LIVE after the time limit (exit 1).
import { execFileSync } from "node:child_process";

const a = process.argv.slice(2);
const opt = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const sha = a[0] && !a[0].startsWith("--") ? a[0] : execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const origin = opt("--site", "verses") === "library" ? "https://libraryacross.com" : "https://versesacross.com";
const end = Date.now() + Number(opt("--minutes", 40)) * 60_000;
const settleMs = Number(opt("--settle", 8)) * 60_000;
const page = opt("--page", "");
const expect = opt("--expect", "");

/** true when `sha` is the build or an ancestor of it (the build includes the change). */
const includes = (build) => {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", sha, build], { stdio: "ignore" });
    return true;
  } catch {
    return false; // not an ancestor, or a build commit this checkout doesn't have yet
  }
};

/** The page check, when one was asked for. */
const pageOk = async () => {
  if (!page || !expect) return true;
  const r = await fetch(`${origin}${page}${page.includes("?") ? "&" : "?"}t=${Date.now()}`, { headers: { "cache-control": "no-cache" } });
  return r.ok && (await r.text()).includes(expect);
};

let last = "";
let since = 0; // when the live build first included the commit (0: not now)
while (Date.now() < end) {
  try {
    const r = await fetch(`${origin}/api/version?t=${Date.now()}`, { headers: { "cache-control": "no-cache" } });
    if (r.ok) {
      const { build } = await r.json();
      if (build !== last) console.log(`live build: ${build}`);
      last = build;
      if (build && build !== "local" && includes(build) && (await pageOk())) {
        if (!since) since = Date.now();
        if (Date.now() - since >= settleMs) {
          console.log(`LIVE ${build} (includes ${sha.slice(0, 9)}; held ${Math.round(settleMs / 60_000)} min${page ? `; ${page} shows the text` : ""})`);
          process.exit(0);
        }
      } else if (since) {
        console.log(`rolled back or page missing (build ${build}): waiting again`);
        since = 0;
      }
    }
  } catch {
    /* a blip: try again */
  }
  await new Promise((res) => setTimeout(res, 30_000));
}
console.log(`NOT LIVE after the time limit (last build seen: ${last || "none"})`);
process.exit(1);
