"use client";
/**
 * Rise and fall of kingdoms (private lab, my brother, Nov 30): the kingdoms and empires that touch the Bible's story on
 * one timeline (bars over time, overlaps visible, tap for the profile), a "Who ruled the land of Israel when?" strip,
 * each kingdom's profile (dates, capitals, rulers, rough reach on the Time and place map, role in the Bible with verse
 * links, inventions, impact, why it fell, key finds), then Daniel's kingdoms, prophets speaking to empires, and exile
 * and return. Data: src/lib/kingdoms.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { project, type IndexPlace, type MapOutline } from "@/lib/time-and-place";
import { POWERS } from "@/lib/time-and-place-eras";
import {
  DANIEL,
  EXILE,
  ISRAEL_RULE,
  KINGDOMS,
  PROPHETS,
  REGION_LABEL,
  TIMELINE_END,
  TIMELINE_START,
  refHref,
  refLabel,
  type Kingdom,
  type Line,
  type Pt,
  type Ref,
  type Region,
  parseRef,
} from "@/lib/kingdoms";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { MapView, fitBox, loadJson, type Box, type MapApi, type MapDot, type MapRegion } from "./time-and-place-map";
import { LabTopBar } from "./lab-top-bar";

const BY_ID = new Map(KINGDOMS.map((k) => [k.id, k]));

/** "1200 BCE", "70 CE". */
const yr = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`);
/** "c. 1550–1150 BCE", "37 BCE–6 CE". */
function range([a, b]: [number, number]) {
  if (a < 0 && b <= 0) return `${-a}–${-b} BCE`;
  if (a >= 0) return `${a}–${b} CE`;
  return `${yr(a)}–${yr(b)}`;
}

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
        <Fragment key={r}>
          {i > 0 && "; "}
          <RefLink r={r} />
        </Fragment>
      ))}
      )
    </span>
  );
}

function Lines({ lines }: { lines: Line[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-ink">
      {lines.map((l, i) => (
        <li key={i}>
          <RefText text={l.t} />
          <Refs refs={l.refs} />
        </li>
      ))}
    </ul>
  );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

function Chip({ id, pick, on }: { id: string; pick: (id: string) => void; on?: boolean }) {
  const k = BY_ID.get(id);
  if (!k) return null;
  return (
    <button
      type="button"
      onClick={() => pick(id)}
      className={`rounded-full border px-2.5 py-0.5 text-xs ${on ? "border-accent bg-accent text-accent-ink" : "border-line bg-raised text-ink hover:border-accent"}`}
    >
      {k.name}
    </button>
  );
}

const onKey = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};

/* ---------------- the timeline ---------------- */

const PRESETS: { id: string; label: string; span: [number, number]; width: number; tick: number }[] = [
  { id: "all", label: "Whole span", span: [TIMELINE_START, TIMELINE_END], width: 980, tick: 500 },
  { id: "iron", label: "From 1250 BCE", span: [-1250, TIMELINE_END], width: 900, tick: 100 },
  { id: "late", label: "From 650 BCE", span: [-650, TIMELINE_END], width: 780, tick: 50 },
];

/** Turning points marked on the timeline. */
const MARKS: { y: number; t: string }[] = [
  { y: -722, t: "Samaria falls to Assyria" },
  { y: -586, t: "Jerusalem falls to Babylon" },
  { y: -539, t: "Cyrus takes Babylon" },
  { y: -332, t: "Alexander takes the Levant" },
  { y: -63, t: "Pompey takes Jerusalem" },
  { y: 70, t: "Rome destroys the temple" },
];

const ROW = 24;
const TOP = 30;
const PAD = 10;

function Timeline({ sel, pick }: { sel: string; pick: (id: string) => void }) {
  const [pi, setPi] = useState(1);
  const pre = PRESETS[pi];
  const [y0, y1] = pre.span;
  const W = pre.width;
  const x = (y: number) => PAD + ((Math.max(y0, Math.min(y1, y)) - y0) / (y1 - y0)) * (W - 2 * PAD);
  const rows = useMemo(
    () =>
      KINGDOMS.filter((k) => k.span[1] > y0 && k.span[0] < y1)
        .slice()
        .sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1]),
    [y0, y1],
  );
  const H = TOP + rows.length * ROW + 8;
  const ticks: number[] = [];
  for (let t = Math.ceil(y0 / pre.tick) * pre.tick; t <= y1; t += pre.tick) ticks.push(t);
  const marks = pi === 0 ? [] : MARKS.filter((m) => m.y >= y0 && m.y <= y1);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Timeline range">
        {PRESETS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPi(i)}
            aria-pressed={i === pi}
            className={`rounded-full border px-3 py-1 text-sm ${i === pi ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:border-accent"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kingdoms over time" className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={TOP - 6} y2={H} className="stroke-line" strokeWidth={1} />
              <text x={x(t)} y={14} textAnchor="middle" className="fill-faint" fontSize={10}>
                {t === 0 ? "1 CE" : t < 0 ? `${-t} BCE` : `${t} CE`}
              </text>
            </g>
          ))}
          {marks.map((m) => (
            <g key={m.y}>
              <title>{`${yr(m.y)}: ${m.t}`}</title>
              <line x1={x(m.y)} x2={x(m.y)} y1={TOP - 4} y2={H} className="stroke-accent" strokeWidth={1} strokeDasharray="3 3" />
              <text x={x(m.y)} y={26} textAnchor="middle" className="fill-accent" fontSize={9} fontWeight={600}>
                {Math.abs(m.y)}
              </text>
            </g>
          ))}
          {rows.map((k, i) => {
            const ya = TOP + i * ROW + 5;
            const xa = x(k.span[0]);
            const xb = Math.max(x(k.span[1]), xa + 3);
            const on = k.id === sel;
            const own = k.region === "israel";
            const cut = k.span[1] > y1;
            const label = cut && k.after ? `${k.name} (${k.after})` : k.name;
            const tw = label.length * 6.2;
            const inside = xb - xa > tw + 10;
            const after = !inside && xb + 5 + tw < W - 2;
            const tx = inside ? xa + 5 : after ? xb + 5 : xa - 5;
            const anchor = inside || after ? "start" : "end";
            return (
              <g
                key={k.id}
                role="button"
                tabIndex={0}
                aria-label={`${k.name}, ${k.dates}`}
                aria-pressed={on}
                onClick={() => pick(k.id)}
                onKeyDown={onKey(() => pick(k.id))}
                className="cursor-pointer outline-none"
              >
                <title>{`${k.name}: ${k.dates}`}</title>
                <rect x={0} y={ya - 4} width={W} height={ROW} fill="transparent" />
                <rect
                  x={xa}
                  y={ya}
                  width={xb - xa}
                  height={14}
                  rx={4}
                  className={on ? "fill-accent stroke-accent" : own ? "fill-accent-soft stroke-accent" : "fill-raised stroke-muted"}
                  strokeWidth={1}
                />
                {cut && <path d={`M${xb - 1} ${ya + 1}l6 6l-6 6z`} className={on ? "fill-accent" : "fill-muted"} />}
                <text x={tx} y={ya + 11} textAnchor={anchor} fontSize={11} fontWeight={on ? 700 : 500} className={on && inside ? "fill-accent-ink" : "fill-ink"}>
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-faint">
        Tap a bar for its profile. Bars run from rise to fall (usual scholarly dates, all approximate before c. 900 BCE). Israel&apos;s own kingdoms are
        tinted.
        {marks.length > 0 && <> Dashed lines: {marks.map((m) => `${yr(m.y)}, ${m.t.toLowerCase()}`).join("; ")}.</>}
      </p>
    </div>
  );
}

/* ---------------- who ruled the land of Israel ---------------- */

function RuleStrip({ sel, pick }: { sel: string; pick: (id: string) => void }) {
  const y0 = -2000;
  const y1 = 135;
  const W = 1000;
  const x = (y: number) => 6 + ((y - y0) / (y1 - y0)) * (W - 12);
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
        <svg width={W} height={70} viewBox={`0 0 ${W} 70`} role="img" aria-label="Who ruled the land of Israel, 2000 BCE to 135 CE" className="block">
          {ISRAEL_RULE.map((r, i) => {
            const xa = x(r.span[0]);
            const w = Math.max(2, x(r.span[1]) - xa);
            const on = r.id === sel;
            const fits = w > r.who.length * 6 + 6;
            return (
              <g key={i} role="button" tabIndex={0} onClick={() => pick(r.id)} onKeyDown={onKey(() => pick(r.id))} className="cursor-pointer outline-none">
                <title>{`${range(r.span)}: ${r.who}. ${r.note}`}</title>
                <rect
                  x={xa}
                  y={10}
                  width={w}
                  height={26}
                  className={on ? "fill-accent stroke-paper" : i % 2 ? "fill-raised stroke-paper" : "fill-accent-soft stroke-paper"}
                  strokeWidth={1}
                />
                {fits && (
                  <text x={xa + w / 2} y={27} textAnchor="middle" fontSize={10} fontWeight={600} className={on ? "fill-accent-ink" : "fill-ink"}>
                    {r.who}
                  </text>
                )}
              </g>
            );
          })}
          {[-2000, -1500, -1000, -500, 1].map((t) => (
            <text key={t} x={x(t)} y={54} textAnchor={t === -2000 ? "start" : "middle"} fontSize={10} className="fill-faint">
              {t < 0 ? `${-t} BCE` : "1 CE"}
            </text>
          ))}
        </svg>
      </div>
      <ol className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {ISRAEL_RULE.map((r, i) => (
          <li key={i}>
            <button type="button" onClick={() => pick(r.id)} className="flex w-full gap-3 px-4 py-2 text-left hover:bg-raised">
              <span className="w-32 shrink-0 text-sm text-muted">c. {range(r.span)}</span>
              <span className="text-sm">
                <span className={`font-semibold ${r.id === sel ? "text-accent" : "text-ink"}`}>{r.who}</span>
                <span className="text-muted">: {r.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------- a kingdom's reach on the map ---------------- */

const centre = (pts: Pt[]): Pt => {
  let a = 0;
  let b = 0;
  for (const [lon, lat] of pts) {
    a += lon;
    b += lat;
  }
  return [a / pts.length, b / pts.length];
};
const pathOf = (pts: Pt[]) => pts.map(([lon, lat], k) => `${k ? "L" : "M"}${project(lon, lat).join(" ")}`).join("") + "Z";

function ReachMap({ k, outline, index }: { k: Kingdom; outline: MapOutline | null; index: Map<string, IndexPlace> }) {
  const [pickedAt, setPickedAt] = useState<{ k: string; id: string } | null>(null);
  const picked = pickedAt && pickedAt.k === k.id ? pickedAt.id : null;
  const setPicked = (id: string) => setPickedAt({ k: k.id, id });
  const api = useRef<MapApi | null>(null);

  const regions: MapRegion[] = useMemo(() => {
    const out: MapRegion[] = [];
    (k.reach.powers ?? []).forEach((id) => {
      const pw = POWERS[id];
      const [lx, ly] = project(pw.label[0], pw.label[1]);
      out.push({ id: `p-${id}`, d: pathOf(pw.shape), label: pw.name, sub: `${pw.when} (approximate)`, lx, ly, tone: 1 });
    });
    (k.reach.shapes ?? []).forEach((s, i) => {
      const [lx, ly] = project(...centre(s.pts));
      out.push({ id: `s-${i}`, d: pathOf(s.pts), label: s.label, sub: `${k.reach.when} (approximate)`, lx, ly, tone: 0 });
    });
    return out;
  }, [k]);

  const dots: MapDot[] = useMemo(
    () =>
      k.capitals.flatMap((c, i) => {
        const p = c.place ? index.get(c.place) : undefined;
        if (p && p.x !== undefined && p.y !== undefined) return [{ id: `c${i}`, n: c.n, x: p.x, y: p.y, c: p.c, a: p.a }];
        if (c.geo) {
          const [px, py] = project(c.geo[0], c.geo[1]);
          return [{ id: `c${i}`, n: c.n, x: px, y: py, c: 2 }];
        }
        return [];
      }),
    [k, index],
  );

  const box: Box = useMemo(() => {
    const pts: { x: number; y: number }[] = dots.map((d) => ({ x: d.x, y: d.y }));
    for (const id of k.reach.powers ?? []) for (const [lon, lat] of POWERS[id].shape) pts.push({ x: project(lon, lat)[0], y: project(lon, lat)[1] });
    for (const s of k.reach.shapes ?? []) for (const [lon, lat] of s.pts) pts.push({ x: project(lon, lat)[0], y: project(lon, lat)[1] });
    return fitBox(pts, 260);
  }, [k, dots]);
  const [first] = useState(box);

  useEffect(() => {
    api.current?.flyTo(box);
  }, [box]);

  const pc = picked ? k.capitals[Number(picked.slice(1))] : null;

  return (
    <div className="space-y-2">
      <MapView
        outline={outline}
        initial={first}
        home={box}
        homeLabel={k.name}
        dots={dots}
        picked={picked}
        pick={setPicked}
        regions={regions}
        controlRef={api}
        label={`${k.name}: rough reach and capitals`}
      />
      <p className="text-xs text-faint">
        {pc ? (
          <span className="text-ink">
            {pc.n}
            {pc.note ? `: ${pc.note}` : ""}.{" "}
          </span>
        ) : null}
        Shaded: {k.reach.when}. The shapes are rough sketches of reach, not borders (approximate).
        {k.reach.note ? ` ${k.reach.note}` : ""}
      </p>
    </div>
  );
}

/* ---------------- a kingdom's profile ---------------- */

function Profile({ k, outline, index, pick }: { k: Kingdom; outline: MapOutline | null; index: Map<string, IndexPlace>; pick: (id: string) => void }) {
  const i = KINGDOMS.indexOf(k);
  const prev = KINGDOMS[i - 1];
  const next = KINGDOMS[i + 1];
  const h = (t: string) => <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">{t}</h4>;
  return (
    <article className="space-y-4 rounded-2xl border border-line bg-panel p-4">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">{REGION_LABEL[k.region]}</p>
        <h3 className="font-serif text-2xl font-semibold text-ink">{k.name}</h3>
        {k.also && <p className="text-sm text-muted">{k.also}</p>}
        <p className="text-ink">{k.short}</p>
      </header>

      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="font-semibold text-muted">Rise and fall</dt>
        <dd className="text-ink">{k.dates}</dd>
        <dt className="font-semibold text-muted">Capitals</dt>
        <dd className="text-ink">
          {k.capitals.map((c, j) => (
            <Fragment key={c.n}>
              {j > 0 && "; "}
              {c.n}
              {c.note && <span className="text-muted"> (<RefText text={c.note} />)</span>}
            </Fragment>
          ))}
        </dd>
      </dl>

      {k.tradition && <p className="rounded-xl border border-line bg-raised p-3 text-sm text-ink">{k.tradition}</p>}

      <ReachMap k={k} outline={outline} index={index} />

      <div className="space-y-2">
        {h("Key rulers")}
        <ul className="space-y-1 text-sm">
          {k.rulers.map((r) => (
            <li key={r.n} className="text-ink">
              <span className="font-semibold">{r.n}</span>
              {r.years && <span className="text-muted">, {r.years}</span>}
              {r.note && <span className="text-muted">: <RefText text={r.note} /></span>}
              <Refs refs={r.refs} />
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        {h("In the Bible's story")}
        <Lines lines={k.role} />
      </div>

      <div className="space-y-2">
        {h("Inventions and contributions")}
        <Lines lines={k.contributions} />
      </div>

      <div className="space-y-2">
        {h("Historical impact")}
        <p className="text-ink">{k.impact}</p>
      </div>

      <div className="space-y-2">
        {h("Why it fell")}
        <p className="text-ink">{k.fall}</p>
      </div>

      <div className="space-y-2">
        {h("Key evidence")}
        <ul className="space-y-1.5 text-sm">
          {k.evidence.map((e) => (
            <li key={e.n} className="text-ink">
              <span className="font-semibold">{e.n}</span>: <RefText text={e.t} />
              <Refs refs={e.refs} />
            </li>
          ))}
        </ul>
      </div>

      <nav className="flex justify-between gap-2 border-t border-line pt-3 text-sm">
        {prev ? (
          <button type="button" onClick={() => pick(prev.id)} className="text-left text-accent hover:underline">
            ← {prev.name}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" onClick={() => pick(next.id)} className="text-right text-accent hover:underline">
            {next.name} →
          </button>
        )}
      </nav>
    </article>
  );
}

/* ---------------- the page ---------------- */

const REGIONS: Region[] = ["israel", "levant", "nile", "mesopotamia", "anatolia", "iran", "west", "arabia"];

export function KingdomsView() {
  const [sel, setSel] = useState("assyria");
  const [jump, setJump] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);
  const [outline, setOutline] = useState<MapOutline | null>(null);
  const [places, setPlaces] = useState<IndexPlace[] | null>(null);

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

  // Links from other lab pages (#prophets, #daniel, #exile): the gate mounts this view after load, so the browser's own
  // jump to the hash has already passed. Scroll to the section once it is on the page.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    const raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (jump) profileRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [jump]);

  const pick = (id: string) => {
    if (!BY_ID.has(id)) return;
    setSel(id);
    setJump((n) => n + 1);
  };
  const k = BY_ID.get(sel) ?? KINGDOMS[0];

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Rise and fall of kingdoms</h1>
          <p className="text-muted">
            The kingdoms and empires that touch the Bible&apos;s story, from Sumer to Rome: when they rose and fell, how far they reached, what they built and
            invented, the part they play in Scripture, and what archaeology has found. Dates are the usual scholarly ones, given as rough ranges; where
            readers disagree, the views are named.
          </p>
          <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {[
              ["timeline", "Timeline"],
              ["who-ruled", "Who ruled Israel's land"],
              ["kingdom", "Profiles"],
              ["daniel", "Daniel's kingdoms"],
              ["prophets", "Prophets and empires"],
              ["exile", "Exile and return"],
              ["notes", "Notes"],
            ].map(([id, t]) => (
              <a key={id} href={`#${id}`} className="text-accent hover:underline">
                {t}
              </a>
            ))}
          </nav>
        </header>

        <Section id="timeline" title="Kingdoms over time" intro="Each bar is a kingdom, from its rise to its fall. Where bars overlap, those powers were alive at the same time.">
          <Timeline sel={sel} pick={pick} />
        </Section>

        <Section
          id="who-ruled"
          title="Who ruled the land of Israel when?"
          intro="The same small strip of land, under one power after another. Tap a stretch to open that kingdom."
        >
          <RuleStrip sel={sel} pick={pick} />
        </Section>

        <div ref={profileRef} id="kingdom" className="scroll-mt-16 space-y-3">
          <h2 className="font-serif text-2xl font-semibold text-ink">Profiles</h2>
          <div className="space-y-2">
            {REGIONS.map((r) => (
              <div key={r} className="flex flex-wrap items-center gap-1.5">
                <span className="w-full text-xs text-faint sm:w-40">{REGION_LABEL[r]}</span>
                {KINGDOMS.filter((x) => x.region === r).map((x) => (
                  <Chip key={x.id} id={x.id} pick={pick} on={x.id === sel} />
                ))}
              </div>
            ))}
          </div>
          <Profile k={k} outline={outline} index={index} pick={pick} />
        </div>

        <Section id="daniel" title="Daniel's kingdoms" intro={<><RefText text={DANIEL.intro} /> <Refs refs={DANIEL.introRefs} /></>}>
          <ol className="space-y-2">
            {DANIEL.rows.map((r) => (
              <li key={r.n} className="rounded-2xl border border-line bg-panel p-3">
                <p className="text-ink">
                  <span className="font-semibold">{r.n}.</span> {r.statue} <span className="text-muted">(Daniel 2)</span> · {r.beast}{" "}
                  <span className="text-muted">(Daniel 7)</span>
                </p>
                <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  <p className="rounded-xl bg-raised px-3 py-1.5 text-ink">
                    <span className="text-muted">Traditional: </span>
                    {r.traditional}
                  </p>
                  <p className="rounded-xl bg-raised px-3 py-1.5 text-ink">
                    <span className="text-muted">Critical: </span>
                    {r.critical}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            Read the passages: <Refs refs={DANIEL.passages} />
          </p>
          {DANIEL.views.map((v) => (
            <div key={v.who} className="space-y-1 rounded-2xl border border-line bg-panel p-4">
              <h3 className="font-semibold text-ink">{v.who}</h3>
              <p className="text-ink">
                <RefText text={v.t} />
                <Refs refs={v.refs} />
              </p>
            </div>
          ))}
          <p className="text-ink">
            <RefText text={DANIEL.note} />
            <Refs refs={DANIEL.pointRefs} />
          </p>
        </Section>

        <Section
          id="prophets"
          title="Prophets speaking to empires"
          intro="Israel's prophets didn't speak only to Israel. Whole sections of their books are addressed to the powers around them."
        >
          <ul className="space-y-2">
            {PROPHETS.map((p, i) => (
              <li key={i} className="space-y-1.5 rounded-2xl border border-line bg-panel p-3">
                <p className="text-ink">
                  <span className="font-semibold">{p.book}</span> <span className="text-muted">to {p.to}</span>
                  <Refs refs={p.refs} />
                </p>
                <p className="text-sm text-ink"><RefText text={p.t} /></p>
                <div className="flex flex-wrap gap-1.5">
                  {p.kingdoms.map((id) => (
                    <Chip key={id} id={id} pick={pick} on={id === sel} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="exile" title="Exile and return" intro="Deportations by Assyria and Babylon, the returns under Persia, and the later scattering under Rome.">
          <ol className="relative space-y-3 border-l-2 border-line pl-5">
            {EXILE.map((e, i) => (
              <li key={i} className="relative space-y-1">
                <span
                  className={`absolute -left-[1.72rem] top-1 inline-block h-3 w-3 rounded-full border-2 ${e.kind === "back" ? "border-accent bg-accent" : e.kind === "out" ? "border-muted bg-paper" : "border-line bg-raised"}`}
                  aria-hidden
                />
                <p className="text-sm">
                  <span className="font-semibold text-ink">{e.year}</span>{" "}
                  <span className="text-muted">{e.kind === "back" ? "· return and rebuilding" : e.kind === "out" ? "· taken away" : ""}</span>
                </p>
                <p className="text-ink">
                  <RefText text={e.t} />
                  <Refs refs={e.refs} />
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {e.kingdoms.map((id) => (
                    <Chip key={id} id={id} pick={pick} on={id === sel} />
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="notes" title="Notes on dates and sources">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>Dates before about 900 BCE carry real uncertainty (often decades). Mesopotamian dates use the usual &quot;middle chronology&quot;.</li>
            <li>From the 9th century BCE on, Assyrian and Babylonian records (fixed by an eclipse in 763 BCE) let historians date most kings to within a year or two.</li>
            <li>The Bible&apos;s own figures for the earliest periods (the patriarchs, the Exodus) can be read in more than one way, so those dates are given as debated.</li>
            <li>Map shapes are rough sketches of each kingdom&apos;s reach made for this page, not borders. Place positions: OpenBible.info (CC BY 4.0). Coastlines: Natural Earth.</li>
            <li>Verse links open the King James Version. Every reference here was checked against it.</li>
          </ul>
        </Section>
      </div>
    </main>
  );
}
