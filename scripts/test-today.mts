// Checks for the private lab's Today page (src/lib/today.ts, components/today-view.tsx; my brother's ticket fc612d6f,
// Dec 7): each section gathers the right items, "All done for today", and the page is gated and not indexed.
// Run: npx tsx scripts/test-today.mts
import { readFileSync } from "node:fs";
process.env.TZ = "America/New_York";
const g = globalThis as Record<string, unknown>;
g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const T = await import("../src/lib/today");
const { STUDY_PATHS } = await import("../src/lib/study-paths");
const { PRIVATE_PAGES, PENDING_RELEASES, TODAY_PATH, PRIVATE_LAB_PATH } = await import("../src/lib/private-lab");
const { PUBLIC_LAB_PAGES } = await import("../src/lib/study-lab");
type BookRef = { work: string; book: string; chapter: number };

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${a}, want ${b}`); }
};
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const iso = (ms: number) => new Date(ms).toISOString();
const keys = (n: number) => Array.from({ length: n }, (_, i) => `${Math.floor(i / 5)}-${i % 5}`);
const doneMap = (ks: string[]) => Object.fromEntries(ks.map((k) => [k, true]));

/* ---- heading ---- */
check("heading", T.todayTitle(at(2026, 12, 7), "en-US"), "Today, Mon Dec 7");

/* ---- study paths (lessons at your own pace: my brother, hub bcb361d0, Dec 13) ---- */
const now = at(2026, 12, 7, 18); // Monday
const saved = {
  paths: {
    // started, lesson 1 done: next is lesson 2
    creation: { start: iso(at(2026, 12, 7, 9)), done: doneMap(["0-0"]), notes: {} },
    // started weeks ago, one lesson done: not "behind", just lesson 2 next
    word: { start: iso(at(2026, 11, 2, 9)), done: doneMap(["0-0"]), notes: {} },
    // finished: not listed
    mercy: { start: iso(at(2026, 11, 1)), done: doneMap(keys(20)), notes: {} },
  },
};
const sp = T.studyPathsToday(saved, STUDY_PATHS);
check("started, unfinished paths only", sp.map((p) => p.id), ["creation", "word"]);
const c = sp.find((p) => p.id === "creation")!;
check("creation: next lesson 2 of 20, 1 done", [c.lesson, c.done, c.total], [2, 1, 20]);
check("creation: lesson title and link", [c.title, c.href], [STUDY_PATHS[0].weeks[0].days[1].title, "/study-paths?path=creation&day=2&view=day"]);
const w = sp.find((p) => p.id === "word")!;
check("word: a path started long ago is just at lesson 2", [w.lesson, w.done], [2, 1]);
check("no schedule words in what a path says", Object.keys(c).sort(), ["done", "href", "id", "lesson", "name", "readings", "title", "total"]);
// a lesson ticked out of order: the first one not done is next
const gap = T.studyPathsToday({ paths: { creation: { start: iso(at(2026, 12, 7, 9)), done: doneMap(["0-1", "0-2"]), notes: {} } } }, STUDY_PATHS)[0];
check("lessons 2-3 done, 1 open: next is lesson 1", [gap.lesson, gap.done], [1, 2]);
check("nothing started: nothing listed", T.studyPathsToday({ paths: {} }, STUDY_PATHS).length, 0);
check("no REST_LINE any more", (T as Record<string, unknown>).REST_LINE, undefined);
// study paths never hold up "All done for today": the page leaves them out of the daily list (components/today-view.tsx)
check("today-view: paths not in the daily list", /const daily = \[\.\.\.plans/.test(readFileSync("src/components/today-view.tsx", "utf8")), true);
// "1 of 2 readings": today's day's read marks
// (counted as the day page and the bar count them: the readings that resolve, marks by reading id)
const { dayReadingIds, resolveReadings } = await import("../src/lib/study-paths");
const day1 = dayReadingIds("creation", 0, 0)!;
const twoReadings = resolveReadings(STUDY_PATHS[0].weeks[0].days[0].readings).length;
check("Today counts the same readings as the day page", day1.length, twoReadings);
// a reading whose book is missing isn't counted (as on the day page)
const fake = { ...STUDY_PATHS[0], id: "fake", weeks: [{ ...STUDY_PATHS[0].weeks[0], days: [{ ...STUDY_PATHS[0].weeks[0].days[0], readings: [...STUDY_PATHS[0].weeks[0].days[0].readings, { work: "bible", book: "no-such-book", chapter: 1 }] }] }] };
check("a reading that doesn't resolve isn't counted", T.studyPathsToday({ paths: { fake: { start: iso(at(2026, 12, 7, 9)), done: {}, notes: {} } } }, [fake])[0].readings, { read: 0, total: twoReadings });
const withMarks = { paths: { creation: { start: iso(at(2026, 12, 7, 9)), done: {}, notes: {}, read: { [`0-0:${day1[0]}`]: true } } } };
check("readings progress", T.studyPathsToday(withMarks, STUDY_PATHS)[0].readings, { read: 1, total: twoReadings });
check("old record: 0 read", T.studyPathsToday({ paths: { creation: { start: iso(at(2026, 12, 7, 9)), done: {}, notes: {} } } }, STUDY_PATHS)[0].readings, { read: 0, total: twoReadings });

/* ---- reading plans (their own daily rule) ---- */
const ch = (n: number): BookRef => ({ work: "bible", book: "psa", chapter: n });
const days = [[ch(1), ch(2)], [ch(3)], [ch(4)], [ch(5)]];
const plan = (id: string) => ({ id, name: id, blurb: "", days: 4, chapters: () => days.flat() });
const read = new Set<number>();
const isDone = (r: BookRef) => read.has(r.chapter);
const start = at(2026, 12, 7, 8);
const P1 = (t: number) => T.plansToday([{ plan: plan("p"), start, days }], isDone, t, "en-US");
let pl = P1(now);
check("plan: day 1 due, first chapter linked", [pl[0].day, pl[0].done, pl[0].go, T.refsLabel(pl[0].refs)], [1, false, ch(1), "Psalm 1–2"]);
read.add(1);
check("plan: half read, links the chapter left", P1(now)[0].go, ch(2));
read.add(2);
pl = P1(now);
check("plan: today's read = done for today, day 2 tomorrow", [pl[0].day, pl[0].done, pl[0].nextLine], [2, true, "Day 2 is for tomorrow"]);
read.add(3);
pl = P1(now);
check("plan: read ahead: not 'tomorrow', the date", [pl[0].day, pl[0].done, pl[0].nextLine], [3, true, "You're ahead ✓ Day 3 is for Wed, Dec 9"]);
read.delete(3);
pl = P1(at(2026, 12, 9, 9));
check("plan: two days later, day 2 to read, today's (day 3) not: not done", [pl[0].day, pl[0].done, pl[0].behind], [2, false, 1]);
read.add(4);
pl = P1(at(2026, 12, 9, 9));
check("plan: today's day read but day 2 not: done for today, catch-up shown", [pl[0].day, pl[0].done, pl[0].behind, pl[0].nextLine], [2, true, 1, null]);
read.add(3); read.add(5);
check("plan: finished, not listed", P1(now).length, 0);
// (11) a clock set back before the start: day 1, never "done" for an unread day
read.clear();
const back = T.plansToday([{ plan: plan("p"), start, days }], isDone, at(2026, 12, 5, 9));
check("plan: clock set back: day 1, not done", [back[0].day, back[0].done], [1, false]);
const { planStanding } = await import("../src/lib/plans");
check("planStanding: calendar clamped at 0", planStanding(days, start, isDone, at(2026, 12, 1)).calendar, 0);
check("planStanding: no negative behind", planStanding(days, start, isDone, at(2026, 12, 1)).behind, 0);

/* ---- learning paths (the learning page's own rules) ---- */
const LP = await import("../src/lib/learning-paths");
const store = { [LP.KEYS.tick("spanish", 0, 0, 0)]: "2026-12-07", [LP.KEYS.tick("spanish", 0, 0, 1)]: "2026-12-06", "lp:on:spanish": "{}", other: "2026-12-07" };
check("learning: ticks today counted by its own key", LP.ticksOn(store, "2026-12-07"), 1);
check("learning: tick prefix", LP.KEYS.tick("x", 1, 2, 3).indexOf(LP.TICK_PREFIX), 0);
check("learning: tasks a day, clamped 1-3, 2 when unset", [LP.todayCount({}), LP.todayCount({ [LP.KEYS.today]: "9" }), LP.todayCount({ [LP.KEYS.today]: "1" })], [2, 3, 1]);
const { ymd } = await import("../src/lib/local-day");
check("one ymd", [LP.ymd === ymd, ymd(new Date(2026, 11, 7))], [true, "2026-12-07"]);

/* ---- lists ---- */
const item = (kind: string, chapter: number, createdAt: number, verse?: string) => ({ id: `${kind}:bible/jhn/${chapter}${verse ? `:${verse}` : ""}`, kind, work: "bible", book: "jhn", chapter, verse, createdAt }) as never;
const later = T.laterList([item("later", 1, 1), item("favorite", 2, 5), item("later", 3, 9, "16"), item("studied", 4, 7)], 5);
check("Study later: only later items, newest first", [later.total, later.list.map((x: { chapter: number }) => x.chapter)], [2, [3, 1]]);
check("Study later label", T.laterLabel(later.list[0]), "John 3:16");
check("Study later: capped", T.laterList(Array.from({ length: 8 }, (_, i) => item("later", i + 1, i)), 5).list.length, 5);

/* ---- all done, and no verdict until everything is read (1) ---- */
check("loading: no verdict", T.todayStatus(false, [{ done: true }]).kind, "loading");
check("loaded, all done", T.todayStatus(true, [{ done: true }, { done: true }]).kind, "all-done");
check("loaded, one left", T.todayStatus(true, [{ done: true }, { done: false }]), { kind: "left", left: 1 });
check("loaded, nothing daily", T.todayStatus(true, []).kind, "none");
const viewSrc = readFileSync(new URL("../src/components/today-view.tsx", import.meta.url), "utf8");
check("the page waits for every source", /todayStatus\(!!saved && !!store && study\.ready && !!lp, daily\)/.test(viewSrc), true);

check("all done", T.allDoneToday([{ done: true }, { done: true }]), true);
check("one left", T.allDoneToday([{ done: true }, { done: false }]), false);
check("nothing daily: not 'all done'", T.allDoneToday([]), false);

/* ---- the page: private lab, gated, never indexed ---- */
const page = readFileSync(new URL("../src/app/[lab]/today/page.tsx", import.meta.url), "utf8");
check("page: behind the Founder gate", /<FounderGate page="today" \/>/.test(page), true);
check("page: noindex, nofollow", /robots: \{ index: false, follow: false, nocache: true, googleBot: \{ index: false, follow: false \} \}/.test(page), true);
check("page: only the lab's own address", /lab !== PRIVATE_LAB_SEGMENT\) notFound\(\)/.test(page) && /dynamicParams = false/.test(page), true);
const gate = readFileSync(new URL("../src/components/founder-gate.tsx", import.meta.url), "utf8");
check("gate loads the view only after the check", /page === "today"\s*\?\s*import\("\.\/today-view"\)/.test(gate), true);
const view = readFileSync(new URL("../src/components/today-view.tsx", import.meta.url), "utf8");
check("learning paths: loaded with a dynamic import, never statically", [/import\("@\/lib\/learning-paths"\)/.test(view), /^import \{[^}]*\} from "@\/lib\/learning-paths"/m.test(view)], [true, false]);
check("today path in the private lab", TODAY_PATH, `${PRIVATE_LAB_PATH}/today`);
check("a PRIVATE_PAGES entry named Today", PRIVATE_PAGES.filter((p) => p.href === TODAY_PATH).map((p) => p.title), ["Today"]);
check("status", PENDING_RELEASES.find((p) => p.href === TODAY_PATH)?.status, "New: first version (Dec 7)");
check("not in the public lab", PUBLIC_LAB_PAGES.some((p: { href: string }) => p.href.endsWith("/today")), false);

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
