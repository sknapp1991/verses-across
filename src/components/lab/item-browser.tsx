"use client";
/**
 * ItemBrowser (Study lab v3, docs/study-lab-design-v3.md): many items in groups and pages instead of one long scroll
 * (my brother on Pop culture, hub e9c34341: "the all view has 95 sayings, that is a lot to scroll through... prioritize
 * the display and navigation of many items to be clean, intuitive and user friendly").
 *
 * - Groups: a rail on the left from 1024px (with counts), a sideways chip row on phones.
 * - "All" shows each group's first few with "See all 23 →" (a preview of everything, never 95 cards at once).
 * - One group: pages of `pageSize` with numbered page buttons (1 … 4 5 6 … 12) and "Showing 13–24 of 40" read out.
 * - A search box filters inside the chosen group; no matches says so and offers to search every group.
 *
 * The list logic is src/lib/lab-list.ts (scripts/test-lab-list.mts). The tool owns its address: pass `initial` and
 * `onChange` to keep its place there. lab-list.ts readListParams / writeListParams read and write ?g= and ?p= (other
 * parameters and the #hash untouched); the search text, if the tool keeps it (its own ?q=), is the tool's to read and
 * write from `initial.query` / `onChange`. Items whose group isn't in `groups` are shown under "Other" (a rail entry of
 * their own). Safari 15.6: no :has, no Array.at.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ALL, OTHER, filterItems, groupCounts, groupItems, pageButtons, pageOf, phonePageButtons, type ListGroup } from "@/lib/lab-list";
import { RAIL_ITEM, railItemState } from "../landing-bits";

export type BrowserState = { group: string; page: number; query: string };

export function ItemBrowser<T>({
  items,
  groups,
  groupOf,
  text,
  keyOf,
  render,
  noun = "items",
  pageSize = 12,
  preview = 3,
  initial,
  onChange,
  searchLabel = "Search",
  searchPlaceholder = "Search…",
  grid = "grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3",
  allLabel = "All",
  railExtra,
  pageAll,
  resetKey,
  empty,
  railScroll,
  groupMark,
  groupAttrs,
}: {
  items: readonly T[];
  groups: readonly ListGroup[];
  groupOf: (item: T) => string;
  /** What the search box matches (title, answer, reference…). */
  text: (item: T) => string;
  keyOf: (item: T) => string;
  /** One item's content, inside its <li> (with its place in the list shown, for a heading where a run starts). */
  render: (item: T, index: number, shown: readonly T[]) => ReactNode;
  /** Plural, for "Showing 1–12 of 40 sayings". */
  noun?: string;
  pageSize?: number;
  /** How many of each group "All" shows before "See all". */
  preview?: number;
  initial?: Partial<BrowserState>;
  onChange?: (s: BrowserState) => void;
  searchLabel?: string;
  searchPlaceholder?: string;
  grid?: string;
  allLabel?: string;
  /** Under the groups (a rail on a computer, under the chips on a phone): a folded filter, a note. */
  railExtra?: ReactNode;
  /** "All" as numbered pages of every item, not each group's preview (for many small groups, e.g. 23 books). */
  pageAll?: boolean;
  /** When this changes (a filter outside the list), back to page 1, without remounting: what has focus keeps it. */
  resetKey?: string;
  /** Words (and a way out) for an empty group or list, instead of "No … yet." (e.g. when the tool's own filter hides all). */
  empty?: ReactNode;
  /** Optional: a small drawing before a group's name (rail and "All" headings; Themes, round 3). */
  groupMark?: (groupId: string) => ReactNode;
  /** Optional: attributes for a group's rail entry and "All" section (Themes: data-thg, its colour). */
  groupAttrs?: (groupId: string) => Record<string, string>;
  /** A long rail (many groups, e.g. 30 books) scrolls inside itself on a computer instead of making the page taller. */
  railScroll?: boolean;
}) {
  const [group, setGroup] = useState(initial?.group ?? ALL);
  const [page, setPage] = useState(initial?.page ?? 1);
  const [query, setQuery] = useState(initial?.query ?? "");
  // a new resetKey: page 1 (state adjusted while rendering, React's pattern for "reset when a prop changes")
  const [seenKey, setSeenKey] = useState(resetKey);
  if (seenKey !== resetKey) {
    setSeenKey(resetKey);
    setPage(1);
  }
  const top = useRef<HTMLDivElement>(null);
  const status = useId();
  const searchId = useId();

  // an item's group as the rail knows it: one of `groups`, or OTHER (the same "other" groupItems files them under)
  const listed = useMemo(() => new Set(groups.map((g) => g.id)), [groups]);
  const gid = useCallback((it: T) => {
    const g = groupOf(it);
    return listed.has(g) ? g : OTHER;
  }, [groupOf, listed]);
  const matched = useMemo(() => filterItems(items, query, text), [items, query, text]);
  const counts = useMemo(() => groupCounts(matched, gid), [matched, gid]);
  const inGroup = useMemo(() => (group === ALL ? matched : matched.filter((it) => gid(it) === group)), [matched, group, gid]);
  // the rail: All, the listed groups, and Other when some items (in all, not just this search) have no listed group
  const hasOther = useMemo(() => items.some((it) => !listed.has(groupOf(it))), [items, listed, groupOf]);
  const rail = useMemo(() => [{ id: ALL, label: allLabel } as ListGroup, ...groups, ...(hasOther ? [{ id: OTHER, label: "Other" }] : [])], [allLabel, groups, hasOther]);
  const searching = query.trim().length > 0;
  // "All" without a search: each group's preview; with a search, or one group: pages
  const previews = group === ALL && !searching && !pageAll;
  const shown = pageOf(inGroup, page, pageSize);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChange?.({ group, page: shown.page, query });
    // (onChange is the tool's; a new function each render must not loop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, shown.page, query]);

  // back to the top of the list, focused, so a new group or page starts where the eye is
  const toTop = () => {
    const el = top.current;
    if (el) {
      el.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      el.focus({ preventScroll: true });
    }
  };
  const choose = (g: string) => {
    setGroup(g);
    setPage(1);
    toTop();
  };
  const goPage = (p: number) => {
    setPage(p);
    toTop();
  };
  const label = (g: string) => rail.find((x) => x.id === g)?.label ?? g;

  return (
    <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
      {/* the groups: a rail on a computer, a sideways row of chips on a phone */}
      <nav aria-label={`Groups of ${noun}`} className="-mx-4 mb-4 px-4 lg:mx-0 lg:mb-0 lg:px-0">
        <ul className={`flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-[var(--tool-top,6.625rem)] lg:flex-col lg:gap-0.5 ${railScroll ? "lg:max-h-[min(36rem,var(--tool-room,calc(100vh-7.625rem)))] lg:overflow-y-auto lg:overflow-x-hidden lg:p-0.5" : "lg:overflow-visible"}`}>
          {rail.map((g) => {
            const on = g.id === group;
            const n = counts[g.id] ?? 0;
            return (
              <li key={g.id} className="shrink-0 lg:shrink" {...groupAttrs?.(g.id)}>
                <button type="button" aria-pressed={on} onClick={() => choose(g.id)} title={g.note} className={`${RAIL_ITEM} ${railItemState(on)} ${n === 0 && !on ? "opacity-60" : ""}`}>
                  {groupMark?.(g.id)}
                  <span className="min-w-0 flex-1 truncate">{g.label}</span>
                  <span className="text-xs tabular-nums text-faint">{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {railExtra && <div className="mt-2 lg:mt-4">{railExtra}</div>}
      </nav>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label htmlFor={searchId} className="sr-only">
            {searchLabel}
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="min-h-11 w-full min-w-0 flex-1 basis-60 rounded-full border border-line bg-panel px-4 text-ink outline-none placeholder:text-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent"
          />
          <p id={status} role="status" aria-live="polite" className="text-sm text-faint tabular-nums">
            {previews
              ? `${matched.length} ${noun} in ${rail.filter((g) => g.id !== ALL && (counts[g.id] ?? 0) > 0).length} groups`
              : shown.total
                ? `Showing ${shown.from}–${shown.to} of ${shown.total} ${noun}${group === ALL ? "" : ` in ${label(group)}`}`
                : `No ${noun} match`}
          </p>
        </div>

        <div ref={top} tabIndex={-1} className="scroll-mt-24 pt-5 outline-none">
          {previews ? (
            <div className="space-y-10">
              {groupItems(matched, groups, groupOf).map(({ group: g, items: list }) => (
                <section key={g.id} aria-labelledby={`${status}-${g.id}`} {...groupAttrs?.(g.id)}>
                  <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 id={`${status}-${g.id}`} className={`font-serif text-lg font-semibold text-ink ${groupMark ? "flex items-center gap-2" : ""}`}>
                      {groupMark?.(g.id)}
                      {g.label}
                    </h3>
                    {g.note && <p className="text-sm">{g.note}</p>}
                  </div>
                  <ul className={grid}>
                    {list.slice(0, preview).map((it, i, part) => (
                      <li key={keyOf(it)}>{render(it, i, part)}</li>
                    ))}
                  </ul>
                  {list.length > preview && (
                    <button type="button" onClick={() => choose(g.id)} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                      See all {list.length} in {g.label} <span aria-hidden>→</span>
                    </button>
                  )}
                </section>
              ))}
            </div>
          ) : shown.total ? (
            <ul className={grid}>
              {shown.items.map((it, i, part) => (
                <li key={keyOf(it)}>{render(it, i, part)}</li>
              ))}
            </ul>
          ) : searching ? (
            <div className="rounded-2xl bg-panel p-6 text-center">
              <p className="text-ink">Nothing here matches &ldquo;{query}&rdquo;.</p>
              {group !== ALL && (counts[ALL] ?? 0) > 0 ? (
                <button type="button" onClick={() => choose(ALL)} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
                  Search every group ({counts[ALL]} found) <span aria-hidden>&nbsp;→</span>
                </button>
              ) : (
                <button type="button" onClick={() => setQuery("")} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
                  Clear the search
                </button>
              )}
            </div>
          ) : empty ? (
            <div className="rounded-2xl bg-panel p-6 text-center">{empty}</div>
          ) : (
            <div className="rounded-2xl bg-panel p-6 text-center">
              <p className="text-ink">{group === ALL ? `No ${noun} yet.` : `No ${noun} in ${label(group)} yet.`}</p>
              {group !== ALL && items.length > 0 && (
                <button type="button" onClick={() => choose(ALL)} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
                  Show all {items.length} {noun} <span aria-hidden>&nbsp;→</span>
                </button>
              )}
            </div>
          )}
        </div>

        {!previews && shown.pages > 1 && <Pager page={shown.page} pages={shown.pages} onPage={goPage} />}
      </div>
    </div>
  );
}

/** ‹ 1 … 4 5 6 … 12 › with the current page marked for screen readers; 44px targets. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  const btn = "inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm tabular-nums outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none";
  return (
    <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-1">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={`${btn} text-accent hover:bg-panel disabled:text-faint disabled:opacity-50`} aria-label="Previous page">
        ‹ <span className="ml-1 hidden sm:inline">Previous</span>
      </button>
      {/* a phone gets first, current and last (‹ 1 … 4 … 26 ›: seven 44px places fit 358px); wider screens the full row */}
      {[
        { list: phonePageButtons(page, pages), cls: "contents sm:hidden" },
        { list: pageButtons(page, pages), cls: "hidden sm:contents" },
      ].map(({ list, cls }) => (
        <span key={cls} className={cls}>
          {list.map((p, i) =>
            p === null ? (
              <span key={`gap${i}`} aria-hidden className="px-1 text-faint">
                …
              </span>
            ) : (
              <button key={p} type="button" aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`} onClick={() => onPage(p)} className={`${btn} ${p === page ? "bg-accent font-semibold text-accent-ink" : "text-ink hover:bg-panel"}`}>
                {p}
              </button>
            ),
          )}
        </span>
      ))}
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={`${btn} text-accent hover:bg-panel disabled:text-faint disabled:opacity-50`} aria-label="Next page">
        <span className="mr-1 hidden sm:inline">Next</span> ›
      </button>
    </nav>
  );
}
