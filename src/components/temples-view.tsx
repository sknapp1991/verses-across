"use client";
/**
 * Tabernacle and Temples (private lab, my brother, Nov 30, hub 5b66eaa8): a tappable plan of the Tabernacle and the camp
 * around it, the builders, the Tabernacle's journey, Solomon's Temple with its own plan, Ezekiel's vision, the Second
 * Temple from Zerubbabel to Herod and 70 CE, the temple in the New Testament, a timeline, the priests (a tappable high
 * priest), the daily service, Judaism after 70, the key words and questions. Data: src/lib/temples.ts. Loaded only
 * behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  AFTER70,
  BUILDERS,
  CAMP,
  CUBIT_NOTE,
  DAILY,
  ERAS,
  EZEKIEL,
  GARMENTS,
  JOURNEY,
  NT,
  QUESTIONS,
  ROLES,
  SECOND,
  SOLOMON,
  SOLOMON_ITEMS,
  SOLOMON_SCHOLARS,
  TABERNACLE,
  TIMELINE,
  TIMELINE_NOTE,
  WORDS,
  metres,
  parseRef,
  refHref,
  refLabel,
  type Dim,
  type Item,
  type LabLink,
  type Line,
  type Moment,
  type Ref,
  type Row,
  type View,
} from "@/lib/temples";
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

function LabLinks({ links }: { links?: LabLink[] }) {
  if (!links?.length) return null;
  return (
    <p className="flex flex-wrap gap-2 pt-1 text-xs">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="rounded-full border border-line bg-panel px-2.5 py-0.5 text-accent hover:bg-raised">
          {l.label} →
        </Link>
      ))}
    </p>
  );
}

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
          <LabLinks links={r.links} />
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
            {m.when && <span className="text-xs text-faint">{m.when}</span>}
            {m.ref && (
              <span className="text-sm">
                <RefLink r={m.ref} />
              </span>
            )}
          </p>
          <p className="text-sm text-muted">
            <RefText text={m.t} />
            <Refs refs={m.more} />
          </p>
          <LabLinks links={m.links} />
        </li>
      ))}
    </ol>
  );
}

/* ---------------- an item's details (plans and the high priest) ---------------- */


function DimRow({ d }: { d: Dim }) {
  return (
    <li>
      <span className="font-semibold text-ink"><RefText text={d.what} />:</span> <span className="font-serif">&ldquo;{d.kjv}&rdquo;</span>
      {d.ref && (
        <span className="text-sm">
          {" "}
          (<RefLink r={d.ref} />)
        </span>
      )}
      {d.cubits !== undefined && (
        <span className="text-muted">
          {" "}
          = {d.cubits} {d.cubits === 1 ? "cubit" : "cubits"}, about {metres(d.cubits)} m
        </span>
      )}
    </li>
  );
}

function ItemDetail({ item, traditionsTitle = "How traditions read it" }: { item: Item; traditionsTitle?: string }) {
  return (
    <div className="space-y-4 rounded-2xl border border-line bg-panel p-4" aria-live="polite">
      <div>
        <h3 className="font-serif text-xl font-semibold text-ink">{item.name}</h3>
        {item.hebrew && <p className="text-sm text-faint">{item.hebrew}</p>}
      </div>
      <KeyVerse r={item.keyVerse} />
      {(item.dims.length > 0 || item.dimNote) && (
        <Field label="Measurements, as the KJV gives them">
          {item.dims.length > 0 && <ul className="space-y-1">{item.dims.map((d) => <DimRow key={d.what + d.kjv} d={d} />)}</ul>}
          {item.dimNote && <p className="mt-1 text-muted">{item.dimNote}</p>}
        </Field>
      )}
      <Field label="Materials">
        <p>{item.materials}</p>
      </Field>
      <Field label="What it was for">
        <p>
          <LineText l={item.purpose} />
        </p>
      </Field>
      <Field label="Key passages">
        <p>
          {item.verses.map((r, i) => (
            <span key={r}>
              {i > 0 && "; "}
              <RefLink r={r} />
            </span>
          ))}
        </p>
      </Field>
      {item.views.length > 0 && (
        <div className="rounded-xl bg-raised p-3">
          <Views title={traditionsTitle} views={item.views} />
        </div>
      )}
      <LabLinks links={item.links} />
    </div>
  );
}

/** Buttons for every item, under a plan: the same choices as tapping the drawing, and easier on a small screen. */
function Chips({ items, sel, pick }: { items: Item[]; sel: string; pick: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => pick(it.id)}
          aria-pressed={it.id === sel}
          className={`rounded-full border px-2.5 py-1 text-xs ${it.id === sel ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
        >
          {it.name}
        </button>
      ))}
    </div>
  );
}

/** A tappable part of a drawing. */
function Hit({ id, label, pick, children }: { id: string; label: string; pick: (id: string) => void; children: ReactNode }) {
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      pick(id);
    }
  };
  return (
    <g role="button" tabIndex={0} aria-label={label} className="cursor-pointer" onClick={() => pick(id)} onKeyDown={onKey}>
      {children}
    </g>
  );
}

const on = (sel: string, id: string) => (sel === id ? "fill-accent-soft stroke-accent" : "fill-raised stroke-line");
const onGold = (sel: string, id: string) => (sel === id ? "fill-accent stroke-accent" : "fill-accent-soft stroke-accent");

/* ---------------- the Tabernacle plan ---------------- */

const S = 6; // px per cubit
const M = 24; // margin
const X = (c: number) => M + c * S;
const Y = (c: number) => M + c * S;

function TabernaclePlan() {
  const [sel, setSel] = useState("ark");
  const item = TABERNACLE.find((i) => i.id === sel) ?? TABERNACLE[0];
  const name = (id: string) => TABERNACLE.find((i) => i.id === id)?.name ?? id;
  return (
    <div className="space-y-3">
      <figure className="space-y-2 rounded-2xl border border-line bg-panel p-2">
        <svg viewBox="0 0 650 372" className="block w-full" role="group" aria-label="Top-down plan of the Tabernacle and its court. West is left, east is right.">
          <Hit id="court" label={name("court")} pick={setSel}>
            <rect x={X(0)} y={Y(0)} width={100 * S} height={50 * S} className={sel === "court" ? "fill-accent-soft stroke-accent" : "fill-paper stroke-line"} strokeWidth={2} />
          </Hit>
          <Hit id="gate" label={name("gate")} pick={setSel}>
            <rect x={X(99)} y={Y(15)} width={2 * S} height={20 * S} className={onGold(sel, "gate")} strokeWidth={1.5} />
          </Hit>
          <Hit id="altar" label={name("altar")} pick={setSel}>
            <rect x={X(67.5)} y={Y(22.5)} width={5 * S} height={5 * S} className={on(sel, "altar")} strokeWidth={2} />
            <text x={X(70)} y={Y(30)} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              altar
            </text>
          </Hit>
          <Hit id="laver" label={name("laver")} pick={setSel}>
            <circle cx={X(58)} cy={Y(25)} r={1.6 * S} className={on(sel, "laver")} strokeWidth={2} />
            <text x={X(58)} y={Y(29)} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              laver
            </text>
          </Hit>
          <Hit id="holiest" label={name("holiest")} pick={setSel}>
            <rect x={X(20)} y={Y(20)} width={10 * S} height={10 * S} className={on(sel, "holiest")} strokeWidth={2} />
            <text x={X(25)} y={Y(29.3)} textAnchor="middle" className="fill-muted" style={{ fontSize: 8 }}>
              Most Holy
            </text>
          </Hit>
          <Hit id="holy" label={name("holy")} pick={setSel}>
            <rect x={X(30)} y={Y(20)} width={20 * S} height={10 * S} className={on(sel, "holy")} strokeWidth={2} />
            <text x={X(40)} y={Y(29.3)} textAnchor="middle" className="fill-muted" style={{ fontSize: 8 }}>
              Holy Place
            </text>
          </Hit>
          <Hit id="veil" label={name("veil")} pick={setSel}>
            <rect x={X(29.4)} y={Y(20)} width={1.2 * S} height={10 * S} className={onGold(sel, "veil")} strokeWidth={1} />
          </Hit>
          <Hit id="tent" label={name("tent")} pick={setSel}>
            <rect x={X(49.4)} y={Y(20)} width={1.2 * S} height={10 * S} className={onGold(sel, "tent")} strokeWidth={1} />
            <rect x={X(20)} y={Y(19)} width={30 * S} height={1 * S} className={sel === "tent" ? "fill-accent stroke-accent" : "fill-line stroke-line"} strokeWidth={0.5} />
            <rect x={X(20)} y={Y(30)} width={30 * S} height={1 * S} className={sel === "tent" ? "fill-accent stroke-accent" : "fill-line stroke-line"} strokeWidth={0.5} />
          </Hit>
          {/* the Holy Place's furniture, drawn twice its scale so it can be tapped */}
          <Hit id="table" label={name("table")} pick={setSel}>
            <rect x={X(38)} y={Y(21)} width={4 * S} height={2 * S} className={onGold(sel, "table")} strokeWidth={1.5} />
          </Hit>
          <Hit id="lampstand" label={name("lampstand")} pick={setSel}>
            <rect x={X(37.5)} y={Y(25.6)} width={5 * S} height={2.6 * S} fill="none" pointerEvents="all" />
            <path
              d={`M ${X(38)} ${Y(26)} Q ${X(40)} ${Y(28.4)} ${X(42)} ${Y(26)} M ${X(38.7)} ${Y(26)} Q ${X(40)} ${Y(27.6)} ${X(41.3)} ${Y(26)} M ${X(39.35)} ${Y(26)} Q ${X(40)} ${Y(26.9)} ${X(40.65)} ${Y(26)} M ${X(40)} ${Y(26)} L ${X(40)} ${Y(28)}`}
              className={sel === "lampstand" ? "fill-none stroke-accent" : "fill-none stroke-muted"}
              strokeWidth={1.6}
            />
          </Hit>
          <Hit id="incense" label={name("incense")} pick={setSel}>
            <rect x={X(31.6)} y={Y(24)} width={2 * S} height={2 * S} className={onGold(sel, "incense")} strokeWidth={1.5} />
          </Hit>
          <Hit id="ark" label={name("ark")} pick={setSel}>
            <rect x={X(22.5)} y={Y(24.2)} width={5 * S} height={3 * S} className={onGold(sel, "ark")} strokeWidth={1.5} />
          </Hit>
          <Hit id="mercy" label={name("mercy")} pick={setSel}>
            <rect x={X(22)} y={Y(21.4)} width={6 * S} height={2.6 * S} fill="none" pointerEvents="all" />
            <path
              d={`M ${X(25)} ${Y(23.8)} Q ${X(23.4)} ${Y(21.6)} ${X(22.4)} ${Y(23.6)} M ${X(25)} ${Y(23.8)} Q ${X(26.6)} ${Y(21.6)} ${X(27.6)} ${Y(23.6)}`}
              className={sel === "mercy" ? "fill-none stroke-accent" : "fill-none stroke-muted"}
              strokeWidth={1.8}
            />
          </Hit>
          {/* compass and scale */}
          <text x={X(0)} y={14} className="fill-faint" style={{ fontSize: 10 }}>
            North ↑
          </text>
          <text x={X(100)} y={14} textAnchor="end" className="fill-faint" style={{ fontSize: 10 }}>
            East (the gate) →
          </text>
          <line x1={X(0)} x2={X(10)} y1={Y(50) + 14} y2={Y(50) + 14} className="stroke-muted" strokeWidth={2} />
          <text x={X(11)} y={Y(50) + 17} className="fill-faint" style={{ fontSize: 10 }}>
            10 cubits (about {metres(10)} m)
          </text>
        </svg>
        <figcaption className="px-2 pb-1 text-sm text-muted">
          Tap any part. The court, tent and altar are to scale; the furniture inside is drawn twice its size so it can be tapped. Where the tent stood inside the court
          is not given in Exodus: the usual reconstruction (followed here) puts the Most Holy Place 20 cubits from the west end, with the ark at the centre of a 50-cubit square.
        </figcaption>
      </figure>
      <Chips items={TABERNACLE} sel={sel} pick={setSel} />
      <ItemDetail item={item} />
      <p className="text-xs text-faint">{CUBIT_NOTE}</p>
    </div>
  );
}

/* ---------------- the camp (Num 2-3) ---------------- */

function CampGroup({ side, x, y, w, h }: { side: string; x: number; y: number; w: number; h: number }) {
  const g = CAMP.sides.find((s) => s.side === side)!;
  return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx={10} className="fill-raised stroke-line" strokeWidth={1.5} />
        <text x={x + w / 2} y={y + 16} textAnchor="middle" className="fill-ink" style={{ fontSize: 11, fontWeight: 600 }}>
          {side}: {g.order}
        </text>
        {g.tribes.map(([t, n], i) => (
          <text key={t} x={x + w / 2} y={y + 32 + i * 14} textAnchor="middle" className="fill-muted" style={{ fontSize: 10 }}>
            {t} {n.toLocaleString("en-US")}
          </text>
        ))}
        <text x={x + w / 2} y={y + 32 + 3 * 14 + 2} textAnchor="middle" className="fill-ink" style={{ fontSize: 10, fontWeight: 600 }}>
          {g.total.toLocaleString("en-US")}
        </text>
      </g>
  );
}

function CampDiagram() {
  const lev = (side: string) => CAMP.levites.find((l) => l.side === side)!.who;
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-2">
      <svg viewBox="0 0 400 400" className="mx-auto block w-full max-w-md" role="img" aria-label="The camp of Israel around the Tabernacle: Judah east, Reuben south, Ephraim west, Dan north, with the Levites in an inner ring.">
        <CampGroup side="North" x={120} y={6} w={160} h={96} />
        <CampGroup side="South" x={120} y={298} w={160} h={96} />
        <CampGroup side="West" x={4} y={152} w={112} h={96} />
        <CampGroup side="East" x={284} y={152} w={112} h={96} />
        <rect x={130} y={112} width={140} height={176} rx={12} className="fill-paper stroke-line" strokeWidth={1} strokeDasharray="4 4" />
        <rect x={176} y={186} width={48} height={28} className="fill-accent-soft stroke-accent" strokeWidth={1.5} />
        <text x={200} y={204} textAnchor="middle" className="fill-ink" style={{ fontSize: 9 }}>
          Tabernacle
        </text>
        <text x={200} y={134} textAnchor="middle" className="fill-muted" style={{ fontSize: 10 }}>
          {lev("North")}
        </text>
        <text x={200} y={274} textAnchor="middle" className="fill-muted" style={{ fontSize: 10 }}>
          {lev("South")}
        </text>
        <text x={150} y={204} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
          {lev("West").replace("ites", "")}
        </text>
        <text x={248} y={196} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
          Moses,
        </text>
        <text x={248} y={208} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
          Aaron
        </text>
        <text x={248} y={220} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
          and sons
        </text>
      </svg>
      <figcaption className="px-2 pb-1 text-sm text-muted">
        <RefText text={CAMP.note} /> <Refs refs={CAMP.refs} /> The tribes: {CAMP.sides.map((s, i) => (
          <span key={s.side}>
            {i > 0 && "; "}
            <RefLink r={s.ref} />
          </span>
        ))}
        . The Levites: {CAMP.levites.map((l, i) => (
          <span key={l.side}>
            {i > 0 && "; "}
            <RefLink r={l.ref} />
          </span>
        ))}
        .
      </figcaption>
    </figure>
  );
}

/* ---------------- Solomon's Temple plan ---------------- */

const S2 = 5;
const SX = (c: number) => (c + 16) * S2;
const SY = (c: number) => (c + 18) * S2;

function SolomonPlan() {
  const [sel, setSel] = useState("oracle");
  const item = SOLOMON_ITEMS.find((i) => i.id === sel) ?? SOLOMON_ITEMS[0];
  const name = (id: string) => SOLOMON_ITEMS.find((i) => i.id === id)?.name ?? id;
  const lavers = [15, 23, 31, 39, 47];
  return (
    <div className="space-y-3">
      <figure className="space-y-2 rounded-2xl border border-line bg-panel p-2">
        <svg viewBox="0 0 620 320" className="block w-full" role="group" aria-label="Top-down plan of Solomon's Temple. West is left, east is right.">
          <Hit id="chambers" label={name("chambers")} pick={setSel}>
            <path
              d={`M ${SX(60)} ${SY(-6)} L ${SX(-6)} ${SY(-6)} L ${SX(-6)} ${SY(26)} L ${SX(60)} ${SY(26)} L ${SX(60)} ${SY(20)} L ${SX(0)} ${SY(20)} L ${SX(0)} ${SY(0)} L ${SX(60)} ${SY(0)} Z`}
              className={sel === "chambers" ? "fill-accent-soft stroke-accent" : "fill-paper stroke-line"}
              strokeWidth={1.5}
            />
          </Hit>
          <Hit id="oracle" label={name("oracle")} pick={setSel}>
            <rect x={SX(0)} y={SY(0)} width={20 * S2} height={20 * S2} className={on(sel, "oracle")} strokeWidth={2} />
            <text x={SX(10)} y={SY(18.4)} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              oracle
            </text>
          </Hit>
          <Hit id="hall" label={name("hall")} pick={setSel}>
            <rect x={SX(20)} y={SY(0)} width={40 * S2} height={20 * S2} className={on(sel, "hall")} strokeWidth={2} />
            <text x={SX(40)} y={SY(11)} textAnchor="middle" className="fill-muted" style={{ fontSize: 10 }}>
              main hall
            </text>
            {[24, 28, 32, 36, 40].map((x) => (
              <g key={x} className="pointer-events-none">
                <circle cx={SX(x + 4)} cy={SY(2.5)} r={2.5} className="fill-accent" />
                <circle cx={SX(x + 4)} cy={SY(17.5)} r={2.5} className="fill-accent" />
              </g>
            ))}
          </Hit>
          <Hit id="porch" label={name("porch")} pick={setSel}>
            <rect x={SX(60)} y={SY(0)} width={10 * S2} height={20 * S2} className={on(sel, "porch")} strokeWidth={2} />
            <text x={SX(65)} y={SY(11)} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              porch
            </text>
          </Hit>
          <Hit id="cherubim" label={name("cherubim")} pick={setSel}>
            <rect x={SX(6)} y={SY(0.5)} width={8 * S2} height={15 * S2} fill="none" pointerEvents="all" />
            <path
              d={`M ${SX(10)} ${SY(0.6)} L ${SX(10)} ${SY(19.4)} M ${SX(8)} ${SY(5)} L ${SX(12)} ${SY(5)} M ${SX(8)} ${SY(15)} L ${SX(12)} ${SY(15)}`}
              className={sel === "cherubim" ? "fill-none stroke-accent" : "fill-none stroke-muted"}
              strokeWidth={2.5}
            />
            <rect x={SX(8.75)} y={SY(9.25)} width={2.5 * S2} height={1.5 * S2} className="fill-accent stroke-accent" strokeWidth={1} />
          </Hit>
          <Hit id="pillars" label={name("pillars")} pick={setSel}>
            {[
              [4, "B"],
              [16, "J"],
            ].map(([y, l]) => (
              <g key={l}>
                <circle cx={SX(72)} cy={SY(y as number)} r={2.2 * S2} className={onGold(sel, "pillars")} strokeWidth={1.5} />
                <text x={SX(72)} y={SY(y as number) + 3.5} textAnchor="middle" className="fill-ink" style={{ fontSize: 10, fontWeight: 600 }}>
                  {l}
                </text>
              </g>
            ))}
          </Hit>
          <Hit id="brazen-altar" label={name("brazen-altar")} pick={setSel}>
            <rect x={SX(80)} y={SY(0)} width={20 * S2} height={20 * S2} className={on(sel, "brazen-altar")} strokeWidth={2} />
            <text x={SX(90)} y={SY(11)} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              bronze altar
            </text>
          </Hit>
          <Hit id="sea" label={name("sea")} pick={setSel}>
            <circle cx={SX(70)} cy={SY(36)} r={5 * S2} className={on(sel, "sea")} strokeWidth={2} />
            <text x={SX(70)} y={SY(36) + 3} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              sea
            </text>
          </Hit>
          <Hit id="lavers" label={name("lavers")} pick={setSel}>
            {lavers.map((x) => (
              <g key={x}>
                <rect x={SX(x)} y={SY(-13)} width={4 * S2} height={4 * S2} className={on(sel, "lavers")} strokeWidth={1.5} />
                <rect x={SX(x)} y={SY(31)} width={4 * S2} height={4 * S2} className={on(sel, "lavers")} strokeWidth={1.5} />
              </g>
            ))}
          </Hit>
          <text x={4} y={12} className="fill-faint" style={{ fontSize: 10 }}>
            North ↑
          </text>
          <text x={616} y={12} textAnchor="end" className="fill-faint" style={{ fontSize: 10 }}>
            East →
          </text>
          <line x1={SX(-6)} x2={SX(4)} y1={SY(42)} y2={SY(42)} className="stroke-muted" strokeWidth={2} />
          <text x={SX(5)} y={SY(42) + 3} className="fill-faint" style={{ fontSize: 10 }}>
            10 cubits
          </text>
        </svg>
        <figcaption className="px-2 pb-1 text-sm text-muted">
          Tap any part. The house, porch, oracle and altar are to scale from 1 Kings 6 and 2 Chronicles 4. The dots in the hall are the ten lampstands; J and B are
          Jachin and Boaz. The places of the lavers and the sea in the court are a reconstruction from &ldquo;five on the right side of the house, and five on the
          left&rdquo; and &ldquo;the sea on the right side of the house eastward over against the south&rdquo; (<RefLink r="1ki 7:39" />
          ); the court&rsquo;s size is not given.
        </figcaption>
      </figure>
      <Chips items={SOLOMON_ITEMS} sel={sel} pick={setSel} />
      <ItemDetail item={item} traditionsTitle="Notes and readings" />
    </div>
  );
}

/* ---------------- the high priest ---------------- */

function PriestFigure() {
  const [sel, setSel] = useState("breastplate");
  const item = GARMENTS.find((i) => i.id === sel) ?? GARMENTS[0];
  const name = (id: string) => GARMENTS.find((i) => i.id === id)?.name ?? id;
  const stones = [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => ({ r, c })));
  return (
    <div className="space-y-3">
      <figure className="space-y-2 rounded-2xl border border-line bg-panel p-2">
        <svg viewBox="0 0 220 380" className="mx-auto block w-full max-w-[260px]" role="group" aria-label="The high priest's garments. Tap a garment.">
          <Hit id="coat" label={name("coat")} pick={setSel}>
            <path d="M 80 92 L 140 92 L 168 362 L 52 362 Z" className={sel === "coat" ? "fill-accent-soft stroke-accent" : "fill-paper stroke-line"} strokeWidth={2} />
            <path d="M 80 96 L 40 190 L 54 196 L 86 130 Z M 140 96 L 180 190 L 166 196 L 134 130 Z" className={sel === "coat" ? "fill-accent-soft stroke-accent" : "fill-paper stroke-line"} strokeWidth={2} />
          </Hit>
          <Hit id="breeches" label={name("breeches")} pick={setSel}>
            <rect x={78} y={312} width={64} height={26} rx={4} className={sel === "breeches" ? "fill-accent-soft stroke-accent" : "fill-paper stroke-faint"} strokeWidth={1.5} strokeDasharray="4 3" />
          </Hit>
          <Hit id="robe" label={name("robe")} pick={setSel}>
            <path d="M 82 94 L 138 94 L 156 300 L 64 300 Z" className={on(sel, "robe")} strokeWidth={2} />
            {[72, 84, 96, 108, 120, 132, 144].map((x, i) => (
              <circle key={x} cx={x + 2} cy={300} r={3.2} className={i % 2 ? "fill-accent stroke-accent" : "fill-panel stroke-muted"} strokeWidth={1} />
            ))}
          </Hit>
          <Hit id="ephod" label={name("ephod")} pick={setSel}>
            <path d="M 86 100 L 134 100 L 140 228 L 80 228 Z" className={onGold(sel, "ephod")} strokeWidth={2} />
            <rect x={78} y={206} width={64} height={10} className={sel === "ephod" ? "fill-accent stroke-accent" : "fill-raised stroke-accent"} strokeWidth={1.5} />
          </Hit>
          <Hit id="breastplate" label={name("breastplate")} pick={setSel}>
            <rect x={90} y={122} width={40} height={52} rx={2} className={sel === "breastplate" ? "fill-accent stroke-accent" : "fill-panel stroke-accent"} strokeWidth={2} />
            {stones.map(({ r, c }) => (
              <circle key={`${r}${c}`} cx={98 + c * 12} cy={130 + r * 12} r={4} className="fill-raised stroke-muted" strokeWidth={1} />
            ))}
          </Hit>
          <Hit id="onyx" label={name("onyx")} pick={setSel}>
            <circle cx={90} cy={102} r={7} className={onGold(sel, "onyx")} strokeWidth={2} />
            <circle cx={130} cy={102} r={7} className={onGold(sel, "onyx")} strokeWidth={2} />
          </Hit>
          <circle cx={110} cy={66} r={20} className="fill-raised stroke-line pointer-events-none" strokeWidth={1.5} />
          <Hit id="mitre" label={name("mitre")} pick={setSel}>
            <path d="M 88 58 Q 88 28 110 26 Q 132 28 132 58 Z" className={on(sel, "mitre")} strokeWidth={2} />
            <rect x={100} y={46} width={20} height={8} rx={1} className="fill-accent stroke-accent" strokeWidth={1} />
          </Hit>
          <Hit id="linen" label={name("linen")} pick={setSel}>
            <rect x={160} y={330} width={56} height={40} rx={8} className={sel === "linen" ? "fill-accent-soft stroke-accent" : "fill-paper stroke-line"} strokeWidth={1.5} />
            <text x={188} y={347} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              Day of
            </text>
            <text x={188} y={359} textAnchor="middle" className="fill-muted" style={{ fontSize: 9 }}>
              Atonement
            </text>
          </Hit>
        </svg>
        <figcaption className="px-2 pb-1 text-sm text-muted">
          Tap a garment. A sketch, not a reconstruction: Exodus 28 describes the garments in words, and the details (the ephod&rsquo;s shape, how the robe hung) are
          pictured differently by different scholars. The breeches, worn underneath, are dashed. The box at the corner is the plain linen of the Day of Atonement.
        </figcaption>
      </figure>
      <Chips items={GARMENTS} sel={sel} pick={setSel} />
      <ItemDetail item={item} />
    </div>
  );
}

/* ---------------- the timeline ---------------- */

const T0 = -1500;
const TY = (year: number) => 24 + (year - T0) * 0.5;

function TimelineSvg({ goTo }: { goTo: (id: string) => void }) {
  // push labels down so they never overlap
  const placed = TIMELINE.reduce<{ e: (typeof TIMELINE)[number]; y: number }[]>((out, e) => {
    const prev = out.length ? out[out.length - 1].y : -Infinity;
    return [...out, { e, y: Math.max(TY(e.year), prev + 24) }];
  }, []);
  const height = Math.max(TY(100), placed[placed.length - 1].y) + 30;
  const ticks = [-1500, -1250, -1000, -750, -500, -250, 1];
  const yearText = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`);
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-2">
      <svg viewBox={`0 0 360 ${height}`} className="mx-auto block w-full max-w-md" role="group" aria-label="Timeline from the Tabernacle to 70 CE">
        {ERAS.map((er, i) => (
          <g key={er.label}>
            <rect x={90} y={TY(er.from)} width={12} height={TY(er.to) - TY(er.from)} className={i % 2 ? "fill-accent-soft stroke-accent" : "fill-raised stroke-line"} strokeWidth={1} strokeDasharray={i === 0 ? "4 3" : undefined} />
            <text
              x={78}
              y={(TY(er.from) + TY(er.to)) / 2}
              textAnchor="middle"
              transform={`rotate(-90 78 ${(TY(er.from) + TY(er.to)) / 2})`}
              className="fill-ink"
              style={{ fontSize: 10, fontWeight: 600 }}
            >
              {er.label}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={104} x2={110} y1={TY(t)} y2={TY(t)} className="stroke-muted" strokeWidth={1} />
            <text x={8} y={TY(t) + 3} className="fill-faint" style={{ fontSize: 9 }}>
              {yearText(t === 1 ? 1 : t)}
            </text>
          </g>
        ))}
        {placed.map(({ e, y }) => (
          <g
            key={e.label}
            role={e.section ? "button" : undefined}
            tabIndex={e.section ? 0 : undefined}
            aria-label={e.section ? `${e.label}: go to its section` : undefined}
            className={e.section ? "cursor-pointer" : undefined}
            onClick={() => e.section && goTo(e.section)}
            onKeyDown={(ev) => {
              if (e.section && (ev.key === "Enter" || ev.key === " ")) {
                ev.preventDefault();
                goTo(e.section);
              }
            }}
          >
            <line x1={102} x2={124} y1={TY(e.year)} y2={y} className="stroke-line" strokeWidth={1} />
            <circle cx={102} cy={TY(e.year)} r={3.5} className={e.approx ? "fill-panel stroke-accent" : "fill-accent stroke-accent"} strokeWidth={1.5} />
            <text x={128} y={y + 1} className="fill-ink" style={{ fontSize: 11, fontWeight: 600 }}>
              {e.label}
            </text>
            <text x={128} y={y + 13} className="fill-muted" style={{ fontSize: 9 }}>
              {e.approx ? "c. " : ""}
              {yearText(e.year)} · <RefText text={e.note} />
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="px-2 pb-1 text-sm text-muted">
        Hollow dots are approximate. Tap an event to jump to its section. {TIMELINE_NOTE}
      </figcaption>
    </figure>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["tabernacle", "Tabernacle"],
  ["camp", "The camp"],
  ["builders", "Builders"],
  ["journey", "Its journey"],
  ["solomon", "Solomon's Temple"],
  ["ezekiel", "Ezekiel's temple"],
  ["second", "Second Temple"],
  ["nt", "New Testament"],
  ["timeline", "Timeline"],
  ["priests", "Priests"],
  ["daily", "Daily service"],
  ["after70", "After 70 CE"],
  ["words", "Words"],
  ["questions", "Questions"],
];

export function TemplesView() {
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages: the gate mounts this view after load, so the browser's own jump to the hash has
  // already passed. Scroll to the section once it is on the page.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    const raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Tabernacle and Temples</h1>
          <p className="text-muted">
            Where God was said to dwell among his people: the tent in the wilderness, Solomon&rsquo;s house, the temple rebuilt after the exile and rebuilt again by
            Herod, Ezekiel&rsquo;s vision, and what the New Testament does with it all. Tap the plans to explore. Every reference opens in the reader; quoted verses and
            measurements are the KJV&rsquo;s own words.
          </p>
          <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-1">
            {CONTENTS.map(([id, label]) => (
              <button key={id} type="button" onClick={() => goTo(id)} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-ink hover:bg-raised">
                {label}
              </button>
            ))}
          </nav>
        </header>

        <Section
          id="tabernacle"
          title="A walk through the Tabernacle"
          intro={
            <>
              &ldquo;Let them make me a sanctuary; that I may dwell among them&rdquo; (<RefLink r="exo 25:8" />
              ). Exodus describes it twice, once as instructions and once as it was built (<RefLink r="exo 25-31" />; <RefLink r="exo 35-40" />
              ). Walk in from the gate on the east: the altar, the laver, the Holy Place, and behind the veil, the ark.
            </>
          }
        >
          <TabernaclePlan />
        </Section>

        <Section id="camp" title="The camp around it" intro="The Tabernacle stood in the middle of Israel, every tribe facing it.">
          <CampDiagram />
        </Section>

        <Section id="builders" title="Builders and craft">
          <RowList rows={BUILDERS} />
        </Section>

        <Section id="journey" title="The Tabernacle's journey" intro="From Sinai to Solomon, the tent and the ark did not always stay together.">
          <MomentList items={JOURNEY} />
        </Section>

        <Section id="solomon" title="Solomon's Temple" intro="The first Temple, on the hill north of David's city, about 960 BCE to 586 BCE.">
          <SolomonPlan />
          <RowList rows={SOLOMON} />
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">What scholars say</h3>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {SOLOMON_SCHOLARS.map((l) => (
              <li key={l.t.slice(0, 30)}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="ezekiel" title="Ezekiel's visionary temple" intro={<LineText l={EZEKIEL.intro} />}>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {EZEKIEL.points.map((l) => (
              <li key={l.t.slice(0, 30)}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <div className="rounded-xl bg-raised p-3">
            <Views title="How it is read" views={EZEKIEL.views} />
          </div>
          <LabLinks links={EZEKIEL.links} />
        </Section>

        <Section id="second" title="The Second Temple" intro="From the return under Persia to the Roman fire: almost six hundred years, with Herod's great rebuilding in the middle.">
          <MomentList items={SECOND} />
        </Section>

        <Section id="nt" title="The temple in the New Testament">
          <MomentList items={NT} />
        </Section>

        <Section id="timeline" title="Timeline">
          <TimelineSvg goTo={goTo} />
        </Section>

        <Section id="priests" title="Priests and Levites">
          <PriestFigure />
          <RowList rows={ROLES} />
        </Section>

        <Section id="daily" title="The daily service">
          <RowList rows={DAILY} />
        </Section>

        <Section
          id="after70"
          title="Judaism after 70 CE"
          intro="With the Temple gone, Jewish life was rebuilt around prayer, study and the home. This is how rabbinic tradition tells it; many details come from texts written down generations later."
        >
          <RowList rows={AFTER70} />
        </Section>

        <Section id="words" title="Hebrew and Greek words" intro="Tap a Strong's number to follow the word through the whole Bible in Word journeys. Counts are from the site's Strong's data.">
          <ul className="space-y-2">
            {WORDS.map((w) => {
              const greek = w.strongs[0].startsWith("G");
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
                    {w.strongs.map((s) => (
                      <span key={s}>
                        {" · "}
                        <Link href={`/word-journeys?w=${s}`} className="text-accent hover:underline">
                          Strong&rsquo;s {s}
                        </Link>
                      </span>
                    ))}
                    {w.count ? ` · about ${w.count} times` : ""}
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
            Bible text: King James Version (with 1 and 2 Maccabees from its Apocrypha). Hebrew and Greek words: Strong&rsquo;s dictionary, as used across the site.
            Talmud, Mishnah and Josephus are cited by their standard sections. Plans are reconstructions from the texts; metres are rough. Views are attributed to the
            traditions that hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
