"use client";
/**
 * Private mode (Skylar, Nov 10; Settings → Privacy): nothing leaves this device. The only things the app ever sends
 * are the five below, and each checks `isPrivate()` first:
 * - the helper (Ask; src/lib/ai-chat.ts): hidden, and a question isn't sent. When it's on, a question goes to
 *   Anthropic's Claude (as a backup, Google Gemini or OpenAI's model on Cloudflare Workers AI), with the conversation
 *   so far, where the reader is, an attached verse and the chapter text on screen; nothing is stored on our side
 *   (HELPER_PRIVACY below);
 * - the feedback form (src/components/feedback-dialog.tsx): shows the email address to copy instead;
 * - the anonymous reading counts (src/lib/count.ts): not sent;
 * - sync (src/lib/sync.ts) and study groups (src/lib/groups.ts): paused (joining or reporting an open group too;
 *   browsing the open groups directory sends nothing about the reader, so it carries on; nor do leaving a group and
 *   taking back a note shared to a group (Dec 29, src/lib/group-chat.ts deleteMyLine): they only remove, so they work);
 * - the Android testers' chat on /testers (src/components/testers-chat.tsx): off.
 * Downloading texts and audio sends nothing about the reader, so it carries on.
 */
import { getSettings, useSettings } from "./settings";

export const isPrivate = () => {
  try {
    return getSettings().privateMode === true;
  } catch {
    return false;
  }
};
export const usePrivate = () => useSettings().privateMode === true;

/** Where the switch is, in the words the app's menus use. */
export const WHERE = "Settings (the menu ☰ on a phone, or Display options) → Privacy";

/** Where a question to the helper goes, in plain words (the helper's own note; the About page says the same). */
export const HELPER_PRIVACY =
  "Your question, the conversation so far, where you are in the app, a verse you attach and the chapter text on screen are sent to Anthropic's Claude, or as a backup to Google Gemini or OpenAI's open model on Cloudflare Workers AI. Nothing is stored on our side.";

/** The error a paused feature gives (sync, groups, the helper), in words a reader understands. */
export class PrivateModeError extends Error {
  constructor(what = "This") {
    super(`${what}: off while Private mode is on (${WHERE}).`);
  }
}
