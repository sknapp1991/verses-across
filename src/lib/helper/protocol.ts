/**
 * The helper's wire format (src/app/api/ask/route.ts → src/lib/ai-chat.ts): one JSON object per line (NDJSON).
 * Shared by the Worker and the browser, so it has no imports from either side.
 *
 *   {"t":"text","d":"…"}            a piece of the answer
 *   {"t":"status","d":"Searching…"} what the helper is doing (a server tool is running); replaced by the next event
 *   {"t":"action","action":{…},"line":"Opened John 3 · Spanish beside it"}
 *                                   something for the browser to do (open a chapter, a panel…); `line` is shown, tappable to redo
 *   {"t":"reset"}                   throw away the answer text so far (a refusal, or a fallback model starting over)
 *   {"t":"error","d":"…"}           a plain-words error; the answer ends
 *   {"t":"done"}                    the answer is complete
 */
import type { BookRef } from "../catalog";

export type PanelName = "settings" | "my-study" | "plans" | "search" | "themes" | "about" | "tour" | "groups" | "articles" | "study-lab";
export type HighlightTarget = "menu" | "home" | "search" | "listen" | "ask" | "my-study" | "plans" | "versions" | "display-options" | "settings";

export type HelperAction =
  | { kind: "open_passage"; ref: BookRef; verse?: string; versions?: string[] }
  | { kind: "open_panel"; panel: PanelName; section?: string; query?: string }
  | { kind: "open_page"; path: string }
  | { kind: "create_plan"; title: string; days: { refs: BookRef[]; note?: string }[] }
  | { kind: "highlight"; target: HighlightTarget };

export type HelperEvent =
  | { t: "text"; d: string }
  | { t: "status"; d: string }
  | { t: "action"; action: HelperAction; line: string }
  | { t: "reset" }
  | { t: "error"; d: string }
  | { t: "done" };

/** A question is at most this long (the box stops there; the Worker refuses longer). */
export const MAX_QUESTION = 2000;

export const encodeEvent =(e: HelperEvent) => JSON.stringify(e) + "\n";

const KINDS = new Set(["open_passage", "open_panel", "open_page", "create_plan", "highlight"]);
function isEvent(x: unknown): x is HelperEvent {
  if (!x || typeof x !== "object") return false;
  const e = x as { t?: unknown; d?: unknown; action?: { kind?: unknown }; line?: unknown };
  switch (e.t) {
    case "text":
    case "status":
    case "error":
      return typeof e.d === "string";
    case "action":
      return !!e.action && typeof e.action === "object" && KINDS.has(String(e.action.kind)) && typeof e.line === "string";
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
