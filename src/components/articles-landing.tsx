"use client";
/**
 * The Articles landing page (hub 3f0f602e, my brother: "good with all"; public since "lets make both landings new and
 * published for both"), rendered on the server with the published articles (src/app/articles/page.tsx), so every
 * title and link is in the HTML; this device's reading (rings, Read ticks, badges, Continue) fills in after hydration
 * (useSyncExternalStore's server snapshot, or effects). The
 * whole width on a desktop, the ten volumes in a left rail (each with how many of its articles you've read), a
 * "Continue" strip, cards that lift on hover with a "What's inside" line, a ring on articles you've started and a
 * "New" tag for the last 14 days, and the badges button in the top bar. Under 1024px the rail becomes a sideways
 * row of chips; phones keep one column. The filters and their rules are the current page's (articles-browse.ts).
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DEPTH_LABEL, VOLUMES, volumeName, type ArticleSummary } from "@/lib/articles";
import { coverSvg } from "@/lib/article-cover";
import { depthHref, depthLinks, filterArticles, setDepthIntent, showingLabel, toggleVolume } from "@/lib/articles-browse";
import { setLibraryView, suggestArticles, useLibraryView, useReadArticles, useSavedRefs } from "@/lib/article-study";
import { isRead, seriesLine, seriesProgress, type ReadMap, type SeriesProgress } from "@/lib/article-reading";
import { isNew, useArticleSpots, useDayNumber } from "@/lib/landing-data";
import { crossLinksOn, LAB_CROSS } from "@/lib/cross-links";
import { SITE_SIDE } from "@/lib/site";
import { ArticlesIndexBar } from "./article-top-bar";
import { PageChrome } from "./page-chrome";
import { Bookcase } from "./article-bookcase";
import { BadgesButton } from "./landing-badges";
import { BookLightArt } from "./landing-hero-art";
import { AccentEdge, CrossLink, LIVE_CARD, NewTag, ProgressRing, RAIL_ITEM, railItemState, WhatsInside } from "./landing-bits";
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

/** A card's cover (article-cover.ts: the volume's motif in the colours of its traditions), drawn once per article. */
const covers = new Map<string, string>();
function cardCover(a: ArticleSummary) {
  const key = `${a.slug}|${a.volume}|${a.traditions.join(",")}`;
  let svg = covers.get(key);
  if (!svg) covers.set(key, (svg = coverSvg(a, { w: 560, h: 100, ground: "var(--raised)", ring: "var(--line)" })));
  return svg;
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
  const traditions = useMemo(() => [...new Set(articles.flatMap((a) => a.traditions))].sort(), [articles]);
  const allSeries = useMemo(() => [...new Set(articles.flatMap((a) => (a.series ? [a.series] : [])))].sort(), [articles]);
  const shown = useMemo(() => filterArticles(articles, { q, vol, trad, series, deep }), [articles, vol, trad, series, deep, q]);
  const filtered = !!(q.trim() || vol || trad || series || deep);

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

  // Continue: the article you were last part-way through; and today's suggestion (unread, like what you read)
  const last = spots.last ? published.find((a) => a.slug === spots.last!.slug) : undefined;
  const suggestion = suggestArticles(published, read, saved, 2).filter((a) => a.slug !== last?.slug)[0];
  const starters = startHere.flatMap((s) => {
    const a = published.find((x) => x.slug === s.slug);
    return a ? [{ a, note: s.note }] : [];
  });

  const field = "min-h-11 rounded-lg border border-line bg-panel px-3 py-2 text-sm text-ink";
  const pick = (n: number) => setVol((cur) => toggleVolume(cur, n));

  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <ArticlesIndexBar extra={<BadgesButton articles={published} first="articles" />} />
      <PageChrome fallback="/read" />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 pt-6 leading-relaxed md:px-8">
        <header className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <BookLightArt className="h-20 w-40 shrink-0 text-faint sm:h-24 sm:w-48" />
          <div className="min-w-0 flex-1 basis-80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-serif text-3xl font-semibold text-ink">Articles</h1>
              <LibraryViewToggle />
            </div>
            <p className="max-w-3xl">
              Articles on the world&rsquo;s scriptures, symbols and ideas: what the traditions say, where they meet and where they
              differ. Each comes in up to three depths: a short read, a medium one and an extensive study.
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

        {/* Continue: where you left off, and one suggestion for today */}
        {(last || suggestion) && !filtered && (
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
                  <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{readCount ? "Suggested for you today" : "Newest"}</span>
                  <span className="block truncate font-serif text-lg font-semibold text-ink">{suggestion.title}</span>
                  <span className="block truncate text-xs">
                    Volume {suggestion.volume} · {volumeName(suggestion.volume)}
                  </span>
                </span>
              </Link>
            )}
          </section>
        )}

        <div className="mt-8 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[17rem_minmax(0,1fr)]">
          {/* the ten volumes: a left rail on a desktop, a row of chips below 1024px */}
          <nav aria-label="Volumes" className="lg:sticky lg:top-[calc(var(--bar-h,3.3125rem)+1rem)] lg:max-h-[calc(var(--app-h,100dvh)-var(--bar-h,3.3125rem)-2rem)] lg:self-start lg:overflow-y-auto">
            <p className="mb-2 hidden text-xs font-semibold uppercase tracking-wide text-faint lg:block">The ten volumes</p>
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
              <li className="shrink-0 lg:shrink">
                <button type="button" aria-pressed={vol === 0} onClick={() => setVol(0)} className={`${RAIL_ITEM} ${railItemState(vol === 0)}`}>
                  <span className="font-medium">All articles</span>
                  <span className="ml-auto pl-2 text-xs text-faint tabular-nums">{articles.length}</span>
                </button>
              </li>
              {VOLUMES.map((v) => {
                const c = perVol.get(v.n) ?? { all: 0, read: 0 };
                const on = vol === v.n;
                return (
                  <li key={v.n} className="shrink-0 lg:shrink">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => pick(v.n)}
                      title={`${v.name}: ${v.scope}`}
                      aria-label={`Volume ${v.n}, ${v.name}: ${c.all ? `${c.all} article${c.all === 1 ? "" : "s"}, ${c.read} read` : "coming soon"}`}
                      className={`${RAIL_ITEM} ${railItemState(on)} ${c.all ? "" : "opacity-70"}`}
                    >
                      <span aria-hidden className="text-xs text-faint tabular-nums">
                        {v.n}
                      </span>
                      <span className="min-w-0 whitespace-nowrap lg:flex-1 lg:whitespace-normal lg:leading-snug">
                        <span className="block">{v.name}</span>
                        {c.all > 0 && (
                          <span aria-hidden className="mt-1 hidden h-1 overflow-hidden rounded-full bg-line lg:block">
                            <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((c.read / c.all) * 100)}%` }} />
                          </span>
                        )}
                      </span>
                      <span aria-hidden className="ml-auto pl-1 text-xs text-faint tabular-nums">
                        {c.all ? `${c.read}/${c.all}` : "soon"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-4 min-w-0 space-y-6 lg:mt-0">
            {/* first visit: the hand-picked starting points */}
            {starters.length > 0 && readCount === 0 && !filtered && !library && (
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

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search articles (a theme, a word, a tradition)…"
                aria-label="Search articles"
                className={`${field} min-w-0 flex-1 basis-64`}
              />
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
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} /> Has an Extensive read
              </label>
            </div>

            <p role="status" className="sr-only">
              {vol > 0 ? `Showing ${showingLabel(vol)}: ${shown.length ? `${shown.length} article${shown.length === 1 ? "" : "s"}` : "no articles yet"}` : ""}
            </p>
            {vol > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-accent bg-accent-soft px-4 py-2 text-sm text-ink">
                <span>
                  Showing: <span className="font-semibold">{showingLabel(vol)}</span>
                  <span className="text-faint"> · {VOLUMES.find((v) => v.n === vol)?.scope}</span>
                </span>
                <button type="button" onClick={() => setVol(0)} className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-lg border border-line bg-panel px-3 font-medium outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent">
                  <span aria-hidden>✕</span> Show all
                </button>
              </div>
            )}

            {shown.length > 0 && library ? (
              <Bookcase articles={shown} current="" wide volumeCounts={Object.fromEntries(VOLUMES.map((v) => [v.n, perVol.get(v.n)?.all ?? 0]))} />
            ) : articles.length === 0 ? (
              <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
                <p className="font-serif text-xl text-ink">The first articles are on their way.</p>
                <p className="mt-2 text-sm">Each will come in up to three depths: a short read, a medium one, and an extensive study.</p>
              </section>
            ) : shown.length === 0 && vol > 0 && !(perVol.get(vol)?.all ?? 0) ? (
              <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
                <p className="font-serif text-xl text-ink">No articles in {volumeName(vol)} yet.</p>
                <p className="mt-2 text-sm">Coming in this volume: {VOLUMES.find((v) => v.n === vol)?.scope.toLowerCase()}.</p>
              </section>
            ) : shown.length === 0 ? (
              <p className="text-sm">No article matches. Try fewer words or another volume.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((a) => (
                  <ArticleCard key={a.slug} a={a} read={isRead(read, a.slug)} started={spots.bySlug[a.slug]} fresh={isNew(a.date, day)} series={seriesBySlug.get(a.slug)} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-09" -> "Dec 9, 2026" (by hand, so server and every time zone agree: hub f61090bf) */
function publishedOn(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return `${MONTHS[m - 1]} ${day}, ${y}`;
}

function ArticleCard({ a, read, started, fresh, series }: { a: ArticleSummary; read: boolean; started?: number; fresh: boolean; series?: SeriesProgress }) {
  const depths = depthLinks(a);
  return (
    <li className={`${LIVE_CARD} flex flex-col`}>
      <AccentEdge />
      <span className="relative block">
        <span aria-hidden className="block aspect-[28/5] border-b border-line [&>svg]:block" dangerouslySetInnerHTML={{ __html: cardCover(a) }} />
        {!read && started !== undefined && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2">
            <ProgressRing frac={started} label={a.title} />
          </span>
        )}
      </span>
      <div className="flex flex-1 flex-col p-4">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs uppercase tracking-wide">
          <span>
            Volume {a.volume} · {volumeName(a.volume)}
          </span>
          {a.status === "published" && a.date && (
            <time dateTime={a.date} className="normal-case tracking-normal">
              <span aria-hidden>· </span>
              {publishedOn(a.date)}
            </time>
          )}
          {fresh && <NewTag />}
          {a.series && <span className="rounded-full border border-line px-1.5 normal-case tracking-normal">{a.series}</span>}
          {a.status !== "published" && <span className="rounded bg-amber-500/20 px-1.5 text-ink">In review</span>}
        </p>
        <p className="mt-1 font-serif text-lg font-semibold leading-snug text-ink">
          <Link href={`/articles/${a.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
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
        <p className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-xs">
          {read && (
            <span className="rounded-full border border-accent bg-accent-soft px-2 py-0.5 text-accent">
              <span aria-hidden>✓ </span>Read
            </span>
          )}
          {depths.length === 1 && <span className="rounded-full border border-line px-2.5 py-0.5">{depths[0].label}</span>}
          {depths.length > 1 &&
            depths.map((d) => (
              <Link
                key={d.depth}
                href={d.href}
                onClick={() => setDepthIntent(a.slug, d.depth)}
                aria-label={`Read ${a.title}: ${d.label}`}
                className="relative z-10 inline-flex min-h-11 items-center rounded-full border border-line bg-panel px-3 py-0.5 outline-none transition hover:border-accent hover:bg-accent-soft hover:text-accent focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
              >
                {d.label}
              </Link>
            ))}
        </p>
      </div>
    </li>
  );
}
