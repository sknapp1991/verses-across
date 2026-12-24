"use client";
/**
 * Quran word by word (docs/quran-word-by-word-plan.md): the Interlinear panel's body for a verse of the Quran. Each
 * Arabic word (Tanzil's text, exactly) with a simple transliteration and a short English gloss written by AI, labelled
 * so on the panel and on the word card; tap a word for its card (and a note where the word has one). Gated by
 * src/lib/quran-words.ts (the pilot surahs, behind features.quranWords). Data: public/quran-words/<surah>.json.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { readHref } from "@/lib/catalog";
import { QURAN_WORDS_LABEL, QURAN_WORDS_LINE, QURAN_WORDS_NOTE, QURAN_WORDS_TAG, quranWordsUrl, TANZIL, TANZIL_LICENSE, type QuranWord, type QuranWordsFile } from "@/lib/quran-words";
import { NextIcon, PrevIcon } from "./icons";

const ARABIC = { fontFamily: 'var(--font-arabic), "Noto Naskh Arabic", serif' };
type Verses = Record<string, QuranWord[]>;

const cache = new Map<number, Promise<Verses | null>>();
function load(chapter: number): Promise<Verses | null> {
  let p = cache.get(chapter);
  if (!p) {
    p = fetch(quranWordsUrl(chapter)).then(
      (r) => (r.ok ? (r.json() as Promise<QuranWordsFile>).then((f) => f.verses ?? null) : null),
      () => null,
    );
    cache.set(chapter, p);
    void p.then((d) => {
      if (d === null) cache.delete(chapter); // a failed load is tried again next time
    });
  }
  return p;
}

/** The panel body: loads the surah, then draws the verse. */
export function QuranWordsBody({ chapter, verse, go }: { chapter: number; verse: string; go: (verse: string) => void }) {
  const [data, setData] = useState<{ chapter: number; verses: Verses | null } | null>(null);
  useEffect(() => {
    let live = true;
    void load(chapter).then((verses) => {
      if (live) setData({ chapter, verses });
    });
    return () => {
      live = false;
    };
  }, [chapter]);
  if (data?.chapter !== chapter)
    return (
      <p role="status" className="animate-pulse text-muted">
        Loading…
      </p>
    );
  if (!data.verses) return <p className="text-muted">Couldn&rsquo;t load the words for this surah. Check the connection, then tap the verse again.</p>;
  return <QuranWordsView chapter={chapter} verse={verse} verses={data.verses} go={go} />;
}

/** One verse word by word (pure: scripts/test-quran-words.mts renders it). */
export function QuranWordsView({ chapter, verse, verses, go, initialPick = null }: { chapter: number; verse: string; verses: Verses; go?: (verse: string) => void; initialPick?: number | null }) {
  const [pick, setPick] = useState<{ verse: string; i: number } | null>(initialPick === null ? null : { verse, i: initialPick });
  const words = verses[verse];
  const keys = Object.keys(verses).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const at = keys.indexOf(verse);
  const w = pick && pick.verse === verse && words ? words[pick.i] : null;
  if (!words) return <p className="text-muted">No word-by-word glosses for this verse yet.</p>;
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <button type="button" disabled={at <= 0 || !go} onClick={() => go?.(keys[at - 1])} className="flex min-h-9 items-center gap-1 rounded-lg px-2 hover:bg-raised disabled:opacity-40" aria-label="Previous verse">
          <PrevIcon width={14} height={14} /> Verse
        </button>
        <span>Arabic, read right to left · {words.length} words · tap one</span>
        <button type="button" disabled={at < 0 || at >= keys.length - 1 || !go} onClick={() => go?.(keys[at + 1])} className="flex min-h-9 items-center gap-1 rounded-lg px-2 hover:bg-raised disabled:opacity-40" aria-label="Next verse">
          Verse <NextIcon width={14} height={14} />
        </button>
      </div>
      <p className="rounded-lg bg-raised/60 px-2 py-1 text-[11px] leading-snug text-muted">
        <span className="mr-1 rounded border border-line px-1 font-semibold text-faint">AI</span>
        {QURAN_WORDS_LINE}
      </p>
      <ol dir="rtl" className="flex flex-wrap gap-1.5">
        {words.map((x, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => setPick(pick && pick.verse === verse && pick.i === i ? null : { verse, i })}
              aria-pressed={!!w && pick?.i === i}
              className={`flex min-w-16 flex-col items-center rounded-lg border px-2 py-1.5 text-center ${w && pick?.i === i ? "border-accent bg-accent-soft" : "border-line bg-raised/40 hover:border-faint"}`}
            >
              <span lang="ar" dir="rtl" className="text-xl leading-loose text-ink" style={ARABIC}>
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
        <div className="space-y-1.5 rounded-xl border border-line bg-panel px-3 py-2.5" aria-live="polite">
          <p>
            <span lang="ar" dir="rtl" className="text-2xl text-ink" style={ARABIC}>
              {w[0]}
            </span>{" "}
            <span className="italic text-faint">{w[1]}</span> <span className="text-muted">&ldquo;{w[2]}&rdquo;</span>{" "}
            <span className="rounded border border-line px-1 text-[10px] font-semibold text-faint" title={QURAN_WORDS_NOTE}>
              {QURAN_WORDS_TAG}
            </span>
          </p>
          {w[3] && <p className="text-xs leading-relaxed text-muted">{w[3]}</p>}
          <p className="text-[11px] text-faint">Words in brackets are added for English; they aren&rsquo;t in the Arabic.</p>
        </div>
      )}
      <Link href={readHref({ work: "quran", book: "quran", chapter }, undefined, verse)} className="inline-block text-xs text-accent underline-offset-2 hover:underline">
        Go to this verse in the reader
      </Link>
    </>
  );
}

/** The panel's credit line for the Quran (one line; the rest on tap). */
export function QuranWordsCredit() {
  return (
    <details className="shrink-0 border-t border-line px-3 py-1.5 text-[11px] leading-snug text-faint">
      <summary className="cursor-pointer list-none">
        Arabic: Tanzil, {TANZIL_LICENSE.name} · English: {QURAN_WORDS_LABEL} <span className="underline underline-offset-2">Details</span>
      </summary>
      <p className="pt-1">
        Quran text from the{" "}
        <a href={TANZIL.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          Tanzil Project
        </a>{" "}
        (Uthmani), under{" "}
        <a href={TANZIL_LICENSE.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          {TANZIL_LICENSE.name}
        </a>
        , shown verbatim and split only at its spaces. {QURAN_WORDS_NOTE} Transliteration made by rule from the Arabic.
      </p>
    </details>
  );
}
