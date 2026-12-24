"use client";
/**
 * The Articles landing page (hub 3f0f602e, my brother: "good with all"; public since "lets make both landings new and
 * published for both"), rendered on the server with the published articles (src/app/articles/page.tsx), so every
 * title and link is in the HTML; this device's reading (rings, Read ticks, badges, Continue) fills in after hydration
 * (useSyncExternalStore's server snapshot, or effects).
 *
 * Articles v3 (hub b7f7ef6bd6e44c97, my brother: "let's try all to see how it feels"): the newest published article on
 * top as a big feature; every card shows one of its own paintings (ArticleSummary.cover; the drawn pattern when it has
 * none); newest first by default, or grouped by volume or tradition; volumes by name, explained once in "What are the
 * volumes?"; the filters folded into one calm Browse row; and the newest-first grid laid out as the ox ploughs (row 1
 * left to right, row 2 right to left, …) with a painted vine winding from card to card, newest to oldest (PlowGrid).
 * Phones keep one column, the vine down its side. The filters and their rules are articles-browse.ts's.
 *
 * Refresh (hub e81cf735, my brother): a header that says what is here now; the 20 doorways as a slim strip, so the
 * newest article shows in the first screen; the vine reaching into the page's edges, with a knot where it meets each
 * card; the vine kept when sorted by volume or tradition, each group a band in its own colour; the depth links compact
 * enough for one line; and a search that only changes the list under it (nothing above the search box comes or goes,
 * so it never jumps). Its own styles: "Articles landing refresh" in globals.css (al-*).
 */
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { COVER_H, COVER_W, DEPTH_LABEL, VOLUMES, volumeName, type ArticleSummary } from "@/lib/articles";
import { coverSvg } from "@/lib/article-cover";
import {
  articlesSummary,
  depthHref,
  depthLinks,
  filterArticles,
  groupArticles,
  isFiltered,
  listedArticles,
  newestPublished,
  plowCell,
  setDepthIntent,
  SORTS,
  toggleVolume,
  type ArticleSort,
} from "@/lib/articles-browse";
import { leafPath, veinPath, vineColumns, vinePath, type Vine } from "@/lib/plow-vine";
import { setLibraryView, suggestArticles, useLibraryView, useReadArticles, useSavedRefs } from "@/lib/article-study";
import { isRead, seriesLine, seriesProgress, type ReadMap, type SeriesProgress } from "@/lib/article-reading";
import { isNew, useArticleSpots, useDayNumber } from "@/lib/landing-data";
import { crossLinksOn, LAB_CROSS } from "@/lib/cross-links";
import { SITE_SIDE } from "@/lib/site";
import { ArticlesIndexBar } from "./article-top-bar";
import { PageChrome } from "./page-chrome";
import { Bookcase } from "./article-bookcase";
import { BadgesButton } from "./landing-badges";
import { TraditionDoorwayStrip } from "./tradition-doorways";
import { doorwayForQuery, isTraditionDoorway, START_HERE_PATH, START_HERE_TITLE } from "@/lib/tradition-doorways";
import { BookLightArt } from "./landing-hero-art";
import { AccentEdge, CrossLink, LIVE_CARD, NewTag, ProgressRing, WhatsInside } from "./landing-bits";
import { RefText } from "./ref-link";

type Start = { slug: string; note?: string };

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

/** The drawn cover (article-cover.ts: the volume's motif in its traditions' colours), for an article with no painting. */
const covers = new Map<string, string>();
function cardCover(a: ArticleSummary) {
  const key = `${a.slug}|${a.volume}|${a.traditions.join(",")}`;
  let svg = covers.get(key);
  if (!svg) covers.set(key, (svg = coverSvg(a, { w: 560, h: 315, ground: "var(--raised)", ring: "var(--line)" })));
  return svg;
}

/**
 * An article's cover, filling its (positioned, fixed-ratio) box: its own painting, cropped to fit, or the drawn
 * pattern. `alt`: describe the painting (the feature); a card's is decorative (its title says it).
 */
function Cover({ a, eager = false, alt = false }: { a: ArticleSummary; eager?: boolean; alt?: boolean }) {
  if (!a.cover) return <span aria-hidden className="absolute inset-0 [&>svg]:block" dangerouslySetInnerHTML={{ __html: cardCover(a) }} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
    <img
      src={a.cover.src}
      alt={alt ? a.cover.alt : ""}
      width={COVER_W}
      height={COVER_H}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : undefined}
      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
    />
  );
}

export function ArticlesLanding({ articles: published, startHere = [] }: { articles: ArticleSummary[]; startHere?: Start[] }) {
  const read = useReadArticles() as ReadMap;
  const saved = useSavedRefs();
  const spots = useArticleSpots();
  const day = useDayNumber();
  const library = useLibraryView();

  // Articles in review are listed only on /articles?preview=1 (for checking before publication): their summaries are
  // fetched then, so they are not in the page every visitor gets.
  const [review, setReview] = useState<ArticleSummary[]>([]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("preview") !== "1") return;
    let live = true;
    fetch("/articles/index.json")
      .then((r) => r.json() as Promise<ArticleSummary[]>)
      .then((all) => live && setReview(all.filter((a) => a.status === "review")))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const articles = useMemo(() => [...review, ...published], [review, published]);
  // a series (the Pop culture Bible deep dives, hub 70070689): "Part 2 of 5 in … · 1 read" on its cards
  const seriesBySlug = useMemo(() => {
    const m = new Map<string, SeriesProgress>();
    for (const a of published) {
      const p = seriesProgress(a.slug, published, read);
      if (p) m.set(a.slug, p);
    }
    return m;
  }, [published, read]);

  const [q, setQ] = useState("");
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("theme");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after hydration
    if (t) setQ(t);
  }, []);
  const [vol, setVol] = useState(0);
  const [trad, setTrad] = useState("");
  const [deep, setDeep] = useState(false);
  const [series, setSeries] = useState("");
  const [sort, setSort] = useState<ArticleSort>("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const traditions = useMemo(() => [...new Set(articles.flatMap((a) => a.traditions))].sort(), [articles]);
  const allSeries = useMemo(() => [...new Set(articles.flatMap((a) => (a.series ? [a.series] : [])))].sort(), [articles]);
  const shown = useMemo(() => filterArticles(articles, { q, vol, trad, series, deep }), [articles, vol, trad, series, deep, q]);
  const filtered = isFiltered({ q, vol, trad, series, deep });
  const activeFilters = [vol, trad, series, deep].filter(Boolean).length;

  const perVol = useMemo(() => {
    const m = new Map<number, { all: number; read: number }>();
    for (const a of articles) {
      const v = m.get(a.volume) ?? { all: 0, read: 0 };
      v.all++;
      if (isRead(read, a.slug)) v.read++;
      m.set(a.volume, v);
    }
    return m;
  }, [articles, read]);
  const readCount = published.filter((a) => isRead(read, a.slug)).length;

  // the big feature on top: the newest published article (not in Library view). It stays while searching or
  // filtering (hub e81cf735: nothing above the search box comes or goes); newest first and unfiltered, it isn't repeated
  // as the grid's first card, but a search or filter lists it like any other match.
  const feature = !library ? newestPublished(published.filter((a) => !isTraditionDoorway(a.slug))) : undefined;
  // the tradition doorways are in their own strip above, so not listed again unless searched or filtered (they stay in the RSS feed)
  const listed = useMemo(() => listedArticles(shown, { q, vol, trad, series, deep }), [shown, q, vol, trad, series, deep]);
  const groups = useMemo(
    () => groupArticles(sort === "newest" && feature && !filtered ? listed.filter((a) => a.slug !== feature.slug) : listed, sort, VOLUMES),
    [listed, sort, feature, filtered],
  );
  // what is here now, from the published list (articles-browse.ts articlesSummary; the meta description uses it too)
  const now = useMemo(() => articlesSummary(published), [published]);
  const doorways = now.doorways;
  const seriesNames = [...now.series]
    .sort((x, y) => Number(x.films) - Number(y.films))
    .map((x) => (x.films ? `${x.label} deep dives into films` : x.label));

  // Continue: the article you were last part-way through; and today's suggestion (unread, like what you read)
  const last = spots.last ? published.find((a) => a.slug === spots.last!.slug) : undefined;
  const suggestion = suggestArticles(published, read, saved, 2).filter((a) => a.slug !== last?.slug && a.slug !== feature?.slug)[0];
  const starters = startHere.flatMap((s) => {
    const a = published.find((x) => x.slug === s.slug);
    return a ? [{ a, note: s.note }] : [];
  });

  const field = "min-h-11 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink";
  const pick = (n: number) => setVol((cur) => toggleVolume(cur, n));
  const clearFilters = () => {
    setVol(0);
    setTrad("");
    setSeries("");
    setDeep(false);
  };
  const card = (a: ArticleSummary, place?: { style: CSSProperties; className: string }) => (
    <ArticleCard
      key={a.slug}
      a={a}
      read={isRead(read, a.slug)}
      started={spots.bySlug[a.slug]}
      fresh={isNew(a.date, day)}
      series={seriesBySlug.get(a.slug)}
      place={place}
    />
  );

  return (
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted">
      <ArticlesIndexBar extra={<BadgesButton articles={published} first="articles" />} />
      <PageChrome fallback="/read" />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 pt-6 leading-relaxed md:px-8">
        <header className="al-head flex flex-wrap items-center gap-x-8 gap-y-3">
          <BookLightArt className="al-head-art h-20 w-40 shrink-0 sm:h-24 sm:w-48" />
          <div className="min-w-0 flex-1 basis-80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-serif text-3xl font-semibold text-ink">Articles</h1>
              <LibraryViewToggle />
            </div>
            {/* what is here now (hub e81cf735): the doorways, the themes across the volumes, the series */}
            <p className="max-w-3xl">
              {doorways > 0 ? `Start with a doorway into any of ${doorways} traditions, or follow ` : "Follow "}a theme
              {now.themes.length > 0 && ` such as ${now.themes.join(" or ")}`} from one tradition to the next.{" "}
              {seriesNames.length > 0 && `There ${seriesNames.length > 1 ? "are series" : "is a series"} too: ${seriesNames.join(", and ")}. `}
              {now.count} articles so far, each in up to three depths: short, medium and extensive.
            </p>
            {/* the Study lab, next door (hub 21f5c6fa; Verses Across only) */}
            {crossLinksOn(SITE_SIDE) && <CrossLink href={LAB_CROSS.href} name={LAB_CROSS.name} line={LAB_CROSS.line} />}
            {readCount > 0 && (
              <p className="text-sm text-faint">
                You&rsquo;ve read {readCount} of {published.length}.
              </p>
            )}
          </div>
        </header>

        {/* the 20 tradition doorways, set apart from the volumes (my brother, hub 70070689); a slim strip that stays put
            whatever the search or the filters (hub e81cf735) */}
        {doorways > 0 && (
          <section aria-labelledby="traditions" className="al-start mt-5">
            <div className="al-start-head">
              <h2 id="traditions" className="min-w-0 font-serif text-lg font-semibold leading-snug text-ink md:text-xl">
                {START_HERE_TITLE}
              </h2>
              <Link href={START_HERE_PATH} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent-text hover:underline">
                About each one →
              </Link>
            </div>
            <TraditionDoorwayStrip articles={published} read={(slug) => isRead(read, slug)} />
          </section>
        )}

        {feature && (
          <Feature a={feature} read={isRead(read, feature.slug)} started={spots.bySlug[feature.slug]} fresh={isNew(feature.date, day)} />
        )}

        {/* Continue: where you left off, and one suggestion for today */}
        {(last || suggestion) && (
          <section aria-label="Continue" className="mt-6 grid gap-3 md:grid-cols-2">
            {last && spots.last && (
              <Link
                href={depthHref(last.slug, spots.last.depth)}
                onClick={() => setDepthIntent(last.slug, spots.last!.depth)}
                className={`${LIVE_CARD} flex items-center gap-4 p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent`}
              >
                <AccentEdge />
                <ProgressRing frac={spots.last.frac} size={44} label={last.title} />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-accent">Continue reading</span>
                  <span className="block truncate font-serif text-lg font-semibold text-ink">{last.title}</span>
                  <span className="block text-xs">
                    {DEPTH_LABEL[spots.last.depth] ?? ""} · {Math.round(spots.last.frac * 100)}% through
                  </span>
                </span>
              </Link>
            )}
            {suggestion && (
              <Link href={`/articles/${suggestion.slug}`} className={`${LIVE_CARD} flex items-center gap-4 p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent`}>
                <AccentEdge />
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xl">
                  ✦
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{readCount ? "Suggested for you today" : "Also new"}</span>
                  <span className="block truncate font-serif text-lg font-semibold text-ink">{suggestion.title}</span>
                  <span className="block truncate text-xs">{volumeName(suggestion.volume)}</span>
                </span>
              </Link>
            )}
          </section>
        )}

        <div className="mt-8 min-w-0 space-y-6">
          {/* first visit: the hand-picked starting points */}
          {starters.length > 0 && readCount === 0 && !library && (
            <section aria-labelledby="start-here" className="space-y-3">
              <h2 id="start-here" className="font-serif text-xl font-semibold text-ink">
                New here? Start with these
              </h2>
              <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {starters.map(({ a, note }, i) => (
                  <li key={a.slug}>
                    <Link href={`/articles/${a.slug}`} className={`${LIVE_CARD} flex h-full gap-3 p-3 outline-none focus-visible:ring-2 focus-visible:ring-accent`}>
                      <AccentEdge />
                      <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-semibold text-accent">
                        {i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-serif font-semibold leading-snug text-ink">{a.spine || a.title}</span>
                        <span className="mt-0.5 block text-xs">{note ?? a.subtitle}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Browse: one calm row (search, order, and the other filters folded away) */}
          <section aria-labelledby="browse" className="rounded-2xl border border-line bg-panel p-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="browse" className="px-1 font-serif text-lg font-semibold text-ink">
                Browse
              </h2>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  // Escape clears the search in every browser (as Chrome's own clearing does), focus staying here
                  if (e.key === "Escape" && q) {
                    e.preventDefault();
                    setQ("");
                  }
                }}
                placeholder="Search articles (a theme, a word, a tradition)…"
                aria-label="Search articles"
                className={`${field} min-w-0 flex-1 basis-56`}
              />
              {/* (Library view shelves the books by volume itself: no order to choose) */}
              <label className={`items-center gap-2 text-sm ${library ? "hidden" : "flex"}`}>
                <span className="sr-only sm:not-sr-only">Order</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as ArticleSort)} aria-label="Order" className={field}>
                  {SORTS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-expanded={filtersOpen}
                aria-controls={filtersId}
                onClick={() => setFiltersOpen(!filtersOpen)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${activeFilters ? "border-accent bg-accent-soft text-ink" : "border-line bg-paper text-ink hover:border-accent"}`}
              >
                Filters
                {activeFilters > 0 && (
                  <span className="rounded-full bg-accent px-1.5 text-xs text-accent-ink tabular-nums">
                    {activeFilters}
                    <span className="sr-only"> on</span>
                  </span>
                )}
                <span aria-hidden className={`inline-block transition-transform motion-reduce:transition-none ${filtersOpen ? "rotate-180" : ""}`}>
                  ▾
                </span>
              </button>
            </div>
            <div id={filtersId} hidden={!filtersOpen} className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <select value={vol} onChange={(e) => setVol(Number(e.target.value))} aria-label="Volume" className={field}>
                <option value={0}>All volumes</option>
                {VOLUMES.map((v) => {
                  const c = perVol.get(v.n)?.all ?? 0;
                  return (
                    <option key={v.n} value={v.n}>
                      {v.name} ({c || "soon"})
                    </option>
                  );
                })}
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
              <label className="flex min-h-11 items-center gap-2 px-1 text-sm">
                <input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} /> Has an Extensive read
              </label>
              {activeFilters > 0 && (
                <button type="button" onClick={clearFilters} className="ml-auto inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                  Clear filters
                </button>
              )}
            </div>
            <VolumesGuide vol={vol} perVol={perVol} onPick={pick} />
          </section>

          <p role="status" className="sr-only">
            {vol > 0 ? `Showing ${volumeName(vol)}: ${listed.length ? `${listed.length} article${listed.length === 1 ? "" : "s"}` : "no articles yet"}` : ""}
          </p>
          {vol > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-accent bg-accent-soft px-4 py-2 text-sm text-ink">
              <span>
                Showing: <span className="font-semibold">{volumeName(vol)}</span>
                <span className="text-faint"> · {VOLUMES.find((v) => v.n === vol)?.scope}</span>
              </span>
              <button type="button" onClick={() => setVol(0)} className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-lg border border-line bg-panel px-3 font-medium outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent">
                <span aria-hidden>✕</span> Show all
              </button>
            </div>
          )}

          {/* the list under the search box: at least a screen tall, so a short list of matches can't pull the page (and
              the search box) up under the reader (hub e81cf735) */}
          <div className="min-h-screen">
          {listed.length > 0 && library ? (
            <Bookcase articles={listed} current="" wide volumeCounts={Object.fromEntries(VOLUMES.map((v) => [v.n, perVol.get(v.n)?.all ?? 0]))} />
          ) : articles.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
              <p className="font-serif text-xl text-ink">The first articles are on their way.</p>
              <p className="mt-2 text-sm">Each will come in up to three depths: a short read, a medium one, and an extensive study.</p>
            </section>
          ) : listed.length === 0 && vol > 0 && !(perVol.get(vol)?.all ?? 0) ? (
            <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
              <p className="font-serif text-xl text-ink">No articles in {volumeName(vol)} yet.</p>
              <p className="mt-2 text-sm">Coming in this volume: {VOLUMES.find((v) => v.n === vol)?.scope.toLowerCase()}.</p>
            </section>
          ) : listed.length === 0 ? (
            <p className="text-sm">No article matches. Try fewer words or another volume.</p>
          ) : sort === "newest" ? (
            groups.length > 0 && <PlowGrid items={groups[0].items} card={card} label={feature ? "More articles, newest first" : "Articles, newest first"} />
          ) : (
            // by volume or tradition (hub e81cf735): each group a band in its own colour, with its own vine
            <div className="space-y-8">
              {groups.map((g, gi) => {
                const v = sort === "volume" ? Number(g.key) : 0;
                return (
                  <section
                    key={g.key}
                    aria-labelledby={groupId(g.key)}
                    data-trad={sort === "tradition" ? doorwayForQuery(g.key)?.id : undefined}
                    className={`al-group al-hue-${v || (gi % 10) + 1}`}
                  >
                    <div className="al-group-head">
                      <span aria-hidden className="al-group-swatch" />
                      <h3 id={groupId(g.key)} className="font-serif text-xl font-semibold leading-snug text-ink md:text-2xl">
                        {g.label}
                      </h3>
                      {g.note && <span className="text-sm text-faint">{g.note}</span>}
                      <span className="al-group-count">
                        {g.items.length} article{g.items.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <PlowGrid items={g.items} card={card} label={`${g.label}, newest first`} inBand />
                  </section>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>
    </main>
  );
}

/** A group heading's id: "Greek religion" -> "group-greek-religion". */
const groupId = (key: string) => `group-${key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "other"}`;

/** "What are the volumes?": the ten volumes explained once, each with its count; choosing one shows it. */
function VolumesGuide({ vol, perVol, onPick }: { vol: number; perVol: Map<number, { all: number; read: number }>; onPick: (n: number) => void }) {
  return (
    <details className="group mt-2 px-1 text-sm">
      {/* (inline-flex hides the built-in marker, so it has its own: ▾, turned when open) */}
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium text-accent-text [&::-webkit-details-marker]:hidden">
        What are the volumes?
        <span aria-hidden className="inline-block transition-transform group-open:rotate-180 motion-reduce:transition-none">
          ▾
        </span>
      </summary>
      <p className="mb-3 max-w-3xl">
        Every article sits in one of ten volumes, the library&rsquo;s shelves: each gathers one kind of subject across the traditions. The
        numbers are only their place on the shelf, not a ranking. Choose one to see its articles.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {VOLUMES.map((v) => {
          const c = perVol.get(v.n) ?? { all: 0, read: 0 };
          const on = vol === v.n;
          return (
            <li key={v.n}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(v.n)}
                className={`flex h-full min-h-11 w-full flex-col items-start rounded-xl border px-3 py-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${on ? "border-accent bg-accent-soft" : "border-line bg-paper hover:border-accent"} ${c.all ? "" : "opacity-75"}`}
              >
                <span className="flex w-full items-baseline gap-2">
                  <span className="font-semibold text-ink">{v.name}</span>
                  <span className="ml-auto shrink-0 text-xs text-faint tabular-nums">{c.all ? `${c.read}/${c.all} read` : "coming soon"}</span>
                </span>
                <span className="text-xs">{v.scope}</span>
                {c.all > 0 && (
                  <span aria-hidden className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((c.read / c.all) * 100)}%` }} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-09" -> "Dec 9, 2026" (by hand, so server and every time zone agree: hub f61090bf) */
function publishedOn(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return `${MONTHS[m - 1]} ${day}, ${y}`;
}

/** The feature's one line: the subtitle (a series article's is its film credits, so its summary instead). */
const oneLine = (a: ArticleSummary) => (a.series || !a.subtitle ? a.summary : a.subtitle);

/** The newest published article, big, on top: its painting, title, one line and the day it went out. */
function Feature({ a, read, started, fresh }: { a: ArticleSummary; read: boolean; started?: number; fresh: boolean }) {
  return (
    <section aria-labelledby="newest-article" className={`${LIVE_CARD} mt-6 grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]`}>
      <AccentEdge />
      <div className="relative aspect-[16/9] overflow-hidden bg-raised md:aspect-auto md:min-h-[20rem]">
        <Cover a={a} eager alt />
        {!read && started !== undefined && (
          <span className="absolute right-3 top-3">
            <ProgressRing frac={started} size={44} label={a.title} />
          </span>
        )}
      </div>
      <div className="flex flex-col justify-center gap-2 p-5 md:p-8">
        <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent-text">
          Newest article
          {fresh && <NewTag />}
        </p>
        <h2 id="newest-article" className="font-serif text-2xl font-semibold leading-tight text-ink md:text-3xl">
          <Link href={`/articles/${a.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
            {a.title}
          </Link>
        </h2>
        <p className="line-clamp-3 md:text-lg">{oneLine(a)}</p>
        <p aria-hidden className="al-feature-go text-sm font-semibold text-accent-text">
          Read it <span className="al-arrow">→</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-faint">
          <time dateTime={a.date}>{publishedOn(a.date)}</time>
          <span aria-hidden>·</span>
          <span>{volumeName(a.volume)}</span>
          {read && (
            <span className="rounded-full border border-accent bg-accent-soft px-2 py-0.5 text-xs text-accent">
              <span aria-hidden>✓ </span>Read
            </span>
          )}
        </p>
      </div>
    </section>
  );
}

/**
 * The newest-first grid laid out as the ox ploughs (my brother's idea): 1, 2 or 3 columns (sm 640px, lg 1024px; the
 * same breakpoints as articles-browse.ts PLOW_COLUMNS), every other row running right to left. Each card's place for
 * 2 and 3 columns is in CSS variables (so the server's HTML is already laid out, nothing moves after hydration), and
 * the HTML keeps newest-first order for screen readers and the keyboard. The vine (plow-vine.ts) is drawn once the
 * cards are measured, behind them, and grows in when the grid comes into view (not with reduced motion).
 * Hub e81cf735: its turns reach into the page's edges (the margin `m`, from the grid's own padding), and a knot is
 * drawn over each card's edge where the vine goes in or out; the knots of the card under the pointer or keyboard light up.
 */
function PlowGrid({
  items,
  card,
  label,
  inBand = false,
}: {
  items: ArticleSummary[];
  card: (a: ArticleSummary, place: { style: CSSProperties; className: string }) => ReactNode;
  label: string;
  /** in a group's band (sorted by volume or tradition): the vine turns inside the band, not out into the page */
  inBand?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [vine, setVine] = useState<Vine | null>(null);
  const [grow, setGrow] = useState<"wait" | "go" | "done">("wait");
  const [hot, setHot] = useState(-1);
  const key = items.map((a) => a.slug).join("|");
  /** The card (its place in the list) an event happened in, or -1. */
  const cardAt = (t: EventTarget | null) => {
    const ul = list.current;
    const li = t instanceof Element ? t.closest("li") : null;
    return ul && li && li.parentElement === ul ? Array.prototype.indexOf.call(ul.children, li) : -1;
  };

  // measure the cards (again whenever the grid changes size: a breakpoint, a card opening "What's inside", fonts)
  useEffect(() => {
    const ul = list.current;
    const box = wrap.current;
    if (!ul || !box) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const base = box.getBoundingClientRect();
        const boxes = Array.from(ul.children).map((li) => {
          const r = li.getBoundingClientRect();
          const c = li.querySelector("[data-cover]")?.getBoundingClientRect();
          return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height, ay: c ? c.top - r.top + c.height / 2 : r.height * 0.3 };
        });
        // the margin it turns in: the grid's own side padding and more, into the page's edge (one column: its side)
        // (in a band: only as far as the grid's own padding, so it stays inside the band; plow-vine turns at 0.85 m)
        const minX = Math.min(...boxes.map((b) => b.x));
        const m = vineColumns(boxes) > 1 ? Math.min(76, inBand ? (minX - 8) / 0.85 : minX + 24) : 28;
        const v = vinePath(boxes, m);
        setVine((prev) => (prev && v && prev.d === v.d && prev.leaves.length === v.leaves.length ? prev : v));
      });
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(ul);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [key, inBand]);

  // grow in once, when it comes into view; at once with reduced motion or without the APIs (Safari 15.6 has them)
  useEffect(() => {
    if (!vine || grow !== "wait") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof IntersectionObserver === "undefined" || !svg.current || typeof svg.current.animate !== "function") {
      setGrow("done");
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          setGrow("go");
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, [vine, grow]);
  useEffect(() => {
    const el = svg.current;
    if (grow !== "go" || !el) return;
    const D = Math.min(4200, 1400 + items.length * 260);
    const all = wrap.current ?? el;
    const stems = Array.from(el.querySelectorAll<SVGPathElement>("[data-stem]"));
    const anims: Animation[] = [];
    for (const p of stems) {
      const len = Math.ceil(p.getTotalLength());
      p.style.strokeDasharray = `${len} ${len}`;
      anims.push(p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: D, easing: "ease-in-out", fill: "backwards" }));
    }
    all.querySelectorAll<SVGGElement>("[data-at]").forEach((g) => {
      const at = Number(g.dataset.at) || 0;
      anims.push(g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: at * D * 0.95, easing: "ease-out", fill: "backwards" }));
    });
    const t = window.setTimeout(() => setGrow("done"), D + 600);
    return () => {
      window.clearTimeout(t);
      for (const a of anims) a.cancel();
      for (const p of stems) p.style.strokeDasharray = "";
    };
    // (the vine redrawn mid-growth, after a resize: start again with the new length)
  }, [grow, items.length, vine]);

  return (
    <div ref={wrap} className="relative">
      {vine && (
        <svg
          ref={svg}
          aria-hidden
          focusable="false"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          style={grow === "wait" ? { visibility: "hidden" } : undefined}
        >
          <g style={{ fill: "none", stroke: "var(--vine)", strokeLinecap: "round", strokeLinejoin: "round" }}>
            {/* a soft wide stroke under a firm one, and a thin light one along it: a brush's body and edge */}
            <path data-stem d={vine.d + vine.curl} style={{ strokeWidth: 15, strokeOpacity: 0.2 }} />
            <path data-stem d={vine.d + vine.curl} style={{ strokeWidth: 5, strokeOpacity: 1 }} />
            <path data-stem d={vine.d} style={{ stroke: "var(--vine-leaf)", strokeWidth: 1.4, strokeOpacity: 0.8 }} />
          </g>
          {vine.leaves.map((l, i) => (
            <g key={i} data-at={l.at} transform={`translate(${l.x} ${l.y}) rotate(${l.a})`}>
              <path d={leafPath(l.s)} style={{ fill: "var(--vine-leaf)", fillOpacity: 1, stroke: "var(--vine)", strokeWidth: 1.2 }} />
              <path d={veinPath(l.s)} style={{ fill: "none", stroke: "var(--vine)", strokeWidth: 0.7, strokeOpacity: 0.75 }} />
            </g>
          ))}
          {/* the end: a small flower in the accent, past the oldest card */}
          <g data-at={1} transform={`translate(${vine.bud.x} ${vine.bud.y})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={Math.round(Math.cos((a * Math.PI) / 180) * 34) / 10} cy={Math.round(Math.sin((a * Math.PI) / 180) * 34) / 10} r={2.8} style={{ fill: "var(--accent)", fillOpacity: 0.85 }} />
            ))}
            <circle r={1.8} style={{ fill: "var(--accent-soft)" }} />
          </g>
        </svg>
      )}
      <ul
        ref={list}
        aria-label={label}
        onPointerOver={(e) => setHot(cardAt(e.target))}
        onPointerLeave={() => setHot(-1)}
        onFocus={(e) => setHot(cardAt(e.target))}
        onBlur={() => setHot(-1)}
        className="relative grid gap-x-8 gap-y-10 pl-5 sm:grid-cols-2 sm:gap-x-10 sm:px-10 lg:grid-cols-3 lg:px-12"
      >
        {items.map((a, i) => {
          const two = plowCell(i, 2);
          const three = plowCell(i, 3);
          return card(a, {
            style: { "--r2": two.row, "--c2": two.col, "--r3": three.row, "--c3": three.col } as CSSProperties,
            className:
              "sm:[grid-row-start:var(--r2)] sm:[grid-column-start:var(--c2)] lg:[grid-row-start:var(--r3)] lg:[grid-column-start:var(--c3)]",
          });
        })}
      </ul>
      {/* the knots, over the cards' edges: each card threaded on the vine */}
      {vine && vine.knots.length > 0 && (
        <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible" style={grow === "wait" ? { visibility: "hidden" } : undefined}>
          {vine.knots.map((k, i) => (
            <g key={i} data-at={k.at} transform={`translate(${k.x} ${k.y})`}>
              <circle className="al-knot" data-hot={k.i === hot ? "" : undefined} r={5} />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

function ArticleCard({
  a,
  read,
  started,
  fresh,
  series,
  place,
}: {
  a: ArticleSummary;
  read: boolean;
  started?: number;
  fresh: boolean;
  series?: SeriesProgress;
  place?: { style: CSSProperties; className: string };
}) {
  const depths = depthLinks(a);
  return (
    <li className={`${LIVE_CARD} flex flex-col ${place?.className ?? ""}`} style={place?.style}>
      <AccentEdge />
      <span data-cover className="relative block aspect-[16/9] overflow-hidden border-b border-line bg-raised">
        <Cover a={a} />
        {!read && started !== undefined && (
          <span className="absolute right-2 top-2">
            <ProgressRing frac={started} label={a.title} />
          </span>
        )}
      </span>
      <div className="flex flex-1 flex-col p-4">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span aria-hidden className={`al-vdot al-hue-${a.volume}`} />
          <span className="font-medium text-faint">{volumeName(a.volume)}</span>
          {a.status === "published" && a.date && (
            <time dateTime={a.date}>
              <span aria-hidden>· </span>
              {publishedOn(a.date)}
            </time>
          )}
          {fresh && <NewTag />}
          {a.series && <span className="rounded-full border border-line px-1.5">{a.series}</span>}
          {a.status !== "published" && <span className="rounded bg-amber-500/20 px-1.5 text-ink">In review</span>}
          {/* (Read sits up here, so the depth links below keep to one line: hub e81cf735) */}
          {read && (
            <span className="rounded-full border border-accent bg-accent-soft px-2 py-px text-accent">
              <span aria-hidden>✓ </span>Read
            </span>
          )}
        </p>
        <p className="mt-1 font-serif text-lg font-semibold leading-snug text-ink">
          <Link href={`/articles/${a.slug}`} className="al-title outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
            {a.title}
          </Link>
        </p>
        <p className="mt-1.5 line-clamp-2 text-sm">{a.summary}</p>
        {series && <p className="mt-1.5 text-xs">{seriesLine(series)}</p>}
        <WhatsInside>
          <p><RefText text={a.summary} /></p>
          {a.themes.length > 0 && (
            <p>
              <span className="font-semibold text-ink">Themes: </span>
              {a.themes.join(", ")}
            </p>
          )}
          <p>
            <span className="font-semibold text-ink">Traditions: </span>
            {a.traditions.join(", ")}
          </p>
          {depths.length > 0 && (
            <p>
              <span className="font-semibold text-ink">Depths: </span>
              {depths.map((d) => d.label).join(" · ")}
            </p>
          )}
        </WhatsInside>
        {/* the depths, compact so the three fit one line (hub e81cf735); they wrap only on a narrow card */}
        <p className="al-depths mt-auto pt-2 text-xs">
          {depths.length === 1 && (
            <span className="al-depth al-depth-one">
              {DEPTH_LABEL[depths[0].depth]} <span className="al-depth-min">{a.depths[depths[0].depth]!.minutes} min</span>
            </span>
          )}
          {depths.length > 1 &&
            depths.map((d) => (
              <Link
                key={d.depth}
                href={d.href}
                onClick={() => setDepthIntent(a.slug, d.depth)}
                aria-label={`Read ${a.title}: ${d.label}`}
                className="al-depth relative z-10 outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {DEPTH_LABEL[d.depth]} <span className="al-depth-min">{a.depths[d.depth]!.minutes} min</span>
              </Link>
            ))}
        </p>
      </div>
    </li>
  );
}
