"use client";
/**
 * Letters as numbers, the hands-on part (my brother, hub fee6cfd5: "update and refresh of letters as numbers"):
 * count any word or name (typed in Hebrew, Greek or Arabic, tapped on a letter keyboard, or spelled in Latin letters),
 * count any verse of the Hebrew Bible, the Greek New Testament or the Quran from the texts on this site, the famous
 * numbers with honest notes, and the value tables with their conventions. Every count shows how many other words in
 * the same scripture share its value (public/letter-sums, made by scripts/build-letter-sums.mts), which is the plainest
 * way to show that the game can find anything.
 * Data is fetched only when asked: a verse's book when the verse card comes near the screen, the shared-value lists
 * when a count needs them. Old Safari safe (15.6): no lookbehind and none of the newer array, clone or selector features.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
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
  type Variant,
} from "@/lib/letter-values";
import { FAMOUS, SEFER_YETZIRAH, type Famous } from "@/lib/letter-examples";
import { LETTER_TEXT_OF, LETTER_TEXTS, letterReadHref, letterRefName, type LetterText } from "@/lib/letter-texts";

export const SIZE_COLOUR = ["#f59e0b", "#60a5fa", "#c084fc", "#f472b6"]; // ones, tens, hundreds, thousands
const sizeOf = (v: number) => (v >= 1000 ? 3 : v >= 100 ? 2 : v >= 10 ? 1 : 0);
const LANG: Record<Script, string> = { hebrew: "he", greek: "grc", arabic: "ar" };
const SCRIPT_NAME: Record<Script, string> = { hebrew: "Hebrew", greek: "Greek", arabic: "Arabic" };
const rtlOf = (s: Script) => s !== "greek";
const n = (x: number) => x.toLocaleString("en-US");

/** How a letter is shown in a chip (the iota under a letter has no shape of its own). */
const shown = (ch: string) => (ch === "\u0345" ? "ι" : ch);

/** Text typed or pasted, tidied the way the counts read it: Hebrew's precomposed letters split, Arabic's
 *  presentation forms (ﷲ and the like) turned back into letters. Greek is folded inside lettersOf. */
const tidyInput = (text: string, script: Script) => (script === "hebrew" ? text.normalize("NFD") : script === "arabic" ? text.normalize("NFKC") : text);

/* ---------------- a word, letter by letter ---------------- */

export function LetterChips({ letters, script, total }: { letters: Letter[]; script: Script; total?: number }) {
  const sum = total ?? letters.reduce((a, l) => a + l.value, 0);
  return (
    <div dir={rtlOf(script) ? "rtl" : "ltr"} className="flex flex-wrap items-end gap-1" aria-label={`${letters.length} letters, total ${sum}`}>
      {letters.map((l, i) => (
        <span key={i} className="flex items-end gap-1">
          {i > 0 && letters[i - 1].word !== l.word && <span className="w-2" aria-hidden />}
          <span className="flex min-w-9 flex-col items-center rounded-lg border border-line bg-raised px-1.5 py-1" title={l.ch === "\u0345" ? "iota written under a letter" : undefined}>
            <span lang={LANG[script]} className="font-serif text-xl leading-tight text-ink">
              {shown(l.ch)}
            </span>
            <span dir="ltr" className="text-xs font-medium tabular-nums" style={{ color: SIZE_COLOUR[sizeOf(l.value)] }}>
              {l.value}
            </span>
          </span>
        </span>
      ))}
      <span dir="ltr" className="px-1 pb-1 text-lg text-ink">
        = <strong className="tabular-nums">{n(sum)}</strong>
      </span>
    </div>
  );
}

/* ---------------- which words share a value ---------------- */

type SumsFile = { script: Script; source: string; spellings: number; values: Record<string, [number, ...[string, number, string][]]> };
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
    <div className="space-y-1.5 rounded-lg border border-line px-3 py-2">
      <p className="text-sm text-muted">
        <strong className="text-ink">{n(count)}</strong> different spelling{count === 1 ? "" : "s"} in the {t.short} add{count === 1 ? "s" : ""} up to{" "}
        <strong className="tabular-nums text-ink">{n(value)}</strong>.{count > 1 ? " Sharing a number is common; it isn\u2019t a link by itself." : ""}
      </p>
      {others.length > 0 && (
        <ul dir={rtlOf(script) ? "rtl" : "ltr"} className="flex flex-wrap gap-1.5" aria-label="The most common">
          {others.map(([w, times, ref]) => {
            const r = refOf(script, ref);
            return (
              <li key={w} className="flex items-center gap-1 rounded-lg border border-line text-sm">
                {onPick ? (
                  <button type="button" onClick={() => onPick(w)} className="min-h-9 px-2 font-serif text-base text-ink hover:bg-raised" lang={LANG[script]} aria-label={`Count ${w}`}>
                    {w}
                  </button>
                ) : (
                  <span className="px-2 font-serif text-base text-ink" lang={LANG[script]}>
                    {w}
                  </span>
                )}
                <Link href={r.href} dir="ltr" className="pe-2 text-[11px] text-faint hover:text-accent hover:underline" title={`${n(times)} times; first in ${r.name}`}>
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
  document.getElementById("count")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const SCRIPTS: Script[] = ["hebrew", "greek", "arabic"];
const EXAMPLE: Record<Script, string> = { hebrew: "חי", greek: "λόγος", arabic: "نور" };
/** A first tap for an empty box: a word in each alphabet, an English spelling and a number. */
const TRY: [string, Script][] = [["חי", "hebrew"], ["λόγος", "greek"], ["نور", "arabic"], ["shalom", "hebrew"], ["26", "hebrew"]];
const KEY_NOTE: Record<Script, string> = {
  hebrew:
    "Hebrew is written mostly without vowels, so a Latin spelling is only a guess: a word's first vowel becomes aleph, i or y yod, o or u vav, a and e drop out; sh ש, ch ח, kh כ, ts or tz צ, v ב, w ו, ' aleph, ` ayin. Common words (Elohim, shalom, David, Yeshua) use their usual spelling.",
  greek: "Greek maps letter for letter: e ε, ē η, o ο, ō or w ω, th θ, ph φ, ch χ, ps ψ, x ξ, u or y υ; an h before a first vowel is a breathing and isn't counted; a last s is ς.",
  arabic:
    "Arabic writes long vowels but not short ones: write them doubled (aa ا, ii ي, uu و); a word's first vowel becomes alif; a doubled consonant is written once. Capitals inside a word or dotted letters give the heavy letters (H or ḥ ح, S ص, D ض, T ط, Z ظ); ' hamza, ` ʿayn. Common words (Allah, Muhammad, salam) use their usual spelling.",
};

export function WordCounter() {
  const [picked, setPicked] = useState<Script>("hebrew");
  const [input, setInput] = useState("");
  const [keys, setKeys] = useState(false);
  const [pickedVariant, setVariant] = useState<Variant>("standard");
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  // a word sent from elsewhere on the page, or opened from a link (?w=…&s=…)
  useEffect(() => {
    const take = (text: string, script: Script) => {
      setPicked(script);
      setInput(text);
      setVariant("standard");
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
      if (w) take(w.slice(0, 80), s && SCRIPTS.includes(s) ? s : (scriptOf(w) ?? "hebrew"));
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
  // a variant belongs to one script: switching script (by typing other letters) falls back to the standard count
  const variant: Variant = (script === "hebrew" && pickedVariant === "gadol") || (script === "arabic" && pickedVariant === "maghribi") ? pickedVariant : "standard";
  const latin = asNumber === null && hasLatin(input);
  const letterText = latin ? fromLatin(input, script) : tidyInput(input, script);
  const letters = useMemo(() => (asNumber === null ? lettersOf(letterText, script, variant) : []), [letterText, script, variant, asNumber]);
  const total = letters.reduce((a, l) => a + l.value, 0);
  const words = useMemo(() => wordsOf(letterText, script, variant), [letterText, script, variant]);
  const lookup = asNumber ?? total;
  const variantNote =
    script === "hebrew" ? (variant === "gadol" ? "Great count (mispar gadol): final letters 500–900." : "Standard count: final letters count as their usual letter.") : script === "arabic" ? (variant === "maghribi" ? "Western (Maghribi) order: ص 60, ض 90, س 300, ظ 800, غ 900, ش 1000." : "Eastern (Mashriqi) order, the most widely used.") : "Milesian numerals, with stigma 6, koppa 90 and sampi 900.";

  const pick = (s: Script) => {
    setPicked(s);
    setVariant("standard");
    // native letters of another script would keep choosing their own: start fresh
    if (native && native !== s && !hasLatin(input)) setInput("");
  };
  const type = (ch: string) => {
    setInput((prev) => (hasLatin(prev) || /^\d+$/.test(prev.trim()) ? ch : prev + ch));
  };
  const copyLink = () => {
    const url = `${window.location.origin}/aleph-alpha-alif?w=${encodeURIComponent(trimmed)}&s=${script}#count`;
    const done = () => (setCopied(true), setTimeout(() => setCopied(false), 2000));
    try {
      if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(url).then(done, () => window.prompt("Copy this link", url));
      else window.prompt("Copy this link", url);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <section id="count" aria-labelledby="count-h" className="scroll-mt-16 space-y-3 rounded-2xl border border-line bg-panel p-4">
      <h2 id="count-h" className="font-serif text-xl font-semibold text-ink">
        Count any word or name
      </h2>
      <p className="text-sm text-muted">Type or paste a word in Hebrew, Greek or Arabic, spell it in English letters, tap the letters below, or type a number to see which words make it.</p>
      <div role="group" aria-label="Alphabet" className="grid grid-cols-3 gap-1 rounded-xl border border-line p-1">
        {SCRIPTS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={script === s}
            onClick={() => pick(s)}
            className={`min-h-11 rounded-lg text-sm font-medium ${script === s ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised hover:text-ink"}`}
          >
            <span lang={LANG[s]} aria-hidden className="me-1 font-serif">
              {s === "hebrew" ? "א" : s === "greek" ? "α" : "ا"}
            </span>
            {SCRIPT_NAME[s]}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          ref={box}
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, 120))}
          dir="auto"
          lang={native ? LANG[native] : undefined}
          placeholder={`e.g. ${EXAMPLE[picked]}, ${picked === "hebrew" ? "shalom" : picked === "greek" ? "agape" : "salam"} or 26`}
          aria-label="A word, a name or a number"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-raised px-3 font-serif text-lg text-ink"
        />
        {input && (
          <button type="button" onClick={() => (setInput(""), box.current?.focus())} className="min-h-11 rounded-lg border border-line px-3 text-sm text-muted hover:bg-raised" aria-label="Clear">
            ✕
          </button>
        )}
      </div>
      {!input && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-faint">
          Try:
          {TRY.map(([text, s]) => (
            <button key={text} type="button" onClick={() => (setPicked(s), setInput(text))} lang={/\d/.test(text) ? undefined : LANG[s]} className="min-h-9 rounded-full border border-line px-3 font-serif text-sm text-ink hover:bg-raised">
              {text}
            </button>
          ))}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <button type="button" aria-expanded={keys} onClick={() => setKeys(!keys)} className="min-h-9 font-medium text-accent hover:underline">
          {keys ? "Hide the letters" : `⌨ Tap ${SCRIPT_NAME[script]} letters`}
        </button>
        {script !== "greek" && (
          <label className="flex items-center gap-1 text-muted">
            Count
            <select value={variant} onChange={(e) => setVariant(e.target.value as Variant)} className="min-h-9 rounded-lg border border-line bg-raised px-2 text-ink">
              {script === "hebrew" ? (
                <>
                  <option value="standard">standard</option>
                  <option value="gadol">great (finals 500–900)</option>
                </>
              ) : (
                <>
                  <option value="standard">eastern order</option>
                  <option value="maghribi">western order</option>
                </>
              )}
            </select>
          </label>
        )}
      </div>
      {keys && (
        <div dir={rtlOf(script) ? "rtl" : "ltr"} className="grid grid-cols-7 gap-1" role="group" aria-label={`${SCRIPT_NAME[script]} letters`}>
          {LETTERS_OF[script].map((l) => (
            <button
              key={l.ch}
              type="button"
              onClick={() => type(l.ch)}
              aria-label={`${l.name}, ${variant === "gadol" || variant === "maghribi" ? valueOf(l.ch, script, variant) : l.value}`}
              className="flex min-h-11 flex-col items-center justify-center rounded-lg border border-line bg-raised leading-none hover:border-accent"
            >
              <span lang={LANG[script]} className="font-serif text-lg text-ink">
                {l.ch}
              </span>
              <span className="text-[10px] tabular-nums text-faint">{valueOf(l.ch, script, variant)}</span>
            </button>
          ))}
          <button type="button" onClick={() => type(" ")} className="col-span-2 min-h-11 rounded-lg border border-line text-xs text-muted hover:bg-raised">
            space
          </button>
          <button type="button" onClick={() => setInput((p) => Array.from(p).slice(0, -1).join(""))} className="col-span-2 min-h-11 rounded-lg border border-line text-xs text-muted hover:bg-raised" aria-label="Delete the last letter">
            ⌫
          </button>
        </div>
      )}

      {/* the result */}
      <div aria-live="polite" className="space-y-2">
        {asNumber !== null ? (
          <>
            <p className="text-sm text-muted">
              Words in the {LETTER_TEXT_OF[script].short} that add up to <strong className="tabular-nums text-ink">{n(asNumber)}</strong>:
            </p>
            <SharedValue script={script} value={asNumber} onPick={(w) => setInput(w)} />
          </>
        ) : letters.length > 0 ? (
          <>
            {latin && (
              <p className="text-sm text-muted">
                Read as{" "}
                <span lang={LANG[script]} dir={rtlOf(script) ? "rtl" : "ltr"} className="font-serif text-lg text-ink">
                  {letterText}
                </span>{" "}
                <span className="text-xs text-faint">{knownSpelling(input, script) ? "(its usual spelling)" : "(the key\u2019s guess: check the letters, or tap them in)"}</span>
              </p>
            )}
            <LetterChips letters={letters} script={script} total={total} />
            {words.length > 1 && (
              <p dir={rtlOf(script) ? "rtl" : "ltr"} className="text-xs text-faint">
                {words.map((w, i) => (
                  <span key={i}>
                    {i > 0 && " + "}
                    <span lang={LANG[script]}>{w.text}</span> <span dir="ltr">{w.value}</span>
                  </span>
                ))}
              </p>
            )}
            <p className="text-xs text-faint">{variantNote}</p>
            {variant === "standard" && <SharedValue script={script} value={lookup} self={lettersOf(letterText, script).map((l) => l.ch).join("")} onPick={(w) => setInput(w)} />}
            <button type="button" onClick={copyLink} className="min-h-9 text-xs font-medium text-accent hover:underline">
              {copied ? "Link copied" : "Copy a link to this count"}
            </button>
          </>
        ) : trimmed ? (
          <p className="text-sm text-muted">No {SCRIPT_NAME[script]} letters to count yet. Try the letters below the box, or another alphabet above.</p>
        ) : null}
      </div>
      <details className="text-xs text-muted">
        <summary className="cursor-pointer">Typing in English letters: the key</summary>
        <p className="mt-1">{KEY_NOTE[script]}</p>
      </details>
    </section>
  );
}

/* ---------------- count a verse ---------------- */

type Chosen = { text: LetterText["id"]; book: string; chapter: number; verse: string };
const START: Chosen = { text: "hebrew-bible", book: "psa", chapter: 23, verse: "1" };
const WHOLE = "all";
/** A whole chapter can run to thousands of words: the word list shows this many. */
const WORD_CAP = 300;

export function VerseCounter() {
  const [c, setC] = useState<Chosen>(START);
  const [near, setNear] = useState(false);
  const [file, setFile] = useState<{ key: string; book: BookFile } | "error" | null>(null);
  const [word, setWord] = useState<number | null>(null);
  const card = useRef<HTMLElement>(null);
  const t = LETTER_TEXTS.find((x) => x.id === c.text) ?? LETTER_TEXTS[0];
  const key = `${t.work}/${t.version}/${c.book}`;
  // the book's text is fetched only once the card comes near the screen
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
  const sel = "min-h-11 min-w-0 rounded-lg border border-line bg-raised px-2 text-sm text-ink";
  return (
    <section ref={card} id="verse" aria-labelledby="verse-h" className="scroll-mt-16 space-y-3 rounded-2xl border border-line bg-panel p-4">
      <h2 id="verse-h" className="font-serif text-xl font-semibold text-ink">
        Count any verse
      </h2>
      <p className="text-sm text-muted">Any verse of the Hebrew Bible, the Greek New Testament or the Quran, counted from the original-language text on this site.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
        <p className="text-sm text-muted">This text couldn&rsquo;t load. Check the connection and try again.</p>
      ) : !book ? (
        <p className="text-sm text-faint">{near ? "Loading the text…" : " "}</p>
      ) : !chosenVerses.length ? (
        <p className="text-sm text-muted">That verse isn&rsquo;t in this text.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold text-ink">{ref}</h3>
            <span className="text-xs text-faint">{t.name}</span>
          </div>
          <p dir={rtl ? "rtl" : "ltr"} lang={LANG[t.script]} className={`font-serif text-2xl leading-relaxed text-ink ${c.verse === WHOLE ? "max-h-72 overflow-y-auto" : ""}`}>
            {text}
          </p>
          <p className="text-sm text-muted">
            {n(letters.length)} letters · {n(words.length)} words · total <strong className="tabular-nums text-ink">{n(total)}</strong>
          </p>
          <details className="text-sm text-muted" open={c.verse !== WHOLE && words.length <= 20}>
            <summary className="cursor-pointer">Each word&rsquo;s value (tap one for its letters)</summary>
            <ul dir={rtl ? "rtl" : "ltr"} className="mt-2 flex flex-wrap gap-1.5">
              {words.slice(0, WORD_CAP).map((w, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={word === i}
                    onClick={() => setWord(word === i ? null : i)}
                    className={`min-h-9 rounded-lg border px-2 py-1 ${word === i ? "border-accent bg-accent-soft" : "border-line hover:bg-raised"}`}
                  >
                    <span lang={LANG[t.script]} className="font-serif text-base text-ink">
                      {w.text}
                    </span>{" "}
                    <span className="tabular-nums text-faint">{w.value}</span>
                  </button>
                </li>
              ))}
            </ul>
            {words.length > WORD_CAP && <p className="mt-1 text-xs text-faint">The first {WORD_CAP} words are shown; pick one verse to see every word.</p>}
            {word !== null && words[word] && (
              <div className="mt-2 space-y-2 rounded-lg bg-raised p-2">
                <LetterChips letters={lettersOf(words[word].text, t.script)} script={t.script} />
                <button type="button" onClick={() => sendToCounter(words[word].text, t.script)} className="min-h-9 text-xs font-medium text-accent hover:underline">
                  Which other words make {words[word].value}? →
                </button>
              </div>
            )}
          </details>
          <Link href={letterReadHref(t, c.book, c.chapter, c.verse === WHOLE ? undefined : c.verse)} className="inline-block text-xs text-accent hover:underline">
            Read {ref} in context, with an English translation →
          </Link>
        </>
      )}
    </section>
  );
}

/* ---------------- the famous numbers ---------------- */

function FamousRow({ f }: { f: Famous }) {
  const [open, setOpen] = useState(false);
  const letters = useMemo(() => lettersOf(f.word, f.script), [f]);
  const total = valueOf(f.word, f.script);
  return (
    <li className="rounded-xl border border-line">
      <details onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 py-2">
          <span className="text-sm font-medium text-ink">{f.title}</span>
          <span lang={LANG[f.script]} dir={rtlOf(f.script) ? "rtl" : "ltr"} className="shrink-0 font-serif text-lg text-ink">
            {f.word}
          </span>
        </summary>
        {open && (
          <div className="space-y-2 border-t border-line px-3 py-3">
            <p className="text-xs text-faint">{f.say}</p>
            <LetterChips letters={letters} script={f.script} total={total} />
            {f.alt && (
              <>
                <p className="text-xs text-faint">{f.alt.say}</p>
                <LetterChips letters={lettersOf(f.alt.word, f.script)} script={f.script} />
              </>
            )}
            <p className="text-sm text-muted">{f.note}</p>
            {f.id !== "alpha-omega" && f.id !== "chi-xi-stigma" && <SharedValue script={f.script} value={total} self={lettersOf(f.word, f.script).map((l) => l.ch).join("")} />}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <button type="button" onClick={() => sendToCounter(f.word, f.script)} className="min-h-9 font-medium text-accent hover:underline">
                Open in the counter ↑
              </button>
              {f.link && (
                <Link href={f.link.href} className="inline-flex min-h-9 items-center text-accent hover:underline">
                  {f.link.text} →
                </Link>
              )}
            </div>
          </div>
        )}
      </details>
    </li>
  );
}

export function FamousNumbers() {
  const sy = SEFER_YETZIRAH;
  return (
    <section id="famous" aria-labelledby="famous-h" className="scroll-mt-16 space-y-3 rounded-2xl border border-line bg-panel p-4">
      <h2 id="famous-h" className="font-serif text-xl font-semibold text-ink">
        Famous numbers
      </h2>
      <p className="text-sm text-muted">The values people most often ask about, counted here letter by letter, with what each tradition does with them. Tap one to open it.</p>
      <ul className="space-y-2">
        {FAMOUS.map((f) => (
          <FamousRow key={f.id} f={f} />
        ))}
      </ul>
      {/* the Sefer Yetzirah: letters as building blocks, not a sum */}
      <div className="space-y-2 rounded-xl border border-line p-3">
        <h3 className="text-sm font-medium text-ink">The Sefer Yetzirah&rsquo;s twenty-two letters</h3>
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
                <span lang="he" dir="rtl" className="font-serif text-lg tracking-widest text-ink">
                  {letters.split("").join(" ")}
                </span>
                {what && <span className="ms-2 text-xs text-faint">{what}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">
          3 + 7 + 12 = {sy.mothers.length + sy.doubles.length + sy.simple.length}. Set on a sphere, every pair of letters is a &ldquo;gate&rdquo;: 22 × 21 ÷ 2 = {sy.gates} gates (2:4).{" "}
          <Link href="/read/sepher-yetzirah/sepher-yetzirah/1" className="text-accent hover:underline">
            Read the Sefer Yetzirah →
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ---------------- the value tables ---------------- */

const TABLE_NOTE: Record<Script, string> = {
  hebrew:
    "Gematria, standard count (mispar hechrechi): the final forms count as their usual letter. In the \u201cgreat\u201d count (mispar gadol) they are 500 to 900, shown under each. Vowel points and chanting marks aren\u2019t counted. 15 and 16 are written ט״ו and ט״ז (9 + 6, 9 + 7), not with letters that spell part of God\u2019s name.",
  greek:
    "Isopsephy, the Milesian numerals: three letters dropped from the alphabet stayed on as numbers, stigma (or digamma) 6, koppa 90 and sampi 900. Capitals count as small letters; accents and breathings aren\u2019t counted; an iota written under a letter counts as iota.",
  arabic:
    "Abjad in the eastern (Mashriqi) order, named for its first letters a-b-j-d. The western (Maghribi) order gives six letters other values, shown under them. Hamza on a seat counts as its seat (أ 1, ؤ 6, ئ 10) and a lone ء as 1; ta marbuta ة counts 5 (some count 400); vowel marks and the small alif aren\u2019t counted. Persian letters take the value of their Arabic parent (پ 2, چ 3, ژ 7, گ 20).",
};

export function ValueTables() {
  const [s, setS] = useState<Script>("hebrew");
  return (
    <section id="tables" aria-labelledby="tables-h" className="scroll-mt-16 space-y-3 rounded-2xl border border-line bg-panel p-4">
      <h2 id="tables-h" className="font-serif text-xl font-semibold text-ink">
        How the letters count
      </h2>
      <div role="group" aria-label="Alphabet" className="grid grid-cols-3 gap-1 rounded-xl border border-line p-1">
        {SCRIPTS.map((x) => (
          <button key={x} type="button" aria-pressed={s === x} onClick={() => setS(x)} className={`min-h-11 rounded-lg text-sm font-medium ${s === x ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised hover:text-ink"}`}>
            {SCRIPT_NAME[x]}
          </button>
        ))}
      </div>
      <ol dir={rtlOf(s) ? "rtl" : "ltr"} className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
        {LETTERS_OF[s].map((l) => (
          <li key={l.ch} className="flex flex-col items-center rounded-lg border border-line bg-raised px-1 py-1.5 text-center">
            <span lang={LANG[s]} className="font-serif text-2xl leading-tight text-ink">
              {l.ch}
            </span>
            <span dir="ltr" className="text-sm font-semibold tabular-nums" style={{ color: SIZE_COLOUR[sizeOf(l.value)] }}>
              {l.value}
            </span>
            <span dir="ltr" className="text-[11px] leading-tight text-faint">
              {l.name}
            </span>
            {l.note && (
              <span dir="ltr" className="text-[10px] leading-tight text-faint">
                {l.note}
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">{TABLE_NOTE[s]}</p>
    </section>
  );
}
