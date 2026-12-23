"use client";
/**
 * The in-app helper ("Ask"; Claude via /api/ask, with Gemini and Workers AI as silent fallbacks): a floating window on
 * a computer, a sheet on a phone (src/components/ai-window.tsx).
 * - The reader publishes what is on screen (chapter, versions, passage text) with setReadingContext, and every
 *   question carries where the reader is (work, book, chapter, versions, Simple or Advanced).
 * - A verse can be attached from the verse menu ("Ask about this verse": all visible translations of it).
 * - The answer streams in as events (src/lib/helper/protocol.ts): text, and actions the helper takes for the reader
 *   (open a chapter, a panel, a page; save a plan; point at a button), done here (src/lib/helper-actions.ts) and shown
 *   as short lines under the answer, tappable to redo; and, at the end, the site's own pages the answer drew on (a
 *   "Sources" row of links, src/lib/helper/sources.ts).
 * - The conversation is kept for this browser tab only (sessionStorage; never on the server); the window's position,
 *   size and "In depth" are kept on this device.
 */
import { useSyncExternalStore } from "react";
import type { StudyRef } from "./storage";
import { isPrivate, PrivateModeError } from "./privacy";
import { toast } from "./ui-store";
import { isSimple } from "./mode";
import { getSettings } from "./settings";
import { catalog } from "./catalog";
import { SITE_SIDE } from "./site";
import { cleanChoice, cleanOff, effectiveOff, showingLabel } from "./my-scriptures";
import { describeChanges } from "./helper/setup";
import { isHelperAction, isSource, MAX_QUESTION, MAX_SOURCES, parseEvents, type HelperAction, type Source } from "./helper/protocol";
import { answerHasCrisisLine, careLevel } from "./helper/care";

import { isWide, movesScreen, performAction } from "./helper-actions";

/** `state`/`picked`: how the reader answered a card (a tapped choice, Save, Apply, Not now); kept with the conversation. */
export type CardState = "answered" | "saved" | "applied" | "dismissed";
export type ActionLine = { action: HelperAction; line: string; failed?: boolean; state?: CardState; picked?: string };
/** `at`: the verse (or chapter) the question was about — where "Save as note" puts the answer. */
export type ChatMsg = {
  role: "user" | "model";
  text: string;
  ref?: string;
  error?: boolean;
  at?: StudyRef;
  /** What the helper did for the reader while answering, in order. */
  actions?: ActionLine[];
  /** What it is doing right now ("Searching KJV…"), while the answer is coming. */
  status?: string;
  /** The reader's words called for the helpline card (care.ts); shown beside this answer. */
  care?: boolean;
  /**
   * The site's pages the answer really drew on (the server's "sources" event; sources.ts). Undefined: an answer from
   * before Dec 23 (or still coming), whose own "Sources:" line, if any, is shown as before; an array (even empty): the
   * app's list, and a line the model wrote anyway is hidden.
   */
  sources?: Source[];
};
export type AttachedVerse = { reference: string; at?: StudyRef; texts: { abbr: string; name: string; language: string; text: string }[] };
export type ReadingContext = {
  /** Where the reader is (for links and notes). */
  at: StudyRef;
  reference: string; // "John 3"
  work: string; // "Bible"
  versions: { id: string; abbr: string; name: string; language: string }[];
  /** Chapter text of the visible versions (built when a question is sent; only the fallback services use it). */
  passage: () => string;
};
export type WinBox = { x: number; y: number; w: number; h: number };

type Chat = {
  open: boolean;
  minimized: boolean;
  busy: boolean;
  messages: ChatMsg[];
  attached: AttachedVerse | null;
  box: WinBox | null;
  /** Desktop (hub c86e65d7): docked as a full-height panel at the right, beside the reading, instead of floating. */
  docked: boolean;
  /** The docked panel's width (px); null = the default. */
  dockW: number | null;
  /** Server has a helper service configured (null = not checked yet). */
  ready: boolean | null;
  /** "In depth": longer, more thorough answers (slower). */
  deep: boolean;
  /** A question to put in the box when the window opens (openAi with a prefill; `id` tells two of the same apart). */
  draft: { text: string; id: number } | null;
};

const KEY = "gs:ai:v1"; // this device: open / minimized, the window box, docked (and its width), In depth
const TALK = "va-helper-talk:v1"; // this tab: the conversation
let chat: Chat = { open: false, minimized: false, busy: false, messages: [], attached: null, box: null, docked: false, dockW: null, ready: null, deep: false, draft: null };
const SERVER = chat;
let loaded = false;
let readingCtx: ReadingContext | null = null;
const subs = new Set<() => void>();

function persist() {
  try {
    const { open, minimized, box, docked, dockW, deep } = chat;
    localStorage.setItem(KEY, JSON.stringify({ open, minimized, box, docked, dockW, deep }));
  } catch {
    /* private mode */
  }
  try {
    // (the "Searching…" status is only for the answer being written)
    sessionStorage.setItem(TALK, JSON.stringify(chat.messages.slice(-40).map((m) => ({ ...m, status: undefined }))));
  } catch {
    /* storage blocked */
  }
}
function set(patch: Partial<Chat>, save = true) {
  chat = { ...chat, ...patch };
  if (save) persist();
  subs.forEach((l) => l());
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Chat>;
    let talk: unknown = [];
    try {
      talk = JSON.parse(sessionStorage.getItem(TALK) ?? "[]");
    } catch {
      /* storage blocked */
    }
    chat = {
      ...chat,
      open: !!s.open,
      minimized: !!s.minimized,
      messages: Array.isArray(talk)
        ? (talk as ChatMsg[])
            .filter((m) => m && typeof m.text === "string")
            // An answer cut off by closing the page would show "Thinking…" forever (and an empty turn
            // makes the next request fail).
            // action lines are redone on a tap: only well-formed ones come back from storage
            .map((m) => ({
              ...m,
              actions: Array.isArray(m.actions) ? m.actions.filter((a) => !!a && typeof a.line === "string" && isHelperAction(a.action)) : undefined,
              // links under the answer: only well-formed ones (our own addresses) come back from storage
              sources: Array.isArray(m.sources) ? m.sources.filter(isSource).slice(0, MAX_SOURCES) : undefined,
            }))
            .map((m) => (m.role === "model" && !m.text && !m.actions?.length ? { ...m, text: "(no answer — the page was closed)", error: true } : m))
        : [],
      box: s.box ?? null,
      docked: s.docked === true,
      dockW: typeof s.dockW === "number" && isFinite(s.dockW) ? s.dockW : null,
      deep: s.deep === true,
    };
    // The conversation used to be kept on the device (before Dec 2): it now lasts only for the tab.
    if (Array.isArray((s as { messages?: unknown }).messages)) persist();
  } catch {
    /* ignore */
  }
  if (isPrivate()) {
    // Private mode: the helper is off, don't even ask the server; checked again on the next render once it's turned off
    loaded = false;
    return set({ ready: false, open: false }, false);
  }
  if (window.location.hash.startsWith("#vamove=") || (window as Window & { __vaMoving?: boolean }).__vaMoving) {
    // Arriving from the other site with the reader's data: the page takes it in and reloads at once, so the
    // "is the helper on?" request waits for that (cut off by the reload, it left a CORS error in the console).
    loaded = false;
    return;
  }
  fetch("/api/ask")
    .then((r) => (r.ok ? r.json() : { ready: false }))
    .then((d: { ready?: boolean }) => set({ ready: !!d.ready }, false))
    .catch(() => set({ ready: false }, false));
}

export function useAiChat() {
  return useSyncExternalStore(
    (l) => {
      load();
      subs.add(l);
      return () => subs.delete(l);
    },
    () => chat,
    () => SERVER,
  );
}

/**
 * Just "the helper is showing and set to dock" (the app shell makes room for it): a yes / no, so the shell re-renders
 * only when that changes, not on every word of an answer streaming in.
 */
export function useAiDockShowing() {
  return useSyncExternalStore(
    (l) => {
      load();
      subs.add(l);
      return () => subs.delete(l);
    },
    () => chat.docked && !!chat.ready && chat.open && !chat.minimized,
    () => false,
  );
}

export const setReadingContext = (c: ReadingContext | null) => {
  readingCtx = c;
  set({}, false); // new snapshot: the window's title shows the chapter
};
export const getReadingContext = () => readingCtx;

/** Private mode: the helper stays closed and says why (src/lib/privacy.ts). */
const aiOff = () => {
  if (!isPrivate()) return false;
  toast(new PrivateModeError("The helper").message, 5000);
  return true;
};
let draftId = 0;
/** A question to send once the answer being written is done (openAi with `send` while busy). */
let queued: string | null = null;
/**
 * Opens (or restores) the helper. With `prefill`, that question goes in the box for the reader to send or change;
 * with `{ send: true }`, it is asked at once (the empty helper's chips, Settings' "show you around"). A non-string
 * (a click event passed through) counts as no prefill.
 */
export const openAi = (prefill?: unknown, opts?: { send?: boolean }) => {
  if (aiOff()) return;
  const text = typeof prefill === "string" ? prefill.trim().slice(0, MAX_QUESTION) : "";
  set({ open: true, minimized: false, ...(text && !opts?.send ? { draft: { text, id: ++draftId } } : {}) });
  if (!text || !opts?.send) return;
  if (chat.busy) queued = text; // an answer is still coming: asked as soon as it's done
  else void sendAi(text);
};
/** The window has put the draft in its box. */
export const takeAiDraft = () => set({ draft: null }, false);
export const minimizeAi = () => set({ minimized: true });
export const closeAi = () => set({ open: false, minimized: false });
export const setAiBox = (box: WinBox) => set({ box });
/**
 * Desktop: the helper docked at the right as a full-height side panel (true) or a floating window (false). Only where
 * it is drawn changes (same window, same conversation, an answer still streaming keeps streaming); remembered on this
 * device. Phones, narrow screens and too little room left beside the reading always float (ai-dock.ts), the choice kept.
 */
export const setAiDocked = (docked: boolean) => set({ docked });
export const setAiDockW = (dockW: number | null) => set({ dockW });
export const setAiDeep = (deep: boolean) => set({ deep });
export const detachVerse = () => set({ attached: null }, false);
export const clearAiChat = () => set({ messages: [], attached: null });
export function askAboutVerse(v: AttachedVerse) {
  if (aiOff()) return;
  set({ open: true, minimized: false, attached: v });
}

let controller: AbortController | null = null;
/**
 * The page is being left or reloaded: that cuts the answer off, and it isn't a connection problem. (Moving between
 * chapters keeps the page, but right after the site is updated the next click loads the page afresh. Ticket b0b7add8.)
 */
let leaving = false;
if (typeof window !== "undefined") {
  const away = () => {
    leaving = true;
  };
  window.addEventListener("beforeunload", away);
  window.addEventListener("pagehide", away);
  window.addEventListener("pageshow", () => {
    leaving = false;
  });
}
export function stopAi() {
  queued = null; // (stopping drops a waiting question too)
  controller?.abort();
}

/** The reader answered a card (tapped Save, Apply, Not now or a choice): kept on that action line, with the conversation. */
export function setCardState(msg: number, idx: number, patch: Pick<ActionLine, "state" | "picked">) {
  const msgs = chat.messages.slice();
  const m = msgs[msg];
  if (!m?.actions?.[idx]) return;
  msgs[msg] = { ...m, actions: m.actions.map((a, i) => (i === idx ? { ...a, ...patch } : a)) };
  set({ messages: msgs });
}
/** A tapped answer: marked as picked, and sent as the reader's reply. */
export function answerChoice(msg: number, idx: number, text: string) {
  if (chat.busy) return;
  setCardState(msg, idx, { state: "answered", picked: text });
  void sendAi(text);
}

/** Do an action the helper sent (or the reader tapped its line again). On a phone the sheet steps aside to show it. */
export function runAction(a: ActionLine, again = false): boolean {
  const ok = performAction(a.action, again);
  if (ok && movesScreen(a.action) && !isWide()) {
    minimizeAi();
    toast(`${a.line}. Tap Ask to see the answer.`, 3500);
  }
  return ok;
}

/** Where the reader is, for the helper (the "[Page: …]" line, src/lib/helper/prompt.ts). */
function pageContext() {
  const ctx = readingCtx;
  return {
    path: window.location.pathname.slice(0, 300),
    ...(ctx
      ? {
          work: ctx.at.work,
          workName: ctx.work,
          book: ctx.at.book,
          chapter: ctx.at.chapter,
          reference: ctx.reference,
          versions: ctx.versions.slice(0, 20).map((v) => ({ id: v.id, abbr: v.abbr, language: v.language })),
        }
      : {}),
    mode: isSimple() ? "simple" : "advanced",
    ...scopeContext(),
  };
}

/** The reader's chosen scriptures and look, so a proposed plan stays inside them (Verses Across only). */
function scopeContext() {
  if (SITE_SIDE !== "scriptures") return {};
  const st = getSettings();
  const ids = catalog.religions.map((r) => r.id);
  const trads = cleanChoice(st.myScriptures).filter((id) => ids.includes(id));
  const off = effectiveOff(trads, cleanOff(st.addonsOff));
  const label = showingLabel(trads, (id) => catalog.religions.find((r) => r.id === id)?.name, "Everything", off);
  return {
    scope: { label: label.slice(0, 80), trads, off, canon: st.bibleCanon },
    prefs: { size: st.fontSize, look: st.uiPalette, theme: st.theme },
  };
}

/** What an earlier turn of the helper looked like in words (cards have no text of their own): the next request carries it. */
function historyText(m: ChatMsg): string {
  const notes = (m.actions ?? []).flatMap((a) => {
    const x = a.action;
    if (x.kind === "ask_choice") return [`[You asked the reader: ${x.question}]`];
    if (x.kind === "propose_plan") return [`[You showed a plan preview "${x.title}", ${x.days.length} days: ${a.state === "saved" ? "the reader saved it" : a.state === "dismissed" ? "the reader wants to change it" : "not saved yet"}]`];
    if (x.kind === "propose_settings") return [`[You proposed these settings (${describeChanges(x.changes).join("; ")}): ${a.state === "applied" ? "the reader applied them" : a.state === "dismissed" ? "the reader said not now" : "not answered yet"}]`];
    return [];
  });
  return [m.text, ...notes].filter(Boolean).join("\n");
}

export async function sendAi(question: string) {
  const q = question.trim().slice(0, MAX_QUESTION);
  if (chat.busy || (!q && !chat.attached) || aiOff()) return;
  const ctx = readingCtx;
  const attached = chat.attached;
  const at = attached?.at ?? ctx?.at;
  const userMsg: ChatMsg = { role: "user", text: q || "Please explain this verse.", ref: attached?.reference, at };
  // Earlier turns: text only, the newest last (the server trims further)
  const history = chat.messages
    .filter((m) => !m.error && (m.text || m.actions?.length))
    .map((m) => ({ role: m.role === "model" ? ("assistant" as const) : ("user" as const), text: (m.ref ? `[About ${m.ref}] ` : "") + historyText(m).slice(0, 4000) }))
    .filter((t) => t.text)
    .slice(-16);
  set({ messages: [...chat.messages, userMsg, { role: "model", text: "", at }], busy: true, attached: null });

  controller = new AbortController();
  let text = "";
  const update = (patch: Partial<ChatMsg>, save = false) => {
    const msgs = chat.messages.slice();
    msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], ...patch };
    set({ messages: msgs }, save);
  };
  // the helpline card also from here, so it shows even when the request fails (busy, too long, offline): Fable, Dec 22
  if (careLevel(q) === 2) update({ care: true }, true);
  const actions: ActionLine[] = [];
  const savedPlans = new Set<string>();
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        question: q,
        history,
        page: pageContext(),
        verse: attached,
        // only the fallback services read the passage (Claude fetches exact text with its own tools)
        context: ctx ? { reference: ctx.reference, work: ctx.work, versions: ctx.versions.map(({ abbr, name, language }) => ({ abbr, name, language })), passage: ctx.passage().slice(0, 24000) } : null,
        depth: chat.deep ? "deep" : "standard",
      }),
    });
    if (!res.ok || !res.body) {
      const err = ((await res.json().catch(() => ({}))) as { error?: string }).error;
      update({ text: err ?? `Something went wrong (error ${res.status}).`, error: true });
    } else {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let failed: string | null = null;
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const { events, rest } = parseEvents(buf);
        buf = rest;
        for (const e of events) {
          if (e.t === "text") {
            text += e.d;
            // the model gave a crisis line (another language, or words the check missed): show the card too. These
            // numbers only appear in the risk rule's answers; the gentler "distress" line names findahelpline.com and
            // gets no card (care.ts)
            update(answerHasCrisisLine(text) ? { text, status: undefined, care: true } : { text, status: undefined });
          } else if (e.t === "status") update({ status: e.d });
          else if (e.t === "care") update({ care: true }, true);
          else if (e.t === "reset") {
            // a refusal, or Claude failing and another service starting over: its text and its action lines go
            // (what an action already did on screen stays done)
            text = "";
            actions.length = 0;
            update({ text, actions: undefined, sources: undefined, status: undefined });
          } else if (e.t === "action") {
            const line: ActionLine = { action: e.action, line: e.line };
            // the same plan twice in one answer (same title and number of days) is saved once
            const planKey = e.action.kind === "create_plan" ? `${e.action.title}|${e.action.days.length}` : null;
            const repeat = !!planKey && savedPlans.has(planKey);
            if (planKey) savedPlans.add(planKey);
            if (!runAction(line, repeat)) line.failed = true;
            actions.push(line);
            update({ actions: actions.slice(), status: undefined });
          } else if (e.t === "sources") update({ sources: e.d.filter(isSource).slice(0, MAX_SOURCES) });
          else if (e.t === "error") failed = e.d;
          else if (e.t === "done") finished = true;
        }
      }
      if (failed) update({ text: text ? `${text}\n\n${failed}` : failed, error: !text, status: undefined });
      else if (!text.trim() && !actions.length) update({ text: "No answer came back. Please try again.", error: true, status: undefined });
      else if (!finished) update({ text: text + " …(the answer was cut off)", status: undefined });
    }
  } catch (e) {
    if (leaving)
      update({
        text: (text ? text + " …" : "") + "(The page reloaded, probably because the site was just updated, before the answer finished. Please ask again.)",
      });
    else if ((e as Error).name === "AbortError") update({ text: text ? text + " …(stopped)" : "(stopped)" });
    else update({ text: text || "Couldn’t reach the helper. Check your connection and try again.", error: !text });
  } finally {
    controller = null;
    update({ status: undefined });
    set({ busy: false });
    if (queued) {
      const next = queued;
      queued = null;
      void sendAi(next);
    }
  }
}
