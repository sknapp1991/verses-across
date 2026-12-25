"use client";
/**
 * Letters as numbers, the hands-on part (my brother, hub fee6cfd5: "update and refresh of letters as numbers"):
 * count any word or name (spelled in English letters, or typed or pasted in Hebrew, Greek or Arabic), count any verse of the Hebrew Bible, the Greek New Testament or the Quran from the texts on this site, the
 * famous numbers with honest notes, and the letter key. Every count shows how many other words in the same scripture
 * share its value (public/letter-sums, made by scripts/build-letter-sums.mts), which is the plainest way to show that
 * the game can find anything.
 *
 * Study lab v3 (docs/study-lab-design-v3.md 5.2, Dec 24; his notes: too much up front, he can't read Hebrew or Greek,
 * show which way each script reads, what is "count any verse" for, he loves the famous numbers):
 *  - English first: the try words read "love · אהבה ahavah · 13", English letters are the way in, and the letters a
 *    spelling makes are shown as you type, each with its name.
 *  - The letter key (side panel on a computer, the end of the page below that) gives each letter's name, sound and
 *    value, and lights the letter hovered or focused anywhere on the page (the bead, the chip, the key cell): a small
 *    shared store, so a hover re-renders only the key, never the strands. Below 1024px a caption at the foot of the
 *    screen says the same.
 *  - Every word and strand says which way it reads (Dir).
 *  - Count a verse says what it is for, keeps its controls folded until asked, and can compare two verses or find the
 *    verses in the same book with the same total.
 *  - The famous numbers are a gallery of tiles; one opens as a story under its row.
 * Data is fetched only when asked: a verse's book when the verse counter opens and comes near the screen, the
 * shared-value lists when a count needs them. Old Safari safe (15.6): no lookbehind and none of the newer array, clone
 * or selector features.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { fetchBook, type BookFile } from "@/lib/chapter-store";
import {
  fromLatin,
  hasLatin,
  knownSpelling,
  LETTERS_OF,
  lettersOf,
  scriptOf,
  valueOf,
  wordsOf,
  type Letter,
  type Script,
  bareSpelling,
} from "@/lib/letter-values";
import { englishForSpelling, englishForWord, keyLetter, otherScriptsFor, soundOf, TRY_WORDS, wordForEnglish } from "@/lib/letter-sounds";
import { FAMOUS, LETTER_FACTS, SEFER_YETZIRAH, type Famous, type FamousPart } from "@/lib/letter-examples";
import { LETTER_TEXT_OF, LETTER_TEXTS, letterReadHref, letterRefName, type LetterText } from "@/lib/letter-texts";
import { Reveal } from "./lab/tool-shell";

export const SIZE_COLOUR = ["#f59e0b", "#60a5fa", "#c084fc", "#f472b6"]; // ones, tens, hundreds, thousands
const sizeOf = (v: number) => (v >= 1000 ? 3 : v >= 100 ? 2 : v >= 10 ? 1 : 0);
export const LANG: Record<Script, string> = { hebrew: "he", greek: "grc", arabic: "ar" };
export const SCRIPT_NAME: Record<Script, string> = { hebrew: "Hebrew", greek: "Greek", arabic: "Arabic" };
export const rtlOf = (s: Script) => s !== "greek";
const n = (x: number) => x.toLocaleString("en-US");
const SCRIPTS: Script[] = ["hebrew", "greek", "arabic"];
const FIRST_LETTER: Record<Script, string> = { hebrew: "א", greek: "α", arabic: "ا" };

/** How a letter is shown in a chip (the iota under a letter has no shape of its own). */
const shown = (ch: string) => (ch === "\u0345" ? "ι" : ch);

/** Smooth scrolling, unless the reader asked for less motion. */
export function scrollBehavior(): ScrollBehavior {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  } catch {
    return "auto";
  }
}

/* ---------------- the page's sections, each with its own colour ---------------- */

/**
 * Each section's hue (my brother, hub fee6cfd5: "better separation of text / sections in main body, headers, colors"):
 * the tones take their script's (Hebrew amber, Greek blue, Arabic green), the others one each. Decoration only (the
 * band, the rule, the glyph's tile): text keeps the theme's colours, so contrast holds in light and dark.
 */
export const HUE = {
  hebrew: "#d97706",
  greek: "#3b82f6",
  arabic: "#10b981",
  count: "#ec4899",
  famous: "#8b5cf6",
  verse: "#0ea5e9",
  facts: "#f59e0b",
} as const;
/** A hex colour with some transparency, as rgba (no color-mix or /NN classes: Safari 15.6). */
export const tint = (hex: string, a: number) => {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
};

/**
 * A section of the page: a soft band of its colour fading out (no box edge), a rule of the colour down its start, a
 * glyph tile, a kicker, a large serif heading and a lede, then the content and anything folded behind "Show more".
 * Takes FlowSection's place on this page (same id, focus target and heading id, so the rail and the anchors work).
 */
export function LetterSection({
  id,
  hue,
  glyph,
  kicker,
  title,
  lede,
  more,
  moreLabel = "Show more",
  children,
}: {
  id: string;
  hue: string;
  glyph: ReactNode;
  kicker: string;
  title: string;
  lede?: ReactNode;
  more?: ReactNode;
  moreLabel?: string;
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      data-hue={hue}
      className="lt-sec relative -mx-2 scroll-mt-28 rounded-[2rem] px-4 pb-8 pt-6 outline-none sm:mx-0 md:px-8 md:pt-8"
      style={{ background: `linear-gradient(165deg, ${tint(hue, 0.13)}, ${tint(hue, 0.04)} 40%, transparent 85%)` }}
    >
      <span aria-hidden className="absolute bottom-10 left-0 top-8 w-1 rounded-full" style={{ background: `linear-gradient(to bottom, ${hue}, ${tint(hue, 0)})` }} />
      <header className="flex items-start gap-3 md:gap-4">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-serif text-2xl leading-none text-ink md:h-12 md:w-12"
          style={{ background: tint(hue, 0.2), boxShadow: `inset 0 0 0 1px ${tint(hue, 0.45)}` }}
        >
          {glyph}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            <span aria-hidden className="inline-block h-1.5 w-6 rounded-full" style={{ background: hue }} />
            {kicker}
          </p>
          <h2 id={`${id}-title`} className="mt-0.5 font-serif text-2xl font-semibold leading-tight text-ink md:text-3xl">
            {title}
          </h2>
          {lede && <div className="mt-1.5 max-w-3xl">{lede}</div>}
        </div>
      </header>
      {children && <div className="mt-6">{children}</div>}
      {more && (
        <div className="mt-4">
          <Reveal more={moreLabel}>{more}</Reveal>
        </div>
      )}
    </section>
  );
}

/** Text typed or pasted, tidied the way the counts read it: Hebrew's precomposed letters split, Arabic's
 *  presentation forms (ﷲ and the like) turned back into letters. Greek is folded inside lettersOf. */
const tidyInput = (text: string, script: Script) => (script === "hebrew" ? text.normalize("NFD") : script === "arabic" ? text.normalize("NFKC") : text);

/* ---------------- the letter in focus, shared across the page ---------------- */

type Lit = { script: Script; ch: string } | null;
let lit: Lit = null;
let keyScript: Script = "hebrew";
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
/** The letter hovered, focused or tapped (null: none), and which alphabet the key shows. */
export const letterFocus = {
  set(script: Script, ch: string) {
    const k = keyLetter(ch, script);
    if (lit && lit.script === script && lit.ch === k) return;
    lit = { script, ch: k };
    keyScript = script;
    tell();
  },
  clear() {
    if (!lit) return;
    lit = null;
    tell();
  },
  /** The part of the page in use changed alphabet (a tones tab, the counter): the key follows it. */
  script(s: Script) {
    if (keyScript === s) return;
    keyScript = s;
    tell();
  },
};
const useLit = () => useSyncExternalStore(subscribe, () => lit, () => null);
const useKeyScript = () => useSyncExternalStore(subscribe, () => keyScript, () => "hebrew" as Script);

/** What a letter on the page needs to light the key: its data marks and the hover and focus handlers. */
export function letterHover(script: Script, ch: string) {
  return {
    "data-s": script,
    "data-l": keyLetter(ch, script),
    onMouseEnter: () => letterFocus.set(script, ch),
    onMouseLeave: () => letterFocus.clear(),
    onFocus: () => letterFocus.set(script, ch),
    onBlur: () => letterFocus.clear(),
  };
}

/** A letter's row in the alphabet (name, value, note), by its key letter. */
const rowOf = (script: Script, ch: string) => LETTERS_OF[script].find((r) => r.ch === keyLetter(ch, script));
/** "bet, 2: sounds b, or v" for a screen reader or a tooltip. */
export const letterSays = (script: Script, ch: string, value?: number) => {
  const r = rowOf(script, ch);
  const s = soundOf(ch, script);
  return `${r ? r.name : shown(ch)}, ${value ?? r?.value ?? ""}${s ? `: sounds ${s}` : ""}`;
};

/**
 * Every letter on the page with the same key letter lights with the one in focus (beads, chips, key cells): one small
 * style rule, written here, so nothing else re-renders.
 */
export function LetterLight() {
  const l = useLit();
  if (!l) return null;
  const sel = `[data-s="${l.script}"][data-l="${l.ch.replace(/["\\]/g, "")}"]`;
  return <style>{`.lt-l${sel}{box-shadow:0 0 0 2px var(--accent);background:var(--accent-soft)}.lt-b${sel}{stroke:var(--accent);stroke-width:3px;opacity:1}`}</style>;
}

/** Below 1024px the key is at the end of the page: the letter in focus is named at the foot of the screen instead. */
export function LetterCaption() {
  const l = useLit();
  if (!l) return null;
  const r = rowOf(l.script, l.ch);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <p className="flex max-w-md items-center gap-3 rounded-full bg-ink px-4 py-2 text-sm text-paper shadow-lg">
        <span lang={LANG[l.script]} className="font-serif text-2xl leading-none">
          {shown(l.ch)}
        </span>
        <span className="min-w-0">
          <strong>{r?.name}</strong> · {r?.value} · <span className="opacity-80">sounds {soundOf(l.ch, l.script)}</span>
        </span>
      </p>
    </div>
  );
}

/* ---------------- which way a script reads ---------------- */

/** "Hebrew reads ← right to left" / "Greek reads left to right →": beside every word and strand. */
export function Dir({ script, short, className = "" }: { script: Script; short?: boolean; className?: string }) {
  const rtl = rtlOf(script);
  return (
    <span dir="ltr" className={`inline-flex items-center gap-1 whitespace-nowrap text-xs text-faint ${className}`}>
      {!short && `${SCRIPT_NAME[script]} reads `}
      {rtl && (
        <span aria-hidden className="text-base leading-none text-accent-text">
          ←
        </span>
      )}
      {rtl ? "right to left" : "left to right"}
      {!rtl && (
        <span aria-hidden className="text-base leading-none text-accent-text">
          →
        </span>
      )}
    </span>
  );
}

/* ---------------- a word, letter by letter ---------------- */

/** A word's letters as chips: the letter, its value, and (named) its name; each lights the letter key. */
export function LetterChips({ letters, script, total, named }: { letters: Letter[]; script: Script; total?: number; named?: boolean }) {
  const sum = total ?? letters.reduce((a, l) => a + l.value, 0);
  return (
    <div className="space-y-1">
      <div dir={rtlOf(script) ? "rtl" : "ltr"} className="flex flex-wrap items-end gap-1.5" role="group" aria-label={`${letters.length} letters, total ${sum}`}>
        {letters.map((l, i) => (
          <span key={i} className="flex items-end gap-1.5">
            {i > 0 && letters[i - 1].word !== l.word && <span className="w-2" aria-hidden />}
            <button
              type="button"
              {...letterHover(script, l.ch)}
              onClick={() => letterFocus.set(script, l.ch)}
              aria-label={letterSays(script, l.ch, l.value)}
              title={l.ch === "\u0345" ? "iota written under a letter" : letterSays(script, l.ch, l.value)}
              className="lt-l flex min-h-11 min-w-11 flex-col items-center justify-center rounded-xl bg-raised px-1.5 py-1 outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
            >
              <span lang={LANG[script]} className="font-serif text-2xl leading-tight text-ink">
                {shown(l.ch)}
              </span>
              <span dir="ltr" className="text-xs font-semibold tabular-nums" style={{ color: SIZE_COLOUR[sizeOf(l.value)] }}>
                {l.value}
              </span>
              {named && (
                <span dir="ltr" className="max-w-16 truncate text-[10px] leading-tight text-faint">
                  {rowOf(script, l.ch)?.name.replace("final ", "final\u00a0")}
                </span>
              )}
            </button>
          </span>
        ))}
        <span dir="ltr" className="px-1 pb-2 text-xl text-ink">
          = <strong className="tabular-nums">{n(sum)}</strong>
        </span>
      </div>
      <Dir script={script} />
    </div>
  );
}

/* ---------------- which words share a value ---------------- */

/** A word that makes a value: its spelling, how often it appears, its first verse, and (Hebrew and Greek, from the
 *  interlinear's most common reading of it; a few Quran words) its Latin spelling and English. */
type SumWord = [string, number, string] | [string, number, string, string, string];
type SumsFile = { script: Script; source: string; spellings: number; values: Record<string, [number, ...SumWord[]]> };
const sumsCache = new Map<Script, Promise<SumsFile>>();
function loadSums(script: Script) {
  let p = sumsCache.get(script);
  if (!p) {
    p = fetch(`/letter-sums/${script}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SumsFile>;
    });
    p.catch(() => sumsCache.delete(script));
    sumsCache.set(script, p);
  }
  return p;
}
function useSums(script: Script, on = true) {
  const [got, setGot] = useState<{ script: Script; file: SumsFile } | "error" | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    loadSums(script).then(
      (file) => live && setGot({ script, file }),
      () => live && setGot("error"),
    );
    return () => {
      live = false;
    };
  }, [script, on]);
  return got && got !== "error" && got.script === script ? got.file : got === "error" ? "error" : null;
}

/** A first-verse reference from the sums file ("gen.2.4") as a name and a link. */
function refOf(script: Script, ref: string) {
  const t = LETTER_TEXT_OF[script];
  const [book, c, v] = ref.split(".");
  return { name: letterRefName(t, book, Number(c), v), href: letterReadHref(t, book, Number(c), v) };
}

/**
 * "39 spellings in the Hebrew Bible add up to 26": the honest line under every count, with the most common of them.
 * `onPick` counts one of them.
 */
export function SharedValue({ script, value, self, onPick }: { script: Script; value: number; self?: string; onPick?: (w: string) => void }) {
  const sums = useSums(script, value > 0);
  if (value <= 0) return null;
  if (sums === "error") return <p className="text-xs text-faint">The list of words that share this value couldn&rsquo;t load. Try again later.</p>;
  if (!sums) return <p className="text-xs text-faint">Looking for other words that make {n(value)}&hellip;</p>;
  const row = sums.values[String(value)];
  const t = LETTER_TEXT_OF[script];
  if (!row) return <p className="text-sm text-muted">No word in the {t.short} adds up to exactly {n(value)}.</p>;
  const [count, ...top] = row;
  const others = top.filter(([w]) => w !== self);
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">
        <strong className="text-ink">{n(count)}</strong> different spelling{count === 1 ? "" : "s"} in the {t.short} add{count === 1 ? "s" : ""} up to{" "}
        <strong className="tabular-nums text-ink">{n(value)}</strong>.{count > 1 ? " Sharing a number is common; it isn\u2019t a link by itself." : ""}
      </p>
      {others.length > 0 && (
        <ul dir={rtlOf(script) ? "rtl" : "ltr"} className="flex flex-wrap gap-1.5" aria-label="The most common">
          {others.map(([w, times, ref, say, means]) => {
            const r = refOf(script, ref);
            return (
              <li key={w} className="flex items-center gap-1 rounded-2xl bg-raised text-sm">
                {/* the word, with its Latin spelling and English under it (his note on 888: "whats the english equivalent?") */}
                {onPick ? (
                  <button type="button" onClick={() => onPick(w)} className="flex min-h-11 flex-col items-center justify-center rounded-2xl px-3 py-1 leading-tight hover:bg-accent-soft" aria-label={`Count ${w}${means ? `, ${say}: ${means}` : ""}`}>
                    <span lang={LANG[script]} className="font-serif text-base text-ink">
                      {w}
                    </span>
                    {means && (
                      <span dir="ltr" className="text-[11px]">
                        <span className="italic text-muted">{say}</span> <span className="text-ink">{means}</span>
                      </span>
                    )}
                  </button>
                ) : (
                  <span className="flex min-h-11 flex-col items-center justify-center px-3 py-1 leading-tight">
                    <span lang={LANG[script]} className="font-serif text-base text-ink">
                      {w}
                    </span>
                    {means && (
                      <span dir="ltr" className="text-[11px]">
                        <span className="italic text-muted">{say}</span> <span className="text-ink">{means}</span>
                      </span>
                    )}
                  </span>
                )}
                <Link href={r.href} dir="ltr" className="flex min-h-11 items-center pe-3 text-[11px] text-faint hover:text-accent hover:underline" title={`${n(times)} times; first in ${r.name}`}>
                  {r.name}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------- count a word ---------------- */

/** Another part of the page (the famous numbers, a verse's word) sends a word to the counter. */
const COUNT_EVENT = "va-letters:count";
export function sendToCounter(text: string, script: Script) {
  window.dispatchEvent(new CustomEvent(COUNT_EVENT, { detail: { text, script } }));
  const el = document.getElementById("count");
  el?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  el?.focus({ preventScroll: true });
}

/** The number each alphabet's last chip offers, to see the words that make it. */
const TRY_NUMBER: Record<Script, number> = { hebrew: 26, greek: 888, arabic: 66 };
/** The lede's examples, in the alphabet chosen: the English word, the word it gives, a name, a second word to type. */
const EXAMPLE: Record<Script, { en: string; say: string; name: string; other: string }> = {
  hebrew: { en: "peace", say: "shalom", name: "David", other: "shalom" },
  greek: { en: "word", say: "logos", name: "Christos", other: "logos" },
  arabic: { en: "light", say: "nur", name: "Maryam", other: "salam" },
};

/** The page's own English for words it shows elsewhere (the famous numbers and the cards), by bare spelling: what the
 *  counter falls back to for a word the shared-value list has no English for (every Quran word). */
let ownEnglish: Map<string, { say: string; means: string }> | null = null;
function ownEnglishFor(script: Script, bare: string) {
  if (!ownEnglish) {
    const m = new Map<string, { say: string; means: string }>();
    const add = (s: Script, w: string, say: string, means: string) => m.set(`${s}:${bareSpelling(w, s)}`, { say, means });
    for (const f of LETTER_FACTS) for (const w of f.words ?? []) add(w.script, w.word, w.say, w.means);
    for (const f of FAMOUS) for (const p of f.parts.concat(f.alt?.parts ?? [])) if (p.w.length > 1) add(f.script, p.w, p.say, p.en);
    ownEnglish = m;
  }
  return ownEnglish.get(`${script}:${bare}`);
}

/**
 * The English under a counted word typed or picked in its own letters (my brother, hub fee6cfd5: "clicking a suggested
 * different spelling loads it properly but then the English no longer shows"): from the shared-value list (Hebrew and
 * Greek), else the page's own words, else the counter's word list. A word none of them knows says so, with the first
 * verse it is in, where the English translation is.
 */
function WordEnglish({ script, words }: { script: Script; words: { text: string; value: number }[] }) {
  const sums = useSums(script);
  if (!sums) return null;
  const rows = words.slice(0, 12).map((w) => {
    const bare = bareSpelling(w.text, script);
    const list = sums === "error" ? undefined : sums.values[String(w.value)];
    const hit = list ? (list.slice(1) as SumWord[]).filter((x) => x[0] === bare)[0] : undefined;
    const got = hit && hit.length === 5 ? { say: hit[3] as string, means: hit[4] as string } : (ownEnglishFor(script, bare) ?? englishForWord(bare, script));
    return { text: w.text, got, ref: hit ? refOf(script, hit[2]) : null };
  });
  return (
    <ul dir={rtlOf(script) ? "rtl" : "ltr"} className="flex flex-wrap gap-2" aria-label="In English">
      {rows.map((r, i) => (
        <li key={i} className="flex flex-col items-center rounded-2xl bg-panel px-3 py-1.5 text-center leading-tight">
          <span lang={LANG[script]} className="font-serif text-2xl text-ink">
            {r.text}
          </span>
          {r.got ? (
            <span dir="ltr" className="text-sm">
              <span className="italic text-muted">{r.got.say}</span> <strong className="font-semibold text-ink">&ldquo;{r.got.means}&rdquo;</strong>
            </span>
          ) : (
            <span dir="ltr" className="text-xs text-faint">
              no English for it here
              {r.ref && (
                <Link href={r.ref.href} className="flex min-h-11 items-center justify-center text-accent hover:underline">
                  Read it in {r.ref.name}
                </Link>
              )}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
const KEY_NOTE: Record<Script, string> = {
  hebrew:
    "Hebrew is written mostly without vowels, so a Latin spelling is only a guess: a word's first vowel becomes aleph, i or y yod, o or u vav, a and e drop out; sh ש, ch ח, kh כ, ts or tz צ, v ב, w ו, ' aleph, ` ayin. Common words (Elohim, shalom, David, Yeshua) use their usual spelling.",
  greek: "Greek maps letter for letter: e ε, ē η, o ο, ō or w ω, th θ, ph φ, ch χ, ps ψ, x ξ, u or y υ; an h before a first vowel is a breathing and isn't counted; a last s is ς.",
  arabic:
    "Arabic writes long vowels but not short ones: write them doubled (aa ا, ii ي, uu و); a word's first vowel becomes alif; a doubled consonant is written once. Capitals inside a word or dotted letters give the heavy letters (H or ḥ ح, S ص, D ض, T ط, Z ظ); ' hamza, ` ʿayn. Common words (Allah, Muhammad, salam) use their usual spelling.",
};

/** A segmented choice of the three alphabets, each with the way it reads. */
function ScriptPicker({ value, onPick, label, compact }: { value: Script; onPick: (s: Script) => void; label: string; compact?: boolean }) {
  return (
    <div role="group" aria-label={label} className="inline-grid grid-cols-3 gap-1 rounded-2xl bg-panel p-1">
      {SCRIPTS.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={value === s}
          onClick={() => onPick(s)}
          className={`flex min-h-11 flex-col items-center justify-center rounded-xl px-3 text-sm font-medium leading-tight outline-none focus-visible:ring-2 focus-visible:ring-accent sm:flex-row sm:gap-1.5 ${compact ? "lg:flex-col lg:gap-0 lg:px-1 lg:text-xs xl:flex-row xl:gap-1.5 xl:px-3 xl:text-sm" : ""} ${value === s ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised hover:text-ink"}`}
        >
          <span>
            <span lang={LANG[s]} aria-hidden className="me-1 font-serif">
              {FIRST_LETTER[s]}
            </span>
            {SCRIPT_NAME[s]}
          </span>
          {!compact && (
            <span aria-hidden className="text-[11px] font-normal opacity-80">
              {rtlOf(s) ? "← reads" : "reads →"}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** The most a word or name can be (typed, and in a shared link alike). */
const INPUT_MAX = 120;

/** The counter's state in the page's address (?w=…&s=…, &sp=1 when an English word is spelled letter by letter), kept
 *  current so the top bar's Share sends the count as it is (my brother, hub fee6cfd5: Share in the top bar, not
 *  "copy a link to this count"). Debounced: Safari limits replaceState calls. */
function useCountInAddress(trimmed: string, script: Script, spell: boolean) {
  const ready = useRef(false);
  useEffect(() => {
    // (the first run is the page opening: the address it came with is left alone)
    if (!ready.current) {
      ready.current = true;
      return;
    }
    const id = window.setTimeout(() => {
      try {
        const q = new URLSearchParams(window.location.search);
        q.delete("w");
        q.delete("s");
        q.delete("sp");
        if (trimmed) {
          q.set("w", trimmed.slice(0, INPUT_MAX));
          q.set("s", script);
          if (spell) q.set("sp", "1");
        }
        const search = q.toString();
        const hash = trimmed ? "#count" : window.location.hash === "#count" ? "" : window.location.hash;
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}${hash}`);
      } catch {
        /* too many history updates, or a sandboxed frame: the counter still works */
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [trimmed, script, spell]);
}

export function WordCounter() {
  const [picked, setPicked] = useState<Script>("hebrew");
  const [input, setInput] = useState("");
  // an English word with a word on the list ("peace") is counted as that word (שלום) unless asked to spell its letters:
  // `spellFor` is the text (lower case) the reader chose to spell, so a new word goes back to its meaning
  const [spellFor, setSpellFor] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLDivElement>(null);
  // a word sent from elsewhere on the page, or opened from a link (?w=…&s=…&sp=1)
  useEffect(() => {
    const take = (text: string, script: Script, spell = false) => {
      setPicked(script);
      setInput(text);
      setSpellFor(spell ? text.trim().toLowerCase() : "");
    };
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ text: string; script: Script }>).detail;
      if (d) take(d.text, d.script);
    };
    window.addEventListener(COUNT_EVENT, on);
    try {
      const q = new URLSearchParams(window.location.search);
      const w = q.get("w");
      const s = q.get("s") as Script | null;
      if (w) take(w.slice(0, INPUT_MAX), s && SCRIPTS.includes(s) ? s : (scriptOf(w) ?? "hebrew"), q.get("sp") === "1");
    } catch {
      /* no query */
    }
    return () => window.removeEventListener(COUNT_EVENT, on);
  }, []);

  const trimmed = input.trim();
  const asNumber = /^\d{1,5}$/.test(trimmed) ? Number(trimmed) : null;
  const native = scriptOf(input);
  // letters typed in a script choose it; Latin letters use the script picked above
  const script: Script = native && !hasLatin(input) ? native : picked;
  const latin = asNumber === null && hasLatin(input);
  const known = latin && knownSpelling(input, script);
  // "peace" with Hebrew picked: the Hebrew word for peace (a name or a usual spelling like "shalom" or "David" wins)
  const meaningWord = latin && !known ? wordForEnglish(trimmed, script) : undefined;
  const spell = !!meaningWord && spellFor === trimmed.toLowerCase();
  const byMeaning = !!meaningWord && !spell;
  const letterText = byMeaning ? meaningWord.word : latin ? fromLatin(input, script) : tidyInput(input, script);
  // (a typed word is short: counted each render; the React Compiler keeps it from re-running needlessly)
  const letters = asNumber === null ? lettersOf(letterText, script) : [];
  const total = letters.reduce((a, l) => a + l.value, 0);
  const words = wordsOf(letterText, script);
  const lookup = asNumber ?? total;
  // "shalom" -> peace: the English for a Latin spelling, both ways
  const english = latin && !byMeaning ? englishForSpelling(trimmed, script) : undefined;
  const elsewhere = latin && !known ? otherScriptsFor(trimmed, script) : [];
  // the letter key shows the alphabet being counted
  useEffect(() => {
    if (trimmed) letterFocus.script(script);
  }, [script, trimmed]);
  useCountInAddress(trimmed, script, spell);

  const pick = (s: Script) => {
    setPicked(s);
    letterFocus.script(s);
    // native letters of another script would keep choosing their own: start fresh
    if (native && native !== s && !hasLatin(input)) setInput("");
  };
  // a word picked from a list: count it, and bring the result (with its English) back into view if it's above
  const pickWord = (w: string) => {
    setInput(w);
    window.requestAnimationFrame(() => {
      const el = result.current;
      if (el && el.getBoundingClientRect().top < 100) el.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    });
  };
  const example = EXAMPLE[script];
  const modeBtn = (on: boolean) =>
    `min-h-11 rounded-xl px-3 text-sm font-medium leading-tight outline-none focus-visible:ring-2 focus-visible:ring-accent ${on ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised hover:text-ink"}`;

  return (
    <LetterSection
      id="count"
      hue={HUE.count}
      glyph="∑"
      kicker="Count a word or name"
      title="Count any word or name"
      lede={
        <p>
          Type a word or a name in English: <em>{example.en}</em> gives the {SCRIPT_NAME[script]} word for {example.en}, <em>{example.say}</em>, and its total; a
          common name like <em>{example.name}</em> gets its usual {SCRIPT_NAME[script]} spelling, and others are spelled letter by letter. You can also type <em>{example.other}</em> to see what it means, paste
          the real letters, or type a number to see which words make it.
        </p>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-sm text-faint">Count it in</span>
          <ScriptPicker value={script} onPick={pick} label="Count it in" />
        </div>
        <div className="flex max-w-2xl gap-2">
          <input
            ref={box}
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, INPUT_MAX))}
            dir="auto"
            lang={native ? LANG[native] : undefined}
            placeholder={`A word or name in English, e.g. ${script === "hebrew" ? "peace, or David" : script === "greek" ? "word, or Petros" : "light, or Maryam"}`}
            aria-label="A word or name in English letters (or in Hebrew, Greek or Arabic), or a number"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-h-12 min-w-0 flex-1 rounded-2xl border border-line bg-raised px-4 font-serif text-xl text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          {input && (
            <button type="button" onClick={() => (setInput(""), box.current?.focus())} className="min-h-12 min-w-12 rounded-2xl text-muted outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent" aria-label="Clear">
              ✕
            </button>
          )}
        </div>
        {/* try words, English first: "love · אהבה ahavah · 13" */}
        <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label={`Words to try in ${SCRIPT_NAME[script]}`}>
          <span className="me-1 shrink-0 text-sm text-faint">Try</span>
          {TRY_WORDS.filter((t) => t.script === script).map((t) => {
            const word = fromLatin(t.say, t.script);
            return (
              <button
                key={`${t.script}-${t.say}`}
                type="button"
                onClick={() => (setPicked(t.script), setInput(t.say), letterFocus.script(t.script))}
                aria-label={`${t.en}: ${t.say} in ${SCRIPT_NAME[t.script]}, ${valueOf(word, t.script)}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-panel px-3 text-sm outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="font-medium text-ink">{t.en}</span>
                <span aria-hidden className="text-faint">·</span>
                <span lang={LANG[t.script]} dir={rtlOf(t.script) ? "rtl" : "ltr"} className="font-serif text-base text-ink">
                  {word}
                </span>
                <span className="italic text-muted">{t.say}</span>
                <span aria-hidden className="text-faint">·</span>
                <span className="font-semibold tabular-nums text-accent-text">{valueOf(word, t.script)}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => (setPicked(script), setInput(String(TRY_NUMBER[script])))} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-panel px-3 text-sm outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent">
            <span className="font-semibold tabular-nums text-accent-text">{TRY_NUMBER[script]}</span>
            <span className="text-muted">which words make it?</span>
          </button>
        </div>
        {/* the result */}
        <div ref={result} aria-live="polite" className="scroll-mt-28 space-y-3">
          {asNumber !== null ? (
            <>
              <p className="text-muted">
                Words in the {LETTER_TEXT_OF[script].short} that add up to <strong className="tabular-nums text-ink">{n(asNumber)}</strong>:
              </p>
              <SharedValue script={script} value={asNumber} onPick={pickWord} />
            </>
          ) : letters.length > 0 ? (
            <>
              {/* an English word on the list: which way it is counted, and a switch (his "Why 1 way and not the other?") */}
              {meaningWord && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-sm text-faint">Counting</span>
                  <div role="group" aria-label="Count it as" className="inline-flex gap-1 rounded-2xl bg-panel p-1">
                    <button type="button" aria-pressed={byMeaning} onClick={() => setSpellFor("")} className={modeBtn(byMeaning)}>
                      The {SCRIPT_NAME[script]} word for &ldquo;{trimmed}&rdquo;
                    </button>
                    <button type="button" aria-pressed={spell} onClick={() => setSpellFor(trimmed.toLowerCase())} className={modeBtn(spell)}>
                      Spelling your letters
                    </button>
                  </div>
                </div>
              )}
              {latin && (
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-muted">
                  {byMeaning ? (
                    <>
                      <span className="font-medium text-ink">{trimmed}</span>
                      <span aria-hidden>→</span>
                      <span lang={LANG[script]} dir={rtlOf(script) ? "rtl" : "ltr"} className="font-serif text-2xl text-ink">
                        {meaningWord.word}
                      </span>
                      <span className="italic">{meaningWord.say}</span>
                      <span className="text-xs text-faint">(the {SCRIPT_NAME[script]} word for {trimmed}; tap &ldquo;Spelling your letters&rdquo; to spell the English instead)</span>
                    </>
                  ) : (
                    <>
                      {english && <span className="font-medium text-ink">{english} ·</span>}
                      <span className="italic">{trimmed}</span>
                      <span aria-hidden>→</span>
                      <span lang={LANG[script]} dir={rtlOf(script) ? "rtl" : "ltr"} className="font-serif text-2xl text-ink">
                        {letterText}
                      </span>
                      <span className="text-xs text-faint">
                        {known ? `(its usual spelling${english ? `: it means \u201c${english}\u201d` : ""})` : spell ? "(your letters, spelled one by one: a guess, not a word)" : "(spelling your letters: our key\u2019s guess; check the letters below)"}
                      </span>
                    </>
                  )}
                </p>
              )}
              {elsewhere.length > 0 && (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  <span>{byMeaning ? "Also" : `\u201c${trimmed}\u201d as a word`} in</span>
                  {elsewhere.map((w) => (
                    <button
                      key={w.script}
                      type="button"
                      onClick={() => (setPicked(w.script), setSpellFor(""), letterFocus.script(w.script))}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-panel px-3 outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {SCRIPT_NAME[w.script]}:
                      <span lang={LANG[w.script]} dir={rtlOf(w.script) ? "rtl" : "ltr"} className="font-serif text-base text-ink">
                        {w.word}
                      </span>
                      <span className="italic">{w.say}</span>
                    </button>
                  ))}
                </p>
              )}
              {/* typed, pasted or picked in its own letters: the English under it */}
              {!latin && <WordEnglish script={script} words={words} />}
              <LetterChips letters={letters} script={script} total={total} named />
              {words.length > 1 && (
                <p dir={rtlOf(script) ? "rtl" : "ltr"} className="text-sm text-faint">
                  {words.map((w, i) => (
                    <span key={i}>
                      {i > 0 && " + "}
                      <span lang={LANG[script]}>{w.text}</span> <span dir="ltr">{w.value}</span>
                    </span>
                  ))}
                </p>
              )}
              <SharedValue script={script} value={lookup} self={bareSpelling(letterText, script)} onPick={pickWord} />
            </>
          ) : trimmed ? (
            <p className="text-muted">No {SCRIPT_NAME[script]} letters to count yet. Try a word above, or another alphabet.</p>
          ) : null}
        </div>
        <Reveal more="How English letters become Hebrew, Greek or Arabic" less="Hide the spelling key">
          <p className="max-w-3xl text-sm">{KEY_NOTE[script]}</p>
        </Reveal>
      </div>
    </LetterSection>
  );
}

/* ---------------- count a verse ---------------- */

type Chosen = { text: LetterText["id"]; book: string; chapter: number; verse: string };
const START: Chosen = { text: "hebrew-bible", book: "psa", chapter: 23, verse: "1" };
const WHOLE = "all";
/** A whole chapter can run to thousands of words: the word list shows this many. */
const WORD_CAP = 300;
/** Verses with the same total: the list shows this many (the count says how many there are). */
const SAME_CAP = 40;

/** Verse counts kept to compare: the verse and its total. */
type Kept = { ref: string; total: number; href: string };

export function VerseCounter() {
  // folded until asked (his note: what is it for?); a link to #verse opens it
  const [open, setOpenState] = useState(false);
  const [ever, setEver] = useState(false); // (once opened it stays mounted: folding keeps the verse chosen)
  const setOpen = (on: boolean) => {
    setOpenState(on);
    if (on) setEver(true);
  };
  useEffect(() => {
    const go = () => {
      if (window.location.hash === "#verse") {
        setOpenState(true);
        setEver(true);
      }
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return (
    <LetterSection
      id="verse"
      hue={HUE.verse}
      glyph="¶"
      kicker="Count a verse"
      title="Count any verse"
      lede={
        <p>
          <strong className="font-medium text-ink">What it&rsquo;s for:</strong> checking a claim yourself. People sometimes point to two verses with the same total; here
          you can count them, and see how many other verses share that total by chance. Any verse of the Hebrew Bible, the Greek New Testament or the Quran, counted
          from the original-language text on this site.
        </p>
      }
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="verse-counter"
        onClick={() => setOpen(!open)}
        className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent ${open ? "bg-panel text-ink hover:bg-raised" : "bg-accent text-accent-ink"}`}
      >
        {open ? "Fold the verse counter" : "Open the verse counter"}
        <span aria-hidden className={`inline-block transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div id="verse-counter" hidden={!open} className="pt-5">
        {ever && <VerseCounterBody />}
      </div>
    </LetterSection>
  );
}

function VerseCounterBody() {
  const [c, setC] = useState<Chosen>(START);
  const [near, setNear] = useState(false);
  const [file, setFile] = useState<{ key: string; book: BookFile } | "error" | null>(null);
  const [word, setWord] = useState<number | null>(null);
  const [kept, setKept] = useState<Kept | null>(null);
  const [same, setSame] = useState<{ key: string; refs: Kept[] } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const t = LETTER_TEXTS.find((x) => x.id === c.text) ?? LETTER_TEXTS[0];
  const key = `${t.work}/${t.version}/${c.book}`;
  // the book's text is fetched only once the counter comes near the screen
  useEffect(() => {
    const el = card.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = setTimeout(() => setNear(true), 0); // (no observer: load it now)
      return () => clearTimeout(id);
    }
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  useEffect(() => {
    if (!near) return;
    let live = true;
    fetchBook(t.work, t.version, c.book).then(
      (book) => live && setFile({ key, book }),
      () => live && setFile("error"),
    );
    return () => {
      live = false;
    };
  }, [near, key, t.work, t.version, c.book]);
  useEffect(() => letterFocus.script(t.script), [t.script]);
  const book = file && file !== "error" && file.key === key ? file.book : null;
  const chapters = book ? Object.keys(book.chapters).map(Number).sort((a, z) => a - z) : [];
  const verses = book?.chapters[String(c.chapter)]?.verses ?? [];
  const chosenVerses = c.verse === WHOLE ? verses : verses.filter((v) => v.v === c.verse);
  const text = chosenVerses.map((v) => v.t).join(" ");
  const letters = useMemo(() => lettersOf(text, t.script), [text, t.script]);
  const words = useMemo(() => wordsOf(text, t.script), [text, t.script]);
  const total = letters.reduce((a, l) => a + l.value, 0);
  const set = (next: Partial<Chosen>) => {
    setC((prev) => ({ ...prev, ...next }));
    setWord(null);
  };
  const pickText = (id: LetterText["id"]) => {
    const nt = LETTER_TEXTS.find((x) => x.id === id) ?? LETTER_TEXTS[0];
    set({ text: id, book: nt.books[0].id, chapter: 1, verse: "1" });
  };
  const rtl = rtlOf(t.script);
  const ref = letterRefName(t, c.book, c.chapter, c.verse === WHOLE ? undefined : c.verse);
  const here: Kept = { ref, total, href: letterReadHref(t, c.book, c.chapter, c.verse === WHOLE ? undefined : c.verse) };
  const bookName = t.books.find((b) => b.id === c.book)?.name ?? t.short;
  const sameKey = `${key}|${total}|${ref}`;
  const sameList = same && same.key === sameKey ? same.refs : null;
  /** Every verse of the loaded book with this total (counted here, in the browser: a book is at most a few thousand verses). */
  const findSame = () => {
    if (!book) return;
    const refs: Kept[] = [];
    for (const ch of Object.keys(book.chapters).map(Number).sort((a, z) => a - z))
      for (const v of book.chapters[String(ch)].verses) {
        if (ch === c.chapter && v.v === c.verse) continue;
        if (valueOf(v.t, t.script) === total) refs.push({ ref: letterRefName(t, c.book, ch, v.v), total, href: letterReadHref(t, c.book, ch, v.v) });
      }
    setSame({ key: sameKey, refs });
  };
  const sel = "min-h-11 min-w-0 rounded-xl border border-line bg-raised px-2 text-sm text-ink";
  return (
    <div ref={card} className="space-y-4">
      <div className="grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="col-span-2 flex flex-col gap-0.5 text-xs text-faint sm:col-span-1">
          Text
          <select value={c.text} onChange={(e) => pickText(e.target.value as LetterText["id"])} className={sel}>
            {LETTER_TEXTS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.short}
              </option>
            ))}
          </select>
        </label>
        {t.books.length > 1 && (
          <label className="col-span-2 flex flex-col gap-0.5 text-xs text-faint sm:col-span-1">
            Book
            <select value={c.book} onChange={(e) => set({ book: e.target.value, chapter: 1, verse: "1" })} className={sel}>
              {t.books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-0.5 text-xs text-faint">
          {t.id === "quran" ? "Surah" : "Chapter"}
          <select value={c.chapter} onChange={(e) => set({ chapter: Number(e.target.value), verse: "1" })} className={sel} disabled={!book}>
            {(chapters.length ? chapters : [c.chapter]).map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 text-xs text-faint">
          Verse
          <select value={c.verse} onChange={(e) => set({ verse: e.target.value })} className={sel} disabled={!book}>
            {(verses.length ? verses.map((v) => v.v) : [c.verse === WHOLE ? "1" : c.verse]).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
            <option value={WHOLE}>whole {t.id === "quran" ? "surah" : "chapter"}</option>
          </select>
        </label>
      </div>
      {file === "error" ? (
        <p className="text-muted">This text couldn&rsquo;t load. Check the connection and try again.</p>
      ) : !book ? (
        <p className="text-faint">{near ? "Loading the text…" : " "}</p>
      ) : !chosenVerses.length ? (
        <p className="text-muted">That verse isn&rsquo;t in this text.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold text-ink">{ref}</h3>
            <span className="flex flex-wrap items-center gap-x-3 text-xs text-faint">
              {t.name} <Dir script={t.script} />
            </span>
          </div>
          <p dir={rtl ? "rtl" : "ltr"} lang={LANG[t.script]} className={`font-serif text-2xl leading-relaxed text-ink ${c.verse === WHOLE ? "max-h-72 overflow-y-auto" : ""}`}>
            {text}
          </p>
          <p className="text-muted">
            {n(letters.length)} letters · {n(words.length)} words · total <strong className="text-lg tabular-nums text-ink">{n(total)}</strong>
          </p>
          {/* compare two verses; find the same total in this book */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            {kept && kept.ref !== ref ? (
              <p className="text-ink">
                {kept.ref} <strong className="tabular-nums">{n(kept.total)}</strong> · {ref} <strong className="tabular-nums">{n(total)}</strong> ·{" "}
                {kept.total === total ? <span className="text-ink">the same total</span> : <span className="text-muted">{n(Math.abs(kept.total - total))} apart</span>}{" "}
                <button type="button" onClick={() => setKept(null)} className="min-h-11 min-w-11 px-1 text-faint hover:text-ink" aria-label="Stop comparing">
                  ✕
                </button>
              </p>
            ) : (
              <button type="button" onClick={() => setKept(here)} className="min-h-11 font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                {kept ? `Keeping ${ref}: pick another verse to compare` : "Keep this total, then pick a verse to compare"}
              </button>
            )}
            {c.verse !== WHOLE && !sameList && (
              <button type="button" onClick={findSame} className="min-h-11 font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
                Find verses in {bookName} with the same total
              </button>
            )}
          </div>
          {sameList && (
            <div aria-live="polite" className="space-y-1.5 text-sm">
              <p className="text-muted">
                {sameList.length === 0 ? `No other verse in ${bookName} adds up to ${n(total)}.` : `${n(sameList.length)} other verse${sameList.length === 1 ? "" : "s"} in ${bookName} add${sameList.length === 1 ? "s" : ""} up to ${n(total)}${sameList.length > SAME_CAP ? ` (the first ${SAME_CAP} shown)` : ""}:`}
              </p>
              {sameList.length > 0 && (
                <ul className="flex flex-wrap gap-x-4 gap-y-0">
                  {sameList.slice(0, SAME_CAP).map((r) => (
                    <li key={r.ref}>
                      <Link href={r.href} className="inline-flex min-h-11 items-center text-accent hover:underline">
                        {r.ref}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {sameList.length > 0 && <p className="text-xs text-faint">Totals match often. A match isn&rsquo;t a link between verses.</p>}
            </div>
          )}
          <details className="text-muted" open={c.verse !== WHOLE && words.length <= 20}>
            <summary className="min-h-11 cursor-pointer py-2 text-sm">Each word&rsquo;s value (tap one for its letters)</summary>
            <ul dir={rtl ? "rtl" : "ltr"} className="mt-2 flex flex-wrap gap-1.5">
              {words.slice(0, WORD_CAP).map((w, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={word === i}
                    onClick={() => setWord(word === i ? null : i)}
                    className={`min-h-11 rounded-xl px-2.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent ${word === i ? "bg-accent-soft" : "bg-raised hover:bg-accent-soft"}`}
                  >
                    <span lang={LANG[t.script]} className="font-serif text-lg text-ink">
                      {w.text}
                    </span>{" "}
                    <span className="text-sm tabular-nums text-faint">{w.value}</span>
                  </button>
                </li>
              ))}
            </ul>
            {words.length > WORD_CAP && <p className="mt-1 text-xs text-faint">The first {WORD_CAP} words are shown; pick one verse to see every word.</p>}
            {word !== null && words[word] && (
              <div className="mt-3 space-y-2">
                <LetterChips letters={lettersOf(words[word].text, t.script)} script={t.script} named />
                <button type="button" onClick={() => sendToCounter(words[word].text, t.script)} className="min-h-11 text-sm font-medium text-accent hover:underline">
                  Which other words make {words[word].value}? →
                </button>
              </div>
            )}
          </details>
          <Link href={here.href} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
            Read {ref} in context, with an English translation →
          </Link>
        </>
      )}
    </div>
  );
}

/* ---------------- the famous numbers ---------------- */

/** Each famous number's plain English name, for the gallery (his note: English first); the words counted and their
 *  English are on the number itself (letter-examples.ts `parts`). */
const FAMOUS_EN: Record<string, { en: string }> = {
  yhwh: { en: "The name of God" },
  chai: { en: "Life" },
  "one-love": { en: "\u201cOne\u201d and \u201clove\u201d, 13 each" },
  eliezer: { en: "Eliezer, read as Abram\u2019s 318 men" },
  beast: { en: "One proposal for the beast\u2019s number" },
  "chi-xi-stigma": { en: "666, written in letters" },
  lateinos: { en: "\u201cThe Latin man\u201d" },
  iesous: { en: "Jesus" },
  "alpha-omega": { en: "The first and last letters" },
  bismillah: { en: "In the name of God" },
  "alif-lam-mim": { en: "Letters that open surahs" },
  hafez: { en: "A poet\u2019s year" },
};
/** The number a tile shows: the value, or the pair where a tile is about two (1 and 800, 13 and 13; the beast's tile shows 666, the words on it, and its story adds 616). */
const famousNumber = (f: Famous) => (f.id === "alpha-omega" ? "1 · 800" : f.id === "one-love" ? "13 · 13" : n(f.value));

/** The words counted, each in its own letters with how to say it, its English and its value. */
function CountedWords({ parts, script }: { parts: FamousPart[]; script: Script }) {
  return (
    <span dir={rtlOf(script) ? "rtl" : "ltr"} className="flex flex-wrap gap-x-3 gap-y-1">
      {parts.map((p) => (
        <span key={p.w} className="flex flex-col items-start leading-tight">
          <span lang={LANG[script]} className="font-serif text-lg text-ink">
            {p.w}
          </span>
          <span dir="ltr" className="text-xs">
            <span className="italic text-muted">{p.say}</span> <span className="text-ink">{p.en}</span> <span className="tabular-nums text-faint">{valueOf(p.w, script)}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
/** A tile's words: its own, and the second word too where the tile is about both (one and love). */
const tileParts = (f: Famous) => (f.id === "one-love" && f.alt ? f.parts.concat(f.alt.parts) : f.parts);

/** How many tiles a row holds at this width (the story opens under the chosen tile's row). */
function useCols() {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("resize", changed);
      return () => window.removeEventListener("resize", changed);
    },
    () => (window.matchMedia("(min-width: 1536px)").matches ? 4 : window.matchMedia("(min-width: 640px)").matches ? 3 : 2),
    () => 2,
  );
}

function FamousStory({ f, onClose }: { f: Famous; onClose: () => void }) {
  const letters = useMemo(() => lettersOf(f.word, f.script), [f]);
  const total = valueOf(f.word, f.script);
  const en = FAMOUS_EN[f.id];
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), [f.id]);
  return (
    <div id="famous-story" role="region" aria-labelledby="famous-story-h" className="space-y-3 rounded-3xl bg-panel p-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">{famousNumber(f)}</p>
          <h3 id="famous-story-h" ref={head} tabIndex={-1} className="font-serif text-2xl font-semibold text-ink outline-none">
            {en ? en.en : f.title}
          </h3>
          <p className="text-sm text-faint">{f.title}</p>
        </div>
        <button type="button" onClick={onClose} className="min-h-11 min-w-11 rounded-full text-muted outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent" aria-label="Close">
          ✕
        </button>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <CountedWords parts={f.parts} script={f.script} />
          <p className="rounded-2xl bg-raised px-3 py-2 text-sm text-ink">
            <strong className="font-semibold">What is counted: </strong>
            {f.counted}
          </p>
          <p className="text-sm text-muted">{f.say}</p>
          <LetterChips letters={letters} script={f.script} total={total} named />
          {f.alt && (
            <>
              <p className="text-sm text-muted">{f.alt.say}</p>
              <CountedWords parts={f.alt.parts} script={f.script} />
              <LetterChips letters={lettersOf(f.alt.word, f.script)} script={f.script} named />
            </>
          )}
        </div>
        <div className="space-y-3">
          <p className="text-ink">{f.note}</p>
          {f.id !== "alpha-omega" && f.id !== "chi-xi-stigma" && <SharedValue script={f.script} value={total} self={lettersOf(f.word, f.script).map((l) => l.ch).join("")} />}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <button type="button" onClick={() => sendToCounter(f.word, f.script)} className="min-h-11 font-medium text-accent hover:underline">
              Open in the counter ↑
            </button>
            {f.link && (
              <Link href={f.link.href} className="inline-flex min-h-11 items-center text-accent hover:underline">
                {f.link.text} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FamousNumbers() {
  const sy = SEFER_YETZIRAH;
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false); // (a phone shows the first six until asked)
  const [scrollTo, setScrollTo] = useState("");
  useEffect(() => {
    if (!scrollTo) return;
    document.getElementById(`famous-${scrollTo}`)?.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- done once it is on the page
    setScrollTo("");
  }, [scrollTo, all]);
  const cols = useCols();
  // "#famous-<id>": open that one
  useEffect(() => {
    const go = () => {
      const id = /^#famous-(.+)$/.exec(window.location.hash)?.[1];
      if (id && FAMOUS.some((f) => f.id === id)) {
        setOpen(id);
        setAll(true);
        setScrollTo(id);
      }
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const at = FAMOUS.findIndex((f) => f.id === open);
  // the story goes after the last tile of the chosen tile's row
  const after = at < 0 ? -1 : Math.min(FAMOUS.length - 1, Math.floor(at / cols) * cols + cols - 1);
  const close = () => {
    const id = open;
    setOpen("");
    window.setTimeout(() => document.getElementById(`famous-${id}`)?.focus(), 0);
  };
  return (
    <LetterSection
      id="famous"
      hue={HUE.famous}
      glyph="№"
      kicker="Famous numbers"
      title="The numbers people ask about"
      lede={<p>Each tile shows exactly the words counted, with their English. Pick one for what is and isn&rsquo;t counted, and what each tradition does with it.</p>}
      more={
        <div className="max-w-3xl space-y-2">
          <h3 className="font-serif text-lg font-semibold text-ink">The Sefer Yetzirah&rsquo;s twenty-two letters</h3>
          <p className="text-sm text-muted">
            The Book of Formation doesn&rsquo;t add letters up. It builds the world from &ldquo;thirty-two paths&rdquo;: ten numbers and the twenty-two letters, which it sorts
            into three groups (1:2).
          </p>
          <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1 text-sm">
            {(
              [
                ["3 mothers", sy.mothers, "air, water, fire"],
                ["7 doubles", sy.doubles, "letters with two sounds"],
                ["12 simple", sy.simple, ""],
              ] as const
            ).map(([label, letters, what]) => (
              <div key={label} className="contents">
                <dt className="text-xs text-faint">{label}</dt>
                <dd>
                  <span lang="he" dir="rtl" className="font-serif text-xl tracking-widest text-ink">
                    {letters.split("").map((ch, i) => (
                      <span key={i} {...letterHover("hebrew", ch)} className="lt-l rounded px-0.5">
                        {ch}
                      </span>
                    ))}
                  </span>
                  {what && <span className="ms-2 text-xs text-faint">{what}</span>}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted">
            3 + 7 + 12 = {sy.mothers.length + sy.doubles.length + sy.simple.length}. Set on a sphere, every pair of letters is a &ldquo;gate&rdquo;: 22 × 21 ÷ 2 = {sy.gates} gates (2:4).{" "}
            <Link href="/read/sepher-yetzirah/sepher-yetzirah/1" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Read the Sefer Yetzirah →
            </Link>
          </p>
        </div>
      }
      moreLabel="The Sefer Yetzirah's twenty-two letters"
    >
      <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 2xl:grid-cols-4">
        {FAMOUS.map((f, i) => {
          const en = FAMOUS_EN[f.id];
          const on = open === f.id;
          return (
            <FamousTile key={f.id} f={f} en={en?.en ?? f.title} on={on} folded={!all && i >= PHONE_FAMOUS} onPick={() => setOpen(on ? "" : f.id)}>
              {i === after && at >= 0 && <FamousStory key={FAMOUS[at].id} f={FAMOUS[at]} onClose={close} />}
            </FamousTile>
          );
        })}
      </ul>
      {!all && FAMOUS.length > PHONE_FAMOUS && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-11 text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent sm:hidden">
          See all {FAMOUS.length} numbers →
        </button>
      )}
    </LetterSection>
  );
}

/** A phone shows this many tiles until "See all". */
const PHONE_FAMOUS = 6;

function FamousTile({ f, en, on, folded, onPick, children }: { f: Famous; en: string; on: boolean; folded?: boolean; onPick: () => void; children?: ReactNode }) {
  return (
    <>
      <li className={`min-w-0 ${folded ? "hidden sm:block" : ""}`}>
        <button
          id={`famous-${f.id}`}
          type="button"
          aria-expanded={on}
          aria-controls={on ? "famous-story" : undefined}
          onClick={onPick}
          className={`group flex h-full min-h-24 w-full flex-col items-start gap-1 rounded-3xl px-4 py-3 text-left outline-none transition hover:-translate-y-0.5 hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${on ? "bg-accent-soft" : "bg-panel"}`}
        >
          <span className="font-serif text-2xl font-semibold leading-none tabular-nums text-accent-text sm:text-3xl md:text-4xl">{famousNumber(f)}</span>
          <span className="font-medium leading-snug text-ink">{en}</span>
          <span className="mt-auto block w-full pt-1">
            <CountedWords parts={tileParts(f)} script={f.script} />
          </span>
          <Dir script={f.script} short />
        </button>
      </li>
      {children && <li className="col-span-full">{children}</li>}
    </>
  );
}

/* ---------------- the letter key ---------------- */

const TABLE_NOTE: Record<Script, string> = {
  hebrew:
    "Gematria, standard count (mispar hechrechi): the final forms count as their usual letter. In the \u201cgreat\u201d count (mispar gadol) they are 500 to 900. Vowel points and chanting marks aren\u2019t counted. 15 and 16 are written ט״ו and ט״ז (9 + 6, 9 + 7), not with letters that spell part of God\u2019s name.",
  greek:
    "Isopsephy, the Milesian numerals: three letters dropped from the alphabet stayed on as numbers, stigma (or digamma) 6, koppa 90 and sampi 900. Capitals count as small letters; accents and breathings aren\u2019t counted; an iota written under a letter counts as iota.",
  arabic:
    "Abjad in the eastern (Mashriqi) order, named for its first letters a-b-j-d. The western (Maghribi) order gives six letters other values. Hamza on a seat counts as its seat (أ 1, ؤ 6, ئ 10) and a lone ء as 1; ta marbuta ة counts 5 (some count 400); vowel marks and the small alif aren\u2019t counted. Persian letters take the value of their Arabic parent (پ 2, چ 3, ژ 7, گ 20).",
};
const SYSTEM_NAME: Record<Script, string> = { hebrew: "Gematria", greek: "Isopsephy", arabic: "Abjad" };

/**
 * The letter key (held on the right from 1024px; the end of the page below that): one alphabet at a time, each letter
 * with its value and name, the one in focus (hovered or focused anywhere on the page, or tapped here) shown large with
 * its sound. Replaces the old value tables (#tables).
 */
export function LetterKey() {
  const s = useKeyScript();
  const l = useLit();
  const [picked, setPicked] = useState<Record<Script, string>>({ hebrew: "א", greek: "α", arabic: "ا" });
  const ch = l && l.script === s ? l.ch : picked[s];
  const row = rowOf(s, ch) ?? LETTERS_OF[s][0];
  return (
    <section id="tables" tabIndex={-1} aria-labelledby="tables-h" className="lt-key scroll-mt-28 space-y-4 rounded-3xl bg-panel p-5 outline-none lg:max-h-[calc(var(--tool-room,calc(100vh-7.625rem))-0.25rem)] lg:overflow-y-auto lg:p-3 xl:p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Letter key</p>
        <h2 id="tables-h" className="font-serif text-xl font-semibold text-ink">
          What each letter is worth
        </h2>
        <p className="mt-1 text-sm text-muted">Point at or tap any letter on the page to see it here.</p>
      </div>
      <ScriptPicker value={s} onPick={(x) => letterFocus.script(x)} label="Alphabet" compact />
      {/* the letter in focus, large */}
      <div className="flex items-center gap-4">
        <span lang={LANG[s]} aria-hidden className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-paper font-serif text-5xl text-ink">
          {row.ch}
        </span>
        <div className="min-w-0">
          <p className="font-serif text-xl font-semibold leading-tight text-ink">
            {row.name} <span className="tabular-nums" style={{ color: SIZE_COLOUR[sizeOf(row.value)] }}>{row.value}</span>
          </p>
          <p className="text-sm text-muted">Sounds {soundOf(row.ch, s)}</p>
          {row.note && <p className="text-xs text-faint">{row.note}</p>}
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-xs text-faint">{SYSTEM_NAME[s]}, in alphabet order</p>
          <Dir script={s} />
        </div>
        <ol dir={rtlOf(s) ? "rtl" : "ltr"} className="grid grid-cols-6 gap-1 sm:grid-cols-7 lg:grid-cols-4 xl:grid-cols-5">
          {LETTERS_OF[s].map((r) => (
            <li key={r.ch}>
              <button
                type="button"
                {...letterHover(s, r.ch)}
                onClick={() => (setPicked((p) => ({ ...p, [s]: r.ch })), letterFocus.set(s, r.ch))}
                aria-label={letterSays(s, r.ch)}
                aria-current={r.ch === row.ch ? "true" : undefined}
                className={`lt-l flex min-h-12 w-full flex-col items-center justify-center rounded-xl px-1 py-1 text-center leading-tight outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${r.ch === row.ch ? "bg-accent-soft" : "bg-paper hover:bg-raised"}`}
              >
                <span lang={LANG[s]} className="font-serif text-2xl text-ink">
                  {r.ch}
                </span>
                <span dir="ltr" className="text-xs font-semibold tabular-nums" style={{ color: SIZE_COLOUR[sizeOf(r.value)] }}>
                  {r.value}
                </span>
                <span dir="ltr" className="w-full truncate text-[10px] text-faint">
                  {r.name}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="text-xs text-faint">
        Bead and number colours: <span style={{ color: SIZE_COLOUR[0] }}>ones</span>, <span style={{ color: SIZE_COLOUR[1] }}>tens</span>, <span style={{ color: SIZE_COLOUR[2] }}>hundreds</span>,{" "}
        <span style={{ color: SIZE_COLOUR[3] }}>a thousand</span>.
      </p>
      <Reveal more="How this alphabet counts" less="Less on how it counts">
        <p className="text-xs text-muted">{TABLE_NOTE[s]}</p>
      </Reveal>
    </section>
  );
}
