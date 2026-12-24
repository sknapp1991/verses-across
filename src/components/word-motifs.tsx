"use client";
/**
 * Word journeys V2, "Across traditions" (docs/word-journeys-v2.md): one idea (mercy, peace, light…) in several
 * traditions' own words, each quoted in its own scripture, original and English, from the texts on this site
 * (public/word-journeys/motifs.json, built and checked by scripts/build-word-motifs.mts, loaded when the page opens).
 * Each tradition's word stands on its own in its own words; the comparison is a separate, labelled part that says
 * plainly which words are related by origin and which only share a picture. No invented etymologies.
 *
 * Study lab v3 (docs/study-lab-design-v3.md 5.3; my brother, hub be41a263): a section of the one page instead of a
 * tab. The ideas are a row of chips (links, in the first HTML); the chosen idea's words stand side by side as columns
 * across the width on a computer (3-5 a row), not stacked boxes; each word's further verses fold under "Show more".
 */
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { readHref } from "@/lib/catalog";
import { loadMotifs, MOTIF_LIST, shortStrong, type Motif, type MotifEntry } from "@/lib/word-journeys";
import { Reveal } from "./lab/tool-shell";

/** The scripts' fonts and direction (system fonts for Devanagari, Gurmukhi and Chinese). */
export function scriptStyle(lang: string): { dir: "rtl" | "ltr"; style?: CSSProperties } {
  if (lang === "he") return { dir: "rtl", style: { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" } };
  if (lang === "ar") return { dir: "rtl", style: { fontFamily: "var(--font-arabic), serif" } };
  if (lang === "grc") return { dir: "ltr", style: { fontFamily: "var(--font-greek), var(--font-serif)" } };
  return { dir: "ltr" };
}

const KIND: Record<Motif["compare"][number]["kind"], string> = {
  related: "Related by origin",
  unrelated: "Not related by origin",
  translation: "Through translation",
};

/** Columns for n words: one row when it fits (up to 5), else two balanced rows (6 → 3 + 3, 7 → 4 + 3). */
export function motifCols(n: number): string {
  if (n <= 1) return "";
  if (n === 2) return "sm:grid-cols-2";
  if (n === 3) return "sm:grid-cols-2 lg:grid-cols-3";
  if (n === 4) return "sm:grid-cols-2 lg:grid-cols-4";
  if (n === 5) return "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5";
  if (n === 6) return "sm:grid-cols-2 lg:grid-cols-3";
  return "sm:grid-cols-2 lg:grid-cols-4";
}

const inPlace = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

function Verse({ e, v }: { e: MotifEntry; v: MotifEntry["verses"][number] }) {
  const os = scriptStyle(e.lang);
  return (
    <div className="space-y-1 border-l-2 border-accent-soft pl-3">
      <p className="text-xs font-semibold text-faint">
        {v.ref}
        {(v.orig.part || v.en.part) && <span className="font-normal"> (part of the verse)</span>}
      </p>
      <p lang={e.lang} dir={os.dir} className={`leading-loose text-ink ${e.lang === "pi" ? "text-sm italic" : "text-lg"}`} style={os.style}>
        {v.orig.text}
      </p>
      <p className="text-xs text-muted">
        In this verse:{" "}
        {v.forms.map((f, i) => (
          <span key={f}>
            {i > 0 && ", "}
            <span lang={e.lang} dir={os.dir} className={`text-ink ${e.lang === "pi" ? "italic" : "text-sm"}`} style={os.style}>
              {f}
            </span>
          </span>
        ))}
      </p>
      <p className="font-serif text-sm leading-relaxed text-ink">
        {v.en.text} <span className="text-xs text-faint">({v.en.abbr})</span>
      </p>
      <Link href={readHref({ work: v.work, book: v.book, chapter: v.ch }, [v.orig.version, v.en.version], v.v)} className="inline-flex min-h-11 items-center text-xs text-accent hover:underline">
        Read it in context →
      </Link>
    </div>
  );
}

function Entry({ e, onFollow }: { e: MotifEntry; onFollow: (base: string) => void }) {
  const s = scriptStyle(e.lang);
  const [first, ...rest] = e.verses;
  return (
    <li className="w-[85%] min-w-0 shrink-0 snap-start space-y-3 border-l border-line pl-5 sm:w-auto sm:shrink">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent-text">{e.trad}</p>
        <Link href={`/articles/${e.article}`} className="inline-flex min-h-11 items-center text-xs text-muted hover:text-accent hover:underline">
          About this tradition →
        </Link>
      </div>
      <div>
        <p className="font-serif text-lg text-ink">
          <span className="sr-only">Meaning: </span>
          {e.gloss}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span lang={e.lang} dir={s.dir} className="text-3xl text-ink" style={s.style}>
            {e.word}
          </span>
          {e.translit !== e.word && <span className="text-lg italic text-ink">{e.translit}</span>}
        </div>
      </div>
      <p className="text-sm text-muted">{e.own}</p>
      {first && <Verse e={e} v={first} />}
      {rest.length > 0 && (
        <Reveal more={`${rest.length} more verse${rest.length === 1 ? "" : "s"}`} less="Fewer verses">
          <div className="space-y-3">
            {rest.map((v) => (
              <Verse key={v.ref} e={e} v={v} />
            ))}
          </div>
        </Reveal>
      )}
      {e.strong && (
        <Link
          href={`/word-journeys?w=${shortStrong(e.strong)}`}
          prefetch={false}
          scroll={false}
          onClick={(ev) => {
            if (!inPlace(ev)) return;
            ev.preventDefault();
            onFollow(e.strong!);
          }}
          className="inline-flex min-h-11 items-center rounded-full border border-accent px-4 text-sm font-medium text-accent outline-none hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent"
        >
          Follow {e.translit} through all {(e.count ?? 0).toLocaleString()} verses →
        </Link>
      )}
    </li>
  );
}

export function MotifView({ m, onFollow }: { m: Motif; onFollow: (base: string) => void }) {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h3 className="font-serif text-2xl font-semibold text-ink">{m.title}</h3>
        <p className="text-muted">{m.line}</p>
        <p className="max-w-3xl pt-1 text-sm text-faint">
          Each word below is quoted in its own scripture and language. Words with a similar meaning are not the same idea: each tradition understands
          its word in its own way, so read each one on its own first. The notes at the end say which words are related by origin and which only share
          a picture.
        </p>
      </header>
      {/* a phone: the words side by side as a row to swipe (one idea stays about one screen tall); wider: columns */}
      <p className="text-xs text-faint sm:hidden">
        {m.entries.length} traditions: swipe sideways for each <span aria-hidden>→</span>
      </p>
      <ul className={`-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 ${motifCols(m.entries.length)}`}>
        {m.entries.map((e) => (
          <Entry key={`${e.trad}-${e.translit}`} e={e} onFollow={onFollow} />
        ))}
      </ul>
      <section aria-label="Comparing them, carefully">
        <Reveal more="Comparing them, carefully: which words are related, and which only share a picture" less="Hide the comparison">
        <div className="space-y-3">
        <ul className="grid gap-x-8 gap-y-2 lg:grid-cols-2">
          {m.compare.map((c, i) => (
            <li key={i} className="text-sm text-ink">
              <span className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.kind === "related" ? "bg-accent-soft text-accent-text" : "border border-line text-muted"}`}>
                {KIND[c.kind]}
              </span>
              {c.text}
            </li>
          ))}
        </ul>
        {m.lxx.map((l) => {
          const e = m.entries.find((x) => x.strong === l.strong);
          return (
            <p key={l.strong} className="max-w-4xl text-sm text-ink">
              <span className="mr-2 inline-block rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-muted">Counted in our texts</span>
              In {l.hit.toLocaleString()} of the {l.of.toLocaleString()} {e?.translit ?? shortStrong(l.strong)} verses
              {l.sense ? <> (in the sense &ldquo;{l.sense}&rdquo;)</> : null} we could line up with the Greek Septuagint on this site (of {l.total.toLocaleString()}
              {e?.count !== undefined && e.count !== l.total ? <>; {e.count.toLocaleString()} in all senses</> : null}), the same Greek verse also has a word of the{" "}
              {l.greek} family ({Math.round((l.hit / Math.max(1, l.of)) * 100)}%). That puts the two words in the same verse; it doesn&rsquo;t show that one
              translates the other word for word.{" "}
              <span className="text-xs text-faint">
                A rough count: Greek words matched by their first letters (accents removed, a few look-alikes such as Eleazar left out), verse by verse.
                Some Septuagint chapters are ordered differently and aren&rsquo;t lined up yet.
              </span>
            </p>
          );
        })}
        </div>
        </Reveal>
      </section>
    </div>
  );
}

/** "Across traditions": the ideas as chips (links), then the chosen one's words as columns. */
export function WordMotifs({ open, onOpen, onFollow }: { open: string; onOpen: (id: string) => void; onFollow: (base: string) => void }) {
  const [data, setData] = useState<{ motifs: Motif[]; credits: string[] } | null | undefined>(undefined);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    void loadMotifs().then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [retry]);

  const list = data ? data.motifs.map((x) => ({ id: x.id, title: x.title })) : MOTIF_LIST;
  const m = data ? (data.motifs.find((x) => x.id === open) ?? data.motifs[0]) : undefined;
  return (
    <div className="space-y-8">
      <nav aria-label="Ideas">
        <ul className="flex flex-wrap gap-2">
          {list.map((x) => {
            const on = (m?.id ?? open) === x.id;
            return (
              <li key={x.id}>
                <Link
                  href={`/word-journeys?m=${x.id}`}
                  prefetch={false}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  onClick={(e) => {
                    if (!inPlace(e)) return;
                    e.preventDefault();
                    onOpen(x.id);
                  }}
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${on ? "border-accent bg-accent text-accent-ink" : "border-line text-ink hover:border-accent hover:bg-panel"}`}
                >
                  {x.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {data === undefined ? (
        <p role="status" className="animate-pulse text-muted">
          Loading the words…
        </p>
      ) : data === null ? (
        <p className="text-muted">
          Couldn&rsquo;t load the words. Check the connection and{" "}
          <button type="button" onClick={() => setRetry(retry + 1)} className="text-accent underline">
            try again
          </button>
          .
        </p>
      ) : m ? (
        <MotifView key={m.id} m={m} onFollow={onFollow} />
      ) : null}
      {data && (
        <footer className="text-xs text-faint">
          <p>The meanings and notes are short summaries written with AI help; the verses are quoted exactly from the texts on this site.</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-accent">How the quotes are checked, and the texts</summary>
            <div className="space-y-1 pb-2">
          <p>
            The meanings and notes on these cards are short summaries written with AI help. The verses are quoted exactly from the texts on this site (a
            few marked as part of a verse; the Pali Dhammapada&rsquo;s story titles left out). A script checks each quote: for Hebrew and Greek, that the
            King James Version&rsquo;s Strong&rsquo;s tags mark the word in that verse; for the other languages, that the verse contains the letters of
            the forms shown under &ldquo;In this verse&rdquo;. It doesn&rsquo;t check grammar or meaning.
          </p>
          <p>
            Texts:{" "}
            {data.credits.map((c, i) => {
              const at = c.indexOf("tanzil.net");
              return (
                <span key={c}>
                  {i > 0 && " · "}
                  {at < 0 ? (
                    c
                  ) : (
                    <>
                      {c.slice(0, at)}
                      <a href="https://tanzil.net" target="_blank" rel="noopener" className="underline">
                        tanzil.net
                      </a>
                      {c.slice(at + "tanzil.net".length)}
                    </>
                  )}
                </span>
              );
            })}
          </p>
            </div>
          </details>
        </footer>
      )}
    </div>
  );
}
