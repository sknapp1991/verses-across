"use client";
/**
 * The new Articles and Study lab landing pages (hub 3f0f602e) and the reader's "Go deeper" line, in preview: my
 * brother sees them before anyone else. They show on a founder's device (a kept Founder badge, issued-badges.ts
 * keptFounder, the same check as the private lab) or with ?preview=new in the address (kept for this tab's visit, so
 * going into an article and back stays on the new page; ?preview=old shows the current pages again, founder or not). Everyone else keeps the
 * current pages.
 *
 * Going public is this one line: LANDINGS_PUBLIC = true (then the new pages render from the server's first paint).
 */
import { useEffect, useState } from "react";

export const LANDINGS_PUBLIC = false;

const FLAG = "va-landing-preview";
/** The founder check, once per page load (it verifies a signature). */
let founder: Promise<boolean> | null = null;
const isFounder = () =>
  (founder ??= import("./issued-badges")
    .then((m) => m.keptFounder())
    .then(
      (b) => !!b,
      () => false,
    ));

/** The address's ?preview=new / ?preview=old, remembered for this tab (null: neither asked). */
function flagged(): "new" | "old" | null {
  const p = new URLSearchParams(window.location.search).get("preview");
  try {
    if (p === "new" || p === "old") sessionStorage.setItem(FLAG, p);
    const kept = sessionStorage.getItem(FLAG);
    return kept === "new" || kept === "old" ? kept : null;
  } catch {
    return p === "new" || p === "old" ? p : null;
  }
}

/** Show the new landing pages here? false on the server and the first paint until the check passes (unless public). */
export function useNewLandings(): boolean {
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
    let live = true;
    void isFounder().then((ok) => live && ok && setOn(true));
    return () => {
      live = false;
    };
  }, []);
  return on;
}
