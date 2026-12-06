"use client";
/**
 * Sin (private lab, my brother, Nov 30): a study page on what the texts say about sin and how traditions read them.
 * The words (Hebrew, Greek, Arabic), sins by kind of act, the narratives (act, outcome, restoration), the laws and
 * penalties with the rabbinic limits on them, covenant blessings and curses (linking to the Covenants page),
 * atonement and repentance, the traditions side by side, and suggestions: the seven deadly sins beside Proverbs 6,
 * sin-and-mercy pairs, a sin-to-restoration arc, and questions. Descriptive, attributed, not preachy.
 * Data: src/lib/sin-study.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { COVENANTS_PATH } from "@/lib/private-lab";
import {
  ACTS,
  ARABIC,
  ARCS,
  ATONEMENT,
  COVENANT_LINES,
  DEADLY,
  GREEK,
  HEBREW,
  LAWS,
  PAIRS,
  PEOPLE,
  QUESTIONS,
  RESPONSIBILITY,
  STAGES,
  TRADITIONS,
  TURNING,
  parseRef,
  refHref,
  refLabel,
  type Act,
  type Arc,
  type Line,
  type Person,
  type Ref,
  type View,
  type Word,
} from "@/lib/sin-study";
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

function Section({ id, title, children, intro }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

const Label = ({ children }: { children: ReactNode }) => <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{children}</h4>;

/** KJV verses from the site's own files, shown exactly as written (one chapter's range). */
type Chapters = Record<string, { verses: { v: string; t: string }[] }>;
const bookCache = new Map<string, Promise<Chapters | null>>();
function kjvPassage(ref: Ref): Promise<{ v: string; t: string }[] | null> {
  const p = parseRef(ref);
  if (!p || p.work !== "bible" || !p.verse || p.endChapter) return Promise.resolve(null);
  if (!bookCache.has(p.book))
    bookCache.set(
      p.book,
      fetch(`/texts/bible/kjv/${p.book}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j ? (j.chapters as Chapters) : null))
        .catch(() => null),
    );
  const from = p.verse;
  const to = p.endVerse ?? p.verse;
  return bookCache.get(p.book)!.then((ch) => ch?.[String(p.chapter)]?.verses.filter((x) => Number(x.v) >= from && Number(x.v) <= to) ?? null);
}

function Passage({ r }: { r: Ref }) {
  const [verses, setVerses] = useState<{ v: string; t: string }[] | null>(null);
  useEffect(() => {
    let live = true;
    void kjvPassage(r).then((v) => live && setVerses(v));
    return () => {
      live = false;
    };
  }, [r]);
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-ink">
        {verses
          ? verses.map((x, i) => (
              <span key={x.v}>
                {verses.length > 1 && <sup className="mr-0.5 text-faint">{x.v}</sup>}
                <RefText text={x.t} />
                {i < verses.length - 1 ? " " : ""}
              </span>
            ))
          : "…"}
      </p>
      <p className="mt-1 text-sm">
        <RefLink r={r} /> <span className="text-faint">KJV</span>
      </p>
    </blockquote>
  );
}

function Views({ views }: { views?: View[] }) {
  if (!views?.length) return null;
  return (
    <ul className="space-y-1.5">
      {views.map((v) => (
        <li key={v.who + v.t.slice(0, 24)} className="text-sm text-muted">
          <span className="font-semibold text-ink">{v.who}:</span> <RefText text={v.t} />
          <Refs refs={v.refs} />
        </li>
      ))}
    </ul>
  );
}

function Card({ id, title, sub, open, onToggle, children }: { id: string; title: ReactNode; sub?: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <article id={id} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg font-semibold text-ink">{title}</span>
          {sub && <span className="mt-0.5 block text-sm text-muted">{sub}</span>}
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && <div className="space-y-3 border-t border-line p-4">{children}</div>}
    </article>
  );
}

function useOpenSet() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return { open, setOpen, toggle };
}

function OpenAll({ ids, setOpen }: { ids: string[]; setOpen: (s: Set<string>) => void }) {
  return (
    <div className="flex flex-wrap gap-2 text-sm">
      <button type="button" onClick={() => setOpen(new Set(ids))} className="text-accent hover:underline">
        Open all
      </button>
      <span className="text-faint">·</span>
      <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
        Close all
      </button>
    </div>
  );
}

/* ---------------- words ---------------- */

function WordList({ words }: { words: Word[] }) {
  return (
    <ul className="space-y-2">
      {words.map((w) => (
        <li key={w.strong} className="rounded-xl border border-line bg-panel p-3">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-2xl text-ink" style={w.lang === "grc" ? greekFont : hebrewFont} lang={w.lang}>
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
  );
}

/* ---------------- by act ---------------- */

function ActCard({ a, open, onToggle }: { a: Act; open: boolean; onToggle: () => void }) {
  return (
    <Card id={`act-${a.id}`} title={a.name} sub={a.short} open={open} onToggle={onToggle}>
      <p className="text-sm text-ink"><RefText text={a.t} /></p>
      <div className="space-y-1">
        <Label>Key passages</Label>
        <ul className="space-y-1 text-sm">
          {a.refs.map((r) => (
            <li key={r.ref}>
              <RefLink r={r.ref} /> <span className="text-muted"><RefText text={r.note} /></span>
            </li>
          ))}
        </ul>
      </div>
      {a.note && (
        <div className="space-y-1 rounded-xl bg-raised p-3">
          <Label>How it is read today</Label>
          <p className="text-sm text-muted"><RefText text={a.note} /></p>
        </div>
      )}
    </Card>
  );
}

/* ---------------- by individual ---------------- */

type Filter = "all" | "OT" | "NT" | "restored" | "none";
const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["OT", "Hebrew Bible"],
  ["NT", "New Testament"],
  ["restored", "Restoration recorded"],
  ["none", "None recorded"],
];

function PersonCard({ p, open, onToggle }: { p: Person; open: boolean; onToggle: () => void }) {
  return (
    <Card
      id={`who-${p.id}`}
      title={p.name}
      sub={
        <>
          <RefLink r={p.ref} />
          <span className="text-faint">{p.restored ? " · restoration in the text" : " · no restoration recorded"}</span>
        </>
      }
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-1">
        <Label>The act</Label>
        <p className="text-sm text-ink">
          <LineText l={p.act} />
        </p>
      </div>
      <div className="space-y-1">
        <Label>Outcome in the text</Label>
        <p className="text-sm text-ink">
          <LineText l={p.outcome} />
        </p>
      </div>
      <div className="space-y-1">
        <Label>Repentance or restoration</Label>
        <p className="text-sm text-ink">{p.restored ? <LineText l={p.restored} /> : <span className="text-muted">The text records none.</span>}</p>
      </div>
      {p.note && <p className="rounded-xl bg-raised p-3 text-sm text-muted"><RefText text={p.note} /></p>}
    </Card>
  );
}

/* ---------------- the arc ---------------- */

const DOT_X = [34, 102, 170, 238, 306];
const DOT_Y = [40, 104, 134, 104, 40];

function ArcView() {
  const [id, setId] = useState(ARCS[0].id);
  const [step, setStep] = useState(0);
  const arc: Arc = ARCS.find((a) => a.id === id) ?? ARCS[0];
  const cur = arc.steps[step];
  const seg = (i: number) => {
    // a gentle curve between dot i and i+1
    const x1 = DOT_X[i];
    const y1 = DOT_Y[i];
    const x2 = DOT_X[i + 1];
    const y2 = DOT_Y[i + 1];
    const cx = (x1 + x2) / 2;
    const cy = Math.max(y1, y2) + (i === 1 || i === 2 ? 10 : 6);
    return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  };
  return (
    <figure className="space-y-3 rounded-2xl border border-line bg-panel p-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a story">
        {ARCS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              setId(a.id);
              setStep(0);
            }}
            aria-pressed={a.id === id}
            className={`rounded-full border px-3 py-1 text-sm ${a.id === id ? "border-accent bg-accent text-accent-ink" : "border-line bg-raised text-ink"}`}
          >
            {a.name}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 340 172" className="mx-auto block w-full max-w-md" role="group" aria-label={`${arc.name}: from the act to restoration`}>
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={seg(i)}
            className={arc.steps[i + 1] ? "fill-none stroke-muted" : "fill-none stroke-line"}
            strokeWidth={2}
            strokeDasharray={arc.steps[i + 1] ? undefined : "4 4"}
          />
        ))}
        {STAGES.map((s, i) => {
          const has = !!arc.steps[i];
          const on = i === step;
          return (
            <g
              key={s}
              role="button"
              tabIndex={0}
              aria-label={`${s}: ${arc.steps[i]?.label ?? "not recorded"}`}
              className="cursor-pointer"
              onClick={() => setStep(i)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  setStep(i);
                }
              }}
            >
              <circle cx={DOT_X[i]} cy={DOT_Y[i]} r={18} className="fill-none" />
              <circle
                cx={DOT_X[i]}
                cy={DOT_Y[i]}
                r={on ? 10 : 8}
                className={has ? (on ? "fill-accent stroke-accent" : "fill-raised stroke-accent") : "fill-panel stroke-line"}
                strokeWidth={2}
                strokeDasharray={has ? undefined : "3 3"}
              />
              <text x={DOT_X[i]} y={DOT_Y[i] + 26} textAnchor="middle" className={on ? "fill-ink" : "fill-muted"} style={{ fontSize: 11, fontWeight: on ? 600 : 400 }}>
                {s}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="space-y-2">
        <p className="text-sm">
          <span className="font-semibold text-ink">
            {STAGES[step]}: {cur ? cur.label : "not recorded"}
          </span>
        </p>
        {cur ? <Passage r={cur.ref} /> : <p className="text-sm text-muted">The text records no restoration here.</p>}
      </div>
      <ol className="grid gap-1 text-sm sm:grid-cols-2">
        {arc.steps.map((s, i) => (
          <li key={STAGES[i]} className="text-muted">
            <span className="text-faint">{i + 1}. </span>
            {s ? (
              <>
                {s.label} <RefLink r={s.ref} />
              </>
            ) : (
              <span className="italic">{STAGES[i]}: none recorded</span>
            )}
          </li>
        ))}
      </ol>
      <figcaption className="text-sm text-muted"><RefText text={arc.note} /> Tap a point to read its verse.</figcaption>
    </figure>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["words", "Words"],
  ["acts", "By act"],
  ["people", "By person"],
  ["arc", "The arc"],
  ["laws", "Laws"],
  ["covenants", "Covenants"],
  ["atonement", "Atonement"],
  ["traditions", "Traditions"],
  ["deadly", "Seven deadly sins"],
  ["mercy", "Sin and mercy"],
  ["questions", "Questions"],
];

export function SinView() {
  const acts = useOpenSet();
  const people = useOpenSet();
  const [filter, setFilter] = useState<Filter>("all");
  const shown = PEOPLE.filter((p) =>
    filter === "all" ? true : filter === "restored" ? !!p.restored : filter === "none" ? !p.restored : p.testament === filter,
  );
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Sin</h1>
          <p className="text-muted">
            What the Bible says about sin: the words it uses, the kinds of wrong it names, the people whose stories it tells, the laws and covenants, and the
            ways back it describes. Alongside, how Jewish and Christian traditions read it, and how the Qur&rsquo;an and Muslim tradition treat the same themes. This is a study page: it describes the texts and
            attributes each view, without ranking them. Every reference opens in the reader; quoted verses are the KJV.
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

        <Section id="words" title="Words for sin" intro="Tap a Strong's number to follow the word through the whole Bible in Word journeys. Counts are from the site's Strong's data.">
          <h3 className="font-serif text-lg font-semibold text-ink">Hebrew</h3>
          <WordList words={HEBREW} />
          <p className="text-sm text-muted">
            The three main words often come together, as in God&rsquo;s name proclaimed to Moses, &ldquo;forgiving iniquity and transgression and sin&rdquo; (
            <RefLink r="exo 34:7" />
            ), and in the high priest&rsquo;s confession on the Day of Atonement (<RefLink r="lev 16:21" />
            ). Psalm 32 opens with all three (<RefLink r="psa 32:1-2" />
            ).
          </p>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Greek</h3>
          <WordList words={GREEK} />
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Turning and forgiving</h3>
          <p className="text-sm text-muted">The other half of the vocabulary: the words for coming back.</p>
          <WordList words={TURNING} />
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

        <Section id="acts" title="By act" intro="The kinds of wrong the texts name most, with key passages. Tap one to open it.">
          <OpenAll ids={ACTS.map((a) => a.id)} setOpen={acts.setOpen} />
          <div className="space-y-3">
            {ACTS.map((a) => (
              <ActCard key={a.id} a={a} open={acts.open.has(a.id)} onToggle={() => acts.toggle(a.id)} />
            ))}
          </div>
        </Section>

        <Section id="people" title="By person" intro="The narratives in the order the story tells them: what was done, what followed in the text, and whether repentance or restoration is recorded.">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter the stories">
            {FILTERS.map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`rounded-full border px-3 py-1 text-sm ${filter === f ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <OpenAll ids={shown.map((p) => p.id)} setOpen={people.setOpen} />
          <div className="space-y-3">
            {shown.map((p) => (
              <PersonCard key={p.id} p={p} open={people.open.has(p.id)} onToggle={() => people.toggle(p.id)} />
            ))}
          </div>
        </Section>

        <Section id="arc" title="From sin to restoration" intro="Five stages, traced through a few stories. A dashed point is a stage the text does not record. (My suggestion.)">
          <ArcView />
        </Section>

        <Section id="laws" title="Laws and decrees">
          <div className="space-y-3">
            {LAWS.map((l) => (
              <article key={l.id} className="space-y-2 rounded-2xl border border-line bg-panel p-4">
                <h3 className="font-serif text-lg font-semibold text-ink">{l.name}</h3>
                <p className="text-sm text-ink">
                  <RefText text={l.t} />
                  <Refs refs={l.refs} />
                </p>
                {l.views && (
                  <div className="rounded-xl bg-raised p-3">
                    <Views views={l.views} />
                  </div>
                )}
              </article>
            ))}
          </div>
        </Section>

        <Section
          id="covenants"
          title="Covenants and sin"
          intro={
            <>
              Sin in the Bible is often a breach of covenant, and the covenants spell out what follows. For each covenant in full, see the{" "}
              <Link href={COVENANTS_PATH} className="text-accent hover:underline">
                Covenants page
              </Link>
              .
            </>
          }
        >
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {COVENANT_LINES.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href={`${COVENANTS_PATH}#cov-sinai`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              The Sinai covenant →
            </Link>
            <Link href={`${COVENANTS_PATH}#treaty`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              Blessings and curses in the treaty form →
            </Link>
            <Link href={`${COVENANTS_PATH}#renewals`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              Covenant renewals →
            </Link>
            <Link href={`${COVENANTS_PATH}#cov-new`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              The new covenant →
            </Link>
          </div>
          <Passage r="jer 31:34" />
        </Section>

        <Section id="atonement" title="Atonement, repentance and forgiveness">
          <ul className="space-y-2">
            {ATONEMENT.map((r) => (
              <li key={r.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{r.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={r.t} />
                  <Refs refs={r.refs} />
                </p>
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Who bears it? Personal and generational</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {RESPONSIBILITY.map((r) => (
              <div key={r.title} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{r.title}</p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={r.t} />
                  <Refs refs={r.refs} />
                </p>
              </div>
            ))}
          </div>
          <Passage r="psa 51:10-12" />
        </Section>

        <Section id="traditions" title="How traditions understand sin" intro="Brief, side by side, each in its own terms.">
          <div className="grid gap-3 sm:grid-cols-2">
            {TRADITIONS.map((t) => (
              <div key={t.name} className="space-y-2 rounded-2xl border border-line bg-panel p-3">
                <h3 className="font-serif text-lg font-semibold text-ink">{t.name}</h3>
                <Views views={t.views} />
              </div>
            ))}
          </div>
        </Section>

        <Section id="deadly" title="The seven deadly sins, and Proverbs 6">
          <p className="text-muted"><RefText text={DEADLY.intro} /></p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-line bg-panel p-3">
              <Label>The later Christian list</Label>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {DEADLY.seven.map((s) => (
                  <li key={s.name}>
                    <span className="font-semibold text-ink">{s.name}</span> <span className="text-muted"><RefText text={s.note} /></span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="space-y-2 rounded-2xl border border-line bg-panel p-3">
              <Label>
                Proverbs 6:16-19: &ldquo;seven are an abomination&rdquo; (<RefLink r={DEADLY.proverbsRef} />)
              </Label>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-ink">
                {DEADLY.proverbs.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </div>
          <p className="text-sm text-muted"><RefText text={DEADLY.note} /></p>
          <Passage r={DEADLY.proverbsRef} />
        </Section>

        <Section id="mercy" title="Sin and mercy" intro="A failure, and the mercy that met it, side by side. (My suggestion.)">
          <ul className="space-y-2">
            {PAIRS.map((p) => (
              <li key={p.sin.t} className="grid gap-2 rounded-xl border border-line bg-panel p-3 sm:grid-cols-2">
                <p className="text-sm text-ink">
                  <LineText l={p.sin} />
                </p>
                <p className="rounded-lg bg-accent-soft p-2 text-sm text-ink">
                  <LineText l={p.mercy} />
                </p>
              </li>
            ))}
          </ul>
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
            site. Rabbinic, patristic and confessional sources are cited by name for further reading. Views are attributed to the traditions that hold them and
            are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
