"use client";
/**
 * Full-text search panel: right-hand panel on desktop, bottom sheet on phones.
 * Results are grouped religion → collection → book (collapsible, with counts); a book's verses load
 * when it is expanded, from the same cached book files the reader uses.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { findJump } from "@/lib/ref-jump";
import { chosenFirst } from "@/lib/my-scriptures";
import { useMyScriptures } from "./my-scriptures";
import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { catalog, chapterTitle, DEFAULT_VERSIONS, findBook, getVersion, readHref, type BookEntry } from "@/lib/catalog";
import { searchLibrary, type LibraryResult } from "@/lib/library-search";
import { sideOfWork } from "@/lib/side";
import { fetchBook, type BookFile } from "@/lib/chapter-store";
import { getLanguage } from "@/lib/languages";
import { markMatches, parseQuery, search, suggest, type SearchResult, type VerseHit } from "@/lib/search";
import { articleTerms, loadArticleSearch, matchArticles, type ArticleMatch } from "@/lib/article-search";
import { doorwayForQuery } from "@/lib/tradition-doorways";
import { SITE_SIDE } from "@/lib/site";
import { everywhereVersions, filterTraditions, queryForVersion, groupedTotal, latestOr, radioArrow, scopeLabel, scopeLine, toggleTradition, traditionChips } from "@/lib/search-scope";
import { matchThemes, type ThemeMatch } from "@/lib/theme-search";
import { loadThemeIndex } from "@/lib/themes";
import { ChevronDown, ChevronRight, CloseIcon, SearchIcon } from "./icons";
import { useReaderState } from "./use-reader-state";
import { PanelHeader } from "./panel-header";
import { closeSearch, setUi, useSearchUi } from "./search-store";
import { BookMatches } from "./book-matches";
import { bookByline } from "@/lib/book-match";
import { tNow, useBookLabel, useT } from "@/i18n/use-t";
export { openSearch, useSearchUi } from "./search-store";

/* ---------- open/close + state that survives closing the panel: search-store.ts ---------- */

/* ---------- every religion at once (hub 27f7e4e6) ---------- */

/* (Which version of each text: everywhereVersions in src/lib/search-scope.ts, by the query's script.) */

/**
 * Search each text separately (book ids repeat across them) and put the hits together, each with its work. Ten at a
 * time, and it stops early when a newer search has replaced this one (stale() turns true).
 */
async function searchEverywhere(query: string, versions: string[], opts: Parameters<typeof search>[2], stale: () => boolean): Promise<SearchResult> {
  const parts: ({ r: SearchResult; work: string } | null)[] = [];
  let next = 0;
  const worker = async () => {
    while (next < versions.length && !stale()) {
      const v = versions[next++];
      // (a mixed query, "love الله": each version searches the words in its own script)
      const q = queryForVersion(query, v);
      if (!q) continue;
      parts.push(
        await search(q, [v], opts)
          .then((r) => ({ r, work: getVersion(v)!.work }))
          .catch(() => null), // (one text's index failing leaves the others)
      );
    }
  };
  await Promise.all(Array.from({ length: 10 }, worker));
  const ok = parts.filter((p): p is { r: SearchResult; work: string } => !!p);
  if (!ok.length && !stale()) throw new Error(tNow("search.unavailable"));
  return {
    terms: parseQuery(query),
    termsByVersion: Object.assign({}, ...ok.map((p) => p.r.termsByVersion)),
    equivalents: Object.assign({}, ...ok.map((p) => p.r.equivalents)),
    hits: mergeHits(ok.flatMap((p) => p.r.hits.map((h) => ({ ...h, work: p.work })))),
    perVersion: Object.assign({}, ...ok.map((p) => p.r.perVersion)),
    forms: [...new Set(ok.flatMap((p) => p.r.forms))],
  };
}

/** One hit per verse of a text (a mixed query searches two versions of one text: their versions are combined). */
function mergeHits(hits: VerseHit[]): VerseHit[] {
  const byKey = new Map<string, VerseHit>();
  for (const h of hits) {
    const k = `${h.work}/${h.book}/${h.chapter}/${h.v}`;
    const had = byKey.get(k);
    if (had) had.versions = [...new Set([...had.versions, ...h.versions])];
    else byKey.set(k, h);
  }
  return [...byKey.values()];
}

/* ---------- panel ---------- */

const PAGE = 40;

export function SearchPanel({ onNavigate }: { onNavigate?: () => void }) {
  const tr = useT();
  const names = useBookLabel();
  const state = useSearchUi();
  const { versions: readerVersions, ref } = useReaderState();
  // Versions picked here belong to the text they were picked on: when the reader moves to another religion's text,
  // the search follows it (hub 27f7e4e6: KJV + WEB stayed selected on the Qur'an).
  const picked = state.versions && getVersion(state.versions[0])?.work === ref.work ? state.versions : null;
  const onLibrary = sideOfWork(ref.work) === "library";
  const everywhere = !onLibrary && state.everywhere;
  const [input, setInput] = useState(state.query);
  // All texts: one version of each text, in the query's script (an Arabic word searches the Arabic Quran and Bible)
  const selected = everywhere ? everywhereVersions(input.trim(), readerVersions) : (picked ?? readerVersions);
  // Results are stored with the query they belong to, so stale ones are simply ignored.
  const [found, setFound] = useState<{ key: string; result?: SearchResult; error?: string } | null>(null);
  const [suggested, setSuggested] = useState<{ key: string; list: { word: string; count: number }[] } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // A new openSearch("word") replaces the input text.
  const [nonce, setNonce] = useState(state.nonce);
  if (nonce !== state.nonce) {
    setNonce(state.nonce);
    setInput(state.query);
  }

  useEffect(() => {
    inputRef.current?.focus();
  }, [state.nonce]);

  const query = input.trim();
  const versionKey = selected.join(",");
  useEffect(() => {
    setUi({ query: input });
  }, [input]);

  // Debounced search.
  const libMode = onLibrary && state.allBooks;
  const excludeKey = state.exclude.join(",");
  const searchKey = query && !libMode ? `${query}|${everywhere ? "*" : versionKey}|${state.crossLanguage}|${excludeKey}` : "";
  useEffect(() => {
    if (!searchKey) return;
    let live = true;
    const t = setTimeout(() => {
      const opts = {
        crossLanguage: state.crossLanguage,
        languageOf: (v: string) => getVersion(v)?.language ?? "en",
        exclude: new Set(excludeKey ? excludeKey.split(",") : []),
      };
      (everywhere ? searchEverywhere(query, versionKey.split(","), opts, () => !live) : search(query, versionKey.split(","), opts))
        .then((result) => live && setFound({ key: searchKey, result }))
        .catch((e: Error) => live && setFound({ key: searchKey, error: e.message }));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [searchKey, query, versionKey, state.crossLanguage, excludeKey, everywhere]);
  const current = found?.key === searchKey ? found : null;
  // Keep showing the previous results while the next search runs (less flicker while typing).
  const result = current?.result ?? (searchKey ? found?.result ?? null : null);
  const error = current?.error ?? null;
  const busy = !!searchKey && !current;

  // Completions for the word being typed (from the first selected versions).
  const lastWord = /([\p{L}\p{M}\p{N}]+)$/u.exec(input)?.[1] ?? "";
  const suggestKey = lastWord && !libMode && !input.endsWith("*") ? `${lastWord}|${versionKey}` : "";
  useEffect(() => {
    if (!suggestKey) return;
    let live = true;
    const t = setTimeout(() => {
      Promise.all(versionKey.split(",").slice(0, 3).map((v) => suggest(lastWord, v)))
        .then((lists) => {
          if (!live) return;
          const merged = new Map<string, number>();
          lists.flat().forEach(({ word, count }) => merged.set(word, (merged.get(word) ?? 0) + count));
          const list = [...merged.entries()]
            .map(([word, count]) => ({ word, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 8);
          setSuggested({ key: suggestKey, list });
        })
        .catch(() => live && setSuggested({ key: suggestKey, list: [] }));
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [suggestKey, lastWord, versionKey]);
  const suggestions = suggestKey && suggested?.key === suggestKey ? suggested.list : [];

  // Articles whose title or summary hold the words (recs-articles-dec23 #3): Verses Across only, at most three, above
  // the verses. Their small list (public/articles/search.json) is fetched the first time a word is searched.
  const articleKey = SITE_SIDE === "scriptures" && !onLibrary && articleTerms(query).length ? query : "";
  const [articleHits, setArticleHits] = useState<{ key: string; list: ArticleMatch[] } | null>(null);
  useEffect(() => {
    if (!articleKey) return;
    let live = true;
    const t = setTimeout(() => {
      void loadArticleSearch().then((all) => live && setArticleHits({ key: articleKey, list: matchArticles(all, articleKey, 4) }));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [articleKey]);
  // a tradition's name ("Buddhism", "Sikh"): its doorway article comes first, above themes and verses
  const door = SITE_SIDE === "scriptures" && !onLibrary ? doorwayForQuery(query) : undefined;
  const articles = (articleKey && articleHits?.key === articleKey ? articleHits.list : []).filter((a) => a.slug !== door?.slug).slice(0, 3);

  // Themes whose name, group or description hold the words (Skylar, Dec 23): this site's themes only, at most four,
  // above the articles. public/themes/index.json is fetched the first time a word is searched.
  const themeKey = articleTerms(query).length ? query : "";
  const [themeHits, setThemeHits] = useState<{ key: string; list: ThemeMatch[] } | null>(null);
  useEffect(() => {
    if (!themeKey) return;
    let live = true;
    const t = setTimeout(() => {
      void loadThemeIndex().then((all) => live && setThemeHits({ key: themeKey, list: matchThemes(all, themeKey, SITE_SIDE) }));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [themeKey]);
  // (the previous list stays while the next one loads: no flicker while typing)
  const themes = latestOr(themeKey, themeHits);

  const applySuggestion = (w: string) => {
    setInput(input.slice(0, input.length - lastWord.length) + w);
    inputRef.current?.focus();
  };

  const work = everywhere ? ref.work : (getVersion(selected[0])?.work ?? ref.work);
  // My scriptures (phase 2): every result is still found; the chosen traditions' come first
  const chosen = useMyScriptures();
  const tree = useMemo(() => (result ? chosenFirst(groupHits(everywhere ? null : work, result.hits), chosen, (r) => r.id) : []), [result, work, everywhere, chosen]);
  const total = result?.hits.length ?? 0;
  // All texts: only the chosen traditions (the groups are already per tradition, so this is just a filter).
  const chips = everywhere ? traditionChips(tree, state.traditions) : [];
  const filtered = useMemo(() => (everywhere ? filterTraditions(tree, state.traditions) : { shown: tree, count: total }), [everywhere, tree, state.traditions, total]);
  const narrowedBy = everywhere && state.traditions.length > 0;
  const shownTotal = narrowedBy ? filtered.count : total;
  // "John 3:16" typed here is a place, not a word: offer to go there, above the word results below.
  const router = useRouter();
  const anyJump = findJump(query, ref.work);
  const jump = anyJump && (everywhere || sideOfWork(anyJump.hit.item.work!) === sideOfWork(ref.work)) ? anyJump : null;
  const jumpHref = jump
    ? readHref(
        { work: jump.hit.item.work!, book: jump.hit.item.id, chapter: jump.chapter },
        jump.hit.item.work === ref.work ? readerVersions : (DEFAULT_VERSIONS[jump.hit.item.work!] ?? []),
        jump.verse,
      )
    : "";
  const showSuggestions = suggestions.length > 0 && !(suggestions.length === 1 && suggestions[0].word === lastWord.toLowerCase());

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader icon={<SearchIcon width={18} height={18} />} title={tr("search.title")} onClose={closeSearch} closeLabel={tr("search.close")} />
      <div className="space-y-2 border-b border-line p-3">
        <div className="flex items-center gap-1">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-raised px-3 focus-within:ring-2 focus-within:ring-accent/50">
            <SearchIcon className="shrink-0 text-faint" width={18} height={18} />
            <span className="sr-only">{tr("search.label")}</span>
            <input
              ref={inputRef}
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                // Enter takes the first "Go to" row (word results update as you type anyway)
                if (e.key !== "Enter" || !jump || e.nativeEvent.isComposing) return;
                e.preventDefault();
                router.push(jumpHref);
                onNavigate?.();
              }}
              placeholder={tr("search.placeholder")}
              enterKeyHint={jump ? "go" : "search"}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint md:text-sm"
            />
          </label>
        </div>
        {!onLibrary && (
          <div
            role="radiogroup"
            aria-label={tr("search.in")}
            onKeyDown={(e) => {
              const next = radioArrow(e.key, everywhere);
              if (next === null) return;
              e.preventDefault();
              setUi({ everywhere: next });
              (e.currentTarget.querySelectorAll("button")[next ? 1 : 0] as HTMLButtonElement | undefined)?.focus();
            }}
            className="flex rounded-lg border border-line bg-raised p-0.5 text-sm"
          >
            {([false, true] as const).map((all) => (
              <button
                key={String(all)}
                type="button"
                role="radio"
                aria-checked={everywhere === all}
                tabIndex={everywhere === all ? 0 : -1}
                onClick={() => {
                  setUi({ everywhere: all });
                  inputRef.current?.focus(); // (so the word can be edited right away)
                }}
                title={all ? tr("search.allTextsTitle") : tr("search.onlyTitle", { scope: scopeLabel(work) })}
                className={`min-h-10 min-w-0 flex-1 truncate rounded-md px-2 ${everywhere === all ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
              >
                {all ? tr("search.allTexts") : scopeLabel(work)}
              </button>
            ))}
          </div>
        )}
        {onLibrary && (
          <div
            role="radiogroup"
            aria-label={tr("search.in")}
            onKeyDown={(e) => {
              const next = radioArrow(e.key, state.allBooks);
              if (next === null) return;
              e.preventDefault();
              setUi({ allBooks: next });
              (e.currentTarget.querySelectorAll("button")[next ? 1 : 0] as HTMLButtonElement | undefined)?.focus();
            }}
            className="flex rounded-lg border border-line bg-raised p-0.5 text-sm"
          >
            {([false, true] as const).map((all) => (
              <button
                key={String(all)}
                type="button"
                role="radio"
                aria-checked={state.allBooks === all}
                tabIndex={state.allBooks === all ? 0 : -1}
                onClick={() => {
                  setUi({ allBooks: all });
                  inputRef.current?.focus();
                }}
                className={`min-h-10 flex-1 rounded-md px-2 ${state.allBooks === all ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
              >
                {all ? tr("search.allBooks") : tr("search.thisBook")}
              </button>
            ))}
          </div>
        )}
        {everywhere ? (
          <p className="px-1 text-xs text-faint">{tr("search.allTextsLine")}</p>
        ) : (
          !libMode && (
            <>
              {!onLibrary && <p className="px-1 text-xs text-faint">{scopeLine(work)}</p>}
              <VersionFilter work={work} selected={selected} perVersion={result?.perVersion} />
            </>
          )
        )}
      </div>

      {/* Everything under the "In:" line scrolls with the results, so the options and word suggestions
          don't take fixed space on a small screen. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2" aria-busy={busy}>
        {!libMode && (
        <div className="space-y-2 px-1 pb-2">
        <div className="flex flex-wrap gap-1">
          <Toggle on={state.crossLanguage} onChange={(v) => setUi({ crossLanguage: v })} title={tr("search.crossTitle")}>
            🌐 {tr("search.cross")}
          </Toggle>
          {!everywhere && (
            <Toggle on={state.allVersions} onChange={(v) => setUi({ allVersions: v })} title={tr("search.allVersionsTitle")}>
              {tr("search.allVersions")}
            </Toggle>
          )}
        </div>
        {showSuggestions && (
          <div className="flex flex-wrap gap-1" aria-label={tr("search.suggestions")}>
            {suggestions.map((s) => (
              <button
                key={s.word}
                type="button"
                onClick={() => applySuggestion(s.word)}
                className="min-h-9 rounded-full border border-line px-2.5 text-xs hover:border-faint"
              >
                {s.word} <span className="tabular-nums text-faint">{s.count}</span>
              </button>
            ))}
          </div>
        )}
        </div>
        )}

        {jump && (
          <Link
            href={jumpHref}
            onClick={onNavigate}
            className="mx-1 mb-2 flex min-h-11 items-center rounded-lg bg-accent-soft px-3 font-medium text-accent"
          >
            {tr("search.goTo", { place: `${chapterTitle(names.item(jump.hit.item), jump.chapter)}${jump.verse ? `:${jump.verse}` : ""}` })}
          </Link>
        )}

        {door && (
          <Link
            href={`/articles/${door.slug}`}
            onClick={onNavigate}
            data-trad={door.id}
            className="mx-1 mb-2 flex min-h-11 items-center rounded-lg border border-l-4 border-line px-3 py-2"
            style={{ borderLeftColor: "var(--tc, var(--accent))" }}
          >
            <span className="block text-sm font-medium text-accent">{tr("search.newTo", { name: door.newTo })}</span>
          </Link>
        )}

        {themes.length > 0 && (
          <section aria-label="Themes" className="mx-1 mb-2 rounded-lg border border-line px-3 py-1">
            <h3 className="pt-1 text-xs font-medium uppercase tracking-wide text-faint">{tr("search.themes")}</h3>
            <ul>
              {themes.map((t) => (
                <li key={t.id}>
                  <Link href={`/themes/${t.id}`} onClick={onNavigate} className="block min-h-11 py-1.5">
                    <span className="block text-sm font-medium text-accent">{t.name}</span>
                    <span className="line-clamp-1 block text-xs text-muted">
                      {SITE_SIDE === "library" ? tr("search.nBooks", { n: t.books }) : tr("search.nTraditions", { n: t.traditions })} · {t.text}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/themes" onClick={onNavigate} className="flex min-h-9 items-center text-xs text-accent hover:underline">
              {tr("search.allThemes")}
            </Link>
          </section>
        )}

        {articles.length > 0 && !libMode && (
          <section aria-label="Articles" className="mx-1 mb-2 rounded-lg border border-line px-3 py-1">
            <h3 className="pt-1 text-xs font-medium uppercase tracking-wide text-faint">{tr("search.articles")}</h3>
            <ul>
              {articles.map((a) => (
                <li key={a.slug}>
                  <Link href={`/articles/${a.slug}`} onClick={onNavigate} className="block min-h-11 py-1.5">
                    <span className="block text-sm font-medium text-accent">{a.title}</span>
                    <span className="line-clamp-2 block text-xs text-muted">{a.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {libMode ? (
          <LibraryResults query={query} onNavigate={onNavigate} />
        ) : (
        <div aria-live="polite">
        {!query && <Help onNavigate={onNavigate} />}
        {query && error && <p className="px-3 py-6 text-center text-sm text-red-700 dark:text-red-400">{error}</p>}
        {query && !error && result && (
          <>
            <p className="px-2 pb-2 text-sm text-muted">
              {busy ? `${tr("search.searching")} ` : ""}
              <span className="font-semibold text-ink tabular-nums">{shownTotal.toLocaleString()}</span>{" "}
              {narrowedBy
                ? tr(
                    shownTotal === 1
                      ? state.traditions.length === 1 ? "search.chosenVerseTrad" : "search.chosenVerseTrads"
                      : state.traditions.length === 1 ? "search.chosenVersesTrad" : "search.chosenVersesTrads",
                    { total: total.toLocaleString() },
                  )
                : everywhere
                ? total === 1
                  ? tr("search.verseAll")
                  : tr("search.versesAll")
                : sideOfWork(work) === "library"
                  ? total === 1
                    ? tr("search.passageBook")
                    : tr("search.passagesBook")
                  : total === 1
                    ? tr("search.verse")
                    : tr("search.verses")}
              {result.terms.some((t) => t.prefix) && result.forms.length > 0 && (
                <span className="block text-xs text-faint">
                  {tr("search.matching", { list: result.forms.slice(0, 12).join(", ") })}
                  {result.forms.length > 12 ? ` ${tr("search.more", { n: result.forms.length - 12 })}` : ""}
                </span>
              )}
            </p>
            {Object.keys(result.equivalents).length > 0 && (
              <div className="space-y-1 px-2 pb-2">
                {Object.entries(result.equivalents).map(([vid, list]) => (
                  <p key={vid} className="flex flex-wrap items-center gap-1 text-xs text-muted">
                    <span className="font-semibold">{getVersion(vid)?.abbr}</span> {tr("search.alsoSearched")}
                    {list.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setUi({ exclude: [...state.exclude, `${vid}:${w}`] })}
                        title={tr("search.leaveOut")}
                        dir="auto"
                        className="inline-flex min-h-7 items-center gap-1 rounded-full border border-line px-2 hover:border-faint"
                      >
                        {w} <CloseIcon width={10} height={10} />
                      </button>
                    ))}
                  </p>
                ))}
              </div>
            )}
            {state.exclude.length > 0 && (
              <button type="button" onClick={() => setUi({ exclude: [] })} className="mx-2 mb-2 text-xs text-accent hover:underline">
                {tr(state.exclude.length === 1 ? "search.restore.one" : "search.restore.other", { n: state.exclude.length })}
              </button>
            )}
            {total === 0 && (
              <p className="px-3 py-6 text-center text-sm text-faint">
                {tr(sideOfWork(work) === "library" ? "search.nonePassages" : "search.noneVerses", { words: tr(result.terms.length > 1 ? "search.allWords" : "search.thisWord"), where: tr(everywhere ? "search.inAnyText" : "search.inChosen") })} {tr("search.tryStar")} <em>{result.terms[0]?.word}*</em>){tr(everywhere ? "search.tryEnd" : "search.tryEndVersion")}
              </p>
            )}
            {chips.length > 1 || narrowedBy ? (
              <TraditionFilter chips={chips} total={groupedTotal(tree)} chosen={state.traditions} />
            ) : null}
            <ResultTree
              tree={filtered.shown}
              result={result}
              shown={state.allVersions && !everywhere ? selected : null}
              byTradition={everywhere}
              total={shownTotal}
              readerVersions={readerVersions}
              onNavigate={onNavigate}
            />
          </>
        )}
        {query && !result && !error && <p className="px-3 py-6 text-center text-sm text-faint">{tr("search.searching")}</p>}
        </div>
        )}
      </div>
    </div>
  );
}

/** Results across the Library's books: books with the chapters that contain every word. */
function LibraryResults({ query, onNavigate }: { query: string; onNavigate?: () => void }) {
  const tr = useT();
  const [got, setGot] = useState<{ q: string; result?: LibraryResult; error?: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    if (!query) return;
    let live = true;
    const t = setTimeout(() => {
      searchLibrary(query)
        .then((result) => live && setGot({ q: query, result }))
        .catch((e: Error) => live && setGot({ q: query, error: e.message }));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query]);
  if (!query)
    return (
      <div className="space-y-2 px-3 py-4 text-sm text-muted" aria-live="polite">
        <BrowseThemes onNavigate={onNavigate} />
        <p>{tr("search.libHelp")} <em>whale</em>, <em>lighthouse</em> {tr("search.or")} <em>dragon* gold</em>.</p>
        <p className="text-faint">{tr("search.libHelp2")}</p>
      </div>
    );
  const cur = got?.q === query ? got : null;
  if (!cur) return <p className="px-3 py-6 text-center text-sm text-faint" aria-live="polite">{tr("search.searchingLibrary")}</p>;
  if (cur.error) return <p className="px-3 py-6 text-center text-sm text-red-700 dark:text-red-400">{cur.error}</p>;
  const r = cur.result!;
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // opened in a new tab: this panel stays as it is
    setUi({ allBooks: false }); // the chapter's own matches show in the panel
    onNavigate?.();
  };
  return (
    <div aria-live="polite" className="space-y-2 px-1">
      {/* books by title or author first ("meditations", "plato"; user test Dec 23, H4) */}
      <BookMatches query={query} heading="Books by title or author" limit={5} onNavigate={onNavigate} />
      <p className="px-1 text-sm text-muted">
        {r.books.length ? (
          <>
            {tr("search.libIn")} <span className="font-semibold tabular-nums text-ink">{r.books.length.toLocaleString()}</span> {tr(r.books.length === 1 ? "search.book" : "search.books")} (
            {tr(r.chapters === 1 ? "search.chapters.one" : "search.chapters.other", { n: r.chapters.toLocaleString() })})
          </>
        ) : (
          tr("search.libNone")
        )}
        {r.skipped.length > 0 && (
          <span className="block text-xs text-faint">
            {tr("search.leftOut", { list: r.skipped.join(", ") })}
          </span>
        )}
      </p>
      <ul className="space-y-1.5">
        {r.books.slice(0, 200).map((b) => {
          const all = open === b.work;
          const shown = all ? b.chapters : b.chapters.slice(0, 12);
          return (
            <li key={b.work} className="rounded-lg border border-line p-2">
              <div className="flex items-baseline justify-between gap-2">
                <Link href={readHref({ work: b.work, book: b.book, chapter: b.chapters[0] }, DEFAULT_VERSIONS[b.work] ?? [])} onClick={go} className="min-w-0 font-medium text-accent hover:underline">
                  {b.title}
                </Link>
                <span className="shrink-0 text-xs tabular-nums text-faint">
                  {tr("search.chOf", { n: b.chapters.length, total: b.total })}
                </span>
              </div>
              {bookByline(b.work) && <p className="text-xs text-faint">{bookByline(b.work)}</p>}
              {b.total > 1 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {shown.map((c) => (
                    <Link
                      key={c}
                      href={readHref({ work: b.work, book: b.book, chapter: c }, DEFAULT_VERSIONS[b.work] ?? [])}
                      title={chapterTitle(findBook(b.work, b.book), c)}
                      onClick={go}
                      className="flex min-h-8 min-w-8 items-center justify-center rounded-md border border-line px-1.5 text-xs tabular-nums hover:border-accent hover:text-accent"
                    >
                      {c}
                    </Link>
                  ))}
                  {b.chapters.length > shown.length && (
                    <button type="button" onClick={() => setOpen(b.work)} className="min-h-8 px-1.5 text-xs text-accent hover:underline">
                      {tr("search.more", { n: b.chapters.length - shown.length })}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {r.books.length > 200 && <p className="px-1 text-xs text-faint">{tr("search.top200")}</p>}
    </div>
  );
}

function Toggle({ on, onChange, title, children }: { on: boolean; onChange: (v: boolean) => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={title}
      onClick={() => onChange(!on)}
      className={`min-h-9 rounded-full border px-2.5 text-xs ${on ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-faint"}`}
    >
      {on ? "✓ " : ""}
      {children}
    </button>
  );
}

/** "Browse by theme": themes are found by typing too, but an empty box shouldn't make people guess a word. */
function BrowseThemes({ onNavigate }: { onNavigate?: () => void }) {
  const tr = useT();
  return (
    <Link href="/themes" onClick={onNavigate} className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-line px-3 py-1.5 hover:border-faint">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-accent">{tr("search.browseThemes")}</span>
        <span className="block truncate text-xs text-faint">
          {tr(SITE_SIDE === "library" ? "search.browseLibrary" : "search.browseScriptures")}
        </span>
      </span>
      <ChevronRight width={16} height={16} className="shrink-0 text-faint" />
    </Link>
  );
}

/**
 * All texts: the tradition chips. On a phone one row that scrolls sideways, faded at the right edge while more chips
 * are off-screen; from md up they wrap onto several lines (desktop test, Dec 23: the hidden scrollbar left a mouse
 * user only ~3 of 17 traditions). "All"
 * first, its count the sum of the grouped hits. Several can be chosen; the choice lives in memory (search-store) for
 * as long as the page is open, and is not saved.
 */
function TraditionFilter({ chips, total, chosen }: { chips: ReturnType<typeof traditionChips>; total: number; chosen: string[] }) {
  const tr = useT();
  const chip = (on: boolean) =>
    `flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs ${on ? "border-accent bg-accent-soft font-medium text-accent" : "border-line text-muted hover:border-faint"}`;
  // More chips off to the right (phones only: from md up they wrap, so nothing overflows)
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [chips.length]);
  return (
    <div
      ref={row}
      role="group"
      aria-label={tr("search.showTraditions")}
      className={`-mx-1 mb-2 flex gap-1 overflow-x-auto px-2 pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden ${more ? "[mask-image:linear-gradient(to_right,black_80%,transparent)]" : ""}`}
    >
      <button type="button" aria-pressed={!chosen.length} onClick={() => setUi({ traditions: toggleTradition(chosen, null) })} className={chip(!chosen.length)}>
        {tr("search.all")} <span className="tabular-nums opacity-75">{total.toLocaleString()}</span>
      </button>
      {chips.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.on} onClick={() => setUi({ traditions: toggleTradition(chosen, c.id) })} className={chip(c.on)}>
          <span data-trad={c.id} aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--tc, var(--faint))" }} />
          <span className="whitespace-nowrap">{c.name}</span>
          <span className="tabular-nums opacity-75">{c.count.toLocaleString()}</span>
        </button>
      ))}
    </div>
  );
}

function Help({ onNavigate }: { onNavigate?: () => void }) {
  const tr = useT();
  return (
    <div className="space-y-2 px-3 py-4 text-sm text-muted">
      <BrowseThemes onNavigate={onNavigate} />
      <p>{tr("search.help")} <em>{tr("search.helpExample")}</em>).</p>
      <ul className="list-disc space-y-1 pl-5 text-faint">
        <li>
          {tr("search.helpSeveral")} <em>{tr("search.helpAll")}</em> {tr("search.helpOfThem")} <em>light darkness</em>
        </li>
        <li>
          {tr("search.helpStar")} <em>bless*</em>
        </li>
        <li>{tr("search.helpCase")}</li>
        <li>{tr("search.helpDouble")}</li>
      </ul>
    </div>
  );
}

function VersionFilter({ work, selected, perVersion }: { work: string; selected: string[]; perVersion?: Record<string, number> }) {
  const tr = useT();
  // AI gap fillers (row AX) only appear inside the column they fill, never as a version to search on its own.
  const all = catalog.versions.filter((v) => v.work === work && !v.fillsGap);
  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    if (next.length) setUi({ versions: next });
  };
  // Close the version list when clicking anywhere else.
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = details.current;
    const onDown = (e: PointerEvent) => {
      const d = details.current;
      if (d?.open && !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      if (el) el.open = false; // (closed with the panel, not open again next time)
    };
  }, []);
  // The list opens under "+ Versions" but is moved left as far as needed to stay on screen (the button is often
  // near the right edge of the panel).
  const [shift, setShift] = useState(0);
  const place = () => {
    const d = details.current;
    if (!d?.open) return;
    const box = d.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; // (the app's Zoom)
    const width = Math.min(16 * rem, window.innerWidth - 16);
    setShift(Math.max(8 - box.left, Math.min(0, window.innerWidth - 8 - (box.left + width))));
  };
  const byLang = new Map<string, typeof all>();
  all.forEach((v) => (byLang.get(v.language) ?? byLang.set(v.language, []).get(v.language)!).push(v));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="pr-1 text-xs text-faint">{tr("search.inColon")}</span>
        {selected.map((id) => {
          const v = getVersion(id);
          if (!v) return null;
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              aria-label={tr("search.stopSearching", { abbr: v.abbr })}
              title={tr("search.tapToRemove", { name: v.name })}
              className="flex min-h-9 items-center gap-1 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-accent"
            >
              {v.abbr}
              {perVersion && <span className="tabular-nums opacity-75">{perVersion[id] ?? 0}</span>}
              {selected.length > 1 && <CloseIcon width={12} height={12} />}
            </button>
          );
        })}
        <details ref={details} onToggle={place} className="group relative">
          <summary className="flex min-h-9 cursor-pointer list-none items-center rounded-full border border-line px-2.5 text-xs text-muted hover:border-faint">
            {tr("search.addVersions")}
          </summary>
          <div
            style={{ left: shift }}
            className="absolute z-20 mt-1 max-h-72 w-64 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-line bg-panel p-2 shadow-xl"
          >
            {[...byLang.entries()].map(([lang, list]) => (
              <div key={lang} className="py-1">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-faint">{getLanguage(lang).name}</p>
                {list.map((v) => (
                  <label key={v.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-raised">
                    <input
                      type="checkbox"
                      checked={selected.includes(v.id)}
                      onChange={() => toggle(v.id)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    <span className="shrink-0 whitespace-nowrap font-medium">{v.abbr}</span>
                    <span className="truncate text-faint">{v.name}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}

/* ---------- grouping ---------- */

type BookGroup = { entry: BookEntry; hits: VerseHit[] };
type CollGroup = { id: string; name: string; books: BookGroup[]; count: number };
type RelGroup = { id: string; name: string; collections: CollGroup[]; count: number };

const verseNum = (v: string) => parseInt(v, 10);

/** Hits under religion > collection > book: of one work, or (work = null) of every work, by each hit's own work. */
function groupHits(work: string | null, hits: VerseHit[]): RelGroup[] {
  const byBook = new Map<string, VerseHit[]>();
  for (const h of hits) {
    const k = `${h.work ?? work}/${h.book}`;
    (byBook.get(k) ?? byBook.set(k, []).get(k)!).push(h);
  }
  const rels: RelGroup[] = [];
  // A book on two shelves (1 Enoch: Apocrypha and the Ethiopian Orthodox canon) shows its hits once, under the first.
  const placed = new Set<string>();
  for (const r of catalog.religions) {
    const rel: RelGroup = { id: r.id, name: r.name, collections: [], count: 0 };
    for (const c of r.collections) {
      const coll: CollGroup = { id: `${r.id}/${c.id}`, name: c.name, books: [], count: 0 };
      for (const it of c.items) {
        if (work && it.work !== work) continue;
        const key = `${it.work}/${it.id}`;
        const list = byBook.get(key);
        const entry = list && findBook(it.work!, it.id);
        if (!list || !entry || placed.has(key)) continue;
        placed.add(key);
        list.sort((a, b) => a.chapter - b.chapter || verseNum(a.v) - verseNum(b.v) || a.v.localeCompare(b.v));
        coll.books.push({ entry, hits: list });
        coll.count += list.length;
      }
      if (coll.books.length) {
        rel.collections.push(coll);
        rel.count += coll.count;
      }
    }
    if (rel.collections.length) rels.push(rel);
  }
  return rels;
}

function ResultTree({
  tree,
  result,
  shown,
  total,
  readerVersions,
  byTradition,
  onNavigate,
}: {
  tree: RelGroup[];
  result: SearchResult;
  /** All versions to show under each verse (null = only the ones that matched). */
  shown: string[] | null;
  total: number;
  readerVersions: string[];
  /** All texts: start with one closed row per tradition (a colour dot, the name, the count) and a verse or two under it. */
  byTradition?: boolean;
  onNavigate?: () => void;
}) {
  const names = useBookLabel();
  // Few results: open every book. Many: books start closed (counts only).
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [prevTree, setPrevTree] = useState(tree);
  if (prevTree !== tree) {
    setPrevTree(tree);
    setToggled({});
  }
  const isOpen = (id: string, dflt: boolean) => toggled[id] ?? dflt;
  const toggle = (id: string, dflt: boolean) => setToggled((t) => ({ ...t, [id]: !isOpen(id, dflt) }));
  const openBooks = total <= 25;
  // All texts: every tradition starts closed (the long list was thousands of pixels deep), unless it is the only one.
  const relDefault = byTradition ? tree.length === 1 : true;

  return (
    <ul className="space-y-0.5">
      {tree.map((r) => (
        <li key={r.id}>
          <GroupButton open={isOpen(`r:${r.id}`, relDefault)} onClick={() => toggle(`r:${r.id}`, relDefault)} count={r.count} level={0} dot={byTradition ? r.id : undefined}>
            {r.name}
          </GroupButton>
          {byTradition && !isOpen(`r:${r.id}`, relDefault) && r.collections[0]?.books[0] && (
            // a taste of what is inside: its first verse, one version, two lines (two full verses per tradition still
            // left Judaism far down the list on a phone)
            <LazyMount>
              <div className="[&_p:not(:first-child)]:hidden [&_p]:line-clamp-2">
              <BookHits
                group={{ entry: r.collections[0].books[0].entry, hits: r.collections[0].books[0].hits.slice(0, 1) }}
                result={result}
                showVersions={shown}
                readerVersions={readerVersions}
                onNavigate={onNavigate}
              />
              </div>
            </LazyMount>
          )}
          {isOpen(`r:${r.id}`, relDefault) && (
            <ul className="space-y-0.5 pl-3">
              {r.collections.map((c) => (
                <li key={c.id}>
                  <GroupButton open={isOpen(`c:${c.id}`, true)} onClick={() => toggle(`c:${c.id}`, true)} count={c.count} level={1}>
                    {names.section(c.id, c.name)}
                  </GroupButton>
                  {isOpen(`c:${c.id}`, true) && (
                    <ul className="space-y-0.5 pl-3">
                      {c.books.map((b) => {
                        const id = `b:${b.entry.work}/${b.entry.id}`;
                        const open = isOpen(id, openBooks);
                        return (
                          <li key={`${b.entry.work}/${b.entry.id}`}>
                            <GroupButton open={open} onClick={() => toggle(id, openBooks)} count={b.hits.length} level={2}>
                              {names.book(b.entry.work, b.entry.id, b.entry.name)}
                            </GroupButton>
                            {open && <BookHits group={b} result={result} showVersions={shown} readerVersions={readerVersions} onNavigate={onNavigate} />}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

function GroupButton({
  open,
  onClick,
  count,
  level,
  dot,
  children,
}: {
  open: boolean;
  onClick: () => void;
  count: number;
  level: number;
  /** A tradition's id: shows its colour dot (the accent-grey when the look has no tradition colours). */
  dot?: string;
  children: React.ReactNode;
}) {
  const Icon = open ? ChevronDown : ChevronRight;
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      className={`flex min-h-11 w-full items-center gap-1.5 rounded-lg px-2 text-left hover:bg-raised ${
        level === 0 ? "text-[15px] font-semibold" : level === 1 ? "text-sm font-medium" : "text-sm"
      }`}
    >
      <Icon width={16} height={16} className="shrink-0 text-faint" />
      {dot && <span data-trad={dot} aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: "var(--tc, var(--faint))" }} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="shrink-0 rounded-full bg-raised px-2 text-xs tabular-nums text-muted">{count.toLocaleString()}</span>
    </button>
  );
}

/**
 * Mounts its children only once near the screen (the samples under each tradition each load a book file: not all
 * at once). Without IntersectionObserver it just shows them.
 */
function LazyMount({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(typeof IntersectionObserver === "undefined");
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current;
    if (on || !node) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setOn(true), { rootMargin: "300px" });
    io.observe(node);
    return () => io.disconnect();
  }, [on]);
  return <div ref={el} className={on ? "" : "min-h-16"}>{on && children}</div>;
}

function BookHits({
  group,
  result,
  showVersions,
  readerVersions,
  onNavigate,
}: {
  group: BookGroup;
  result: SearchResult;
  showVersions: string[] | null;
  readerVersions: string[];
  onNavigate?: () => void;
}) {
  const tr = useT();
  const names = useBookLabel();
  const [shown, setShown] = useState(PAGE);
  const [files, setFiles] = useState<Record<string, BookFile | "error">>({});
  const { entry, hits } = group;
  const visible = hits.slice(0, shown);
  const linesFor = (h: VerseHit) => showVersions ?? h.versions;
  const needed = [...new Set(visible.flatMap(linesFor))].join(",");

  useEffect(() => {
    let live = true;
    for (const v of needed.split(",").filter(Boolean))
      fetchBook(entry.work!, v, entry.id)
        .then((f) => live && setFiles((s) => ({ ...s, [v]: f })))
        .catch(() => live && setFiles((s) => ({ ...s, [v]: "error" })));
    return () => {
      live = false;
    };
  }, [needed, entry.work, entry.id]);

  // Link with the versions being read, plus any matched version not among them.
  const own = readerVersions.filter((v) => getVersion(v)?.work === entry.work);
  const linkVersions = (h: VerseHit) => [...own, ...h.versions.filter((v) => !own.includes(v))];

  return (
    <div className="pb-2 pl-6 pr-1">
      <ol className="divide-y divide-line/60">
        {visible.map((h) => (
          <li key={`${h.chapter}:${h.v}`} className="py-2">
            <Link
              href={readHref({ work: entry.work!, book: entry.id, chapter: h.chapter }, linkVersions(h), h.v)}
              onClick={onNavigate}
              className="inline-flex min-h-8 items-center text-sm font-semibold text-accent hover:underline"
            >
              {names.item(entry).chapterName ?? names.item(entry).name} {h.chapter}:{h.v}
            </Link>
            <div className="space-y-1">
              {linesFor(h).map((vid) => {
                const v = getVersion(vid)!;
                const file = files[vid];
                const matched = h.versions.includes(vid);
                const terms = result.termsByVersion[vid] ?? result.terms;
                const verse = file && file !== "error" ? file.chapters[String(h.chapter)]?.verses.find((x) => x.v === h.v) : undefined;
                return (
                  <p key={vid} dir={v.dir} lang={v.language} className={`text-sm leading-relaxed ${matched ? "" : "text-muted"}`}>
                    {linesFor(h).length > 1 && (
                      <span dir="auto" className="mx-1.5 ms-0 text-[11px] font-semibold text-faint">
                        {v.abbr}
                      </span>
                    )}
                    {file === "error" ? (
                      <span className="text-faint">{tr("search.loadFailed")}</span>
                    ) : verse ? (
                      <span className="font-serif">
                        {markMatches(verse.t, terms).map((p, i) =>
                          p.hit ? (
                            <mark key={i} className="rounded-sm bg-accent-soft px-0.5 font-semibold text-accent">
                              {p.text}
                            </mark>
                          ) : (
                            <Fragment key={i}>{p.text}</Fragment>
                          ),
                        )}
                      </span>
                    ) : (
                      <span className="block h-4 w-3/4 animate-pulse rounded bg-line/70" aria-hidden />
                    )}
                  </p>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      {hits.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mt-1 min-h-11 w-full rounded-lg text-sm font-medium text-accent hover:bg-raised"
        >
          {tr("search.showMore", { n: (hits.length - shown).toLocaleString() })}
        </button>
      )}
    </div>
  );
}
