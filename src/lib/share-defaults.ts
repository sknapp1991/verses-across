/**
 * What a member shares with a study group, and its defaults (Dec 22, docs/psychology-for-people-and-ai.md rec. 7: no
 * comparison by default with strangers). No imports, so scripts/test-share-defaults can check it.
 * - `progress`: streak (unless the streak is Hidden), time this week and the scorecard (level, badges and totals).
 * - `book` (Dec 22): chapters of the group's books studied and heard. Older groups lack it: it follows `progress`,
 *   so a member who had switched progress off still shares nothing.
 * - `reading`: the chapter open now; `badges`: badges the team gave (on unless switched off).
 * - `chosen` (Dec 22): the member has set `progress` or `book` themselves. `quietNote`: show the one-time note
 *   explaining why an open group's sharing was turned down.
 */
export type Share = { progress: boolean; reading: boolean; badges?: boolean; book?: boolean; chosen?: boolean; quietNote?: boolean };

/** A private group (made here, or joined with a code from someone you know): as before, progress shared. */
export const familyShare = (): Share => ({ progress: true, reading: false });
/** An open group (from the directory, or made to be listed): only the name and the group's book, to begin with. */
export const openShare = (): Share => ({ progress: false, book: true, reading: false });

/** Whether the group's book progress is shared. */
export const sharesBook = (s: Share): boolean => (typeof s.book === "boolean" ? s.book : s.progress);

/**
 * An existing member of an open group who never chose: their streak, time and scorecard stop being shared (the book's
 * progress stays), with a one-time note. Null when there's nothing to change.
 */
export function quietForOpen(s: Share): Share | null {
  if (s.chosen || !s.progress) return null;
  return { ...s, progress: false, book: sharesBook(s), quietNote: true };
}

/**
 * The member changed a share switch themselves. Choosing what progress to share (progress or book) stands from then on
 * and the note has done its job; the other switches (reading, badges) don't count as a choice about comparing.
 */
export const chose = (s: Share, patch: Partial<Share>): Share => {
  const next: Share = { ...s, ...patch };
  if ("progress" in patch || "book" in patch) {
    next.chosen = true;
    delete next.quietNote;
  }
  return next;
};
