"use client";
/**
 * The private lab index's address for the lab top bar (lab-top-bar.tsx), provided by founder-gate.tsx after the
 * founder check; null on a public page. Its own tiny module so the app-wide founder gate doesn't pull in the bar.
 */
import { createContext } from "react";

export const LabHome = createContext<string | null>(null);
