/**
 * A study group's roles, read by the group routes (src/lib/group-server.ts explains them).
 */
import { HEX64, type Bucket } from "./sync-server";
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
