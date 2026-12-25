/**
 * Checks for the humane-design batch (Dec 22, docs/psychology-for-people-and-ai.md top-10 and section b2):
 * Run: npx tsx scripts/test-streak-care.mts
 *
 *  - Garland: no random drop left; every "along the way" find has a stated goal and comes from the stats alone
 *  - Memorize: a card practised before opens on recall; a new one shows its words; the schedule is unchanged
 *  - study groups: open groups start with only the name and the group's books; private groups as before; an existing
 *    member of an open group who never chose is turned down once, with a note; a member's own choice stands
 *  - the streak setting: Show / Quiet / Hidden, defaults by mode, the older "Show reading progress" switch
 *  - repair: another device's reading that fills a gap is noticed and told in one plain line
 *  - the prompts to link devices: once each, sync off only, never in Private mode, Simple only on Show
 *  - no wording a reader sees says "lost"
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const store = new Map<string, string>();
const g = globalThis as Record<string, unknown>;
g.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
};

const { dayKey } = await import("../src/lib/activity");
const SC = await import("../src/lib/streak-care");
const SV = await import("../src/lib/streak-view");
const SD = await import("../src/lib/share-defaults");
const M = await import("../src/lib/memorize");
const F = await import("../src/lib/finds");
type Activity = import("../src/lib/activity").Activity;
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
const read = (f: string) => readFileSync(path.join(root, f), "utf8");

/* ---- 1. Garland: no random drop ---- */
const findsSrc = read("src/lib/finds.ts");
check("no rollWorldDrop", /rollWorldDrop|% 15/.test(findsSrc), false);
check("watcher no longer listens to favoriting", /FAVORITE_EVENT/.test(read("src/components/finds-watcher.tsx")), false);
const along = F.FINDS.filter((f) => f.how === "world");
check("11 along-the-way finds, same ids", along.length, 11);
check("each has a test", along.every((f) => typeof f.test === "function"), true);
check("no hint mentions favoriting", F.FINDS.some((f) => /favorite/i.test(f.hint)), false);
const zero = {
  readSecs: 0, articleSecs: 0, labSecs: 0, listenSecs: 0, verses: 0, chaptersRead: 0, versesHeard: 0, chaptersHeard: 0, booksHeard: 0,
  studied: 0, rereads: 0, booksReread: 0, booksDone: 0, collectionsDone: [], traditions: 0, levelCounts: { collectionsDone: [], traditions: 0 },
  works: 0, notes: 0, highlights: 0, favorites: 1000, streak: 0, bestStreak: 0, plansDone: 0, goalsMet: 0, articlesRead: 0, articlesDeep: 0,
} as unknown as Stats;
check("favorites alone find nothing", F.checkMilestones(zero), []);
check("first chapter studied: the acorn", F.checkMilestones({ ...zero, studied: 1 }), ["acorn"]);
check("first note: the pressed violet", F.checkMilestones({ ...zero, studied: 1, notes: 1 }), ["violet"]);
check("same again: nothing twice", F.checkMilestones({ ...zero, studied: 1, notes: 1 }), []);

/* ---- 2. Memorize: recall first ---- */
const today = dayKey();
const card = M.makeCard({ work: "bible", version: "kjv", book: "psa", chapter: 23, from: "1", to: "1" }, today);
check("new card: words first", M.recallFirst(card), false);
const once = { ...card, sched: M.review(card.sched, "good", today) };
check("practised card: recall first", M.recallFirst(once), true);
check("forgotten card: recall first", M.recallFirst({ ...card, sched: M.review(card.sched, "again", today) }), true);
check("schedule unchanged by the order (good → later)", once.sched.due > today, true);
const memo = read("src/components/memorize.tsx");
check("Show the words button", memo.includes("Show the words"), true);
check("grades wait for the look", /\{tried && \(\s*<div className="space-y-2 border-t/.test(memo), true);

/* ---- 3. Groups: open groups share nothing to compare ---- */
check("private group default", SD.familyShare(), { progress: true, reading: false });
check("open group default", SD.openShare(), { progress: false, book: true, reading: false });
check("older group: book follows progress (on)", SD.sharesBook({ progress: true, reading: false }), true);
check("older group: book follows progress (off)", SD.sharesBook({ progress: false, reading: false }), false);
check(
  "never chose, open: turned down with a note",
  SD.quietForOpen({ progress: true, reading: true }),
  { progress: false, reading: true, book: true, quietNote: true },
);
check("already off: nothing to change", SD.quietForOpen({ progress: false, reading: false }), null);
check("chose to share: stands", SD.quietForOpen({ progress: true, reading: false, chosen: true }), null);
check("choosing progress marks chosen, clears the note", SD.chose({ progress: false, reading: false, book: true, quietNote: true }, { progress: true }), {
  progress: true,
  reading: false,
  book: true,
  chosen: true,
});
check("the reading switch isn't a choice about comparing", SD.chose({ progress: true, reading: false }, { reading: true }), { progress: true, reading: true });
const groupsSrc = read("src/lib/groups.ts");
// (after review: Quiet still shares the streak with groups I share progress with; only Hidden keeps it back)
check("streak on a card unless Hidden", /const streakShared = getStreakView\(\) !== "hidden";/.test(groupsSrc) && /if \(streakShared\) card\.streak/.test(groupsSrc), true);
check("best streak likewise", /\.\.\.\(streakShared \? \{ bestStreak/.test(groupsSrc), true);
check("Quiet hint says groups still see it", SV.STREAK_VIEWS.find((v) => v.id === "quiet")!.hint, "No streak notes pop up. Progress (in Advanced mode) shows the count, and groups you share progress with see it.");
check("Hidden hint is honest about older apps", /older version of the app on another device may still share it/.test(SV.STREAK_VIEWS.find((v) => v.id === "hidden")!.hint), true);
check("streak badges filtered from cards unless shared", /\.filter\(\(b\) => streakShared \|\| !isStreakBadge\(b\.id\)\)/.test(groupsSrc), true);
check("streakView is synced", /"bibleCanon", "streakView"\] as const/.test(read("src/lib/settings.ts")), true);
check("synced streakView is cleaned", /patch\.streakView = isStreakView/.test(read("src/lib/sync.ts")), true);
check("no plain 'badges stay with you'", /totals\s+and badges stay with you|totals and badges stay with you/.test(read("src/components/groups-section.tsx") + read("src/components/find-group.tsx")), false);
check("prompts step aside for any note", read("src/components/streak-watcher.tsx").includes("querySelector(OTHER_NOTE_SELECTOR)"), true);
check("Garland hides streak hints when Hidden", /hideStreak && \/streak\/i\.test\(f\.hint\)/.test(read("src/components/garland-finds.tsx")), true);
check("group settings line", read("src/components/groups-section.tsx").includes("Your streak goes with them unless Settings › Streak is Hidden."), true);
check("join text", read("src/components/groups-section.tsx").includes("with your streak unless you’ve set it to Hidden"), true);
check("Streak row in the helper's settings map", read("src/lib/helper/prompt.ts").includes("Streak (Show, Quiet or Hidden)"), true);
check("joined from the directory: open defaults", /joinGroup\(code, me, true\)/.test(groupsSrc), true);

/* ---- the open-group check, remembered (groups.ts openKnown) ---- */
const GR = await import("../src/lib/groups");
const now0 = Date.now();
check("unknown at first", GR.openKnown("FAM-1", now0), null);
GR.noteOpenKnown("FAM-1", false, now0);
check("private: remembered", GR.openKnown("FAM-1", now0 + 86_400_000), false);
check("private: asked again after a week", GR.openKnown("FAM-1", now0 + 8 * 86_400_000), null);
GR.noteOpenKnown("OPEN-1", true, now0);
check("open: kept for good", GR.openKnown("OPEN-1", now0 + 400 * 86_400_000), true);

/* ---- 4. The streak setting ---- */
check("Simple, never chosen: Quiet", SV.streakViewOf({ streakView: null, showProgress: true, uiMode: "simple" }), "quiet");
check("Advanced, never chosen: Show", SV.streakViewOf({ streakView: null, showProgress: true, uiMode: "advanced" }), "show");
check("progress switched off (older boolean): Quiet", SV.streakViewOf({ streakView: null, showProgress: false, uiMode: "advanced" }), "quiet");
check("a choice wins", SV.streakViewOf({ streakView: "hidden", showProgress: true, uiMode: "advanced" }), "hidden");
check("a choice wins over the old switch", SV.streakViewOf({ streakView: "show", showProgress: false, uiMode: "simple" }), "show");
check("junk is ignored", SV.streakViewOf({ streakView: "loud" as never, showProgress: true, uiMode: "simple" }), "quiet");
check("streak badges", ["streak-7", "group-streak-30", "chapters-10"].map(SV.isStreakBadge), [true, true, false]);

/* ---- 5. Repair ---- */
const ago = (n: number) => {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - n);
  return dayKey(d);
};
const day = (secs: number) => ({ r: secs, l: 0, v: 0, ch: [], w: {} });
const act = (days: number[]): Activity => ({ v: 1, days: Object.fromEntries(days.map((n) => [ago(n), day(120)])) });
// 10 days read, 2 and 3 days ago missing (two misses in a week: more than one rest day)
const mine = act([1, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
const merged = act([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
const r = SC.repairOf(mine, merged, 1, today);
check("repair found", r && { days: r.days, before: r.before, after: r.after }, { days: [ago(3), ago(2)], before: 1, after: 12 });
check("nothing new: no repair", SC.repairOf(mine, mine, 1, today), null);
const todayOnly: Activity = { v: 1, days: { ...mine.days, [today]: day(120) } };
check("today alone isn't a gap", SC.repairOf(mine, todayOnly, 1, today), null);
// a studied tick already covered 3 days ago: only 2 days ago is news (and the streak counted it before too)
const r2 = SC.repairOf(mine, merged, 1, today, [ago(3)]);
check("a day a studied tick covered isn't announced", r2 && r2.days, [ago(2)]);
check("studied days, re-reads too", SC.studyDaysOf([{ kind: "studied", createdAt: new Date(`${ago(3)}T12:00:00`).getTime(), again: [new Date(`${ago(1)}T12:00:00`).getTime()] }, { kind: "note", createdAt: 0 }]), [ago(3), ago(1)]);
check("never told under 2 days", [0, 1, 2].map(SC.repairWorthTelling), [false, false, true]);
check("missed run: yesterday read", SC.missedRun(merged, [], today), 0);
check("missed run: two missed", SC.missedRun(act([3, 4]), [], today), 2);
check("missed run: a studied tick counts", SC.missedRun(act([3, 4]), [ago(1)], today), 0);
check("one day: its name", SC.repairLine([ago(2)], 41, today).replace(/[A-Z][a-z]+day/, "DAY"), "Your other device’s reading filled in DAY. Your streak is back to 41 days.");
check("yesterday", SC.dayLabel(ago(1), today), "yesterday");
check("older: a date", /^[A-Z][a-z]{2} \d{1,2}$/.test(SC.dayLabel(ago(20), today)), true);
check("several days", SC.repairLine([ago(3), ago(2)], 12, today), "Your other device’s reading filled in 2 days. Your streak is back to 12 days.");
check("one day streak", SC.repairLine([ago(1)], 1, today).endsWith("back to 1 day."), true);
SC.noteRepair(mine, merged);
check("noted, once", SC.pendingRepair()?.length, 2);
check("old news is dropped", SC.pendingRepair(Date.now() + 4 * 86_400_000), null);

/* ---- 6. Prompts to link devices ---- */
const base = { current: 7, last: 6, missed: 0, rest: 1, syncOn: false, privateMode: false, view: "show" as const, seen: {} };
check("7 days, sync off: the first prompt", SC.nudgeFor(base), "seven");
check("shown once", SC.nudgeFor({ ...base, seen: { seven: true } }), null);
check("sync on: never", SC.nudgeFor({ ...base, syncOn: true }), null);
check("Private mode: never", SC.nudgeFor({ ...base, privateMode: true }), null);
check("Hidden: never", SC.nudgeFor({ ...base, view: "hidden" }), null);
check("Quiet (Simple's default): yes, the owner's call", SC.nudgeFor({ ...base, view: "quiet" }), "seven");
const broke = { ...base, current: 0, last: 9, missed: 2, seen: { seven: true } };
check("a break from 7+ after a short gap: the second prompt", SC.nudgeFor(broke), "broke");
check("…on Quiet too", SC.nudgeFor({ ...broke, view: "quiet" }), "broke");
check("…or read again the same day", SC.nudgeFor({ ...broke, current: 1 }), "broke");
check("rest 1: up to 3 missed", SC.nudgeFor({ ...broke, missed: 3 }), "broke");
check("a long absence: no prompt", SC.nudgeFor({ ...broke, missed: 4 }), null);
check("rest 0: 2 missed at most", [1, 2, 3].map((m) => SC.nudgeFor({ ...broke, rest: 0, missed: m })), ["broke", "broke", null]);
check("a break from 5: nothing", SC.nudgeFor({ ...broke, last: 5 }), null);
check("break shown once", SC.nudgeFor({ ...broke, seen: { seven: true, broke: true } }), null);
check("first look ever: no break", SC.nudgeFor({ ...broke, last: null }), null);

/* ---- wording ---- */
const words = [
  ...Object.values(SC.NUDGE_TEXT).flatMap((t) => [t.title, t.body]),
  ...SV.STREAK_VIEWS.map((v) => v.hint),
  SC.repairLine([ago(2)], 41, today),
  read("src/components/streak-watcher.tsx").match(/>\s*([A-Z][^<{]+)</g)?.join(" ") ?? "",
];
for (const w of words) check(`no loss wording: ${w.slice(0, 40)}`, /\blost\b|\blose\b|broke your|failed/i.test(w), false);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0); // (groups.ts leaves module handles open; end here)
