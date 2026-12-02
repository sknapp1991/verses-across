"use client";
/**
 * A tiny buzz when today's dot on Home's week row fills in (Simple mode refinement, phase 2): navigator.vibrate(10),
 * on phones that have it (Android; iPhones have no web vibration, so nothing happens there). Simple mode only (the
 * dots are Simple's), only when today was seen empty first in this visit and a chapter finished here filled it (not
 * another device's sync), once a day (my-scriptures.ts shouldBuzz).
 * Nothing is sent anywhere: it reads this device's reading activity, like the dots.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { getOwnActivity, useActivity } from "@/lib/activity";
import { useMode } from "@/lib/mode";
import { isReadingDay, localDay } from "@/lib/simple-home";
import { shouldBuzz } from "@/lib/my-scriptures";

const KEY = "va-day-buzz:v1";
const noSubscribe = () => () => {};

export function DayFilledBuzz() {
  // (the hydration render has no activity yet: it must not count as "seen empty")
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const { simple } = useMode();
  const a = useActivity();
  const today = localDay(new Date());
  const d = a.days[today];
  const filled = !!d && isReadingDay(d);
  const was = useRef<boolean | null>(null);
  useEffect(() => {
    if (!mounted) return;
    const prev = was.current;
    was.current = filled;
    if (!simple) return;
    let last: string | null = null;
    try {
      last = localStorage.getItem(KEY);
    } catch {
      /* private mode */
    }
    // Only a chapter finished on this device (the end of a chapter), never a dot filled by another device's sync or
    // by reading time alone
    const own = getOwnActivity().days[today];
    const byChapter = !!own && isReadingDay(own) && (own.ch?.length ?? 0) + (own.hc?.length ?? 0) > 0;
    if (!byChapter || !shouldBuzz(prev, filled, last, today)) return;
    try {
      localStorage.setItem(KEY, today);
    } catch {
      /* private mode */
    }
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(10);
      } catch {
        /* not allowed (no tap yet on this page): fine */
      }
    }
  }, [mounted, filled, simple, today]);
  return null;
}
