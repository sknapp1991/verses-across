// Checks for src/lib/sync-merge.ts (sync's entry-by-entry merge), above all that highlights ("marks", an area of
// their own) survive a device still on an older version that doesn't know them.
// Run: npx tsx scripts/test-sync-merge.mts
import { mergeEntries, noteTime, resolveByOwnTime, TOMBSTONE_DAYS, withUnknownAreas, type Entries } from "../src/lib/sync-merge";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${g}, want ${w}`); }
};
const DAY = 86_400_000;
const mark = (at: number, note?: string) => JSON.stringify({ id: "worship/x", quote: "Truth is one", color: "yellow", at, ...(note ? { note } : {}) });

/* the basics */
check("a new local value is stamped", mergeEntries({ a: '"1"' }, null, {}, { stamp: 5 }), { a: { at: 5, v: '"1"' } });
check("a value gone here becomes a removal marker", mergeEntries({}, null, { a: { at: 1, v: '"1"' } }, { stamp: 5 }), { a: { at: 5, v: null } });
check("the newer side wins", mergeEntries({ a: '"mine"' }, { a: { at: 9, v: '"theirs"' } }, {}, { stamp: 5 }).a.v, '"theirs"');
check("a tie goes to the synced copy", mergeEntries({ a: '"mine"' }, { a: { at: 5, v: '"theirs"' } }, {}, { stamp: 5 }).a.v, '"theirs"');
check("keepsAll: no removal markers", mergeEntries({}, { b: { at: 9, v: null } }, { a: { at: 1, v: "1" } }, { stamp: 5, keepsAll: true }), { a: { at: 1, v: "1" } });

/* a highlight keeps its own time */
const known: Entries = { "worship/x": { at: 100, v: mark(100) } };
const edited = mergeEntries({ "worship/x": mark(900, "my note") }, null, known, { stamp: 200, stampFor: (_k, v) => JSON.parse(v).at });
check("an edited highlight is stamped with its own time", edited["worship/x"].at, 900);
check("an older edit from another device loses to it", mergeEntries({ "worship/x": mark(900, "my note") }, { "worship/x": { at: 600, v: mark(600, "old") } }, known, { stamp: 200, stampFor: (_k, v) => JSON.parse(v).at })["worship/x"].v, mark(900, "my note"));

/* removal markers are forgotten after 90 days */
const today = 1000 * DAY;
const opts = { stamp: today, forgetAfter: TOMBSTONE_DAYS * DAY, today };
check("a recent removal is kept", mergeEntries({}, { old: { at: today - 10 * DAY, v: null } }, {}, opts), { old: { at: today - 10 * DAY, v: null } });
check("an old removal is forgotten", mergeEntries({}, { old: { at: today - 91 * DAY, v: null } }, {}, opts), {});

/* an older client (no "marks" area) syncs between two new ones */
const OLD_AREAS = ["goals", "plans", "settings", "articles"] as const;
// 1. a new device uploads a highlight in "marks" and its read ticks in "articles"
const newUpload: Record<string, Entries> = {
  articles: { "r:worship|medium": { at: 50, v: '"2026-12-01"' } },
  marks: { "worship/x": { at: 60, v: mark(60) } },
};
// 2. the old device merges only the areas it knows, with its own local data (it never had any highlight)
const oldMerged: Record<string, Entries> = {};
for (const area of OLD_AREAS) oldMerged[area] = mergeEntries({}, newUpload[area] ?? {}, {}, { stamp: 70 });
check("the old client writes no highlight markers in articles", Object.keys(oldMerged.articles).filter((k) => k.startsWith("h:")), []);
// 3. it uploads: a client with withUnknownAreas keeps "marks" as it came; a client from before keeps only its own areas
const oldUploadPre = { ...oldMerged }; // (an old build: no "marks" at all)
const oldUploadNew = withUnknownAreas(oldMerged, newUpload);
check("unknown areas pass through untouched", oldUploadNew.marks, newUpload.marks);
// 4. the new device syncs again after either upload: its highlight stays, and nothing marks it removed
const mine = { "worship/x": mark(60) };
const knownMarks: Entries = { "worship/x": { at: 60, v: mark(60) } };
for (const [name, up] of [["an old build's upload", oldUploadPre], ["a pass-through upload", oldUploadNew]] as const) {
  const after = mergeEntries(mine, up.marks ?? {}, knownMarks, { stamp: 60, forgetAfter: TOMBSTONE_DAYS * DAY, today: 80 });
  check(`after ${name}: the highlight is kept`, after["worship/x"]?.v, mark(60));
  check(`after ${name}: no removal markers for highlights`, Object.values(after).filter((e) => e.v === null).length, 0);
}
// 5. a second new device that never had the highlight gets it from the pass-through upload
check("a second new device receives it", mergeEntries({}, oldUploadNew.marks, {}, { stamp: 0 })["worship/x"]?.v, mark(60));

/* learning-path notes ("lp:n:" in the lab area) keep their own time */
const note = (t: number, x: string) => JSON.stringify(JSON.stringify({ t, x }));
const K = "lp:n:spanish:0.1";
check("a note's own time is read", noteTime(note(123, "hola")), 123);
check("an older plain note has no time", noteTime(JSON.stringify("plain")), 0);
// device A wrote its note at 100 while offline, then ticked something at 300 (the area stamp); device B wrote at 200
{
  const now = { [K]: note(100, "old offline note") };
  const remote: Entries = { [K]: { at: 200, v: note(200, "newer note") } };
  const merged = mergeEntries(now, remote, {}, { stamp: 300 });
  check("the area stamp alone would keep the older note", merged[K].v, note(100, "old offline note"));
  resolveByOwnTime(merged, now, remote, (k) => k.startsWith("lp:n:"), noteTime);
  check("by its own time the newer note wins", merged[K].v, note(200, "newer note"));
  check("and is stamped above both sides", merged[K].at, 301);
}
{
  const now = { [K]: note(500, "newest here") };
  const remote: Entries = { [K]: { at: 400, v: note(400, "older there") } };
  const merged = mergeEntries(now, remote, {}, { stamp: 450 });
  resolveByOwnTime(merged, now, remote, (k) => k.startsWith("lp:n:"), noteTime);
  check("a newer local note stays", merged[K].v, note(500, "newest here"));
}
{
  const now = { "lp:t:spanish:0.0.0": JSON.stringify("2026-12-06") };
  const remote: Entries = { "lp:t:spanish:0.0.0": { at: 900, v: JSON.stringify("2026-12-05") } };
  const merged = mergeEntries(now, remote, {}, { stamp: 100 });
  resolveByOwnTime(merged, now, remote, (k) => k.startsWith("lp:n:"), noteTime);
  check("other keys keep the plain merge", merged["lp:t:spanish:0.0.0"].v, JSON.stringify("2026-12-05"));
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
