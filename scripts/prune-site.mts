/**
 * Two sites from one codebase (src/lib/site.ts): before a Cloudflare build, drop the other site's texts, search
 * files and preview pictures from public/, so each Worker ships only its own books (Verses Across: the scriptures and
 * philosophy; Library Across: literature, Freethought, Psychology) and both stay well under the static-file limit.
 *
 * Runs only on Cloudflare's build machines (WORKERS_CI=1), or with PRUNE_SITE=1: on this computer public/ is the
 * working copy, and deleting from it would remove the files from git. (A Library Across build also puts its own logo
 * in place, from brand/library/.)
 *
 *   NEXT_PUBLIC_SITE=library PRUNE_SITE=1 tsx scripts/prune-site.mts   (try it on a throwaway copy only)
 */
import { copyFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalog, sideOfWork } from "../src/lib/catalog";
import { SITE_NAME, SITE_SIDE } from "../src/lib/site";

if (!process.env.WORKERS_CI && !process.env.PRUNE_SITE) {
  console.log(`prune-site: skipped (not a Cloudflare build); ${SITE_NAME} keeps every file locally`);
  process.exit(0);
}

// PRUNE_PUBLIC: another folder to prune instead (for testing on a dummy copy)
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = process.env.PRUNE_PUBLIC || join(ROOT, "public");
const workOfVersion = new Map(catalog.versions.map((v) => [v.id, v.work]));
const known = new Set(catalog.works.map((w) => w.id));

let removed = 0;
function prune(dir: string, belongsElsewhere: (name: string) => boolean) {
  const root = join(PUBLIC, dir);
  if (!existsSync(root)) return;
  for (const name of readdirSync(root)) {
    if (!belongsElsewhere(name)) continue;
    rmSync(join(root, name), { recursive: true, force: true });
    removed++;
  }
}

// /texts/<work>/<version>/<book>.json and /og/<work>/<book>.png: by work
const otherWork = (work: string) => known.has(work) && sideOfWork(work) !== SITE_SIDE;
prune("texts", otherWork);
prune("og", otherWork);
// /search/<version>/…: by the version's work; /search/_library is the Library's all-books index
prune("search", (name) => {
  if (name === "_library") return SITE_SIDE !== "library";
  const work = workOfVersion.get(name);
  return !!work && otherWork(work);
});

// Library Across's own logo (brand/library: logo A, Nov 10): its icons and link-preview picture replace Verses
// Across's in public/ and src/app/ (Next picks up app/icon.png, apple-icon.png, favicon.ico, opengraph-image.png…).
let branded = 0;
if (SITE_SIDE === "library" && !process.env.PRUNE_PUBLIC) {
  const BRAND = join(ROOT, "brand", "library");
  for (const [from, to] of [["public", PUBLIC], ["app", join(ROOT, "src", "app")]] as const) {
    const dir = join(BRAND, from);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      copyFileSync(join(dir, name), join(to, name));
      branded++;
    }
  }
}

// Guard (Dec 30): build-search now makes only this site's indexes on these builds, reading the same NEXT_PUBLIC_SITE
// (src/lib/site.ts) at prebuild as this script does here. If the two ever disagree, stop the build rather than ship a
// site with no search: Library Across must have its all-books index, Verses Across its Bible indexes and not the Library's.
{
  const search = join(PUBLIC, "search");
  const missing =
    SITE_SIDE === "library"
      ? !existsSync(join(search, "_library", "meta.json"))
      : !existsSync(join(search, "kjv", "meta.json")) || existsSync(join(search, "_library"));
  if (missing) {
    console.error(`prune-site: ${SITE_NAME} build, but public/search does not hold this site's indexes (${SITE_SIDE === "library" ? "no _library" : "no kjv, or a _library left over"}); was NEXT_PUBLIC_SITE the same during prebuild?`);
    process.exit(1);
  }
}

console.log(`prune-site: ${SITE_NAME} build, removed ${removed} folders of the other site's books${branded ? `, ${branded} logo files in place` : ""}`);
