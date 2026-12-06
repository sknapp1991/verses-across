"use client";
/**
 * Sacred music across the ages (private lab, my brother, hub b085989b: "listening to music of different religions or
 * historical eras ... like a treble/bass clef sheet-music layout with notes as the progression"). A grand staff drawn in
 * SVG: time runs left to right through the eras (bar lines between them), each tradition is a line or space (the
 * Abrahamic ones in the treble, India and East Asia in the bass), each chant, hymn or form is a note to tap, and
 * slurs join notes along lines of influence. A tapped note opens below: what it sets, its scale on a small staff,
 * instruments, history and listening. A plain list under the staff gives the same notes as buttons.
 * Data: src/lib/sacred-music.ts; recordings checked by scripts/build-sacred-commons.mts. Founder-gated (founder-gate.tsx).
 * Old Safari safe: plain SVG, <audio> with an MP3 source first, no newer APIs.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { EDGES, ERAS, LINES, NOTES, noteById, type Listen, type MusicNote, type Scale } from "@/lib/sacred-music";
import { textParts } from "@/lib/sacred-art";
import { COMMONS } from "@/lib/sacred-commons";
import { ART_PATH, MUSIC_PATH } from "@/lib/private-lab";
import { LabTopBar } from "./lab-top-bar";
import { RefText, foundRef, RefLink } from "./ref-link";

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- layout of the grand staff ---------------- */

const HALF = 13; // a line to the next space
const TREBLE_TOP = 46;
const BASS_TOP = TREBLE_TOP + 8 * HALF + 92;
const STAFF_H = 8 * HALF;
const X0 = 78; // after the clefs
const GAP = 50; // between notes
const HEIGHT = BASS_TOP + STAFF_H + 56;
const LABEL_W = 118;

const LINE_INDEX = new Map<string, number>(LINES.map((l, i) => [l.id, i]));
const lineName = (id: string) => LINES.find((l) => l.id === id)?.name ?? id;
const eraName = (id: string) => ERAS.find((e) => e.id === id)?.name ?? id;
const yOf = (line: string) => {
  const i = LINE_INDEX.get(line) ?? 0;
  return i < 9 ? TREBLE_TOP + i * HALF : BASS_TOP + (i - 9) * HALF;
};

/** Each era gets a column wide enough for its notes, spaced evenly in the order of `at`. */
const LAYOUT = (() => {
  const cols: { id: string; x: number; w: number }[] = [];
  const pos = new Map<string, { x: number; y: number }>();
  let x = X0;
  for (const e of ERAS) {
    const ns = NOTES.filter((n) => n.era === e.id).sort((a, b) => a.at - b.at);
    const w = Math.max(150, ns.length * GAP + 20);
    ns.forEach((n, k) => pos.set(n.id, { x: x + 10 + (k + 0.5) * ((w - 20) / ns.length), y: yOf(n.line) }));
    cols.push({ id: e.id, x, w });
    x += w;
  }
  return { cols, pos, width: x + 24 };
})();
/** The notes from left to right (keyboard order). */
const ORDER = NOTES.slice().sort((a, b) => LAYOUT.pos.get(a.id)!.x - LAYOUT.pos.get(b.id)!.x);
const playable = (n: MusicNote) => (n.listen ?? []).some((l) => l.kind === "play" && !!COMMONS[l.file]);

/* ---------------- clefs (simple drawings) ---------------- */

function TrebleClef({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  // y = the staff's top line; drawn over about six spaces of height
  return (
    <path
      transform={`translate(${x} ${y - 14 * s}) scale(${s})`}
      d="M13 78 C7 78 6 70 12 69 C16 68 18 74 14 77 M14 77 L16 4 C16 -4 25 0 22 10 C19 20 4 28 4 44 C4 56 14 60 20 57 C27 54 26 42 18 41 C11 40 8 48 13 52"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
    />
  );
}

function BassClef({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M4 14 C4 3 24 0 25 15 C26 31 13 42 2 48" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={6} cy={14} r={3.4} fill="currentColor" />
      <circle cx={32} cy={7} r={2.2} fill="currentColor" />
      <circle cx={32} cy={20} r={2.2} fill="currentColor" />
    </g>
  );
}

function Staff5({ top, x1, x2 }: { top: number; x1: number; x2: number }) {
  return (
    <g className="text-faint" stroke="currentColor" strokeWidth={1}>
      {[0, 1, 2, 3, 4].map((k) => (
        <line key={k} x1={x1} x2={x2} y1={top + k * 2 * HALF} y2={top + k * 2 * HALF} />
      ))}
    </g>
  );
}

/* ---------------- a small staff for one scale ---------------- */

const LETTERS = "CDEFGAB";
function parsePitch(p: string): { idx: number; acc: "" | "#" | "b" | "d" } | null {
  const m = /^([A-G])(#|b|d)?(\d)$/.exec(p);
  if (!m) return null;
  return { idx: LETTERS.indexOf(m[1]) + 7 * Number(m[3]), acc: (m[2] ?? "") as "" | "#" | "b" | "d" };
}

function ScaleStaff({ scale }: { scale: Scale }) {
  const ps = scale.notes.map(parsePitch).filter((p): p is NonNullable<ReturnType<typeof parsePitch>> => !!p);
  const E4 = 2 + 28;
  const step = 5;
  const lo = Math.min(E4, ...ps.map((p) => p.idx));
  const hi = Math.max(E4 + 8, ...ps.map((p) => p.idx));
  const top = 14 + Math.max(0, hi - (E4 + 8)) * step; // y of the top (F5) line
  const bottom = top + 8 * step;
  const yOfIdx = (idx: number) => bottom - (idx - E4) * step;
  const h = bottom + Math.max(0, E4 - lo) * step + 16;
  const w = 52 + ps.length * 30;
  const label = `${scale.name}: ${scale.notes.map((n) => n.replace("d", " quarter-flat ").replace("b", " flat").replace("#", " sharp")).join(", ")}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label} className="max-w-full text-ink">
      <title>{label}</title>
      {[0, 1, 2, 3, 4].map((k) => (
        <line key={k} x1={4} x2={w - 4} y1={top + k * 2 * step} y2={top + k * 2 * step} stroke="currentColor" strokeWidth={0.8} className="text-faint" />
      ))}
      <TrebleClef x={6} y={top - 2} s={0.5} />
      {ps.map((p, i) => {
        const x = 50 + i * 30;
        const y = yOfIdx(p.idx);
        const ledgers: number[] = [];
        for (let k = E4 - 2; k >= p.idx; k -= 2) ledgers.push(yOfIdx(k));
        for (let k = E4 + 10; k <= p.idx; k += 2) ledgers.push(yOfIdx(k));
        return (
          <g key={i}>
            {ledgers.map((ly) => (
              <line key={ly} x1={x - 9} x2={x + 9} y1={ly} y2={ly} stroke="currentColor" strokeWidth={0.8} />
            ))}
            {p.acc && (
              <text
                x={p.acc === "d" ? -(x - 11) : x - 11}
                y={y + 4}
                fontSize={13}
                textAnchor="middle"
                fill="currentColor"
                transform={p.acc === "d" ? "scale(-1 1)" : undefined}
              >
                {p.acc === "#" ? "♯" : "♭"}
              </text>
            )}
            <ellipse cx={x} cy={y} rx={5.6} ry={4.2} transform={`rotate(-20 ${x} ${y})`} fill="currentColor" className="text-accent" />
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------- listening ---------------- */

function ListenItem({ l }: { l: Listen }) {
  if (l.kind === "link")
    return (
      <li className="rounded-xl bg-raised p-3 text-sm">
        <a href={l.href} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
          {l.title} ↗
        </a>
        <span className="block text-xs text-faint">
          {l.by}
          {l.licence && ` · ${l.licence}`}
        </span>
      </li>
    );
  const f = COMMONS[l.file];
  if (!f) return null; // didn't pass the licence check
  const type = f.mime === "application/ogg" ? "audio/ogg" : f.mime;
  return (
    <li className="space-y-2 rounded-xl bg-raised p-3 text-sm">
      <p className="font-medium text-ink">{l.title}</p>
      <audio controls preload="none" className="w-full">
        {f.mp3 && <source src={f.mp3} type="audio/mpeg" />}
        {f.mp3 !== f.full && <source src={f.full} type={type} />}
        <a href={f.page}>Listen on Wikimedia Commons</a>
      </audio>
      <p className="text-xs text-faint">
        {l.by} · {f.licence} ·{" "}
        <a href={f.page} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          Wikimedia Commons ↗
        </a>
      </p>
    </li>
  );
}

/* ---------------- the detail of one note ---------------- */

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

function NoteDetail({ n, onPick }: { n: MusicNote; onPick: (id: string) => void }) {
  const from = EDGES.filter((e) => !e[3] && e[1] === n.id);
  const to = EDGES.filter((e) => !e[3] && e[0] === n.id);
  const beside = EDGES.filter((e) => e[3] === "parallel" && (e[0] === n.id || e[1] === n.id));
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          {lineName(n.line)} · {eraName(n.era)}
        </p>
        <h3 className="font-serif text-2xl font-semibold text-ink">{n.name}</h3>
        <p className="text-sm text-muted">{n.date}</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="What it sets">
            {n.text ? (
              <RefLink r={foundRef(textParts(n.text), n.text.l)} className="text-accent hover:underline" />
            ) : (
              n.textNote
            )}
            {n.text && n.textNote && <span className="block text-muted">{n.textNote}</span>}
          </Field>
          <Field label="History">
            <p>{n.history}</p>
          </Field>
          <Field label="Instruments">
            <p>{n.instruments}</p>
          </Field>
          {n.bibleMusic && (
            <p className="text-sm">
              More in{" "}
              <Link href={MUSIC_PATH} className="text-accent hover:underline">
                Music in the Bible
              </Link>
              : the instruments, the singers and the Psalms as music.
            </p>
          )}
        </div>
        <div className="space-y-4">
          <Field label={n.scale ? `Scale: ${n.scale.name}` : "Scale"}>
            {n.scale ? (
              <>
                <div className="overflow-x-auto rounded-xl border border-line bg-paper p-2">
                  <ScaleStaff scale={n.scale} />
                </div>
                <p className="mt-1 text-xs text-muted"><RefText text={n.scale.note} /></p>
              </>
            ) : (
              <p className="text-muted">{n.scaleNote}</p>
            )}
            {n.scale && n.scaleNote && <p className="mt-1 text-xs text-muted">{n.scaleNote}</p>}
          </Field>
          <Field label="Listen">
            {n.listen && n.listen.some((l) => l.kind === "link" || COMMONS[l.file]) ? (
              <ul className="space-y-2">
                {n.listen.map((l) => (
                  <ListenItem key={l.kind === "play" ? l.file : l.href} l={l} />
                ))}
              </ul>
            ) : (
              <p className="text-muted">No openly licensed recording was found for this one, so none is offered here.</p>
            )}
          </Field>
        </div>
      </div>
      {(from.length > 0 || to.length > 0 || beside.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { label: "Came from", list: from.map((e) => ({ id: e[0], why: e[2] })) },
            { label: "Led to", list: to.map((e) => ({ id: e[1], why: e[2] })) },
            { label: "Alongside (parallel, not descent)", list: beside.map((e) => ({ id: e[0] === n.id ? e[1] : e[0], why: e[2] })) },
          ]
            .filter((g) => g.list.length)
            .map((g) => (
              <Field key={g.label} label={g.label}>
                <ul className="space-y-1">
                  {g.list.map((x) => (
                    <li key={x.id}>
                      <button type="button" onClick={() => onPick(x.id)} className="min-h-11 text-left text-accent hover:underline">
                        {noteById.get(x.id)?.name}
                      </button>
                      <span className="block text-xs text-muted"><RefText text={x.why} /></span>
                    </li>
                  ))}
                </ul>
              </Field>
            ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- the page ---------------- */

const ZOOMS = [0.6, 0.8, 1, 1.25, 1.5];

export function SacredMusicView() {
  const [sel, setSel] = useState<string | null>(null);
  // roving focus: only one note is in the Tab order; the arrow keys move between notes
  const [focusId, setFocusId] = useState<string>(ORDER[0].id);
  const isPhone = () => window.matchMedia("(max-width: 639px)").matches;
  // a little smaller on phones to start
  const [zoom, setZoom] = useState(() => (isPhone() ? 1 : 2));
  const [phone, setPhone] = useState(isPhone);
  const detail = useRef<HTMLDivElement>(null);
  const noteRefs = useRef(new Map<string, SVGGElement>());
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const set = () => setPhone(mq.matches);
    mq.addListener(set); // addListener: old Safari has no addEventListener on MediaQueryList
    return () => mq.removeListener(set);
  }, []);

  const z = ZOOMS[zoom];
  const n = sel ? noteById.get(sel) ?? null : null;
  const near = useMemo(() => {
    if (!sel) return new Set<string>();
    const s = new Set<string>([sel]);
    for (const [a, b] of EDGES) {
      if (a === sel) s.add(b);
      if (b === sel) s.add(a);
    }
    return s;
  }, [sel]);

  const pick = (id: string, scroll = true) => {
    setSel(id);
    setFocusId(id);
    // bring the note into view in the staff
    const p = LAYOUT.pos.get(id);
    const sc = scroller.current;
    if (p && sc) {
      const x = p.x * z;
      if (x < sc.scrollLeft + 40 || x > sc.scrollLeft + sc.clientWidth - 40) sc.scrollTo({ left: Math.max(0, x - sc.clientWidth / 2), behavior: reducedMotion() ? "auto" : "smooth" });
    }
    if (scroll) requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" }));
  };

  const onNoteKey = (e: KeyboardEvent<SVGGElement>, id: string) => {
    const i = ORDER.findIndex((x) => x.id === id);
    let next: string | null = null;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(id);
      return;
    }
    if (e.key === "ArrowRight") next = ORDER[Math.min(ORDER.length - 1, i + 1)].id;
    else if (e.key === "ArrowLeft") next = ORDER[Math.max(0, i - 1)].id;
    else if (e.key === "Home") next = ORDER[0].id;
    else if (e.key === "End") next = ORDER[ORDER.length - 1].id;
    if (next) {
      e.preventDefault();
      setFocusId(next);
      noteRefs.current.get(next)?.focus();
    }
  };

  const W = LAYOUT.width;
  const staffBottom = BASS_TOP + STAFF_H;

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Sacred music across the ages</h1>
          <p className="max-w-3xl text-muted">
            Three thousand years of sacred sound written as a page of music. Time runs left to right, one bar for each era. Each tradition has its own line or
            space: the Jewish, Christian and Muslim traditions on the treble staff, the traditions of India and East Asia on the bass. Every note is a chant,
            a hymn or a form of music; the curved lines join what grew from what. Tap a note to open it.
          </p>
          <p className="max-w-3xl text-sm text-faint">
            For the Bible&rsquo;s own instruments and singers, see{" "}
            <Link href={MUSIC_PATH} className="text-accent hover:underline">
              Music in the Bible
            </Link>
            ; for art across the same traditions,{" "}
            <Link href={ART_PATH} className="text-accent hover:underline">
              Sacred art across the ages
            </Link>
            . Recordings come from Wikimedia Commons, only public domain or openly licensed ones, and load only when you press play. Recitation of scripture is
            linked to human reciters, never played here.
          </p>
        </header>

        <section aria-label="The grand staff" className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Zoom</span>
            <button
              type="button"
              onClick={() => setZoom((v) => Math.max(0, v - 1))}
              disabled={zoom === 0}
              aria-label="Zoom out"
              className="min-h-11 min-w-11 rounded-full border border-line bg-panel text-lg text-ink hover:bg-raised disabled:opacity-40"
            >
              −
            </button>
            <span className="w-12 text-center text-muted" aria-live="polite">
              {Math.round(z * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((v) => Math.min(ZOOMS.length - 1, v + 1))}
              disabled={zoom === ZOOMS.length - 1}
              aria-label="Zoom in"
              className="min-h-11 min-w-11 rounded-full border border-line bg-panel text-lg text-ink hover:bg-raised disabled:opacity-40"
            >
              +
            </button>
            <span className="ml-auto flex items-center gap-3 text-xs text-muted">
              <span className="flex items-center gap-1">
                <svg width="16" height="14" aria-hidden>
                  <ellipse cx="8" cy="7" rx="6" ry="4.5" transform="rotate(-20 8 7)" fill="currentColor" className="text-accent" />
                </svg>
                can be played here
              </span>
              <span className="flex items-center gap-1">
                <svg width="16" height="14" aria-hidden>
                  <ellipse cx="8" cy="7" rx="5.4" ry="4" transform="rotate(-20 8 7)" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-accent" />
                </svg>
                read, or listen elsewhere
              </span>
            </span>
          </div>

          <div className="flex overflow-hidden rounded-2xl border border-line bg-panel text-ink">
            {/* the line names stay put while the staff scrolls */}
            <svg
              width={(phone ? 84 : LABEL_W) * z}
              height={HEIGHT * z}
              viewBox={`0 0 ${phone ? 84 : LABEL_W} ${HEIGHT}`}
              className="shrink-0 border-r border-line bg-panel"
              aria-hidden
            >
              {LINES.map((l) => (
                <text key={l.id} x={(phone ? 84 : LABEL_W) - 6} y={yOf(l.id) + 3.5} fontSize={phone ? 9 : 10} textAnchor="end" fill="currentColor" className="text-muted">
                  {l.short}
                </text>
              ))}
              <text x={6} y={TREBLE_TOP - 22} fontSize={10} fill="currentColor" className="text-faint">
                Treble
              </text>
              <text x={6} y={BASS_TOP - 22} fontSize={10} fill="currentColor" className="text-faint">
                Bass
              </text>
            </svg>
            <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto" tabIndex={-1}>
              <svg
                width={W * z}
                height={HEIGHT * z}
                viewBox={`0 0 ${W} ${HEIGHT}`}
                role="group"
                aria-label="Grand staff of sacred music. Use the arrow keys to move from note to note, Enter to open one."
              >
                {/* era columns: shading, names and bar lines */}
                {LAYOUT.cols.map((c, i) => (
                  <g key={c.id}>
                    {i % 2 === 1 && <rect x={c.x} y={TREBLE_TOP - 26} width={c.w} height={staffBottom - TREBLE_TOP + 52} className="text-raised" fill="currentColor" opacity={0.6} />}
                    <text x={c.x + c.w / 2} y={TREBLE_TOP - 30} fontSize={11} textAnchor="middle" fill="currentColor" className="text-muted">
                      {eraName(c.id)}
                    </text>
                    <text x={c.x + c.w / 2} y={staffBottom + 40} fontSize={11} textAnchor="middle" fill="currentColor" className="text-muted">
                      {eraName(c.id)}
                    </text>
                    <line x1={c.x + c.w} x2={c.x + c.w} y1={TREBLE_TOP} y2={staffBottom} stroke="currentColor" strokeWidth={1} className="text-faint" />
                  </g>
                ))}
                <Staff5 top={TREBLE_TOP} x1={6} x2={W - 8} />
                <Staff5 top={BASS_TOP} x1={6} x2={W - 8} />
                {/* the brace's line and the clefs */}
                <line x1={6} x2={6} y1={TREBLE_TOP} y2={staffBottom} stroke="currentColor" strokeWidth={2} className="text-faint" />
                <g className="text-muted">
                  <TrebleClef x={18} y={TREBLE_TOP} s={1.25} />
                  <BassClef x={18} y={BASS_TOP} s={1.15} />
                </g>
                {/* final double bar */}
                <line x1={W - 14} x2={W - 14} y1={TREBLE_TOP} y2={staffBottom} stroke="currentColor" strokeWidth={1} className="text-faint" />
                <line x1={W - 9} x2={W - 9} y1={TREBLE_TOP} y2={staffBottom} stroke="currentColor" strokeWidth={3} className="text-faint" />

                {/* slurs: lines of influence */}
                {EDGES.map(([a, b, , kind]) => {
                  const p = LAYOUT.pos.get(a);
                  const q = LAYOUT.pos.get(b);
                  if (!p || !q) return null;
                  const lit = !!sel && (a === sel || b === sel);
                  const lift = Math.min(40, 14 + Math.abs(q.x - p.x) * 0.08);
                  const cy = Math.min(p.y, q.y) - lift;
                  const d = `M${p.x + 6} ${p.y - 7} C${p.x + (q.x - p.x) * 0.3} ${cy} ${p.x + (q.x - p.x) * 0.7} ${cy} ${q.x - 6} ${q.y - 7}`;
                  return (
                    <path
                      key={`${a}-${b}`}
                      d={d}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={lit ? 2.4 : 1.4}
                      strokeDasharray={kind === "parallel" ? "5 5" : undefined}
                      strokeLinecap="round"
                      className={lit ? "text-accent" : "text-faint"}
                      opacity={sel && !lit ? 0.35 : 0.9}
                    />
                  );
                })}

                {/* the notes */}
                {NOTES.map((note) => {
                  const p = LAYOUT.pos.get(note.id)!;
                  const i = LINE_INDEX.get(note.line) ?? 0;
                  const stemUp = i % 9 >= 4; // lower half of a staff: stem up, as in written music
                  const on = sel === note.id;
                  const dim = !!sel && !near.has(note.id);
                  const full = playable(note);
                  return (
                    <g
                      key={note.id}
                      ref={(el) => {
                        if (el) noteRefs.current.set(note.id, el);
                        else noteRefs.current.delete(note.id);
                      }}
                      transform={`translate(${p.x} ${p.y})`}
                      role="button"
                      tabIndex={note.id === focusId ? 0 : -1}
                      aria-pressed={on}
                      aria-label={`${note.name}. ${lineName(note.line)}, ${note.date}.${full ? " Has a recording." : ""}`}
                      onClick={() => pick(note.id)}
                      onKeyDown={(e) => onNoteKey(e, note.id)}
                      className="cursor-pointer outline-none [&:focus-visible_.ring]:opacity-100"
                      opacity={dim ? 0.45 : 1}
                    >
                      <circle r={22} fill="transparent" />
                      <circle r={15} fill="none" stroke="currentColor" strokeWidth={2} className="ring text-accent opacity-0" />
                      {on && <circle r={15} fill="currentColor" className="text-accent-soft" />}
                      <line x1={stemUp ? 7.2 : -7.2} x2={stemUp ? 7.2 : -7.2} y1={0} y2={stemUp ? -30 : 30} stroke="currentColor" strokeWidth={1.4} className={on ? "text-accent" : "text-ink"} />
                      <ellipse
                        rx={7.8}
                        ry={5.6}
                        transform="rotate(-20)"
                        fill={full ? "currentColor" : "var(--panel)"}
                        stroke="currentColor"
                        strokeWidth={full ? 0 : 1.8}
                        className={on ? "text-accent" : "text-ink"}
                      />
                      <title>{`${note.name} (${note.date})`}</title>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
          <p className="text-xs text-faint">
            Scroll sideways along the staff{phone ? " (or zoom out)" : ""}. Solid curves: one grew from the other. Dashed curves: parallel traditions that met or ran side by side, not descent. Keyboard: Tab once to reach the staff, then the arrow keys (and Home, End) move from note to note; Enter or Space opens one.
          </p>
        </section>

        <div ref={detail} className="scroll-mt-16 rounded-2xl border border-line bg-panel p-4" aria-live="polite">
          {n ? (
            <NoteDetail n={n} onPick={(id) => pick(id)} />
          ) : (
            <p className="text-muted">Tap a note on the staff, or pick one from the list below.</p>
          )}
        </div>

        <section aria-labelledby="all-notes" className="space-y-3">
          <h2 id="all-notes" className="font-serif text-2xl font-semibold text-ink">
            Every note, by tradition
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {LINES.map((l) => {
              const ns = ORDER.filter((x) => x.line === l.id);
              if (!ns.length) return null;
              return (
                <div key={l.id} className="rounded-xl border border-line bg-panel p-3">
                  <h3 className="text-sm font-semibold text-ink">
                    {l.name} <span className="font-normal text-faint">· {l.staff === "treble" ? "treble" : "bass"} staff</span>
                  </h3>
                  <ul className="mt-1">
                    {ns.map((x) => (
                      <li key={x.id}>
                        <button
                          type="button"
                          onClick={() => pick(x.id)}
                          aria-pressed={sel === x.id}
                          className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm hover:bg-raised ${sel === x.id ? "text-accent" : "text-ink"}`}
                        >
                          <span>{x.name}</span>
                          <span className="shrink-0 text-xs text-faint">
                            {eraName(x.era)}
                            {playable(x) ? " · ♪" : ""}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <p className="border-t border-line pt-4 text-xs text-faint">
          Recordings: Wikimedia Commons, each marked Public domain, CC0 or CC BY there (licences checked with the Commons API; credits on each). Scales are
          drawn in Western notes as an approximation; many traditions use pitches between them, and the note under each scale says how close it is. Lines of
          influence follow what historians generally accept; looser links say so.
        </p>
      </div>
    </main>
  );
}
