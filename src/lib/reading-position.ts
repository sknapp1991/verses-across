"use client";
/**
 * Where you were in each chapter (the first verse on screen), so switching tabs or coming back
 * later returns to the same spot. Kept in its own localStorage key, separate from settings so
 * scrolling never re-renders the app. Holds the 60 most recent chapters.
 */
import { sideOfWork } from "./catalog";
import { notePlaceVerse } from "./last-place";
import { SITE_SIDE } from "./site";

const KEY = "gs:pos:v1";
const MAX = 60;

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function savePosition(chapterKey: string, verse: string) {
  try {
    const all = read();
    delete all[chapterKey];
    all[chapterKey] = verse; // re-insert = most recent last
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX))) delete all[k];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  // the last place read (its verse too), for "Continue reading" here and on the other devices; this site's books only
  if (sideOfWork(chapterKey.split("/")[0]) === SITE_SIDE) notePlaceVerse(SITE_SIDE, chapterKey, verse);
}

export function getPosition(chapterKey: string): string | undefined {
  return read()[chapterKey];
}

const VISITS = "gs:visits:v1";
/** A chapter was opened (not only scrolled): remembered as the most recent, 40 kept. */
export function noteVisit(chapterKey: string) {
  try {
    const list = (JSON.parse(localStorage.getItem(VISITS) || "[]") as string[]).filter((k) => k !== chapterKey);
    list.unshift(chapterKey);
    localStorage.setItem(VISITS, JSON.stringify(list.slice(0, 40)));
  } catch {
    /* storage unavailable */
  }
}

/** The chapters read on this device, most recent first ("work/book/chapter"): those opened, then older reading places. */
export function recentChapters(): string[] {
  let visits: string[] = [];
  try {
    visits = JSON.parse(localStorage.getItem(VISITS) || "[]") as string[];
  } catch {
    /* storage unavailable */
  }
  return [...new Set([...visits, ...Object.keys(read()).reverse()])];
}
