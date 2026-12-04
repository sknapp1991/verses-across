"use client";
/**
 * Classic commentary (study lab, my brother's ticket 7a62bb28): a chapter of the KJV with a classic commentary beside
 * the verses each note covers (stacked on phones). Book, chapter and commentary are remembered on this device.
 * The same sources and picker as the reader's Commentary panel (src/lib/commentary.ts): Matthew Henry's Concise (as
 * before; this page is founder-gated), Adam Clarke and Albert Barnes (from R2, once uploaded).
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { booksOfWork, chapterTitle, readHref } from "@/lib/catalog";
import { commentariesFor, commentaryRows, loadChapterNotes, MISSING, loadIntro, noteSpan, versesLabel, type CommentaryInfo, type CommentaryNote } from "@/lib/commentary";
import { LabTopBar } from "./lab-top-bar";

type Verse = { v: string; t: string };
type KjvBook = { chapters: Record<string, { verses: Verse[] }> };
type Pick = { book: string; chapter: number };

const KEY = "commentary:pick";
const SOURCE_KEY = "commentary:source";
const BOOKS = booksOfWork("bible").filter((b) => b.collection.id === "ot" || b.collection.id === "nt");

const kjvCache = new Map<string, Promise<KjvBook>>();
function loadKjv(book: string) {
  let p = kjvCache.get(book);
  if (!p) {
    p = fetch(`/texts/bible/kjv/${book}.json`).then((r) => {
      if (!r.ok) throw new Error(`kjv ${book}: ${r.status}`);
      return r.json() as Promise<KjvBook>;
    });
    p.catch(() => kjvCache.delete(book));
    kjvCache.set(book, p);
  }
  return p;
}
/** A chapter's notes and (chapter 1) the book's introduction; throws when they couldn't load. */
async function loadNotes(c: CommentaryInfo, book: string, chapter: number): Promise<{ notes: CommentaryNote[]; intro: string }> {
  const [notes, intro] = await Promise.all([loadChapterNotes(c, book, chapter), chapter === 1 ? loadIntro(c, book) : ""]);
  if (!notes) throw new Error(`commentary ${c.id} ${book} ${chapter}`);
  return { notes: notes === MISSING ? [] : notes, intro: intro ?? "" };
}

function valid(p: Partial<Pick> | null | undefined): Pick {
  const b = BOOKS.find((x) => x.id === p?.book) ?? BOOKS[0];
  const c = Math.max(1, Math.min(b.chapters ?? 1, Math.floor(Number(p?.chapter) || 1)));
  return { book: b.id, chapter: c };
}

function step(p: Pick, d: 1 | -1): Pick | undefined {
  const i = BOOKS.findIndex((b) => b.id === p.book);
  const b = BOOKS[i];
  if (d === 1) {
    if (p.chapter < (b.chapters ?? 1)) return { book: b.id, chapter: p.chapter + 1 };
    return i + 1 < BOOKS.length ? { book: BOOKS[i + 1].id, chapter: 1 } : undefined;
  }
  if (p.chapter > 1) return { book: b.id, chapter: p.chapter - 1 };
  return i > 0 ? { book: BOOKS[i - 1].id, chapter: BOOKS[i - 1].chapters ?? 1 } : undefined;
}


function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text.split("\n\n").map((p, i) => (
        <p key={i} className={i ? "mt-3" : undefined}>
          {p}
        </p>
      ))}
    </div>
  );
}

export function Commentary() {
  const [pick, setPick] = useState<Pick>(() => valid(null));
  const [sourceId, setSourceId] = useState("mhcc");
  const [data, setData] = useState<{ key: string; verses: Verse[]; notes: CommentaryNote[]; intro: string } | null>(null);
  const [failed, setFailed] = useState("");
  const sources = useMemo(() => commentariesFor("bible", pick.book, { lab: true }), [pick.book]);
  const source = sources.find((c) => c.id === sourceId) ?? sources[0];

  // Where you left off (read after hydration).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the saved pick once, after hydration
      if (saved) setPick(valid(JSON.parse(saved) as Partial<Pick>));
      const src = localStorage.getItem(SOURCE_KEY);
      if (src) setSourceId(src);
    } catch {
      /* no storage: start at Genesis 1 */
    }
  }, []);

  const key = `${source?.id}/${pick.book}/${pick.chapter}`;
  useEffect(() => {
    if (!source) return;
    let live = true;
    Promise.all([loadKjv(pick.book), loadNotes(source, pick.book, pick.chapter)])
      .then(([kjv, n]) => {
        if (live) setData({ key, verses: kjv.chapters[String(pick.chapter)]?.verses ?? [], notes: n.notes, intro: n.intro });
      })
      .catch(() => {
        if (live) setFailed(key);
      });
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const chooseSource = (id: string) => {
    setSourceId(id);
    try {
      localStorage.setItem(SOURCE_KEY, id);
    } catch {
      /* not remembered */
    }
  };

  const choose = (p: Pick) => {
    setPick(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* not remembered */
    }
  };

  const book = BOOKS.find((b) => b.id === pick.book)!;
  const ready = data?.key === key ? data : null;
  const error = !ready && failed === key ? "This chapter didn't load. Check your connection and try again." : "";
  const notes = useMemo(() => ready?.notes ?? [], [ready]);
  const overview = notes.find((n) => !n.verses);
  const rows = useMemo(() => (ready ? commentaryRows(ready.verses, notes) : []), [ready, notes]);
  // Notes whose verses aren't in this chapter's text (rare): shown after the chapter so nothing is lost.
  const leftover = useMemo(() => {
    const shown = new Set(rows.map((r) => r.note));
    return notes.filter((n) => n.verses && !shown.has(n) && noteSpan(n.verses) !== undefined);
  }, [rows, notes]);
  const prev = step(pick, -1);
  const next = step(pick, 1);
  const title = chapterTitle(book, pick.chapter);
  const select = "min-h-11 w-full rounded-lg border border-line bg-raised px-2 text-sm text-ink";
  const btn = "min-h-11 rounded-xl border border-line px-3 text-sm font-medium text-ink hover:bg-raised disabled:opacity-50";

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Classic commentary</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">{source?.author ?? "Commentary"} beside the text</h1>
          <p className="text-muted">
            Read a chapter of the King James Version with notes from a classic commentary next to the verses they explain. Each is one
            reading of the Bible from its own time and church: one voice among many.
          </p>
        </header>

        <section className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-panel p-4">
          <div role="group" aria-label="Commentary" className="col-span-2 flex flex-wrap gap-1.5">
            {sources.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === source?.id}
                onClick={() => chooseSource(c.id)}
                className={`min-h-9 rounded-full border px-3 text-sm ${c.id === source?.id ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-raised hover:text-ink"}`}
              >
                {c.short}
              </button>
            ))}
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Book</span>
            <select value={pick.book} onChange={(e) => choose(valid({ book: e.target.value, chapter: 1 }))} className={select}>
              <optgroup label="Old Testament">
                {BOOKS.filter((b) => b.collection.id === "ot").map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="New Testament">
                {BOOKS.filter((b) => b.collection.id === "nt").map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted">Chapter</span>
            <select value={pick.chapter} onChange={(e) => choose({ book: pick.book, chapter: Number(e.target.value) })} className={select}>
              {Array.from({ length: book.chapters ?? 1 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <div className="col-span-2 flex flex-wrap items-center justify-between gap-2">
            <button type="button" className={btn} disabled={!prev} onClick={() => prev && choose(prev)}>
              ← Previous
            </button>
            <Link href={readHref({ work: "bible", book: pick.book, chapter: pick.chapter }, ["kjv"])} className="text-sm text-accent hover:underline">
              Read in the reader
            </Link>
            <button type="button" className={btn} disabled={!next} onClick={() => next && choose(next)}>
              Next →
            </button>
          </div>
        </section>

        <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>

        {error && (
          <p className="rounded-2xl border border-line bg-panel p-4 text-sm text-muted" role="alert">
            {error}
          </p>
        )}
        {!ready && !error && <p className="text-sm text-faint">Loading…</p>}

        {ready && (
          <>
            {pick.chapter === 1 && ready.intro && (
              <details className="rounded-2xl border border-line bg-panel p-4">
                <summary className="cursor-pointer text-sm font-medium text-ink">
                  {source?.short}&apos;s introduction to {book.name}
                </summary>
                <Paragraphs text={ready.intro} className="mt-3 text-sm leading-relaxed text-muted" />
              </details>
            )}

            {overview && (
              <section className="rounded-2xl border border-line bg-accent-soft p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">In this chapter</p>
                <Paragraphs text={overview.text} className="mt-2 text-sm leading-relaxed text-ink" />
              </section>
            )}

            {!notes.some((n) => n.verses) && (
              <p className="text-sm text-muted">{source?.short} has no notes for this chapter in our copy.</p>
            )}

            <div className="space-y-4">
              {rows.map((row) => (
                <div key={row.verses[0].v} className="grid gap-3 md:grid-cols-2">
                  <div className="font-serif text-base leading-relaxed text-ink">
                    {row.verses.map((v) => (
                      <span key={v.v} id={`v${v.v}`}>
                        <sup className="me-1 font-sans text-xs text-faint">{v.v}</sup>
                        {v.t}{" "}
                      </span>
                    ))}
                  </div>
                  {row.note ? (
                    <aside className="rounded-2xl border border-line bg-panel p-4">
                      <p className="text-xs font-semibold text-accent">{versesLabel(row.note.verses)}</p>
                      {row.note.title && <p className="mt-1 font-serif text-sm font-semibold text-ink">{row.note.title}</p>}
                      <Paragraphs text={row.note.text} className="mt-2 text-sm leading-relaxed text-muted" />
                    </aside>
                  ) : (
                    <div className="hidden md:block" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>

            {leftover.map((n, i) => (
              <aside key={`${n.verses}:${i}`} className="rounded-2xl border border-line bg-panel p-4">
                <p className="text-xs font-semibold text-accent">{versesLabel(n.verses)}</p>
                <Paragraphs text={n.text} className="mt-2 text-sm leading-relaxed text-muted" />
              </aside>
            ))}

            <div className="flex justify-between gap-2">
              <button type="button" className={btn} disabled={!prev} onClick={() => prev && choose(prev)}>
                ← Previous
              </button>
              <button type="button" className={btn} disabled={!next} onClick={() => next && choose(next)}>
                Next →
              </button>
            </div>
          </>
        )}

        <footer className="space-y-2 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version.
            {source && (
              <>
                {" "}
                Notes: {source.author}, <cite>{source.title}</cite> ({source.date}).{" "}
                {source.credit.map((part, i) =>
                  typeof part === "string" ? (
                    <span key={i}>{part}</span>
                  ) : (
                    <a key={i} href={part.href} className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">
                      {part.text}
                    </a>
                  ),
                )}
              </>
            )}
          </p>
          {source && <p>{source.about} Its notes reflect one reading of the Bible from its time: helpful for seeing how readers then understood a passage, not the only way to read it.</p>}
        </footer>
      </div>
    </main>
  );
}
