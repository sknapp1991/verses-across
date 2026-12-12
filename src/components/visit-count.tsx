"use client";
/** Sends the once-a-day anonymous "visit" (src/lib/count.ts countVisit). Mounted once, in the root layout. */
import { useEffect } from "react";
import { countVisit } from "@/lib/count";
import { SITE_SIDE } from "@/lib/site";

export function VisitCount() {
  useEffect(() => countVisit(SITE_SIDE), []);
  return null;
}
