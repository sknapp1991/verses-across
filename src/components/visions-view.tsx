"use client";
/**
 * Visions, dreams and prophecy (private lab, my brother, Nov 30): every major dream and vision with who saw it, what
 * was seen, who interpreted it and what followed; a chart of who saw what and when; the prophets in a table; how
 * prophecy worked; prophecy and fulfilment with Jewish and Christian readings side by side; Joseph and Daniel
 * compared; dreams in the ancient world; the key words. Data: src/lib/visions.ts. Loaded only behind the founder gate
 * (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CHARACTERS_PATH, COVENANTS_PATH, KINGDOMS_PATH } from "@/lib/private-lab";
import {
  ANCIENT,
  DREAMS,
  DREAM_SAYINGS,
  ERAS,
  FULFILMENTS,
  GROUPS,
  HOW,
  INTERPRETERS,
  LEVELS_REF,
  PROPHETS,
  QUESTIONS,
  REVELATION,
  VISIONS,
  WORDS,
  parseRef,
  refHref,
  refLabel,
  type Fulfilment,
  type Group,
  type Kind,
  type Line,
  type Prophet,
  type Ref,
  type Row,
  type Seeing,
  type View,
} from "@/lib/visions";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };

/** Names for the sibling pages' people and kingdoms (links only; the pages hold the details). */
const PEOPLE: Record<string, string> = {
  abraham: "Abraham", sarah: "Sarah", jacob: "Jacob", joseph: "Joseph", gideon: "Gideon", solomon: "Solomon",
  nebuchadnezzar: "Nebuchadnezzar", daniel: "Daniel", "joseph-nazareth": "Joseph of Nazareth", mary: "Mary", pilate: "Pilate",
  moses: "Moses", aaron: "Aaron", samuel: "Samuel", eli: "Eli", ahab: "Ahab", isaiah: "Isaiah", jeremiah: "Jeremiah", amos: "Amos",
  ezekiel: "Ezekiel", zacharias: "Zacharias", elisabeth: "Elisabeth", "john-baptist": "John the Baptist", peter: "Peter",
  "james-zebedee": "James", "john-apostle": "John", jesus: "Jesus", elijah: "Elijah", paul: "Paul", luke: "Luke",
  miriam: "Miriam", deborah: "Deborah", nathan: "Nathan", elisha: "Elisha", hosea: "Hosea", jonah: "Jonah",
};
const KINGDOM_NAMES: Record<string, string> = {
  "egypt-new": "Egypt: New Kingdom", canaan: "Canaanite cities", philistia: "Philistia", united: "United Israel", israel: "Israel (north)",
  judah: "Judah (south)", aram: "Aram-Damascus", phoenicia: "Phoenicia", assyria: "Assyria", babylon: "Babylon", persia: "Persia",
  medes: "The Medes", seleucids: "The Seleucids", transjordan: "Moab, Ammon, Edom", "egypt-late": "Egypt: later dynasties",
  alexander: "Alexander", herodians: "The Herods", rome: "Rome",
};
/** Cards that tie into a section of the Kingdoms or Covenants pages. */
const KINGDOM_ANCHOR: Record<string, string> = { statue: "daniel", daniel7: "daniel", "daniel8-12": "daniel", ezekiel8: "exile", "dry-bones": "exile" };
const COVENANT_ANCHOR: Record<string, string> = { abram: "abraham", elders: "sinai" };

const KIND_NAME: Record<Kind, string> = { dream: "Dream", vision: "Vision", call: "Call" };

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

function Chip({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="rounded-full border border-line bg-raised px-2.5 py-0.5 text-xs text-ink hover:border-accent">
      {children}
    </Link>
  );
}

const personHref = (id: string) => `${CHARACTERS_PATH}#c=${id}`;

/* ---------------- the chart ---------------- */

const ALL: Seeing[] = [...DREAMS, ...VISIONS];
const COL_W = 70;
const PILL_W = 64;
const PILL_H = 22;
const ROW = 28;
const TOP = 34;
const ROWS = Math.max(...ERAS.map((e) => ALL.filter((s) => s.era === e.id).length));
const CHART_W = ERAS.length * COL_W + 8;
const CHART_H = TOP + ROWS * ROW + 6;

function pillClass(kind: Kind) {
  return kind === "dream" ? "fill-accent-soft stroke-accent" : kind === "call" ? "fill-accent stroke-accent" : "fill-raised stroke-line";
}

function Chart({ onOpen }: { onOpen: (id: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const s = sel ? ALL.find((x) => x.id === sel) : undefined;
  return (
    <figure className="space-y-3 rounded-2xl border border-line bg-panel p-3">
      <div className="flex flex-wrap gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded-full border border-accent bg-accent-soft" /> Dream
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded border border-line bg-raised" /> Vision
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded border border-accent bg-accent" /> Call
        </span>
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="block w-full" style={{ minWidth: 600 }} role="group" aria-label="Who saw what, and when">
          {ERAS.map((e, i) => (
            <g key={e.id}>
              {i % 2 === 0 && <rect x={4 + i * COL_W} y={0} width={COL_W} height={CHART_H} className="fill-raised" opacity={0.5} />}
              <text x={4 + i * COL_W + COL_W / 2} y={18} textAnchor="middle" className="fill-muted" style={{ fontSize: 10, fontWeight: 600 }}>
                {e.short}
              </text>
            </g>
          ))}
          {ERAS.map((e, i) =>
            ALL.filter((x) => x.era === e.id).map((x, j) => {
              const px = 4 + i * COL_W + (COL_W - PILL_W) / 2;
              const py = TOP + j * ROW;
              const on = x.id === sel;
              return (
                <g
                  key={x.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${x.title}: ${KIND_NAME[x.kind].toLowerCase()}, ${x.who}`}
                  aria-pressed={on}
                  className="cursor-pointer"
                  onClick={() => setSel(on ? null : x.id)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      setSel(on ? null : x.id);
                    }
                  }}
                >
                  <rect
                    x={px}
                    y={py}
                    width={PILL_W}
                    height={PILL_H}
                    rx={x.kind === "dream" ? 11 : 4}
                    className={on ? `${pillClass(x.kind).split(" ")[0]} stroke-ink` : pillClass(x.kind)}
                    strokeWidth={on ? 2.5 : 1.2}
                  />
                  <text
                    x={px + PILL_W / 2}
                    y={py + 14.5}
                    textAnchor="middle"
                    className={x.kind === "call" ? "fill-accent-ink" : "fill-ink"}
                    style={{ fontSize: 9.5 }}
                    {...(x.short.length > 11 ? { textLength: PILL_W - 8, lengthAdjust: "spacingAndGlyphs" } : {})}
                  >
                    {x.short}
                  </text>
                </g>
              );
            }),
          )}
        </svg>
      </div>
      {s ? (
        <div className="space-y-1 rounded-xl bg-raised p-3 text-sm">
          <p className="font-semibold text-ink">
            {s.title} <span className="font-normal text-faint">· {KIND_NAME[s.kind]}</span>
          </p>
          <p className="text-muted">
            <span className="text-ink">Who:</span> {s.who}
          </p>
          <p className="text-muted">
            <span className="text-ink">Where:</span> {s.place}
          </p>
          <p className="text-muted">
            <span className="text-ink">When:</span> {s.when ?? ERAS.find((e) => e.id === s.era)?.name}
          </p>
          <p>
            <RefLink r={s.refs[0]} />
            {" · "}
            <button type="button" onClick={() => onOpen(s.id)} className="text-accent hover:underline">
              Open its card
            </button>
          </p>
        </div>
      ) : (
        <figcaption className="text-sm text-muted">
          Left to right is the order of the story, from the patriarchs to the early church. Tap a box to see who, where and when. Wide on a phone: swipe it
          sideways.
        </figcaption>
      )}
    </figure>
  );
}

/* ---------------- a dream or vision ---------------- */

function SeeingCard({ s, open, onToggle }: { s: Seeing; open: boolean; onToggle: () => void }) {
  return (
    <article id={`see-${s.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">
            {s.title}
            <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-faint">{KIND_NAME[s.kind]}</span>
          </span>
          <span className="mt-0.5 block text-xs text-faint">
            {s.who} · {refLabel(s.refs[0])}
          </span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={s.keyVerse} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Who">{s.who}</Field>
            <Field label="Where">{s.place}</Field>
            {s.when && <Field label="When">{s.when}</Field>}
            {s.interpreter && <Field label="Interpreted by">{s.interpreter}</Field>}
          </div>
          <Field label="What was seen">
            <p>{s.seen}</p>
          </Field>
          <Field label={s.kind === "dream" ? "The interpretation" : "What it meant"}>
            <p><RefText text={s.meaning} /></p>
          </Field>
          <Field label="What happened">
            <LineText l={s.outcome} />
          </Field>
          <Field label="Passages">
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              {s.refs.map((r) => (
                <RefLink key={r} r={r} />
              ))}
            </span>
          </Field>
          {s.id === "revelation" && (
            <Field label="Revelation by sections">
              <ol className="space-y-2">
                {REVELATION.map((p) => (
                  <li key={p.ref} className="rounded-lg bg-raised p-2">
                    <span className="font-semibold">{p.part}</span> <RefLink r={p.ref} />
                    <span className="block text-muted"><RefText text={p.t} /></span>
                  </li>
                ))}
              </ol>
            </Field>
          )}
          {s.notes && (
            <div className="rounded-xl bg-raised p-3">
              <Views title="How it has been read" views={s.notes} />
            </div>
          )}
          {(s.characters?.length || KINGDOM_ANCHOR[s.id] || COVENANT_ANCHOR[s.id]) && (
            <div className="flex flex-wrap gap-1.5">
              {s.characters?.map((c) => (
                <Chip key={c} href={personHref(c)}>
                  {PEOPLE[c] ?? c}
                </Chip>
              ))}
              {KINGDOM_ANCHOR[s.id] && <Chip href={`${KINGDOMS_PATH}#${KINGDOM_ANCHOR[s.id]}`}>Kingdoms: {KINGDOM_ANCHOR[s.id] === "daniel" ? "Daniel's kingdoms" : "exile and return"}</Chip>}
              {COVENANT_ANCHOR[s.id] && <Chip href={`${COVENANTS_PATH}#cov-${COVENANT_ANCHOR[s.id]}`}>Covenants: {COVENANT_ANCHOR[s.id] === "abraham" ? "Abraham" : "Sinai"}</Chip>}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function CardList({ items, open, toggle, setOpen }: { items: Seeing[]; open: Set<string>; toggle: (id: string) => void; setOpen: (fn: (s: Set<string>) => Set<string>) => void }) {
  return (
    <>
      <div className="flex flex-wrap gap-2 text-sm">
        <button
          type="button"
          onClick={() =>
            setOpen((s) => {
              const n = new Set(s);
              items.forEach((x) => n.add(x.id));
              return n;
            })
          }
          className="text-accent hover:underline"
        >
          Open all
        </button>
        <span className="text-faint">·</span>
        <button
          type="button"
          onClick={() =>
            setOpen((s) => {
              const n = new Set(s);
              items.forEach((x) => n.delete(x.id));
              return n;
            })
          }
          className="text-accent hover:underline"
        >
          Close all
        </button>
      </div>
      <div className="space-y-3">
        {items.map((s) => (
          <SeeingCard key={s.id} s={s} open={open.has(s.id)} onToggle={() => toggle(s.id)} />
        ))}
      </div>
    </>
  );
}

/* ---------------- the prophets ---------------- */

const AdditionTag = () => <span className="ml-1.5 align-middle text-[10px] font-normal uppercase tracking-wider text-faint">my addition</span>;

function ProphetName({ p }: { p: Prophet }) {
  const name = p.character ? (
    <Link href={personHref(p.character)} className="font-semibold text-ink hover:text-accent hover:underline">
      {p.name}
    </Link>
  ) : (
    <span className="font-semibold text-ink">{p.name}</span>
  );
  return (
    <>
      {name}
      {p.addition && <AdditionTag />}
    </>
  );
}

function KingdomLinks({ ids }: { ids: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {ids.map((id) => (
        <span key={id} className="rounded-full border border-line px-2 py-0.5 text-xs text-ink">
          {KINGDOM_NAMES[id] ?? id}
        </span>
      ))}
    </span>
  );
}

function ProphetsTable() {
  const [group, setGroup] = useState<Group | "all">("all");
  const rows = group === "all" ? PROPHETS : PROPHETS.filter((p) => p.group === group);
  const tabs: [Group | "all", string][] = [["all", "All"], ...GROUPS.map((g): [Group, string] => [g.id, g.name])];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Which prophets">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setGroup(id)}
            aria-pressed={group === id}
            className={`rounded-full border px-3 py-1 text-sm ${group === id ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {/* phones: cards */}
      <ul className="space-y-2 md:hidden">
        {rows.map((p) => (
          <li key={p.name} className="space-y-1.5 rounded-xl border border-line bg-panel p-3 text-sm">
            <p>
              <ProphetName p={p} /> <span className="text-xs text-faint">· {GROUPS.find((g) => g.id === p.group)?.name}</span>
            </p>
            <p className="text-muted">
              <span className="text-ink">When:</span> {p.dates}
            </p>
            <p className="text-muted">
              <span className="text-ink">Kings:</span> {p.kings}
            </p>
            <KingdomLinks ids={p.kingdoms} />
            <p className="text-muted">
              <span className="text-ink">To:</span> {p.audience}
            </p>
            <p className="text-ink">
              {p.message}
              <Refs refs={p.refs} />
            </p>
          </li>
        ))}
      </ul>
      {/* wider screens: a table */}
      <div className="hidden overflow-x-auto rounded-xl border border-line md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-raised text-xs uppercase tracking-wider text-faint">
            <tr>
              <th className="p-2">Prophet</th>
              <th className="p-2">When</th>
              <th className="p-2">Kings and empires</th>
              <th className="p-2">To whom</th>
              <th className="p-2">Main message</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.name} className="border-t border-line align-top">
                <td className="p-2">
                  <ProphetName p={p} />
                </td>
                <td className="p-2 text-muted">{p.dates}</td>
                <td className="space-y-1 p-2 text-muted">
                  <span className="block">{p.kings}</span>
                  <KingdomLinks ids={p.kingdoms} />
                </td>
                <td className="p-2 text-muted">{p.audience}</td>
                <td className="p-2 text-ink">
                  {p.message}
                  <Refs refs={p.refs} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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

function FulfilmentCard({ f, open, onToggle }: { f: Fulfilment; open: boolean; onToggle: () => void }) {
  return (
    <article id={`ful-${f.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg font-semibold text-ink">
            {f.title}
            {f.addition && <AdditionTag />}
          </span>
          <span className="mt-0.5 block text-xs text-faint">
            {refLabel(f.ref)}
            {f.nt.length ? ` · cited in ${f.nt.map((n) => refLabel(n.ref)).join(", ")}` : ""}
          </span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={f.keyVerse} />
          <Field label="In its own setting">
            <p>
              {f.context} <Refs refs={[f.ref]} />
            </p>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-raised p-3">
              <Views title="How Jewish tradition reads it" views={f.jewish} />
            </div>
            <div className="rounded-xl bg-raised p-3">
              <Views title="How Christian readers read it" views={f.christian} />
            </div>
          </div>
          <Field label="Where the New Testament uses it">
            <ul className="space-y-1">
              {f.nt.map((n) => (
                <li key={n.ref}>
                  <RefLink r={n.ref} /> <span className="text-muted"><RefText text={n.note} /></span>
                </li>
              ))}
            </ul>
          </Field>
          {f.note && <p className="text-sm text-muted"><RefText text={f.note} /></p>}
          {f.covenant && (
            <div className="flex flex-wrap gap-1.5">
              <Chip href={`${COVENANTS_PATH}#cov-${f.covenant}`}>Covenants: {f.covenant === "david" ? "David" : "the new covenant"}</Chip>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["chart", "Who saw what"],
  ["dreams", "Dreams"],
  ["visions", "Visions"],
  ["prophets", "The prophets"],
  ["how", "How prophecy worked"],
  ["fulfilment", "Prophecy and fulfilment"],
  ["interpreters", "Interpreters of dreams"],
  ["ancient", "The ancient world"],
  ["words", "Words"],
  ["questions", "Questions"],
];

export function VisionsView() {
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
    requestAnimationFrame(() => document.getElementById(`see-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#see-isaiah6, #prophets): the gate mounts this view after load, so the browser's own
  // jump to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("see-") === 0) setOpen((s) => new Set(s).add(hash.slice(4)));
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
          <h1 className="font-serif text-3xl font-semibold text-ink">Visions, dreams and prophecy</h1>
          <p className="text-muted">
            Every major dream and vision in the Bible, the prophets who carried God&rsquo;s word, how prophecy worked, and the prophecies Jewish and Christian
            readers have read in different ways, side by side. Every reference opens in the reader; quoted verses are the KJV.
          </p>
          <p className="flex flex-wrap gap-1.5 text-sm">
            <span className="text-faint">Related:</span>
            <Chip href={KINGDOMS_PATH}>Rise and fall of kingdoms</Chip>
            <Chip href={CHARACTERS_PATH}>Character profiles</Chip>
            <Chip href={COVENANTS_PATH}>Covenants</Chip>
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

        <Section id="chart" title="Who saw what, and when" intro="Every dream, vision and call on this page, placed in the story's eras.">
          <Chart onOpen={jumpTo} />
        </Section>

        <Section
          id="dreams"
          title="Dreams"
          intro="Fourteen dreams: who dreamed, what they saw, who interpreted it and what happened next. Notice how many come to people outside Israel."
        >
          <CardList items={DREAMS} open={open} toggle={toggle} setOpen={setOpen} />
        </Section>

        <Section id="visions" title="Visions" intro="Visions seen awake, at night or &ldquo;in the Spirit&rdquo;, and the calls that began a prophet's work.">
          <CardList items={VISIONS} open={open} toggle={toggle} setOpen={setOpen} />
        </Section>

        <Section
          id="prophets"
          title="The prophets"
          intro={
            <>
              From Moses to the early church. Dates are approximate and some are debated; where scholars and tradition differ, both are given. Tap a name for
              their profile. The powers of each prophet&rsquo;s day are on the Kingdoms page:{" "}
              <Link href={`${KINGDOMS_PATH}#prophets`} className="text-accent hover:underline">
                prophets speaking to empires
              </Link>
              .
            </>
          }
        >
          <ProphetsTable />
        </Section>

        <Section id="how" title="How prophecy worked">
          <div className="space-y-2">
            <p className="text-muted">God sets the levels himself: dreams and visions for prophets, but Moses heard him &ldquo;mouth to mouth&rdquo;.</p>
            <KeyVerse r={LEVELS_REF.replace(/-\d+$/, "")} />
            <p className="text-sm">
              <RefLink r={LEVELS_REF} />
            </p>
          </div>
          <nav aria-label="Topics" className="flex flex-wrap gap-2">
            {HOW.map((t) => (
              <button key={t.id} type="button" onClick={() => goTo(`how-${t.id}`)} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-ink hover:bg-raised">
                {t.title}
              </button>
            ))}
          </nav>
          {HOW.map((t) => (
            <div key={t.id} id={`how-${t.id}`} className="scroll-mt-16 space-y-2 pt-2">
              <h3 className="font-serif text-lg font-semibold text-ink">{t.title}</h3>
              <p className="text-sm text-muted"><RefText text={t.intro} /></p>
              <RowList rows={t.rows} />
            </div>
          ))}
        </Section>

        <Section
          id="fulfilment"
          title="Prophecy and fulfilment"
          intro="The passages most often read as pointing ahead: each in its own setting first, then how Jewish tradition and Christian readers understand it, and where the New Testament uses it. The readings are set side by side; none is presented as proven."
        >
          <div className="space-y-3">
            {FULFILMENTS.map((f) => (
              <FulfilmentCard key={f.id} f={f} open={open.has(`ful-${f.id}`)} onToggle={() => toggle(`ful-${f.id}`)} />
            ))}
          </div>
        </Section>

        <Section id="interpreters" title="Interpreters of dreams: Joseph and Daniel" intro="Two young Hebrews in foreign courts, centuries apart, with the same gift and the same refusal to take credit for it.">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-sm font-semibold text-ink">
              <Link href={personHref("joseph")} className="rounded-lg bg-accent-soft p-2 hover:underline">
                Joseph
              </Link>
              <Link href={personHref("daniel")} className="rounded-lg bg-accent-soft p-2 hover:underline">
                Daniel
              </Link>
            </div>
            {INTERPRETERS.map((r) => (
              <div key={r.label} className="space-y-1">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{r.label}</h4>
                <div className="grid grid-cols-2 gap-2 text-sm text-ink">
                  <div className="rounded-lg bg-raised p-2">
                    <LineText l={r.joseph} />
                  </div>
                  <div className="rounded-lg bg-raised p-2">
                    <LineText l={r.daniel} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">What the rabbis said about dreams</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
            {DREAM_SAYINGS.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="ancient"
          title="Dreams in the ancient world"
          intro="Israel's neighbours took dreams very seriously too. A few of the best-known finds, briefly; dates are approximate, and how closely they relate to the Bible is for scholars to weigh."
        >
          <RowList rows={ANCIENT} />
        </Section>

        <Section id="words" title="Hebrew and Greek words" intro="Tap a word to follow it through the whole Bible in Word journeys. Counts are from the site's interlinear (STEP Bible) data.">
          <ul className="space-y-2">
            {WORDS.map((w) => {
              const greek = w.strong.startsWith("G");
              return (
                <li key={w.word} className="rounded-xl border border-line bg-panel p-3">
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-2xl text-ink" style={greek ? greekFont : hebrewFont} lang={greek ? "grc" : "he"}>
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
              );
            })}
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
            Bible text: King James Version. Word counts: STEP Bible interlinear data (Tyndale House, CC BY 4.0); Strong&rsquo;s numbers as used across the site.
            Views are attributed to the traditions and scholars that hold them and are not ranked; dates are approximate.
          </p>
        </footer>
      </div>
    </main>
  );
}
