/**
 * A study group's roles, read by the group routes (src/lib/group-server.ts explains them).
 */
import type { Bucket } from "./sync-server";
// (a type-only import of sync-server, so the Worker's cron (custom-worker.ts → group-housekeeping.ts) doesn't pull in
// the OpenNext context; the same pattern as sync-server's HEX64)
const HEX64 = /^[a-f0-9]{64}$/;
import { cleanCarry, cleanMoved, cleanRemoved, type RemovedMap } from "./group-removal";

/**
 * `removed` (Dec 23): member ids the leader or a co-leader removed, and when (src/lib/group-removal.ts).
 * (Dec 23, step 2: the group moves to a new code) `moved`: this group moved; `n` names its hand-off
 * (groupmoved/<gid>/<n>); from then on it only reads. In the NEW group: `from`, the old gid, and `carry`, the old
 * group's members (by their old ids) with their co-leader time and join time, until each proves their old id.
 */
export type Roles = {
  owner: string;
  mods: Record<string, number>;
  joined: Record<string, number>;
  at: number;
  removed?: RemovedMap;
  moved?: { at: number; n: string };
  from?: string;
  carry?: Record<string, { m?: number; j: number }>;
};

/**
 * (Dec 23, step 5) Notes left by a move request (src/lib/group-server.ts moveAction): groupmoving/<new gid>/<n> =
 * { v, from: old gid, owner: the owner's id in the new group, at }. No route serves them; the housekeeping reads them
 * (src/lib/group-housekeeping.ts) and the directory checks one when a listing follows a move.
 */
export const MOVING_PREFIX = "groupmoving/";
/** The hand-offs: groupmoved/<old gid>/<n>. */
export const MOVED_PREFIX = "groupmoved/";

/** The move request (`mv`) that wrote a new group's roles, as stored (readRoles leaves it out; a carry drops it). */
export async function rolesMv(bucket: Bucket, gid: string): Promise<string | null> {
  const obj = await bucket.get(`group/${gid}/roles`);
  if (!obj) return null;
  try {
    const mv = (JSON.parse(new TextDecoder().decode(await obj.arrayBuffer())) as { mv?: unknown }).mv;
    return typeof mv === "string" ? mv : null;
  } catch {
    return null;
  }
}

export async function readRoles(bucket: Bucket, gid: string): Promise<{ roles: Roles; etag: string } | null> {
  const obj = await bucket.get(`group/${gid}/roles`);
  if (!obj) return null;
  try {
    const r = JSON.parse(new TextDecoder().decode(await obj.arrayBuffer())) as Roles;
    if (!HEX64.test(r.owner)) return null;
    const removed = cleanRemoved(r.removed);
    const moved = cleanMoved(r.moved);
    const carry = cleanCarry(r.carry);
    return {
      roles: {
        owner: r.owner,
        mods: r.mods ?? {},
        joined: r.joined ?? {},
        at: r.at ?? 0,
        ...(Object.keys(removed).length ? { removed } : {}),
        ...(moved ? { moved } : {}),
        ...(typeof r.from === "string" && HEX64.test(r.from) ? { from: r.from } : {}),
        ...(Object.keys(carry).length ? { carry } : {}),
      },
      etag: obj.httpEtag,
    };
  } catch {
    return null;
  }
}
