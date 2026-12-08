"use client";
/**
 * Councils and creeds (private lab, my brother, hub 0d34b9d7): a timeline from the Jerusalem council of Acts 15 to
 * today's joint declarations, with each council, synod, creed and confession's date, place, who called it, the
 * question, the outcome and who receives it, filtered by era and by tradition. Data: src/lib/councils.ts. Loaded only
 * behind the founder gate (founder-gate.tsx).
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { COUNTS, ENTRIES_BY_DATE, ERAS, KINDS, TRADITIONS, eraOf, type Entry, type Era, type Reception, type TextRef, type Trad } from "@/lib/councils";
import { RefLink, RefText, foundRef } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

const TRAD_NAME = new Map<string, string>(TRADITIONS.map((t) => [t.id, t.name]));
const HOW_LABEL: Record<Reception["how"], string> = { yes: "Receives it", some: "In part", no: "Does not receive it" };
const HOW_MARK: Record<Reception["how"], string> = { yes: "✓", some: "◐", no: "✕" };
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Does this tradition receive it, in whole or in part? */
const held = (e: Entry, trad: Trad | "all") => trad === "all" || e.accepts.some((r) => r.t === trad && r.how !== "no");

/* ---------------- small pieces ---------------- */

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

/** A passage in the site's books: hover (or tap on a phone) shows it in a card; click opens it in the reader. */
function TextLink({ r }: { r: TextRef }) {
  return <RefLink r={foundRef({ work: r.w, book: r.b, chapter: r.c, verse: r.v, endVerse: r.to }, r.l)} className="text-accent hover:underline" />;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={
        on
          ? "min-h-11 rounded-full border border-accent bg-accent px-3 text-sm text-accent-ink"
          : "min-h-11 rounded-full border border-line bg-panel px-3 text-sm text-ink hover:bg-raised"
      }
    >
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

function Receptions({ list, focus }: { list: Reception[]; focus: Trad | "all" }) {
  return (
    <ul className="space-y-1">
      {TRADITIONS.map((t) => {
        const r = list.find((x) => x.t === t.id);
        if (!r) return null;
        const dim = focus !== "all" && focus !== t.id;
        return (
          <li key={t.id} className={`flex gap-2 text-sm ${dim ? "opacity-60" : ""}`}>
            <span aria-hidden className={`w-4 shrink-0 text-center ${r.how === "no" ? "text-faint" : "text-accent"}`}>
              {HOW_MARK[r.how]}
            </span>
            <span>
              <span className="font-semibold text-ink">{t.name}</span> <span className="sr-only">({HOW_LABEL[r.how]})</span>
              <span className="text-muted">: {r.note}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Card({ e, focus }: { e: Entry; focus: Trad | "all" }) {
  return (
    <li id={`c-${e.id}`} className="relative scroll-mt-16 pl-6">
      <span aria-hidden className="absolute left-0 top-2 h-3 w-3 rounded-full border-2 border-accent bg-paper" />
      <article className="space-y-3 rounded-2xl border border-line bg-panel p-4">
        <header className="space-y-1">
          <p className="text-sm font-semibold text-accent">
            {e.date} <span className="font-normal text-faint">· {KINDS[e.kind]}</span>
          </p>
          <h3 className="font-serif text-xl font-semibold leading-snug text-ink">{e.name}</h3>
          <p className="text-sm text-muted">{e.place}</p>
        </header>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Called by">{e.calledBy}</Field>
          <Field label="The question">{e.question}</Field>
        </div>
        <Field label="The outcome">
          <RefText text={e.outcome} />
        </Field>
        {e.excerpt && (
          <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
            <p className="font-serif text-ink">&ldquo;{e.excerpt.text}&rdquo;</p>
            <p className="mt-1 text-xs text-faint">{e.excerpt.source}</p>
          </blockquote>
        )}
        <Field label="Who receives it">
          <Receptions list={e.accepts} focus={focus} />
        </Field>
        {e.read?.length ? (
          <Field label="Read it here">
            <ul className="space-y-1">
              {e.read.map((r) => (
                <li key={r.l}>
                  <TextLink r={r} />
                </li>
              ))}
            </ul>
          </Field>
        ) : null}
        {e.note && <p className="text-sm text-muted">{e.note}</p>}
      </article>
    </li>
  );
}

/* ---------------- the page ---------------- */

export function CouncilsView() {
  const [era, setEra] = useState<Era | "all">("all");
  const [trad, setTrad] = useState<Trad | "all">("all");

  // open at a linked entry (#c-nicaea-1): the view loads after the gate, so the browser's own jump has passed
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);

  const list = useMemo(() => ENTRIES_BY_DATE.filter((e) => (era === "all" || eraOf(e.year) === era) && held(e, trad)), [era, trad]);
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const e of ENTRIES_BY_DATE) if (held(e, trad)) c.set(eraOf(e.year), (c.get(eraOf(e.year)) ?? 0) + 1);
    return c;
  }, [trad]);
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Councils and creeds</h1>
          <p className="max-w-3xl text-muted">
            {ENTRIES_BY_DATE.length} councils, synods, creeds, confessions and joint declarations, from the apostles in Jerusalem to today. Each one with when
            and where, who called it, the question it faced, what it decided in plain words, and which churches receive it. Churches count and weigh these
            differently; this page reports how each tradition describes its own view.
          </p>
          <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-1">
            {[
              ["counting", "How the churches count"],
              ["timeline", "Timeline"],
            ].map(([id, label]) => (
              <button key={id} type="button" onClick={() => goTo(id)} className="min-h-11 rounded-full border border-line bg-panel px-4 text-sm text-ink hover:bg-raised">
                {label}
              </button>
            ))}
          </nav>
        </header>

        <Section id="counting" title="How the churches count" intro="Which gatherings count as ecumenical councils, binding on the whole church, differs from one tradition to another.">
          <ul className="grid gap-2 sm:grid-cols-2">
            {COUNTS.map((c) => (
              <li key={c.t} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <span className="font-semibold text-ink">{TRAD_NAME.get(c.t)}</span>
                <span className="text-muted">: {c.text}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-faint">
            ✓ receives it · ◐ in part, or some churches within the tradition · ✕ does not receive it. A tradition not named on a card has no settled view of
            it.
          </p>
        </Section>

        <Section id="timeline" title="Timeline" intro="Pick an era and a tradition to narrow the list.">
          <div role="group" aria-label="Era" className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-7">
            <button
              type="button"
              onClick={() => setEra("all")}
              aria-pressed={era === "all"}
              className={`min-h-11 rounded-lg border px-2 py-1 text-left text-sm ${era === "all" ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
            >
              All eras
              <span className="block text-xs opacity-75">{Array.from(counts.values()).reduce((a, b) => a + b, 0)} entries</span>
            </button>
            {ERAS.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setEra(x.id)}
                aria-pressed={era === x.id}
                className={`min-h-11 rounded-lg border px-2 py-1 text-left text-sm ${era === x.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
              >
                {x.name}
                <span className="block text-xs opacity-75">
                  {x.span} · {counts.get(x.id) ?? 0}
                </span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="Tradition" className="flex flex-wrap gap-2">
            <Chip on={trad === "all"} onClick={() => setTrad("all")}>
              All traditions
            </Chip>
            {TRADITIONS.map((t) => (
              <Chip key={t.id} on={trad === t.id} onClick={() => setTrad(t.id)}>
                {t.name}
              </Chip>
            ))}
          </div>
          <p className="text-sm text-muted" aria-live="polite">
            {list.length} {list.length === 1 ? "entry" : "entries"}
            {era !== "all" && ` · ${ERAS.find((x) => x.id === era)?.name}`}
            {trad !== "all" && ` · received in whole or in part by the ${TRAD_NAME.get(trad)} tradition`}
          </p>
          <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-0.5 before:bg-line">
            {list.map((e) => (
              <Card key={e.id} e={e} focus={trad} />
            ))}
          </ol>
          {list.length === 0 && <p className="text-muted">Nothing for that era and tradition.</p>}
        </Section>

        <p className="border-t border-line pt-4 text-xs text-faint">
          Excerpts are from public-domain English texts: the King James Version, the Book of Common Prayer (1662), Philip Schaff&rsquo;s The Creeds of
          Christendom (1877), the Triglot Concordia (1921), the Ante-Nicene Fathers and the Baltimore Catechism. Later statements are summed up rather than
          quoted. Dates of early creeds are scholars&rsquo; estimates; who receives what is given as each tradition describes it.
        </p>
      </div>
    </main>
  );
}
