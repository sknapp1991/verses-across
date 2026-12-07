"use client";
import { useEffect, useState } from "react";
import { ymd } from "@/lib/local-day";

/**
 * The time now, for pages that say "today" and "tomorrow". It changes only when the local day does (checked each
 * minute and when the page comes back to the front), so a page left open overnight moves on to the new day without
 * redrawing every minute. Use it for day-level reckoning only. (On the server and the first paint it is the time the
 * page was drawn; the pages that use it show dates only after reading this device's saved data.)
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      // (a new day only: the updater keeps the old value, so nothing redraws, within the same day)
      setNow((old) => (ymd(new Date(old)) === ymd(new Date(t)) ? old : t));
    };
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", tick);
    const id = window.setInterval(tick, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", tick);
      window.clearInterval(id);
    };
  }, []);
  return now;
}
