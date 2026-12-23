"use client";
/**
 * "Open group" in a study group's Settings (Social phase 1, hub 8b52699996be4a81): the leader can list the group in
 * the open groups directory (/groups), so anyone can find it and join. An existing group first gets a strong warning
 * (its chat history and what unlisting can't undo), with a way to start a fresh open group instead
 * (ALLOW_EXISTING_GROUPS in src/lib/open-groups.ts turns listing existing groups off). Everyone in a listed group sees
 * that it's listed.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { catalog, findBook } from "@/lib/catalog";
import { LIBRARY_SHELVES, SITE_SIDE } from "@/lib/site";
import { PLANS } from "@/lib/plans";
import { cleanText, publicTextProblem } from "@/lib/text-guard";
import { ALLOW_EXISTING_GROUPS, LISTING, type OwnListing } from "@/lib/open-groups";
import { bookLabel, getListing, listedHere, noteListedHere, saveListing, unlistGroup, type GroupBook, type ListingState, type MyGroup } from "@/lib/groups";
import { toast } from "@/lib/ui-store";
import { Modal } from "./modal";
import { CloseIcon } from "./icons";

const field = "h-10 w-full rounded-lg border border-line bg-raised px-3 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm";
const btn = "min-h-10 rounded-lg px-3 text-sm";

/** Asks the Study groups section to show the "new open group" form (the warning's "Start a fresh open group instead"). */
export const NEW_OPEN_EVENT = "va-group-new-open";
export const startFreshOpenGroup = () => window.dispatchEvent(new Event(NEW_OPEN_EVENT));

/** The traditions (Verses Across) or shelves (Library Across) a group can be listed under. */
export const LISTING_TRADITIONS = catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id) === (SITE_SIDE === "library")).map((r) => ({ id: r.id, name: r.name }));
export const traditionName = (id: string) => LISTING_TRADITIONS.find((t) => t.id === id)?.name ?? id;
export const planName = (id: string | null) => (id ? (PLANS.find((p) => p.id === id)?.name ?? null) : null);

/** The listing's form: name, tradition (or shelf), the group's focus book (read-only), an optional plan, a description. */
export function ListingForm({
  g,
  book,
  groupName,
  initial,
  onSaved,
  onCancel,
}: {
  g: MyGroup;
  book: GroupBook | null;
  groupName: string;
  initial?: OwnListing | null;
  onSaved: (l: OwnListing) => void;
  onCancel: () => void;
}) {
  const here = book ? findBook(book.work, book.book) : undefined;
  const fromBook = here && LISTING_TRADITIONS.some((t) => t.id === here.religion.id) ? here.religion.id : "";
  const [name, setName] = useState(initial?.name ?? groupName.slice(0, LISTING.name));
  const [tradition, setTradition] = useState(initial?.tradition ?? fromBook);
  const [plan, setPlan] = useState(initial?.plan ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // (counted as the server will: after NFKC, which can make look-alike characters longer or shorter)
  const left = LISTING.description - Array.from(description.normalize("NFKC")).length;
  return (
    <form
      className="space-y-2 rounded-lg border border-line bg-raised/50 p-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        const n = cleanText(name, LISTING.name);
        const d = cleanText(description, LISTING.description, true);
        if (!n) return setErr("Give the group a name.");
        if (!/[\p{L}\p{N}]/u.test(n)) return setErr("Give the group a name with letters or numbers in it.");
        if (!tradition) return setErr(SITE_SIDE === "library" ? "Pick a shelf." : "Pick a tradition.");
        const problem = publicTextProblem(n, "name") ?? publicTextProblem(d, "description");
        if (problem) return setErr(problem);
        setBusy(true);
        setErr(null);
        try {
          const l = await saveListing(g, { name: n, tradition, work: here ? book!.work : null, book: here ? book!.book : null, plan: plan || null, description: d });
          onSaved(l);
        } catch (x) {
          setErr((x as Error).message);
        }
        setBusy(false);
      }}
    >
      <label className="block space-y-1">
        <span className="text-xs text-muted">Name in the directory</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LISTING.name} className={field} />
      </label>
      <label className="block space-y-1">
        <span className="text-xs text-muted">{SITE_SIDE === "library" ? "Shelf" : "Tradition"}</span>
        <select value={tradition} onChange={(e) => setTradition(e.target.value)} className={field}>
          <option value="">Choose…</option>
          {LISTING_TRADITIONS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-muted">
        Book: <span className="text-ink">{here ? bookLabel(book) : "none yet"}</span>
        <span className="text-faint"> (the group&apos;s focus; it changes here when the focus changes)</span>
      </p>
      <label className="block space-y-1">
        <span className="text-xs text-muted">Reading plan (optional)</span>
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className={field}>
          <option value="">No plan</option>
          {PLANS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-xs text-muted">What the group is like (no links or emails)</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
          placeholder="e.g. A few chapters a week, a short chat on Sundays. Everyone welcome."
        />
        <span className={`block text-right text-[11px] tabular-nums ${left < 0 ? "text-ink" : "text-faint"}`} aria-live="polite">
          {left < 0 ? `${-left} too many` : `${left} left`}
        </span>
      </label>
      {err && (
        <p role="alert" className="text-ink">
          {err}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || left < 0} className={`${btn} flex-1 bg-accent font-medium text-accent-ink disabled:opacity-60`}>
          {busy ? "Saving…" : initial ? "Save listing" : "List the group"}
        </button>
        <button type="button" onClick={onCancel} className={`${btn} text-muted hover:bg-raised`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Before an existing group is listed: what it means, with a box to tick. */
function OpenWarning({ open, onClose, onContinue }: { open: boolean; onClose: () => void; onContinue: () => void }) {
  return (
    <Modal open={open} onClose={onClose} variant="card" label="Make this group open?">
      <WarningBody onClose={onClose} onContinue={onContinue} />
    </Modal>
  );
}
/** (its own component: the Modal shows it only while open, so the box starts unticked each time) */
function WarningBody({ onClose, onContinue }: { onClose: () => void; onContinue: () => void }) {
  const [ok, setOk] = useState(false);
  return (
      <div className="space-y-3 px-4 py-3 text-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink">Make this group open?</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
            <CloseIcon />
          </button>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="text-ink">Anyone</strong> who finds the group in the open groups directory can join it, without an invite.
          </li>
          <li>
            Anyone who gets the group&apos;s code through the directory can read the members&apos; cards (names and whatever they share: streaks,
            progress, scorecards) and the <strong className="text-ink">chat from the last {LISTING.chatDays} days</strong>, even without showing up as a
            member.
          </li>
          <li>
            Taking the group out of the directory later <strong className="text-ink">doesn&apos;t lock out</strong> anyone who already has the code: they
            keep it.
          </li>
          {/* (Dec 22) what members can do today, and what they can't yet */}
          <li>
            Everyone sees the group norms at the top of the chat, and you can add a line of your own in Settings. Members can hide a message, mute
            someone on their own device, or report a message to the team. Removing someone from the group isn&apos;t possible yet.
          </li>
        </ul>
        <label className="flex items-start gap-2 text-ink">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
          I understand, and the people in this group are OK with it.
        </label>
        <div className="flex flex-col gap-2">
          <button type="button" disabled={!ok} onClick={onContinue} className={`${btn} bg-accent font-medium text-accent-ink disabled:opacity-50`}>
            Continue
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              startFreshOpenGroup();
            }}
            className={`${btn} border border-line text-ink hover:bg-raised`}
          >
            Start a fresh open group instead
          </button>
          <button type="button" onClick={onClose} className={`${btn} text-muted hover:bg-raised`}>
            Cancel
          </button>
        </div>
      </div>
  );
}

/**
 * The "Open group" part of a group's Settings. `book` is the group's focus; `state` is loaded here and shared with the
 * card (so a focus change can update the listing quietly).
 */
export function OpenGroupSettings({ g, book, groupName, state, setState }: { g: MyGroup; book: GroupBook | null; groupName: string; state: ListingState | null; setState: (s: ListingState | null) => void }) {
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState(false);
  const [warn, setWarn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newLeaderSeen, setNewLeaderSeen] = useState(() => listedHere(g.code));
  useEffect(() => {
    getListing(g)
      .then((s) => {
        setState(s);
        setErr(null);
      })
      .catch((e) => setErr((e as Error).message));
  }, [g, setState]);
  if (err) return <p className="text-xs text-faint">Open group: {err}</p>;
  if (!state) return null;
  const l = state.listing;
  const owner = state.role === "owner";
  const runs = owner || state.role === "mod";
  const existing = state.members > 1 || state.chat;
  const unlist = async () => {
    setBusy(true);
    try {
      await unlistGroup(g);
      setState({ ...state, listing: null });
      toast("The group is out of the directory");
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  };
  const saved = (listing: OwnListing) => {
    setState({ ...state, listing });
    setForm(false);
    setNewLeaderSeen(true);
    toast(listing.status === "listed" ? "The group is in the open groups directory" : "Listing saved");
  };

  return (
    <div className="space-y-2 rounded-lg border border-line px-2.5 py-2 text-xs text-muted">
      <p className="font-semibold uppercase tracking-wide text-faint">Open group</p>
      {/* a new leader after a hand-over: the group is listed; have a look once */}
      {owner && l && l.status !== "hidden" && !newLeaderSeen && (
        <div className="rounded-lg border border-accent/50 bg-accent-soft px-2.5 py-2">
          <p className="text-ink">You lead this group now, and it&apos;s in the open groups directory. Check its listing below, or take it out.</p>
          <button
            type="button"
            onClick={() => {
              noteListedHere(g.code);
              setNewLeaderSeen(true);
            }}
            className="mt-1 text-accent underline-offset-2 hover:underline"
          >
            OK
          </button>
        </div>
      )}
      {form ? (
        <ListingForm g={g} book={book} groupName={groupName} initial={l} onSaved={saved} onCancel={() => setForm(false)} />
      ) : l?.status === "hidden" ? (
        <p>The team took this group out of the open groups directory, so it can&apos;t be listed again.</p>
      ) : l ? (
        <>
          {l.status === "review" ? (
            <p className="text-ink">This listing is waiting for the team to look at it (it was reported, or many groups were listed today), so it&apos;s out of the directory until then.</p>
          ) : l.listed ? (
            <p className="text-ink">
              This group is in the{" "}
              <Link href="/groups" className="text-accent underline-offset-2 hover:underline">
                open groups directory
              </Link>
              : anyone can find it and join.
            </p>
          ) : (
            <p>This group isn&apos;t in the directory right now.</p>
          )}
          <p>
            {l.name} · {traditionName(l.tradition)}
            {l.work && l.book ? ` · ${bookLabel({ work: l.work, book: l.book })}` : ""}
            {planName(l.plan) ? ` · ${planName(l.plan)}` : ""}
          </p>
          {l.description && <p className="whitespace-pre-line text-faint">{l.description}</p>}
          {runs && (
            <div className="flex flex-wrap gap-2">
              {owner && (
                <button type="button" onClick={() => setForm(true)} className={`${btn} flex-1 border border-line text-ink hover:bg-raised`}>
                  {l.listed || l.status === "review" ? "Update listing" : "List it again"}
                </button>
              )}
              {(l.listed || l.status === "review") && (
                <button type="button" disabled={busy} onClick={() => void unlist()} className={`${btn} border border-line text-ink hover:bg-raised disabled:opacity-60`}>
                  Unlist
                </button>
              )}
            </div>
          )}
        </>
      ) : owner ? (
        <>
          <p>List this group in the open groups directory, so people looking for a group to read with can find it and join.</p>
          {existing && !ALLOW_EXISTING_GROUPS ? (
            <>
              <p className="text-ink">Only a new group can be open (this one already has people or a chat).</p>
              <button type="button" onClick={startFreshOpenGroup} className={`${btn} w-full border border-line text-ink hover:bg-raised`}>
                Start a fresh open group instead
              </button>
            </>
          ) : (
            <button type="button" onClick={() => (existing ? setWarn(true) : setForm(true))} className={`${btn} w-full border border-line text-ink hover:bg-raised`}>
              Make it an open group…
            </button>
          )}
          <OpenWarning
            open={warn}
            onClose={() => setWarn(false)}
            onContinue={() => {
              setWarn(false);
              setForm(true);
            }}
          />
        </>
      ) : (
        <p>Not in the open groups directory. Only the group leader can list it.</p>
      )}
    </div>
  );
}
