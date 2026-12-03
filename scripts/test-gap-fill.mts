/**
 * Checks for "Fill the gaps" (roadmap row AX): src/lib/catalog.ts gapFillFor / gapFillPlanned / shownVersion /
 * versionsForWork. AI text must never be credited to the human version whose column it stands in.
 * Run: npx tsx scripts/test-gap-fill.mts
 */
import { catalog, gapFillFor, gapFillPlanned, getVersion, shownVersion, versionsForWork } from "../src/lib/catalog";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

const rvr = getVersion("rvr1909")!;
const kjv = getVersion("kjv")!;
// which filler for which book
check("Tobit in RVR 1909 has a filler", gapFillFor("rvr1909", "tob")?.id, "rvr1909-ai-deut");
check("Letter of Jeremiah (bar 6) is in Baruch", gapFillFor("rvr1909", "bar")?.id, "rvr1909-ai-deut");
check("no filler for a book RVR has", gapFillFor("rvr1909", "gen"), undefined);
check("no filler for Esther's Greek additions yet", gapFillFor("rvr1909", "sus"), undefined);
check("no filler for KJV", gapFillFor("kjv", "tob"), undefined);
check("Segond says coming", gapFillPlanned("lsg1910", "sir"), "French");
check("nothing coming for Genesis", gapFillPlanned("lsg1910", "gen"), undefined);
// credits follow the text shown
check("column with the filler credits the AI version", shownVersion(rvr, "rvr1909-ai-deut").id, "rvr1909-ai-deut");
check("the AI version is labelled AI", shownVersion(rvr, "rvr1909-ai-deut").kind, "ai");
check("its name says AI translation into Spanish", /^AI translation into Spanish/.test(shownVersion(rvr, "rvr1909-ai-deut").name), true);
check("no gap: the column's own version", shownVersion(rvr, undefined).id, "rvr1909");
check("a filler of another version is ignored", shownVersion(kjv, "rvr1909-ai-deut").id, "kjv");
check("unknown id is ignored", shownVersion(rvr, "nope").id, "rvr1909");
// the picker
check("fillers are not in the version picker", versionsForWork("bible").some((v) => v.fillsGap), false);
check("RVR 1909 is in the picker", versionsForWork("bible").some((v) => v.id === "rvr1909"), true);
// every filler is consistent
for (const v of catalog.versions.filter((x) => x.fillsGap)) {
  const of = getVersion(v.fillsGap!.of);
  check(`${v.id}: fills a real version`, !!of, true);
  check(`${v.id}: same work and language`, [v.work, v.language], [of?.work, of?.language]);
  check(`${v.id}: is AI`, v.kind, "ai");
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
