"use client";
/**
 * Word journeys (study lab): pick one Hebrew or Greek word (a Strong's number) and follow it through the Old or New
 * Testament: its lexicon card and letter value, a bead for each book in canonical order (point at one for its count,
 * click it for that book's verses), and every verse it's in. Opening a verse loads just that verse's KJV text and the
 * original, word by word, with the word lit in both; the KJV's own Strong's tags say which English word stands for it.
 * Data: STEP Bible (lib/word-journeys.ts), the KJV's Strong's tags and Strong's dictionary (lib/strongs.ts).
 *
 * Study lab v3 (my brother reopened hub be41a263, "complete update and refresh on word journeys"; on the lab: "very
 * blocky", "boxy, clunky", "a lot of scrolling", "more artistic/flowy", "better use of desktop screen space"; plan in
 * docs/study-lab-design-v3.md 5.3): on ToolShell. It opens on a real word, chesed, instead of an empty picker.
 *   The journey   a golden thread through the testament's books, one bead per book sized by its verses (lib/word-thread.ts)
 *   Verses        every place, in ItemBrowser pages grouped by book (a bead opens its book here)
 *   Pick a word   themes as a rail, words as chips with the English first ("loyal love · chesed"), and search
 *   Across        one idea in several traditions' words, as columns across the width (word-motifs.tsx)
 * The word card (script, transliteration, meaning, the KJV's renderings, letter value, family) is the side panel from
 * 1280px, and sits at the top of the journey below that.
 *
 * Addresses (lib/word-journeys.ts readJourneyAddress): ?w=H2617 opens that word (the reader's Interlinear, the Study
 * Lab drawer and the lab's other tools link this way); ?m=mercy opens that idea across traditions; ?view=across (the old
 * tab) goes there; ?g=psa / ?p=2 the verse list's book and page. A shared address opens the page as it was.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { noteLab } from "@/lib/lab-badges";
import { hasJourney } from "@/lib/journey-words";
import { LabPage } from "./lab-page";
import { askAboutVerse, openAi } from "@/lib/ai-chat";
import { chapterTitle, findBook, readHref } from "@/lib/catalog";
import { lettersOf, valueOf } from "@/lib/letter-values";
import { lexicon, loadTags, spans, type LexEntry, type Tag } from "@/lib/strongs";
import { ADV } from "@/lib/mode";
import { ALL, type ListGroup } from "@/lib/lab-list";
import { ItemBrowser, type BrowserState } from "./lab/item-browser";
import { FlowSection, Reveal, ToolShell, type StartStep } from "./lab/tool-shell";
import { RAIL_ITEM, railItemState } from "./landing-bits";
import {
  childrenOf,
  counterpartOf,
  DEFAULT_WORD,
  derivParts,
  interChapter,
  keyOf,
  kjvBook,
  loadWord,
  MOTIF_LIST,
  normStrong,
  NT_BOOKS,
  NT_GROUPS,
  OT_BOOKS,
  OT_GROUPS,
  placesOf,
  readJourneyAddress,
  searchWords,
  shownTranslit,
  STARTERS,
  DIVINE_NAME,
  MOTIF_OF,
  shortStrong,
  THEMES,
  writeJourneyAddress,
  type BookText,
  type Found,
  type IWord,
  type Kin,
  type Place,
  type Sense,
} from "@/lib/word-journeys";
import { beadRadius, threadCell, threadPath, threadShape } from "@/lib/word-thread";
import { KJV_TOP } from "@/lib/word-journeys-kjv";
import { WordMotifs } from "./word-motifs";

/** Verses a page in the list (a phone: 10). */
const PAGE = 20;
const PHONE_PAGE = 10;
const fontOf = (hebrew: boolean) => ({ fontFamily: hebrew ? "var(--font-hebrew), 'SBL Hebrew', serif" : "var(--font-greek), var(--font-serif)" });
const bookName = (id: string) => findBook("bible", id)?.name ?? id;
const placeTitle = (p: Place) => `${chapterTitle(findBook("bible", p.book), p.ch, p.book)}${p.v === "0" ? " (title)" : `:${p.v}`}`;
/** "H0430" / "H430" / "H430a" → "H430": how the KJV's tags write a number. */
const plainNum = (n: string) => n.replace(/^([HG])0*(\d+).*$/, "$1$2");
/** The KJV puts a psalm's title in verse 1; the interlinear calls it verse 0. */
const kjvVerse = (v: string) => (v === "0" ? "1" : v);
const placeId = (p: Place) => `${p.book} ${p.ch}:${p.v}`;
const domId = (p: Place) => `${p.book}-${p.ch}-${p.v}`;
const hrefOf = (base: string) => `/word-journeys?w=${shortStrong(base)}`;
/** The KJV count: overall, the top word per book ("mercy (12)"), and the words in each verse. */
type Tally = { done: number; of: number; words: [string, number][]; none: number; byBook: Record<string, string>; byPlace: Record<string, string[]> };

const LINK_BTN = "inline-flex min-h-11 items-center text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent";
const CHIP = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none";

/** A media query's answer, false on the server and at hydration (then the browser's own). */
function useMedia(q: string) {
  return useSyncExternalStore(
    (changed) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => window.matchMedia(q).matches,
    () => false,
  );
}
/** A screen wide enough for the side panel (the same 1280px as ToolShell's third column). */
const useWide = () => useMedia("(min-width: 1280px)");
/** A phone (under 640px): 10 verses a page instead of 20, the list's options folded. */
const usePhone = () => useMedia("(max-width: 639px)");
const smooth = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
/** A plain left click on a link we handle in place (a new tab or window: the address does it). */
const inPlace = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/* ---------------- the word's data ---------------- */

type Word = { base: string; senses: Sense[] | null | undefined; dict: LexEntry | null; kids: Kin[] | null };
const blank = (base: string): Word => ({ base, senses: undefined, dict: null, kids: null });

/** The lexicon entries and places, Strong's dictionary line and the words built from it, for one number. */
function useWord(base: string, attempt: number): Word {
  const [w, setW] = useState<Word>(() => blank(base));
  useEffect(() => {
    let live = true;
    const put = (part: Partial<Word>) => live && setW((x) => ({ ...(x.base === base ? x : blank(base)), ...part }));
    void loadWord(base).then((senses) => put({ senses }));
    void lexicon(plainNum(base)).then((dict) => put({ dict }));
    void childrenOf(base).then((kids) => put({ kids }));
    return () => {
      live = false;
    };
  }, [base, attempt]);
  return w.base === base ? w : blank(base);
}

/* ---------------- picking a word ---------------- */

function Picker({ current, onPick }: { current: string; onPick: (base: string) => void }) {
  const [q, setQ] = useState("");
  const [lang, setLang] = useState<"both" | "H" | "G">("both");
  const [res, setRes] = useState<{ key: string; list: Found[] | null } | null>(null);
  const direct = normStrong(q);
  const want = q.trim().length >= 2 && !direct ? `${lang}|${q.trim().toLowerCase()}` : "";

  useEffect(() => {
    if (!want) return;
    let live = true;
    const t = setTimeout(() => {
      const langs: ("H" | "G")[] = lang === "both" ? ["H", "G"] : [lang];
      searchWords(q, langs).then(
        (list) => live && setRes({ key: want, list }),
        () => live && setRes({ key: want, list: null }),
      );
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [want]); // eslint-disable-line react-hooks/exhaustive-deps

  const found = res?.key === want ? res.list : undefined;
  const [theme, setTheme] = useState(() => THEMES.find((t) => t.words.some((w) => w.id === current))?.id ?? THEMES[0].id);
  const words = (THEMES.find((t) => t.id === theme) ?? THEMES[0]).words;
  return (
    <div className="space-y-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8 lg:space-y-0">
      <nav aria-label="Themes" className="-mx-4 px-4 lg:mx-0 lg:px-0">
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible">
          {THEMES.map((t) => (
            <li key={t.id} className="shrink-0 lg:shrink">
              <button type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)} className={`${RAIL_ITEM} ${railItemState(theme === t.id)}`}>
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <span className="text-xs tabular-nums text-faint">{t.words.length}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 space-y-6">
        <ul aria-label={`Words: ${(THEMES.find((t) => t.id === theme) ?? THEMES[0]).name}`} className="flex flex-wrap gap-2">
          {words.map((s) => {
            const on = current === s.id;
            return (
              <li key={s.id}>
                <Link
                  href={hrefOf(s.id)}
                  prefetch={false}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  onClick={(e) => {
                    if (!inPlace(e)) return;
                    e.preventDefault();
                    onPick(s.id);
                  }}
                  className={`${CHIP} ${on ? "border-accent bg-accent text-accent-ink" : "border-line text-ink hover:border-accent hover:bg-panel"}`}
                >
                  <span>{s.hint}</span>
                  <span aria-hidden className={on ? "" : "text-faint"}>
                    ·
                  </span>
                  <span className={`italic ${on ? "" : "text-muted"}`}>{s.name}</span>
                  <span className={`text-[10px] uppercase tracking-wide ${on ? "" : "text-faint"}`}>{s.id[0] === "H" ? "Heb" : "Gk"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="space-y-2">
          <label htmlFor="wj-search" className="block text-sm text-muted">
            Or search by sound, spelling, English meaning or Strong&rsquo;s number (like <em>hesed</em>, <em>love</em>, <em>ἀγάπη</em> or <em>G26</em>)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="wj-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && direct) onPick(direct);
              }}
              placeholder="Search words"
              autoComplete="off"
              className="min-h-11 min-w-0 flex-1 basis-56 rounded-full border border-line bg-panel px-4 text-ink outline-none placeholder:text-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent"
            />
            <div role="group" aria-label="Which language" className="flex gap-1">
              {(
                [
                  ["both", "Both"],
                  ["H", "Hebrew"],
                  ["G", "Greek"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={lang === id}
                  onClick={() => setLang(id)}
                  className={`min-h-11 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${lang === id ? "bg-accent-soft font-medium text-ink" : "text-muted hover:bg-panel hover:text-ink"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {direct ? (
            <button type="button" onClick={() => onPick(direct)} className={LINK_BTN}>
              Follow Strong&rsquo;s {shortStrong(direct)} →
            </button>
          ) : want && found === undefined ? (
            <p role="status" className="animate-pulse text-sm text-muted">
              Loading words…
            </p>
          ) : want && found === null ? (
            <p className="text-sm text-muted">Couldn&rsquo;t load the word list. Check the connection and try again.</p>
          ) : want && found && !found.length ? (
            <p className="text-sm text-muted">No words found for that. Try another spelling or an English word.</p>
          ) : want && found ? (
            <ul className="max-h-96 overflow-y-auto">
              {found.map((f) => (
                <li key={f.base}>
                  <button type="button" onClick={() => onPick(f.base)} className="flex min-h-11 w-full items-baseline gap-2 rounded-xl px-3 py-1.5 text-left outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent">
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{f.glosses.slice(0, 3).join(" · ")}</span>
                    <span lang={f.base[0] === "H" ? "he" : "grc"} className="shrink-0 text-lg text-ink" style={fontOf(f.base[0] === "H")}>
                      {f.lemma}
                    </span>
                    <span className="shrink-0 text-sm italic text-muted">{shownTranslit(f.base, f.translit)}</span>
                    <span className="shrink-0 text-[11px] text-faint">
                      {shortStrong(f.base)} · {f.verses.toLocaleString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ---------------- one verse, opened ---------------- */

type Detail = { kjv: string | null; tags: Tag[] | null; words: IWord[] | null };

function PlaceDetail({ p, base, hebrew, onText }: { p: Place; base: string; hebrew: boolean; onText: (book: string, t: BookText) => void }) {
  const [d, setD] = useState<Detail | null | false>(null);
  useEffect(() => {
    let live = true;
    const v = kjvVerse(p.v);
    void Promise.all([kjvBook(p.book), loadTags("kjv", p.book), interChapter(p.book, p.ch)]).then(([text, tags, inter]) => {
      if (!live) return;
      if (!text && !inter) return setD(false);
      if (text) onText(p.book, text);
      const kjv = text?.chapters[String(p.ch)]?.verses.find((x) => x.v === v)?.t ?? null;
      setD({ kjv, tags: tags?.[`${p.ch}:${v}`] ?? null, words: inter?.[p.v] ?? null });
    });
    return () => {
      live = false;
    };
  }, [p.book, p.ch, p.v, onText]);

  const num = plainNum(base);
  const parts = useMemo(() => {
    if (!d || !d.kjv) return null;
    const lit = d.tags ? spans(d.kjv, d.tags).filter((s) => s.nums.some((n) => plainNum(n) === num)) : [];
    const out: { t: string; on: boolean }[] = [];
    let at = 0;
    for (const s of lit) {
      if (s.start < at) continue;
      if (s.start > at) out.push({ t: d.kjv.slice(at, s.start), on: false });
      out.push({ t: d.kjv.slice(s.start, s.end), on: true });
      at = s.end;
    }
    if (at < d.kjv.length) out.push({ t: d.kjv.slice(at), on: false });
    return out;
  }, [d, num]);

  if (d === null)
    return (
      <p role="status" className="animate-pulse py-2 text-sm text-muted">
        Loading the verse…
      </p>
    );
  if (d === false) return <p className="py-2 text-sm text-muted">Couldn&rsquo;t load this verse. Check the connection and try again.</p>;
  const kjvWords = parts ? parts.filter((x) => x.on).map((x) => x.t) : [];
  const mine = (w: IWord) => {
    const k = keyOf(w[3]);
    return !!k && k.slice(0, 5) === base;
  };
  const lit = d.words ? d.words.filter(mine) : [];
  const ref = { work: "bible", book: p.book, chapter: p.ch };
  return (
    <div className="space-y-3 py-2">
      {d.kjv && parts && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">KJV</p>
          <p className="font-serif leading-relaxed text-ink">
            {parts.map((x, i) =>
              x.on ? (
                <mark key={i} className="rounded bg-accent-soft px-0.5 font-semibold text-ink">
                  {x.t}
                </mark>
              ) : (
                <span key={i}>{x.t}</span>
              ),
            )}
          </p>
          <p className="mt-1 text-xs text-muted">
            {kjvWords.length ? (
              <>
                The KJV&rsquo;s word for it here: <strong className="text-ink">{kjvWords.join(", ")}</strong>
              </>
            ) : (
              "The KJV's tags don't mark a word for it in this verse (it may be part of a phrase, or left untranslated)."
            )}
          </p>
        </div>
      )}
      {d.words && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">{hebrew ? "Hebrew" : "Greek"}, word by word</p>
          <p lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="text-xl leading-loose text-ink" style={fontOf(hebrew)}>
            {d.words.map((w, i) => (
              <span key={i}>
                {i > 0 && !d.words![i - 1][0].endsWith("־") ? " " : ""}
                {mine(w) ? (
                  <mark className="rounded bg-accent-soft px-0.5 text-accent" title={`${shownTranslit(base, w[1])}: ${w[2]}`}>
                    {w[0]}
                  </mark>
                ) : (
                  w[0]
                )}
              </span>
            ))}
          </p>
          {lit.map((w, i) => (
            <p key={i} className="text-xs text-muted">
              <span lang={hebrew ? "he" : "grc"} className="text-sm text-ink" style={fontOf(hebrew)}>
                {w[0]}
              </span>{" "}
              <span className="italic">{shownTranslit(base, w[1])}</span>: {w[2]}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-x-5">
        <Link href={readHref(ref, ["kjv", hebrew ? "hebrew" : "greek"], kjvVerse(p.v))} className={LINK_BTN}>
          Read {chapterTitle(findBook("bible", p.book), p.ch, p.book)} →
        </Link>
        <button
          type="button"
          onClick={() =>
            askAboutVerse({
              reference: placeTitle(p),
              texts: [
                ...(d.kjv ? [{ abbr: "KJV", name: "King James Version", language: "English", text: d.kjv }] : []),
                ...(d.words
                  ? [
                      {
                        abbr: hebrew ? "Hebrew" : "Greek",
                        name: hebrew ? "Hebrew (STEP Bible's tagged Leningrad Codex)" : "Greek (STEP Bible's tagged Textus Receptus)",
                        language: hebrew ? "Hebrew" : "Greek",
                        text: d.words.map((w) => w[0]).join(" "),
                      },
                    ]
                  : []),
              ],
            })
          }
          className={LINK_BTN}
        >
          ✦ Ask AI about this verse
        </button>
      </div>
    </div>
  );
}

/* ---------------- the golden thread ---------------- */

type Group = { name: string; n: number };
const ROW_H = 64;

/**
 * One bead per book on a thread that winds across the width (lib/word-thread.ts). Pointing at a bead, or focusing it,
 * shows "Psalms: 127 verses" and more beside it; clicking (or tapping) it opens that book's verses. One tab stop: the
 * arrow keys, Home and End move along the books that have the word.
 */
function Thread({
  books,
  perBook,
  places,
  groups,
  book,
  onBook,
  topKjv,
}: {
  books: string[];
  perBook: number[];
  places: Place[];
  groups: Group[];
  book: string | null;
  onBook: (b: string) => void;
  topKjv?: Record<string, string>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const beads = useRef<(HTMLButtonElement | null)[]>([]);
  const [width, setWidth] = useState(0);
  const [tip, setTip] = useState(-1);
  const [cur, setCur] = useState(-1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const set = () => setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") {
      const raf = requestAnimationFrame(set);
      window.addEventListener("resize", set);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", set);
      };
    }
    // (an observer reports the size once when it starts, then on every change)
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = books.length;
  const w = width || 358;
  const { cols, rows } = threadShape(n, w);
  const cellW = w / cols;
  const rMax = Math.max(8, Math.min(17, Math.floor(cellW / 2) - 4));
  const max = Math.max(1, ...perBook);
  const total = places.length;
  const path = threadPath(n, cols);
  const firstOn = perBook.findIndex((x) => x > 0);
  const stop = cur >= 0 && cur < books.length ? cur : book && books.indexOf(book) >= 0 ? books.indexOf(book) : firstOn;
  // the section each book is in, and where each section starts (its name sits by its first bead)
  const starts: { name: string; at: number }[] = [];
  let acc = 0;
  for (const g of groups) {
    starts.push({ name: g.name, at: acc });
    acc += g.n;
  }
  const sectionOf = (i: number) => {
    let s = starts[0]?.name ?? "";
    for (const x of starts) if (i >= x.at) s = x.name;
    return s;
  };
  // (the arrows go through every book, those without the word too: they say "not in this book")
  const move = (from: number, step: number) => Math.min(n - 1, Math.max(0, from + step));
  const go = (i: number) => {
    setCur(i);
    setTip(i);
    beads.current[i]?.focus();
  };

  const tn = tip >= 0 ? perBook[tip] : 0;
  // the line under the thread: the bead pointed at or focused, else the book chosen (what a tap shows on a phone too)
  const caption = tip >= 0 ? tip : book && books.indexOf(book) >= 0 ? books.indexOf(book) : -1;
  const tc = tip >= 0 ? threadCell(tip, cols) : null;
  const first = tip >= 0 ? places.find((p) => p.book === books[tip]) : undefined;

  return (
    <div className="px-3 sm:px-4" onMouseLeave={() => setTip(-1)}>
    <div ref={box} className="relative">
      <div
        role="group"
        aria-label="The books, in order: one bead for each, sized by its verses"
        className="relative grid"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: `${ROW_H}px` }}
      >
        <svg
          aria-hidden
          className="lab-walk pointer-events-none absolute top-0 h-full"
          style={{ left: `${-Math.round((50 / cols) * 100) / 100}%`, width: `${Math.round(((cols + 1) / cols) * 10000) / 100}%` }}
          viewBox={`-0.5 0 ${cols + 1} ${rows}`}
          preserveAspectRatio="none"
        >
          <path d={path} fill="none" stroke="var(--accent)" strokeOpacity={0.18} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {starts.map((s, si) => {
          if (s.at >= n) return null;
          const c = threadCell(s.at, cols);
          return (
            <span
              key={s.name}
              aria-hidden
              className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] text-faint"
              style={{ left: `${Math.round(((c.col + 0.5) / cols) * 10000) / 100}%`, top: c.row * ROW_H + (si % 2 ? ROW_H - 13 : 0) }}
            >
              {s.name}
            </span>
          );
        })}
        {books.map((id, i) => {
          const c = threadCell(i, cols);
          const k = perBook[i];
          const sel = book === id;
          const r = k ? beadRadius(k, max, 4, rMax) : 2.5;
          const dim = !!book && !sel;
          return (
            <button
              key={id}
              ref={(el) => {
                beads.current[i] = el;
              }}
              type="button"
              aria-disabled={k ? undefined : true}
              tabIndex={i === stop ? 0 : -1}
              aria-pressed={sel}
              aria-label={`${bookName(id)} (${sectionOf(i)}): ${k ? `${k} verse${k === 1 ? "" : "s"}` : "not in this book"}`}
              aria-describedby={tip === i ? "wj-tip" : undefined}
              onMouseEnter={() => setTip(i)}
              onFocus={() => {
                setCur(i);
                setTip(i);
              }}
              onBlur={() => setTip((t) => (t === i ? -1 : t))}
              onKeyDown={(e) => {
                const to =
                  e.key === "ArrowRight" || e.key === "ArrowDown"
                    ? move(i, 1)
                    : e.key === "ArrowLeft" || e.key === "ArrowUp"
                      ? move(i, -1)
                      : e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? n - 1
                          : e.key === "Escape"
                            ? -2
                            : -1;
                if (to === -2) return setTip(-1);
                if (to < 0) return;
                e.preventDefault();
                go(to);
              }}
              onClick={() => {
                if (k) onBook(id);
              }}
              className={`group relative z-10 flex items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent ${k ? "" : "cursor-default"}`}
              style={{ gridColumn: c.col + 1, gridRow: c.row + 1 }}
            >
              <span
                aria-hidden
                className={`block rounded-full transition-transform duration-200 motion-reduce:transition-none ${k ? "group-hover:scale-125" : ""}`}
                style={{
                  width: r * 2,
                  height: r * 2,
                  opacity: dim ? 0.4 : 1,
                  background: k ? "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), rgba(255,255,255,0) 50%), var(--accent)" : "var(--paper)",
                  border: k ? undefined : "1.5px solid var(--line)",
                  boxShadow: sel ? "0 0 0 3px var(--paper), 0 0 0 5px var(--accent)" : k ? "0 1px 4px rgba(0,0,0,0.25)" : undefined,
                }}
              />
            </button>
          );
        })}
        {tip >= 0 && tc && (
          <div
            id="wj-tip"
            role="tooltip"
            className="pointer-events-none absolute z-20 w-56 space-y-0.5 rounded-xl bg-raised px-3 py-2 text-xs leading-snug text-muted shadow-lg"
            style={{
              left: `clamp(0px, calc(${Math.round(((tc.col + 0.5) / cols) * 10000) / 100}% - 7rem), calc(100% - 14rem))`,
              ...(tc.row === 0 ? { top: ROW_H - 4 } : { bottom: `calc(100% - ${tc.row * ROW_H + 6}px)` }),
            }}
          >
            <p className="text-sm font-semibold text-ink">
              {bookName(books[tip])}: {tn ? `${tn.toLocaleString()} verse${tn === 1 ? "" : "s"}` : "not in this book"}
            </p>
            {tn > 0 && (
              <>
                <p>
                  {sectionOf(tip)} · {total ? Math.round((tn / total) * 1000) / 10 : 0}% of all its places
                </p>
                {topKjv?.[books[tip]] && <p>KJV most often: {topKjv[books[tip]]}</p>}
                {first && <p>First: {placeTitle(first)}</p>}
                <p className="text-faint">{book === books[tip] ? "Click again for every book" : "Click for its verses"}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
    <p aria-live="polite" className="mt-2 min-h-11 text-sm text-muted">
      {caption >= 0 ? (
        <>
          <strong className="font-semibold text-ink">
            {bookName(books[caption])}: {perBook[caption] ? `${perBook[caption].toLocaleString()} verse${perBook[caption] === 1 ? "" : "s"}` : "not in this book"}
          </strong>{" "}
          · {sectionOf(caption)}
          {topKjv?.[books[caption]] ? <> · KJV most often: {topKjv[books[caption]]}</> : null}
        </>
      ) : (
        <span className="text-faint">Point at a bead for its count; tap or click it for that book&rsquo;s verses.</span>
      )}
    </p>
    </div>
  );
}

/* ---------------- the first and last places ---------------- */

function KeyPlaces({ places, base, hebrew, onText }: { places: Place[]; base: string; hebrew: boolean; onText: (book: string, t: BookText) => void }) {
  const first = places[0];
  const last = places.length > 1 ? places[places.length - 1] : undefined;
  const [open, setOpen] = useState<string[]>([]);
  const rows = [
    { label: "First appearance", p: first },
    { label: "Last appearance", p: last },
  ].filter((r): r is { label: string; p: Place } => !!r.p);
  const font = fontOf(hebrew);
  return (
    <div id="wj-key" className="grid gap-x-8 gap-y-2 md:grid-cols-2">
      {rows.map(({ label, p }) => {
        const id = placeId(p);
        const isOpen = open.indexOf(id) >= 0;
        return (
          <div key={label} className="min-w-0 border-l-2 border-accent-soft pl-4">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? open.filter((x) => x !== id) : open.concat(id))}
              className="flex min-h-11 w-full flex-wrap items-baseline gap-x-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="w-full text-[11px] font-semibold uppercase tracking-wide text-faint">{label}</span>
              <span className="text-sm font-medium text-ink">{placeTitle(p)}</span>
              <span lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="text-base text-ink" style={font}>
                {p.form}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs text-muted">{p.gloss}</span>
              <span aria-hidden className="text-xs text-faint">
                {isOpen ? "▴" : "▾"}
              </span>
            </button>
            {isOpen && <PlaceDetail p={p} base={base} hebrew={hebrew} onText={onText} />}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- the word family (Strong's derivations) ---------------- */

function Family({ base, dict, kids, onPick }: { base: string; dict: LexEntry | null; kids: Kin[] | null; onPick: (b: string) => void }) {
  const [all, setAll] = useState(false);
  const deriv = dict?.deriv?.trim() ?? "";
  if (!deriv && !kids?.length) return null;
  const shown = kids ? (all ? kids : kids.slice(0, 8)) : [];
  return (
    <div id="wj-family" className="space-y-3">
      {deriv && (
        <p className="text-sm text-ink">
          <span className="text-muted">Where it comes from: </span>
          {derivParts(deriv).map((x, i) =>
            x.num && x.num !== base && hasJourney(x.num) ? (
              <button key={i} type="button" onClick={() => onPick(x.num!)} className="font-medium text-accent hover:underline">
                {x.t}
              </button>
            ) : (
              <span key={i}>{x.t}</span>
            ),
          )}
        </p>
      )}
      {!!kids?.length && (
        <div className="space-y-2">
          <p className="text-sm text-muted">Words built from it ({kids.length}):</p>
          <ul className="flex flex-wrap gap-x-1 gap-y-0.5">
            {shown.map(([num, lemma, translit, gloss, n]) => (
              <li key={num}>
                <Link
                  href={hrefOf(num)}
                  prefetch={false}
                  scroll={false}
                  onClick={(e) => {
                    if (!inPlace(e)) return;
                    e.preventDefault();
                    onPick(num);
                  }}
                  className="flex min-h-11 items-baseline gap-1.5 rounded-xl px-2 py-2 text-left text-sm outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="text-ink">{gloss}</span>
                  <span lang={num[0] === "H" ? "he" : "grc"} className="text-base text-ink" style={fontOf(num[0] === "H")}>
                    {lemma}
                  </span>
                  <span className="italic text-muted">{shownTranslit(num, translit)}</span>
                  <span className="text-[11px] text-faint">{n.toLocaleString()}</span>
                </Link>
              </li>
            ))}
          </ul>
          {kids.length > shown.length && (
            <button type="button" onClick={() => setAll(true)} className={LINK_BTN}>
              Show all {kids.length}
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-faint">
        From Strong&rsquo;s dictionary (1890), which traces each word to the ones it was built from. Modern dictionaries sometimes trace words
        differently.
      </p>
    </div>
  );
}

/* ---------------- the word card (the side panel, or the top of the journey) ---------------- */

type Facts = {
  base: string;
  hebrew: boolean;
  senses: Sense[];
  on: Set<string>;
  places: Place[];
  lemma: string;
  translit: string;
  gloss: string;
  longer: string;
  glosses: [string, number][];
  topBooks: { id: string; n: number }[];
  senseLabel: (s: Sense) => string;
};

function WordCard({
  f,
  dict,
  kids,
  tally,
  onCount,
  onSense,
  onPick,
  onMotif,
  panel,
  kjvTop,
}: {
  f: Facts;
  dict: LexEntry | null;
  kids: Kin[] | null;
  tally: Tally | null;
  onCount: () => void;
  onSense: (key: string, on: boolean) => void;
  onPick: (b: string) => void;
  onMotif: (id: string) => void;
  panel: boolean;
  /** The KJV's renderings counted ahead of time (a starting word with every entry on; lib/word-journeys-kjv.ts). */
  kjvTop?: [number, number, string];
}) {
  const { base, hebrew, senses, on, places, lemma, translit } = f;
  const script = hebrew ? "hebrew" : "greek";
  const letters = lettersOf(lemma, script);
  const total = valueOf(lemma, script);
  const hasFamily = !!dict?.deriv?.trim() || !!kids?.length;
  const ask = () =>
    askAboutVerse({
      reference: `${translit || lemma} (${lemma}, Strong's ${shortStrong(base)})`,
      texts: [
        {
          abbr: "Lexicon",
          name: "STEP Bible lexicon (Tyndale House, Cambridge)",
          language: hebrew ? "Hebrew" : "Greek",
          text:
            `${lemma} (${translit}): ${f.gloss}. ${f.longer} ` +
            `Found in ${places.length} verses of the ${hebrew ? "Old" : "New"} Testament, most in ${f.topBooks.map((b) => `${bookName(b.id)} (${b.n})`).join(", ")}. ` +
            `Interlinear glosses: ${f.glosses
              .slice(0, 8)
              .map(([g, n]) => `${g} (${n})`)
              .join(", ")}.` +
            (dict?.kjv ? ` KJV renderings (Strong's): ${dict.kjv}` : ""),
        },
      ],
    });

  const english = (
    <div className="space-y-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-faint">How it&rsquo;s put into English</h3>
      {dict?.kjv && (
        <p className="text-sm text-muted">
          Strong&rsquo;s list of the KJV&rsquo;s renderings: <span className="text-ink">{dict.kjv}</span>
        </p>
      )}
      {!tally && kjvTop && (
        <>
          <p className="text-sm leading-relaxed text-muted">
            <span className="text-faint">The KJV: </span>
            {kjvTop[2].split("|").map((x, i) => {
              const at = x.lastIndexOf(" ");
              return x.charAt(0) === "+" ? (
                <span key={i} className="text-faint">
                  {" "}
                  · and {x.slice(1)} more
                </span>
              ) : (
                <span key={i}>
                  {i > 0 && " · "}
                  <span className="text-ink">{x.slice(0, at)}</span> <span className="text-faint">({x.slice(at + 1)})</span>
                </span>
              );
            })}
          </p>
          {kjvTop[1] > 0 && (
            <p className="text-xs text-faint">
              In {kjvTop[1].toLocaleString()} verse{kjvTop[1] === 1 ? "" : "s"} the KJV&rsquo;s tags mark no word for it (part of a phrase, left
              untranslated, or numbered a little differently).
            </p>
          )}
        </>
      )}
      {!tally ? (
        <button type="button" onClick={onCount} className="min-h-11 rounded-full border border-line px-4 text-sm font-medium text-ink outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent">
          {kjvTop ? "Show the KJV\u2019s word in each book and verse" : <>Count the KJV&rsquo;s words in all {places.length.toLocaleString()} verses</>}
        </button>
      ) : (
        <>
          {tally.done < tally.of && (
            <p role="status" className="animate-pulse text-xs text-muted">
              Reading book {tally.done + 1} of {tally.of}…
            </p>
          )}
          <p className="text-sm leading-relaxed text-muted">
            <span className="text-faint">The KJV: </span>
            {tally.words.slice(0, 12).map(([w, n], i) => (
              <span key={w}>
                {i > 0 && " · "}
                <span className="text-ink">{w}</span> <span className="text-faint">({n})</span>
              </span>
            ))}
            {tally.words.length > 12 && <span className="text-faint"> · and {tally.words.length - 12} more</span>}
          </p>
          {tally.done === tally.of && tally.none > 0 && (
            <p className="text-xs text-faint">
              In {tally.none.toLocaleString()} verse{tally.none === 1 ? "" : "s"} the KJV&rsquo;s tags mark no word for it (part of a phrase, left
              untranslated, or numbered a little differently).
            </p>
          )}
        </>
      )}
      <p className="text-xs text-faint">
        From the KJV&rsquo;s own Strong&rsquo;s tags, counted once per verse. The tags use Strong&rsquo;s plain numbers, so they don&rsquo;t tell the
        lexicon&rsquo;s separate entries apart.
      </p>
      <p className="text-sm leading-relaxed text-muted">
        <span className="text-faint">The interlinear&rsquo;s word-for-word glosses: </span>
        {f.glosses.slice(0, 12).map(([g, n], i) => (
          <span key={g}>
            {i > 0 && " · "}
            {g} <span className="text-faint">({n})</span>
          </span>
        ))}
        {f.glosses.length > 12 && <span className="text-faint"> · and {f.glosses.length - 12} more</span>}
      </p>
    </div>
  );

  const more = (
    <div className="space-y-6">
      {senses.length > 1 && (
        <div className="space-y-1">
          <p className="text-xs text-muted">The lexicon splits this number into {senses.length} entries. Tap one to leave it out or bring it back:</p>
          <div className="flex flex-wrap gap-2">
            {senses.map((s) => {
              const isOn = on.has(s.key);
              return (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => onSense(s.key, isOn)}
                  className={`min-h-11 rounded-full border px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-accent ${isOn ? "border-accent bg-accent-soft text-ink" : "border-line text-faint line-through"}`}
                >
                  {f.senseLabel(s)} <span className="text-muted">({(s.conc?.n ?? 0).toLocaleString()})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {english}
      {total > 0 && (
        <p className={`${ADV} text-sm text-muted`}>
          {hebrew ? "Gematria" : "Isopsephy"} (letters as numbers): <strong className="text-ink">{total.toLocaleString()}</strong>{" "}
          {/* the sum on one line, left to right (each letter isolated, so a Hebrew letter doesn't turn the sum round); it
              scrolls sideways inside itself if a long word needs more than the panel's width */}
          <span dir="ltr" className="mt-0.5 block overflow-x-auto whitespace-nowrap pb-1 text-xs text-faint">
            ={" "}
            {letters.map((l, i) => (
              <span key={i}>
                {i > 0 && " + "}
                <bdi lang={hebrew ? "he" : "grc"} style={fontOf(hebrew)}>
                  {l.ch}
                </bdi>{" "}
                {l.value}
              </span>
            ))}
          </span>
        </p>
      )}
      {f.longer && (
        <Reveal more="The longer entry" less="Hide the longer entry">
          <p className="text-sm leading-relaxed text-muted">{f.longer}</p>
        </Reveal>
      )}
      {hasFamily && (
        <Reveal more={`Word family${kids?.length ? ` (${kids.length})` : ""}`} less="Hide the word family">
          <Family base={base} dict={dict} kids={kids} onPick={onPick} />
        </Reveal>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
          {hebrew ? "Hebrew" : "Greek"} · Strong&rsquo;s {shortStrong(base)}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="text-5xl leading-tight text-ink" style={fontOf(hebrew)}>
            {lemma}
          </span>
          <span className="text-2xl italic text-ink">{translit}</span>
        </div>
        <p className="mt-1 font-serif text-xl text-ink">{f.gloss}</p>
      </div>
      {DIVINE_NAME[base] ? (
        <p className="text-sm text-muted">{DIVINE_NAME[base]}</p>
      ) : (
        dict?.pron && (
          <p className="text-sm text-muted">
            Say it: <strong className="font-medium text-ink">{dict.pron}</strong>{" "}
            <span className="text-xs text-faint">(Strong&rsquo;s respelling; &rsquo; follows the stressed syllable)</span>
          </p>
        )
      )}
      <p className="text-sm text-muted">
        In {places.length.toLocaleString()} verse{places.length === 1 ? "" : "s"} of the {hebrew ? "Old" : "New"} Testament
        {places[0] && <>, first in {placeTitle(places[0])}</>}.
      </p>
      <div className="flex flex-wrap gap-x-5">
        <button type="button" onClick={ask} className={LINK_BTN}>
          ✦ Ask AI about this word
        </button>
        {MOTIF_OF[base] && (
          <Link
            href={`/word-journeys?m=${MOTIF_OF[base].id}`}
            prefetch={false}
            scroll={false}
            onClick={(e) => {
              if (!inPlace(e)) return;
              e.preventDefault();
              onMotif(MOTIF_OF[base].id);
            }}
            className={LINK_BTN}
          >
            See &ldquo;{MOTIF_OF[base].title}&rdquo; across traditions →
          </Link>
        )}
      </div>
      {panel ? (
        <div className="border-t border-line pt-5">{more}</div>
      ) : (
        <Reveal more={`More about ${translit || lemma}`} less="Less about this word">
          {more}
        </Reveal>
      )}
    </div>
  );
}

/* ---------------- one verse in the list ---------------- */

function VerseRow({
  p,
  open,
  onToggle,
  kjv,
  hebrew,
  base,
  head,
  headFirst,
  onText,
}: {
  p: Place;
  open: boolean;
  onToggle: () => void;
  kjv?: string[];
  hebrew: boolean;
  base: string;
  head?: string;
  headFirst?: boolean;
  onText: (book: string, t: BookText) => void;
}) {
  const id = domId(p);
  return (
    <>
      {head && <p className={`px-3 pb-1 font-serif text-base font-semibold text-ink ${headFirst ? "" : "pt-4"}`}>{head}</p>}
      <button
        type="button"
        id={`wj-row-${id}`}
        aria-expanded={open}
        aria-controls={open ? `wj-open-${id}` : undefined}
        onClick={onToggle}
        className={`flex min-h-11 w-full items-baseline gap-3 rounded-xl px-3 py-1.5 text-left outline-none transition hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${open ? "bg-accent-soft" : ""}`}
      >
        <span className="w-28 shrink-0 text-sm text-ink">{placeTitle(p)}</span>
        <span lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="shrink-0 text-base text-ink" style={fontOf(hebrew)}>
          {p.form}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted">{kjv?.length ? `KJV: ${kjv.join(", ")}` : p.gloss}</span>
        <span aria-hidden className="shrink-0 text-xs text-faint">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <div id={`wj-open-${id}`} role="region" aria-label={placeTitle(p)} className="mb-2 ml-3 border-l-2 border-accent-soft pl-4">
          <PlaceDetail p={p} base={base} hebrew={hebrew} onText={onText} />
        </div>
      )}
    </>
  );
}

/* ---------------- the page ---------------- */

/** Its children as they are, or (a phone) behind a "Show" fold. */
function Folded({ fold, label, children }: { fold: boolean; label: string; children: ReactNode }) {
  return fold ? (
    <Reveal more={label} less={`Hide ${label.toLowerCase()}`}>
      {children}
    </Reveal>
  ) : (
    <>{children}</>
  );
}

type Sort = "canon" | "count" | "alpha";
const SELECT = "min-h-11 w-full rounded-xl border border-line bg-paper px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function WordJourneys() {
  const wide = useWide();
  const phone = usePhone();
  const size = phone ? PHONE_PAGE : PAGE;
  // two views of one page: one word's journey, or one idea across traditions (?view=across / ?m=)
  const [mode, setMode] = useState<"word" | "across">("word");
  const [base, setBase] = useState(DEFAULT_WORD);
  // a word someone chose (a chip, a link, the address): only then does it count for the badges and go in the address
  const [chosen, setChosen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const word = useWord(base, attempt);
  const [off, setOff] = useState<string[]>([]); // senses switched off
  const [tally, setTally] = useState<Tally | null>(null);
  const tallyRun = useRef(0); // a newer count (or a sense switched) makes an older one stop
  const [texts, setTexts] = useState<Record<string, BookText>>({}); // KJV books already loaded (for the list's text filter)
  const gotText = useCallback((b: string, t: BookText) => setTexts((x) => (x[b] ? x : { ...x, [b]: t })), []);
  // the verse list: where it is (ItemBrowser reports it); `epoch` remounts it there when something outside moves it
  const [view, setView] = useState<BrowserState>({ group: ALL, page: 1, query: "" });
  const [epoch, setEpoch] = useState(0);
  const [sort, setSort] = useState<Sort>("canon");
  const [sense, setSense] = useState("");
  const [open, setOpen] = useState<string[]>([]);
  // across traditions: the idea someone chose (else the word's own, else mercy)
  const [motif, setMotif] = useState<string | null>(null);
  // a list place from the address, kept until the word's places are in
  const [pending, setPending] = useState<{ group: string | null; page: number } | null>(null);
  const [go, setGo] = useState<{ scroll?: string; focus?: string } | null>(null);
  const [ready, setReady] = useState(false);

  const senses = word.senses;
  const hebrew = base[0] === "H";
  const on = useMemo(() => new Set((senses ?? []).map((s) => s.key).filter((k) => off.indexOf(k) < 0)), [senses, off]);
  const places = useMemo(() => (senses ? placesOf(senses, on) : []), [senses, on]);
  const books = hebrew ? OT_BOOKS : NT_BOOKS;
  const groups = hebrew ? OT_GROUPS : NT_GROUPS;
  const perBook = useMemo(() => {
    const n = new Array<number>(books.length).fill(0);
    for (const p of places) if (p.bi >= 0) n[p.bi]++;
    return n;
  }, [places, books]);
  const glosses = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of places) n.set(p.gloss, (n.get(p.gloss) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  }, [places]);

  const jump = useCallback((next: BrowserState) => {
    setView(next);
    setEpoch((n) => n + 1);
  }, []);

  // the address, read once in the browser (the page is built ahead of time): every older link still opens its place
  useEffect(() => {
    const a = readJourneyAddress(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser, after hydration */
    setReady(true);
    if (a.word) {
      setBase(a.word);
      setChosen(true);
    } else if (a.motif) {
      // an idea without a word: its Hebrew word's journey above it (mercy → chesed)
      const w = Object.keys(MOTIF_OF).filter((k) => MOTIF_OF[k].id === a.motif)[0];
      if (w) setBase(w);
    }
    if (a.motif && MOTIF_LIST.some((m) => m.id === a.motif)) setMotif(a.motif);
    if (a.group || a.page > 1) setPending({ group: a.group, page: a.page });
    if (a.across) setMode("across");
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!a.across && a.group) setGo({ scroll: "wj-verses" });
  }, []);

  // a list place from the address, once the places are known (a book without the word, or a page past the end: the nearest)
  useEffect(() => {
    if (!pending || !senses) return;
    const g = pending.group && places.some((p) => p.book === pending.group) ? pending.group : ALL;
    const n = g === ALL ? places.length : places.filter((p) => p.book === g).length;
    /* eslint-disable react-hooks/set-state-in-effect -- applied once the word's data is in */
    jump({ group: g, page: Math.min(Math.max(1, pending.page), Math.max(1, Math.ceil(n / size))), query: "" });
    setPending(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pending, senses, places, jump, size]);

  // ... and kept in step, so the page can be shared as it is (no new history entries). Debounced: Safari throws after
  // 100 replaceState calls in 30 seconds.
  useEffect(() => {
    if (!ready || pending) return;
    const t = setTimeout(() => {
      const next =
        window.location.pathname + writeJourneyAddress(window.location.search, { word: chosen ? base : null, motif, group: view.group, page: view.page, across: mode === "across" }) + window.location.hash;
      if (next === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // too many in a row (Safari's limit): the address catches up on the next change
      }
    }, 400);
    return () => clearTimeout(t);
  }, [ready, pending, chosen, base, motif, view, mode]);

  // a word journeyed, for the study lab's badges (src/lib/lab-badges.ts): only a word someone chose, not the opening one
  useEffect(() => {
    if (chosen) noteLab("journeys", base);
  }, [base, chosen]);

  // bring what was opened into view and move the keyboard there, once it is on the page
  useEffect(() => {
    if (!go) return;
    const target = go.scroll ? document.getElementById(go.scroll) : null;
    const focus = go.focus ? document.getElementById(go.focus) : null;
    if ((go.scroll && !target) || (go.focus && !focus)) return; // (not drawn yet: a later render tries again)
    if (target) target.scrollIntoView({ block: "start", behavior: smooth() });
    if (focus) focus.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- done once it is on the page
    setGo(null);
  }, [go, epoch, senses, wide, mode]);

  const pick = (b: string) => {
    if (b !== base) {
      setBase(b);
      setOff([]);
      tallyRun.current++;
      setTally(null);
      setSense("");
      setOpen([]);
      jump({ group: ALL, page: 1, query: "" });
    }
    setChosen(true);
    setMode("word");
    setGo({ scroll: "wj-journey", focus: "wj-journey" });
  };
  /** The Across traditions view (an idea, when one is named), with the keyboard on its heading. */
  const showAcross = (id?: string) => {
    if (id) setMotif(id);
    setMode("across");
    setGo({ scroll: "wj-views", focus: "wj-across" });
  };
  const openMotif = (id: string) => showAcross(id);
  const showWord = (section = "wj-journey") => {
    setMode("word");
    setGo({ scroll: section === "wj-journey" ? "wj-views" : section, focus: section });
  };
  const showBook = (id: string) => {
    jump({ group: view.group === id ? ALL : id, page: 1, query: "" });
    setGo({ scroll: "wj-verses", focus: "wj-verses" });
  };

  /* ----- what's known about the word ----- */
  const head = senses?.find((s) => s.lex) ?? senses?.[0];
  const starter = STARTERS.find((s) => s.id === base);
  const senseLabel = (s: Sense) => {
    if (s.lex?.[2]) return s.lex[2];
    if (!s.conc) return shortStrong(s.key);
    const n = new Array<number>(s.conc.g.length).fill(0);
    for (const x of s.conc.r) n[+x.slice(x.lastIndexOf(" ") + 1)]++;
    return s.conc.g[n.indexOf(Math.max(...n))] ?? s.key;
  };
  const topBooks = perBook
    .map((n, i) => ({ n, id: books[i] }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  const facts: Facts | null =
    senses && senses.length && head
      ? {
          base,
          hebrew,
          senses,
          on,
          places,
          lemma: head.lex?.[0] ?? head.conc?.f[0] ?? "",
          translit: shownTranslit(base, head.lex?.[1] ?? ""),
          gloss: head.lex?.[2] ?? head.conc?.g[0] ?? "",
          longer: head.lex?.[3] ?? "",
          glosses,
          topBooks,
          senseLabel,
        }
      : null;

  const countKjv = async () => {
    const num = plainNum(base);
    const ids = books.filter((b) => places.some((p) => p.book === b));
    const words = new Map<string, number>();
    const byBook: Record<string, string> = {};
    const byPlace: Record<string, string[]> = {};
    let none = 0;
    const run = ++tallyRun.current;
    setTally({ done: 0, of: ids.length, words: [], none: 0, byBook: {}, byPlace: {} });
    for (let i = 0; i < ids.length; i++) {
      const tags = await loadTags("kjv", ids[i]);
      if (run !== tallyRun.current) return;
      const inBook = new Map<string, number>();
      for (const p of places) {
        if (p.book !== ids[i]) continue;
        const here = [
          ...new Set(
            (tags?.[`${p.ch}:${kjvVerse(p.v)}`] ?? [])
              .filter((t) => t.slice(1).some((n) => plainNum(n) === num))
              // (the divine name keeps the KJV's capitals: LORD, GOD, JEHOVAH)
              .map((t) => (DIVINE_NAME[base] ? t[0] : t[0].toLowerCase()).replace(/[’'.,;:!?]+$/, "")),
          ),
        ];
        if (!here.length) none++;
        byPlace[placeId(p)] = here;
        for (const w of here) {
          words.set(w, (words.get(w) ?? 0) + 1);
          inBook.set(w, (inBook.get(w) ?? 0) + 1);
        }
      }
      const top = [...inBook].sort((a, b) => b[1] - a[1])[0];
      if (top) byBook[ids[i]] = `${top[0]} (${top[1]})`;
      setTally({ done: i + 1, of: ids.length, words: [...words].sort((a, b) => b[1] - a[1]), none, byBook: { ...byBook }, byPlace: { ...byPlace } });
    }
  };
  const switchSense = (key: string, isOn: boolean) => {
    setOff(isOn ? off.concat(key) : off.filter((k) => k !== key));
    tallyRun.current++;
    setTally(null);
  };

  /* ----- the verse list ----- */
  const kjvWords = tally?.byPlace;
  const order = useMemo(() => {
    const byBook = new Map<string, number>();
    for (const p of places) byBook.set(p.book, (byBook.get(p.book) ?? 0) + 1);
    const ids = books.filter((b) => byBook.has(b));
    if (sort === "count") ids.sort((a, b) => (byBook.get(b) ?? 0) - (byBook.get(a) ?? 0) || books.indexOf(a) - books.indexOf(b));
    else if (sort === "alpha") ids.sort((a, b) => (bookName(a) < bookName(b) ? -1 : 1));
    return ids;
  }, [places, books, sort]);
  const listGroups: ListGroup[] = useMemo(() => order.map((id) => ({ id, label: bookName(id) })), [order]);
  const items = useMemo(() => {
    const rank = new Map(order.map((id, i) => [id, i]));
    return places.filter((p) => !sense || p.keys.indexOf(sense) >= 0).sort((a, b) => (rank.get(a.book) ?? 0) - (rank.get(b.book) ?? 0) || a.ch - b.ch || parseInt(a.v, 10) - parseInt(b.v, 10));
  }, [places, order, sense]);
  const verseText = useCallback(
    (p: Place) => {
      const t = texts[p.book]?.chapters[String(p.ch)]?.verses.find((x) => x.v === kjvVerse(p.v))?.t ?? "";
      return `${placeTitle(p)} ${p.gloss} ${(kjvWords?.[placeId(p)] ?? []).join(" ")} ${t}`;
    },
    [texts, kjvWords],
  );
  const opened = (p: Place) => open.indexOf(placeId(p)) >= 0;
  const toggle = (p: Place) => {
    const id = placeId(p);
    setOpen(open.indexOf(id) >= 0 ? open.filter((x) => x !== id) : open.concat(id));
  };
  const listBook = view.group === ALL ? null : view.group;
  const counterpart = counterpartOf(base);
  const cp = counterpart ? STARTERS.find((s) => s.id === counterpart) : undefined;

  const card = facts ? (
    <WordCard
      f={facts}
      dict={word.dict}
      kids={word.kids}
      tally={tally}
      kjvTop={off.length === 0 ? KJV_TOP[base] : undefined}
      onCount={() => void countKjv()}
      onSense={switchSense}
      onPick={pick}
      onMotif={openMotif}
      panel={wide}
    />
  ) : (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
        {hebrew ? "Hebrew" : "Greek"} · Strong&rsquo;s {shortStrong(base)}
      </p>
      {starter && (
        <p className="font-serif text-2xl text-ink">
          {starter.hint} · <span className="italic">{starter.name}</span>
        </p>
      )}
      {senses === undefined ? (
        <p role="status" className="animate-pulse text-muted">
          Loading the word…
        </p>
      ) : (
        <p className="text-muted">
          {senses === null ? (
            <>
              Couldn&rsquo;t load this word. Check the connection and{" "}
              <button type="button" onClick={() => setAttempt((n) => n + 1)} className="text-accent underline">
                try again
              </button>
              .
            </>
          ) : (
            `There's no word with the number ${shortStrong(base)} in the lexicon.`
          )}
        </p>
      )}
    </div>
  );

  const steps: StartStep[] = [
    { label: "Follow chesed (loyal love)", hint: "Its thread through the Old Testament", onClick: () => pick(DEFAULT_WORD) },
    { label: "Pick your own word", hint: `${STARTERS.length} to start from, or search any`, onClick: () => showWord("wj-pick") },
    { label: "Ideas across traditions", hint: "Mercy, peace or light in several scriptures", onClick: () => showAcross() },
  ];
  const shownMotif = motif ?? MOTIF_OF[base]?.id ?? MOTIF_LIST[0].id;

  return (
    <LabPage>
      <ToolShell
        inside
        asideWideOnly
        compact
        kicker="Word journeys"
        title="Follow one word through the Bible"
        lede="What a Hebrew or Greek word means, where it turns up, and how the King James Version puts it into English."
        painting="/word-journeys"
        about={
          <div className="max-w-xl space-y-2">
            <p>
              Choose a Hebrew or Greek word and follow it through the Bible: what it means, where it turns up, and how the King James Version puts it into
              English, verse by verse. Or see one idea, like mercy or light, in the words of several traditions.
            </p>
            <p>
              Each bead on the thread is a book of the Bible, in order; the bigger the bead, the more verses the word is in there. Counts are verses: a
              word twice in one verse counts once.
            </p>
          </div>
        }
        actions={
          <button type="button" onClick={() => openAi()} className="min-h-11 rounded-full border border-line px-4 text-sm font-medium text-ink outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent">
            ✦ Ask AI
          </button>
        }
        steps={steps}
        sections={
          mode === "word"
            ? [
                { id: "wj-journey", label: "The journey" },
                { id: "wj-verses", label: "Verses" },
                { id: "wj-pick", label: "Pick a word" },
              ]
            : undefined
        }
        aside={
          mode !== "word" ? undefined : !wide ? (
            // (before hydration, and under 1280px where ToolShell hides it: the panel's place is kept, so nothing moves)
            <div aria-hidden className="h-[32rem] rounded-3xl bg-panel" />
          ) : (
            <div id="wj-card" role="region" aria-label="The word" tabIndex={-1} className="max-h-[calc(var(--tool-room,calc(100vh-7.625rem))-0.25rem)] overflow-y-auto rounded-3xl bg-panel p-6 outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {card}
            </div>
          )
        }
        after={
          <>
            <footer className="text-xs text-faint">
              {/* the sources and credits, and every starting word and idea by its own address: folded, but in the first HTML
                  (the licence text stays on the page, and the links can be followed without the rail or the switch) */}
              <details>
                <summary className="min-h-11 cursor-pointer py-3 text-sm text-accent">Sources, credits and every starting word</summary>
                <div className="space-y-2 pb-2">
                <ul className="columns-2 gap-6 sm:columns-3 lg:columns-5">
                  {STARTERS.map((s) => (
                    <li key={s.id} className="break-inside-avoid">
                      <Link
                        href={hrefOf(s.id)}
                        prefetch={false}
                        scroll={false}
                        onClick={(e) => {
                          if (!inPlace(e)) return;
                          e.preventDefault();
                          pick(s.id);
                        }}
                        className="flex min-h-11 items-center py-1 text-sm text-muted hover:text-accent hover:underline"
                      >
                        {s.hint} · {s.name}
                      </Link>
                    </li>
                  ))}
                  {MOTIF_LIST.map((m) => (
                    <li key={m.id} className="break-inside-avoid">
                      <Link
                        href={`/word-journeys?m=${m.id}`}
                        prefetch={false}
                        scroll={false}
                        onClick={(e) => {
                          if (!inPlace(e)) return;
                          e.preventDefault();
                          openMotif(m.id);
                        }}
                        className="flex min-h-11 items-center py-1 text-sm text-muted hover:text-accent hover:underline"
                      >
                        {m.title}, across traditions
                      </Link>
                    </li>
                  ))}
                </ul>
              <p>
                Hebrew and Greek words, glosses, lexicon entries and where each word appears:{" "}
                <a href="https://www.STEPBible.org" target="_blank" rel="noopener" className="underline">
                  STEP Bible
                </a>{" "}
                (
                <a href="https://github.com/STEPBible/STEPBible-Data" target="_blank" rel="noopener" className="underline">
                  Tyndale House, Cambridge
                </a>
                ), licensed{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" className="underline">
                  CC BY 4.0
                </a>
                . Hebrew: the Leningrad Codex. Greek: the Textus Receptus words as tagged by STEP. Verse numbers follow the KJV. Changes: STEP&rsquo;s
                tagged texts and lexicons are reshaped here into per-word files, verse counts and a KJV tally, and their glosses are shortened.
              </p>
              <p>
                King James Version and its Strong&rsquo;s word tags (eBible.org): public domain. Strong&rsquo;s Hebrew and Greek dictionaries: public domain, from{" "}
                <a href="https://github.com/openscriptures/strongs" target="_blank" rel="noopener" className="underline">
                  Open Scriptures
                </a>
                .
              </p>
              </div>
              </details>
              <p>
                Word data:{" "}
                <a href="https://www.STEPBible.org" target="_blank" rel="noopener" className="underline">
                  STEP Bible
                </a>{" "}
                (Tyndale House, Cambridge),{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" className="underline">
                  CC BY 4.0
                </a>
                , reshaped here into per-word files, counts and a KJV tally · KJV and Strong&rsquo;s: public domain ·{" "}
                <Link href="/" className="text-accent hover:underline">
                  Verses Across
                </Link>
              </p>
            </footer>
          </>
        }
      >
        <nav id="wj-views" aria-label="Views" className="scroll-mt-24">
          <ul className="inline-flex gap-1 rounded-full bg-panel p-1">
            {(
              [
                ["word", "One word", "/word-journeys"],
                ["across", "Across traditions", "/word-journeys?view=across"],
              ] as const
            ).map(([id, label, href]) => (
              <li key={id}>
                <Link
                  href={href}
                  prefetch={false}
                  scroll={false}
                  aria-current={mode === id ? "page" : undefined}
                  onClick={(e) => {
                    if (!inPlace(e)) return;
                    e.preventDefault();
                    setMode(id);
                  }}
                  className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${mode === id ? "bg-accent text-accent-ink" : "text-muted hover:text-ink"}`}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {mode === "across" ? (
          <FlowSection
            id="wj-across"
            kicker="Across traditions"
            title="One idea, in each scripture's own words"
            lede={<p className="text-sm">The same idea in several traditions&rsquo; scriptures, each word quoted in its own language, with a careful note on which words are related and which aren&rsquo;t.</p>}
          >
            <WordMotifs open={shownMotif} onOpen={(id) => setMotif(id)} onFollow={pick} />
          </FlowSection>
        ) : (
          <>
        <FlowSection
          id="wj-journey"
          kicker="The journey"
          title={
            facts
              ? `${facts.translit || facts.lemma}${starter ? `, ${starter.hint}` : ""}${
                  !places.length ? "" : places[0].book === places[places.length - 1].book ? `, in ${bookName(places[0].book)}` : `, from ${bookName(places[0].book)} to ${bookName(places[places.length - 1].book)}`
                }`
              : "The journey"
          }
          lede={
            facts ? (
              <p className="text-sm">
                In {places.length.toLocaleString()} verse{places.length === 1 ? "" : "s"}
                {topBooks.length > 0 && <>, most often in {topBooks.map((b) => `${bookName(b.id)} (${b.n})`).join(", ")}</>}. One bead for each book, in order:
                point at one for its count, tap or click it for its verses.
              </p>
            ) : undefined
          }
        >
          <div className="space-y-8">
            {!wide && <div className="xl:hidden">{card}</div>}
            {facts ? (
              <>
                <Thread books={books} perBook={perBook} places={places} groups={groups} book={listBook} onBook={showBook} topKjv={tally?.byBook} />
                <p className="text-sm text-muted">
                  {hebrew ? "A Hebrew word lives in the Old Testament's 39 books; the New Testament's 27 were written in Greek." : "A Greek word lives in the New Testament's 27 books; the Old Testament's 39 were written in Hebrew."}{" "}
                  {cp && (
                    <Link
                      href={hrefOf(cp.id)}
                      prefetch={false}
                      scroll={false}
                      onClick={(e) => {
                        if (!inPlace(e)) return;
                        e.preventDefault();
                        pick(cp.id);
                      }}
                      className="inline-flex min-h-11 items-center font-medium text-accent hover:underline"
                    >
                      Follow {cp.name}, {cp.hint} in {cp.id[0] === "H" ? "Hebrew" : "Greek"} →
                    </Link>
                  )}
                </p>
                <KeyPlaces key={base + off.join()} places={places} base={base} hebrew={hebrew} onText={gotText} />
                {topBooks[0] && (
                  <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                    <span>
                      Most often in <strong className="text-ink">{bookName(topBooks[0].id)}</strong> ({topBooks[0].n.toLocaleString()} verse{topBooks[0].n === 1 ? "" : "s"}).
                    </span>
                    <button type="button" onClick={() => showBook(topBooks[0].id)} className={LINK_BTN}>
                      Show only {bookName(topBooks[0].id)} →
                    </button>
                  </p>
                )}
              </>
            ) : (
              senses === undefined && <div aria-hidden className="h-48 animate-pulse rounded-3xl bg-panel motion-reduce:animate-none" />
            )}
          </div>
        </FlowSection>

        <FlowSection
          id="wj-verses"
          kicker="Verses"
          title={facts ? `Every place${listBook ? ` in ${bookName(listBook)}` : ""}` : "Every place"}
          lede={facts ? <p className="text-sm">Tap a verse to see it in the KJV and the {hebrew ? "Hebrew" : "Greek"}, with the word lit in both.</p> : undefined}
        >
          {facts ? (
            <>
              {view.query.trim() && !kjvWords && (
                <p className="mb-3 text-xs text-faint">KJV words match in verses you&rsquo;ve opened; count the KJV&rsquo;s words on the word card to match them everywhere.</p>
              )}
              <ItemBrowser
                key={`${base}|${epoch}`}
                resetKey={`${sort}|${sense}|${off.join()}`}
                items={items}
                groups={listGroups}
                groupOf={(p) => p.book}
                text={verseText}
                keyOf={placeId}
                noun="verses"
                pageSize={size}
                pageAll
                railScroll
                initial={view}
                onChange={setView}
                allLabel="Every book"
                searchLabel="Filter the places by reference or KJV word"
                searchPlaceholder="Filter: a verse or a KJV word"
                grid="grid grid-cols-[minmax(0,1fr)] gap-0.5"
                railExtra={
                  <Folded fold={phone} label="Order and entries">
                  <div className="space-y-3">
                    <label className="block space-y-1 text-xs text-faint">
                      <span className="block">Order</span>
                      <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={SELECT}>
                        <option value="canon">Bible order</option>
                        <option value="count">Most first</option>
                        <option value="alpha">A to Z by book</option>
                      </select>
                    </label>
                    {facts.senses.filter((x) => on.has(x.key)).length > 1 && (
                      <label className="block space-y-1 text-xs text-faint">
                        <span className="block">Entry</span>
                        <select value={sense} onChange={(e) => setSense(e.target.value)} className={SELECT}>
                          <option value="">All</option>
                          {facts.senses
                            .filter((x) => on.has(x.key))
                            .map((s) => (
                              <option key={s.key} value={s.key}>
                                {senseLabel(s)}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                  </div>
                  </Folded>
                }
                render={(p, i, shown) => (
                  <VerseRow
                    p={p}
                    open={opened(p)}
                    onToggle={() => toggle(p)}
                    kjv={kjvWords?.[placeId(p)]}
                    hebrew={hebrew}
                    base={base}
                    head={view.group === ALL && (i === 0 || shown[i - 1].book !== p.book) ? bookName(p.book) : undefined}
                    headFirst={i === 0}
                    onText={gotText}
                  />
                )}
              />
            </>
          ) : (
            <p className="text-sm text-muted">The verses appear here once the word is in.</p>
          )}
        </FlowSection>

        <FlowSection id="wj-pick" kicker="Pick a word" title="Choose another word" lede={<p className="text-sm">Starting words by theme, English first, or search any Hebrew or Greek word.</p>}>
          <Picker current={base} onPick={pick} />
        </FlowSection>
          </>
        )}
      </ToolShell>
    </LabPage>
  );
}

