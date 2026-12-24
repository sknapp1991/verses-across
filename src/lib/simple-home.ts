/**
 * Simple mode's home logic (Simple mode refinement, phase 1, Skylar Dec 1) as plain functions: no React, no storage,
 * no browser APIs, so scripts/test-simple-mode.mts can check them.
 *
 *  - the device rule: which mode a first visit starts in;
 *  - "Open on": whether "/" shows Home or resumes the last chapter;
 *  - the Today card's week dots and the verse of the day's date label;
 *  - the side panels Simple mode hides (one list: mode.ts and ui-store.ts both read it);
 *  - a first chapter for a brand-new reader ("Start reading").
 */

export type UiMode = "advanced" | "simple";
export type OpenOn = "home" | "resume";
export type HiddenPanel = "progress" | "groups" | "interlinear";

/* ---------- the device rule ---------- */

/**
 * A first visit (nothing saved on this device yet) starts in Simple on a phone and in Advanced on a computer or a
 * tablet. A phone: a touch screen as its main pointer AND a shortest screen side under 600 CSS px. Every phone sold is
 * under 500 on its short side (an iPhone Pro Max is 440); iPads (744 and up) and Android tablets (600 and up, the
 * usual tablet line) are over it; a touch laptop has a mouse or trackpad as its main pointer (pointer: fine).
 * The screen's size, not the window's, so a narrow desktop window is still a computer, and turning a phone sideways
 * changes nothing. Once a mode is saved (picked, or the default saved with the first setting) it is never changed.
 */
export const PHONE_SHORT_SIDE = 600;
export const isPhone = (coarsePointer: boolean, screenW: number, screenH: number) => {
  const short = Math.min(screenW, screenH);
  return coarsePointer && short > 0 && short < PHONE_SHORT_SIDE;
};
export const deviceMode = (coarsePointer: boolean, screenW: number, screenH: number): UiMode =>
  isPhone(coarsePointer, screenW, screenH) ? "simple" : "advanced";
/** The same rule as a JavaScript expression, for the pre-paint script (theme-script.ts). Keep the two alike. */
export const PHONE_RULE_JS = `(function(){var a=screen.width,b=screen.height,m=a<b?a:b;return matchMedia("(pointer: coarse)").matches&&m>0&&m<${PHONE_SHORT_SIDE}})()`;

/**
 * The mode to use from what is saved. `saved` is the parsed settings, or null when nothing is saved on this device
 * (a first visit: the device rule). Saved settings without a mode are from before Simple mode existed (Nov 28):
 * that reader has always had Advanced, and keeps it.
 */
export function startMode(saved: { uiMode?: unknown } | null, device: UiMode): UiMode {
  if (!saved) return device;
  return saved.uiMode === "simple" ? "simple" : "advanced";
}
/**
 * startMode for the pre-paint script, as a JavaScript expression that is true for Simple: `raw` names the saved
 * string (null on a first visit), `s` the parsed settings. Keep it alike with startMode (the test runs both).
 */
export const startModeJs = (raw: string, s: string) => `(${raw}?${s}.uiMode==="simple":${PHONE_RULE_JS})`;

/* ---------- Open on ---------- */

/** "Open on" left unset follows the mode: Simple opens on Home, Advanced where the reader left off. */
export const effectiveOpenOn = (openOn: OpenOn | null | undefined, mode: UiMode): OpenOn => openOn ?? (mode === "simple" ? "home" : "resume");

/**
 * What "/" does once the page is in the browser: "reader" (the last chapter; with a #sync= or #group= link, the
 * last chapter or the first one, as before) or "home".
 */
export function rootChoice(o: { invite: boolean; openOn: OpenOn | null | undefined; mode: UiMode; hasLast: boolean }): "reader" | "home" {
  if (o.invite) return "reader";
  if (effectiveOpenOn(o.openOn, o.mode) === "home") return "home";
  return o.hasLast ? "reader" : "home";
}
/** #sync=… and #group=… links: they always go to the reader. */
export const isInviteHash = (hash: string) => /^#(sync|group)=/.test(hash);
/**
 * rootChoice for the pre-paint script (layout.tsx), as a JavaScript expression that is true when "/" will go on to the
 * reader (so the plain Home is hidden before it paints): `s` names the parsed settings, `n` the number of this site's
 * books open (a stand-in for "a chapter read before"), `simple` whether html[data-mode] is "simple". The test runs
 * both against each other.
 */
export const resumeRuleJs = (s: string, n: string, simple: string) =>
  `(/^#(sync|group)=/.test(location.hash)||(!(${s}.openOn==="home"||(${s}.openOn!=="resume"&&${simple}))&&${n}>0))`;

/* ---------- dates and the week ---------- */

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Tue, Dec 1" (local time; English like the rest of the site, and the same on every browser). */
export const dateLabel = (d: Date) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;

/**
 * How the verse of the day starts (Skylar, Dec 2: on an iPhone the open card took about a third of the menu and he
 * almost always closed it, but likes it one tap away). Hidden today: hidden. Else the reader's own choice, kept
 * (`saved`: "min" after minimizing, "open" after opening it). With no choice yet: in the menu, a one-line strip on a
 * phone and in Simple on any device, the open card on a computer in Advanced; Home's Today card (`bare`) opens.
 */
export function dailyStart(o: { hiddenToday: boolean; saved: "min" | "open" | null; bare: boolean; phone: boolean; simple: boolean }): "open" | "min" | "hidden" {
  if (o.hiddenToday) return "hidden";
  if (o.saved) return o.saved;
  if (o.bare) return "open";
  return o.phone || o.simple ? "min" : "open";
}

/** Local calendar date, "2026-12-01" (the same as activity.ts dayKey). */
export const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * The first day of the week this date is in: Sunday, the one week rule of the whole app (activity.ts periodStart:
 * Progress's "this week", weekly goals, the "min this week" on a study group's cards; and the Today card's dots).
 */
export const weekStart = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay(), 12);

/** `when`: before today, today, or later this week (what a screen reader hears for an empty dot). */
export type WeekDot = { key: string; label: string; filled: boolean; when: "past" | "today" | "later" };

/** This week, Sunday to Saturday (weekStart; local time), each day filled when it's in `active`. */
export function weekDots(active: ReadonlySet<string>, now: Date): WeekDot[] {
  const first = weekStart(now);
  const today = localDay(now);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i, 12);
    const key = localDay(d);
    return { key, label: DAYS[d.getDay()], filled: active.has(key), when: key < today ? "past" : key === today ? "today" : "later" };
  });
}
/** A dot read aloud: "Mon: read", "Tue (today): not yet", "Sun: no reading", "Fri: still to come". */
export const dotSpoken = (d: WeekDot) =>
  `${d.label}${d.when === "today" ? " (today)" : ""}: ${d.filled ? "read" : d.when === "past" ? "no reading" : d.when === "today" ? "not yet" : "still to come"}`;

/** The line under the dots. Never about what was missed: a quiet week just has empty dots. */
export function weekLine(dots: WeekDot[]): string {
  const n = dots.filter((d) => d.filled).length;
  return n === 0 ? "Your reading this week" : `Read ${n} day${n === 1 ? "" : "s"} this week`;
}

/**
 * Whether to greet a returning reader with "Welcome back. Pick up here." (calm progress, Dec 15): they have read before,
 * but not today and not yesterday. Never says anything about what was missed; with no history it is false.
 */
export function welcomeBack(active: ReadonlySet<string>, now: Date): boolean {
  const today = localDay(now);
  const yesterday = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12));
  if (active.has(today) || active.has(yesterday)) return false;
  return [...active].some((k) => k < yesterday);
}

/** A day with reading: half a minute of reading or listening, or a chapter read or heard (activity.ts Day). */
export const isReadingDay = (d: { r: number; l: number; ch?: string[]; hc?: string[] }) => d.r + d.l >= 30 || (d.ch?.length ?? 0) > 0 || (d.hc?.length ?? 0) > 0;

/* ---------- the panels Simple mode hides ---------- */

/** Progress, Study groups and Interlinear. Study groups shows again for a reader who is in at least one group. */
export const SIMPLE_HIDDEN_PANELS: HiddenPanel[] = ["progress", "groups", "interlinear"];
export const simpleHides = (panel: string, inGroup: boolean) => (SIMPLE_HIDDEN_PANELS as string[]).includes(panel) && !(panel === "groups" && inGroup);

/* ---------- the phone's More sheet tiles ---------- */

export type MoreTile = "progress" | "plans" | "groups" | "ask" | "share" | "themes" | "articles" | "lab";
/**
 * The tiles at the top of the phone's More sheet (more-sheet.tsx), in order. Simple mode keeps Guided reading, Share,
 * Themes, Articles and, since Dec 23, the Study lab (docs/recs-study-lab-dec23.md #1: phones start in Simple, so the
 * lab was out of reach on most phones); "My group" only for a reader in one. Advanced adds Progress, Study groups and
 * Ask the helper. Articles and the Study lab are Verses Across only. At most six in Simple: two rows of three.
 */
export function moreTiles(o: { simple: boolean; inGroup: boolean; ai: boolean; scriptures: boolean }): MoreTile[] {
  const t: MoreTile[] = [];
  if (!o.simple) t.push("progress");
  t.push("plans");
  if (!o.simple || o.inGroup) t.push("groups");
  if (o.ai && !o.simple) t.push("ask");
  t.push("share", "themes");
  if (o.scriptures) t.push("articles", "lab");
  return t;
}

/**
 * Of those, the ones the More sheet gathers under its own "Explore" heading, in the order of the study pages' tabs
 * (section-tabs.tsx): Simple mode on Verses Across (my brother, hub af30dc19: one plain way to the three places to
 * explore). Advanced keeps them among the other tiles; Library Across has only Themes, so it stays a tile there.
 */
export function exploreTiles(o: { simple: boolean; scriptures: boolean }): MoreTile[] {
  return o.simple && o.scriptures ? ["articles", "lab", "themes"] : [];
}

/* ---------- a first chapter ---------- */

/** `label`: what the Start reading button says it opens ("Start reading · Al-Fatiha"). */
export type FirstPick = { work: string; book: string; chapter: number; label: string };
/**
 * "Start reading" for someone who has never opened a chapter (Verses Across): the tradition they chose in the home
 * page's Suggestions, else the browser's language, else the Gospel of John (a common first read).
 */
export function firstPick(chosen: string | undefined, language: string): FirstPick {
  const trad = chosen === "any" ? undefined : chosen; // ("Surprise me")
  const lang = (language || "").toLowerCase().split("-")[0];
  if (trad === "islam" || (!trad && ["ar", "ur", "fa", "ms", "id", "tr"].includes(lang))) return { work: "quran", book: "quran", chapter: 1, label: "Al-Fatiha" };
  if (trad === "east" || (!trad && ["hi", "ne", "mr", "gu", "ta", "te", "kn", "ml", "pa"].includes(lang))) return { work: "gita", book: "gita", chapter: 2, label: "Bhagavad Gita 2" };
  if (!trad && ["th", "si", "my", "km", "lo"].includes(lang)) return { work: "dhammapada", book: "dhp", chapter: 1, label: "Dhammapada 1" };
  if (!trad && lang === "he") return { work: "tanakh", book: "gen", chapter: 1, label: "Genesis 1" };
  return { work: "bible", book: "jhn", chapter: 1, label: "John 1" };
}

/* ---------- words ---------- */

/** The line under Home's title (the server's plain Home, src/app/page.tsx, and the app's, home-page.tsx). */
export const homeLine = (library: boolean, simple: boolean) =>
  library
    ? "Classic books, free to read: fiction, poetry, drama, children's books and more."
    : simple
      ? "The world's scriptures, in many languages."
      : "The world's scriptures side by side, in many languages.";
