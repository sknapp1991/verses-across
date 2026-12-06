"use client";
/**
 * Parables and teaching stories (private lab, my brother, Nov 30: "all of Jesus' parables plus Nathan's parable and the
 * Old Testament fables (Jotham's trees), sorted by theme."). Jesus' parables grouped by theme with their Gospel
 * parallels, setting, the text's own explanation and a KJV key verse; a parallels table; the Old Testament parables and
 * fables and the listener who judges himself; why parables; the words; how they have been read; who's who; everyday
 * life; questions. Data: src/lib/parables.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CHARACTERS_PATH } from "@/lib/private-lab";
import { CHAR_BY_ID } from "@/lib/characters";
import {
  COUNT_NOTE,
  GROUPS,
  JOHN,
  LIFE,
  MASHAL,
  OT_PARABLES,
  PARABLES,
  PEOPLE,
  QUESTIONS,
  RABBINIC,
  READINGS,
  WHY,
  WHY_READINGS,
  WORDS,
  parseRef,
  refHref,
  refLabel,
  type GroupId,
  type Line,
  type OtParable,
  type Parable,
  type Ref,
  type View,
} from "@/lib/parables";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };

/* ---------------- small pieces ---------------- */

/** A reference: hover (or tap on a phone) shows the verse in a card; click opens it in the reader. */
function RefLink({ r, label = refLabel(r), className = LAB_REF_CLASS }: { r: Ref; label?: string; className?: string }) {
  const p = parseRef(r);
  if (!p)
    return (
      <Link href={refHref(r)} className={className}>
        {label}
      </Link>
    );
  return <VerseLink r={foundRef(p, label)} className={className} />;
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
  if (!p || !p.verse) return Promise.resolve(null);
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

function Views({ views }: { views: View[] }) {
  return (
    <ul className="space-y-2">
      {views.map((v) => (
        <li key={v.who} className="rounded-xl border border-line bg-panel p-3 text-sm text-muted">
          <span className="font-semibold text-ink">{v.who}:</span> <RefText text={v.t} />
          <Refs refs={v.refs} />
        </li>
      ))}
    </ul>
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

/** Links to the lab's character profiles (characters.ts ids). */
function People({ ids }: { ids?: string[] }) {
  const known = (ids ?? []).filter((id) => CHAR_BY_ID[id]);
  if (!known.length) return null;
  return (
    <Field label="People in the profiles">
      <span className="flex flex-wrap gap-2">
        {known.map((id) => (
          <Link
            key={id}
            href={`${CHARACTERS_PATH}#c=${id}`}
            className="rounded-full border border-line bg-raised px-3 py-0.5 text-sm text-accent hover:underline"
            title="Open the character profile"
          >
            {CHAR_BY_ID[id].name}
          </Link>
        ))}
      </span>
    </Field>
  );
}

const GOSPELS: { key: "mat" | "mrk" | "luk"; name: string }[] = [
  { key: "mat", name: "Matthew" },
  { key: "mrk", name: "Mark" },
  { key: "luk", name: "Luke" },
];

function RefList({ refs }: { refs?: Ref[] }) {
  if (!refs?.length) return <span className="text-faint">·</span>;
  return (
    <>
      {refs.map((r, i) => (
        <span key={r} className="block">
          {i > 0 && <span className="sr-only">; </span>}
          <RefLink r={r} label={r.split(" ")[1]} />
        </span>
      ))}
    </>
  );
}

/* ---------------- a parable's card ---------------- */

const SELF = "The listener judges himself";

function ParableCard({ p, open, onToggle }: { p: Parable; open: boolean; onToggle: () => void }) {
  const where = GOSPELS.filter((g) => p[g.key]?.length).map((g) => g.name);
  return (
    <article id={`par-${p.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">{p.title}</span>
          <span className="mt-0.5 block text-xs text-faint">
            {where.join(", ")}
            {p.thomas ? " · also in Thomas" : ""}
          </span>
          <span className="mt-1 block text-sm text-muted">{p.story}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={p.keyVerse} />
          <div className="grid grid-cols-3 gap-2 text-sm">
            {GOSPELS.map((g) => (
              <div key={g.key} className="rounded-lg bg-raised p-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">{g.name}</p>
                {p[g.key]?.length ? (
                  p[g.key]!.map((r) => (
                    <span key={r} className="block">
                      <RefLink r={r} />
                    </span>
                  ))
                ) : (
                  <span className="text-faint">not in {g.name}</span>
                )}
              </div>
            ))}
          </div>
          {p.thomas && (
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink">Gospel of Thomas: </span>
              {p.thomas}. <span className="text-faint">(A collection of sayings outside the Bible, given for comparison.)</span>
            </p>
          )}
          <Field label="Setting">
            <LineText l={p.setting} />
          </Field>
          <Field label="The explanation in the text">
            {p.explained ? <LineText l={p.explained} /> : <span className="text-muted">The text gives no explanation; the story is left to speak for itself.</span>}
          </Field>
          <Field label="Themes">
            <span className="flex flex-wrap gap-2">
              {p.themes.map((t) => (
                <span key={t} className={`rounded-full px-3 py-0.5 text-xs ${t === SELF ? "bg-accent-soft text-ink" : "bg-raised text-muted"}`}>
                  {t}
                </span>
              ))}
            </span>
          </Field>
          {p.note && <p className="rounded-xl bg-raised p-3 text-sm text-muted"><RefText text={p.note} /></p>}
          <People ids={p.people} />
        </div>
      )}
    </article>
  );
}

/* ---------------- an Old Testament card ---------------- */

function OtCard({ p, open, onToggle }: { p: OtParable; open: boolean; onToggle: () => void }) {
  return (
    <article id={`ot-${p.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">
            {p.title}
            {p.selfJudged && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-accent">judges himself</span>}
          </span>
          <span className="mt-0.5 block text-xs text-faint">
            {refLabel(p.ref)} · {p.kind}
          </span>
          <span className="mt-1 block text-sm text-muted">{p.story}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={p.keyVerse} />
          <Field label="Read it">
            <RefLink r={p.ref} />
          </Field>
          <Field label="Setting">
            <LineText l={p.setting} />
          </Field>
          {p.selfJudged && (
            <Field label="The listener judges himself">
              <LineText l={p.selfJudged} />
            </Field>
          )}
          <Field label="The meaning in the text">
            <LineText l={p.meaning} />
          </Field>
          {p.note && <p className="rounded-xl bg-raised p-3 text-sm text-muted"><RefText text={p.note} /></p>}
          <People ids={p.people} />
        </div>
      )}
    </article>
  );
}

/* ---------------- the parallels table ---------------- */

function Parallels({ onPick }: { onPick: (id: string) => void }) {
  const has = (p: Parable, k: "mat" | "mrk" | "luk") => !!p[k]?.length;
  const count = (f: (p: Parable) => boolean) => PARABLES.filter(f).length;
  const facts: [string, number][] = [
    ["In all three", count((p) => has(p, "mat") && has(p, "mrk") && has(p, "luk"))],
    ["In Matthew and Luke only", count((p) => has(p, "mat") && !has(p, "mrk") && has(p, "luk"))],
    ["Matthew only", count((p) => has(p, "mat") && !has(p, "mrk") && !has(p, "luk"))],
    ["Mark only", count((p) => !has(p, "mat") && has(p, "mrk") && !has(p, "luk"))],
    ["Luke only", count((p) => !has(p, "mat") && !has(p, "mrk") && has(p, "luk"))],
    ["With a parallel in Thomas", count((p) => !!p.thomas)],
  ];
  const other = PARABLES.length - facts.slice(0, 5).reduce((a, [, n]) => a + n, 0);
  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {facts.map(([label, n]) => (
          <li key={label} className="rounded-xl border border-line bg-panel p-3">
            <p className="text-2xl font-semibold text-ink">{n}</p>
            <p className="text-sm text-muted">{label}</p>
          </li>
        ))}
      </ul>
      {other > 0 && <p className="text-sm text-muted">{other === 1 ? "The other one is shared by two Gospels in another way" : `The other ${other} are shared by two Gospels in other ways`} (such as Matthew and Mark, or Mark and Luke).</p>}
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-faint">
              <th className="p-2 font-semibold">Parable</th>
              <th className="p-2 font-semibold">Matt</th>
              <th className="p-2 font-semibold">Mark</th>
              <th className="p-2 font-semibold">Luke</th>
              <th className="p-2 font-semibold">Thom</th>
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((g) => (
              <ParallelRows key={g.id} name={g.name} items={PARABLES.filter((p) => p.group === g.id)} onPick={onPick} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ParallelRows({ name, items, onPick }: { name: string; items: Parable[]; onPick: (id: string) => void }) {
  return (
    <>
      <tr className="bg-raised">
        <td colSpan={5} className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-faint">
          {name}
        </td>
      </tr>
      {items.map((p) => (
        <tr key={p.id} className="border-b border-line align-top">
          <td className="p-2">
            <button type="button" onClick={() => onPick(p.id)} className="text-left text-ink hover:underline">
              {p.title}
            </button>
          </td>
          <td className="p-2">
            <RefList refs={p.mat} />
          </td>
          <td className="p-2">
            <RefList refs={p.mrk} />
          </td>
          <td className="p-2">
            <RefList refs={p.luk} />
          </td>
          <td className="p-2 text-muted">{p.thomas ? p.thomas.split(" (")[0].replace("Thomas ", "") : <span className="text-faint">·</span>}</td>
        </tr>
      ))}
    </>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["jesus", "Jesus' parables"],
  ["parallels", "Parallels"],
  ["old", "Old Testament"],
  ["self", "Judging himself"],
  ["why", "Why parables"],
  ["words", "Words"],
  ["reading", "How they're read"],
  ["people", "Who's who"],
  ["life", "Everyday life"],
  ["questions", "Questions"],
];

export function ParablesView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [group, setGroup] = useState<GroupId | "all">("all");
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const jumpTo = (id: string, prefix = "par-") => {
    setGroup("all");
    setOpen((s) => new Set(s).add(prefix + id));
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(prefix + id)?.scrollIntoView({ behavior: "smooth", block: "start" })));
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#par-sower, #ot-nathan, #why): the gate mounts this view after load, so the browser's
  // own jump to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("par-") === 0 || hash.indexOf("ot-") === 0) setOpen((s) => new Set(s).add(hash));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const shown = GROUPS.filter((g) => group === "all" || g.id === group);
  const selfNT = PARABLES.filter((p) => p.themes.indexOf(SELF) >= 0);
  const selfOT = OT_PARABLES.filter((p) => p.selfJudged);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Parables and teaching stories</h1>
          <p className="text-muted">
            Jesus&rsquo; parables sorted by theme, with where each appears, who it was told to, and the explanation the text itself gives; then the Old Testament&rsquo;s
            parables and fables, from Jotham&rsquo;s trees to Nathan&rsquo;s ewe lamb. Every reference opens in the reader; quoted verses are the KJV.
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

        <Section id="jesus" title="Jesus' parables, by theme">
          <p className="rounded-xl bg-raised p-3 text-sm text-muted">{COUNT_NOTE}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Show a theme">
            {[{ id: "all" as const, name: "All" }, ...GROUPS].map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                onClick={() => setGroup(g.id)}
                className={`rounded-full border px-3 py-1 text-sm ${group === g.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
              >
                {g.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button
              type="button"
              onClick={() => setOpen((s) => new Set([...Array.from(s), ...PARABLES.filter((p) => group === "all" || p.group === group).map((p) => "par-" + p.id)]))}
              className="text-accent hover:underline"
            >
              Open all
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          {shown.map((g) => (
            <div key={g.id} className="space-y-3 pt-2">
              <h3 className="font-serif text-xl font-semibold text-ink">{g.name}</h3>
              <p className="text-sm text-muted"><RefText text={g.intro} /></p>
              <div className="space-y-3">
                {PARABLES.filter((p) => p.group === g.id).map((p) => (
                  <ParableCard key={p.id} p={p} open={open.has("par-" + p.id)} onToggle={() => toggle("par-" + p.id)} />
                ))}
              </div>
            </div>
          ))}
        </Section>

        <Section id="parallels" title="Where each parable appears" intro="Matthew, Mark and Luke side by side, with the Gospel of Thomas (a collection of sayings outside the Bible, dated by most scholars to the second century and by some earlier) noted where it has a parallel. Tap a title to open its card.">
          <Parallels onPick={(id) => jumpTo(id)} />
        </Section>

        <Section
          id="old"
          title="Parables and fables in the Old Testament"
          intro="Long before Jesus, prophets, a wise woman and a king taught with stories. The Hebrew word for all of them is mashal."
        >
          <div className="space-y-3">
            {OT_PARABLES.map((p) => (
              <OtCard key={p.id} p={p} open={open.has("ot-" + p.id)} onToggle={() => toggle("ot-" + p.id)} />
            ))}
          </div>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Mashal: proverb, byword, oracle, parable</h3>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {MASHAL.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="self"
          title="The listener judges himself"
          intro="A pattern that runs through both Testaments: the hearer is asked to rule on a story and gives his verdict before he sees that the story is about him."
        >
          <ul className="space-y-2">
            {selfOT.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-panel p-3">
                <button type="button" onClick={() => jumpTo(p.id, "ot-")} className="font-semibold text-ink hover:underline">
                  {p.title}
                </button>
                <p className="text-sm text-muted">
                  <LineText l={p.selfJudged!} />
                </p>
              </li>
            ))}
            {selfNT.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-panel p-3">
                <button type="button" onClick={() => jumpTo(p.id)} className="font-semibold text-ink hover:underline">
                  {p.title}
                </button>
                <p className="text-sm text-muted">
                  <LineText l={p.explained ?? p.setting} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="why" title="Why parables?" intro="The Gospels themselves raise the question, and answer it with a hard saying from Isaiah.">
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {WHY.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">How readers understand the purpose</h3>
          <Views views={WHY_READINGS} />
        </Section>

        <Section id="words" title="Hebrew and Greek words" intro="Tap a Strong's number to follow the word through the whole Bible in Word journeys. Counts are from the site's Strong's data.">
          <ul className="space-y-2">
            {WORDS.map((w) => (
              <li key={w.word} className="rounded-xl border border-line bg-panel p-3">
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
                  {` · ${w.count} times`}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">John&rsquo;s figures</h3>
          <p className="text-sm text-muted">John has no story parables like the other three Gospels, but he has extended pictures:</p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {JOHN.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="reading" title="How parables have been read">
          <Views views={READINGS} />
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Rabbinic parables, for comparison</h3>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {RABBINIC.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="people" title="Who's who in the parables" intro="The same handful of characters keeps coming back. Tap a parable to open its card.">
          <ul className="space-y-2">
            {PEOPLE.map((g) => (
              <li key={g.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{g.name}</p>
                <p className="text-sm text-muted"><RefText text={g.t} /></p>
                <p className="mt-2 flex flex-wrap gap-2">
                  {g.ids.map((id) => {
                    const p = PARABLES.find((x) => x.id === id);
                    return p ? (
                      <button
                        key={id}
                        type="button"
                        onClick={() => jumpTo(id)}
                        className="rounded-full border border-line bg-raised px-3 py-0.5 text-xs text-accent hover:underline"
                      >
                        {p.title}
                      </button>
                    ) : null;
                  })}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="life" title="Everyday life behind the parables" intro="The parables are built from village life. Values and sizes are estimates; scholars differ.">
          <ul className="space-y-2">
            {LIFE.map((r) => (
              <li key={r.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{r.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={r.t} />
                  <Refs refs={r.refs} />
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
            Bible text: King James Version. Hebrew and Greek words: Strong&rsquo;s dictionary, as used across the site. Gospel of Thomas: saying (logion) numbers
            as usually cited; it is not part of the Bible and is noted only for comparison. Readings are attributed to the people and traditions that hold them and
            are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
