// Checks for src/lib/sync-merge.ts (sync's entry-by-entry merge), above all that highlights ("marks", an area of
// their own) survive a device still on an older version that doesn't know them.
// Run: npx tsx scripts/test-sync-merge.mts
import { mergeEntries, noteTime, resolveByOwnTime, restoreDropped, TOMBSTONE_DAYS, unionEntries, withoutUnsentEmpty, withUnknownAreas, type Entries } from "../src/lib/sync-merge";
import { migrateOff } from "../src/lib/my-scriptures";
import { cleanLetterSpacing, cleanWordSpacing, LETTER_SPACINGS, SPACING_KEYS, SPACING_OFF_JSON, WORD_SPACINGS } from "../src/lib/text-spacing";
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

/* (Dec 22) the late add-ons' opt-in record (settings' addonsOn) survives an older client that doesn't know it.
   A (new) opts in to the Latter-day Saint works; B (old) changes another setting and marks addonsOn removed;
   C (new) joins while it is removed; then A syncs again. Every device must end with the shelves on. */
{
  const LDS = "christianity:latter-day-saint";
  const NARROW = ["christianity:deuterocanon", "christianity:apocrypha"];
  type Dev = { s: Record<string, unknown>; known: Entries; keys: string[]; isNew: boolean; changedAt: number };
  const NEW_KEYS = ["myScriptures", "addonsOff", "addonsOn", "fontSize"], OLD_KEYS = ["myScriptures", "addonsOff", "fontSize"];
  let server: Entries | null = null;
  const sync = (d: Dev) => {
    const now: Record<string, string> = {};
    for (const k of d.keys) now[k] = JSON.stringify(d.s[k]);
    if (d.isNew) for (const k of Object.keys(now)) if (!(k in withoutUnsentEmpty(now, d.known, ["addonsOn"]))) delete now[k];
    const joining = server !== null && !Object.keys(d.known).length;
    const merged = mergeEntries(now, server, d.known, { stamp: joining ? 0 : d.changedAt });
    if (d.isNew) restoreDropped(merged, now, ["addonsOn"]);
    for (const k of d.keys) if (merged[k]?.v != null && merged[k].v !== now[k]) d.s[k] = JSON.parse(merged[k].v!);
    if (d.isNew) {
      const fixed = migrateOff(d.s.myScriptures as string[], d.s.addonsOff as string[], d.s.addonsOn as string[]);
      if (fixed.join() !== (d.s.addonsOff as string[]).join()) { d.s.addonsOff = fixed; d.changedAt = clock; }
    }
    server = merged; d.known = merged;
  };
  let clock = 10;
  const A: Dev = { s: { myScriptures: ["christianity"], addonsOff: NARROW, addonsOn: [LDS], fontSize: 1 }, known: {}, keys: NEW_KEYS, isNew: true, changedAt: 10 };
  const B: Dev = { s: { myScriptures: [], addonsOff: [], fontSize: 1 }, known: {}, keys: OLD_KEYS, isNew: false, changedAt: 1 };
  const C: Dev = { s: { myScriptures: [], addonsOff: [], addonsOn: [], fontSize: 1 }, known: {}, keys: NEW_KEYS, isNew: true, changedAt: 1 };
  sync(A);
  clock = 20; sync(B); B.s.fontSize = 2; B.changedAt = 20; sync(B);
  check("opt-in: the older client marks addonsOn removed", server!.addonsOn.v, null);
  clock = 30; sync(C); sync(C);
  clock = 40; sync(A); sync(A);
  clock = 50; sync(C); sync(B);
  check("opt-in: the server holds it again", JSON.parse(server!.addonsOn.v!), [LDS]);
  for (const [n, d] of [["A", A], ["C", C]] as const) {
    check(`opt-in: ${n} keeps the shelves on`, (d.s.addonsOff as string[]).includes(LDS), false);
    check(`opt-in: ${n} holds the record`, d.s.addonsOn, [LDS]);
  }
  check("opt-in: B's setting change still arrives", C.s.fontSize, 2);
  check("opt-in: the rest of the choice is untouched", C.s.addonsOff, NARROW);
  // later A switches the shelves off on purpose: that reaches C too, and nothing puts the opt-in back
  clock = 60; A.s.addonsOff = [...NARROW, LDS]; A.s.addonsOn = []; A.changedAt = 60;
  sync(A); clock = 70; sync(C); sync(B); sync(A); sync(C);
  check("opt-in: switching off on purpose reaches C", (C.s.addonsOff as string[]).includes(LDS), true);
  check("opt-in: and clears C's record", C.s.addonsOn, []);
  check("opt-in: A stays off", (A.s.addonsOff as string[]).includes(LDS), true);
  // the helper itself
  const m: Entries = { addonsOn: { at: 7, v: null } };
  restoreDropped(m, { addonsOn: '["x"]' }, ["addonsOn"]);
  check("restoreDropped: put back just above the removal", m.addonsOn, { at: 8, v: '["x"]' });
  const e: Entries = { addonsOn: { at: 7, v: null } };
  restoreDropped(e, { addonsOn: "[]" }, ["addonsOn"]);
  check("restoreDropped: an empty record is not put back", e.addonsOn.v, null);
  check("an unsent empty record is not sent", withoutUnsentEmpty({ addonsOn: "[]", a: "1" }, {}, ["addonsOn"]), { a: "1" });
  check("a synced record cleared on purpose is sent", withoutUnsentEmpty({ addonsOn: "[]" }, { addonsOn: { at: 1, v: '["x"]' } }, ["addonsOn"]), { addonsOn: "[]" });
}

/* (Dec 22) letter and word spacing (settings, text-spacing.ts): cleaned when read, never sent while off, and put back
   after an older client that doesn't know them marks them removed. Same steps sync.ts mergeArea takes. */
{
  check("spacing: a step is kept", [cleanLetterSpacing(0.08), cleanWordSpacing(0.16)], [0.08, 0.16]);
  check("spacing: anything else is off", [cleanLetterSpacing(0.5), cleanLetterSpacing("0.08"), cleanWordSpacing(null), cleanWordSpacing(-1)], [0, 0, 0, 0]);
  check("spacing: the steps start at off", [LETTER_SPACINGS[0], WORD_SPACINGS[0]], [0, 0]);
  check("spacing: up to WCAG 1.4.12's values", [Math.max(...LETTER_SPACINGS) >= 0.12, Math.max(...WORD_SPACINGS) >= 0.16], [true, true]);
  type Dev = { s: Record<string, unknown>; known: Entries; keys: string[]; isNew: boolean; changedAt: number };
  const NEW_KEYS = ["letterSpacing", "wordSpacing", "fontSize"], OLD_KEYS = ["fontSize"];
  let server: Entries | null = null;
  const sync = (d: Dev) => {
    let now: Record<string, string> = {};
    for (const k of d.keys) now[k] = JSON.stringify(d.s[k]);
    if (d.isNew) now = withoutUnsentEmpty(now, d.known, SPACING_KEYS, SPACING_OFF_JSON);
    const joining = server !== null && !Object.keys(d.known).length;
    const merged = mergeEntries(now, server, d.known, { stamp: joining ? 0 : d.changedAt });
    if (d.isNew) restoreDropped(merged, now, SPACING_KEYS, SPACING_OFF_JSON);
    for (const k of d.keys) if (merged[k]?.v != null && merged[k].v !== now[k]) d.s[k] = k === "letterSpacing" ? cleanLetterSpacing(JSON.parse(merged[k].v!)) : k === "wordSpacing" ? cleanWordSpacing(JSON.parse(merged[k].v!)) : JSON.parse(merged[k].v!);
    server = merged; d.known = merged;
  };
  const A: Dev = { s: { letterSpacing: 0, wordSpacing: 0, fontSize: 1 }, known: {}, keys: NEW_KEYS, isNew: true, changedAt: 1 };
  const B: Dev = { s: { fontSize: 1 }, known: {}, keys: OLD_KEYS, isNew: false, changedAt: 1 };
  const C: Dev = { s: { letterSpacing: 0, wordSpacing: 0, fontSize: 1 }, known: {}, keys: NEW_KEYS, isNew: true, changedAt: 1 };
  sync(A);
  check("spacing: left off, it isn't sent", ["letterSpacing" in server!, "wordSpacing" in server!], [false, false]);
  A.s.letterSpacing = 0.08; A.s.wordSpacing = 0.16; A.changedAt = 10; sync(A);
  sync(B); B.s.fontSize = 2; B.changedAt = 20; sync(B);
  check("spacing: the older client marks it removed", server!.letterSpacing.v, null);
  sync(A); sync(A);
  check("spacing: the server holds it again", [JSON.parse(server!.letterSpacing.v!), JSON.parse(server!.wordSpacing.v!)], [0.08, 0.16]);
  sync(C);
  check("spacing: a joining device takes it", [C.s.letterSpacing, C.s.wordSpacing], [0.08, 0.16]);
  check("spacing: B's own change still arrives", C.s.fontSize, 2);
  // turned off on purpose later: that reaches C, and nothing puts it back
  A.s.letterSpacing = 0; A.changedAt = 40; sync(A); sync(B); sync(A); sync(C);
  check("spacing: turning it off reaches C", C.s.letterSpacing, 0);
  check("spacing: word spacing is untouched", C.s.wordSpacing, 0.16);
}

/* depth for experience (Dec 23, depth.ts): add-only lists, joined across devices, never lowered, an older client between */
{
  const L = (v: string[]) => JSON.stringify(v);
  let server: Entries | null = null;
  type Dev = { lists: Record<string, string[]>; known: Entries; stamp: number };
  const sync = (d: Dev) => {
    const now: Record<string, string> = {};
    for (const [k, v] of Object.entries(d.lists)) if (v.length) now[k] = L([...v].sort());
    const merged = mergeEntries(now, server, d.known, { stamp: d.stamp, keepsAll: true });
    unionEntries(merged, now, server);
    // the device takes the joined lists (setDepthFromSync joins again, so its own keys stay)
    for (const [k, e] of Object.entries(merged)) if (e.v) d.lists[k] = [...new Set([...(d.lists[k] ?? []), ...(JSON.parse(e.v) as string[])])];
    server = merged;
    d.known = merged;
  };
  const size = (d: Dev, k: string) => (d.lists[k] ?? []).length;
  const P: Dev = { lists: { path: ["p:0-0", "p:0-1"], returned: ["bible/jhn/1"] }, known: {}, stamp: 10 };
  const Q: Dev = { lists: { path: ["q:0-0"], memorize: ["c1@2026-12-01"] }, known: {}, stamp: 20 };
  sync(P);
  sync(Q);
  check("depth: the second device gets both devices' lessons", [...Q.lists.path].sort(), ["p:0-0", "p:0-1", "q:0-0"]);
  sync(P);
  check("depth: the first device too", [size(P, "path"), size(P, "memorize"), size(P, "returned")], [3, 1, 1]);
  // Q clears its record (a new phone, a cleared deck) and syncs with a newer stamp: nothing is lowered anywhere
  Q.lists = {};
  Q.stamp = 999;
  sync(Q);
  check("depth: a device that lost its record gets it all back", [size(Q, "path"), size(Q, "memorize"), size(Q, "returned")], [3, 1, 1]);
  sync(P);
  check("depth: and the other device keeps everything", [size(P, "path"), size(P, "memorize")], [3, 1]);
  // an older client without the area syncs in between: it carries the area through as it came
  const olderUpload = withUnknownAreas({ goals: {} } as Record<string, Entries>, { depth: server!, goals: {} });
  check("depth: an older client carries the area untouched", olderUpload.depth, server);
  // a removal marker from anywhere takes nothing
  server = { ...server!, path: { at: 5000, v: null } };
  sync(P);
  check("depth: a removal marker takes nothing", size(P, "path"), 3);
  check("depth: the server holds the list again", (JSON.parse(server!.path.v!) as string[]).length, 3);
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
