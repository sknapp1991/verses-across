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
 *
 * Phase 2 (src/lib/my-scriptures.ts):
 *  - My scriptures: cleaning a saved choice, the chips, the menu's filtered list (and the tradition being read),
 *    "Show all", chosen-first ordering (themes, search), the verse of the day's pool, Home's Explore row, the label
 *  - the one-time "Which scriptures do you read?" card: who it's for, and one Home note at a time
 *  - the accordion library
 *  - the menu rows, the Settings sections by mode and site, and the once-a-day buzz when today's dot fills
 */
import {
  dailyStart,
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
  moreTiles,
  startMode,
  weekDots,
  weekLine,
  weekStart,
  dotSpoken,
  startModeJs,
  resumeRuleJs,
} from "../src/lib/simple-home";
import {
  ADDONS,
  LATE_ADDONS,
  migrateOff,
  scopeOn,
  LDS_SHELVES,
  NEWER_SHELVES,
  PRESETS,
  accordionNext,
  chosenFirst,
  cleanOff,
  effectiveCanon,
  effectiveOff,
  hiddenShelves,
  narrowed,
  presetOf,
  toggleAddon,
  visibleShelves,
  cleanChoice,
  dailyFrom,
  effectiveChoice,
  exploreList,
  hiddenCount,
  homeNote,
  menuRows,
  scripturesCardDue,
  settingsSections,
  shouldBuzz,
  showingLabel,
  toggleChoice,
  visibleTraditions,
  workAllowed,
  BASES,
  BEYOND_FAITH,
  FAITH_ORDER,
  addonsFor,
  applyOption,
  hasStep,
  optionOf,
  pickerRows,
  scopeName,
  showingFull,
  tapAddon,
} from "../src/lib/my-scriptures";
import { DAILY_LIST, DAILY_LIST_V1, LIST_V2_START, dailyOnDay, dailyVerse } from "../src/lib/daily";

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

/* ---- the verse of the day: how it starts (Dec 2) ---- */
const vod = (o: Partial<Parameters<typeof dailyStart>[0]>) => dailyStart({ hiddenToday: false, saved: null, bare: false, phone: false, simple: false, ...o });
check("verse of the day: phone menu starts as the strip", vod({ phone: true, simple: true }), "min");
check("verse of the day: phone in Advanced, the strip too", vod({ phone: true }), "min");
check("verse of the day: Simple on a computer, the strip", vod({ simple: true }), "min");
check("verse of the day: computer in Advanced, open (as before)", vod({}), "open");
check("verse of the day: opened by the reader stays open (phone)", vod({ phone: true, simple: true, saved: "open" }), "open");
check("verse of the day: minimized by the reader stays small (computer)", vod({ saved: "min" }), "min");
check("verse of the day: hidden today wins", vod({ phone: true, saved: "open", hiddenToday: true }), "hidden");
check("verse of the day: Home's Today card opens on a phone (unchanged)", vod({ bare: true, phone: true, simple: true }), "open");
check("verse of the day: Home's Today card keeps a saved strip (unchanged)", vod({ bare: true, saved: "min" }), "min");

/* ---- hidden panels ---- */
check("Simple hides Progress", simpleHides("progress", true), true);
check("Simple hides Interlinear", simpleHides("interlinear", false), true);
check("Simple hides Study groups for a reader in no group", simpleHides("groups", false), true);
check("Simple shows Study groups for a reader in a group", simpleHides("groups", true), false);
check("Simple shows Plans", simpleHides("plans", false), false);
check("Simple shows Search", simpleHides("search", false), false);

/* ---- the phone's More sheet tiles (Dec 23: the Study lab in Simple too, docs/recs-study-lab-dec23.md #1) ---- */
const tiles = (simple: boolean, inGroup = false, ai = true, scriptures = true) => moreTiles({ simple, inGroup, ai, scriptures });
check("More sheet, Simple: Study lab shows (a deliberate change: it was Advanced-only until Dec 23)", tiles(true), ["plans", "share", "themes", "articles", "lab"]);
check("More sheet, Simple in a group: My group too", tiles(true, true), ["plans", "groups", "share", "themes", "articles", "lab"]);
check("More sheet, Simple: never more than two rows of three", Math.max(...[true, false].flatMap((g) => [true, false].map((a) => tiles(true, g, a).length))) <= 6, true);
check("More sheet, Simple: still no Progress or Ask tile", tiles(true, true, true).filter((t) => t === "progress" || t === "ask"), []);
check("More sheet, Advanced: everything", tiles(false), ["progress", "plans", "groups", "ask", "share", "themes", "articles", "lab"]);
check("More sheet, Advanced, no helper (private mode or not ready): no Ask tile", tiles(false, false, false).includes("ask"), false);
check("More sheet, Library Across: no Articles or Study lab", [tiles(true, false, true, false).includes("lab"), tiles(false, false, true, false).includes("articles")], [false, false]);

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


/* ================= phase 2 ================= */

/* ---- My scriptures: the saved choice ---- */
check("clean: not a list is everything", cleanChoice(undefined), []);
check("clean: a string is everything", cleanChoice("christianity"), []);
check("clean: keeps ids, drops junk and repeats", cleanChoice(["christianity", 3, "judaism", "christianity", "Bad Id", "", null]), ["christianity", "judaism"]);
check("clean: at most 40", cleanChoice(Array.from({ length: 50 }, (_, i) => `t${i}`)).length, 40);
check("chip on", toggleChoice([], "islam"), ["islam"]);
check("chip off", toggleChoice(["islam", "judaism"], "islam"), ["judaism"]);
check("chips keep their order", toggleChoice(["judaism"], "christianity"), ["judaism", "christianity"]);

const ALLT = ["christianity", "judaism", "islam", "hinduism", "buddhism", "sikhism"];
check("an unknown id counts as nothing", effectiveChoice(["fiction", "christianity"], ALLT), ["christianity"]);

/* ---- the menu's list ---- */
check("no choice: every tradition", visibleTraditions(ALLT, []), ALLT);
check("a choice: just those, in the menu's order", visibleTraditions(ALLT, ["islam", "christianity"]), ["christianity", "islam"]);
check("the tradition being read always shows", visibleTraditions(ALLT, ["christianity"], "buddhism"), ["christianity", "buddhism"]);
check("reading a chosen one adds nothing", visibleTraditions(ALLT, ["christianity"], "christianity"), ["christianity"]);
check("Show all shows everything", visibleTraditions(ALLT, ["christianity"], null, true), ALLT);
check("a choice of only unknown ids: everything", visibleTraditions(ALLT, ["fiction"]), ALLT);
check("hidden count", hiddenCount(ALLT, ["christianity"]), 5);
check("hidden count while reading another", hiddenCount(ALLT, ["christianity"], "islam"), 4);
check("hidden count with no choice", hiddenCount(ALLT, []), 0);
// never a dead end: the list is never empty
for (const c of [[], ["christianity"], ["nope"], ALLT]) check(`never an empty list (${c.join(",") || "none"})`, visibleTraditions(ALLT, c).length > 0, true);

/* ---- chosen first (themes, search) ---- */
const THEME = [{ id: "secular" }, { id: "buddhism" }, { id: "islam" }, { id: "christianity" }, { id: "judaism" }];
check("themes: no choice keeps the order", chosenFirst(THEME, [], (t) => t.id).map((t) => t.id), ["secular", "buddhism", "islam", "christianity", "judaism"]);
check("themes: chosen first, the rest in order", chosenFirst(THEME, ["judaism", "christianity"], (t) => t.id).map((t) => t.id), ["christianity", "judaism", "secular", "buddhism", "islam"]);
check("themes: nothing lost", chosenFirst(THEME, ["islam"], (t) => t.id).length, THEME.length);
const BOOKS = [{ n: "Enoch", r: ["judaism", "christianity"] }, { n: "Gita", r: ["hinduism"] }, { n: "Quran", r: ["islam"] }];
check("search: a book on several shelves counts when any is chosen", chosenFirst(BOOKS, ["christianity"], (b) => b.r).map((b) => b.n), ["Enoch", "Gita", "Quran"]);
check("search: chosen first", chosenFirst(BOOKS, ["islam"], (b) => b.r).map((b) => b.n), ["Quran", "Enoch", "Gita"]);

/* ---- the verse of the day ---- */
const REL: Record<string, string[]> = {
  bible: ["christianity"],
  tanakh: ["judaism"],
  mishnah: ["judaism"],
  enoch: ["christianity", "judaism"],
  thomas: ["christianity"],
  quran: ["islam"],
  gita: ["hinduism"],
  upanishads: ["hinduism"],
  vedas: ["hinduism"],
  "yoga-sutras": ["yoga"],
  dhammapada: ["buddhism"],
  "tao-te-ching": ["taoism"],
  analects: ["confucianism"],
  ggs: ["sikhism"],
  "hidden-words": ["bahai"],
  meditations: ["secular"],
};
const relOf = (w: string) => REL[w] ?? [];
check("every verse-of-the-day work is mapped in this test", DAILY_LIST.every((d) => relOf(d.work).length > 0), true);
check("work allowed: no choice", workAllowed("quran", [], relOf), true);
check("work allowed: chosen", workAllowed("bible", ["christianity"], relOf), true);
check("work not allowed", workAllowed("quran", ["christianity"], relOf), false);
check("work on two shelves", workAllowed("enoch", ["judaism"], relOf), true);
check("a Library book never is, with a choice", workAllowed("lit-frankenstein", ["christianity"], relOf), false);
for (let day = 20000; day < 20000 + 60; day++) {
  const v = dailyFrom(DAILY_LIST, day, ["christianity"], relOf);
  if (!relOf(v.work).includes("christianity")) check(`day ${day}: a Christian verse`, v.work, "a christianity work");
}
check("Christian days: every day a Christian work", Array.from({ length: 60 }, (_, i) => dailyFrom(DAILY_LIST, 20000 + i, ["christianity"], relOf)).every((v) => relOf(v.work).includes("christianity")), true);
check("Islam and Buddhism days", Array.from({ length: 30 }, (_, i) => dailyFrom(DAILY_LIST, 20000 + i, ["islam", "buddhism"], relOf).work).every((w) => w === "quran" || w === "dhammapada"), true);
check("a choice with nothing in the list: the whole list", dailyFrom(DAILY_LIST, 20005, ["zoroastrianism"], relOf), dailyFrom(DAILY_LIST, 20005, [], relOf));
check("no choice: the same as before", dailyVerse(tue), DAILY_LIST_V1[Math.floor(Date.UTC(2026, 11, 1) / 86_400_000) % DAILY_LIST_V1.length]);
/* the v2 list starts Mon 21 Dec 2026; every date before it shows what the original list always did */
check("v2 starts on Mon 21 Dec 2026", LIST_V2_START, Math.floor(Date.UTC(2026, 11, 21) / 86_400_000));
check("Sun 20 Dec 2026: the v1 formula", dailyVerse(new Date(2026, 11, 20, 12)), DAILY_LIST_V1[Math.floor(Date.UTC(2026, 11, 20) / 86_400_000) % DAILY_LIST_V1.length]);
check("Mon 21 Dec 2026: the first of v2", dailyVerse(new Date(2026, 11, 21, 0, 5)), DAILY_LIST[0]);
check("Tue 22 Dec 2026: the second of v2", dailyVerse(new Date(2026, 11, 22, 23, 50)), DAILY_LIST[1]);
check("v2 wraps after its last day", dailyOnDay(LIST_V2_START + DAILY_LIST.length), DAILY_LIST[0]);
check("every day before the start is the v1 formula", Array.from({ length: 400 }, (_, i) => LIST_V2_START - 1 - i).every((d) => dailyOnDay(d) === DAILY_LIST_V1[((d % DAILY_LIST_V1.length) + DAILY_LIST_V1.length) % DAILY_LIST_V1.length]), true);
const refKey = (d: { work: string; book: string; chapter: number; verse: string }) => `${d.work}/${d.book}/${d.chapter}:${d.verse}`;
check("v2 has no duplicate references", new Set(DAILY_LIST.map(refKey)).size, DAILY_LIST.length);
check("v1 has no duplicate references", new Set(DAILY_LIST_V1.map(refKey)).size, DAILY_LIST_V1.length);
check("v2 keeps every v1 passage", DAILY_LIST_V1.every((d) => DAILY_LIST.some((e) => refKey(e) === refKey(d))), true);
check("v2 is a bigger list", DAILY_LIST.length >= 100, true);
check("v2: never the same work two days running", DAILY_LIST.every((d, i) => d.work !== DAILY_LIST[(i + 1) % DAILY_LIST.length].work), true);
check("a choice works on a v2 day too", relOf(dailyVerse(new Date(2026, 11, 28), ["islam"], relOf).work), ["islam"]);
check("the same day, the same verse", dailyVerse(tue, ["judaism"], relOf), dailyVerse(new Date(2026, 11, 1, 22), ["judaism"], relOf));
check("a choice changes over the days", new Set(Array.from({ length: 10 }, (_, i) => JSON.stringify(dailyFrom(DAILY_LIST, 20000 + i, ["christianity"], relOf)))).size > 1, true);
check("negative day numbers still pick", !!dailyFrom(DAILY_LIST, -3, ["christianity"], relOf), true);

/* ---- Home's Explore row ---- */
type Tile = { trad: string; sub: string };
const CURATED: Tile[] = [
  { trad: "christianity", sub: "Bible" },
  { trad: "judaism", sub: "Torah" },
  { trad: "islam", sub: "Qur'an" },
  { trad: "buddhism", sub: "Dhammapada" },
];
const fb = (t: string): Tile | null => (t === "sikhism" ? { trad: t, sub: "Guru Granth Sahib" } : t === "hinduism" ? { trad: t, sub: "Gita" } : null);
check("Explore: no choice, the curated four", exploreList([], CURATED, ALLT, fb).map((t) => t.trad), ["christianity", "judaism", "islam", "buddhism"]);
check("Explore: Christianity only", exploreList(["christianity"], CURATED, ALLT, fb).map((t) => t.sub), ["Bible"]);
check("Explore: a tradition without a curated tile", exploreList(["sikhism", "christianity"], CURATED, ALLT, fb).map((t) => t.sub), ["Bible", "Guru Granth Sahib"]);
check("Explore: at most four", exploreList(ALLT, CURATED, ALLT, fb).length, 4);
check("Explore: nothing to show falls back to the curated four", exploreList(["nope"], CURATED, ALLT, fb).length, 4);

/* ---- the label ---- */
const NAME: Record<string, string> = { christianity: "Christianity", judaism: "Judaism", islam: "Islam" };
check("label: everything", showingLabel([], (id) => NAME[id]), "All scriptures");
check("label: one", showingLabel(["christianity"], (id) => NAME[id]), "Christianity");
check("label: two", showingLabel(["christianity", "judaism"], (id) => NAME[id]), "Christianity and Judaism");
check("label: three", showingLabel(["christianity", "judaism", "islam"], (id) => NAME[id]), "Christianity +2");
check("label: unknown ids are skipped", showingLabel(["zzz"], (id) => NAME[id]), "All scriptures");

/* ---- the one-time card ---- */
check("card: a first visit is asked", scripturesCardDue(null), true);
check("card: saved before the card existed: not asked", scripturesCardDue({}), false);
check("card: saved as not yet asked", scripturesCardDue({ scripturesAsked: false }), true);
check("card: answered", scripturesCardDue({ scripturesAsked: true }), false);
const note = (o: Partial<Parameters<typeof homeNote>[0]>) =>
  homeNote({ simple: true, library: false, scripturesDue: true, headsUpDone: false, cardShownThisVisit: false, ...o });
check("Home note: the card comes first", note({}), "scriptures");
check("Home note: never in Advanced", note({ simple: false }), null);
check("Home note: never the heads-up in Advanced", note({ simple: false, scripturesDue: false }), null);
check("Home note: Library Across has no card, the heads-up instead", note({ library: true }), "headsup");
check("Home note: answered this visit, no second note", note({ scripturesDue: false, cardShownThisVisit: true }), null);
check("Home note: the next visit, the heads-up", note({ scripturesDue: false }), "headsup");
check("Home note: both done", note({ scripturesDue: false, headsUpDone: true }), null);
// at most one note at a time, whatever the state
for (const simple of [true, false])
  for (const scripturesDue of [true, false])
    for (const headsUpDone of [true, false])
      for (const cardShownThisVisit of [true, false])
        for (const library of [true, false]) {
          const n = homeNote({ simple, library, scripturesDue, headsUpDone, cardShownThisVisit });
          check(`Home note is one of the allowed (${[simple, library, scripturesDue, headsUpDone, cardShownThisVisit].join(",")})`, [null, "scriptures", "headsup"].includes(n), true);
          if (library) check(`no scriptures card on Library Across (${[simple, scripturesDue].join(",")})`, n === "scriptures", false);
        }

/* ---- the accordion ---- */
const TOP = ["r:christianity", "r:judaism", "r:islam"];
const openOf = (t: Record<string, boolean>, defaults: string[] = []) => (id: string) => t[id] ?? defaults.includes(id);
{
  let t: Record<string, boolean> = {};
  t = accordionNext(t, "r:judaism", openOf(t), TOP, true);
  check("accordion: open one", TOP.filter(openOf(t)), ["r:judaism"]);
  t = accordionNext(t, "r:islam", openOf(t), TOP, true);
  check("accordion: opening another closes the first", TOP.filter(openOf(t)), ["r:islam"]);
  t = accordionNext(t, "c:islam/quran", openOf(t), TOP, true);
  check("accordion: a shelf inside leaves the tradition open", TOP.filter(openOf(t)), ["r:islam"]);
  check("accordion: the shelf opened", openOf(t)("c:islam/quran"), true);
  t = accordionNext(t, "r:islam", openOf(t), TOP, true);
  check("accordion: closing it leaves none open", TOP.filter(openOf(t)), []);
  check("accordion: its shelf keeps its state for next time", openOf(t)("c:islam/quran"), true);
}
{
  // the tradition being read is open by default: opening another closes it too
  const defaults = ["r:christianity"];
  const t = accordionNext({}, "r:islam", openOf({}, defaults), TOP, true);
  check("accordion: the current tradition closes too", TOP.filter(openOf(t, defaults)), ["r:islam"]);
}
{
  let t: Record<string, boolean> = {};
  t = accordionNext(t, "r:judaism", openOf(t), TOP, false);
  t = accordionNext(t, "r:islam", openOf(t), TOP, false);
  check("no accordion (Advanced): both stay open", TOP.filter(openOf(t)), ["r:judaism", "r:islam"]);
}
check("accordion: never more than one open", (() => {
  let t: Record<string, boolean> = {};
  for (const id of ["r:islam", "r:judaism", "r:christianity", "r:judaism", "r:islam"]) {
    t = accordionNext(t, id, openOf(t), TOP, true);
    if (TOP.filter(openOf(t)).length > 1) return false;
  }
  return true;
})(), true);

/* ---- the menu rows and the Settings sections ---- */
check("menu rows, no group", menuRows(false), ["home", "study", "plans", "settings", "more"]);
check("menu rows, in a group", menuRows(true), ["home", "study", "plans", "group", "settings", "more"]);
check("Settings in Simple", settingsSections(true, false), ["reading", "display", "mode", "scriptures", "notifications", "privacy", "about"]);
check("Settings in Advanced", settingsSections(false, false), ["reading", "display", "versions", "mode", "scriptures", "notifications", "privacy", "offline", "about"]);
check("Settings on Library Across: no My scriptures", settingsSections(true, true).includes("scriptures") || settingsSections(false, true).includes("scriptures"), false);
check("Simple's sections are all in Advanced", settingsSections(true, false).every((x) => settingsSections(false, false).includes(x)), true);

/* ---- the buzz when today's dot fills ---- */
check("buzz: today fills while watched", shouldBuzz(false, true, null, "2026-12-01"), true);
check("buzz: already filled on load: none", shouldBuzz(null, true, null, "2026-12-01"), false);
check("buzz: still empty: none", shouldBuzz(false, false, null, "2026-12-01"), false);
check("buzz: once a day", shouldBuzz(false, true, "2026-12-01", "2026-12-01"), false);
check("buzz: a new day may buzz again", shouldBuzz(false, true, "2026-11-30", "2026-12-01"), true);

/* ---- canon / scope picker: presets and add-ons (Dec 15) ---- */
import { readFileSync } from "node:fs";
// (CATALOG_JSON: check a proposed catalog instead, e.g. one with data/raw/nrm/catalog-proposal.json merged in)
const CAT = JSON.parse(readFileSync(process.env.CATALOG_JSON ?? new URL("../data/catalog.json", import.meta.url), "utf8")) as { religions: { id: string; collections: { id: string; items: { work?: string; id: string; status?: string }[] }[] }[] };
const shelfIds = (r: string) => CAT.religions.find((x) => x.id === r)!.collections.map((c) => c.id);
const books = (r: string, ids: string[]) => new Set(CAT.religions.find((x) => x.id === r)!.collections.filter((c) => ids.includes(c.id)).flatMap((c) => c.items.map((i) => `${i.work}/${i.id}`))).size;
const PROT = PRESETS.find((p) => p.id === "protestant")!.scope.off;
// (the Latter-day Saint and newer-movement shelves come with data/raw/nrm/catalog-proposal.json: checked once the
// catalog has them, listed as pending until then)
const PENDING = [...LDS_SHELVES, ...NEWER_SHELVES].filter((id) => !shelfIds("christianity").includes(id));
if (PENDING.length) console.log(`(pending: shelves not in the catalog yet: ${PENDING.join(", ")})`);
check("add-ons: every shelf id exists in the catalog", ADDONS.every((a) => (a.cols ?? a.except!).every((id) => shelfIds(a.trad).includes(id) || PENDING.includes(id))), true);
check("add-ons: the Latter-day Saint add-on holds just its three shelves", ADDONS.find((a) => a.id === "christianity:latter-day-saint")?.cols, ["lds-book-of-mormon", "lds-doctrine-and-covenants", "lds-pearl-of-great-price"]);
check("presets: the Bible presets set Latter-day Saint scripture aside; its own preset keeps it", PRESETS.filter((p) => p.scope.trads.includes("christianity")).map((p) => [p.id, p.scope.off.includes("christianity:latter-day-saint")]), [["protestant", true], ["catholic", true], ["orthodox", true], ["latter-day-saint", false]]);
check("presets: Latter-day Saint = Protestant with its add-on on", presetOf(["christianity"], toggleAddon(PRESETS.find((p) => p.id === "protestant")!.scope.off, "christianity:latter-day-saint"))?.id, "latter-day-saint");
check("hidden: Protestant sets aside the Latter-day Saint and newer-movement shelves", [...LDS_SHELVES, ...NEWER_SHELVES].every((id) => hiddenShelves("christianity", [...LDS_SHELVES, ...NEWER_SHELVES], PRESETS.find((p) => p.id === "protestant")!.scope.off).has(id)), true);
check("add-ons: the Protestant preset's label count is the real one (39 + 27)", books("christianity", ["ot", "nt"]), 66);
check("add-ons: old saved choices load with every add-on on", effectiveOff(["christianity"], cleanOff(undefined)), []);
check("add-ons: unknown ids are dropped", cleanOff(["christianity:ethiopian", "zzz", "christianity:ethiopian", 3]), ["christianity:ethiopian"]);
check("add-ons: toggle off and on", toggleAddon(toggleAddon([], "islam:later"), "islam:later"), []);
check("add-ons: with nothing chosen (everything) none are off", effectiveOff([], PROT), []);
check("Protestant hides apocrypha, Catholic, Ethiopian and writings shelves", [...hiddenShelves("christianity", shelfIds("christianity"), PROT)].sort(), ["apocrypha", "catholic-ot", "catholic-nt", "christian-classics", "catholic-theology", "christian-mystics", "protestant-confessions", "early-church", "ethiopian-ot", "ethiopian-nt", "ethiopian-tradition", ...[...LDS_SHELVES, ...NEWER_SHELVES].filter((id) => !PENDING.includes(id))].sort());
check("Protestant keeps the Testaments", visibleShelves("christianity", shelfIds("christianity").map((id) => ({ id })), PROT).map((c) => c.id), ["ot", "nt"]);
check("Orthodox/Ethiopian shows Enoch and Jubilees' shelf, not the Fathers", visibleShelves("christianity", shelfIds("christianity").map((id) => ({ id })), PRESETS.find((p) => p.id === "orthodox")!.scope.off).map((c) => c.id).includes("ethiopian-ot"), true);
check("the shelf with the book being read stays", visibleShelves("christianity", [{ id: "ot" }, { id: "apocrypha" }], PROT, (c) => c.id === "apocrypha").map((c) => c.id), ["ot", "apocrypha"]);
check("Show all keeps every shelf", visibleShelves("christianity", [{ id: "ot" }, { id: "apocrypha" }], PROT, () => false, true).length, 2);
check("Tanakh hides the Mishnah, Talmud and later writings", visibleShelves("judaism", shelfIds("judaism").map((id) => ({ id })), ["judaism:later"]).map((c) => c.id), ["torah", "neviim", "ketuvim"]);
check("Qur'an hides Hadith and the rest", visibleShelves("islam", shelfIds("islam").map((id) => ({ id })), ["islam:later"]).map((c) => c.id), ["quran"]);
check("an add-on only touches its own tradition", visibleShelves("islam", [{ id: "quran" }, { id: "hadith" }], PROT).length, 2);
check("presets: each is recognised exactly", PRESETS.map((p) => presetOf(p.scope.trads, p.scope.off)?.id), PRESETS.map((p) => p.id));
check("presets: Protestant + the Deuterocanon is the Catholic preset", presetOf(["christianity"], toggleAddon(PROT, "christianity:deuterocanon"))?.id, "catholic");
check("presets: Protestant + Other writings is no preset", presetOf(["christianity"], toggleAddon(PROT, "christianity:writings")), undefined);
check("presets: all of Christianity, nothing off, is no preset (it is not Everything)", presetOf(["christianity"], []), undefined);
check("narrowed: Protestant yes, Everything no", [narrowed(["christianity"], PROT), narrowed([], PROT), narrowed(["christianity"], [])], [true, false, false]);
check("narrowed: an add-on of an unchosen tradition doesn't count", narrowed(["islam"], PROT), false);
check("canon: Catholic with the Deuterocanon off reads as any", effectiveCanon("catholic", ["christianity"], PROT), "any");
check("canon: Catholic with it on stays", effectiveCanon("catholic", ["christianity"], PRESETS.find((p) => p.id === "catholic")!.scope.off), "catholic");
check("canon: Ethiopian with its add-on off reads as any", effectiveCanon("ethiopian", ["christianity"], ["christianity:ethiopian"]), "any");
check("canon: Protestant is never changed", effectiveCanon("protestant", ["christianity"], PROT), "protestant");
check("label: a preset names itself", showingLabel(["christianity"], (id) => NAME[id], "All", PROT), "Protestant Bible");
check("label: no preset keeps the tradition name", showingLabel(["christianity"], (id) => NAME[id], "All", []), "Christianity");

/* ---- late add-ons (Dec 23: Latter-day Saint scripture) for choices saved before them ---- */
{
  const LDSA = "christianity:latter-day-saint";
  const OLD = (id: string) => PRESETS.find((p) => p.id === id)!.scope.off.filter((x) => x !== LDSA); // as saved before Dec 23
  const ldsHidden = (off: string[]) => LDS_SHELVES.every((id) => hiddenShelves("christianity", [...LDS_SHELVES], off).has(id));
  for (const id of ["protestant", "catholic", "orthodox"]) {
    const off = migrateOff(["christianity"], OLD(id), []);
    check(`old ${id} preset: stays ${id} (no Latter-day Saint shelves, preset still matches)`, [ldsHidden(off), presetOf(["christianity"], off)?.id], [true, id]);
  }
  check("old Protestant: its label still reads Protestant Bible", showingLabel(["christianity"], () => "Christianity", "All", migrateOff(["christianity"], OLD("protestant"), [])), "Protestant Bible");
  check("old Everything reader: sees them (nothing changes)", [migrateOff([], [], []), ldsHidden(effectiveOff([], migrateOff([], [], [])))], [[], false]);
  check("old 'all of Christianity' (nothing off): sees them", migrateOff(["christianity"], [], []), []);
  check("old Tanakh reader: other traditions untouched", migrateOff(["judaism"], ["judaism:later"], []), ["judaism:later"]);
  // a reader who switched it on after the add-on existed: the save records it, and an older client syncing back the
  // same list without the id doesn't take it away
  const optIn = OLD("protestant"); // the Protestant preset with the add-on on = the Latter-day Saint preset
  const on = scopeOn(["christianity"], optIn, []);
  check("opt-in: recorded at save", on, [LDSA]);
  check("opt-in: kept after an older client syncs back", [migrateOff(["christianity"], optIn, on), presetOf(["christianity"], migrateOff(["christianity"], optIn, on))?.id], [optIn, "latter-day-saint"]);
  check("idempotent: once, however often it runs", migrateOff(["christianity"], migrateOff(["christianity"], OLD("catholic"), []), []).filter((x) => x === LDSA).length, 1);
  check("switching it off again clears the record", scopeOn(["christianity"], [...optIn, LDSA], on), []);
  check("late add-ons are real add-ons", LATE_ADDONS.every((id) => ADDONS.some((a) => a.id === id)), true);
}

/* ---- the picker's rows and each tradition's step (Dec 31) ---- */
{
  const LIB = ["literature", "fiction", "freethought", "psychology"]; // catalog.ts BOOK_SHELVES = site.ts LIBRARY_SHELVES
  const ALL = CAT.religions.map((r) => r.id);
  const VA = ALL.filter((id) => !LIB.includes(id)); // the scripture shelves the picker offers
  const NM = Object.fromEntries(CAT.religions.map((r) => [r.id, (r as unknown as { name: string }).name]));
  const nameOf = (id: string) => NM[id];
  const rows = pickerRows(VA);
  check("rows: every tradition on offer is in one row, once", [...rows.faiths, ...rows.more].sort(), [...VA].sort());
  check("rows: every catalog shelf is placed on purpose (none falls to the end of row one)", ALL.filter((id) => !FAITH_ORDER.includes(id) && !BEYOND_FAITH.includes(id)), []);
  check("rows: no shelf in both rows", FAITH_ORDER.filter((id) => BEYOND_FAITH.includes(id)), []);
  check("rows: philosophy and mythology are not in the faith row", ["secular", "greco-roman", "european", "ancient-near-east"].filter((id) => rows.faiths.includes(id)), []);
  check("rows: Yoga beside Hinduism", rows.faiths.indexOf("yoga") - rows.faiths.indexOf("hinduism"), 1);
  check("rows: a new shelf still shows (end of row one)", pickerRows([...VA, "new-faith"]).faiths.slice(-1)[0], "new-faith");
  // each step's shelves exist, belong to one add-on, and the base (when there is one) is not empty
  for (const r of CAT.religions) {
    if (!hasStep(r.id)) continue;
    const ids = r.collections.map((c) => c.id);
    const adds = addonsFor(r.id);
    const owned = adds.flatMap((a) => (a.cols ? a.cols : ids.filter((id) => !a.except!.includes(id))));
    check(`step ${r.id}: every add-on's shelves exist`, adds.flatMap((a) => a.cols ?? a.except!).filter((id) => !ids.includes(id) && !PENDING.includes(id)), []);
    check(`step ${r.id}: no shelf in two add-ons`, owned.length, new Set(owned).size);
    const base = ids.filter((id) => !owned.includes(id));
    check(`step ${r.id}: a base exactly when BASES names one`, base.length > 0, !!BASES[r.id]);
    check(`step ${r.id}: every add-on has a short name and a hint`, adds.every((a) => !!a.short && !!a.hint), true);
    // everything off: the base (or, with no base, every shelf: never an empty tradition)
    const allOff = adds.map((a) => a.id);
    check(`step ${r.id}: all off shows ${BASES[r.id] ? "the base" : "every part"}`, visibleShelves(r.id, ids.map((id) => ({ id })), allOff).map((c) => c.id), BASES[r.id] ? base : ids);
  }
  check("steps: no add-on on a Library shelf", ADDONS.filter((a) => LIB.includes(a.trad)).length, 0);
  check("steps: one-shelf traditions have none", ["sikhism", "jainism", "shinto", "bahai", "yezidi", "mandaean", "yoga"].filter(hasStep), []);

  // old saved settings read the same: the add-ons that existed before Dec 31 hide exactly what they did, and the new
  // ones (never in an old list) hide nothing
  const OLD_IDS = ["christianity:deuterocanon", "christianity:apocrypha", "christianity:ethiopian", "christianity:latter-day-saint", "christianity:writings", "judaism:later", "islam:later"];
  check("old add-on ids are all still known", cleanOff(OLD_IDS), OLD_IDS);
  const oldHidden = (trad: string, ids: string[], off: string[]) => {
    const out = new Set<string>();
    for (const a of ADDONS.filter((x) => OLD_IDS.includes(x.id) && x.trad === trad && off.includes(x.id))) for (const id of ids) if (a.cols ? a.cols.includes(id) : !a.except!.includes(id)) out.add(id);
    return ids.filter((id) => !out.has(id));
  };
  const OLD_LISTS = [[], ...PRESETS.map((p) => p.scope.off), ["judaism:later", "islam:later"], ["christianity:writings"], OLD_IDS];
  let same = true;
  for (const off of OLD_LISTS)
    for (const r of CAT.religions) {
      const ids = r.collections.map((c) => c.id);
      if (JSON.stringify(visibleShelves(r.id, ids.map((id) => ({ id })), off).map((c) => c.id)) !== JSON.stringify(oldHidden(r.id, ids, off))) same = false;
    }
  check("old saved lists: every tradition shows the same shelves as before", same, true);
  check("old ['hinduism'] reader: every Hindu shelf", visibleShelves("hinduism", shelfIds("hinduism").map((id) => ({ id })), effectiveOff(["hinduism"], cleanOff([]))).length, shelfIds("hinduism").length);
  check("old presets: still recognised", PRESETS.map((p) => presetOf(p.scope.trads, p.scope.off)?.id), PRESETS.map((p) => p.id));
  check("presetOf: an unchosen tradition's add-ons don't spoil the match", presetOf(["christianity"], [...PROT, "judaism:later"])?.id, "protestant");

  // one-tap choices inside a tradition
  check("options: Christianity's four Bibles", PRESETS.filter((p) => p.scope.trads.join() === "christianity").map((p) => p.id), ["protestant", "catholic", "orthodox", "latter-day-saint"]);
  check("optionOf: nothing off = all", optionOf("christianity", ["judaism:later"]), "all");
  check("optionOf: Protestant", optionOf("christianity", [...PROT, "judaism:later"]), "protestant");
  check("optionOf: Protestant + writings = none", optionOf("christianity", toggleAddon(PROT, "christianity:writings")), undefined);
  const both = applyOption({ trads: ["judaism", "christianity"], off: ["judaism:later", "christianity:writings"] }, "christianity", "catholic");
  check("applyOption: sets only that tradition, keeps the others", [both.trads, [...both.off].sort(), both.canon], [["judaism", "christianity"], ["judaism:later", ...PRESETS.find((p) => p.id === "catholic")!.scope.off].sort(), "catholic"]);
  check("applyOption: all clears that tradition and reads every canon", applyOption(both, "christianity", "all"), { trads: ["judaism", "christianity"], off: ["judaism:later"], canon: "any" });
  check("applyOption: picks the tradition when not chosen", applyOption({ trads: ["islam"], off: [] }, "christianity", "protestant").trads, ["islam", "christianity"]);
  check("tapAddon: a base tradition can switch every add-on off", tapAddon(["christianity:deuterocanon", "christianity:apocrypha", "christianity:ethiopian", "christianity:latter-day-saint"], "christianity:writings").length, 5);
  check("tapAddon: Hinduism (no anchor) keeps its last part", tapAddon(["hinduism:gita", "hinduism:shruti", "hinduism:epics", "hinduism:puranas", "hinduism:devotional"], "hinduism:shastra").length, 5);
  check("anchors: the Bible, Tanakh, Qur'an and Avesta stay; Hinduism and Buddhism have none", ["christianity", "judaism", "islam", "zoroastrianism", "hinduism", "buddhism"].map((t) => !!BASES[t]), [true, true, true, true, false, false]);
  check("anchors: the Gita is a part of its own; the Dhammapada is in the Pali Canon", [ADDONS.find((a) => a.id === "hinduism:gita")?.cols, ADDONS.find((a) => a.id === "buddhism:pali")?.cols?.includes("dhammapada")], [["gita"], true]);
  check("tapAddon: a tradition with no base keeps its last part", tapAddon(["african:yoruba", "african:rastafari"], "african:zulu"), ["african:yoruba", "african:rastafari"]);
  check("tapAddon: and can switch it back", tapAddon(["african:yoruba", "african:rastafari"], "african:rastafari"), ["african:yoruba"]);

  // the Showing line
  check("scopeName: a tradition with nothing off", scopeName("hinduism", [], nameOf, true), "Hinduism");
  check("scopeName: the base alone", scopeName("judaism", ["judaism:later"], nameOf, true), "Tanakh");
  check("scopeName: Islam's base alone", scopeName("islam", ["islam:later"], nameOf, true), "Qur'an");
  check("scopeName: just the Gita", scopeName("hinduism", addonsFor("hinduism").filter((a) => a.id !== "hinduism:gita").map((a) => a.id), nameOf, true), "Hinduism (Gita)");
  check("scopeName: never empty brackets (all off, synced from somewhere)", scopeName("hinduism", addonsFor("hinduism").map((a) => a.id), nameOf, true), "Hinduism");
  check("scopeName: part (full)", scopeName("buddhism", ["buddhism:mahayana", "buddhism:east-asian", "buddhism:tibetan"], nameOf, true), "Buddhism (Pali Canon)");
  check("scopeName: part (compact)", scopeName("buddhism", ["buddhism:mahayana"], nameOf), "Buddhism");
  check("scopeName: one part set aside says so", scopeName("hinduism", ["hinduism:epics"], nameOf, true), "Hinduism (without Epics)");
  check("scopeName: no base (full)", scopeName("african", ["african:zulu"], nameOf, true), "African & Diaspora Traditions (without Zulu)");
  check("scopeName: no base, one part left", scopeName("african", ["african:zulu", "african:rastafari"], nameOf, true), "African & Diaspora Traditions (Yoruba)");
  check("scopeName: a one-shelf tradition", scopeName("sikhism", ["christianity:writings"], nameOf, true), "Sikhism");
  check("showingFull: everything", showingFull([], nameOf), "Everything");
  check("showingFull: several, plainly", showingFull(["christianity", "judaism", "secular"], nameOf, "Everything", [...PROT, "judaism:later"]), "Protestant Bible · Tanakh · Philosophy & Secular Thought");
  check("showingLabel: a Bible and another faith", showingLabel(["christianity", "islam"], nameOf, "All", PROT), "Protestant Bible and Islam");
  check("showingLabel: old three-way label unchanged", showingLabel(["christianity", "judaism", "islam"], nameOf), "Christianity +2");
  check("labels never say scripture for the philosophy row", showingFull(["secular", "greco-roman", "european", "ancient-near-east"], nameOf).toLowerCase().includes("scripture"), false);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
