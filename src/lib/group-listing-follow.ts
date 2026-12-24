/**
 * (Dec 23, docs/group-member-removal-plan.md step 4) After a move stands, the leader's app moves the group's open groups
 * listing to the new code, or takes it out, as the leader chose in the confirm. Kept apart from src/lib/groups.ts (no
 * storage of its own: `fetch` and a Storage are passed in) so scripts/test-group-listings.mts runs it against the real
 * server handlers.
 *
 * What it does, and what the leader is told:
 *  0. (Dec 24, review) `keep` false (the leader chose "Take it out of the directory", or the app couldn't tell whether
 *     the group is listed): the old listing is taken out (DELETE, tried 3 times on network errors, 429 and 5xx), and
 *     the new code is never sent to the directory. Was in the directory, or the first check didn't answer → "takenOut";
 *     known not to be → "none"; couldn't take it out → see 4.
 *  1. Ask the old group's listing (GET). None, or hidden: "none". (A listing that wasn't in the directory, e.g. under
 *     review or unlisted but kept for its reports, still moves, and the leader is told nothing: "none".)
 *  2. Ask the server to move it, with the new group's gid only (POST { action: "move", to }). Only if the server says
 *     the listing is open (409 needCode) are the old and new codes sent (Fable, Dec 23: a group that isn't open never
 *     sends its new code). Tried 3 times on network errors, 429 and 5xx.
 *  3. If that didn't clearly work, look at the NEW group's listing before saying anything (Fable, Dec 23: a reply lost
 *     after the move landed): there → "relisted". Not there, and the old one was in the directory → take the old one
 *     out (DELETE), look at the new group once more, then → "unlisted".
 *  4. Anything that can't be checked → "unknown". The old listing then stays until the server drops it: from an hour
 *     after the move (MOVE_RELIST_GRACE_MS), the first time someone tries to join from it or the directory refreshes it
 *     (src/lib/group-listings-server.ts joinOpen, listOpen). Nobody can join from it before that.
 */
/** "takenOut": the leader chose to take it out of the directory, and it's out. */
export type ListingFollow = "relisted" | "unlisted" | "takenOut" | "none" | "unknown";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type FollowInput = {
  fetch: Fetch;
  oldGid: string;
  newGid: string;
  oldSecret: string;
  newSecret: string;
  oldCode: string;
  newCode: string;
  /** (Dec 24, review) true: the listing follows to the new code; false: it's taken out of the directory */
  keep: boolean;
  /** (tests: no waiting) */
  sleep?: (ms: number) => Promise<void>;
};

type ListingState = { listing: { listed: boolean; status: string } | null };

export async function followListing(o: FollowInput): Promise<ListingFollow> {
  const sleep =
    o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const get = async (
    gid: string,
    secret: string,
  ): Promise<ListingState | null> => {
    const res = await o
      .fetch(`/api/group/${gid}/listing`, {
        cache: "no-store",
        headers: { "x-member-key": secret },
      })
      .catch(() => null);
    if (!res?.ok) return null;
    return (
      ((await res.json().catch(() => null)) as ListingState | null) ?? null
    );
  };
  const before = await get(o.oldGid, o.oldSecret);
  if (!o.keep) {
    // (Dec 24, review) the leader chose to take it out (or the app couldn't tell whether it's listed): the directory
    // never gets the new code. A listing kept for its reports or the team's review stays at the old gid, without a code
    // (deleteListing), so it still counts against a fresh listing of the new group (hiddenBefore follows `from`).
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await sleep(1500 * attempt);
      const res = await o
        .fetch(`/api/group/${o.oldGid}/listing`, {
          method: "DELETE",
          headers: { "x-member-key": o.oldSecret },
        })
        .catch(() => null);
      // (Dec 24, re-review) the first check didn't answer: it may have been listed, so the leader is told it's out
      if (res?.ok) return !before || before.listing?.listed ? "takenOut" : "none";
      if (res && res.status !== 429 && res.status < 500) break;
    }
    return before && !before.listing ? "none" : "unknown";
  }
  if (!before) {
    // (the old listing couldn't be checked: maybe it already moved)
    const after = await get(o.newGid, o.newSecret);
    return after?.listing ? "relisted" : "unknown";
  }
  if (!before.listing || before.listing.status === "hidden") return "none";

  const post = (body: Record<string, unknown>) =>
    o
      .fetch(`/api/group/${o.oldGid}/listing`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-member-key": o.oldSecret,
          "x-new-member-key": o.newSecret,
        },
        body: JSON.stringify({ action: "move", to: o.newGid, ...body }),
      })
      .catch(() => null);
  let withCodes = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(1500 * attempt);
    const res = await post(
      withCodes ? { code: o.oldCode, code2: o.newCode } : {},
    );
    if (res?.ok) return before.listing.listed ? "relisted" : "none"; // (a listing that wasn't in the directory moves quietly)
    if (res?.status === 409 && !withCodes) {
      const j = (await res.json().catch(() => null)) as {
        needCode?: boolean;
      } | null;
      if (j?.needCode) {
        withCodes = true; // (the listing is open: the directory must hand out the new code)
        attempt--;
        continue;
      }
    }
    // a plain refusal (hidden, not the leader) won't change by asking again
    if (res && res.status !== 429 && res.status < 500) break;
  }
  const after = await get(o.newGid, o.newSecret);
  if (!after) return "unknown";
  if (after.listing) return after.listing.listed ? "relisted" : "none";
  if (!before.listing.listed) return "none";
  const del = await o
    .fetch(`/api/group/${o.oldGid}/listing`, {
      method: "DELETE",
      headers: { "x-member-key": o.oldSecret },
    })
    .catch(() => null);
  if (!del?.ok) return "unknown";
  // (Fable, Dec 23) a move that landed late, after the check above: look once more before saying "taken out"
  const last = await get(o.newGid, o.newSecret);
  if (!last) return "unknown";
  return last.listing
    ? last.listing.listed
      ? "relisted"
      : "none"
    : "unlisted";
}

/**
 * (Dec 24, review) The confirm's choice as moveGroup takes it: the listing follows only when the group is known to be
 * listed and the leader chose to keep it there. Taken out otherwise (also when the check didn't answer: the confirm
 * then says a listed group comes out of the directory).
 */
export const keepListing = (listed: boolean | null, keep: boolean) => listed === true && keep;

/* ---- (Dec 24, review) the leader's own record of a move, for a reply that's lost ---- */

/**
 * What the leader's app keeps from the moment it sends the move until the reply comes back: the new code, the
 * leader's directory choice, and who was handed the code / needs a new invite (names, on the leader's device only,
 * as the removed names are). If the move stands but its reply is lost, moveGroup throws; the leader's app later
 * follows the hand-off like any member's (followMove), and this record lets it follow the listing as the leader chose
 * and show the needs-invite list. Kept per old code, for at most MOVE_RECORD_DAYS, at most 20.
 */
export type MoveRecord = { code: string; keep: boolean; handed: string[]; needInvite: string[]; at: number };
export const MOVE_RECORDS_KEY = "va-group-move-mine:v1";
const MOVE_RECORD_MS = 90 * 86_400_000;
type Store = Pick<Storage, "getItem" | "setItem">;

function readRecords(store: Store): Record<string, MoveRecord> {
  try {
    const v = JSON.parse(store.getItem(MOVE_RECORDS_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, MoveRecord>) : {};
  } catch {
    return {};
  }
}
function writeRecords(store: Store, all: Record<string, MoveRecord>) {
  try {
    store.setItem(MOVE_RECORDS_KEY, JSON.stringify(all));
  } catch {
    /* fine without: a lost reply then follows the listing with "take it out" and shows no invite list */
  }
}
const isStrings = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === "string");
const validRecord = (r: unknown, now: number): r is MoveRecord => {
  const x = r as MoveRecord | null;
  return !!x && typeof x.code === "string" && typeof x.keep === "boolean" && isStrings(x.handed) && isStrings(x.needInvite) && typeof x.at === "number" && now - x.at < MOVE_RECORD_MS;
};

/** Kept before the move is sent (a new move from the same old code replaces it). */
export function saveMoveRecord(store: Store, oldCode: string, rec: MoveRecord, now = Date.now()) {
  const all = readRecords(store);
  for (const k of Object.keys(all)) if (!validRecord(all[k], now)) delete all[k];
  all[oldCode] = rec;
  const keys = Object.keys(all);
  for (const k of keys.slice(0, Math.max(0, keys.length - 20))) delete all[k];
  writeRecords(store, all);
}

/** Read and forget the record for an old code (once the move's outcome is known). */
export function takeMoveRecord(store: Store, oldCode: string, now = Date.now()): MoveRecord | null {
  const all = readRecords(store);
  const r = all[oldCode];
  if (r === undefined) return null;
  delete all[oldCode];
  writeRecords(store, all);
  return validRecord(r, now) ? r : null;
}

/**
 * The leader's app followed its own move (the reply was lost): whether to follow the listing, how, and what to tell
 * the leader. Only the leader (the old roles' owner) follows the listing. The record counts only if it's this very
 * move (its new code is the one the hand-off gave): then the leader's choice and the invite list are used. Without it
 * (another of the leader's devices made the move, or the record couldn't be kept), the listing is taken out, the safe
 * side of what the confirm promised, and no invite list is shown (this device never saw it).
 */
export function leaderFollowPlan(rec: MoveRecord | null, newCode: string, leader: boolean): { follow: boolean; keep: boolean; note: { handed: string[]; needInvite: string[] } | null } {
  if (!leader) return { follow: false, keep: false, note: null };
  if (rec && rec.code === newCode) return { follow: true, keep: rec.keep, note: { handed: rec.handed, needInvite: rec.needInvite } };
  return { follow: true, keep: false, note: null };
}
