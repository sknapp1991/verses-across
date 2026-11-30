"use client";
/**
 * The private lab's index: its pages (src/lib/private-lab.ts). Loaded only after the founder gate passes.
 * Two views (my brother, hub f2aa834b): Cards (the plain list, the full list for screen readers too) and Web (the pages
 * as linked, floating nodes: private-lab-web.tsx). The choice is remembered per browser.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { PRIVATE_PAGES } from "@/lib/private-lab";
import { PrivateLabWeb } from "./private-lab-web";

type View = "cards" | "web";
const VIEW_KEY = "private-lab-view";

export function PrivateLabIndex() {
  const [view, setView] = useState<View>("cards");
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- this browser's choice is only readable after hydration
      if (localStorage.getItem(VIEW_KEY) === "web") setView("web");
    } catch {
      /* no storage: Cards */
    }
  }, []);
  const choose = (v: View) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* not remembered */
    }
  };
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className={`mx-auto space-y-5 px-4 py-8 ${view === "web" ? "max-w-6xl" : "max-w-3xl"}`}>
        <p className="text-sm">
          <Link href="/study-lab" className="text-accent hover:underline">
            ← Study lab
          </Link>
        </p>
        <header className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Your own corner</h1>
          <p className="text-muted">Ideas being shaped before they go anywhere public. Only a device with your Founder badge can open this page.</p>
        </header>
        <div role="group" aria-label="View" className="inline-flex rounded-xl border border-line bg-panel p-1">
          {(["cards", "web"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => choose(v)}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${view === v ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised hover:text-ink"}`}
            >
              {v === "cards" ? "Cards" : "Web"}
            </button>
          ))}
        </div>
        {view === "web" ? (
          <PrivateLabWeb />
        ) : (
          <ul className="space-y-3">
            {PRIVATE_PAGES.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="block rounded-2xl border border-line bg-panel p-4 hover:bg-raised">
                  <span className="block font-serif text-xl font-semibold text-ink">{p.title} →</span>
                  <span className="mt-1 block text-sm text-muted">{p.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
