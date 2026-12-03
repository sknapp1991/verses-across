"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { depthBadges, VOLUMES, volumeName, type ArticleSummary } from "@/lib/articles";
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

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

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
  const shown = useMemo(() => articles.filter((a) => {
    if (vol && a.volume !== vol) return false;
    if (trad && !a.traditions.includes(trad)) return false;
    if (series && a.series !== series) return false;
    if (deep && !a.depths.long) return false;
    if (!q.trim()) return true;
    const hay = norm([a.title, a.subtitle, a.summary, a.series ?? "", ...a.themes, ...a.traditions, volumeName(a.volume)].join(" "));
    return norm(q)
      .split(/\s+/)
      .every((w) => hay.includes(w));
  }), [articles, vol, trad, series, deep, q]);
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

      {articles.length > 0 && shown.length > 0 && library ? (
        // the whole page as a bookcase: a shelf per volume, the search above still narrowing it
        <Bookcase articles={shown} current="" wide volumeCounts={Object.fromEntries(VOLUMES.map((v) => [v.n, count(v.n)]))} />
      ) : articles.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-panel px-5 py-8 text-center">
          <p className="font-serif text-xl text-ink">The first articles are on their way.</p>
          <p className="mt-2 text-sm">Each will come in up to three depths: a short read, a medium one, and an extensive study.</p>
        </section>
      ) : shown.length === 0 ? (
        <p className="text-sm">No article matches. Try fewer words or another volume.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {shown.map((a) => (
            <li key={a.slug}>
              <Link href={`/articles/${a.slug}`} className="block h-full overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none">
                {/* the cover (article-cover.ts): a circle per tradition it compares, in the theme's own ground */}
                <span
                  aria-hidden
                  className="block h-16 border-b border-line sm:h-20 [&>svg]:block"
                  dangerouslySetInnerHTML={{ __html: coverSvg(a, { w: 480, h: 120, ground: "var(--raised)", ring: "var(--line)" }) }}
                />
                <div className="p-4">
                <p className="text-xs uppercase tracking-wide">
                  Volume {a.volume} · {volumeName(a.volume)}
                  {a.series && <span className="ml-2 rounded-full border border-line px-1.5 normal-case tracking-normal">{a.series}</span>}
                  {a.status !== "published" && <span className="ml-2 rounded bg-amber-500/20 px-1.5 text-ink">In review</span>}
                </p>
                <p className="mt-1 font-serif text-lg font-semibold text-ink">{a.title}</p>
                {/* the hook: the summary, two lines on screen (the whole text stays in the page for search engines) */}
                <p className="mt-1.5 line-clamp-2 text-sm">{a.summary}</p>
                <p className="mt-1.5 text-xs text-faint">{a.traditions.slice(0, 4).join(" · ")}{a.traditions.length > 4 ? ` · +${a.traditions.length - 4}` : ""}</p>
                {seriesBySlug.get(a.slug) && <p className="mt-2 text-xs">{seriesLine(seriesBySlug.get(a.slug)!)}</p>}
                <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  {isRead(read, a.slug) && (
                    <span className="rounded-full border border-accent/50 bg-accent-soft px-2 py-0.5 text-accent">
                      <span aria-hidden>✓ </span>Read
                    </span>
                  )}
                  {depthBadges(a).map((b) => (
                    <span key={b} className="rounded-full border border-line px-2 py-0.5">
                      {b}
                    </span>
                  ))}
                </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!library && (
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-ink">The ten volumes</h2>
        <ol className="grid gap-2 sm:grid-cols-2">
          {VOLUMES.map((v) => (
            <li key={v.n} className="rounded-xl border border-line px-4 py-3 text-sm">
              <button type="button" onClick={() => setVol(v.n)} disabled={!count(v.n)} className="w-full text-left disabled:cursor-default">
                <span className="font-medium text-ink">
                  {v.n}. {v.name}
                </span>
                <span className="block">{v.scope}</span>
                <span className="block text-xs">{count(v.n) ? `${count(v.n)} article${count(v.n) > 1 ? "s" : ""}` : "Coming"}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      )}
    </div>
  );
}
