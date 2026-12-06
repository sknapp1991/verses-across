"use client";
/**
 * The new Articles and Study lab landing pages (hub 3f0f602e) and the reader's "Go deeper" line, in preview: my
 * brother sees them before anyone else. They show on a founder's device (a kept Founder badge, issued-badges.ts
 * keptFounder, the same check as the private lab) or with ?landing=new in the address (its own parameter: ?preview=1 is the articles in review) (kept for this tab's visit, so
 * going into an article and back stays on the new page; ?landing=old shows the current pages again, founder or not). Everyone else keeps the
 * current pages.
 *
 * Going public is this one line: LANDINGS_PUBLIC = true (then the new pages render from the server's first paint).
 */
import { useEffect, useState } from "react";

export const LANDINGS_PUBLIC = false;

const FLAG = "va-landing-preview";
/** The last founder check's answer on this device ("1"), so cheap callers (the reader) needn't verify again. */
const FOUNDER_SEEN = "va-landing-founder";
/** The founder check, once per page load (it verifies a signature; issued-badges loads only then). */
let founder: Promise<boolean> | null = null;
const isFounder = () =>
  (founder ??= import("./issued-badges")
    .then((m) => m.keptFounder())
    .then(
      (b) => !!b,
      () => false,
    )
    .then((ok) => {
      try {
        if (ok) localStorage.setItem(FOUNDER_SEEN, "1");
        else localStorage.removeItem(FOUNDER_SEEN);
      } catch {
        /* fine without */
      }
      return ok;
    }));
const founderSeen = () => {
  try {
    return localStorage.getItem(FOUNDER_SEEN) === "1";
  } catch {
    return false;
  }
};

/** The address's ?landing=new / ?landing=old, remembered for this tab (null: neither asked). */
function flagged(): "new" | "old" | null {
  const p = new URLSearchParams(window.location.search).get("landing");
  try {
    if (p === "new" || p === "old") sessionStorage.setItem(FLAG, p);
    const kept = sessionStorage.getItem(FLAG);
    return kept === "new" || kept === "old" ? kept : null;
  } catch {
    return p === "new" || p === "old" ? p : null;
  }
}

/**
 * Show the new landing pages here? false on the server and the first paint until the check passes (unless public).
 * `cheap` (the reader's Go deeper line, on every chapter): no signature check, only the address flag and the answer a
 * landing page's full check left on this device.
 */
export function useNewLandings({ cheap = false }: { cheap?: boolean } = {}): boolean {
  const [on, setOn] = useState(LANDINGS_PUBLIC);
  useEffect(() => {
    if (LANDINGS_PUBLIC) return;
    const f = flagged();
    if (f === "old") return;
    if (f === "new") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after hydration
      setOn(true);
      return;
    }
    if (cheap) {
      if (founderSeen()) setOn(true);
      return;
    }
    let live = true;
    void isFounder().then((ok) => live && ok && setOn(true));
    return () => {
      live = false;
    };
  }, [cheap]);
  return on;
}
