"use client";
/**
 * Feasts and the sacred calendar (private lab, my brother, Nov 30, hub 5b66eaa8): the lunar-solar year and its month
 * names, the religious and civil years, the Gezer Calendar, a calendar wheel (months, harvests, rains and feasts: tap a
 * feast), every appointed feast of Leviticus 23 with its harvest, Second Temple practice, Jewish practice today, New
 * Testament echoes and attributed Christian readings, the later feasts, sabbath years and the Jubilee, Jesus at the
 * feasts in John, the feasts across traditions with this year's dates, the key words, and questions.
 * Data: src/lib/feasts.ts (dates from src/lib/seasons.ts). Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { COVENANTS_PATH, TEMPLES_PATH } from "@/lib/private-lab";
import {
  ACROSS,
  BANDS,
  CALENDAR_NOTES,
  EASTER_NOTES,
  FEASTS,
  GEZER,
  JOHN,
  JOHN_NOTE,
  MONTHS,
  PILGRIM,
  QUESTIONS,
  RAIN_REFS,
  SABBATH_YEARS,
  SABBATH_YEAR_NOTES,
  TWO_YEARS,
  WORDS,
  feastOf,
  hebrewDates,
  parseRef,
  refHref,
  refLabel,
  type Dated,
  type Feast,
  type Line,
  type Ref,
  type View,
} from "@/lib/feasts";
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

function Lines({ lines }: { lines: Line[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {lines.map((l) => (
        <li key={l.t}>
          <LineText l={l} />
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

/* ---------------- the calendar wheel ---------------- */

const C = 200;
const TAU = Math.PI * 2;
/** Month position (0 = start of Nisan) → angle, with the chosen month at the top. */
const angle = (m: number, start: number) => ((m - start) / 12) * TAU - Math.PI / 2;
const pt = (r: number, a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)];
/** A ring segment between two radii and two month positions. */
function arc(r0: number, r1: number, m0: number, m1: number, start: number) {
  const a0 = angle(m0, start);
  const a1 = angle(m1, start);
  const big = m1 - m0 > 6 ? 1 : 0;
  const [x0, y0] = pt(r1, a0);
  const [x1, y1] = pt(r1, a1);
  const [x2, y2] = pt(r0, a1);
  const [x3, y3] = pt(r0, a0);
  const f = (n: number) => n.toFixed(2);
  return `M ${f(x0)} ${f(y0)} A ${r1} ${r1} 0 ${big} 1 ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} A ${r0} ${r0} 0 ${big} 0 ${f(x3)} ${f(y3)} Z`;
}
/** Text set along the ring at a month position, turned so it never reads upside down. */
function RingText({ r, m, start, size, cls, children }: { r: number; m: number; start: number; size: number; cls: string; children: string }) {
  const a = angle(m, start);
  const [x, y] = pt(r, a);
  let deg = (a * 180) / Math.PI + 90;
  deg = ((deg % 360) + 360) % 360;
  if (deg > 90 && deg < 270) deg += 180;
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" transform={`rotate(${deg.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})`} className={cls} style={{ fontSize: size }}>
      {children}
    </text>
  );
}

const WHEEL_FEASTS = FEASTS.filter((f) => f.month && f.day);
/** Position of a feast on the wheel: its month and day. */
const feastPos = (f: Feast) => (f.month! - 1) + (f.day! - 1) / 30;

function Wheel({ onOpen }: { onOpen: (id: string) => void }) {
  const [start, setStart] = useState(0);
  const [gezer, setGezer] = useState(false);
  const [pick, setPick] = useState("passover");
  const f = feastOf(pick) ?? WHEEL_FEASTS[0];
  const sorted = [...WHEEL_FEASTS].sort((a, b) => feastPos(a) - feastPos(b));
  const radius = new Map(sorted.map((x, i) => [x.id, i % 2 ? 80 : 98]));
  const choose = (id: string) => setPick(id);
  const toggle = "rounded-full border px-3 py-1 text-sm";
  const on = `${toggle} border-accent bg-accent text-accent-ink`;
  const off = `${toggle} border-line bg-panel text-ink hover:bg-raised`;
  return (
    <figure className="space-y-3 rounded-2xl border border-line bg-panel p-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Where the year starts">
        <button type="button" className={start === 0 ? on : off} aria-pressed={start === 0} onClick={() => setStart(0)}>
          Religious year (Nisan)
        </button>
        <button type="button" className={start === 6 ? on : off} aria-pressed={start === 6} onClick={() => setStart(6)}>
          Civil year (Tishri)
        </button>
        <button type="button" className={gezer ? on : off} aria-pressed={gezer} onClick={() => setGezer((g) => !g)}>
          Gezer Calendar ring
        </button>
      </div>
      <svg viewBox="0 0 400 400" className="mx-auto block w-full max-w-md" role="group" aria-label="The Hebrew year as a wheel: months, harvests, rains and feasts">
        {/* months */}
        {MONTHS.map((m, i) => (
          <g key={m.name}>
            <path d={arc(168, 196, i, i + 1, start)} className={i % 2 ? "fill-raised stroke-line" : "fill-paper stroke-line"} strokeWidth={1} />
            <RingText r={182} m={i + 0.5} start={start} size={11} cls="fill-ink">
              {m.name}
            </RingText>
          </g>
        ))}
        {/* harvests, or the Gezer Calendar */}
        {gezer
          ? GEZER.lines.map((g, i) => (
              <g key={g.work}>
                <path d={arc(141, 166, g.from, g.to, start)} className={i % 2 ? "fill-accent-soft stroke-line" : "fill-raised stroke-line"} strokeWidth={1} />
                <RingText r={153.5} m={(g.from + g.to) / 2} start={start} size={8.5} cls="fill-ink">
                  {g.work.replace(/^of /, "").replace(/ \(.*\)$/, "")}
                </RingText>
              </g>
            ))
          : BANDS.filter((b) => b.kind === "harvest").map((b, i) => (
              <g key={b.label}>
                <path d={arc(141, 166, b.from, b.to, start)} className={i % 2 ? "fill-accent-soft stroke-line" : "fill-raised stroke-line"} strokeWidth={1} />
                <RingText r={153.5} m={(b.from + b.to) / 2} start={start} size={9} cls="fill-ink">
                  {b.label}
                </RingText>
              </g>
            ))}
        {/* rains */}
        {BANDS.filter((b) => b.kind !== "harvest").map((b) => (
          <g key={b.label}>
            <path d={arc(116, 139, b.from, b.to, start)} className={b.kind === "rain" ? "fill-accent-soft stroke-line" : "fill-paper stroke-line"} strokeWidth={1} />
            <RingText r={127.5} m={(b.from + b.to) / 2} start={start} size={8.5} cls="fill-muted">
              {b.label}
            </RingText>
          </g>
        ))}
        {/* feasts */}
        {sorted.map((x) => {
          const r = radius.get(x.id)!;
          const a = angle(feastPos(x), start);
          const [x0, y0] = pt(114, a);
          const [cx, cy] = pt(r, a);
          const sel = x.id === pick;
          return (
            <g
              key={x.id}
              role="button"
              tabIndex={0}
              aria-label={`${x.name}: show it`}
              className="cursor-pointer"
              onClick={() => choose(x.id)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  choose(x.id);
                }
              }}
            >
              <line x1={x0} y1={y0} x2={cx} y2={cy} className="stroke-muted" strokeWidth={1} />
              <circle
                cx={cx}
                cy={cy}
                r={sel ? 9 : 7}
                className={sel ? "fill-accent stroke-accent" : x.pilgrim ? "fill-accent-soft stroke-accent" : "fill-panel stroke-accent"}
                strokeWidth={1.5}
                strokeDasharray={x.later ? "3 2" : undefined}
              />
              <circle cx={cx} cy={cy} r={14} fill="transparent" />
            </g>
          );
        })}
        {/* centre */}
        <text x={C} y={C - 14} textAnchor="middle" className="fill-ink" style={{ fontSize: 13, fontWeight: 600 }}>
          {f.name.replace(/ \(.*\)$/, "").replace(/ and the .*$/, "")}
        </text>
        <text x={C} y={C + 4} textAnchor="middle" className="fill-muted" style={{ fontSize: 10 }}>
          {f.day} {MONTHS[(f.month ?? 1) - 1].name}
          {f.days && f.days > 1 ? `, ${f.days} days` : ""}
        </text>
        <text x={C} y={C + 20} textAnchor="middle" className="fill-faint" style={{ fontSize: 9 }}>
          {start === 0 ? "the year from Nisan" : "the year from Tishri"}
        </text>
      </svg>
      <div className="flex flex-wrap gap-1.5">
        {sorted.map((x) => (
          <button key={x.id} type="button" onClick={() => choose(x.id)} aria-pressed={x.id === pick} className={x.id === pick ? `${on} text-xs` : `${off} text-xs`}>
            {x.name.replace(/ \(.*\)$/, "").replace(/ and the .*$/, "")}
          </button>
        ))}
      </div>
      <div className="space-y-2 rounded-xl bg-raised p-3">
        <p className="font-semibold text-ink">{f.name}</p>
        <p className="text-sm text-muted">{f.short}</p>
        <p className="text-sm text-ink">
          <LineText l={f.date} />
        </p>
        <button type="button" onClick={() => onOpen(f.id)} className="text-sm text-accent hover:underline">
          Open its card ↓
        </button>
      </div>
      <figcaption className="text-sm text-muted">
        Outer ring: the months. Next: {gezer ? "the Gezer Calendar's farming year (approximate placing)" : "the harvests and field work, roughly"}. Inner ring: the dry summer and the
        rains, the early rain in autumn and the latter rain in spring (<RefLink r={RAIN_REFS[0]} />, <RefLink r={RAIN_REFS[1]} />
        ). Dots: the feasts (filled for the three pilgrim feasts, dashed for the later ones). Every month starts with a new moon; the Sabbath comes every
        seventh day, so neither is drawn. Months slide against our calendar by up to a month from year to year.
      </figcaption>
    </figure>
  );
}

/* ---------------- a feast's card ---------------- */

function FeastCard({ f, open, onToggle }: { f: Feast; open: boolean; onToggle: () => void }) {
  return (
    <article id={`feast-${f.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">
            {f.name}
            {f.pilgrim && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-faint">pilgrim feast</span>}
          </span>
          <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-xs text-faint">
            <span className="text-base text-ink" style={hebrewFont} lang="he" dir="rtl">
              {f.script}
            </span>
            <span>{f.hebrew}</span>
          </span>
          <span className="mt-1 block text-sm text-muted">{f.short}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={f.keyVerse} />
          <Field label="When">
            <LineText l={f.date} />
          </Field>
          <Field label="What was done">
            <Lines lines={f.done} />
          </Field>
          <Field label="The harvest">
            <LineText l={f.harvest} />
          </Field>
          <Field label="Key passages">
            <ul className="space-y-1">
              {f.verses.map((p) => (
                <li key={p.ref}>
                  <RefLink r={p.ref} /> <span className="text-muted"><RefText text={p.note} /></span>
                </li>
              ))}
            </ul>
          </Field>
          <Field label="In Second Temple times">
            <Lines lines={f.secondTemple} />
          </Field>
          <Field label="How Jews keep it today">
            <Lines lines={f.today} />
          </Field>
          <Field label="In the New Testament">
            <Lines lines={f.nt} />
          </Field>
          <div className="rounded-xl bg-raised p-3">
            <Views title="How it is read" views={f.christian} />
          </div>
          {f.id === "sabbath" && (
            <p className="text-sm text-muted">
              The Sabbath as the sign of the Sinai covenant is on the{" "}
              <Link href={COVENANTS_PATH} className="text-accent hover:underline">
                Covenants
              </Link>{" "}
              page.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function FeastList({ feasts }: { feasts: Feast[] }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (feasts.some((f) => f.id === id)) setOpen((s) => new Set(s).add(id));
    };
    window.addEventListener("feasts-open", onOpen);
    return () => window.removeEventListener("feasts-open", onOpen);
  }, [feasts]);
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => setOpen(new Set(feasts.map((f) => f.id)))} className="text-accent hover:underline">
          Open all
        </button>
        <span className="text-faint">·</span>
        <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
          Close all
        </button>
      </div>
      <div className="space-y-3">
        {feasts.map((f) => (
          <FeastCard key={f.id} f={f} open={open.has(f.id)} onToggle={() => toggle(f.id)} />
        ))}
      </div>
    </>
  );
}

/* ---------------- this year's dates ---------------- */

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayWords = (t: number) => {
  const d = new Date(t);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
};

function ThisYear() {
  // This view only ever renders in the browser (behind the founder gate), so reading today's date here is hydration safe.
  const [years] = useState<{ y: number; dates: Dated[] }[]>(() => {
    const y = new Date().getFullYear();
    return [y, y + 1].map((n) => ({ y: n, dates: hebrewDates(n) }));
  });
  const [a, b] = years;
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-faint">
              <th className="p-2 font-semibold">Feast</th>
              <th className="p-2 font-semibold">{a.y}</th>
              <th className="p-2 font-semibold">{b.y}</th>
            </tr>
          </thead>
          <tbody>
            {a.dates.map((d, i) => (
              <tr key={d.name} className="border-b border-line last:border-0">
                <td className="p-2 text-ink">
                  {d.name}
                  {d.note && <span className="block text-xs text-faint"><RefText text={d.note} /></span>}
                </td>
                <td className="whitespace-nowrap p-2 text-muted">{dayWords(d.day)}</td>
                <td className="whitespace-nowrap p-2 text-muted">{dayWords(b.dates[i].day)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-faint">
        The first full day of each. Jewish days begin at sunset, so each starts the evening before. Worked out from the fixed Hebrew calendar that most Jewish
        communities keep (Passover and Rosh Hashanah by its arithmetic, the rest a set number of days from them); outside Israel many communities add a
        second day to the main feasts. Easter and Pentecost are the Western dates; Orthodox dates are often later.
      </p>
    </div>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["calendar", "The calendar"],
  ["wheel", "Wheel"],
  ["feasts", "The feasts"],
  ["pilgrim", "Pilgrim feasts"],
  ["later", "Later feasts"],
  ["jubilee", "Sabbath years"],
  ["john", "Jesus in John"],
  ["across", "Across traditions"],
  ["words", "Words"],
  ["questions", "Questions"],
];

const PILGRIM_THREE: [string, string][] = [
  ["passover", "Spring: the barley harvest begins"],
  ["weeks", "Early summer: the wheat harvest"],
  ["tabernacles", "Autumn: grapes and olives gathered in"],
];

const MAIN = FEASTS.filter((f) => !f.later && f.id !== "newmoon");
const LATER = FEASTS.filter((f) => f.later || f.id === "newmoon");

export function FeastsView() {
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#calendar, #jubilee): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Scroll to the section once it is on the page.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    const raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(raf);
  }, []);
  const openFeast = (id: string) => {
    window.dispatchEvent(new CustomEvent("feasts-open", { detail: id }));
    requestAnimationFrame(() => document.getElementById(`feast-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Feasts and the sacred calendar</h1>
          <p className="text-muted">
            Israel&rsquo;s year of appointed times: the moon and the harvests, the Sabbath and the seven feasts of Leviticus 23, the later feasts, the sabbath years
            and the Jubilee, and how Jews and Christians keep them now. Every reference opens in the reader; quoted verses are the KJV.
          </p>
          <p className="text-sm text-muted">
            Related:{" "}
            <Link href={COVENANTS_PATH} className="text-accent hover:underline">
              Covenants
            </Link>{" "}
            (the Sabbath as a covenant sign) ·{" "}
            <Link href={TEMPLES_PATH} className="text-accent hover:underline">
              Temples
            </Link>{" "}
            (where the pilgrim feasts were kept)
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

        <Section id="calendar" title="The calendar">
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {CALENDAR_NOTES.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-panel p-3 text-sm text-ink">
              <p className="font-semibold">The religious year</p>
              <p className="text-muted">
                <LineText l={TWO_YEARS.religious} />
              </p>
            </div>
            <div className="rounded-xl border border-line bg-panel p-3 text-sm text-ink">
              <p className="font-semibold">The civil year</p>
              <p className="text-muted">
                <LineText l={TWO_YEARS.civil} />
              </p>
            </div>
          </div>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">The months</h3>
          <ol className="space-y-2">
            {MONTHS.map((m) => (
              <li key={m.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-xs text-faint">{m.n}</span>
                  <span className="font-semibold text-ink">{m.name}</span>
                  <span className="text-lg text-ink" style={hebrewFont} lang="he" dir="rtl">
                    {m.script}
                  </span>
                  <span className="text-xs text-faint">{m.greg}</span>
                </p>
                {m.biblical && (
                  <p className="mt-1 text-sm text-ink">
                    <LineText l={m.biblical} />
                  </p>
                )}
                <p className="mt-1 text-sm text-muted">{m.farm}</p>
              </li>
            ))}
          </ol>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">The Gezer Calendar</h3>
          <p className="text-sm text-muted"><RefText text={GEZER.intro} /></p>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-faint">
                  <th className="p-2 font-semibold">The tablet</th>
                  <th className="p-2 font-semibold">Roughly</th>
                </tr>
              </thead>
              <tbody>
                {GEZER.lines.map((g) => (
                  <tr key={g.work} className="border-b border-line last:border-0">
                    <td className="p-2 text-ink">
                      {g.months} {g.work}
                    </td>
                    <td className="p-2 text-muted">{g.now}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-faint"><RefText text={GEZER.note} /></p>
        </Section>

        <Section id="wheel" title="The year as a wheel" intro="Tap a feast to see it here, then open its card. Turn the wheel to start the year in spring or in autumn.">
          <Wheel onOpen={openFeast} />
        </Section>

        <Section
          id="feasts"
          title="The appointed feasts"
          intro="Leviticus 23 lists them in order: the Sabbath, then the feasts of spring and of autumn. Numbers 28 and 29 give their offerings, Deuteronomy 16 the pilgrimages, and Exodus 23 and 34 the oldest short lists. Tap one to open it."
        >
          <p className="text-sm">
            <RefLink r="lev 23:1-44" /> · <RefLink r="num 28:1-29:40" /> · <RefLink r="deu 16:1-17" /> · <RefLink r="exo 23:14-17" /> · <RefLink r="exo 34:18-23" />
          </p>
          <FeastList feasts={MAIN} />
        </Section>

        <Section id="pilgrim" title="The three pilgrimage feasts">
          <p className="text-muted">
            <RefText text={PILGRIM.intro} />
            <Refs refs={PILGRIM.refs} />
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {PILGRIM_THREE.map(([id, crop]) => {
              const f = feastOf(id)!;
              return (
                <button key={id} type="button" onClick={() => openFeast(id)} className="rounded-xl border border-line bg-panel p-3 text-left hover:bg-raised">
                  <span className="block font-semibold text-ink">{f.name.replace(/ \(.*\)$/, "")}</span>
                  <span className="block text-sm text-muted">{crop}</span>
                </button>
              );
            })}
          </div>
          <Lines lines={PILGRIM.points} />
        </Section>

        <Section id="later" title="Later feasts and the new moon" intro="Feasts that came after the Torah, kept to this day, and the monthly new moon.">
          <FeastList feasts={LATER} />
        </Section>

        <Section id="jubilee" title="Sabbath years and the Jubilee" intro="The Sabbath scaled up: every seventh year the land rests, and after seven sevens comes the Jubilee.">
          <ul className="space-y-2">
            {SABBATH_YEARS.map((s) => (
              <li key={s.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{s.name}</p>
                <p className="text-sm text-muted">
                  <RefText text={s.t} />
                  <Refs refs={s.refs} />
                </p>
              </li>
            ))}
          </ul>
          <KeyVerse r="lev 25:10" />
          <div className="text-sm text-ink">
            <Lines lines={SABBATH_YEAR_NOTES} />
          </div>
        </Section>

        <Section id="john" title="Jesus and the feasts in John" intro="John's Gospel is built around the feasts. In order:">
          <ol className="relative space-y-3 border-l-2 border-line pl-4">
            {JOHN.map((s) => (
              <li key={s.ref} className="relative">
                <span className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-accent bg-panel" aria-hidden />
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-ink">{s.feast}</span>
                  <span className="text-sm">
                    <RefLink r={s.ref} />
                  </span>
                </p>
                <p className="text-sm text-muted">
                  <RefText text={s.t} />
                  <Refs refs={s.more} />
                </p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">{JOHN_NOTE}</p>
        </Section>

        <Section id="across" title="Feasts across traditions today" intro="How Jewish, Christian and Messianic Jewish practice relate. Practice varies within each.">
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-faint">
                  <th className="p-2 font-semibold">Feast</th>
                  <th className="p-2 font-semibold">Jewish</th>
                  <th className="p-2 font-semibold">Christian</th>
                  <th className="p-2 font-semibold">Messianic</th>
                </tr>
              </thead>
              <tbody>
                {ACROSS.map((r) => (
                  <tr key={r.feast} className="border-b border-line align-top last:border-0">
                    <td className="p-2 font-semibold text-ink">{r.feast}</td>
                    <td className="p-2 text-muted">{r.jewish}</td>
                    <td className="p-2 text-muted">{r.christian}</td>
                    <td className="p-2 text-muted">{r.messianic}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-faint">Most Jewish bodies do not count Messianic Judaism as a form of Judaism.</p>
          <div className="text-sm text-ink">
            <Lines lines={EASTER_NOTES} />
          </div>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">This year and next</h3>
          <ThisYear />
        </Section>

        <Section id="words" title="Hebrew and Greek words" intro="Tap a word to follow it through the whole Bible in Word journeys. Counts are from the site's Strong's data.">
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
                  {` · about ${w.count} times`}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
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
            Bible text: King James Version (1 and 2 Maccabees from its Apocrypha). Hebrew and Greek words: Strong&rsquo;s dictionary, as used across the site.
            Mishnah, Talmud and Josephus are cited by tractate or book, not quoted at length. Dates are worked out by the Hebrew calendar&rsquo;s arithmetic and the
            Gregorian Easter rule. Views are attributed to the traditions that hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}
