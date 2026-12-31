"use client";
/**
 * Words mode: tap a word to study it. In Bibles with Strong's numbers, the words that translate the same
 * Hebrew / Greek word light up in every version on screen (strongly in the same verse, softly elsewhere
 * in the chapter), and a card shows the original word and its meaning. Highlights use the CSS Custom
 * Highlight API, so the text itself is never re-rendered.
 */
import { selectXref } from "@/lib/ui-store";
import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import Link from "next/link";
import { findBook, getVersion } from "@/lib/catalog";
import { derivNums, numberedSoFar, padNum, placesOf, placesShown, renderings, unpadNum } from "@/lib/strongs-marks";
import { openFeedback } from "@/lib/feedback";
import { childrenOf, type Kin } from "@/lib/word-journeys";
import { updateSettings, useSettings } from "@/lib/settings";
import { aiLinked, aiNote, AI_LINKED, APPROX, betaLinked, betaRecord, KX, loadHere, numLang, numsWork, codePointBefore, codePointSpan, derivText, extendedNum, HAN, kjvRenderings, lexicon, linkedWords, loadLinks, loadTags, spans, TAGGED, tagFolder, tapWord, type LexEntry } from "@/lib/strongs";
import { getLanguage } from "@/lib/languages";
import { translit } from "@/lib/translit";
import { ALPHABET_NAME, LETTER_LANGS, lettersOf } from "@/lib/alphabets";
import { hasWords, lookupWord, type WordCard } from "@/lib/words";
import { CloseIcon, WordsIcon } from "./icons";
import { SayAloud } from "./say-aloud";
import { modeButtonClass } from "./highlight-mode";
import { openSearch } from "./search-store";
import { useStrongsOn } from "./strongs-numbers";
import { DRAWER_W, useStudyDrawerShowing } from "@/lib/study-drawer";

/** `tag`: the index of the tapped word's tag in the verse (a beta text's per-place meanings are keyed by it). */
export type WordPick = { work: string; book: string; chapter: number; v: string; version: string; word: string; offset: number; tag?: number };
/**
 * via "num": opened from a KJV+ number (strongs-numbers.tsx), so it shows with Words mode off and its lights fade.
 * base: the word's own numbers, while the card shows a related word tapped in it (a "back" chip returns).
 */
type State = { pick: WordPick; nums: string[] | null; via?: "num"; base?: string[] } | null;

let state: State = null;
const subs = new Set<() => void>();
const set = (s: State) => {
  state = s;
  subs.forEach((l) => l());
};
const useWordState = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => state,
    () => null,
  );
export const closeWordStudy = () => set(null);

/** A KJV+ number was tapped: the card for its word, with its numbers already known. */
export function openWordNums(pick: WordPick, nums: string[]) {
  set({ pick, nums, via: "num" });
}
/** Show a related word (a root, or a word built from this one) in the card; back() returns to the word's own. */
function swapTo(num: string) {
  if (!state) return;
  set({ ...state, nums: [num], base: state.base ?? state.nums ?? [] });
}
function swapBack() {
  if (state?.base) set({ ...state, nums: state.base, base: undefined });
}

/* ---------- finding the word under a tap ---------- */

/** Offset of (node, offset) inside `root`'s text. */
function textOffset(root: Element, node: Node, offset: number) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n = 0;
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    if (t === node) return n + offset;
    n += t.textContent?.length ?? 0;
  }
  return -1;
}

/** A DOM range for characters [start, end) of `root`'s text. */
function rangeOf(root: Element, start: number, end: number): Range | null {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const r = document.createRange();
  let n = 0;
  let begun = false;
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const len = t.textContent?.length ?? 0;
    if (!begun && start < n + len) {
      r.setStart(t, start - n);
      begun = true;
    }
    if (begun && end <= n + len) {
      r.setEnd(t, end - n);
      return r;
    }
    n += len;
  }
  return null;
}

function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  const p = doc.caretPositionFromPoint?.(x, y);
  if (p) return { node: p.offsetNode, offset: p.offset };
  const r = doc.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

/** Tap in Words mode: work out the word and its Strong's numbers, then show the card. */
export async function pickWord(x: number, y: number, at: { work: string; book: string; chapter: number; v: string; version: string }) {
  const c = caretAt(x, y);
  if (!c || c.node.nodeType !== Node.TEXT_NODE) return;
  const root = (c.node.parentElement as Element | null)?.closest("[data-text]");
  if (!root) return;
  const offset = textOffset(root, c.node, c.offset);
  const text = root.textContent ?? "";
  // Chinese: in a Chinese-language Bible (the catalog's language zh-*) that has word tags (TAGGED: cuv-s; the untagged
  // cuv-t keeps the old tap), which character was tapped (the caret can sit on either side of it): the one before the
  // caret if the tap is inside that character's box, else the one after (lib/strongs.ts tapWord). Whole code points, so
  // a character outside the BMP is never cut in half.
  // (also a beta-numbered Chinese original, the Tao Te Ching: one number per character, lib/strongs.ts BETA_LINKED)
  const han = /^zh\b/.test(getVersion(at.version)?.language ?? "") && ((at.work === "bible" && TAGGED.has(at.version)) || betaLinked(at.version, at.book));
  let char: number | undefined;
  if (han && offset > 0 && (HAN.test(text.slice(...codePointBefore(text, offset))) || HAN.test(text.slice(...codePointSpan(text, offset))))) {
    const [b0, b1] = codePointBefore(text, offset);
    const box = rangeOf(root, b0, b1)?.getBoundingClientRect();
    char = box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom ? b0 : offset;
  }
  const { word } = tapWord(text, offset, undefined, han, char);
  if (!word) return;
  const pick = { ...at, word, offset };
  set({ pick, nums: null });
  const tags = numsWork(at.work) ? await loadTags(at.version, at.book) : null;
  const list = tags?.[`${at.chapter}:${at.v}`];
  const tw = list ? tapWord(text, offset, spans(text, list), han, char) : { word };
  // a Chinese tap's word is the tagged word once the tags are in (one character until then)
  const done = { ...pick, ...(tw.word && tw.word !== word ? { word: tw.word } : {}), ...(tw.hit?.tag !== undefined ? { tag: tw.hit.tag } : {}) };
  if (state?.pick === pick) set({ pick: done, nums: tw.hit?.nums ?? [] });
}

/* ---------- highlights across versions ---------- */

function useMatchHighlights(scroller: RefObject<HTMLDivElement | null>, rowsKey: unknown) {
  const s = useWordState();
  useEffect(() => {
    const css = CSS as unknown as { highlights?: Map<string, unknown> };
    const H = (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
    if (!css.highlights || !H) return;
    const clear = () => {
      css.highlights!.delete("word-match");
      css.highlights!.delete("word-match-soft");
    };
    clear();
    const sc = scroller.current;
    if (!s || !sc || !s.nums?.length) return clear;
    const want = new Set(s.nums);
    const { pick } = s;
    let live = true;
    const timers: number[] = [];
    (async () => {
      const strong: Range[] = [];
      const soft: Range[] = [];
      for (const el of sc.querySelectorAll<HTMLElement>("[data-text]")) {
        const version = el.closest<HTMLElement>("[data-ver]")?.dataset.ver;
        const v = el.closest<HTMLElement>("[data-v]")?.dataset.v;
        if (!version || !v || !tagFolder(version, pick.book)) continue;
        const tags = await loadTags(version, pick.book);
        const list = tags?.[`${pick.chapter}:${v}`];
        if (!list) continue;
        for (const sp of spans(el.textContent ?? "", list))
          if (sp.nums.some((n) => want.has(n))) {
            const r = rangeOf(el, sp.start, sp.end);
            if (r) (v === pick.v ? strong : soft).push(r);
          }
      }
      if (!live) return;
      css.highlights!.set("word-match", new H(...strong));
      css.highlights!.set("word-match-soft", new H(...soft));
      // From a KJV+ number: the words light up, then fade (softer, then gone) while the card stays open.
      if (s.via === "num") {
        timers.push(
          window.setTimeout(() => {
            css.highlights!.delete("word-match");
            css.highlights!.set("word-match-soft", new H(...strong, ...soft));
          }, 1600),
          window.setTimeout(clear, 2800),
        );
      }
    })();
    return () => {
      live = false;
      timers.forEach((t) => window.clearTimeout(t));
      clear();
    };
  }, [s, scroller, rowsKey]);
}

/** KJV+ numbers for the word just picked pulse once (an animation that fades out; still under reduced motion). */
function usePulseNumbers(scroller: RefObject<HTMLDivElement | null>, rowsKey: unknown) {
  const s = useWordState();
  useEffect(() => {
    const sc = scroller.current;
    if (!s?.nums?.length || !sc) return;
    const want = new Set(s.nums);
    const lit = [...sc.querySelectorAll<HTMLElement>(".sn")].filter((el) => (el.dataset.nums ?? "").split(" ").some((n) => want.has(n)));
    lit.forEach((el) => el.classList.remove("sn-lit"));
    if (lit.length) void sc.offsetWidth; // one reflow, so the animation restarts when the same number is tapped again
    lit.forEach((el) => el.classList.add("sn-lit"));
    const t = window.setTimeout(() => lit.forEach((el) => el.classList.remove("sn-lit")), 2800);
    return () => {
      window.clearTimeout(t);
      lit.forEach((el) => el.classList.remove("sn-lit"));
    };
  }, [s, scroller, rowsKey]);
}

/* ---------- the card ---------- */

function useLex(nums: string[] | null) {
  const [got, setGot] = useState<{ key: string; list: [string, LexEntry | null][] } | null>(null);
  const key = nums?.join(",") ?? "";
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(key.split(",").map(async (n) => [n, await lexicon(n)] as [string, LexEntry | null])).then((list) => live && setGot({ key, list }));
    return () => {
      live = false;
    };
  }, [key]);
  return got?.key === key ? got.list : null;
}

/** The dictionary card for the picked word (undefined while loading, null = none). */
function useDictionary(pick: WordPick | null) {
  const [got, setGot] = useState<{ pick: WordPick; card: WordCard | null } | null>(null);
  const lang = pick ? (getVersion(pick.version)?.language ?? "en") : "";
  useEffect(() => {
    if (!pick) return;
    let live = true;
    lookupWord(pick.word, lang).then((card) => live && setGot({ pick, card }));
    return () => {
      live = false;
    };
  }, [pick, lang]);
  return got && got.pick === pick ? got.card : undefined;
}

const LEVEL_NOTE: Record<string, string> = {
  A1: "beginner",
  A2: "elementary",
  B1: "intermediate",
  B2: "upper intermediate",
  C1: "advanced",
  C2: "proficient",
  archaic: "old-fashioned English",
};

/** "(lyubóv)" after a Russian, Greek, Hebrew, Arabic or Chinese word: how to say it (read out by rule, or the
 * romanization given with the translation when the word has no vowel marks, and pinyin for Chinese). */
function Say({ word, lang, given, className = "" }: { word: string; lang: string; given?: string; className?: string }) {
  const t = translit(word, lang) ?? (given || null);
  if (!t) return null;
  return (
    <span lang="en" dir="ltr" className={`ml-1 italic text-muted ${className}`} title="How to say it (approximate)">
      ({t})
    </span>
  );
}

function Dictionary({ card, lang }: { card: WordCard; lang: string }) {
  const e = card.entry;
  const tr = Object.entries(e.tr ?? {}).filter(([l]) => l !== lang);
  // the word whose letters / characters are explained below (tap a Chinese, Russian, Greek, Hebrew or Arabic word)
  const [spell, setSpell] = useState<{ word: string; lang: string } | null>(null);
  const tappable = (l: string) => l === "zh" || LETTER_LANGS.has(l);
  const spellable = (w: string, l: string) =>
    tappable(l) ? (
      <button
        type="button"
        onClick={() => setSpell(spell?.word === w && spell.lang === l ? null : { word: w, lang: l })}
        className="font-medium text-accent hover:underline"
        aria-expanded={spell?.word === w && spell.lang === l}
        title={l === "zh" ? "What these characters mean" : "Letter by letter"}
      >
        {w}
      </button>
    ) : (
      <>{w}</>
    );
  return (
    <div className="mt-2 space-y-1.5 text-sm">
      {card.archaic && (
        <p className="rounded-md bg-accent-soft px-2 py-1 text-accent">
          Archaic for <strong>“{card.archaic}”</strong>
        </p>
      )}
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-semibold">
          {spellable(card.head, lang)}
          <Say word={card.head} lang={lang} />
        </span>
        {e.pos.length > 0 && <span className="italic text-muted">{e.pos.join(", ")}</span>}
        {e.level && (
          <span className="rounded-full border border-line px-2 text-xs text-muted" title={e.est ? "Estimated from how common the word is" : "From a learner word list (CEFR)"}>
            {e.level === "archaic" ? "archaic" : `${e.level} · ${LEVEL_NOTE[e.level] ?? ""}${e.est ? " (est.)" : ""}`}
          </span>
        )}
      </p>
      {e.old && <p className="text-xs text-muted">In older texts: {e.old}</p>}
      {e.defs.length > 0 && (
        <ol className="list-decimal space-y-0.5 pl-5">
          {e.defs.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ol>
      )}
      {e.syn && e.syn.length > 0 && <p className="text-xs text-muted">Similar: {e.syn.slice(0, 8).join(", ")}</p>}
      {e.of && e.of.length > 0 && <p className="text-xs text-muted">Also a form of: {e.of.join(", ")}</p>}
      {tr.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {tr.slice(0, 11).map(([l, words]) => {
            const nearOnly = e.tra?.includes(l);
            return (
              <span key={l} className="inline-flex min-h-8 items-center rounded-full bg-raised px-2.5 py-1 text-sm" lang={l} title={nearOnly ? "A near match: from a closely related word" : undefined}>
                <span className="text-faint">
                  {getLanguage(l).name}
                  {nearOnly ? " ≈" : ""}:
                </span>{" "}
                {words.slice(0, 2).map((w, i) => (
                  <span key={`${i}:${w}`}>
                    {i > 0 && ", "}
                    {spellable(w, l)}
                    <Say word={w} lang={l} given={e.trr?.[l]?.[i]} />
                  </span>
                ))}
              </span>
            );
          })}
        </div>
      )}
      {spell?.lang === "zh" && <HanChars key={spell.word} word={spell.word} english={lang === "en" ? card.head : null} onClose={() => setSpell(null)} />}
      {spell && spell.lang !== "zh" && (
        <Letters key={`${spell.lang}:${spell.word}`} word={spell.word} lang={spell.lang} english={lang === "en" ? card.head : null} onClose={() => setSpell(null)} />
      )}
    </div>
  );
}

/** A panel that opens below the word card's chips: brought into view (a stable function, so only on opening). */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest", behavior: "smooth" });

/** A Russian, Greek, Hebrew or Arabic word letter by letter: each letter's name and sound, and its marks. */
function Letters({ word, lang, english, onClose }: { word: string; lang: string; english?: string | null; onClose: () => void }) {
  const list = lettersOf(word, lang) ?? [];
  const rtl = lang === "he" || lang === "ar";
  return (
    <div ref={reveal} className="mt-1 rounded-lg border border-line bg-raised p-2 text-xs" role="region" aria-label={`The letters of ${word}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-medium">
          <span lang={lang} dir={rtl ? "rtl" : undefined}>
            {word}
          </span>
          , letter by letter ({ALPHABET_NAME[lang]}
          {rtl ? ", read right to left" : ""})
        </span>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface">
          <CloseIcon width={14} height={14} />
        </button>
      </div>
      <p className="mb-2">
        <SayAloud word={word} lang={lang} romanized={translit(word, lang)} english={english} />
      </p>
      <ul className="space-y-1.5">
        {list.map((x, i) => (
          <li key={`${i}:${x.char}`} className="flex gap-2">
            <span lang={lang} dir={rtl ? "rtl" : undefined} className="w-9 shrink-0 text-center text-2xl leading-8">
              {x.char}
            </span>
            <span className="min-w-0">
              {x.name ? <span className="font-medium">{x.name}</span> : <span className="text-muted">(not in the {ALPHABET_NAME[lang]} letter list)</span>}
              {x.sound && <span className="block text-muted">{x.sound}</span>}
              {x.marks.map((m) => (
                <span key={m.name} className="block text-muted">
                  <span className="text-ink">+ {m.name}</span>: {m.says}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[11px] text-faint">Sounds are close English equivalents, a learner&apos;s guide{lang === "el" ? " (Ancient Greek as it is usually taught)" : lang === "he" ? " (modern Israeli reading)" : lang === "ar" ? " (Modern Standard Arabic)" : ""}.</p>
    </div>
  );
}

/** The Chinese characters of a word, one by one: pinyin and what each means (Wiktionary). */
const hanParts = new Map<number, Promise<Record<string, { p: string[]; d: string[] }>>>();
function hanPart(c: string) {
  const i = c.codePointAt(0)! % 16;
  if (!hanParts.has(i))
    hanParts.set(
      i,
      fetch(`/words/zh-chars/${i.toString(16)}.json`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => {
          hanParts.delete(i);
          return {};
        }),
    );
  return hanParts.get(i)!;
}
function HanChars({ word, english, onClose }: { word: string; english?: string | null; onClose: () => void }) {
  const chars = [...word].filter((c) => /\p{Script=Han}/u.test(c));
  const [info, setInfo] = useState<{ word: string; list: ({ p: string[]; d: string[] } | undefined)[] } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all(chars.map((c) => hanPart(c).then((part) => part[c]))).then((list) => live && setInfo({ word, list }));
    return () => {
      live = false;
    };
    // chars come from word
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word]);
  return (
    <div ref={reveal} className="mt-1 rounded-lg border border-line bg-raised p-2 text-xs" role="region" aria-label={`The characters of ${word}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-medium">
          The characters of <span lang="zh">{word}</span>
        </span>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface">
          <CloseIcon width={14} height={14} />
        </button>
      </div>
      <p className="mb-2">
        <SayAloud word={word} lang="zh" romanized={translit(word, "zh")} english={english} />
      </p>
      {info?.word !== word ? (
        <p className="text-muted">Looking up…</p>
      ) : (
        <ul className="space-y-1.5">
          {chars.map((c, i) => {
            const z = info.list[i];
            return (
              <li key={`${i}:${c}`} className="flex gap-2">
                <span lang="zh" className="w-8 shrink-0 text-center text-2xl leading-8">
                  {c}
                </span>
                <span className="min-w-0">
                  {z?.p.length ? <span className="font-medium">{z.p.join(", ")}</span> : null}
                  {z?.d.length ? <span className="block text-muted">{z.d.join(" · ")}</span> : <span className="block text-muted">No meaning on record for this character.</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-1.5 text-[11px] text-faint">Pinyin and meanings: Wiktionary (CC BY-SA 4.0). A word&apos;s meaning can differ from its characters&apos; meanings put together.</p>
    </div>
  );
}

/* ---------- one Strong's entry in the card (KJV+: the full entry, its family, how this version renders it) ---------- */

/** The words built from this one (Word journeys' family index, scripts/build-word-family.mts), most used first. */
function useFamily(n: string) {
  const [got, setGot] = useState<{ n: string; kids: Kin[] } | null>(null);
  useEffect(() => {
    let live = true;
    if (extendedNum(n)) {
      setGot({ n, kids: [] }); // (word families know Strong's own numbers only)
      return;
    }
    childrenOf(padNum(n)).then(
      (kids) => live && setGot({ n, kids }),
      () => live && setGot({ n, kids: [] }),
    );
    return () => {
      live = false;
    };
  }, [n]);
  return got?.n === n ? got.kids : null;
}

/** How the version on screen renders this number in this book (from the tags already loaded for the book). */
function useRenderings(n: string, pick: WordPick) {
  const key = `${n}|${pick.version}|${pick.book}`;
  const [got, setGot] = useState<{ key: string; list: { form: string; n: number }[] } | null>(null);
  useEffect(() => {
    if (!numsWork(pick.work) || !tagFolder(pick.version, pick.book)) return;
    let live = true;
    loadTags(pick.version, pick.book).then((t) => live && setGot({ key, list: renderings(t, n, 6) }));
    return () => {
      live = false;
    };
  }, [key, n, pick.work, pick.version, pick.book]);
  return got?.key === key ? got.list : null;
}

/** Beta numbers (lib/strongs.ts BETA_LINKED): the verses (or whole-verse chapters) of this book whose words carry this number. */
function usePlaces(n: string, pick: WordPick) {
  const key = `${n}|${pick.version}|${pick.book}`;
  const on = betaLinked(pick.version, pick.book);
  const [got, setGot] = useState<{ key: string; list: string[]; unit: "chapter" | "verse"; so?: string | null } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    // (so: only part of the book carries numbers yet, "surahs 78–114": the card says so instead of naming the whole book)
    const rec = betaRecord(pick.version);
    loadTags(pick.version, pick.book).then(
      (t) => live && setGot({ key, ...placesShown(t, placesOf(t, n)), so: numberedSoFar(Object.keys(t ?? {}).map((k) => Number(k.split(":")[0])), rec?.unit, rec?.total) }),
    );
    return () => {
      live = false;
    };
  }, [key, on, n, pick.version, pick.book]);
  return on && got?.key === key ? got : null;
}

/** Beta numbers: which chapters of the book have them so far (from the tags file's keys, "2:13" → 2). */
function useBetaChapters(pick: WordPick | null) {
  const on = !!pick && betaLinked(pick.version, pick.book);
  const key = pick ? `${pick.version}|${pick.book}` : "";
  const [got, setGot] = useState<{ key: string; list: number[] } | null>(null);
  useEffect(() => {
    if (!on || !pick) return;
    let live = true;
    loadTags(pick.version, pick.book).then(
      (t) => live && setGot({ key, list: [...new Set(Object.keys(t ?? {}).map((k) => Number(k.split(":")[0])))].sort((x, y) => x - y) }),
    );
    return () => {
      live = false;
    };
  }, [key, on, pick]);
  return on && got?.key === key ? got.list : null;
}

/** A Strong's number inside text, as a button that shows that word in the card. */
function NumLink({ n, children }: { n: string; children?: React.ReactNode }) {
  return (
    // (the ::after box widens the tap area to about 52×32 px without moving the text around it)
    <button
      type="button"
      onClick={() => swapTo(n)}
      className={`sn-chip-num relative font-semibold after:absolute after:-inset-x-2 after:-inset-y-2 after:content-[''] hover:underline ${n[0] === "H" ? "sn-ink-h" : "sn-ink-g"}`}
    >
      {children ?? n}
    </button>
  );
}

/** The derivation note with each number it names tappable ("from G575 (ἀπό) and G2525 (καθίστημι)"). */
function Deriv({ deriv, self }: { deriv: string; self: string }) {
  const parts: React.ReactNode[] = [];
  const re = /\b([HG])0*(\d{1,4})\b/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(deriv))) {
    if (m.index > at) parts.push(deriv.slice(at, m.index));
    const n = m[1] + m[2];
    parts.push(n === self ? n : <NumLink key={`${m.index}`} n={n} />);
    at = m.index + m[0].length;
  }
  if (at < deriv.length) parts.push(deriv.slice(at));
  return <>{parts}</>;
}

/** A beta text's meaning of this number at the tapped place (lib/strongs.ts loadHere), when its short meaning has several senses. */
/** failed: the per-place meanings could not be loaded, so the card must not pass the general meaning off as this place's. */
function useHere(n: string, pick: WordPick): { here: string | null; failed: boolean } {
  const [got, setGot] = useState<{ key: string; here: string | null; failed: boolean } | null>(null);
  const key = `${pick.version}/${pick.book}/${pick.chapter}:${pick.v}/${pick.tag ?? ""}/${n}`;
  useEffect(() => {
    if (pick.tag === undefined || !betaLinked(pick.version, pick.book)) return;
    let live = true;
    loadHere(pick.version, pick.book).then((h) => live && setGot({ key, here: h?.[`${pick.chapter}:${pick.v}`]?.[String(pick.tag)]?.[n] ?? null, failed: !h }));
    return () => {
      live = false;
    };
  }, [key, n, pick]);
  return got?.key === key ? { here: got.here, failed: got.failed } : { here: null, failed: false };
}

function LexBlock({ n, e, pick }: { n: string; e: LexEntry | null; pick: WordPick }) {
  const kids = useFamily(n);
  const beta = betaLinked(pick.version, pick.book);
  const { here, failed: hereFailed } = useHere(n, pick);
  const usedAll = useRenderings(n, pick);
  const used = beta ? null : usedAll; // (beta: a printed word can hold several words, so the verses are listed instead)
  const places = usePlaces(n, pick);
  const hebrew = n[0] === "H";
  const kx = KX.test(n); // (a Chinese character's Kangxi place: the Tao Te Ching)
  const origLang = numLang(n);
  // (an AI-linked book: the text is our AI translation, not the column's version, so it is named as itself)
  const shownId = AI_LINKED[pick.version]?.[pick.book] ?? pick.version;
  const abbr = getVersion(shownId)?.abbr ?? shownId;
  const bookName = findBook(pick.work, pick.book)?.name.split(" · ")[0] ?? pick.book;
  const roots = derivNums(e?.deriv, n);
  const deriv = derivText(e?.deriv);
  const kjv = kjvRenderings(e?.kjv);
  return (
    <div className="text-sm">
      <p className="flex flex-wrap items-baseline gap-x-2">
        {e?.lemma && (
          <span className={kx ? "lang-name text-2xl" : "font-serif text-lg"} lang={origLang} dir={origLang === "ar" ? "rtl" : undefined}>
            {e.lemma}
          </span>
        )}
        {e?.translit && <span className="italic text-muted">{e.translit}</span>}
        {e?.pron && <span className="text-xs text-faint" title="How Strong’s dictionary spells out the sound">({e.pron})</span>}
        <span className={`text-xs font-semibold ${hebrew ? "sn-ink-h" : "sn-ink-g"}`} title={numTitle(n)}>
          {numName(n)}
        </span>
      </p>
      {here && (
        <p className="mt-0.5 font-medium">
          <span className="text-muted">here:</span> {here} <span className="text-xs font-normal text-faint">(chosen by AI for this verse)</span>
        </p>
      )}
      {hereFailed && <p className="mt-0.5 text-xs text-faint">This verse’s meanings didn’t load: the meaning below is the word’s general one, not necessarily this verse’s.</p>}
      {e?.gloss && <p className={here || hereFailed ? "mt-0.5 text-muted" : "mt-0.5 font-medium"}>{here || hereFailed ? <>in general: {e.gloss}</> : e.gloss}</p>}
      {e?.def && <p className="mt-0.5">{e.def}</p>}
      {e?.root && (
        <p className="mt-0.5 text-xs text-muted">
          root:{" "}
          <span lang="ar" dir="rtl" className="font-serif text-sm">
            {e.root}
          </span>
        </p>
      )}
      {e?.src && (e.src === "DCS" || e.src === "DCSVA") ? (
        <p className="mt-0.5 text-xs text-faint">
          Ids and links: Verses Across, free to reuse with credit (
          <a href={betaRecordUrl(pick.version)} target="_blank" rel="noopener" className="underline hover:text-ink">
            how they were made
          </a>
          ). Dictionary form and {e.src === "DCSVA" ? "longer meaning" : "meanings"}:{" "}
          <a href="https://github.com/OliverHellwig/sanskrit" target="_blank" rel="noopener" className="underline hover:text-ink">
            Digital Corpus of Sanskrit
          </a>{" "}
          (Oliver Hellwig),{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" className="underline hover:text-ink">
            CC BY 4.0
          </a>
          , shortened.{e.src === "DCSVA" && " The short meaning above it was written by AI (Claude) for Verses Across."}
        </p>
      ) : e?.src === "VA" && n.startsWith("VA-ARA") ? (
        // (the Quran's Arabic, Juz ʿAmma: workbench/quran-word-numbers; no open lemma data could be used, so all ours)
        <p className="mt-0.5 text-xs text-faint">
          Dictionary form, root and meaning written by AI (Claude) for Verses Across from the Arabic, checked by AI against
          Lane’s Lexicon (1863-93) on a sample, not yet by a fluent reader (
          <a href={betaRecordUrl(pick.version)} target="_blank" rel="noopener" className="underline hover:text-ink">
            how they were made
          </a>
          ). Transliteration by rule. A short dictionary sense; where a word is read two common ways, both are given. The
          Arabic text:{" "}
          <a href="https://tanzil.net/" target="_blank" rel="noopener" className="underline hover:text-ink">
            Tanzil
          </a>
          , shown unchanged.
        </p>
      ) : e?.src === "VA" && n.startsWith("VA-PLI") ? (
        // (the Dhammapada's Pali: workbench/dhammapada-word-numbers; the Digital Pāḷi Dictionary is CC BY-NC-SA, so it is
        // only linked here, never used to make or check the data)
        <p className="mt-0.5 text-xs text-faint">
          Dictionary form and meaning written by AI (Claude) for Verses Across from the Pali, checked by AI against the Pali
          Text Society’s Pali-English Dictionary (1921-25) on samples, not yet by a fluent reader (
          <a href={betaRecordUrl(pick.version)} target="_blank" rel="noopener" className="underline hover:text-ink">
            how they were made
          </a>
          ). For a full dictionary entry, see the{" "}
          <a href="https://digitalpalidictionary.github.io/" target="_blank" rel="noopener" className="underline hover:text-ink">
            Digital Pāḷi Dictionary
          </a>
          . The Pali text: SuttaCentral (Mahāsaṅgīti edition), shown unchanged.
        </p>
      ) : e?.src === "UNIHAN" ? (
        <p className="mt-0.5 text-xs text-faint">
          {e.gloss ? "The character’s dictionary meanings (mostly modern Chinese), not a reading of this line. " : "Unihan gives no English meaning for this character. "}
          Number: its page in the standard Zhonghua edition of the Kangxi Dictionary, as Unihan gives it: page {kxPage(n)}
          {KX.exec(n)?.[3] === "1" ? ", where it would stand (the dictionary does not print this form)" : ""}. Number, readings and meanings:{" "}
          <a href="https://www.unicode.org/charts/unihan.html" target="_blank" rel="noopener" className="underline hover:text-ink">
            Unicode Unihan
          </a>
          , © Unicode, Inc.,{" "}
          <a href="https://www.unicode.org/license.txt" target="_blank" rel="noopener" className="underline hover:text-ink">
            Unicode License V3
          </a>{" "}
          (
          <a href={betaRecordUrl(pick.version)} target="_blank" rel="noopener" className="underline hover:text-ink">
            how they were placed
          </a>
          ).
        </p>
      ) : (
        e?.src && <p className="mt-0.5 text-xs text-faint">{DEF_SOURCE[e.src]}</p>
      )}
      {kjv.text && (
        <p className="mt-0.5 text-xs text-muted">
          KJV renders it: {kjv.text}
          {kjv.phrase && <span className="block text-faint">* only as part of a phrase, not the word on its own</span>}
        </p>
      )}
      {used && used.length > 0 && (
        <p className="mt-0.5 text-xs text-muted">
          In {bookName}, {abbr} has it as:{" "}
          {used.map((u, i) => (
            <span key={u.form}>
              {i > 0 && " · "}
              <span className="text-ink" lang={getVersion(pick.version)?.language}>
                {u.form}
              </span>
              {u.n > 1 && <span className="text-faint"> ×{u.n}</span>}
            </span>
          ))}
        </p>
      )}
      {places && places.list.length > 0 && (
        <p className="mt-0.5 text-xs text-muted">
          {kx && e?.count ? `${e.count} ${e.count === 1 ? "time" : "times"} in ${bookName}, ` : places.so ? `In ${places.so} (numbered so far), ` : `In ${bookName} `}
          {places.list.length === 1 ? `only in this ${places.unit}` : `in ${places.list.length} ${places.unit}s`}
          {places.list.length > 1 && (
            <>
              : <span className="text-ink">{places.list.join(" · ")}</span>
            </>
          )}
        </p>
      )}
      {e?.orig ? (
        <p className="mt-0.5 text-xs text-faint">
          {e.orig.toLocaleString()} times in the {hebrew ? "Hebrew Old Testament" : "Greek New Testament"}
        </p>
      ) : null}
      {deriv && (
        <p className="mt-1.5 text-xs text-muted">
          <span className="font-medium text-ink">Comes from: </span>
          {roots.length ? <Deriv deriv={deriv} self={n} /> : deriv}
        </p>
      )}
      {kids && kids.length > 0 && (
        <div className="mt-1.5 text-xs">
          <p className="font-medium">Words built from it</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {kids.slice(0, 8).map(([k, lemma, tr, gloss]) => {
              const kn = unpadNum(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => swapTo(kn)}
                  title={`Strong’s ${kn}`}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-full bg-raised px-2.5 py-1 text-left hover:ring-1 hover:ring-accent ${hebrew ? "sn-chip-h" : "sn-chip-g"}`}
                >
                  <span className="font-serif text-sm" lang={hebrew ? "he" : "el"}>
                    {lemma}
                  </span>
                  {tr && <span className="italic text-muted">{tr}</span>}
                  {gloss && <span className="text-muted">· {gloss}</span>}
                </button>
              );
            })}
            {kids.length > 8 && (
              <Link prefetch={false} href={`/word-journeys?w=${n}`} className="inline-flex min-h-9 items-center px-2 text-muted hover:text-ink">
                +{kids.length - 8} more
              </Link>
            )}
          </div>
        </div>
      )}
      {!extendedNum(n) && (
      <p className="mt-1.5 text-xs">
        <Link prefetch={false} href={`/word-journeys?w=${n}`} className="inline-flex min-h-9 items-center gap-1 font-medium text-accent hover:underline">
          Every place it’s used <span aria-hidden>→</span>
        </Link>
      </p>
      )}
    </div>
  );
}

/** How a word number is named in the card: Strong's own, STEPBible's extension of it, or ours (lib/strongs.ts AI_LINKED). */
const numName = (n: string) =>
  KX.test(n) ? `Kangxi ${n.slice(2)}` : n.startsWith("VA-") ? `Verses Across ${n}` : extendedNum(n) ? `Extended Strong’s ${n}` : `Strong’s ${n}`;
/** A Kangxi place's page ("KX1262.060" → 1262). */
const kxPage = (n: string) => Number(KX.exec(n)?.[1] ?? 0);
const numTitle = (n: string) =>
  KX.test(n)
    ? "The character’s page and position in the standard Zhonghua edition of the Kangxi Dictionary, as Unicode’s Unihan gives it (kKangXi)"
    : n.startsWith("VA-ARA")
    ? "Our own number for this Arabic dictionary word (lemma), written by AI and checked by AI; not checked by a fluent reader"
    : n.startsWith("VA-PLI")
    ? "Our own number for this Pali dictionary word (lemma), written by AI and checked by AI; not checked by a fluent reader"
    : n.startsWith("VA-SAN")
    ? "Our own number for this Sanskrit word. Ids and links: free to reuse with credit; lemmas and meanings from the Digital Corpus of Sanskrit, CC BY 4.0"
    : extendedNum(n)
      ? "STEPBible’s extended Strong’s number, for a word Strong’s didn’t list (STEPBible.org, CC BY 4.0)"
      : "Strong’s number";
/** Where an extended entry's definition comes from (data/lexicon/greek-extended.json src). */
const DEF_SOURCE: Record<NonNullable<LexEntry["src"]>, string> = {
  AS: "Definition: Abbott-Smith, Manual Greek Lexicon of the New Testament (1922), as edited by STEPBible.org (Tyndale House, CC BY 4.0).",
  ML: "Definition: the Middle Liddell (Liddell and Scott, 1889), as edited by STEPBible.org (Tyndale House, CC BY 4.0).",
  STEP: "Definition: STEPBible.org (Tyndale House, CC BY 4.0).",
  VA: "No dictionary entry found: a short note written by AI (Claude) for Verses Across.",
  DCS: "Dictionary form and meaning: the Digital Corpus of Sanskrit (Oliver Hellwig, CC BY 4.0), shortened.",
  UNIHAN: "Number, readings and meanings: Unicode Unihan (© Unicode, Inc., Unicode License V3).",
  DCSVA: "Dictionary form and longer meaning: the Digital Corpus of Sanskrit (Oliver Hellwig, CC BY 4.0). The short meaning above it was written by AI (Claude) for Verses Across.",
};

/** Where a beta text's word numbers were made and checked, in the open (the public repository's workbench: lib/strongs.ts BETA_RECORDS). */
const betaRecordUrl = (version: string) => `https://github.com/sknapp1991/verses-across/tree/main/${betaRecord(version)?.record ?? "workbench"}`;

/** The Greek words in this verse behind the tapped word, from the AI word links (lib/strongs.ts loadLinks). */
function useLinkedWords(pick: WordPick | null) {
  const on = !!pick && pick.work === "bible" && aiLinked(pick.version, pick.book);
  const [got, setGot] = useState<{ pick: WordPick; words: [string, string, string][] } | null>(null);
  useEffect(() => {
    if (!on || !pick) return;
    let live = true;
    Promise.all([loadTags(pick.version, pick.book), loadLinks(pick.version, pick.book)]).then(([tags, links]) => {
      if (!live) return;
      const k = `${pick.chapter}:${pick.v}`;
      const el = document.querySelector<HTMLElement>(`[data-v="${CSS.escape(pick.v)}"] [data-ver="${CSS.escape(pick.version)}"] [data-text]`);
      setGot({ pick, words: linkedWords(el?.textContent ?? "", tags?.[k], links?.[k], pick.offset) });
    });
    return () => {
      live = false;
    };
  }, [pick, on]);
  return on && got?.pick === pick ? got.words : null;
}

/** The tagged versions by name, for the "no word links" note (lib/strongs.ts TAGGED). */
function taggedNames() {
  const names = [...TAGGED].map((id) => getVersion(id)?.abbr ?? id);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names.join("");
}

export function WordStudy({ scroller, rowsKey, versions, raised }: { scroller: RefObject<HTMLDivElement | null>; rowsKey: unknown; versions: string[]; raised: boolean }) {
  const { wordMode } = useSettings();
  const strongsNums = useStrongsOn(); // (this visit's ?nums= or the saved setting)
  const s = useWordState();
  useMatchHighlights(scroller, rowsKey);
  usePulseNumbers(scroller, rowsKey);
  const lex = useLex(s?.nums ?? null);
  const linked = useLinkedWords(s?.pick ?? null);
  const dict = useDictionary(s?.pick ?? null);
  const betaChs = useBetaChapters(s?.pick ?? null);
  useEffect(() => {
    if (!wordMode && state?.via !== "num") closeWordStudy();
  }, [wordMode]);
  // (numbers switched off: a card opened from one closes; in Simple too, where the numbers show once switched on)
  useEffect(() => {
    if (!strongsNums && state?.via === "num") closeWordStudy();
  }, [strongsNums]);
  const drawer = useStudyDrawerShowing(); // (the word card sits beside the Study Lab drawer, not over it)
  // (opened from a KJV+ number, the card shows with Words mode off)
  if (!wordMode && s?.via !== "num") return null;

  // The "tap any word" note is the strip under the top bar (ModeBanner).
  if (!s) return null;

  const { pick, nums, via, base } = s;
  const beta = betaLinked(pick.version, pick.book);
  // (the Bible, or a beta-numbered original's own column: lib/strongs.ts BETA_LINKED; a translation beside a beta
  // original, Besant or Legge, keeps the plain dictionary card)
  const bible = pick.work === "bible" || (numsWork(pick.work) && beta);
  const untagged = bible && !beta ? versions.filter((id) => !TAGGED.has(id)).map((id) => getVersion(id)?.abbr ?? id) : [];
  const approx = APPROX.has(pick.version);
  const ai = bible && aiLinked(pick.version, pick.book);
  const lang = getVersion(pick.version)?.language ?? "en";
  /** The English (or other language) dictionary entry; after: below the original word, with a rule above it. */
  const english = (after: boolean) => (
    <>
      {dict && !base && (
        <div className={after ? "mt-3 border-t border-line pt-2" : undefined}>
          {after && <p className="text-xs font-semibold uppercase tracking-wide text-faint">The {getLanguage(lang).name} word</p>}
          <Dictionary key={dict.head} card={dict} lang={lang} />
        </div>
      )}
      {dict === null && !bible && (
        <p className="mt-2 text-sm text-muted">
          {hasWords(lang) ? "No dictionary entry for this word (often a name)." : `No dictionary for ${getLanguage(lang).name} yet.`}
        </p>
      )}
    </>
  );
  /** The Hebrew / Greek behind the word (Strong's); rule: a line above the heading (when it follows the dictionary). */
  const original = (rule: boolean) => (
    <>
      {bible && nums !== null && (nums.length > 0 || dict) && (
        <p className={`${rule ? "mt-3 border-t border-line pt-2" : "mt-2"} text-xs font-semibold uppercase tracking-wide text-faint`}>Original word</p>
      )}
      {(bible ? nums === null : dict === undefined) && <p className="mt-2 text-sm text-muted">Looking up…</p>}
      {bible && nums && nums.length === 0 && (
        <p className="mt-2 text-sm text-muted">
          {beta
            ? `No number for this word yet: word numbers for this text are a beta${betaChs?.length ? `, so far in ${numberedSoFar(betaChs, betaRecord(pick.version)?.unit, betaRecord(pick.version)?.total) ?? "every chapter"} only` : ""}.`
            : tagFolder(pick.version, pick.book)
            ? "This word isn’t linked to a Hebrew or Greek word in this version (small words and added words often aren’t)."
            : `This version has no word links to the Hebrew and Greek. Tap the word in ${taggedNames()} to see it across versions.`}
        </p>
      )}
      {ai && nums && nums.length > 0 && !base && linked && linked.length > 0 && (
        <p className="mt-2 text-sm">
          <span className="text-muted">In this verse’s Greek: </span>
          {linked.map(([w, lemma], i) => (
            <span key={`${i}:${w}`}>
              {i > 0 && " · "}
              <span className="font-serif text-base" lang="el">
                {w}
              </span>
              {lemma && w !== lemma && <span className="text-muted"> (from {lemma})</span>}
            </span>
          ))}
        </p>
      )}
      {bible && nums && nums.length > 0 && (
        <div className="mt-2 space-y-3">
          {(lex ?? nums.map((n) => [n, null] as [string, LexEntry | null])).map(([n, e]) => (
            <LexBlock key={n} n={n} e={e} pick={pick} />
          ))}
          {via !== "num" && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <span className="word-match-swatch inline-block h-3 w-6 rounded-sm" /> same word in this verse
              <span className="word-match-soft-swatch inline-block h-3 w-6 rounded-sm" /> elsewhere in the chapter
            </p>
          )}
          {approx && <p className="text-xs text-faint">Word links in this version are machine-made and can be off by a word.</p>}
          {ai && !beta && (
            <p className="text-xs text-faint">
              {aiNote(pick.version)} (
              <Link prefetch={false} href="/about/ai-translations#word-links" className="underline hover:text-ink">
                see methods
              </Link>
              ).
            </p>
          )}
          {beta && (
            <p className="text-xs text-faint">
              {aiNote(pick.version)} (
              <a href={betaRecordUrl(pick.version)} target="_blank" rel="noopener" className="underline hover:text-ink">
                how it was made
              </a>
              );{" "}
              <button
                type="button"
                onClick={() =>
                  openFeedback({
                    topic: "text",
                    message: `Word number problem: ${getVersion(pick.version)?.abbr ?? pick.version} ${pick.chapter}:${pick.v}, the word “${pick.word}” (${nums.join(", ")}). What looks wrong: `,
                  })
                }
                className="inline-flex min-h-9 items-center underline hover:text-ink"
              >
                report a word
              </button>
              .
            </p>
          )}
          {untagged.length > 0 && <p className="text-xs text-faint">No word links for: {untagged.join(", ")}.</p>}
        </div>
      )}
    </>
  );
  return (
    <section
      aria-label={`Word: ${pick.word}`}
      data-no-swipe
      style={drawer ? { right: DRAWER_W + 16 } : undefined}
      className={`fixed inset-x-0 z-30 max-h-[50dvh] overflow-y-auto border-t border-line bg-panel px-4 pb-[calc(env(safe-area-inset-bottom)*var(--sab-on,1)+12px)] pt-3 shadow-2xl desk:inset-x-auto desk:right-4 desk:w-[380px] desk:rounded-xl desk:border ${
        raised ? "bottom-[calc(6rem+var(--tabbar-h,0px))]" : "bottom-[var(--tabbar-h,0px)] desk:bottom-4"
      }`}
    >
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold">
          {pick.word}
          <Say word={pick.word} lang={getVersion(pick.version)?.language ?? ""} className="ml-2 font-sans text-base font-normal" />
        </h2>
        <button type="button" onClick={() => openSearch(pick.word, [pick.version])} className="rounded-full border border-line px-3 py-1 text-xs text-muted hover:text-ink">
          Search
        </button>
        <button type="button" onClick={closeWordStudy} aria-label="Close" className="-mr-2 -mt-1 flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:text-ink">
          <CloseIcon />
        </button>
      </div>

      {base && (
        <button type="button" onClick={swapBack} className="mt-1 inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 text-xs text-muted hover:border-accent hover:text-ink">
          <span aria-hidden>←</span> Back to “{pick.word}”
        </button>
      )}
      {/* Opened from a KJV+ number, the original word comes first and the English dictionary after it. */}
      {via === "num" ? (
        <>
          {original(false)}
          {english(true)}
        </>
      ) : (
        <>
          {english(false)}
          {original(true)}
        </>
      )}
    </section>
  );
}

export function WordModeToggle({ full = false, tile = false }: { full?: boolean; tile?: boolean }) {
  const { wordMode, uiMode } = useSettings();
  if (uiMode === "simple") return null; // (no Words mode in Simple mode: src/lib/mode.ts)
  return (
    <button
      type="button"
      aria-pressed={wordMode}
      onClick={() => {
        updateSettings(wordMode ? { wordMode: false } : { wordMode: true, highlightMode: false, xrefMode: false });
        if (!wordMode) selectXref(false);
      }}
      title="Words mode: tap a word to see its meaning and the same word in every version"
      aria-label="Words mode"
      className={
        tile
          ? modeButtonClass(wordMode, "tile")
          : `flex h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm desk:border ${full ? "w-full border" : "w-11 px-0"} ${
              wordMode ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-raised hover:text-ink desk:bg-raised"
            }`
      }
    >
      <WordsIcon />
      {full && <span>Words mode {wordMode ? "on" : "off"}</span>}
      {tile && <span>Words</span>}
    </button>
  );
}
