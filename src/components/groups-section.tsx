"use client";
/**
 * Study groups (their own panel, from the top bar): create one, invite friends (link, code or QR), see everyone's
 * streak, time this week and progress in the group's book. Plus the prompt shown when an invite link
 * is opened.
 */
import { GroupChat, MessageMenu, useGroupSafety } from "./group-chat";
import { forgetRemovedName, noteRemovedName, removedNames, removeProblem } from "@/lib/group-removal";
import { lineView, setMuted } from "@/lib/group-safety";
import { NORM_LINE_MAX } from "@/lib/open-groups";
import { useStudy, type StudyItem } from "@/lib/study";
import { clearGroupFocus, GROUP_FOCUS, takeGroupFocus } from "@/lib/group-share";
import { loadChat, sendChat, type ChatLine } from "@/lib/group-chat";
import { MOVED_TEXT } from "@/lib/group-removal";
import { keepListing } from "@/lib/group-listing-follow";
import { useMode } from "@/lib/mode";
import { SITE_NAME } from "@/lib/site";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { chapterTitle, findBook, readHref, DEFAULT_VERSIONS } from "@/lib/catalog";
import {
  bookLabel,
  createGroup,
  getGroups,
  inviteLink,
  joinGroup,
  leaveGroup,
  loadGroup,
  pendingInvite,
  updateMeta,
  updateMyGroup,
  useGroups,
  type GroupView,
  type Member,
  type MyGroup,
  readingList,
  groupRole,
  myRole,
  roleOf,
  withAdded,
  withCurrent,
  withFinished,
  withRemoved,
  type GroupMeta,
  type GroupBook,
  type RoleAction,
  getListing,
  listedHere,
  openHere,
  openKnown,
  noteOpenKnown,
  quietOpenGroup,
  saveListing,
  type ListingState,
  dismissMoveNote,
  followMove,
  moveGroup,
  peekMoveNote,
  type MoveResult,
} from "@/lib/groups";
import { ListingForm, NEW_OPEN_EVENT, OpenGroupSettings } from "./open-group-settings";
import { useGroupsUnread } from "@/lib/group-unread";
import { ALL_BADGES } from "@/lib/achievements";
import { fmtDuration } from "@/lib/activity";
import { chose, sharesBook, type Share } from "@/lib/share-defaults";
import { closePanel, openPanel, toast } from "@/lib/ui-store";
import { CloseIcon, UsersIcon } from "./icons";
import { Modal } from "./modal";
import { Qr } from "./qr";
import { useReaderState } from "./use-reader-state";
import { PanelHeader } from "./panel-header";
import { BadgeMarks } from "./issued-badge";
import { GroupGarlandSlot } from "./founder-gate";
import { BADGES_EVENT, savedBadges } from "@/lib/issued-badges";

const NAME_KEY = "va-group-name";
export const savedName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};
export const rememberName = (n: string) => {
  try {
    localStorage.setItem(NAME_KEY, n);
  } catch {
    /* ignore */
  }
};
const field = "h-10 w-full rounded-lg border border-line bg-raised px-3 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm";
const btn = "min-h-10 rounded-lg px-3 text-sm";

// (moved to src/lib/group-share.ts so the verse menu can use it too; still exported from here)
export { openGroupChat } from "@/lib/group-share";

/** The Study groups panel (side dock on a wide screen, a sheet on a phone). */

export function GroupsPanel() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader icon={<UsersIcon width={18} height={18} />} title="Study groups" onClose={() => closePanel("groups")} closeLabel="Close Study groups" />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        <GroupsSection heading={false} />
      </div>
    </div>
  );
}

export function GroupsSection({ heading = true }: { heading?: boolean }) {
  const groups = useGroups();
  const [mode, setMode] = useState<null | "create" | "join" | "open">(null);
  // "Start a fresh open group instead" (a group's Open group warning): the new-group form, made to be listed
  useEffect(() => {
    const on = () => setMode("open");
    window.addEventListener(NEW_OPEN_EVENT, on);
    return () => window.removeEventListener(NEW_OPEN_EVENT, on);
  }, []);
  return (
    <section className="space-y-2" aria-label="Study groups">
      {heading && <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">Study groups</h3>}
      {groups.length === 0 && !mode && (
        <p className="text-sm text-muted">Study with friends or family: see each other’s streaks and progress, and read a book together. No accounts.</p>
      )}
      {groups.map((g) => (
        <GroupCard key={g.code} g={g} />
      ))}
      {mode === "create" || mode === "open" ? (
        <CreateForm key={mode} open={mode === "open"} onDone={() => setMode(null)} />
      ) : mode === "join" ? (
        <JoinForm onDone={() => setMode(null)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode("create")} className={`${btn} min-w-[7rem] flex-1 border border-dashed border-line text-muted hover:bg-raised hover:text-ink`}>
            + New group
          </button>
          <button type="button" onClick={() => setMode("join")} className={`${btn} min-w-[7rem] flex-1 border border-dashed border-line text-muted hover:bg-raised hover:text-ink`}>
            Join with a code
          </button>
          {/* the open groups directory (Social phase 1): groups anyone can join */}
          <Link href="/groups" className={`${btn} flex min-w-[7rem] flex-1 items-center justify-center border border-dashed border-line text-muted hover:bg-raised hover:text-ink`}>
            Find a group
          </Link>
        </div>
      )}
    </section>
  );
}

/** A new group; `open`: made to be listed in the open groups directory (its listing form follows). */
function CreateForm({ onDone, open = false }: { onDone: () => void; open?: boolean }) {
  const { ref } = useReaderState();
  const book = findBook(ref.work, ref.book);
  const [name, setName] = useState("");
  const [me, setMe] = useState(savedName);
  const [withBook, setWithBook] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [made, setMade] = useState<{ g: MyGroup; book: GroupMeta["book"] } | null>(null);
  if (made)
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted">Your group is made. Now its listing: what people see in the open groups directory.</p>
        <ListingForm
          g={made.g}
          book={made.book ?? null}
          groupName={made.g.name}
          onSaved={() => {
            toast("Your open group is in the directory");
            onDone();
          }}
          onCancel={() => {
            toast("The group stays private. You can list it later in its Settings.", 5000);
            onDone();
          }}
        />
      </div>
    );
  return (
    <form
      className="space-y-2 rounded-xl border border-line bg-raised/50 p-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!me.trim()) return setErr("Add the name the group will see.");
        setBusy(true);
        try {
          rememberName(me.trim());
          const chosen = withBook && book ? { work: ref.work, book: ref.book } : null;
          const g = await createGroup(name, me, chosen, open); // (Dec 22: made to be listed, so it shares nothing to compare at first)
          if (open) {
            setBusy(false);
            return setMade({ g, book: chosen });
          }
          toast("Group created. Invite people with the link");
          onDone();
        } catch (x) {
          setErr((x as Error).message);
        }
        setBusy(false);
      }}
    >
      {open && <p className="font-medium text-ink">New open group</p>}
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={open ? "Group name, e.g. Psalms on Sundays" : "Group name, e.g. Family Bible study"} aria-label="Group name" maxLength={60} className={field} autoFocus />
      <input value={me} onChange={(e) => setMe(e.target.value)} placeholder="Your name in the group" aria-label="Your name in the group" maxLength={40} className={field} />
      {book && (
        <label className="flex items-center gap-2 text-muted">
          <input type="checkbox" checked={withBook} onChange={(e) => setWithBook(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          Read {book.name} together (everyone’s progress in it is shown)
        </label>
      )}
      {err && <p role="alert" className="text-ink">{err}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${btn} flex-1 bg-accent font-medium text-accent-ink disabled:opacity-60`}>
          {busy ? "Creating…" : open ? "Next: its listing" : "Create group"}
        </button>
        <button type="button" onClick={onDone} className={`${btn} text-muted hover:bg-raised`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function JoinForm({ onDone, code }: { onDone: () => void; code?: string }) {
  const [input, setInput] = useState(code ?? "");
  const [me, setMe] = useState(savedName);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="space-y-2 rounded-xl border border-line bg-raised/50 p-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!me.trim()) return setErr("Add the name the group will see.");
        setBusy(true);
        rememberName(me.trim());
        const r = await joinGroup(input, me);
        setBusy(false);
        if (r) return setErr(r);
        // (Simple mode stays Simple: a reader in a group has the Study groups panel there too; src/lib/mode.ts)
        toast("You joined the group");
        onDone();
        openPanel("groups");
      }}
    >
      {!code && (
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Group code or invite link"
          aria-label="Group code or invite link"
          autoComplete="off"
          spellCheck={false}
          className={`${field} font-mono`}
          autoFocus
        />
      )}
      <input value={me} onChange={(e) => setMe(e.target.value)} placeholder="Your name in the group" aria-label="Your name in the group" maxLength={40} className={field} autoFocus={!!code} />
      <p className="text-xs text-faint">The group sees your name, time this week, chapters of the group’s book you’ve studied and heard, and your scorecard (level, badges and totals), with your streak unless you’ve set it to Hidden. You can turn that off after joining.</p>
      {err && <p role="alert" className="text-ink">{err}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${btn} flex-1 bg-accent font-medium text-accent-ink disabled:opacity-60`}>
          {busy ? "Joining…" : "Join group"}
        </button>
        <button type="button" onClick={onDone} className={`${btn} text-muted hover:bg-raised`}>
          Cancel
        </button>
      </div>
    </form>
  );
}


/** Progress in the group's book: "Studied" (chapters marked studied) in the accent colour, "Heard" (listened all the way through) in teal. */
/** The first time a group is opened on this device: how groups work, in three lines (hub a92da77c). */
function HowGroupsWork() {
  const KEY = "va-groups-howto:v1";
  const [shown, setShown] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's note is only readable after hydration
      if (!localStorage.getItem(KEY)) setShown(true);
    } catch {
      /* fine without */
    }
  }, []);
  if (!shown) return null;
  return (
    <div className="rounded-lg border border-line px-3 py-2 text-xs text-muted">
      <p className="mb-1 font-semibold text-ink">How groups work</p>
      <ul className="list-disc space-y-0.5 pl-4">
        <li>The group has readings; ★ marks the focus. Tap a book to see everyone&apos;s chapters of it (only on your screen).</li>
        <li>The group leader and the co-leaders they pick add books and set the focus; when everyone finishes one, it&apos;s marked ✓.</li>
        <li>Once someone joins, tap 💬 Chat to talk with the group; tap a name to see their scorecard.</li>
        <li>A badge the {SITE_NAME} team gave you shows by your name; switch off &ldquo;Show the badges I&apos;ve been given&rdquo; in a group to keep it out of that group.</li>
      </ul>
      <button
        type="button"
        onClick={() => {
          setShown(false);
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
        }}
        className="mt-1.5 text-accent underline-offset-2 hover:underline"
      >
        Got it
      </button>
    </div>
  );
}

function BookBar({ kind, done, total, book }: { kind: "Studied" | "Heard"; done: number; total: number; book: string }) {
  return (
    <p className="mt-1 flex items-center gap-2 text-[11px] text-muted" role="img" aria-label={`${kind} ${done} of ${total} chapters of ${book}`}>
      <span className="w-12 shrink-0" aria-hidden>
        {kind}
      </span>
      <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className={`block h-full rounded-full ${kind === "Studied" ? "bg-accent" : "bg-heard"}`} style={{ width: `${Math.min(100, (done / total) * 100)}%` }} />
      </span>
      <span className="shrink-0 tabular-nums" aria-hidden>
        {done}/{total}
      </span>
    </p>
  );
}


/** A member's scorecard: level, totals and badges, as they share them with the group. */
function Scorecard({ id, m, onClose }: { id: string; m: Member; onClose: () => void }) {
  const p = m.profile!;
  const [all, setAll] = useState(false);
  // a card comes from someone else's device: take only what has the right shape
  const ids = Array.isArray(p.badges) ? [...new Set(p.badges.filter((b) => typeof b === "string"))] : [];
  const badges = ids.map((b) => ALL_BADGES.find((x) => x.id === b)).filter((b): b is (typeof ALL_BADGES)[number] => !!b);
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.round(x) : 0);
  const show = all ? badges : badges.slice(0, 12);
  const rows: [string, string][] = [
    ["Chapters read", String(n(p.chaptersRead))],
    ["Chapters heard", String(n(p.chaptersHeard))],
    ["Chapters studied", String(n(p.studied))],
    // (Dec 22) left out by a member whose streak is Hidden
    ...(typeof p.bestStreak === "number" ? ([["Best streak", `${n(p.bestStreak)} ${n(p.bestStreak) === 1 ? "day" : "days"}`]] as [string, string][]) : []),
    ["Time reading and listening", fmtDuration(n(p.mins) * 60)],
    ["Books finished", String(n(p.booksDone))],
    ["Traditions explored", String(n(p.traditions))],
  ];
  return (
    <div
      id={id}
      role="region"
      aria-label={`${m.name}’s scorecard`}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="mt-2 rounded-lg border border-line bg-raised p-3 text-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <p>
          <span className="text-sm font-semibold text-ink">Level {n(p.level) || 1}</span>
          {typeof p.title === "string" && <span className="text-muted"> · {p.title.slice(0, 30)}</span>}
        </p>
        <button type="button" onClick={onClose} aria-label={`Close ${m.name}’s scorecard`} className="-m-2 rounded p-2.5 text-faint hover:text-ink">
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right tabular-nums text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 font-medium text-ink">Badges ({badges.length})</p>
      {badges.length ? (
        <>
          <ul className="mt-1 flex flex-wrap gap-1">
            {show.map((b) => (
              <li key={b.id} title={b.how} className="rounded-full border border-line px-2 py-0.5 text-ink">
                <span aria-hidden>{b.icon}</span> {b.name}
              </li>
            ))}
          </ul>
          {badges.length > 12 && (
            <button type="button" onClick={() => setAll(!all)} className="mt-1 text-accent underline-offset-2 hover:underline">
              {all ? "Show fewer" : `Show all ${badges.length}`}
            </button>
          )}
        </>
      ) : (
        <p className="mt-1 text-faint">No badges yet.</p>
      )}
    </div>
  );
}

/** The first chapter of a book I haven't studied (null: all of them, or an unknown book). */
function firstUnstudied(items: Map<string, StudyItem>, work: string, book: string): number | null {
  const total = findBook(work, book)?.chapters ?? 0;
  const done = new Set<number>();
  for (const it of items.values()) if (it.kind === "studied" && it.work === work && it.book === book) done.add(Number(it.chapter));
  for (let c = 1; c <= total; c++) if (!done.has(c)) return c;
  return null;
}

/** A group's tabs (chat v2, my brother's hub 9e229ae8). */
type GroupTab = "chat" | "reading" | "people";
const GROUP_TABS: [GroupTab, string][] = [
  ["chat", "Chat"],
  ["reading", "Reading"],
  ["people", "People"],
];

/** Which of a group's readings this device shows progress for: { group code: "work/book" } (none: the focus). */
const VIEWING = "va-group-viewing:v1";

function GroupCard({ g }: { g: MyGroup }) {
  // Simple mode (Dec 1): no levels, streaks or scorecards on screen, just names and this week's reading
  const { simple } = useMode();
  const { ref } = useReaderState();
  const { items: studyItems } = useStudy();
  const [view, setView] = useState<GroupView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // badges the team gave me (kept on this device): only then is "Show the badges I've been given" offered
  const [hasBadges, setHasBadges] = useState(false);
  useEffect(() => {
    const on = () => setHasBadges(savedBadges().length > 0);
    on();
    window.addEventListener(BADGES_EVENT, on);
    return () => window.removeEventListener(BADGES_EVENT, on);
  }, []);
  // (opened at its chat from the home page: a card mounting now, or one already on screen)
  const [wantChat, setWantChat] = useState(() => takeGroupFocus(g.code));
  // (Dec 23, step 2) this group was just moved here from another code on this device: what the leader needs to know
  const [moveNote, setMoveNote] = useState<MoveResult | null>(() => peekMoveNote(g.code));
  const [open, setOpen] = useState(wantChat || !!moveNote);
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== g.code) return;
      clearGroupFocus();
      setOpen(true);
      setWantChat(true);
    };
    window.addEventListener(GROUP_FOCUS, on);
    return () => window.removeEventListener(GROUP_FOCUS, on);
  }, [g.code]);
  // the card under the buttons: the invite (QR) or the chat, one at a time (hub a3b33a99)
  const [card, setCard] = useState<null | "invite">(null);
  // Group chat v2 (my brother, hub 9e229ae8): three tabs, Chat first; a group of one opens at People (Invite)
  const [tab, setTab] = useState<GroupTab | null>(null);
  if (wantChat && view) {
    setWantChat(false);
    if (view.members.length >= 2) setTab("chat");
  }
  const [settings, setSettings] = useState(false);
  // (Dec 22) members I muted on this device: the People tab offers Unmute
  const safety = useGroupSafety(g.code);
  const tabNow: GroupTab = tab ?? (view && view.members.length < 2 ? "people" : "chat");
  // whose scorecard is open (one at a time)
  const [shown, setShown] = useState<string | null>(null);
  const refresh = useCallback(
    (publishFirst = true) =>
      loadGroup(g, { publishFirst })
        .then((v) => {
          setView(v);
          setErr(null);
        })
        .catch((e) => setErr((e as Error).message)),
    [g],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);
  // the chat made this device's whisper keys: publish my card again (with them), from the saved group
  const onKeysMade = useCallback(() => {
    const saved = getGroups().find((x) => x.code === g.code);
    if (saved) void loadGroup(saved).then(setView).catch(() => {});
  }, [g.code]);
  // the chat saw someone not in the list (or a whisper key it lacks): load the list again, without republishing
  const onStale = useCallback(() => void refresh(false), [refresh]);
  const book = view?.meta?.book ?? null; // the focus
  const here = findBook(ref.work, ref.book);
  const unread = useGroupsUnread()[g.code] ?? 0;
  const list = readingList(view?.meta ?? null);
  // (a group that moved to a new code only reads: nobody runs it here any more)
  const role = view && !view.moved ? myRole(view) : null;
  const key = (b: { work: string; book: string }) => `${b.work}/${b.book}`;
  // a chip's own key: a finished one carries when (the same book read again is a second chip)
  const chipKey = (b: { work: string; book: string; done?: number }) => (b.done ? `${key(b)}@${b.done}` : key(b));
  // the group's readings as chips: the focus ★, up next, then finished ✓
  const chips = [...(book ? [{ ...book, done: 0 }] : []), ...list.next.map((b) => ({ ...b, done: 0 })), ...list.finished];
  // which book I'm looking at: my own choice, kept on this device; else the focus (hub a92da77c)
  const [viewing, setViewingState] = useState<string | null>(null);
  useEffect(() => {
    try {
      const v = (JSON.parse(localStorage.getItem(VIEWING) ?? "{}") as Record<string, string>)[g.code];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's choice is only readable after hydration
      if (v) setViewingState(v);
    } catch {
      /* fine without */
    }
  }, [g.code]);
  const setViewing = (k: string | null) => {
    setViewingState(k);
    try {
      const all = JSON.parse(localStorage.getItem(VIEWING) ?? "{}") as Record<string, string>;
      if (k) all[g.code] = k;
      else delete all[g.code];
      localStorage.setItem(VIEWING, JSON.stringify(all));
    } catch {
      /* fine without */
    }
  };
  const shownBook = chips.find((c) => chipKey(c) === viewing) ?? (book ? { ...book, done: 0 } : chips[0]) ?? null;
  const shownKey = shownBook ? key(shownBook) : null;
  const isFocus = !!book && !!shownBook && !shownBook.done && shownKey === key(book);
  const finishedShown = !!shownBook && shownBook.done > 0;
  // each member's progress in the book shown (older apps only report the focus book)
  const progressOf = (m: Member) => {
    const b = shownKey ? m.books?.[shownKey] : undefined;
    // (a card comes from someone else's device: numbers only)
    if (b && [b.studied, b.heard, b.total].every((n) => typeof n === "number" && Number.isFinite(n)) && b.total > 0) return b;
    if (isFocus && m.book && m.book.total > 0 && (!m.book.of || key(m.book.of) === shownKey)) return { studied: m.book.done, heard: m.heard?.done ?? 0, total: m.book.total };
    return null;
  };
  // finished together: at least two people sharing their progress of the book shown, every one at every chapter
  const sharing = view?.members.map(progressOf).filter((x): x is { studied: number; heard: number; total: number } => !!x) ?? [];
  const allDone = !!shownBook && !finishedShown && sharing.length >= 2 && sharing.every((x) => x.studied >= x.total);
  const [askOwner, setAskOwner] = useState<string | null>(null);
  // the group's listing in the open groups directory (loaded when Settings opens; see open-group-settings.tsx)
  const [listing, setListing] = useState<ListingState | null>(null);
  // (Dec 22) the group norms show only in open groups: whether this one is (or was) in the directory, asked once when
  // its chat first shows (Settings asks the same); this device's own listing counts at once
  const askedListing = useRef(false);
  const chatShowing = open && view && view.members.length >= 2 && (tab ?? "chat") === "chat";
  // (Dec 22) sharing progress here without having chosen it: ask whether the group is open as soon as the card opens
  const shareUnchosen = !g.share.chosen && g.share.progress;
  const openUnknown = openKnown(g.code) === null; // (remembered once asked: groups.ts openKnown)
  useEffect(() => {
    if (!(chatShowing || (open && view && shareUnchosen && openUnknown)) || listing || askedListing.current) return;
    askedListing.current = true;
    getListing(g)
      .then(setListing)
      .catch(() => {});
  }, [chatShowing, open, view, shareUnchosen, openUnknown, listing, g]);
  useEffect(() => {
    if (listing) noteOpenKnown(g.code, !!listing.listing);
  }, [listing, g.code]);
  const openGroup = !!listing?.listing || listedHere(g.code) || openHere(g.code) || openKnown(g.code) === true;
  // (Dec 22) an open group, and I never chose what to share: my streak, time and scorecard stop being shared here (the
  // book's progress stays), and a one-time note says why (share-defaults.ts quietForOpen)
  useEffect(() => {
    if (openGroup && shareUnchosen) quietOpenGroup(g.code);
  }, [openGroup, shareUnchosen, g.code]);
  const setShare = (patch: Partial<Share>) => {
    updateMyGroup(g.code, { share: chose(g.share, patch) });
    setTimeout(() => void refresh(), 0);
  };
  const noteSeen = () => {
    const next: Share = { ...g.share };
    delete next.quietNote;
    updateMyGroup(g.code, { share: next });
  };
  /**
   * The focus changed: a listed group's listing follows it, quietly, only on the leader's device (a co-leader's change
   * is skipped: only the leader may save the listing). Saved a moment ago (429): once more after 31 s.
   */
  const relist = async (next: GroupBook | null | undefined, again = true): Promise<void> => {
    const st = listing ?? (await getListing(g));
    const l = st.listing;
    if (st.role !== "owner" || !l?.listed) return;
    try {
      const fresh = await saveListing(g, { name: l.name, tradition: l.tradition, work: next?.work ?? null, book: next?.book ?? null, plan: l.plan, description: l.description });
      setListing({ ...st, listing: fresh });
    } catch (e) {
      if (again && (e as { status?: number }).status === 429) setTimeout(() => void relist(next, false).catch(() => {}), 31_000);
    }
  };
  /** A short line in the group chat, so everyone sees what changed. */
  const note = async (text: string) => {
    if (!view || view.members.length < 2) return;
    const me = getGroups().find((x) => x.code === g.code) ?? g;
    await sendChat(me, view.members, `📌 ${text}`).catch(() => {});
  };
  const save = async (next: GroupMeta, done: string, chat?: string) => {
    if (!view?.meta) return;
    try {
      await updateMeta(g, next, view.metaEtag);
      toast(done);
      if (chat) void note(chat);
      const was = view.meta.book;
      if (role?.owner && (was?.work !== next.book?.work || was?.book !== next.book?.book)) void relist(next.book).catch(() => {});
      void refresh();
    } catch (e) {
      toast((e as Error).message);
      void refresh(false); // (someone else changed it first: load theirs, so trying again works)
    }
  };
  const roleDo = async (action: RoleAction, target: string | undefined, done: string, chat?: string) => {
    try {
      await groupRole(g, action, target);
      toast(done);
      if (chat) void note(chat);
      void refresh(false);
      return true;
    } catch (e) {
      toast((e as Error).message);
      return false;
    }
  };
  // (Dec 23) removing a member: who the confirm is asking about; the leader and co-leaders only (src/lib/group-removal.ts)
  const [removing, setRemoving] = useState<Member | null>(null);
  const canRemove = (id: string) => !!view && !view.removed && !view.moved && !removeProblem(view.roles, view.me, id);
  // (Dec 24, review) a move's confirm asks the directory first: a listed group keeps handing out its code (the new one,
  // if the listing follows), so the leader chooses whether it stays listed. Asked fresh each time a confirm opens
  const [dir, setDir] = useState<DirChoice>({ listed: null, keep: false });
  const dirAsk = useRef(0);
  const checkDir = () => {
    const n = ++dirAsk.current;
    setDir({ listed: null, keep: false });
    getListing(g)
      .then((st) => {
        if (dirAsk.current !== n) return;
        setListing(st);
        setDir((d) => ({ ...d, listed: !!st.listing?.listed }));
      })
      .catch(() => {}); // (unknown: the confirm says it comes out of the directory if it's there, and it does)
  };
  const askRemove = (id: string) => {
    if (role?.owner) checkDir();
    setRemoving(view?.members.find((m) => m.id === id) ?? null);
  };
  const askMove = () => {
    checkDir();
    setMoveAsk(true);
  };
  const doRemove = async (m: Member) => {
    setRemoving(null);
    noteRemovedName(g.code, m.id, m.name); // (this device only: Settings can name them for "Let back in")
    if (!(await roleDo("remove", m.id, `${m.name} was removed from the group`))) forgetRemovedName(g.code, m.id);
  };
  // (Dec 23, step 2) moving the group to a new code (the leader only; src/lib/group-move.ts): the confirm, and the work
  const [moveAsk, setMoveAsk] = useState(false);
  const [movingNow, setMovingNow] = useState(false);
  // `confirmed`: the people the leader saw when they said yes (Fable, Dec 23: anyone who joined since needs an invite)
  const doMove = async (confirmed: string[]) => {
    if (movingNow) return;
    setMovingNow(true);
    try {
      // the list as the server has it now (a removal a moment ago included)
      const fresh = await loadGroup(g, { publishFirst: false });
      // (Dec 24, review) the listing follows only when it's listed and the leader chose to keep it there; otherwise
      // (taken out, or the check didn't answer) it comes out of the directory
      await moveGroup(g, fresh, confirmed, keepListing(dir.listed, dir.keep));
      setMoveAsk(false);
      toast("The group moved to a new code");
    } catch (e) {
      toast((e as Error).message);
      // (a move that stood but whose reply was lost: the fresh view shows it moved, and the app follows it, listing too)
      void refresh(false);
    } finally {
      setMovingNow(false);
    }
  };
  const doRemoveAndMove = async (m: Member) => {
    setRemoving(null);
    const confirmed = (view?.members ?? []).filter((x) => !x.mine && x.id !== m.id).map((x) => x.id);
    noteRemovedName(g.code, m.id, m.name);
    if (!(await roleDo("remove", m.id, `${m.name} was removed from the group`))) {
      forgetRemovedName(g.code, m.id);
      return;
    }
    await doMove(confirmed);
  };
  // a member's app: the group moved, so follow it (or say why it can't)
  const [follow, setFollow] = useState<string | null>(null);
  useEffect(() => {
    if (!view?.moved || view.removed) return;
    let live = true;
    void followMove(g, view).then((r) => {
      if (r.ok) toast("This group moved to a new code. You’re in the new one now.");
      else if (live) setFollow(r.error);
    });
    return () => {
      live = false;
    };
  }, [view, g]);
  const [oldChat, setOldChat] = useState(false);
  const letBackIn = async (id: string, name: string) => {
    if (await roleDo("unremove", id, `${name} can come back now`)) forgetRemovedName(g.code, id);
  };
  const nameOf = (id: string) => view?.members.find((m) => m.id === id)?.name ?? "someone";
  // my next chapter of the focus: the first one I haven't studied (chat v2's pinned line)
  const nextChapter = book ? firstUnstudied(studyItems, book.work, book.book) : null;

  return (
    <div className="rounded-xl border border-line">
      <div className="flex items-center gap-1 pr-2">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-left">
          <span className="min-w-0">
            <span className="block truncate font-medium text-ink">{view?.meta?.name ?? g.name}</span>
            <span className="block text-xs text-muted">
              {view ? `${view.members.length} ${view.members.length === 1 ? "person" : "people"}` : err ? err : "Loading…"}
              {book ? ` · focus: ${bookLabel(book)}` : ""}
            </span>
          </span>
          <span className="text-faint" aria-hidden>
            {open ? "▴" : "▾"}
          </span>
        </button>
        {/* the chat in one tap, from the card's first line, with what's new (hub a92da77c) */}
        {view && view.members.length >= 2 && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setTab("chat");
              setTimeout(() => document.getElementById(`group-chat-${g.code}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
            }}
            aria-label={unread ? `Chat: ${unread} new` : "Chat"}
            className="relative flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-line px-3 text-xs font-medium text-ink hover:bg-raised"
          >
            💬 Chat
            {unread > 0 && (
              <span aria-hidden className="ml-0.5 rounded-full bg-accent px-1.5 text-[10px] font-semibold tabular-nums text-accent-ink">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
        )}
      </div>
      {open && (
        <div className="space-y-3 border-t border-line px-3 py-2 text-sm">
          {/* (Dec 23) the leader or a co-leader removed me: a calm note; reading goes on */}
          {view?.removed && (
            <div role="note" className="space-y-1.5 rounded-lg border border-line bg-raised px-3 py-2 text-xs text-muted">
              <p>
                <span className="font-semibold text-ink">You were removed from this group.</span> You can&apos;t post or update your card here any
                more.{" "}
                {view.moved
                  ? "The group has since moved to a new code, so nothing new comes here. You can still read what was here, and report a message to the team."
                  : "You can still read the chat and everyone’s progress, new messages included, and report a message to the team."}
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await leaveGroup(g);
                    toast("The group is off your list");
                  } catch (e) {
                    toast((e as Error).message);
                  }
                }}
                className="min-h-9 rounded-lg border border-line px-3 font-medium text-ink hover:bg-surface"
              >
                Take it off my list
              </button>
            </div>
          )}
          {/* (Dec 23, step 2) the group moved to a new code: following it, or why this device can't */}
          {view?.moved && !view.removed && (
            <div role="note" className="space-y-1.5 rounded-lg border border-line bg-raised px-3 py-2 text-xs text-muted">
              <p>
                <span className="font-semibold text-ink">{MOVED_TEXT}</span> {follow ?? "Opening the new one…"}
              </p>
              {follow && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await leaveGroup(g);
                      toast("The group is off your list");
                    } catch (e) {
                      toast((e as Error).message);
                    }
                  }}
                  className="min-h-9 rounded-lg border border-line px-3 font-medium text-ink hover:bg-surface"
                >
                  Take it off my list
                </button>
              )}
            </div>
          )}
          {moveNote && <MovedNote note={moveNote} g={g} onDone={() => { dismissMoveNote(g.code); setMoveNote(null); }} />}
          {role?.takeover && view?.roles && (
            <div className="rounded-lg border border-accent/50 bg-accent-soft px-3 py-2 text-xs">
              <p className="text-ink">
                {role.ownerLeft ? "The group's leader has left." : `${nameOf(view.roles.owner)}, the group leader, hasn't been here in 30 days.`} You&apos;re next in line
                to keep the group going.
              </p>
              <button
                type="button"
                onClick={() =>
                  void roleDo(
                    "takeover",
                    undefined,
                    "You're the group leader now",
                    role.ownerLeft
                      ? `${g.me} is now the group's leader (the last leader left).`
                      : `${g.me} is now the group's leader (${nameOf(view.roles!.owner)} hasn't been here in 30 days and stays a co-leader).`,
                  )
                }
                className={`${btn} mt-1.5 w-full bg-accent font-medium text-accent-ink`}
              >
                Take over this group
              </button>
            </div>
          )}

          {/* (Dec 22) once, after an open group's sharing was turned down for someone who never chose (share-defaults.ts) */}
          {g.share.quietNote && (
            <div role="note" className="space-y-2 rounded-lg border border-line bg-raised px-3 py-2 text-xs text-muted">
              <p>
                <span className="font-semibold text-ink">Your card is quieter here.</span> This is an open group, so people you don&apos;t know can see your
                card. It now shows your name and your chapters of the group&apos;s books. Your streak, time, level, totals and earned badges stay with you
                unless you choose to share them. Badges the team gave you still show unless you turn them off.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    noteSeen();
                    setSettings(true);
                  }}
                  className="min-h-9 rounded-lg border border-line px-3 font-medium text-ink hover:bg-surface"
                >
                  Choose what to share
                </button>
                <button type="button" onClick={noteSeen} className="min-h-9 rounded-lg px-3 font-medium text-accent hover:underline">
                  OK
                </button>
              </div>
            </div>
          )}
          {/* Chat · Reading · People, with Refresh and Settings as small icons (chat v2, hub 9e229ae8) */}
          <div className="flex items-center gap-1">
            <div role="tablist" aria-label={`${view?.meta?.name ?? g.name}: show`} className="flex flex-1 gap-1 rounded-lg bg-raised p-0.5">
              {GROUP_TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tabNow === id}
                  onClick={() => setTab(id)}
                  className={`min-h-9 flex-1 rounded-md text-sm ${tabNow === id ? "bg-surface font-semibold text-ink shadow-sm" : "text-muted hover:text-ink"}`}
                >
                  {label}
                  {id === "chat" && unread > 0 && tabNow !== "chat" && (
                    <span className="ml-1 rounded-full bg-accent px-1.5 text-[10px] font-semibold tabular-nums text-accent-ink">{unread > 9 ? "9+" : unread}</span>
                  )}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => void refresh()} aria-label="Refresh" title="Refresh" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink">
              ↻
            </button>
            <button
              type="button"
              onClick={() => setSettings(!settings)}
              aria-pressed={settings}
              aria-label="Group settings"
              title="Settings"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-raised ${settings ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"}`}
            >
              ⚙
            </button>
          </div>

          {/* ---- Chat ---- */}
          {tabNow === "chat" && (
            <>
              {/* (Dec 23, step 2) the group moved here: one pinned line, and this device's way back to the old chat */}
              {typeof view?.meta?.movedAt === "number" && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-accent-soft px-3 py-1.5 text-xs text-ink">
                  <span>
                    📌 The group moved to a new code on {new Date(view.meta.movedAt).toLocaleDateString()}. Earlier messages can be read in the old chat for 90 days after they were sent.
                  </span>
                  {/* (the old chat keeps each message 90 days, as every chat does: past that, the viewer says it's empty) */}
                  {g.prev && (
                    <button type="button" onClick={() => setOldChat(!oldChat)} aria-expanded={oldChat} className="ml-auto font-semibold text-accent underline-offset-2 hover:underline">
                      {oldChat ? "Hide earlier messages" : "Show earlier messages"}
                    </button>
                  )}
                </div>
              )}
              {oldChat && g.prev && <OldChat g={g} />}
              {book && (
                // pinned: this week's focus and my next chapter of it, one tap away
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-accent-soft px-3 py-1.5 text-xs text-ink">
                  <span>
                    📌 Focus: <strong className="font-semibold">{bookLabel(book)}</strong>
                  </span>
                  {nextChapter && (
                    <Link
                      href={readHref({ work: book.work, book: book.book, chapter: nextChapter }, DEFAULT_VERSIONS[book.work] ?? [])}
                      className="ml-auto font-semibold text-accent underline-offset-2 hover:underline"
                    >
                      Read {chapterTitle(findBook(book.work, book.book), nextChapter, book.book)} →
                    </Link>
                  )}
                </p>
              )}
              {view && (view.members.length >= 2 || view.removed) ? (
                <div id={`group-chat-${g.code}`} className="scroll-mt-4">
                  <GroupChat
                    g={g}
                    members={view.members}
                    onKeysMade={onKeysMade}
                    onStale={onStale}
                    tall
                    norm={typeof view.meta?.norm === "string" ? view.meta.norm.slice(0, NORM_LINE_MAX) : null}
                    showNorms={openGroup}
                    removed={view.removed}
                    moved={!!view.moved}
                    canRemove={canRemove}
                    onRemove={askRemove}
                  />
                </div>
              ) : view ? (
                <div className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                  <p>The chat starts when someone joins.</p>
                  <button type="button" onClick={() => { setTab("people"); setCard("invite"); }} className={`${btn} mt-2 bg-accent font-medium text-accent-ink`}>
                    Invite someone
                  </button>
                </div>
              ) : null}
            </>
          )}

          {/* ---- Reading ---- */}
          {tabNow === "reading" && (
          <>
          {/* the group's readings: tap one to see everyone's progress in it (your own view; the ★ is the group's focus) */}
          {view?.meta && chips.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="The group's readings: show progress in">
                {chips.map((c) => {
                  const k = chipKey(c);
                  const on = !!shownBook && k === chipKey(shownBook);
                  const star = !!book && !c.done && key(c) === key(book);
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setViewing(star ? null : k)}
                      className={`min-h-8 rounded-full border px-2.5 text-xs ${on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line text-muted hover:text-ink"}`}
                    >
                      {bookLabel(c)}
                      {star ? " ★" : c.done ? " ✓" : ""}
                    </button>
                  );
                })}
              </div>
              {book && (
                <p className="text-[11px] text-faint">
                  ★ Focus: {bookLabel(book)}
                  {!isFocus && (
                    <>
                      {" "}
                      ·{" "}
                      <button type="button" onClick={() => setViewing(null)} className="text-accent underline-offset-2 hover:underline">
                        view it
                      </button>
                    </>
                  )}
                </p>
              )}
            </div>
          )}
          {view && (
            // one line; the bars' explanation folded behind ⓘ (hub e233bcc5: the panel felt cluttered)
            <details className="rounded-lg bg-raised px-3 py-2 text-xs text-muted">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                {shownBook ? (
                  <strong className="font-semibold text-ink">
                    {finishedShown ? `${bookLabel(shownBook)}: finished together ${new Date(shownBook.done).toLocaleDateString()}.` : isFocus ? `Group goal: read ${bookLabel(shownBook)} together.` : `Also on the group's readings: ${bookLabel(shownBook)}.`}
                  </strong>
                ) : (
                  <span>No readings yet</span>
                )}{" "}
                <span aria-hidden className="text-faint">
                  ⓘ
                </span>
              </summary>
              <p className="mt-1">
              {shownBook ? (
                <>
                  The bars show each person&apos;s chapters of {bookLabel(shownBook)} <span className="text-accent">studied</span> and{" "}
                  <span className="text-heard">heard</span>; other reading counts in your own Progress.
                </>
              ) : role?.runs || role?.unclaimed ? (
                <>No readings yet: open a book, then add it in Settings.</>
              ) : (
                <>No readings yet: the group&apos;s leader adds them.</>
              )}
              </p>
            </details>
          )}
          {allDone && view?.meta && shownBook && (
            <div className="rounded-lg border border-accent/50 bg-accent-soft px-3 py-2 text-center">
              <p className="font-serif text-base font-semibold text-ink">🎉 You finished {bookLabel(shownBook)} together!</p>
              <p className="text-xs text-muted">Everyone sharing their progress has studied every chapter.</p>
              {(role?.runs || role?.unclaimed) && isFocus && (
                <button
                  type="button"
                  onClick={() => void save(withFinished(view.meta!), `${bookLabel(shownBook)} is finished`, `${g.me} marked ${bookLabel(shownBook)} finished together 🎉${list.next[0] ? ` The focus is now ${bookLabel(list.next[0])}.` : ""}`)}
                  className={`${btn} mt-2 w-full bg-accent font-medium text-accent-ink`}
                >
                  {list.next[0] ? `Mark it finished and focus on ${bookLabel(list.next[0])}` : "Mark it finished"}
                </button>
              )}
            </div>
          )}
          {/* the owner and moderators: the book shown becomes the focus, or comes off the readings */}
          {view?.meta && shownBook && !finishedShown && !isFocus && (role?.runs || role?.unclaimed) && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewing(null);
                  void save(withCurrent(view.meta!, shownBook), `The focus is now ${bookLabel(shownBook)}`, `${g.me} made ${bookLabel(shownBook)} the focus.`);
                }}
                className={`${btn} flex-1 border border-line text-ink hover:bg-raised`}
              >
                Make it the focus ★
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewing(null);
                  void save(withRemoved(view.meta!, shownBook), `${bookLabel(shownBook)} is off the readings`, `${g.me} took ${bookLabel(shownBook)} off the readings.`);
                }}
                className={`${btn} border border-line text-ink hover:bg-raised`}
              >
                Remove
              </button>
            </div>
          )}

          {/* everyone's progress in the book shown: a name and one bar each */}
          {view && shownBook && (
            <ul className="divide-y divide-line/70">
              {view.members.map((m) => {
                const p = progressOf(m);
                return (
                  <li key={m.id} className="py-1.5">
                    <p className="truncate text-xs font-medium text-ink">
                      {m.name}
                      {m.mine ? " (you)" : ""}
                    </p>
                    {p ? (
                      <BookBar kind="Studied" done={p.studied} total={p.total} book={bookLabel(shownBook) ?? "the book"} />
                    ) : (
                      <p className="text-[11px] text-faint">{m.weekMins != null ? "No progress here yet." : "Progress not shared"}</p>
                    )}
                    {m.reading && !m.mine && (
                      <Link
                        href={readHref({ work: m.reading.work, book: m.reading.book, chapter: m.reading.chapter }, DEFAULT_VERSIONS[m.reading.work] ?? [])}
                        className="block text-[11px] text-accent underline-offset-2 hover:underline"
                      >
                        Reading {chapterTitle(findBook(m.reading.work, m.reading.book), m.reading.chapter, m.reading.book)}: join them
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          </>
          )}

          {/* ---- People: names with level; tap a name for the scorecard ---- */}
          {tabNow === "people" && view && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {view.members.length} {view.members.length === 1 ? "person" : "people"}
              </p>
                <ul className="divide-y divide-line/70">
                  {view.members.map((m) => {
                    const r = roleOf(view.roles, m.id);
                    const level = !simple && m.profile && typeof m.profile === "object" && typeof m.profile.level === "number" ? m.profile.level : null;
                    return (
                      <li key={m.id} className="py-2">
                        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2">
                          {!simple && m.profile && typeof m.profile === "object" ? (
                            // tap a name for that person's scorecard (hub 65b00b23)
                            <button
                              type="button"
                              id={`name-${m.id}`}
                              onClick={() => setShown(shown === m.id ? null : m.id)}
                              aria-expanded={shown === m.id}
                              aria-controls={`scorecard-${m.id}`}
                              className="-my-1 min-w-[5rem] truncate py-1 text-left font-medium text-ink underline-offset-2 hover:underline"
                            >
                              {m.name}
                              {m.mine ? " (you)" : ""}
                              <span className="ml-1 text-[10px] text-faint" aria-hidden>
                                {shown === m.id ? "▴" : "▾"}
                              </span>
                            </button>
                          ) : (
                            <span className="min-w-[5rem] truncate font-medium text-ink">
                              {m.name}
                              {m.mine ? " (you)" : ""}
                            </span>
                          )}
                          {r && <span className="shrink-0 rounded-full bg-accent-soft px-2 text-[10px] font-semibold text-accent">{r}</span>}
                          {/* names with level only (my brother, hub 9e229ae8); streak, time and totals are in the scorecard */}
                          {level != null && <span className="ml-auto shrink-0 text-xs font-medium tabular-nums text-muted">Lv {level}</span>}
                          {/* (Dec 23) the leader and co-leaders: ⋯ → Remove from group (a confirm follows) */}
                          {!m.mine && canRemove(m.id) && (
                            <MessageMenu id={`member-more-${g.code}-${m.id.slice(0, 12)}`} label={`More for ${m.name}`} items={[{ label: "Remove from group…", onSelect: () => setRemoving(m) }]} />
                          )}
                        </div>
                        {/* muted on this device (Dec 22, from a message's ⋯): unmute here too */}
                        {!m.mine && safety.muted.includes(m.id) && (
                          <p className="text-[11px] text-faint">
                            Muted on this device ·{" "}
                            <button type="button" onClick={() => setMuted(g.code, m.id, false)} aria-label={`Unmute ${m.name}`} className="underline underline-offset-2 hover:text-muted">
                              Unmute
                            </button>
                          </p>
                        )}
                        {/* badges the team gave this member (only ones that verify, src/lib/issued-badges.ts): their own
                            line, wrapping, so labelled chips never push the row off-screen (hub 9e229ae8, reopened) */}
                        {m.badges && (
                          <div className="mt-1 flex flex-wrap items-center gap-1 empty:hidden">
                            <BadgeMarks list={m.badges} gid={view.gid} mid={m.id} who={m.name} max={6} />
                          </div>
                        )}
                        {/* my own garland, on this device only (Garland v2; nothing unless Garland is open here) */}
                        {m.mine && <GroupGarlandSlot />}
                        {!simple && shown === m.id && m.profile && (
                          <Scorecard
                            id={`scorecard-${m.id}`}
                            m={m}
                            onClose={() => {
                              setShown(null);
                              document.getElementById(`name-${m.id}`)?.focus(); // back to the name that opened it
                            }}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              <button
                type="button"
                onClick={() => setCard(card === "invite" ? null : "invite")}
                aria-pressed={card === "invite"}
                className={`${btn} w-full border border-line ${card === "invite" ? "bg-accent-soft text-accent" : "text-ink hover:bg-raised"}`}
              >
                Invite someone
              </button>
              {card === "invite" && <Invite g={g} />}
              <HowGroupsWork />
            </div>
          )}

          {settings && (
            <div className="space-y-2 rounded-lg border border-line px-3 py-2">
              <label className="block space-y-1">
                <span className="text-xs text-muted">Your name in this group</span>
                <input
                  defaultValue={g.me}
                  maxLength={40}
                  onBlur={(e) => {
                    const me = e.target.value.trim();
                    if (me && me !== g.me) {
                      updateMyGroup(g.code, { me });
                      setTimeout(() => void refresh(), 0);
                    }
                  }}
                  className={field}
                />
              </label>
              {/* (Dec 22) two choices: the group's books, and the numbers to compare (open groups start with the books only) */}
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" checked={sharesBook(g.share)} onChange={(e) => setShare({ book: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
                Share my chapters of the group’s books
              </label>
              <label className="flex items-start gap-2 text-muted">
                <input type="checkbox" checked={g.share.progress} onChange={(e) => setShare({ progress: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
                <span>
                  Share my time this week, level, totals and badges
                  <span className="block text-[11px] text-faint">Your streak goes with them unless Settings › Streak is Hidden.</span>
                </span>
              </label>
              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={g.share.reading}
                  onChange={(e) => {
                    updateMyGroup(g.code, { share: { ...g.share, reading: e.target.checked } });
                    setTimeout(() => void refresh(), 0);
                  }}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Show which chapter I’m reading (so others can join)
              </label>
              {/* (Dec 22) whispers off: my card says so (only the group can read it), and whispers to me are hidden here */}
              <label className="flex items-start gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={!!g.noWhispers}
                  onChange={(e) => {
                    updateMyGroup(g.code, { noWhispers: e.target.checked });
                    setTimeout(() => void refresh(), 0);
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                />
                <span>
                  Don&apos;t accept whispers in this group
                  <span className="block text-[11px] text-faint">The group sees that you&apos;re not taking whispers, and any that reach you stay hidden here.</span>
                </span>
              </label>
              {hasBadges && (
                <label className="flex items-center gap-2 text-muted">
                  <input
                    type="checkbox"
                    checked={g.share.badges !== false}
                    onChange={(e) => {
                      updateMyGroup(g.code, { share: { ...g.share, badges: e.target.checked } });
                      setTimeout(() => void refresh(), 0);
                    }}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Show the badges I&apos;ve been given by the {SITE_NAME} team
                </label>
              )}

              {/* the readings: the owner and moderators add the book open now (or make it the focus) */}
              {view?.meta && here && (role?.runs || role?.unclaimed) && !chips.some((c) => !c.done && c.work === ref.work && c.book === ref.book) && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void save(withAdded(view.meta!, { work: ref.work, book: ref.book }), `${here.name} is on the readings`, `${g.me} added ${here.name} to the readings.`)}
                    className={`${btn} flex-1 border border-line text-ink hover:bg-raised`}
                  >
                    Add {here.name} to the readings
                  </button>
                  {!book && (
                    <button
                      type="button"
                      onClick={() => void save(withCurrent(view.meta!, { work: ref.work, book: ref.book }), `The focus is now ${here.name}`, `${g.me} made ${here.name} the focus.`)}
                      className={`${btn} flex-1 bg-accent font-medium text-accent-ink`}
                    >
                      Make {here.name} the focus ★
                    </button>
                  )}
                </div>
              )}
              {view?.roles && !role?.runs && <p className="text-xs text-faint">The group leader and co-leaders choose its readings and focus.</p>}

              {/* (Dec 22) the leader's own line, at the top of the chat (under the group norms in an open group) */}
              {role?.owner && view?.meta && (
                <label className="block space-y-1">
                  <span className="text-xs text-muted">Your line at the top of the group chat (optional)</span>
                  <input
                    key={view.metaEtag ?? ""}
                    defaultValue={typeof view.meta.norm === "string" ? view.meta.norm : ""}
                    maxLength={NORM_LINE_MAX}
                    placeholder="e.g. We read a chapter a week and share one thought."
                    onBlur={(e) => {
                      const norm = e.target.value.trim().slice(0, NORM_LINE_MAX);
                      if (norm === (view.meta?.norm ?? "")) return;
                      const next: GroupMeta = { ...view.meta!, norm };
                      if (!norm) delete next.norm;
                      void save(next, norm ? "Your line is at the top of the chat" : "Your line is gone");
                    }}
                    className={field}
                  />
                </label>
              )}

              {/* a group made before roles: someone takes it on */}
              {role?.unclaimed && (
                <div className="rounded-lg border border-line px-2.5 py-2 text-xs text-muted">
                  <p>This group has no leader yet. The group leader (and the co-leaders they pick) choose the readings and the focus.</p>
                  <button type="button" onClick={() => void roleDo("claim", undefined, "You're the group leader", `${g.me} is now the group's leader.`)} className={`${btn} mt-1.5 w-full border border-line text-ink hover:bg-raised`}>
                    Become this group&apos;s leader
                  </button>
                </div>
              )}

              {/* the owner: moderators, and handing the group over */}
              {role?.owner && view && view.members.length > 1 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-faint">People</p>
                  {view.members
                    .filter((m) => !m.mine)
                    .map((m) => {
                      const mod = !!view.roles && m.id in view.roles.mods;
                      return (
                        <div key={m.id} className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="min-w-0 flex-1 truncate text-ink">
                            {m.name}
                            {mod ? " · Co-leader" : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => void roleDo(mod ? "unmod" : "mod", m.id, mod ? `${m.name} isn't a co-leader now` : `${m.name} is a co-leader now`, mod ? undefined : `${m.name} is now a co-leader: they can add readings and set the focus.`)}
                            className="text-accent underline-offset-2 hover:underline"
                          >
                            {mod ? "Remove as co-leader" : "Make co-leader"}
                          </button>
                          {askOwner === m.id ? (
                            <>
                              <span className="basis-full text-muted">Hand the group to {m.name}? You&apos;ll stay on as a co-leader.</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setAskOwner(null);
                                  void roleDo("owner", m.id, `${m.name} is the group leader now`, `${g.me} handed the group to ${m.name}, its new leader.`);
                                }}
                                className="rounded-full bg-accent px-2.5 py-1 font-medium text-accent-ink"
                              >
                                Hand it over
                              </button>
                              <button type="button" onClick={() => setAskOwner(null)} className="text-muted underline-offset-2 hover:underline">
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button type="button" onClick={() => setAskOwner(m.id)} className="text-muted underline-offset-2 hover:underline">
                              Make group leader
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {/* (Dec 23) removed people: the leader can let them back in (leader only, Fable) */}
              {role?.owner && view?.roles?.removed && Object.keys(view.roles.removed).length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-faint">Removed</p>
                  {(() => {
                    const known = removedNames(g.code);
                    return Object.entries(view.roles.removed)
                      .sort((x, y) => y[1] - x[1])
                      .map(([id, at]) => {
                        const name = known[id] ?? "Someone";
                        return (
                          <div key={id} className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="min-w-0 flex-1 truncate text-ink">
                              {name} <span className="text-faint">· removed {new Date(at).toLocaleDateString()}</span>
                            </span>
                            <button type="button" onClick={() => void letBackIn(id, name)} className="text-accent underline-offset-2 hover:underline">
                              Let back in
                            </button>
                          </div>
                        );
                      });
                  })()}
                  <p className="text-[11px] text-faint">Letting someone back in lets them post again under the same name; their card comes back the next time they open the group.</p>
                </div>
              )}

              {/* (Dec 23, step 2) the leader: move the group to a new code (what keeps someone removed out) */}
              {role?.owner && view && (
                <div className="space-y-1">
                  <button type="button" onClick={askMove} className="text-xs text-accent underline-offset-2 hover:underline">
                    Move the group to a new code…
                  </button>
                  <p className="text-[11px] text-faint">
                    The people here get the new code through the app (or a link from you); the app doesn&apos;t hand it to anyone removed. If the group stays in
                    the open directory, they could join again from there.
                  </p>
                </div>
              )}

              {/* the open groups directory: list the group, or see that it's listed */}
              {view && <OpenGroupSettings g={g} book={book} groupName={view.meta?.name ?? g.name} state={listing} setState={setListing} />}

              <button
                type="button"
                onClick={async () => {
                  try {
                    await leaveGroup(g);
                    toast("You left the group");
                  } catch (e) {
                    toast((e as Error).message);
                  }
                }}
                className="text-xs text-faint underline underline-offset-2 hover:text-muted"
              >
                Leave this group
              </button>
            </div>
          )}
        </div>
      )}
      {/* (Dec 23) the in-page confirm (no window.confirm: JS dialogs block the page and fail the tests) */}
      <Modal open={!!removing} onClose={() => setRemoving(null)} variant="card" label="Remove from group">
        {removing && (
          <RemoveMember
            name={removing.name}
            leader={!!role?.owner}
            dir={dir}
            setKeep={(keep) => setDir((d) => ({ ...d, keep }))}
            onRemove={() => void doRemove(removing)}
            onRemoveAndMove={() => void doRemoveAndMove(removing)}
            onCancel={() => setRemoving(null)}
          />
        )}
      </Modal>
      <Modal open={moveAsk} onClose={() => !movingNow && setMoveAsk(false)} variant="card" label="Move the group to a new code">
        {moveAsk && view && (
          <MoveGroup view={view} busy={movingNow} dir={dir} setKeep={(keep) => setDir((d) => ({ ...d, keep }))} onMove={() => void doMove(view.members.filter((x) => !x.mine).map((x) => x.id))} onCancel={() => setMoveAsk(false)} />
        )}
      </Modal>
    </div>
  );
}

/**
 * (Dec 24, review) Whether the group is in the open directory (null: still checking, or the check didn't answer), and
 * the leader's choice for its listing when the group moves (keep: the directory hands out the new code).
 */
type DirChoice = { listed: boolean | null; keep: boolean };

/**
 * (Dec 24, review) In a move's confirm: a listed group's directory choice, and what it means, in plain words. The
 * directory hands its code to anyone who asks, so a listing that follows the move lets someone removed join again.
 */
function DirectoryChoice({ who, dir, setKeep }: { who: string | null; dir: DirChoice; setKeep: (keep: boolean) => void }) {
  const group = useId();
  if (dir.listed === false) return null;
  if (dir.listed === null)
    return (
      <p className="text-muted">
        If this group is in the open directory, it comes out of it, so the directory doesn&apos;t hand out the new code. You can list it again later from the
        group&apos;s Settings.
      </p>
    );
  return (
    <fieldset className="space-y-1 rounded-lg border border-line px-2 py-1">
      <legend className="px-1 font-semibold text-ink">This group is in the open directory</legend>
      {[false, true].map((keep) => (
        <label key={String(keep)} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-raised">
          <input type="radio" name={group} checked={dir.keep === keep} onChange={() => setKeep(keep)} className="h-5 w-5 shrink-0" />
          <span className="text-ink">{keep ? "Keep it in the open directory" : "Take it out of the directory"}</span>
        </label>
      ))}
      <p className="px-2 pb-1 text-muted">
        {dir.keep
          ? who
            ? `This group is in the open directory, so ${who} could join again from there.`
            : "The directory hands the new code to anyone who asks for it."
          : "The directory won’t hand out the new code. You can list the group again later from its Settings."}
      </p>
    </fieldset>
  );
}

/**
 * "Remove Sam from the group?": what it does and doesn't do, in plain words (docs/group-member-removal-plan.md steps 1
 * and 2). The leader can also move the group to a new code at once (what keeps them out, unless the group stays in the
 * open directory); a co-leader can't.
 */
function RemoveMember({
  name,
  leader,
  dir,
  setKeep,
  onRemove,
  onRemoveAndMove,
  onCancel,
}: {
  name: string;
  leader: boolean;
  dir: DirChoice;
  setKeep: (keep: boolean) => void;
  onRemove: () => void;
  onRemoveAndMove: () => void;
  onCancel: () => void;
}) {
  const stillListed = dir.listed === true && dir.keep;
  if (leader)
    return (
      <div className="space-y-3 px-4 py-3 text-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold">Remove {name} from the group?</h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
            <CloseIcon />
          </button>
        </div>
        <p className="text-muted">
          {name} won&apos;t be able to post in the chat or change their card any more, and their card comes off the list. They aren&apos;t told why; their
          app says they were removed.
        </p>
        <p className="text-muted">
          <span className="font-semibold text-ink">Remove and move the group:</span> everyone else moves to a new code, and the app doesn&apos;t hand it to {name}{" "}
          (unless they rejoined under another name: check the People list first). {name} keeps what they already saw (the chat and everyone&apos;s progress up to
          now), but sees nothing new{stillListed ? " unless they join again from the open directory" : ""}.
        </p>
        <DirectoryChoice who={name} dir={dir} setKeep={setKeep} />
        <p className="text-muted">
          <span className="font-semibold text-ink">Only stop them posting:</span> they can still read the chat and everyone&apos;s progress, new messages
          included, and they still have the code, so they could join again.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRemoveAndMove} className={`${btn} w-full bg-accent font-medium text-accent-ink`}>
            Remove {name} and move the group
          </button>
          <button type="button" onClick={onRemove} className={`${btn} flex-1 border border-line text-ink hover:bg-raised`}>
            Only stop them posting
          </button>
          <button type="button" onClick={onCancel} className={`${btn} border border-line text-ink hover:bg-raised`}>
            Cancel
          </button>
        </div>
      </div>
    );
  return (
    <div className="space-y-3 px-4 py-3 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold">Remove {name} from the group?</h2>
        <button type="button" onClick={onCancel} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
          <CloseIcon />
        </button>
      </div>
      <p className="text-muted">
        {name} won&apos;t be able to post in the chat or change their card any more, and their card comes off the list. They
        aren&apos;t told why; their app says they were removed.
      </p>
      <p className="text-muted">
        They can still read the chat and everyone&apos;s progress, new messages included. They still have the code and could join again. Only the group
        leader can move the group to a new code. That keeps them out, unless the group stays in the open directory.
      </p>
      <p className="text-xs text-faint">The group leader can let them back in from the group&apos;s Settings.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onRemove} className={`${btn} flex-1 bg-accent font-medium text-accent-ink`}>
          Remove {name}
        </button>
        <button type="button" onClick={onCancel} className={`${btn} border border-line text-ink hover:bg-raised`}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/**
 * (Dec 23, step 2) "Move the group to a new code?": who gets the new code through the app, who needs a new invite, and
 * what someone removed keeps, in plain words.
 */
function MoveGroup({
  view,
  busy,
  dir,
  setKeep,
  onMove,
  onCancel,
}: {
  view: GroupView;
  busy: boolean;
  dir: DirChoice;
  setKeep: (keep: boolean) => void;
  onMove: () => void;
  onCancel: () => void;
}) {
  const others = view.members.filter((m) => !m.mine);
  const reach = others.filter((m) => m.pub && typeof m.pub.x === "string");
  const noKey = others.filter((m) => !(m.pub && typeof m.pub.x === "string"));
  const removed = Object.keys(view.roles?.removed ?? {}).length;
  const names = (l: Member[]) => l.map((m) => m.name).join(", ");
  return (
    <div className="space-y-3 px-4 py-3 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold">Move the group to a new code?</h2>
        <button type="button" onClick={onCancel} disabled={busy} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
          <CloseIcon />
        </button>
      </div>
      {reach.length > 0 && (
        <p className="text-muted">
          These people get the new code through the app, sealed so only their device can open it, and move the next time they open the group:{" "}
          <span className="text-ink">{names(reach)}</span>.
        </p>
      )}
      {noKey.length > 0 && (
        <p className="text-muted">
          <span className="text-ink">{names(noKey)}</span> {noKey.length === 1 ? "hasn’t" : "haven’t"} opened the group chat yet, so the app can&apos;t hand
          them the code. You&apos;ll get the new invite link to send them yourself.
        </p>
      )}
      <p className="text-muted">
        {removed > 0 ? "The app doesn’t hand the new code to anyone you removed. " : ""}Anyone without it keeps what they already saw (the old chat and
        everyone&apos;s progress up to now), but sees nothing new: the old group stops taking messages and updates.
      </p>
      <DirectoryChoice who={removed > 0 ? "someone you removed" : null} dir={dir} setKeep={setKeep} />
      <p className="text-muted">
        The name, readings and focus come along. The chat starts fresh; earlier messages can be read in the old chat for 90 days after they were sent. People have 90 days to open the app
        and move over. Co-leaders who move through the app get their place back; anyone who comes in with a new invite joins as a plain member, so make them
        co-leader again.
      </p>
      <p className="text-xs text-faint">Anyone who joins after you tap Move doesn&apos;t get the code through the app; you&apos;ll get the link to send them.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onMove} disabled={busy} className={`${btn} flex-1 bg-accent font-medium text-accent-ink disabled:opacity-50`}>
          {busy ? "Moving…" : "Move the group"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className={`${btn} border border-line text-ink hover:bg-raised`}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/** (Dec 23, step 2) After a move, on the leader's device: who was handed the code, and the link for the rest. */
function MovedNote({ note, g, onDone }: { note: MoveResult; g: MyGroup; onDone: () => void }) {
  const n = note.handed.length;
  const m = note.needInvite.length;
  return (
    <div role="note" className="space-y-2 rounded-lg border border-accent/50 bg-accent-soft px-3 py-2 text-xs text-ink">
      <p>
        <span className="font-semibold">The group moved to a new code.</span>{" "}
        {n ? `${n} ${n === 1 ? "person was" : "people were"} handed it; their app moves them the next time it opens the group.` : "Nobody else could be handed it through the app."}
        {m ? ` ${m} ${m === 1 ? "needs" : "need"} a new invite: ${note.needInvite.join(", ")}. Send them the link below.` : ""}
      </p>
      {note.listing === "relisted" && (
        <p>
          Its open groups listing moved with it: the directory hands out the new code now, so anyone can join from there, including someone who was removed.
          You can take it out from this group&apos;s Settings.
        </p>
      )}
      {note.listing === "takenOut" && <p>It&apos;s out of the open groups directory now, as you chose. You can list it again from this group&apos;s Settings.</p>}
      {note.listing === "unlisted" && <p>Its open groups listing couldn&apos;t move with it, so it was taken out. You can list it again from this group&apos;s Settings.</p>}
      {note.listing === "unknown" && (
        <p>
          The app couldn&apos;t check the open groups directory. If the group was listed, nobody can join from the old listing, and from an hour after the move
          it comes out the first time someone tries to join from it or the directory refreshes it. Look in this group&apos;s Settings and list it again if you
          want it there.
        </p>
      )}
      {m > 0 && <Invite g={g} />}
      <button type="button" onClick={onDone} className="min-h-9 rounded-lg border border-line px-3 font-medium hover:bg-surface">
        OK
      </button>
    </div>
  );
}

/** (Dec 23, step 2) The old chat, read only, from this device's old code (kept with the group for 90 days). */
function OldChat({ g }: { g: MyGroup }) {
  const prev = g.prev;
  const safety = useGroupSafety(prev?.code ?? "");
  const [got, setGot] = useState<{ lines: ChatLine[]; names: Map<string, string> } | string | null>(null);
  useEffect(() => {
    if (!prev) return;
    const old: MyGroup = { ...g, code: prev.code, secret: prev.secret };
    delete old.prev;
    let live = true;
    (async () => {
      const v = await loadGroup(old, { publishFirst: false });
      const r = await loadChat(old, v.members, null);
      if (live && r !== "same") setGot({ lines: r.lines, names: new Map(v.members.map((m) => [m.id, m.mine ? "You" : m.name])) });
    })().catch((e) => live && setGot((e as Error).message));
    return () => {
      live = false;
    };
  }, [g, prev]);
  if (!prev) return null;
  if (got === null) return <p className="text-xs text-muted">Loading the earlier messages…</p>;
  if (typeof got === "string") return <p className="text-xs text-muted">{got}</p>;
  const shown = got.lines.filter((l) => lineView(safety, l) === "show");
  return (
    <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-line px-3 py-2 text-xs" aria-label="Earlier messages (the old chat, read only)">
      {shown.length ? (
        shown.map((l) => (
          <p key={l.id} className="text-ink">
            <span className="font-semibold">{got.names.get(l.from) ?? "Someone"}</span>
            {l.whisper ? <span className="text-faint"> (whisper)</span> : null}: {l.text} <span className="text-[11px] text-faint">{new Date(l.at).toLocaleDateString()}</span>
          </p>
        ))
      ) : (
        <p className="text-muted">No earlier messages to show.</p>
      )}
    </div>
  );
}

function Invite({ g }: { g: MyGroup }) {
  const link = inviteLink(g);
  const share = async () => {
    const text = `Join my study group “${g.name}” on ${SITE_NAME}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: g.name, text, url: link });
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}: ${link}`);
      toast("Invite link copied");
    } catch {
      toast("Couldn’t copy");
    }
  };
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-line px-3 py-3">
      <Qr text={link} size={140} label="QR code to join this group" />
      <p className="select-all text-center font-mono text-xs tracking-wider text-ink">{g.code}</p>
      <button type="button" onClick={share} className={`${btn} w-full bg-accent font-medium text-accent-ink`}>
        Share invite link
      </button>
      <p className="text-center text-xs text-faint">Anyone with the link or code can join and see the group, so share it only with people you know.</p>
    </div>
  );
}

/** Opened an invite link (#group=CODE): offer to join. */
/** "Have a group code?" (Simple mode, Dec 1): the join card with an empty code field, in any mode, group or not. */
const JOIN_CODE_EVENT = "va-join-with-code";
export const openJoinWithCode = () => window.dispatchEvent(new Event(JOIN_CODE_EVENT));

export function GroupInvite() {
  // a code from an invite link; "" = typed in (openJoinWithCode)
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const on = () => setCode("");
    window.addEventListener(JOIN_CODE_EVENT, on);
    return () => window.removeEventListener(JOIN_CODE_EVENT, on);
  }, []);
  useEffect(() => {
    const c = pendingInvite();
    if (!c) return;
    history.replaceState(null, "", location.pathname + location.search);
    const t = setTimeout(() => setCode(c), 300); // after the reader has settled
    return () => clearTimeout(t);
  }, []);
  return (
    <Modal open={code !== null} onClose={() => setCode(null)} variant="card" label="Join a study group">
      {code !== null && (
        <div className="space-y-3 px-4 py-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold">Join a study group</h2>
            <button type="button" onClick={() => setCode(null)} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
              <CloseIcon />
            </button>
          </div>
          <p className="text-sm text-muted">
            {code ? `You were invited to read together on ${SITE_NAME}. Pick the name the group will see.` : "Type or paste the group's code or invite link, and the name the group will see."}
          </p>
          <JoinForm code={code || undefined} onDone={() => setCode(null)} />
        </div>
      )}
    </Modal>
  );
}
