"use client";
/** Tells chapter links the page has hydrated (src/lib/mode.ts useLinkHydration). Mounted once, in the root layout. */
import { useLinkHydration } from "@/lib/mode";

export function LinkHydration() {
  useLinkHydration();
  return null;
}
