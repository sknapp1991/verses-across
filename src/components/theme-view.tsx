"use client";
/**
 * One theme's passages (public/themes/<id>.json): each tradition's closest passages side by side, then the Library's
 * books that echo it. Traditions A to Z, with philosophy and psychology in their own section after the scriptures.
 * Scriptures first, or the Library first when you're on the Library side.
 *
 * Study lab v3 (my brother, hub d8512f88; docs/study-lab-design-v3.md 5.7): the traditions run as columns across the
 * width (3 on a computer, 4 on a wide one, as a grid) instead of one long column, with no box around each; the page is a ToolShell
 * with a rail of the traditions (chips on a phone) and "next theme in this group". A computer shows three passages a
 * tradition and a phone the first, the rest folded under "N more"; a phone also shows six traditions (and yours) before
 * "Show all 17 traditions", and three Library books, so the page stays short.
 *
 * The page renders the passages shown at first on the server (`initial`, src/lib/themes-server.ts), so search
 * engines and first paint have the text (all four of each tradition, even where a phone folds three); the full file
 * loads here as before and fills in the "N more" lists.
 */
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DEFAULT_VERSIONS, readHref, serverReadHref } from "@/lib/catalog";
import { useSide } from "@/lib/side";
import { chosenFirst } from "@/lib/my-scriptures";
import { useMyScriptures } from "./my-scriptures";
import { loadTheme, parseRef, SHOWN_PER_BOOK, SHOWN_PER_TRADITION, THOUGHT_TRADITIONS, type SeedPassage, type Theme, type ThemeSeed, type ThemeSummary } from "@/lib/themes";
import { THEMES_PAINTING, groupTone, themeCounts } from "@/lib/themes-browse";
import { ToolShell, type ShellSection } from "./lab/tool-shell";
import { ThemesTopBar } from "./themes-top-bar";
import { CHOSEN_NOTE, PassageTags, ThemesWash, TraditionMark } from "./theme-marks";
import { useReaderTab } from "./themes-list";
import { CompareControl, CompareRows, compareRowId, useCompareChoice } from "./theme-compare";
import { COMPARE_ROWS, deepDiveHref, hasDeepDive, pairRows } from "@/lib/theme-compare";

const noop = () => () => {};
/** false while hydrating server HTML, true after (and on client-side navigations). */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

/** Passages shown per tradition before "N more": one on a phone, three on a computer (the page's HTML has all
 * SHOWN_PER_TRADITION, so search engines read them; my brother: "a lot of scrolling"). */
const PHONE_SHOWN = 1;
const DESK_SHOWN = 3;
/** A phone shows the reader's chosen traditions and the first six, then "Show all 17 traditions"; and 3 Library books. */
const PHONE_TRADITIONS = 6;
const PHONE_BOOKS = 3;
const FOLD_LINK = "inline-flex min-h-11 items-center rounded-full bg-accent-soft px-4 text-sm font-medium text-ink outline-none hover:text-accent focus-visible:ring-2 focus-visible:ring-accent md:hidden";

type Tr = ThemeSeed["traditions"][number] | Theme["traditions"][number];

/** The traditions in the order the page draws them: the scriptures, then philosophy and psychology; yours first once in the browser. */
function useOrdered(t: Theme | ThemeSeed | null | undefined) {
  const hydrated = useHydrated();
  const chosen = useMyScriptures();
  const list = (t?.traditions ?? []) as Tr[];
  const ordered = hydrated ? chosenFirst(list as { id: string }[], chosen, (tr) => tr.id) as Tr[] : list;
  return {
    sacred: ordered.filter((tr) => !THOUGHT_TRADITIONS.has(tr.id)),
    thought: ordered.filter((tr) => THOUGHT_TRADITIONS.has(tr.id)),
    // "A to Z" only while it's true: a reader's chosen traditions (some, not all of the list) move to the top
    mineFirst: (l: Tr[]) => hydrated && l.some((tr) => chosen.includes(tr.id)) && !l.every((tr) => chosen.includes(tr.id)),
    /** How many of the reader's chosen traditions this theme has (they come first, once in the browser). */
    mine: hydrated ? list.filter((tr) => chosen.includes(tr.id)).length : 0,
  };
}

/** The passage link's look: a pill that fills in the tradition's hue on hover (globals.css "Themes" block, .th-ref). */
const REF = "th-ref inline-flex min-h-11 items-center gap-1 rounded-full text-sm font-medium text-accent underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent";

function Passage({ p, className = "" }: { p: SeedPassage; className?: string }) {
  const hydrated = useHydrated();
  const r = parseRef(p.ref);
  if (!r) return null;
  const at = { work: r.work, book: r.book, chapter: r.chapter };
  // The server's link first (it can't know Simple mode's shorter links), then the reader's own.
  const href = (hydrated ? readHref : serverReadHref)(at, DEFAULT_VERSIONS[r.work] ?? [], r.verse);
  // A book of the other site (a Library book on Verses Across, a scripture on Library Across) has that site's full
  // address: it opens in a new tab, so this page stays where it was (my brother, hub d8512f88). This site's own go to
  // the reader's tab, as an article's verses do (round 4: useReaderTab below; my brother asked why they differed).
  const away = href.indexOf("http") === 0;
  const link = away ? (
    <a href={href} target="_blank" rel="noopener" className={REF}>
      {r.label}
      <span aria-hidden className="th-out no-underline">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href} className={REF}>
      {r.label}
    </Link>
  );
  return (
    <li className={`th-passage space-y-0.5 ${className}`}>
      <p className="font-serif text-[1.05rem] leading-relaxed text-ink">{p.text}</p>
      {p.chosen || p.ai ? (
        <div className="flex flex-wrap items-center gap-x-2">
          {link}
          <PassageTags p={p} />
        </div>
      ) : (
        link
      )}
    </li>
  );
}

/**
 * A tradition's (or a book's) passages: `desk` shown on a computer, `phone` on a phone, the rest behind "N more" (the
 * ones that came with the page first, then the full file's). Opening moves the keyboard to the first new passage.
 */
function Passages({ seed, all, more, desk, phone, error }: { seed: SeedPassage[]; all?: SeedPassage[]; more: number; desk: number; phone: number; error?: string }) {
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const first = seed.slice(0, SHOWN_PER_TRADITION);
  const visDesk = Math.min(first.length, desk);
  const visPhone = Math.min(first.length, phone);
  const extra = all ? all.slice(first.length) : undefined;
  const extraCount = all ? Math.max(0, all.length - first.length) : more;
  const nDesk = first.length - visDesk + extraCount;
  const nPhone = first.length - visPhone + extraCount;
  const btn = "mt-2 min-h-11 items-center text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent";
  const reveal = () => {
    setOpen(true);
    // the first passage that wasn't showing (a computer's or a phone's), once it is drawn
    const wide = window.matchMedia("(min-width: 768px)").matches;
    window.setTimeout(() => {
      const li = list.current?.children[wide ? visDesk : visPhone] as HTMLElement | undefined;
      const target = (li?.querySelector("a") as HTMLElement | null) ?? (list.current?.nextElementSibling as HTMLElement | null);
      target?.focus();
    }, 0);
  };
  return (
    <>
      <ul ref={list} className="mt-3 space-y-3">
        {first.map((p, i) => (
          <Passage key={p.ref} p={p} className={open || i < visPhone ? "" : i < visDesk ? "hidden md:block" : "hidden"} />
        ))}
        {open && extra?.map((p) => <Passage key={p.ref} p={p} />)}
      </ul>
      {open && extraCount > 0 && !extra && (
        <p tabIndex={-1} className={`mt-3 text-sm outline-none ${error ? "text-red-700 dark:text-red-400" : "text-faint"}`}>
          {error ?? "Loading…"}
        </p>
      )}
      {!open &&
        (nDesk === nPhone ? (
          nDesk > 0 && (
            <button type="button" data-more="all" onClick={reveal} className={`${btn} inline-flex`}>
              {`${nDesk} more`}
            </button>
          )
        ) : (
          <>
            {nPhone > 0 && (
              <button type="button" data-more="phone" onClick={reveal} className={`${btn} inline-flex md:hidden`}>
                {`${nPhone} more`}
              </button>
            )}
            {nDesk > 0 && (
              <button type="button" data-more="desk" onClick={reveal} className={`${btn} hidden md:inline-flex`}>
                {`${nDesk} more`}
              </button>
            )}
          </>
        ))}
    </>
  );
}

/**
 * Columns across the width: one on a phone, two on a tablet, three on a computer, four on a wide screen. A grid (rows
 * line up), not CSS columns: opening "N more" grows its own row instead of reshuffling every column.
 */
const COLUMNS = "md:grid md:grid-cols-2 md:items-start md:gap-x-10 xl:grid-cols-3 2xl:grid-cols-4";

export function ThemeView({
  id,
  librarySide = false,
  initial,
  compare = [],
  onCompare,
}: {
  id: string;
  librarySide?: boolean;
  initial?: ThemeSeed | null;
  /** The traditions chosen to compare (?with=, theme-compare.tsx): 2 or 3 line them up row by row instead of the columns. */
  compare?: string[];
  onCompare?: (ids: string[]) => void;
}) {
  const [got, setGot] = useState<{ id: string; theme?: Theme; error?: string } | null>(null);
  const side = useSide();
  useEffect(() => {
    let live = true;
    loadTheme(id)
      .then((theme) => live && setGot({ id, theme }))
      .catch((e: Error) => live && setGot({ id, error: e.message }));
    return () => {
      live = false;
    };
  }, [id]);
  const cur = got?.id === id ? got : null;
  const seed = initial?.id === id ? initial : null;
  const full = cur?.theme;
  const t: Theme | ThemeSeed | undefined = full ?? seed ?? undefined;
  const { sacred, thought, mineFirst, mine } = useOrdered(t);
  // phones: the folds (every tradition and book is in the HTML; a computer shows them all)
  const [allTr, setAllTr] = useState(false);
  const [allBooks, setAllBooks] = useState(false);
  const trLimit = Math.max(PHONE_TRADITIONS, mine);
  const order = [...sacred, ...thought].map((tr) => tr.id);
  const orderKey = order.join(" ");
  // the rail's chip for a folded tradition (or a #tr- link): unfold, then go there
  useEffect(() => {
    const go = () => {
      const h = window.location.hash.slice(1);
      if (h.indexOf("tr-") !== 0 || orderKey.split(" ").indexOf(h.slice(3)) < trLimit) return;
      setAllTr(true);
      window.setTimeout(() => {
        const el = document.getElementById(h);
        if (el) {
          el.scrollIntoView({ block: "start" });
          el.focus({ preventScroll: true });
        }
      }, 0);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [orderKey, trLimit]);
  if (!t) {
    if (!cur) return <p className="py-8 text-center text-sm text-faint">Loading the passages…</p>;
    return <p className="py-8 text-center text-sm text-red-700 dark:text-red-400">{cur.error}</p>;
  }
  const failed = cur?.error;
  // the full list once it's here (for "N more"), else the counts that came with the page
  const fullOf = (tr: { passages: SeedPassage[] }) => (full ? tr.passages : undefined);
  const moreOf = (x: { passages: SeedPassage[] }, shown: number) => (full ? 0 : ((x as { more?: number }).more ?? 0) + Math.max(0, x.passages.length - shown));
  /** All of a tradition's passages on the theme (the full file's, or the page's plus how many more). */
  const total = (tr: { passages: SeedPassage[] }) => tr.passages.length + (full ? 0 : ((tr as { more?: number }).more ?? 0));
  // (only this site's own scripture theme pages have the tradition pages: themes-server.ts deepDiveSide)
  const deep = (tr: { passages: SeedPassage[] }) => !!onCompare && !librarySide && hasDeepDive(total(tr));

  // Compare: 2 or 3 traditions chosen show only those, row by row (and the control to change them, always on top)
  const control = onCompare && !librarySide ? <CompareControl key="c" traditions={[...sacred, ...thought]} chosen={compare} onChange={onCompare} /> : null;
  if (control && compare.length >= 2) {
    const trs = t.traditions as Tr[];
    return (
      <div className="space-y-8">
        {control}
        <CompareRows
          theme={id}
          traditions={trs}
          chosen={compare}
          loading={!full && trs.some((tr) => compare.indexOf(tr.id) >= 0 && ((tr as { more?: number }).more ?? 0) > 0)}
          error={failed}
        />
      </div>
    );
  }

  // A Library theme folds the scriptures' echoes (as before: closed until opened); a scripture theme shows them
  const folded = (list: Tr[]) => !allTr && list.every((tr) => order.indexOf(tr.id) >= trLimit);
  const section = (key: string, heading: string, list: Tr[]) => (
    <section key={key} className={`space-y-5 ${folded(list) ? "hidden md:block" : ""}`} aria-labelledby={`th-${key}`}>
      <div className="th-sec-head">
        <h2 id={`th-${key}`} className="font-serif text-2xl font-semibold leading-tight text-ink md:text-[1.75rem]">
          {heading}{" "}
          <span className="font-sans text-sm font-normal text-faint">
            · {list.length} {list.length === 1 ? "tradition" : "traditions"}
            {list.length > 1 ? (mineFirst(list) ? ", yours first, then A to Z" : ", A to Z") : ""}
          </span>
        </h2>
        {/* who is in the room: a dot in each tradition's hue (decoration; the columns name them) */}
        <p aria-hidden className="mt-2 flex flex-wrap gap-1.5">
          {list.map((tr) => (
            <span key={tr.id} data-trad={tr.id} className="th-swatch" />
          ))}
        </p>
      </div>
      <div className={`${COLUMNS} md:gap-y-2`}>
        {list.map((tr) => (
          <article key={tr.id} id={`tr-${tr.id}`} data-trad={tr.id} tabIndex={-1} aria-labelledby={`tr-${tr.id}-h`} className={`trad-landing th-trad th-flash break-inside-avoid scroll-mt-24 outline-none ${!allTr && order.indexOf(tr.id) >= trLimit ? "hidden md:block" : ""}`}>
            <h3 id={`tr-${tr.id}-h`} className="th-trad-head flex items-center gap-2.5 font-serif text-lg font-semibold leading-snug">
              <TraditionMark />
              {deep(tr) ? (
                // the tradition's own page on this theme: all its passages (up to 8), grouped by its texts (the owner, Dec 28)
                <Link href={deepDiveHref(id, tr.id)} className="th-deep-head inline-flex min-h-11 min-w-0 items-center outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent" title={`${tr.name}: its ${total(tr)} passages on this theme, by its texts`}>
                  {tr.name}
                </Link>
              ) : (
                <span className="min-w-0">{tr.name}</span>
              )}
            </h3>
            <Passages
              seed={tr.passages.slice(0, SHOWN_PER_TRADITION)}
              all={fullOf(tr)}
              more={moreOf(tr, SHOWN_PER_TRADITION)}
              desk={librarySide ? 0 : DESK_SHOWN}
              phone={librarySide ? 0 : PHONE_SHOWN}
              error={failed}
            />
            {deep(tr) && (
              <Link href={deepDiveHref(id, tr.id)} className="th-deep-link mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                {`${total(tr)} passages in ${tr.name}, by its texts`}
                <span aria-hidden className="th-chip-go">
                  →
                </span>
              </Link>
            )}
          </article>
        ))}
      </div>
    </section>
  );
  const scriptures = (
    <div key="s" className="space-y-10">
      {(sacred.length > 0 || !thought.length) && section("s", librarySide ? "Echoes in the scriptures" : "In the scriptures", sacred)}
      {thought.length > 0 && section("p", librarySide ? "Echoes in philosophy and psychology" : "In philosophy and psychology", thought)}
      {!allTr && order.length > trLimit && (
        <button
          type="button"
          onClick={() => {
            const first = order[trLimit];
            setAllTr(true);
            window.setTimeout(() => document.getElementById(`tr-${first}`)?.focus(), 0);
          }}
          className={FOLD_LINK}
        >
          {`Show all ${order.length} traditions`}
        </button>
      )}
      {!librarySide && t.hidden && t.hidden.length > 0 && (
        <p className="text-sm text-faint">Not shown here: {t.hidden.join(", ")} (no passage on this theme on the site).</p>
      )}
    </div>
  );
  const library = t.books.length ? (
    <section key="l" id="th-l-sec" tabIndex={-1} className="th-flash scroll-mt-24 space-y-5 outline-none" aria-labelledby="th-l">
      <div className="th-sec-head">
        <h2 id="th-l" className="font-serif text-2xl font-semibold leading-tight text-ink md:text-[1.75rem]">
          In the Library <span className="font-sans text-sm font-normal text-faint">· {t.books.length} {t.books.length === 1 ? "book" : "books"}</span>
        </h2>
      </div>
      <div className={`${COLUMNS} md:gap-y-2`}>
        {t.books.map((b, i) => (
          <article key={b.work} id={`bk-${b.work}`} tabIndex={-1} className={`th-book break-inside-avoid outline-none ${!allBooks && i >= PHONE_BOOKS ? "hidden md:block" : ""}`}>
            <h3 className="flex items-start gap-2.5 font-serif text-lg font-semibold leading-snug text-ink">
              <BookMark />
              <span className="min-w-0">{b.title}</span>
            </h3>
            <Passages seed={b.passages.slice(0, SHOWN_PER_BOOK)} all={fullOf(b)} more={moreOf(b, SHOWN_PER_BOOK)} desk={SHOWN_PER_BOOK} phone={SHOWN_PER_BOOK} error={failed} />
          </article>
        ))}
      </div>
      {!allBooks && t.books.length > PHONE_BOOKS && (
        <button
          type="button"
          onClick={() => {
            const first = t.books[PHONE_BOOKS].work;
            setAllBooks(true);
            window.setTimeout(() => document.getElementById(`bk-${first}`)?.focus(), 0);
          }}
          className={FOLD_LINK}
        >
          {`${t.books.length - PHONE_BOOKS} more books`}
        </button>
      )}
    </section>
  ) : null;
  // A Library theme always leads with its books; a scripture theme with the scriptures (or the books, on the Library side)
  const booksFirst = librarySide || side === "library";
  return (
    <div className="space-y-12">
      {control}
      {t.traditions.length || !librarySide ? (booksFirst ? [library, scriptures] : [scriptures, library]) : library}
    </div>
  );
}

/** A small closed book (the Library's books; decoration). */
function BookMark() {
  return (
    <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-accent">
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6" />
    </svg>
  );
}

type Named = { id: string; name: string };

/**
 * A theme's whole page (src/app/themes/[id]/page.tsx): Themes' own top bar (ThemesTopBar), a short hero (the theme's question, its
 * description, the way back and on), the traditions' rail, the passages in columns, related themes and the way on.
 */
export function ThemeToolPage({
  theme: t,
  heading,
  initial,
  related,
  prev,
  next,
  nextGroup,
}: {
  theme: ThemeSummary;
  heading: string;
  initial: ThemeSeed | null;
  related: Named[];
  prev?: Named;
  next?: Named;
  /** The next theme in the same group (round to the group's first). */
  nextGroup?: Named;
}) {
  const librarySide = t.side === "library";
  const side = useSide();
  useReaderTab();
  // the rail's traditions: from the page's own data, or the full file when the page came without it
  const [loaded, setLoaded] = useState<Theme | null>(null);
  useEffect(() => {
    if (initial) return;
    let live = true;
    loadTheme(t.id)
      .then((x) => live && setLoaded(x))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [t.id, initial]);
  const data = initial ?? loaded;
  const { sacred, thought } = useOrdered(data);
  // Compare (?with=): the traditions chosen, read from the address after hydration (theme-compare.tsx)
  const [compare, setCompare] = useCompareChoice(librarySide ? [] : (data?.traditions ?? []).map((tr) => tr.id));
  const comparing = compare.length >= 2;
  // some passages picked in a review as a tradition's classics (marked "chosen"), so the note says which are which
  const anyChosen = !!data && data.traditions.some((tr) => tr.passages.some((p) => p.chosen));
  const trs: ShellSection[] = [...sacred, ...thought].map((tr) => ({ id: `tr-${tr.id}`, label: tr.name, trad: tr.id }));
  const books: ShellSection[] = data && data.books.length ? [{ id: "th-l-sec", label: librarySide ? "The books" : "In the Library" }] : [];
  const booksFirst = librarySide || side === "library";
  // comparing: the rail lists the rows (each named by its first passage), lit as they come into view
  const rows: ShellSection[] = comparing && data ? pairRows(data.traditions, compare).map((row, i) => ({ id: compareRowId(i), label: `${i + 1}. ${row[0].passage ? (parseRef(row[0].passage.ref)?.label ?? "") : row[0].name}`, trad: row[0].trad })) : [];
  const sections: ShellSection[] = [
    ...(comparing ? rows.slice(0, COMPARE_ROWS) : booksFirst ? [...books, ...trs] : [...trs, ...books]),
    ...(related.length ? [{ id: "related-themes-nav", label: "Related themes" }] : []),
  ];
  const link = "text-accent underline-offset-2 hover:underline";
  return (
    <ToolShell
      // (the wash in the theme's group colour behind the top, round 4; after the bar, which must stay first)
      bar={
        <>
          <ThemesTopBar spot={`/themes/${t.id}`} />
          <ThemesWash tone={groupTone(t.group)} />
        </>
      }
      compact
      kicker={`${librarySide ? "Library" : "Scriptures"} · ${t.group}${heading !== t.name ? ` · ${t.name}` : ""}`}
      title={heading}
      // (Library Across: no painting; this one has a lampstand among its symbols)
      painting={librarySide ? undefined : THEMES_PAINTING}
      lede={
        <div className="space-y-2">
          <p>{t.text}</p>
          <p className="flex flex-wrap gap-x-4 text-sm">
            <Link href="/themes" className={`inline-flex min-h-11 items-center ${link}`}>
              ← All themes
            </Link>
            {nextGroup && (
              <Link href={`/themes/${nextGroup.id}`} className={`inline-flex min-h-11 items-center ${link}`}>
                Next in {t.group}: {nextGroup.name} →
              </Link>
            )}
          </p>
          <p className="text-xs text-faint">{themeCounts(t)}</p>
        </div>
      }
      sections={sections}
      // every tradition in view lit (they sit side by side), and the one chosen lit briefly (my brother, hub d8512f88)
      railSpy="seen"
      railFlash
    >
      {/* (relative: keeps the screen-reader-only words inside the scrolling <main>, so a jump never scrolls the document
          itself; see themes-list.tsx ThemesIndex) */}
      <div className="relative space-y-14">
      <ThemeView id={t.id} librarySide={librarySide} initial={initial} compare={compare} onCompare={setCompare} />
      <div className="space-y-6">
        {related.length > 0 && (
          <nav id="related-themes-nav" tabIndex={-1} aria-labelledby="related-themes" className="th-flash scroll-mt-24 outline-none">
            <h2 id="related-themes" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
              Related themes
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/themes/${r.id}`} className="th-chip inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 font-serif text-lg text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    {r.name}
                    <span aria-hidden className="th-chip-go text-sm">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <nav aria-label="More themes" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
          {prev ? (
            <Link href={`/themes/${prev.id}`} className={`inline-flex min-h-11 items-center ${link}`}>
              ← {prev.name}
            </Link>
          ) : (
            <span />
          )}
          {nextGroup && (
            <Link href={`/themes/${nextGroup.id}`} className="inline-flex min-h-11 items-center rounded-full bg-accent-soft px-4 font-medium text-ink outline-none hover:text-accent focus-visible:ring-2 focus-visible:ring-accent">
              Next theme in {t.group}: {nextGroup.name} <span aria-hidden>&nbsp;→</span>
            </Link>
          )}
          {next ? (
            <Link href={`/themes/${next.id}`} className={`inline-flex min-h-11 items-center ${link}`}>
              {next.name} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
        <p className="text-xs text-faint">
          The one-line description was written with AI.{" "}
          {anyChosen ? `${CHOSEN_NOTE.replace(/\.$/, "")}, so some will fit better than others.` : "The passages were found by comparing meaning, not chosen by hand, so some will fit better than others."}
          {librarySide ? "" : " The painting was made with AI."}
        </p>
      </div>
      </div>
    </ToolShell>
  );
}
