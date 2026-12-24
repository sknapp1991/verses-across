"use client";
/**
 * Where this reader left off on this site (Verses Across: the scriptures; Library Across: the books): the last place
 * read, on this device or (with sync on) another one (last-place.ts, Dec 23), else the most recent tab of a book on
 * this site, from the settings saved on this device. Null for a first visit.
 * Used by "/" (returning readers go straight back there) and the home page's "Continue reading" tile.
 */
import { sideOfWork, type BookRef } from "./catalog";
import { readPlaces } from "./last-place";
import { getSettings } from "./settings";
import { SITE_SIDE } from "./site";
import { isBookTab } from "./tab-kinds";

export function lastRead(): BookRef | null {
  const s = getSettings();
  // (books only: an article or Study lab tab is not a place in a book; tab-kinds.ts)
  const onThisSite = (t: string) => isBookTab(t) && sideOfWork(t.split("/")[0]) === SITE_SIDE;
  const place = readPlaces()[SITE_SIDE]?.k;
  if (place && onThisSite(place)) {
    const [work, book, ch] = place.split("/");
    return { work, book, chapter: Number(ch) };
  }
  const recent = s.tabsRecent.find((r) => s.tabs.some((t) => t.startsWith(`${r}/`) && onThisSite(t)));
  const tab = s.tabs.find((t) => recent && t.startsWith(`${recent}/`) && onThisSite(t)) ?? [...s.tabs].reverse().find(onThisSite);
  if (!tab) return null;
  const [work, book, ch] = tab.split("/");
  return work && book && Number(ch) > 0 ? { work, book, chapter: Number(ch) } : null;
}
