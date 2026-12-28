"use client";
/**
 * Compare on a theme (the owner, Dec 28): on a theme page, choose 2 or 3 traditions and read them lined up row by row,
 * each tradition's closest passage beside the others', then the next, and so on. The choice is in the address
 * (?with=christianity,hinduism, src/lib/theme-compare.ts), so it can be shared; it's read after hydration (the theme
 * pages are built ahead of time: no useSearchParams), so the server's HTML is always the page with nothing chosen.
 *
 * Computer: a sticky row of the chosen traditions' names over the columns, each row a band with "Read side by side"
 * (the passages' whole chapters, /side-by-side). Phone: each row stacked as a pair (or three), each passage with its
 * tradition's name and colour bar, so a pair still reads as a pair. The honesty note stays in view: the rows pair the
 * traditions' 1st, 2nd, 3rd passages. A tradition's first ones may be its classic passages on the theme, picked in a
 * review (marked "chosen", data/themes-curation.json); the rest are its closest by meaning. Nobody matched the rows.
 */
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_VERSIONS, readHref, serverReadHref } from "@/lib/catalog";
import { parseRef, type SeedPassage } from "@/lib/themes";
import { COMPARE_ROWS, MAX_COMPARE, chosenRows, pairRows, parseWith, sideBySideHref, toggleWith, writeWith } from "@/lib/theme-compare";
import { PassageTags } from "./theme-marks";

const noop = () => () => {};
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

type Trad = { id: string; name: string; passages: SeedPassage[] };

/**
 * The traditions chosen in the address, checked against this theme's (`available`): [] on the server and while
 * hydrating, then the address's. The setter writes the address back (replaceState: the history keeps one entry).
 */
export function useCompareChoice(available: readonly string[]): [string[], (ids: string[]) => void] {
  const [search, setSearch] = useState("");
  useEffect(() => {
    const read = () => setSearch(window.location.search);
    read();
    // a link from the verse menu lands on the Compare control (#th-compare): bring it into view once it's drawn
    if (window.location.hash === "#th-compare")
      window.setTimeout(() => document.getElementById("th-compare")?.scrollIntoView({ block: "start" }), 0);
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const chosen = parseWith(search, available);
  const set = (ids: string[]) => {
    const q = writeWith(window.location.search, ids);
    try {
      window.history.replaceState(window.history.state, "", window.location.pathname + q);
    } catch {
      /* Safari's limit on many in a row: the page still changes, the address catches up on the next choice */
    }
    setSearch(q);
  };
  return [chosen, set];
}

/**
 * "Compare side by side": a chip for each tradition on the theme. Two or three chosen line them up row by row; one
 * chosen asks for another. Chips are toggles (aria-pressed); past three, the first chosen gives way.
 */
export function CompareControl({ traditions, chosen, onChange }: { traditions: readonly { id: string; name: string }[]; chosen: string[]; onChange: (ids: string[]) => void }) {
  if (traditions.length < 2) return null;
  const names = chosen.map((id) => traditions.find((t) => t.id === id)?.name ?? id);
  return (
    <section id="th-compare" aria-labelledby="th-compare-h" className="th-cmp-ctl scroll-mt-24 rounded-[1.25rem] px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="th-compare-h" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
          Compare side by side
        </h2>
        <p className="text-sm text-faint" aria-live="polite">
          {chosen.length === 0
            ? `Choose 2 or ${MAX_COMPARE} traditions to read them row by row.`
            : chosen.length === 1
              ? `${names[0]} picked: choose one or two more to set beside it.`
              : `${names.join(" · ")}, row by row below.`}
        </p>
      </div>
      {/* (one sideways row on a phone, so the page doesn't grow; wrapping on a computer) */}
      <div role="group" aria-label="Traditions to compare" className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible">
        {traditions.map((t) => {
          const on = chosen.indexOf(t.id) >= 0;
          return (
            <button
              key={t.id}
              type="button"
              data-trad={t.id}
              aria-pressed={on}
              onClick={() => onChange(toggleWith(chosen, t.id))}
              className="th-cmp-chip inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line px-3.5 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span aria-hidden className="th-swatch" />
              {t.name}
              {on && (
                <span aria-hidden className="text-xs text-muted">
                  ✓
                </span>
              )}
            </button>
          );
        })}
        {chosen.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium text-accent underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
          >
            {chosen.length === 1 ? "Clear" : "Show all traditions"}
          </button>
        )}
      </div>
    </section>
  );
}

/** A passage's link into the reader: the server's form first, the reader's own after hydration (as theme-view's). */
function PassageRef({ p }: { p: SeedPassage }) {
  const hydrated = useHydrated();
  const r = parseRef(p.ref);
  if (!r) return null;
  const href = (hydrated ? readHref : serverReadHref)({ work: r.work, book: r.book, chapter: r.chapter }, DEFAULT_VERSIONS[r.work] ?? [], r.verse);
  const cls = "th-ref inline-flex min-h-11 items-center gap-1 rounded-full text-sm font-medium text-accent underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent";
  return href.indexOf("http") === 0 ? (
    <a href={href} target="_blank" rel="noopener" className={cls}>
      {r.label}
      <span aria-hidden className="no-underline">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href} className={cls}>
      {r.label}
    </Link>
  );
}

/** The ids of the compare rows (the rail's entries in compare mode). */
export const compareRowId = (i: number) => `cmp-row-${i + 1}`;

/**
 * The chosen traditions row by row. `traditions`: the theme's (the full file once loaded, else what came with the page;
 * `loading` while the rest is on its way).
 */
export function CompareRows({ theme, traditions, chosen, loading, error }: { theme: string; traditions: readonly Trad[]; chosen: string[]; loading: boolean; error?: string }) {
  const [all, setAll] = useState(false);
  const rows = pairRows(traditions, chosen);
  const cols = chosen.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
  const shown = all ? rows : rows.slice(0, COMPARE_ROWS);
  const names = chosen.map((id) => traditions.find((t) => t.id === id)?.name ?? id);
  const picked = chosenRows(rows);
  const reveal = () => {
    setAll(true);
    window.setTimeout(() => document.getElementById(compareRowId(COMPARE_ROWS))?.focus(), 0);
  };
  return (
    <section aria-labelledby="th-cmp-h" className="space-y-4">
      <div className="th-sec-head">
        <h2 id="th-cmp-h" className="font-serif text-2xl font-semibold leading-tight text-ink md:text-[1.75rem]">
          {names.join(" and ")}{" "}
          <span className="font-sans text-sm font-normal text-faint">· side by side, row by row</span>
        </h2>
        {/* the honesty note, in compare mode too (the page's own note is at the bottom) */}
        <p className="mt-1 text-sm text-faint">
          {picked.all > 0
            ? `${picked.all === 1 ? "Row 1 pairs" : `Rows 1 to ${picked.all} pair`} passages chosen in a review as each tradition’s classics on this theme (marked “chosen”; the review was done with AI and checked against the texts)${picked.some > picked.all ? ", and a few later rows hold some" : ""}. The rest were found by AI comparing meaning, closest first. No row was matched by hand, so some pairs speak to each other more than others.`
            : picked.some > 0
              ? "Passages marked “chosen” were picked in a review as a tradition’s classics on this theme (the review was done with AI and checked against the texts); the rest were found by AI comparing meaning, closest first. No row was matched by hand, so some pairs speak to each other more than others."
              : "Row 1 sets each tradition’s closest passage to this theme beside the others’, row 2 the next closest, and so on. The passages were found by AI comparing meaning, and the rows were not matched by hand, so some pairs speak to each other more than others."}
        </p>
      </div>
      {/* the traditions' names over their columns, held under the top bar while the rows scroll (computer) */}
      <div aria-hidden className={`sticky top-[var(--tool-bar,3.3125rem)] z-10 hidden gap-x-8 bg-paper py-2 md:grid ${cols}`}>
        {chosen.map((id, i) => (
          <p key={id} data-trad={id} className="th-cmp-head flex items-center gap-2 font-serif text-lg font-semibold text-ink">
            <span className="th-swatch" />
            {names[i]}
          </p>
        ))}
      </div>
      <ol className="space-y-5">
        {shown.map((row, i) => {
          const refs = row.flatMap((c) => (c.passage ? [c.passage.ref] : []));
          return (
            <li key={i} id={compareRowId(i)} tabIndex={-1} aria-label={`Row ${i + 1}`} className="th-cmp-row th-flash scroll-mt-28 rounded-[1.25rem] px-3 py-3 outline-none md:px-4">
              <div className={`grid gap-3 md:gap-x-8 ${cols}`}>
                {row.map((c) => (
                  <div key={c.trad} data-trad={c.trad} className="th-cmp-cell min-w-0 pl-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted md:hidden">
                      <span aria-hidden className="th-swatch" />
                      {c.name}
                    </p>
                    {c.passage ? (
                      <>
                        <p className="mt-1 font-serif text-[1.05rem] leading-relaxed text-ink md:mt-0">
                          <span className="sr-only">{c.name}: </span>
                          {c.passage.text}
                        </p>
                        {c.passage.chosen || c.passage.ai ? (
                          <span className="flex flex-wrap items-center gap-x-2">
                            <PassageRef p={c.passage} />
                            <PassageTags p={c.passage} />
                          </span>
                        ) : (
                          <PassageRef p={c.passage} />
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-sm italic text-faint md:mt-0">
                        <span className="sr-only">{c.name}: </span>No further passage here.
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {refs.length >= 2 && (
                <p className="mt-1 flex justify-end">
                  <Link
                    href={sideBySideHref(refs, theme)}
                    prefetch={false}
                    className="th-cmp-go inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-accent outline-none hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent"
                    title="Open these passages' whole chapters next to each other, each at its verse"
                  >
                    Read side by side
                    <span aria-hidden className="th-chip-go">
                      →
                    </span>
                    <span className="sr-only"> (row {i + 1})</span>
                  </Link>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {!all && rows.length > COMPARE_ROWS && (
        <button type="button" onClick={reveal} className="inline-flex min-h-11 items-center rounded-full bg-accent-soft px-4 text-sm font-medium text-ink outline-none hover:text-accent focus-visible:ring-2 focus-visible:ring-accent">
          {`${rows.length - COMPARE_ROWS} more ${rows.length - COMPARE_ROWS === 1 ? "row" : "rows"}`}
        </button>
      )}
      {(all || rows.length <= COMPARE_ROWS) && loading && <p className="text-sm text-faint">{error ?? "Loading the rest…"}</p>}
    </section>
  );
}
