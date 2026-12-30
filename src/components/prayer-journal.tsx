"use client";
/**
 * The prayer journal (/prayers; lib/prayers.ts). Write a prayer and save it; "Pick one" draws a waiting prayer like a
 * prayer jar; mark a prayer answered on a date with an optional line; answered prayers stay, with their date. Everything
 * stays on this device. Deleting asks once, inline. Plain words, no streaks, counts or badges.
 */
import { useEffect, useId, useState } from "react";
import { addPrayer, answerPrayer, dayLabel, drawPrayer, MAX_NOTE, MAX_TEXT, newPrayerId, prayersStorageBroken, removePrayer, savePrayers, today, unanswerPrayer, usePrayers, type Prayer } from "@/lib/prayers";

const btn = "inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-raised px-4 text-sm font-medium text-ink hover:border-faint";
const mainBtn = "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink hover:opacity-90 disabled:opacity-50";
const small = "inline-flex min-h-11 items-center px-2 text-sm text-muted underline underline-offset-2 hover:text-ink";
const field = "w-full rounded-lg border border-line bg-panel px-3 py-2 text-base text-ink";

export function PrayerJournal() {
  const list = usePrayers();
  const [text, setText] = useState("");
  const [drawn, setDrawn] = useState<string | null>(null);
  const [error, setError] = useState("");
  const boxId = useId();
  // read after mount (the server's first render can't know), so the page hydrates the same
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a browser-only fact, read after the store
    setBroken(prayersStorageBroken());
  }, [list]);

  const save = (next: Prayer[]) => {
    const ok = savePrayers(next);
    setError(ok ? "" : "This device didn't let us save the prayer. Your words are still in the box; copy them somewhere safe.");
    return ok;
  };
  const waiting = list.filter((p) => !p.answeredOn);
  const answered = list.filter((p) => p.answeredOn).sort((a, b) => (b.answeredOn ?? "").localeCompare(a.answeredOn ?? ""));
  const picked = drawn ? list.find((p) => p.id === drawn && !p.answeredOn) ?? null : null;

  return (
    <div className="space-y-8">
      {broken && (
        <p role="alert" className="rounded-lg bg-raised px-3 py-2 text-sm text-ink">
          This browser isn&rsquo;t letting the site keep anything on this device, so prayers can&rsquo;t be saved here.
        </p>
      )}

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          if (save(addPrayer(list, text, Date.now(), newPrayerId()))) setText("");
        }}
      >
        <label htmlFor={boxId} className="block font-serif text-lg font-semibold text-ink">
          Write a prayer
        </label>
        <textarea id={boxId} value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_TEXT} rows={3} className={field} placeholder="In your own words…" />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={mainBtn} disabled={!text.trim()}>
            Save prayer
          </button>
          {text.length > MAX_TEXT - 100 && (
            <span className="text-xs text-muted">
              {text.length} of {MAX_TEXT} characters
            </span>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-ink">
            {error}
          </p>
        )}
      </form>

      <section aria-labelledby="jar" className="space-y-3 rounded-2xl border border-line bg-raised p-4">
        <h2 id="jar" className="font-serif text-lg font-semibold text-ink">
          Prayer jar
        </h2>
        <p className="text-sm">Like drawing a slip from a jar: one prayer you&rsquo;re still waiting on, to pray today.</p>
        <button type="button" className={btn} disabled={!waiting.length} onClick={() => setDrawn(drawPrayer(list, Math.random(), drawn)?.id ?? null)}>
          {picked ? "Pick another" : "Pick one"}
        </button>
        {!waiting.length && <p className="text-sm">Prayers you save will go in the jar.</p>}
        <div aria-live="polite">
          {picked && <p className="whitespace-pre-wrap rounded-xl border border-accent bg-panel px-4 py-3 font-serif text-lg text-ink">{picked.text}</p>}
        </div>
      </section>

      <section aria-labelledby="waiting" className="space-y-3">
        <h2 id="waiting" className="font-serif text-xl font-semibold text-ink">
          Waiting
        </h2>
        {waiting.length === 0 ? (
          <p className="text-sm">Nothing here yet.</p>
        ) : (
          <ul className="space-y-3">
            {waiting.map((p) => (
              <PrayerRow key={p.id} p={p} list={list} />
            ))}
          </ul>
        )}
      </section>

      {answered.length > 0 && (
        <section aria-labelledby="answered" className="space-y-3">
          <h2 id="answered" className="font-serif text-xl font-semibold text-ink">
            Answered
          </h2>
          <ul className="space-y-3">
            {answered.map((p) => (
              <PrayerRow key={p.id} p={p} list={list} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Each row shows its own message when this device refuses a change (full, or storage blocked). */
const FAILED = {
  answer: "This device didn't let us save that. The prayer is still marked as waiting.",
  unanswer: "This device didn't let us save that. The prayer is still marked as answered.",
  delete: "This device didn't let us delete it. The prayer is still here.",
} as const;

function PrayerRow({ p, list }: { p: Prayer; list: Prayer[] }) {
  const [mode, setMode] = useState<"" | "answer" | "delete">("");
  const [failed, setFailed] = useState("");
  const save = (next: Prayer[], what: keyof typeof FAILED) => {
    const ok = savePrayers(next);
    setFailed(ok ? "" : FAILED[what]);
    return ok;
  };
  const [day, setDay] = useState(today());
  const [note, setNote] = useState("");
  const dateId = useId();
  const noteId = useId();
  return (
    <li className="space-y-2 rounded-2xl border border-line bg-panel p-4">
      <p className="whitespace-pre-wrap text-ink">{p.text}</p>
      <p className="text-xs text-faint">Written {dayLabel(today(new Date(p.createdAt)))}</p>
      {p.answeredOn && (
        <p className="text-sm text-ink">
          <strong className="font-semibold">Answered {dayLabel(p.answeredOn)}.</strong> {p.answerNote}
        </p>
      )}

      {mode === "answer" && (
        <form
          className="space-y-2 rounded-xl bg-raised p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (save(answerPrayer(list, p.id, day || today(), note), "answer")) setMode("");
          }}
        >
          <label htmlFor={dateId} className="block text-sm font-medium text-ink">
            Answered on
          </label>
          <input id={dateId} type="date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} className={field} />
          <label htmlFor={noteId} className="block text-sm font-medium text-ink">
            How? (optional)
          </label>
          <input id={noteId} type="text" value={note} maxLength={MAX_NOTE} onChange={(e) => setNote(e.target.value)} className={field} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={mainBtn}>
              Save
            </button>
            <button type="button" className={btn} onClick={() => setMode("")}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {mode === "delete" && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink" role="group" aria-label="Delete this prayer?">
          Delete this prayer?
          <button type="button" className={btn} onClick={() => save(removePrayer(list, p.id), "delete") || setMode("")}>
            Delete
          </button>
          <button type="button" className={btn} onClick={() => setMode("")}>
            Keep it
          </button>
        </p>
      )}

      {failed && (
        <p role="alert" className="text-sm text-ink">
          {failed}
        </p>
      )}

      {mode === "" && (
        <div className="flex flex-wrap gap-x-2">
          {p.answeredOn ? (
            <button type="button" className={small} onClick={() => save(unanswerPrayer(list, p.id), "unanswer")}>
              Still waiting
            </button>
          ) : (
            <button type="button" className={small} onClick={() => setMode("answer")}>
              Mark answered
            </button>
          )}
          <button type="button" className={small} onClick={() => setMode("delete")}>
            Delete
          </button>
        </div>
      )}
    </li>
  );
}
