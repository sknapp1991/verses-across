"use client";
/**
 * One theme's passages (public/themes/<id>.json): each tradition's closest passages side by side, then the Library's
 * books that echo it. Traditions A to Z, with philosophy and psychology in their own section after the scriptures.
 * Scriptures first, or the Library first when you're on the Library side.
 *
 * The page renders the passages shown at first on the server (`initial`, src/lib/themes-server.ts), so search
 * engines and first paint have the text; the full file loads here as before and fills in the "N more" lists.
 */
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_VERSIONS, readHref, serverReadHref } from "@/lib/catalog";
import { useSide } from "@/lib/side";
import { chosenFirst } from "@/lib/my-scriptures";
import { useMyScriptures } from "./my-scriptures";
import { loadTheme, parseRef, SHOWN_PER_BOOK, SHOWN_PER_TRADITION, THOUGHT_TRADITIONS, type SeedPassage, type Theme, type ThemeSeed } from "@/lib/themes";

const noop = () => () => {};
/** false while hydrating server HTML, true after (and on client-side navigations). */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

function Passage({ p }: { p: SeedPassage }) {
  const hydrated = useHydrated();
  const r = parseRef(p.ref);
  if (!r) return null;
  const at = { work: r.work, book: r.book, chapter: r.chapter };
  // The server's link first (it can't know Simple mode's shorter links), then the reader's own.
  const href = (hydrated ? readHref : serverReadHref)(at, DEFAULT_VERSIONS[r.work] ?? [], r.verse);
  return (
    <li className="space-y-1">
      <p className="font-serif text-[1.05rem] leading-relaxed text-ink">{p.text}</p>
      <Link href={href} className="text-sm font-medium text-accent underline decoration-accent/40 underline-offset-2">
        {r.label}
      </Link>
    </li>
  );
}

export function ThemeView({ id, librarySide = false, initial }: { id: string; librarySide?: boolean; initial?: ThemeSeed | null }) {
  const [got, setGot] = useState<{ id: string; theme?: Theme; error?: string } | null>(null);
  const side = useSide();
  // My scriptures (phase 2): the chosen traditions first, once in the browser (the server's order before that)
  const hydrated = useHydrated();
  const chosen = useMyScriptures();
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
  if (!t) {
    if (!cur) return <p className="py-8 text-center text-sm text-faint">Loading the passages…</p>;
    return <p className="py-8 text-center text-sm text-red-700 dark:text-red-400">{cur.error}</p>;
  }
  // "N more": from the full file once it's here, else the counts that came with the page
  const failed = cur?.error;
  const rest = (passages: SeedPassage[], shown: number, more?: number) => ({
    count: full ? Math.max(0, passages.length - shown) : (more ?? 0),
    list: full ? passages.slice(shown) : undefined,
  });

  // The scriptures, then philosophy and psychology in their own section; A to Z within each (the build's order),
  // a reader's chosen traditions first once in the browser
  const ordered = hydrated ? chosenFirst(t.traditions as { id: string }[], chosen, (tr) => tr.id) : t.traditions;
  // "A to Z" only while it's true: a reader's chosen traditions (some, not all of the list) move to the top
  const mineFirst = (list: typeof ordered) => hydrated && list.some((tr) => chosen.includes(tr.id)) && !list.every((tr) => chosen.includes(tr.id));
  const section = (key: string, heading: string, list: typeof ordered) => (
    <section key={key} className="space-y-4" aria-labelledby={`th-${key}`}>
      <h2 id={`th-${key}`} className="font-serif text-xl font-semibold text-ink">
        {heading}{" "}
        <span className="font-sans text-sm font-normal text-faint">
          · {list.length} {list.length === 1 ? "tradition" : "traditions"}
          {list.length > 1 ? (mineFirst(list) ? ", yours first, then A to Z" : ", A to Z") : ""}
        </span>
      </h2>
      {list.map((tr0) => {
        const tr = tr0 as (typeof t.traditions)[number];
        const m = rest(tr.passages, SHOWN_PER_TRADITION, (tr as { more?: number }).more);
        return (
          <details key={tr.id} open={!librarySide} className="group rounded-2xl border border-line bg-raised/40 p-4">
            <summary className="cursor-pointer list-none text-sm font-semibold uppercase tracking-wide text-faint">
              <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>
              {tr.name}
            </summary>
            <ul className="mt-3 space-y-4">
              {tr.passages.slice(0, SHOWN_PER_TRADITION).map((p) => (
                <Passage key={p.ref} p={p} />
              ))}
            </ul>
            {m.count > 0 && <More count={m.count} list={m.list} error={failed} />}
          </details>
        );
      })}
    </section>
  );
  const sacred = ordered.filter((tr) => !THOUGHT_TRADITIONS.has(tr.id));
  const thought = ordered.filter((tr) => THOUGHT_TRADITIONS.has(tr.id));
  const scriptures = (
    <div key="s" className="space-y-8">
      {(sacred.length > 0 || !thought.length) && section("s", librarySide ? "Echoes in the scriptures" : "In the scriptures", sacred)}
      {thought.length > 0 && section("p", librarySide ? "Echoes in philosophy and psychology" : "In philosophy and psychology", thought)}
      {!librarySide && t.hidden && t.hidden.length > 0 && (
        <p className="text-sm text-faint">Not shown here: {t.hidden.join(", ")} (no passage on this theme on the site).</p>
      )}
    </div>
  );
  const library = t.books.length ? (
    <section key="l" className="space-y-4" aria-labelledby="th-l">
      <h2 id="th-l" className="font-serif text-xl font-semibold text-ink">
        In the Library <span className="font-sans text-sm font-normal text-faint">· {t.books.length} {t.books.length === 1 ? "book" : "books"}</span>
      </h2>
      {t.books.map((b) => {
        const m = rest(b.passages, SHOWN_PER_BOOK, (b as { more?: number }).more);
        return (
          <div key={b.work} className="rounded-2xl border border-line bg-raised/40 p-4">
            <p className="text-sm font-semibold text-ink">{b.title}</p>
            <ul className="mt-3 space-y-4">
              {b.passages.slice(0, SHOWN_PER_BOOK).map((p) => (
                <Passage key={p.ref} p={p} />
              ))}
            </ul>
            {m.count > 0 && <More count={m.count} list={m.list} error={failed} />}
          </div>
        );
      })}
    </section>
  ) : null;
  // A Library theme always leads with its books; a scripture theme with the scriptures (or the books, on the Library side)
  const booksFirst = librarySide || side === "library";
  return <div className="space-y-8">{t.traditions.length || !librarySide ? (booksFirst ? [library, scriptures] : [scriptures, library]) : library}</div>;
}

/** "N more": the list once the full theme has loaded (a tap before then waits for it). */
function More({ count, list, error }: { count: number; list?: SeedPassage[]; error?: string }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 min-h-9 text-sm text-accent hover:underline">
        {count} more
      </button>
    );
  if (!list)
    return error ? (
      <p className="mt-3 text-sm text-red-700 dark:text-red-400">{error}</p>
    ) : (
      <p className="mt-3 text-sm text-faint">Loading…</p>
    );
  return (
    <ul className="mt-4 space-y-4">
      {list.map((p) => (
        <Passage key={p.ref} p={p} />
      ))}
    </ul>
  );
}
