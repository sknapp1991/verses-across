/**
 * Checks for Simple mode refinement, phase 1 (Skylar, Dec 1): the pure logic in src/lib/simple-home.ts.
 * Run: npx tsx scripts/test-simple-mode.mts
 *
 *  - the device rule (a first visit: Simple on a phone, Advanced on a computer or tablet) and that a saved mode wins
 *  - the pre-paint script's copy of the rule gives the same answers
 *  - "Open on" and what "/" does (Home, the last chapter, #sync= / #group= links)
 *  - this week's dots (Sunday to Saturday, the app's one week rule: weekStart), their kind line and what screen
 *    readers hear
 *  - the pre-paint scripts' copies of startMode and rootChoice (startModeJs, resumeRuleJs) agree with them
 *  - the verse of the day's date label
 *  - the side panels Simple mode hides, and Study groups for a reader in a group
 *  - the first chapter for a brand-new reader
 */
import {
  dateLabel,
  deviceMode,
  effectiveOpenOn,
  firstPick,
  isInviteHash,
  isPhone,
  isReadingDay,
  localDay,
  PHONE_RULE_JS,
  rootChoice,
  simpleHides,
  startMode,
  weekDots,
  weekLine,
  weekStart,
  dotSpoken,
  startModeJs,
  resumeRuleJs,
} from "../src/lib/simple-home";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

/* ---- the device rule ---- */
const DEVICES: [string, boolean, number, number, "simple" | "advanced"][] = [
  ["iPhone SE", true, 375, 667, "simple"],
  ["iPhone 15", true, 393, 852, "simple"],
  ["iPhone Pro Max", true, 440, 956, "simple"],
  ["Android phone", true, 412, 915, "simple"],
  ["phone held sideways (screen reports the long side first)", true, 915, 412, "simple"],
  ["iPad mini", true, 744, 1133, "advanced"],
  ["iPad Air", true, 820, 1180, "advanced"],
  ["Android 7-inch tablet (600 dp)", true, 600, 960, "advanced"],
  ["Galaxy Fold unfolded", true, 673, 841, "advanced"],
  ["laptop", false, 1440, 900, "advanced"],
  ["touch laptop (main pointer a trackpad)", false, 1280, 800, "advanced"],
  ["small desktop window on a big screen (the screen counts, not the window)", false, 1920, 1080, "advanced"],
  ["a phone-sized screen with a mouse", false, 400, 800, "advanced"],
  ["no screen size reported", true, 0, 0, "advanced"],
];
for (const [name, coarse, w, h, want] of DEVICES) check(`device: ${name}`, deviceMode(coarse, w, h), want);

// The pre-paint script's copy (theme-script.ts) with stand-ins for screen and matchMedia.
const prePaint = (coarse: boolean, w: number, h: number) =>
  new Function("screen", "matchMedia", `return ${PHONE_RULE_JS};`)({ width: w, height: h }, () => ({ matches: coarse })) as boolean;
for (const [name, coarse, w, h] of DEVICES) check(`pre-paint agrees: ${name}`, prePaint(coarse, w, h), isPhone(coarse, w, h));

// A saved mode always wins; saved settings from before Simple mode existed stay Advanced; a first visit follows the device.
check("first visit on a phone", startMode(null, "simple"), "simple");
check("first visit on a computer", startMode(null, "advanced"), "advanced");
check("saved Advanced on a phone stays Advanced", startMode({ uiMode: "advanced" }, "simple"), "advanced");
check("saved Simple on a computer stays Simple", startMode({ uiMode: "simple" }, "advanced"), "simple");
check("settings saved before Simple mode existed: Advanced", startMode({}, "simple"), "advanced");
check("an unknown saved value: Advanced", startMode({ uiMode: "weird" }, "simple"), "advanced");

/* ---- Open on and "/" ---- */
check("Open on unset, Simple: Home", effectiveOpenOn(null, "simple"), "home");
check("Open on unset, Advanced: where I left off", effectiveOpenOn(null, "advanced"), "resume");
check("Open on Home in Advanced", effectiveOpenOn("home", "advanced"), "home");
check("Open on where I left off in Simple", effectiveOpenOn("resume", "simple"), "resume");

check("/ Simple with a last chapter: Home", rootChoice({ invite: false, openOn: null, mode: "simple", hasLast: true }), "home");
check("/ Advanced with a last chapter: the reader", rootChoice({ invite: false, openOn: null, mode: "advanced", hasLast: true }), "reader");
check("/ Advanced, nothing read yet: Home", rootChoice({ invite: false, openOn: null, mode: "advanced", hasLast: false }), "home");
check("/ Advanced, Open on Home: Home", rootChoice({ invite: false, openOn: "home", mode: "advanced", hasLast: true }), "home");
check("/ Simple, Open on where I left off: the reader", rootChoice({ invite: false, openOn: "resume", mode: "simple", hasLast: true }), "reader");
check("/ an invite link in Simple: the reader", rootChoice({ invite: true, openOn: null, mode: "simple", hasLast: false }), "reader");
check("/ a sync link with Open on Home: the reader", rootChoice({ invite: true, openOn: "home", mode: "advanced", hasLast: true }), "reader");
check("#group= is an invite", isInviteHash("#group=ABCD-1234"), true);
check("#sync= is an invite", isInviteHash("#sync=xyz"), true);
check("#v16 is not", isInviteHash("#v16"), false);
check("no hash is not", isInviteHash(""), false);

/* ---- the week (Sunday to Saturday: the app's one week rule, activity.ts periodStart uses weekStart) ---- */
// Tuesday, Dec 1, 2026 (local time)
const tue = new Date(2026, 11, 1, 9, 30);
const keys = weekDots(new Set(), tue).map((d) => d.key);
check("week runs Sunday to Saturday", keys, ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
check("week labels", weekDots(new Set(), tue).map((d) => d.label), ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
check("weekStart is that Sunday", localDay(weekStart(tue)), "2026-11-29");
check("dots start at weekStart", keys[0], localDay(weekStart(tue)));
check("past, today, later", weekDots(new Set(), tue).map((d) => d.when), ["past", "past", "today", "later", "later", "later", "later"]);
// A Sunday starts its own week; a Saturday night ends it.
const sun = new Date(2026, 11, 6, 0, 5);
check("Sunday starts a new week", weekDots(new Set(), sun)[0].key, "2026-12-06");
check("Sunday is the first dot and today", weekDots(new Set(), sun)[0].when, "today");
const sat = new Date(2026, 11, 5, 23, 59);
check("Saturday's week started the Sunday before", localDay(weekStart(sat)), "2026-11-29");
check("Saturday is the last dot", weekDots(new Set(), sat)[6].when, "today");
// Across a month and a year
check("week across New Year", weekDots(new Set(), new Date(2027, 0, 1, 12)).map((d) => d.key)[0], "2026-12-27");
// Filled days; last week's reading doesn't count
const active = new Set(["2026-11-28", "2026-11-29", "2026-12-01"]);
const dots = weekDots(active, tue);
check("filled dots", dots.map((d) => d.filled), [true, false, true, false, false, false, false]);
check("line with 2 days", weekLine(dots), "Read 2 days this week");
check("line with 1 day", weekLine(weekDots(new Set(["2026-12-01"]), tue)), "Read 1 day this week");
check("line with none: no loss wording", weekLine(weekDots(new Set(), tue)), "Your reading this week");
for (const n of [0, 1, 3, 7]) {
  const set = new Set(keys.slice(0, n));
  const line = weekLine(weekDots(set, new Date(2026, 11, 5, 12)));
  check(`no loss wording (${n} days)`, /lost|miss|broke|streak|behind|fail/i.test(line), false);
}
// What a screen reader hears
check("spoken: a past day read", dotSpoken(dots[0]), "Sun: read");
check("spoken: a past day without reading", dotSpoken(dots[1]), "Mon: no reading");
check("spoken: today, read", dotSpoken(dots[2]), "Tue (today): read");
check("spoken: today, not yet", dotSpoken(weekDots(new Set(), tue)[2]), "Tue (today): not yet");
check("spoken: later this week", dotSpoken(dots[3]), "Wed: still to come");
for (const d of weekDots(new Set(), tue)) check(`spoken, no loss wording (${d.label})`, /lost|miss|broke|fail/i.test(dotSpoken(d)), false);
check("local day key", localDay(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
check("a minute of reading counts", isReadingDay({ r: 60, l: 0, ch: [] }), true);
check("listening counts", isReadingDay({ r: 0, l: 45 }), true);
check("a chapter read counts", isReadingDay({ r: 10, l: 0, ch: ["bible/jhn/3"] }), true);
check("a chapter heard counts", isReadingDay({ r: 0, l: 0, hc: ["bible/jhn/3"] }), true);
check("a few seconds don't", isReadingDay({ r: 10, l: 5, ch: [] }), false);

/* ---- the date label ---- */
check("date label", dateLabel(tue), "Tue, Dec 1");
check("date label, Sunday", dateLabel(sun), "Sun, Dec 6");
check("date label, New Year's Day", dateLabel(new Date(2027, 0, 1)), "Fri, Jan 1");
check("date label, leap day", dateLabel(new Date(2028, 1, 29)), "Tue, Feb 29");

/* ---- hidden panels ---- */
check("Simple hides Progress", simpleHides("progress", true), true);
check("Simple hides Interlinear", simpleHides("interlinear", false), true);
check("Simple hides Study groups for a reader in no group", simpleHides("groups", false), true);
check("Simple shows Study groups for a reader in a group", simpleHides("groups", true), false);
check("Simple shows Plans", simpleHides("plans", false), false);
check("Simple shows Search", simpleHides("search", false), false);

/* ---- a first chapter ---- */
check("first pick: no answers, English", firstPick(undefined, "en-US").book, "jhn");
check("first pick: Surprise me", firstPick("any", "en-US").book, "jhn");
check("first pick: Christian and Jewish", firstPick("abr", "ar").book, "jhn");
check("first pick: Islam", firstPick("islam", "en").work, "quran");
check("first pick: Eastern", firstPick("east", "en").work, "gita");
check("first pick: Arabic browser", firstPick(undefined, "ar-EG").work, "quran");
check("first pick: Hindi browser", firstPick(undefined, "hi-IN").work, "gita");
check("first pick: Thai browser", firstPick(undefined, "th").work, "dhammapada");
check("first pick: Hebrew browser", firstPick(undefined, "he-IL").work, "tanakh");
check("first pick: no language (the server)", firstPick(undefined, "").book, "jhn");
// The button says what it opens ("Start reading · Al-Fatiha"): every pick has a short label
check("first pick labels", [firstPick(undefined, "en").label, firstPick("islam", "en").label, firstPick("east", "en").label, firstPick(undefined, "th").label, firstPick(undefined, "he").label], [
  "John 1",
  "Al-Fatiha",
  "Bhagavad Gita 2",
  "Dhammapada 1",
  "Genesis 1",
]);
for (const lang of ["en", "ar", "hi", "th", "he", "fr", "zh", ""]) check(`first pick label is short (${lang || "none"})`, firstPick(undefined, lang).label.length <= 16, true);
check("a chosen tradition wins over the language", firstPick("abr", "ar-SA").label, "John 1");

/* ---- the pre-paint scripts' copies of startMode and rootChoice ---- */
const prePaintSimple = (raw: string | null, coarse: boolean, w: number, h: number) =>
  new Function("r", "s", "screen", "matchMedia", `return ${startModeJs("r", "s")};`)(raw, JSON.parse(raw || "{}"), { width: w, height: h }, () => ({ matches: coarse })) as boolean;
const SAVED: (string | null)[] = [null, "{}", '{"uiMode":"simple"}', '{"uiMode":"advanced"}', '{"uiMode":"x","tabs":[]}'];
for (const raw of SAVED)
  for (const [name, coarse, w, h] of DEVICES) {
    const want = startMode(raw === null ? null : JSON.parse(raw), deviceMode(coarse, w, h)) === "simple";
    check(`pre-paint startMode agrees: ${raw ?? "nothing saved"} on ${name}`, prePaintSimple(raw, coarse, w, h), want);
  }
const prePaintResume = (hash: string, s: object, n: number, simple: boolean) =>
  new Function("location", "s", "n", "simple", `return ${resumeRuleJs("s", "n", "simple")};`)({ hash }, s, n, simple) as boolean;
for (const hash of ["", "#group=AB12", "#sync=x", "#v3"])
  for (const openOn of [undefined, "home", "resume"] as const)
    for (const simple of [true, false])
      for (const n of [0, 1, 3]) {
        const want = rootChoice({ invite: isInviteHash(hash), openOn, mode: simple ? "simple" : "advanced", hasLast: n > 0 }) === "reader";
        check(`pre-paint resume agrees: ${hash || "no hash"}, ${openOn ?? "unset"}, ${simple ? "Simple" : "Advanced"}, ${n} open`, prePaintResume(hash, { openOn }, n, simple), want);
      }

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
