"use client";
/**
 * Shows the new landing page (hub 3f0f602e) where the preview is on (landing-preview.ts: a founder's device or
 * ?landing=new), the current one everywhere else. The new page's code is a separate chunk, loaded only when it is
 * shown (next/dynamic, client only), and it fetches the article list itself, so ordinary visitors download neither.
 */
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useNewLandings } from "@/lib/landing-preview";

const ArticlesLanding = dynamic(() => import("./articles-landing").then((m) => m.ArticlesLandingLoader), { ssr: false });
const StudyLabLanding = dynamic(() => import("./study-lab-landing").then((m) => m.StudyLabLandingLoader), { ssr: false });

export function LandingSwitch({ current, page, startHere }: { current: ReactNode; page: "articles" | "lab"; startHere?: { slug: string; note?: string }[] }) {
  const on = useNewLandings();
  if (!on) return <>{current}</>;
  return page === "articles" ? <ArticlesLanding startHere={startHere} /> : <StudyLabLanding />;
}
