/**
 * Safety in study groups, on this device (Dec 22: docs/psychology-for-people-and-ai.md rec. 6; the open directory lets
 * strangers into a chat). Mute a member (their messages fold to one line), hide one message, and the report a reader
 * sends about one message. Mutes and hidden messages stay in this browser only: never synced, never sent anywhere.
 * Pure (a storage can be passed in), so scripts/test-group-safety.mts can run it in Node.
 */
import { MESSAGE_REPORT_REASONS, MESSAGE_TEXT_MAX, LISTING, type MessageReportReason } from "./open-groups";

export const SAFETY_KEY = "va-group-safety:v1";
/** Per group (by code): muted member ids, hidden message ids. */
export type GroupSafety = { muted: string[]; hidden: string[] };
/** (Dec 29) Stored per group beside them: the taken-back messages whose "took back a message" line was dismissed. */
type All = Record<string, Partial<GroupSafety> & { gone?: string[] }>;
export type SafetyStore = Pick<Storage, "getItem" | "setItem">;

/** At most this many per group (the oldest go first); the chat keeps 300 messages, so hidden ids beyond that are stale. */
export const MAX_MUTED = 200;
export const MAX_HIDDEN = 400;
/** (Dec 29) Dismissed take-back lines kept per group (the server lists at most 50 at a time, from the last 90 days). */
export const MAX_DISMISSED = 200;

const EMPTY: GroupSafety = { muted: [], hidden: [] };
const local = (): SafetyStore | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null; // (storage blocked)
  }
};
const strings = (v: unknown, max: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 80).slice(-max) : []);

/**
 * An in-memory copy per storage (Fable, Dec 22): a mute or hide holds for this page view even when the browser won't
 * save (storage full, blocked, or none). Another tab's change clears the copy (the storage event), so it's read again.
 */
const memory = new Map<SafetyStore | null, All>();
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === SAFETY_KEY || e.key === null) {
      memory.clear();
      version++;
      subs.forEach((l) => l());
    }
  });

function readAll(store: SafetyStore | null): All {
  const had = memory.get(store);
  if (had) return { ...had };
  let all: All = {};
  try {
    const v = JSON.parse(store?.getItem(SAFETY_KEY) ?? "{}");
    if (v && typeof v === "object" && !Array.isArray(v)) all = v as All;
  } catch {
    /* damaged: nothing */
  }
  memory.set(store, all);
  return { ...all };
}

/** One group's mutes and hidden messages (cleaned: a damaged entry reads as nothing). */
export function readSafety(code: string, store: SafetyStore | null = local()): GroupSafety {
  const g = readAll(store)[code];
  if (!g) return EMPTY;
  return { muted: strings(g.muted, MAX_MUTED), hidden: strings(g.hidden, MAX_HIDDEN) };
}

const subs = new Set<() => void>();
let version = 0;
/** For useSyncExternalStore: a number that changes with every save here. */
export const safetyVersion = () => version;
export function subscribeSafety(l: () => void) {
  subs.add(l);
  return () => {
    subs.delete(l);
  };
}

/** `gone` left out: the group's dismissed take-back lines stay as they were. */
function write(code: string, next: GroupSafety & { gone?: string[] }, store: SafetyStore | null) {
  const all = readAll(store);
  const gone = next.gone ?? strings(all[code]?.gone, MAX_DISMISSED);
  if (!next.muted.length && !next.hidden.length && !gone.length) delete all[code];
  else all[code] = { muted: next.muted.slice(-MAX_MUTED), hidden: next.hidden.slice(-MAX_HIDDEN), ...(gone.length ? { gone: gone.slice(-MAX_DISMISSED) } : {}) };
  memory.set(store, all);
  try {
    store?.setItem(SAFETY_KEY, JSON.stringify(all));
  } catch {
    /* full or blocked: the in-memory copy holds it for this page view */
  }
  version++;
  subs.forEach((l) => l());
}

const toggle = (list: string[], id: string, on: boolean) => (on ? (list.includes(id) ? list : [...list, id]) : list.filter((x) => x !== id));

/** Mute (or unmute) a member of a group, on this device. */
export function setMuted(code: string, memberId: string, on: boolean, store: SafetyStore | null = local()) {
  const s = readSafety(code, store);
  write(code, { ...s, muted: toggle(s.muted, memberId, on) }, store);
}
/** Hide (or show again) one message, on this device. */
export function setHidden(code: string, msgId: string, on: boolean, store: SafetyStore | null = local()) {
  const s = readSafety(code, store);
  write(code, { ...s, hidden: toggle(s.hidden, msgId, on) }, store);
}

/**
 * (Dec 29, Fable follow-up) The taken-back messages whose "took back a message · Report…" line this device dismissed
 * (on this device only, like mutes; never sent anywhere).
 */
export function readDismissed(code: string, store: SafetyStore | null = local()): string[] {
  return strings(readAll(store)[code]?.gone, MAX_DISMISSED);
}
export function setDismissed(code: string, msgId: string, store: SafetyStore | null = local()) {
  write(code, { ...readSafety(code, store), gone: toggle(readDismissed(code, store), msgId, true) }, store);
}

/** Forget a group's mutes, hidden messages and dismissed take-back lines (leaving the group, Dec 22). */
export function clearGroupSafety(code: string, store: SafetyStore | null = local()) {
  if (readAll(store)[code]) write(code, { muted: [], hidden: [], gone: [] }, store);
}

/** How a chat line shows: as it is, folded because its sender is muted, or folded because I hid it. */
export function lineView(s: GroupSafety, line: { id: string; from: string; mine: boolean }): "show" | "muted" | "hidden" {
  if (line.mine) return "show"; // (my own lines are never folded)
  if (s.hidden.includes(line.id)) return "hidden";
  if (s.muted.includes(line.from)) return "muted";
  return "show";
}

/** What the report of one message sends (POST /api/group/<gid>/chat/report, src/lib/group-listings-server.ts). */
/** `cth` (Dec 29): the SHA-256 (hex) of the message's sealed bytes as this device got them: a message its sender took
 * back can still be reported with it (the server matches it to the message's tombstone). */
/** `rec` (Dec 29, follow-up): a message its sender took back, reported by the id of the server's record alone (no words
 * and no hash: this device no longer has it, e.g. the chat was reopened); the server checks the record concerns them. */
export type MessageReport = { msg: string; reason: MessageReportReason; note: string; text?: string; cth?: string; rec?: true };
const REASON_IDS = new Set<string>(MESSAGE_REPORT_REASONS.map((r) => r.id));

/**
 * The report's body. The message's words go only when the reader ticked "include" (the server can't read the chat);
 * nothing about the reader or the sender is in it (the member key in the header only proves membership).
 */
export function buildMessageReport(o: { msgId: string; reason: string; note: string; includeText: boolean; text: string; ctHash?: string; record?: boolean }): MessageReport {
  const report: MessageReport = {
    msg: o.msgId,
    reason: (REASON_IDS.has(o.reason) ? o.reason : "other") as MessageReportReason,
    note: o.note.trim().slice(0, LISTING.note),
  };
  if (o.includeText && o.text.trim()) report.text = o.text.slice(0, MESSAGE_TEXT_MAX);
  if (o.ctHash && /^[a-f0-9]{64}$/.test(o.ctHash)) report.cth = o.ctHash;
  else if (o.record) {
    report.rec = true;
    delete report.text; // (a record has no words here to send)
  }
  return report;
}
