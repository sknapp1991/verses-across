"use client";
/**
 * One tradition on one theme (/themes/<id>/<tradition>, the owner, Dec 28: "so someone can further deep dive within a
 * specific faith/text"): all the passages (up to 8) the theme found in that tradition, grouped as its texts are shelved, in catalog
 * order (the grouping: src/lib/theme-compare.ts groupByShelf; each shelf's one-line note is the catalog's own, the
 * same as the library menu's (i)). Each passage opens in the reader; any two or three can be picked and read side by
 * side (/side-by-side). The way back to every tradition, and chips to compare this tradition with another (?with=).
 */
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { DEFAULT_VERSIONS, readHref, serverReadHref } from "@/lib/catalog";
import { parseRef, type SeedPassage } from "@/lib/themes";
import { groupTone, THEMES_PAINTING } from "@/lib/themes-browse";
import { MAX_COMPARE, sideBySideHref, toggleWith, writeWith, deepDiveHref, type DeepGroup } from "@/lib/theme-compare";
import { ToolShell, type ShellSection } from "./lab/tool-shell";
import { ThemesTopBar } from "./themes-top-bar";
import { CHOSEN_NOTE, PassageTags, ThemesWash, TraditionMark } from "./theme-marks";
import { useReaderTab } from "./themes-list";

const noop = () => () => {};
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

type Named = { id: string; name: string };

const REF = "th-ref inline-flex min-h-11 items-center gap-1 rounded-full text-sm font-medium text-accent underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent";
const LINK = "inline-flex min-h-11 items-center text-accent underline-offset-2 hover:underline";

function PassageLink({ p }: { p: SeedPassage }) {
  const hydrated = useHydrated();
  const r = parseRef(p.ref);
  if (!r) return null;
  const href = (hydrated ? readHref : serverReadHref)({ work: r.work, book: r.book, chapter: r.chapter }, DEFAULT_VERSIONS[r.work] ?? [], r.verse);
  return href.indexOf("http") === 0 ? (
    <a href={href} target="_blank" rel="noopener" className={REF}>
      {r.label}
      <span aria-hidden className="no-underline">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href} className={REF}>
      {r.label}
    </Link>
  );
}

export function ThemeTraditionPage({
  theme,
  tradition,
  groups,
  others,
  related,
}: {
  theme: { id: string; name: string; group: string; text: string };
  tradition: Named;
  groups: DeepGroup<SeedPassage>[];
  others: Named[];
  related: (Named & { deep: boolean })[];
}) {
  useReaderTab();
  const [picked, setPicked] = useState<string[]>([]);
  const count = groups.reduce((n, g) => n + g.books.reduce((m, b) => m + b.passages.length, 0), 0);
  // how many were picked in a review as the tradition's classics on the theme (marked "chosen")
  const nChosen = groups.reduce((n, g) => n + g.books.reduce((m, b) => m + b.passages.filter((p) => p.chosen).length, 0), 0);
  const sections: ShellSection[] = [
    ...groups.map((g) => ({ id: `sh-${g.id}`, label: g.name, trad: tradition.id })),
    ...(others.length ? [{ id: "trad-compare", label: "Compare with another" }] : []),
    ...(related.length ? [{ id: "related-themes-nav", label: "Related themes" }] : []),
  ];
  const label = (ref: string) => parseRef(ref)?.label ?? ref;
  return (
    <ToolShell
      bar={
        <>
          <ThemesTopBar spot={`/themes/${theme.id}`} />
          <ThemesWash tone={groupTone(theme.group)} />
        </>
      }
      compact
      kicker={`Themes · ${theme.name} · ${tradition.name}`}
      title={`${theme.name} in ${tradition.name}`}
      painting={THEMES_PAINTING}
      lede={
        <div className="space-y-2">
          <p>{theme.text}</p>
          <p className="text-sm">
            {nChosen
              ? `${count} passages in ${tradition.name} on this theme (a few, not every mention), in the order its texts stand, so you can follow it from one to the next: ${nChosen === count ? "all" : nChosen} chosen in a review (done with AI, checked against the texts) as its classics on the theme${nChosen === count ? "" : ", the rest found by AI comparing meaning"}.`
              : `${count} passages in ${tradition.name} closest to this theme, found by AI comparing meaning (the closest few, not every mention), in the order its texts stand, so you can follow it from one to the next.`}
          </p>
          <p className="flex flex-wrap gap-x-4 text-sm">
            <Link href={`/themes/${theme.id}`} className={LINK}>
              ← {theme.name} in every tradition
            </Link>
          </p>
        </div>
      }
      sections={sections}
      railFlash
    >
      <div className="relative space-y-12" data-trad={tradition.id}>
        {groups.map((g) => (
          <section key={g.id} id={`sh-${g.id}`} tabIndex={-1} data-trad={tradition.id} aria-labelledby={`sh-${g.id}-h`} className="trad-landing th-trad th-flash scroll-mt-24 outline-none">
            <h2 id={`sh-${g.id}-h`} className="flex items-center gap-2.5 font-serif text-2xl font-semibold leading-tight text-ink">
              <TraditionMark />
              <span className="min-w-0">{g.name}</span>
            </h2>
            {g.about && <p className="mt-1 max-w-3xl text-sm text-faint">{g.about}</p>}
            <div className="mt-4 space-y-6">
              {g.books.map((b) => (
                <div key={`${b.work}/${b.book}`}>
                  {/* (the book's name once, when the shelf holds more than one book or it differs from the shelf's) */}
                  {(g.books.length > 1 || b.name !== g.name) && <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{b.name}</h3>}
                  <ul className="mt-2 space-y-4">
                    {b.passages.map((p) => {
                      const on = picked.indexOf(p.ref) >= 0;
                      return (
                        <li key={p.ref} className="th-passage th-deep-p space-y-0.5 pl-3.5" data-picked={on ? "" : undefined}>
                          <p className="font-serif text-[1.05rem] leading-relaxed text-ink">{p.text}</p>
                          <div className="flex flex-wrap items-center gap-x-3">
                            <PassageLink p={p} />
                            <PassageTags p={p} />
                            <button
                              type="button"
                              aria-pressed={on}
                              onClick={() => setPicked((l) => toggleWith(l, p.ref))}
                              className="th-pick inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
                              title={`Pick up to ${MAX_COMPARE} passages, then read their chapters side by side`}
                            >
                              <span aria-hidden className="th-pick-box" />
                              {on ? "Picked" : "Pick to read side by side"}
                              <span className="sr-only">: {label(p.ref)}</span>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* the picked passages: held at the bottom of the screen while there are any */}
        {picked.length > 0 && (
          <div role="region" aria-label="Picked passages" aria-live="polite" className="th-pick-bar sticky bottom-3 z-20 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-paper px-4 py-2 shadow-lg">
            <p className="min-w-0 flex-1 text-sm text-ink">{picked.map(label).join(" · ")}</p>
            {picked.length >= 2 ? (
              <Link prefetch={false} href={sideBySideHref(picked, theme.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-medium text-accent-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
                {`Read ${picked.length} side by side`} <span aria-hidden>→</span>
              </Link>
            ) : (
              <span className="text-sm text-faint">Pick one more</span>
            )}
            <button type="button" onClick={() => setPicked([])} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-accent hover:underline">
              Clear
            </button>
          </div>
        )}

        {others.length > 0 && (
          <nav id="trad-compare" tabIndex={-1} aria-labelledby="trad-compare-h" className="th-flash scroll-mt-24 outline-none">
            <h2 id="trad-compare-h" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
              Compare {tradition.name} with another tradition on {theme.name.toLowerCase()}
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {others.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/themes/${theme.id}${writeWith("", [tradition.id, o.id])}`}
                    data-trad={o.id}
                    className="th-chip inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3.5 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span aria-hidden className="th-swatch" />
                    {o.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {related.length > 0 && (
          <nav id="related-themes-nav" tabIndex={-1} aria-labelledby="related-themes" className="th-flash scroll-mt-24 outline-none">
            <h2 id="related-themes" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
              Related themes
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={r.deep ? deepDiveHref(r.id, tradition.id) : `/themes/${r.id}`} className="th-chip inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 font-serif text-lg text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    {r.deep ? `${r.name} in ${tradition.name}` : r.name}
                    <span aria-hidden className="th-chip-go text-sm">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <p className="text-xs text-faint">
          {nChosen ? CHOSEN_NOTE : "The passages were found by AI comparing meaning, not chosen by hand."} Some will fit the
          theme better than others. The theme’s one-line description was written with AI; each shelf’s note is the library’s own. The painting
          was made with AI.
        </p>
      </div>
    </ToolShell>
  );
}
