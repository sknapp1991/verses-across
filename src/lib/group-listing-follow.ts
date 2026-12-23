/**
 * (Dec 23, docs/group-member-removal-plan.md step 4) After a move stands, the leader's app moves the group's open groups
 * listing to the new code. Kept apart from src/lib/groups.ts (no storage, `fetch` passed in) so
 * scripts/test-group-listings.mts runs it against the real server handlers.
 *
 * What it does, and what the leader is told:
 *  1. Ask the old group's listing (GET). None, or hidden: "none". (A listing that wasn't in the directory, e.g. under
 *     review or unlisted but kept for its reports, still moves, and the leader is told nothing: "none".)
 *  2. Ask the server to move it, with the new group's gid only (POST { action: "move", to }). Only if the server says
 *     the listing is open (409 needCode) are the old and new codes sent (Fable, Dec 23: a group that isn't open never
 *     sends its new code). Tried 3 times on network errors, 429 and 5xx.
 *  3. If that didn't clearly work, look at the NEW group's listing before saying anything (Fable, Dec 23: a reply lost
 *     after the move landed): there → "relisted". Not there, and the old one was in the directory → take the old one
 *     out (DELETE), look at the new group once more, then → "unlisted". Anything that can't be checked → "unknown" (the server drops it about an hour after the move, once someone joins or the directory refreshes it).
 */
export type ListingFollow = "relisted" | "unlisted" | "none" | "unknown";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type FollowInput = {
  fetch: Fetch;
  oldGid: string;
  newGid: string;
  oldSecret: string;
  newSecret: string;
  oldCode: string;
  newCode: string;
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
