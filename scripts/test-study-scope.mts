// Checks for src/lib/study-scope.ts (My Study's "this site only / Everything", hub 3398dc66).
// Run: npx tsx scripts/test-study-scope.mts
import { catalog } from "../src/lib/catalog";
import { LIBRARY_SHELVES } from "../src/lib/site";
import { fromOtherSite, inScope, itemSide } from "../src/lib/study-scope";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};
const worksOn = (lib: boolean) => catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id) === lib).flatMap((r) => r.collections.flatMap((c) => c.items.map((i) => i.work).filter((w): w is string => !!w)));
const lit = worksOn(true)[0], scr = worksOn(false).find((w) => itemSide(w) === "scriptures")!;
check("a Library shelf book is the library's", itemSide(lit), "library");
check("a scripture is Verses Across'", itemSide(scr), "scriptures");
check("every Library shelf work is the library's", worksOn(true).every((w) => itemSide(w) === "library"), true);
check("an unknown work counts as both", itemSide("no-such-work"), "both");
check("Library Across: its book shows", inScope(lit, "site", "library"), true);
check("Library Across: a scripture is hidden", inScope(scr, "site", "library"), false);
check("Library Across: Everything shows a scripture", inScope(scr, "all", "library"), true);
check("Verses Across: a library book is hidden", inScope(lit, "site", "scriptures"), false);
check("Verses Across: its scripture shows", inScope(scr, "site", "scriptures"), true);
check("unknown shows on both sites", [inScope("x", "site", "library"), inScope("x", "site", "scriptures")], [true, true]);
check("unknown is never 'from the other site'", fromOtherSite("x", "library"), false);
check("a scripture is from the other site on Library Across", fromOtherSite(scr, "library"), true);
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
