/**
 * XP for depth, add-only (Dec 23, docs/psychology-for-people-and-ai.md rec. 4):
 * Run: npx tsx scripts/test-xp-depth.mts
 *
 *  - every XP line from before is still there with the same XP; the new lines are depth only (no volume lines)
 *  - an old save (no depth record) loads with exactly the XP and level it had, and badges kept; depth only adds
 *  - XP never goes down when any count grows, and a count that is missing, negative or not a number adds nothing
 *  - depth.ts: an old save's study paths, Memorize, Slow reading and lab sets are folded in; clearing them afterwards
 *    takes nothing back; another device's record joins, never lowers; chapters come back to need a 3-day gap
 *  - sync: the "depth" area joins lists (sync-merge.ts unionEntries), through an older client too
 *  - calm: reflections and Hard days stay unscored; Swift reader unchanged (its question is Skylar's); Safari 15.6 safe
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const store = new Map<string, string>();
const fired: string[] = [];
const g = globalThis as Record<string, unknown>;
g.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
};
g.window = { localStorage: g.localStorage, dispatchEvent: (e: { type: string }) => (fired.push(e.type), true), addEventListener() {}, removeEventListener() {} };

const A = await import("../src/lib/achievements");
const D = await import("../src/lib/depth");
const SM = await import("../src/lib/sync-merge");
const { ALL_LAB_BADGES } = await import("../src/lib/lab-badges");
type Stats = import("../src/lib/achievements").Stats;
type Activity = import("../src/lib/activity").Activity;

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

/* ---- 1. the lines from before: all kept, same XP ---- */
// (copied from achievements.ts as it was before Dec 23, with their counts, so the old XP can be worked out independently)
const OLD_RULES: [string, number, (s: Stats) => number][] = [
  ["each verse read", 1, (s) => s.verses],
  ["each chapter read", 10, (s) => s.chaptersRead],
  ["each chapter heard", 10, (s) => s.chaptersHeard],
  ["each book heard from start to end", 150, (s) => s.booksHeard],
  ["each minute reading or listening", 2, (s) => Math.floor((s.readSecs + s.listenSecs) / 60)],
  ["each minute reading an article", 2, (s) => Math.floor((s.articleSecs ?? 0) / 60)],
  ["each minute in the Study lab", 2, (s) => Math.floor((s.labSecs ?? 0) / 60)],
  ["each chapter marked as studied", 25, (s) => s.studied],
  ["each book studied from start to end", 250, (s) => s.booksDone],
  ["each chapter studied again", 15, (s) => s.rereads],
  ["each book studied again from start to end", 150, (s) => s.booksReread],
  ["each whole collection", 1000, (s) => s.levelCounts.collectionsDone.length],
  ["each day of your best streak", 20, (s) => s.bestStreak],
  ["each note, highlight or favorite", 5, (s) => s.notes + s.highlights + s.favorites],
  ["each goal reached", 50, (s) => s.goalsMet],
  ["each reading plan finished", 500, (s) => s.plansDone],
  ["each badge", 100, (s) => A.earnedEverywhere(s).length],
  ["each Study lab badge", 100, (s) => s.labBadges ?? 0],
];
const oldXp = (s: Stats) => OLD_RULES.reduce((n, [, xp, of]) => n + xp * of(s), 0);
for (const [label, xp] of OLD_RULES) {
  const r = A.XP_RULES.find((x) => x.label === label);
  check(`old line kept: ${label}`, r ? [r.xp, !!r.depth] : null, [xp, false]);
}
const added = A.XP_RULES.filter((r) => !OLD_RULES.some(([l]) => l === r.label));
check("every new line is a depth line", added.every((r) => r.depth === true), true);
check("seven depth lines (the six of Dec 23, and book plan days: test-book-plans.mts)", added.length, 7);
check("every depth line adds (xp > 0)", added.every((r) => r.xp > 0), true);
check("no new line counts volume (verses, minutes, chapters read)", added.some((r) => /verse read|minute|chapter read\b(?! beside)/.test(r.label) && !/beside|come back|original/.test(r.label)), false);

/* ---- 2. an old save loads with the same XP, level and badges ---- */
// a Stats as it was before Dec 23: no depth fields at all
const oldSave = {
  readSecs: 40 * 3600, articleSecs: 3 * 3600, labSecs: 7200, listenSecs: 9 * 3600, verses: 8200, chaptersRead: 410, versesHeard: 3000,
  chaptersHeard: 120, booksHeard: 4, studied: 160, rereads: 22, booksReread: 1, booksDone: 9, collectionsDone: ["Gospels"], traditions: 4,
  levelCounts: { collectionsDone: ["Gospels"], traditions: 4 }, works: 12, notes: 41, highlights: 60, favorites: 33, streak: 3, bestStreak: 48,
  plansDone: 2, goalsMet: 17, articlesRead: 9, articlesDeep: 1, reflections: 6, groups: 1, groupBooks: 1, labBadges: 5,
} as unknown as Stats;
const before = oldXp(oldSave);
check("old save: the same XP", A.xpOf(oldSave), before);
check("old save: the same level", A.levelOf(A.xpOf(oldSave)).level, A.levelOf(before).level);
check("old save: depth XP is 0", A.depthXpOf(oldSave), 0);
const oldBadges = A.earnedEverywhere(oldSave).map((b) => b.id);
const withDepth = { ...oldSave, depthPath: 12, depthMemorize: 30, depthSlow: 4, depthCompare: 9, depthWords: 25, depthReturned: 14 } as Stats;
check("with depth: more XP", A.xpOf(withDepth) > before, true);
check("with depth: the depth part is exactly the extra", A.xpOf(withDepth) - before, A.depthXpOf(withDepth));
check("with depth: depth XP adds up", A.depthXpOf(withDepth), 12 * 40 + 30 * 10 + 4 * 30 + 9 * 15 + 25 * 5 + 14 * 15);
check("with depth: level the same or higher", A.levelOf(A.xpOf(withDepth)).level >= A.levelOf(before).level, true);
check("with depth: every badge from before kept", oldBadges.every((id) => A.earnedEverywhere(withDepth).some((b) => b.id === id)), true);
check("no badge was taken out of the list", ["first-chapter", "streak-730", "note-1", "reflection-25", "group-streak-30"].every((id) => A.ALL_BADGES.some((b) => b.id === id)), true);
check("the badge list is the same length as before (105)", A.ALL_BADGES.length, 105);

/* ---- 3. XP only goes up ---- */
const numeric = Object.keys(withDepth).filter((k) => typeof (withDepth as Record<string, unknown>)[k] === "number");
let monotone = true;
for (const k of numeric) {
  const up = { ...withDepth, [k]: ((withDepth as unknown as Record<string, number>)[k] ?? 0) + 7 } as Stats;
  if (A.xpOf(up) < A.xpOf(withDepth)) monotone = false;
}
check("growing any count never lowers XP", monotone, true);
check("a missing depth count adds nothing", A.depthXpOf({ ...oldSave, depthPath: undefined } as Stats), 0);
check("a negative or broken count adds nothing", A.depthXpOf({ ...oldSave, depthPath: -5, depthSlow: NaN, depthWords: Infinity } as Stats), 0);
const zeroCounts = A.parseCounts("");
check("no counts yet: every depth count is 0", [zeroCounts.depthPath, zeroCounts.depthMemorize, zeroCounts.depthSlow, zeroCounts.depthCompare, zeroCounts.depthWords, zeroCounts.depthReturned], [0, 0, 0, 0, 0, 0]);
check("an older counts snapshot reads depth as 0", A.parseCounts(JSON.stringify({ articlesRead: 2 })).depthReturned, 0);

/* ---- 4. depth.ts: folding in an old save, add-only, private ---- */
store.set("study-paths:v1", JSON.stringify({ paths: { "gospels-intro": { done: { "0-0": true, "0-1": true, "0-2": false, bad: true }, notes: {} }, psalms: { done: { "1-3": true }, notes: {} } } }));
store.set("va-memorize:v1", JSON.stringify({ cards: [{ id: "c1", sched: { last: "2026-12-01" } }, { id: "c3", sched: { last: "2026-12-02" } }], days: [] }));
// two sittings with Psalm 23 on one day (one entry), one with John 1 another day
store.set("va-slow-reading:journal:v1", JSON.stringify([
  { id: "2026-12-01|bible/kjv/psa/23/1-6", sittings: [{ time: "2026-12-01T08:00:00Z" }, { time: "2026-12-01T20:00:00Z" }] },
  { id: "2026-12-03|bible/kjv/jhn/1/1-5", sittings: [{ time: "2026-12-03T08:00:00Z" }] },
]));
store.set("va-lab:v1", JSON.stringify({ s: { journeys: ["H2617", "G0026"], verses: ["jhn 3:16"], places: ["x"] }, b: { wpm: 300 } }));
const act: Activity = {
  v: 1,
  days: {
    "2026-12-01": { r: 100, l: 0, v: 5, ch: ["bible/jhn/1", "bible/psa/23"], w: {} },
    "2026-12-03": { r: 100, l: 0, v: 5, ch: ["bible/jhn/1"], w: {} }, // 2 days later: not yet
    "2026-12-04": { r: 100, l: 0, v: 5, ch: [], w: {}, hc: ["bible/psa/23"] }, // heard 3 days later: counts
    "2026-12-10": { r: 100, l: 0, v: 5, ch: ["bible/gen/1"], w: {} },
  },
};
check("returned: a 3-day gap counts, 2 doesn't; hearing counts", D.returnedChapters(act), ["bible/psa/23"]);
check("returned: nothing on an empty record", D.returnedChapters({ v: 1, days: {} }), []);
check("old save: no depth kept yet", A.deviceCounts().depthPath, 0);
D.keepDepth(act);
const c1 = A.deviceCounts();
// paths 3; an imported or older deck's past reviews 0; Slow reading 2 passage-days; the lab's sets pay nothing
check("old save folded in", [c1.depthPath, c1.depthMemorize, c1.depthSlow, c1.depthCompare, c1.depthWords, c1.depthReturned], [3, 0, 2, 0, 0, 1]);
check("a depth event told Progress", fired.includes(D.DEPTH_EVENT), true);
// private: what is kept (and synced) is hashes only; nothing names a passage, path, card, chapter or time
const savedRaw = store.get(D.DEPTH_KEY) ?? "";
check("kept record: hashes only", D.DEPTH_KINDS.every((k) => D.readDepth()[k].every((v) => /^h:[0-9a-f]{10}(@\d{4}-\d{2}-\d{2})?$/.test(v))), true);
check("kept record: no passage, path, chapter or time in it", /psa|jhn|gospels|psalms|bible|T08|kjv/.test(savedRaw), false);
check("hashKey: the same text, the same key", D.hashKey("bible/jhn/3"), D.hashKey("bible/jhn/3"));
check("hashKey: 'h:' and 10 hex", /^h:[0-9a-f]{10}$/.test(D.hashKey("x")), true);
check("hashKey: different texts differ", D.hashKey("bible/jhn/3") !== D.hashKey("bible/jhn/4"), true);
// keeping again changes nothing
fired.length = 0;
D.keepDepth(act);
check("keeping again: no write, no event", fired.length, 0);
// Slow reading: a third sitting with Psalm 23 the same day adds nothing; a new day does
store.set("va-slow-reading:journal:v1", JSON.stringify([
  { id: "2026-12-01|bible/kjv/psa/23/1-6", sittings: [{ time: "a" }, { time: "b" }, { time: "c" }] },
  { id: "2026-12-05|bible/kjv/psa/23/1-6", sittings: [{ time: "d" }] },
]));
D.keepDepth();
check("Slow reading: once per passage per day", A.deviceCounts().depthSlow, 3);
// the reader clears their deck, journal and a path: nothing is taken back
store.set("va-memorize:v1", JSON.stringify({ cards: [], days: [] }));
store.delete("va-slow-reading:journal:v1");
store.set("study-paths:v1", JSON.stringify({ paths: {} }));
D.keepDepth({ v: 1, days: {} });
const c2 = A.deviceCounts();
check("cleared pages: nothing taken back", [c2.depthPath, c2.depthSlow, c2.depthReturned], [3, 3, 1]);
// Memorize: reviews done here only, once per card per day
D.noteMemorizeReview("c1", "2026-12-05");
D.noteMemorizeReview("c1", "2026-12-05");
D.noteMemorizeReview("c1", "2026-12-06");
D.noteMemorizeReview("c1", "not a day");
check("Memorize: once per card per day, reviews done here", A.deviceCounts().depthMemorize, 2);
// noteDepth (the reader's second version, Original words): once per thing
D.noteDepth("compare", "bible/jhn/3");
D.noteDepth("compare", "bible/jhn/3");
D.noteDepth("words", "bible/jhn/3:16");
D.noteDepth("words", "");
check("noteDepth: each thing once", [A.deviceCounts().depthCompare, A.deviceCounts().depthWords], [1, 1]);
// another device's record joins; a smaller or broken one never lowers
const mineNow = D.depthCounts(D.readDepth());
D.setDepthFromSync({ path: [D.hashKey("other:0-0")], returned: [] });
check("sync: another device's adds", D.depthCounts(D.readDepth()).path, mineNow.path + 1);
D.setDepthFromSync({ path: "nonsense", slow: [1, 2, null], words: [] });
D.setDepthFromSync(null);
const after = D.depthCounts(D.readDepth());
check("sync: a smaller or broken record lowers nothing", D.DEPTH_KINDS.every((k) => after[k] >= mineNow[k]), true);
// unreadable storage: reads as empty, keeps nothing, throws nothing
store.set(D.DEPTH_KEY, "{not json");
check("unreadable record reads as empty", D.depthCounts(D.readDepth()).path, 0);

// keys kept before hashing (a device that ran the first build): hashed on load, counts kept, the plain ones gone
store.set(D.DEPTH_KEY, JSON.stringify({
  path: ["gospels-intro:0-0", "gospels-intro:0-1"],
  memorize: ["c1@2026-12-01", "c3@2026-12-02"],
  slow: ["2026-12-01|bible/kjv/psa/23/1-6@2026-12-01T08:00:00Z", "2026-12-03|bible/kjv/jhn/1/1-5@2026-12-03T08:00:00Z"],
  compare: ["bible/jhn/3", "t:jhn 3:16"],
  words: ["bible/jhn/3:16", "j:H2617"],
  returned: ["bible/psa/23"],
}));
const migrated = D.depthCounts(D.readDepth());
check("old plain keys: counted the same (lab t:/j: entries no longer pay)", [migrated.path, migrated.memorize, migrated.slow, migrated.compare, migrated.words, migrated.returned], [2, 2, 2, 1, 1, 1]);
check("old plain keys: stored hashed at once", /psa|jhn|gospels|bible|c1@|H2617/.test(store.get(D.DEPTH_KEY) ?? ""), false);
check("old plain keys: they match the keys made now", D.readDepth().path.indexOf(D.hashKey("gospels-intro:0-0")) >= 0 && D.readDepth().memorize.indexOf(D.memorizeKey("c1", "2026-12-01")) >= 0, true);
check("old plain keys: a Slow reading entry is the same passage-day", D.readDepth().slow.indexOf(D.hashKey("2026-12-01|bible/kjv/psa/23/1-6")) >= 0, true);
check("old plain keys: already hashed ones kept as they are", D.cleanDepth({ path: [D.hashKey("a")] }).path, [D.hashKey("a")]);

// the pure joins
const ha = D.hashKey("a"), hb = D.hashKey("b"), hc = D.hashKey("c"), hx = D.hashKey("x");
const u = D.unionDepth({ path: [ha, hb] }, { path: [hb, hc], slow: [hx] });
check("unionDepth joins each kind once", [u.path, u.slow, u.words], [[ha, hb, hc], [hx], []]);
const big = Array.from({ length: D.MAX_PER_KIND.path }, (_, i) => D.hashKey(`k${i}`));
check("a full kind stays full, never smaller", D.unionDepth({ path: big }, { path: [D.hashKey("new")] }).path.length, D.MAX_PER_KIND.path);
check("a full kind keeps its own keys first", D.unionDepth({ path: big }, { path: [D.hashKey("new")] }).path.indexOf(D.hashKey("new")), -1);
check("cleanDepth drops what isn't a key", D.cleanDepth({ path: [3, "", "x".repeat(300)] }).path, []);

// size: the true worst case (every kind full; Memorize 10 a day over 365 days) stays under 190 KB
{
  const full = D.emptyDepth();
  for (const k of D.DEPTH_KINDS)
    for (let i = 0; full[k].length < D.MAX_PER_KIND[k]; i++) full[k].push(k === "memorize" ? D.memorizeKey(`c${i}`, new Date(Date.UTC(2026, 0, 1 + Math.floor(i / D.MEMORIZE_PER_DAY))).toISOString().slice(0, 10)) : D.hashKey(`${k}${i}`)); // (10 a day over as many distinct days as the cap allows)
  const bytes = JSON.stringify(D.cleanDepth(full)).length;
  console.log(`  worst-case record: ${bytes} bytes`);
  check("worst-case record under 190 KB (room under the 200 KB line)", bytes < 190_000, true);
  check("worst case: Memorize filled over 365 distinct days", new Set(D.cleanDepth(full).memorize.map((k) => k.slice(k.indexOf("@") + 1))).size, 365);
}

// a record kept under an older, higher cap (returned was 1,500 until Dec 23; it is filled from the whole history) is
// grandfathered: read, joined and synced, it keeps every key, so its XP never drops; it just doesn't grow past that
{
  const over = Array.from({ length: 1450 }, (_, i) => D.hashKey(`old-returned-${i}`));
  check("over the cap: read back whole", D.cleanDepth({ returned: over }).returned.length, 1450);
  check("over the cap: joined with new keys, nothing lost (and it stops growing there)", D.unionDepth({ returned: over }, { returned: [D.hashKey("new")] }).returned.length, 1450);
  check("over the cap: another device's longer record joins whole", D.unionDepth({ returned: over.slice(0, 100) }, { returned: over }).returned.length, 1450);
  const xp = (n: number) => A.depthXpOf({ ...oldSave, depthReturned: n } as Stats);
  store.set(D.DEPTH_KEY, JSON.stringify({ returned: over }));
  const kept = D.depthCounts(D.readDepth()).returned;
  D.keepDepth({ v: 1, days: {} });
  check("over the cap: stored, read, kept: XP never drops", [kept, D.depthCounts(D.readDepth()).returned, xp(D.depthCounts(D.readDepth()).returned) >= xp(1450)], [1450, 1450, true]);
  // sync's join (unionEntries) uses the same rule, so the two agree and nothing loops
  const now = { returned: JSON.stringify([...over].sort()) };
  const merged = SM.mergeEntries(now, { returned: { at: 5, v: JSON.stringify([D.hashKey("x")]) } }, {}, { stamp: 10, keepsAll: true });
  SM.unionEntries(merged, now, { returned: { at: 5, v: JSON.stringify([D.hashKey("x")]) } }, (k) => D.MAX_PER_KIND[k as keyof typeof D.MAX_PER_KIND]);
  const synced = JSON.parse(merged.returned.v!) as string[];
  D.setDepthFromSync({ returned: synced });
  check("over the cap: sync joins the same way as the device", [synced.length, D.depthCounts(D.readDepth()).returned], [1450, 1450]);
  store.delete(D.DEPTH_KEY);
}

// Memorize: at most 10 cards a day (+100 XP a day at most), and at most 10 kept a day (the lifetime cap isn't used up)
{
  const day1 = Array.from({ length: 25 }, (_, i) => D.memorizeKey(`card${i}`, "2026-12-07"));
  check("Memorize cap: 25 cards on one day count as 10", D.memorizeCount(day1), D.MEMORIZE_PER_DAY);
  check("Memorize cap: 10 is the cap", D.MEMORIZE_PER_DAY, 10);
  check("Memorize cap: only 10 a day are kept", D.cleanDepth({ memorize: day1 }).memorize.length, 10);
  check("Memorize cap: each day has its own 10", D.depthCounts(D.unionDepth({ memorize: day1 }, { memorize: [D.memorizeKey("a", "2026-12-08"), D.memorizeKey("b", "2026-12-08")] })).memorize, 12);
  check("Memorize cap: at most +100 XP from one day", A.depthXpOf({ ...oldSave, depthMemorize: D.depthCounts({ memorize: day1 }).memorize } as Stats), 100);
  let grows = true;
  for (let i = 1; i <= day1.length; i++) if (D.memorizeCount(day1.slice(0, i)) < D.memorizeCount(day1.slice(0, i - 1))) grows = false;
  check("Memorize cap: adding a card never lowers the count", grows, true);
  check("Memorize cap: kept through a sync join", D.depthCounts(D.unionDepth({ memorize: day1.slice(0, 12) }, { memorize: day1.slice(8) })).memorize, 10);
  check("Memorize: depthFromStores reads no deck (imported reviews earn nothing)", "memorize" in D.depthFromStores(() => ({ cards: [{ id: "c", sched: { last: "2026-12-01" } }] })), false);
}

/* ---- 5. sync: lists join, through an older client too ---- */
const list = (v: string[]) => JSON.stringify(v);
{
  const remote = { path: { at: 50, v: list(["a", "b"]) } };
  const now = { path: list(["c"]) };
  const merged = SM.mergeEntries(now, remote, {}, { stamp: 10, keepsAll: true });
  SM.unionEntries(merged, now, remote);
  check("unionEntries: both sides joined", JSON.parse(merged.path.v!), ["a", "b", "c"]);
  check("unionEntries: stamped above the synced copy", merged.path.at > 50, true);
  const merged2 = SM.mergeEntries(now, remote, {}, { stamp: 999, keepsAll: true });
  SM.unionEntries(merged2, now, remote);
  check("unionEntries: a newer, shorter list doesn't replace", JSON.parse(merged2.path.v!), ["a", "b", "c"]);
  // a synced removal can't take a list away (keepsAll), and a broken synced value is read as empty
  const merged3 = SM.mergeEntries(now, { path: { at: 999, v: null }, slow: { at: 5, v: "{bad" } }, {}, { stamp: 1, keepsAll: true });
  SM.unionEntries(merged3, now, { path: { at: 999, v: null }, slow: { at: 5, v: "{bad" } });
  check("unionEntries: a removal marker takes nothing", JSON.parse(merged3.path.v!), ["c"]);
  // the same on both sides: left as it is
  const same = { path: { at: 7, v: list(["a"]) } };
  const m4 = SM.mergeEntries({ path: list(["a"]) }, same, same, { stamp: 7, keepsAll: true });
  SM.unionEntries(m4, { path: list(["a"]) }, same);
  check("unionEntries: nothing new, nothing restamped", m4.path, { at: 7, v: list(["a"]) });
  // an older client (no "depth" area) syncs in between: the area is carried through untouched
  const kept = SM.withUnknownAreas({ goals: {} }, { depth: merged.path ? { path: merged.path } : {} });
  check("an older client carries the depth area", JSON.parse(kept.depth.path.v!), ["a", "b", "c"]);
}

// trimming at a cap keeps this device's keys first
{
  const mine = { path: list(["m1", "m2", "m3"]) };
  const remote = { path: { at: 9, v: list(["r1", "r2", "r3"]) } };
  const merged = SM.mergeEntries(mine, remote, {}, { stamp: 1, keepsAll: true });
  SM.unionEntries(merged, mine, remote, () => 4);
  check("unionEntries at a cap: this device's keys all kept", ["m1", "m2", "m3"].every((k) => (JSON.parse(merged.path.v!) as string[]).indexOf(k) >= 0), true);
  check("unionEntries at a cap: the cap holds", (JSON.parse(merged.path.v!) as string[]).length, 4);
}
// the reader's second version counts only seconds side by side; Memorize counts reviews made here
const actSrc = read("src/lib/activity.ts");
check("compare: seconds counted only while 2+ versions show", /if \(cols >= 2\) \{\s*const s = \(compareSecs\.get/.test(actSrc), true);
check("Memorize page notes each review", /noteMemorizeReview\(active\.id, d\)/.test(read("src/components/memorize.tsx")), true);
check("sync caps the depth lists per kind", /unionEntries\(merged, now, remote, \(k\) => MAX_PER_KIND/.test(read("src/lib/sync.ts")), true);

/* ---- 6. calm, honest, old Safari ---- */
check("no depth line counts reflections", A.depthXpOf({ ...oldSave, reflections: 999 } as Stats), 0);
check("reflections earn no XP line of their own (still badges only)", A.XP_RULES.some((r) => /reflect/i.test(r.label)), false);
const depthSrc = read("src/lib/depth.ts");
const code = depthSrc.replace(/^\s*(\*|\/\/|\/\*).*$/gm, "");
check("depth.ts reads no reflection answers or Hard days", /va-article-answers|hard-days|reflection/.test(code), false);
check("Hard days imports nothing of depth or XP", /depth|achievements/.test(read("src/app/hard-days/page.tsx")), false);
const swift = ALL_LAB_BADGES.find((b) => b.id === "swift-reader");
check("Swift reader unchanged (Skylar's call)", swift ? [swift.name, swift.how] : null, ["Swift reader", "Read a whole chapter at 600 words a minute or faster in the Speed reader."]);
check("no notifications or streaks in depth.ts", /Notification|pushManager|streak/i.test(code), false);
for (const f of ["src/lib/depth.ts", "src/lib/sync-merge.ts"]) {
  const src = read(f).replace(/^\s*(\*|\/\/|\/\*).*$/gm, ""); // (code only: the comments name what's avoided)
  check(`${f}: no lookbehind, .at(), structuredClone, :has(`, /\(\?<[=!]|\.at\(|structuredClone|:has\(/.test(src), false);
}
check("Progress lists depth under its own heading, resting pages hidden", /Going deeper/.test(read("src/components/progress-panel.tsx")) && /!r\.hidden/.test(read("src/components/progress-panel.tsx")), true);
check("the level catches up quietly once for depth", /depthXpCounted\(\)/.test(read("src/components/progress-panel.tsx")), true);

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
