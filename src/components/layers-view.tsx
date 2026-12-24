"use client";
/**
 * Letters as numbers (/aleph-alpha-alif; hub c74b9402, then fee6cfd5). Three opening verses (Genesis 1 in Hebrew,
 * John 1:1 in Greek, the Quran's first verse in Arabic) shown exactly as written, with each counted letter as a bead on
 * a strand, coloured by its size (ones, tens, hundreds, thousands), and the Bible verses played as a short melody: a
 * letter's first digit picks the note, its size the octave (the Quran is shown as beads only, never played). Then
 * counting any word or name, the famous numbers, counting any verse, the "Did you know" cards (since Dec 24, in place
 * of the puzzles; the cards seen are kept on this device), and the letter key. Built on the real traditions (gematria,
 * isopsephy, abjad): never offered as hidden prophecy.
 *
 * Study lab v3 (docs/study-lab-design-v3.md 5.2, Dec 24; my brother's notes: too much up front, "numbers as tones" was
 * 4,000 px down, English for the words, which way each script reads, what is "count any verse" for, he loves the
 * famous numbers): on ToolShell. The tones come first, big, with Hebrew · Greek · Arabic tabs and one play button; every
 * word has its English under it; the letter key is the side panel; the long introduction and "not proof" sit under
 * "About this tool". The old anchors still open the same things: #count, #verse, #famous, #tables, #puzzles (now the
 * "Did you know" cards, #facts), and
 * #verse-gen, #verse-jhn, #verse-fatiha (each opens its tab).
 */
import Link from "next/link";
import { createContext, memo, useDeferredValue, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LabPage } from "./lab-page";
import { askAboutVerse, openAi } from "@/lib/ai-chat";
import { LAYER_VERSES } from "@/lib/layer-verses";
import { lettersOf, tokensOf, valueOf, wordsOf, type Letter, type Script } from "@/lib/letter-values";
import { LAYER_GLOSSES } from "@/lib/layer-glosses";
import { ENGLISH } from "@/lib/layer-english";
import { GENESIS_1 } from "@/lib/layer-gen1";
import { Dir, FamousNumbers, HUE, LANG, LetterCaption, LetterChips, LetterKey, LetterLight, letterFocus, letterHover, LetterSection, scrollBehavior, SIZE_COLOUR, tint, VerseCounter, WordCounter } from "./letters-tools";
import { LETTER_FACTS, LETTER_FACTS_KEY, LETTER_PUZZLES_KEY, OLD_PUZZLE_IDS, type Fact } from "@/lib/letter-examples";
import { Reveal, ToolShell, type ShellSection, type StartStep } from "./lab/tool-shell";

const sizeOf = (v: number) => (v >= 1000 ? 3 : v >= 100 ? 2 : v >= 10 ? 1 : 0);
const firstDigit = (v: number) => Number(String(v)[0]);
/** Coordinates kept to two places, so the server's and the browser's sums draw the same picture (no hydration mismatch). */
const r2 = (x: number) => Math.round(x * 100) / 100;
const SYSTEM: Record<Script, { name: string; how: string }> = {
  hebrew: { name: "Gematria", how: "Hebrew letters count 1–9, then 10–90, then 100–400 (aleph 1, bet 2 … tav 400); a final letter counts as its usual form." },
  greek: { name: "Isopsephy", how: "Greek letters count 1–9, 10–90, 100–800 (alpha 1 … omega 800), with the old numerals stigma (6), koppa (90) and sampi (900); an iota written under a letter counts as an iota." },
  arabic: { name: "Abjad", how: "Arabic letters in the old abjad order count 1–9, 10–90, 100–1000 (alif 1 … ghayn 1000); vowel marks and the small alif are not counted." },
};
/** The English line, the phrase for word `lit` lit (-1: none). */
const EnglishLine = memo(function EnglishLine({ english, lit }: { english: (typeof ENGLISH)[string]; lit: number }) {
  return (
    <p className="text-lg text-ink">
      &ldquo;
      {english.parts.map((p, i) =>
        typeof p === "string" ? (
          <span key={i}>{p}</span>
        ) : (
          <span key={i} data-en={p[1].join(" ")} className={p[1].indexOf(lit) >= 0 ? "rounded bg-accent-mid px-0.5 text-ink" : undefined}>
            {p[0]}
          </span>
        ),
      )}
      &rdquo; <span className="text-xs text-faint">({english.from})</span>
    </p>
  );
});

/* ---------------- sound ---------------- */

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // first digits 1–9 on a pentatonic ladder
const BASE = [523.25, 261.63, 130.81, 65.41]; // ones high … thousands low (C5, C4, C3, C2)
type WithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };

let stopPlaying: (() => void) | null = null; // (one strand plays at a time)

function playStrand(letters: Letter[], onStep: (i: number) => void, speed = 1): () => void {
  stopPlaying?.();
  const Ctx = window.AudioContext ?? (window as WithWebkit).webkitAudioContext;
  if (!Ctx) return () => {};
  const ctx = new Ctx();
  void ctx.resume?.();
  const out = ctx.createGain();
  out.gain.value = 0.18;
  out.connect(ctx.destination);
  let t = ctx.currentTime + 0.05;
  const timers: ReturnType<typeof setTimeout>[] = [];
  letters.forEach((l, i) => {
    if (i > 0 && letters[i - 1].word !== l.word) t += 0.14 / speed; // a breath between words
    const f = BASE[sizeOf(l.value)] * Math.pow(2, SCALE[firstDigit(l.value) - 1] / 12);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.015);
    const len = Math.min(0.32, 0.32 / speed + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
    timers.push(setTimeout(() => onStep(i), (t - ctx.currentTime) * 1000));
    t += 0.17 / speed;
  });
  let closed = false;
  const stop = () => {
    if (closed) return;
    closed = true;
    timers.forEach(clearTimeout);
    onStep(-1);
    void ctx.close(); // (Safari allows only a few open audio contexts)
    if (stopPlaying === stop) stopPlaying = null;
  };
  timers.push(setTimeout(stop, (t - ctx.currentTime) * 1000 + 300));
  stopPlaying = stop;
  return stop;
}

/** "Hear Genesis 1:1 as tones" (the first Start step) asks the Genesis card to play. */
const PLAY_EVENT = "va-letters:play";

/** How fast the tones go (my brother's ask): kept for the page while it's open. */
const SPEEDS = [0.5, 0.75, 1, 1.5, 2, 3];
function Tempo({ speed, onChange }: { speed: number; onChange: (s: number) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-sm text-muted">
      Tempo
      <select value={speed} onChange={(e) => onChange(Number(e.target.value))} aria-label="Tempo" className="min-h-11 rounded-xl border border-line bg-raised px-2 text-ink">
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s === 1 ? "1× (normal)" : `${s}×`}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The one big play button. */
function PlayButton({ playing, label, onClick }: { playing: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-accent pe-6 ps-2 text-base font-semibold text-accent-ink shadow-md outline-none transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 motion-reduce:transition-none"
    >
      <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full text-lg" style={{ background: "rgba(0, 0, 0, 0.14)" }}>
        {playing ? "■" : "▶"}
      </span>
      {playing ? "Stop" : label}
    </button>
  );
}

/**
 * A verse exactly as written, each word its own span so the word sounding can be lit (the spaces, maqaf and marks
 * between them are kept as they are). `lit`: the word's number as lettersOf counts them, or -1.
 */
const VerseText = memo(function VerseText({ text, script, lit }: { text: string; script: Script; lit: number }) {
  const counted = new Set(tokensOf(text, script));
  let n = -1;
  return (
    <>
      {text.split(script === "hebrew" ? /([\s\u05BE]+)/ : /(\s+)/).map((part, i) => {
        if (!part || /^[\s\u05BE]+$/.test(part) || !counted.has(part) || !lettersOf(part, script).length) return <span key={i}>{part}</span>;
        n++;
        return (
          <span key={i} className={n === lit ? "rounded bg-accent-mid text-ink" : undefined}>
            {part}
          </span>
        );
      })}
    </>
  );
});

/* ---------------- views: helix, circle, score (my brother's asks) ---------------- */

type View = "helix" | "circle" | "score";
const VIEWS: { id: View; label: string }[] = [
  { id: "helix", label: "Helix" },
  { id: "circle", label: "Circle" },
  { id: "score", label: "Score" },
];
/** The view chosen, the same for every card (the switch on any card changes them all). */
const ViewCtx = createContext<{ view: View; setView: (v: View) => void }>({ view: "helix", setView: () => {} });

/** `noScore`: the Quran's card, which is never set to music, offers no score (Fable, Dec 24). */
function ViewSwitch({ noScore }: { noScore?: boolean }) {
  const { view: chosen, setView } = useContext(ViewCtx);
  const view = noScore && chosen === "score" ? "helix" : chosen;
  return (
    <div role="group" aria-label="Draw the letters as" className="inline-flex rounded-full bg-panel p-1">
      {VIEWS.filter((v) => !(noScore && v.id === "score")).map((v) => (
        <button
          key={v.id}
          type="button"
          aria-pressed={view === v.id}
          onClick={() => setView(v.id)}
          className={`min-h-11 rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent ${view === v.id ? "bg-raised text-ink shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}

/** Which way the picture reads: the strand and ring follow the script; the score reads left to right, as music does. */
function ViewDir({ script }: { script: Script }) {
  const { view } = useContext(ViewCtx);
  if (view === "score" && script !== "arabic")
    return (
      <span className="inline-flex items-center gap-1 text-xs text-faint">
        Notes run left to right, as music does
        <span aria-hidden className="text-base leading-none text-accent-text">
          →
        </span>
      </span>
    );
  if (view === "circle") return <span className="text-xs text-faint">Read clockwise from the top</span>;
  return <Dir script={script} />;
}

type ViewProps = { letters: Letter[]; script: Script; rtl: boolean; lit: number; word: number | null; marks?: { at: number; label: string }[]; big?: boolean; /** false while its tab is hidden */ shown?: boolean };

/**
 * Memoised: a whole chapter is ~1,700 beads (several SVG nodes each), so it re-renders only when its own props
 * change, not on every state change of the card around it.
 */
const LetterView = memo(function LetterView(p: ViewProps) {
  const { view } = useContext(ViewCtx);
  // (no score for the Quran: the score is the tones written as notes; the strand stands in)
  return view === "circle" ? <Ring {...p} /> : view === "score" && p.script !== "arabic" ? <Score {...p} /> : <Strand {...p} />;
});

const beadOpacity = (i: number, l: Letter, lit: number, word: number | null) => (lit >= 0 ? (lit === i ? 1 : 0.45) : word === null || word === l.word ? 1 : 0.25);

/** A verse as a ring of beads, read clockwise from the top; several verses are rings inside each other (the first innermost). */
function Ring({ letters, script, lit, word, marks = [] }: ViewProps) {
  const starts = marks.length ? marks.map((m) => m.at) : [0];
  const rings = starts.map((s, k) => ({ from: s, to: k + 1 < starts.length ? starts[k + 1] : letters.length, label: marks[k]?.label }));
  const size = 320;
  const c = size / 2;
  const gap = Math.min(30, (c - 34) / Math.max(1, rings.length));
  return (
    <div className="flex justify-center">
      <svg width="100%" style={{ maxWidth: 380 }} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${letters.length} letters in ${rings.length} ring${rings.length === 1 ? "" : "s"}`}>
        {rings.map((r, k) => {
          const radius = rings.length === 1 ? c - 24 : 30 + gap * (k + 1);
          const n = r.to - r.from;
          return (
            <g key={k}>
              <circle cx={c} cy={c} r={r2(radius)} fill="none" stroke="var(--line)" strokeWidth={1} />
              {r.label && rings.length > 1 && (
                <text x={c} y={r2(c - radius - 2)} fontSize={8} textAnchor="middle" fill="var(--faint)">
                  {r.label}
                </text>
              )}
              {letters.slice(r.from, r.to).map((l, j) => {
                const i = r.from + j;
                const a = -Math.PI / 2 + (j / n) * Math.PI * 2;
                const big = rings.length === 1 ? 1.4 : 0.6;
                return (
                  <circle
                    key={i}
                    {...letterHover(script, l.ch)}
                    className="lt-b"
                    cx={r2(c + radius * Math.cos(a))}
                    cy={r2(c + radius * Math.sin(a))}
                    r={r2(((lit === i ? 2.5 : 0) + (word === l.word ? 1.2 : 0) + 2.2 + sizeOf(l.value) * big) * (rings.length > 8 ? 0.7 : 1))}
                    fill={SIZE_COLOUR[sizeOf(l.value)]}
                    stroke={word === l.word ? "var(--ink)" : "none"}
                    strokeWidth={1.2}
                    opacity={beadOpacity(i, l, lit, word)}
                  >
                    <title>{`${l.ch} = ${l.value}`}</title>
                  </circle>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** The tones as notes on a two-part staff (treble above, bass below): higher notes for ones, lower for hundreds and
 * thousands; a bar line between words and a mark where each verse starts. Read left to right, as music is. */
function Score({ letters, script, lit, word, marks = [] }: ViewProps) {
  const semis = (l: Letter) => (3 - sizeOf(l.value)) * 12 + SCALE[firstDigit(l.value) - 1]; // above C2
  const H = 200;
  const yOf = (s: number) => r2(H - 12 - s * 3.1);
  const step = 16;
  const W = Math.max(240, letters.length * step + 40);
  const xOf = (i: number) => 30 + i * step;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el && lit >= 0) el.scrollLeft = xOf(lit) - el.clientWidth / 2;
  });
  const lines = [28, 31, 35, 38, 41, 7, 11, 14, 17, 21]; // E4 G4 B4 D5 F5 · G2 B2 D3 F3 A3
  const markAt = new Set(marks.map((m) => m.at));
  return (
    <div ref={box} className="overflow-x-auto" dir="ltr">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${letters.length} notes on a staff`}>
        {lines.map((s) => (
          <line key={s} x1={0} x2={W} y1={yOf(s)} y2={yOf(s)} stroke="var(--line)" strokeWidth={1} />
        ))}
        {letters.map((l, i) =>
          i > 0 && letters[i - 1].word !== l.word ? (
            <line key={`w${i}`} x1={xOf(i) - step / 2} x2={xOf(i) - step / 2} y1={yOf(41)} y2={yOf(7)} stroke={markAt.has(i) ? "var(--faint)" : "var(--line)"} strokeWidth={markAt.has(i) ? 1.5 : 0.8} />
          ) : null,
        )}
        {marks.map((m) => (
          <text key={`v${m.at}`} x={xOf(m.at)} y={10} fontSize={10} textAnchor="middle" fill="var(--muted)">
            {m.label}
          </text>
        ))}
        {letters.map((l, i) => {
          const y = yOf(semis(l));
          return (
            <g key={i} opacity={beadOpacity(i, l, lit, word)}>
              <line x1={xOf(i) + 4.5} x2={xOf(i) + 4.5} y1={y} y2={r2(y - 20)} stroke="var(--muted)" strokeWidth={1} />
              <ellipse
                {...letterHover(script, l.ch)}
                className="lt-b"
                cx={xOf(i)}
                cy={y}
                rx={(lit === i ? 7 : 5.5) + (word === l.word ? 0.8 : 0)}
                ry={lit === i ? 5 : 4}
                transform={`rotate(-20 ${xOf(i)} ${y})`}
                fill={SIZE_COLOUR[sizeOf(l.value)]}
                stroke={word === l.word || lit === i ? "var(--ink)" : "none"}
                strokeWidth={1.2}
              >
                <title>{`${l.ch} = ${l.value}`}</title>
              </ellipse>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------------- saying a word ---------------- */

const VOICE_LANG: Partial<Record<Script, string>> = { hebrew: "he", greek: "el" };
/** The device's voice for a language, if it has one (they load late on some browsers: asked each time). */
const voiceFor = (lang: string) => {
  try {
    return window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null;
  } catch {
    return null;
  }
};
function sayWord(text: string, script: Script): boolean {
  const lang = VOICE_LANG[script];
  const voice = lang ? voiceFor(lang) : null;
  if (!lang || !voice || typeof SpeechSynthesisUtterance === "undefined") return false;
  stopPlaying?.();
  window.speechSynthesis.cancel();
  // Hebrew is spoken from its bare letters: chanting marks and vowel points dropped (voices read plain Hebrew best; the shown text is unchanged)
  const u = new SpeechSynthesisUtterance(script === "hebrew" ? text.replace(/[\u0591-\u05C7]/g, "") : text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
  return true;
}

/* ---------------- the strand ---------------- */

/**
 * The letters as a double strand of beads, starting at the script's own start (the right end for Hebrew and Arabic),
 * with an arrow under it pointing the way it reads. A short verse (`big`, up to 60 letters) fills the width of its
 * column; a long one keeps its size and scrolls sideways, following the bead sounding.
 */
function Strand({ letters, script, rtl, lit, word, marks = [], big, shown }: ViewProps) {
  const step = letters.length > 300 ? 8 : 14;
  const w = Math.max(big ? 420 : 240, letters.length * step + 24);
  const h = (marks.length ? 110 : 96) + 16;
  const top = marks.length ? 14 : 0;
  const off = (w - (letters.length - 1) * step) / 2; // (a short strand sits in the middle)
  const x = (i: number) => (rtl ? w - off - i * step : off + i * step);
  const y = (i: number, phase: number) => r2(top + (h - 16 - top) / 2 + Math.sin(i * 0.55 + phase) * 26);
  const fit = big && letters.length <= 60;
  const box = useRef<HTMLDivElement>(null);
  // a right-to-left strand opens at its start (the right end); while playing, the bead sounding stays in view
  useEffect(() => {
    const el = box.current;
    if (!rtl || !el || shown === false) return;
    // (a strand in a hidden tab has no width: it opens at its start once its tab is shown, after that layout)
    const id = requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
    return () => cancelAnimationFrame(id);
  }, [rtl, letters.length, shown]);
  useEffect(() => {
    const el = box.current;
    if (!el || lit < 0 || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = (x(lit) / w) * el.scrollWidth - el.clientWidth / 2;
  });
  // a word picked: the strand moves to it if it's out of view (my brother's video)
  useEffect(() => {
    const el = box.current;
    if (!el || word === null || el.scrollWidth <= el.clientWidth) return;
    const idx = letters.map((l, i) => (l.word === word ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    const k = el.scrollWidth / w;
    const [a, z] = [x(idx[0]) * k, x(idx[idx.length - 1]) * k];
    const lo = Math.min(a, z) - step, hi = Math.max(a, z) + step;
    if (lo < el.scrollLeft || hi > el.scrollLeft + el.clientWidth) el.scrollTo({ left: (lo + hi) / 2 - el.clientWidth / 2, behavior: scrollBehavior() });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the picked word changes
  }, [word]);
  const ends = letters.length > 1 ? [x(0), x(letters.length - 1)] : [x(0) + (rtl ? 0 : -10), x(0) + (rtl ? -10 : 10)];
  const ay = h - 6;
  return (
    <div ref={box} className="overflow-x-auto" dir="ltr">
      <svg
        width={fit ? "100%" : w}
        height={fit ? undefined : h}
        style={fit ? { minWidth: Math.round(w * 0.8), maxHeight: 230, display: "block" } : undefined}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`${letters.length} letters as a strand, read ${rtl ? "right to left" : "left to right"}`}
      >
        <defs>
          <marker id={`strand-arrow-${script}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--faint)" />
          </marker>
        </defs>
        {marks.map((m) => (
          <g key={`v${m.at}`}>
            <line x1={x(m.at) + (rtl ? step / 2 : -step / 2)} x2={x(m.at) + (rtl ? step / 2 : -step / 2)} y1={10} y2={h - 20} stroke="var(--faint)" strokeDasharray="2 3" strokeWidth={1} />
            <text x={x(m.at)} y={10} fontSize={10} textAnchor="middle" fill="var(--muted)">
              {m.label}
            </text>
          </g>
        ))}
        {letters.map((_, i) => (
          <line key={`r${i}`} x1={x(i)} x2={x(i)} y1={y(i, 0)} y2={y(i, Math.PI)} stroke="var(--line)" strokeWidth={1} />
        ))}
        {letters.map((_, i) => (
          <circle key={`m${i}`} cx={x(i)} cy={y(i, Math.PI)} r={2.2} fill="var(--faint)" />
        ))}
        {letters.map((l, i) => (
          <circle
            key={`b${i}`}
            {...letterHover(script, l.ch)}
            className="lt-b"
            cx={x(i)}
            cy={y(i, 0)}
            r={r2((lit === i ? 2.5 : 0) + (word === l.word ? 1.5 : 0) + 3 + sizeOf(l.value) * 1.4)}
            fill={SIZE_COLOUR[sizeOf(l.value)]}
            stroke={word === l.word ? "var(--ink)" : "none"}
            strokeWidth={1.5}
            opacity={lit >= 0 ? (lit === i ? 1 : 0.45) : word === null || word === l.word ? 1 : 0.25}
          >
            <title>{`${l.ch} = ${l.value}`}</title>
          </circle>
        ))}
        {/* the way it reads: a faint arrow from the first letter to the last, and "start" at the first */}
        <line x1={ends[0]} x2={ends[1]} y1={ay} y2={ay} stroke="var(--faint)" strokeWidth={1} markerEnd={`url(#strand-arrow-${script})`} />
        <text x={ends[0]} y={ay - 4} fontSize={9} textAnchor={rtl ? "end" : "start"} fill="var(--faint)">
          start
        </text>
      </svg>
    </div>
  );
}

/* ---------------- a verse's words, English under each ---------------- */

type Gloss = { say: string; means: string };

/**
 * The words of a verse in reading order, each with its sound, its English and its value; tap one to follow it, or point
 * at it with a mouse (my brother, hub fee6cfd5: "add hoverover function in addition to clicking"; a touch is only a tap,
 * so a phone's tap still picks). `sounding`: the word the tones are on, ringed.
 */
function WordRow({
  words,
  glosses,
  script,
  picked,
  sounding = -1,
  onPick,
  onHover,
}: {
  words: { text: string; value: number }[];
  glosses?: Gloss[];
  script: Script;
  picked: number | null;
  sounding?: number;
  onPick: (i: number) => void;
  onHover?: (i: number | null) => void;
}) {
  return (
    <ul dir={script === "greek" ? "ltr" : "rtl"} className="flex flex-wrap gap-1.5" aria-label="Its words, with their English">
      {words.map((w, i) => {
        const g = glosses?.[i];
        return (
          <li key={i}>
            <button
              type="button"
              onClick={() => onPick(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && onHover?.(i)}
              onPointerLeave={(e) => e.pointerType === "mouse" && onHover?.(null)}
              aria-pressed={picked === i}
              className={`flex min-h-11 flex-col items-center rounded-2xl px-2.5 py-1.5 text-center outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${picked === i ? "bg-accent-soft" : "hover:bg-panel"} ${sounding === i ? "ring-2 ring-accent" : ""}`}
            >
              <span lang={LANG[script]} className="font-serif text-xl leading-tight text-ink">
                {w.text}
              </span>
              {g && (
                <span dir="ltr" className="max-w-[9rem] text-xs leading-tight">
                  <span className="block italic text-muted">{g.say}</span>
                  <span className="block text-ink">{g.means}</span>
                </span>
              )}
              <span dir="ltr" className="text-xs font-semibold tabular-nums text-faint">
                {w.value}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A picked word: its letters one by one, and (Hebrew and Greek) said aloud by the device. */
function WordDetail({ letters, script, gloss, text, ar }: { letters: Letter[]; script: Script; gloss?: Gloss; text: string; ar?: boolean }) {
  const [noVoice, setNoVoice] = useState(false);
  return (
    <div aria-live="polite" className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {gloss && (
          <p className="text-sm">
            <span lang={LANG[script]} className="font-serif text-lg text-ink">
              {text}
            </span>{" "}
            <span className="italic text-ink">{gloss.say}</span> <span className="text-muted">· {gloss.means}</span>
          </p>
        )}
        {ar ? (
          <a href="https://quran.com/1/1" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            Hear it recited on Quran.com ↗
          </a>
        ) : (
          <button type="button" onClick={() => setNoVoice(!sayWord(text, script))} className="min-h-11 rounded-full bg-panel px-4 text-sm font-medium text-ink outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent">
            🔊 Say it
          </button>
        )}
      </div>
      <LetterChips letters={letters} script={script} named />
      {noVoice && <p className="text-xs text-faint">This device has no {script === "hebrew" ? "Hebrew" : "Greek"} voice installed, so it can&rsquo;t say it.</p>}
      {!ar && <p className="text-[11px] text-faint">Said by your device&rsquo;s voice, in today&rsquo;s {script === "hebrew" ? "Hebrew" : "Greek"} pronunciation.</p>}
    </div>
  );
}

/** A verse card's head: reference, its text and system, the English, the original exactly as written. */
function VerseHead({ title, source, script, english, englishLit = -1, children }: { title: string; source: string; script: Script; english?: (typeof ENGLISH)[string]; englishLit?: number; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-serif text-2xl font-semibold text-ink">{title}</h3>
        <span className="text-xs text-faint">{source}</span>
      </div>
      {english && <EnglishLine english={english} lit={englishLit} />}
      {children}
      <ViewDir script={script} />
    </div>
  );
}

/**
 * Genesis 1, any part of it (my brother's ask): one verse, several, or the whole chapter. The verses chosen are listed
 * (the one sounding is lit), their letters make one strand marked where each verse starts, and one verse at a time
 * opens to its words: value, letters, sound and meaning, and Say it.
 */
function ChapterCard({ shown }: { shown: boolean }) {
  const [chosen, setChosen] = useState<number[]>([1]);
  const [focus, setFocus] = useState(1); // the verse whose words are shown
  const [word, setWord] = useState<number | null>(null); // a word of the focus verse
  const [hover, setHover] = useState<number | null>(null); // a word of the focus verse under the mouse
  const [lit, setLit] = useState(-1);
  const [speed, setSpeed] = useState(1);
  const stop = useRef<(() => void) | null>(null);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => () => stop.current?.(), []);
  // The picks show at once (pressed buttons, heading); the strand they feed (for the whole chapter ~1,700 beads)
  // follows as a deferred render, so a tap is answered before it's drawn.
  const shownChosen = useDeferredValue(chosen);
  const verses = useMemo(() => GENESIS_1.filter((v) => shownChosen.includes(v.v)), [shownChosen]);
  // all chosen letters in one strand: the word numbers run on across verses; where each verse starts
  const { letters, marks, starts } = useMemo(() => {
    const letters: (Letter & { verse: number })[] = [];
    const marks: { at: number; label: string }[] = [];
    const starts: Record<number, number> = {}; // verse -> its first word's number in the strand
    let wordBase = 0;
    for (const v of verses) {
      const ls = lettersOf(v.text, "hebrew");
      marks.push({ at: letters.length, label: String(v.v) });
      starts[v.v] = wordBase;
      for (const l of ls) letters.push({ ...l, word: l.word + wordBase, verse: v.v });
      wordBase += v.words.length;
    }
    return { letters, marks: verses.length > 1 ? marks : [], starts };
  }, [verses]);
  const total = letters.reduce((n, l) => n + l.value, 0);
  const focusVerse = GENESIS_1.find((v) => v.v === focus) ?? GENESIS_1[0];
  const focusWords = useMemo(() => wordsOf(focusVerse.text, "hebrew"), [focusVerse]);
  const strandWord = word !== null && shownChosen.includes(focus) ? (starts[focus] ?? 0) + word : null;
  const playing = strandWord === null ? letters : letters.filter((l) => l.word === strandWord);
  const now = lit >= 0 ? (playing[lit] as (typeof letters)[number] | undefined) : undefined;
  const sounding = now?.verse;
  const soundingWord = now ? now.word - (starts[now.verse] ?? 0) : -1; // within its verse
  // the word shown on the strand and in the English when nothing plays: the one picked, else the one pointed at
  const shownWord = word ?? hover;
  const viewWord = shownWord !== null && shownChosen.includes(focus) ? (starts[focus] ?? 0) + shownWord : null;
  const wordLit = (v: number) => (sounding === v ? soundingWord : lit < 0 && focus === v && shownWord !== null ? shownWord : -1);
  // the list follows the verse sounding (only its own scroll box moves, not the page)
  useEffect(() => {
    const box = list.current;
    const row = sounding ? (box?.querySelector(`[data-v="${sounding}"]`) as HTMLElement | null) : null;
    if (box && row && box.scrollHeight > box.clientHeight) box.scrollTop = row.offsetTop - box.offsetTop - box.clientHeight / 2 + row.clientHeight / 2;
  }, [sounding]);
  const toggle = () => {
    if (stop.current) {
      stop.current();
      stop.current = null;
      return;
    }
    stop.current = playStrand(
      playing,
      (i) => {
        setLit(i);
        if (i === -1) stop.current = null;
      },
      speed,
    );
  };
  // the first Start step plays this card (a tap: the browser lets it make sound)
  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  });
  useEffect(() => {
    // (always Genesis 1:1 from its start: the verse picker and a picked word are set back first, and verse 1's letters
    // play at once, in the same tap; the strand catches up on the next render with the same letters)
    const on = () => {
      stop.current?.();
      setChosen([1]);
      setFocus(1);
      setWord(null);
      stop.current = playStrand(
        lettersOf(GENESIS_1[0].text, "hebrew"),
        (i) => {
          setLit(i);
          if (i === -1) stop.current = null;
        },
        speedRef.current,
      );
    };
    window.addEventListener(PLAY_EVENT, on);
    return () => window.removeEventListener(PLAY_EVENT, on);
  }, []);
  const pick = (to: (prev: number[]) => number[]) => {
    stop.current?.();
    const tidy = (list: number[]) => {
      const next = [...new Set(list)].sort((a, b) => a - b);
      return next.length ? next : [1];
    };
    const next = tidy(to(chosen));
    setChosen((prev) => tidy(to(prev)));
    if (!next.includes(focus)) setFocus(next[0] ?? 1);
    setWord(null);
  };
  const one = chosen.length === 1;
  const title = `Genesis 1${chosen.length === GENESIS_1.length ? "" : one ? `:${chosen[0]}` : ` · ${chosen.length} verses`}`;
  const wordLetters = word !== null ? lettersOf(focusVerse.text, "hebrew").filter((l) => l.word === word) : [];
  return (
    <section id="verse-gen" tabIndex={-1} aria-label={title} className="scroll-mt-24 space-y-4 outline-none">
      <VerseHead title={title} source="Hebrew (Masoretic Text, WLC) · Gematria" script="hebrew" english={one && chosen[0] === 1 ? ENGLISH.gen : undefined} englishLit={wordLit(1)}>
        {/* the chosen verses, exactly as written; the one sounding is lit; tap one to open its words */}
        <ol ref={list} dir="rtl" lang="he" className={`relative space-y-1 ${verses.length > 6 ? "max-h-80 overflow-y-auto pe-1" : ""}`}>
          {verses.map((v) => (
            <li key={v.v} data-v={v.v}>
              <button
                type="button"
                onClick={() => (setFocus(v.v), setWord(null))}
                className={`flex min-h-11 w-full items-baseline gap-2 rounded-xl px-2 py-1 text-right outline-none focus-visible:ring-2 focus-visible:ring-accent ${sounding === v.v ? "bg-accent-soft" : focus === v.v && verses.length > 1 ? "bg-panel" : ""}`}
              >
                {verses.length > 1 && (
                  <span dir="ltr" className="shrink-0 text-xs tabular-nums text-faint">
                    {v.v}
                  </span>
                )}
                <span className={`flex-1 font-serif leading-relaxed text-ink ${verses.length > 1 ? "text-xl" : "text-3xl md:text-4xl"}`}>
                  <VerseText text={v.text} script="hebrew" lit={wordLit(v.v)} />
                </span>
                {verses.length > 1 && (
                  <span dir="ltr" className="shrink-0 text-xs tabular-nums text-faint">
                    {valueOf(v.text, "hebrew").toLocaleString("en-US")}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ol>
      </VerseHead>
      <LetterView letters={letters} script="hebrew" rtl lit={lit < 0 ? -1 : letters.indexOf(playing[lit])} word={lit < 0 ? viewWord : strandWord} marks={marks} big shown={shown} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <PlayButton playing={lit >= 0} label={strandWord !== null ? "Play this word" : one ? `Play ${title} as tones` : `Play ${verses.length} verses as tones`} onClick={toggle} />
        <span className="text-muted">
          {letters.length.toLocaleString("en-US")} letters · {verses.reduce((n, v) => n + v.words.length, 0)} words · total{" "}
          <strong className="text-lg tabular-nums text-ink">{total.toLocaleString("en-US")}</strong>
        </span>
        <span className="flex flex-wrap items-center gap-3">
          <ViewSwitch />
          <Tempo speed={speed} onChange={(s) => (stop.current?.(), setSpeed(s))} />
        </span>
      </div>
      <div className="space-y-2">
        <p className="text-sm text-faint">
          {verses.length > 1 ? `The words of verse ${focus} (tap a verse above for another). ` : ""}Point at a word or tap it to follow it on the strand, letter by letter; tap
          to hear it. While the tones play, the word sounding is ringed here and lit in the {one && chosen[0] === 1 ? "English and the " : ""}Hebrew above.
        </p>
        <WordRow
          words={focusWords}
          glosses={focusVerse.words}
          script="hebrew"
          picked={word}
          sounding={sounding === focus ? soundingWord : -1}
          onHover={setHover}
          onPick={(i) => {
            stop.current?.();
            setWord(word === i ? null : i);
          }}
        />
        {word !== null && <WordDetail letters={wordLetters} script="hebrew" gloss={focusVerse.words[word]} text={focusVerse.words[word]?.he ?? focusWords[word]?.text ?? ""} />}
      </div>
      <Reveal more={`Choose verses of Genesis 1 (${GENESIS_1.length})`} less="Hide the verse picker">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Verses shown">
            {GENESIS_1.map((v) => (
              <button
                key={v.v}
                type="button"
                aria-pressed={chosen.includes(v.v)}
                onClick={() => pick((c) => (c.includes(v.v) ? c.filter((x) => x !== v.v) : [...c, v.v]))}
                className={`min-h-11 min-w-11 rounded-full text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent ${chosen.includes(v.v) ? "bg-accent text-accent-ink" : "bg-panel text-muted hover:bg-raised"}`}
              >
                {v.v}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 text-sm">
            <button type="button" onClick={() => pick(() => GENESIS_1.map((v) => v.v))} className="min-h-11 font-medium text-accent hover:underline">
              Whole chapter
            </button>
            <button type="button" onClick={() => pick(() => [1])} className="min-h-11 font-medium text-accent hover:underline">
              Just verse 1
            </button>
            <span className="text-faint">Tap numbers to add or take away verses.</span>
          </div>
        </div>
      </Reveal>
      <p className="text-xs text-faint">{SYSTEM.hebrew.how} A lone פ after a verse marks a new paragraph; it isn&rsquo;t a word and isn&rsquo;t counted.</p>
      <div className="flex flex-wrap items-center gap-x-5">
        <Link href="/read/bible/gen/1" className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
          Read Genesis 1 in context →
        </Link>
        <button
          type="button"
          onClick={() =>
            askAboutVerse({
              reference: one ? `Genesis 1:${chosen[0]}` : `Genesis 1 (verses ${chosen.join(", ")})`,
              texts: [{ abbr: "Gematria", name: "Hebrew (Masoretic Text, WLC)", language: "Hebrew", text: verses.map((v) => v.text).join(" ") }],
            })
          }
          className="min-h-11 text-sm font-medium text-accent hover:underline"
        >
          ✦ Ask AI about {one ? "this verse" : "these verses"}
        </button>
      </div>
    </section>
  );
}

function VerseCard({ v, shown }: { v: (typeof LAYER_VERSES)[number]; shown: boolean }) {
  const script = v.script as Script;
  const letters = useMemo(() => lettersOf(v.text, script), [v.text, script]);
  const words = useMemo(() => wordsOf(v.text, script), [v.text, script]);
  const total = useMemo(() => valueOf(v.text, script), [v.text, script]);
  const [lit, setLit] = useState(-1);
  const [word, setWord] = useState<number | null>(null); // a word picked from the list (hub c74b9402, his second ask)
  const [hover, setHover] = useState<number | null>(null); // a word under the mouse
  const stop = useRef<(() => void) | null>(null);
  const playing = word === null ? letters : letters.filter((l) => l.word === word);
  // the word the tones are on; else the one picked or pointed at: lit in the original and the English alike
  const shownWord = word ?? hover;
  const wordLit = lit >= 0 ? (playing[lit]?.word ?? -1) : (shownWord ?? -1);
  const glosses = LAYER_GLOSSES[v.id];
  const [speed, setSpeed] = useState(1);
  useEffect(() => () => stop.current?.(), []);
  const rtl = script !== "greek";
  return (
    // (id: the Study lab index's "Try this" links here, /aleph-alpha-alif#verse-jhn)
    <section id={`verse-${v.id}`} tabIndex={-1} aria-label={v.ref} className="scroll-mt-24 space-y-4 outline-none">
      <VerseHead title={v.ref} source={`${v.lang} · ${SYSTEM[script].name}`} script={script} english={ENGLISH[v.id]} englishLit={wordLit}>
        <p dir={rtl ? "rtl" : "ltr"} lang={LANG[script]} className="font-serif text-3xl leading-relaxed text-ink md:text-4xl">
          <VerseText text={v.text} script={script} lit={wordLit} />
        </p>
      </VerseHead>
      <LetterView letters={letters} script={script} rtl={rtl} lit={lit < 0 ? -1 : letters.indexOf(playing[lit])} word={lit < 0 ? shownWord : word} big shown={shown} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {script === "arabic" ? (
          // in the play button's place, shaped like it, so someone looking for play finds why (my brother, hub fee6cfd5)
          <span role="note" className="inline-flex min-h-12 max-w-xl items-center gap-3 rounded-3xl border border-dashed border-line py-1.5 pe-5 ps-2 text-sm text-muted">
            <span aria-hidden className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-panel text-lg text-faint">
              ♪<span className="absolute h-0.5 w-7 rotate-45 rounded-full bg-faint" />
            </span>
            <span>
              <strong className="block font-semibold text-ink">No tones for the Quran</strong>
              Many Muslims hold that its words shouldn&rsquo;t be set to music, so it isn&rsquo;t played here. The beads show its letters only.
            </span>
          </span>
        ) : (
          <PlayButton
            playing={lit >= 0}
            label={word === null ? `Play ${v.ref} as tones` : "Play this word"}
            onClick={() => {
              if (stop.current) {
                stop.current();
                stop.current = null;
                return;
              }
              stop.current = playStrand(
                playing,
                (i) => {
                  setLit(i);
                  if (i === -1) stop.current = null;
                },
                speed,
              );
            }}
          />
        )}
        <span className="text-muted">
          {letters.length} letters · {words.length} words · total <strong className="text-lg tabular-nums text-ink">{total.toLocaleString("en-US")}</strong>
        </span>
        <span className="flex flex-wrap items-center gap-3">
          <ViewSwitch noScore={script === "arabic"} />
          {script !== "arabic" && <Tempo speed={speed} onChange={(s) => (stop.current?.(), setSpeed(s))} />}
        </span>
      </div>
      <div className="space-y-2">
        <p className="text-sm text-faint">
          Point at a word or tap it to follow it on the strand, letter by letter{script === "arabic" ? "" : "; tap to hear it. While the tones play, the word sounding is ringed here and lit in the English and the " + (script === "hebrew" ? "Hebrew" : "Greek") + " above"}.
        </p>
        <WordRow
          words={words}
          glosses={glosses}
          script={script}
          picked={word}
          sounding={lit >= 0 ? (playing[lit]?.word ?? -1) : -1}
          onHover={setHover}
          onPick={(i) => {
            stop.current?.();
            setWord(word === i ? null : i);
          }}
        />
        {word !== null && <WordDetail letters={letters.filter((l) => l.word === word)} script={script} gloss={glosses?.[word]} text={words[word]?.text ?? ""} ar={script === "arabic"} />}
      </div>
      <p className="text-xs text-faint">{SYSTEM[script].how}</p>
      <div className="flex flex-wrap items-center gap-x-5">
        <Link href={v.href} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
          Read it in context →
        </Link>
        <button
          type="button"
          onClick={() =>
            askAboutVerse({
              reference: v.ref,
              texts: [{ abbr: SYSTEM[script].name, name: v.lang, language: script === "hebrew" ? "Hebrew" : script === "greek" ? "Greek" : "Arabic", text: v.text }],
            })
          }
          className="min-h-11 text-sm font-medium text-accent hover:underline"
        >
          ✦ Ask AI about this verse
        </button>
      </div>
    </section>
  );
}

/* ---------------- the tones: three first verses, as tabs ---------------- */

type Tab = "gen" | "jhn" | "fatiha";
const TABS: { id: Tab; script: Script; name: string; ref: string }[] = [
  { id: "gen", script: "hebrew", name: "Hebrew", ref: "Genesis 1:1" },
  { id: "jhn", script: "greek", name: "Greek", ref: "John 1:1" },
  { id: "fatiha", script: "arabic", name: "Arabic", ref: "Quran 1:1" },
];

function Tones({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number) => {
    const t = TABS[(i + TABS.length) % TABS.length];
    setTab(t.id);
    tabs.current[(i + TABS.length) % TABS.length]?.focus();
  };
  return (
    <LetterSection
      id="tones"
      hue={HUE[TABS.filter((t) => t.id === tab)[0].script]}
      // (the Quran's tab is never music: a neutral heading there; Fable, Dec 24)
      glyph={tab === "fatiha" ? "⁘" : "♫"}
      kicker={tab === "fatiha" ? "Letters as beads" : "Numbers as tones"}
      title={tab === "fatiha" ? "See a verse as beads" : "Hear a verse as music"}
      lede={
        <p>
          Each letter is a bead, coloured by its size: <span style={{ color: SIZE_COLOUR[0] }}>ones</span>, <span style={{ color: SIZE_COLOUR[1] }}>tens</span>,{" "}
          <span style={{ color: SIZE_COLOUR[2] }}>hundreds</span>, <span style={{ color: SIZE_COLOUR[3] }}>a thousand</span>.
          {tab === "fatiha" ? " The Quran is shown as beads only, never played." : " Its first digit picks the note, its size the octave."}
        </p>
      }
    >
      <div role="tablist" aria-label="Which first verse" className="mb-6 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tones-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`tones-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                go(i + (e.key === "ArrowRight" ? 1 : -1));
              } else if (e.key === "Home" || e.key === "End") {
                e.preventDefault();
                go(e.key === "Home" ? 0 : TABS.length - 1);
              }
            }}
            className={`flex min-h-12 items-center gap-2 rounded-2xl px-3 text-left sm:rounded-full sm:px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${tab === t.id ? "bg-accent text-accent-ink shadow-md" : "bg-panel text-muted hover:bg-raised hover:text-ink"}`}
          >
            <span lang={LANG[t.script]} aria-hidden className="hidden h-8 w-8 items-center justify-center rounded-full font-serif text-xl sm:flex" style={{ background: tint(HUE[t.script], tab === t.id ? 0.35 : 0.2) }}>
              {t.script === "hebrew" ? "א" : t.script === "greek" ? "α" : "ا"}
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-semibold">{t.name}</span>
              <span className="block text-xs opacity-80">
                {t.ref} · <span aria-hidden>{t.script === "greek" ? "reads →" : "← reads"}</span>
                <span className="sr-only">{t.script === "greek" ? "reads left to right" : "reads right to left"}</span>
                {t.script === "arabic" && <span className="hidden sm:inline"> · no tones</span>}
              </span>
            </span>
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div key={t.id} role="tabpanel" id={`tones-panel-${t.id}`} aria-labelledby={`tones-tab-${t.id}`} hidden={tab !== t.id}>
          {t.id === "gen" ? <ChapterCard shown={tab === t.id} /> : <VerseCard v={LAYER_VERSES.filter((x) => x.id === t.id)[0]} shown={tab === t.id} />}
        </div>
      ))}
    </LetterSection>
  );
}

/* ---------------- did you know: the facts deck ---------------- */

/**
 * The cards seen on this device: the deck's own record, plus puzzles solved before Dec 24 (same ids); all seven old
 * puzzles solved counts as the whole deck, as the badge does (lab-badges.ts), so the two never disagree.
 */
function readSeen(): string[] {
  const out: string[] = [];
  const solved: string[] = [];
  for (const key of [LETTER_FACTS_KEY, LETTER_PUZZLES_KEY])
    try {
      const a = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (Array.isArray(a))
        for (const x of a)
          if (typeof x === "string") {
            if (out.indexOf(x) < 0) out.push(x);
            if (key === LETTER_PUZZLES_KEY) solved.push(x);
          }
    } catch {
      /* none yet, or no storage */
    }
  return OLD_PUZZLE_IDS.every((id) => solved.indexOf(id) >= 0) ? LETTER_FACTS.map((f) => f.id) : out;
}

const TAG: Record<Fact["tag"], { label: string; says: string }> = {
  tradition: { label: "Tradition", says: "Something a tradition wrote down: where is named on the card." },
  curiosity: { label: "Curiosity", says: "Arithmetic people have noticed: true sums, not a message." },
};

/** "א 1 + ל 30 + … = 86": a card's word counted on the page, letter by letter (so every number is computed here). */
function FactWordRow({ w }: { w: NonNullable<Fact["words"]>[number] }) {
  const ls = lettersOf(w.word, w.script);
  const total = ls.reduce((a, l) => a + l.value, 0);
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span lang={LANG[w.script]} dir={w.script === "greek" ? "ltr" : "rtl"} className="font-serif text-2xl text-ink">
        {w.word}
      </span>
      <span className="italic text-muted">{w.say}</span>
      <span className="text-ink">&ldquo;{w.means}&rdquo;</span>
      <span dir="ltr" className="text-sm text-faint">
        {ls.map((l, i) => (
          <span key={i}>
            {i > 0 && " + "}
            {/* (each letter isolated, so a Hebrew letter can't turn the left-to-right sum around) */}
            <bdi {...letterHover(w.script, l.ch)} className="lt-l rounded px-0.5" lang={LANG[w.script]}>
              {l.ch === "\u0345" ? "ι" : l.ch}
            </bdi>{" "}
            {l.value}
          </span>
        ))}{" "}
        = <strong className="tabular-nums text-ink">{total}</strong>
      </span>
    </li>
  );
}

/**
 * "Did you know" (my brother, hub fee6cfd5: "remove puzzles or redo ... use it to reveal odd info or flashcards/etc
 * to cycle facts or cool tidbits"): one card at a time, Previous / Next / Surprise me, the arrow keys, and how many
 * you've seen (kept on this device, for the badge). Each card says whether it is a tradition (with where it is written)
 * or a curiosity, and every number on it is counted on the page.
 */
function Facts() {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const looked = useRef(false); // the deck has been on screen (the first card counts as seen only then)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's record is only readable after hydration
    setSeen(readSeen());
    setReady(true);
  }, []);
  const mark = (id: string) =>
    setSeen((prev) => {
      if (prev.indexOf(id) >= 0) return prev;
      const next = prev.concat(id);
      try {
        const own = JSON.parse(localStorage.getItem(LETTER_FACTS_KEY) ?? "[]");
        const list = Array.isArray(own) ? own.filter((x): x is string => typeof x === "string") : [];
        if (list.indexOf(id) < 0) localStorage.setItem(LETTER_FACTS_KEY, JSON.stringify(list.concat(id)));
      } catch {
        /* private mode: seen for this visit only */
      }
      return next;
    });
  // the card shown counts as seen once the deck has been on screen
  useEffect(() => {
    if (!ready) return;
    const id = LETTER_FACTS[at].id;
    if (looked.current) return mark(id);
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      looked.current = true;
      return mark(id);
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        looked.current = true;
        mark(id);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [at, ready]);
  const go = (i: number) => setAt((i + LETTER_FACTS.length) % LETTER_FACTS.length);
  const surprise = () => {
    const unseen = LETTER_FACTS.map((f, i) => (seen.indexOf(f.id) < 0 && i !== at ? i : -1)).filter((i) => i >= 0);
    const pool = unseen.length ? unseen : LETTER_FACTS.map((_, i) => i).filter((i) => i !== at);
    go(pool[Math.floor(Math.random() * pool.length)]);
  };
  const f = LETTER_FACTS[at];
  const done = LETTER_FACTS.filter((x) => seen.indexOf(x.id) >= 0).length;
  const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent";
  return (
    <LetterSection
      id="facts"
      hue={HUE.facts}
      glyph="✧"
      kicker="Did you know"
      title="Odd facts and old traditions"
      lede={
        <p>
          {LETTER_FACTS.length} cards of true, checkable tidbits: what the traditions themselves wrote down, and sums people have noticed. Every number is counted
          here, letter by letter. Curious, not proof.
        </p>
      }
    >
      {/* (the old #puzzles links land here) */}
      <span id="puzzles" aria-hidden className="block scroll-mt-28" />
      <div
        ref={box}
        className="max-w-3xl"
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).tagName === "A") return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            go(at + (e.key === "ArrowRight" ? 1 : -1));
          }
        }}
      >
        <article
          aria-roledescription="card"
          aria-labelledby="fact-title"
          aria-live="polite"
          className="relative overflow-hidden rounded-[1.75rem] px-5 py-6 md:px-8 md:py-7"
          style={{ background: `linear-gradient(150deg, ${tint(HUE.facts, 0.2)}, ${tint(HUE.facts, 0.06)} 55%, ${tint(HUE.famous, 0.08)})`, boxShadow: `inset 0 0 0 1px ${tint(HUE.facts, 0.3)}` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1 font-semibold uppercase tracking-[0.16em] text-ink" title={TAG[f.tag].says}>
              <span aria-hidden className="inline-block h-2 w-2 rounded-full" style={{ background: f.tag === "tradition" ? HUE.famous : HUE.facts }} />
              {TAG[f.tag].label}
            </span>
            <span className="tabular-nums text-muted">
              Card {at + 1} of {LETTER_FACTS.length}
            </span>
          </div>
          <p className="mt-4 font-serif text-4xl font-semibold leading-none tabular-nums text-ink md:text-5xl">{f.big}</p>
          <h3 id="fact-title" className="mt-3 font-serif text-xl font-semibold leading-snug text-ink md:text-2xl">
            {f.title}
          </h3>
          <p className="mt-2 text-base text-ink md:text-lg">{f.body}</p>
          {f.words && (
            <ul className="mt-4 space-y-1.5" aria-label="Counted here">
              {f.words.map((w) => (
                <FactWordRow key={w.word} w={w} />
              ))}
            </ul>
          )}
          {(f.source || f.link) && (
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              {f.source && <span className="text-muted">{f.source}</span>}
              {f.link &&
                (f.link.href.charAt(0) === "#" ? (
                  <a href={f.link.href} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
                    {f.link.text} →
                  </a>
                ) : (
                  <Link href={f.link.href} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
                    {f.link.text} →
                  </Link>
                ))}
            </p>
          )}
        </article>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => go(at - 1)} className={`${btn} bg-panel text-ink hover:bg-raised`} aria-label="Previous card">
            <span aria-hidden>←</span> Previous
          </button>
          <button type="button" onClick={() => go(at + 1)} className={`${btn} bg-accent text-accent-ink`} aria-label="Next card">
            Next <span aria-hidden>→</span>
          </button>
          <button type="button" onClick={surprise} className={`${btn} text-accent hover:underline`}>
            Surprise me
          </button>
          <span className="ms-auto text-sm text-muted" aria-live="polite">
            {ready ? (done === LETTER_FACTS.length ? `All ${done} seen` : `${done} of ${LETTER_FACTS.length} seen`) : " "}
          </span>
        </div>
        {/* how far through the deck: a dot per card, filled once seen (the one shown ringed) */}
        <div aria-hidden className="mt-3 flex flex-wrap gap-1.5">
          {LETTER_FACTS.map((x, i) => (
            <span
              key={x.id}
              className="h-2 w-2 rounded-full"
              style={{ background: seen.indexOf(x.id) >= 0 ? HUE.facts : "var(--line)", boxShadow: i === at ? `0 0 0 2px var(--paper), 0 0 0 3px ${HUE.facts}` : undefined }}
            />
          ))}
        </div>
      </div>
    </LetterSection>
  );
}

/* ---------------- the page ---------------- */

const SECTIONS: ShellSection[] = [
  { id: "tones", label: "Tones" },
  { id: "count", label: "Count a word" },
  { id: "famous", label: "Famous numbers" },
  { id: "verse", label: "Count a verse" },
  { id: "facts", label: "Did you know" },
  { id: "tables", label: "Letter key" },
];
const TAB_OF: Record<string, Tab> = { "#verse-gen": "gen", "#verse-jhn": "jhn", "#verse-fatiha": "fatiha" };

/**
 * Keeping "On this page" and the letter key in view while the page scrolls (my brother, hub fee6cfd5: "anchor 'letter
 * key' and 'on this page' so they dont scroll past view"). They were sticky already, but at ToolShell's top-20 (80px),
 * under a top bar ~94px tall: the rail's title went under the bar and the key's head was cut. Here, from 1024px the whole
 * rail (its title too) sticks just below the bar, and from 1280px the key does, no taller than the screen left (it
 * scrolls inside). --lt-bar is the bar's measured height; 94px until measured. Unlayered, so it wins over the
 * utilities. (The same fix belongs in tool-shell.tsx for every tool: see the hand-back.)
 */
const STICKY_CSS = `[data-letters]{--lt-top:calc(var(--lt-bar,94px) + 0.75rem)}
@media (min-width:1024px){[data-letters] nav[aria-label="On this page"]{position:sticky;top:var(--lt-top);align-self:start;z-index:1}[data-letters] nav[aria-label="On this page"]>ul{position:relative;top:auto}}
@media (min-width:1280px){[data-letters] aside{top:var(--lt-top)}[data-letters] .lt-key{max-height:calc(100vh - var(--lt-top) - 1rem)}}`;

/**
 * Below 1280px the letter key is at the end of the page: a round "Key" button at the foot of the screen goes there, and
 * then reads "Back" to return to the same place (my brother: the key should be easy to reach). On a computer the key
 * is the side panel, always in view, and the button isn't shown.
 */
function KeyJump() {
  const [from, setFrom] = useState<number | null>(null);
  // shown once the reader is past the opening (so it never covers the hero's lede on a phone; Fable, Dec 24)
  const [past, setPast] = useState(false);
  const scroller = () => document.getElementById("tables")?.closest("main") as HTMLElement | null;
  useEffect(() => {
    const sc = scroller();
    const tones = document.getElementById("tones");
    if (!sc || !tones) return;
    const on = () => setPast(tones.getBoundingClientRect().top < 140);
    on();
    sc.addEventListener("scroll", on, { passive: true });
    return () => sc.removeEventListener("scroll", on);
  }, []);
  // once the reader scrolls well away from the key, the button is "Key" again
  useEffect(() => {
    if (from === null) return;
    const sc = scroller();
    const key = document.getElementById("tables");
    if (!sc || !key) return;
    const on = () => {
      const r = key.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) setFrom(null);
    };
    sc.addEventListener("scroll", on, { passive: true });
    return () => sc.removeEventListener("scroll", on);
  }, [from]);
  const go = () => {
    const sc = scroller();
    const key = document.getElementById("tables");
    if (!sc || !key) return;
    if (from !== null) {
      sc.scrollTo({ top: from, behavior: scrollBehavior() });
      setFrom(null);
      return;
    }
    const top = sc.scrollTop;
    key.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    key.focus({ preventScroll: true });
    // (set after the jump starts, so its own scroll doesn't count as moving away)
    window.setTimeout(() => setFrom(top), 50);
  };
  return (
    <button
      type="button"
      onClick={go}
      aria-label={from !== null ? "Back to where you were" : "Go to the letter key"}
      className={`${past || from !== null ? "inline-flex" : "hidden"} fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] right-3 z-30 min-h-12 min-w-12 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 xl:hidden print:hidden`}
    >
      {from !== null ? (
        <>
          <span aria-hidden>↩</span> Back
        </>
      ) : (
        <>
          <span aria-hidden lang="he" className="font-serif text-lg leading-none">
            א
          </span>{" "}
          Key
        </>
      )}
    </button>
  );
}

export function LayersView() {
  const [view, setView] = useState<View>("helix");
  const [tab, setTabState] = useState<Tab>("gen");
  const setTab = (t: Tab) => {
    if (t !== tab) stopPlaying?.(); // (no tones carry over to another tab, least of all the Quran's)
    setTabState(t);
    letterFocus.script(TABS.filter((x) => x.id === t)[0].script);
  };
  const [scrollTo, setScrollTo] = useState("");
  // #verse-gen, #verse-jhn, #verse-fatiha (the lab's "Try this" links): open that tab and bring it into view
  useEffect(() => {
    const go = () => {
      const t = TAB_OF[window.location.hash];
      if (!t) return;
      stopPlaying?.();
      setTabState(t);
      letterFocus.script(TABS.filter((x) => x.id === t)[0].script);
      setScrollTo(window.location.hash.slice(1));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  useEffect(() => {
    if (!scrollTo) return;
    const el = document.getElementById(scrollTo);
    el?.scrollIntoView({ block: "start" });
    el?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- done once it is on the page
    setScrollTo("");
  }, [scrollTo, tab]);
  const steps: StartStep[] = [
    {
      label: "Hear Genesis 1:1 as tones",
      hint: "One tap: its letters as music",
      onClick: () => {
        setTab("gen");
        document.getElementById("tones")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        // (in the same tap, so the browser lets it make sound)
        window.dispatchEvent(new Event(PLAY_EVENT));
      },
    },
    { label: "Count a word or name", hint: "Type it in English: peace, love, David", href: "#count" },
    { label: "Famous numbers", hint: "26, 18, 666, 786 and more", href: "#famous" },
  ];
  // the top bar's height (with the Articles | Study lab tabs it is ~94px, taller than ToolShell's top-20 sticky offset,
  // so the rail's title and the key's head slid under it): the sticky rail and key sit just below it (STICKY_CSS)
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current;
    const bar = el?.querySelector(".sticky.top-0") as HTMLElement | null;
    if (!el || !bar) return;
    const set = () => el.style.setProperty("--lt-bar", `${Math.round(bar.getBoundingClientRect().height)}px`);
    set();
    window.addEventListener("resize", set);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(set);
    ro?.observe(bar);
    return () => {
      window.removeEventListener("resize", set);
      ro?.disconnect();
    };
  }, []);
  return (
    <ViewCtx.Provider value={{ view, setView }}>
      <LabPage>
        <LetterLight />
        <style>{STICKY_CSS}</style>
        <div ref={wrap} data-letters="">
        <ToolShell
          inside
          compact
          kicker="Letters as numbers"
          title="Every letter is a number"
          lede="Hear a verse as music, count any word or name, and meet the famous numbers."
          painting="/aleph-alpha-alif"
          actions={
            <button type="button" onClick={() => openAi()} className="min-h-11 rounded-full bg-panel px-4 text-sm font-medium text-ink outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent">
              ✦ Ask AI
            </button>
          }
          about={
            <div className="max-w-xl space-y-2 text-sm text-muted">
              <p>
                Hebrew, Greek and Arabic once had no separate digits: the alphabet was the number line, so every word has a sum. Count any word or verse here the
                traditional ways (Hebrew gematria, Greek isopsephy, Arabic abjad), see the famous numbers, and see three first verses drawn as beads (the Bible
                verses also played as tones).
              </p>
              <p>
                <strong className="text-ink">A traditional way of reading, not proof.</strong> In Judaism and Islam this counting is a living practice, used for teaching,
                memory, art and devotion. As evidence it proves nothing: every number is shared by many words (each count shows how many), so with enough spellings
                the method can find anything.
              </p>
              <p className="text-xs text-faint">The texts are never changed; we only count their letters.</p>
              <p>
                <Link href="/articles/letters-as-numbers" className="text-accent hover:underline">
                  Read the essay: the history behind these counts →
                </Link>
              </p>
            </div>
          }
          steps={steps}
          sections={SECTIONS}
          aside={<LetterKey />}
          after={<LettersFooter />}
        >
          <Tones tab={tab} setTab={setTab} />
          <WordCounter />
          <FamousNumbers />
          <VerseCounter />
          <Facts />
        </ToolShell>
        </div>
        <KeyJump />
        <LetterCaption />
      </LabPage>
    </ViewCtx.Provider>
  );
}

/** The page's foot, under the columns (so the letter key, below 1280px, comes before it): the essay and the credits. */
function LettersFooter() {
  return (
          /* the essay on the same subject (and it links back here: data/articles/letters-as-numbers, cross-links.ts) */
          <footer className="space-y-3 text-xs text-faint">
            <span aria-hidden className="mb-6 block h-px" style={{ background: "linear-gradient(to right, var(--line), transparent 70%)" }} />
            <Link href="/articles/letters-as-numbers" className="group block max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">The essay</span>
              <span className="mt-1 block font-serif text-xl font-semibold text-ink group-hover:text-accent">Letters as Numbers: Gematria, Abjad and the Sefer Yetzirah →</span>
              <span className="mt-1 block text-sm text-muted">The history behind these counts, from the rabbis and Irenaeus to Persian chronograms, and why the method can find anything.</span>
            </Link>
            <p className="max-w-3xl">
              Quran text from the Tanzil Project (
              <a href="https://tanzil.net" target="_blank" rel="noopener" className="underline">
                tanzil.net
              </a>
              ), licensed CC BY 3.0, shown verbatim. Hebrew: Westminster Leningrad Codex. Greek: Textus Receptus. English: King James Version and Pickthall (public
              domain). Hebrew and Greek words&rsquo; sounds and meanings: STEP Bible (Tyndale House, Cambridge), licensed{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" className="underline">
                CC BY 4.0
              </a>
              . Recitation:{" "}
              <a href="https://quran.com" target="_blank" rel="noopener" className="underline">
                Quran.com
              </a>
              , a project of the Quran Foundation, with thanks.
            </p>
            <p>
              <Link href="/" className="text-accent hover:underline">
                Verses Across
              </Link>
            </p>
          </footer>
  );
}
