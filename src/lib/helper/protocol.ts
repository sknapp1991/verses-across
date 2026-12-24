/**
 * The helper's wire format (src/app/api/ask/route.ts → src/lib/ai-chat.ts): one JSON object per line (NDJSON).
 * Shared by the Worker and the browser, so it imports nothing that belongs to only one side.
 *
 *   {"t":"text","d":"…"}            a piece of the answer
 *   {"t":"status","d":"Searching…"} what the helper is doing (a server tool is running); replaced by the next event
 *   {"t":"action","action":{…},"line":"Opened John 3 · Spanish beside it"}
 *                                   something for the browser to do (open a chapter, a panel…); `line` is shown, tappable to redo
 *                                   Interactive kinds (ask_choice, propose_plan, propose_settings) are cards the reader answers
 *                                   in the chat: they do nothing by themselves (src/components/helper-cards.tsx)
 *   {"t":"care"}                    the reader's words call for the helpline card (src/lib/helper/care.ts); shown beside the answer
 *   {"t":"sources","d":[{…}]}       "Pages on this site": what the tools read or the answer links (src/lib/helper/sources.ts), sent once
 *                                   before "done": passages, reference entries, and themes and articles the answer links. Empty when none.
 *                                   Clients from before Dec 23 skip it (parseEvents drops unknown events).
 *   {"t":"reset"}                   throw away the answer text so far (a refusal, or a fallback model starting over)
 *   {"t":"error","d":"…"}           a plain-words error; the answer ends
 *   {"t":"done"}                    the answer is complete
 */
import type { BookRef } from "../catalog";
import { isSettingsChanges, type SettingsChanges } from "./setup";
import { safeInternalPath } from "./paths";

export type PanelName = "settings" | "my-study" | "plans" | "search" | "themes" | "about" | "tour" | "groups" | "articles" | "study-lab";
export type HighlightTarget = "menu" | "home" | "search" | "listen" | "ask" | "my-study" | "plans" | "versions" | "display-options" | "settings";

export type HelperAction =
  | { kind: "open_passage"; ref: BookRef; verse?: string; versions?: string[] }
  | { kind: "open_panel"; panel: PanelName; section?: string; query?: string }
  | { kind: "open_page"; path: string }
  | { kind: "create_plan"; title: string; days: { refs: BookRef[]; note?: string }[] }
  | { kind: "highlight"; target: HighlightTarget }
  /** Tap-answer question (owner idea, Dec 15): buttons in the chat; a tap is sent as the reader's reply. */
  | { kind: "ask_choice"; question: string; options: string[]; allowOther?: boolean }
  /** A plan to preview; saved only when the reader taps Save (saveCustomPlan). */
  | { kind: "propose_plan"; title: string; days: { refs: BookRef[]; note?: string }[] }
  /** Whitelisted setting changes to confirm; nothing changes until the reader taps Apply (setup.ts). */
  | { kind: "propose_settings"; changes: SettingsChanges };

/** The kinds that are cards in the chat rather than a line under the answer. */
export const isCardAction = (a: HelperAction) => a.kind === "ask_choice" || a.kind === "propose_plan" || a.kind === "propose_settings";

/**
 * One page the answer drew on: a chapter ("passage"), one of our reference entries ("ref"), a theme or an article. Our
 * own addresses only (SOURCE_HREF, and safeInternalPath).
 */
export type SourceKind = "passage" | "ref" | "theme" | "article";
export type Source = { kind: SourceKind; label: string; href: string };
/** At most this many in one answer. */
export const MAX_SOURCES = 6;
/** Our own pages only: a chapter (/read/work/book/chapter, optionally ?v= versions and a #v verse), a reference entry, a theme or an article. */
export const SOURCE_HREF = /^\/(?:read\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[0-9]{1,4}(?:\?v=[A-Za-z0-9_,-]{1,200})?(?:#v[0-9]{1,4})?|(?:ref|themes|articles)\/[a-z0-9][a-z0-9-]{0,80})$/;
/**
 * A "Sources:" line the model wrote itself (one line, its end trimmed; group 1 is the rest): shown as before for an
 * answer from before Dec 23, hidden beside the app's list (ai-window.tsx) and dropped from shared text (ai-share.ts).
 */
export const MODEL_SOURCES_LINE = /^\s*\*{0,2}Sources(?::\*{0,2}|\*{0,2}:)\s*(\S.*)$/i;
const SOURCE_KINDS: readonly string[] = ["passage", "ref", "theme", "article"];
/**
 * safeInternalPath too (the ?v= versions, already checked by SOURCE_HREF, taken off first). A reference entry is the
 * one kind it doesn't list (the helper may not open those itself): SOURCE_HREF alone holds that one.
 */
const safeSource = (href: string) => href.startsWith("/ref/") || safeInternalPath(href.replace(/\?v=[A-Za-z0-9_,-]+/, "")) !== null;
/** The shape of one source (from the stream, or restored from the tab's storage), checked field by field. */
export function isSource(x: unknown): x is Source {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  return (
    typeof s.kind === "string" &&
    SOURCE_KINDS.indexOf(s.kind) >= 0 &&
    typeof s.label === "string" &&
    s.label.length > 0 &&
    s.label.length <= 120 &&
    typeof s.href === "string" &&
    s.href.length <= 300 &&
    SOURCE_HREF.test(s.href) &&
    safeSource(s.href)
  );
}

export type HelperEvent =
  | { t: "text"; d: string }
  | { t: "status"; d: string }
  | { t: "action"; action: HelperAction; line: string }
  | { t: "care" }
  | { t: "sources"; d: Source[] }
  | { t: "reset" }
  | { t: "error"; d: string }
  | { t: "done" };

/** A question is at most this long (the box stops there; the Worker refuses longer). */
export const MAX_QUESTION = 2000;

export const encodeEvent =(e: HelperEvent) => JSON.stringify(e) + "\n";

const str = (x: unknown): x is string => typeof x === "string";
const isRef = (r: unknown): r is BookRef => {
  const x = r as BookRef | null;
  return !!x && typeof x === "object" && str(x.work) && str(x.book) && Number.isInteger(x.chapter);
};
/** The shape of one action (from the stream, or restored from the tab's storage), checked field by field. */
export function isHelperAction(a: unknown): a is HelperAction {
  if (!a || typeof a !== "object") return false;
  const x = a as Record<string, unknown>;
  switch (x.kind) {
    case "open_passage":
      return isRef(x.ref) && (x.verse === undefined || str(x.verse)) && (x.versions === undefined || (Array.isArray(x.versions) && x.versions.every(str)));
    case "open_panel":
      return str(x.panel) && (x.section === undefined || str(x.section)) && (x.query === undefined || str(x.query));
    case "open_page":
      return str(x.path);
    case "ask_choice":
      return str(x.question) && Array.isArray(x.options) && x.options.length >= 1 && x.options.length <= 10 && x.options.every(str) && (x.allowOther === undefined || typeof x.allowOther === "boolean");
    case "propose_settings":
      return isSettingsChanges(x.changes);
    case "propose_plan":
    case "create_plan":
      return (
        str(x.title) &&
        Array.isArray(x.days) &&
        x.days.every((d: { refs?: unknown; note?: unknown }) => !!d && Array.isArray(d.refs) && d.refs.every(isRef) && (d.note === undefined || str(d.note)))
      );
    case "highlight":
      return str(x.target);
    default:
      return false;
  }
}

function isEvent(x: unknown): x is HelperEvent {
  if (!x || typeof x !== "object") return false;
  const e = x as { t?: unknown; d?: unknown; action?: unknown; line?: unknown };
  switch (e.t) {
    case "text":
    case "status":
    case "error":
      return typeof e.d === "string";
    case "action":
      return isHelperAction(e.action) && typeof e.line === "string";
    case "sources":
      return Array.isArray(e.d) && e.d.length <= MAX_SOURCES * 2 && e.d.every(isSource);
    case "care":
    case "reset":
    case "done":
      return true;
    default:
      return false;
  }
}

/**
 * Splits a growing NDJSON buffer into events. Returns the events of every complete line and the unfinished rest
 * (to prepend to the next chunk). Lines that aren't a known event are skipped, never thrown on.
 */
export function parseEvents(buffer: string): { events: HelperEvent[]; rest: string } {
  const events: HelperEvent[] = [];
  let start = 0;
  let nl: number;
  while ((nl = buffer.indexOf("\n", start)) >= 0) {
    const line = buffer.slice(start, nl).trim();
    start = nl + 1;
    if (!line) continue;
    try {
      const x: unknown = JSON.parse(line);
      if (isEvent(x)) events.push(x);
    } catch {
      /* not JSON: skip */
    }
  }
  return { events, rest: buffer.slice(start) };
}
