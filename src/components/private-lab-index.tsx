"use client";
/**
 * The private lab's index: its pages (src/lib/private-lab.ts). Loaded only after the founder gate passes. Cards shows
 * every pending release (my brother, Dec 2): the private pages and the study tools waiting to graduate, with status.
 * Views (my brother, hub f2aa834b): Cards (the plain list, the full list for screen readers too), Web, and eight picture
 * views (Constellation, Orbit, Timeline river, Map, Tree of life, Theme clouds, Bookshelf, Bloom), all drawn by one
 * shared engine (private-lab-web.tsx), with a Morph switch for the moving views. Both choices are remembered per
 * browser.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PENDING_RELEASES, READY_STATUS } from "@/lib/private-lab";
import { LAB_IMG_H, LAB_IMG_W } from "@/lib/lab-paintings";
import { graduatingPainting } from "@/lib/lab-paintings-graduating";
import { VIEWS, isViewId, type ViewId } from "@/lib/private-lab-views";
import { PrivateLabWeb } from "./private-lab-web";
import { LabTopBar } from "./lab-top-bar";
import { BOOK_OVERVIEWS } from "@/lib/book-overviews-data";
import { overviewWords } from "@/lib/book-overviews";
import { findBook } from "@/lib/catalog";
import { bookLandingPath } from "@/lib/landing";

type View = ViewId;
const VIEW_KEY = "private-lab-view";
const MORPH_KEY = "private-lab-morph";

export function PrivateLabIndex() {
  const [view, setView] = useState<View>("cards");
  const [morph, setMorph] = useState(true);
  const picker = useRef<HTMLDivElement>(null);
  // the chosen view's button in sight on a narrow screen (the row scrolls sideways)
  useEffect(() => {
    const el = picker.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [view]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- this browser's choice is only readable after hydration
      if (isViewId(saved)) setView(saved);
      if (localStorage.getItem(MORPH_KEY) === "off") setMorph(false);
    } catch {
      /* no storage: Cards, Morph on */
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
  const toggleMorph = () => {
    const next = !morph;
    setMorph(next);
    try {
      localStorage.setItem(MORPH_KEY, next ? "on" : "off");
    } catch {
      /* not remembered */
    }
  };
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className={`mx-auto space-y-5 px-4 py-8 ${view !== "cards" ? "max-w-6xl" : "max-w-3xl"}`}>
        <header className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Your own corner</h1>
          <p className="text-muted">Ideas being shaped before they go anywhere public. Only a device with your Founder badge can open this page.</p>
        </header>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full overflow-x-auto rounded-xl border border-line bg-panel">
            <div ref={picker} role="group" aria-label="View" className="flex w-max gap-1 p-1">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={view === v.id}
                  onClick={() => choose(v.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 text-sm font-semibold ${view === v.id ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised hover:text-ink"}`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>
          {view !== "cards" && (
            <button
              type="button"
              aria-pressed={morph}
              onClick={toggleMorph}
              className="min-h-[44px] rounded-xl border border-line bg-panel px-4 text-sm font-semibold text-muted hover:bg-raised hover:text-ink"
            >
              Morph: {morph ? "on" : "off"}
            </button>
          )}
        </div>
        {view !== "cards" ? (
          <>
            <PrivateLabWeb view={view} morph={morph} />
            <p className="text-sm text-muted">The study tools waiting to graduate are in Cards, under Pending releases.</p>
          </>
        ) : (
          <section aria-labelledby="pending-releases" className="space-y-3">
            <h2 id="pending-releases" className="font-serif text-2xl font-semibold text-ink">
              Pending releases <span className="text-base font-normal text-muted">({PENDING_RELEASES.length})</span>
            </h2>
            <p className="text-sm text-muted">Everything not yet public, in release order, with its status.</p>
            <ul className="space-y-3">
              {PENDING_RELEASES.map((p) => {
                // the graduating tools' paintings (lab-paintings-graduating.ts): shown here, where those tools already show
                const pic = graduatingPainting(p.href);
                return (
                  <li key={p.href}>
                    <Link href={p.href} className="flex gap-4 rounded-2xl border border-line bg-panel p-4 hover:bg-raised">
                      {pic && (
                        // eslint-disable-next-line @next/next/no-img-element -- our own painting, a small webp at its one size
                        <img src={pic.src} alt="" width={LAB_IMG_W} height={LAB_IMG_H} loading="lazy" decoding="async" className="aspect-[16/11] h-auto w-24 shrink-0 self-start rounded-lg border border-line object-cover sm:w-32" />
                      )}
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="font-serif text-xl font-semibold text-ink">{p.title} →</span>
                          <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${p.status === READY_STATUS ? "border-accent text-accent" : "border-line text-muted"}`}>{p.status}</span>
                        </span>
                        <span className="mt-1 block text-sm text-muted">{p.note}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {view === "cards" && <OverviewDrafts />}
      </div>
    </main>
  );
}

/**
 * The book overviews not yet public (book-overviews.ts; roadmap ST): each opens its book's page, where a founder's
 * device shows the draft above the chapters (overview-draft-slot.tsx).
 */
function OverviewDrafts() {
  const drafts = BOOK_OVERVIEWS.filter((o) => !o.published || !o.authoring.checkedBy);
  if (!drafts.length) return null;
  return (
    <section aria-labelledby="overview-drafts" className="space-y-3">
      <h2 id="overview-drafts" className="font-serif text-2xl font-semibold text-ink">
        Book overviews <span className="text-base font-normal text-muted">({drafts.length} drafts)</span>
      </h2>
      <p className="text-sm text-muted">Written with AI, waiting for a second reader. Each shows on its book&rsquo;s page, on this device only.</p>
      <ul className="space-y-2">
        {drafts.map((o) => (
          <li key={`${o.work}/${o.book}`}>
            <Link href={bookLandingPath(o.work, o.book) ?? `/read/${o.work}/${o.book}`} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-2xl border border-line bg-panel p-4 hover:bg-raised">
              <span className="font-serif text-lg font-semibold text-ink">{findBook(o.work, o.book)?.name ?? o.book} →</span>
              <span className="text-xs text-muted">
                {overviewWords(o)} words · {o.authoring.checkedBy ? "checked, not published" : "not yet checked"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
