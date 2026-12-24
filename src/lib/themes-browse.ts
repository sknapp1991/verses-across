/**
 * Themes on the Study lab v3 layout (my brother, hub d8512f88: "Lets also update themes via a refresh";
 * docs/study-lab-design-v3.md 5.7): the plain logic behind the /themes word cloud and list, and the theme pages'
 * "next theme in this group". Plain data in, plain data out (no React): safe on the server, in the browser and in
 * scripts (scripts/test-themes-v3.mts). Safari 15.6: no Array.at, no lookbehind.
 */
import type { ThemeSummary } from "./themes";

/** The Themes painting (no new art: the trees study's "more trees" painting, threads tying many traditions together). */
export const THEMES_PAINTING = {
  src: "/lab-img/trees/more.webp",
  alt: "A great banyan tied with red threads, beside a seven-branched lampstand and a small evergreen in the snow",
};

/** "Love and mercy" -> "love-and-mercy" (the ?g= value of a group). */
export function groupSlug(group: string): string {
  return group
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The groups in the order their first theme appears (the build's curated order), with their ids. */
export function themeGroups(themes: readonly ThemeSummary[]): { id: string; label: string }[] {
  const seen = new Set<string>();
  const out: { id: string; label: string }[] = [];
  for (const t of themes) {
    if (seen.has(t.group)) continue;
    seen.add(t.group);
    out.push({ id: groupSlug(t.group), label: t.group });
  }
  return out;
}

/** What a theme's size in the cloud stands for: traditions (scripture themes) or books (Library themes). */
export const themeWeight = (t: ThemeSummary) => ((t.side ?? "scriptures") === "library" ? t.books : t.traditions);

/** "17 traditions · 8 books · 81 passages" (the books: the Library's that echo it; a Library theme: "21 books · 40 passages"). */
export function themeCounts(t: ThemeSummary): string {
  const lib = (t.side ?? "scriptures") === "library";
  const books = `${t.books} ${t.books === 1 ? "book" : "books"}`;
  const trs = `${t.traditions} ${t.traditions === 1 ? "tradition" : "traditions"}`;
  return `${lib ? books : t.books ? `${trs} · ${books}` : trs} · ${t.passages} ${t.passages === 1 ? "passage" : "passages"}`;
}

/** The cloud's five sizes, 0 (smallest) to 4, spread over the list's own range (all the same: the middle size). */
export function cloudSizes(themes: readonly ThemeSummary[]): Map<string, number> {
  const ws = themes.map(themeWeight);
  const lo = Math.min(...ws);
  const hi = Math.max(...ws);
  const out = new Map<string, number>();
  for (const t of themes) {
    const w = themeWeight(t);
    out.set(t.id, hi === lo ? 2 : Math.min(4, Math.floor(((w - lo) / (hi - lo)) * 5)));
  }
  return out;
}

/**
 * The next theme in the same group, in the list's order, going round to the group's first after its last (undefined
 * when the group has only this one). Only the same site's themes (`all` may hold both sides).
 */
export function nextInGroup(all: readonly ThemeSummary[], id: string): ThemeSummary | undefined {
  const me = all.filter((t) => t.id === id)[0];
  if (!me) return undefined;
  const side = me.side ?? "scriptures";
  const same = all.filter((t) => t.group === me.group && (t.side ?? "scriptures") === side);
  if (same.length < 2) return undefined;
  const i = same.indexOf(me);
  return same[(i + 1) % same.length];
}

export type ThemesView = "cloud" | "list";

/** ?view=list (the cloud is the default and isn't written). An unknown value is the cloud. */
export function readThemesView(search: string): ThemesView {
  return new URLSearchParams(search).get("view") === "list" ? "list" : "cloud";
}

/** The query string with ?view= set or removed; every other parameter (and a #hash) kept as written. */
export function writeThemesView(search: string, view: ThemesView): string {
  const h = search.indexOf("#");
  const hash = h >= 0 ? search.slice(h) : "";
  const query = (h >= 0 ? search.slice(0, h) : search).replace(/^\?/, "");
  const kept = query.split("&").filter((part) => part !== "" && part.split("=")[0] !== "view");
  if (view === "list") kept.push("view=list");
  return (kept.length ? `?${kept.join("&")}` : "") + hash;
}
