/**
 * Simple mode's one version (src/lib/mode.ts), as plain functions (no React, no storage) so a script can check them.
 * The rule: Simple never shortens the saved list of versions. It reads one version and, when the reader picks
 * another, only moves that one to the front of the full saved list.
 */

/**
 * The full list behind Simple mode (the saved one first: a Simple link's ?v=kjv must never stand in for it) and the
 * one version shown (the address's first, so a shared link opens on its version, else the list's first).
 */
export function simpleVersions(fromUrl: string[], saved: string[], defaults: string[]): { shown: string[]; full: string[] } {
  const full = saved.length ? saved : fromUrl.length ? fromUrl : defaults;
  return { shown: [fromUrl[0] ?? full[0]].filter(Boolean), full };
}

/** Picking a version in Simple mode: it moves to the front of the full list (or joins it there); nothing is dropped. */
export const pickOneVersion = (full: string[], id: string) => [id, ...full.filter((x) => x !== id)];

/**
 * A chapter link made in Simple mode: no ?v= when the one version is already the first of the full list (the saved
 * one, else the defaults). That's the usual case (picking moves it to the front), and an address without ?v= reads the
 * saved versions, so history, bookmarks and other tabs never carry Simple's one version into Advanced.
 */
export const simpleLinkVersions = (versions: string[] | undefined, firstOfFull: string | undefined) =>
  versions && versions.length === 1 && versions[0] === firstOfFull ? undefined : versions;

/**
 * Advanced, an address with one version (?v=kjv, a Simple-era address or a shared link) while more are saved: the
 * first edit in the version chooser keeps the saved ones. The address (what shows) is the edited list as before; the
 * saved list is the edited list followed by the saved ones it doesn't have, so none is lost.
 */
export function mergeIntoSaved(next: string[], fromUrl: string[], saved: string[]): string[] {
  if (fromUrl.length !== 1 || saved.length < 2) return next;
  return [...next, ...saved.filter((x) => next.indexOf(x) < 0)];
}

/**
 * Back in Advanced: an address carrying just one version (Simple's links) is dropped when more versions are saved, so
 * the saved ones show again.
 */
export const dropSimpleAddress = (v: string | null, saved: string[] | undefined) => !!v && v.indexOf(",") < 0 && !!saved && saved.length > 1;
