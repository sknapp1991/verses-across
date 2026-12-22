"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export type WhoItem = { id: string; text: string; tradition: string; source: string; href: string; decoys: string[]; note?: string };
type Q = WhoItem & { options: string[] };

const ROUND = 10;
const BEST = "va-who-said-it:best:v1"; // localStorage: the best score of a round
const a = "underline decoration-line underline-offset-2 hover:text-ink";

function shuffle<T>(xs: T[]): T[] {
  const out = xs.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Ten questions, no two from the same tradition in a row when it can be helped. */
function deal(pool: WhoItem[]): Q[] {
  const picked: WhoItem[] = [];
  for (const it of shuffle(pool)) {
    if (picked.length === ROUND) break;
    if (picked.length && picked[picked.length - 1].tradition === it.tradition) continue;
    picked.push(it);
  }
  for (const it of shuffle(pool)) if (picked.length < ROUND && !picked.includes(it)) picked.push(it);
  return picked.map((it) => ({ ...it, options: shuffle([it.tradition, ...it.decoys.slice(0, 3)]) }));
}

export function WhoSaidIt({ pool }: { pool: WhoItem[] }) {
  const [qs, setQs] = useState<Q[] | null>(null); // dealt after mount, so the server and the browser agree
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  const start = useCallback(() => {
    setQs(deal(pool));
    setI(0);
    setPick(null);
    setScore(0);
  }, [pool]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the deal is random, so it happens after hydration
    start();
    try {
      setBest(Number(localStorage.getItem(BEST)) || 0);
    } catch {}
  }, [start]);

  if (!qs) return <p className="text-sm">Dealing the lines…</p>;

  if (i >= qs.length) {
    const msg = score === ROUND ? "Every one. Impressive." : score >= 7 ? "A well-read guesser." : score >= 4 ? "Not bad: the traditions say more of the same things than people expect." : "These are hard on purpose: the traditions often say the same things.";
    return (
      <section className="space-y-4 rounded-2xl border border-line bg-panel p-6 text-center" aria-live="polite">
        <p className="font-serif text-4xl font-semibold text-ink">
          {score} / {ROUND}
        </p>
        <p>{msg}</p>
        {best > 0 && <p className="text-sm">Your best: {Math.max(best, score)} / {ROUND}</p>}
        <button type="button" onClick={start} className="rounded-full bg-ink px-5 py-2 text-paper hover:opacity-90">
          Play again
        </button>
      </section>
    );
  }

  const q = qs[i];
  const answered = pick !== null;
  const choose = (t: string) => {
    if (answered) return;
    setPick(t);
    if (t === q.tradition) setScore((s) => s + 1);
  };
  const next = () => {
    const n = i + 1;
    if (n >= qs.length) {
      const final = score;
      try {
        if (final > (Number(localStorage.getItem(BEST)) || 0)) localStorage.setItem(BEST, String(final));
      } catch {}
      setBest((b) => Math.max(b, final));
    }
    setI(n);
    setPick(null);
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span>
          Line {i + 1} of {qs.length}
        </span>
        <span>Score {score}</span>
      </div>
      <blockquote className="whitespace-pre-line rounded-2xl border border-line bg-panel px-6 py-6 font-serif text-xl leading-relaxed text-ink md:text-2xl">
        &ldquo;{q.text}&rdquo;
      </blockquote>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Which tradition?">
        {q.options.map((t) => {
          const right = answered && t === q.tradition;
          const wrong = answered && t === pick && t !== q.tradition;
          return (
            <button
              key={t}
              type="button"
              onClick={() => choose(t)}
              disabled={answered}
              className={`rounded-xl border px-4 py-3 text-left transition ${
                right ? "border-emerald-600 bg-emerald-600/15 text-ink" : wrong ? "border-rose-600 bg-rose-600/10 text-ink" : "border-line bg-raised hover:border-ink"
              } ${answered && !right && !wrong ? "opacity-60" : ""}`}
            >
              {right && <span aria-hidden>✓ </span>}
              {wrong && <span aria-hidden>✗ </span>}
              {t}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="space-y-3 rounded-2xl border border-line bg-panel px-5 py-4" aria-live="polite">
          <p className="text-ink">
            {pick === q.tradition ? "Right: " : "It's from "}
            <strong>{q.tradition}</strong>.
          </p>
          <p className="text-sm">
            <Link href={q.href} className={a}>
              {q.source}
            </Link>
            {q.note ? ` · ${q.note}` : ""}
          </p>
          <button type="button" onClick={next} className="rounded-full bg-ink px-5 py-2 text-paper hover:opacity-90">
            {i + 1 < qs.length ? "Next line" : "See your score"}
          </button>
        </div>
      )}
    </section>
  );
}
