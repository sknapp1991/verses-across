"use client";
/**
 * Miracles (private lab, my brother, hub 5b66eaa8): every miracle narrative from Genesis to Acts by type, who did it,
 * who it was for and where, with filters, a map of where they happened (tap a dot for the list there), counts by type
 * and by era (the three clusters), the Gospel parallels, John's seven signs, the Hebrew and Greek words, what miracles
 * are for, signs refused and false signs, and how Jewish, Christian, Islamic and modern scholarly readers see them.
 * Data: src/lib/miracles.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHARACTERS_PATH } from "@/lib/private-lab";
import { CHAR_BY_ID } from "@/lib/characters";
import type { IndexPlace, MapOutline } from "@/lib/time-and-place";
import {
  ARABIC,
  CLUSTER_GROUPS,
  CLUSTER_NOTES,
  ERAS,
  FALSE_SIGNS,
  JOHN_NOTE,
  JOHN_SIGNS,
  KINDS,
  MIRACLES,
  PLACE_NOTES,
  PURPOSES,
  QUESTIONS,
  REFUSED,
  TRADITIONS,
  WORDS,
  WORKERS,
  parseRef,
  refHref,
  refLabel,
  type Era,
  type Kind,
  type Line,
  type Miracle,
  type Ref,
  type View,
  type Worker,
} from "@/lib/miracles";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { MapView, fitBox, loadJson, type Box, type MapApi, type MapDot } from "./time-and-place-map";
import { LabTopBar } from "./lab-top-bar";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };

const KIND_LABEL = Object.fromEntries(KINDS.map((k) => [k.id, k.label])) as Record<Kind, string>;
const NT_ERAS = new Set<Era>(ERAS.filter((e) => e.nt).map((e) => e.id));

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
  const first = parseRef(r);
  const label = first ? refLabel(`${r.split(" ")[0]} ${first.chapter}:${first.verse}`) : refLabel(r);
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-ink">{text ?? "…"}</p>
      <p className="mt-1 text-sm">
        {first ? <VerseLink r={foundRef(first, label)} className="text-accent hover:underline" /> : label}{" "}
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

const KindTag = ({ k }: { k: Kind }) => <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-ink">{KIND_LABEL[k]}</span>;

/* ---------------- filters ---------------- */

type Testament = "all" | "ot" | "nt";
type Filter = { kind: Kind | "all"; testament: Testament; worker: Worker | "all" };
const passes = (m: Miracle, f: Filter) =>
  (f.kind === "all" || m.kind === f.kind || !!m.also?.includes(f.kind)) &&
  (f.testament === "all" || (f.testament === "nt") === NT_ERAS.has(m.era)) &&
  (f.worker === "all" || m.worker === f.worker);

function Filters({ f, set, shown }: { f: Filter; set: (f: Filter) => void; shown: number }) {
  return (
    <div className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <div className="flex flex-wrap gap-2">
        <Chip on={f.kind === "all"} onClick={() => set({ ...f, kind: "all" })}>
          Every type
        </Chip>
        {KINDS.map((k) => (
          <Chip key={k.id} on={f.kind === k.id} onClick={() => set({ ...f, kind: k.id })}>
            {k.label}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", "Both testaments"],
            ["ot", "Old Testament"],
            ["nt", "New Testament"],
          ] as [Testament, string][]
        ).map(([id, label]) => (
          <Chip key={id} on={f.testament === id} onClick={() => set({ ...f, testament: id })}>
            {label}
          </Chip>
        ))}
        <select
          value={f.worker}
          onChange={(e) => set({ ...f, worker: e.target.value as Worker | "all" })}
          aria-label="Who did it"
          className="rounded-lg border border-line bg-raised px-2 py-1.5 text-sm text-ink"
        >
          <option value="all">Anyone</option>
          {WORKERS.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-faint">
        Showing {shown} of {MIRACLES.length}. A type also matches miracles where it is a second type (the Red Sea is nature, rescue and judgment).
      </p>
    </div>
  );
}

/* ---------------- charts ---------------- */

function KindBars({ onPick, kind }: { onPick: (k: Kind) => void; kind: Kind | "all" }) {
  const rows = KINDS.map((k) => ({ ...k, n: MIRACLES.filter((m) => m.kind === k.id).length }));
  const max = Math.max(...rows.map((r) => r.n));
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onPick(r.id)} className="grid w-full grid-cols-[8.5rem_1fr_2rem] items-center gap-2 text-left text-sm" title={r.t}>
              <span className={kind === r.id ? "font-semibold text-accent" : "text-ink"}>{r.label}</span>
              <span className="h-3 rounded-full bg-raised">
                <span className="block h-3 rounded-full bg-accent" style={{ width: `${(r.n / max) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums text-muted">{r.n}</span>
            </button>
          </li>
        ))}
      </ul>
      <figcaption className="text-xs text-faint">Each miracle counted once, by its main type. Tap a type to filter the list and the map.</figcaption>
    </figure>
  );
}

function EraBars() {
  const rows = ERAS.map((e) => ({ ...e, n: MIRACLES.filter((m) => m.era === e.id).length }));
  const max = Math.max(...rows.map((r) => r.n));
  const inCluster = new Set(CLUSTER_GROUPS.flatMap((g) => g.eras));
  const total = MIRACLES.length;
  const clustered = MIRACLES.filter((m) => inCluster.has(m.era)).length;
  return (
    <figure className="space-y-3 rounded-2xl border border-line bg-panel p-3">
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[minmax(0,9.5rem)_1fr_2rem] items-center gap-2 text-sm">
            <span className="text-ink">
              {r.label}
              <span className="block text-xs text-faint">{r.when}</span>
            </span>
            <span className="h-3 rounded-full bg-raised">
              <span className={`block h-3 rounded-full ${inCluster.has(r.id) ? "bg-accent" : "bg-line"}`} style={{ width: `${(r.n / max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums text-muted">{r.n}</span>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-3">
        {CLUSTER_GROUPS.map((g) => {
          const n = MIRACLES.filter((m) => g.eras.includes(m.era)).length;
          return (
            <p key={g.label} className="rounded-xl bg-raised p-2 text-sm">
              <span className="block font-semibold text-ink">{g.label}</span>
              <span className="text-muted">
                {n} of {total} ({Math.round((n / total) * 100)}%)
              </span>
            </p>
          );
        })}
      </div>
      <figcaption className="text-xs text-faint">
        In story order, top to bottom. The three coloured bars are the clusters: together {clustered} of the {total} narratives on this page (
        {Math.round((clustered / total) * 100)}%).
      </figcaption>
    </figure>
  );
}

/* ---------------- the map ---------------- */

const MapLoading = () => <p className="rounded-2xl border border-line bg-panel p-3 text-sm text-faint">Loading the map…</p>;

/** The land of Israel on the Time and place map (place-index units), for the map's first view. */
const LAND = { x0: 3760, x1: 3945, y0: 1330, y1: 1630 };

function MiracleMap({ shown, index, outline, onOpen }: { shown: Miracle[]; index: Map<string, IndexPlace>; outline: MapOutline | null; onOpen: (id: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const api = useRef<MapApi | null>(null);
  const allPts = useMemo(
    () =>
      MIRACLES.flatMap((m) => {
        const p = m.place ? index.get(m.place) : undefined;
        return p && p.x !== undefined && p.y !== undefined ? [{ x: p.x, y: p.y }] : [];
      }),
    [index],
  );
  const home: Box = useMemo(() => fitBox(allPts, 260), [allPts]);
  const land: Box = useMemo(() => fitBox(allPts.filter((p) => p.x >= LAND.x0 && p.x <= LAND.x1 && p.y >= LAND.y0 && p.y <= LAND.y1), 160), [allPts]);
  const [first] = useState(land);
  const byPlace = useMemo(() => {
    const g = new Map<string, Miracle[]>();
    for (const m of shown) if (m.place) g.set(m.place, [...(g.get(m.place) ?? []), m]);
    return g;
  }, [shown]);
  const dots: MapDot[] = useMemo(
    () =>
      [...byPlace.entries()].flatMap(([id, ms]) => {
        const p = index.get(id);
        if (!p || p.x === undefined || p.y === undefined) return [];
        return [{ id, n: p.n, x: p.x, y: p.y, c: p.c, a: p.a, num: ms.length }];
      }),
    [byPlace, index],
  );
  const here = picked ? byPlace.get(picked) : undefined;
  const unplaced = shown.filter((m) => !m.place).length;
  return (
    <div className="space-y-2">
      <MapView outline={outline} initial={first} home={home} homeLabel="Everything" dots={dots} picked={picked} pick={setPicked} controlRef={api} label="Where the miracles happened" />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={() => api.current?.flyTo(land)} className="rounded-full border border-line bg-panel px-3 py-1 text-ink hover:bg-raised">
          The land of Israel
        </button>
        <button type="button" onClick={() => api.current?.flyTo(home)} className="rounded-full border border-line bg-panel px-3 py-1 text-ink hover:bg-raised">
          Egypt to Malta
        </button>
      </div>
      <p className="text-xs text-faint">
        The number on a dot is how many of the miracles you are showing happened there. A hollow or dashed dot is a less certain identification; regions and
        rivers are marked at one point. {unplaced} {unplaced === 1 ? "miracle has" : "miracles have"} no known place and {unplaced === 1 ? "is" : "are"} not on the map.
        Tap a dot for its list.
      </p>
      {picked && here && (
        <div className="space-y-2 rounded-xl border border-line bg-panel p-3">
          <p className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-ink">
              {index.get(picked)?.n}: {here.length} {here.length === 1 ? "miracle" : "miracles"}
            </span>
            <a href={`/time-and-place#place=${picked.split("/")[0]}`} className="text-sm text-accent hover:underline">
              Open on Time and place
            </a>
          </p>
          <ul className="space-y-1">
            {here.map((m) => (
              <li key={m.id} className="text-sm">
                <button type="button" onClick={() => onOpen(m.id)} className="text-left text-accent hover:underline">
                  {m.n}
                </button>{" "}
                <span className="text-faint">
                  {KIND_LABEL[m.kind]} · <RefLink r={m.refs[0]} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------- a miracle's card ---------------- */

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

const GOSPEL_COLS: ["mat" | "mrk" | "luk" | "jhn", string][] = [
  ["mat", "Matthew"],
  ["mrk", "Mark"],
  ["luk", "Luke"],
  ["jhn", "John"],
];

/** One Gospel's passage, or several (Mark's fig tree is told in two halves). */
function GospelRefs({ r }: { r: Ref | Ref[] }) {
  const rs = typeof r === "string" ? [r] : r;
  return (
    <>
      {rs.map((x, i) => (
        <span key={x}>
          {i > 0 && ", "}
          <RefLink r={x} />
        </span>
      ))}
    </>
  );
}

function MiracleCard({ m, open, onToggle }: { m: Miracle; open: boolean; onToggle: () => void }) {
  return (
    <article id={`mir-${m.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg font-semibold text-ink">
            {m.n}
            {m.john && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-accent">John&rsquo;s sign {m.john}</span>}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-faint">
            <KindTag k={m.kind} />
            {m.also?.map((k) => (
              <span key={k} className="rounded-full border border-line px-2 py-0.5">
                {KIND_LABEL[k]}
              </span>
            ))}
            <span>
              {refLabel(m.refs[0])} · {m.where === "unknown" ? "place unknown" : m.where.split(/[,(;:]/)[0]}
            </span>
          </span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-line p-3">
          <KeyVerse r={m.refs[0]} />
          <p className="text-sm text-ink"><RefText text={m.t} /></p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Who acted">{m.by}</Field>
            <Field label="For or on">{m.helped}</Field>
            <Field label="Where">{m.where === "unknown" ? "Unknown: the text does not say" : m.where}</Field>
            <Field label="Passages">
              {m.refs.map((r, i) => (
                <span key={r}>
                  {i > 0 && "; "}
                  <RefLink r={r} />
                </span>
              ))}
            </Field>
          </div>
          {m.gospels && (
            <Field label="In the Gospels">
              <span className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {GOSPEL_COLS.map(([k, name]) => (
                  <span key={k} className="rounded-lg bg-raised px-2 py-1">
                    <span className="block text-xs text-faint">{name}</span>
                    {m.gospels?.[k] ? <GospelRefs r={m.gospels[k]!} /> : <span className="text-faint">not told</span>}
                  </span>
                ))}
              </span>
            </Field>
          )}
          {m.said && (
            <Field label="The text's own word">
              <span className="font-semibold">{m.said.word}</span>: <RefText text={m.said.t} /> <Refs refs={[m.said.ref]} />
            </Field>
          )}
          <People ids={m.ids} />
        </div>
      )}
    </article>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["counts", "Counts"],
  ["clusters", "Clusters"],
  ["map", "Map"],
  ["miracles", "Every miracle"],
  ["gospels", "Gospel parallels"],
  ["john", "John's signs"],
  ["words", "Words"],
  ["purpose", "What they are for"],
  ["refused", "Refused and false signs"],
  ["places", "Disputed places"],
  ["traditions", "Traditions"],
  ["questions", "Questions"],
];

const NO_FILTER: Filter = { kind: "all", testament: "all", worker: "all" };

export function MiraclesView() {
  const [outline, setOutline] = useState<MapOutline | null>(null);
  const [places, setPlaces] = useState<IndexPlace[] | null>(null);
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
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
    const m = MIRACLES.find((x) => x.id === id);
    if (m && !passes(m, filter)) setFilter(NO_FILTER);
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`mir-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })));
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

  // Links from other lab pages (#mir-lazarus, #john): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("mir-") === 0) setOpen((s) => new Set(s).add(hash.slice(4)));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const shown = useMemo(() => MIRACLES.filter((m) => passes(m, filter)), [filter]);
  const jesus = MIRACLES.filter((m) => m.gospels);
  const byJesus = jesus.filter((m) => m.worker === "jesus").length;
  const inAll4 = jesus.filter((m) => Object.keys(m.gospels ?? {}).length === 4);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Miracles</h1>
          <p className="text-muted">
            Every miracle story from the flood to Malta, {MIRACLES.length} in all: what kind it was, who did it, who it was for, where it happened, and the
            words the Bible uses for it. Filter them, find them on the map, and see how Jewish, Christian and Muslim readers and modern scholars understand
            them. Every reference opens in the reader; quoted verses are the KJV.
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

        <Section id="counts" title="By type">
          <KindBars kind={filter.kind} onPick={(k) => setFilter((f) => ({ ...f, kind: f.kind === k ? "all" : k }))} />
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {KINDS.map((k) => (
              <li key={k.id} className="text-muted">
                <span className="font-semibold text-ink">{k.label}:</span> <RefText text={k.t} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="clusters" title="When: the three clusters">
          <EraBars />
          <Views views={CLUSTER_NOTES} />
        </Section>

        <Section id="map" title="Where">
          <Filters f={filter} set={setFilter} shown={shown.length} />
          {places ? <MiracleMap shown={shown} index={index} outline={outline} onOpen={jumpTo} /> : <MapLoading />}
        </Section>

        <Section id="miracles" title="Every miracle" intro="In the order the story tells them, grouped by era. Tap one to open it. The filters here and on the map are the same.">
          <Filters f={filter} set={setFilter} shown={shown.length} />
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen(new Set(shown.map((m) => m.id)))} className="text-accent hover:underline">
              Open all shown
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          {ERAS.map((e) => {
            const ms = shown.filter((m) => m.era === e.id);
            if (!ms.length) return null;
            return (
              <div key={e.id} className="space-y-2">
                <H3>
                  {e.label} <span className="text-sm font-normal text-faint">{ms.length}</span>
                </H3>
                {ms.map((m) => (
                  <MiracleCard key={m.id} m={m} open={open.has(m.id)} onToggle={() => toggle(m.id)} />
                ))}
              </div>
            );
          })}
          {!shown.length && <p className="text-sm text-muted">Nothing matches all three filters.</p>}
        </Section>

        <Section id="gospels" title="Jesus' miracles in the four Gospels">
          <p className="text-muted">
            {byJesus} miracles done by Jesus himself (counting the transfiguration), plus {jesus.length - byJesus} rows for what God did at the cross, the
            resurrection and the ascension: {jesus.length} rows. The two signs at his birth (the conception and Zacharias) are on the list above but not here.
            Tap a name to open its card; tap a reference to read it.
          </p>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-faint">
                  <th className="p-2 font-semibold">Miracle</th>
                  {GOSPEL_COLS.map(([k, name]) => (
                    <th key={k} className="p-2 font-semibold">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jesus.map((m) => (
                  <tr key={m.id} className="border-b border-line last:border-0">
                    <td className="p-2">
                      <button type="button" onClick={() => jumpTo(m.id)} className="text-left text-ink hover:text-accent">
                        {m.n}
                      </button>
                    </td>
                    {GOSPEL_COLS.map(([k]) => (
                      <td key={k} className="p-2">
                        {m.gospels?.[k] ? <GospelRefs r={m.gospels[k]!} /> : <span className="text-faint">·</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-faint">
            In all four Gospels: {inAll4.map((m) => m.n.toLowerCase()).join(", ")}. Of these, the feeding is the only miracle of Jesus&rsquo; ministry told in
            full in all four: for the servant&rsquo;s ear all four tell of the wound but only Luke tells of the healing, and the resurrection is God&rsquo;s act
            rather than one of his works. {jesus.filter((m) => Object.keys(m.gospels ?? {}).length === 1).length} rows are in only one Gospel.
          </p>
        </Section>

        <Section id="john" title="John's seven signs">
          <ol className="space-y-2">
            {JOHN_SIGNS.map((m) => (
              <li key={m.id} className="flex gap-3 rounded-xl border border-line bg-panel p-3">
                <span className="font-serif text-2xl font-semibold text-accent">{m.john}</span>
                <span className="text-sm">
                  <button type="button" onClick={() => jumpTo(m.id)} className="text-left font-semibold text-ink hover:text-accent">
                    {m.n}
                  </button>{" "}
                  <RefLink r={m.refs[0]} />
                  <span className="block text-muted"><RefText text={m.t} /></span>
                </span>
              </li>
            ))}
          </ol>
          <Lines lines={JOHN_NOTE} />
        </Section>

        <Section id="words" title="Hebrew and Greek words" intro="Tap a Strong's number to follow the word through the whole Bible in Word journeys. Counts are from the site's interlinear data.">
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
                  {w.count ? ` · about ${w.count} times` : ""}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
          <H3>Arabic, for comparison</H3>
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

        <Section id="purpose" title="What miracles are for, in the text">
          <ul className="space-y-2">
            {PURPOSES.map((p) => (
              <li key={p.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={p.t} />
                  <Refs refs={p.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="refused" title="Signs refused, and false signs">
          <H3>Signs that were asked for and refused</H3>
          <ul className="space-y-2">
            {REFUSED.map((p) => (
              <li key={p.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={p.t} />
                  <Refs refs={p.refs} />
                </p>
              </li>
            ))}
          </ul>
          <H3>False signs and counterfeit wonders</H3>
          <ul className="space-y-2">
            {FALSE_SIGNS.map((p) => (
              <li key={p.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={p.t} />
                  <Refs refs={p.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="places" title="Disputed places and details">
          <Lines lines={PLACE_NOTES} />
        </Section>

        <Section id="traditions" title="How traditions read miracles" intro="Brief and attributed; none is ranked above another.">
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
            Bible text: King James Version, checked against the site&rsquo;s own copy. Qur&rsquo;an references: Pickthall&rsquo;s translation. Places: OpenBible.info
            (CC BY 4.0), as on Time and place; many identifications are uncertain. Hebrew and Greek words and counts: STEP Bible interlinear data (TAHOT and
            TAGNT, Tyndale House, CC BY 4.0) with Strong&rsquo;s numbers. What counts as one miracle is this page&rsquo;s own choice. Views are attributed to the
            traditions and writers that hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
