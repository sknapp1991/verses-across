"use client";
/**
 * Commentary (ROADMAP ST3): what the classic commentators say on the tapped verse, or on its whole chapter. Opened from
 * a verse's menu ("Commentary"; in Simple mode "What do commentators say?"); a panel in the side dock, a sheet on a
 * phone. Loaded only when it first opens (app-shell.tsx, next/dynamic), so it adds nothing to a chapter's first paint.
 * Picker: the commentaries that cover the book (src/lib/commentary.ts: Adam Clarke and Albert Barnes; Matthew Henry
 * and JFB once CCEL says yes), each with its author, date and credit. Notes may overlap (Barnes's "Verses 1-12" and
 * "Verse 3"): every note that covers the verse shows. "See on Gen 25:8 (note)" cross-notes open that note here, with a
 * Back button; other references open in the reader. Data: one chapter at a time from /api/commentary.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { chapterTitle, findBook, readHref } from "@/lib/catalog";
import {
  chapterOverview,
  commentariesFor,
  hasIntro,
  loadChapterNotes,
  loadIntro,
  MISSING,
  noteCovers,
  noteNeighbours,
  notesForVerse,
  versesLabel,
  type CommentaryInfo,
  type CommentaryNote,
} from "@/lib/commentary";
import { noteSegments } from "@/lib/commentary-refs";
import { useCommentaryRef, type CommentaryRef } from "@/lib/commentary-store";
import { closePanel } from "@/lib/ui-store";
import { useSettings } from "@/lib/settings";
import { ChatIcon, NextIcon, PrevIcon } from "./icons";
import { PanelHeader } from "./panel-header";
import { SheetChevron } from "./snap-sheet";

type Place = { book: string; chapter: number; verse: number };
type View = "verse" | "chapter";

const PICK_KEY = "va-commentary:v1";
function readPrefs(): { id?: string; view?: View } {
  try {
    return JSON.parse(localStorage.getItem(PICK_KEY) ?? "{}") as { id?: string; view?: View };
  } catch {
    return {};
  }
}
function savePrefs(p: { id?: string; view?: View }) {
  try {
    localStorage.setItem(PICK_KEY, JSON.stringify({ ...readPrefs(), ...p }));
  } catch {
    /* private mode: not remembered */
  }
}

const chaptersOf = (book: string) => findBook("bible", book)?.chapters;
const placeLabel = (p: Place) => `${chapterTitle(findBook("bible", p.book), p.chapter, p.book)}:${p.verse}`;

/** `phone`: the docked two-position sheet (snap-sheet.tsx), where `peek` is its low title bar. */
export function CommentaryPanel({ phone = false, peek = false, onToggle }: { phone?: boolean; peek?: boolean; onToggle?: () => void } = {}) {
  const r = useCommentaryRef();
  const label = r ? `${chapterTitle(findBook(r.work, r.book), r.chapter, r.book)}:${r.verse}` : "";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader
        icon={<ChatIcon width={18} height={18} />}
        title={phone && peek && !r ? "Tap a verse, then Commentary" : "Commentary"}
        extra={label || undefined}
        action={phone && onToggle ? <SheetChevron peek={peek} onToggle={onToggle} noun="commentary" /> : undefined}
        onClose={() => closePanel("commentary")}
        closeLabel="Close Commentary"
        className={phone ? "pt-3" : ""}
      />
      {r ? (
        <Body key={`${r.work}/${r.book}/${r.chapter}:${r.verse}`} start={r} />
      ) : (
        <p className="px-3 py-3 text-sm text-muted">Tap a verse of the Bible, then &ldquo;Commentary&rdquo;, to see what classic commentators wrote on it.</p>
      )}
    </div>
  );
}

function Body({ start }: { start: CommentaryRef }) {
  const simple = useSettings().uiMode === "simple";
  // Places opened from "see on …" cross-notes; the last one shows, Back goes to the one before.
  const [trail, setTrail] = useState<Place[]>([{ book: start.book, chapter: start.chapter, verse: parseInt(start.verse, 10) || 1 }]);
  const at = trail[trail.length - 1];
  const choices = useMemo(() => commentariesFor(start.work, at.book), [start.work, at.book]);
  const [prefs, setPrefs] = useState<{ id?: string; view?: View }>({});
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's choice is only readable after hydration
    setPrefs(readPrefs());
  }, []);
  const c = choices.find((x) => x.id === prefs.id) ?? choices[0];
  const view: View = prefs.view ?? "verse";
  const choose = (p: { id?: string; view?: View }) => {
    setPrefs((x) => ({ ...x, ...p }));
    savePrefs(p);
  };

  const key = c ? `${c.id}/${at.book}/${at.chapter}` : "";
  const [data, setData] = useState<{ key: string; notes: CommentaryNote[] | typeof MISSING | null } | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!c) return;
    let live = true;
    void loadChapterNotes(c, at.book, at.chapter).then((notes) => {
      if (live) setData({ key, notes });
    });
    return () => {
      live = false;
    };
  }, [key, retry]); // eslint-disable-line react-hooks/exhaustive-deps
  const got = data?.key === key ? data.notes : undefined;
  const notes = got === MISSING ? null : got;

  const box = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement | null>(null);
  // The whole chapter: scroll to the verse's first note; one verse: back to the top.
  useEffect(() => {
    const b = box.current;
    if (!b || !notes) return;
    const el = view === "chapter" ? mark.current : null;
    b.scrollTop = el ? b.scrollTop + el.getBoundingClientRect().top - b.getBoundingClientRect().top - 8 : 0;
  }, [notes, view, at.verse]);

  const go = (p: Place) => setTrail((t) => [...t.slice(0, -1), p]);
  const jump = (p: Place) => setTrail((t) => [...t, p]);
  const back = () => setTrail((t) => (t.length > 1 ? t.slice(0, -1) : t));
  const book = findBook("bible", at.book);
  const lastChapter = book?.chapters ?? 1;

  if (!c)
    return (
      <div className="px-3 py-3 text-sm text-muted">
        <p>No commentary covers this book yet. The commentaries here are on the Old and New Testaments.</p>
      </div>
    );

  const forVerse = notes ? notesForVerse(notes, at.verse) : [];
  const overview = notes ? chapterOverview(notes) : undefined;
  const { prev, next } = notes ? noteNeighbours(notes, at.verse) : {};
  const seg = "min-h-9 flex-1 rounded-lg px-2 text-sm";
  const navBtn = "flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-raised disabled:opacity-40";
  const verseNotes = notes ? notes.filter((n) => n.verses) : [];
  const firstHere = verseNotes.findIndex((n) => noteCovers(n, at.verse));

  return (
    <>
      <div ref={box} data-sheet-list className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3 text-sm">
        {trail.length > 1 && (
          <button type="button" onClick={back} className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-raised">
            <PrevIcon width={14} height={14} /> Back to {placeLabel(trail[trail.length - 2])}
          </button>
        )}
        {(trail.length > 1 || at.chapter !== start.chapter || String(at.verse) !== start.verse) && <p className="font-serif text-base font-semibold text-ink">{placeLabel(at)}</p>}

        {choices.length > 1 && (
          <div role="group" aria-label="Choose a commentary" className="flex flex-wrap gap-1.5">
            {choices.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={x.id === c.id}
                onClick={() => choose({ id: x.id })}
                className={`min-h-9 rounded-full border px-3 text-sm ${x.id === c.id ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-raised hover:text-ink"}`}
              >
                {x.short}
              </button>
            ))}
          </div>
        )}
        <p className="text-xs leading-snug text-muted">
          <span className="font-semibold text-ink">{c.author}</span>, <cite>{c.title}</cite> ({c.date}; {c.covers.toLowerCase()}).
        </p>

        <div role="group" aria-label="Show" className="flex gap-1 rounded-xl border border-line p-1">
          <button type="button" aria-pressed={view === "verse"} onClick={() => choose({ view: "verse" })} className={`${seg} ${view === "verse" ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}>
            This verse
          </button>
          <button type="button" aria-pressed={view === "chapter"} onClick={() => choose({ view: "chapter" })} className={`${seg} ${view === "chapter" ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}>
            Whole chapter
          </button>
        </div>

        {got === MISSING ? (
          <p className="text-muted">
            {c.short} has no notes for {chapterTitle(book, at.chapter, at.book)} in our copy.
          </p>
        ) : notes === undefined ? (
          <p role="status" className="animate-pulse text-muted">
            Loading…
          </p>
        ) : notes === null ? (
          <p role="alert" className="text-muted">
            Couldn&rsquo;t load the notes for this chapter. Check the connection and{" "}
            <button type="button" onClick={() => setRetry((n) => n + 1)} className="text-accent underline underline-offset-2">
              try again
            </button>
            .
          </p>
        ) : (
          <>
            {(view === "chapter" || at.chapter === 1) && hasIntro(c, at.book) && <Intro key={`${c.id}/${at.book}`} c={c} book={at.book} name={book?.name ?? at.book} />}
            {overview && (
              <details open={view === "chapter"} className="rounded-xl border border-line bg-panel px-3 py-2">
                <summary className="min-h-8 cursor-pointer py-1 text-sm font-medium text-ink">About {chapterTitle(book, at.chapter, at.book)}</summary>
                <NoteText note={overview} c={c} onJump={jump} />
              </details>
            )}

            {view === "verse" ? (
              forVerse.length ? (
                forVerse.map((n, i) => <NoteCard key={`${n.verses}:${i}`} note={n} c={c} onJump={jump} />)
              ) : (
                <p className="text-muted">
                  {c.short} has no note on verse {at.verse}
                  {next !== undefined || prev !== undefined ? "; the nearest are below." : notes.some((n) => n.verses) ? "." : " in this chapter."}
                </p>
              )
            ) : (
              verseNotes.map((n, i) => (
                <NoteCard
                  key={`${n.verses}:${i}`}
                  note={n}
                  c={c}
                  onJump={jump}
                  here={noteCovers(n, at.verse)}
                  cardRef={
                    i === firstHere
                      ? (el) => {
                          mark.current = el;
                        }
                      : undefined
                  }
                />
              ))
            )}

            <nav aria-label="Other notes" className="flex items-center justify-between gap-2">
              {view === "verse" ? (
                <>
                  <button type="button" disabled={prev === undefined && at.chapter <= 1} onClick={() => (prev !== undefined ? go({ ...at, verse: prev }) : go({ ...at, chapter: at.chapter - 1, verse: 1 }))} className={navBtn}>
                    <PrevIcon width={14} height={14} /> {prev !== undefined ? `Verse ${prev}` : "Previous chapter"}
                  </button>
                  <button type="button" disabled={next === undefined && at.chapter >= lastChapter} onClick={() => (next !== undefined ? go({ ...at, verse: next }) : go({ ...at, chapter: at.chapter + 1, verse: 1 }))} className={navBtn}>
                    {next !== undefined ? `Verse ${next}` : "Next chapter"} <NextIcon width={14} height={14} />
                  </button>
                </>
              ) : (
                <>
                  <button type="button" disabled={at.chapter <= 1} onClick={() => go({ ...at, chapter: at.chapter - 1, verse: 1 })} className={navBtn}>
                    <PrevIcon width={14} height={14} /> {at.chapter > 1 ? `Chapter ${at.chapter - 1}` : "Previous chapter"}
                  </button>
                  <button type="button" disabled={at.chapter >= lastChapter} onClick={() => go({ ...at, chapter: at.chapter + 1, verse: 1 })} className={navBtn}>
                    {at.chapter < lastChapter ? `Chapter ${at.chapter + 1}` : "Next chapter"} <NextIcon width={14} height={14} />
                  </button>
                </>
              )}
            </nav>
            {(trail.length > 1 || at.chapter !== start.chapter) && (
              <Link href={readHref({ work: "bible", book: at.book, chapter: at.chapter }, undefined, String(at.verse))} className="inline-block text-xs text-accent underline-offset-2 hover:underline">
                Go to {placeLabel(at)} in the reader
              </Link>
            )}
          </>
        )}
      </div>
      <footer className="shrink-0 space-y-1 border-t border-line px-3 py-2 text-[11px] leading-snug text-faint">
        <p>
          {c.credit.map((part, i) =>
            typeof part === "string" ? (
              <span key={i}>{part}</span>
            ) : (
              <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                {part.text}
              </a>
            ),
          )}
        </p>
        {!simple && <p>{c.about} One reading from its time, among many.</p>}
      </footer>
    </>
  );
}

/** A book's introduction, fetched when it is first opened. */
function Intro({ c, book, name }: { c: CommentaryInfo; book: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if ((!open && c.store !== "static") || text !== undefined) return;
    let live = true;
    void loadIntro(c, book).then((t) => {
      if (live) setText(t);
    });
    return () => {
      live = false;
    };
  }, [open, c, book, text]);
  if (text === "") return null; // (the Concise: this book has none)
  return (
    <details
      onToggle={(e) => {
        const o = (e.currentTarget as HTMLDetailsElement).open;
        setOpen(o);
        if (!o && text === null) setText(undefined); // (opened again: tried again)
      }}
      className="rounded-xl border border-line bg-panel px-3 py-2">
      <summary className="min-h-8 cursor-pointer py-1 text-sm font-medium text-ink">
        {c.short}&rsquo;s introduction to {name}
      </summary>
      {text === undefined ? (
        open && (
          <p role="status" className="animate-pulse py-1 text-muted">
            Loading…
          </p>
        )
      ) : text === null ? (
        <p className="py-1 text-muted">Couldn&rsquo;t load the introduction. Close it and open it again to retry.</p>
      ) : (
        <NoteText note={{ verses: "", text }} c={c} onJump={() => {}} plainRefs />
      )}
    </details>
  );
}

function NoteCard({ note, c, onJump, here, cardRef }: { note: CommentaryNote; c: CommentaryInfo; onJump: (p: Place) => void; here?: boolean; cardRef?: (el: HTMLElement | null) => void }) {
  const label = versesLabel(note.verses);
  return (
    <article ref={cardRef} aria-label={label} className={`rounded-xl border px-3 py-2.5 ${here ? "border-accent bg-accent-soft/40" : "border-line bg-panel"}`}>
      <h3 className="text-xs font-semibold text-accent">{label}</h3>
      {note.title && <p className="mt-1 font-serif text-sm font-semibold text-ink">{note.title}</p>}
      <NoteText note={note} c={c} onJump={onJump} />
    </article>
  );
}

/** A note's paragraphs, with its Bible references as links: "see on …" opens that note here, the rest the reader. */
function NoteText({ note, c, onJump, plainRefs = false }: { note: CommentaryNote; c: CommentaryInfo; onJump: (p: Place) => void; plainRefs?: boolean }) {
  const paras = useMemo(() => note.text.split("\n\n").map((p) => noteSegments(p, chaptersOf)), [note.text]);
  const coversBook = (b: string) => commentariesFor("bible", b).some((x) => x.id === c.id);
  return (
    <div className="mt-1.5 space-y-2 leading-relaxed text-ink/90">
      {paras.map((segs, i) => (
        <p key={i}>
          {segs.map((s, j) => {
            if (typeof s === "string") return <span key={j}>{s}</span>;
            const href = readHref({ work: "bible", book: s.ref.book, chapter: s.ref.chapter }, undefined, String(s.ref.verse));
            const here = !plainRefs && s.note && coversBook(s.ref.book);
            return (
              <Link
                key={j}
                href={href}
                onClick={
                  here
                    ? (e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                        e.preventDefault();
                        onJump({ book: s.ref.book, chapter: s.ref.chapter, verse: s.ref.verse });
                      }
                    : undefined
                }
                title={here ? `What ${c.short} says on ${s.text}` : `Open ${s.text} in the reader`}
                className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
              >
                {s.text}
              </Link>
            );
          })}
        </p>
      ))}
    </div>
  );
}
