/**
 * Server-side data for pages rendered per request: which of this site's themes a chapter's verses (or a book's, or a
 * work's) are in, from /themes/refs.json, and which versions have a book, from /offline/index.json. Both files are
 * read once per server instance (src/lib/public-json-server.ts); when one can't be read, that part is left out.
 */
import index from "../../public/themes/index.json";
import { loadPublicJson } from "./public-json-server";
import { SITE_SIDE } from "./site";
import { chapterThemes, themesUnder, type ThemeRefs } from "./theme-titles";
import type { ThemeSummary } from "./themes";
import type { OfflineIndex } from "./landing";

const THEMES = (index as ThemeSummary[]).filter((t) => (t.side ?? "scriptures") === SITE_SIDE);
const ALLOWED = new Set(THEMES.map((t) => t.id));
const ORDER = THEMES.map((t) => t.id);
const nameOf = new Map(THEMES.map((t) => [t.id, t.name]));

export type ThemeLink = { id: string; name: string };
const links = (list: { id: string }[], max: number): ThemeLink[] => list.slice(0, max).map(({ id }) => ({ id, name: nameOf.get(id) ?? id }));

const refs = () => loadPublicJson<ThemeRefs>("/themes/refs.json");

/** The themes a chapter's verses are in, most verses first (the reader's "Appears in themes" line). */
export async function chapterThemeLinks(work: string, book: string, chapter: number, max = 6): Promise<ThemeLink[]> {
  const r = await refs();
  return r ? links(chapterThemes(r, `${work}/${book}/${chapter}`, ALLOWED, ORDER), max) : [];
}

/** The themes with passages from a work ("bible") or a book ("bible", "jhn"), most passages first. */
export async function themeLinksFor(work: string, book?: string, max = 8): Promise<ThemeLink[]> {
  const r = await refs();
  return r ? links(themesUnder(r, book ? `${work}/${book}/` : `${work}/`, ALLOWED, ORDER), max) : [];
}

/** The themes with passages from any of several works (a tradition's texts), most passages in all first. */
export async function themeLinksForWorks(works: readonly string[], max = 12): Promise<ThemeLink[]> {
  const r = await refs();
  if (!r) return [];
  const sum = new Map<string, number>();
  for (const w of works) for (const t of themesUnder(r, `${w}/`, ALLOWED, ORDER)) sum.set(t.id, (sum.get(t.id) ?? 0) + t.passages);
  const list = [...sum].sort((a, b) => b[1] - a[1] || ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])).map(([id]) => ({ id }));
  return links(list, max);
}

/** Which versions have which book files (null when it can't be read). */
export const loadOfflineIndex = () => loadPublicJson<OfflineIndex>("/offline/index.json");
