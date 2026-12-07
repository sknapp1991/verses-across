// Checks for the reader's Study path bar (src/lib/study-path-progress.ts, components/study-path-bar.tsx; my brother's
// ticket fc612d6f): the reading link carries path/day, the bar's "Mark day done" writes the same record the Study
// paths page reads, next-day logic, and the last day finishing the path. Run: npx tsx scripts/test-study-path-bar.mts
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

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
