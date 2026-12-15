// Checks for Guided reading's picking rules (src/lib/guided.ts). Run: npx tsx scripts/test-guided.mts
import { guidedTabs, ownPlanPrompt, pathFits, pickFitting, planAllowed, planForBook, suggestPlan } from "../src/lib/guided";
import { religionsOfWork } from "../src/components/my-scriptures";
import { PLANS } from "../src/lib/plans";
import { STUDY_PATHS } from "../src/lib/study-paths";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};
check("tabs", guidedTabs(false), ["foryou", "plans", "paths", "themes"]);
check("library has no Paths tab", guidedTabs(true), ["foryou", "plans", "themes"]);
check("John -> Gospels", planForBook("bible", "jhn"), "gospels-30");
check("Psalms -> Psalms", planForBook("bible", "psa"), "psalms-30");
check("Genesis -> Bible in a year", planForBook("bible", "gen"), "bible-365");
check("Quran -> Quran", planForBook("quran", "quran"), "quran-30");
check("unknown work -> null", planForBook("odyssey", "odyssey"), null);
const order = PLANS.filter((p) => !p.starter).map((p) => p.id);
const bibleOnly = ["christianity"];
check("because John", suggestPlan({ last: { work: "bible", book: "jhn" }, order, started: [], chosen: [], religionsOf: religionsOfWork }), { id: "gospels-30", because: true });
check("already started: falls back, not because", suggestPlan({ last: { work: "bible", book: "jhn" }, order, started: ["gospels-30"], chosen: bibleOnly, religionsOf: religionsOfWork })?.because, false);
const bibleSug = suggestPlan({ last: { work: "quran", book: "quran" }, order, started: [], chosen: bibleOnly, religionsOf: religionsOfWork });
check("Bible-only reader is never sent to the Quran plan", bibleSug && planAllowed(bibleSug.id, bibleOnly, religionsOfWork), true);
check("Quran plan not allowed for Bible-only", planAllowed("quran-30", bibleOnly, religionsOfWork), false);
check("no plan left -> null", suggestPlan({ last: null, order, started: order, chosen: [], religionsOf: religionsOfWork }), null);
check("pickFitting inside", pickFitting([1, 2, 3], (n) => n > 1)?.item, 2);
check("pickFitting prefers", pickFitting([1, 2, 3], (n) => n > 1, (n) => n === 3)?.item, 3);
check("pickFitting outside flag", pickFitting([1, 2], () => false), { item: 1, outside: true });
check("pickFitting empty", pickFitting([], () => true), null);
check("no choice: every path fits", STUDY_PATHS.every((p) => pathFits(p, [], religionsOfWork)), true);
check("prompt", ownPlanPrompt(false), "Make me a 7-day plan on forgiveness");
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
