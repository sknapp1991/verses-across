/**
 * The optional reflection at the end of a chapter (Dec 22, docs/psychology-for-people-and-ai.md rec. 8): one gentle
 * question and a private note. One small list for every tradition and the Library alike: nothing here assumes a faith,
 * a god, a person in the passage or a lesson to draw. The note itself is the chapter's own note in study.ts (kind
 * "note", no verse), so it shows in My Study's Notes and syncs like every other note; the question isn't stored.
 */

export const REFLECTION_QUESTIONS = [
  "What line or moment stayed with you?",
  "Was anything here puzzling, hard or surprising?",
  "Is there a word or phrase you'd like to carry with you today?",
  "What picture or image stood out to you?",
  "Did anything here connect with something in your own life?",
  "What question would you like to ask about this, and who would you ask?",
  "If you put this in one sentence of your own, what would it be?",
  "What would you like to understand better here?",
] as const;

/** The question a chapter opens on: the same each time for that chapter (no flicker, nothing random), varied across chapters. */
export function reflectionQuestion(chapterKey: string, step = 0): string {
  let h = 0;
  for (let i = 0; i < chapterKey.length; i++) h = (h * 31 + chapterKey.charCodeAt(i)) | 0;
  const n = REFLECTION_QUESTIONS.length;
  return REFLECTION_QUESTIONS[(((h % n) + n + step) % n + n) % n];
}

/**
 * The note box keeps its own copy (`note`, null = showing the saved note) only while the reader is typing. `typed`: a
 * key was pressed since the last save. Save only then, so a change from elsewhere (Ask AI's "Save as note", a sync from
 * another device) is never overwritten by a stale copy; and with nothing typed, a saved note that changed elsewhere
 * replaces the copy (resync). A save that only trimmed spaces isn't a change (no resync mid-word).
 */
export const reflectionSaveDue = (typed: boolean, note: string | null, saved: string) => typed && note !== null && note.trim() !== saved;
export const reflectionResync = (typed: boolean, note: string | null, saved: string) => !typed && note !== null && note.trim() !== saved;
