"use client";
/**
 * An optional reflection at the end of a chapter (Dec 22, docs/psychology-for-people-and-ai.md rec. 8): one gentle
 * question and a private note. Closed until the reader taps it, never opened for them, no reminders or streak pressure (it counts as a note like any other).
 * The note is the chapter's own note in study.ts (the same notes system as verse notes: My Study > Notes, sync,
 * backup), so nothing new is stored. A chapter note already there (written here earlier, or saved from Ask AI) shows
 * as "Your note on …", not as an answer to a question. Questions: src/lib/reflection.ts, one list for all.
 * Simple mode: the same quiet line and one question (no "Another question").
 */
import { useEffect, useId, useRef, useState } from "react";
import type { BookRef } from "@/lib/catalog";
import { useMode } from "@/lib/mode";
import { reflectionQuestion, reflectionResync, reflectionSaveDue } from "@/lib/reflection";
import { itemId, saveNote, useStudy, type StudyRef } from "@/lib/study";

export function ChapterReflection({ bookRef, title }: { bookRef: BookRef; title: string }) {
  const { simple } = useMode();
  const { ready, items } = useStudy();
  const r: StudyRef = { work: bookRef.work, book: bookRef.book, chapter: bookRef.chapter };
  const key = `${r.work}/${r.book}/${r.chapter}`;
  const saved = items.get(itemId("note", r))?.text ?? "";
  // asked: the reader opened the reflection on this visit (the question shows); else a saved note shows as their note
  const [asked, setAsked] = useState(false);
  const [note, setNote] = useState<string | null>(null); // the box's own copy while typing; null = the saved note
  const [step, setStep] = useState(0);
  const typed = useRef(false); // a key pressed since the last save (only then is anything saved: no stale overwrites)
  const boxId = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const text = note ?? saved;
  const dirty = note !== null && note.trim() !== saved; // (for the "Saving…" line only)

  const latest = useRef({ note, saved, r });
  useEffect(() => {
    latest.current = { note, saved, r };
  });
  const save = () => {
    const l = latest.current;
    if (!reflectionSaveDue(typed.current, l.note, l.saved)) return;
    typed.current = false;
    saveNote(l.r, l.note!);
  };
  // saves 600 ms after the last key, on blur, and when the chapter changes
  useEffect(() => {
    if (note === null) return;
    const t = setTimeout(save, 600);
    return () => clearTimeout(t);
    // (save reads the latest values from the ref)
  }, [note]);
  useEffect(() => () => save(), []);
  // the saved note changed elsewhere (Ask AI, another device) while nothing is typed here: show that one
  useEffect(() => {
    if (reflectionResync(typed.current, note, saved)) setNote(null);
  }, [saved, note]);

  if (!ready) return null;
  if (!asked && !saved && note === null)
    return (
      <div className="mx-auto max-w-3xl px-4 pt-3 text-center md:px-8">
        <button
          type="button"
          onClick={() => {
            setAsked(true);
            requestAnimationFrame(() => box.current?.focus());
          }}
          className="min-h-11 rounded-lg px-3 text-sm text-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Reflect on {title} <span className="text-faint">(optional)</span>
        </button>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl px-4 pt-3 md:px-8">
      <div className="space-y-2 rounded-xl border border-line bg-raised/40 p-3">
        {asked ? (
          <label htmlFor={boxId} className="block font-serif text-base text-ink">
            {reflectionQuestion(key, step)}
          </label>
        ) : (
          <label htmlFor={boxId} className="block text-xs font-semibold uppercase tracking-wide text-faint">
            Your note on {title}
          </label>
        )}
        <textarea
          id={boxId}
          ref={box}
          value={text}
          onChange={(e) => {
            typed.current = true;
            setNote(e.target.value);
          }}
          onBlur={save}
          rows={3}
          placeholder={asked ? "A few words, or nothing at all…" : "Write a note on this chapter…"}
          className="block w-full resize-y rounded-lg border border-line bg-panel px-3 py-2 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span aria-live="polite">
            {dirty ? "Saving…" : saved ? "Saved. Only you can see it; it's in My Study's Notes." : "Private: only you can see it."}
          </span>
          <span className="flex gap-1">
            {asked && !simple && (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="min-h-9 rounded-md px-2 hover:bg-raised hover:text-ink">
                Another question
              </button>
            )}
            {asked && !saved && !text.trim() && (
              <button
                type="button"
                onClick={() => {
                  typed.current = false;
                  setAsked(false);
                  setNote(null);
                }}
                className="min-h-9 rounded-md px-2 hover:bg-raised hover:text-ink"
              >
                Close
              </button>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
