"use client";
/**
 * The small chat window in a study group (hub a3b33a99), in the same spot as the Invite card: names in their own
 * colour, the time, ✓ once a message is stored, and "/w name message" for a whisper (pink) only the two of you can
 * read. While open and visible it checks for new messages every 15 s, every 5 s for a minute after anything
 * happens, and pauses a minute if the server says too many requests (the limit is shared per network: one home's
 * or church's Wi-Fi).
 * Safety (Dec 22, docs/psychology-for-people-and-ai.md rec. 6): the group norms on top (and the leader's own line), and
 * one ⋯ menu on each message from someone else (in every mode, so Simple mode gets no new buttons): hide it, mute its
 * sender (on this device), report it. src/lib/group-safety.ts keeps the mutes and hidden messages.
 * (Dec 23) The leader and co-leaders also get "Remove from group…" there (`onRemove`; the confirm is in
 * groups-section.tsx), and a removed member reads on without the message box.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { deleteMyLine, ensureWhisperKeys, loadChat, loadTakenBack, sendChat, takenBackSince, type ChatLine } from "@/lib/group-chat";
import { getGroups, reportChatMessage, type Member, type MyGroup } from "@/lib/groups";
import { buildMessageReport, lineView, readDismissed, readSafety, safetyVersion, setDismissed, setHidden, setMuted, subscribeSafety } from "@/lib/group-safety";
import { GROUP_NORMS, LISTING, MESSAGE_REPORT_REASONS } from "@/lib/open-groups";
import { Modal } from "./modal";
import { CloseIcon } from "./icons";
import { markChatSeen } from "@/lib/group-unread";
import { parseVerseMessage, setPendingVerse, usePendingVerse, verseMessage } from "@/lib/group-share";
import { dropShare, isNoteMessage, parseNoteMessage } from "@/lib/note-share";
import { hex } from "@/lib/secret-code";
import Link from "next/link";

/** (Dec 29) A study note someone sent from the verse menu (src/lib/note-share.ts): the verse, then their words. */
function NoteCard({ text }: { text: string }) {
  const n = parseNoteMessage(text);
  if (!n) return <span className="text-ink">{text}</span>;
  const body = (
    <>
      <span className="block text-xs font-semibold text-accent">📝 Note on {n.label}</span>
      <span className="mt-0.5 block whitespace-pre-line text-[15px] leading-snug text-ink">{n.text}</span>
    </>
  );
  return n.path ? (
    <Link href={n.path} className="mt-1 block rounded-lg border-l-2 border-accent bg-raised px-3 py-2 hover:bg-panel">
      {body}
      <span className="mt-1 block text-[11px] text-faint">Open the passage →</span>
    </Link>
  ) : (
    <span className="mt-1 block rounded-lg border-l-2 border-accent bg-raised px-3 py-2">{body}</span>
  );
}

/** A verse sent from the verse menu (chat v2, hub 9e229ae8): a card; tap it and you're at that passage. */
function VerseCard({ text }: { text: string }) {
  const v = parseVerseMessage(text);
  if (!v) return <span className="text-ink">{text}</span>;
  const body = (
    <>
      <span className="block text-xs font-semibold text-accent">📖 {v.label}</span>
      <span className="mt-0.5 block font-serif text-[15px] leading-snug text-ink">“{v.text}”</span>
    </>
  );
  return v.path ? (
    <Link href={v.path} className="mt-1 block rounded-lg border border-line bg-raised px-3 py-2 hover:border-accent">
      {body}
      <span className="mt-1 block text-[11px] text-faint">Open the passage →</span>
    </Link>
  ) : (
    <span className="mt-1 block rounded-lg border border-line bg-raised px-3 py-2">{body}</span>
  );
}

/** A colour per person (the same on every device): a hue from their member id, lightness from the theme. */
const hue = (id: string) => parseInt(id.slice(0, 6), 16) % 360;
const time = (t: number) => {
  const d = new Date(t);
  const today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString([], today ? { hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};
const SLOW = 15_000;
const FAST = 5_000;

/** This group's mutes and hidden messages, kept fresh when they change (on this device only). */
export function useGroupSafety(code: string) {
  const v = useSyncExternalStore(subscribeSafety, safetyVersion, () => -1);
  return v < 0 ? { muted: [], hidden: [] } : readSafety(code);
}
/** (Dec 29) This group's dismissed "took back a message" lines (on this device only). */
function useDismissed(code: string): string[] {
  const v = useSyncExternalStore(subscribeSafety, safetyVersion, () => -1);
  return v < 0 ? [] : readDismissed(code);
}

/**
 * The ⋯ on one message (Dec 22): a small menu that opens under the line (inline, so the chat's scroll box never cuts it
 * off). Real buttons; arrow keys move, Escape closes and goes back to ⋯.
 */
export function MessageMenu({ id, label, items }: { id: string; label: string; items: { label: string; onSelect: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const away = (e: Event) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
    };
  }, [open]);
  const close = () => {
    setOpen(false);
    btnRef.current?.focus();
  };
  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title="More"
        className="-my-2 ml-1 inline-flex h-9 w-9 items-center justify-center rounded-md align-middle text-faint hover:bg-raised hover:text-ink"
      >
        ⋯
      </button>
      {open && (
        <div
          ref={menu}
          role="menu"
          aria-label={label}
          onKeyDown={(e) => {
            const all = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
            const at = all.indexOf(document.activeElement as HTMLButtonElement);
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
              e.preventDefault();
              all[(at + 1) % all.length]?.focus();
            } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
              e.preventDefault();
              all[(at - 1 + all.length) % all.length]?.focus();
            } else if (e.key === "Tab") {
              // (Fable, Dec 22) Tab leaves the menu: closed, and focus back on its ⋯
              e.preventDefault();
              close();
            }
          }}
          className="mt-1 flex flex-wrap gap-1.5"
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
              className="min-h-9 rounded-full border border-line bg-panel px-3 text-xs text-ink hover:bg-raised"
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Report one message (Dec 22): why, a note, and its words only if the reader ticks it; then an offer to mute. */
function ReportMessage({ g, line, name, muted, onClose }: { g: MyGroup; line: ChatLine; name: string; muted: boolean; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [include, setInclude] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const head = (title: string) => (
    <div className="flex items-center justify-between">
      <h2 className="font-serif text-lg font-semibold text-ink">{title}</h2>
      <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
        <CloseIcon />
      </button>
    </div>
  );
  if (sent)
    return (
      <div className="space-y-3 px-4 py-3 text-sm">
        {head("Thank you")}
        <p>Your report is with the team. They can take an open group out of the directory. The group&rsquo;s leader and co-leaders can remove someone from the group. Muting works right away.</p>
        {!muted && <p className="text-muted">Would you like to mute {name} too? Their messages will fold away on this device. You can unmute them any time.</p>}
        <div className="flex gap-2">
          {!muted && (
            <button
              type="button"
              onClick={() => {
                setMuted(g.code, line.from, true);
                onClose();
              }}
              className="min-h-10 flex-1 rounded-lg bg-accent px-3 text-sm font-medium text-accent-ink"
            >
              Mute {name}
            </button>
          )}
          <button type="button" onClick={onClose} className="min-h-10 flex-1 rounded-lg border border-line px-3 text-sm text-ink hover:bg-raised">
            {muted ? "Done" : "Not now"}
          </button>
        </div>
      </div>
    );
  return (
    <form
      className="space-y-3 px-4 py-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!reason) return setErr("Pick what's wrong.");
        setBusy(true);
        setErr(null);
        try {
          const me = getGroups().find((x) => x.code === g.code) ?? g;
          // (Dec 29) the hash of its sealed bytes: a message its sender took back can still be reported with it; one known
          // only from the server's record (the chat was reopened) goes by its id alone
          const ctHash = line.ct ? hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(line.ct))) : undefined;
          await reportChatMessage(me, buildMessageReport({ msgId: line.id, reason, note, includeText: include && !line.record, text: line.text, ctHash, record: line.record }));
          setSent(true);
        } catch (x) {
          setErr((x as Error).message);
        }
        setBusy(false);
      }}
    >
      {head("Report this message")}
      {line.record ? (
        <p className="rounded-lg bg-raised px-3 py-2 text-xs text-muted">
          <span className="font-semibold text-ink">{name}</span> took back {line.whisper ? "a whisper to you" : "a message"} sent {time(line.at)}. Its words
          aren&rsquo;t kept, so they can&rsquo;t be sent.
        </p>
      ) : (
        <p className="line-clamp-3 rounded-lg bg-raised px-3 py-2 text-xs text-muted">
          <span className="font-semibold text-ink">{line.whisper ? `${name} whispered` : name}:</span> {line.text}
        </p>
      )}
      {/* real radio buttons drawn as pills (Fable, Dec 22): arrow keys move between them, as with any radio group */}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">What&apos;s wrong?</legend>
        {MESSAGE_REPORT_REASONS.map((r) => (
          <label key={r.id} className="relative">
            <input type="radio" name={`report-${line.id}`} value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            <span
              className={`flex min-h-9 items-center rounded-full border px-3 text-sm peer-focus-visible:ring-2 peer-focus-visible:ring-accent/60 ${reason === r.id ? "border-accent bg-accent-soft font-medium text-ink" : "border-line text-muted hover:bg-raised"}`}
            >
              {r.label}
            </span>
          </label>
        ))}
      </fieldset>
      {!line.record && (
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
        <span>
          <span className="text-ink">Send the team the words of this message</span>
          <span className="block text-xs text-faint">The chat is sealed, so the team can&rsquo;t read it. Only this one message goes, and only if you tick this.</span>
        </span>
      </label>
      )}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={LISTING.note}
        rows={3}
        placeholder="Anything the team should know (optional)"
        aria-label="Note for the team"
        className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
      />
      <p className="text-xs text-faint">
        {line.record
          ? "The team sees your reason, your note, and which member sent it."
          : line.takenBack
            ? <>The team sees your reason, your note, which member sent it, and the message&rsquo;s words if you send them.</>
            : <>The team sees the reason, your note, and the message&rsquo;s words if you send them.</>}{" "}
        They don&rsquo;t see your name. In a whisper or a small group,
        the other person may guess who reported.
      </p>
      {err && (
        <p role="alert" className="text-ink">
          {err}
        </p>
      )}
      <button type="submit" disabled={busy} className="min-h-10 w-full rounded-lg bg-accent px-3 text-sm font-medium text-accent-ink disabled:opacity-60">
        {busy ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}

/** `showNorms`: the group norms on top (open groups only; a private group shows just its leader's line, if any). */
export function GroupChat({
  g,
  members,
  onKeysMade,
  onStale,
  tall = false,
  norm,
  showNorms = false,
  removed = false,
  moved = false,
  canRemove,
  onRemove,
}: {
  g: MyGroup;
  members: Member[];
  onKeysMade: () => void;
  onStale: () => void;
  tall?: boolean;
  norm?: string | null;
  showNorms?: boolean;
  /** (Dec 23) I was removed from this group: read only */
  removed?: boolean;
  /** (Dec 23, step 2) the group moved to a new code: read only */
  moved?: boolean;
  /** (Dec 23) whether I may remove this member (the same rule as the server's), and asking to (a confirm follows) */
  canRemove?: (id: string) => boolean;
  onRemove?: (id: string) => void;
}) {
  const pendingVerse = usePendingVerse();
  const safety = useGroupSafety(g.code);
  // muted members' messages opened with "Show" (this time only), and the message being reported
  const [revealed, setRevealed] = useState<string[]>([]);
  const [reporting, setReporting] = useState<ChatLine | null>(null);
  // (Dec 29) my own note card being taken back (asked first, inline under it)
  const [takingBack, setTakingBack] = useState<string | null>(null);
  const [takeBusy, setTakeBusy] = useState(false);
  const takeLock = useRef(false); // (a double tap sends one request)
  // (Dec 29, Fable) others' messages that vanished from the server while this chat was open (their sender took them
  // back): still shown as a line with Report…, so taking a message back can't be used to dodge a report. This visit only.
  const takenBack = useRef(new Map<string, ChatLine>());
  // (Dec 29, Fable follow-up) and those taken back before this visit, from the server's records (once per opening)
  const dismissed = useDismissed(g.code);
  const lastLines = useRef<ChatLine[]>([]);
  const [lines, setLines] = useState<ChatLine[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const etag = useRef<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const busyUntil = useRef(0); // after activity: check often until then
  const pauseUntil = useRef(0); // after "too many requests"
  const gen = useRef(0); // only the newest check's answer counts
  const staleAt = useRef(0);
  const count = useRef(-1); // lines last shown (a change = activity: check often for a minute)
  const names = new Map(members.map((m) => [m.id, m]));

  // This device's whisper keys, the first time the chat opens (then my card carries the public half).
  useEffect(() => {
    if (g.dh) return;
    void ensureWhisperKeys(g.code).then((x) => x && onKeysMade());
  }, [g.code, g.dh, onKeysMade]);

  const poll = useCallback(async () => {
    if (Date.now() < pauseUntil.current) return;
    const me = getGroups().find((x) => x.code === g.code);
    if (!me) return;
    const my = ++gen.current;
    try {
      const r = await loadChat(me, members, etag.current);
      if (my !== gen.current) return;
      if (r !== "same") {
        if (count.current >= 0 && r.lines.length !== count.current) busyUntil.current = Date.now() + 60_000;
        count.current = r.lines.length;
        etag.current = r.etag;
        // gone since the last look, but not by age or the 300-message trim: taken back by its sender
        for (const l of takenBackSince(lastLines.current, r.raw)) takenBack.current.set(l.id, l);
        lastLines.current = r.lines;
        setLines([...r.lines, ...takenBack.current.values()].sort((a, b) => a.at - b.at));
        // shown: nothing up to the newest line is unread any more (the unread dot, hub a92da77c)
        if (r.lines.length) markChatSeen(g.code, Math.max(...r.lines.map((l) => l.at)));
        // someone new, or a whisper key we don't have yet: reload the group's list (at most every 20 s)
        if (r.stale && Date.now() - staleAt.current > 20_000) {
          staleAt.current = Date.now();
          onStale();
        }
      }
      setErr(null);
    } catch (e) {
      if (my !== gen.current) return;
      const msg = (e as Error).message;
      if (/too many/i.test(msg)) pauseUntil.current = Date.now() + 60_000;
      setErr(msg);
    }
  }, [g.code, members, onStale]);

  useEffect(() => {
    etag.current = null; // members changed (a new key, a new name): read everything again
    let t = 0;
    let live = true; // (a check still in flight when the chat closes must not schedule another)
    const loop = async () => {
      if (document.visibilityState === "visible") await poll();
      if (live) t = window.setTimeout(loop, Date.now() < busyUntil.current ? FAST : SLOW);
    };
    void loop();
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [poll]);

  // (Dec 29, Fable follow-up) once when the chat opens: messages taken back that concern me, so closing the app doesn't
  // end the chance to report one (a line with Report… and Dismiss). Quietly nothing if it fails (Private mode, offline).
  useEffect(() => {
    let live = true;
    const me = getGroups().find((x) => x.code === g.code);
    if (!me) return;
    void loadTakenBack(me)
      .then((recs) => {
        if (!live) return;
        for (const r of recs) if (!takenBack.current.has(r.id) && !lastLines.current.some((l) => l.id === r.id)) takenBack.current.set(r.id, r);
        if (count.current >= 0) setLines([...lastLines.current, ...takenBack.current.values()].sort((a, b) => a.at - b.at));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [g.code]);

  // keep the newest line in view, unless the reader has scrolled up to read earlier ones
  const nearBottom = useRef(true);
  const tabAt = useRef(-1); // where Tab is in the list of names (-1: start from the name in the line)
  useEffect(() => {
    const el = list.current;
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight;
  }, [lines, sending]);

  const send = async (verse = false) => {
    // a verse waiting from the verse menu goes as its own card; anything typed follows as a message
    const text = verse && pendingVerse ? verseMessage(pendingVerse) : draft.trim();
    if (!text || sending) return;
    if (verse) setPendingVerse(null);
    busyUntil.current = Date.now() + 60_000;
    nearBottom.current = true;
    setSending(text);
    if (!verse) setDraft("");
    const me = getGroups().find((x) => x.code === g.code) ?? g;
    const e = await sendChat(me, members, text).catch((x) => (x as Error).message);
    setSending(null);
    if (e) {
      setErr(e);
      if (!verse) setDraft(text);
      if (/hasn’t opened the chat/.test(e)) onStale(); // they may have, since the list was loaded
      return;
    }
    setErr(null);
    await poll();
  };

  const nameOf = (id: string) => names.get(id)?.name ?? "Someone not in the list";

  // Whisper partners, most recent first: those who whispered me, then those I whispered, then everyone else here
  // (not those who turned whispers off, Dec 22).
  const others = members.filter((m) => !m.mine && !m.nw);
  const recent: string[] = [];
  for (const l of [...(lines ?? [])].reverse()) {
    if (!l.whisper) continue;
    const id = l.mine ? l.whisper.to : l.from;
    if (!l.mine && !recent.includes(id)) recent.unshift(id); // (unshift then reverse below keeps whisperers first)
  }
  recent.reverse();
  for (const l of [...(lines ?? [])].reverse()) if (l.whisper && l.mine && !recent.includes(l.whisper.to)) recent.push(l.whisper.to);
  const cycle = [...recent.filter((id) => others.some((m) => m.id === id)), ...others.map((m) => m.id).filter((id) => !recent.includes(id))];
  // the last person who whispered me and is still here (else the next most recent)
  const lastWhisperer = recent.find((id) => others.some((m) => m.id === id));

  /** "/r " → "/w <the last person who whispered me> " (as in game chat). */
  const replyTo = (v: string) => {
    const m = /^\/r\s([\s\S]*)$/i.exec(v);
    if (!m) return v;
    if (!lastWhisperer) {
      setErr("No one has whispered you yet: /w name message");
      return v;
    }
    setErr(null);
    return `/w ${nameOf(lastWhisperer)} ${m[1]}`;
  };
  /** Tab after /w: the next name in `cycle`, keeping the message typed after the name. */
  const nextName = (v: string) => {
    if (!cycle.length) return v;
    const rest = v.replace(/^\/(?:whisper|w|r)\b\s*/i, "");
    // the name now in the line (the longest member name it starts with), and the message after it
    const cur = others
      .filter((m) => rest.toLowerCase().startsWith(m.name.toLowerCase()) && /^(\s|$)/.test(rest.slice(m.name.length)))
      .sort((a, b) => b.name.length - a.name.length)[0];
    const msg = cur ? rest.slice(cur.name.length).replace(/^\s/, "") : rest.includes(" ") ? rest.slice(rest.indexOf(" ") + 1) : "";
    const at = tabAt.current >= 0 ? tabAt.current : cur ? cycle.indexOf(cur.id) : -1;
    tabAt.current = (at + 1) % cycle.length;
    return `/w ${nameOf(cycle[tabAt.current])} ${msg}`;
  };
  // focus goes somewhere real after a line folds or opens (Fable, Dec 22): its Show button, or back to its ⋯
  const ids = (l: { id: string }) => ({ more: `more-${g.code}-${l.id}`, unhide: `unhide-${g.code}-${l.id}`, show: `show-${g.code}-${l.id}` });
  const focusSoon = (...tryIds: string[]) =>
    window.setTimeout(() => {
      for (const id of tryIds) {
        const el = document.getElementById(id);
        if (el) return el.focus();
      }
    }, 60);
  const menuFor = (l: ChatLine, who: string) => {
    const muted = safety.muted.includes(l.from);
    return [
      {
        label: "Hide this message",
        onSelect: () => {
          setHidden(g.code, l.id, true);
          focusSoon(ids(l).unhide);
        },
      },
      muted
        ? {
            label: `Unmute ${who}`,
            onSelect: () => {
              setMuted(g.code, l.from, false);
              focusSoon(ids(l).more);
            },
          }
        : {
            label: `Mute ${who}`,
            onSelect: () => {
              setRevealed(revealed.filter((x) => lines?.find((y) => y.id === x)?.from !== l.from));
              setMuted(g.code, l.from, true);
              focusSoon(ids(l).show);
            },
          },
      { label: "Report…", onSelect: () => setReporting(l) },
      ...(onRemove && canRemove?.(l.from) && names.has(l.from) ? [{ label: `Remove ${who} from group…`, onSelect: () => onRemove(l.from) }] : []),
    ];
  };
  const closeReport = () => {
    const l = reporting;
    setReporting(null);
    if (l) focusSoon(ids(l).more, ids(l).show, ids(l).unhide);
  };
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line px-3 py-2">
      {/* the group norms (Dec 22) in open groups, and the leader's own line in any group */}
      {(showNorms || !!norm?.trim()) && (
        <div className="rounded-lg bg-raised px-3 py-1.5 text-[11px] leading-snug text-muted">
          {showNorms && (
            <p>
              <span className="font-semibold text-ink">Group norms:</span> {GROUP_NORMS}
            </p>
          )}
          {norm && norm.trim() && (
            <p className={`${showNorms ? "mt-0.5 " : ""}break-words`}>
              <span className="font-semibold text-ink">From the leader:</span> {norm.trim()}
            </p>
          )}
        </div>
      )}
      <div
        ref={list}
        role="log"
        aria-label="Group chat"
        onScroll={(e) => {
          const el = e.currentTarget;
          nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        className={`${tall ? "max-h-[55vh] min-h-48" : "max-h-72 min-h-24"} space-y-1.5 overflow-y-auto overscroll-contain py-1 text-sm`}
      >
        {lines === null && !err && <p className="text-xs text-faint">Loading the chat…</p>}
        {lines?.length === 0 && <p className="text-xs text-faint">No messages yet. Say hello! To whisper to one person: /w name message</p>}
        {lines?.map((l) => {
          const shown = lineView(safety, l);
          if (shown === "hidden")
            return (
              <p key={l.id} className="text-xs text-faint">
                You hid this message ·{" "}
                <button
                  type="button"
                  id={ids(l).unhide}
                  onClick={() => {
                    setHidden(g.code, l.id, false);
                    focusSoon(ids(l).more, ids(l).show);
                  }}
                  className="underline underline-offset-2 hover:text-muted"
                >
                  Show it again
                </button>
              </p>
            );
          if (l.takenBack) {
            if (dismissed.includes(l.id)) return null;
            return (
              <p key={l.id} className="text-xs text-faint">
                {nameOf(l.from)} took back {l.whisper ? "a whisper" : "a message"} <span className="text-[11px]">({time(l.at)})</span> ·{" "}
                <button type="button" id={ids(l).more} onClick={() => setReporting(l)} className="min-h-9 underline underline-offset-2 hover:text-muted">
                  Report…
                </button>{" "}
                ·{" "}
                <button
                  type="button"
                  onClick={() => setDismissed(g.code, l.id)}
                  aria-label={`Dismiss: ${nameOf(l.from)} took back a message`}
                  className="min-h-9 underline underline-offset-2 hover:text-muted"
                >
                  Dismiss
                </button>
              </p>
            );
          }
          if (shown === "muted" && !revealed.includes(l.id))
            return (
              <p key={l.id} className="text-xs text-faint">
                Message from a muted member ·{" "}
                <button
                  type="button"
                  id={ids(l).show}
                  onClick={() => {
                    setRevealed([...revealed, l.id]);
                    focusSoon(ids(l).more);
                  }}
                  className="underline underline-offset-2 hover:text-muted"
                >
                  Show
                </button>{" "}
                ·{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMuted(g.code, l.from, false);
                    focusSoon(ids(l).more);
                  }}
                  className="underline underline-offset-2 hover:text-muted"
                >
                  Unmute
                </button>
              </p>
            );
          return (
            <div key={l.id} className="break-words leading-snug" style={l.whisper ? { color: "var(--whisper)" } : undefined}>
              {l.whisper ? (
                // a whisper, short as in game chat: "To Skylar" when I sent it, "Skylar whispers" when I got it
                <span className="font-semibold">{l.mine ? `To ${nameOf(l.whisper.to)}` : `${nameOf(l.from)} whispers`}</span>
              ) : (
                <span className="font-semibold" style={{ color: `hsl(${hue(l.from)} 65% var(--name-l))` }}>
                  {l.mine ? "You" : nameOf(l.from)}
                </span>
              )}
              <span className={l.whisper ? "" : "text-faint"}>: </span>
              {l.text.startsWith("📖 ") && !l.whisper ? (
                <VerseCard text={l.text} />
              ) : isNoteMessage(l.text) && !l.whisper ? (
                <NoteCard text={l.text} />
              ) : (
                <span className={l.whisper ? "" : "text-ink"}>{l.text}</span>
              )}
              <span className="ml-1.5 whitespace-nowrap text-[11px] text-faint">
                {time(l.at)}
                {l.mine && (
                  <>
                    <span aria-hidden> ✓</span>
                    <span className="sr-only">, sent</span>
                  </>
                )}
              </span>
              {/* hide, mute, report: someone else's message only */}
              {!l.mine && <MessageMenu id={ids(l).more} label={`More for ${nameOf(l.from)}'s message`} items={menuFor(l, nameOf(l.from))} />}
              {/* (Dec 29) my own shared note: I can take it back (other messages of mine stay as they are) */}
              {l.mine && !l.whisper && isNoteMessage(l.text) && takingBack !== l.id && (
                <MessageMenu id={ids(l).more} label="More for your note" items={[{ label: "Take this note back…", onSelect: () => setTakingBack(l.id) }]} />
              )}
              {takingBack === l.id && (
                <span role="alert" className="mt-1 block text-xs leading-snug text-muted">
                  Take this note out of the chat? Anyone who already saw it may have read it.{" "}
                  <button
                    type="button"
                    disabled={takeBusy}
                    onClick={async () => {
                      if (takeLock.current) return;
                      takeLock.current = true;
                      setTakeBusy(true);
                      const e = await deleteMyLine(g, l.id).catch((x) => (x as Error).message || "Couldn’t take it back.");
                      takeLock.current = false;
                      setTakeBusy(false);
                      setTakingBack(null);
                      if (e) return setErr(e);
                      dropShare(l.id);
                      setErr(null);
                      busyUntil.current = Date.now() + 60_000;
                      await poll();
                    }}
                    className="min-h-9 font-semibold text-accent underline underline-offset-2"
                  >
                    {takeBusy ? "One moment…" : "Take it back"}
                  </button>{" "}
                  ·{" "}
                  <button
                    type="button"
                    disabled={takeBusy}
                    onClick={() => {
                      setTakingBack(null);
                      focusSoon(ids(l).more);
                    }}
                    className="min-h-9 underline underline-offset-2 hover:text-ink"
                  >
                    Keep it there
                  </button>
                </span>
              )}
            </div>
          );
        })}
      </div>
      {sending && (
        <p aria-hidden className="break-words text-sm leading-snug opacity-60">
          {(() => {
            const w = /^\/(?:whisper|w)\s+([\s\S]+)$/i.exec(sending);
            const to = w ? others.filter((m) => w[1].toLowerCase().startsWith(m.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0] : undefined;
            return to ? (
              <span style={{ color: "var(--whisper)" }}>
                <span className="font-semibold">To {to.name}</span>: {w![1].slice(to.name.length).trim()}
              </span>
            ) : (
              <>
                <span className="font-semibold">You</span>: {sending}
              </>
            );
          })()}{" "}
          <span className="text-[11px] text-faint">sending…</span>
        </p>
      )}
      {err && (
        <p role="alert" className="text-xs text-red-600">
          {err}
        </p>
      )}
      {removed ? (
        <p role="note" className="rounded-lg bg-raised px-3 py-2 text-xs text-muted">
          {moved
            ? "You were removed from this group, so you can’t post here. The group has moved to a new code, so nothing new comes here."
            : "You were removed from this group, so you can’t post here. You can still read the chat, new messages included."}
        </p>
      ) : moved ? (
        <p role="note" className="rounded-lg bg-raised px-3 py-2 text-xs text-muted">
          This group moved to a new code, so nothing can be posted here.
        </p>
      ) : (
        <>
      {pendingVerse && (
        <div className="rounded-lg border border-accent/50 bg-accent-soft px-3 py-2 text-xs">
          <p className="font-semibold text-ink">📖 {pendingVerse.label}</p>
          <p className="mt-0.5 line-clamp-2 text-muted">“{pendingVerse.text}”</p>
          <div className="mt-1.5 flex gap-2">
            <button type="button" onClick={() => void send(true)} disabled={!!sending} className="min-h-9 flex-1 rounded-lg bg-accent px-3 text-sm font-medium text-accent-ink disabled:opacity-50">
              Send to {g.name}
            </button>
            <button type="button" onClick={() => setPendingVerse(null)} className="min-h-9 rounded-lg border border-line px-3 text-sm text-ink hover:bg-raised">
              Cancel
            </button>
          </div>
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label className="sr-only" htmlFor={`chat-${g.code}`}>
          Message
        </label>
        <input
          id={`chat-${g.code}`}
          value={draft}
          onChange={(e) => {
            tabAt.current = -1;
            setDraft(replyTo(e.target.value));
          }}
          onKeyDown={(e) => {
            if (e.key !== "Tab" || e.shiftKey || e.nativeEvent.isComposing || !cycle.length || !/^\/(whisper|w|r)\b/i.test(draft)) return;
            e.preventDefault(); // (Tab cycles names here instead of leaving the box; Shift+Tab still leaves)
            setDraft(nextName(draft));
          }}
          aria-describedby={`chat-help-${g.code}`}
          maxLength={1100}
          placeholder="Message, /w name …, /r to reply (Tab: next name)"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none"
        />
        <button type="submit" disabled={!draft.trim() || !!sending} className="min-h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink disabled:opacity-50">
          Send
        </button>
      </form>
        </>
      )}
      {/* folded away, so the panel stays tidy (my brother's ticket e233bcc5) */}
      <details className="text-[11px] text-faint">
        <summary className="cursor-pointer select-none hover:text-muted">How the chat works ⓘ</summary>
        <p id={`chat-help-${g.code}`} className="mt-1">
          /w name message whispers to one person; /r replies to the last one who whispered you; Tab after /w goes to the
          next name. Anyone with this group&rsquo;s code can read the chat; a whisper only the two of you. Messages stay
          after someone leaves. The ⋯ on a message hides it, mutes its sender (only on this device; they aren&rsquo;t told) or
          reports it to the team; the group&rsquo;s leader and co-leaders can also remove its sender from the group. Someone you
          muted who comes back under a new name would need muting again. A note sent from a verse (Send to a group, under
          your note) shows as a card; its sender can take it back with its ⋯, which removes it from the chat, though anyone
          who already saw it may have read it. Anyone who could see it can still report it for 90 days: their chat shows that it
          was taken back (never its words) until they dismiss that line.
          {g.noWhispers && " Whispers are off for you in this group (Settings), so others can’t whisper you here."}
        </p>
      </details>
      <Modal open={!!reporting} onClose={closeReport} variant="card" label="Report a message">
        {reporting && <ReportMessage g={g} line={reporting} name={nameOf(reporting.from)} muted={safety.muted.includes(reporting.from)} onClose={closeReport} />}
      </Modal>
    </div>
  );
}
