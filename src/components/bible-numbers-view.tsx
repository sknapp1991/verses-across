"use client";
/**
 * Numbers and symbols (private lab, my brother, Nov 30, hub 5b66eaa8): the key numbers of the Bible with where they
 * appear, KJV counts, what traditions say they mean (attributed, with the caution that most meanings are later), the
 * proposals for 153, 666 and the thousand years; patterns (sevens in Genesis 1 and Revelation, forty, three days,
 * twelve); symbols that aren't numbers; the number words in Hebrew and Greek; how numbers were written; a chart of
 * counts; and a caution on numerology. Data: src/lib/bible-numbers.ts. Loaded only behind the founder gate.
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { GENEALOGIES_PATH } from "@/lib/private-lab";
import { lettersOf } from "@/lib/letter-values";
import {
  ANCIENT,
  CAUTION,
  COUNTS,
  LETTERS_AS_NUMBERS_PATH,
  NUMBERS,
  PATTERNS,
  QUESTIONS,
  SYMBOLS,
  WORDS,
  parseRef,
  refHref,
  refLabel,
  type BibleNumber,
  type Line,
  type Ref,
  type SeeAlso,
  type View,
} from "@/lib/bible-numbers";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };

/* ---------------- small pieces ---------------- */

/** A reference: hover (or tap on a phone) shows the verse in a card; click opens it in the reader. */
function RefLink({ r }: { r: Ref }) {
  const p = parseRef(r);
  if (!p)
    return (
      <Link href={refHref(r)} className={LAB_REF_CLASS}>
        {refLabel(r)}
      </Link>
    );
  return <VerseLink r={foundRef(p, refLabel(r))} className={LAB_REF_CLASS} />;
}

function Refs({ refs }: { refs?: Ref[] }) {
  if (!refs?.length) return null;
  return (
    <span className="text-sm">
      {" "}
      (
      {refs.map((r, i) => (
        <span key={r}>
          {i > 0 && "; "}
          <RefLink r={r} />
        </span>
      ))}
      )
    </span>
  );
}

const LineText = ({ l }: { l: Line }) => (
  <>
    <RefText text={l.t} />
    <Refs refs={l.refs} />
  </>
);

function Section({ id, title, children, intro }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

function SeeLinks({ see }: { see?: SeeAlso[] }) {
  if (!see?.length) return null;
  return (
    <p className="flex flex-wrap gap-2 text-sm">
      {see.map((s) => (
        <Link key={s.href} href={s.href} className="rounded-full border border-line bg-raised px-3 py-1 text-accent hover:underline">
          {s.label}
        </Link>
      ))}
    </p>
  );
}

/** The KJV text of one verse, fetched from the site's own files and shown exactly as written. */
const bookCache = new Map<string, Promise<Record<string, { verses: { v: string; t: string }[] }> | null>>();
function kjvVerse(ref: Ref): Promise<string | null> {
  const p = parseRef(ref);
  if (p.work !== "bible" || !p.verse) return Promise.resolve(null);
  if (!bookCache.has(p.book))
    bookCache.set(
      p.book,
      fetch(`/texts/bible/kjv/${p.book}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j ? j.chapters : null))
        .catch(() => null),
    );
  return bookCache.get(p.book)!.then((ch) => ch?.[String(p.chapter)]?.verses.find((v) => v.v === String(p.verse))?.t ?? null);
}

function KeyVerse({ r }: { r: Ref }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void kjvVerse(r).then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [r]);
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-ink">{text ?? "…"}</p>
      <p className="mt-1 text-sm">
        <RefLink r={r} /> <span className="text-faint">KJV</span>
      </p>
    </blockquote>
  );
}

function Views({ title, views }: { title: string; views?: View[] }) {
  if (!views?.length) return null;
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{title}</h4>
      <ul className="space-y-1.5">
        {views.map((v) => (
          <li key={v.who + v.t.slice(0, 20)} className="text-sm text-muted">
            <span className="font-semibold text-ink">{v.who}:</span> <RefText text={v.t} />
            <Refs refs={v.refs} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

/* ---------------- the chart ---------------- */

function CountChart() {
  const max = Math.max(...COUNTS.map((c) => c.total));
  const ROW = 26;
  const LEFT = 44;
  const W = 340;
  const barMax = W - LEFT - 48;
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <svg viewBox={`0 0 ${W} ${COUNTS.length * ROW + 8}`} className="mx-auto block w-full max-w-lg" role="img" aria-label="How often each number's words appear in the KJV">
        {COUNTS.map((c, i) => {
          const y = i * ROW + 4;
          const w = Math.max(2, (c.total / max) * barMax);
          return (
            <g key={c.n}>
              <title>{`${c.n}: ${c.total.toLocaleString("en-US")} times in ${c.verses.toLocaleString("en-US")} verses (${c.forms.map(([f, n]) => `${f} ${n}`).join(", ")})`}</title>
              <text x={LEFT - 8} y={y + 14} textAnchor="end" className="fill-ink" style={{ fontSize: 12, fontWeight: 600 }}>
                {c.n}
              </text>
              <rect x={LEFT} y={y + 2} width={w} height={ROW - 8} rx={4} className={c.n === "7" ? "fill-accent" : "fill-muted"} />
              <text x={LEFT + w + 6} y={y + 14} className="fill-muted" style={{ fontSize: 11 }}>
                {c.total.toLocaleString("en-US")}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="space-y-1 text-sm text-muted">
        <p>
          How many times each number&rsquo;s words appear in the King James Bible (66 books, whole words): for 7, &ldquo;seven&rdquo;, &ldquo;seventh&rdquo;,
          &ldquo;sevenfold&rdquo; and &ldquo;sevens&rdquo;; for 70, &ldquo;seventy&rdquo; and &ldquo;threescore and ten&rdquo;; and so on. Every use counts, also inside bigger
          numbers (&ldquo;seven hundred&rdquo;) and plain counting, so this shows how often a number is spoken of, not how often it is symbolic. One (&ldquo;one&rdquo; and
          &ldquo;first&rdquo;, 2,395) is left off because most uses aren&rsquo;t counting.
        </p>
        <ul className="grid gap-x-4 text-xs text-faint sm:grid-cols-2">
          {COUNTS.map((c) => (
            <li key={c.n}>
              <span className="font-semibold text-muted">{c.n}:</span> {c.forms.map(([f, n]) => `${f} ${n}`).join(", ")}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

/* ---------------- gematria worked out ---------------- */

function Sum({ word, label }: { word: string; label: string }) {
  const letters = lettersOf(word, "hebrew");
  const total = letters.reduce((n, l) => n + l.value, 0);
  return (
    <p className="text-sm text-muted">
      <span className="text-xl text-ink" style={hebrewFont} lang="he" dir="rtl">
        {word}
      </span>{" "}
      {label}: {letters.map((l) => l.value).join(" + ")} = <span className="font-semibold text-ink">{total}</span>
    </p>
  );
}

const SUMS: Record<string, { word: string; label: string }[]> = {
  "14": [{ word: "דוד", label: "David" }],
  "153": [
    { word: "גדי", label: "Gedi (En-gedi)" },
    { word: "עגלים", label: "Eglaim (En-eglaim)" },
  ],
  "666": [
    { word: "נרון קסר", label: "Neron Qesar" },
    { word: "נרו קסר", label: "Nero Qesar" },
  ],
};

/* ---------------- a number's card ---------------- */

function NumberCard({ b, open, onToggle }: { b: BibleNumber; open: boolean; onToggle: () => void }) {
  const sums = SUMS[b.id];
  return (
    <article id={`num-${b.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="w-20 shrink-0 font-serif text-2xl font-semibold text-accent">{b.n}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">{b.name}</span>
          <span className="mt-1 block text-sm text-muted">{b.short}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={b.keyVerse} />
          {b.counted && (
            <Field label="Counted in the KJV">
              <p className="text-muted">{b.counted}</p>
            </Field>
          )}
          <Field label="Where it appears">
            <ul className="list-disc space-y-1 pl-5">
              {b.appears.map((l) => (
                <li key={l.t}>
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
          <div className="space-y-3 rounded-xl bg-raised p-3">
            <Views title="What readers have seen in it" views={b.views} />
            <Views title={b.id === "70" ? "Daniel's seventy weeks: the main readings" : b.id === "1000" ? "The thousand years: the main readings" : "Proposed explanations (none endorsed)"} views={b.proposals} />
          </div>
          {sums && (
            <Field label="The letters worked out">
              <div className="space-y-1">
                {sums.map((s) => (
                  <Sum key={s.word} word={s.word} label={s.label} />
                ))}
                <p className="text-xs text-faint">
                  Standard Hebrew letter values, computed here from the letters. Try others on{" "}
                  <Link href={LETTERS_AS_NUMBERS_PATH} className="text-accent hover:underline">
                    Letters as numbers
                  </Link>
                  .
                </p>
              </div>
            </Field>
          )}
          <p className="rounded-lg border border-line px-3 py-2 text-sm text-muted">
            <span className="font-semibold text-ink">A caution: </span>
            {b.caution}
          </p>
          <SeeLinks see={b.see} />
        </div>
      )}
    </article>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["chart", "Chart"],
  ["numbers", "The numbers"],
  ["patterns", "Patterns"],
  ["symbols", "Symbols"],
  ["words", "Words"],
  ["ancient", "Ancient numbers"],
  ["caution", "Numerology"],
  ["questions", "Questions"],
];

export function BibleNumbersView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#num-7, #patterns): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("num-") === 0) setOpen((s) => new Set(s).add(hash.slice(4)));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const jumpTo = (id: string) => {
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => document.getElementById(`num-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Numbers and symbols</h1>
          <p className="text-muted">
            Seven days, twelve tribes, forty years, 666: where the Bible&rsquo;s numbers appear, how often, and what Jewish and Christian readers have seen in
            them; then the symbols that aren&rsquo;t numbers, from white robes to the sea. Every reference opens in the reader; quoted verses are the KJV, and the
            counts were made from the KJV text on this site.
          </p>
          <p className="rounded-xl border border-line bg-panel px-3 py-2 text-sm text-muted">
            <span className="font-semibold text-ink">Before you start: </span>
            the Bible rarely says what a number means. Most of the meanings here come from later readers, and they are given with who holds them, not as facts.
          </p>
          <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-1">
            {CONTENTS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => goTo(id)}
                className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-ink hover:bg-raised"
              >
                {label}
              </button>
            ))}
          </nav>
        </header>

        <Section id="chart" title="How often they appear">
          <CountChart />
        </Section>

        <Section id="numbers" title="The numbers" intro="Tap a number to open it.">
          <div className="flex flex-wrap gap-2">
            {NUMBERS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => jumpTo(b.id)}
                className="rounded-lg border border-line bg-panel px-2.5 py-1 font-serif text-sm font-semibold text-ink hover:bg-raised"
              >
                {b.n}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen(new Set(NUMBERS.map((b) => b.id)))} className="text-accent hover:underline">
              Open all
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          <div className="space-y-3">
            {NUMBERS.map((b) => (
              <NumberCard key={b.id} b={b} open={open.has(b.id)} onToggle={() => toggle(b.id)} />
            ))}
          </div>
        </Section>

        <Section id="patterns" title="Patterns" intro="Where a number comes back again and again, or shapes a whole passage.">
          <div className="space-y-3">
            {PATTERNS.map((p) => (
              <div key={p.id} id={`pat-${p.id}`} className="scroll-mt-16 space-y-2 rounded-2xl border border-line bg-panel p-4">
                <h3 className="font-serif text-lg font-semibold text-ink">{p.name}</h3>
                <p className="text-sm text-muted"><RefText text={p.intro} /></p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
                  {p.items.map((l) => (
                    <li key={l.t}>
                      <LineText l={l} />
                    </li>
                  ))}
                </ul>
                {p.note && <p className="text-sm text-muted"><RefText text={p.note} /></p>}
                <SeeLinks see={p.see} />
              </div>
            ))}
          </div>
        </Section>

        <Section id="symbols" title="Symbols" intro="Things, colours, animals and places that carry meaning. Not every appearance is symbolic: a lamb is often just a lamb.">
          <div className="space-y-4">
            {SYMBOLS.map((g) => (
              <div key={g.id} id={`sym-${g.id}`} className="scroll-mt-16 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-ink">{g.name}</h3>
                <p className="text-sm text-muted"><RefText text={g.note} /></p>
                <ul className="space-y-2">
                  {g.items.map((s) => (
                    <li key={s.name} className="space-y-1.5 rounded-xl border border-line bg-panel p-3">
                      <p className="font-semibold text-ink">{s.name}</p>
                      <p className="text-sm text-muted">
                        <RefText text={s.t} />
                        <Refs refs={s.refs} />
                      </p>
                      <Views title="How it is read" views={s.views} />
                    </li>
                  ))}
                </ul>
                <SeeLinks see={g.see} />
              </div>
            ))}
          </div>
        </Section>

        <Section id="words" title="Number words in Hebrew and Greek" intro="Tap a Strong's number to follow the word through the whole Bible in Word journeys. Counts are from the site's Strong's data, which counts the Hebrew and Greek words, not the English.">
          <ul className="space-y-2">
            {WORDS.map((w) => (
              <li key={w.strong} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-2xl text-ink" style={w.strong.startsWith("G") ? greekFont : hebrewFont} lang={w.strong.startsWith("G") ? "grc" : "he"}>
                    {w.script}
                  </span>
                  <span className="font-semibold text-ink">{w.word}</span>
                  <span className="text-sm text-muted">&ldquo;{w.means}&rdquo;</span>
                </p>
                <p className="mt-1 text-xs text-faint">
                  {w.translit}
                  {" · "}
                  <Link href={`/word-journeys?w=${w.strong}`} className="text-accent hover:underline">
                    Strong&rsquo;s {w.strong}
                  </Link>
                  {` · about ${w.count} times`}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="ancient" title="Ancient numbers">
          <h3 className="font-serif text-lg font-semibold text-ink">How numbers were written</h3>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {ANCIENT.writing.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <p className="text-sm">
            <Link href={LETTERS_AS_NUMBERS_PATH} className="rounded-full border border-line bg-raised px-3 py-1 text-accent hover:underline">
              Letters as numbers: Hebrew, Greek and Arabic letter values, with curious facts
            </Link>
          </p>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Numbers that differ between passages</h3>
          <p className="text-sm text-muted"><RefText text={ANCIENT.copying.intro} /></p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
            {ANCIENT.copying.items.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Large numbers: a thousand, or a clan?</h3>
          <p className="text-sm text-muted">
            <RefText text={ANCIENT.eleph.intro} />
            <Refs refs={ANCIENT.eleph.refs} />
          </p>
          <div className="rounded-xl bg-raised p-3">
            <Views title="How scholars read them" views={ANCIENT.eleph.views} />
          </div>
          <SeeLinks see={[{ href: `${GENEALOGIES_PATH}#lives`, label: "Genealogies: the long lives" }]} />
        </Section>

        <Section id="caution" title="A caution on numerology">
          <div className="space-y-3 rounded-2xl border-2 border-accent bg-panel p-4">
            <p className="text-sm text-muted"><RefText text={CAUTION.intro} /></p>
            {CAUTION.items.map((c) => (
              <div key={c.name} className="space-y-1">
                <h3 className="font-semibold text-ink">{c.name}</h3>
                <p className="text-sm text-muted">
                  <RefText text={c.t} />
                  <Refs refs={c.refs} />
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="questions" title="Questions to think about">
          <ol className="list-decimal space-y-2 pl-5 text-ink">
            {QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Section>

        <footer className="space-y-1 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text and counts: King James Version (66 books, as on this site). Hebrew counts: the Westminster Leningrad Codex on this site. Hebrew and Greek
            words: Strong&rsquo;s dictionary, as used across the site. Qur&rsquo;an: Pickthall&rsquo;s translation. Views are attributed to those who hold them and are not
            ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
