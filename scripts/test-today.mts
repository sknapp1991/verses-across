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

/* ---- study paths ---- */
const now = at(2026, 12, 7, 18);
const saved = {
  paths: {
    // started today, day 1 ticked: done for today, day 2 tomorrow
    creation: { start: iso(at(2026, 12, 7, 9)), done: doneMap(["0-0"]), notes: {} },
    // started 4 days ago, only day 1 done: today is day 5, three to catch up
    word: { start: iso(at(2026, 12, 3, 9)), done: doneMap(["0-0"]), notes: {} },
    // finished: not listed
    mercy: { start: iso(at(2026, 11, 1)), done: doneMap(keys(20)), notes: {} },
  },
};
const sp = T.studyPathsToday(saved, STUDY_PATHS, now, "en-US");
check("started, unfinished paths only", sp.map((p) => p.id), ["creation", "word"]);
const c = sp.find((p) => p.id === "creation")!;
check("creation: day 1 done, next tomorrow", [c.day, c.done, c.catchUp, c.upNext], [1, true, 0, { day: 2, when: "tomorrow" }]);
check("creation: day title and link", [c.title, c.href], [STUDY_PATHS[0].weeks[0].days[0].title, "/study-paths?path=creation&day=1&view=day"]);
const w = sp.find((p) => p.id === "word")!;
check("word: day 5 due, 3 to catch up", [w.day, w.done, w.catchUp, w.upNext], [5, false, 3, null]);
check("nothing started: nothing listed", T.studyPathsToday({ paths: {} }, STUDY_PATHS, now).length, 0);

/* ---- reading plans ---- */
const ch = (n: number): BookRef => ({ work: "bible", book: "psa", chapter: n });
const days = [[ch(1), ch(2)], [ch(3)], [ch(4)]];
const plan = (id: string) => ({ id, name: id, blurb: "", days: 3, chapters: () => days.flat() });
const read = new Set<number>();
const isDone = (r: BookRef) => read.has(r.chapter);
const start = at(2026, 12, 7, 8);
let pl = T.plansToday([{ plan: plan("p"), start, days }], isDone, now);
check("plan: day 1 due, first chapter linked", [pl[0].day, pl[0].done, pl[0].go, T.refsLabel(pl[0].refs)], [1, false, ch(1), "Psalm 1–2"]);
read.add(1);
check("plan: half read, links the chapter left", T.plansToday([{ plan: plan("p"), start, days }], isDone, now)[0].go, ch(2));
read.add(2);
pl = T.plansToday([{ plan: plan("p"), start, days }], isDone, now);
check("plan: today's read = done for today (next is day 2)", [pl[0].day, pl[0].done], [2, true]);
pl = T.plansToday([{ plan: plan("p"), start, days }], isDone, at(2026, 12, 9, 9));
check("plan: two days later, day 2 due and 1 behind", [pl[0].day, pl[0].done, pl[0].behind], [2, false, 1]);
read.add(3); read.add(4);
check("plan: finished, not listed", T.plansToday([{ plan: plan("p"), start, days }], isDone, now).length, 0);

/* ---- learning paths ---- */
const store = { "lp:t:spanish:0.0.0": "2026-12-07", "lp:t:spanish:0.0.1": "2026-12-06", "lp:on:spanish": "{}", other: "2026-12-07" };
check("learning: one ticked today of 2", T.learningToday(store, "2026-12-07", 2, 3), { tickedToday: 1, done: false });
check("learning: one of 1 = done", T.learningToday(store, "2026-12-07", 1, 3).done, true);
check("learning: nothing left to pick = done", T.learningToday({}, "2026-12-07", 2, 0).done, true);

/* ---- lists ---- */
const item = (kind: string, chapter: number, createdAt: number, verse?: string) => ({ id: `${kind}:bible/jhn/${chapter}${verse ? `:${verse}` : ""}`, kind, work: "bible", book: "jhn", chapter, verse, createdAt }) as never;
const later = T.laterList([item("later", 1, 1), item("favorite", 2, 5), item("later", 3, 9, "16"), item("studied", 4, 7)], 5);
check("Study later: only later items, newest first", [later.total, later.list.map((x: { chapter: number }) => x.chapter)], [2, [3, 1]]);
check("Study later label", T.laterLabel(later.list[0]), "John 3:16");
check("Study later: capped", T.laterList(Array.from({ length: 8 }, (_, i) => item("later", i + 1, i)), 5).list.length, 5);

/* ---- all done ---- */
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
