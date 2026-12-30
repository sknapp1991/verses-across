// Checks for the Bible-in-a-year plans (src/lib/reading-plans.ts, plans.ts): M'Cheyne's calendar as data, chapters that
// come up more than once, the Plans list's grouped row, "pick up where you left off", and the catch-up words.
// Run: npx tsx scripts/test-reading-plans.mts
import { booksOfWork, type BookRef } from "../src/lib/catalog";
import { dayIndex } from "../src/lib/local-day";
import { ALL_PLANS, catchUp, dayNote, isOwnPlan, planDays, planRows, planStanding, PLANS } from "../src/lib/plans";
import { mcheyneDays, numberPasses, parsePiece, pickUpStart, repeatDone, timesSince, type PlanRef } from "../src/lib/reading-plans";
import MCHEYNE from "../data/reading-plans/mcheyne.json";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};
const key = (r: BookRef) => `${r.book} ${r.chapter}`;

/* ---- ids unchanged (started plans keep their progress) ---- */
const ids = ALL_PLANS.map((p) => p.id);
for (const id of ["gospels-30", "psalms-30", "nt-90", "bible-365", "torah-50", "quran-30", "gita-18", "dhp-26", "mn-76", "ys-4", "pride-31", "frankenstein-14", "jane-eyre-20"]) check(`id still there: ${id}`, ids.includes(id), true);
check("ids are unique", new Set(ids).size, ids.length);
const bible = ALL_PLANS.find((p) => p.id === "bible-365")!;
const bd = planDays(bible);
check("bible-365: 365 days, Genesis 1 first, Revelation 22 last", [bd.length, key(bd[0][0]), key(bd[364][bd[364].length - 1])], [365, "gen 1", "rev 22"]);
check("bible-365: every Bible chapter once", bd.flat().length, 1189);
check("bible-365 has no fixed days and is not the reader's own", [!!bible.fixedDays, isOwnPlan(bible)], [false, false]);

/* ---- M'Cheyne as data ---- */
const m = ALL_PLANS.find((p) => p.id === "mcheyne-365")!;
check("mcheyne: offered on Verses Across", PLANS.some((p) => p.id === "mcheyne-365"), true);
check("mcheyne: built in, stopped not deleted", [m.builtIn, isOwnPlan(m), m.repeats], [true, false, true]);
const md = planDays(m);
check("mcheyne: fixed days count 365", [m.days, md.length, (MCHEYNE.days as unknown[]).length], [365, 365, 365]);
check("mcheyne: four readings every day in the data", (MCHEYNE.days as string[][][]).every((d) => d.length === 4 && d.every((r) => r.length >= 1)), true);
check("mcheyne: every piece parses", (MCHEYNE.days as string[][][]).every((d) => d.every((r) => r.every((x) => !!parsePiece(x)))), true);
let bad = 0;
const occ: Record<string, number> = {};
for (const d of md)
  for (const r of d) {
    const b = booksOfWork("bible").find((x) => x.id === r.book);
    if (!b || !b.chapters || r.chapter < 1 || r.chapter > b.chapters) bad++;
    occ[key(r)] = (occ[key(r)] ?? 0) + 1;
  }
check("mcheyne: every chapter exists in the catalog", bad, 0);
const nt = booksOfWork("bible").filter((b) => b.collection.id === "nt");
const ot = booksOfWork("bible").filter((b) => b.collection.id === "ot");
const chaps = (bs: typeof nt) => bs.flatMap((b) => Array.from({ length: b.chapters ?? 0 }, (_, i) => `${b.id} ${i + 1}`));
const split = new Set(["luk 1", "psa 78", "psa 119", "exo 12", "isa 9", "isa 10", "deu 28", "jos 6", "jdg 11", "2ch 6", "zec 13"]);
check("mcheyne: the whole Bible (1,189 chapters) is in it", Object.keys(occ).length, 1189);
check("mcheyne: New Testament and Psalms twice (split chapters more)", [...chaps(nt), ...chaps(ot.filter((b) => b.id === "psa"))].filter((k) => (split.has(k) ? occ[k] < 4 : occ[k] !== 2)), []);
check("mcheyne: rest of the Old Testament once (split chapters twice)", chaps(ot.filter((b) => b.id !== "psa")).filter((k) => occ[k] !== (split.has(k) ? 2 : 1)), []);
check("mcheyne: no chapter twice on one day", md.filter((d) => new Set(d.map(key)).size !== d.length).length, 0);
// spot checks against the 1878 printing (docs/reading-plans.md)
check("Jan 1", md[0].map(key), ["gen 1", "mat 1", "ezr 1", "act 1"]);
check("Feb 28: Exodus 11 and 12:1-21", [md[58].map(key), (md[58][1] as PlanRef).part], [["exo 11", "exo 12", "luk 14", "job 29", "1co 15"], "1–21"]);
check("Mar 1: Exodus 12:22 to the end, second time Exodus 12 comes up", [(md[59][0] as PlanRef).part, (md[59][0] as PlanRef).pass], ["22 to the end", 2]);
check("Feb 28's note names the part", dayNote(m, 58), "Part of a chapter today: Exodus 12:1–21.");
check("Aug 8: Jeremiah 36 and 45", md[219].map(key), ["rut 1", "act 26", "jer 36", "jer 45", "psa 9"]);
const jun22 = md[172].find((x) => x.book === "psa") as PlanRef;
check("Jun 22: Deuteronomy 27-28:19 and Psalm 119:1-24", [md[172].map(key), jun22.part, dayNote(m, 172)], [["deu 27", "deu 28", "psa 119", "isa 54", "mat 2"], "1–24", "Part of a chapter today: Deuteronomy 28:1–19, Psalm 119:1–24."]);
check("Psalm 119's 14 parts are numbered 1 to 14", md.flat().filter((r) => key(r) === "psa 119").map((r) => (r as PlanRef).pass ?? 1), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
check("Aug 4: the secret column starts the Psalms again", key(md[215][md[215].length - 2]), "psa 1");
check("Dec 31", md[364].map(key), ["2ch 36", "rev 22", "mal 4", "jhn 21"]);
check("a day with no part has no note", dayNote(m, 0), null);
check("38 part-chapter pieces", md.flat().filter((r) => (r as PlanRef).part).length, 38);
check("mcheyneDays is cached (same object each time)", mcheyneDays() === mcheyneDays(), true);

/* ---- chapters that come up more than once ---- */
const r = (book: string, chapter: number, pass?: number): PlanRef => ({ work: "bible", book, chapter, ...(pass ? { pass } : {}) });
check("numberPasses", numberPasses([{ refs: [r("jhn", 3)] }, { refs: [r("jhn", 3), r("jhn", 4)] }]).map((d) => d.refs.map((x) => x.pass ?? 1)), [[1], [2, 1]]);
const since = 1000;
check("timesSince: nothing", timesSince(undefined, since), 0);
check("timesSince: an old mark doesn't count", timesSince({ createdAt: 10 }, since), 0);
check("timesSince: old mark + plan tick + re-read", timesSince({ createdAt: 10, again: [500, 2000], planAt: [3000] }, since), 2);
check("first time: one tick is enough", repeatDone({ createdAt: 2000 }, r("jhn", 3), since), true);
check("second time: one tick is not enough", repeatDone({ createdAt: 2000 }, r("jhn", 3, 2), since), false);
check("second time: two ticks are", repeatDone({ createdAt: 2000, planAt: [5000] }, r("jhn", 3, 2), since), true);
check("ticks from before the plan don't count", repeatDone({ createdAt: 10, again: [20] }, r("jhn", 3), since), false);

/* ---- starting any day, missed days, pick up where you left off ---- */
const days = [[r("psa", 1)], [r("psa", 2)], [r("psa", 3)], [r("psa", 4)], [r("psa", 5)]];
const start = new Date(2026, 11, 29, 21, 30).getTime(); // a late-evening start
const ticked = new Set<number>();
const done = (x: BookRef) => ticked.has(x.chapter);
let st = planStanding(days, start, done, start + 60_000);
check("day 1 is the day you start (even late in the evening)", [st.calendar, st.next, st.behind], [0, 0, 0]);
st = planStanding(days, start, done, new Date(2026, 11, 30, 0, 5).getTime());
check("after midnight it is day 2", [st.calendar, st.behind], [1, 1]);
ticked.add(1);
const now = new Date(2027, 0, 2, 8).getTime(); // day 5, only day 1 read
st = planStanding(days, start, done, now);
check("missed days: next is day 2, 3 days behind (day 5 on the calendar)", [st.next, st.calendar, st.behind], [1, 4, 3]);
const moved = pickUpStart(st.next, now);
const st2 = planStanding(days, moved, done, now);
check("pick up: day 2 is today, nothing behind, nothing read lost", [st2.next, st2.calendar, st2.behind, st2.finished], [1, 1, 0, 1]);
check("pick up: next day is day 3", planStanding(days, moved, done, now + 86_400_000).calendar, 2);
// across a daylight-saving change (US: March 14 2027)
const dst = new Date(2027, 2, 15, 7).getTime();
check("pick up across a clock change", dayIndex(pickUpStart(3, dst), dst), 3);
check("pick up at day 1 is today", dayIndex(pickUpStart(0, now), now), 0);
const words = catchUp(1);
check("catch-up words: names the day, offers both ways", [words.before.includes("day 2"), words.button, words.done], [true, "pick up where you left off", "Day 2 is today’s reading now."]);
check("catch-up words: no 'behind', 'failed' or 'missed out'", /behind|fail|missed out|streak/i.test(Object.values(words).join(" ")), false);

/* ---- the Plans list: one row for the Bible in a year ---- */
const rows = planRows(PLANS.filter((p) => !p.starter));
const group = rows.find((x) => Array.isArray(x)) as typeof PLANS | undefined;
check("Bible in a year: one row, two choices (Bible order first)", group?.map((p) => p.id), ["bible-365", "mcheyne-365"]);
check("the row sits where bible-365 was", rows.findIndex((x) => Array.isArray(x)), PLANS.filter((p) => !p.starter).findIndex((p) => p.id === "bible-365"));
check("one started: the other shows as a plain row", planRows(PLANS.filter((p) => !p.starter && p.id !== "bible-365")).some((x) => Array.isArray(x)), false);
check("each choice says its order", [bible.order, m.order].every((o) => !!o && o.length < 80), true);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
