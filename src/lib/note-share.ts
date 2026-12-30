/**
 * Shared study notes (Dec 29, the owner's "Yeah I agree": opt-in sharing inside private study groups only; nothing
 * public; private by default; the sharer can unshare). A note is sent from the verse menu, one tap each time, into one
 * group's chat as a note card: an ordinary chat message, sealed on the device with the group's key like every other
 * line (src/lib/group-chat.ts postToGroup), so the server stores bytes it can't read. Older copies of the app show it as
 * readable text:
 *   📝 Note on John 3:16 (KJV): “what I wrote” https://versesacross.com/read/…
 * The sender can take it back (DELETE /api/group/<gid>/chat?id=…, own messages only); people who already saw it may
 * have read it, and the app says so.
 *
 * This file is the plain part (no network): the message format, who sees "Send to a group", and this device's list of
 * which notes went where (so the note shows "Shared to <group>"). That list stays on this device (it isn't synced): on
 * another device the note card in the chat still has "Take this note back" in its ⋯ menu.
 */
import { useSyncExternalStore } from "react";
import { CHAT_MAX_AGE, MESSAGE_TEXT_MAX as CHAT_MAX } from "./open-groups";

export type NoteShare = { label: string; text: string; href: string };

const PREFIX = "📝 Note on ";

/** The chat message for a note: the whole note when it fits, else clipped with "…". */
export function noteMessage(n: NoteShare): string {
  const { label, href, text, room } = tidy(n);
  const body = text.length > room ? `${text.slice(0, Math.max(0, room - 1)).trimEnd()}…` : text;
  return `${PREFIX}${label}: “${body}” ${href}`;
}
function tidy(n: NoteShare) {
  const label = n.label.replace(/\s+/g, " ").trim().slice(0, 120);
  const href = n.href.replace(/\s/g, "");
  const text = n.text.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { label, href, text, room: CHAT_MAX - (PREFIX.length + label.length + 4 + 2 + href.length) - 2 };
}
/** (Fable, Dec 29) Whether the note is too long for one chat message, and so would be cut short (said before Send). */
export function noteWillClip(n: NoteShare): boolean {
  const { text, room } = tidy(n);
  return text.length > room;
}

/** A message that is a note card, with its in-app address (null when the link isn't a reading page on this site). */
export function parseNoteMessage(text: string, origin?: string): (NoteShare & { path: string | null }) | null {
  const m = /^📝 Note on (.{1,120}?): “([\s\S]{1,1000})” (\S+)$/u.exec(text);
  if (!m) return null;
  let path: string | null = null;
  const here = origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  try {
    const u = new URL(m[3], here || undefined);
    if (here && u.origin === here && u.pathname.startsWith("/read/")) path = u.pathname + u.search + u.hash;
  } catch {
    /* not an address: shown without a link */
  }
  return { label: m[1], text: m[2], href: m[3], path };
}
export const isNoteMessage = (text: string) => text.startsWith(PREFIX);

/** "Send to a group" under a note: only with a note written, in at least one group, and not in Private mode. */
export const canShareNote = (groups: readonly unknown[], privateMode: boolean, note: string) => groups.length > 0 && !privateMode && note.trim().length > 0;

/* ---- which notes went to which group (this device only) ---- */

/** One sent note: the group (its code), the chat line's id (to take it back), when, and the words as sent. */
export type SentNote = { code: string; msg: string; at: number; text: string };
type Shares = Record<string, SentNote[]>; // by the note's study item id (study.ts itemId("note", ref))

const KEY = "va-note-shares:v1";
/** Chat lines older than this aren't shown any more: the record goes too. */
const KEEP = CHAT_MAX_AGE;
let mem: Shares | null = null; // (also the copy that's used when storage is blocked)
const subs = new Set<() => void>();
let version = 0;

function readAll(): Shares {
  if (mem) return mem;
  let raw: unknown = {};
  try {
    raw = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(KEY)) || "{}");
  } catch {
    raw = {};
  }
  const out: Shares = {};
  const cutoff = Date.now() - KEEP;
  if (raw && typeof raw === "object" && !Array.isArray(raw))
    for (const [id, list] of Object.entries(raw as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      const ok = list.filter(
        (s): s is SentNote => !!s && typeof s.code === "string" && typeof s.msg === "string" && typeof s.at === "number" && typeof s.text === "string" && s.at >= cutoff,
      );
      if (ok.length) out[id] = ok;
    }
  mem = out;
  return out;
}
function writeAll(next: Shares) {
  mem = next;
  version++;
  try {
    if (typeof localStorage !== "undefined") {
      if (Object.keys(next).length) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    }
  } catch {
    /* storage blocked (private browsing): kept for this visit */
  }
  subs.forEach((l) => l());
}
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    mem = null;
    version++;
    subs.forEach((l) => l());
  });

/** Where this note was sent (newest first), only to groups this device is still in when `codes` is given. */
export function sharesOf(noteId: string, codes?: readonly string[]): SentNote[] {
  const list = readAll()[noteId] ?? [];
  return (codes ? list.filter((s) => codes.includes(s.code)) : list).slice().sort((a, b) => b.at - a.at);
}
export function addShare(noteId: string, s: SentNote) {
  const all = readAll();
  writeAll({ ...all, [noteId]: [...(all[noteId] ?? []).filter((x) => x.msg !== s.msg), s] });
}
/** Forget a sent note by its chat line id (taken back here, or from the chat's ⋯ menu). */
export function dropShare(msg: string) {
  const all = readAll();
  const next: Shares = {};
  let changed = false;
  for (const [id, list] of Object.entries(all)) {
    const kept = list.filter((s) => s.msg !== msg);
    if (kept.length !== list.length) changed = true;
    if (kept.length) next[id] = kept;
  }
  if (changed) writeAll(next);
}
/** (tests) start again from storage */
export const resetNoteSharesForTest = () => {
  mem = null;
  version++;
};

/** The sent records for one note, kept fresh. */
export function useNoteShares(noteId: string, codes: readonly string[]): SentNote[] {
  const v = useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => version,
    () => -1,
  );
  return v < 0 ? [] : sharesOf(noteId, codes);
}
