/**
 * The front door (the owner's yes, Dec 28): a first-time visitor on Home is asked "What brings you here?" once, with a
 * few plain answers, each landing in one clear place. src/components/front-door.tsx draws it; this file is the rules
 * and the answers as plain data and functions (no React, no storage), so scripts/test-front-door.mts can check them.
 *
 * When it shows (frontDoorDue): Verses Across only (Library Across is shelved and its Home is already three plain ways
 * in), on "/" only, and only when "/" is where this visit began (someone who lands on a chapter or an article from a
 * search engine never gets it, even if they go Home later), for a browser with nothing of ours saved (returning
 * readers, and readers from before the door existed, never see it), never for bots, never for a #sync= / #group= link,
 * and never again once it has shown: it is marked when it opens, so closing the tab without answering, a reload, or
 * the installed app's second launch don't bring it back. Storage that can't be read counts as a returning reader.
 *
 * Stored like Home's other one-time notes (mode.ts va-simple-headsup, tour.tsx va-tour): this browser's localStorage,
 * not synced (none of those are).
 */
import { SITE_SIDE } from "./site";
import { t as tEn, type Translate, type UiLang } from "@/i18n";

export const FRONT_DOOR_KEY = "va-front-door:v1";

/**
 * A reader who has been here before: anything at all saved by this site in this browser (settings, a chapter or an
 * article opened, reading progress, a note seen...), other than the door's own keys. Only the site writes to its
 * storage, and on a real first visit nothing is there yet when this is read (doorVisit).
 */
export const returningFrom = (keys: readonly string[]) => keys.some((k) => k !== FRONT_DOOR_KEY && k !== BIBLE_HINT_KEY);

/** Crawlers, link previews and test browsers: the plain Home is theirs, never a question. */
const BOT_UA = /bot|crawl|spider|slurp|mediapartners|lighthouse|pagespeed|headless|prerender|phantom|preview|facebookexternalhit|embedly|quora link|whatsapp|vkshare|w3c_validator|google-inspectiontool/i;
export const isBot = (ua: string, webdriver: boolean) => webdriver || BOT_UA.test(ua);

export type DoorState = {
  side: "scriptures" | "library";
  /** the address now */
  pathname: string;
  /** the address this visit began on (the page load's own address, not one reached in the app since) */
  landedPath: string;
  hash: string;
  /** the door's key is set (shown, answered or skipped) */
  seen: boolean;
  /** anything of ours is saved (returningFrom), or storage can't be read */
  returning: boolean;
  bot: boolean;
  /** what "/" does (simple-home.ts rootChoice): only "home" shows Home, and the door with it */
  choice: "home" | "reader";
};

export function frontDoorDue(s: DoorState): boolean {
  if (s.side !== "scriptures") return false;
  if (s.pathname !== "/" || s.landedPath !== "/") return false;
  if (/^#(sync|group)=/.test(s.hash)) return false;
  if (s.choice !== "home") return false;
  return !s.seen && !s.returning && !s.bot;
}

/* ---------- the answers ---------- */

export type DoorAnswer = "bible" | "faiths" | "theme" | "text" | "look";

/** "Read the Bible": John 1 in one clear modern English version (the World English Bible), in the device's own mode. */
export const BIBLE_START = { work: "bible", book: "jhn", chapter: 1 } as const;
export const BIBLE_VERSION = "web";
/**
 * The Bible "Read the Bible" opens in each interface language (Dec 28): the reader's own language's Bible, the one its
 * book names follow (i18n/books-*.ts): Reina-Valera 1909, Bíblia Livre, Louis Segond 1910. English: the WEB.
 */
export const BIBLE_VERSION_UI: Record<UiLang, string> = { en: BIBLE_VERSION, es: "rvr1909", pt: "blivre", fr: "lsg1910" };
export const bibleVersionFor = (ui: UiLang): string => BIBLE_VERSION_UI[ui] ?? BIBLE_VERSION;
/** A theme across faiths, already lined up: forgiveness, Christian and Buddhist passages side by side (theme-compare.ts). */
export const THEME_START = { theme: "forgiveness", with: ["christianity", "buddhism"] } as const;
export const THEME_HREF = `/themes/${THEME_START.theme}?with=${THEME_START.with.join(",")}`;
/** The traditions' doorways (tradition-doorways.ts START_HERE_PATH). */
export const FAITHS_HREF = "/traditions";

export type DoorChoice = {
  id: DoorAnswer;
  title: string;
  line: string;
  /** where it goes; none = an action on Home (search, or just closing) */
  href?: string;
  /** small paintings (public/), decoration only */
  imgs: string[];
  /** the row's colour: one of the shared tint pairs (globals.css --t-<name> / --t-<name>-soft) */
  tint: "wine" | "orange" | "violet" | "blue" | "green";
};

const P = "/article-img/";
export const DOOR_CHOICES: DoorChoice[] = [
  { id: "bible", title: "Read the Bible", line: "Start with John 1, in plain modern English.", imgs: [`${P}tradition-christianity/galilee-morning-sm.webp`], tint: "wine" },
  {
    id: "faiths",
    title: "Explore another faith",
    line: "A short way into each tradition, with what to read first.",
    href: FAITHS_HREF,
    imgs: [`${P}tradition-hinduism/temple-dawn-sm.webp`, `${P}tradition-islam/courtyard-dawn-sm.webp`, `${P}tradition-sikhism/golden-temple-sm.webp`],
    tint: "orange",
  },
  {
    id: "theme",
    title: "Study a theme across faiths",
    line: "Forgiveness, with Christian and Buddhist texts side by side.",
    href: THEME_HREF,
    imgs: [`${P}tradition-buddhism/bodhi-seat-sm.webp`, `${P}tradition-christianity/galilee-morning-sm.webp`],
    tint: "violet",
  },
  { id: "text", title: "Find a specific text", line: "Search for a book, a verse or a word.", imgs: [`${P}tradition-philosophy-secular/lamp-and-stars-sm.webp`], tint: "blue" },
  { id: "look", title: "Just look around", line: "Home has today's verse and every way in.", imgs: [`${P}tradition-taoism/mountain-way-sm.webp`], tint: "green" },
];

/* ---------- one calm first visit (the owner, Dec 28: "compliment, not overwhelm") ---------- */

/**
 * Everything a first-time visitor can be shown, and how it lines up with the door, so a first visit has ONE prompt
 * at a time: the door first and alone; after "Read the Bible", one short hint on John 1 (BIBLE_HINT); after the other
 * answers, nothing extra. What would also have come up on that first visit waits for a later one:
 *  - the tour (tour.tsx) no longer opens by itself for anyone the door was meant for (tourMayAutoOpen); Home's
 *    "Take a 30-second tour" link, Settings and the menu still open it;
 *  - Home's one-time notes in Simple mode (my-scriptures.ts homeNote: the scriptures card, Simple's heads-up note)
 *    wait for a later visit (homeNotesWait);
 *  - the "Ask" bubble (ai-button.tsx) waits for a later visit;
 *  - the install card (install-app.tsx) waited for the tour to be done; the door now counts as done too, but not on
 *    the door's own visit (installMayOffer);
 *  - "Read the Bible" keeps the device's own mode (phones Simple, computers Advanced: mode.ts), so no mode toast.
 * Already quiet on any first visit: the colours news card (readers from before palettes only), badges and levels
 * (progress-panel.tsx: nothing announced on a first run), the backup nudge (after a fair amount saved), streak notes
 * (7-day streaks), the starter plan tips (after starting a plan), the group invite (a #group= link only).
 */
export const tourMayAutoOpen = (doorKey: string | null, doorVisit: boolean) => doorKey === null && !doorVisit;
export const homeNotesWait = (doorVisit: boolean) => doorVisit;
export const installMayOffer = (tourDone: boolean, doorKey: string | null, doorVisit: boolean) => !doorVisit && (tourDone || doorKey !== null);

/** The one hint after "Read the Bible": on John 1, once (marked as it shows), a few seconds after the chapter opens. */
export const BIBLE_HINT_KEY = "va-front-door-hint:v1";
/**
 * Its words, for the reader's mode and screen (checked against the real reader: scripts/preview-front-door.mts):
 * Simple, and any phone, have the version chip (WEB) at the top of the chapter; Advanced on a computer has Versions
 * in the top bar, which adds versions side by side. "Tap" on a touch screen, "Click" with a mouse.
 */
export function bibleHint(o: { simple: boolean; desk: boolean; touch: boolean }, t: Translate = tEn): { title: string; steps: string[]; foot: string | null } {
  // (the words: i18n/strings/home.ts door.hint.*, in the interface language `t`; English by default)
  const T = o.touch ? "tap" : "click";
  return {
    title: t("door.hint.title"),
    steps: [t(`door.hint.verse.${T}`), o.desk && !o.simple ? t(`door.hint.versions.${T}`) : t(`door.hint.chip.${T}`)],
    foot: o.simple ? t("door.hint.simple") : null,
  };
}
export function bibleHintDue(o: { doorKey: string | null; hintSeen: boolean; pathname: string }): boolean {
  return o.doorKey === "bible" && !o.hintSeen && o.pathname === `/read/${BIBLE_START.work}/${BIBLE_START.book}/${BIBLE_START.chapter}`;
}

/* ---------- this visit (the browser) ---------- */

let visit: boolean | null = null;
let shownThisVisit = false;
/**
 * Whether this page load is a first visit the door is for (frontDoorDue at load). Read once, the first time it is
 * asked: front-door.tsx asks as soon as it runs, before the app saves anything of this visit. False on the server.
 */
export function doorVisit(): boolean {
  if (visit !== null) return visit || shownThisVisit;
  if (typeof window === "undefined") return false;
  let returning = true;
  let seen = true;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i) ?? "");
    returning = returningFrom(keys);
    seen = localStorage.getItem(FRONT_DOOR_KEY) !== null;
  } catch {
    /* storage blocked: as a returning reader (never asked) */
  }
  let landedPath = location.pathname;
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav && nav.name) landedPath = new URL(nav.name).pathname;
  } catch {
    /* (older browsers: the address now, as this runs with the first page) */
  }
  visit = frontDoorDue({
    side: SITE_SIDE,
    pathname: location.pathname,
    landedPath,
    hash: location.hash,
    seen,
    returning,
    bot: isBot(navigator.userAgent, !!navigator.webdriver),
    choice: "home", // (nothing saved: "/" shows Home; an invite hash is ruled out above)
  });
  return visit || shownThisVisit;
}
/** The door opened in this page's life. */
export const doorShownThisVisit = () => shownThisVisit;
export const markDoorShownThisVisit = () => {
  shownThisVisit = true;
};
