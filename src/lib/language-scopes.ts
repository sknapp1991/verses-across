/**
 * What each version covers and where "Start reading" opens, for the language pages (src/app/languages): read from
 * data/language-scopes.json, which scripts/build-language-scopes.mts writes from data/texts (src/lib/language-scope-server.ts).
 * No file reads here, so next build renders the pages from the catalog and this JSON alone.
 * Library books aren't in the file: one book each, nothing to say about it, opened at its first chapter.
 */
import scopes from "../../data/language-scopes.json";
import { booksOfWork, isLiteratureWork } from "./catalog";
import { bibleReach, type BibleReach, type LanguagePage, type Scope } from "./language-pages";
import type { Version } from "./schema";

/** [line, whole, partial (1/0), start book, start chapter] */
export type PackedScope = [string, Scope["whole"], 0 | 1, string | null, number];
export type StoredScope = Scope & { start: { book: string; chapter: number } | null };

export const packScope = (s: StoredScope): PackedScope => [s.line, s.whole, s.partial ? 1 : 0, s.start?.book ?? null, s.start?.chapter ?? 1];
const unpack = ([line, whole, partial, book, chapter]: PackedScope): StoredScope => ({ line, whole, partial: !!partial, start: book ? { book, chapter } : null });

const DATA = scopes as unknown as Record<string, PackedScope>;

/** A version's scope and start; a version missing from the file fails (the build, then the file must be rebuilt). */
export function versionScope(v: Pick<Version, "work" | "id">): StoredScope {
  if (isLiteratureWork(v.work)) {
    const b = booksOfWork(v.work)[0];
    return { line: "", whole: null, partial: false, start: b ? { book: b.id, chapter: 1 } : null };
  }
  const p = DATA[v.id];
  if (!p) throw new Error(`[language-scopes] ${v.id} is not in data/language-scopes.json: run npx tsx scripts/build-language-scopes.mts`);
  return unpack(p);
}

/** A language page's Bibles: how far the best one reaches (the title's "Bible" or "Bible portions") and its scope. */
export function bibleSummary(p: Pick<LanguagePage, "versions">): { reach: BibleReach; best: Scope | undefined } {
  const list = p.versions.filter((v) => v.work === "bible").map((v) => versionScope(v));
  const rank = (s: Scope) => (s.whole === "bible" ? 0 : s.whole === "nt" ? 1 : s.whole === "ot" ? 2 : 3);
  const best = [...list].sort((a, b) => rank(a) - rank(b))[0];
  return { reach: bibleReach(list), best };
}
