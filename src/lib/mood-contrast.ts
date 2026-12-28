/**
 * Book mood against a Custom look (components/book-mood.tsx useMoodKeep). scripts/book-art/palette.py checks every
 * book's colours against the preset looks in globals.css, but a Custom look's colours are the reader's own, set inline
 * on <html> (theme-script.ts), so they are checked here, in the browser, with the same WCAG 2 formula (oklch.ts
 * contrast). Any pair under 4.5 keeps the look's own colour for that part: "accent" (links, buttons, the chapter
 * title) or "soft" (tinted backgrounds). The painting and the faint backdrop stay. Pure: scripts/test-book-mood.mts.
 */
import { contrast } from "./oklch";

export const MOOD_MIN = 4.5;

/** "#abc", "#aabbcc" or "rgb(r, g, b)" / "rgb(r g b)" as "#rrggbb"; anything else (a var(), a name, empty) null. */
export function parseColour(v: string | null | undefined): string | null {
  const t = (v ?? "").trim().toLowerCase();
  let m = /^#([0-9a-f]{6})$/.exec(t);
  if (m) return `#${m[1]}`;
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(t);
  if (m) return `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}`;
  const r = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/.exec(t);
  if (r) {
    if (r[4] !== undefined && !/^(1|1\.0+|100%)$/.test(r[4])) return null; // (see-through: what's under it is unknown)
    const n = [r[1], r[2], r[3]].map(Number);
    if (n.some((x) => x > 255)) return null;
    return `#${n.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
  }
  return null;
}

/** One mode's book colours (book-art.json light or dark): `backdrop` is the wash's strength (0-1). */
export type MoodColours = { accent: string; soft: string; ink: string; backdrop?: number };
/** The look's own colours, as read from <html> (--paper, --panel, ..., --accent-text, --accent-soft); missing ones are skipped. */
export type PageColours = { paper?: string; panel?: string; raised?: string; ink?: string; muted?: string; faint?: string; accentText?: string; accentSoft?: string };
export type MoodKeep = "accent" | "soft" | "back";

/** `a` over `b` at strength `k` (0-1), as #rrggbb. */
export function mixHex(a: string, b: string, k: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) * k + ch(b, i) * (1 - k)).toString(16).padStart(2, "0")).join("")}`;
}

/** Text colour `t` reads on `bg`: 4.5, or for a colour already under 4.5 on the look's own page, no worse than there. */
const reads = (t: string, bg: string, paper: string) => contrast(t, bg) >= Math.min(MOOD_MIN, contrast(t, paper));

/**
 * Which parts keep the look's own colour, the same pairs palette.py checks for the preset looks:
 *  - the book's accent (links, titles, buttons) on the page, cards, raised surfaces and the book's tint, and its label
 *    colour on it;
 *  - page text (ink, grey, faint) on the book's tint;
 *  - text and the accent in use over the backdrop's wash (its strength over the page, as black or white, whichever is
 *    worse: the painting's own colours aren't known here) → "back" (no wash).
 * One part kept mixes the two: the look's accent text on the book's tint ("accent" kept), or the book's accent on the
 * look's tint ("soft" kept); a mix that fails keeps both. No readable page colour: everything kept.
 */
export function moodKeeps(mood: MoodColours, page: PageColours): MoodKeep[] {
  const paper = parseColour(page.paper);
  if (!paper) return ["accent", "soft", "back"];
  const accent = parseColour(mood.accent);
  const label = parseColour(mood.ink);
  const soft = parseColour(mood.soft);
  const lookText = parseColour(page.accentText);
  const lookSoft = parseColour(page.accentSoft);
  const grounds = [paper, parseColour(page.panel), parseColour(page.raised)].filter((x): x is string => !!x);
  const texts = [page.ink, page.muted, page.faint].map(parseColour).filter((x): x is string => !!x);
  const accentOk = !!accent && !!label && contrast(label, accent) >= MOOD_MIN && grounds.every((g) => contrast(accent, g) >= MOOD_MIN);
  const softOk = !!soft && texts.length > 0 && texts.every((x) => reads(x, soft, paper));
  let keep: MoodKeep[];
  if (accentOk && softOk && contrast(accent!, soft!) >= MOOD_MIN) keep = [];
  else if (!accentOk && softOk && !!lookText && contrast(lookText, soft!) >= MOOD_MIN) keep = ["accent"];
  else if (accentOk && !softOk && !!lookSoft && contrast(accent!, lookSoft) >= MOOD_MIN) keep = ["soft"];
  else keep = ["accent", "soft"];
  // the wash: every text colour, and the accent text in use, over the worst the wash could be
  const k = typeof mood.backdrop === "number" && mood.backdrop > 0 ? Math.min(mood.backdrop, 1) : 0;
  if (k > 0) {
    const shown = keep.includes("accent") ? lookText : accent;
    const washes = [mixHex("#000000", paper, k), mixHex("#ffffff", paper, k)];
    const over = [...texts, ...(shown ? [shown] : [])];
    if (!shown || over.some((x) => washes.some((w) => !reads(x, w, paper)))) keep.push("back");
  }
  return keep;
}
