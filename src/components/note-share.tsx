"use client";
/**
 * Under a note in the verse menu (Dec 29, shared study notes: src/lib/note-share.ts): "Send to a group", shown only to
 * a reader in at least one study group (and not in Private mode). Nothing is shared unless they tap it, pick the group
 * (when they have more than one) and tap Send, each time. Then the note shows "Shared to <group>" with "Take back",
 * which removes the card from the group's chat (saying that anyone who already saw it may have read it).
 */
import { useRef, useState } from "react";
import { useT } from "@/i18n/use-t";
import { useGroups } from "@/lib/groups";
import { usePrivate } from "@/lib/privacy";
import { sendNoteToGroup, takeBackNote } from "@/lib/group-share";
import { canShareNote, noteWillClip, useNoteShares, type SentNote } from "@/lib/note-share";
import { toast } from "@/lib/ui-store";
import { UsersIcon } from "./icons";

const link = "inline-flex min-h-9 items-center underline underline-offset-2 hover:text-ink";

export function NoteShare({ noteId, note, label, href, beforeSend }: { noteId: string; note: string; label: string; href: string; beforeSend?: () => void }) {
  const tr = useT();
  const groups = useGroups();
  const privateMode = usePrivate();
  const shares = useNoteShares(
    noteId,
    groups.map((g) => g.code),
  );
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [asking, setAsking] = useState<SentNote | null>(null);
  const lock = useRef(false); // (Fable, Dec 29) a double tap sends or takes back once
  const nameOf = (code: string) => groups.find((g) => g.code === code)?.name || tr("verse.noteGroupNoName");
  const sharedTo = new Set(shares.map((s) => s.code));
  const free = groups.filter((g) => !sharedTo.has(g.code));
  const chosen = free.length === 1 ? free[0].code : pick;
  const canSend = canShareNote(free, privateMode, note);

  if (!shares.length && !canSend) return null;

  const send = async () => {
    if (!chosen || lock.current) return;
    lock.current = true;
    beforeSend?.();
    setBusy(true);
    setErr(null);
    const e = await sendNoteToGroup(chosen, noteId, { label, text: note, href });
    lock.current = false;
    setBusy(false);
    if (e) return setErr(e);
    setOpen(false);
    setPick(null);
    toast(tr("verse.noteSent", { group: nameOf(chosen) }));
  };
  const takeBack = async (s: SentNote) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setErr(null);
    const e = await takeBackNote(s.code, s.msg);
    lock.current = false;
    setBusy(false);
    setAsking(null);
    if (e) return setErr(e);
    toast(tr("verse.noteTakenBack", { group: nameOf(s.code) }));
  };

  return (
    <div className="space-y-1 px-1 text-xs text-muted">
      {shares.map((s) => (
        <div key={s.msg}>
          <p className="flex flex-wrap items-center gap-x-2">
            <span>
              <UsersIcon width={14} height={14} className="mr-1 inline-block align-[-2px]" aria-hidden />
              {tr("verse.noteSharedTo", { group: nameOf(s.code) })}
              {s.text !== note.trim() && note.trim() ? <span className="text-faint"> {tr("verse.noteSharedOld")}</span> : null}
            </span>
            {asking?.msg !== s.msg && (
              <button type="button" disabled={busy} onClick={() => setAsking(s)} className={link}>
                {tr("verse.noteTakeBack")}
              </button>
            )}
          </p>
          {asking?.msg === s.msg && (
            <p role="alert" className="mt-0.5 leading-snug">
              {tr("verse.noteTakeBackAsk", { group: nameOf(s.code) })}{" "}
              <button type="button" disabled={busy} onClick={() => void takeBack(s)} className={`${link} font-semibold text-accent`}>
                {busy ? tr("verse.noteWorking") : tr("verse.noteTakeBackGo")}
              </button>{" "}
              ·{" "}
              <button type="button" disabled={busy} onClick={() => setAsking(null)} className={link}>
                {tr("verse.noteKeep")}
              </button>
            </p>
          )}
        </div>
      ))}
      {canSend && !open && (
        <button type="button" onClick={() => setOpen(true)} className={`${link} gap-1 text-accent`}>
          <UsersIcon width={14} height={14} aria-hidden /> {tr(groups.length === 1 ? "verse.toMyGroup" : "verse.toAGroup")}
        </button>
      )}
      {canSend && open && (
        <div className="space-y-1.5 border-l-2 border-line pl-3">
          {free.length > 1 && (
            <div role="radiogroup" aria-label={tr("verse.notePick")} className="flex flex-wrap gap-1.5">
              {free.map((g) => (
                <button
                  key={g.code}
                  type="button"
                  role="radio"
                  aria-checked={pick === g.code}
                  onClick={() => setPick(g.code)}
                  className={`min-h-9 rounded-full border px-3 text-xs ${pick === g.code ? "border-accent bg-accent-soft text-accent" : "border-line text-ink hover:bg-raised"}`}
                >
                  {g.name || tr("verse.noteGroupNoName")}
                </button>
              ))}
            </div>
          )}
          <p className="leading-snug">{chosen ? tr("verse.noteWhoReads", { group: nameOf(chosen) }) : tr("verse.notePick")}</p>
          {noteWillClip({ label, text: note, href }) && <p className="leading-snug text-faint">{tr("verse.noteTooLong")}</p>}
          <p className="flex flex-wrap items-center gap-x-3">
            <button type="button" disabled={!chosen || busy} onClick={() => void send()} className={`${link} font-semibold text-accent disabled:opacity-50`}>
              {busy ? tr("verse.noteWorking") : tr("verse.noteSendGo")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setPick(null);
                setErr(null);
              }}
              className={link}
            >
              {tr("verse.noteCancel")}
            </button>
          </p>
        </div>
      )}
      {err && (
        <p role="alert" className="text-red-600">
          {err}
        </p>
      )}
    </div>
  );
}

/** (Dec 29) A quiet line under a note in My Study: "Shared to <group>" (only groups this device is still in). */
export function NoteSharedLine({ noteId }: { noteId: string }) {
  const tr = useT();
  const groups = useGroups();
  const shares = useNoteShares(
    noteId,
    groups.map((g) => g.code),
  );
  if (!shares.length) return null;
  const names = [...new Set(shares.map((s) => groups.find((g) => g.code === s.code)?.name || tr("verse.noteGroupNoName")))];
  return (
    <span className="mt-0.5 flex items-center gap-1 text-[11px] text-faint">
      <UsersIcon width={11} height={11} aria-hidden />
      {tr("verse.noteSharedTo", { group: names.join(", ") })}
    </span>
  );
}
