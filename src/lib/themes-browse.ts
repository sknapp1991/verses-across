/**
 * Themes on the Study lab v3 layout (my brother, hub d8512f88: "Lets also update themes via a refresh";
 * docs/study-lab-design-v3.md 5.7): the plain logic behind the /themes word cloud and list, and the theme pages'
 * "next theme in this group". Plain data in, plain data out (no React): safe on the server, in the browser and in
 * scripts (scripts/test-themes-v3.mts). Safari 15.6: no Array.at, no lookbehind.
 */
import { findJump } from "./ref-jump";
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

/** ?view=list or ?view=cloud; null when the address doesn't say (then the screen's width does). */
export function readThemesView(search: string): ThemesView | null {
  const v = new URLSearchParams(search).get("view");
  return v === "list" || v === "cloud" ? v : null;
}

/**
 * The query string with ?view= set or removed; every other parameter (and a #hash) kept as written. The list is always
 * written; the cloud only on a phone, where it isn't the default.
 */
export function writeThemesView(search: string, view: ThemesView, phone = false): string {
  const h = search.indexOf("#");
  const hash = h >= 0 ? search.slice(h) : "";
  const query = (h >= 0 ? search.slice(0, h) : search).replace(/^\?/, "");
  const kept = query.split("&").filter((part) => part !== "" && part.split("=")[0] !== "view");
  if (view === "list" || phone) kept.push(`view=${view}`);
  return (kept.length ? `?${kept.join("&")}` : "") + hash;
}

/**
 * The chapter a typed reference names ("John 15", "MN 10"), and whether the book has it: "MN 999" is MN with no such
 * chapter (`exists` false). Null when no book and chapter can be made out.
 */
export function findChapter(text: string) {
  const q = text.trim();
  const has = (chapter: number, chapters = 0) => chapter >= 1 && chapter <= chapters;
  const hit = findJump(q, "bible");
  if (hit && has(hit.chapter, hit.hit.item.chapters)) return { item: hit.hit.item, chapter: hit.chapter, exists: true };
  // the same words with 1 for the number: if that's a chapter, only the number was wrong ("SN 12.999", "John 99:3")
  for (const re of [/(\d+)$/, /(\d+)\s*:\s*\d+$/]) {
    const m = re.exec(q);
    const one = m && findJump(`${q.slice(0, m.index)}1`, "bible");
    if (m && one && !has(Number(m[1]), one.hit.item.chapters)) return { item: one.hit.item, chapter: Number(m[1]), exists: false };
  }
  return null;
}

/**
 * Round 3 (my brother, hub d8512f88: "make headers stand out more... some color, flair, maybe tiny graphics"): each
 * group's colour, one of the site's tradition tones (globals.css --t-*; each has a -soft and an -on, and every palette,
 * dark and light, has its own), set with data-thg (the "Themes" block in globals.css). Groups not listed take one by
 * their place in the list.
 */
export const GROUP_TONES: Record<string, string> = {
  // scriptures
  "love-and-mercy": "wine",
  "right-and-wrong": "blue",
  "life-and-death": "violet",
  "god-and-the-world": "ochre",
  "the-spiritual-life": "sky",
  "wisdom-and-knowledge": "olive",
  "people-together": "orange",
  "images-and-symbols": "magenta",
  // Library
  "growing-up": "green",
  "love-and-family": "wine",
  adventure: "sky",
  "crime-and-justice": "slate",
  society: "orange",
  "ideas-and-imagination": "violet",
  "dark-and-strange": "magenta",
  "the-inner-life": "blue",
};
const SPARE_TONES = ["wine", "blue", "green", "orange", "violet", "ochre", "sky", "olive", "magenta", "slate"];
/** A group's tone (its slug, or its label), for data-thg. */
export function groupTone(group: string, i = 0): string {
  const id = groupSlug(group);
  return GROUP_TONES[id] ?? SPARE_TONES[i % SPARE_TONES.length];
}

type Named = { id: string; name: string };
/**
 * The way on at a theme page's foot without saying anything twice (my brother: "at bottom related themes, prevent any
 * duplicates of text or buttons"): "next" goes when it is the next in the group (its pill says it), "previous" when it
 * is that too, and Related themes leaves out all three and any repeat, then keeps `k`.
 */
export function themeWayOn(related: readonly Named[], prev?: Named, next?: Named, nextGroup?: Named, k = 5) {
  const nx = next && nextGroup && next.id === nextGroup.id ? undefined : next;
  const pv = prev && nextGroup && prev.id === nextGroup.id ? undefined : prev;
  const used = new Set<string>();
  const names = new Set<string>();
  for (const x of [pv, nx, nextGroup]) {
    if (!x) continue;
    used.add(x.id);
    names.add(x.name.toLowerCase());
  }
  const out: Named[] = [];
  for (const r of related) {
    if (out.length >= k) break;
    if (used.has(r.id) || names.has(r.name.toLowerCase())) continue;
    used.add(r.id);
    names.add(r.name.toLowerCase());
    out.push(r);
  }
  return { related: out, prev: pv, next: nx, nextGroup };
}
