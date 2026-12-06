/**
 * The public Study lab tool you were last in (va-lab-last:v1), for the new Study lab index's "Continue" (hub
 * 3f0f602e). Written by the lab's top bar on every visit, preview or not: one small key on this device, never synced,
 * so "Continue" already knows your last tool on the day the new page goes public. Kept tiny on purpose: every lab page
 * loads it.
 */
import { PUBLIC_LAB_PAGES } from "./study-lab";

export const LAB_LAST = "va-lab-last:v1";

/** Remember a public lab tool as the last one visited (other paths are ignored). */
export function noteLabVisit(path: string) {
  if (!PUBLIC_LAB_PAGES.some((p) => p.href === path)) return;
  try {
    localStorage.setItem(LAB_LAST, JSON.stringify({ href: path, at: Date.now() }));
  } catch {
    /* fine without */
  }
}
