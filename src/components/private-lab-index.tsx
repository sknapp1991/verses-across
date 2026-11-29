"use client";
/** The private lab's index: its pages (src/lib/private-lab.ts). Loaded only after the founder gate passes. */
import Link from "next/link";
import { PRIVATE_PAGES } from "@/lib/private-lab";

export function PrivateLabIndex() {
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <p className="text-sm">
          <Link href="/study-lab" className="text-accent hover:underline">
            ← Study lab
          </Link>
        </p>
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Your own corner</h1>
          <p className="text-muted">Ideas being shaped before they go anywhere public. Only a device with your Founder badge can open this page.</p>
        </header>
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
      </div>
    </main>
  );
}
