"use client";
/**
 * Translator's notes on our AI translations (src/lib/translation-notes.ts, Dec 29, owner's OK): a quiet "tn" after a
 * verse where the AI made a real choice, as in the NET Bible's notes. Tapping it opens a card, "Translator's note
 * (AI-made)": the source words, what we wrote, other ways to render it, an earlier draft (a correction), why, and a footer
 * saying it was made by AI (naming the model when it is known) and
 * not checked by a human translator, with the methods page. The notes come from public/translation-notes
 * (scripts/build-translation-notes.mts); a version without notes shows nothing. On in Advanced, off in Simple until
 * switched on (Settings → Reading, "Translator's notes"); only AI versions (catalog kind "ai").
 *
 * The "tn" sits inside the verse text, whose own taps open the verse menu (verse-parts.tsx VerseText): its pointer
 * events stop here, and the card is put on document.body. The card is the native <dialog> (modal.tsx, "card": a bottom
 * sheet on phones, a centred card on computers), so Esc, focus and closing come for free.
 */
import Link from "next/link";
import { useEffect, useState, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { useSettings, updateSettings } from "@/lib/settings";
import { useMode } from "@/lib/mode";
import { useT } from "@/i18n/use-t";
import type { Version } from "@/lib/schema";
import { cardModel, CHAPTER_NOTE, noteKey, notesOn, showMarker, type BookNotes, type ShownNote } from "@/lib/translation-notes";
import { Modal } from "./modal";
import { Switch } from "./controls";
import { CloseIcon } from "./icons";
import { useReaderState } from "./use-reader-state";
import { SITE_SIDE } from "@/lib/site";

let index: Promise<Record<string, string[]>> | null = null;
const books = new Map<string, Promise<BookNotes | null>>();

function load(version: string, book: string): Promise<BookNotes | null> {
  index ??= fetch("/translation-notes/index.json")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  const k = `${version}/${book}`;
  if (!books.has(k))
    books.set(
      k,
      index.then((ix) =>
        ix[version]?.includes(book)
          ? fetch(`/translation-notes/${version}/${book}.json`)
              .then((r) => (r.ok ? (r.json() as Promise<BookNotes>) : null))
              .catch(() => null)
          : null,
      ),
    );
  return books.get(k)!;
}

/** Whether the notes show for this reader (the Settings switch; never chosen: Advanced on, Simple off). */
export function useNotesOn() {
  const { translatorNotes } = useSettings();
  const { simple } = useMode();
  return notesOn(translatorNotes, simple);
}

/** This book's notes for an AI version while they're on (null: none, or not loaded yet). */
function useBookNotes(version: string, book: string, want: boolean) {
  const [got, setGot] = useState<{ k: string; notes: BookNotes | null } | null>(null);
  const k = `${version}/${book}`;
  useEffect(() => {
    if (!want) return;
    let live = true;
    void load(version, book).then((notes) => live && setGot({ k, notes }));
    return () => {
      live = false;
    };
  }, [want, version, book, k]);
  return want && got?.k === k ? got.notes : null;
}

/** Keep taps on the mark and in the card from reaching the verse (its menu, double-tap, swipe). */
const stop = (e: SyntheticEvent) => e.stopPropagation();
const STOP = { onPointerDown: stop, onPointerUp: stop, onPointerMove: stop, onPointerCancel: stop, onClick: stop, onDoubleClick: stop, onContextMenu: stop };

/**
 * The "tn" after a verse (`v`, or "note" for the chapter's note) of `version`, when it has notes. Renders nothing for
 * a version that isn't an AI translation, with the notes off, or with no note here.
 */
export function TranslatorNoteMark({ version, chapter, v }: { version: Version; chapter: number; v: string }) {
  // (not on Library Across: its Settings have no switch to turn them off)
  if (version.kind !== "ai" || SITE_SIDE === "library") return null;
  return <Mark version={version} chapter={chapter} v={v} />;
}

function Mark({ version, chapter, v }: { version: Version; chapter: number; v: string }) {
  const { ref } = useReaderState();
  const on = useNotesOn();
  const notes = useBookNotes(version.id, ref.book, on);
  const [open, setOpen] = useState(false);
  const [ever, setEver] = useState(false);
  const t = useT();
  const count = showMarker({ kind: version.kind, on, notes, chapter, v, library: SITE_SIDE === "library" });
  if (!count || !notes) return null;
  const list = notes[noteKey(chapter, v)];
  const label = v === CHAPTER_NOTE ? t("tn.markChapter") : t("tn.mark", { v });
  return (
    <>
      <button
        type="button"
        data-no-swipe
        {...STOP}
        onClick={(e) => {
          stop(e);
          setEver(true);
          setOpen(true);
        }}
        aria-label={label}
        aria-haspopup="dialog"
        title={label}
        // In a verse (always after its last word): small to the eye, a 44 x 44 px box to the finger. The box is real
        // (no overlay): it starts after the last word (pl-1) and reaches right into the empty end of the line, and from
        // the top of the line down into the space under the verse; -mb-6 keeps it from making that line taller.
        // Under a chapter's note: a short line of its own ("tn Translator's note (AI-made)").
        className={
          v === CHAPTER_NOTE
            ? "tn-mark inline-flex min-h-11 select-none items-center gap-1 rounded font-sans text-xs text-accent hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            : "tn-mark -mb-6 inline-block h-11 min-w-11 select-none rounded pl-1 pt-0.5 text-left align-top font-sans text-[0.6em] font-semibold italic leading-none text-accent hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        }
      >
        {v === CHAPTER_NOTE ? <span className="font-semibold italic">tn</span> : "tn"}
        {count > 1 ? <span className="not-italic">{count}</span> : null}
        {v === CHAPTER_NOTE && <span aria-hidden>{t("tn.title")}</span>}
      </button>
      {ever &&
        typeof document !== "undefined" &&
        createPortal(
          // (no data-no-swipe here: it would stop the card's own swipe-down; the chapter swipe already skips dialogs)
          <div {...STOP}>
            <Modal open={open} onClose={() => setOpen(false)} variant="card" label={t("tn.title")}>
              <Card version={version} chapter={chapter} v={v} notes={list} onClose={() => setOpen(false)} />
            </Modal>
          </div>,
          document.body,
        )}
    </>
  );
}

function Card({ version, chapter, v, notes, onClose }: { version: Version; chapter: number; v: string; notes: ShownNote[]; onClose: () => void }) {
  const t = useT();
  const m = cardModel(notes);
  const where = v === CHAPTER_NOTE ? `${version.abbr} ${chapter}, ${t("tn.chapterNote")}` : `${version.abbr} ${chapter}:${v}`;
  return (
    <div className="flex max-h-[85dvh] flex-col desk:max-h-[80vh]">
      <div className="flex items-center justify-between gap-2 border-b border-line py-1 pl-4 pr-1">
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-semibold leading-tight">{t("tn.title")}</h2>
          <p className="truncate text-xs text-muted">{where}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-3 text-sm">
        {m.items.map((n, i) => (
          <section key={i} className={i ? "border-t border-line pt-4" : ""}>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-faint">{t(`tn.kind.${n.kind}`)}</p>
            <dl className="space-y-1.5 leading-snug">
              {n.source && (
                <div>
                  <dt className="inline font-medium text-muted">{t("tn.source")} </dt>
                  <dd className="inline" dir="auto">
                    {n.source}
                  </dd>
                </div>
              )}
              {n.wrote && (
                <div>
                  <dt className="inline font-medium text-muted">{t("tn.wrote")} </dt>
                  <dd className="inline font-serif" lang={version.language} dir={version.dir}>
                    {n.wrote}
                  </dd>
                </div>
              )}
              {n.others.length > 0 && (
                <div>
                  <dt className="inline font-medium text-muted">{t("tn.others")} </dt>
                  {n.others.map((o, j) => (
                    <dd key={j} className={`inline ${o === null ? "italic text-muted" : "font-serif"}`} lang={o === null ? undefined : version.language} dir={o === null ? undefined : version.dir}>
                      {j > 0 && <span aria-hidden> · </span>}
                      {o ?? t("tn.leaveOut")}
                    </dd>
                  ))}
                </div>
              )}
              {n.earlier.length > 0 && (
                <div>
                  <dt className="inline font-medium text-muted">{t("tn.earlier")} </dt>
                  {n.earlier.map((o, j) => (
                    <dd key={j} className={`inline ${o === null ? "italic text-muted" : "font-serif"}`} lang={o === null ? undefined : version.language} dir={o === null ? undefined : version.dir}>
                      {j > 0 && <span aria-hidden> · </span>}
                      {o ?? t("tn.earlierNone")}
                    </dd>
                  ))}
                </div>
              )}
              {n.why && (
                <div>
                  <dt className="inline font-medium text-muted">{t("tn.why")} </dt>
                  <dd className="inline" dir="auto">
                    {n.why}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        ))}
      </div>
      <p className="shrink-0 border-t border-line px-4 py-2 text-xs leading-snug text-muted">
        {m.model ? t(`tn.madeBy.${m.made}`, { model: m.model }) : t(`tn.made.${m.made}`)}{" "}
        <Link href="/about/ai-translations" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-2" onClick={onClose}>
          {t("reader.aiMethods")}
        </Link>
      </p>
    </div>
  );
}

/** The Settings switch (Settings → Reading). Not on Library Across: its AI translations are on Verses Across. */
export function TranslatorNotesToggle() {
  const on = useNotesOn();
  const t = useT();
  if (SITE_SIDE === "library") return null;
  return <Switch checked={on} onChange={(x) => updateSettings({ translatorNotes: x })} label={t("set.tn")} hint={t("set.tn.hint")} />;
}
