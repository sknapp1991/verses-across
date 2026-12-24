/**
 * Where the reader last was, per site ("scriptures" on Verses Across, "library" on Library Across): the chapter
 * ("work/book/chapter"), the first verse on screen when known, and when (Dec 23, user test D1: "Continue reading" did
 * not follow from phone to laptop, because it came from this device's open tabs, which are not synced).
 *
 * Kept on the device in its own key and synced in an area of its own ("place", sync.ts), one entry per site, each
 * carrying its own time, so the newer place wins on every device and an older client passes it through untouched.
 * Recording one stamps the area but does not wake sync at once: reading moves the place often, and the next sync
 * (every few minutes while the page is open, and on leaving it) carries it.
 * last-read.ts reads it first, then the open tabs (a device from before, or a first visit with tabs only).
 */
import { setStamp } from "./stamps";

export type Place = { k: string; v?: string; at: number };
const KEY = "va-last-place:v1";
export const PLACE_AREA = "place";
const CHAPTER = /^[^/\s]{1,64}\/[^/\s]{1,64}\/[1-9][0-9]{0,3}$/;
const VERSE = /^\S{1,16}$/;

/** A place from storage or another device, or null when it isn't one (anything odd is dropped, never trusted). */
export function cleanPlace(x: unknown): Place | null {
  if (!x || typeof x !== "object") return null;
  const { k, v, at } = x as Record<string, unknown>;
  if (typeof k !== "string" || !CHAPTER.test(k) || typeof at !== "number" || !Number.isFinite(at) || at <= 0) return null;
  return typeof v === "string" && VERSE.test(v) ? { k, v, at } : { k, at };
}

/** A synced entry's own time (sync.ts stampFor), 0 when unreadable. */
export function placeTime(json: string): number {
  try {
    return cleanPlace(JSON.parse(json))?.at ?? 0;
  } catch {
    return 0;
  }
}

/** The places on this device, by site. */
export function readPlaces(): Record<string, Place> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    const out: Record<string, Place> = {};
    for (const [side, p] of Object.entries(raw ?? {})) {
      const c = cleanPlace(p);
      if (c) out[side] = c;
    }
    return out;
  } catch {
    return {};
  }
}

function write(all: Record<string, Place>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}

/**
 * The place after reading `k` (and verse `v`, when known) at `now`, or null when nothing changed. Its time is always
 * after the place it replaces, even when that one came from a device whose clock runs fast: otherwise a place stamped
 * an hour ahead would beat every later read for an hour, here and on every other device (Fable review, Dec 23).
 */
export function nextPlace(prev: Place | undefined, k: string, v: string | undefined, now: number): Place | null {
  if (!CHAPTER.test(k)) return null;
  const verse = v !== undefined && VERSE.test(v) ? v : undefined;
  if (prev?.k === k && (verse === undefined || prev.v === verse)) return null; // the same place (a reload is not a new one)
  const at = Math.max(now, (prev?.at ?? 0) + 1);
  const keep = verse ?? (prev?.k === k ? prev.v : undefined);
  return keep ? { k, v: keep, at } : { k, at };
}

function note(side: string, k: string, v: string | undefined, now: number) {
  const all = readPlaces();
  const p = nextPlace(all[side], k, v, now);
  if (!p) return;
  all[side] = p;
  write(all);
  setStamp(PLACE_AREA, p.at);
}

/** The reader opened a chapter on this site (tabs.tsx). */
export function notePlace(side: string, chapterKey: string, now = Date.now()) {
  note(side, chapterKey, undefined, now);
}

/**
 * The first verse on screen moved in a chapter of this site (reading-position.ts): that chapter and verse are the
 * place now, even when the place had moved elsewhere meanwhile (a newer place synced in while this chapter was open).
 */
export function notePlaceVerse(side: string, chapterKey: string, verse: string, now = Date.now()) {
  note(side, chapterKey, verse, now);
}

/**
 * Places from sync (side -> value): each kept when newer than this device's. Returns the ones taken, so sync can also
 * set the verse to come back to in that chapter.
 */
export function setPlacesFromSync(theirs: Record<string, unknown>): Place[] {
  const all = readPlaces();
  const taken: Place[] = [];
  for (const [side, x] of Object.entries(theirs)) {
    const p = cleanPlace(x);
    if (!p || (all[side] && all[side].at >= p.at)) continue;
    all[side] = p;
    taken.push(p);
  }
  if (taken.length) write(all);
  return taken;
}
