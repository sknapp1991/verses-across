"use client";
/**
 * Word journeys V2, "Across traditions" (docs/word-journeys-v2.md): one idea (mercy, peace, light…) in several
 * traditions' own words, each quoted in its own scripture, original and English, from the texts on this site
 * (public/word-journeys/motifs.json, built and checked by scripts/build-word-motifs.mts, loaded when the tab opens).
 * Each tradition's word stands on its own card in its own words; the comparison is a separate, labelled box that says
 * plainly which words are related by origin and which only share a picture. No invented etymologies.
 */
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { readHref } from "@/lib/catalog";
import { loadMotifs, shortStrong, type Motif, type MotifEntry } from "@/lib/word-journeys";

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

function Entry({ e, onFollow }: { e: MotifEntry; onFollow: (base: string) => void }) {
  const s = scriptStyle(e.lang);
  return (
    <li className="space-y-3 rounded-2xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">{e.trad}</p>
        <Link href={`/articles/${e.article}`} className="min-h-8 text-xs text-muted hover:text-accent hover:underline">
          About this tradition →
        </Link>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span lang={e.lang} dir={s.dir} className="text-3xl text-ink" style={s.style}>
          {e.word}
        </span>
        {e.translit !== e.word && <span className="text-lg italic text-ink">{e.translit}</span>}
      </div>
      <p className="text-sm text-ink">
        <span className="text-muted">Meaning: </span>
        {e.gloss}
      </p>
      <p className="text-sm text-muted">{e.own}</p>
      <ul className="space-y-3">
        {e.verses.map((v) => {
          const os = scriptStyle(e.lang);
          return (
            <li key={v.ref} className="space-y-1 border-l-2 border-accent-soft pl-3">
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
              <Link href={readHref({ work: v.work, book: v.book, chapter: v.ch }, [v.orig.version, v.en.version], v.v)} className="inline-block min-h-8 text-xs text-accent hover:underline">
                Read it in context →
              </Link>
            </li>
          );
        })}
      </ul>
      {e.strong && (
        <button
          type="button"
          onClick={() => onFollow(e.strong!)}
          className="min-h-10 w-full rounded-lg border border-accent px-3 text-sm font-medium text-accent hover:bg-accent-soft sm:w-auto"
        >
          Follow {e.translit} through all {(e.count ?? 0).toLocaleString()} verses →
        </button>
      )}
    </li>
  );
}

export function MotifView({ m, onFollow }: { m: Motif; onFollow: (base: string) => void }) {
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-ink">{m.title}</h2>
        <p className="text-muted">{m.line}</p>
      </header>
      <p className="rounded-xl border border-line bg-raised p-3 text-sm text-muted">
        Each word below is quoted in its own scripture and language. Words with a similar meaning are not the same idea: each tradition understands
        its word in its own way, so read each card on its own first. The box at the end says which words are related by origin and which only share
        a picture.
      </p>
      <ul className="space-y-3">
        {m.entries.map((e) => (
          <Entry key={`${e.trad}-${e.translit}`} e={e} onFollow={onFollow} />
        ))}
      </ul>
      <section className="space-y-3 rounded-2xl border border-line bg-panel p-4">
        <h3 className="font-serif text-lg font-semibold text-ink">Comparing them, carefully</h3>
        <ul className="space-y-2">
          {m.compare.map((c, i) => (
            <li key={i} className="text-sm text-ink">
              <span className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.kind === "related" ? "bg-accent-soft text-accent" : "border border-line text-muted"}`}>
                {KIND[c.kind]}
              </span>
              {c.text}
            </li>
          ))}
        </ul>
        {m.lxx.map((l) => {
          const e = m.entries.find((x) => x.strong === l.strong);
          return (
            <p key={l.strong} className="text-sm text-ink">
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
      </section>
    </div>
  );
}

/** The "Across traditions" tab: the sets as cards, then the one opened. */
export function WordMotifs({ open, onOpen, onFollow }: { open: string | null; onOpen: (id: string | null) => void; onFollow: (base: string) => void }) {
  const [data, setData] = useState<{ motifs: Motif[]; credits: string[] } | null | undefined>(undefined);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    void loadMotifs().then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [retry]);

  if (data === undefined)
    return (
      <p role="status" className="animate-pulse text-muted">
        Loading the words…
      </p>
    );
  if (data === null)
    return (
      <p className="rounded-2xl border border-line bg-panel p-4 text-muted">
        Couldn&rsquo;t load the words. Check the connection and{" "}
        <button type="button" onClick={() => setRetry(retry + 1)} className="text-accent underline">
          try again
        </button>
        .
      </p>
    );
  const m = open ? data.motifs.find((x) => x.id === open) : undefined;
  return (
    <div className="space-y-5">
      {m ? (
        <>
          <button type="button" onClick={() => onOpen(null)} className="min-h-9 text-sm text-accent hover:underline">
            ← All ideas
          </button>
          <MotifView m={m} onFollow={onFollow} />
          <nav aria-label="Other ideas" className="flex flex-wrap gap-2">
            {data.motifs
              .filter((x) => x.id !== m.id)
              .map((x) => (
                <button key={x.id} type="button" onClick={() => onOpen(x.id)} className="min-h-9 rounded-full border border-line px-3 text-sm text-ink hover:bg-raised">
                  {x.title}
                </button>
              ))}
          </nav>
        </>
      ) : (
        <>
          <p className="text-muted">
            One idea in several traditions&rsquo; own words: the word in its own language, what it means, and where it stands in that scripture. Pick an
            idea.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.motifs.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => onOpen(x.id)}
                  className="flex h-full min-h-24 w-full flex-col gap-1 rounded-2xl border border-line bg-panel p-4 text-left hover:border-accent"
                >
                  <span className="font-serif text-lg font-semibold text-ink">{x.title}</span>
                  <span className="text-sm text-muted">{x.line}</span>
                  <span className="mt-auto pt-1 text-xs italic text-faint">{x.entries.map((e) => e.translit).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <footer className="space-y-1 text-xs text-faint">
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
      </footer>
    </div>
  );
}
