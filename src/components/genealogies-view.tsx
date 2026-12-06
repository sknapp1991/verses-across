"use client";
/**
 * Genealogies (private lab, my brother, hub 5b66eaa8): Adam to Noah and Shem to Abram with every age and a lifespan
 * chart in years after creation, Cain's line, the Table of Nations as a tree and on the map, the patriarchs and the
 * twelve tribes (mothers, tribe lists, censuses, land on the map), the line of David, the kings of Judah, the priests,
 * Jesus' two genealogies side by side, 1 Chronicles 1-9, Ezra 2 beside Nehemiah 7, why genealogies matter, every stated
 * lifespan, and questions. Data: src/lib/genealogies.ts; people link to their profiles (src/lib/characters.ts).
 * Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHARACTERS_PATH } from "@/lib/private-lab";
import { CHAR_BY_ID } from "@/lib/characters";
import type { IndexPlace, MapOutline } from "@/lib/time-and-place";
import {
  ADAM_TO_NOAH,
  AFTER_EXILE_PRIESTS,
  AGES_NOTES,
  ALLOTMENTS,
  CAINAN_NOTE,
  CAIN_LINE,
  CAIN_NOTES,
  CENSUS,
  CENSUS_TOTALS,
  CHRONICLES,
  CHRONICLES_NOTES,
  DAN_NOTE,
  EXPLANATIONS,
  FIVE_WOMEN,
  FOURTEENS,
  JACOB_CHILDREN,
  JOSEPH_SONS,
  KINGS_OF_JUDAH,
  LAMECH_CHILDREN,
  LEVI_FAMILY,
  LEVI_LAND,
  LIVES_NOTES,
  MOTHERS,
  NATIONS,
  NATIONS_NOTES,
  NIMROD_CITIES,
  OMITTED,
  OTHER_LIVES,
  PATRIARCHS,
  PATRIARCH_IDS,
  PRIESTS,
  PRIEST_NOTES,
  QUESTIONS,
  RETURNEES,
  RETURN_NOTES,
  RETURN_TOTALS,
  RUTH_LINE,
  RUTH_NOTES,
  SHEM_TO_ABRAM,
  STRETCHES,
  TRIBE_LISTS,
  TRIBE_NAMES,
  UNITED,
  WARNINGS,
  WHY,
  WOMEN_VIEWS,
  lifeBars,
  refHref,
  refLabel,
  type AgeRow,
  type King,
  type Line,
  type Nation,
  type Person,
  type Ref,
  type View,
  parseRef,
} from "@/lib/genealogies";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { MapView, fitBox, loadJson, type Box, type MapApi, type MapDot } from "./time-and-place-map";
import { LabTopBar } from "./lab-top-bar";

const fmt = (n: number) => n.toLocaleString("en-US");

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
        <span key={r + i}>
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

function Lines({ lines }: { lines: Line[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
      {lines.map((l) => (
        <li key={l.t.slice(0, 40)}>
          <LineText l={l} />
        </li>
      ))}
    </ul>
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

function Section({ id, title, children, intro }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

const H3 = ({ children }: { children: ReactNode }) => <h3 className="pt-2 font-serif text-lg font-semibold text-ink">{children}</h3>;

/** A name, linked to its character profile when there is one. */
function Who({ n, id }: { n: string; id?: string }) {
  if (id && CHAR_BY_ID[id])
    return (
      <Link href={`${CHARACTERS_PATH}#c=${id}`} className="font-semibold text-accent hover:underline" title="Open the character profile">
        {n}
      </Link>
    );
  return <span className="font-semibold text-ink">{n}</span>;
}

function PersonList({ people, numbered = false }: { people: Person[]; numbered?: boolean }) {
  const L = numbered ? "ol" : "ul";
  return (
    <L className="space-y-1.5">
      {people.map((p, i) => (
        <li key={p.n + i} className="flex gap-2 text-sm">
          {numbered && <span className="w-6 shrink-0 text-right text-faint">{i + 1}.</span>}
          <span className="min-w-0">
            <Who n={p.n} id={p.id} />
            {p.note && <span className="text-muted"> <RefText text={p.note} /></span>}
            <Refs refs={p.refs} />
          </span>
        </li>
      ))}
    </L>
  );
}

/* ---------------- the ages tables and the lifespan chart ---------------- */

function AgeTable({ rows }: { rows: AgeRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-faint">
            <th className="p-2">Father</th>
            <th className="p-2 text-right">Age at son</th>
            <th className="p-2">Son</th>
            <th className="p-2 text-right">Years after</th>
            <th className="p-2 text-right">All his years</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.n} className="border-b border-line align-top last:border-0">
              <td className="p-2">
                <Who n={r.n} id={r.id} />
              </td>
              <td className="p-2 text-right tabular-nums text-ink">
                {r.at}
                <span className="block text-xs">
                  <RefLink r={r.refs[0]} />
                </span>
              </td>
              <td className="p-2 text-muted">{r.son}</td>
              <td className="p-2 text-right tabular-nums text-ink">
                {r.computed?.includes("after") ? <span className="text-muted">({r.after})</span> : r.after}
                {!r.computed?.includes("after") && (
                  <span className="block text-xs">
                    <RefLink r={r.refs[1]} />
                  </span>
                )}
              </td>
              <td className="p-2 text-right tabular-nums font-semibold text-ink">
                {r.computed?.includes("total") ? <span className="font-normal text-muted">({r.total})</span> : r.total}
                {!r.computed?.includes("total") && (
                  <span className="block text-xs font-normal">
                    <RefLink r={r.refs[2]} />
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-line p-2 text-xs text-faint">Numbers in brackets are worked out from the others; the text doesn&rsquo;t state them.</p>
      <ul className="space-y-1 border-t border-line p-3 text-xs text-muted">
        {rows
          .filter((r) => r.note)
          .map((r) => (
            <li key={r.n}>
              <span className="font-semibold text-ink">{r.n}:</span> <RefText text={r.note} />
            </li>
          ))}
      </ul>
    </div>
  );
}

function LifespanChart() {
  const { bars, flood } = useMemo(() => lifeBars(), []);
  const max = 2200;
  const W = 600;
  const left = 96;
  const right = 12;
  const row = 17;
  const top = 22;
  const H = top + bars.length * row + 26;
  const x = (y: number) => left + ((W - left - right) * y) / max;
  const ticks = [0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000];
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[540px]" role="img" aria-label="Lifespans from Adam to Abraham in years after creation">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 22} className="stroke-line" strokeWidth={1} />
              <text x={x(t)} y={H - 8} textAnchor="middle" className="fill-faint" style={{ fontSize: 10 }}>
                {t}
              </text>
            </g>
          ))}
          <line x1={x(flood)} x2={x(flood)} y1={top - 14} y2={H - 22} className="stroke-accent" strokeWidth={2} strokeDasharray="4 3" />
          <text x={x(flood)} y={top - 10} textAnchor="middle" className="fill-accent" style={{ fontSize: 10, fontWeight: 600 }}>
            the flood, {flood}
          </text>
          {bars.map((b, i) => {
            const y = top + i * row;
            return (
              <g key={b.n}>
                <text x={left - 6} y={y + 11} textAnchor="end" className="fill-ink" style={{ fontSize: 11 }}>
                  {b.n.replace(" (Abraham)", "")}
                </text>
                <rect x={x(b.born)} y={y + 2} width={Math.max(2, x(b.died) - x(b.born))} height={row - 5} rx={3} className={i < 10 ? "fill-accent" : "fill-accent-soft stroke-accent"} strokeWidth={1} />
                <text x={x(b.died) + 4} y={y + 11} className="fill-muted" style={{ fontSize: 9 }}>
                  {b.born}–{b.died}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="text-sm text-muted">
        Years after creation by the Masoretic numbers the KJV follows: each bar runs from birth to death, adding up the fathers&rsquo; ages in Genesis 5
        and 11. Solid bars are before the flood, light bars after it. Shem is born when Noah is 502 (<RefLink r="gen 11:10" />
        ); Abram is placed at Terah&rsquo;s 70th year (see the note on Terah). Read across a column to see who was alive together: by these numbers Noah
        dies when Abram is 58.
      </figcaption>
    </figure>
  );
}

/* ---------------- maps ---------------- */

type Pin = { key: string; label: string; place: string; num?: number; note: string; refs?: Ref[] };

/** Pins on the Time and place map. Mount it once the place index has loaded (its first view is fitted to the pins). */
function PinMap({ pins, index, outline, label, legend }: { pins: Pin[]; index: Map<string, IndexPlace>; outline: MapOutline | null; label: string; legend: ReactNode }) {
  const [picked, setPicked] = useState<string | null>(null);
  const api = useRef<MapApi | null>(null);
  const dots: MapDot[] = useMemo(
    () =>
      pins.flatMap((p) => {
        const pl = index.get(p.place);
        if (!pl || pl.x === undefined || pl.y === undefined) return [];
        return [{ id: p.key, n: p.label, x: pl.x, y: pl.y, c: pl.c, a: pl.a, num: p.num }];
      }),
    [pins, index],
  );
  const box: Box = useMemo(() => fitBox(dots, 260), [dots]);
  const [first] = useState(box);
  const pin = picked ? pins.find((p) => p.key === picked) : null;
  return (
    <div className="space-y-2">
      <MapView outline={outline} initial={first} home={box} homeLabel="Fit" dots={dots} picked={picked} pick={setPicked} controlRef={api} label={label} />
      <div className="text-xs text-faint">{legend}</div>
      {pin && (
        <p className="rounded-xl border border-line bg-panel p-3 text-sm text-muted">
          <span className="font-semibold text-ink">{pin.label}:</span> <RefText text={pin.note} />
          <Refs refs={pin.refs} />{" "}
          <a href={`/time-and-place#place=${pin.place.split("/")[0]}`} className="text-accent hover:underline">
            Open on Time and place
          </a>
        </p>
      )}
    </div>
  );
}

const MapLoading = () => <p className="rounded-2xl border border-line bg-panel p-3 text-sm text-faint">Loading the map…</p>;

/* ---------------- the Table of Nations ---------------- */

const SON_NUM: Record<Nation["son"], number> = { japheth: 1, ham: 2, shem: 3 };
const SONS: { son: Nation["son"]; name: string; ref: Ref; t: string }[] = [
  { son: "japheth", name: "Japheth", ref: "gen 10:2-5", t: "North and west: Anatolia, the Aegean, the coasts and islands (\"the isles of the Gentiles\")." },
  { son: "ham", name: "Ham", ref: "gen 10:6-20", t: "South and south-west: Egypt, Kush, Libya, Arabia, Canaan, and Nimrod's Mesopotamia." },
  { son: "shem", name: "Shem", ref: "gen 10:21-31", t: "The middle: Elam, Assyria, Aram, and Eber's line toward Abraham and southern Arabia." },
];

function NationTree({ of, son, depth, open, toggle }: { of: string; son: Nation["son"]; depth: number; open: string | null; toggle: (k: string) => void }) {
  const kids = NATIONS.filter((n) => n.of === of && n.son === son);
  if (!kids.length) return null;
  return (
    <ul className={depth ? "ml-3 space-y-1 border-l border-line pl-3" : "space-y-1"}>
      {kids.map((n) => {
        const k = `${n.of}/${n.n}`;
        const isOpen = open === k;
        return (
          <li key={k}>
            <button type="button" onClick={() => toggle(k)} aria-expanded={isOpen} className="text-left text-sm text-ink hover:text-accent">
              <span className={isOpen ? "font-semibold text-accent" : "font-semibold"}>{n.n}</span>
              {n.place && <span className="ml-1 text-xs text-faint">◉</span>}
            </button>
            {isOpen && (
              <p className="my-1 rounded-lg bg-raised p-2 text-xs text-muted">
                {n.who} <RefLink r={n.ref} />
              </p>
            )}
            <NationTree of={n.n} son={son} depth={depth + 1} open={open} toggle={toggle} />
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------- kings ---------------- */

function KingRow({ k, max }: { k: King; max: number }) {
  return (
    <li className="rounded-xl border border-line bg-panel p-3">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <Who n={k.n} id={k.id} />
        {k.also && <span className="text-xs text-faint">{k.also}</span>}
        <span className="ml-auto text-xs text-faint">from c. {k.from} BCE</span>
      </p>
      <div className="mt-1 flex items-center gap-2">
        <div className="h-2.5 flex-1 rounded-full bg-raised">
          <div className="h-2.5 rounded-full bg-accent" style={{ width: `${Math.max(1.5, (k.years / max) * 100)}%` }} />
        </div>
        <span className="w-32 shrink-0 text-right text-xs text-ink">
          {k.reign}
          {k.age !== undefined ? `, from age ${k.age}` : ""}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        <RefLink r={k.ref} />
        {k.note && <> <RefText text={k.note} /></>}
        {k.refs && <Refs refs={k.refs} />}
      </p>
    </li>
  );
}

/* ---------------- Matthew and Luke ---------------- */

function NameChips({ names, ids, tone }: { names: string[]; ids?: Record<string, string>; tone: "same" | "differ" }) {
  if (!names.length) return <p className="text-sm italic text-faint">Not in this list</p>;
  return (
    <ol className="flex flex-wrap gap-1">
      {names.map((n, i) => {
        const id = ids?.[n];
        const cls = `rounded-md px-1.5 py-0.5 text-xs ${tone === "same" ? "bg-accent-soft text-ink" : "border border-line bg-raised text-ink"}`;
        return (
          <li key={n + i} className={cls}>
            {id && CHAR_BY_ID[id] ? (
              <Link href={`${CHARACTERS_PATH}#c=${id}`} className="text-accent hover:underline">
                {n}
              </Link>
            ) : (
              n
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------- lifespans ---------------- */

type Life = { n: string; id?: string; age: number; ref: Ref; computed?: boolean; note?: string };
function allLives(): Life[] {
  return [
    ...ADAM_TO_NOAH.map((r) => ({ n: r.n, id: r.id, age: r.total, ref: r.refs[2] })),
    ...SHEM_TO_ABRAM.map((r) => ({ n: r.n, id: r.id, age: r.total, ref: r.refs[2], computed: r.computed?.includes("total") })),
    ...OTHER_LIVES,
  ];
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["adam", "Adam to Noah"],
  ["cain", "Cain's line"],
  ["nations", "Table of Nations"],
  ["shem", "Shem to Abram"],
  ["tribes", "Twelve tribes"],
  ["david", "David, kings, priests"],
  ["jesus", "Jesus' genealogies"],
  ["chronicles", "Chronicles, Ezra, Nehemiah"],
  ["why", "Why they matter"],
  ["lives", "Long lives"],
  ["questions", "Questions"],
];

const MOTHER_ORDER = ["Leah", "Rachel", "Bilhah", "Zilpah"] as const;

export function GenealogiesView() {
  const [outline, setOutline] = useState<MapOutline | null>(null);
  const [places, setPlaces] = useState<IndexPlace[] | null>(null);
  const [openNation, setOpenNation] = useState<string | null>(null);
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  useEffect(() => {
    let live = true;
    loadJson<MapOutline>("/places/map.json").then(
      (o) => live && setOutline(o),
      () => {},
    );
    loadJson<{ places: IndexPlace[] }>("/places/index.json").then(
      (d) => live && setPlaces(d ? d.places : null),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  const index = useMemo(() => new Map((places ?? []).map((p) => [p.id, p])), [places]);

  // Links from other lab pages (#jesus, #tribes): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Scroll to the section once it is on the page.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const nationPins: Pin[] = useMemo(
    () => [
      ...NATIONS.filter((n) => n.place).map((n) => ({ key: `${n.of}/${n.n}`, label: n.n.replace(/^the /, ""), place: n.place!, num: SON_NUM[n.son], note: n.who, refs: [n.ref] })),
      ...NIMROD_CITIES.map((c) => ({ key: c.n, label: c.n, place: c.place, num: 2, note: "One of Nimrod's cities, or built by those who went out from his land.", refs: [c.ref] })),
    ],
    [],
  );
  const tribePins: Pin[] = useMemo(
    () =>
      ALLOTMENTS.map((a, i) => ({
        key: a.tribe,
        label: a.tribe,
        place: a.place,
        num: i + 1,
        note: `${a.t} The marker is ${a.town}, a town its allotment names (${refLabel(a.townRef)}), not a border.`,
        refs: a.refs,
      })),
    [],
  );

  const lives = useMemo(() => allLives(), []);
  const maxLife = 969;
  const maxReign = 55;
  const sumEzra = RETURNEES.reduce((a, r) => a + (r.ezra ? r.ezra[1] : 0), 0);
  const sumNeh = RETURNEES.reduce((a, r) => a + (r.neh ? r.neh[1] : 0), 0);
  const sum1 = CENSUS.reduce((a, c) => a + c.n1, 0);
  const sum26 = CENSUS.reduce((a, c) => a + c.n26, 0);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Genealogies</h1>
          <p className="text-muted">
            The Bible&rsquo;s family trees, from Adam to Jesus: every age in Genesis 5 and 11, the nations of Genesis 10, the twelve tribes and their land, the
            kings and the priests, Matthew&rsquo;s and Luke&rsquo;s lists side by side, and the rolls of those who came home from Babylon. Ages and numbers are
            exactly as the KJV gives them; sums are worked out. Names in colour open a character profile.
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

        <Section id="adam" title="Adam to Noah" intro="Genesis 5, &quot;the book of the generations of Adam&quot;: ten generations, each with the father's age when his son was born, the years he lived after, and all his years.">
          <AgeTable rows={ADAM_TO_NOAH} />
          <LifespanChart />
          <H3>The numbers, and how they are read</H3>
          <Lines lines={AGES_NOTES} />
        </Section>

        <Section id="cain" title="Cain's line" intro="Genesis 4:17-24: seven generations from Adam through Cain, with no ages, ending in Lamech's family.">
          <PersonList people={CAIN_LINE} numbered />
          <div className="grid gap-2 sm:grid-cols-2">
            {LAMECH_CHILDREN.map((c) => (
              <div key={c.n} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <p>
                  <span className="font-semibold text-ink">{c.n}</span> <span className="text-xs text-faint">
                    {c.daughter ? "daughter" : "son"} of Lamech and {c.mother}
                  </span>
                </p>
                <p className="text-muted">
                  &ldquo;{c.q}&rdquo; <RefLink r={c.ref} />
                </p>
              </div>
            ))}
          </div>
          <Lines lines={CAIN_NOTES} />
        </Section>

        <Section id="nations" title="The Table of Nations" intro="Genesis 10: the peoples descended from Noah's three sons &quot;after the flood&quot;. Tap a name for what it is commonly taken to be; ◉ means it is on the map.">
          <div className="grid gap-3 sm:grid-cols-3">
            {SONS.map((s) => (
              <div key={s.son} className="space-y-2 rounded-2xl border border-line bg-panel p-3">
                <p className="flex items-baseline gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-accent text-xs font-semibold text-ink">{SON_NUM[s.son]}</span>
                  <span className="font-serif text-lg font-semibold text-ink">{s.name}</span>
                  <span className="text-xs">
                    <RefLink r={s.ref} />
                  </span>
                </p>
                <p className="text-xs text-muted"><RefText text={s.t} /></p>
                <NationTree of={s.name} son={s.son} depth={0} open={openNation} toggle={(k) => setOpenNation((o) => (o === k ? null : k))} />
              </div>
            ))}
          </div>
          {places ? (
          <PinMap
            pins={nationPins}
            index={index}
            outline={outline}
            label="The Table of Nations on the map"
            legend={
              <>
                Numbered by son: 1 Japheth, 2 Ham, 3 Shem. Dots are where the site&rsquo;s place data (OpenBible.info) puts each proposed identification, often
                uncertain: a hollow or dashed dot is less sure. Tap a dot for the details.
              </>
            }
          />
          ) : (
            <MapLoading />
          )}
          <Lines lines={NATIONS_NOTES} />
        </Section>

        <Section id="shem" title="Shem to Abram" intro="Genesis 11:10-26: ten generations after the flood. Here the text gives the age at the son's birth and the years after, but not the totals (except Terah's).">
          <AgeTable rows={SHEM_TO_ABRAM} />
          <div className="rounded-xl border border-line bg-raised p-3 text-sm text-muted">
            <span className="font-semibold text-ink">The extra Cainan:</span> <LineText l={CAINAN_NOTE} />
          </div>
        </Section>

        <Section id="tribes" title="The patriarchs and the twelve tribes">
          <Lines lines={PATRIARCHS} />
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            <span className="text-faint">Profiles:</span>
            {PATRIARCH_IDS.map(([n, id]) => (
              <Who key={id} n={n} id={id} />
            ))}
          </p>
          <H3>Jacob&rsquo;s children, by their mothers</H3>
          <div className="grid gap-2 sm:grid-cols-2">
            {MOTHER_ORDER.map((m) => {
              const mother = MOTHERS.find((x) => x.n === m)!;
              return (
                <div key={m} className="rounded-2xl border border-line bg-panel p-3">
                  <p>
                    <Who n={m} id={mother.id} /> <span className="text-xs text-muted"><RefText text={mother.t} /></span> <span className="text-xs"><RefLink r={mother.ref} /></span>
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {JACOB_CHILDREN.filter((c) => c.mother === m).map((c) => (
                      <li key={c.n} className="text-sm">
                        <span className="mr-1 text-xs text-faint">{JACOB_CHILDREN.indexOf(c) + 1}.</span>
                        <Who n={c.n} id={c.id} />
                        {c.daughter && <span className="text-xs text-faint"> (daughter)</span>}
                        <span className="text-muted"> &ldquo;{c.q}&rdquo;</span> <RefLink r={c.ref} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-faint">Numbers are the birth order. Each son&rsquo;s name answers what his mother said at the birth (Benjamin was named by his father; no reason is given for Dinah&rsquo;s name).</p>
          <H3>Joseph&rsquo;s two tribes</H3>
          <Lines lines={JOSEPH_SONS} />

          <H3>The tribe lists compared</H3>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-faint">
                  <th className="p-2 text-left">Tribe</th>
                  {TRIBE_LISTS.map((l) => (
                    <th key={l.id} className="p-2 text-center font-semibold">
                      <RefLink r={l.ref} label={l.label} className="text-accent hover:underline" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TRIBE_NAMES.map((t) => (
                  <tr key={t} className="border-b border-line last:border-0">
                    <td className="p-2 font-semibold text-ink">{t}</td>
                    {TRIBE_LISTS.map((l) => {
                      const i = l.order.indexOf(t);
                      return (
                        <td key={l.id} className={`p-2 text-center tabular-nums ${i < 0 ? "text-faint" : "text-ink"}`}>
                          {i < 0 ? "–" : i + 1}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-line p-2 text-xs text-faint">The number is the tribe&rsquo;s place in each list; a dash means it is not named.</p>
          </div>
          <ul className="space-y-1 text-sm text-muted">
            {TRIBE_LISTS.map((l) => (
              <li key={l.id}>
                <span className="font-semibold text-ink">{l.label}:</span> <RefText text={l.note} /> <RefLink r={l.ref} />
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold text-ink">Why is Dan missing from Revelation 7?</p>
          <Views views={DAN_NOTE} />

          <H3>Two censuses in the wilderness</H3>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-faint">
                  <th className="p-2">Tribe</th>
                  <th className="p-2 text-right">Numbers 1</th>
                  <th className="p-2 text-right">Numbers 26</th>
                  <th className="p-2 text-right">Change</th>
                </tr>
              </thead>
              <tbody>
                {CENSUS.map((c) => {
                  const d = c.n26 - c.n1;
                  return (
                    <tr key={c.tribe} className="border-b border-line">
                      <td className="p-2 font-semibold text-ink">{c.tribe}</td>
                      <td className="p-2 text-right tabular-nums">
                        <RefLink r={c.r1} label={fmt(c.n1)} className="text-ink hover:text-accent" />
                      </td>
                      <td className="p-2 text-right tabular-nums">
                        <RefLink r={c.r26} label={fmt(c.n26)} className="text-ink hover:text-accent" />
                      </td>
                      <td className={`p-2 text-right tabular-nums ${d < 0 ? "text-muted" : "text-accent"}`}>
                        {d > 0 ? "+" : d < 0 ? "−" : ""}
                        {fmt(Math.abs(d))}
                      </td>
                    </tr>
                  );
                })}
                <tr className="font-semibold">
                  <td className="p-2 text-ink">All</td>
                  <td className="p-2 text-right tabular-nums text-ink">
                    {fmt(sum1)} <span className="block text-xs font-normal"><RefLink r={CENSUS_TOTALS.r1} /></span>
                  </td>
                  <td className="p-2 text-right tabular-nums text-ink">
                    {fmt(sum26)} <span className="block text-xs font-normal"><RefLink r={CENSUS_TOTALS.r26} /></span>
                  </td>
                  <td className="p-2 text-right tabular-nums text-muted">−{fmt(sum1 - sum26)}</td>
                </tr>
              </tbody>
            </table>
            <p className="border-t border-line p-2 text-xs text-faint">
              Men of twenty and over, able to go to war. The tribes add up exactly to the totals the text gives. Levi was counted apart: {fmt(CENSUS_TOTALS.levites)} males
              from a month old (<RefLink r={CENSUS_TOTALS.rLevites} />
              ). Simeon falls the most; many connect that with the plague of Numbers 25, where the man named is a Simeonite (<RefLink r="num 25:14" />). Scholars discuss whether the large numbers are meant literally.
            </p>
          </div>

          <H3>The land (Joshua 13-19)</H3>
          {places ? (
          <PinMap
            pins={tribePins}
            index={index}
            outline={outline}
            label="The tribes' allotments, one town each"
            legend={<>One marker per allotment: a town the allotment names, not its capital and not its border. Tap a number for the tribe.</>}
          />
          ) : (
            <MapLoading />
          )}
          <ol className="space-y-1.5">
            {ALLOTMENTS.map((a, i) => (
              <li key={a.tribe} className="flex gap-2 text-sm">
                <span className="w-6 shrink-0 text-right text-faint">{i + 1}.</span>
                <span className="min-w-0 text-muted">
                  <span className="font-semibold text-ink">{a.tribe}:</span> <RefText text={a.t} />
                  <Refs refs={a.refs} />
                </span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">Levi:</span> <LineText l={LEVI_LAND} />
          </p>
        </Section>

        <Section id="david" title="The line of David, the kings and the priests">
          <H3>Pharez to David (Ruth 4:18-22)</H3>
          <PersonList people={RUTH_LINE} numbered />
          <Lines lines={RUTH_NOTES} />

          <H3>The kings of Judah</H3>
          <p className="text-sm text-muted">
            Age when each began and how long he reigned, as Kings gives them. Starting years follow one widely used reckoning (Edwin Thiele&rsquo;s, which allows for
            co-regencies); others differ by a few years.
          </p>
          <ul className="space-y-2">
            {[...UNITED, ...KINGS_OF_JUDAH].map((k) => (
              <KingRow key={k.n} k={k} max={maxReign} />
            ))}
          </ul>

          <H3>Levi&rsquo;s family</H3>
          <Lines lines={LEVI_FAMILY} />
          <H3>Aaron to the exile (1 Chronicles 6:3-15)</H3>
          <PersonList people={PRIESTS} numbered />
          <Lines lines={PRIEST_NOTES} />
          <H3>High priests after the exile and in the Gospels</H3>
          <PersonList people={AFTER_EXILE_PRIESTS} />
        </Section>

        <Section
          id="jesus"
          title="Jesus' two genealogies"
          intro="Matthew 1:1-17 counts forwards from Abraham in three groups of fourteen; Luke 3:23-38 counts backwards from Jesus to &quot;Adam, which was the son of God&quot;. Here both run oldest first."
        >
          <div className="space-y-3">
            {STRETCHES.map((s) => (
              <div key={s.label} className="rounded-2xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="font-serif text-lg font-semibold text-ink">{s.label}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${s.same ? "bg-accent text-accent-ink" : "border border-line text-muted"}`}>
                    {s.same ? "they agree" : s.matt.length ? "they differ" : "Luke only"}
                  </span>
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-faint">Matthew{s.matt.length ? ` · ${s.matt.length}` : ""}</p>
                    <NameChips names={s.matt} ids={s.ids} tone={s.same ? "same" : "differ"} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-faint">Luke · {s.luke.length}</p>
                    <NameChips names={s.luke} ids={s.ids} tone={s.same ? "same" : "differ"} />
                  </div>
                </div>
                <p className="mt-2 text-sm text-muted">
                  <RefText text={s.note} />
                  <Refs refs={s.refs} />
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-faint">KJV spellings follow the Greek: Judas or Juda is Judah, Booz is Boaz, Ozias is Uzziah, Jechonias is Jehoiachin, Zorobabel is Zerubbabel, Noe is Noah.</p>

          <H3>Three fourteens</H3>
          <Lines lines={FOURTEENS} />
          <H3>The kings Matthew leaves out</H3>
          <Lines lines={OMITTED} />
          <H3>Five women in Matthew&rsquo;s list</H3>
          <ul className="space-y-2">
            {FIVE_WOMEN.map((w) => (
              <li key={w.n} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <p>
                  <Who n={w.n} id={w.id} /> <span className="text-muted">&ldquo;{w.q}&rdquo;</span> <RefLink r={w.ref} />
                </p>
                <p className="text-muted">
                  <RefText text={w.t} /> <RefLink r={w.story} />
                </p>
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold text-ink">Why these women? Readings, side by side</p>
          <Views views={WOMEN_VIEWS} />
          <H3>Why the two lists differ: the main explanations</H3>
          <Views views={EXPLANATIONS} />
        </Section>

        <Section id="chronicles" title="1 Chronicles 1-9, Ezra and Nehemiah">
          <ol className="space-y-2">
            {CHRONICLES.map((c) => (
              <li key={c.ch} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-xs font-semibold text-faint">Chapter {c.ch}</span>
                  <span className="font-semibold text-ink">{c.title}</span>
                </p>
                <p className="text-sm text-muted">
                  <RefText text={c.t} />
                  <Refs refs={c.refs} />
                </p>
              </li>
            ))}
          </ol>
          <Lines lines={CHRONICLES_NOTES} />

          <H3>Those who came home: Ezra 2 beside Nehemiah 7</H3>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full min-w-[440px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-faint">
                  <th className="p-2">Family or town</th>
                  <th className="p-2 text-right">Ezra 2</th>
                  <th className="p-2 text-right">Nehemiah 7</th>
                </tr>
              </thead>
              <tbody>
                {RETURNEES.map((r) => {
                  const differ = !r.ezra || !r.neh || r.ezra[1] !== r.neh[1];
                  const cell = (v?: [Ref, number]) =>
                    v ? (
                      <RefLink r={v[0]} label={fmt(v[1])} className={differ ? "font-semibold text-accent hover:underline" : "text-ink hover:text-accent"} />
                    ) : (
                      <span className="text-faint">–</span>
                    );
                  return (
                    <tr key={r.n} className="border-b border-line align-top">
                      <td className="p-2 text-ink">
                        {r.n}
                        {r.note && <span className="block text-xs text-faint"><RefText text={r.note} /></span>}
                      </td>
                      <td className="p-2 text-right tabular-nums">{cell(r.ezra)}</td>
                      <td className="p-2 text-right tabular-nums">{cell(r.neh)}</td>
                    </tr>
                  );
                })}
                <tr className="border-b border-line font-semibold">
                  <td className="p-2 text-ink">The lines added up</td>
                  <td className="p-2 text-right tabular-nums text-ink">{fmt(sumEzra)}</td>
                  <td className="p-2 text-right tabular-nums text-ink">{fmt(sumNeh)}</td>
                </tr>
                <tr className="font-semibold">
                  <td className="p-2 text-ink">&ldquo;The whole congregation together&rdquo;</td>
                  {RETURN_TOTALS.wholeRefs.map((r) => (
                    <td key={r} className="p-2 text-right tabular-nums text-ink">
                      {fmt(RETURN_TOTALS.whole)}
                      <span className="block text-xs font-normal">
                        <RefLink r={r} />
                      </span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            <p className="border-t border-line p-2 text-xs text-faint">
              Numbers in colour differ between the two lists. Besides these, both count {fmt(RETURN_TOTALS.servants)} servants and maids, and singing men and women: {RETURN_TOTALS.singersEzra}{" "}
              in Ezra, {RETURN_TOTALS.singersNeh} in Nehemiah (<RefLink r={RETURN_TOTALS.servantRefs[0]} />; <RefLink r={RETURN_TOTALS.servantRefs[1]} />
              ).
            </p>
          </div>
          <Lines lines={RETURN_NOTES} />
        </Section>

        <Section id="why" title="Why genealogies matter">
          <ul className="space-y-2">
            {WHY.map((w) => (
              <li key={w.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{w.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold text-ink">And two warnings</p>
          <Views views={WARNINGS} />
        </Section>

        <Section id="lives" title="Long lives" intro="Every lifespan the Bible states, in story order. Light bars are worked out from Genesis 11 (the text gives only the parts).">
          <ul className="space-y-1">
            {lives.map((l) => (
              <li key={l.n + l.ref} className="grid grid-cols-[6.5rem_1fr] items-center gap-2 text-sm">
                <span className="truncate text-right">
                  <Who n={l.n} id={l.id} />
                </span>
                <span className="flex items-center gap-2">
                  <span
                    className={`block h-3 rounded-full ${l.computed ? "border border-accent bg-accent-soft" : "bg-accent"}`}
                    style={{ width: `${Math.max(2, (l.age / maxLife) * 78)}%` }}
                  />
                  <span className="shrink-0 text-xs tabular-nums text-ink">
                    {l.age} <RefLink r={l.ref} />
                    {l.note && <span className="ml-1 hidden text-muted sm:inline"><RefText text={l.note} /></span>}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <Lines lines={LIVES_NOTES} />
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
            Bible text, names and numbers: King James Version, checked against the site&rsquo;s own copy. Places: OpenBible.info (CC BY 4.0), as on Time and place.
            Identifications of ancient peoples and places are proposals, often uncertain. Views are attributed to those who hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
