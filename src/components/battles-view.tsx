"use client";
/**
 * Weapons, war and battles (private lab, my brother, hub 5b66eaa8): battles and sieges from Genesis 14 to Masada on a
 * map (filtered by era) and a timeline, each with its date (hedged), sides, the text's account, the outcome, evidence
 * outside the Bible and the verses; who fought whom; weapons, siege works and fortifications; the armies of the
 * kingdoms (pairs with Kingdoms); the large numbers; and war in the text and the traditions, including herem, read
 * soberly and attributed. Data: src/lib/battles.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CHARACTERS_PATH, KINGDOMS_PATH, MIRACLES_PATH } from "@/lib/private-lab";
import { CHAR_BY_ID } from "@/lib/characters";
import { MIRACLES } from "@/lib/miracles";
import type { IndexPlace, MapOutline } from "@/lib/time-and-place";
import {
  ARMIES,
  BATTLES,
  ERAS,
  GOD_FIGHTS,
  HEREM,
  LAWS,
  NUMBERS_NOTE,
  PARTIES,
  PEACE,
  QUESTIONS,
  TRADITIONS,
  WEAPONS,
  parseRef,
  refHref,
  refLabel,
  type Battle,
  type Era,
  type Kind,
  type Line,
  type Party,
  type Ref,
  type View,
} from "@/lib/battles";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { MapView, fitBox, loadJson, type Box, type MapApi, type MapDot } from "./time-and-place-map";
import { LabTopBar } from "./lab-top-bar";

const ERA_LABEL = Object.fromEntries(ERAS.map((e) => [e.id, e.label])) as Record<Era, string>;
const KIND_LABEL: Record<Kind, string> = { battle: "Battle", siege: "Siege", campaign: "Campaign", prophecy: "Prophecy" };
const MIRACLE_NAME = Object.fromEntries(MIRACLES.map((m) => [m.id, m.n])) as Record<string, string>;
const yr = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`);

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

function Lines({ lines }: { lines: Line[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
      {lines.map((l) => (
        <li key={l.t}>
          <RefText text={l.t} />
          <Refs refs={l.refs} />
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
  const first = parseRef(r);
  const label = first.verse ? refLabel(`${r.split(" ")[0]} ${first.chapter}:${first.verse}`) : refLabel(r);
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-ink">{text ?? "…"}</p>
      <p className="mt-1 text-sm">
        <VerseLink r={foundRef(first, label)} className="text-accent hover:underline" />{" "}
        <span className="text-faint">KJV</span>
      </p>
    </blockquote>
  );
}

function Views({ views }: { views: View[] }) {
  return (
    <ul className="space-y-2">
      {views.map((v) => (
        <li key={v.who} className="text-sm text-muted">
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

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={
        on
          ? "rounded-full border border-accent bg-accent px-3 py-1 text-sm text-accent-ink"
          : "rounded-full border border-line bg-panel px-3 py-1 text-sm text-ink hover:bg-raised"
      }
    >
      {children}
    </button>
  );
}

const onKey = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};

const sideLabel = (ps: Party[]) => ps.map((p) => PARTIES[p].label).join(", ");

/* ---------------- the era filter ---------------- */

type EraFilter = Era | "all";

function EraFilters({ era, set, shown }: { era: EraFilter; set: (e: EraFilter) => void; shown: number }) {
  return (
    <div className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <div className="flex flex-wrap gap-2">
        <Chip on={era === "all"} onClick={() => set("all")}>
          Every era
        </Chip>
        {ERAS.map((e) => (
          <Chip key={e.id} on={era === e.id} onClick={() => set(e.id)}>
            {e.label}
          </Chip>
        ))}
      </div>
      <p className="text-xs text-faint">
        Showing {shown} of {BATTLES.length}. The filter here, on the map and on the timeline is the same.
      </p>
    </div>
  );
}

/* ---------------- the map ---------------- */

const MapLoading = () => <p className="rounded-2xl border border-line bg-panel p-3 text-sm text-faint">Loading the map…</p>;

/** The land of Israel on the Time and place map (place-index units), for the map's first view. */
const LAND = { x0: 3760, x1: 3945, y0: 1330, y1: 1630 };

function BattleMap({ shown, index, outline, onOpen }: { shown: Battle[]; index: Map<string, IndexPlace>; outline: MapOutline | null; onOpen: (id: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const api = useRef<MapApi | null>(null);
  const allPts = useMemo(
    () =>
      BATTLES.flatMap((b) => {
        const p = b.place ? index.get(b.place) : undefined;
        return p && p.x !== undefined && p.y !== undefined ? [{ x: p.x, y: p.y }] : [];
      }),
    [index],
  );
  const home: Box = useMemo(() => fitBox(allPts, 260), [allPts]);
  const land: Box = useMemo(() => fitBox(allPts.filter((p) => p.x >= LAND.x0 && p.x <= LAND.x1 && p.y >= LAND.y0 && p.y <= LAND.y1), 160), [allPts]);
  const [first] = useState(land);
  const byPlace = useMemo(() => {
    const g = new Map<string, Battle[]>();
    for (const b of shown) if (b.place) g.set(b.place, [...(g.get(b.place) ?? []), b]);
    return g;
  }, [shown]);
  const dots: MapDot[] = useMemo(
    () =>
      [...byPlace.entries()].flatMap(([id, bs]) => {
        const p = index.get(id);
        if (!p || p.x === undefined || p.y === undefined) return [];
        return [{ id, n: p.n, x: p.x, y: p.y, c: p.c, a: p.a, num: bs.length }];
      }),
    [byPlace, index],
  );
  const here = picked ? byPlace.get(picked) : undefined;
  const unplaced = shown.filter((b) => !b.place);
  return (
    <div className="space-y-2">
      <MapView outline={outline} initial={first} home={home} homeLabel="Everything" dots={dots} picked={picked} pick={setPicked} controlRef={api} label="Where the battles were fought" />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={() => api.current?.flyTo(land)} className="rounded-full border border-line bg-panel px-3 py-1 text-ink hover:bg-raised">
          The land of Israel
        </button>
        <button type="button" onClick={() => api.current?.flyTo(home)} className="rounded-full border border-line bg-panel px-3 py-1 text-ink hover:bg-raised">
          Egypt to the Euphrates
        </button>
      </div>
      <p className="text-xs text-faint">
        The number on a dot is how many of the battles you are showing were fought there. A hollow or dashed dot is a less certain identification; regions and
        rivers are marked at one point. Tap a dot for its list.
        {unplaced.length > 0 && (
          <>
            {" "}
            Not on the map ({unplaced.length}): {unplaced.map((b) => b.s).join(", ")}: the place is unknown, not in the places index, or not a place at all.
          </>
        )}
      </p>
      {picked && here && (
        <div className="space-y-2 rounded-xl border border-line bg-panel p-3">
          <p className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-ink">
              {index.get(picked)?.n}: {here.length} {here.length === 1 ? "battle" : "battles"}
            </span>
            <a href={`/time-and-place#place=${picked.split("/")[0]}`} className="text-sm text-accent hover:underline">
              Open on Time and place
            </a>
          </p>
          <ul className="space-y-1">
            {here.map((b) => (
              <li key={b.id} className="text-sm">
                <button type="button" onClick={() => onOpen(b.id)} className="text-left text-accent hover:underline">
                  {b.n}
                </button>{" "}
                <span className="text-faint">
                  {b.year !== undefined ? `about ${yr(b.year)}` : ERA_LABEL[b.era]}
                  {b.refs[0] && (
                    <>
                      {" · "}
                      <RefLink r={b.refs[0]} />
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------- the timeline ---------------- */

const TW = 1100;
const BAND0 = 10;
const BAND1 = 270;
const AX0 = 300;
const AX1 = TW - 30;
const Y0 = -1050;
const Y1 = 100;
const TOP = 46;
const LANE = 16;
const CH = 5.6;

function Timeline({ era, onOpen }: { era: EraFilter; onOpen: (id: string) => void }) {
  const marks = useMemo(() => {
    const undated = BATTLES.filter((b) => b.year === undefined && !b.prophetic);
    const dated = BATTLES.filter((b) => b.year !== undefined).sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
    const xs = (b: Battle, i: number) =>
      b.year === undefined ? BAND0 + 6 + (i * (BAND1 - BAND0 - 12)) / Math.max(1, undated.length - 1) : AX0 + ((b.year - Y0) / (Y1 - Y0)) * (AX1 - AX0);
    const ends: number[] = [];
    return [...undated.map((b, i) => ({ b, x: xs(b, i) })), ...dated.map((b) => ({ b, x: xs(b, 0) }))].map(({ b, x }) => {
      const w = b.s.length * CH + 10;
      const right = x + w < TW - 4;
      const start = right ? x - 5 : x - w;
      const end = right ? x + w : x + 5;
      let lane = ends.findIndex((e) => e < start);
      if (lane < 0) {
        lane = ends.length;
        ends.push(end);
      } else ends[lane] = end;
      return { b, x, right, lane };
    });
  }, []);
  const lanes = Math.max(...marks.map((m) => m.lane)) + 1;
  const H = TOP + lanes * LANE + 10;
  const ticks: number[] = [];
  for (let t = -1000; t <= Y1; t += 100) ticks.push(t);
  const x = (y: number) => AX0 + ((y - Y0) / (Y1 - Y0)) * (AX1 - AX0);
  return (
    <figure className="space-y-2">
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
        <svg width={TW} height={H} viewBox={`0 0 ${TW} ${H}`} role="img" aria-label="Battles over time" className="block">
          <rect x={BAND0} y={TOP - 22} width={BAND1 - BAND0} height={H - TOP + 14} rx={8} className="fill-raised" />
          <text x={(BAND0 + BAND1) / 2} y={14} textAnchor="middle" fontSize={10} className="fill-faint">
            Before Saul: dates debated
          </text>
          <text x={(BAND0 + BAND1) / 2} y={27} textAnchor="middle" fontSize={9} className="fill-faint">
            in story order, not to scale
          </text>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={TOP - 18} y2={H} className="stroke-line" strokeWidth={1} />
              <text x={x(t)} y={14} textAnchor="middle" fontSize={10} className="fill-faint">
                {t === 0 ? "1 CE" : yr(t)}
              </text>
            </g>
          ))}
          {marks.map(({ b, x: mx, right, lane }) => {
            const y = TOP + lane * LANE;
            const on = era === "all" || b.era === era;
            return (
              <g key={b.id} role="button" tabIndex={0} onClick={() => onOpen(b.id)} onKeyDown={onKey(() => onOpen(b.id))} className="cursor-pointer outline-none">
                <title>{`${b.n}: ${b.date}`}</title>
                <circle
                  cx={mx}
                  cy={y}
                  r={4}
                  strokeWidth={1.5}
                  className={!on ? "fill-line stroke-line" : b.outside ? "fill-panel stroke-accent" : "fill-accent stroke-accent"}
                />
                <text x={right ? mx + 7 : mx - 7} y={y + 3.5} textAnchor={right ? "start" : "end"} fontSize={10} className={on ? "fill-ink" : "fill-faint"}>
                  {b.s}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="text-xs text-faint">
        Scroll sideways on a phone. Positions after 1050 BCE are approximate years (the dates before about 850 BCE can be off by decades); the shaded band on the
        left holds the earlier battles in story order. A hollow dot is an event the Bible does not tell. Gog and Magog, a prophecy, is not placed. Tap a battle
        to open it.
      </figcaption>
    </figure>
  );
}

/* ---------------- a battle's card ---------------- */

function People({ ids }: { ids?: string[] }) {
  const known = (ids ?? []).filter((id) => CHAR_BY_ID[id]);
  if (!known.length) return null;
  return (
    <Field label="Character profiles">
      <span className="flex flex-wrap gap-x-3 gap-y-1">
        {known.map((id) => (
          <Link key={id} href={`${CHARACTERS_PATH}#c=${id}`} className="text-accent hover:underline">
            {CHAR_BY_ID[id].name}
          </Link>
        ))}
      </span>
    </Field>
  );
}

const EXILE = new Set(["samaria-722", "jerusalem-597", "jerusalem-586", "jerusalem-70"]);

function KingdomLinks({ b }: { b: Battle }) {
  const names = [...new Set([...b.a, ...b.b].flatMap((p) => (PARTIES[p].kingdom ? PARTIES[p].kingdom!.split("; ") : [])))];
  if (!names.length) return null;
  return (
    <Field label="On the Kingdoms page">
      {names.join(", ")}:{" "}
      <Link href={`${KINGDOMS_PATH}#timeline`} className="text-accent hover:underline">
        Rise and fall of kingdoms
      </Link>
      {EXILE.has(b.id) && (
        <>
          {" · "}
          <Link href={`${KINGDOMS_PATH}#exile`} className="text-accent hover:underline">
            Exile and return
          </Link>
        </>
      )}
    </Field>
  );
}

function BattleCard({ b, open, onToggle }: { b: Battle; open: boolean; onToggle: () => void }) {
  const key = b.key ?? b.refs[0];
  return (
    <article id={`bat-${b.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg font-semibold text-ink">{b.n}</span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-faint">
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-ink">{KIND_LABEL[b.kind]}</span>
            {b.outside && <span className="rounded-full border border-line px-2 py-0.5">Not in the Bible</span>}
            <span>
              {b.year !== undefined ? `about ${yr(b.year)}` : "date debated"} · {sideLabel(b.a)} and {sideLabel(b.b)}
            </span>
          </span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-line p-3">
          {key && parseRef(key).work === "bible" && <KeyVerse r={key} />}
          <p className="text-sm text-ink"><RefText text={b.t} /></p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="When">{b.date}</Field>
            <Field label="Where">{b.where}</Field>
            <Field label="Sides and commanders">{b.sides}</Field>
            {b.numbers && <Field label={b.outside ? "Numbers" : "Numbers, as the text gives them"}>{b.numbers}</Field>}
            <Field label="Outcome">{b.outcome}</Field>
            {b.refs.length > 0 && (
              <Field label="Passages">
                {b.refs.map((r, i) => (
                  <span key={r}>
                    {i > 0 && "; "}
                    <RefLink r={r} />
                  </span>
                ))}
              </Field>
            )}
          </div>
          <Field label="Outside the Bible">
            <ul className="space-y-1.5">
              {b.evidence.map((e) => (
                <li key={e} className="text-muted">
                  {e}
                </li>
              ))}
            </ul>
          </Field>
          {b.miracles?.length ? (
            <Field label="On the Miracles page">
              <span className="flex flex-wrap gap-x-3 gap-y-1">
                {b.miracles.map((m) => (
                  <Link key={m} href={`${MIRACLES_PATH}#mir-${m}`} className="text-accent hover:underline">
                    {MIRACLE_NAME[m] ?? m}
                  </Link>
                ))}
              </span>
            </Field>
          ) : null}
          <People ids={b.ids} />
          <KingdomLinks b={b} />
        </div>
      )}
    </article>
  );
}

/* ---------------- who fought whom ---------------- */

type Pair = { key: string; label: string; battles: Battle[]; parties: Party[] };

function pairsOf(): Pair[] {
  const m = new Map<string, Pair>();
  for (const b of BATTLES)
    for (const x of b.a)
      for (const y of b.b) {
        const [p, q] = [x, y].sort();
        const key = `${p}|${q}`;
        const label = p === q ? `${PARTIES[p].label} against itself` : `${PARTIES[x].label} and ${PARTIES[y].label}`;
        const e = m.get(key) ?? { key, label, battles: [], parties: p === q ? [p] : [x, y] };
        if (!e.battles.includes(b)) e.battles.push(b);
        m.set(key, e);
      }
  return [...m.values()].sort((a, b) => b.battles.length - a.battles.length || a.label.localeCompare(b.label));
}

const PAIRS = pairsOf();

function WhoFoughtWhom({ onOpen }: { onOpen: (id: string) => void }) {
  const pairs = PAIRS;
  const max = pairs[0]?.battles.length ?? 1;
  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {pairs.map((p) => (
          <li key={p.key} className="rounded-xl border border-line bg-panel p-3">
            <p className="grid grid-cols-[1fr_5rem_1.5rem] items-center gap-2 text-sm">
              <span className="font-semibold text-ink">{p.label}</span>
              <span className="h-2.5 rounded-full bg-raised">
                <span className="block h-2.5 rounded-full bg-accent" style={{ width: `${(p.battles.length / max) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums text-muted">{p.battles.length}</span>
            </p>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {p.battles.map((b) => (
                <button key={b.id} type="button" onClick={() => onOpen(b.id)} className="text-left text-accent hover:underline">
                  {b.s}
                </button>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-faint">
        Each battle counts once for each pair of sides in it, so a battle with allies appears under more than one pair. &ldquo;Israel&rdquo; is the tribes, the
        united kingdom and the northern kingdom; &ldquo;Judah&rdquo; includes the Judeans of the Second Temple age.
      </p>
    </div>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["map", "Map"],
  ["timeline", "Timeline"],
  ["battles", "Every battle"],
  ["who", "Who fought whom"],
  ["weapons", "Weapons"],
  ["armies", "Armies"],
  ["numbers", "The numbers"],
  ["god", "God and war"],
  ["laws", "Laws of war"],
  ["herem", "Herem"],
  ["peace", "Peace"],
  ["traditions", "Traditions"],
  ["questions", "Questions"],
];

export function BattlesView() {
  const [outline, setOutline] = useState<MapOutline | null>(null);
  const [places, setPlaces] = useState<IndexPlace[] | null>(null);
  const [era, setEra] = useState<EraFilter>("all");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const jumpTo = (id: string) => {
    const b = BATTLES.find((x) => x.id === id);
    if (b && era !== "all" && b.era !== era) setEra("all");
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`bat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })));
  };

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

  // Links from other lab pages (#bat-jericho, #herem): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("bat-") === 0) setOpen((s) => new Set(s).add(hash.slice(4)));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const shown = useMemo(() => BATTLES.filter((b) => era === "all" || b.era === era), [era]);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Weapons, war and battles</h1>
          <p className="text-muted">
            {BATTLES.length} battles and sieges from Abram&rsquo;s rescue of Lot to Masada: when, where, who fought, what the text says, how it ended, and what
            has been found outside the Bible. Then the weapons and armies, and how the Bible and its readers have thought about war, including its hardest
            texts. Dates are hedged and numbers are given as the text gives them. Every reference opens in the reader; quoted verses are the KJV.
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

        <Section id="map" title="Where">
          <EraFilters era={era} set={setEra} shown={shown.length} />
          {places ? <BattleMap shown={shown} index={index} outline={outline} onOpen={jumpTo} /> : <MapLoading />}
        </Section>

        <Section id="timeline" title="When">
          <Timeline era={era} onOpen={jumpTo} />
        </Section>

        <Section id="battles" title="Every battle" intro="In the order the story tells them, grouped by era. Tap one to open it.">
          <EraFilters era={era} set={setEra} shown={shown.length} />
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen(new Set(shown.map((b) => b.id)))} className="text-accent hover:underline">
              Open all shown
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          {ERAS.map((e) => {
            const bs = shown.filter((b) => b.era === e.id);
            if (!bs.length) return null;
            return (
              <div key={e.id} className="space-y-2">
                <H3>
                  {e.label} <span className="text-sm font-normal text-faint">{e.when}</span>
                </H3>
                {bs.map((b) => (
                  <BattleCard key={b.id} b={b} open={open.has(b.id)} onToggle={() => toggle(b.id)} />
                ))}
              </div>
            );
          })}
        </Section>

        <Section id="who" title="Who fought whom">
          <WhoFoughtWhom onOpen={jumpTo} />
        </Section>

        <Section id="weapons" title="Weapons, siege works and walls" intro="What the text names, and what archaeology has found. Hebrew words are given in simple transliteration.">
          <ul className="space-y-2">
            {WEAPONS.map((w) => (
              <li key={w.id} id={`weapon-${w.id}`} className="scroll-mt-16 space-y-1.5 rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-serif text-lg font-semibold text-ink">{w.name}</span>
                  {w.hebrew && <span className="text-sm italic text-muted">{w.hebrew}</span>}
                </p>
                <p className="text-sm text-ink">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
                {w.finds && (
                  <p className="text-sm text-muted">
                    <span className="font-semibold text-ink">Finds and debates:</span> {w.finds}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="armies" title="The armies of the kingdoms" intro="Each in brief; the Kingdoms page has every kingdom's rise and fall, reach and record.">
          <ul className="space-y-2">
            {ARMIES.map((a) => (
              <li key={a.id} className="space-y-1 rounded-xl border border-line bg-panel p-3">
                <p className="font-serif text-lg font-semibold text-ink">{a.name}</p>
                <p className="text-sm text-ink">
                  <RefText text={a.t} />
                  <Refs refs={a.refs} />
                </p>
                <p className="text-xs text-faint">
                  Kingdoms page: {a.kingdom}.{" "}
                  <Link href={`${KINGDOMS_PATH}#timeline`} className="text-accent hover:underline">
                    Rise and fall of kingdoms
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="numbers" title="The large numbers" intro="How scholars and readers discuss the sizes of armies and the numbers of the dead.">
          <Views views={NUMBERS_NOTE} />
        </Section>

        <Section id="god" title="The LORD of hosts: God and war in the text">
          <Lines lines={GOD_FIGHTS} />
        </Section>

        <Section id="laws" title="The laws of war" intro="Mostly Deuteronomy 20, with the laws and customs around it.">
          <ul className="space-y-2">
            {LAWS.map((l) => (
              <li key={l.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{l.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={l.t} />
                  <Refs refs={l.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="herem" title="Herem: “utterly destroy”">
          <Lines lines={HEREM.intro} />
          <H3>Ways it has been read</H3>
          <div className="rounded-2xl border border-line bg-panel p-3">
            <Views views={HEREM.readings} />
          </div>
        </Section>

        <Section id="peace" title="Swords into plowshares: peace in the text">
          <Lines lines={PEACE} />
        </Section>

        <Section id="traditions" title="How traditions think about war" intro="Brief and attributed; none is ranked above another.">
          {TRADITIONS.map((t) => (
            <div key={t.title} className="space-y-2 rounded-2xl border border-line bg-panel p-3">
              <h3 className="font-serif text-lg font-semibold text-ink">{t.title}</h3>
              <Views views={t.views} />
            </div>
          ))}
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
            Bible text: King James Version, including 1 Maccabees from its Apocrypha, checked against the site&rsquo;s own copy. Qur&rsquo;an: Pickthall&rsquo;s
            translation. Places: OpenBible.info (CC BY 4.0), as on Time and place; many identifications are uncertain, and battles at places outside that index
            are not on the map. Dates before about 850 BCE are approximate and debated. Archaeology and outside sources are summarised briefly and attributed;
            views are not ranked. What counts as one battle is this page&rsquo;s own choice.
          </p>
        </footer>
      </div>
    </main>
  );
}
