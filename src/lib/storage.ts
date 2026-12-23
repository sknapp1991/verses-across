/**
 * Study data storage interface. Today: IndexedDB on the device (src/lib/study.ts).
 * Later it can be swapped for a cloud implementation (Supabase) without touching UI code.
 */
export type StudyKind = "highlight" | "favorite" | "later" | "note" | "studied";

/** A verse (or, for "studied", a whole chapter: verse omitted). */
export type StudyRef = { work: string; book: string; chapter: number; verse?: string };

export type StudyItem = StudyRef & {
  /** `${kind}:${work}/${book}/${chapter}` plus `:${verse}` for verse items. */
  id: string;
  kind: StudyKind;
  /** highlight colour id */
  color?: string;
  /** note text */
  text?: string;
  /** "studied": when it was studied again after the first time (re-reads), oldest first */
  again?: number[];
  /** "Studied again" times taken back (Undo last), so syncing with another device doesn't bring them back. */
  againUndone?: number[];
  /**
   * "studied": when it was ticked for a "Read in N days" plan after it was first studied (book-plan-progress.ts). Not
   * re-reads, so they add no "studied again" XP; joined across devices like `again` (times taken back go in againUndone).
   */
  planAt?: number[];
  createdAt: number;
  updatedAt: number;
};

export interface StudyBackend {
  getAll(): Promise<StudyItem[]>;
  put(item: StudyItem): Promise<void>;
  delete(id: string): Promise<void>;
}
