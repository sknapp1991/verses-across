"use client";
/**
 * The helper's cards in the chat (owner idea, Dec 15: it can ask questions, show a plan before saving it, and set the
 * app up, always with the reader's OK): tap-answer questions, a plan preview (Save / Change something) and a settings
 * confirm card (Apply / Not now). Nothing here happens until the reader taps; what they tapped is kept on the action
 * line (ai-chat.ts setCardState) so a reloaded conversation shows it answered. Plain buttons, no new browser APIs.
 */
import { useState } from "react";
import { answerChoice, runAction, sendAi, setCardState, type ActionLine } from "@/lib/ai-chat";
import { applySettingChanges, saveProposedPlan } from "@/lib/helper-actions";
import { describeChanges } from "@/lib/helper/setup";
import { isCardAction } from "@/lib/helper/protocol";
import { findBook, chapterTitle, type BookRef } from "@/lib/catalog";
import { toast } from "@/lib/ui-store";

const btn = "min-h-10 rounded-full border px-3.5 py-1.5 text-left text-sm";
const choiceBtn = `${btn} border-accent/40 bg-accent-soft/50 text-ink hover:border-accent hover:bg-accent-soft disabled:opacity-50`;
const refText = (r: BookRef) => chapterTitle(findBook(r.work, r.book), r.chapter, r.book);

/** The cards of one answer. `live`: it is the newest answer and nothing is being written, so its questions can be tapped. */
export function HelperCards({ actions, msg, live }: { actions: ActionLine[]; msg: number; live: boolean }) {
  const cards = actions.map((a, i) => ({ a, i })).filter(({ a }) => isCardAction(a.action));
  if (!cards.length) return null;
  return (
    <div className="mt-2 space-y-2">
      {cards.map(({ a, i }) =>
        a.action.kind === "ask_choice" ? (
          <ChoiceCard key={i} line={a} msg={msg} idx={i} live={live} />
        ) : a.action.kind === "propose_plan" ? (
          <PlanCard key={i} line={a} msg={msg} idx={i} />
        ) : (
          <SettingsCard key={i} line={a} msg={msg} idx={i} />
        ),
      )}
    </div>
  );
}

function ChoiceCard({ line, msg, idx, live }: { line: ActionLine; msg: number; idx: number; live: boolean }) {
  const q = line.action as Extract<ActionLine["action"], { kind: "ask_choice" }>;
  const open = live && !line.state;
  return (
    <div className="rounded-xl border border-line bg-raised p-3">
      <p className="mb-2 font-medium text-ink">{q.question}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={q.question}>
        {q.options.map((o) => (
          <button
            key={o}
            type="button"
            disabled={!open}
            onClick={() => answerChoice(msg, idx, o)}
            aria-pressed={line.picked === o}
            className={`${choiceBtn} ${line.picked === o ? "!border-accent !bg-accent-soft !opacity-100 font-medium" : ""}`}
          >
            {o}
          </button>
        ))}
      </div>
      {open && q.allowOther && <p className="mt-2 text-xs text-muted">Or type your own answer below.</p>}
    </div>
  );
}

function PlanCard({ line, msg, idx }: { line: ActionLine; msg: number; idx: number }) {
  const p = line.action as Extract<ActionLine["action"], { kind: "propose_plan" }>;
  const [all, setAll] = useState(false);
  const shown = all ? p.days : p.days.slice(0, 4);
  return (
    <div className="rounded-xl border border-line bg-raised p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-faint">Plan preview</p>
      <p className="font-serif text-base font-semibold text-ink">{p.title}</p>
      <p className="mb-1 text-xs text-muted">
        {p.days.length} day{p.days.length === 1 ? "" : "s"}
      </p>
      <ol className="space-y-1 text-sm">
        {shown.map((d, n) => (
          <li key={n}>
            <span className="font-medium text-ink">
              Day {n + 1}: {d.refs.map(refText).join(", ")}
            </span>
            {d.note && <span className="block text-xs text-muted">{d.note}</span>}
          </li>
        ))}
      </ol>
      {p.days.length > 4 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1 min-h-9 text-xs font-medium text-accent-text underline-offset-2 hover:underline">
          {all ? "Show fewer days" : `Show all ${p.days.length} days`}
        </button>
      )}
      {line.state === "saved" ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink">Saved. It starts today.</span>
          <button type="button" onClick={() => runAction({ action: { kind: "open_panel", panel: "plans" }, line: "Opened Guided reading" })} className={choiceBtn}>
            Open my plan
          </button>
        </div>
      ) : line.state === "dismissed" ? (
        <p className="mt-2 text-xs text-muted">Not saved. Changing it…</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (saveProposedPlan(p)) {
                setCardState(msg, idx, { state: "saved" });
                toast("Plan saved in Guided reading");
              } else toast("Couldn’t save the plan on this device");
            }}
            className={`${btn} border-accent bg-accent font-medium text-accent-ink hover:opacity-90`}
          >
            Save plan
          </button>
          <button
            type="button"
            onClick={() => {
              setCardState(msg, idx, { state: "dismissed" });
              void sendAi("I'd like to change something about that plan.");
            }}
            className={choiceBtn}
          >
            Change something
          </button>
        </div>
      )}
    </div>
  );
}

function SettingsCard({ line, msg, idx }: { line: ActionLine; msg: number; idx: number }) {
  const s = line.action as Extract<ActionLine["action"], { kind: "propose_settings" }>;
  return (
    <div className="rounded-xl border border-line bg-raised p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-faint">Suggested setup</p>
      <ul className="my-1 list-disc space-y-0.5 pl-5 text-sm text-ink">
        {describeChanges(s.changes).map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="text-xs text-muted">Nothing changes until you tap Apply. You can change any of it later in Settings.</p>
      {line.state === "applied" ? (
        <p className="mt-2 text-sm text-ink">Done. Applied.</p>
      ) : line.state === "dismissed" ? (
        <p className="mt-2 text-xs text-muted">Not now. Nothing was changed.</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (applySettingChanges(s.changes)) {
                setCardState(msg, idx, { state: "applied" });
                toast("Set up");
              } else toast("Couldn’t apply that on this screen");
            }}
            className={`${btn} border-accent bg-accent font-medium text-accent-ink hover:opacity-90`}
          >
            Apply
          </button>
          <button type="button" onClick={() => setCardState(msg, idx, { state: "dismissed" })} className={choiceBtn}>
            Not now
          </button>
        </div>
      )}
    </div>
  );
}
