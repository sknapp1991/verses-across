"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { VOLUMES, volumeName, type ArticleSummary } from "@/lib/articles";
import { depthLinks, filterArticles, setDepthIntent, showingLabel, toggleVolume, volumeStatus } from "@/lib/articles-browse";
import { setLibraryView, useLibraryView, useReadArticles } from "@/lib/article-study";
import { isRead, seriesLine, seriesProgress, type ReadMap, type SeriesProgress } from "@/lib/article-reading";
import { coverSvg } from "@/lib/article-cover";
import { Bookcase } from "./article-bookcase";

/** The Library view switch, top right of the Articles page (my brother's ticket e555be87). */
export function LibraryViewToggle() {
  const on = useLibraryView();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setLibraryView(!on)}
      title={on ? "Back to the list" : "See the articles as books on shelves"}
      className={`shrink-0 rounded-lg border px-3 py-2 text-sm font-medium transition ${on ? "border-accent bg-accent-soft text-accent" : "border-line bg-panel text-ink hover:border-faint"}`}
    >
      <span aria-hidden>📚 </span>Library view
    </button>
  );
}

/** A card's cover, drawn once per article (and its volume and traditions) for this page's life. */
const covers = new Map<string, string>();
export function cardCover(a: ArticleSummary) {
  const key = `${a.slug}|${a.volume}|${a.traditions.join(",")}`;
  let svg = covers.get(key);
  if (!svg) covers.set(key, (svg = coverSvg(a, { w: 560, h: 100, ground: "var(--raised)", ring: "var(--line)" })));
  return svg;
}

/** The articles landing page: search, filters (volume, tradition, series, has an Extensive depth) and the ten volumes. */
export function ArticlesBrowser({ articles: published, startHere = [] }: { articles: ArticleSummary[]; startHere?: { slug: string; note?: string }[] }) {
  const read = useReadArticles() as ReadMap;
  const seriesBySlug = useMemo(() => {
    const m = new Map<string, SeriesProgress>();
    for (const a of published) {
      const p = seriesProgress(a.slug, published, read);
      if (p) m.set(a.slug, p);
    }
    return m;
  }, [published, read]);
  // Articles in review are listed only on /articles?preview=1 (for checking before publication): their summaries are
  // fetched then, so they are not in the page every visitor gets.
  const [review, setReview] = useState<ArticleSummary[]>([]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("preview") !== "1") return;
    fetch("/articles/index.json")
      .then((r) => r.json() as Promise<ArticleSummary[]>)
      .then((all) => setReview(all.filter((a) => a.status === "review")))
      .catch(() => {});
  }, []);
  const articles = useMemo(() => [...review, ...published], [review, published]);
  const [q, setQ] = useState("");
  // "/articles?theme=duality" (a theme from an article's Study guide): start with that search
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("theme");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after hydration
    if (t) setQ(t);
  }, []);
  const [vol, setVol] = useState(0);
  const [trad, setTrad] = useState("");
  const [deep, setDeep] = useState(false);
  const [series, setSeries] = useState("");
  const traditions = useMemo(() => [...new Set(articles.flatMap((a) => a.traditions))].sort(), [articles]);
  // series (the Pop culture Bible deep dives, hub 70070689): the filter shows once any listed article is in one
  const allSeries = useMemo(() => [...new Set(articles.flatMap((a) => (a.series ? [a.series] : [])))].sort(), [articles]);
  const shown = useMemo(() => filterArticles(articles, { q, vol, trad, series, deep }), [articles, vol, trad, series, deep, q]);
  // a volume chosen from the ten at the bottom: bring the list (and its "Showing" line) into view, focus on that line
  const showingRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  // "Show all": back to every article, focus on the search (the bar that had focus is gone)
  const showAll = () => {
    setVol(0);
    searchRef.current?.focus();
  };
  const [jump, setJump] = useState(0);
  useEffect(() => {
    if (!jump) return;
    const el = showingRef.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [jump]);
  const pickVolume = (n: number) => {
    setVol((cur) => toggleVolume(cur, n));
    setJump((j) => j + 1);
  };
  const count = (n: number) => articles.filter((a) => a.volume === n).length;
  const library = useLibraryView();
  const field = "rounded-lg border border-line bg-panel px-3 py-2 text-sm text-ink";

  const filtered = !!(q.trim() || vol || trad || series || deep);
  const starters = startHere.flatMap((s) => {
    const a = published.find((x) => x.slug === s.slug);
    return a ? [{ a, note: s.note }] : [];
  });

  return (
    <div className="space-y-8">
      {/* "New here? Start with these" (docs/articles-review.md, 10): chosen by hand in src/lib/articles-start-here.ts */}
      {starters.length > 0 && !filtered && !library && (
        <section aria-labelledby="start-here" className="space-y-3">
          <h2 id="start-here" className="font-serif text-xl font-semibold text-ink">
            New here? Start with these
          </h2>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {starters.map(({ a, note }, i) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className="flex h-full min-h-11 gap-3 rounded-xl border border-line bg-panel p-3 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
                  <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-semibold text-accent">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-serif font-semibold leading-snug text-ink">{a.spine || a.title}</span>
                    <span className="mt-0.5 block text-xs">{note ?? a.subtitle}</span>
                    {seriesBySlug.get(a.slug) && <span className="mt-0.5 block text-xs text-faint">{seriesLine({ ...seriesBySlug.get(a.slug)!, read: 0 })}</span>}
                    {isRead(read, a.slug) && (
                      <span className="mt-1 block text-xs text-accent">
                        <span aria-hidden>✓ </span>Read
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {articles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={searchRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search articles (a theme, a word, a tradition)…"
            aria-label="Search articles"
            className={`${field} min-w-0 flex-1 basis-64`}
          />
          <select value={vol} onChange={(e) => setVol(Number(e.target.value))} aria-label="Volume" className={field}>
            <option value={0}>All volumes</option>
            {VOLUMES.map((v) => (
              <option key={v.n} value={v.n}>
                {v.n}. {v.name}
              </option>
            ))}
          </select>
          {traditions.length > 1 && (
            <select value={trad} onChange={(e) => setTrad(e.target.value)} aria-label="Tradition" className={field}>
              <option value="">All traditions</option>
              {traditions.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          )}
          {allSeries.length > 0 && (
            <select value={series} onChange={(e) => setSeries(e.target.value)} aria-label="Series" className={field}>
              <option value="">All series</option>
              {allSeries.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} /> Has an Extensive read
          </label>
        </div>
      )}

      {/* said to screen readers when the volume changes (always in the page, so the change is announced) */}
      <p role="status" className="sr-only">
        {vol > 0 ? `Showing ${showingLabel(vol)}: ${shown.length ? `${shown.length} article${shown.length === 1 ? "" : "s"}` : "no articles yet"}` : ""}
      </p>
      {/* the volume being shown (my brother, Dec 2: "I don't know I am in 1) Pillars"): named, with a way back to all */}
      {articles.length > 0 && vol > 0 && (
        <div
          ref={showingRef}
          tabIndex={-1}
          className="flex scroll-mt-24 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-accent/50 bg-accent-soft px-4 py-2 text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span>
            Showing: <span className="font-semibold">{showingLabel(vol)}</span>
            <span className="text-faint">
              {" "}
              · {volumeStatus({ n: vol, name: volumeName(vol) }, count(vol), vol).countLabel}
              {shown.length !== count(vol) ? ` (${shown.length} match the other filters)` : ""}
            </span>
          </span>
          <button type="button" onClick={showAll} className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1 font-medium hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
            <span aria-hidden>✕</span> Show all
          </button>
        </div>
      )}

      {articles.length > 0 && shown.length > 0 && library ? (
        // the whole page as a bookcase: a shelf per volume, the search above still narrowing it
        <Bookcase articles={shown} current="" wide volumeCounts={Object.fromEntries(VOLUMES.map((v) => [v.n, count(v.n)]))} />
      ) : articles.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
          <p className="font-serif text-xl text-ink">The first articles are on their way.</p>
          <p className="mt-2 text-sm">Each will come in up to three depths: a short read, a medium one, and an extensive study.</p>
        </section>
      ) : shown.length === 0 && vol > 0 && count(vol) === 0 ? (
        // a volume with nothing in it yet: say so, and what it will hold, never a blank space
        <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
          <p className="font-serif text-xl text-ink">No articles in {volumeName(vol)} yet.</p>
          <p className="mt-2 text-sm">Coming in this volume: {VOLUMES.find((v) => v.n === vol)?.scope.toLowerCase()}.</p>
          <button type="button" onClick={showAll} className="mt-4 min-h-11 rounded-lg border border-line bg-raised px-4 py-2 text-sm font-medium text-ink hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
            See all the articles
          </button>
        </section>
      ) : shown.length === 0 ? (
        <p className="text-sm">No article matches. Try fewer words or another volume.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {shown.map((a) => (
            // one card, two kinds of link: the title covers the whole card (its ::after), the depth links sit above it
            <li key={a.slug} className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-ink/40 has-[a:focus-visible]:border-accent motion-reduce:transition-none">
              {/* the cover (article-cover.ts): the volume's motif in the colours of the traditions it compares */}
              <span
                aria-hidden
                className="block aspect-[28/5] border-b border-line [&>svg]:block"
                dangerouslySetInnerHTML={{ __html: cardCover(a) }}
              />
              <div className="flex flex-1 flex-col p-4">
                <p className="text-xs uppercase tracking-wide">
                  Volume {a.volume} · {volumeName(a.volume)}
                  {a.series && <span className="ml-2 rounded-full border border-line px-1.5 normal-case tracking-normal">{a.series}</span>}
                  {a.status !== "published" && <span className="ml-2 rounded bg-amber-500/20 px-1.5 text-ink">In review</span>}
                </p>
                <p className="mt-1 font-serif text-lg font-semibold text-ink">
                  <Link href={`/articles/${a.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
                    {a.title}
                  </Link>
                </p>
                {/* the hook: the summary, two lines on screen (the whole text stays in the page for search engines) */}
                <p className="mt-1.5 line-clamp-2 text-sm">{a.summary}</p>
                <p className="mt-1.5 text-xs text-faint">{a.traditions.slice(0, 4).join(" · ")}{a.traditions.length > 4 ? ` · +${a.traditions.length - 4}` : ""}</p>
                {seriesBySlug.get(a.slug) && <p className="mt-2 text-xs">{seriesLine(seriesBySlug.get(a.slug)!)}</p>}
                <p className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-xs">
                  {isRead(read, a.slug) && (
                    <span className="rounded-full border border-accent/50 bg-accent-soft px-2 py-0.5 text-accent">
                      <span aria-hidden>✓ </span>Read
                    </span>
                  )}
                  {/* each depth opens the article at that depth (?depth=; the page's canonical stays the bare article) */}
                  {/* one depth only: the card itself opens it, so the chip is plain text */}
                  {depthLinks(a).length === 1 && (
                    <span className="rounded-full border border-line px-2.5 py-0.5">{depthLinks(a)[0].label}</span>
                  )}
                  {depthLinks(a).length > 1 && depthLinks(a).map((d) => (
                    <Link
                      key={d.depth}
                      href={d.href}
                      onClick={() => setDepthIntent(a.slug, d.depth)}
                      aria-label={`Read ${a.title}: ${d.label}`}
                      className="relative z-10 inline-flex min-h-10 items-center rounded-full border border-line bg-panel px-3 py-0.5 transition hover:border-accent hover:bg-accent-soft hover:text-accent focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                    >
                      {d.label}
                    </Link>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!library && (
      <section className="space-y-3" aria-labelledby="the-volumes">
        <h2 id="the-volumes" className="font-serif text-xl font-semibold text-ink">The ten volumes</h2>
        <p className="text-sm">Choose a volume to see its articles; choose it again (or Show all) to see every one.</p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {VOLUMES.map((v) => {
            const st = volumeStatus(v, count(v.n), vol);
            return (
              <li key={v.n}>
                <button
                  type="button"
                  onClick={() => pickVolume(v.n)}
                  aria-pressed={st.selected}
                  title={st.hint}
                  className={`group flex h-full min-h-11 w-full flex-col rounded-xl border px-4 py-3 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none ${
                    st.selected
                      ? "border-accent bg-accent-soft"
                      : st.empty
                        ? "border-dashed border-line hover:border-faint hover:bg-panel"
                        : "border-line hover:-translate-y-px hover:border-accent hover:bg-panel hover:shadow-sm motion-reduce:hover:translate-y-0"
                  }`}
                >
                  <span className="flex w-full items-start gap-2">
                    <span className={`font-medium ${st.empty ? "text-ink/70" : "text-ink"}`}>
                      {v.n}. {v.name}
                    </span>
                    {st.selected && (
                      <span className="ml-auto shrink-0 rounded-full border border-accent px-2 py-0.5 text-xs font-medium text-accent">
                        <span aria-hidden>✓ </span>Showing
                      </span>
                    )}
                  </span>
                  <span className="block">{v.scope}</span>
                  <span className="mt-0.5 flex w-full flex-wrap items-center justify-between gap-x-2 text-xs">
                    <span className={st.empty ? "italic text-faint" : ""}>{st.countLabel}</span>
                    {/* the hover/focus label: what a click will do (on touch the count and the Showing badge carry it) */}
                    <span aria-hidden className={`text-accent transition-opacity motion-reduce:transition-none ${st.selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
                      {st.selected ? "✕ Show all" : st.empty ? "See what's coming →" : `Show ${st.countLabel} →`}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      )}
    </div>
  );
}
