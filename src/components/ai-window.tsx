"use client";
/**
 * "Ask the helper" (Claude, src/app/api/ask; Skylar, Dec 2): answers about the texts and the app, and opens things for
 * the reader (a chapter, Settings, a plan…), each shown as a short line under the answer, tappable to redo.
 * Desktop: a floating window — drag the title bar to move, the corner to resize, – to minimize
 * (it becomes the Ask button in the top bar). Phone: a sheet over the bottom of the reader.
 * Desktop, docked (hub c86e65d7): the title bar's dock button turns the same window into a full-height panel at the
 * right, beside the reading (app-shell.tsx renders it in the row with the reading and the side panels, so it takes
 * its own room there and the reading narrows); the float button turns it back. Only its frame changes: the component
 * stays mounted in the same place, so the conversation, the question being typed and an answer still streaming carry
 * over. Remembered on this device (ai-chat.ts, setAiDocked). Phones, narrow screens, or too little room beside the
 * reading and the side panels (ai-dock.ts, dock-layout.ts): floating, no button, the choice kept.
 * Every question includes where the reader is (chapter, versions, Simple or Advanced), and optionally a verse.
 */
import { onStudyPage, openIn, readerTarget } from "@/lib/browser-tabs";
import { isReaderPath } from "@/lib/section-last";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { useMode } from "@/lib/mode";
import { EMPTY_LINE, helperChips } from "@/lib/helper-showcase";
import { Fragment, memo, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AiWord, looksForeign } from "./ai-word";
import {
  clearAiChat,
  closeAi,
  detachVerse,
  getReadingContext,
  minimizeAi,
  runAction,
  sendAi,
  setAiBox,
  setAiDeep,
  setAiDocked,
  setAiDockW,
  stopAi,
  takeAiDraft,
  useAiChat,
  type ActionLine,
  type WinBox,
} from "@/lib/ai-chat";
import { setHelperNavigate } from "@/lib/helper-actions";
import { isCardAction, MODEL_SOURCES_LINE, type Source } from "@/lib/helper/protocol";
import { HelperCards } from "./helper-cards";
import { MAX_QUESTION } from "@/lib/helper/protocol";
import { useMediaQuery, WIDE_QUERY } from "@/lib/settings";
import { useAiDockLayout } from "@/lib/ai-dock";
import { clampDockW } from "@/lib/dock-layout";
import { toast } from "@/lib/ui-store";
import { RefLink } from "./ref-link";
import { EntityLink, LabPagesContext } from "./entity-link";
import { openProfileWindow, ProfileWindowHost } from "./profile-window";
import { useLabPageIndex, useProfileIndex } from "./founder-gate";
import { claim, entityProfile, firstMentions, newLinker, type ProfileIndex, type ProfileLinker, type ProfileTarget } from "@/lib/profile-match";
import Link from "next/link";
import { ENTITY, stripEntities } from "@/lib/entities";
import { REF_PUBLIC } from "@/lib/ref";

import { findRefs } from "@/lib/refs";
import { findSiteLinks, mentionsThemePath } from "@/lib/helper/answer-links";
import { loadThemeIndex } from "@/lib/themes";
import { getItem, saveNote, type StudyRef } from "@/lib/study";
import { buildShareText, shareText } from "@/lib/ai-share";
import { CloseIcon, CopyIcon, DockRightIcon, FloatIcon, MinusIcon, NoteIcon, SendIcon, ShareIcon, SparkIcon, StopIcon, TrashIcon } from "./icons";
import { useReaderState } from "./use-reader-state";
import { HELPER_PRIVACY, usePrivate } from "@/lib/privacy";

/** Where the conversation was scrolled (kept while the window is closed or the page changes). */
let savedScroll: number | null = null;
const MIN_W = 300;
const MIN_H = 320;

function clampBox(b: WinBox): WinBox {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(Math.max(b.w, MIN_W), vw - 16);
  const h = Math.min(Math.max(b.h, MIN_H), vh - 16);
  return { w, h, x: Math.min(Math.max(b.x, 8), vw - w - 8), y: Math.min(Math.max(b.y, 8), vh - h - 8) };
}
const defaultBox = (): WinBox => {
  const w = 420;
  const h = Math.min(600, window.innerHeight - 120);
  return clampBox({ w, h, x: window.innerWidth - w - 24, y: 72 });
};

/** What the helper did, as tappable lines (tap to do it again); one it couldn't do here says so. */
function ActionLines({ actions }: { actions: ActionLine[] }) {
  return (
    <ul className="mb-2 space-y-1" aria-label="What the helper did">
      {actions.filter((a) => !isCardAction(a.action)).map((a, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => {
              if (!runAction(a, true)) toast("That can’t be done on this screen");
            }}
            title="Do this again"
            className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 py-1 text-left text-xs text-ink hover:border-accent hover:text-accent"
          >
            <span aria-hidden className="text-accent">
              ↗
            </span>
            <span className="min-w-0">{a.failed ? `${a.line} (not available on this screen)` : a.line}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * `dockable`: this window may dock at the right, as the last column of the row it is rendered in. true: the reader's
 * (app-shell.tsx, beside the Library list, the reading and the side panels); "page": a Study lab page's (lab-page.tsx,
 * beside the tool, hub 65500de8). Wherever it's left out, the window only floats.
 */
export function AiWindow({ dockable = false }: { dockable?: boolean | "page" }) {
  const chat = useAiChat();
  const privateMode = usePrivate();
  // Names with a profile become links (hub 65500de8): founders only while the profiles are private; null for everyone else
  const profiles = useProfileIndex();
  // Names in the private lab (Councils and creeds, Sacred trees) open its page (roadmap OL): founders only, null otherwise
  const labPages = useLabPageIndex();
  const wide = useMediaQuery(WIDE_QUERY, true);
  // One rule with the app shell (ai-dock.ts): a desktop screen with room beside the reading and any side panel.
  const layout = useAiDockLayout(dockable === "page" ? "page" : "shell");
  /** The dock button shows: in a row it can dock in, where there's room to dock. */
  const canDock = !!dockable && layout.canDock;
  const docked = canDock && chat.docked;
  const [box, setBox] = useState<WinBox | null>(null);
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const showing = chat.ready && chat.open && !chat.minimized && !privateMode; // Private mode: closed
  /** Choosing what to share: the answers ticked (by message index), or null when not sharing. */
  const [picked, setPicked] = useState<Set<number> | null>(null);
  /** Phone: the sheet's height after dragging its top edge (px); null = default 72% of the screen. */
  const [sheetH, setSheetH] = useState<number | null>(null);
  const { versions: versionsHere } = useReaderState();
  // The helper opens chapters and pages with the app's own router (no full page load).
  const router = useRouter();
  useEffect(() => {
    // (from an article or lab page, a reader address opens in the reader's tab: browser-tabs.ts, hub 531db170)
    setHelperNavigate((href) =>
      onStudyPage() && href.startsWith("/") && isReaderPath(href.split(/[?#]/)[0]) ? openIn(readerTarget(), href, () => router.push(href)) : router.push(href),
    );
    return () => setHelperNavigate(null);
  }, [router]);

  // Position: saved box (kept inside the screen) or a default at the right.
  useEffect(() => {
    if (!showing || !wide || docked) return;
    const fit = () => setBox((b) => clampBox(b ?? chat.box ?? defaultBox()));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chat.box only seeds the first position
  }, [showing, wide, docked]);
  // Docked: its width, within the room left (dock-layout.ts). While its edge is dragged, the width lives here and is
  // saved once on letting go (saving writes the whole conversation to storage).
  const [dragW, setDragW] = useState<number | null>(null);
  const dockW = clampDockW(dragW ?? chat.dockW, layout.maxW);

  // Scrolling: a new question puts that question (and the start of its answer) at the top, and the
  // view then stays put while the answer streams in — read from the beginning. Opening the window (or
  // coming back to it) restores where you were.
  const count = chat.messages.length;
  const seen = useRef(count);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (count > seen.current) {
      const q = el.querySelector<HTMLElement>(`[data-msg="${count - 2}"]`);
      if (q) el.scrollTop = q.offsetTop - 8; // offsetTop is relative to the (positioned) scroller
    }
    seen.current = count;
  }, [count]);
  const sized = !wide || docked || !!box; // desktop: wait until the window has its size, or there's nothing to scroll yet
  // Opening: the window itself first (the tap answered at once), the saved conversation a frame later (up to 40
  // answers, each scanned for verse references and words, used to hold up the tap by seconds on slow phones).
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (!showing) {
      const t = setTimeout(() => setFilled(false), 0);
      return () => clearTimeout(t);
    }
    let t = 0;
    const id = requestAnimationFrame(() => {
      t = window.setTimeout(() => setFilled(true), 0);
    });
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(t);
    };
  }, [showing]);
  const listed = filled || chat.messages.length <= 2;
  useEffect(() => {
    const el = scroller.current;
    if (!showing || !sized || !listed || !el) return;
    const id = requestAnimationFrame(() => {
      // Back where you were; first time: the start of the latest answer.
      if (savedScroll !== null) el.scrollTop = savedScroll;
      else {
        const q = el.querySelector<HTMLElement>(`[data-msg="${chat.messages.length - 2}"]`);
        el.scrollTop = q ? q.offsetTop - 8 : el.scrollHeight;
      }
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the window (re)appears
  }, [showing, sized, listed]);

  useEffect(() => {
    if (showing && chat.attached) inputRef.current?.focus();
  }, [showing, chat.attached]);
  // Opened with a question filled in (the menu's "Can't find it?", the not-found page): into the box, ready to send,
  // only when the box is empty (never over what the reader has typed).
  const { simple } = useMode();
  const draftId = chat.draft?.id;
  useEffect(() => {
    const d = chat.draft;
    if (!showing || !d) return;
    takeAiDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft comes from outside (openAi), once
    setInput((typed) => (typed.trim() ? typed : d.text));
    const id = requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per draft
  }, [showing, draftId]);

  if (!showing) return null;

  const ctx = getReadingContext();
  /** Sends the box (clearing it), or a chip's question (the box keeps whatever the reader had typed). */
  const send = (q?: string) => {
    if (chat.busy) return;
    if (q === undefined) setInput("");
    void sendAi(q ?? input);
  };

  /**
   * Shared pointer-drag for moving (title bar) and resizing: from the corner (width + height), the
   * right or left edge (width), or the bottom edge (height).
   */
  const dragFrom = (e: React.PointerEvent, mode: "move" | "size" | "right" | "left" | "bottom") => {
    if (!box || e.button !== 0 || (mode === "move" && (e.target as HTMLElement).closest("button"))) return;
    e.preventDefault();
    const start = { px: e.clientX, py: e.clientY, ...box };
    let cur = box;
    const onMove = (ev: PointerEvent) => {
      window.getSelection()?.removeAllRanges(); // no text selected while dragging
      const dx = ev.clientX - start.px;
      const dy = ev.clientY - start.py;
      const next =
        mode === "move"
          ? { ...start, x: start.x + dx, y: start.y + dy }
          : mode === "size"
            ? { ...start, w: start.w + dx, h: start.h + dy }
            : mode === "right"
              ? { ...start, w: start.w + dx }
              : mode === "bottom"
                ? { ...start, h: start.h + dy }
                : // left edge: the right side stays put
                  { ...start, x: start.x + Math.min(dx, start.w - MIN_W), w: Math.max(MIN_W, start.w - dx) };
      cur = clampBox(next);
      setBox(cur);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setAiBox(cur);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  /** Phone: drag the sheet's top edge or its title bar (not its buttons) up or down to any height. */
  const phoneResize = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const startY = e.clientY;
    const startH = sheetH ?? window.innerHeight * 0.72;
    const onMove = (ev: PointerEvent) =>
      setSheetH(Math.min(window.innerHeight - 40, Math.max(window.innerHeight * 0.15, startH - (ev.clientY - startY))));
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /** Docked: drag the left edge to make the panel wider or narrower (double-click: back to the default). */
  const dockResize = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = dockW;
    const max = layout.maxW;
    let cur = startW;
    const onMove = (ev: PointerEvent) => {
      window.getSelection()?.removeAllRanges();
      cur = clampDockW(startW - (ev.clientX - startX), max);
      setDragW(cur);
    };
    const onUp = () => {
      setAiDockW(cur);
      setDragW(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const frame = docked
    ? { width: dockW }
    : wide
    ? box
      ? { left: box.x, top: box.y, width: box.w, height: box.h }
      : { visibility: "hidden" as const }
    : sheetH
      ? { height: sheetH }
      : undefined;

  return (
    <section
      aria-label="Ask the helper"
      style={frame}
      data-ai-docked={docked ? "" : undefined}
      // Docked: in the row beside the reading (app-shell.tsx), full height, taking its own room like the side panels.
      className={`flex flex-col overflow-hidden bg-panel print:hidden ${
        docked
          ? "relative shrink-0 border-l border-line"
          : `fixed z-40 border border-line shadow-2xl ${wide ? "rounded-xl" : "inset-x-0 bottom-0 h-[72dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]"}`
      }`}
    >
      <header
        onPointerDown={docked ? undefined : wide ? (e) => dragFrom(e, "move") : phoneResize}
        className={`flex shrink-0 items-center gap-1 border-b border-line bg-raised py-1 pl-3 pr-1 ${docked ? "" : wide ? "cursor-move select-none" : "touch-none select-none"}`}
      >
        <SparkIcon className="shrink-0 text-accent" width={18} height={18} />
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
          Ask the helper{ctx ? <span className="font-normal text-muted"> · {ctx.reference}</span> : null}
        </h2>
        {chat.messages.length > 0 && (
          <button type="button" onClick={clearAiChat} aria-label="Clear conversation" title="Clear conversation" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-ink">
            <TrashIcon width={17} height={17} />
          </button>
        )}
        {canDock && (
          <button
            type="button"
            onClick={() => setAiDocked(!docked)}
            aria-label={docked ? "Float window" : "Dock to the side"}
            title={docked ? "Float window" : "Dock to the side"}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-ink"
          >
            {docked ? <FloatIcon width={18} height={18} /> : <DockRightIcon width={18} height={18} />}
          </button>
        )}
        <button type="button" onClick={minimizeAi} aria-label="Minimize" title="Minimize (reopen with ✦ at the top)" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-ink">
          <MinusIcon />
        </button>
        <button type="button" onClick={closeAi} aria-label="Close" title="Close" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-ink">
          <CloseIcon />
        </button>
      </header>

      <div
        ref={scroller}
        onScroll={(e) => {
          savedScroll = e.currentTarget.scrollTop;
        }}
        className="relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3 text-sm"
      >
        {chat.messages.length === 0 && (
          <div className="space-y-3">
            <p className="font-medium text-ink">{EMPTY_LINE}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Try asking">
              {helperChips({ simple, library: SITE_SIDE === "library", inChapter: !!ctx }).map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="min-h-9 rounded-full border border-line bg-raised px-3 py-1.5 text-left hover:border-accent hover:text-accent">
                  {s}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">
              Or ask about {ctx ? <strong className="text-ink">{ctx.reference}</strong> : "what you're reading"} or any of the texts. I know where you
              are{ctx ? ` (${ctx.versions.map((v) => v.abbr).join(", ")})` : ""}. Tap a verse → <em>Ask about this verse</em> for one verse.
            </p>
          </div>
        )}
        {!listed && <p className="animate-pulse text-muted">…</p>}
        {listed && chat.messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} data-msg={i} className="ml-8 rounded-xl rounded-br-sm bg-accent-soft px-3 py-2 text-ink">
              {m.ref && <div className="mb-0.5 text-xs font-semibold text-accent">{m.ref}</div>}
              <div className="whitespace-pre-wrap">{m.text}</div>
            </div>
          ) : (
            <div key={i} className={`group relative mr-4 leading-relaxed ${m.error ? "text-red-700 dark:text-red-400" : ""}`}>
              {picked && m.text && !m.error && (
                <label className="mb-1 flex cursor-pointer items-center gap-2 rounded-md bg-accent-soft/60 px-2 py-1 text-xs font-medium text-accent">
                  <input
                    type="checkbox"
                    checked={picked.has(i)}
                    onChange={(e) => {
                      const next = new Set(picked);
                      if (e.target.checked) next.add(i);
                      else next.delete(i);
                      setPicked(next);
                    }}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Share this question and answer
                </label>
              )}
              {!!m.actions?.some((a) => !isCardAction(a.action)) && <ActionLines actions={m.actions} />}
              {m.text ? (
                // the private lab's pages its names can open (founders only; null for everyone else)
                <LabPagesContext.Provider value={labPages}>
                  <Rich
                    text={splitNext(m.text).body}
                    // the app lists the sources itself (below): a "Sources:" line the model wrote anyway is hidden,
                    // also while the answer streams in (so it never shows and then vanishes)
                    ownSources={!!m.sources || (chat.busy && i === chat.messages.length - 1)}
                    preferWork={m.at?.work ?? ctx?.at.work}
                    // on the finished answer only, so nothing shifts while it streams in
                    profiles={chat.busy && i === chat.messages.length - 1 ? null : profiles}
                  />
                </LabPagesContext.Provider>
              ) : m.actions?.length && !(chat.busy && i === chat.messages.length - 1) ? null : (
                <span role="status" className="animate-pulse text-muted">
                  {m.status ?? "Thinking…"}
                </span>
              )}
              {m.text && m.status && chat.busy && i === chat.messages.length - 1 && (
                <span role="status" className="mt-1 block animate-pulse text-xs text-muted">
                  {m.status}
                </span>
              )}
              {/* the site's pages the answer drew on (sources.ts); hidden beside the helpline card, like "Explore further" */}
              {!!m.sources?.length && !m.care && !m.error && !(chat.busy && i === chat.messages.length - 1) && (
                <SourcesRow sources={m.sources} refsOpen={REF_PUBLIC || !!labPages} collapsed={simple && !wide} onPick={wide ? undefined : minimizeAi} />
              )}
              {/* helplines, when the reader's words called for them (care.ts): beside the answer, never instead of it */}
              {m.role === "model" && m.care && <CareCard />}
              {/* the helper's questions, plan preview and setup suggestions (helper-cards.tsx) */}
              {!!m.actions?.length && <HelperCards actions={m.actions} msg={i} live={i === chat.messages.length - 1 && !chat.busy} />}
              {/* "Would you like to explore…": follow-ups under the latest answer */}
              {i === chat.messages.length - 1 && !chat.busy && !m.error && !m.care && splitNext(m.text).next.length > 0 && (
                <span className="mt-2 flex flex-col items-start gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-faint">Explore further</span>
                  {splitNext(m.text).next.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="rounded-2xl border border-accent/40 bg-accent-soft/50 px-3 py-1.5 text-left text-sm text-ink hover:border-accent hover:bg-accent-soft"
                    >
                      {q}
                    </button>
                  ))}
                </span>
              )}
              {m.text && !m.error && !(chat.busy && i === chat.messages.length - 1) && (
                <span className="mt-1 flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(stripEntities(splitNext(m.text).body)).then(() => toast("Answer copied"), () => toast("Couldn’t copy"))}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-faint hover:bg-raised hover:text-ink"
                  >
                    <CopyIcon width={13} height={13} /> Copy
                  </button>
                  {m.at && (
                    <button
                      type="button"
                      onClick={() => saveAnswer(m.at!, chat.messages[i - 1]?.text, splitNext(m.text).body)}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-faint hover:bg-raised hover:text-ink"
                    >
                      <NoteIcon width={13} height={13} /> Save as note
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPicked(new Set([i]))}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-faint hover:bg-raised hover:text-ink"
                  >
                    <ShareIcon width={13} height={13} /> Send / share
                  </button>
                </span>
              )}
            </div>
          ),
        )}
      </div>

      {picked && (
        <div className="shrink-0 space-y-2 border-t border-line bg-raised p-2 text-sm">
          <p className="text-xs text-muted">
            Tick the questions and answers to send. Verses the answers mention are written out at the end (P.S.).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!picked.size}
              onClick={async () => {
                const pairs = [...picked]
                  .sort((a, b) => a - b)
                  .map((i) => ({
                    question: chat.messages[i - 1]?.text,
                    ref: chat.messages[i - 1]?.ref,
                    answer: splitNext(chat.messages[i].text).body,
                    // beside the helpline card the answer has no Sources row, so the shared text has none either
                    sources: chat.messages[i].sources && (chat.messages[i].care ? [] : chat.messages[i].sources),
                  }));
                const text = await buildShareText(pairs, { versionsHere, workHere: ctx?.at.work, reference: ctx?.reference });
                const res = await shareText(text, ctx ? `${ctx.reference} — ${SITE_NAME}` : SITE_NAME);
                if (res === "copied") toast("Copied — paste it into a message or email", 3500);
                else if (res === "failed") toast("Couldn’t share");
                if (res === "shared" || res === "copied") setPicked(null);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-3 font-medium text-accent-ink disabled:opacity-40"
            >
              <ShareIcon width={16} height={16} /> Send {picked.size || ""} {picked.size === 1 ? "answer" : "answers"}
            </button>
            <button
              type="button"
              onClick={() =>
                setPicked(new Set(chat.messages.flatMap((m, i) => (m.role === "model" && m.text && !m.error ? [i] : []))))
              }
              className="h-10 rounded-lg border border-line px-3 hover:border-faint"
            >
              All
            </button>
            <button type="button" onClick={() => setPicked(null)} className="h-10 rounded-lg px-3 text-muted hover:text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
      <div className={`shrink-0 space-y-2 border-t border-line p-2 ${picked ? "hidden" : ""}`}>
        {chat.attached && (
          <div className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent-soft px-2 py-1.5 text-xs">
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-accent">{chat.attached.reference}</span>
              <span className="ml-1 text-muted">· {chat.attached.texts.map((t) => t.abbr).join(", ")}</span>
              <p className="truncate font-serif text-muted">{chat.attached.texts[0]?.text}</p>
            </div>
            <button type="button" onClick={detachVerse} aria-label="Remove verse" className="-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted hover:text-ink">
              <CloseIcon width={14} height={14} />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            rows={Math.min(5, Math.max(1, input.split("\n").length))}
            maxLength={MAX_QUESTION}
            aria-label="Your question"
            placeholder={chat.attached ? "Ask about this verse (or just send)…" : "Ask about the texts or the app…"}
            className="block max-h-32 min-h-11 flex-1 resize-none rounded-lg border border-line bg-raised px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
          />
          {chat.busy ? (
            <button type="button" onClick={stopAi} aria-label="Stop" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink hover:bg-raised">
              <StopIcon width={18} height={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => send()}
              disabled={!input.trim() && !chat.attached}
              aria-label="Send"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink disabled:opacity-40"
            >
              <SendIcon width={18} height={18} />
            </button>
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-1 px-1 text-[11px] leading-snug text-faint">
          {/* Standard answers are short; "In depth" gives longer, more thorough ones (it thinks longer first). */}
          <button
            type="button"
            role="switch"
            aria-checked={chat.deep}
            onClick={() => setAiDeep(!chat.deep)}
            title={chat.deep ? "In depth: longer, more thorough answers (slower). Tap for standard answers." : "Standard answers. Tap for longer, more in-depth answers."}
            className={`mr-1 inline-flex h-7 items-center gap-1.5 rounded-full border px-2 text-[11px] ${chat.deep ? "border-accent bg-accent-soft text-accent" : "border-line bg-raised text-ink"}`}
          >
            <span className={`relative h-3.5 w-6 rounded-full ${chat.deep ? "bg-accent" : "bg-line"}`} aria-hidden>
              <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-surface transition-all ${chat.deep ? "left-3" : "left-0.5"}`} />
            </span>
            In depth <span className="font-normal text-faint">(longer answer)</span>
          </button>
          {/* One helper, no model picker: Claude, with Google's and OpenAI's models only as a fallback (src/app/api/ask). */}
          {/* Short on purpose (my brother, hub e919501c, Dec 8): the full "what is sent where" is on the About page. */}
          <span>
            Free. Answers can be wrong.{" "}
            <Link href="/about#helper-privacy" title={HELPER_PRIVACY} className="underline decoration-dotted underline-offset-2 hover:text-accent">
              What&rsquo;s sent where
            </Link>
          </span>
        </p>
      </div>

      {docked && (
        <div
          onPointerDown={dockResize}
          onDoubleClick={() => setAiDockW(null)}
          title="Drag to resize (double-click to reset)"
          aria-hidden
          className="absolute inset-y-0 left-0 z-10 w-1.5 cursor-ew-resize hover:bg-accent/30"
        />
      )}
      {wide && !docked && (
        <>
          {/* Resize from any side but the title bar; the corner grip is drawn so it's easy to find. */}
          <div onPointerDown={(e) => dragFrom(e, "left")} aria-hidden className="absolute inset-y-8 left-0 w-1.5 cursor-ew-resize hover:bg-accent/30" />
          <div onPointerDown={(e) => dragFrom(e, "right")} aria-hidden className="absolute inset-y-8 right-0 w-1.5 cursor-ew-resize hover:bg-accent/30" />
          <div onPointerDown={(e) => dragFrom(e, "bottom")} aria-hidden className="absolute inset-x-8 bottom-0 h-1.5 cursor-ns-resize hover:bg-accent/30" />
          <div
            onPointerDown={(e) => dragFrom(e, "size")}
            title="Drag to resize"
            aria-hidden
            className="absolute bottom-0 right-0 flex h-6 w-6 cursor-nwse-resize items-end justify-end p-1 text-faint hover:text-accent"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M11 4L4 11M11 8L8 11" />
            </svg>
          </div>
        </>
      )}
      {!wide && (
        // Phone: drag the top edge of the sheet to make it taller or shorter.
        <div
          onPointerDown={phoneResize}
          aria-label="Drag to resize"
          className="absolute inset-x-0 top-0 flex h-3 touch-none justify-center"
        >
          <span className="mt-1 h-1 w-10 rounded-full bg-line" />
        </div>
      )}
      {/* a profile opened from an answer, in a window over the page (hub 1e7e3859); founders only, like the links */}
      {profiles && <ProfileWindowHost />}
    </section>
  );
}

/**
 * Light formatting for answers: paragraphs, "-"/"*"/"1." lists, ### headings and **bold**. Memoised: every answer
 * is scanned for verse references and Hebrew / Greek words, so typing a question (or one answer streaming in)
 * re-renders only what changed, not every saved answer.
 * `profiles` (founders only, on a finished answer): the first mention of each name with a profile links to it, and a
 * Profiles row under the answer lists them (hub 65500de8).
 */
const Rich = memo(function Rich({ text: raw, preferWork, profiles, ownSources }: { text: string; preferWork?: string; profiles?: ProfileIndex | null; ownSources?: boolean }) {
  // A person / place mark still being written ("[[Mount Sinai|Si") stays hidden until it closes.
  const text = raw.replace(/\[\[[^\]\n]*\]?$/, "");
  useThemeIds(mentionsThemePath(text));
  // rendering runs in reading order, so the linker sees each name's first mention first
  const L = profiles ? newLinker(profiles, stripEntities(text)) : undefined;
  const inline = (t: string) => inlineRich(t, preferWork, L);
  // our reference pages in a "Sources:" line are links where the entries are open (REF_PUBLIC, or a founder's device)
  const founder = !!useContext(LabPagesContext);
  const refsOpen = REF_PUBLIC || founder;
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(
      <Tag key={blocks.length} className={`space-y-1 pl-5 ${list.ordered ? "list-decimal" : "list-disc"}`}>
        {list.items.map((it, i) => (
          <li key={i}>{inline(it)}</li>
        ))}
      </Tag>,
    );
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const num = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || num) {
      const ordered = !!num;
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? num)![1]);
      continue;
    }
    flush();
    if (!line.trim()) continue;
    const src = SOURCES.exec(line);
    if (src) {
      // (an answer from before Dec 23, with no list from the app: its own line, as before)
      if (!ownSources) blocks.push(<SourcesLine key={blocks.length} text={src[1]} links={refsOpen} />);
      continue;
    }
    const h = /^#{1,4}\s+(.*)$/.exec(line);
    blocks.push(
      h ? (
        <p key={blocks.length} className="font-semibold text-ink">
          {inline(h[1])}
        </p>
      ) : (
        <p key={blocks.length}>{inline(line)}</p>
      ),
    );
  }
  flush();
  if (L && L.order.length)
    blocks.push(
      <p key="profiles" className="flex flex-wrap items-center gap-1.5 pt-1 text-xs print:hidden">
        <span className="font-semibold uppercase tracking-wide text-faint">Profiles</span>
        {L.order.map((k) => (
          <Link key={k} href={L.idx.targets[k].href} onClick={(e) => openProfileWindow(e, L.idx.targets[k])} className="rounded-full border border-line bg-raised px-2.5 py-0.5 text-ink hover:border-accent hover:text-accent">
            {L.idx.targets[k].name}
          </Link>
        ))}
      </p>,
    );
  return <div className="space-y-2">{blocks}</div>;
});

/**
 * The pages an answer drew on (the server's list, src/lib/helper/sources.ts): a small row of links under it, each to
 * our own page so the reader can check it. Reference entries only where those pages are open (REF_PUBLIC, or a
 * founder's device); none left: no row. `collapsed` (Simple mode on a phone): one quiet "Pages on this site (3)" that opens.
 * `onPick`: on a phone the sheet steps aside to show the page.
 */
function SourcesRow({ sources, refsOpen, collapsed, onPick }: { sources: Source[]; refsOpen: boolean; collapsed: boolean; onPick?: () => void }) {
  const shown = sources.filter((s) => s.kind !== "ref" || refsOpen);
  if (!shown.length) return null;
  const links = shown.map((s, k) => (
    <Fragment key={s.href}>
      {k > 0 && (
        <span aria-hidden className="text-faint">
          ·
        </span>
      )}
      <Link href={s.href} prefetch={false} onClick={onPick} className="text-accent underline decoration-dotted underline-offset-2 hover:decoration-solid">
        {s.label}
      </Link>
    </Fragment>
  ));
  const label = <span className="font-semibold uppercase tracking-wide text-faint">Pages on this site</span>;
  if (collapsed)
    return (
      <details className="mt-2 text-xs text-muted">
        <summary className="inline-flex min-h-8 cursor-pointer select-none list-none items-center gap-1 text-faint hover:text-ink [&::-webkit-details-marker]:hidden">
          {label} <span className="underline decoration-dotted underline-offset-2">({shown.length})</span>
        </summary>
        <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">{links}</span>
      </details>
    );
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted" aria-label="Pages on this site">
      {label}
      {links}
    </p>
  );
}

/** The answer's own "Sources:" line (answers from before Dec 23, helper/honesty.ts): our own reference pages only. */
const SOURCES = MODEL_SOURCES_LINE;
const SOURCE_LINK = /\[([^\]\n]{1,80})\]\((\/ref\/[a-z0-9][a-z0-9-]{0,80})\)/g;
/**
 * Each [Name](/ref/slug) becomes a link to that page (where the entries are open; plain text elsewhere). Anything else
 * in the line, an outside link included, stays plain text: the model can't send a reader off the site from here.
 */
function SourcesLine({ text, links }: { text: string; links: boolean }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(SOURCE_LINK)) {
    if (m.index! > last) out.push(stripEntities(text.slice(last, m.index)).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
    out.push(
      links ? (
        <Link key={m.index} href={m[2]} className="text-accent underline underline-offset-2">
          {m[1]}
        </Link>
      ) : (
        m[1]
      ),
    );
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(stripEntities(text.slice(last)).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
  return (
    <p className="text-xs text-muted">
      <span className="font-semibold">Sources:</span> {out}
    </p>
  );
}

/** A name with a profile (founders only while private): in orange, and like the blue names it opens a short card
 * (hub 5989b768), with "Their profile" at its foot. The card is not printed, so a founder's printout or PDF never
 * carries the private lab's address. */
function ProfileLink({ target, text, context }: { target: ProfileTarget; text: string; context: string }) {
  return <EntityLink title={target.name} text={text} context={context} profile={target} accent />;
}

/** **bold**, *emphasis* in italics, Hebrew / Greek words tappable (a word card), and scripture references as links. */
function inlineRich(s: string, preferWork?: string, L?: ProfileLinker): ReactNode {
  // a name marked just before a chapter, across bold too ("**[[Daniel]]** 7:13"): plain text, for the verse link
  s = s.replace(new RegExp(`${ENTITY.source}(?=\\*{0,2}[\\s  ]?\\*{0,2}\\d)`, "g"), (_, t: string, shown?: string) => shown ?? t);
  const parts = s.split(/(\*\*(?:[^*]|\*(?!\*)|\*(?=\*\*))+\*\*)/g);
  // the line around each part, for the profile rules ("**Thomas** Aquinas" is not the apostle)
  const around = (i: number): [string, string] => (L ? [stripEntities(parts.slice(0, i).join("")), stripEntities(parts.slice(i + 1).join(""))] : ["", ""]);
  return parts.map((part, i) => {
    const [pre, post] = around(i);
    return part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i}>{withEntities(part.slice(2, -2), preferWork, L, `${pre}**`, `**${post}`)}</strong>
    ) : (
      <Fragment key={i}>{withEntities(part, preferWork, L, pre, post)}</Fragment>
    );
  });
}

/** People and places the model marked [[Title|text]]: blue, with a Wikipedia card (entity-link.tsx, ticket 839c4446). */
function withEntities(s: string, preferWork?: string, L?: ProfileLinker, pre = "", post = ""): ReactNode {
  if (!s.includes("[[")) return withWords(s, preferWork, L, pre, post);
  // "[[Isaiah]] 53" or "[[Mark the Evangelist|Mark]] 1:1": a book with a chapter, so plain text for the verse link
  // (any space, a no-break one too; hub e3260164: "Daniel 7:13" became a card about Daniel).
  s = s.replace(new RegExp(`${ENTITY.source}(?=[\\s  ]?\\d)`, "g"), (_, t: string, shown?: string) => shown ?? t);
  if (!s.includes("[[")) return withWords(s, preferWork, L, pre, post);
  // and never a name inside a verse reference the text holds: that stays the verse link
  {
    let plainAt = 0;
    let last = 0;
    const spans: { start: number; end: number; at: number; len: number; shown: string }[] = [];
    for (const m of s.matchAll(ENTITY)) {
      plainAt += m.index! - last;
      const shown = m[2] ?? m[1];
      spans.push({ start: plainAt, end: plainAt + shown.length, at: m.index!, len: m[0].length, shown });
      plainAt += shown.length;
      last = m.index! + m[0].length;
    }
    const refs = findRefs(stripEntities(s), preferWork);
    for (const sp of spans.filter((x) => refs.some((rf) => x.start < rf.end && x.end > rf.start)).reverse())
      s = s.slice(0, sp.at) + sp.shown + s.slice(sp.at + sp.len);
    if (!s.includes("[[")) return withWords(s, preferWork, L, pre, post);
  }
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of s.matchAll(ENTITY)) {
    if (m.index! > last)
      out.push(<Fragment key={`t${last}`}>{withWords(s.slice(last, m.index), preferWork, L, pre + stripEntities(s.slice(0, last)), stripEntities(s.slice(m.index)) + post)}</Fragment>);
    // a marked name with a profile keeps its Wikipedia card, and the card links the profile (first mention only)
    const pk = L ? entityProfile(L.idx, m[1].trim(), (m[2] ?? m[1]).trim(), L.ctx) : null;
    const profile = L && pk && claim(L, pk) ? L.idx.targets[pk] : undefined;
    out.push(<EntityLink key={`e${m.index}`} title={m[1].trim()} text={(m[2] ?? m[1]).trim()} context={stripEntities(s).slice(0, 400)} profile={profile} />);
    last = m.index! + m[0].length;
  }
  if (last < s.length) out.push(<Fragment key={`t${last}`}>{withWords(s.slice(last), preferWork, L, pre + stripEntities(s.slice(0, last)), post)}</Fragment>);
  return out;
}

/** *italic* stretches (with what comes just before) and runs of Hebrew / Greek letters. (No lookbehind: older
 * Safari can't parse it.) */
const FOREIGN = /(^|[\s(“"'‘])\*([^*\s][^*]{0,60}?)\*(?=[\s.,;:!?)”"'’]|$)|([֐-׿Ͱ-Ͽἀ-῿][֐-׿Ͱ-Ͽἀ-῿̀-ͯ]*)/g;
/** A romanized italic word worth looking up: marked like a transliteration (ḥ, ē, ʼ…), or just after the word
 * "Hebrew", "Greek" or "Aramaic" ("the Greek *logos*"). Plain English italics (*very*, *holy*) stay italics. */
const marked = (w: string, before: string) => /[^\x00-\x7F]|['’‘]/.test(w) || /\b(Hebrew|Greek|Aramaic)\b[^.!?]{0,40}$/i.test(before);
/** "sure": marked like a transliteration or named as Hebrew / Greek; otherwise a plain spelling (cherem, parthenos)
 * that is looked up only if it isn't an everyday English word (*very*, *holy*). */
const lookupable = (w: string, before: string): "sure" | "check" | null =>
  !looksForeign(w) || w.length < 3 ? null : marked(w, before) ? "sure" : w.length >= 4 ? "check" : null;
function withWords(s: string, preferWork?: string, L?: ProfileLinker, pre = "", post = ""): ReactNode {
  // our own pages named in the answer (/themes/forgiveness, [a theme](/themes/x)): tappable, checked paths only
  const site = findSiteLinks(s, themeIds);
  const inSite = (a: number, b: number) => site.some((l) => a < l.end && b > l.start);
  const refs = findRefs(s, preferWork).filter((r) => !inSite(r.start, r.end));
  type Piece = { start: number; end: number; node: (k: number) => ReactNode };
  const pieces: Piece[] = [
    ...site.map((l) => ({ start: l.start, end: l.end, node: (k: number) => (l.href ? <SiteLink key={k} href={l.href} label={l.label} /> : <Fragment key={k}>{l.label}</Fragment>) })),
    ...refs.map((r) => ({ start: r.start, end: r.end, node: (k: number) => <RefLink key={k} r={r} /> })),
  ];
  const inRef = (a: number, b: number) => inSite(a, b) || refs.some((r) => a < r.end && b > r.start);
  for (const m of s.matchAll(FOREIGN)) {
    const start = m.index + (m[1]?.length ?? 0);
    const end = m.index + m[0].length;
    if (inRef(start, end)) continue;
    if (m[3]) pieces.push({ start, end, node: (k) => <AiWord key={k} word={m[3]} /> });
    else {
      const inner = m[2];
      const how = /\s/.test(inner) ? null : lookupable(inner, s.slice(0, start));
      pieces.push({ start, end, node: (k) => (how ? <AiWord key={k} word={inner} italic notEnglish={how === "check"} /> : <em key={k}>{inner}</em>) });
    }
  }
  // names with a profile (founders only): first mentions, never inside a verse link or a word card
  if (L) {
    const taken = pieces.slice();
    for (const h of firstMentions(L, s, (a, b) => taken.some((p) => a < p.end && b > p.start), pre, post)) {
      const target = L.idx.targets[h.key];
      const shown = s.slice(h.start, h.end);
      pieces.push({ start: h.start, end: h.end, node: (k) => <ProfileLink key={k} target={target} text={shown} context={stripEntities(s).slice(0, 400)} /> });
    }
  }
  pieces.sort((x, y) => x.start - y.start);
  const out: ReactNode[] = [];
  let at = 0;
  // keyed by where each piece starts, so the profile links added when an answer finishes don't remount the verse
  // links and word cards around them (an open word card stays open)
  for (const p of pieces) {
    if (p.start < at) continue;
    out.push(s.slice(at, p.start));
    out.push(p.node(p.start));
    at = p.end;
  }
  out.push(s.slice(at));
  return out;
}

/** The theme ids (a theme path in an answer is a link only if the theme exists), loaded the first time an answer names one. */
let themeIds: ReadonlySet<string> | null = null;
function useThemeIds(needed: boolean) {
  const [, loaded] = useState(0);
  useEffect(() => {
    if (!needed || themeIds) return;
    let live = true;
    void loadThemeIndex().then((list) => {
      if (!list.length) return;
      themeIds = new Set(list.map((t) => t.id));
      if (live) loaded((n) => n + 1); // re-render the answer with its theme links
    });
    return () => {
      live = false;
    };
  }, [needed]);
}

/** A page of this site named in an answer (answer-links.ts): a link; on a phone the sheet steps aside, as for a verse. */
function SiteLink({ href, label }: { href: string; label: string }) {
  const wide = useMediaQuery(WIDE_QUERY, true);
  return (
    <Link href={href} prefetch={false} onClick={wide ? undefined : minimizeAi} className="text-accent underline decoration-dotted underline-offset-2 hover:decoration-solid">
      {label}
    </Link>
  );
}

/**
 * The answer and its closing "Next: question | question" line (follow-up suggestions). While the
 * answer is still streaming, a half-written "Next:" line is hidden too.
 */
function splitNext(text: string): { body: string; next: string[] } {
  const m = /\n\s*\**\s*Next\s*:?\**\s*:?\s*([^\n]*)\s*$/i.exec(text) ?? /\n\s*\**N(?:e(?:x(?:t)?)?)?$/.exec(text);
  if (!m) return { body: text, next: [] };
  const next = stripEntities(m[1] ?? "")
    .split("|")
    .map((q) => q.replace(/^[\s*"“'-]+|[\s*"”']+$/g, "").trim())
    .filter((q) => q.length > 3)
    .slice(0, 2);
  return { body: text.slice(0, m.index).trimEnd(), next };
}

/** Add the answer (with its question) to the note on that verse / chapter, keeping what's there. */
function saveAnswer(at: StudyRef, question: string | undefined, answer: string) {
  const prev = getItem("note", at)?.text ?? "";
  const q = question ? `Q: ${question.replace(/^\[About [^\]]*\]\s*/, "")}\n` : "";
  const add = `${q}AI: ${stripEntities(answer).trim()}`;
  saveNote(at, prev ? `${prev}\n\n${add}` : add);
  toast(at.verse ? "Saved to the note on this verse (My Study → Notes)" : "Saved as a chapter note (My Study → Notes)", 3500);
}

/** A small, calm helpline card (Dec 22; src/lib/helper/care.ts). One clear line first, then /help for more. */
function CareCard() {
  return (
    <span role="note" className="mt-2 block rounded-lg border border-line bg-raised px-3 py-2 text-sm">
      <span className="block font-medium">Need to talk to someone now?</span>
      <span className="mt-1 block text-muted">
        In the US or Canada, call or text <a href="tel:988" className="font-medium text-accent underline">988</a>. Elsewhere,{" "}
        <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline">
          findahelpline.com
        </a>{" "}
        lists free, confidential lines for most countries. In danger right now: call your local emergency number.
      </span>
      <Link href="/help" className="mt-1 inline-block text-xs text-accent underline">
        More ways to get help
      </Link>
    </span>
  );
}
