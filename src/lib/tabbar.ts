"use client";
/**
 * The phone's bottom tab bar (components/bottom-tabs.tsx): whether it is slid away. The state lives on <html>
 * (html[data-tabbar-hidden]) so globals.css can turn --tabbar-h to 0 for everything that sits above the bar; the event
 * lets code that measures the screen in px (the Related verses sheet) look again.
 */
import { useSyncExternalStore } from "react";

const EVENT = "va-tabbar";
let tick = 0;

export function setTabbarHidden(hidden: boolean) {
  const root = document.documentElement;
  if (root.hasAttribute("data-tabbar-hidden") === hidden) return;
  root.toggleAttribute("data-tabbar-hidden", hidden);
  tick++;
  window.dispatchEvent(new Event(EVENT));
}

/** A number that changes whenever the bar slides away or comes back. */
export function useTabbarTick() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENT, cb);
      return () => window.removeEventListener(EVENT, cb);
    },
    () => tick,
    () => 0,
  );
}

/** The bar's height in px while it is on screen (0 when it is off, slid away or not a phone), for code that places things by px. */
export function tabbarPx() {
  if (typeof document === "undefined") return 0;
  const root = document.documentElement;
  if (!root.hasAttribute("data-btabs") || root.hasAttribute("data-tabbar-hidden")) return 0;
  return document.querySelector<HTMLElement>("[data-bt-bar]")?.offsetHeight ?? 0;
}

/** Whether the bar is slid away right now. */
export function useTabbarHidden() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENT, cb);
      return () => window.removeEventListener(EVENT, cb);
    },
    () => document.documentElement.hasAttribute("data-tabbar-hidden"),
    () => false,
  );
}
