"use client";
/**
 * Highlight a passage and add a note (docs/articles-review.md, 7). Select words in the article: a small toolbar under
 * the selection offers the highlight colours, Note, Copy and Share quote. Tap a highlight to change its colour, edit
 * its note or remove it. Kept with the reflection answers (article-study.ts saveMark: this device, synced with the
 * rest of the articles' study), listed in My Study → Articles, and printed in the PDF only with "With my … notes &
 * highlights".
 *
 * The marks are drawn into the article's own HTML (not React's): plain text is wrapped in <mark>; text that React
 * draws (verse links, word cards, answer boxes: the [data-slot] spans) is never touched, so a passage across a verse
 * link is highlighted around it.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { HIGHLIGHTS, highlightBg } from "@/lib/study";
import { findQuote, markId, MARK_MAX, type ArticleMark } from "@/lib/article-reading";
import { saveMark } from "@/lib/article-study";
import type { Depth } from "@/lib/articles";
import { CloseIcon, CopyIcon, NoteIcon, ShareIcon, TrashIcon } from "@/components/icons";

/** Not part of the article's words: open cards, answers, the note markers themselves. */
const SKIP = "[role=region], .answer-print, .answer-blank, [aria-live], [data-mark-note], textarea";

type Piece = { node: Text; start: number; slot: boolean };
/** The text's text nodes in order, with where each starts in the whole text. */
function pieces(root: HTMLElement) {
  const list: Piece[] = [];
  let text = "";
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    const p = node.parentElement;
    if (!p || p.closest(SKIP)) continue;
    list.push({ node, start: text.length, slot: !!p.closest("[data-slot]") });
    text += node.data;
  }
  return { list, text };
}

function clearMarks(root: HTMLElement) {
  root.querySelectorAll("[data-mark-note]").forEach((n) => n.remove());
  root.querySelectorAll<HTMLElement>("mark[data-mark]").forEach((m) => m.replaceWith(...m.childNodes));
}

/** Draw `marks` into the article text (the old ones first taken out). */
export function applyMarks(root: HTMLElement, marks: ArticleMark[]) {
  clearMarks(root);
  for (const m of marks) {
    const { list, text } = pieces(root); // (again for each mark: wrapping splits the text nodes)
    const at = findQuote(text, m.quote, m.prefix);
    if (!at) continue; // (not in this depth)
    let first: HTMLElement | null = null;
    let last: HTMLElement | null = null;
    for (const p of list) {
      const a = Math.max(at[0], p.start) - p.start;
      const b = Math.min(at[1], p.start + p.node.data.length) - p.start;
      if (a >= b || p.slot || !p.node.data.slice(a, b).trim()) continue;
      let node = p.node;
      if (a > 0) node = node.splitText(a);
      if (b - a < node.data.length) node.splitText(b - a);
      const mark = document.createElement("mark");
      mark.dataset.mark = m.id;
      mark.className = `article-mark${m.note ? " has-note" : ""}`;
      mark.style.backgroundColor = highlightBg(m.color) ?? "";
      node.replaceWith(mark);
      mark.append(node);
      first ??= mark;
      last = mark;
    }
    if (!first || !last) continue;
    // a keyboard can reach it: the first piece takes the focus and opens it with Enter
    first.tabIndex = 0;
    first.setAttribute("role", "button");
    first.setAttribute("aria-label", `Your highlight${m.note ? " with a note" : ""}: ${m.quote.slice(0, 80)}. Press Enter to change it.`);
    if (m.note) {
      // the note: a small marker after the passage; its words for screen readers and (with the choice) the PDF
      const note = document.createElement("span");
      note.dataset.markNote = m.id;
      note.className = "article-mark-note";
      const icon = document.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "✎";
      const words = document.createElement("span");
      words.className = "mark-note-text";
      words.textContent = ` (Note: ${m.note})`;
      note.append(icon, words);
      last.after(note);
    }
  }
}

/** Save a mark with a change (a colour, a note; an empty note is dropped), stamped now. */
function storeMark(base: ArticleMark, patch: { color?: string; note?: string }) {
  const next: ArticleMark = { ...base, ...patch, at: Date.now() };
  if (next.note !== undefined && !next.note.trim()) delete next.note;
  saveMark(next.id, next);
}

/** `back`: the highlight opened with the keyboard (the focus goes to the toolbar, and back there on Escape). */
type Open = { mode: "new"; quote: string; prefix: string; rect: DOMRect } | { mode: "edit"; id: string; rect: DOMRect; back?: HTMLElement };

/** The toolbar for a selection or a highlight (fixed, placed under it; above it near the bottom of the screen). */
export function MarkTools({ slug, title, depth, marks }: { slug: string; title: string; depth: Depth; marks: Record<string, ArticleMark> }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [noting, setNoting] = useState<string | null>(null); // the note being written
  const [said, setSaid] = useState("");
  const inside = useRef(false); // a press inside the toolbar (the selection may collapse: keep the toolbar)
  const box = useRef<HTMLDivElement>(null);
  const root = () => document.getElementById("article-text");

  const shut = useCallback(() => {
    setOpen(null);
    setNoting(null);
    setSaid("");
  }, []);

  // a selection in the text: the toolbar under it
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onSel = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (inside.current || box.current?.contains(document.activeElement)) return; // (typing a note: the selection is gone, the toolbar stays)
        const sel = window.getSelection();
        const r = root();
        if (!sel || sel.isCollapsed || !sel.rangeCount || !r) {
          setOpen((o) => (o?.mode === "new" ? null : o));
          return;
        }
        const rg = sel.getRangeAt(0);
        if (!r.contains(rg.commonAncestorContainer)) return;
        const quote = rg.toString().replace(/\s+/g, " ").trim();
        if (quote.length < 2 || quote.length > MARK_MAX) return;
        // the words just before it (to tell a repeated passage apart)
        const { list, text } = pieces(r);
        const p = list.find((x) => x.node === rg.startContainer);
        const start = p ? p.start + rg.startOffset : (findQuote(text, quote)?.[0] ?? 0);
        const prefix = text.slice(Math.max(0, start - 32), start);
        // only what can be drawn: some of the article's own words (not only a verse link, an answer box, an open card)
        const at = findQuote(text, quote, prefix);
        if (!at || !list.some((x) => !x.slot && x.start < at[1] && x.start + x.node.data.length > at[0] && x.node.data.trim())) return;
        setNoting(null);
        setSaid("");
        setOpen({ mode: "new", quote, prefix, rect: rg.getBoundingClientRect() });
      }, 250);
    };
    document.addEventListener("selectionchange", onSel);
    return () => {
      document.removeEventListener("selectionchange", onSel);
      clearTimeout(timer);
    };
  }, []);

  // a tap (or Enter) on a highlight: the toolbar for it
  useEffect(() => {
    const r = root();
    if (!r) return;
    const at = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("mark[data-mark], [data-mark-note]") : null);
    const openFor = (el: HTMLElement, key = false) => {
      const id = el.dataset.mark ?? el.dataset.markNote ?? "";
      if (!id) return;
      setNoting(null);
      setSaid("");
      setOpen({ mode: "edit", id, rect: el.getBoundingClientRect(), back: key ? el : undefined });
    };
    const onClick = (e: MouseEvent) => {
      const el = at(e.target);
      if (!el || !window.getSelection()?.isCollapsed) return;
      openFor(el);
    };
    const onKey = (e: KeyboardEvent) => {
      const el = at(e.target);
      if (el && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        openFor(el, true);
      }
    };
    r.addEventListener("click", onClick);
    r.addEventListener("keydown", onKey);
    return () => {
      r.removeEventListener("click", onClick);
      r.removeEventListener("keydown", onKey);
    };
  }, [depth]);

  // opened from the keyboard: the focus moves into the toolbar
  useEffect(() => {
    if (open?.mode === "edit" && open.back) box.current?.querySelector<HTMLElement>("button")?.focus();
  }, [open]);

  // close on Escape, on a press outside, and when the page scrolls away (the toolbar is placed for where it was)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (open.mode === "edit") open.back?.focus();
      shut();
    };
    // a press outside closes it; in the text it closes a highlight's toolbar (a new selection makes its own)
    const onDown = (e: PointerEvent) => {
      inside.current = !!box.current?.contains(e.target as Node);
      if (!inside.current && (open.mode === "edit" || !(e.target instanceof Element && e.target.closest("#article-text")))) shut();
    };
    const onUp = () => setTimeout(() => (inside.current = false), 300);
    const onScroll = () => {
      if (noting === null) shut();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [open, noting, shut]);

  if (!open) return null;
  const mark = open.mode === "edit" ? marks[open.id] : undefined;
  if (open.mode === "edit" && !mark) return null;
  const quote = open.mode === "new" ? open.quote : mark!.quote;

  const keep = (patch: { color?: string; note?: string }) => {
    const prefix = open.mode === "new" ? open.prefix.slice(-32) : "";
    const id = markId(slug, quote, prefix);
    // (a passage highlighted before, selected again: its colour and note stay unless changed here)
    storeMark(mark ?? marks[id] ?? { id, slug, articleTitle: title, depth, quote, prefix: prefix || undefined, color: "yellow", at: 0 }, patch);
    window.getSelection()?.removeAllRanges();
    shut();
  };
  const remove = () => {
    if (mark) saveMark(mark.id, null);
    shut();
  };
  const link = `${window.location.origin}/articles/${slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`“${quote}”\n${title}, ${link}`);
      setSaid("Copied");
    } catch {
      setSaid("Copying isn't allowed here");
    }
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, text: `“${quote}”`, url: link });
      else await copy();
    } catch {
      /* the share sheet was closed */
    }
  };

  // placed under the passage, or above it when the bottom of the screen is near; kept on screen
  const W = Math.min(320, window.innerWidth - 16);
  const below = open.rect.bottom + 8;
  const top = below + (noting !== null ? 200 : 110) < window.innerHeight ? below : Math.max(8, open.rect.top - (noting !== null ? 208 : 118));
  const left = Math.min(Math.max(8, open.rect.left + open.rect.width / 2 - W / 2), window.innerWidth - W - 8);
  const btn = "flex h-11 min-w-11 items-center justify-center rounded-full outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent";
  return (
    <div
      ref={box}
      role="toolbar"
      aria-label={mark ? "Your highlight" : "Highlight or add a note"}
      // (a press here must not drop the text selection before the button acts)
      onPointerDown={(e) => {
        if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault();
      }}
      className="fixed z-40 rounded-2xl border border-line bg-panel p-1.5 text-sm text-ink shadow-xl print:hidden"
      style={{ top, left, width: W }}
    >
      {noting === null ? (
        <>
          <div className="flex flex-wrap items-center gap-0.5">
            {HIGHLIGHTS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => keep({ color: h.id })}
                aria-pressed={mark?.color === h.id}
                aria-label={`Highlight ${h.label.toLowerCase()}`}
                title={`Highlight ${h.label.toLowerCase()}`}
                className={btn}
              >
                <span aria-hidden className={`block h-5 w-5 rounded-full border ${mark?.color === h.id ? "border-ink ring-2 ring-ink" : "border-line"}`} style={{ background: h.dot }} />
              </button>
            ))}
            <span aria-hidden className="mx-0.5 h-6 w-px bg-line" />
            <button type="button" onClick={() => setNoting(mark?.note ?? "")} aria-label={mark?.note ? "Edit the note" : "Add a note"} title="Note" className={btn}>
              <NoteIcon width={18} height={18} />
            </button>
          </div>
          <div className="flex items-center gap-0.5 border-t border-line pt-1">
            <button type="button" onClick={copy} className={`${btn} gap-1.5 px-3`}>
              <CopyIcon width={16} height={16} /> Copy
            </button>
            <button type="button" onClick={share} className={`${btn} gap-1.5 px-3`}>
              <ShareIcon width={16} height={16} /> Share quote
            </button>
            {mark && (
              <button type="button" onClick={remove} aria-label="Remove this highlight" title="Remove" className={`${btn} ml-auto text-muted`}>
                <TrashIcon width={16} height={16} />
              </button>
            )}
            <button type="button" onClick={shut} aria-label="Close" className={`${btn} ${mark ? "" : "ml-auto"} text-muted`}>
              <CloseIcon width={14} height={14} />
            </button>
          </div>
          <p aria-live="polite" className="px-2 text-xs text-muted empty:hidden">
            {said}
          </p>
        </>
      ) : (
        <form
          className="space-y-2 p-1"
          onSubmit={(e) => {
            e.preventDefault();
            keep({ note: noting });
          }}
        >
          <label className="block text-xs text-muted">
            Your note on &ldquo;{quote.length > 60 ? `${quote.slice(0, 60)}…` : quote}&rdquo;
            <textarea
              autoFocus // (the box opened for typing)
              value={noting}
              onChange={(e) => setNoting(e.target.value)}
              rows={3}
              maxLength={4000}
              className="mt-1 block w-full resize-y rounded-lg border border-line bg-paper px-2.5 py-2 text-base text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNoting(null)} className="min-h-11 rounded-lg px-3 text-muted hover:text-ink">
              Back
            </button>
            <button type="submit" className="min-h-11 rounded-lg bg-ink px-4 text-paper hover:opacity-90">
              Save note
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
