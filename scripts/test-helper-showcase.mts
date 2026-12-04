/**
 * Checks for showing readers what the helper can do (Dec 3): the pure logic in src/lib/helper-showcase.ts.
 * Run: npx tsx scripts/test-helper-showcase.mts
 *
 *  - the empty helper's chips: 4 to 6, by Simple / Advanced, site, and a chapter open; nothing about columns in Simple;
 *    no scripture chips on Library Across
 *  - the bubble by Ask: storage blocked, closed, Ask used, 3 visits, once a visit, another note, the helper open or off,
 *    Home only, after 6 s (after the tour and the backup nudge), never mid-reading
 *  - a saved bubble record, cleaned
 *  - the nudges' questions, and ?ask= there and back
 */
import {
  askFromSearch,
  askHintDue,
  askHref,
  cleanHintStore,
  findPrompt,
  helperChips,
  HINT_HOME_MS,
  HINT_MAX_VISITS,
  isHomePath,
  notFoundPrompt,
  type HintState,
} from "../src/lib/helper-showcase";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
}

/* ---------- chips ---------- */
for (const simple of [true, false])
  for (const library of [true, false])
    for (const inChapter of [true, false]) {
      const c = helperChips({ simple, library, inChapter });
      const tag = `${simple ? "simple" : "advanced"}/${library ? "library" : "va"}/${inChapter ? "chapter" : "page"}`;
      check(`${tag}: 4 to 6 chips`, c.length >= 4 && c.length <= 6, true);
      check(`${tag}: no repeats`, new Set(c).size, c.length);
      check(`${tag}: one "take me there"`, c.some((x) => x.startsWith("Take me to")), true);
      check(`${tag}: one "where is a setting"`, c.some((x) => x.startsWith("Where do I")), true);
      if (simple) check(`${tag}: nothing side by side in Simple`, c.some((x) => /beside|differ/i.test(x)), false);
      if (library) check(`${tag}: no scriptures on Library Across`, c.some((x) => /Psalm|Quran|Bible|John 3/i.test(x)), false);
      check(`${tag}: a chapter question only with a chapter`, c.some((x) => /this chapter|differ here/.test(x)), inChapter);
    }
check("VA Advanced shows the Quran beside the Bible", helperChips({ simple: false, library: false, inChapter: false }).includes("Show me the Quran beside the Bible"), true);
check("VA Simple: Spanish John 3:16", helperChips({ simple: true, library: false, inChapter: false }).includes("What does John 3:16 say in Spanish?"), true);

/* ---------- the bubble ---------- */
const base: HintState = {
  store: { shown: 0, closed: false },
  askUsed: false,
  shownThisVisit: false,
  helperReady: true,
  helperOpen: false,
  otherNote: false,
  onHome: true,
  msOnPage: HINT_HOME_MS,
};
const due = (p: Partial<HintState>) => askHintDue({ ...base, ...p });
check("Home, after a moment", due({}), true);
check("Home, at once: not yet", due({ msOnPage: HINT_HOME_MS - 1 }), false);
check("a chapter at first paint: no", due({ onHome: false, msOnPage: 0 }), false);
check("6 s: after the tour and the backup nudge (4 s)", HINT_HOME_MS > 4000, true);
check("a chapter after a long while: still no (never mid-reading)", due({ onHome: false, msOnPage: 600_000 }), false);
check("a page that isn't Home: no", due({ onHome: false }), false);
check("storage blocked: never", due({ store: null }), false);
check("closed: never again", due({ store: { shown: 1, closed: true } }), false);
check("Ask used: never", due({ askUsed: true }), false);
check(`shown on ${HINT_MAX_VISITS - 1} visits: once more`, due({ store: { shown: HINT_MAX_VISITS - 1, closed: false } }), true);
check(`shown on ${HINT_MAX_VISITS} visits: done`, due({ store: { shown: HINT_MAX_VISITS, closed: false } }), false);
check("once a visit", due({ shownThisVisit: true }), false);
check("another note up: no stacking", due({ otherNote: true }), false);
check("helper open: no", due({ helperOpen: true }), false);
check("helper off (Private mode, no service): no", due({ helperReady: false }), false);

check("Home paths", ["/", "/read", "/read/", "/read/bible/jhn/3", "/about"].map(isHomePath), [true, true, true, false, false]);

/* ---------- the saved record ---------- */
check("clean: nothing", cleanHintStore(null), { shown: 0, closed: false });
check("clean: junk", cleanHintStore("x"), { shown: 0, closed: false });
check("clean: good", cleanHintStore({ shown: 2, closed: true }), { shown: 2, closed: true });
check("clean: odd numbers", cleanHintStore({ shown: -3.5, closed: "yes" }), { shown: 0, closed: false });
check("clean: fractions down", cleanHintStore({ shown: 2.9 }), { shown: 2, closed: false });
check("clean: not finite", cleanHintStore({ shown: Infinity }), { shown: 0, closed: false });

/* ---------- nudges ---------- */
check("find: their words", findPrompt("  psalm  of the shepherd "), 'Help me find "psalm of the shepherd"');
check("find: empty", findPrompt("   "), "");
check("find: long cut", findPrompt("a".repeat(500)).length <= 220, true);
check("not found: the address", notFoundPrompt("/read/bible/jhn/99"), "I tried to open /read/bible/jhn/99 and it isn't here. Can you help me find what I was looking for?");
check("not found: no address", notFoundPrompt("/"), "Can you help me find what I was looking for?");
const q = notFoundPrompt("/read/bible/jhn/99?x=1&y=2");
check("?ask= there and back", askFromSearch(new URL(askHref(q), "https://versesacross.com").search), q);
check("?ask= missing", askFromSearch("?v=kjv"), "");
check("?ask= capped", askFromSearch("?ask=" + "b".repeat(1000)).length, 400);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
