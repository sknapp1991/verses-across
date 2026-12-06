"use client";
/**
 * Covenants (private lab, my brother, Nov 30): every major covenant from creation to the new covenant, with its
 * parties, promises, sign, ceremony, passages and how Jewish, Christian and Islamic traditions read it; renewals,
 * human covenants, comparative panels, the ancient treaty form, the key words, a timeline that jumps to each card, and
 * a side-by-side picker. Data: src/lib/covenants.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  ARABIC,
  COVENANTS,
  HUMAN,
  LETTERS,
  MAKING,
  QUESTIONS,
  RENEWALS,
  SIGNS,
  THREADS,
  TREATY,
  WORDS,
  parseRef,
  refHref,
  refLabel,
  type Covenant,
  type Line,
  type Moment,
  type Ref,
  type Row,
  type View,
} from "@/lib/covenants";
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

/** The KJV text of one verse, fetched from the site's own files and shown exactly as written. */
const bookCache = new Map<string, Promise<Record<string, { verses: { v: string; t: string }[] }> | null>>();
function kjvVerse(ref: Ref): Promise<string | null> {
  const p = parseRef(ref);
  if (!p || p.work !== "bible" || !p.verse) return Promise.resolve(null);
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

/* ---------------- the timeline ---------------- */

const POS: Record<string, { x: number; y: number }> = {
  creation: { x: 170, y: 34 },
  noah: { x: 170, y: 104 },
  abraham: { x: 170, y: 180 },
  sinai: { x: 86, y: 262 },
  priestly: { x: 86, y: 348 },
  david: { x: 254, y: 320 },
  new: { x: 170, y: 434 },
};
const NODE_W = 140;
const NODE_H = 44;

function Timeline({ onPick }: { onPick: (id: string) => void }) {
  const edges = COVENANTS.flatMap((c) => c.buildsOn.map((from) => ({ from, to: c.id })));
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <svg viewBox="0 0 340 470" className="mx-auto block w-full max-w-md" role="group" aria-label="How the covenants build on each other">
        {edges.map((e) => {
          const a = POS[e.from];
          const b = POS[e.to];
          const midY = (a.y + NODE_H / 2 + b.y - NODE_H / 2) / 2;
          return (
            <path
              key={e.from + e.to}
              d={`M ${a.x} ${a.y + NODE_H / 2} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y - NODE_H / 2}`}
              className="fill-none stroke-muted"
              strokeWidth={1.5}
            />
          );
        })}
        {COVENANTS.map((c) => {
          const p = POS[c.id];
          return (
            <g
              key={c.id}
              role="button"
              tabIndex={0}
              aria-label={`${c.name}: open its card`}
              className="cursor-pointer"
              onClick={() => onPick(c.id)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  onPick(c.id);
                }
              }}
            >
              <rect
                x={p.x - NODE_W / 2}
                y={p.y - NODE_H / 2}
                width={NODE_W}
                height={NODE_H}
                rx={12}
                className="fill-raised stroke-line"
                strokeWidth={1.5}
                strokeDasharray={c.debated ? "5 4" : undefined}
              />
              <text x={p.x} y={p.y - 2} textAnchor="middle" className="fill-ink" style={{ fontSize: 13, fontWeight: 600 }}>
                {c.name.replace(/ \(.*\)$/, "")}
              </text>
              <text x={p.x} y={p.y + 13} textAnchor="middle" className="fill-muted" style={{ fontSize: 10 }}>
                {SIGN_SHORT[c.id]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-sm text-muted">
        Top to bottom is roughly the order of the story. A line means the later covenant builds on the earlier one: Sinai comes to Abraham&rsquo;s
        children (<RefLink r="exo 2:24" />
        ), the priesthood sits inside Sinai, David&rsquo;s king is the seed of Abraham under the law of Moses, and the new covenant promised in Jeremiah
        draws on all three (<RefLink r="jer 31:31-33" />, <RefLink r="jer 33:20-26" />
        ); Christians see it fulfilled in Jesus (<RefLink r="luk 1:72-73" />
        ). The dashed box is the debated one. Tap a box to open it.
      </figcaption>
    </figure>
  );
}

const SIGN_SHORT: Record<string, string> = {
  creation: "the garden · debated",
  noah: "sign: the rainbow",
  abraham: "sign: circumcision",
  sinai: "sign: the Sabbath",
  priestly: "sign: salt",
  david: "an oath · a throne",
  new: "bread and cup",
};

/* ---------------- a covenant's card ---------------- */

function CovenantCard({ c, open, onToggle }: { c: Covenant; open: boolean; onToggle: () => void }) {
  return (
    <article id={`cov-${c.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">
            {c.name}
            {c.debated && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-faint">debated</span>}
          </span>
          <span className="mt-0.5 block text-xs text-faint">{c.era}</span>
          <span className="mt-1 block text-sm text-muted">{c.short}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={c.keyVerse} />
          <Field label="Parties">{c.parties}</Field>
          <Field label="Promises">
            <ul className="list-disc space-y-1 pl-5">
              {c.promises.map((l) => (
                <li key={l.t}>
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
          <Field label="Obligations">
            <ul className="list-disc space-y-1 pl-5">
              {c.obligations.map((l) => (
                <li key={l.t}>
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
          <Field label="Conditional or unconditional?">
            <p className="text-muted">{c.conditional}</p>
          </Field>
          <Field label="Sign">
            <LineText l={c.sign} />
          </Field>
          <Field label="How it was made">
            <LineText l={c.ceremony} />
          </Field>
          <Field label="Key passages">
            <ul className="space-y-1">
              {c.passages.map((p) => (
                <li key={p.ref}>
                  <RefLink r={p.ref} /> <span className="text-muted"><RefText text={p.note} /></span>
                </li>
              ))}
            </ul>
          </Field>
          <Field label="Renewed and fulfilled">
            <ul className="list-disc space-y-1 pl-5">
              {c.renewed.map((l) => (
                <li key={l.t}>
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
          <div className="space-y-3 rounded-xl bg-raised p-3">
            <Views title="How Jewish tradition reads it" views={c.jewish} />
            <Views title="How Christian traditions read it" views={c.christian} />
            <Views title="Islamic parallels" views={c.islamic} />
          </div>
        </div>
      )}
    </article>
  );
}

/* ---------------- panels ---------------- */

function RowList({ rows }: { rows: Row[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.name} className="rounded-xl border border-line bg-panel p-3">
          <p className="font-semibold text-ink">{r.name}</p>
          <p className="text-sm text-muted">
            <RefText text={r.t} />
            <Refs refs={r.refs} />
          </p>
        </li>
      ))}
    </ul>
  );
}

function MomentList({ items }: { items: Moment[] }) {
  return (
    <ol className="space-y-2">
      {items.map((m) => (
        <li key={m.name} className="rounded-xl border border-line bg-panel p-3">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-ink">{m.name}</span>
            <span className="text-sm">
              <RefLink r={m.ref} />
            </span>
          </p>
          <p className="text-sm text-muted">
            <RefText text={m.t} />
            <Refs refs={m.more} />
          </p>
        </li>
      ))}
    </ol>
  );
}

function Compare() {
  const [a, setA] = useState("abraham");
  const [b, setB] = useState("new");
  const ca = COVENANTS.find((c) => c.id === a) ?? COVENANTS[0];
  const cb = COVENANTS.find((c) => c.id === b) ?? COVENANTS[1];
  const rows: { label: string; get: (c: Covenant) => ReactNode }[] = [
    { label: "In short", get: (c) => c.short },
    { label: "Parties", get: (c) => c.parties },
    { label: "Sign", get: (c) => <LineText l={c.sign} /> },
    { label: "How it was made", get: (c) => <LineText l={c.ceremony} /> },
    { label: "Conditional?", get: (c) => c.conditional },
    { label: "Key verse", get: (c) => <RefLink r={c.keyVerse} /> },
    { label: "Builds on", get: (c) => (c.buildsOn.length ? c.buildsOn.map((id) => COVENANTS.find((x) => x.id === id)?.name).join(", ") : "Nothing before it") },
  ];
  const pick = (value: string, set: (v: string) => void, label: string) => (
    <select
      value={value}
      onChange={(e) => set(e.target.value)}
      aria-label={label}
      className="w-full rounded-lg border border-line bg-raised px-2 py-1.5 text-sm text-ink"
    >
      {COVENANTS.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-panel p-3">
      <div className="grid grid-cols-2 gap-2">
        {pick(a, setA, "First covenant")}
        {pick(b, setB, "Second covenant")}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <KeyVerse r={ca.keyVerse} />
        <KeyVerse r={cb.keyVerse} />
      </div>
      {rows.map((r) => (
        <div key={r.label} className="space-y-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{r.label}</h4>
          <div className="grid grid-cols-2 gap-2 text-sm text-ink">
            <div className="rounded-lg bg-raised p-2">{r.get(ca)}</div>
            <div className="rounded-lg bg-raised p-2">{r.get(cb)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["map", "Timeline"],
  ["covenants", "The covenants"],
  ["renewals", "Renewals"],
  ["human", "Between people"],
  ["signs", "Signs"],
  ["making", "How they were made"],
  ["treaty", "Ancient treaties"],
  ["words", "Words"],
  ["letters", "In the letters"],
  ["compare", "Compare"],
  ["questions", "Questions"],
];

export function CovenantsView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const jumpTo = (id: string) => {
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => document.getElementById(`cov-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#cov-david, #words): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("cov-") === 0) setOpen((s) => new Set(s).add(hash.slice(4)));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Covenants</h1>
          <p className="text-muted">
            The promises that hold the Bible&rsquo;s story together, from the garden to the Last Supper: who made them, what they promised, how they were sealed,
            and how Jewish, Christian and Muslim readers understand them. Every reference opens in the reader; quoted verses are the KJV.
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

        <Section id="map" title="How they build on each other">
          <Timeline onPick={jumpTo} />
        </Section>

        <Section id="covenants" title="The covenants" intro="In the order the story tells them. Tap one to open it.">
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen(new Set(COVENANTS.map((c) => c.id)))} className="text-accent hover:underline">
              Open all
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          <div className="space-y-3">
            {COVENANTS.map((c) => (
              <CovenantCard key={c.id} c={c} open={open.has(c.id)} onToggle={() => toggle(c.id)} />
            ))}
          </div>
        </Section>

        <Section
          id="renewals"
          title="Renewals and decrees"
          intro="Again and again Israel's leaders gathered the people to renew the covenant, usually after a time of drifting: the law read aloud, a promise made, sometimes written and sealed."
        >
          <MomentList items={RENEWALS} />
        </Section>

        <Section
          id="human"
          title="Covenants between people"
          intro="The same word is used for treaties, friendships and marriage. These show what a covenant meant in everyday life: an oath, a witness, often a meal."
        >
          <MomentList items={HUMAN} />
        </Section>

        <Section id="signs" title="Signs of the covenants" intro="Most covenants come with something you can see, to remember by.">
          <RowList rows={SIGNS} />
        </Section>

        <Section id="making" title="How covenants were made">
          <RowList rows={MAKING} />
        </Section>

        <Section id="treaty" title="The ancient Near Eastern treaty form">
          <p className="text-muted"><RefText text={TREATY.intro} /></p>
          <div className="space-y-2">
            {TREATY.parts.map((p, i) => (
              <div key={p.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">
                  {i + 1}. {p.name}
                </p>
                <div className="mt-1 grid gap-2 text-sm sm:grid-cols-2">
                  <p className="text-muted">
                    <span className="font-semibold text-ink">In the treaties: </span>
                    {p.treaty}
                  </p>
                  <p className="text-muted">
                    <span className="font-semibold text-ink">In the Bible: </span>
                    {p.bible}
                    <Refs refs={p.refs} />
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted"><RefText text={TREATY.note} /></p>
        </Section>

        <Section id="words" title="Hebrew and Greek words" intro="Tap a word to follow it through the whole Bible in Word journeys. Counts are from the site's Strong's data.">
          <ul className="space-y-2">
            {WORDS.map((w) => (
              <li key={w.word} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-2xl text-ink" style={w.strong?.startsWith("G") ? greekFont : hebrewFont} lang={w.strong?.startsWith("G") ? "grc" : "he"}>
                    {w.script}
                  </span>
                  <span className="font-semibold text-ink">{w.word}</span>
                  <span className="text-sm text-muted">&ldquo;{w.means}&rdquo;</span>
                </p>
                <p className="mt-1 text-xs text-faint">
                  {w.translit}
                  {w.strong && (
                    <>
                      {" · "}
                      <Link href={`/word-journeys?w=${w.strong}`} className="text-accent hover:underline">
                        Strong&rsquo;s {w.strong}
                      </Link>
                    </>
                  )}
                  {w.count ? ` · about ${w.count} times` : ""}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Arabic, for comparison</h3>
          <ul className="space-y-2">
            {ARABIC.map((w) => (
              <li key={w.word} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-2xl text-ink" lang="ar" dir="rtl">
                    {w.script}
                  </span>
                  <span className="font-semibold text-ink">{w.word}</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="letters" title="Covenant in the New Testament letters">
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {LETTERS.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">One thread through them all</h3>
          <RowList rows={THREADS} />
        </Section>

        <Section id="compare" title="Compare two covenants">
          <Compare />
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
            Bible text: King James Version. Qur&rsquo;an references: Pickthall&rsquo;s translation. Hebrew and Greek words: Strong&rsquo;s dictionary, as used across the
            site. Views are attributed to the traditions that hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
