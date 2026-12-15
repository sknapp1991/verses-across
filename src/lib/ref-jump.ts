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
export function parseJump(q: string, preferWork?: string): { hit: Hit; chapter: number; verse?: string } | null {
  const m = /^(.+?)\s+(\d+)(?:\s*[:.]\s*(\d+))?$/.exec(q.trim());
  if (!m) return null;
  const name = norm(m[1]).replace(/\s+/g, " ");
  const avail = ALL.filter((h) => h.item.work && h.item.chapters && h.item.status !== "coming-soon");
  // "psalm 23" is Psalms (people say the singular): a name matches with or without its last "s"
  const same = (n: string) => n === name || n === `${name}s` || (n.endsWith("s") && n.slice(0, -1) === name);
  // The same book in several works (Psalms: Bible, Tanakh…): the one being read, then the Bible, then the first.
  const pick = (hs: Hit[]) => hs.find((h) => h.item.work === preferWork) ?? hs.find((h) => h.item.work === "bible") ?? hs[0];
  const exact = avail.filter((h) => same(norm(h.item.name)) || h.item.id === name.replace(/\s/g, ""));
  const prefix = avail.filter((h) => norm(h.item.name).startsWith(name));
  // "joh 3:16" is John, not "John Splendid" on the Fiction shelf: scripture wins a shared prefix.
  const scripturePrefix = prefix.filter((h) => sideOfWork(h.item.work!) !== "library");
  // A prefix shared only by the same book in several works ("ps" → Psalms in Bible and Tanakh) is still that book.
  const oneBook = scripturePrefix.length > 1 && scripturePrefix.every((h) => norm(h.item.name) === norm(scripturePrefix[0].item.name));
  // "ps 23" also starts "Psalms of Solomon": one match in the work being read (or the Bible) is still clear.
  const inOneWork = (hs: Hit[]) => {
    for (const w of [preferWork, "bible"]) {
      const inW = hs.filter((h) => h.item.work === w);
      if (inW.length === 1) return inW[0];
    }
    return undefined;
  };
  const hit = exact.length
    ? pick(exact)
    : prefix.length === 1
      ? prefix[0]
      : scripturePrefix.length === 1 || oneBook
        ? pick(scripturePrefix)
        : inOneWork(scripturePrefix);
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
export const findJump = (q: string, preferWork: string) => (q.trim() ? (parseJump(q, preferWork) ?? refJump(q, preferWork)) : null);
