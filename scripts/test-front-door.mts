// Checks for the front door ("What brings you here?", the owner's yes Dec 28): src/lib/front-door.ts (when it shows,
// the answers) and src/components/front-door.tsx / root-home.tsx / tour.tsx on the source (where it is mounted, a11y
// basics, old Safari). Each "never shows" case is checked against a first visit that does show, so a rule that always
// says no can't pass. The hydrated look (phone and desktop) is scripts/preview-front-door.mts.
//   npx tsx scripts/test-front-door.mts
import { existsSync, readFileSync } from "node:fs";
import { findBook, getVersion, versionsForWork } from "../src/lib/catalog";
import { parseWith } from "../src/lib/theme-compare";
import { en } from "../src/i18n/en";
import { translate } from "../src/i18n";
import {
  BIBLE_START,
  BIBLE_VERSION,
  bibleVersionFor,
  DOOR_CHOICES,
  FAITHS_HREF,
  FRONT_DOOR_KEY,
  returningFrom,
  THEME_HREF,
  THEME_START,
  frontDoorDue,
  isBot,
  type DoorState,
} from "../src/lib/front-door";

let pass = 0;
let fail = 0;
const ok = (c: boolean, what: string) => {
  if (c) pass++;
  else {
    fail++;
    console.log("FAIL", what);
  }
};
const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

/* ---------- when it shows ---------- */

const FIRST: DoorState = { side: "scriptures", pathname: "/", landedPath: "/", hash: "", seen: false, returning: false, bot: false, choice: "home" };
const due = (patch: Partial<DoorState>) => frontDoorDue({ ...FIRST, ...patch });
ok(due({}) === true, "a first visit that began on Home: it shows");
ok(due({ pathname: "/", landedPath: "/read/bible/jhn/3" }) === false, "landed on a chapter (a search engine's deep link), then went Home: never");
ok(due({ pathname: "/articles/serpent", landedPath: "/articles/serpent" }) === false, "on an article: never");
ok(due({ pathname: "/read/bible/gen/1", landedPath: "/" }) === false, "only on Home itself");
ok(due({ pathname: "/traditions", landedPath: "/traditions" }) === false, "on another page: never");
ok(due({ seen: true }) === false, "answered, skipped or shown once (the installed app's second launch, a reload): never again");
ok(due({ returning: true }) === false, "a returning reader (anything of ours saved, or storage blocked): never");
ok(due({ bot: true }) === false, "a bot: never");
ok(due({ side: "library" }) === false, "Library Across: none");
ok(due({ hash: "#sync=abc" }) === false && due({ hash: "#group=abc" }) === false, "a #sync= / #group= link: never");
ok(due({ choice: "reader" }) === false, "when \"/\" goes on to the reader: never");
ok(due({ hash: "#top" }) === true, "an ordinary #hash still shows it");

// returning: the keys a reader who has been here leaves (and the door's own key is not one of them, so it can be told apart)
// returning: anything of ours saved (a chapter or article opened, reading progress, any setting), not the door's own keys
for (const k of ["gs:settings:v1", "va-last-place:v1", "va-tour:v1", "gs:moved:v1", "va-article-resume:v1", "va-article-marks:v1", "study-paths:v1", "commentary:pick"])
  ok(returningFrom([k]), `returning: ${k}`);
ok(!returningFrom([]), "returning: nothing saved is a first visit");
ok(!returningFrom([FRONT_DOOR_KEY, "va-front-door-hint:v1"]), "returning: the door's own keys alone don't count (a second launch is caught by the door's key)");
ok(read("src/lib/article-reading.ts").includes('RESUME_KEY = "va-article-resume:v1"'), "va-article-resume:v1 is article reading progress's key");
// the settings key is the one the app really uses
ok(read("src/lib/theme-script.ts").includes('STORAGE_KEY = "gs:settings:v1"'), "gs:settings:v1 is the app's settings key");
ok(read("src/lib/last-place.ts").includes('"va-last-place:v1"'), "va-last-place:v1 is last-place.ts's key");
ok(read("src/components/tour.tsx").includes('"va-tour:v1"'), "va-tour:v1 is the tour's key");

// bots
const UA_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const UA_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15";
const UA_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
for (const ua of [UA_CHROME, UA_SAFARI, UA_ANDROID]) ok(!isBot(ua, false), `a person's browser is not a bot: ${ua.slice(13, 40)}`);
for (const ua of [
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  "WhatsApp/2.23.20.0",
])
  ok(isBot(ua, false), `bot: ${ua.slice(0, 40)}`);
ok(isBot(UA_CHROME, true), "navigator.webdriver: a bot");

/* ---------- the answers and where they go ---------- */

ok(DOOR_CHOICES.length >= 4 && DOOR_CHOICES.length <= 5, `4 or 5 answers (got ${DOOR_CHOICES.length})`);
ok(DOOR_CHOICES.map((c) => c.id).join() === "bible,faiths,theme,text,look", "the answers, in order: Bible, another faith, a theme, a text, look around");
for (const c of DOOR_CHOICES) {
  ok(c.title.length > 3 && c.title.length <= 30, `${c.id}: a short title`);
  ok(c.line.length > 10 && c.line.length <= 70, `${c.id}: one plain line (${c.line.length})`);
  ok(!/amazing|unlock|journey|discover|ultimate|powerful|sacred|!/i.test(c.title + c.line), `${c.id}: no marketing words`);
  ok(c.imgs.length >= 1, `${c.id}: a painting`);
  for (const img of c.imgs) ok(existsSync(`public${img}`), `${c.id}: its painting ${img} exists`);
  ok(read("src/app/globals.css").includes(`--t-${c.tint}-soft:`), `${c.id}: its tint --t-${c.tint}-soft exists (the old-Safari fallback)`);
}
// "Read the Bible": John 1, in the World English Bible
ok(!!findBook(BIBLE_START.work, BIBLE_START.book), "Read the Bible: John is in the catalog");
ok(versionsForWork("bible").some((v) => v.id === BIBLE_VERSION), "Read the Bible: the WEB is one of the Bible's versions");
ok(/English/i.test(JSON.stringify(getVersion(BIBLE_VERSION) ?? {})), "Read the Bible: the WEB is English");
ok(!DOOR_CHOICES[0].href, "Read the Bible goes through its own handler (Simple mode and the version first)");
// another faith: the doorways list
ok(FAITHS_HREF === "/traditions" && DOOR_CHOICES[1].href === FAITHS_HREF && existsSync("src/app/traditions/page.tsx"), "Explore another faith: /traditions");
ok(read("src/lib/tradition-doorways.ts").includes('START_HERE_PATH = "/traditions"'), "/traditions is the doorways' list");
// a theme: forgiveness, Christian and Buddhist lined up (both have passages on it)
{
  const cur = JSON.parse(read("data/themes-curation.json")) as { themes: Record<string, Record<string, unknown>> };
  const avail = Object.keys(cur.themes[THEME_START.theme] ?? {});
  ok(DOOR_CHOICES[2].href === THEME_HREF && THEME_HREF === "/themes/forgiveness?with=christianity,buddhism", `Study a theme: ${THEME_HREF}`);
  ok(parseWith(THEME_HREF.split("?")[1], avail).join() === "christianity,buddhism", "Study a theme: both traditions have forgiveness passages, so compare mode opens with both");
  ok(existsSync("src/app/themes/[id]/page.tsx"), "Study a theme: /themes/<id> exists");
}
ok(!DOOR_CHOICES[3].href && !DOOR_CHOICES[4].href, "a text and look around stay on Home (search; close)");

/* ---------- the component ---------- */

const door = read("src/components/front-door.tsx");
ok(/<Modal open=\{open\} onClose=\{skip\} variant="card"/.test(door), "a native dialog (modal.tsx): focus stays inside; Esc, a tap outside and a swipe down are Skip");
// (the words come from the interface language, i18n: door.ask is "What brings you here?" in English)
ok(/label=\{t\("door\.ask"\)\}/.test(door) && /<h2[^>]*>\{t\("door\.ask"\)\}<\/h2>/.test(door) && en["door.ask"] === "What brings you here?", "the dialog is named, with a heading");
ok(/>\s*\{t\("door\.skip"\)\}\s*</.test(door) && en["door.skip"] === "Skip", "a Skip button");
for (const c of DOOR_CHOICES) ok(en[`door.${c.id}.title`] === c.title && en[`door.${c.id}.line`] === c.line, `${c.id}: the interface's English words are the answer's own`);
ok(/if \(get\(FRONT_DOOR_KEY\) === "shown"\) put\("skip"\)/.test(door), "the dialog's close after an answer doesn't overwrite the answer with skip");
ok(/put\("shown"\);[^\n]*\n\s*markDoorShownThisVisit\(\);\n\s*setOpen\(true\)/.test(door), "marked as it opens (never back, answered or not)");
ok(!/setMode\(/.test(door) && /pickOneVersion\(full, ver\)/.test(door) && /const ver = bibleVersionFor\(useUiLang\(\)\);/.test(door), "Read the Bible: the device's own mode (no switch), the WEB first of the saved versions (none dropped)");
ok(/router\.push\(readHref\(BIBLE_START, \[ver\]\)\)/.test(door) && /<a href=\{readHref\(BIBLE_START, \[ver\]\)\}/.test(door), "Read the Bible: opens John 1");
// in the interface language's own Bible (Dec 28): English the WEB, Spanish the RVR 1909, Portuguese the Bíblia Livre, French the Segond
ok(bibleVersionFor("en") === BIBLE_VERSION && bibleVersionFor("es") === "rvr1909" && bibleVersionFor("pt") === "blivre" && bibleVersionFor("fr") === "lsg1910", "Read the Bible: each interface language's own Bible");
for (const ui of ["es", "pt", "fr"] as const) {
  const v = getVersion(bibleVersionFor(ui));
  ok(!!v && v.work === "bible" && v.language === ui && v.kind !== "ai", `Read the Bible (${ui}): ${v?.abbr} is a human ${ui} Bible`);
  const line = translate(ui, "door.bible.line");
  ok(!/ingl|anglais/i.test(line), `Read the Bible (${ui}): the line no longer says English ("${line}")`);
  for (const k of ["door.hint.chip.tap", "door.hint.chip.click"] as const) ok(translate(ui, k).includes(v?.abbr ?? "?") && !translate(ui, k).includes("WEB"), `the hint (${ui}, ${k}) names ${v?.abbr}, the chip that is really there`);
}
ok(/c\.id === "text"\) setTimeout\(\(\) => openSearch\(\)/.test(door), "Find a text: opens search (after the dialog hands focus back, so the box has it)");
ok(/min-h-14/.test(door) && /min-h-11[^"]*rounded-full px-4/.test(door), "44px targets: rows 56px, Skip 44px");
ok(/alt=""/.test(door) && /aria-hidden className="flex w-\[68px\] shrink-0/.test(door), "paintings are decoration (alt=\"\", hidden), in one fixed-width slot so every title starts at the same edge");
ok(DOOR_CHOICES.every((c) => c.imgs.length <= 3), "at most 3 thumbnails (the slot's overlaps cover 1 to 3)");
ok(/className="sticky -bottom-4 z-10[^"]*bg-panel/.test(door), "Skip stays in reach (sticky at the sheet's bottom)");
ok(/doorShownThisVisit\(\) \|\| get\(FRONT_DOOR_KEY\) !== null/.test(door), "it never opens twice in one page, even when storage can't keep the mark");
ok(/motion-safe:transition/.test(door) && !/(?<!motion-safe:)\btransition-(?:all|transform)\b/.test(door.replace(/motion-safe:transition-\[[^\]]+\]/g, "")), "motion only with motion-safe (reduced motion: none)");
ok(/focus-visible:ring-2/.test(door), "a visible focus ring");
const lib = read("src/lib/front-door.ts");
ok(/navigator\.webdriver/.test(lib) && /navigator\.userAgent/.test(lib), "bots checked in the browser");
ok(/getEntriesByType\("navigation"\)/.test(lib), "the landing address is the page load's own");
ok(/if \(typeof window !== "undefined"\) doorVisit\(\);/.test(door), "what was saved is read when the file first runs, before this visit saves anything");
ok(/if \(visit !== null\) return visit \|\| shownThisVisit;/.test(lib), "read once per page load (later saves of this visit don't change it)");
// old Safari (15.6): nothing it lacks
for (const [f, src] of [["front-door.tsx", door], ["front-door.ts", read("src/lib/front-door.ts")]] as const) {
  ok(!/\.at\(|structuredClone|findLast|:has\(|color-mix|\(\?<[!=]|\bcq[iwhb]\b|@container/.test(src), `${f}: nothing Safari 15.6 lacks`);
  ok(!/\b(?:bg|from|via|to)-(?:accent|ink|muted|faint|tc)\/\d/.test(src), `${f}: no strong colour at an opacity`);
}

/* ---------- where it is mounted ---------- */

const root = read("src/components/root-home.tsx");
ok(/<HomePage \/>\s*\n\s*<FrontDoor choice=\{choice\} \/>/.test(root), "mounted with the app's Home on \"/\" only (root-home.tsx)");
ok(!/<FrontDoor /.test(read("src/components/app-shell.tsx")) && !/<FrontDoor /.test(read("src/components/home-page.tsx")), "the door is not in the app shell or Home page (so not on /read or other pages)");
ok(!/FrontDoor|front-door/.test(read("src/app/page.tsx")), "the server's \"/\" is untouched (the door is never in its HTML)");

/* ---------- one prompt at a time on a first visit ---------- */

import { BIBLE_HINT_KEY, bibleHint, bibleHintDue, homeNotesWait, installMayOffer, tourMayAutoOpen } from "../src/lib/front-door";
import { homeNote } from "../src/lib/my-scriptures";

// the gates, each against its control
ok(tourMayAutoOpen(null, false) === true, "tour: a first visit the door wasn't for (landed on a chapter) keeps its auto-open");
ok(tourMayAutoOpen(null, true) === false, "tour: never on the door's visit");
ok(tourMayAutoOpen("look", false) === false && tourMayAutoOpen("shown", false) === false, "tour: never by itself once the door has shown (later visits too)");
ok(homeNotesWait(true) && !homeNotesWait(false), "Home's one-time notes wait on the door's visit");
{
  const base = { simple: true, library: false, scripturesDue: true, headsUpDone: false, cardShownThisVisit: false };
  ok(homeNote(base) === "scriptures", "homeNote control: Simple, a new reader: the scriptures card");
  ok(homeNote({ ...base, doorVisit: true }) === null, "homeNote: nothing on the door's visit");
  ok(homeNote({ ...base, scripturesDue: false, doorVisit: true }) === null && homeNote({ ...base, scripturesDue: false }) === "headsup", "homeNote: Simple's heads-up waits too (and comes later)");
}
ok(installMayOffer(true, null, false) === true, "install: after the tour, as before");
ok(installMayOffer(false, null, false) === false, "install: not before the tour or the door");
ok(installMayOffer(false, "bible", false) === true && installMayOffer(false, "shown", false) === true, "install: the door counts as the tour (else it never would be offered)");
ok(installMayOffer(true, "bible", true) === false, "install: never on the door's own visit");
ok(bibleHintDue({ doorKey: "bible", hintSeen: false, pathname: "/read/bible/jhn/1" }), "the Bible hint: on John 1 after Read the Bible");
ok(!bibleHintDue({ doorKey: "faiths", hintSeen: false, pathname: "/read/bible/jhn/1" }), "the Bible hint: not after another answer");
ok(!bibleHintDue({ doorKey: "bible", hintSeen: true, pathname: "/read/bible/jhn/1" }), "the Bible hint: once");
ok(!bibleHintDue({ doorKey: "bible", hintSeen: false, pathname: "/read/bible/jhn/2" }), "the Bible hint: only where they land");
for (const simple of [true, false])
  for (const desk of [true, false])
    for (const touch of [true, false]) {
      const h = bibleHint({ simple, desk, touch });
      const tag = `${simple ? "Simple" : "Advanced"}, ${desk ? "computer" : "phone"}, ${touch ? "touch" : "mouse"}`;
      ok(h.steps.length >= 2 && h.steps.length <= 3 && h.steps.every((t) => t.length <= 80), `the Bible hint (${tag}): 2 or 3 short steps`);
      ok(h.steps.every((t) => t.startsWith(touch ? "Tap " : "Click ")), `the Bible hint (${tag}): ${touch ? "Tap" : "Click"}`);
      ok(desk && !simple ? /Versions at the top/.test(h.steps[1]) : /WEB at the top of the chapter/.test(h.steps[1]), `the Bible hint (${tag}): the version control that is really there`);
      ok(simple ? /simple view/.test(h.foot ?? "") : h.foot === null, `the Bible hint (${tag}): ${simple ? "says it is the simple view" : "no word about modes"}`);
    }
// (the labels named are the reader's own: the top bar's Versions group, the chapter's version chip)
ok(/<Group label=\{t\("bar\.versions"\)\}>/.test(read("src/components/top-bar.tsx")) && /<span className="sr-only xl:not-sr-only xl:inline">\{t\("bar\.versions"\)\}<\/span>/.test(read("src/components/top-bar.tsx")) && en["bar.versions"] === "Versions", "Versions is the top bar's label (Advanced, computer)");
ok(/aria-label=\{tr\("reader\.versionsLabel", \{ list: abbrs\.join\(", "\) \}\)\}/.test(read("src/components/reader.tsx")) && en["reader.versionsLabel"] === "Versions: {list}. Change versions and languages", "the chapter's version chip shows the version's abbreviation (WEB)");
ok((BIBLE_HINT_KEY as string) !== FRONT_DOOR_KEY, "the hint has its own key");

/**
 * The whole first visit, answer by answer: on each page, which prompts could be on screen, by the same gates the app
 * uses. Never more than one per page; the door alone on Home.
 */
for (const ans of ["bible", "faiths", "theme", "text", "look", "skip"]) {
  const visit = true; // (the door's visit)
  const doorKey = ans;
  const home = [
    "door",
    tourMayAutoOpen(doorKey, visit) && "tour",
    homeNote({ simple: true, library: false, scripturesDue: true, headsUpDone: false, cardShownThisVisit: false, doorVisit: visit }) && "home note",
    !visit && "ask bubble",
  ].filter(Boolean);
  ok(home.length === 1 && home[0] === "door", `${ans}: on Home only the door (${home.join(", ")})`);
  const landing = [
    bibleHintDue({ doorKey, hintSeen: false, pathname: "/read/bible/jhn/1" }) && "bible hint",
    installMayOffer(false, doorKey, visit) && "install card",
  ].filter(Boolean);
  ok(landing.length <= (ans === "bible" ? 1 : 0), `${ans}: where it lands, at most ${ans === "bible" ? "the one hint" : "nothing"} (${landing.join(", ")})`);
  // and back on Home in the same visit: still nothing new
  ok(!tourMayAutoOpen(doorKey, visit) && homeNote({ simple: true, library: false, scripturesDue: true, headsUpDone: false, cardShownThisVisit: false, doorVisit: visit }) === null, `${ans}: back on Home, nothing new that visit`);
}

// the gates are where the app uses them
const tour = read("src/components/tour.tsx");
ok((tour.match(/tourMayAutoOpen\(get\(FRONT_DOOR_KEY\), doorVisit\(\)\)/g) ?? []).length === 2, "tour.tsx: auto-open gated (on mount and when its 10 s are up)");
ok(/installMayOffer\(localStorage\.getItem\("va-tour:v1"\) === "done", localStorage\.getItem\(FRONT_DOOR_KEY\), doorVisit\(\)\)/.test(read("src/components/install-app.tsx")), "install-app.tsx: gated");
ok(/otherNote: sawOther \|\| doorVisit\(\)/.test(read("src/components/ai-button.tsx")), "ai-button.tsx: the Ask bubble waits");
ok(/homeNote\(\{[^}]*doorVisit: doorVisit\(\) \}\)/.test(read("src/components/home-page.tsx")), "home-page.tsx: passes the door's visit to homeNote");
ok(/\{SITE_SIDE === "scriptures" && <FrontDoorHint pathname=\{pathname\} \/>\}/.test(read("src/components/app-shell.tsx")), "app-shell.tsx: the Bible hint is mounted (Verses Across)");
ok(/\[aria-label="Read aloud"\]/.test(door.slice(door.indexOf("export function FrontDoorHint"))), "the hint never opens while the read-aloud player is open");
ok(/const AVOID = "\[data-audio-dock\], \[data-note-avoid\], \[data-chapter-nav\]"/.test(door) && /var\(--tabbar-h, 0px\)/.test(door), "the hint keeps above the player, the chapter pill and the phone's tab bar");
ok(/data-one-note/.test(door) && /news-card/.test(door), "the hint counts as a note on screen (the Ask bubble, install and colours cards keep away)");
ok(/"set\.tour30" : "set\.tour"/.test(read("src/components/today-card.tsx")) && en["set.tour30"] === "Take a 30-second tour" && en["set.tour"] === "Take the tour", "Take the tour stays on Home");

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
