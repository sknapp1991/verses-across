"use client";
/**
 * Shows the new landing page (hub 3f0f602e) where the preview is on (landing-preview.ts: a founder's device or
 * ?preview=new), the current one everywhere else. The server renders the current page until LANDINGS_PUBLIC is true.
 */
import type { ReactNode } from "react";
import { useNewLandings } from "@/lib/landing-preview";

export function LandingSwitch({ current, next }: { current: ReactNode; next: ReactNode }) {
  return <>{useNewLandings() ? next : current}</>;
}
