"use client";
/**
 * Side by side (/side-by-side?a=<ref>&b=<ref>[&c=<ref>][&theme=<id>], src/app/side-by-side/page.tsx): the whole
 * chapters of two or three passages, from any works, next to each other, each scrolled to its verse, which lights in
 * its tradition's colour and then fades. Opened from a theme's compare rows (theme-compare.tsx) and a tradition's own
 * page on a theme (theme-tradition.tsx).
 *
 * The reader shows one work in several versions, aligned verse by verse; different works don't share verse numbers,
 * so this page is its own small thing, reusing the reader's pieces: the chapter cache (chapter-store useChapters, the
 * same book files and requests), the catalog's chapter names and prev / next, the verse pieces (verse-parts
 * InstructedText) and the reader's own links ("Open in the reader").
 *
 * Computer: the columns side by side, each scrolling on its own under its own sticky head (tradition, chapter, version,
 * ‹ › chapters). Phone: one column at a time under a sticky row of tabs, each keeping its own place.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { adjacentChapters, chapterTitle, defaultVersionIds, findBook, getVersion, readHref, type BookRef } from "@/lib/catalog";
import { useChapters, chapterKey } from "@/lib/chapter-store";
import { useSettings } from "@/lib/settings";
import { chapterRefOf, deepDiveHref, sideBySideHref, verseIndexFor, writeWith, type SideRef } from "@/lib/theme-compare";
import { SlimTopBar } from "./article-top-bar";
import { BarShareButton } from "./bar-share-button";
import { ChevronLeft, ChevronRight } from "./icons";
import { InstructedText } from "./verse-parts";
import { useReaderTab } from "./themes-list";

type Col = BookRef & { verse?: string };

/** The version a column reads in: the reader's own first choice for that work, else the work's default. */
function versionFor(work: string, saved: Record<string, string[]>): string {
  const mine = (saved[work] ?? []).find((id) => getVersion(id)?.work === work);
  return mine ?? defaultVersionIds(work)[0] ?? "";
}

/** How long a lit verse stays lit before it fades (the fade itself is CSS, still under reduced motion). */
const LIT_MS = 1600;

/**
 * `seeded`: per column, the version whose chapter came with the page (page.tsx; "" when none). A reader who reads that
 * work in another version keeps seeing the seeded text, labelled with its own version, until theirs arrives (no
 * "Loading" flash), and the column lands on its verse again then.
 */
export function SideBySide({ refs, theme, seeded = [] }: { refs: SideRef[]; theme?: { id: string; name: string }; seeded?: string[] }) {
  useReaderTab(); // "Open in the reader" goes to the reader's tab, as from a theme
  const [cols, setCols] = useState<Col[]>(() => refs.map((r) => ({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse })));
  const [active, setActive] = useState(0);
  const { versions: saved } = useSettings();
  const vers = cols.map((c) => versionFor(c.work, saved));
  const chosen = useChapters(cols.map((c, i) => chapterKey(c.work, vers[i], c.book, c.chapter)));
  // the seeded chapter, for a column still on its first chapter whose reader picked another version (already in the
  // page, so nothing is fetched for it; "" = none)
  const heldVer = cols.map((c, i) => {
    const r = refs[i];
    const sv = seeded[i] ?? "";
    return sv && sv !== vers[i] && c.work === r.work && c.book === r.book && c.chapter === r.chapter ? sv : "";
  });
  const held = useChapters(cols.flatMap((c, i) => (heldVer[i] ? [chapterKey(c.work, heldVer[i], c.book, c.chapter)] : [])));
  // what each column shows, and in which version
  let h = 0;
  const shown = cols.map((_, i) => {
    const e = chosen[i];
    const hv = heldVer[i];
    const he = hv ? held[h++] : undefined;
    return e.status === "loading" && he?.status === "ok" ? { e: he, ver: hv } : { e, ver: vers[i] };
  });
  const entries = shown.map((x) => x.e);
  const scrollers = useRef<(HTMLDivElement | null)[]>([]);
  // which column has already been brought to its verse (by its chapter): once each, and again after a chapter change
  const landed = useRef<string[]>([]);
  const [lit, setLit] = useState<Record<number, number>>({});
  // each column's fade timer: kept across renders, cleared when the column lands again, changes chapter or the page goes
  const fades = useRef<Record<number, number>>({});
  const unlight = (i: number) => {
    window.clearTimeout(fades.current[i]);
    delete fades.current[i];
    setLit((m) => {
      if (!(i in m)) return m;
      const n = { ...m };
      delete n[i];
      return n;
    });
  };
  useEffect(() => {
    const f = fades.current;
    return () => Object.keys(f).forEach((k) => window.clearTimeout(f[Number(k)]));
  }, []);

  // the address follows the columns (a changed chapter is shared as it is now)
  useEffect(() => {
    const next = sideBySideHref(cols.map((c) => (c.verse ? `${chapterRefOf(c)}:${c.verse}` : chapterRefOf(c))), theme?.id);
    if (next === window.location.pathname + window.location.search) return;
    try {
      window.history.replaceState(window.history.state, "", next);
    } catch {
      /* (Safari's limit: harmless) */
    }
  }, [cols, theme?.id]);

  // bring each column to its verse once its chapter is here and it's on screen (a phone's hidden column waits for its tab)
  const statusKey = shown.map((x) => `${x.e.status}@${x.ver}`).join(",");
  useEffect(() => {
    cols.forEach((c, i) => {
      // (with the version shown: when the reader's own version replaces the seeded one, the column lands again)
      const key = `${chapterRefOf(c)}:${c.verse ?? ""}@${shown[i].ver}`;
      const box = scrollers.current[i];
      const e = entries[i];
      if (landed.current[i] === key || !box || e.status !== "ok" || !box.offsetParent) return;
      landed.current[i] = key;
      if (!c.verse) {
        box.scrollTop = 0;
        return;
      }
      const k = verseIndexFor(e.data.verses, c.verse);
      const el = k >= 0 ? (box.querySelector(`[data-k="${k}"]`) as HTMLElement | null) : null;
      if (!el) return;
      // a third of the way down, under the column's sticky head
      box.scrollTop = Math.max(0, el.offsetTop - box.clientHeight * 0.3);
      window.clearTimeout(fades.current[i]);
      setLit((m) => ({ ...m, [i]: k }));
      fades.current[i] = window.setTimeout(() => unlight(i), LIT_MS);
    });
    // (entries change with statusKey; cols and active say when to look again)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusKey, cols, active]);

  const go = (i: number, to?: BookRef) => {
    if (!to) return;
    unlight(i);
    setCols((list) => list.map((c, k) => (k === i ? { work: to.work, book: to.book, chapter: to.chapter } : c)));
  };

  // the way back: the theme with these traditions compared, or the one tradition's own page on it
  const trads: string[] = [];
  refs.forEach((r) => trads.indexOf(r.trad) < 0 && trads.push(r.trad));
  const back = theme ? (trads.length >= 2 ? `/themes/${theme.id}${writeWith("", trads)}` : deepDiveHref(theme.id, trads[0])) : "/themes";
  const grid = cols.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2";

  return (
    <main className="flex h-app flex-col overflow-hidden bg-paper text-muted">
      <SlimTopBar fallback="/themes" allHref={back} allLabel={theme ? `Back to ${theme.name}` : "All themes"}>
        <BarShareButton />
      </SlimTopBar>
      {/* (a phone: two short lines, the passages' names being in the tabs and each column's head right under them; the
          test round, Dec 28: three header rows and the note took a third of the screen before the first verse) */}
      <header className="sbs-wash shrink-0 px-4 pb-1.5 pt-2 md:px-8 md:pb-2 md:pt-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Side by side{theme ? ` · ${theme.name}` : ""}</p>
        <h1 className="sr-only font-serif text-xl font-semibold leading-snug text-ink md:not-sr-only md:text-2xl">{refs.map((r) => r.label).join(" · ")}</h1>
        {theme && (
          <p className="mt-0.5 text-xs text-faint">
            <span className="md:hidden">From a theme&rsquo;s lists, not paired by hand.</span>
            <span className="hidden md:inline">These passages come from a theme&rsquo;s lists (a tradition&rsquo;s chosen classics, or passages found by AI comparing meaning), not set side by side by hand, so some speak to each other more than others.</span>
          </p>
        )}
      </header>
      {/* phones: one column at a time, chosen here (each keeps its place) */}
      <div role="tablist" aria-label="Passages" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-3 md:hidden">
        {cols.map((c, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`sbs-tab-${i}`}
            aria-selected={active === i}
            aria-controls={`sbs-col-${i}`}
            data-trad={refs[i].trad}
            onClick={() => setActive(i)}
            className="sbs-tab inline-flex min-h-11 shrink-0 items-center gap-2 px-3 text-sm font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span aria-hidden className="th-swatch" />
            {refs[i].tradName}
          </button>
        ))}
      </div>
      <div className={`grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${grid} md:divide-x md:divide-line`}>
        {cols.map((c, i) => {
          const r = refs[i];
          const e = entries[i];
          const v = getVersion(shown[i].ver);
          const entry = findBook(c.work, c.book);
          const { prev, next } = adjacentChapters(c);
          const title = chapterTitle(entry, c.chapter, c.book);
          const here = c.work === r.work && c.book === r.book && c.chapter === r.chapter;
          return (
            <section
              key={i}
              id={`sbs-col-${i}`}
              role="tabpanel"
              aria-labelledby={`sbs-h-${i}`}
              data-trad={r.trad}
              className={`${active === i ? "flex" : "hidden md:flex"} min-h-0 flex-col`}
            >
              <div ref={(el) => void (scrollers.current[i] = el)} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {/* the column's head: its tradition's colour, the chapter, the version, ‹ › chapters */}
                <div className="sbs-head sticky top-0 z-10 flex items-center gap-1 bg-paper px-3 py-1.5 md:px-5">
                  <NavBtn label="Previous chapter" to={prev} onGo={(t) => go(i, t)} icon={<ChevronLeft width={20} height={20} />} />
                  <div className="min-w-0 flex-1 text-center">
                    {/* (a phone: the tab above names the tradition) */}
                    <p className="hidden truncate text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted md:block">
                      <span aria-hidden className="th-swatch mr-1.5 align-middle" />
                      {r.tradName}
                    </p>
                    <h2 id={`sbs-h-${i}`} className="truncate font-serif text-lg font-semibold leading-tight text-ink">
                      {title}
                      {v && <span className="ml-1.5 font-sans text-xs font-normal text-faint">{v.abbr}</span>}
                      {v?.kind === "ai" && <span className="ml-1.5 font-sans text-xs font-normal text-faint">AI translation</span>}
                    </h2>
                  </div>
                  <NavBtn label="Next chapter" to={next} onGo={(t) => go(i, t)} icon={<ChevronRight width={20} height={20} />} />
                </div>
                <div className="px-4 pb-10 pt-2 md:px-6">
                  {e.status === "loading" && <p className="py-8 text-center text-sm text-faint">Loading {title}…</p>}
                  {e.status === "error" && <p className="py-8 text-center text-sm text-red-700 dark:text-red-400">{e.message}</p>}
                  {e.status === "ok" && (
                    <div lang={v?.language} dir={v?.dir} className="font-serif text-[1.0625rem] leading-relaxed text-ink">
                      {e.data.head && <p className="mb-3 text-center text-muted">{e.data.head}</p>}
                      {e.data.note && !e.data.verses.length && <p className="text-sm italic text-faint">{e.data.note}</p>}
                      {e.data.verses.map((x, k) =>
                        x.cont ? null : (
                          <p
                            key={k}
                            data-k={k}
                            data-lit={lit[i] === k ? "" : undefined}
                            className={`sbs-verse -mx-2 rounded-lg px-2 py-0.5 ${here && c.verse && verseIndexFor(e.data.verses, c.verse) === k ? "sbs-target" : ""}`}
                          >
                            <sup className="mr-1 select-none font-sans text-[0.68em] font-semibold text-accent">{x.n ?? x.v}</sup>
                            {x.ins ? <InstructedText verse={x} mark={false} /> : <span className="whitespace-pre-line">{x.t}</span>}
                          </p>
                        ),
                      )}
                    </div>
                  )}
                  {e.status === "ok" && (
                    <p className="mt-6 flex flex-wrap items-center justify-between gap-2 font-sans text-sm">
                      <ReaderLink href={readHref(c, [vers[i]], here ? c.verse : undefined)} title={title} />
                      {next && (
                        <button type="button" onClick={() => go(i, next)} className="inline-flex min-h-11 items-center px-2 font-medium text-accent hover:underline">
                          Next chapter →
                        </button>
                      )}
                    </p>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

/** "Open in the reader": this site's reader, or the other site's in a new tab (a Library book beside a scripture: its
 *  text loads from there too, chapter-store.ts; /texts/* allows it, public/_headers). */
function ReaderLink({ href, title }: { href: string; title: string }) {
  const cls = "inline-flex min-h-11 items-center gap-1 rounded-full bg-accent-soft px-4 font-medium text-ink outline-none hover:text-accent focus-visible:ring-2 focus-visible:ring-accent";
  return href.indexOf("http") === 0 ? (
    <a href={href} target="_blank" rel="noopener" className={cls}>
      Open {title} in the reader <span aria-hidden>↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href} className={cls}>
      Open {title} in the reader
    </Link>
  );
}

function NavBtn({ label, to, onGo, icon }: { label: string; to?: BookRef; onGo: (to: BookRef) => void; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={!to}
      onClick={() => to && onGo(to)}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-accent outline-none hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-30"
    >
      {icon}
    </button>
  );
}
