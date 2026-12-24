"use client";
/**
 * Interlinear (ROADMAP ST1): a verse word by word in the original language — Hebrew for the Old Testament,
 * Greek for the New — each word with its transliteration, an English gloss, its Strong's number and its grammar
 * in plain words; tap a word for its lexicon entry. Opened from a verse's menu ("Interlinear"); a panel in the
 * side dock (a sheet on a phone). Data: STEP Bible (Tyndale House, Cambridge; CC BY 4.0), built by
 * scripts/build-interlinear.mts and served from R2 by /api/interlinear (one chapter at a time).
 * A tapped word whose Word journey has places links to it (/word-journeys?w=…, Dec 23: docs/recs-study-lab-dec23.md
 * #2); which words have one is a small bit list (src/lib/journey-words.ts), so nothing more is downloaded to decide.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { chapterTitle, findBook, readHref } from "@/lib/catalog";
import { closePanel, openPanel } from "@/lib/ui-store";
import { setSnap } from "@/lib/snap-sheet";
import { noteDepth } from "@/lib/depth";
import { hasJourney, journeyHref } from "@/lib/journey-words";
import { SITE_SIDE } from "@/lib/site";
import { hasQuranWords } from "@/lib/quran-words";
import { INTERLINEAR_V } from "@/lib/interlinear-version";
import { QuranWordsBody, QuranWordsCredit } from "./quran-words-view";
import { PanelHeader } from "./panel-header";
import { NextIcon, PrevIcon } from "./icons";
import { SheetChevron } from "./snap-sheet";

export type InterRef = { work: string; book: string; chapter: number; verse: string };
type Word = [string, string, string, string, number];
type Lex = [string, string, string, string];

let current: InterRef | null = null;
const subs = new Set<() => void>();
export const useInterlinearRef = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => current,
    () => null,
  );
/** Show this verse in the Interlinear panel (and open it). */
export function showInterlinear(r: InterRef) {
  current = r;
  subs.forEach((l) => l());
  setSnap("interlinear", "open"); // (phone: asked for outright, so the sheet starts open; its peek bar is for after)
  openPanel("interlinear");
}
/**
 * What it covers: the Bible's 39 + 27 books (not the Apocrypha, which has no Hebrew/Greek tagging here), and the
 * Quran's glossed surahs once switched on (src/lib/quran-words.ts; the chapter is needed for those).
 */
export const hasInterlinear = (work: string, book: string, chapter?: number) =>
  (work === "bible" && findBook(work, book)?.collection.id !== undefined && ["ot", "nt"].includes(findBook(work, book)!.collection.id)) ||
  (work === "quran" && hasQuranWords(chapter));

const cache = new Map<string, Promise<unknown>>();
function get<T>(path: string): Promise<T | null> {
  let p = cache.get(path);
  if (!p) {
    // ?v (scripts/build-interlinear.mts): a new build's files are never mixed with last week's cached ones
    p = fetch(`/api/interlinear/${path}?v=${INTERLINEAR_V}`).then(
      (r) => (r.ok ? r.json() : null),
      () => null,
    );
    cache.set(path, p);
    // A failed load (offline, a network blip) isn't kept: the next look tries again.
    void p.then((d) => {
      if (d === null) cache.delete(path);
    });
  }
  return p as Promise<T | null>;
}
const lexShard = (strong: string) => `lex/${strong[0]}${Math.floor(parseInt(strong.slice(1, 5), 10) / 1000)}.json`;
/** One chapter's words, verse by verse (also the Study Lab drawer's loader). */
export const loadInterlinearChapter = (book: string, chapter: number) => get<Record<string, Word[]>>(`${book}/${chapter}.json`);
/** Concordance (ROADMAP ST2, scripts/build-concordance.mts): one shard per hundred Strong's numbers. */
const concShard = (strong: string) => `conc/${strong[0]}${Math.floor(parseInt(strong.slice(1, 5), 10) / 100)}.json`;
type Conc = { n: number; f: string[]; g: string[]; r: string[] };
const PAGE = 150;

/** Every verse where one original word occurs: how it's translated, then the places, each opening that verse here. */
function Concordance({ strong, word, translit, hebrew, onBack }: { strong: string; word: string; translit: string; hebrew: boolean; onBack: () => void }) {
  const [c, setC] = useState<{ strong: string; e: Conc | null | false } | null>(null);
  const [shown, setShown] = useState(PAGE);
  useEffect(() => {
    let live = true;
    void get<Record<string, Conc>>(concShard(strong)).then((shard) => {
      // shard null: couldn't load; entry missing: loaded, but no list for this word
      if (live) setC({ strong, e: shard ? (shard[strong] ?? shard[strong.slice(0, 5)] ?? false) : null });
    });
    return () => {
      live = false;
    };
  }, [strong]);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus(), []);
  const font = { fontFamily: hebrew ? "var(--font-hebrew)" : "var(--font-greek)" };
  const e = c?.strong === strong ? c.e : undefined;
  const glossCounts = useMemo(() => {
    if (!e) return [];
    const n = new Array<number>(e.g.length).fill(0);
    for (const x of e.r) n[+x.slice(x.lastIndexOf(" ") + 1)]++;
    return e.g.map((g, i) => ({ g, n: n[i] })).sort((a, b) => b.n - a.n);
  }, [e]);
  return (
    <div className="space-y-3">
      <button ref={back} type="button" onClick={onBack} className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-raised">
        <PrevIcon width={14} height={14} /> Back to the verse
      </button>
      <p>
        <span lang={hebrew ? "he" : "grc"} className="text-xl text-ink" style={font}>
          {word}
        </span>{" "}
        <span className="italic text-faint">{translit}</span> <span className="text-[11px] text-faint">Strong&rsquo;s {strong.replace(/^([HG])0*/, "$1")}</span>
      </p>
      {e === undefined ? (
        <p role="status" className="animate-pulse text-muted">
          Loading…
        </p>
      ) : e === null ? (
        <p className="text-muted">Couldn&rsquo;t load the places for this word. Check the connection and try again.</p>
      ) : e === false ? (
        <p className="text-muted">There&rsquo;s no list of places for this word yet.</p>
      ) : (
        <>
          <p className="text-muted">
            Used in {e.n.toLocaleString()} verse{e.n === 1 ? "" : "s"} of the {strong[0] === "H" ? "Old" : "New"} Testament.
          </p>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">Translated as</h3>
            <p className="text-xs leading-relaxed text-muted">
              {glossCounts.slice(0, 12).map((x, i) => (
                <span key={x.g}>
                  {i > 0 && " · "}
                  {x.g} <span className="text-faint">({x.n})</span>
                </span>
              ))}
              {glossCounts.length > 12 && <span className="text-faint"> · and {glossCounts.length - 12} more</span>}
            </p>
          </div>
          <ol className="divide-y divide-line rounded-xl border border-line">
            {e.r.slice(0, shown).map((x) => {
              const [book, cv, fi, gi] = x.split(" ");
              const [ch, v] = cv.split(":");
              const name = findBook("bible", book)?.name ?? book;
              return (
                <li key={x}>
                  <button
                    type="button"
                    onClick={() => {
                      onBack();
                      showInterlinear({ work: "bible", book, chapter: parseInt(ch, 10), verse: v });
                    }}
                    className="flex w-full min-h-10 items-baseline gap-2 px-3 py-1.5 text-left hover:bg-raised"
                  >
                    <span className="w-32 shrink-0 text-xs text-ink">
                      {name} {ch}
                      {v === "0" ? " (title)" : `:${v}`}
                    </span>
                    <span lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="text-sm text-ink" style={font}>
                      {e.f[+fi]}
                    </span>
                    <span className="truncate text-xs text-muted">{e.g[+gi]}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {shown < e.r.length && (
            <button type="button" onClick={() => setShown(shown + PAGE)} className="min-h-9 text-xs text-accent underline-offset-2 hover:underline">
              Show more ({(e.r.length - shown).toLocaleString()} left)
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** `phone`: the docked two-position sheet (snap-sheet.tsx), where `peek` is its low title bar. */
export function InterlinearPanel({ phone = false, peek = false, onToggle }: { phone?: boolean; peek?: boolean; onToggle?: () => void } = {}) {
  const r = useInterlinearRef();
  const [data, setData] = useState<{ key: string; verses: Record<string, Word[]> | null; grammar: string[] } | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [lex, setLex] = useState<{ strong: string; e: Lex | null } | null>(null);
  const [conc, setConc] = useState<{ strong: string; word: string; translit: string } | null>(null);
  const key = r ? `${r.book}/${r.chapter}` : "";

  const quran = r?.work === "quran";
  useEffect(() => {
    if (!r || r.work === "quran") return; // the Quran's words load in QuranWordsBody
    let live = true;
    void Promise.all([get<Record<string, Word[]>>(`${r.book}/${r.chapter}.json`), get<string[]>("grammar.json")]).then(([verses, grammar]) => {
      if (live) setData({ key, verses, grammar: grammar ?? [] });
    });
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const words = data?.key === key ? data.verses?.[r?.verse ?? ""] : undefined;
  const w = pick !== null && words ? words[pick] : null;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new verse: no word picked yet
    setPick(null);
    setConc(null);
  }, [key, r?.verse]);
  // (Dec 23, depth.ts) a word tapped in a verse's original words: that verse counts once for experience, ever
  const wordVerse = w && r ? `${r.work}/${r.book}/${r.chapter}:${r.verse}` : "";
  useEffect(() => {
    if (wordVerse) noteDepth("words", wordVerse);
  }, [wordVerse]);
  useEffect(() => {
    if (!w || !/^[HG]\d{4}/.test(w[3])) return;
    let live = true;
    const strong = w[3];
    void get<Record<string, Lex>>(lexShard(strong)).then((shard) => {
      if (live) setLex({ strong, e: shard?.[strong] ?? shard?.[strong.slice(0, 5)] ?? null });
    });
    return () => {
      live = false;
    };
  }, [w]);

  // A tapped word's card can sit below the fold of a tall word grid: bring it into view (nearest = no jump if it's visible).
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!w) return;
    const id = requestAnimationFrame(() => card.current?.scrollIntoView({ block: "nearest", behavior: "auto" }));
    return () => cancelAnimationFrame(id);
  }, [w, lex]);

  const entry = r ? findBook(r.work, r.book) : undefined;
  const hebrew = entry?.collection.id === "ot";
  const verseKeys = data?.key === key && data.verses ? Object.keys(data.verses).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)) : [];
  const at = r ? verseKeys.indexOf(r.verse) : -1;
  const go = (d: number) => {
    const v = verseKeys[at + d];
    if (r && v) showInterlinear({ ...r, verse: v });
  };
  const label = r ? `${chapterTitle(entry, r.chapter)}${r.verse === "0" ? " (title)" : `:${r.verse}`}` : "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader
        icon={<span className="font-serif text-base leading-none" aria-hidden>{quran ? "ع" : "א"}</span>}
        // Phone: "Original words · John 3:16" (what the verse menu calls it), or a prompt until a verse is picked.
        title={phone ? (peek && !r ? "Tap a verse, then Original words" : "Original words") : "Interlinear"}
        extra={label || undefined}
        action={phone && onToggle ? <SheetChevron peek={peek} onToggle={onToggle} noun="original words" /> : undefined}
        onClose={() => closePanel("interlinear")}
        closeLabel="Close Interlinear"
        className={phone ? "pt-3" : ""}
      />
      <div data-sheet-list className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3 text-sm">
        {!r ? (
          <p className="text-muted">Tap a verse of the Bible, then &ldquo;Interlinear&rdquo;, to see it word by word in Hebrew or Greek.</p>
        ) : quran && hasInterlinear(r.work, r.book, r.chapter) ? (
          <QuranWordsBody chapter={r.chapter} verse={r.verse} go={(v) => showInterlinear({ ...r, verse: v })} />
        ) : !hasInterlinear(r.work, r.book, r.chapter) ? (
          <p className="text-muted">The interlinear covers the Old Testament (Hebrew) and the New Testament (Greek).</p>
        ) : data?.key !== key ? (
          <p role="status" className="animate-pulse text-muted">
            Loading…
          </p>
        ) : !data.verses ? (
          <p className="text-muted">Couldn&rsquo;t load the words for this chapter. Check the connection, then tap the verse&rsquo;s Interlinear again.</p>
        ) : conc ? (
          <Concordance strong={conc.strong} word={conc.word} translit={conc.translit} hebrew={conc.strong[0] === "H"} onBack={() => setConc(null)} />
        ) : !words ? (
          <p className="text-muted">No original-language words for this verse (some verses are numbered differently in Hebrew).</p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <button type="button" disabled={at <= 0} onClick={() => go(-1)} className="flex min-h-9 items-center gap-1 rounded-lg px-2 hover:bg-raised disabled:opacity-40" aria-label="Previous verse">
                <PrevIcon width={14} height={14} /> Verse
              </button>
              <span>
                {hebrew ? "Hebrew, read right to left" : "Greek"} · {words.length} words · tap one
              </span>
              <button type="button" disabled={at < 0 || at >= verseKeys.length - 1} onClick={() => go(1)} className="flex min-h-9 items-center gap-1 rounded-lg px-2 hover:bg-raised disabled:opacity-40" aria-label="Next verse">
                Verse <NextIcon width={14} height={14} />
              </button>
            </div>
            <ol dir={hebrew ? "rtl" : "ltr"} className="flex flex-wrap gap-1.5">
              {words.map((x, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => setPick(pick === i ? null : i)}
                    aria-pressed={pick === i}
                    className={`flex min-w-16 flex-col items-center rounded-lg border px-2 py-1.5 text-center ${pick === i ? "border-accent bg-accent-soft" : "border-line bg-raised/40 hover:border-faint"}`}
                  >
                    <span lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="text-lg leading-snug text-ink" style={{ fontFamily: hebrew ? "var(--font-hebrew)" : "var(--font-greek)" }}>
                      {x[0]}
                    </span>
                    <span dir="ltr" className="text-[11px] italic text-faint">
                      {x[1]}
                    </span>
                    <span dir="ltr" className="text-xs text-muted">
                      {x[2]}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            {w && (
              <div ref={card} className="scroll-mb-3 space-y-1.5 rounded-xl border border-line bg-panel px-3 py-2.5" aria-live="polite">
                <p>
                  <span lang={hebrew ? "he" : "grc"} className="text-xl text-ink" style={{ fontFamily: hebrew ? "var(--font-hebrew)" : "var(--font-greek)" }}>
                    {w[0]}
                  </span>{" "}
                  <span className="italic text-faint">{w[1]}</span> <span className="text-muted">&ldquo;{w[2]}&rdquo;</span>
                </p>
                {data.grammar[w[4]] && (
                  <p className="text-xs text-muted">
                    <span className="font-semibold text-faint">Grammar:</span> {data.grammar[w[4]]}
                  </p>
                )}
                {lex?.strong === w[3] && lex.e && (
                  <div className="space-y-1 border-t border-line pt-1.5">
                    <p>
                      <span className="text-xs font-semibold text-faint">Dictionary form:</span>{" "}
                      <span lang={hebrew ? "he" : "grc"} className="text-base text-ink" style={{ fontFamily: hebrew ? "var(--font-hebrew)" : "var(--font-greek)" }}>
                        {lex.e[0]}
                      </span>{" "}
                      <span className="italic text-faint">{lex.e[1]}</span> · {lex.e[2]}
                    </p>
                    {lex.e[3] && <p className="text-xs leading-relaxed text-muted">{lex.e[3]}</p>}
                  </div>
                )}
                <p className="text-[11px] text-faint">Strong&rsquo;s {w[3].replace(/^([HG])0*/, "$1")}</p>
                <div className="flex flex-wrap items-center gap-x-4">
                  {/^[HG]\d{4}/.test(w[3]) && !(w[3][0] === "H" && parseInt(w[3].slice(1, 5), 10) >= 9000) && (
                    <button
                      type="button"
                      onClick={() => setConc({ strong: /^[HG]\d{4}[A-Z]?/.exec(w[3])![0], word: lex?.strong === w[3] && lex.e ? lex.e[0] : w[0], translit: lex?.strong === w[3] && lex.e ? lex.e[1] : w[1] })}
                      className="min-h-9 text-xs text-accent underline-offset-2 hover:underline"
                    >
                      Every verse that uses this word
                    </button>
                  )}
                  {SITE_SIDE === "scriptures" && hasJourney(w[3]) && (
                    <Link
                      href={journeyHref(w[3])}
                      className="inline-flex min-h-9 items-center text-xs text-accent underline-offset-2 hover:underline"
                      title="Word journeys (Study lab): this word through the whole Old or New Testament, its meanings and how the KJV puts it"
                    >
                      Follow this word (Word journeys) →
                    </Link>
                  )}
                </div>
              </div>
            )}
            {r && (
              <Link href={readHref({ work: r.work, book: r.book, chapter: r.chapter }, undefined, r.verse)} className="inline-block text-xs text-accent underline-offset-2 hover:underline">
                Go to this verse in the reader
              </Link>
            )}
          </>
        )}
      </div>
      {/* One line; the full credit opens on tap (it took a third of a phone sheet) */}
      {/* the Quran's credit only where its words show; the STEP credit only for the Bible */}
      {quran ? (r && hasInterlinear(r.work, r.book, r.chapter) ? <QuranWordsCredit /> : null) : <details className="shrink-0 border-t border-line px-3 py-1.5 text-[11px] leading-snug text-faint">
        <summary className="cursor-pointer list-none">
          Data: STEPBible.org, Tyndale House, CC BY 4.0 <span className="underline underline-offset-2">Details</span>
        </summary>
        <p className="pt-1">
          Hebrew (Leningrad Codex) and Greek (the words of the Textus Receptus behind the KJV) adapted from{" "}
          <a href="https://www.stepbible.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            STEPBible.org
          </a>{" "}
          data by Tyndale House, Cambridge (TAHOT, TAGNT, TBESH, TBESG, TEHMC, TEGMC), under{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            CC BY 4.0
          </a>
          ; definitions shortened.
        </p>
      </details>}
    </div>
  );
}
