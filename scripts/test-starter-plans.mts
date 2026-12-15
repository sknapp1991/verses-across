// Checks for "New here? Start here" (src/lib/starter-plans.ts, plans.ts) and calm progress (simple-home.ts welcomeBack).
// Run: npx tsx scripts/test-starter-plans.mts
import { booksOfWork } from "../src/lib/catalog";
import { ALL_PLANS, dayNote, isOwnPlan, planDays, STARTER_PLANS } from "../src/lib/plans";
import { walkOf } from "../src/lib/plan-walk";
import { isStarterId, showStartHere, STARTERS, starterDays, startersFor, startersOrdered, tipsDue } from "../src/lib/starter-plans";
import { welcomeBack } from "../src/lib/simple-home";
import { levelNote } from "../src/components/progress-panel";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};

// every reference exists in the catalog, with a chapter inside the book; no chapter is repeated within a plan
for (const s of STARTERS) {
  const seen = new Set<string>();
  let bad = 0, dup = 0;
  for (const day of starterDays(s))
    for (const r of day.refs) {
      const b = booksOfWork(r.work).find((x) => x.id === r.book);
      if (!b || !b.chapters || r.chapter < 1 || r.chapter > b.chapters) bad++;
      const k = `${r.book}/${r.chapter}`;
      if (seen.has(k)) dup++;
      seen.add(k);
    }
  check(`${s.id}: references exist in the catalog`, bad, 0);
  check(`${s.id}: no chapter twice`, dup, 0);
  check(`${s.id}: every day has a one-line note`, s.days.every((d) => d.note.length > 10 && d.note.length < 240 && !d.note.includes("\n")), true);
  check(`${s.id}: 4 or 5 tips`, s.tips.length >= 4 && s.tips.length <= 5, true);
  check(`${s.id}: no day is more than 3 chapters`, starterDays(s).every((d) => d.refs.length <= 3), true);
}
const bible = STARTERS.find((s) => s.id === "start-bible-14")!;
const quran = STARTERS.find((s) => s.id === "start-quran-10")!;
check("bible starter is 14 days", bible.days.length, 14);
check("quran starter day 1 is Al-Fatiha, day 7 Yusuf, day 8 Maryam", [quran.days[0].refs[0].chapters, quran.days[6].refs[0].chapters, quran.days[7].refs[0].chapters], [[1], [12], [19]]);
check("quran starter never opens with Al-Baqarah", starterDays(quran).some((d) => d.refs.some((r) => r.chapter === 2)), false);

// they are ordinary plans: planDays and notes work, the walk carries the day's note, starters are never "own" (stopped, not deleted)
const plan = STARTER_PLANS.find((p) => p.id === "start-bible-14")!;
check("starter plans on this site", STARTER_PLANS.length, 4);
check("planDays = starter days", planDays(plan).map((d) => d.length), starterDays(bible).map((d) => d.refs.length));
check("day note", dayNote(plan, 0), bible.days[0].note);
check("note beyond the plan is null", dayNote(plan, 99), null);
check("starter is not the reader's own plan", isOwnPlan(plan), false);
check("a custom plan is", isOwnPlan({ fixedDays: [] }), true);
check("a made-up plan is not", isOwnPlan(ALL_PLANS[0]), false);
const days = planDays(plan);
const start = new Date(2026, 11, 1, 9).getTime();
const w = walkOf([{ id: plan.id, name: plan.name, start, days, notes: days.map((_, i) => dayNote(plan, i)) }], { work: "bible", book: "mrk", chapter: 1 }, () => false, start + 60_000);
check("walk: day 1, note carried", [w?.day, w?.note], [1, bible.days[0].note]);
check("walk: next is Mark 2, later the same day", [w?.next?.chapter, w?.nextDay], [2, 1]);

// entry points
check("Bible choice -> one starter", startersFor(["christianity"]).map((s) => s.id), ["start-bible-14"]);
check("Qur'an choice -> one starter", startersFor(["islam"]).map((s) => s.id), ["start-quran-10"]);
check("Everything -> all four (a chooser)", startersFor([]).length, 4);
check("Judaism alone has none: all four", startersFor(["judaism"]).length, 4);
check("two traditions -> two", startersFor(["christianity", "islam"]).length, 2);
check("Plans list puts the reader's tradition first", startersOrdered(["islam"])[0].id, "start-quran-10");
check("new reader sees the link", showStartHere({ hasLast: false, anyPlanStarted: false, library: false }), true);
check("not with reading history", showStartHere({ hasLast: true, anyPlanStarted: false, library: false }), false);
check("not with a plan started", showStartHere({ hasLast: false, anyPlanStarted: true, library: false }), false);
check("never on Library Across", showStartHere({ hasLast: false, anyPlanStarted: false, library: true }), false);
check("tips: day 1 of a starter", tipsDue("start-bible-14", 0, []), true);
check("tips: not on day 2", tipsDue("start-bible-14", 1, []), false);
check("tips: once dismissed, never", tipsDue("start-bible-14", 0, ["start-bible-14"]), false);
check("tips: not for other plans", tipsDue("psalms-30", 0, []), false);
check("isStarterId", [isStarterId("start-quran-10"), isStarterId("psalms-30")], [true, false]);

// calm progress
const now = new Date(2026, 11, 15, 10);
check("welcome back after days away", welcomeBack(new Set(["2026-12-10"]), now), true);
check("not when read today", welcomeBack(new Set(["2026-12-10", "2026-12-15"]), now), false);
check("not when read yesterday", welcomeBack(new Set(["2026-12-14"]), now), false);
check("not with no history", welcomeBack(new Set(), now), false);
check("level note is plain", levelNote(2, "Seeker", false), "Level 2: Seeker");
check("top level note", levelNote(60, "Master", true), "Highest level reached: Master");
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
