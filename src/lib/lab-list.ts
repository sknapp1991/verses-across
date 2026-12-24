/**
 * The Study lab's shared list logic (Study lab v3, docs/study-lab-design-v3.md "ItemBrowser"): many items (Pop culture's
 * 95 sayings, Echoes' 500 quotations, 67 themes) shown in groups and pages instead of one long scroll.
 * Plain data in, plain data out: safe on the server, in the browser and in scripts (scripts/test-lab-list.mts).
 * Safari 15.6: no Array.prototype.at, no lookbehind, no structuredClone.
 */

export type ListGroup = { id: string; label: string; note?: string };

/** "All" is a group id of its own: every item, grouped into its groups' previews. */
export const ALL = "all";
/** Items whose group isn't listed: shown (and counted) under "Other". */
export const OTHER = "other";

/** Lower case, accents off, curly quotes straight, runs of space as one: what a search compares. */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const EDGES = /^["'.,;:!?()\[\]\u2026\u2013\u2014-]+|["'.,;:!?()\[\]\u2026\u2013\u2014-]+$/g;

/** The items whose text has every word of the query (in any order); an empty query keeps them all. */
export function filterItems<T>(items: readonly T[], query: string, text: (item: T) => string): T[] {
  // punctuation around a word doesn't count (a pasted "quoted saying", "eye, a tooth"); inside it does ("3:16")
  const words = fold(query)
    .split(" ")
    .map((w) => w.replace(EDGES, ""))
    .filter(Boolean);
  if (!words.length) return items.slice();
  return items.filter((it) => {
    const t = fold(text(it));
    return words.every((w) => t.indexOf(w) >= 0);
  });
}

/**
 * The items of each group, in the groups' order (a group with none is left out unless `keepEmpty`); items whose group
 * isn't listed go last, under "Other".
 */
export function groupItems<T>(items: readonly T[], groups: readonly ListGroup[], groupOf: (item: T) => string, keepEmpty = false): { group: ListGroup; items: T[] }[] {
  const by = new Map<string, T[]>();
  for (const g of groups) by.set(g.id, []);
  const other: T[] = [];
  for (const it of items) {
    const list = by.get(groupOf(it));
    if (list) list.push(it);
    else other.push(it);
  }
  const out = groups.map((g) => ({ group: g, items: by.get(g.id) ?? [] })).filter((x) => keepEmpty || x.items.length > 0);
  if (other.length) out.push({ group: { id: OTHER, label: "Other" }, items: other });
  return out;
}

/** How many of each group (for the group chips' counts), with "all" for the total. */
export function groupCounts<T>(items: readonly T[], groupOf: (item: T) => string): Record<string, number> {
  // (no prototype: a group called "constructor" or "toString" counts from 0 like any other)
  const c: Record<string, number> = Object.create(null) as Record<string, number>;
  c[ALL] = items.length;
  for (const it of items) {
    const g = groupOf(it);
    c[g] = (c[g] ?? 0) + 1;
  }
  return c;
}

/** The number of pages for n items (at least 1, so an empty list still has its one page with its empty message). */
export function pageCount(n: number, size: number): number {
  return Math.max(1, Math.ceil(n / Math.max(1, size)));
}

/** A page number brought inside 1..pages (bad input: page 1). */
export function clampPage(page: number, pages: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(1, Math.floor(page)), Math.max(1, pages));
}

/** One page of the items (1-based), with where it starts and ends for "Showing 13–24 of 95". */
export function pageOf<T>(items: readonly T[], page: number, size: number): { items: T[]; page: number; pages: number; from: number; to: number; total: number } {
  const pages = pageCount(items.length, size);
  const p = clampPage(page, pages);
  const start = (p - 1) * size;
  const slice = items.slice(start, start + size);
  return { items: slice, page: p, pages, from: slice.length ? start + 1 : 0, to: start + slice.length, total: items.length };
}

/**
 * The page buttons to show: always the first and last, the current one and one each side, with gaps as null
 * (1 … 4 5 6 … 12). At most 7 entries, so the row fits a phone.
 */
export function pageButtons(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const p = clampPage(page, pages);
  let lo = Math.max(2, p - 1);
  let hi = Math.min(pages - 1, p + 1);
  // keep five numbers in the middle band near either end (1 2 3 4 5 … 12)
  if (p <= 3) hi = 5;
  if (p >= pages - 2) lo = pages - 4;
  const out: (number | null)[] = [1];
  if (lo > 2) out.push(null);
  for (let i = lo; i <= hi; i++) out.push(i);
  if (hi < pages - 1) out.push(null);
  out.push(pages);
  return out;
}

/**
 * The page buttons for a phone: the first, the current and the last, with gaps as null (1 … 4 … 12), all of them when
 * there are 5 or fewer. At most 5 entries, so with ‹ and › the row stays one line at 390px with 44px buttons.
 */
export function phonePageButtons(page: number, pages: number): (number | null)[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const p = clampPage(page, pages);
  const out: (number | null)[] = [1];
  if (p > 2) out.push(null);
  if (p !== 1 && p !== pages) out.push(p);
  if (p < pages - 1) out.push(null);
  out.push(pages);
  return out;
}

/**
 * Reading ?g= (group) and ?p= (page) from a query string, for lists that keep their place in the address. An unknown
 * group falls back to `fallback`; the page is clamped later, once the list is known.
 */
export function readListParams(search: string, groupIds: readonly string[], fallback: string = ALL): { group: string; page: number } {
  const q = new URLSearchParams(search);
  const g = q.get("g") ?? "";
  const p = Number(q.get("p") ?? "1");
  return { group: g === ALL || groupIds.indexOf(g) >= 0 ? g : fallback, page: Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1 };
}

/**
 * The query string with ?g= and ?p= set (p=1 and the default group are left out). Every other parameter is kept
 * exactly as it was written (no re-encoding: ?v=bible/isa/7:14 stays readable), and a #hash on the end is kept.
 * `search` may start with "?" or not, and may carry the hash ("?tab=x#dd-t2").
 */
export function writeListParams(search: string, group: string, page: number, fallback: string = ALL): string {
  const h = search.indexOf("#");
  const hash = h >= 0 ? search.slice(h) : "";
  const query = (h >= 0 ? search.slice(0, h) : search).replace(/^\?/, "");
  const keyOf = (part: string) => {
    const k = part.split("=")[0].replace(/\+/g, " ");
    try {
      return decodeURIComponent(k);
    } catch {
      return k;
    }
  };
  const kept = query.split("&").filter((part) => part !== "" && keyOf(part) !== "g" && keyOf(part) !== "p");
  if (group !== fallback) kept.push(`g=${encodeURIComponent(group)}`);
  if (page > 1) kept.push(`p=${Math.floor(page)}`);
  return (kept.length ? `?${kept.join("&")}` : "") + hash;
}
