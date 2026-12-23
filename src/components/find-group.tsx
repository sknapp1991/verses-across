"use client";
/**
 * The open groups directory's page body (/groups; Social phase 1, hub 8b52699996be4a81): filters (kept in the address,
 * so a filtered list can be shared), one card per listed group, Join (pick the name the group sees; the group's code
 * comes from the server only then) and Report. Private mode leaves browsing on but turns Join and Report off.
 * Everything shown comes from other people: it's rendered as text only.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { bookLabel, joinListed, openListings, reportListing } from "@/lib/groups";
import { GROUP_NORMS, LISTING, REPORT_REASONS, type PublicListing } from "@/lib/open-groups";
import { PLANS } from "@/lib/plans";
import { SITE_SIDE } from "@/lib/site";
import { usePrivate, WHERE } from "@/lib/privacy";
import { toast } from "@/lib/ui-store";
import { Modal } from "./modal";
import { CloseIcon } from "./icons";
import { openGroupChat, rememberName, savedName } from "./groups-section";
import { LISTING_TRADITIONS, planName, traditionName } from "./open-group-settings";

const field = "h-10 w-full rounded-lg border border-line bg-raised px-3 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm";
const btn = "min-h-10 rounded-lg px-3 text-sm";
type Filters = { tradition: string; book: string; plan: string; sort: string };
const NONE: Filters = { tradition: "", book: "", plan: "", sort: "" };

function readFilters(): Filters {
  const q = new URLSearchParams(location.search);
  return { tradition: q.get("tradition") ?? "", book: q.get("book") ? `${q.get("work") ?? ""}/${q.get("book")}` : "", plan: q.get("plan") ?? "", sort: q.get("sort") ?? "" };
}
function queryOf(f: Filters) {
  const q = new URLSearchParams();
  if (f.tradition) q.set("tradition", f.tradition);
  const [work, book] = f.book.split("/");
  if (work && book) {
    q.set("work", work);
    q.set("book", book);
  }
  if (f.plan) q.set("plan", f.plan);
  if (f.sort) q.set("sort", f.sort);
  return q.toString();
}

/** "active today", "active 3 days ago"… from the day (YYYY-MM-DD) someone was last there. */
function activeLabel(day: string | null) {
  if (!day) return null;
  const days = Math.round((Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(day)) / 86_400_000);
  if (days <= 0) return "active today";
  if (days === 1) return "active yesterday";
  if (days < 30) return `active ${days} days ago`;
  return "quiet for a while";
}

export function FindGroup() {
  const [filters, setFilters] = useState<Filters>(NONE);
  const [ready, setReady] = useState(false);
  const [list, setList] = useState<PublicListing[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [joining, setJoining] = useState<PublicListing | null>(null);
  const [reporting, setReporting] = useState<PublicListing | null>(null);
  const priv = usePrivate();
  // the filters in the address (read after hydration)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after hydration
    setFilters(readFilters());
    setReady(true);
  }, []);
  const load = useCallback((f: Filters) => {
    openListings(queryOf(f))
      .then((l) => {
        setErr(null);
        setList(l);
      })
      .catch((e) => setErr((e as Error).message));
  }, []);
  useEffect(() => {
    if (ready) load(filters);
  }, [ready, filters, load]);
  const change = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const q = queryOf(next);
    history.replaceState(null, "", location.pathname + (q ? `?${q}` : ""));
  };
  // books to filter by: those of the groups shown (and the one picked)
  const books = new Map<string, string>();
  for (const l of list ?? []) if (l.work && l.book) books.set(`${l.work}/${l.book}`, bookLabel({ work: l.work, book: l.book }) ?? l.book);
  if (filters.book && !books.has(filters.book)) {
    const [w, b] = filters.book.split("/");
    books.set(filters.book, bookLabel({ work: w, book: b }) ?? b);
  }

  return (
    <div className="space-y-4">
      {/* the group norms (Dec 22, rec. 6), the same words as at the top of every group chat */}
      <div className="rounded-lg border border-line px-3 py-2 text-sm">
        <p>
          <span className="font-semibold text-ink">Group norms:</span> {GROUP_NORMS}
        </p>
        <p className="mt-1 text-xs text-muted">
          Open groups are run by their members. In a group, the ⋯ on a message lets you hide it, mute someone or report it. Report a group here
          that doesn&rsquo;t keep to these.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="space-y-1">
          <span className="text-xs text-muted">{SITE_SIDE === "library" ? "Shelf" : "Tradition"}</span>
          <select value={filters.tradition} onChange={(e) => change({ tradition: e.target.value })} className={field}>
            <option value="">All</option>
            {LISTING_TRADITIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted">Book</span>
          <select value={filters.book} onChange={(e) => change({ book: e.target.value })} className={field}>
            <option value="">All</option>
            {[...books].map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted">Plan</span>
          <select value={filters.plan} onChange={(e) => change({ plan: e.target.value })} className={field}>
            <option value="">All</option>
            {PLANS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted">Order</span>
          <select value={filters.sort} onChange={(e) => change({ sort: e.target.value })} className={field}>
            <option value="">Recently active</option>
            <option value="members">Most people</option>
            <option value="new">Newest</option>
          </select>
        </label>
      </div>

      {priv && <p className="text-sm text-ink">Private mode is on, so joining and reporting are off. Turn it off in {WHERE} to join a group.</p>}
      {err && (
        <p role="alert" className="text-ink">
          {err}
        </p>
      )}
      {!list && !err && <p className="text-sm text-faint">Loading the open groups…</p>}
      {list && list.length === 0 && (
        <p className="text-sm">
          {filters.tradition || filters.book || filters.plan ? "No open groups match these filters yet." : "No open groups yet."} You can start one: make a group in
          Study groups, then list it in its Settings (Open group).
        </p>
      )}
      <ul className="space-y-3">
        {(list ?? []).map((l) => (
          <li key={l.lid} className="rounded-xl border border-line bg-raised/40 p-4">
            <p className="font-medium text-ink">{l.name}</p>
            <p className="text-xs text-muted">
              {traditionName(l.tradition)}
              {l.work && l.book ? ` · ${bookLabel({ work: l.work, book: l.book })}` : ""}
              {planName(l.plan) ? ` · ${planName(l.plan)}` : ""}
            </p>
            {l.description && <p className="mt-2 whitespace-pre-line text-sm">{l.description}</p>}
            <p className="mt-2 text-xs text-faint">
              {l.members} {l.members === 1 ? "person" : "people"}
              {activeLabel(l.lastActive) ? ` · ${activeLabel(l.lastActive)}` : ""}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button type="button" disabled={priv} onClick={() => setJoining(l)} className={`${btn} bg-accent px-4 font-medium text-accent-ink disabled:opacity-50`}>
                Join
              </button>
              <button type="button" disabled={priv} onClick={() => setReporting(l)} className="text-xs text-faint underline underline-offset-2 hover:text-muted disabled:opacity-50">
                Report
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={!!joining} onClose={() => setJoining(null)} variant="card" label="Join a study group">
        {joining && <JoinListed l={joining} onClose={() => setJoining(null)} />}
      </Modal>
      <Modal open={!!reporting} onClose={() => setReporting(null)} variant="card" label="Report a group">
        {reporting && <ReportListed l={reporting} onClose={() => setReporting(null)} />}
      </Modal>
    </div>
  );
}

function Head({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="font-serif text-lg font-semibold text-ink">{title}</h2>
      <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
        <CloseIcon />
      </button>
    </div>
  );
}

/** Join: the name the group sees, then the code from the server, then the usual join, then the group opens. */
function JoinListed({ l, onClose }: { l: PublicListing; onClose: () => void }) {
  const router = useRouter();
  const [me, setMe] = useState(savedName);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="space-y-3 px-4 py-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!me.trim()) return setErr("Add the name the group will see.");
        setBusy(true);
        setErr(null);
        rememberName(me.trim());
        const r = await joinListed(l.lid, me);
        setBusy(false);
        if (r.error || !r.code) return setErr(r.error ?? "Couldn’t join the group.");
        // (Simple mode stays Simple: a reader in a group has the Study groups panel there too; src/lib/mode.ts)
        toast("You joined the group");
        onClose();
        openGroupChat(r.code);
        router.push("/read");
      }}
    >
      <Head title={`Join “${l.name}”`} onClose={onClose} />
      <input value={me} onChange={(e) => setMe(e.target.value)} placeholder="Your name in the group" aria-label="Your name in the group" maxLength={40} className={field} autoFocus />
      {/* (Dec 22) the norms again, at the moment of joining */}
      <p className="rounded-lg bg-raised px-3 py-2 text-xs text-muted">
        <span className="font-semibold text-ink">Group norms:</span> {GROUP_NORMS}
      </p>
      <p className="text-xs text-faint">
        {/* (Dec 22) open groups share nothing to compare by default (share-defaults.ts openShare) */}
        To begin with, the group sees your name and the chapters of the group&rsquo;s books you&rsquo;ve studied and heard. Your streak, time, level, totals
        and earned badges stay with you unless you choose to share them in the group&rsquo;s settings (badges the team gave you still show, unless you turn them off). You&rsquo;ll also see the group&rsquo;s chat from the last {LISTING.chatDays} days. Open
        groups are open: anyone who gets the code through this directory can read the members&rsquo; cards and the last {LISTING.chatDays} days of
        chat, even without showing up as a member.
      </p>
      {err && (
        <p role="alert" className="text-ink">
          {err}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${btn} w-full bg-accent font-medium text-accent-ink disabled:opacity-60`}>
        {busy ? "Joining…" : "Join group"}
      </button>
    </form>
  );
}

/** Report a listing to the team: why, and a note. */
function ReportListed({ l, onClose }: { l: PublicListing; onClose: () => void }) {
  const [openedAt] = useState(() => Date.now());
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // (the same thank-you whatever the server did with the report, on purpose: a bot or a repeat learns nothing)
  if (sent)
    return (
      <div className="space-y-3 px-4 py-3 text-sm">
        <Head title="Thank you" onClose={onClose} />
        <p>The team will look at it. A group that several people report is taken out of the list until then.</p>
        <button type="button" onClick={onClose} className={`${btn} w-full border border-line text-ink hover:bg-raised`}>
          Done
        </button>
      </div>
    );
  return (
    <form
      className="space-y-3 px-4 py-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!reason) return setErr("Pick what's wrong.");
        setBusy(true);
        try {
          await reportListing(l.lid, { reason, note: note.slice(0, LISTING.note), website, openMs: Date.now() - openedAt });
          setSent(true);
        } catch (x) {
          setErr((x as Error).message);
        }
        setBusy(false);
      }}
    >
      <Head title={`Report “${l.name}”`} onClose={onClose} />
      {/* Spam trap: hidden from people and screen readers; bots that fill every field fill this one. */}
      <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />
      <div role="radiogroup" aria-label="What's wrong?" className="flex flex-wrap gap-2">
        {REPORT_REASONS.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={reason === r.id}
            onClick={() => setReason(r.id)}
            className={`min-h-9 rounded-full border px-3 text-sm ${reason === r.id ? "border-accent bg-accent-soft font-medium text-ink" : "border-line text-muted hover:bg-raised"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={LISTING.note}
        rows={3}
        placeholder="Anything the team should know (optional)"
        aria-label="Note for the team"
        className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
      />
      <p className="text-xs text-faint">Reports are anonymous. The team sees the reason and your note, never who sent it.</p>
      {err && (
        <p role="alert" className="text-ink">
          {err}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${btn} w-full bg-accent font-medium text-accent-ink disabled:opacity-60`}>
        {busy ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
