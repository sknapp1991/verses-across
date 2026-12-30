"use client";
/**
 * Hard days (/hard-days; docs/psychology-for-people-and-ai.md, rec. 9). Six parts by feeling; the reader opens the one
 * that fits (a link: /hard-days#grief) and its passages show right there, in the verse card the study paths use
 * (study-path-passage.tsx). Each passage has one short neutral line on what it is; no notes, questions, marks,
 * progress or badges, and nothing is stored. /help ("Need to talk to someone?") is linked quietly at the top and the end.
 *
 * My scriptures: only passages inside the reader's chosen scriptures show (its add-ons and Bible canon too, the menu's
 * rules: helper/scope.ts allowedBooks), Psalm 23 in the Bible or the Tanakh as they read it. One quiet button shows
 * every tradition for this visit, without changing their setting. The rules are lib/hard-days.ts.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { allowedBooks } from "@/lib/helper/scope";
import { hiddenTotal, sectionFromHash, sectionView } from "@/lib/hard-days";
import { showingLabel } from "@/lib/my-scriptures";
import { useSettings } from "@/lib/settings";
import type { ResolvedCalmPath } from "@/lib/study-paths";
import { BackLink, PageChrome } from "./page-chrome";
import { traditionName, useAddonsOff, useMyScriptures } from "./my-scriptures";
import { StudyPathPassage } from "./study-path-passage";

const subscribeHash = (l: () => void) => {
  window.addEventListener("hashchange", l);
  return () => window.removeEventListener("hashchange", l);
};
const hashNow = () => location.hash;
const noHash = () => "";

const helpLink = "text-sm text-muted underline underline-offset-2 hover:text-ink";

function Parts({ path, open, label }: { path: ResolvedCalmPath; open: string | null; label: string }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {path.sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={open === s.id ? "true" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${open === s.id ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line text-muted hover:border-faint hover:text-ink"}`}
            >
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function HardDays({ path }: { path: ResolvedCalmPath }) {
  const chosen = useMyScriptures();
  const off = useAddonsOff();
  const { addonsOff, bibleCanon } = useSettings();
  // (null: everything, nothing chosen)
  const allowed = useMemo(() => allowedBooks({ trads: chosen, off: addonsOff, canon: bibleCanon }), [chosen, addonsOff, bibleCanon]);
  const [showAll, setShowAll] = useState(false);
  const hash = useSyncExternalStore(subscribeHash, hashNow, noHash);
  const ids = useMemo(() => path.sections.map((s) => s.id), [path]);
  const open = sectionFromHash(hash, ids);
  const section = path.sections.find((s) => s.id === open) ?? null;
  const view = section ? sectionView(section.entries, allowed, showAll) : null;
  const hidden = useMemo(() => hiddenTotal(path.sections, allowed), [path, allowed]);
  const mine = showingLabel(chosen, traditionName, "All scriptures", off);

  // a part opened: its title takes focus (and comes into view), so a screen reader starts there
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open) title.current?.focus();
  }, [open]);

  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">{path.title}</h1>
          <p className="text-ink">{path.blurb}</p>
          <p>
            <Link href="/help" className={helpLink}>
              Need to talk to someone?
            </Link>
          </p>
        </header>

        {hidden > 0 && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span>{showAll ? "Showing every tradition." : `Showing passages from ${mine}.`}</span>
            <button type="button" aria-pressed={showAll} onClick={() => setShowAll((s) => !s)} className="min-h-9 text-accent underline underline-offset-2 hover:text-ink">
              {showAll ? `Only ${mine}` : "Show all traditions"}
            </button>
          </p>
        )}

        <Parts path={path} open={open} label="Parts" />

        {section && view && (
          <section id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-4 space-y-5">
            <h2 id={`${section.id}-title`} ref={title} tabIndex={-1} className="font-serif text-2xl font-semibold text-ink outline-none">
              {section.title}
            </h2>
            {/* (Dec 29) a grieving child and their parent: /hard-days/children (lib/child-grief.ts) */}
            {section.id === "grief" && (
              <p className="text-sm">
                <Link href="/hard-days/children" className="inline-flex min-h-11 items-center text-accent underline underline-offset-2 hover:text-ink">
                  When a child is grieving
                </Link>
              </p>
            )}
            {view.shown.length === 0 ? (
              <p className="text-sm">
                Nothing from {mine} in this part yet.{" "}
                <button type="button" onClick={() => setShowAll(true)} className="min-h-9 text-accent underline underline-offset-2 hover:text-ink">
                  Show all traditions
                </button>
              </p>
            ) : (
              <ul className="space-y-6">
                {view.shown.map(({ entry, reading }) => (
                  <li key={reading.id} className="space-y-2 rounded-2xl border border-line bg-panel p-4">
                    <div>
                      <Link href={reading.href} className="font-serif text-lg font-semibold text-accent underline-offset-2 hover:underline">
                        {reading.label}
                      </Link>
                      <span className="block text-xs text-faint">{reading.tradition}</span>
                    </div>
                    <p className="text-sm">{entry.line}</p>
                    <StudyPathPassage parts={reading.parts} href={reading.href} label={reading.label} prefer={reading.version} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {section && <Parts path={path} open={open} label="Other parts" />}

        <footer className="flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
          <Link href="/help" className={helpLink}>
            Need to talk to someone?
          </Link>
          <Link href="/hard-days/children" className={helpLink}>
            When a child is grieving
          </Link>
        </footer>
      </div>
    </main>
  );
}
