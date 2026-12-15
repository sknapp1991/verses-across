/**
 * Book + chapter[:verse] typed as text ("John 3:16", "1 cor 13", "MN 10"): shared by the menu's search box and the
 * Search sheet, so both understand the same references.
 */
import { catalog } from "@/lib/catalog";
import { findRefs } from "@/lib/refs";
import { sideOfWork } from "@/lib/side";
import type { CatalogItem, Collection, Religion } from "@/lib/schema";

export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export type Hit = { religion: Religion; collection: Collection; item: CatalogItem };

export const ALL: Hit[] = catalog.religions
  .flatMap((religion) => religion.collections.flatMap((collection) => collection.items.map((item) => ({ religion, collection, item }))))
  // A book on several Literature / Fiction shelves is one search result (its first shelf).
  .filter((h, i, all) => !h.item.work || all.findIndex((x) => x.item.work === h.item.work && x.item.id === h.item.id) === i);

/** "john 3:16", "1 cor 13", "gen" → a jump target when the book is unambiguous. */
export function parseJump(q: string): { hit: Hit; chapter: number; verse?: string } | null {
  const m = /^(.+?)\s+(\d+)(?:\s*[:.]\s*(\d+))?$/.exec(q.trim());
  if (!m) return null;
  const name = norm(m[1]).replace(/\s+/g, " ");
  const avail = ALL.filter((h) => h.item.work && h.item.chapters && h.item.status !== "coming-soon");
  const exact = avail.filter((h) => norm(h.item.name) === name || h.item.id === name.replace(/\s/g, ""));
  const prefix = avail.filter((h) => norm(h.item.name).startsWith(name));
  // "joh 3:16" is John, not "John Splendid" on the Fiction shelf: scripture wins a shared prefix.
  const scripturePrefix = prefix.filter((h) => sideOfWork(h.item.work!) !== "library");
  const hit = exact[0] ?? (prefix.length === 1 ? prefix[0] : scripturePrefix.length === 1 ? scripturePrefix[0] : undefined);
  if (!hit) return null;
  const chapter = Number(m[2]);
  if (chapter < 1 || chapter > (hit.item.chapters ?? 0)) return null;
  return { hit, chapter, verse: m[3] };
}

/** "MN 10", "SN 12.2", "Surah 2:255", "Gita 2.47"… (the reference finder used for AI answers). */
export function refJump(q: string, preferWork: string): { hit: Hit; chapter: number; verse?: string } | null {
  const r = findRefs(q.trim(), preferWork)[0];
  if (!r || r.start > 0 || r.end < q.trim().length) return null;
  const hit = ALL.find((h) => h.item.work === r.ref.work && h.item.id === r.ref.book);
  return hit ? { hit, chapter: r.ref.chapter, verse: r.verse } : null;
}

/** Either matcher: the book and chapter (and verse) a query names, or null. */
export const findJump = (q: string, preferWork: string) => (q.trim() ? (parseJump(q) ?? refJump(q, preferWork)) : null);
