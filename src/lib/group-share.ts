/**
 * Group chat v2 (my brother, hub 9e229ae8): a verse sent from the verse menu into a study group's chat, shown there as
 * a card; and opening the Study groups panel at one group's chat. Kept out of groups-section.tsx so the verse menu and
 * the home page don't load the whole groups panel.
 *
 * A verse travels as an ordinary chat message, so older copies of the app still show it as readable text:
 *   📖 John 3:16 (KJV) “For God so loved the world…” https://versesacross.com/read/…
 * Messages come from other people: a card's link is only followed when it is a /read/ address on this site.
 */
import { useSyncExternalStore } from "react";
import { getGroups } from "./groups";
import { openPanel } from "./ui-store";
import { deleteMyLine, postToGroup } from "./group-chat";
import { addShare, dropShare, noteMessage, type NoteShare } from "./note-share";

export type VerseShare = { label: string; text: string; href: string };

const MAX_TEXT = 600;
const clip = (s: string) => (s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 1).trimEnd()}…` : s);

/** The chat message for a verse. */
export const verseMessage = (v: VerseShare) => `📖 ${v.label} “${clip(v.text.replace(/\s+/g, " ").trim())}” ${v.href}`;

/** A message that is a verse card, with its in-app address (null when the link isn't a reading page on this site). */
export function parseVerseMessage(text: string): (VerseShare & { path: string | null }) | null {
  const m = /^📖 (.{1,120}?) “([\s\S]{1,700})” (\S+)$/u.exec(text);
  if (!m) return null;
  let path: string | null = null;
  try {
    const u = new URL(m[3], window.location.origin);
    if (u.origin === window.location.origin && u.pathname.startsWith("/read/")) path = u.pathname + u.search + u.hash;
  } catch {
    /* not an address: shown without a link */
  }
  return { label: m[1], text: m[2], href: m[3], path };
}

/* ---- the verse waiting to be sent (one at a time, this tab only) ---- */
let pending: VerseShare | null = null;
const subs = new Set<() => void>();
export const getPendingVerse = () => pending;
export function setPendingVerse(v: VerseShare | null) {
  pending = v;
  subs.forEach((l) => l());
}
export const usePendingVerse = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => pending,
    () => null,
  );

/* ---- opening a group at its chat ---- */
/**
 * Open the Study groups panel with one group's card open at its chat (the home page's Study groups tile: my
 * brother's ticket f3779423, "1 click" to a group's chat). A group of one has no chat yet: its card opens.
 */
export const GROUP_FOCUS = "va-group-focus";
let focusCode: string | null = null;
export function openGroupChat(code: string) {
  focusCode = code;
  openPanel("groups");
  window.dispatchEvent(new CustomEvent(GROUP_FOCUS, { detail: code }));
}
/** A group card mounting: was it asked for? (asked once: the next card to mount isn't) */
export function takeGroupFocus(code: string) {
  if (focusCode !== code) return false;
  focusCode = null;
  return true;
}
export const clearGroupFocus = () => {
  focusCode = null;
};

/** "Send to group" in the verse menu: the verse waits in the chat box; with one group its chat opens. */
export function shareVerseToGroup(v: VerseShare) {
  setPendingVerse(v);
  const groups = getGroups();
  if (groups.length === 1) openGroupChat(groups[0].code);
  else openPanel("groups");
}

/* ---- a study note sent to a group (Dec 29: shared study notes, src/lib/note-share.ts) ---- */

/**
 * Send a note into one group's chat as a note card (sealed with the group's key, like any message), and remember it
 * here so the note shows "Shared to <group>". Only ever called from a tap on Send under the note.
 */
export async function sendNoteToGroup(code: string, noteId: string, n: NoteShare): Promise<string | null> {
  const g = getGroups().find((x) => x.code === code);
  if (!g) return "You’re not in that group any more.";
  const r = await postToGroup(g, noteMessage(n)).catch((e) => ({ error: (e as Error).message || "Couldn’t send." }));
  if ("error" in r) return r.error;
  addShare(noteId, { code, msg: r.id, at: Date.now(), text: n.text.trim() });
  return null;
}

/** Take a sent note back out of the group's chat (and forget it here). Null when done; else an error to show. */
export async function takeBackNote(code: string, msg: string): Promise<string | null> {
  const g = getGroups().find((x) => x.code === code);
  if (!g) {
    dropShare(msg);
    return "You’re not in that group any more, so it can’t be taken back from here.";
  }
  const e = await deleteMyLine(g, msg).catch((x) => (x as Error).message || "Couldn’t take it back.");
  if (!e) dropShare(msg);
  return e;
}
