"use client";
/**
 * Music in the Bible (private lab, my brother, Nov 30: "Music in the Bible. All your suggestions and more. Timelines
 * people instruments importance etc."): the instruments with simple reconstructions, the people who sang and played,
 * a timeline, the Psalms as music, what music did, later traditions, open recordings and questions.
 * Data: src/lib/bible-music.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  BOOKS_NOTE,
  CREDITS,
  DANIEL,
  DANIEL_NOTE,
  ERAS,
  GREEK,
  INSTRUMENTS,
  LISTEN,
  PEOPLE,
  PSALM_BOOKS,
  QUESTIONS,
  ROLES,
  TERMS,
  TIMELINE,
  TRADITIONS,
  parseRef,
  refHref,
  refLabel,
  type Family,
  type Instrument,
  type Line,
  type Person,
  type Ref,
  type Shape,
} from "@/lib/bible-music";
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
  if (!refs || !refs.length) return null;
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

function StrongLink({ s }: { s: string }) {
  return (
    <Link href={`/word-journeys?w=${s}`} className="text-accent hover:underline">
      Strong&rsquo;s {s}
    </Link>
  );
}

/** The KJV text of one verse, fetched from the site's own files and shown exactly as written. */
const bookCache = new Map<string, Promise<Record<string, { verses: { v: string; t: string }[] }> | null>>();
function kjvVerse(ref: Ref): Promise<string | null> {
  const p = parseRef(ref);
  if (!p || !p.verse) return Promise.resolve(null);
  if (!bookCache.has(p.book))
    bookCache.set(
      p.book,
      fetch(`/texts/bible/kjv/${p.book}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j ? j.chapters : null))
        .catch(() => null),
    );
  return bookCache.get(p.book)!.then((ch) => {
    const vs = ch ? ch[String(p.chapter)] : undefined;
    const v = vs ? vs.verses.find((x) => x.v === String(p.verse)) : undefined;
    return v ? v.t : null;
  });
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

function Toggle({ open, onToggle, children }: { open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
      <span className="min-w-0 flex-1">{children}</span>
      <span className="mt-1 text-accent" aria-hidden>
        {open ? "−" : "+"}
      </span>
    </button>
  );
}

/* ---------------- the drawings (simple reconstructions) ---------------- */

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const thin = { ...S, strokeWidth: 1 };

function Drawing({ shape }: { shape: Shape }) {
  let body: ReactNode;
  switch (shape) {
    case "kinnor": // asymmetric lyre: sound box, two arms of different length, a slanting yoke
      body = (
        <>
          <path {...S} d="M22 58 h36 v12 h-36 z" />
          <path {...S} d="M26 58 L18 14 M54 58 L60 22 M14 16 L64 24" />
          {[30, 36, 42, 48].map((x) => (
            <path key={x} {...thin} d={`M${x} 60 L${x - 2 + (x - 30) * 0.1} ${18 + (x - 14) * 0.1}`} />
          ))}
        </>
      );
      break;
    case "nevel": // larger lyre with a bulging (bottle-like) body
      body = (
        <>
          <path {...S} d="M20 56 Q40 80 60 56 Z" />
          <path {...S} d="M24 56 L20 10 M56 56 L60 10 M16 12 L64 12" />
          {[28, 33, 38, 43, 48, 53].map((x) => (
            <path key={x} {...thin} d={`M${x} 60 L${x} 12`} />
          ))}
        </>
      );
      break;
    case "asor": // ten strings on a box frame
      body = (
        <>
          <path {...S} d="M16 20 h48 v44 h-48 z" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <path key={i} {...thin} d={`M${20 + i * 4.4} 24 V60`} />
          ))}
        </>
      );
      break;
    case "tof": // frame drum held up
      body = (
        <>
          <ellipse {...S} cx={40} cy={40} rx={26} ry={26} />
          <ellipse {...thin} cx={40} cy={40} rx={21} ry={21} />
          <path {...S} d="M58 64 q6 -6 10 -2" />
        </>
      );
      break;
    case "shofar": // a curved ram's horn
      body = (
        <>
          <path {...S} d="M12 56 Q20 30 44 30 Q66 30 68 14" />
          <path {...S} d="M12 56 Q24 46 44 44 Q70 42 72 18" />
          <path {...S} d="M68 14 L72 18" />
          <path {...S} d="M12 56 L14 60" />
        </>
      );
      break;
    case "trumpet": // straight tube, flared bell
      body = (
        <>
          <path {...S} d="M10 38 h46 M10 42 h46" />
          <path {...S} d="M56 38 Q64 36 70 28 V52 Q64 44 56 42" />
          <path {...S} d="M10 36 v8" />
        </>
      );
      break;
    case "pipe": // double pipe in a V
      body = (
        <>
          <path {...S} d="M38 14 L14 70 M42 14 L66 70" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <circle cx={27 - i * 4} cy={40 + i * 9} r={1.6} fill="currentColor" />
              <circle cx={53 + i * 4} cy={40 + i * 9} r={1.6} fill="currentColor" />
            </g>
          ))}
        </>
      );
      break;
    case "flute": // single end-blown flute
      body = (
        <>
          <path {...S} d="M20 66 L60 14 M24 69 L64 17" />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={36 + i * 6} cy={50 - i * 8} r={1.6} fill="currentColor" />
          ))}
        </>
      );
      break;
    case "cymbals":
      body = (
        <>
          <ellipse {...S} cx={28} cy={44} rx={16} ry={6} transform="rotate(-25 28 44)" />
          <ellipse {...S} cx={52} cy={44} rx={16} ry={6} transform="rotate(25 52 44)" />
          <path {...S} d="M24 36 l-2 -6 M56 36 l2 -6" />
          <path {...thin} d="M36 20 l2 6 M44 20 l-2 6 M40 18 v7" />
        </>
      );
      break;
    case "sistrum": // a U-shaped frame with rods and discs, on a handle
      body = (
        <>
          <path {...S} d="M28 50 V24 Q40 6 52 24 V50 Z" />
          <path {...S} d="M40 50 V72" />
          {[26, 34, 42].map((y) => (
            <g key={y}>
              <path {...thin} d={`M24 ${y} H56`} />
              <circle cx={36} cy={y} r={2} fill="currentColor" />
              <circle cx={45} cy={y} r={2} fill="currentColor" />
            </g>
          ))}
        </>
      );
      break;
  }
  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16 shrink-0 text-accent" role="img" aria-label="A simple reconstruction">
      {body}
    </svg>
  );
}

/* ---------------- the timeline ---------------- */

const ROW = 40;
const ERA_H = 30;

function Timeline({ onPick }: { onPick: (id: string) => void }) {
  type Row = { kind: "era"; y: number; name: string; when: string } | { kind: "m"; y: number; i: number };
  const rows: Row[] = [];
  let y = 8;
  for (const e of ERAS) {
    rows.push({ kind: "era", y, name: e.name, when: e.when });
    y += ERA_H;
    TIMELINE.forEach((m, i) => {
      if (m.era !== e.id) return;
      rows.push({ kind: "m", y, i });
      y += ROW;
    });
    y += 6;
  }
  const H = y;
  const X = 22;
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <svg viewBox={`0 0 340 ${H}`} className="mx-auto block w-full max-w-md" role="group" aria-label="A timeline of music in the Bible">
        <path d={`M ${X} 20 V ${H - 10}`} className="stroke-line" strokeWidth={2} />
        {rows.map((r) => {
          if (r.kind === "era")
            return (
              <g key={r.name}>
                <rect x={0} y={r.y} width={340} height={ERA_H - 6} rx={8} className="fill-raised" />
                <text x={10} y={r.y + 16} className="fill-ink" style={{ fontSize: 12, fontWeight: 700 }}>
                  {r.name}
                  <tspan className="fill-faint" style={{ fontSize: 10, fontWeight: 400 }} dx={8}>
                    {r.when}
                  </tspan>
                </text>
              </g>
            );
          const m = TIMELINE[r.i];
          const pick = m.person ? () => onPick(m.person as string) : undefined;
          return (
            <g
              key={m.title}
              role={pick ? "button" : undefined}
              tabIndex={pick ? 0 : undefined}
              aria-label={pick ? `${m.title}: open the person` : undefined}
              className={pick ? "cursor-pointer" : undefined}
              onClick={pick}
              onKeyDown={
                pick
                  ? (ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        pick();
                      }
                    }
                  : undefined
              }
            >
              <rect x={0} y={r.y} width={340} height={ROW} className="fill-panel" />
              <circle
                cx={X}
                cy={r.y + ROW / 2}
                r={m.band ? 7 : 5}
                className={m.band ? "fill-panel stroke-accent" : "fill-accent stroke-accent"}
                strokeWidth={2}
                strokeDasharray={m.band ? "3 2" : undefined}
              />
              <text x={X + 16} y={r.y + 15} className="fill-faint" style={{ fontSize: 10 }}>
                {m.when}
              </text>
              <text x={X + 16} y={r.y + 31} className={pick ? "fill-accent" : "fill-ink"} style={{ fontSize: 13, fontWeight: 600 }}>
                {m.title}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-sm text-muted">
        Dates for the early events are the traditional ones and are debated; the dashed circle is a scholarly range, not an event. Tap a name in colour
        to open that person below.
      </figcaption>
      <details className="text-sm">
        <summary className="cursor-pointer text-accent">The timeline as a list, with every passage</summary>
        <ul className="mt-2 space-y-1.5">
          {TIMELINE.map((m) => (
            <li key={m.title} className="text-muted">
              <span className="text-faint">{m.when}:</span> <span className="font-semibold text-ink">{m.title}</span>. <RefText text={m.t} />
              <Refs refs={m.refs} />
            </li>
          ))}
        </ul>
      </details>
    </figure>
  );
}

/* ---------------- cards ---------------- */

const FAMILY: Record<Family, string> = { strings: "Strings", wind: "Wind", percussion: "Percussion" };

function InstrumentCard({ ins, open, onToggle }: { ins: Instrument; open: boolean; onToggle: () => void }) {
  return (
    <article id={`ins-${ins.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <Toggle open={open} onToggle={onToggle}>
        <span className="flex items-start gap-3">
          <Drawing shape={ins.shape} />
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-serif text-xl font-semibold text-ink">{ins.name}</span>
              <span className="text-xl text-ink" style={hebrewFont} lang="he">
                {ins.script}
              </span>
            </span>
            <span className="mt-0.5 block text-xs text-faint">
              {FAMILY[ins.family]} · KJV &ldquo;{ins.kjv}&rdquo; · {ins.translit}
            </span>
            <span className="mt-1 block text-sm text-muted">{ins.role}</span>
          </span>
        </span>
      </Toggle>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={ins.keyVerse} />
          <Field label="What it probably was"><RefText text={ins.what} /></Field>
          {ins.dig && <Field label="What archaeology adds">{ins.dig}</Field>}
          <Field label="Who played it">
            <LineText l={ins.played} />
          </Field>
          <Field label="Where the word appears">
            <span>
              {ins.verses.map((r, i) => (
                <span key={r}>
                  {i > 0 && " · "}
                  <RefLink r={r} />
                </span>
              ))}
            </span>
            <span className="mt-1 block text-xs text-faint">
              <StrongLink s={ins.strong} /> · {ins.count} {ins.count === 1 ? "time" : "times"} in the Hebrew Bible
            </span>
          </Field>
          <p className="text-xs text-faint">The drawing is a simple reconstruction, a best guess, not a picture of a known instrument.</p>
        </div>
      )}
    </article>
  );
}

function PersonCard({ p, open, onToggle }: { p: Person; open: boolean; onToggle: () => void }) {
  return (
    <article id={`who-${p.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <Toggle open={open} onToggle={onToggle}>
        <span className="block font-serif text-lg font-semibold text-ink">{p.name}</span>
        <span className="mt-0.5 block text-xs text-faint">{p.when}</span>
      </Toggle>
      {open && (
        <div className="space-y-3 border-t border-line p-4">
          {p.keyVerse && <KeyVerse r={p.keyVerse} />}
          <p className="text-sm text-ink">
            <RefText text={p.t} />
            <Refs refs={p.refs} />
          </p>
        </div>
      )}
    </article>
  );
}

/** The five books of Psalms as one bar, each part as long as its number of psalms. */
function PsalmBooksBar() {
  const W = 320;
  return (
    <svg viewBox={`0 0 ${W} 46`} className="block w-full" role="img" aria-label="The five books of Psalms: 41, 31, 17, 17 and 44 psalms">
      {PSALM_BOOKS.map((b, i) => {
        const x = ((b.first - 1) / 150) * W;
        const w = ((b.last - b.first + 1) / 150) * W;
        return (
          <g key={b.name}>
            <rect x={x + 1} y={4} width={w - 2} height={22} rx={5} className={i % 2 ? "fill-raised stroke-line" : "fill-accent-soft stroke-accent"} strokeWidth={1} />
            <text x={x + w / 2} y={19} textAnchor="middle" className="fill-ink" style={{ fontSize: 11, fontWeight: 600 }}>
              {["I", "II", "III", "IV", "V"][i]}
            </text>
            <text x={x + w / 2} y={40} textAnchor="middle" className="fill-faint" style={{ fontSize: 9 }}>
              {b.first}-{b.last}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["timeline", "Timeline"],
  ["instruments", "Instruments"],
  ["daniel", "Daniel 3"],
  ["people", "People"],
  ["psalms", "The Psalms"],
  ["roles", "What music did"],
  ["later", "Later traditions"],
  ["listen", "Listen"],
  ["questions", "Questions"],
];

export function BibleMusicView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [family, setFamily] = useState<Family | "all">("all");
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const jumpTo = (id: string) => {
    setOpen((s) => new Set(s).add(`who-${id}`));
    requestAnimationFrame(() => {
      const el = document.getElementById(`who-${id}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const shown = INSTRUMENTS.filter((i) => family === "all" || i.family === family);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Music in the Bible</h1>
          <p className="text-muted">
            From Jubal&rsquo;s lyre to the new song in Revelation: the instruments, the people who sang and played, when it happened, how the Psalms worked as
            music, and what music did in Israel and the early church. Every reference opens in the reader; quoted verses are the KJV. Nobody has heard these
            instruments, so descriptions are scholars&rsquo; best guesses, and they are named as such.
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

        <Section id="timeline" title="Timeline">
          <Timeline onPick={jumpTo} />
        </Section>

        <Section
          id="instruments"
          title="The instruments"
          intro="Strings, wind and percussion, with the Hebrew word, what the KJV calls it, and what it probably was. Tap one to open it."
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {(["all", "strings", "wind", "percussion"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFamily(f)}
                aria-pressed={family === f}
                className={
                  family === f
                    ? "rounded-full border border-accent bg-accent px-3 py-1 text-accent-ink"
                    : "rounded-full border border-line bg-panel px-3 py-1 text-ink hover:bg-raised"
                }
              >
                {f === "all" ? "All" : FAMILY[f]}
              </button>
            ))}
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen((s) => new Set([...Array.from(s), ...INSTRUMENTS.map((i) => `ins-${i.id}`)]))} className="text-accent hover:underline">
              Open all
            </button>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          <div className="space-y-3">
            {shown.map((ins) => (
              <InstrumentCard key={ins.id} ins={ins} open={open.has(`ins-${ins.id}`)} onToggle={() => toggle(`ins-${ins.id}`)} />
            ))}
          </div>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">In the New Testament</h3>
          <p className="text-sm text-muted">The Greek words. Tap a number to follow the word through the Bible in Word journeys.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {GREEK.map((g) => (
              <li key={g.strong} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-lg text-ink" style={greekFont} lang="grc">
                    {g.script}
                  </span>
                  <span className="font-semibold text-ink">{g.word}</span>
                  <span className="text-muted">{g.means}</span>
                </p>
                <p className="mt-1 text-xs text-faint">
                  <StrongLink s={g.strong} />
                  {" · "}
                  {g.refs.map((r, i) => (
                    <span key={r}>
                      {i > 0 && ", "}
                      <RefLink r={r} />
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="daniel" title="Nebuchadnezzar's band (Daniel 3)" intro="Six instruments named in Aramaic, four times over, as the signal to bow to the golden image.">
          <KeyVerse r="dan 3:5" />
          <ul className="space-y-2">
            {DANIEL.map((d) => (
              <li key={d.strong} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-xl text-ink" style={hebrewFont} lang="arc">
                    {d.script}
                  </span>
                  <span className="font-semibold text-ink">{d.name}</span>
                  <span className="text-muted">KJV &ldquo;{d.kjv}&rdquo;</span>
                </p>
                <p className="mt-1 text-muted"><RefText text={d.t} /></p>
                <p className="mt-1 text-xs text-faint">
                  <StrongLink s={d.strong} />
                </p>
              </li>
            ))}
          </ul>
          <div className="space-y-2 rounded-xl border border-line bg-raised p-3 text-sm text-muted">
            <h3 className="font-semibold text-ink">The Greek words and the date of Daniel</h3>
            {DANIEL_NOTE.map((l) => (
              <p key={l.t}>
                <LineText l={l} />
              </p>
            ))}
          </div>
        </Section>

        <Section id="people" title="People" intro="The singers, players and songs, in the order the story tells them. Tap one to open it.">
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen((s) => new Set([...Array.from(s), ...PEOPLE.map((p) => `who-${p.id}`)]))} className="text-accent hover:underline">
              Open all
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          {(["ot", "nt"] as const).map((g) => (
            <div key={g} className="space-y-3">
              <h3 className="font-serif text-lg font-semibold text-ink">{g === "ot" ? "Old Testament" : "New Testament"}</h3>
              {PEOPLE.filter((p) => p.group === g).map((p) => (
                <PersonCard key={p.id} p={p} open={open.has(`who-${p.id}`)} onToggle={() => toggle(`who-${p.id}`)} />
              ))}
            </div>
          ))}
        </Section>

        <Section id="psalms" title="The Psalms as music" intro="The Psalter was Israel's song book. Its headings carry musical notes that the translators kept in Hebrew because nobody was sure what they meant. Many meanings are still guesses.">
          <ul className="space-y-2">
            {TERMS.map((t) => (
              <li key={t.term} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  {t.script && (
                    <span className="text-xl text-ink" style={hebrewFont} lang="he">
                      {t.script}
                    </span>
                  )}
                  <span className="font-semibold text-ink">{t.term}</span>
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  {t.where}
                  {t.strong && (
                    <>
                      {" · "}
                      <StrongLink s={t.strong} />
                    </>
                  )}
                </p>
                <p className="mt-1 text-muted">
                  <RefText text={t.t} />
                  <Refs refs={t.refs} />
                </p>
              </li>
            ))}
          </ul>

          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Five books</h3>
          <div className="rounded-xl border border-line bg-panel p-3">
            <PsalmBooksBar />
          </div>
          <ul className="space-y-1.5 text-sm">
            {PSALM_BOOKS.map((b) => (
              <li key={b.name} className="text-muted">
                <span className="font-semibold text-ink">
                  {b.name}, {b.range}:
                </span>{" "}
                <RefText text={b.note} /> Closing blessing: <RefLink r={b.doxology} />.
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            <LineText l={BOOKS_NOTE} />
          </p>

          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Whose names are on them</h3>
          <p className="text-sm text-muted">Counts are from the Hebrew headings; the Greek Old Testament&rsquo;s headings differ.</p>
          <ul className="space-y-2">
            {CREDITS.map((c) => (
              <li key={c.who} className="flex gap-3 rounded-xl border border-line bg-panel p-3 text-sm">
                <span className="w-16 shrink-0 text-center font-serif text-2xl font-semibold text-accent">{c.count}</span>
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{c.who}</span>
                  <span className="block text-xs text-faint">Psalms {c.psalms}</span>
                  <span className="mt-1 block text-muted">
                    <RefText text={c.t} />
                    <Refs refs={c.refs} />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="roles" title="What music did">
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((r) => (
              <div key={r.id} className="space-y-2 rounded-2xl border border-line bg-panel p-4">
                <h3 className="font-serif text-lg font-semibold text-ink">{r.title}</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {r.lines.map((l) => (
                    <li key={l.t}>
                      <LineText l={l} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section id="later" title="Later traditions" intro="How the Bible's songs kept being sung. Brief notes, each a big subject of its own.">
          <ul className="space-y-2">
            {TRADITIONS.map((t) => (
              <li key={t.title} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <p className="font-semibold text-ink">{t.title}</p>
                <p className="mt-1 text-muted"><RefText text={t.t} /></p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="listen"
          title="Listen"
          intro="No one knows how biblical music sounded, and copyrighted recordings aren't embedded here. These two are openly licensed on Wikimedia Commons (licences checked Nov 30); they open on Commons."
        >
          <ul className="space-y-2">
            {LISTEN.map((l) => (
              <li key={l.href} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">
                  {l.title} ↗
                </a>
                <p className="mt-1 text-muted"><RefText text={l.t} /></p>
                <p className="mt-1 text-xs text-faint">
                  {l.licenceUrl ? (
                    <a href={l.licenceUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      {l.licence}
                    </a>
                  ) : (
                    l.licence
                  )}{" "}
                  · by {l.by}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-xs text-faint">I didn&rsquo;t find an openly licensed recording of a reconstructed biblical lyre whose licence I could verify, so there isn&rsquo;t one here.</p>
        </Section>

        <Section id="questions" title="Questions to think about">
          <ol className="list-decimal space-y-2 pl-5 text-ink">
            {QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Section>

        <p className="border-t border-line pt-4 text-xs text-faint">
          Strong&rsquo;s numbers and counts are from the site&rsquo;s Strong&rsquo;s data; the words were checked against the STEP Bible interlinear (Tyndale House,
          CC BY 4.0). Scholarly views are summarised and attributed, not settled.
        </p>
      </div>
    </main>
  );
}
