/**
 * Checks for "Read this book in N days" (Dec 23): src/lib/book-plans.ts and how it fits plans.ts, plan-walk.ts,
 * book-plan-progress.ts, depth.ts and sync.
 * Run: npx tsx scripts/test-book-plans.mts
 *
 *  - splitting: every day has a chapter, in order, nothing lost; uneven chapters balanced by size (real Psalms text when
 *    it's on disk); "N chapters a day"; a kept split that no longer fits falls back evenly
 *  - the paces offered: none for one chapter, never more days than chapters, no repeats, three in Simple mode
 *  - catch-up: days waiting never lose progress; ahead and on track; done for today
 *  - local days: midnight and a daylight-saving change (America/New_York)
 *  - sync: book plans ride the "plans" area entry by entry (two devices' plans both kept, the newer pace wins),
 *    an older client's view ignores them
 *  - the reader's automatic tick (once per chapter per plan; an untick stays), the reader's line, XP per plan day
 *    (once each, at most 3 a day, never taken back), Safari 15.6 rules in the new files
 */
process.env.TZ = "America/New_York";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const store = new Map<string, string>();
const g = globalThis as Record<string, unknown>;
g.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
};
g.window = { localStorage: g.localStorage, dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} };

const B = await import("../src/lib/book-plans");
const P = await import("../src/lib/plans");
const W = await import("../src/lib/plan-walk");
const BP = await import("../src/lib/book-plan-progress");
const D = await import("../src/lib/depth");
const A = await import("../src/lib/achievements");
const L = await import("../src/lib/local-day");
const SM = await import("../src/lib/sync-merge");
type BookRef = import("../src/lib/catalog").BookRef;
type Stats = import("../src/lib/achievements").Stats;

let pass = 0,
  fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got),
    b = JSON.stringify(want);
  if (a === b) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}: got ${a}, want ${b}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/* ---- 1. splitting ---- */
{
  check("even: 50 chapters in 10 days", B.splitByWeight(new Array(50).fill(1), 10), new Array(10).fill(5));
  const s = B.splitByWeight(new Array(50).fill(1), 14);
  check("50 in 14: 14 days, all 50 chapters, 3 or 4 a day", [s.length, sum(s), s.every((x) => x === 3 || x === 4)], [14, 50, true]);
  check("more days than chapters: one a day", B.splitByWeight([5, 5, 5], 10), [1, 1, 1]);
  check("one day: the whole book", B.splitByWeight([1, 2, 3], 1), [3]);
  check("no chapters: no days", B.splitByWeight([], 5), []);
  // uneven: one long chapter, many short ones (e.g. Psalm 119 among short psalms)
  const w = [10, 10, 10, 10, 100, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10];
  const u = B.splitByWeight(w, 5);
  const dayW: number[] = [];
  let at = 0;
  for (const k of u) {
    dayW.push(sum(w.slice(at, at + k)));
    at += k;
  }
  check("uneven: 5 days, every chapter once, each day ≥ 1", [u.length, sum(u), u.every((x) => x >= 1)], [5, 15, true]);
  check("uneven: the long chapter's day has only a little else", dayW[u.findIndex((_, i) => sum(u.slice(0, i + 1)) >= 5)] <= 120, true);
  check("uneven: balanced better than by count", Math.max(...dayW) < Math.max(...B.splitByWeight(new Array(15).fill(1), 5).map((k, i, a) => sum(w.slice(sum(a.slice(0, i)), sum(a.slice(0, i)) + k)))), true);
  check("broken sizes count as average", B.splitByWeight([NaN, -1, 0, 4, 4, 4], 3), [2, 2, 2]);
  // real text: Psalms (KJV) in 30 days, balanced by characters
  const f = path.join(root, "public/texts/bible/kjv/psa.json");
  if (existsSync(f)) {
    const book = JSON.parse(readFileSync(f, "utf8")) as { chapters: Record<string, { verses: { t?: string }[] }> };
    const sizes = Array.from({ length: 150 }, (_, i) => B.chapterSize(book.chapters[String(i + 1)]));
    const split = B.splitFor({ kind: "days", days: 30 }, 150, sizes);
    const perDay: number[] = [];
    let c = 0;
    for (const k of split) {
      perDay.push(sum(sizes.slice(c, c + k)));
      c += k;
    }
    const byCount = B.splitFor({ kind: "days", days: 30 }, 150, null);
    const perDayCount: number[] = [];
    c = 0;
    for (const k of byCount) {
      perDayCount.push(sum(sizes.slice(c, c + k)));
      c += k;
    }
    const spread = (a: number[]) => {
      const m = sum(a) / a.length;
      return Math.sqrt(sum(a.map((x) => (x - m) * (x - m))) / a.length) / m;
    };
    console.log(`  Psalms in 30 days: day sizes vary ${(spread(perDay) * 100).toFixed(0)}% by text, ${(spread(perDayCount) * 100).toFixed(0)}% by count`);
    check("real Psalms: 30 days, all 150", [split.length, sum(split)], [30, 150]);
    check("real Psalms: more even by text than by count", spread(perDay) < spread(perDayCount), true);
    check("real Psalms: Psalm 119 is a day of its own or nearly", split[perDay.indexOf(Math.max(...perDay))] <= 2, true);
  } else console.log("  (no public/texts/bible/kjv/psa.json here: the real-text check is skipped)");

  check("2 a day: 7 chapters", B.splitByCount(7, 2), [2, 2, 2, 1]);
  check("1 a day", B.splitByCount(3, 1), [1, 1, 1]);
  check("perDay pace splits by count even with sizes", B.splitFor({ kind: "perDay", perDay: 3 }, 7, [1, 1, 1, 100, 1, 1, 1]), [3, 3, 1]);
  check("validSplit: fits", B.validSplit([2, 3], 5), true);
  check("validSplit: wrong total / zero / fraction / not a list", [B.validSplit([2, 2], 5), B.validSplit([5, 0], 5), B.validSplit([2.5, 2.5], 5), B.validSplit("x", 5)], [false, false, false, false]);
  const fb = B.daysOfSplit("bible", "gen", [10, 10], 50);
  check("a split that no longer fits: even over the same days", [fb.length, fb[0].length, fb[1][0].chapter], [2, 25, 26]);
  check("days of a split: refs in order", B.daysOfSplit("bible", "rut", [1, 2, 1], 4).map((d) => d.map((r) => r.chapter)), [[1], [2, 3], [4]]);
  check("span labels", [B.spanLabel([{ work: "w", book: "b", chapter: 5 }]), B.spanLabel([5, 6].map((chapter) => ({ work: "w", book: "b", chapter })))], ["chapter 5", "chapters 5–6"]);
}

/* ---- 2. ids, defs, paces ---- */
{
  check("id round trip", B.parseBookPlanId(B.bookPlanId("bible", "gen")), { work: "bible", book: "gen" });
  check("not a book plan id", [B.parseBookPlanId("gospels-30"), B.parseBookPlanId("book:bible"), B.parseBookPlanId("book:Bible/gen")], [null, null, null]);
  check("one-chapter books get no plan", [B.canPlan("bible", "oba"), B.canPlan("bible", "gen"), B.canPlan("bible", "nope")], [false, true, false]);
  check("one-chapter: no paces", B.paceOptions(1), []);
  const def = B.bookPlanDef("book:bible/gen", { start: 0, split: B.splitByWeight(new Array(50).fill(1), 14) });
  check("def: name, days, side, kind", [def?.name, def?.days, def?.side, def?.bookPlan, P.isOwnPlan(def!)], ["Genesis in 14 days", 14, "scriptures", true, false]);
  check("def: every chapter once", P.planDays(def!).flat().length, 50);
  check("def: a one-chapter book or unknown id gives none", [B.bookPlanDef("book:bible/oba", { start: 0 }), B.bookPlanDef("book:bible/zzz", { start: 0 })], [null, null]);
  const lib = B.bookPlanDef("book:lit-frankenstein/frankenstein", { start: 0, split: [] });
  check("a Library Across book: a plan, on its side", [lib !== null, lib?.side, lib?.days], [true, "library", 1]);
  check("Simple mode, short books: a sensible pair", [4, 5, 6, 7].map((n) => B.paceOptions(n, true).map((o) => o.days)), [[2, 3, 4], [3, 5], [3, 6], [3, 4, 7]]);
  for (const n of [2, 3, 4, 16, 50, 150, 1189]) {
    const o = B.paceOptions(n);
    const days = o.map((x) => x.days);
    check(`paces for ${n}: 2..chapters days, no repeats`, [o.length > 0, days.every((d) => d >= 2 && d <= Math.min(n, B.MAX_PLAN_DAYS)), new Set(days).size === days.length], [true, true, true]);
    check(`paces for ${n}: Simple offers at most 3, all day counts`, (() => {
      const s = B.paceOptions(n, true);
      return s.length >= 1 && s.length <= 3 && s.every((x) => x.pace.kind === "days");
    })(), true);
  }
  check("Psalms: comfortable day counts", B.paceOptions(150, true).map((o) => o.days), [30, 60, 90]);
  check("Ruth (4): 3 days, a chapter a day, 2 a day", B.paceOptions(4).map((o) => o.label), ["3 days", "1 chapter a day", "2 chapters a day"]);
}

/* ---- 3. started plans: storage, the list everyone reads ---- */
{
  P.startBookPlan("bible", "gen", B.splitByCount(50, 2), "first", new Date(2026, 11, 20, 9).getTime());
  const started = P.getStartedPlans();
  check("stored as a started plan with its split", [Object.keys(started).includes("book:bible/gen"), started["book:bible/gen"].split?.length], [true, 25]);
  const defs = P.startedPlanDefs(started, []);
  check("listed with the started plans", defs.map((p) => p.id), ["book:bible/gen"]);
  P.startBookPlan("lit-frankenstein", "frankenstein", B.splitByCount(28, 2), "first", 0);
  check("a Library book plan is listed (all sites)", P.startedPlanDefs(P.getStartedPlans(), []).map((p) => p.id).includes("book:lit-frankenstein/frankenstein"), true);
  check("site-only: not listed on Verses Across", P.startedPlanDefs(P.getStartedPlans(), [], true).map((p) => p.id).includes("book:lit-frankenstein/frankenstein"), false);
  P.stopPlan("book:lit-frankenstein/frankenstein");
  P.startBookPlan("bible", "gen", B.splitByCount(50, 5), "again", new Date(2026, 11, 21, 9).getTime());
  check("starting again replaces (new pace, new start)", [P.getStartedPlans()["book:bible/gen"].split?.length, Object.keys(P.getStartedPlans()).length], [10, 1]);
  P.stopPlan("book:bible/gen");
  check("stopped", P.getStartedPlans()["book:bible/gen"], undefined);
}

/* ---- 4. catch-up without guilt, and local days ---- */
{
  const days = B.daysOfSplit("bible", "gen", B.splitByCount(10, 2), 10); // 5 days of 2
  const start = new Date(2026, 11, 1, 21).getTime();
  const read = new Set<number>();
  const done = (r: BookRef) => read.has(r.chapter);
  let s = P.planStanding(days, start, done, new Date(2026, 11, 4, 8).getTime()); // day 4, nothing read
  check("3 days waiting: still day 1, nothing lost", [s.next, s.calendar, s.behind, s.finished], [0, 3, 3, 0]);
  read.add(1).add(2).add(3).add(4);
  s = P.planStanding(days, start, done, new Date(2026, 11, 4, 8).getTime());
  check("caught up two days: day 3 next, 1 waiting", [s.next, s.behind, s.doneForToday], [2, 1, false]);
  read.add(5).add(6);
  s = P.planStanding(days, start, done, new Date(2026, 11, 4, 8).getTime());
  check("all caught up: today's day next, on track", [s.next, s.behind, s.doneForToday], [3, 0, false]);
  read.add(7).add(8);
  s = P.planStanding(days, start, done, new Date(2026, 11, 4, 8).getTime());
  check("today's read: done for today, a day ahead", [s.next, s.behind, s.doneForToday], [4, -1, true]);
  read.add(9).add(10);
  s = P.planStanding(days, start, done, new Date(2026, 11, 4, 8).getTime());
  check("read ahead to the end: finished", [s.next, s.finished, s.doneForToday], [-1, 5, true]);
  // long after the last day: the plan waits (no expiry)
  read.clear();
  s = P.planStanding(days, start, done, new Date(2027, 2, 1).getTime());
  check("weeks after: still waiting at day 1", [s.next, s.calendar], [0, 4]);

  // local days: a plan started at 23:59 is on day 2 at 00:01
  const late = new Date(2026, 11, 1, 23, 59).getTime();
  check("midnight: the next minute is day 2", L.dayIndex(late, new Date(2026, 11, 2, 0, 1).getTime()), 1);
  check("same evening: day 1", L.dayIndex(new Date(2026, 11, 1, 0, 1).getTime(), late), 0);
  // daylight saving (New York springs forward on Mar 8, 2026 and falls back on Nov 1, 2026)
  check("spring forward: Mar 7 noon to Mar 9 00:30 is 2 days", L.dayIndex(new Date(2026, 2, 7, 12).getTime(), new Date(2026, 2, 9, 0, 30).getTime()), 2);
  check("fall back: Oct 31 23:30 to Nov 1 23:30 is 1 day", L.dayIndex(new Date(2026, 9, 31, 23, 30).getTime(), new Date(2026, 10, 1, 23, 30).getTime()), 1);
  check("the time zone is the reader's", new Date(2026, 2, 9).getTimezoneOffset(), 240);
  check("the chooser's last day: 14 days from Dec 23 ends Jan 5", L.ymd(L.addDays(new Date(2026, 11, 23, 22).getTime(), 13)), "2027-01-05");
}

/* ---- 5. sync: the "plans" area, entry by entry ---- */
{
  const phone = { "book:bible/gen": JSON.stringify({ start: 100, split: [25, 25] }) };
  const laptop = { "book:bible/psa": { at: 50, v: JSON.stringify({ start: 90, split: B.splitByCount(150, 5) }) }, "gospels-30": { at: 40, v: JSON.stringify({ start: 80 }) } };
  const m = SM.mergeEntries(phone, laptop, {}, { stamp: 60 });
  check("two devices' plans: all kept", Object.keys(m).sort(), ["book:bible/gen", "book:bible/psa", "gospels-30"]);
  // a new pace on one device, the old one on the other: the newer change wins
  const known = { "book:bible/gen": { at: 60, v: JSON.stringify({ start: 100, split: [25, 25] }) } };
  const m2 = SM.mergeEntries({ "book:bible/gen": JSON.stringify({ start: 100, split: [25, 25] }) }, { "book:bible/gen": { at: 70, v: JSON.stringify({ start: 200, split: [10, 10, 10, 10, 10] }) } }, known, { stamp: 60 });
  check("the newer pace wins", JSON.parse(m2["book:bible/gen"].v!).split.length, 5);
  // a stop on one device reaches the other
  const m3 = SM.mergeEntries({}, { "book:bible/gen": { at: 50, v: JSON.stringify({ start: 100, split: [25, 25] }) } }, { "book:bible/gen": { at: 50, v: JSON.stringify({ start: 100, split: [25, 25] }) } }, { stamp: 80 });
  check("stopped on this device: removed for all", m3["book:bible/gen"].v, null);
  // what a device does with it: applied the way sync.ts applies the plans area
  const live = Object.entries(m).filter(([, e]) => e.v !== null);
  P.setStartedPlans(Object.fromEntries(live.map(([k, e]) => [k, JSON.parse(e.v!)])));
  check("applied: both book plans listed", P.startedPlanDefs(P.getStartedPlans(), []).map((p) => p.id).sort(), ["book:bible/gen", "book:bible/psa", "gospels-30"]);
  // an older client lists only the plan ids it knows (ALL_PLANS), so a book plan is skipped there, and kept
  check("an older client skips them", P.ALL_PLANS.filter((p) => P.getStartedPlans()[p.id]).map((p) => p.id), ["gospels-30"]);
  check("a broken split from sync: still a plan, split evenly", P.planDays(B.bookPlanDef("book:bible/gen", { start: 0, split: [1, 2] })!).length, 2);
  check("sync and storage stay readable: no book names in a plain list", JSON.stringify(P.getStartedPlans()).includes("Genesis"), false);
  P.setStartedPlans({});
}

/* ---- 6. the reader: line, automatic tick, XP ---- */
{
  const days = B.daysOfSplit("bible", "gen", B.splitByCount(50, 2), 50);
  const start = new Date(2026, 11, 1, 9).getTime();
  const read = new Set<number>([1, 2, 3, 4]);
  const now = new Date(2026, 11, 3, 10).getTime(); // day 3
  const w = W.walkOf([{ id: "book:bible/gen", name: "Genesis in 25 days", start, days, bookPlan: true }], { work: "bible", book: "gen", chapter: 5 }, (r) => read.has(r.chapter), now);
  check("reader line: Day 3 of 25: chapters 5–6", [w?.day, w?.total, w?.span], [3, 25, "chapters 5–6"]);
  const w2 = W.walkOf([{ id: "gospels-30", name: "x", start, days }], { work: "bible", book: "gen", chapter: 5 }, (r) => read.has(r.chapter), now);
  check("other plans: no span (their line is unchanged)", w2?.span, null);

  const plan = { id: "book:bible/gen", start, days };
  const g5: BookRef = { work: "bible", book: "gen", chapter: 5 };
  check("auto tick: read today, in the plan, not ticked", BP.shouldAutoTick(g5, plan, ["bible/gen/5"], false, []), "book:bible/gen@" + start + "|5");
  check("auto tick: not read yet (under 30 seconds)", BP.shouldAutoTick(g5, plan, ["bible/gen/4"], false, []), null);
  check("auto tick: already ticked", BP.shouldAutoTick(g5, plan, ["bible/gen/5"], true, []), null);
  check("auto tick: unticked by the reader stays unticked", BP.shouldAutoTick(g5, plan, ["bible/gen/5"], false, ["book:bible/gen@" + start + "|5"]), null);
  check("auto tick: a new plan of the same book ticks again", BP.shouldAutoTick(g5, { ...plan, start: start + 1 }, ["bible/gen/5"], false, ["book:bible/gen@" + start + "|5"]) !== null, true);
  check("auto tick: no plan, no tick", BP.shouldAutoTick(g5, null, ["bible/gen/5"], false, []), null);
  check("auto tick: another book's chapter", BP.shouldAutoTick({ work: "bible", book: "exo", chapter: 5 }, plan, ["bible/exo/5"], false, []), null);

  // XP: each plan day once, at most 3 a day, never taken back
  const before = D.depthCounts(D.readDepth()).plan;
  const today = "2026-12-03";
  // (keys as planDayKeys makes them: "<plan>@<since>#<first>-<last chapter>")
  const key = (i: number) => `book:bible/gen@${start}#${2 * i + 1}-${2 * i + 2}`;
  const got = [0, 1, 2, 3, 4].map((i) => D.notePlanDay(key(i), today));
  check("XP: 3 plan days a day", got, [true, true, true, false, false]);
  check("XP: the same day again counts nothing", D.notePlanDay(key(0), "2026-12-04"), false);
  check("XP: the rest count on a later day", [D.notePlanDay(key(3), "2026-12-04"), D.notePlanDay(key(4), "2026-12-04")], [true, true]);
  check("XP: kept count", D.depthCounts(D.readDepth()).plan - before, 5);
  check("XP: keys are one-way hashes", D.readDepth().plan.every((k) => /^h:[0-9a-f]{10}$/.test(k)), true);
  D.setDepthFromSync({ plan: [] });
  check("XP: a smaller record from sync takes nothing", D.depthCounts(D.readDepth()).plan - before, 5);
  const rule = A.XP_RULES.find((r) => /book plan/.test(r.label));
  check("XP rule: 15 a plan day, a depth line", [rule?.xp, rule?.depth], [15, true]);
  check("XP: 3 days in a day is at most +45", A.depthXpOf({ depthPlan: 3 } as Stats), 45);
  check("XP: a missing count adds nothing", A.depthXpOf({} as Stats), 0);
  check("XP: the depth record cap", D.MAX_PER_KIND.plan, 300);
}

/* ---- 6b. ticks of this plan: only what's read since it began (re-reading a book with a new plan) ---- */
{
  const T = await import("../src/lib/today");
  const start = new Date(2026, 11, 10, 21, 30).getTime();
  const since = B.planDayStart(start);
  check("a plan's day starts at local midnight", since, new Date(2026, 11, 10).getTime());
  const before = new Date(2026, 10, 1).getTime();
  const sameMorning = new Date(2026, 11, 10, 7).getTime();
  check("studied before the plan: doesn't count", B.readSince({ createdAt: before }, since), false);
  check("studied that morning (the plan's day): counts", B.readSince({ createdAt: sameMorning }, since), true);
  check("studied before, studied again since: counts", B.readSince({ createdAt: before, again: [before + 1, new Date(2026, 11, 12).getTime()] }, since), true);
  check("studied again only before: doesn't count", B.readSince({ createdAt: before, again: [before + 1] }, since), false);
  check("not studied: doesn't count", B.readSince(undefined, since), false);

  // a finished John read again: old ticks don't finish the new plan
  const days = B.daysOfSplit("bible", "jhn", B.splitByCount(21, 3), 21);
  const items = new Map<number, { createdAt: number; again?: number[] }>();
  for (let c = 1; c <= 21; c++) items.set(c, { createdAt: before });
  const planDone = (r: BookRef) => B.readSince(items.get(r.chapter), since);
  const now = new Date(2026, 11, 11, 9).getTime();
  check("re-reading: the new plan starts at day 1", P.planStanding(days, start, planDone, now).next, 0);
  items.set(1, { createdAt: before, again: [now] });
  items.set(2, { createdAt: before, again: [now] });
  items.set(3, { createdAt: before, again: [now] });
  check("re-reading: day 1 read again counts", P.planStanding(days, start, planDone, now).next, 1);
  // the lists that show plans use the plan's own reckoning
  const plain = () => true; // (every chapter studied at some time)
  const plan = B.bookPlanDef("book:bible/jhn", { start, split: B.splitByCount(21, 3) })!;
  const today = T.plansToday([{ plan, start, days, isDone: planDone }], plain, now);
  check("Today: the plan's own ticks, not any old tick", [today.length, today[0]?.day], [1, 2]);
  const walk = W.walkOf([{ id: plan.id, name: plan.name, start, days, bookPlan: true, isDone: planDone }], { work: "bible", book: "jhn", chapter: 4 }, plain, now);
  check("reader line: the plan's own ticks", [walk?.day, walk?.span], [2, "chapters 4–6"]);
}

/* ---- 6c. starting, again and over: since (all absolute times) ---- */
{
  const morning = new Date(2026, 11, 10, 8).getTime();
  const evening = new Date(2026, 11, 10, 20).getTime();
  const first = B.bookPlanEntry([3, 3], "first", evening);
  check("first start: counts from local midnight (this morning's read counts)", [first.since, B.readSince({ createdAt: morning }, first.since)], [new Date(2026, 11, 10).getTime(), true]);
  const again = B.bookPlanEntry([3, 3], "again", evening, first);
  check("read it again, same day: this morning's ticks don't count", [again.since, B.readSince({ createdAt: morning }, again.since), B.readSince({ createdAt: first.since + 1, planAt: [evening - 1] }, again.since)], [evening, false, false]);
  check("read it again: a tick after counts", B.readSince({ createdAt: morning, planAt: [evening + 1] }, again.since), true);
  const later = new Date(2026, 11, 14, 9).getTime();
  const pace = B.bookPlanEntry([2, 2, 2], "pace", later, first);
  check("new pace mid-plan: start and since kept, paced now", [pace.start, pace.since, pace.paced], [first.start, first.since, later]);
  const restart = B.bookPlanEntry([2, 2, 2], "restart", later, first);
  check("new pace on day 1: day 1 is today, what was read stays", [restart.start, restart.since], [later, first.since]);
  check("since is an absolute time (the same on every device)", typeof again.since === "number" && again.since === evening, true);
  check("an older entry without since: midnight of its start", B.bookPlanDef("book:bible/rut", { start: evening, split: [2, 2] })?.since, new Date(2026, 11, 10).getTime());

  // the chooser and Stop (book-plan-button.tsx reads these)
  check("chooser: no plan -> Start a first plan", B.chooserFor(null), { mode: "first", label: "Start", startOver: false });
  check("chooser: finished -> Read it again from now", B.chooserFor(-1), { mode: "again", label: "Start", startOver: false });
  check("chooser: day 1 -> start, no question", B.chooserFor(0), { mode: "restart", label: "Start", startOver: false });
  check("chooser: mid-plan -> Use this pace, start over asked", B.chooserFor(3), { mode: "pace", label: "Use this pace", startOver: true });
  check("stop asks only while under way", [B.stopAsks(null), B.stopAsks(-1), B.stopAsks(0), B.stopAsks(5)], [false, false, true, true]);

  // same day, end to end: finish, read it again, nothing carries over
  const days = B.daysOfSplit("bible", "rut", [2, 2], 4);
  const items = new Map<number, { createdAt: number; planAt?: number[] }>();
  for (let c = 1; c <= 4; c++) items.set(c, { createdAt: morning });
  const entry1 = B.bookPlanEntry([2, 2], "first", morning);
  const done1 = (r: BookRef) => B.readSince(items.get(r.chapter), entry1.since);
  check("Ruth read this morning: the first plan is finished", P.planStanding(days, entry1.start, done1, evening).next, -1);
  const entry2 = B.bookPlanEntry([2, 2], "again", evening, entry1);
  const def2 = B.bookPlanDef("book:bible/rut", entry2)!;
  const done2 = (r: BookRef) => B.readSince(items.get(r.chapter), entry2.since);
  check("read it again the same evening: day 1, not finished", P.planStanding(days, entry2.start, done2, evening + 1000).next, 0);
  check("read it again: no XP days yet", BP.planDayKeys(def2, entry2.start, days, (r) => items.get(r.chapter)), []);

  // a finer pace can't mint XP for days already read
  const gen = B.daysOfSplit("bible", "gen", [4, 4], 8);
  const e = B.bookPlanEntry([4, 4], "first", morning);
  const it = new Map<number, { createdAt: number }>();
  for (let c = 1; c <= 4; c++) it.set(c, { createdAt: morning + c });
  const d1 = B.bookPlanDef("book:bible/gen", e)!;
  check("XP keys: a day read", BP.planDayKeys(d1, e.start, gen, (r) => it.get(r.chapter)), [`book:bible/gen@${e.since}#1-4`]);
  const e2 = B.bookPlanEntry([1, 1, 1, 1, 2, 2], "pace", evening, e);
  const fine = B.daysOfSplit("bible", "gen", [1, 1, 1, 1, 2, 2], 8);
  check("XP keys: re-split finer, chapters read before: no new days", BP.planDayKeys(B.bookPlanDef("book:bible/gen", e2)!, e2.start, fine, (r) => it.get(r.chapter)), []);
  it.set(5, { createdAt: evening + 1 });
  it.set(6, { createdAt: evening + 2 });
  check("XP keys: a day read after the change counts", BP.planDayKeys(B.bookPlanDef("book:bible/gen", e2)!, e2.start, fine, (r) => it.get(r.chapter)), [`book:bible/gen@${e.since}#5-6`]);

  // on the book pages: only books a plan fits (landing-page.tsx uses canPlan)
  // (the server page's own tree: the button is there for Ruth, beside Share, and not for Obadiah)
  const { resolveLanding } = await import("../src/lib/landing");
  const { LandingPage } = await import("../src/components/landing-page");
  const { ReadInDaysButton } = await import("../src/components/book-plan-button");
  const { SharePageButton } = await import("../src/components/share-page-button");
  const rows = (node: unknown, out: unknown[][] = []): unknown[][] => {
    if (!node || typeof node !== "object") return out;
    if (Array.isArray(node)) {
      for (const n of node) rows(n, out);
      return out;
    }
    const el = node as { type?: unknown; props?: { children?: unknown } };
    const kids = el.props?.children;
    if (Array.isArray(kids) && kids.some((c) => (c as { type?: unknown })?.type === SharePageButton)) out.push(kids);
    rows(kids, out);
    return out;
  };
  const buttonsIn = async (work: string, book: string) => {
    const l = resolveLanding(work, book);
    const tree = await LandingPage({ l: l as never });
    return rows(tree).flatMap((r) => r.filter((c) => (c as { type?: unknown })?.type === ReadInDaysButton).map((c) => (c as { props: unknown }).props));
  };
  check("book pages: Ruth's page has the button, in the Share row", await buttonsIn("bible", "rut"), [{ work: "bible", book: "rut" }]);
  check("book pages: Obadiah (one chapter) has none", await buttonsIn("bible", "oba"), []);
  check("canPlan: Obadiah no, Ruth yes, Frankenstein yes", [B.canPlan("bible", "oba"), B.canPlan("bible", "rut"), B.canPlan("lit-frankenstein", "frankenstein")], [false, true, true]);
}

/* ---- 6d. the study store: ticks for a plan, unticks, sync ---- */
{
  const S = await import("../src/lib/study");
  const tickN = () => new Promise((r) => setTimeout(r, 5));
  const rut1: BookRef = { work: "bible", book: "rut", chapter: 1 };
  const rut2: BookRef = { work: "bible", book: "rut", chapter: 2 };
  // studied long ago
  S.toggle("studied", rut1);
  await tickN();
  const old = S.getItem("studied", rut1)!;
  const backdated = { ...old, createdAt: Date.now() - 30 * 86_400_000, updatedAt: Date.now() - 30 * 86_400_000 };
  await S.mergeFromSync([backdated], {});
  await tickN();
  // (sync applies only a newer change, so write the old one through a removal and back)
  S.removeItem(old.id);
  await tickN();
  await S.mergeFromSync([{ ...backdated, updatedAt: Date.now() + 1 }], {});
  await tickN();
  const entry = B.bookPlanEntry([2, 2], "again", Date.now() - 1);
  const def = B.bookPlanDef("book:bible/rut", entry)!;
  const done = BP.planDone(def, entry.start);
  check("store: studied before the plan doesn't count", [!!S.getItem("studied", rut1), done(rut1)], [true, false]);
  await BP.setPlanTick(def, entry.start, rut1, true);
  await tickN();
  const ticked = S.getItem("studied", rut1)!;
  check("store: a plan tick on a studied chapter: planAt, not a re-read (no XP)", [done(rut1), ticked.planAt?.length, ticked.again?.length ?? 0], [true, 1, 0]);
  await BP.setPlanTick(def, entry.start, rut1, false);
  await tickN();
  const back = S.getItem("studied", rut1)!;
  check("store: untick takes back only the plan's tick; the old study stays", [done(rut1), !!back, back.planAt?.length ?? 0, back.againUndone?.length], [false, true, 0, 1]);
  await BP.setPlanTick(def, entry.start, rut2, true);
  await tickN();
  check("store: a new chapter: a plain studied mark", [done(rut2), !!S.getItem("studied", rut2)], [true, true]);
  await S.untickSince(rut2, entry.since);
  await tickN();
  check("store: untickSince removes a mark first made since", S.getItem("studied", rut2), undefined);
  // sync: another device's plan tick joins; a tick taken back here stays taken back
  const mine = S.getItem("studied", rut1)!;
  const t1 = Date.now() + 10;
  await S.mergeFromSync([{ ...mine, planAt: [t1, ...(mine.againUndone ?? [])], updatedAt: t1 }], {});
  await tickN();
  const joined = S.getItem("studied", rut1)!;
  check("sync: the other device's plan tick joins, the undone one doesn't come back", [joined.planAt, done(rut1)], [[t1], true]);
  check("sync: still no re-read from it", joined.again?.length ?? 0, 0);

  // untick leaves a real "Studied again" (made since the plan began) alone; only the plan's own ticks go
  const rut3: BookRef = { work: "bible", book: "rut", chapter: 3 };
  S.toggle("studied", rut3);
  await tickN();
  const r3 = S.getItem("studied", rut3)!;
  const longAgo = Date.now() - 40 * 86_400_000;
  await S.mergeFromSync([{ ...r3, createdAt: longAgo, again: [Date.now() + 20], planAt: [Date.now() + 21], updatedAt: Date.now() + 22 }], {});
  await tickN();
  await S.untickSince(rut3, entry.since);
  await tickN();
  const r3b = S.getItem("studied", rut3)!;
  check("untick: the re-read stays, the plan tick goes", [r3b.again?.length, r3b.planAt?.length ?? 0], [1, 0]);

  // a backup file keeps the plan's ticks (exportJson writes them, importJson reads them)
  const file = JSON.parse(S.exportJson()) as { items: { id: string; planAt?: number[] }[] };
  const one = file.items.find((x) => x.id === "studied:bible/rut/1")!;
  const tImport = Date.now() + 1000;
  one.planAt = [tImport];
  (one as { updatedAt?: number }).updatedAt = tImport;
  await S.importJson(JSON.stringify({ items: [one] }));
  await tickN();
  check("backup: importJson keeps planAt", S.getItem("studied", rut1)?.planAt, [tImport]);

  // an older client (before planAt) merges by spreading the items it knows: nothing is lost or counted twice
  const oldClientMerge = (mine: Record<string, unknown> & { again?: number[]; againUndone?: number[]; updatedAt: number; createdAt: number }, it: typeof mine) => {
    const base = mine.updatedAt < it.updatedAt ? it : mine;
    const undone = [...new Set([...(mine.againUndone ?? []), ...(it.againUndone ?? [])])];
    const again = [...new Set([...(mine.again ?? []), ...(it.again ?? [])])].filter((t) => t >= base.createdAt && !undone.includes(t)).sort((a, b) => a - b);
    return { ...base, again, ...(undone.length ? { againUndone: undone } : {}), updatedAt: Math.max(mine.updatedAt, it.updatedAt) };
  };
  const ours = S.getItem("studied", rut1)!;
  // the old device's own copy (no planAt) is newer, so it wins there and drops planAt on that device
  const oldDevice = oldClientMerge({ ...ours, planAt: undefined, again: [], updatedAt: ours.updatedAt + 5 } as never, { ...ours } as never);
  check("old client: drops planAt on its own copy (it doesn't know it)", "planAt" in oldDevice && (oldDevice as { planAt?: unknown }).planAt !== undefined, false);
  await S.mergeFromSync([oldDevice as never], {});
  await tickN();
  const after = S.getItem("studied", rut1)!;
  check("old client's copy back here: planAt kept (joined), no re-reads made", [after.planAt, after.again?.length ?? 0], [[tImport], 0]);
  check("…and still read for the plan", BP.planDone(def, entry.start)(rut1), true);
}

/* ---- 6e. same day: Stop then Start, and Read it again after reading this morning ---- */
{
  const morning = new Date(2026, 11, 10, 8).getTime();
  const noon = new Date(2026, 11, 10, 12).getTime();
  const evening = new Date(2026, 11, 10, 20).getTime();
  // Stop at noon, Start again in the evening (a "first" start): counts from the stop, not midnight
  P.startBookPlan("bible", "rut", [2, 2], "first", morning);
  P.stopPlan("book:bible/rut", noon);
  const e = P.startBookPlan("bible", "rut", [2, 2], "first", evening);
  check("stop then start, same day: counts from the stop", [e.since, B.readSince({ createdAt: morning + 1000 }, e.since!)], [noon, false]);
  P.stopPlan("book:bible/rut", evening + 1);
  // a stop yesterday doesn't hold back today's first start (midnight wins)
  const tomorrow = new Date(2026, 11, 11, 9).getTime();
  check("a stop the day before: from midnight", P.startBookPlan("bible", "rut", [2, 2], "first", tomorrow).since, new Date(2026, 11, 11).getTime());
  P.stopPlan("book:bible/rut");
  // where the stop isn't known (another device): days read before the start earn no XP
  const elsewhere = B.bookPlanEntry([2, 2], "first", evening);
  const def = B.bookPlanDef("book:bible/rut", elsewhere)!;
  const days = B.daysOfSplit("bible", "rut", [2, 2], 4);
  check("first start: days read before it count as read, but earn no XP", [P.planStanding(days, elsewhere.start, (r) => B.readSince({ createdAt: morning }, elsewhere.since) && r.chapter > 0, evening).finished, BP.planDayKeys(def, elsewhere.start, days, () => ({ createdAt: morning }))], [2, []]);

  // Read it again after reading this morning: the morning's chapters are marked handled, so no instant tick
  const again = B.bookPlanEntry([2, 2], "again", evening);
  const keys = BP.preReadKeys({ id: "book:bible/rut", start: again.start, since: again.since }, "bible", "rut", ["bible/rut/1", "bible/rut/2", "bible/gen/1"]);
  check("again: today's reads of this book pre-marked", keys, [`book:bible/rut@${evening}|1`, `book:bible/rut@${evening}|2`]);
  const plan = { id: "book:bible/rut", start: again.start, days };
  check("again: the morning's read doesn't auto-tick", BP.shouldAutoTick({ work: "bible", book: "rut", chapter: 1 }, plan, ["bible/rut/1"], false, keys), null);
  check("again: a chapter not read yet today still can", BP.shouldAutoTick({ work: "bible", book: "rut", chapter: 3 }, plan, ["bible/rut/3"], false, keys) !== null, true);
  check("first start from midnight: nothing pre-marked", BP.preReadKeys({ id: "book:bible/rut", start: morning, since: new Date(2026, 11, 10).getTime() }, "bible", "rut", ["bible/rut/1"]), []);
}

/* ---- 7. Safari 15.6 and the other rules in the new files ---- */
{
  const files = ["src/lib/book-plans.ts", "src/lib/book-plan-progress.ts", "src/components/book-plan-button.tsx"];
  for (const f of files) {
    const src = readFileSync(path.join(root, f), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""); // (code, not comments)
    check(`${f}: no lookbehind, .at(), structuredClone, :has()`, /\(\?<[=!]|\.at\(|structuredClone|:has\(/.test(src), false);
  }
  const btn = readFileSync(path.join(root, "src/components/book-plan-button.tsx"), "utf8");
  check("button: no popups (no confirm, alert, Modal)", /window\.confirm|alert\(|<Modal/.test(btn), false);
  // (in what it says: string literals and JSX text, not variable names)
  const said = (btn.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").match(/"[^"\n]*"|`[^`]*`|>[^<>{}]+</g) ?? []).join(" ").replace(/\$\{[^}]*\}/g, "");
  check("button: says no streak or guilt words", /\b(streaks?|behind|missed|failed|overdue|late)\b/i.test(said), false);
  check("button: says catch up gently", /whenever suits you/.test(said) && /no rush/.test(said), true);
}

console.log(`${pass} passed, ${fail} failed`);
// (study.ts opens a BroadcastChannel, which would keep node running)
process.exit(fail ? 1 : 0);
