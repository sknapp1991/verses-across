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
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ALL, readListParams, writeListParams } from "@/lib/lab-list";
import { readHref, DEFAULT_VERSIONS } from "@/lib/catalog";
import { useSide, type Side } from "@/lib/side";
import { enterStudyPage, readerTarget } from "@/lib/browser-tabs";
import { isReaderPath, STUDY_WINDOW } from "@/lib/section-last";
import { SITE_SIDE } from "@/lib/site";
import { nameWindow, useLinkTargets } from "./link-targets";
import { chapterThemes, themesUnder, type ThemeRefs } from "@/lib/theme-titles";
import { loadThemeRefsStrict, type ThemeSummary } from "@/lib/themes";
import { THEMES_PAINTING, cloudSizes, finderBookFor, groupSlug, groupTone, readChapterParam, readFinder, readThemesView, suggestBooks, themeCounts, themeGroups, writeThemesView, type FinderBook, type ThemesView } from "@/lib/themes-browse";
import { ItemBrowser } from "./lab/item-browser";
import { FlowSection, ToolShell, type StartStep } from "./lab/tool-shell";
import { ThemesTopBar } from "./themes-top-bar";
import { RAIL_ITEM, railItemState } from "./landing-bits";
import { GroupMark, ThemesWash } from "./theme-marks";


const smooth = (): ScrollBehavior => (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const a = "underline underline-offset-2 hover:text-ink";
const isLibrary = (themes: readonly ThemeSummary[]) => themes.length > 0 && themes.every((t) => t.side === "library");

/** The whole /themes page. */
export function ThemesIndex({ themes }: { themes: ThemeSummary[] }) {
  const lib = isLibrary(themes);
  useReaderTab();
  const groups = themeGroups(themes);
  const first = themes.filter((t) => t.id === "forgiveness")[0] ?? themes[0];
  // (round 5, my brother: "Move from your reading/themes in a book and chapter to the bottom": the browser first, the
  // finder after it, and the Start steps in the same order; the step still jumps straight to the box)
  const finderStep: StartStep = {
    label: "Themes in a book or chapter",
    hint: "Type Proverbs, or John 15. Spelling needn’t be exact",
    onClick: () => {
      const sec = document.getElementById("in-a-chapter");
      if (sec) sec.scrollIntoView({ block: "start", behavior: smooth() });
      window.setTimeout(() => document.getElementById("th-find-input")?.focus({ preventScroll: true }), 0);
    },
  };
  const steps: StartStep[] = [
    ...(first ? [{ label: first.name, hint: lib ? `One theme, ${first.books} books side by side` : `One theme, ${first.traditions} traditions side by side`, href: `/themes/${first.id}` }] : []),
    { label: "Browse by group", hint: `${groups.length} groups, as a word cloud or a list`, href: "#browse" },
    // (the chapter finder is Verses Across's: on Library Across a chapter of a book has its themes at its end)
    ...(lib ? [] : [finderStep]),
  ];
  return (
    <ToolShell
      // (the wash: a soft blend of the groups' colours behind the top, round 4; after the bar, which must stay first)
      bar={
        <>
          <ThemesTopBar index />
          <ThemesWash />
        </>
      }
      kicker="Themes"
      title={lib ? "One theme, across the books" : "One theme, across traditions"}
      lede={
        lib
          ? `Coming of age, revenge, voyages at sea: ${themes.length} themes, each with the books that carry it most.`
          : `Forgiveness, the flood, exile, mercy: ${themes.length} themes, each with passages from many traditions side by side.`
      }
      // (Library Across: no painting; this one has a lampstand among its symbols)
      painting={lib ? undefined : THEMES_PAINTING}
      about={
        <div className="max-w-xl space-y-2 text-sm">
          <p>
            {lib
              ? "Themes of stories, poems and plays: the books that carry each one most, with a passage from each, and where the scriptures echo it."
              : "One theme, many traditions: the passages that speak most closely to it in their scriptures, side by side, and the Library's books that echo it."}
          </p>
          <p>
            Most passages are found by comparing meaning (the same method as the cross references), so some will fit better
            than others; where a review picked a tradition&rsquo;s classic passages on a theme, they lead and are marked &ldquo;chosen&rdquo; (the review was done with AI and checked against the texts). Each theme&rsquo;s one-line description was written with AI. Study guides,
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
        lede={<p className="text-sm text-faint">Bigger words reach more {lib ? "books" : "traditions"}. Descriptions written with AI; passages found by meaning, a tradition’s classics chosen in a review with AI where marked.</p>}
      >
        <ThemesBrowser themes={themes} />
      </FlowSection>
      {!lib && (
      <FlowSection
        id="in-a-chapter"
        kicker="From your reading"
        title="Themes in a book or chapter"
        lede={<p>Type a book, or a book and a chapter, and see the themes its verses are among the strongest passages for.</p>}
      >
        <ChapterFinder themes={themes} />
      </FlowSection>
      )}
      </div>
    </ToolShell>
  );
}

/**
 * How a word answers the pointer (round 5, my brother: "all the effects are left to right line drawing. lets flair up
 * that effect. sometimes from the right. sometimes center outward. maybe 1 extra other effect"): a line drawn from the
 * left, from the right or from the centre out, or the word lifting a little inside a soft ring of its colour. Chosen
 * from the theme's id (the same on the server and in the browser), so neighbours mix. globals.css "Themes, round 5".
 */
export const WORD_EFFECTS = ["left", "right", "centre", "ring"] as const;
export function wordEffect(id: string): (typeof WORD_EFFECTS)[number] {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000003;
  return WORD_EFFECTS[h % WORD_EFFECTS.length];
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
  // the spotlight: the theme pointed at or focused; nothing until then (round 5, my brother: "dont have forgiveness
  // highlighted by default"), a quiet prompt in its place
  const lit: ThemeSummary | undefined = inView.filter((t) => t.id === spot)[0];
  const groupLabel = groups.filter((g) => g.id === group)[0]?.label;

  // (i: its place in its group, for the words' staggered arrival: round 4's "pop", globals.css .th-word)
  const word = (t: ThemeSummary, i: number) => (
    <li key={t.id} className="th-word-in inline" style={{ "--i": Math.min(i, 14) } as CSSProperties}>
      <Link
        href={`/themes/${t.id}`}
        data-fx={wordEffect(t.id)}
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
        {/* (round 5: the rail, the cloud and the spotlight side by side in one grid, so the spotlight's top lines up with
            the rail's, and both stick below the bar as the page scrolls: my brother, "have it in the same top plane as
            left nav bar. and have that also anchor when scrolling") */}
        <div className="md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:gap-x-8 lg:grid-cols-[14rem_minmax(0,1fr)_16rem] xl:grid-cols-[14rem_minmax(0,1fr)_20rem]">
          <nav aria-label="Groups of themes" className="th-rail -mx-4 mb-4 px-4 md:col-span-2 lg:col-span-1 lg:mx-0 lg:mb-0 lg:px-0">
            <ul className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-[var(--tool-top,4.0625rem)] lg:flex-col lg:gap-0.5 lg:overflow-visible">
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
          <div ref={top} tabIndex={-1} aria-labelledby={`${status}-h`} className="min-w-0 scroll-mt-24 outline-none">
            <div className="min-w-0">
              <h3 id={`${status}-h`} className="sr-only">
                {group === ALL ? `All ${themes.length} themes` : `${groupLabel}: ${inView.length} themes`}
              </h3>
              {group === ALL ? (
                <div className="space-y-5">
                  {groups.map((g, gi) => (
                    <section key={g.id} data-thg={tones[g.id]} className="th-group" style={{ "--gi": gi } as CSSProperties} aria-labelledby={`${status}-${g.id}`}>
                      <h4 id={`${status}-${g.id}`} className="th-group-head">
                        <span className="th-group-icon">
                          <GroupMark id={g.id} />
                        </span>
                        <span className="th-group-label">{g.label}</span>
                        <span className="th-group-count">{counts[g.id] ?? 0}<span className="sr-only"> themes</span></span>
                      </h4>
                      <ul className="-mx-1.5 mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0">{themes.filter((t) => t.group === g.label).map(word)}</ul>
                    </section>
                  ))}
                </div>
              ) : (
                <div key={group} data-thg={tones[group]} className="th-group th-group-one">
                  <p className="th-group-head">
                    <span className="th-group-icon">
                      <GroupMark id={group} />
                    </span>
                    <span className="th-group-label">{groupLabel}</span>
                    <span className="th-group-count">{inView.length}<span className="sr-only"> themes</span></span>
                  </p>
                  <ul className="-mx-1.5 mt-3 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 py-4 md:py-8">{inView.map(word)}</ul>
                </div>
              )}
            </div>
            </div>
          {/* the spotlight: what hover or focus points at (a computer), stuck below the bar beside the cloud; until then a
              prompt. A phone's tap opens the theme itself. */}
          <div id="th-spotlight-col" className="hidden md:sticky md:top-[var(--tool-top,4.0625rem)] md:block md:max-h-[var(--tool-room,calc(100vh-5.0625rem))] md:self-start md:overflow-y-auto">
            {lit ? (
              <div id="th-spotlight" data-thg={tones[groupSlug(lit.group)]} className="overflow-hidden rounded-3xl bg-panel p-5">
                {/* (a new theme fades in: round 4's "pop"; still with reduced motion) */}
                <div key={lit.id} className="th-spot-in">
                  {/* its group's drawing, large and faint in the corner (decoration) */}
                  <GroupMark id={groupSlug(lit.group)} size={120} className="th-spot-mark" />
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
            ) : (
              <div id="th-spotlight" aria-hidden="true" className="th-spot-empty rounded-3xl p-5">
                <svg aria-hidden="true" focusable="false" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
                  <path d="M5 3l5.5 15 2.2-6.3L19 9.5z" />
                </svg>
                <p className="mt-2 font-serif text-lg font-semibold leading-snug text-ink">Hover over a theme to see it here</p>
                <p className="mt-1 text-sm leading-relaxed">Its question, how many traditions carry it, and a way in. (Or move to one with Tab.)</p>
              </div>
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}

const toReader = (pathname: string) => (isReaderPath(pathname) ? readerTarget() : null);
/**
 * Themes is a study-tab page, exactly as an article or a Study lab page is (round 4, my brother asked why Themes' links
 * behaved differently; the two-tab design, browser-tabs.ts and link-targets.ts): this tab is the study tab unless it
 * already has a name, the page counts itself in as a study page (Previous page, RefLink and the helper send reader pages
 * to the reader's tab), and links into the reader open in the reader's tab, one, reused. From the reader, Themes opens
 * in the study tab (section-last.ts isStudyPath). The installed app stays in its one window; Library Across has no
 * study tab. Links to the other site keep their own new tab (target="_blank", ↗); theme-to-theme links stay here.
 * (The same calls, in the same order, as section-tabs.tsx SectionTabs.)
 */
export function useReaderTab() {
  useEffect(() => {
    nameWindow(STUDY_WINDOW);
    return enterStudyPage();
  }, []);
  useLinkTargets(toReader, SITE_SIDE === "scriptures");
}

type FinderResult =
  | { state: "loading" }
  | { state: "error" }
  | { state: "choose"; q: string; options: FinderBook[]; num: number }
  | { state: "none"; q: string; options: FinderBook[] }
  | { state: "chapter"; book: FinderBook; chapter: number; href: string; list: ThemeSummary[]; typed?: string }
  | { state: "book"; book: FinderBook; href: string; list: { t: ThemeSummary; passages: number }[]; has: boolean[]; typed?: string; past?: number };

/** Books with this many chapters or more show the first CHAPTERS_SHOWN, then "All N chapters" (Psalms has 150). */
const CHAPTERS_SHOWN = 30;
/** A book's themes shown before "All N themes". */
const BOOK_THEMES_SHOWN = 12;
const CHIP = "th-chip inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent";
const FINDER_EXAMPLES = ["Proverbs", "John 15", "Psalm 23", "Malachi", "1 Corinthians 13"];

/**
 * The finder (round 4, my brother: "what if i dont type in something correctly. or something like proverbs. or
 * malachi"): a chapter ("John 15", "mal 3", "1 cor 13", "MN 10") shows the themes its verses are in; a book alone
 * ("Proverbs") the themes across the whole book and its chapters to pick from (the ones with themes lit); a misspelling
 * ("provrbs") the closest book, said as "Did you mean Proverbs?"; nothing found, books to try. Chips under the box
 * suggest books while typing. From /themes/refs.json, loaded when first asked (Verses Across only).
 */
export function ChapterFinder({ themes }: { themes: ThemeSummary[] }) {
  const lib = isLibrary(themes);
  const side = lib ? "library" : "scriptures";
  const [q, setQ] = useState("");
  const [res, setRes] = useState<FinderResult | null>(null);
  const [allCh, setAllCh] = useState(false);
  const [allTh, setAllTh] = useState(false);
  const out = useRef<HTMLDivElement>(null);
  // the latest ask only: an older load that lands late changes nothing
  const ask = useRef(0);
  const focusOut = () => window.setTimeout(() => out.current?.focus(), 0);
  const ids = themes.map((t) => t.id);
  const allowed = new Set(ids);
  const byId = (id: string) => themes.filter((t) => t.id === id)[0];
  const hrefOf = (b: FinderBook, chapter: number) => readHref({ work: b.work, book: b.id, chapter }, DEFAULT_VERSIONS[b.work] ?? []);
  /** Loads refs.json (once), then shows what `make` builds from it. */
  const withRefs = (make: (refs: ThemeRefs) => FinderResult) => {
    const n = ++ask.current;
    setRes({ state: "loading" });
    // (a load that hangs fails after 30 s and is forgotten, so asking again fetches again: src/lib/themes.ts)
    loadThemeRefsStrict()
      .then((refs) => {
        if (ask.current !== n) return;
        setRes(make(refs));
        focusOut();
      })
      .catch(() => {
        if (ask.current !== n) return;
        setRes({ state: "error" });
        focusOut();
      });
  };
  const showChapter = (book: FinderBook, chapter: number, typed?: string) =>
    withRefs((refs) => ({
      state: "chapter",
      book,
      chapter,
      href: hrefOf(book, chapter),
      typed,
      list: chapterThemes(refs, `${book.work}/${book.id}/${chapter}`, allowed, ids)
        .map((x) => byId(x.id))
        .filter((t): t is ThemeSummary => !!t),
    }));
  const showBook = (book: FinderBook, typed?: string, past?: number) => {
    setAllCh(false);
    setAllTh(false);
    withRefs((refs) => {
      const has: boolean[] = [];
      for (let c = 1; c <= book.chapters; c++) has.push(chapterThemes(refs, `${book.work}/${book.id}/${c}`, allowed, ids).length > 0);
      return {
        state: "book",
        book,
        href: hrefOf(book, 1),
        typed,
        past,
        has,
        list: themesUnder(refs, `${book.work}/${book.id}`, allowed, ids)
          .map((x) => ({ t: byId(x.id), passages: x.passages }))
          .filter((x): x is { t: ThemeSummary; passages: number } => !!x.t),
      };
    });
  };
  // The reader's own first search: ?ch= (the chapter the page was opened on) leaves the address, so a reload or a
  // shared link shows what is on screen, not the chapter the verse menu sent (no new history entry).
  const dropChapterParam = () => {
    try {
      const u = new URL(window.location.href);
      if (!u.searchParams.has("ch")) return;
      u.searchParams.delete("ch");
      window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    } catch {
      /* the address stays; nothing else depends on it */
    }
  };
  const run = (text: string) => {
    dropChapterParam();
    const a = readFinder(text, side);
    if (a.kind === "chapter") {
      // (no such chapter: say so, with the book's chapters to pick from)
      if (!a.exists) showBook(a.book, a.typed, a.chapter);
      else showChapter(a.book, a.chapter, a.typed);
    } else if (a.kind === "book") showBook(a.book, a.typed);
    else {
      ++ask.current;
      const m = /\s(\d+)(?:\s*[:.]\s*\d+)?\s*$/.exec(text);
      setRes(a.kind === "choose" ? { state: "choose", q: text, options: a.options, num: m ? Number(m[1]) : 0 } : { state: "none", q: text, options: a.options });
      focusOut();
    }
  };
  const go = (text: string) => {
    setQ(text);
    run(text);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) run(q.trim());
  };
  // while typing: books whose names start so (or come close); before, a few to try
  const typing = q.trim();
  const sugg = typing ? suggestBooks(typing, side).filter((b) => b.name.toLowerCase() !== typing.toLowerCase()) : [];
  const num = /\s(\d+)\s*$/.exec(typing);
  const chips = typing ? sugg.map((b) => (num ? `${b.name} ${num[1]}` : b.name)) : lib ? [] : FINDER_EXAMPLES;
  const pick = (b: FinderBook, chapter: number) => {
    dropChapterParam();
    setQ(`${b.name} ${chapter}`);
    showChapter(b, chapter);
  };
  // Opened on a chapter (?ch=bible/jhn/3: the verse menu's "Themes in this chapter", hub af30dc19): that chapter's
  // themes at once, read from the address after hydration (the page is built ahead of time).
  useEffect(() => {
    const c = readChapterParam(window.location.search);
    const b = c && finderBookFor(c.work, c.book, side);
    if (!c || !b) return;
    // (the finder is at the foot of the page since round 5: go there now, whatever the browser's own #in-a-chapter jump
    // made of a page still settling; the answer takes focus when it comes)
    document.getElementById("in-a-chapter")?.scrollIntoView({ block: "start" });
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser */
    setQ(`${b.name.split(" · ")[0]} ${c.chapter}`);
    // (a chapter past the end of the book, ?ch=bible/jhn/9999: the book, with "no such chapter", as when typed)
    if (c.chapter > b.chapters) showBook(b, undefined, c.chapter);
    else showChapter(b, c.chapter);
    /* eslint-enable react-hooks/set-state-in-effect */
    // (once: later asks are the reader's own)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const themeLink = (t: ThemeSummary, count?: number) => (
    <li key={t.id}>
      <Link href={`/themes/${t.id}`} title={t.text} className="th-find-theme inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1.5 font-serif text-lg text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
        {t.name}
        {count !== undefined && (
          <span className="font-sans text-xs tabular-nums text-faint">
            {count}
            <span className="sr-only"> {count === 1 ? "passage" : "passages"}</span>
          </span>
        )}
      </Link>
    </li>
  );
  const didYou = (name: string, typed?: string) =>
    typed ? (
      <p className="th-didyou text-sm">
        Did you mean <span className="font-semibold text-ink">{name}</span>? Showing it for &ldquo;{typed}&rdquo;.
      </p>
    ) : null;
  return (
    <div className="th-finder max-w-4xl">
      <form onSubmit={submit} role="search" aria-label="Themes in a book or chapter">
        <label htmlFor="th-find-input" className="block text-sm font-medium text-ink">
          A book, or a book and a chapter
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="relative flex min-w-0 flex-1 basis-56 items-center">
            <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-4 text-faint">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M20 20l-4.2-4.2" />
            </svg>
            <input
              id="th-find-input"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={lib ? "A book and chapter" : "Proverbs, John 15, Psalm 23…"}
              aria-describedby="th-find-hint"
              autoComplete="off"
              maxLength={80}
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="search"
              className="min-h-12 w-full min-w-0 rounded-full border border-line bg-paper pl-11 pr-4 text-base text-ink outline-none placeholder:text-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent"
            />
          </span>
          <button type="submit" className="min-h-12 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
            Find themes
          </button>
        </div>
        <p id="th-find-hint" className="mt-1.5 text-xs text-faint">
          Spelling needn&rsquo;t be exact: &ldquo;provrbs&rdquo; finds Proverbs, &ldquo;mal 3&rdquo; Malachi 3.
        </p>
      </form>
      {chips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-faint">
          <span className="mr-1">{typing ? "Books:" : "Try:"}</span>
          {chips.map((x) => (
            <button key={x} type="button" onClick={() => go(x)} className={CHIP}>
              {x}
            </button>
          ))}
        </div>
      )}
      {/* (focus moves here with each answer, so a screen reader reads it then: no aria-live as well, which would read it
          twice) */}
      <div ref={out} id="th-find-out" tabIndex={-1} className="mt-4 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent">
        {res?.state === "loading" && <p className="text-sm text-faint">Looking…</p>}
        {res?.state === "error" && <p className="text-sm text-red-700 dark:text-red-400">The themes couldn&rsquo;t be loaded in time. Check your connection and try again.</p>}
        {res?.state === "none" && (
          <div className="space-y-2 text-sm">
            <p>
              We couldn&rsquo;t find a book called &ldquo;<span className="text-ink">{res.q}</span>&rdquo;. Type a book&rsquo;s name, like Proverbs, or a book and a chapter, like John 15.
            </p>
            <p className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-faint">Try:</span>
              {res.options.map((b) => (
                <button key={b.id} type="button" onClick={() => go(b.name)} className={CHIP}>
                  {b.name}
                </button>
              ))}
            </p>
          </div>
        )}
        {res?.state === "choose" && (
          <div className="space-y-2 text-sm">
            <p>
              Did you mean one of these? (for &ldquo;<span className="text-ink">{res.q}</span>&rdquo;)
            </p>
            <p className="flex flex-wrap items-center gap-1.5">
              {res.options.map((b) => (
                <button key={`${b.work}/${b.id}`} type="button" onClick={() => go(res.num ? `${b.name} ${res.num}` : b.name)} className={CHIP}>
                  {res.num ? `${b.name} ${res.num}` : b.name}
                </button>
              ))}
            </p>
          </div>
        )}
        {res?.state === "chapter" && (
          <div className="space-y-1">
            {didYou(`${res.book.name} ${res.chapter}`, res.typed)}
            <p className="text-sm">
              {res.list.length ? (
                <>
                  <span className="font-semibold text-ink">
                    {res.book.name} {res.chapter}
                  </span>{" "}
                  is in {res.list.length} {res.list.length === 1 ? "theme" : "themes"}:
                </>
              ) : (
                <>
                  None of{" "}
                  <span className="font-semibold text-ink">
                    {res.book.name} {res.chapter}
                  </span>
                  &rsquo;s verses is among a theme&rsquo;s strongest passages yet.
                </>
              )}
            </p>
            {res.list.length > 0 && <ul className="-mx-1.5 flex flex-wrap items-baseline gap-x-3">{res.list.map((t) => themeLink(t))}</ul>}
            <p className="flex flex-wrap items-center gap-x-4 text-sm">
              <Link href={res.href} className="inline-flex min-h-11 items-center gap-1 font-medium text-accent hover:underline">
                Read {res.book.name} {res.chapter} <span aria-hidden>→</span>
              </Link>
              {res.book.chapters > 1 && (
                <button type="button" onClick={() => go(res.book.name)} className="inline-flex min-h-11 items-center font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                  All of {res.book.name}
                </button>
              )}
            </p>
          </div>
        )}
        {res?.state === "book" && (
          <div className="space-y-2">
            {didYou(res.book.name, res.typed)}
            {res.past !== undefined && (
              <p className="text-sm">
                {/* (a one-chapter book, Jude or Obadiah, has no chapters to pick: its themes below are that chapter's) */}
                There&rsquo;s no chapter {res.past} in {res.book.name}: it has {res.book.chapters === 1 ? "one chapter" : `${res.book.chapters} chapters`}.{res.book.chapters > 1 ? " Pick one below." : ""}
              </p>
            )}
            <p className="text-sm">
              {res.list.length ? (
                <>
                  <span className="font-semibold text-ink">{res.book.name}</span> has verses in {res.list.length} {res.list.length === 1 ? "theme" : "themes"}
                  {res.list.length > 1 ? ", the most passages first" : ""}:
                </>
              ) : (
                <>
                  <span className="font-semibold text-ink">{res.book.name}</span> has no verse among a theme&rsquo;s strongest passages yet.
                </>
              )}
            </p>
            {res.list.length > 0 && (
              <ul className="-mx-1.5 flex flex-wrap items-baseline gap-x-3">{(allTh ? res.list : res.list.slice(0, BOOK_THEMES_SHOWN)).map((x) => themeLink(x.t, x.passages))}</ul>
            )}
            {!allTh && res.list.length > BOOK_THEMES_SHOWN && (
              <button type="button" onClick={() => setAllTh(true)} className="inline-flex min-h-11 items-center text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                All {res.list.length} themes
              </button>
            )}
            {res.book.chapters > 1 && (
              <div className="pt-2">
                <p className="text-sm">
                  Or pick a chapter{res.has.some((h) => !h) && res.has.some((h) => h) ? <span className="text-faint"> (the ones with themes are lit)</span> : null}:
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {res.has.slice(0, allCh || res.book.chapters <= CHAPTERS_SHOWN + 10 ? res.has.length : CHAPTERS_SHOWN).map((h, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => pick(res.book, i + 1)}
                        aria-label={`${res.book.name} ${i + 1}${h ? "" : ", no themes yet"}`}
                        data-has={h ? "" : undefined}
                        className="th-ch inline-flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        {i + 1}
                      </button>
                    </li>
                  ))}
                </ul>
                {!allCh && res.book.chapters > CHAPTERS_SHOWN + 10 && (
                  <button type="button" onClick={() => setAllCh(true)} className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                    All {res.book.chapters} chapters
                  </button>
                )}
              </div>
            )}
            <p className="text-sm">
              <Link href={res.href} className="inline-flex min-h-11 items-center gap-1 font-medium text-accent hover:underline">
                Read {res.book.name} <span aria-hidden>→</span>
              </Link>
            </p>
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
          ? "One theme, many traditions: the passages that speak most closely to it in their scriptures, side by side, and the Library's books that echo it."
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
