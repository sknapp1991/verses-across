"use client";
/**
 * A page left open across a deploy (an installed app resumed, a tab left open) can crash when it next navigates:
 * Next decodes the new build's page data, which loads the new build's code into the page, before it checks the build
 * and falls back to a full page load. Turbopack keeps one module per id and the first copy wins, and module ids stay
 * the same between builds while export names are shortened differently in each build, so new code reads the old
 * copy's exports as undefined ("Cannot read properties of undefined (reading 'flatMap')", report of Dec 24; the
 * deploy had gone out six minutes before). "Try again" can't fix that; a full reload does. So when a page crashes,
 * ask the server which build it runs (/api/version) and, if it is newer than this page's, reload once.
 */

/** This page's build (next.config: the commit's first 9 characters; "local" outside Workers Builds). */
export const PAGE_BUILD = process.env.NEXT_PUBLIC_BUILD ?? "local";
const KEY = "va-new-build-reload";

/** Reload for this server build? Only for a real, different build, and once per build (no reload loops). */
export function shouldReload(page: string, server: unknown, alreadyTried: string | null): server is string {
  if (typeof server !== "string" || !/^[0-9a-f]{7,40}$/.test(server) || !/^[0-9a-f]{7,40}$/.test(page)) return false;
  return server !== page && alreadyTried !== server;
}

/** After a crash: reload when a newer build is live (true: reloading). Offline or same build: false. */
export async function reloadIfNewBuild(): Promise<boolean> {
  try {
    // give up after 4 s (a slow line shouldn't reload the page later, under someone writing a report);
    // AbortController + setTimeout, since Safari 15.6 has no AbortSignal.timeout
    const ctl = new AbortController();
    const timer = window.setTimeout(() => ctl.abort(), 4000);
    const res = await fetch("/api/version", { cache: "no-store", signal: ctl.signal });
    const { build } = (await res.json()) as { build?: unknown };
    window.clearTimeout(timer);
    const tried = sessionStorage.getItem(KEY);
    if (!shouldReload(PAGE_BUILD, build, tried)) return false;
    if (isTyping()) return false;
    sessionStorage.setItem(KEY, build);
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/** Someone is writing (the report form, a note): never reload under them. */
function isTyping(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "TEXTAREA" || tag === "SELECT" || (tag === "INPUT" && (el as HTMLInputElement).type !== "button") || (el as HTMLElement).isContentEditable;
}
