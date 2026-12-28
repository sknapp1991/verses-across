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
check("Sirach in Segond 1910 has a filler", gapFillFor("lsg1910", "sir")?.id, "lsg1910-ai-deut");
check("Letter of Jeremiah in Segond (bar 6)", gapFillFor("lsg1910", "bar")?.id, "lsg1910-ai-deut");
check("Segond no longer says coming", gapFillPlanned("lsg1910", "sir"), undefined);
check("Diodati no longer says coming", gapFillPlanned("diodati", "tob"), undefined);
check("Synodal no longer says coming", gapFillPlanned("synodal", "1ma"), undefined);
check("nothing coming for Genesis", gapFillPlanned("synodal", "gen"), undefined);
check("no version says coming any more", ["rvr1909", "lsg1910", "luther1912", "diodati", "synodal"].some((id) => gapFillPlanned(id, "tob")), false);
const lsg = getVersion("lsg1910")!;
check("Segond column with its filler credits the AI version", shownVersion(lsg, "lsg1910-ai-deut").id, "lsg1910-ai-deut");
check("its name says AI translation into French", /^AI translation into French/.test(shownVersion(lsg, "lsg1910-ai-deut").name), true);
check("the Spanish filler is not shown as Segond's", shownVersion(lsg, "rvr1909-ai-deut").id, "lsg1910");
check("the French filler is not shown as RVR's", shownVersion(rvr, "lsg1910-ai-deut").id, "rvr1909");
check("Tobit in Luther 1912 has a filler", gapFillFor("luther1912", "tob")?.id, "luther1912-ai-deut");
check("2 Maccabees in Luther 1912 has a filler", gapFillFor("luther1912", "2ma")?.id, "luther1912-ai-deut");
check("Luther no longer says coming", gapFillPlanned("luther1912", "wis"), undefined);
const luther = getVersion("luther1912")!;
check("Luther column with its filler credits the AI version", shownVersion(luther, "luther1912-ai-deut").id, "luther1912-ai-deut");
check("its name says AI translation into German", /^AI translation into German/.test(shownVersion(luther, "luther1912-ai-deut").name), true);
check("the French filler is not shown as Luther's", shownVersion(luther, "lsg1910-ai-deut").id, "luther1912");
check("Tobit in the Diodati has a filler", gapFillFor("diodati", "tob")?.id, "diodati-ai-deut");
check("Letter of Jeremiah in the Diodati (bar 6)", gapFillFor("diodati", "bar")?.id, "diodati-ai-deut");
check("no filler for a book the Diodati has", gapFillFor("diodati", "gen"), undefined);
const diodati = getVersion("diodati")!;
check("Diodati column with its filler credits the AI version", shownVersion(diodati, "diodati-ai-deut").id, "diodati-ai-deut");
check("its name says AI translation into Italian", /^AI translation into Italian/.test(shownVersion(diodati, "diodati-ai-deut").name), true);
check("the German filler is not shown as Diodati's", shownVersion(diodati, "luther1912-ai-deut").id, "diodati");
check("the Italian filler is not shown in the Riveduta column", shownVersion(getVersion("riveduta")!, "diodati-ai-deut").id, "riveduta");
check("Tobit in the Synodal has a filler", gapFillFor("synodal", "tob")?.id, "synodal-ai-deut");
check("Letter of Jeremiah in the Synodal (bar 6)", gapFillFor("synodal", "bar")?.id, "synodal-ai-deut");
check("2 Maccabees in the Synodal has a filler", gapFillFor("synodal", "2ma")?.id, "synodal-ai-deut");
check("no filler for a book the Synodal has", gapFillFor("synodal", "gen"), undefined);
const synodal = getVersion("synodal")!;
check("Synodal column with its filler credits the AI version", shownVersion(synodal, "synodal-ai-deut").id, "synodal-ai-deut");
check("its name says AI translation into Russian", /^AI translation into Russian/.test(shownVersion(synodal, "synodal-ai-deut").name), true);
check("the Italian filler is not shown as the Synodal's", shownVersion(synodal, "diodati-ai-deut").id, "synodal");
check("the Russian filler is not shown in the Diodati column", shownVersion(diodati, "synodal-ai-deut").id, "diodati");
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
