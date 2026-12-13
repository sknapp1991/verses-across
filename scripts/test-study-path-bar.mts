// Checks for the reader's Study path bar (src/lib/study-path-progress.ts, components/study-path-bar.tsx; my brother's
// ticket fc612d6f): the reading link carries path/day, the bar's "Mark lesson done" writes the same record the Study
// paths page reads, next-lesson logic, and the last lesson finishing the path. Run: npx tsx scripts/test-study-path-bar.mts
// A time zone with daylight saving, (kept from the weekday schedule: nothing here reads the clock now) (set before any date is made).
process.env.TZ = "America/New_York";
class Mem {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const local = new Mem();
const session = new Mem();
const events: string[] = [];
const g = globalThis as Record<string, unknown>;
g.localStorage = local;
g.window = { localStorage: local, sessionStorage: session, dispatchEvent: (e: { type: string }) => (events.push(e.type), true), addEventListener() {}, removeEventListener() {} };
g.Event = class { constructor(public type: string) {} };

const P = await import("../src/lib/study-path-progress");
const { STUDY_PATHS, resolvedPaths, resolveReading } = await import("../src/lib/study-paths");

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${a}, want ${b}`); }
};

const path = STUDY_PATHS.find((p) => p.id === "creation")!;
const total = P.dayCount(path);
check("creation has 20 days", total, 20);

/* ---- the link carries path/day ---- */
check("query", P.pathDayQuery("creation", 7), "path=creation&day=7");
check("after ?v=, before #verse", P.withPathDay("/read/bible/gen/1?v=kjv,web#v3", "creation", 7), "/read/bible/gen/1?v=kjv,web&path=creation&day=7#v3");
check("no ?v=, no #", P.withPathDay("/read/tanakh/gen/1", "creation", 1), "/read/tanakh/gen/1?path=creation&day=1");
check("hash only", P.withPathDay("/read/quran/quran/2#v30", "mercy", 12), "/read/quran/quran/2?path=mercy&day=12#v30");
check("no query: unchanged", P.withQuery("/read/bible/jhn/1#v1", undefined), "/read/bible/jhn/1#v1");
check("parsed back", P.parsePathDay("?v=kjv&path=creation&day=7"), { path: "creation", day: 7 });
check("missing day", P.parsePathDay("?path=creation"), null);
check("day 0", P.parsePathDay("?path=creation&day=0"), null);
check("day not a number", P.parsePathDay("?path=creation&day=2x"), null);
check("odd path id", P.parsePathDay("?path=<script>&day=2"), null);
// every reading of every day, as the page links it, carries its own path and day
let carried = 0, wrong = 0;
for (const rp of resolvedPaths())
  rp.weeks.forEach((w, wi) =>
    w.days.forEach((d, di) => {
      const n = P.dayNumber(rp, wi, di);
      for (const r of d.readings) {
        const u = new URL(P.withPathDay(r.href, rp.id, n), "https://versesacross.com");
        const back = P.parsePathDay(u.search);
        const at = back && P.dayAt(rp, back.day);
        if (back?.path === rp.id && at?.w === wi && at?.d === di && u.pathname === r.href.split(/[?#]/)[0]) carried++;
        else wrong++;
      }
    }),
  );
check("every reading link carries its path day", wrong, 0);
check("readings checked", carried > 100, true);
check("bar's readings match the page's", path.weeks[0].days[0].readings.map(resolveReading).map((r) => r?.href), resolvedPaths()[0].weeks[0].days[0].readings.map((r) => r.href));

/* ---- day numbers and next-day logic ---- */
check("day 1", P.dayAt(path, 1), { w: 0, d: 0 });
check("day 5 = week 1 day 5", P.dayAt(path, 5), { w: 0, d: 4 });
check("day 6 = week 2 day 1", P.dayAt(path, 6), { w: 1, d: 0 });
check("day 20", P.dayAt(path, 20), { w: 3, d: 4 });
check("day 21: none", P.dayAt(path, 21), null);
check("day 0: none", P.dayAt(path, 0), null);
check("dayNumber round trip", Array.from({ length: total }, (_, i) => { const a = P.dayAt(path, i + 1)!; return P.dayNumber(path, a.w, a.d); }), Array.from({ length: total }, (_, i) => i + 1));
check("next after 5", P.nextDay(path, 5), 6);
check("next after 19", P.nextDay(path, 19), 20);
check("no next after the last day", P.nextDay(path, 20), null);

/* ---- the bar's Mark done writes the page's record ---- */
local.clear();
local.setItem(P.KEY, JSON.stringify({ open: "word", paths: { creation: { start: "2026-12-01T00:00:00.000Z", done: { "0-0": true }, notes: { "0-0": "my answer" } } } }));
events.length = 0;
const after = P.markDayDone("creation", path, 2);
const stored = JSON.parse(local.getItem(P.KEY)!);
check("day 2 ticked as the page keys it (week 0, day 1)", stored.paths.creation.done, { "0-0": true, "0-1": true });
check("answers kept", stored.paths.creation.notes, { "0-0": "my answer" });
check("start date kept", stored.paths.creation.start, "2026-12-01T00:00:00.000Z");
check("open path kept", stored.open, "word");
check("returned record = stored", after, stored);
check("page redraw event", events, [P.PATHS_EVENT]);
check("page's loader sees it", P.loadPaths().paths.creation.done["0-1"], true);
check("undo", (P.markDayDone("creation", path, 2, false), P.loadPaths().paths.creation.done), { "0-0": true });
check("no such day: nothing written", P.markDayDone("creation", path, 99), null);
local.clear();
P.markDayDone("mercy", STUDY_PATHS.find((p) => p.id === "mercy")!, 3);
check("first tick from the bar starts the path", typeof P.loadPaths().paths.mercy.start, "string");

/* ---- coming back to /study-paths: the next day is highlighted ---- */
const st = (done: string[]): import("../src/lib/study-path-progress").PathState => ({ done: Object.fromEntries(done.map((k) => [k, true])), notes: {} });
check("day 3 done: day 4 highlighted", P.focusAfter(path, st(["0-0", "0-1", "0-2"]), 3), { w: 0, d: 3 });
check("day 5 done: week 2 day 1", P.focusAfter(path, st(["0-4"]), 5), { w: 1, d: 0 });
check("day 3 not done: day 3 itself", P.focusAfter(path, st([]), 3), { w: 0, d: 2 });
check("skips days already done", P.focusAfter(path, st(["0-2", "0-3", "0-4"]), 3), { w: 1, d: 0 });
check("last day done, an earlier one open: that one", P.focusAfter(path, st(["3-4"]), 20), { w: 0, d: 0 });
check("back link", P.pathPageHref("creation", 3), "/study-paths?path=creation&day=3");
check("next link opens the day", P.pathPageHref("creation", 4, true), "/study-paths?path=creation&day=4&view=day");

/* ---- the last day finishes the path ---- */
local.clear();
for (let n = 1; n < total; n++) P.markDayDone("creation", path, n);
let s = P.stateOf(P.loadPaths(), "creation");
check("19 of 20: not finished", [P.doneCount(path, s), P.isFinished(path, s)], [19, false]);
check("first open = the last day", P.firstOpen(path, s), { w: 3, d: 4 });
P.markDayDone("creation", path, total);
s = P.stateOf(P.loadPaths(), "creation");
check("20 of 20: finished", [P.doneCount(path, s), P.isFinished(path, s)], [20, true]);
check("finished: back highlights the last day", P.focusAfter(path, s, total), { w: 3, d: 4 });
// the lab's badge reads the same record
const { labStatus } = await import("../src/lib/lab-badges");
const badge = (await labStatus())["path-walked"];
check("The whole path badge earned", [badge?.earned, badge?.have, badge?.need], [true, 20, 20]);

/* ---- the tab's active path day ---- */
P.setActive({ path: "creation", day: 4 });
check("active kept for the tab", P.parseActive(P.readActiveRaw()), { path: "creation", day: 4 });
P.setActive(null);
check("closed with ×", P.parseActive(P.readActiveRaw()), null);
check("junk active ignored", P.parseActive('{"path":"x y","day":2}'), null);
// storage that throws (Safari private windows of old): kept in memory for the page
(g.window as Record<string, unknown>).sessionStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
P.setActive({ path: "word", day: 2 });
check("blocked storage: still shown", P.parseActive(P.readActiveRaw()), { path: "word", day: 2 });

/* ---- review fixes ---- */
// (1) a page's older copy never writes over a tick made elsewhere: every write starts from the saved record
(g.window as Record<string, unknown>).sessionStorage = session;
local.clear();
P.updatePaths((x) => P.withDayDone(x, "creation", 0, 0, true)); // the page ticks day 1
const pageCopy = P.loadPaths(); // what the old tab holds
P.markDayDone("creation", path, 2); // the reader's bar (another tab) ticks day 2
P.updatePaths((x) => ({ ...x, paths: { ...x.paths, creation: { ...P.stateOf(x, "creation"), notes: { "0-0": "typed in the old tab" } } } }));
check("old tab's note keeps the bar's tick", P.loadPaths().paths.creation.done, { "0-0": true, "0-1": true });
check("old tab's note saved", P.loadPaths().paths.creation.notes, { "0-0": "typed in the old tab" });
check("(the old copy itself lacked the tick)", pageCopy.paths.creation.done["0-1"], undefined);

// (2) the active day expires after 12 hours, and an entry with no time is ignored
const t0 = 1_800_000_000_000;
P.setActive({ path: "creation", day: 4 }, t0);
const raw = P.readActiveRaw();
check("active an hour later", P.parseActive(raw, t0 + 3_600_000), { path: "creation", day: 4 });
check("active just under 12 h", P.parseActive(raw, t0 + P.ACTIVE_MAX_AGE - 1), { path: "creation", day: 4 });
check("gone after 12 h", P.parseActive(raw, t0 + P.ACTIVE_MAX_AGE), null);
check("gone weeks later", P.parseActive(raw, t0 + 21 * 86_400_000), null);
check("no time stored: ignored", P.parseActive('{"path":"creation","day":4}', t0), null);
P.setActive(null);
check("cleared (the Study paths page does this on opening)", P.parseActive(P.readActiveRaw()), null);
// (8) the address loses ?path=&day= but keeps ?v= and the verse
check("strip path day", P.withoutPathDay("/read/bible/gen/1", "?v=kjv,web&path=creation&day=7", "#v3"), "/read/bible/gen/1?v=kjv,web#v3");
check("strip: nothing left", P.withoutPathDay("/read/bible/gen/1", "?path=creation&day=7", ""), "/read/bible/gen/1");

// (5) the list's tick goes through withDayDone: sets the start date, and unticking removes the key (no false)
local.clear();
let rec = P.updatePaths((x) => P.withDayDone(x, "word", 1, 2, true));
check("list tick sets start", typeof rec.paths.word.start, "string");
check("list tick", rec.paths.word.done, { "1-2": true });
rec = P.updatePaths((x) => P.withDayDone(x, "word", 1, 2, !P.stateOf(x, "word").done["1-2"]));
check("list untick removes, stores no false", rec.paths.word.done, {});

// (7) a path entry without done or notes
local.setItem(P.KEY, JSON.stringify({ paths: { creation: { start: "2026-12-01T00:00:00.000Z" }, word: { done: null, notes: [1] }, mercy: 5 } }));
const odd = P.loadPaths();
check("missing done/notes default", [P.stateOf(odd, "creation").done, P.stateOf(odd, "creation").notes], [{}, {}]);
check("null done, array notes", [P.stateOf(odd, "word").done, P.stateOf(odd, "word").notes], [{}, {}]);
check("not an object", P.stateOf(odd, "mercy"), P.EMPTY);
check("counts work", P.doneCount(path, P.stateOf(odd, "creation")), 0);
check("bar's mark-done on it", P.markDayDone("creation", path, 1)?.paths.creation.done, { "0-0": true });

/* ---- lessons at your own pace (my brother, hub bcb361d0, Dec 13): no schedule, the current lesson is the first not done ---- */
(g.window as Record<string, unknown>).sessionStorage = session;
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const started = (startMs: number, done: string[] = []): import("../src/lib/study-path-progress").PathState => ({ start: new Date(startMs).toISOString(), done: Object.fromEntries(done.map((k) => [k, true])), notes: {} });
const keys5 = () => ["0-0", "0-1", "0-2", "0-3", "0-4"];
const iso = (ms: number) => new Date(ms).toISOString();
const mon = at(2026, 12, 7, 9);
check("tz is New York", new Date(at(2026, 7, 1)).getTimezoneOffset(), 240);
check("the schedule is gone", [typeof (P as Record<string, unknown>).todayOf, typeof (P as Record<string, unknown>).whenLabel, typeof (P as Record<string, unknown>).dueDate, typeof (P as Record<string, unknown>).restartFromToday, typeof (P as Record<string, unknown>).REST_LINE], ["undefined", "undefined", "undefined", "undefined", "undefined"]);

// the current lesson: the first not done, whatever the date
const pg = (st: import("../src/lib/study-path-progress").PathState) => P.progressOf(path, st);
check("not started: no current lesson counted", [pg({ done: {}, notes: {} }).started, pg({ done: {}, notes: {} }).current, pg({ done: {}, notes: {} }).total], [false, 1, 20]);
check("started, nothing done: lesson 1", [pg(started(mon)).started, pg(started(mon)).current, pg(started(mon)).done], [true, 1, 0]);
check("lesson 1 done: lesson 2", pg(started(mon, ["0-0"])).current, 2);
check("lessons 1-5 done (a whole part): lesson 6, the first of part 2", pg(started(mon, keys5())).current, 6);
check("out of order: lesson 2 done, lesson 1 still the current one", [pg(started(mon, ["0-1"])).current, pg(started(mon, ["0-1"])).done], [1, 1]);
check("a gap is the current one", pg(started(mon, ["0-0", "0-2"])).current, 2);
check("more than one a day is fine: 7 done at once", [pg(started(mon, [...keys5(), "1-0", "1-1"])).current, pg(started(mon, [...keys5(), "1-0", "1-1"])).done], [8, 7]);
check("a record with ticks but no start still counts as started", pg({ done: { "0-0": true }, notes: {} }).started, true);
const allKeys = Array.from({ length: 4 }, (_, w) => Array.from({ length: 5 }, (__, d) => `${w}-${d}`)).flat();
check("all done: finished, no current lesson", [pg(started(mon, allKeys)).finished, pg(started(mon, allKeys)).current, pg(started(mon, allKeys)).done], [true, null, 20]);
// the same answer on any date (nothing reads the clock)
check("a path started months ago is not 'behind'", pg(started(at(2026, 1, 5), ["0-0"])), { started: true, finished: false, done: 1, total: 20, current: 2 });
check("saved ticks (keyed week-day) work as they did", P.doneCount(path, started(mon, ["0-0", "1-4", "3-4"])), 3);

// the old `start`/`started` fields are kept (only shown as "Started ...")
const first = iso(at(2026, 11, 2));
check("startedOn: the first start when there is one", P.startedOn({ start: iso(at(2026, 12, 7)), started: first, done: {}, notes: {} }), first);
check("old record without `started`: shown as its start", P.startedOn({ start: first, done: {}, notes: {} }), first);

// the bar's wording after Mark done
let st2 = started(mon, ["0-0"]);
check("bar: next lesson", P.afterDone(path, st2, 1), { text: "Lesson 1 done", next: 2, link: "next" });
st2 = started(mon, ["0-0", "0-1"]);
check("bar: the lesson after the ones done", P.afterDone(path, st2, 2), { text: "Lesson 2 done", next: 3, link: "next" });
st2 = started(mon, ["0-0", "0-1", "0-2"]);
check("bar: next skips lessons already ticked", P.afterDone(path, st2, 1), { text: "Lesson 1 done", next: 4, link: "next" });
check("bar: the end of a part goes on to the next part", P.afterDone(path, started(mon, keys5()), 5), { text: "Lesson 5 done", next: 6, link: "next" });
check("bar: after the last lesson, wraps back to the first one still open", P.afterDone(path, started(mon, [...allKeys.filter((k) => k !== "0-0" && k !== "3-4")]), 20), { text: "Lesson 20 done", next: 1, link: "next" });
check("bar: the last lesson finishes the path", P.afterDone(path, started(mon, allKeys), 20), { text: "Path finished", next: null, link: null });
const all = allKeys;

/* ---- moving between a day's readings (C) and the way back (D) ---- */
const reach = (count: number, start: number) => {
  // follow only the bar's arrows from `start`: every reading must be reachable both ways
  const got = new Set<number>([start]);
  let i = start;
  while (P.readingSteps(count, i, []).prev !== null) got.add((i = P.readingSteps(count, i, []).prev!));
  i = start;
  while (P.readingSteps(count, i, []).next !== null) got.add((i = P.readingSteps(count, i, []).next!));
  return [...got].sort();
};
check("2 readings, start at 1", reach(2, 0), [0, 1]);
check("2 readings, start at 2: back to 1", reach(2, 1), [0, 1]);
for (let k = 0; k < 3; k++) check(`3 readings, start at ${k + 1}: all reachable`, reach(3, k), [0, 1, 2]);
check("from reading 2 of 2: ← Reading 1, no next", (({ prev, next }) => [prev, next])(P.readingSteps(2, 1, [])), [0, null]);
check("from reading 2 of 3: both arrows", (({ prev, next }) => [prev, next])(P.readingSteps(3, 1, [])), [0, 2]);
check("somewhere else: next is reading 1", (({ prev, next }) => [prev, next])(P.readingSteps(3, -1, [])), [null, 0]);
check("steps: here and seen", P.readingSteps(3, 2, [0]).steps, [{ i: 0, here: false, seen: true }, { i: 1, here: false, seen: false }, { i: 2, here: true, seen: true }]);
// the creation path really has 2- and 3-reading days, and the bar's step links carry the day
const days = path.weeks.flatMap((w) => w.days);
check("creation day 4 has 2 readings", days[3].readings.length, 2);
check("a 3-reading day exists (the mercy path's surahs or creation)", STUDY_PATHS.some((p) => p.weeks.some((w) => w.days.some((d) => d.readings.length === 3))), true);
// (the tab's active day keeps no list of its own any more: the read marks are kept with the path)
P.setActive({ path: "creation", day: 4 });
check("active day: path, day and time only", Object.keys(JSON.parse(P.readActiveRaw()!)).sort(), ["at", "day", "path"]);
P.setActive(null);
// D: the bar's Back (done or not) opens that day's own page
const back = new URL(P.pathPageHref("creation", 4, true), "https://versesacross.com");
check("back goes to the day page", [back.pathname, P.parsePathDay(back.search), back.searchParams.get("view")], ["/study-paths", { path: "creation", day: 4 }, "day"]);
const bar = (await import("node:fs")).readFileSync(new URL("../src/components/study-path-bar.tsx", import.meta.url), "utf8");
check("the bar's Back link uses the day page", /href=\{pathPageHref\(path\.id, n, true\)\}[^>]*>\s*Back to the path/.test(bar), true);
check("no list-view Back left in the bar", /pathPageHref\(path\.id, n\)/.test(bar), false);

/* ---- read marks on each of a day's readings (fc612d6f, Dec 7), kept by the reading itself ---- */
const RP = await import("../src/lib/study-paths");
const ids4 = RP.dayReadingIds("creation", 0, 3)!;
check("reading ids: work/book/chapter[:verses]", ids4, path.weeks[0].days[3].readings.map((r) => P.readingId(r)));
check("reading id with verses", P.readingId({ work: "bible", book: "luk", chapter: 10, v: "25-37" }), "bible/luk/10:25-37");
check("resolved readings carry the same id", RP.resolveReadings([{ work: "bible", book: "luk", chapter: 10, v: "25-37" }])[0].id, "bible/luk/10:25-37");
local.clear();
// old records (no `read`): nothing read, and nothing breaks
local.setItem(P.KEY, JSON.stringify({ paths: { creation: { start: "2026-12-01T00:00:00.000Z", done: { "0-0": true }, notes: { "0-0": "kept" } } } }));
const old = P.stateOf(P.loadPaths(), "creation");
check("old record: no marks", [old.read, P.readingsRead(old, 0, 3, ids4)], [{}, [false, false]]);
check("old record: no prompt", P.readingsPrompt(old, 0, 3, ids4), false);
check("old record: nothing to migrate", P.migrateStoredReadMarks(RP.dayReadingIds), false);
// persistence: written through the shared store, kept with the path, beside its ticks and answers
const before = events.length;
P.markReadingRead("creation", path, 4, ids4[1]);
const saved1 = JSON.parse(local.getItem(P.KEY)!);
check("mark saved in study-paths:v1, by the reading's id", saved1.paths.creation.read, { [`0-3:${ids4[1]}`]: true });
check("ticks, answers and start kept", [saved1.paths.creation.done, saved1.paths.creation.notes, saved1.paths.creation.start], [{ "0-0": true }, { "0-0": "kept" }, "2026-12-01T00:00:00.000Z"]);
check("pages told", events.length > before && events[events.length - 1] === P.PATHS_EVENT, true);
check("read back", P.readingsRead(P.stateOf(P.loadPaths(), "creation"), 0, 3, ids4), [false, true]);
// (2) reorder-safe: the mark follows the reading, not its place
check("readings reordered: the mark stays with its reading", P.readingsRead(P.stateOf(P.loadPaths(), "creation"), 0, 3, [ids4[1], ids4[0]]), [true, false]);
check("a reading added before it: still its own", P.readingsRead(P.stateOf(P.loadPaths(), "creation"), 0, 3, ["bible/gen/50", ids4[0], ids4[1]]), [false, false, true]);
P.markReadingRead("creation", path, 4, ids4[1], false);
check("untick by hand", P.loadPaths().paths.creation.read, {});
check("no such day / no id: nothing", [P.markReadingRead("creation", path, 21, ids4[0]), P.markReadingRead("creation", path, 1, "")], [null, null]);
P.markReadingRead("creation", path, 4, ids4[0]);
P.markDayDone("creation", path, 2);
check("a day tick keeps the marks", P.loadPaths().paths.creation.read, { [`0-3:${ids4[0]}`]: true });
local.clear();
P.markReadingRead("word", path, 1, "bible/jhn/1");
check("a read mark alone doesn't start the path", P.loadPaths().paths.word.start, undefined);

// (2) migration from the first version's position keys ("0-3:1"), once, with the current readings
local.clear();
local.setItem(P.KEY, JSON.stringify({ paths: { creation: { start: "2026-12-01T00:00:00.000Z", done: {}, notes: {}, read: { "0-3:1": true, "0-3:7": true, "0-0:bible/gen/1": true } } } }));
check("migrated", P.migrateStoredReadMarks(RP.dayReadingIds), true);
check("position 1 -> that reading's id; a position past the end dropped; new keys kept", Object.keys(P.loadPaths().paths.creation.read!).sort(), ["0-0:bible/gen/1", `0-3:${ids4[1]}`].sort());
check("only once", P.migrateStoredReadMarks(RP.dayReadingIds), false);
check("unknown path: dropped", P.migrateReadMarks({ paths: { gone: { done: {}, notes: {}, read: { "0-0:0": true } } } }, RP.dayReadingIds)?.paths.gone.read, {});

// 1-, 2- and 3-reading days, and the prompt (all read, the day not ticked; never ticked for you)
const dayN = (k: number) => {
  for (const p of STUDY_PATHS)
    for (let n = 1; n <= P.dayCount(p); n++) {
      const a = P.dayAt(p, n)!;
      if (RP.resolveReadings(p.weeks[a.w].days[a.d].readings).length === k) return { p, n, a, ids: RP.dayReadingIds(p.id, a.w, a.d)! };
    }
  return null;
};
for (const k of [1, 2, 3]) {
  const f = dayN(k);
  if (!f) { check(`a ${k}-reading day exists`, false, true); continue; }
  local.clear();
  const S = () => P.stateOf(P.loadPaths(), f.p.id);
  for (let i = 0; i < k - 1; i++) P.markReadingRead(f.p.id, f.p, f.n, f.ids[i]);
  check(`${k}-reading day: ${k - 1} read, no prompt`, [P.readingsRead(S(), f.a.w, f.a.d, f.ids).filter(Boolean).length, P.readingsPrompt(S(), f.a.w, f.a.d, f.ids)], [k - 1, false]);
  P.markReadingRead(f.p.id, f.p, f.n, f.ids[k - 1]);
  check(`${k}-reading day: all read, prompt shown`, [P.readingsRead(S(), f.a.w, f.a.d, f.ids).every(Boolean), P.readingsPrompt(S(), f.a.w, f.a.d, f.ids)], [true, true]);
  check(`${k}-reading day: not ticked for you`, !!S().done[P.dayKey(f.a.w, f.a.d)], false);
  P.markDayDone(f.p.id, f.p, f.n);
  check(`${k}-reading day: ticked done, prompt gone`, P.readingsPrompt(S(), f.a.w, f.a.d, f.ids), false);
}
check("no readings: no prompt", P.readingsPrompt({ done: {}, notes: {}, read: {} }, 0, 0, []), false);

// (1) only a chapter that arrived from the path marks its reading
const act = { path: "creation", day: 4 };
const arr = { path: "creation", day: 4, chapterId: "bible/jhn/1" };
check("arrived from the path: marks", P.marksHere(arr, act, "bible/jhn/1", "bible/jhn/1", false), true);
check("already read: no second write", P.marksHere(arr, act, "bible/jhn/1", "bible/jhn/1", true), false);
check("reached by search or the next-chapter arrow (no ?path=&day=): no mark", P.marksHere(null, act, "bible/jhn/1", "bible/jhn/1", false), false);
check("moved on from the arrival chapter (next chapter): no mark", P.marksHere(arr, act, "bible/jhn/2", "bible/jhn/2", false), false);
check("a link for another day while this one is active: no mark", P.marksHere({ ...arr, day: 5 }, act, "bible/jhn/1", "bible/jhn/1", false), false);
check("another path: no mark", P.marksHere({ ...arr, path: "word" }, act, "bible/jhn/1", "bible/jhn/1", false), false);
check("not one of the day's readings: no mark", P.marksHere(arr, act, "bible/jhn/1", "", false), false);

// (4) the same chapter twice in a day: told apart by the verse in the address
const twice = [{ parts: { work: "bible", book: "luk", chapter: 10, verse: "1", endVerse: "12" } }, { parts: { work: "bible", book: "luk", chapter: 10, verse: "25", endVerse: "37" } }, { parts: { work: "quran", book: "quran", chapter: 2 } }];
const luk10 = { work: "bible", book: "luk", chapter: 10 };
check("same chapter twice: #v25 is the second", P.readingHere(twice, luk10, "#v25"), 1);
check("same chapter twice: #v30-35 inside the second", P.readingHere(twice, luk10, "#v30-35"), 1);
check("same chapter twice: #v3 is the first", P.readingHere(twice, luk10, "#v3"), 0);
check("same chapter twice, no verse: the first", P.readingHere(twice, luk10, ""), 0);
check("one match: that one", P.readingHere(twice, { work: "quran", book: "quran", chapter: 2 }, "#v99"), 2);
check("none", P.readingHere(twice, { work: "bible", book: "jhn", chapter: 1 }, ""), -1);
check("their ids differ", P.readingId({ work: "bible", book: "luk", chapter: 10, v: "1-12" }) !== P.readingId({ work: "bible", book: "luk", chapter: 10, v: "25-37" }), true);
// the bar uses these: the saved marks, the arrival rule, the verse match
check("bar: saved marks by id, arrival rule, verse match", [/readingsRead\(st, at\.w, at\.d, ids\)/.test(bar), /marksHere\(arrived\.current/.test(bar), /readingHere\(readings, bookRef, hash\)/.test(bar)], [true, true, true]);
check("bar shows the prompt wording", bar.includes("All readings done · Mark lesson ${n} done"), true);

// (v2, hub 67f64799) the day page's one "Done with this lesson": the day ticked and its readings marked read
{
  const base: import("../src/lib/study-path-progress").Saved = { paths: { creation: { done: {}, notes: { "0-0": "kept" }, read: { "0-0:bible/jhn/1:1-5": true } } } };
  const ids = ["tanakh/gen/1", "bible/jhn/1:1-5"];
  const f = P.withDayFinished(base, "creation", 0, 0, ids, true, Date.UTC(2026, 11, 7, 15));
  const st = P.stateOf(f, "creation");
  check("v2 done: day ticked", st.done["0-0"], true);
  check("v2 done: every reading read", P.readingsRead(st, 0, 0, ids), [true, true]);
  check("v2 done: no prompt left", P.readingsPrompt(st, 0, 0, ids), false);
  check("v2 done: answer kept, start set", [st.notes["0-0"], !!st.start], ["kept", true]);
  const u = P.stateOf(P.withDayFinished(f, "creation", 0, 0, ids, false), "creation");
  check("v2 undo: tick gone, read marks stay", [u.done["0-0"], P.readingsRead(u, 0, 0, ids)], [undefined, [true, true]]);
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
