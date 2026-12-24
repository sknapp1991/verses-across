"use client";
/**
 * /themes on the Study lab v3 layout (my brother, hub d8512f88: "Lets also update themes via a refresh"; on the lab as a
 * whole: "very blocky", "boxy, clunky", "a lot of scrolling", "more artistic/flowy", "better use of desktop screen
 * space"; docs/study-lab-design-v3.md 5.7).
 *
 *   ThemesIndex   the page: Themes' own top bar, a hero with a painting, "Start here" (Forgiveness, browse by group, the
 *                 themes of a chapter), the browser, and the chapter finder
 *   ThemesBrowser the browser: a rail of groups and the group's themes as a flowing word cloud (size = how many
 *                 traditions; hover or focus shows the description and "17 traditions · 81 passages"), or, with
 *                 "Cloud | List", ItemBrowser's list (descriptions, search, pages). A phone opens on the list, a computer on
 *                 the cloud: the server HTML holds both and CSS shows the right one. ?g= and ?view= keep its place.
 *   ChapterFinder "John 15" -> the themes its verses are in (from /themes/refs.json, loaded when asked; Verses Across)
 *   ThemesList    the plain list as it was before v3: the reader's Guided reading "Themes" tab (guided-reading.tsx)
 *                 embeds it in a narrow panel, so it keeps its old look and never touches the reader's address
 *
 * Every theme's link is in the server HTML (the cloud's "All" view), so search engines and a first paint have the
 * whole list. One site's themes only (Verses Across: the scriptures'; Library Across: the books').
 * Safari 15.6: no :has, no Array.at, no color-mix.
 */
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { ALL, readListParams, writeListParams } from "@/lib/lab-list";
import { readHref, DEFAULT_VERSIONS } from "@/lib/catalog";
import { sideOfWork, useSide, type Side } from "@/lib/side";
import { chapterThemes } from "@/lib/theme-titles";
import { loadThemeRefsStrict, type ThemeSummary } from "@/lib/themes";
import { THEMES_PAINTING, cloudSizes, findChapter, groupSlug, groupTone, readThemesView, themeCounts, themeGroups, writeThemesView, type ThemesView } from "@/lib/themes-browse";
import { ItemBrowser } from "./lab/item-browser";
import { FlowSection, ToolShell, type StartStep } from "./lab/tool-shell";
import { ThemesTopBar } from "./themes-top-bar";
import { RAIL_ITEM, railItemState } from "./landing-bits";
import { GroupMark } from "./theme-marks";


const smooth = (): ScrollBehavior => (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const a = "underline underline-offset-2 hover:text-ink";
const isLibrary = (themes: readonly ThemeSummary[]) => themes.length > 0 && themes.every((t) => t.side === "library");

/** The whole /themes page. */
export function ThemesIndex({ themes }: { themes: ThemeSummary[] }) {
  const lib = isLibrary(themes);
  const groups = themeGroups(themes);
  const first = themes.filter((t) => t.id === "forgiveness")[0] ?? themes[0];
  const steps: StartStep[] = [
    ...(first ? [{ label: first.name, hint: lib ? `One theme, ${first.books} books side by side` : `One theme, ${first.traditions} traditions side by side`, href: `/themes/${first.id}` }] : []),
    { label: "Browse by group", hint: `${groups.length} groups, as a word cloud or a list`, href: "#browse" },
    // (the chapter finder is Verses Across's: on Library Across a chapter of a book has its themes at its end)
    ...(lib
      ? []
      : [
          {
      label: "Themes in a chapter",
      hint: "Type a chapter, see the themes its verses are in",
      onClick: () => {
        const sec = document.getElementById("in-a-chapter");
        if (sec) sec.scrollIntoView({ block: "start", behavior: smooth() });
        window.setTimeout(() => document.getElementById("th-find-input")?.focus({ preventScroll: true }), 0);
      },
          },
        ]),
  ];
  return (
    <ToolShell
      bar={<ThemesTopBar index />}
      kicker="Themes"
      title={lib ? "One theme, across the books" : "One theme, across traditions"}
      lede={
        lib
          ? `Coming of age, revenge, voyages at sea: ${themes.length} themes, each with the books that carry it most.`
          : `Forgiveness, the flood, exile, mercy: ${themes.length} themes, each with the passages from every tradition side by side.`
      }
      // (Library Across: no painting; this one has a lampstand among its symbols)
      painting={lib ? undefined : THEMES_PAINTING}
      about={
        <div className="max-w-xl space-y-2 text-sm">
          <p>
            {lib
              ? "Themes of stories, poems and plays: the books that carry each one most, with a passage from each, and where the scriptures echo it."
              : "One theme, every tradition: the passages that speak most closely to it in each scripture, side by side, and the Library's books that echo it."}
          </p>
          <p>
            The passages are found by comparing meaning (the same method as the cross references), not chosen by hand, so
            some will fit better than others. Each theme&rsquo;s one-line description was written with AI. Study guides,
            quizzes and lesson plans built on these are{" "}
            <Link href="/coming-soon" className={a}>
              coming
            </Link>
            .{lib ? "" : " The painting was made with AI."}
          </p>
        </div>
      }
      steps={steps}
    >
      {/* (relative: the screen-reader-only words below, position: absolute, stay inside the page's scrolling <main>.
          Without it they hang off the bottom of the window, the document itself can scroll, and "Themes in a chapter"
          scrolled it, shifting the whole page up under the top bar: my brother's "glitch in site layout/clipping") */}
      <div className="relative space-y-14">
      <FlowSection
        id="browse"
        kicker="Browse"
        title="Every theme, by group"
        lede={<p className="text-sm text-faint">Bigger words reach more {lib ? "books" : "traditions"}. Descriptions written with AI; passages found by meaning, not chosen by hand.</p>}
      >
        <ThemesBrowser themes={themes} />
      </FlowSection>
      {!lib && (
      <FlowSection
        id="in-a-chapter"
        kicker="From your reading"
        title="Themes in a chapter"
        lede={<p>Type a chapter and see which themes its verses are among the strongest passages for.</p>}
      >
        <ChapterFinder themes={themes} />
      </FlowSection>
      )}
      </div>
    </ToolShell>
  );
}

/** The cloud's five sizes (phones a step smaller, so the cloud wraps compactly). */
const SIZE = ["text-sm md:text-base", "text-base md:text-lg", "text-lg md:text-xl", "text-xl md:text-2xl", "text-2xl md:text-3xl font-semibold"];

/** Before the page is live: ?view= in the address, put on the wrapper before the first paint (globals.css .th-pre-*). */
const VIEW_SCRIPT = `(function(){var v=new URLSearchParams(location.search).get("view");if(v==="list"||v==="cloud")document.currentScript.parentElement.setAttribute("data-view",v)})()`;

/** The browser: groups in a rail, the themes as a word cloud or a list (phones: the list, which has the descriptions). */
export function ThemesBrowser({ themes }: { themes: ThemeSummary[] }) {
  const lib = isLibrary(themes);
  const groups = useMemo(() => themeGroups(themes), [themes]);
  // each group's colour (data-thg; round 3, my brother: "some color, flair, maybe tiny graphics")
  const tones = useMemo(() => {
    const m: Record<string, string> = {};
    groups.forEach((g, i) => (m[g.id] = groupTone(g.label, i)));
    return m;
  }, [groups]);
  const sizes = useMemo(() => cloudSizes(themes), [themes]);
  const [group, setGroup] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  // what the address or the toggle asked for (null: by the screen's width)
  const [choice, setChoice] = useState<ThemesView | null>(null);
  const [ready, setReady] = useState(false);
  // only what the reader changes is written to the address (a phone's list default isn't)
  const [touched, setTouched] = useState(false);
  // a phone's width, measured once in the browser (null: not yet, as on the server)
  const [narrow, setNarrow] = useState<boolean | null>(null);
  // the list takes its group and page when it mounts: mounted again if the address names others
  const [seed, setSeed] = useState(0);
  // the view shown; null until the browser says: both are in the page, and CSS shows the list on a phone, else the cloud
  const view: ThemesView | null = choice ?? (narrow === null ? null : narrow ? "list" : "cloud");
  const [spot, setSpot] = useState<string>("");
  const top = useRef<HTMLDivElement>(null);
  const status = useId();

  // the address, read once in the browser (the page is built ahead of time): ?g=, ?p= and ?view=
  useEffect(() => {
    const q = readListParams(window.location.search, groups.map((g) => g.id));
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser, after hydration */
    setGroup(q.group);
    setPage(q.page);
    if (q.group !== ALL || q.page > 1) setSeed(1);
    // a phone opens on the list (the cloud's descriptions show on hover, which a phone hasn't); ?view= wins
    // (the same line Tailwind's md: draws)
    setNarrow(!window.matchMedia("(min-width: 768px)").matches);
    setChoice(readThemesView(window.location.search));
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // (once: later changes are the page's own)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // ... and kept in step (no new history entries; debounced: Safari throws after 100 replaceState calls in 30 seconds)
  useEffect(() => {
    if (!ready || !touched) return;
    const t = setTimeout(() => {
      const next = window.location.pathname + writeThemesView(writeListParams(window.location.search, group, view === "list" ? page : 1), view ?? "cloud", narrow === true) + window.location.hash;
      if (next === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // too many in a row: the address catches up on the next change
      }
    }, 400);
    return () => clearTimeout(t);
  }, [ready, touched, group, page, view, narrow]);

  const choose = (g: string) => {
    setTouched(true);
    setGroup(g);
    setPage(1);
    setSpot("");
    const el = top.current;
    if (el) {
      el.scrollIntoView({ block: "nearest", behavior: smooth() });
      el.focus({ preventScroll: true });
    }
  };
  const counts = useMemo(() => {
    const c: Record<string, number> = { [ALL]: themes.length };
    for (const t of themes) c[groupSlug(t.group)] = (c[groupSlug(t.group)] ?? 0) + 1;
    return c;
  }, [themes]);
  const inView = group === ALL ? themes : themes.filter((t) => groupSlug(t.group) === group);
  // the spotlight: the theme pointed at or focused, else Forgiveness (Start here's first step), else the group's biggest
  const biggest = inView.slice().sort((x, y) => (sizes.get(y.id) ?? 0) - (sizes.get(x.id) ?? 0) || y.passages - x.passages)[0];
  const lit = inView.filter((t) => t.id === spot)[0] ?? inView.filter((t) => t.id === "forgiveness")[0] ?? biggest;
  const groupLabel = groups.filter((g) => g.id === group)[0]?.label;

  const word = (t: ThemeSummary) => (
    <li key={t.id} className="inline">
      <Link
        href={`/themes/${t.id}`}
        onMouseEnter={() => setSpot(t.id)}
        onFocus={() => setSpot(t.id)}
        data-lit={lit && lit.id === t.id ? "" : undefined}
        className={`th-word inline-flex min-h-11 items-center rounded-lg px-1.5 font-serif leading-tight outline-none focus-visible:ring-2 focus-visible:ring-accent ${SIZE[sizes.get(t.id) ?? 2]} ${(sizes.get(t.id) ?? 2) < 2 ? "text-muted" : "text-ink"}`}
      >
        {t.name}
      </Link>
    </li>
  );

  const toggle = (
    <div role="group" aria-label="Show the themes as" className="inline-flex rounded-full border border-line p-0.5 text-sm">
      {(["cloud", "list"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === null ? undefined : view === v}
          onClick={() => {
            setTouched(true);
            setChoice(v);
          }}
          className={`min-h-11 min-w-16 rounded-full px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${view === null ? `th-pre-${v}-btn text-muted` : view === v ? "bg-accent-soft font-semibold text-ink" : "text-muted hover:text-ink"}`}
        >
          {v === "cloud" ? "Cloud" : "List"}
        </button>
      ))}
    </div>
  );

  return (
    <div data-view={choice ?? undefined} className="th-browser" suppressHydrationWarning>
      <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} />
      {/* (the old "/themes#scriptures" and "/themes#library" still land here) */}
      <span id={lib ? "library" : "scriptures"} aria-hidden className="block scroll-mt-24" />
      <div className="mb-4 flex justify-end">{toggle}</div>
      {view !== "cloud" && (
        <div className={view === null ? "th-list th-pre-list" : "th-list"}>
        <ItemBrowser
          key={seed}
          items={themes}
          groups={groups}
          groupOf={(t) => groupSlug(t.group)}
          text={(t) => `${t.name} ${t.text} ${t.group}`}
          keyOf={(t) => t.id}
          noun="themes"
          initial={{ group, page, query: "" }}
          preview={narrow === true ? 2 : 3}
          onChange={(s) => {
            setTouched(true);
            setGroup(s.group);
            setPage(s.page);
          }}
          searchLabel="Search the themes"
          searchPlaceholder="Search themes (mercy, flood, exile…)"
          grid="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3"
          groupMark={(id) => (id === ALL ? null : <GroupMark id={id} className="th-mark" />)}
          groupAttrs={(id): Record<string, string> => (tones[id] ? { "data-thg": tones[id] } : {})}
          render={(t) => (
            <Link href={`/themes/${t.id}`} data-thg={tones[groupSlug(t.group)]} className="th-row group outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <span className="flex items-baseline justify-between gap-2 font-serif text-lg font-semibold leading-snug text-ink">
                {t.name}
                <span aria-hidden className="th-row-go font-sans text-sm">→</span>
              </span>
              <span className="mt-0.5 block text-sm">{t.text}</span>
              <span className="mt-1 block text-xs text-faint">{themeCounts(t)}</span>
            </Link>
          )}
        />
        </div>
      )}
      {view !== "list" && (
        <div className={view === null ? "th-pre-cloud" : undefined}>
        <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
          <nav aria-label="Groups of themes" className="th-rail -mx-4 mb-4 px-4 lg:mx-0 lg:mb-0 lg:px-0">
            <ul className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:flex-col lg:gap-0.5 lg:overflow-visible">
              {[{ id: ALL, label: "All" }, ...groups].map((g) => (
                <li key={g.id} className="shrink-0 lg:shrink" data-thg={tones[g.id]}>
                  <button type="button" aria-pressed={g.id === group} onClick={() => choose(g.id)} className={`${RAIL_ITEM} ${railItemState(g.id === group)}`}>
                    {g.id !== ALL && <GroupMark id={g.id} className="th-mark" />}
                    <span className="min-w-0 flex-1 truncate">{g.label}</span>
                    <span className="text-xs tabular-nums text-faint">{counts[g.id] ?? 0}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div ref={top} tabIndex={-1} aria-labelledby={`${status}-h`} className="min-w-0 scroll-mt-24 outline-none md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0">
              <h3 id={`${status}-h`} className="sr-only">
                {group === ALL ? `All ${themes.length} themes` : `${groupLabel}: ${inView.length} themes`}
              </h3>
              {group === ALL ? (
                <div className="space-y-5">
                  {groups.map((g) => (
                    <section key={g.id} data-thg={tones[g.id]} className="th-group" aria-labelledby={`${status}-${g.id}`}>
                      <h4 id={`${status}-${g.id}`} className="th-group-head">
                        <span className="th-group-icon">
                          <GroupMark id={g.id} />
                        </span>
                        <span className="th-group-label">{g.label}</span>
                        <span aria-hidden className="th-group-rule" />
                        <span className="th-group-count">{counts[g.id] ?? 0}<span className="sr-only"> themes</span></span>
                      </h4>
                      <ul className="-mx-1.5 mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0">{themes.filter((t) => t.group === g.label).map(word)}</ul>
                    </section>
                  ))}
                </div>
              ) : (
                <div data-thg={tones[group]} className="th-group">
                  <p className="th-group-head">
                    <span className="th-group-icon">
                      <GroupMark id={group} />
                    </span>
                    <span className="th-group-label">{groupLabel}</span>
                    <span aria-hidden className="th-group-rule" />
                    <span className="th-group-count">{inView.length}<span className="sr-only"> themes</span></span>
                  </p>
                  <ul className="-mx-1.5 mt-3 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 py-4 md:py-8">{inView.map(word)}</ul>
                </div>
              )}
            </div>
            {/* the spotlight: what hover or focus points at (a computer); a phone's tap opens the theme itself */}
            {lit && (
              <div className="hidden md:block">
                <div id="th-spotlight" data-thg={tones[groupSlug(lit.group)]} className="sticky top-20 rounded-3xl bg-panel p-5">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-faint">
                    <GroupMark id={groupSlug(lit.group)} size={16} className="th-mark" />
                    {lit.group}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-semibold leading-tight text-ink">{lit.name}</p>
                  <p className="mt-2 text-sm leading-relaxed">{lit.text}</p>
                  <p className="mt-2 text-xs tabular-nums text-faint">{themeCounts(lit)}</p>
                  <Link href={`/themes/${lit.id}`} tabIndex={-1} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline">
                    Open {lit.name} <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}

/** "John 15" -> the themes its verses are in (the same list the reader shows at the chapter's end). */
export function ChapterFinder({ themes }: { themes: ThemeSummary[] }) {
  const lib = isLibrary(themes);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<
    | { state: "loading" }
    | { state: "bad"; q: string }
    | { state: "past"; book: string; chapter: number; chapters: number }
    | { state: "error" }
    | { state: "done"; label: string; href: string; list: ThemeSummary[] }
    | null
  >(null);
  const out = useRef<HTMLDivElement>(null);
  // the latest ask only: an older load that lands late changes nothing
  const ask = useRef(0);
  const focusOut = () => window.setTimeout(() => out.current?.focus(), 0);
  const run = (text: string) => {
    const n = ++ask.current;
    // "John 15", "Psalm 23", "Quran 2", "MN 10"…; this site's works only (Verses Across: the scriptures)
    const hit = findChapter(text);
    const work = hit?.item.work;
    if (!hit || !work || sideOfWork(work) !== (lib ? "library" : "scriptures")) {
      setRes({ state: "bad", q: text });
      focusOut();
      return;
    }
    // (no such chapter: say so, and no Read link)
    if (!hit.exists) {
      setRes({ state: "past", book: hit.item.name, chapter: hit.chapter, chapters: hit.item.chapters ?? 0 });
      focusOut();
      return;
    }
    const book = hit.item.id;
    const label = `${hit.item.name} ${hit.chapter}`;
    const href = readHref({ work, book, chapter: hit.chapter }, DEFAULT_VERSIONS[work] ?? []);
    setRes({ state: "loading" });
    // (a load that hangs fails after 30 s and is forgotten, so asking again fetches again: src/lib/themes.ts)
    loadThemeRefsStrict()
      .then((refs) => {
        if (ask.current !== n) return;
        const ids = chapterThemes(refs, `${work}/${book}/${hit.chapter}`, new Set(themes.map((t) => t.id)), themes.map((t) => t.id)).map((x) => x.id);
        const list = ids.map((id) => themes.filter((t) => t.id === id)[0]).filter((t): t is ThemeSummary => !!t);
        setRes({ state: "done", label, href, list });
        focusOut();
      })
      .catch(() => {
        if (ask.current !== n) return;
        setRes({ state: "error" });
        focusOut();
      });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) run(q.trim());
  };
  const examples = lib ? [] : ["John 15", "Psalm 23", "Genesis 1", "Luke 15"];
  return (
    <div className="max-w-3xl">
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2" role="search" aria-label="Themes in a chapter">
        <label htmlFor="th-find-input" className="sr-only">
          A chapter, like John 15
        </label>
        <input
          id="th-find-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={lib ? "A book and chapter" : "A chapter, like John 15"}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 basis-56 rounded-full border border-line bg-panel px-4 text-ink outline-none placeholder:text-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button type="submit" className="min-h-11 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
          Show its themes
        </button>
      </form>
      {examples.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-faint">
          Try:
          {examples.map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => {
                setQ(x);
                run(x);
              }}
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
            >
              {x}
            </button>
          ))}
        </p>
      )}
      <div ref={out} tabIndex={-1} aria-live="polite" className="mt-3 outline-none focus-visible:ring-2 focus-visible:ring-accent">
        {res?.state === "loading" && <p className="text-sm text-faint">Looking…</p>}
        {res?.state === "error" && <p className="text-sm text-red-700 dark:text-red-400">The themes couldn&rsquo;t be loaded in time. Check your connection and try again.</p>}
        {res?.state === "bad" && (
          <p className="text-sm">
            &ldquo;{res.q}&rdquo; isn&rsquo;t a chapter we can find. Type a book and a chapter number, like John 15 or Psalm 23.
          </p>
        )}
        {res?.state === "past" && (
          <p className="text-sm">
            There&rsquo;s no chapter {res.chapter} in {res.book}: it has {res.chapters} {res.chapters === 1 ? "chapter" : "chapters"}.
          </p>
        )}
        {res?.state === "done" && (
          <div>
            <p className="text-sm">
              {res.list.length ? (
                <>
                  <span className="font-semibold text-ink">{res.label}</span> is in {res.list.length} {res.list.length === 1 ? "theme" : "themes"}:
                </>
              ) : (
                <>
                  None of <span className="font-semibold text-ink">{res.label}</span>&rsquo;s verses is among a theme&rsquo;s strongest passages yet.
                </>
              )}{" "}
              <Link href={res.href} className="font-medium text-accent hover:underline">
                Read {res.label} →
              </Link>
            </p>
            {res.list.length > 0 && (
              <ul className="-mx-1.5 mt-1 flex flex-wrap items-baseline gap-x-3">
                {res.list.map((t) => (
                  <li key={t.id}>
                    <Link href={`/themes/${t.id}`} title={t.text} className="inline-flex min-h-11 items-center rounded-lg px-1.5 font-serif text-lg text-ink outline-none hover:text-accent hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ThemesList({ themes }: { themes: ThemeSummary[] }) {
  const pageSide = useSide();
  const [picked, setPicked] = useState<Side | null>(null);
  // "/themes#library" (the way back from a Library theme) opens that list
  useEffect(() => {
    const h = location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address after hydration
    if (h === "library" || h === "scriptures") setPicked(h);
  }, []);
  // One site's themes only (Verses Across: the scriptures'; Library Across: the books'): no switch then.
  const sides = [...new Set(themes.map((t) => t.side ?? "scriptures"))] as Side[];
  const side = sides.length === 1 ? sides[0] : (picked ?? pageSide);
  const list = themes.filter((t) => t.side === side);
  const groups = [...new Set(list.map((t) => t.group))];
  return (
    <div className="space-y-8">
      {sides.length > 1 && (
      <div role="radiogroup" aria-label="Themes from" className="flex max-w-sm rounded-xl border border-line bg-raised p-1 text-sm">
        {(["scriptures", "library"] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={side === s}
            onClick={() => {
              setPicked(s);
              history.replaceState(null, "", `#${s}`);
            }}
            className={`min-h-10 flex-1 rounded-lg px-3 ${side === s ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:text-ink"}`}
          >
            {s === "scriptures" ? "Scriptures" : "Library"} <span className="text-xs font-normal text-faint">{themes.filter((t) => t.side === s).length}</span>
          </button>
        ))}
      </div>
      )}
      <p className="text-sm">
        {side === "scriptures"
          ? "One theme, every tradition: the passages that speak most closely to it in each scripture, side by side, and the Library's books that echo it."
          : "Themes of stories, poems and plays: the books that carry each one most, with a passage from each, and where the scriptures echo it."}
      </p>
      {groups.map((g) => (
        <section key={g} className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">{g}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {list
              .filter((t) => t.group === g)
              .map((t) => (
                <li key={t.id}>
                  <Link href={`/themes/${t.id}`} className="flex h-full flex-col gap-1 rounded-xl border border-line px-4 py-3 hover:border-accent">
                    <span className="font-serif text-lg font-semibold text-ink">{t.name}</span>
                    <span className="text-sm">{t.text}</span>
                    <span className="text-xs text-faint">{side === "scriptures" ? `${t.traditions} traditions · ${t.books} books` : `${t.books} books`}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
