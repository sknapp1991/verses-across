/**
 * A study group's roles, read by the group routes (src/lib/group-server.ts explains them).
 */
import { HEX64, type Bucket } from "./sync-server";
import { cleanRemoved, type RemovedMap } from "./group-removal";

/** `removed` (Dec 23): member ids the leader or a co-leader removed, and when (src/lib/group-removal.ts). */
export type Roles = { owner: string; mods: Record<string, number>; joined: Record<string, number>; at: number; removed?: RemovedMap };

export async function readRoles(bucket: Bucket, gid: string): Promise<{ roles: Roles; etag: string } | null> {
  const obj = await bucket.get(`group/${gid}/roles`);
  if (!obj) return null;
  try {
    const r = JSON.parse(new TextDecoder().decode(await obj.arrayBuffer())) as Roles;
    if (!HEX64.test(r.owner)) return null;
    const removed = cleanRemoved(r.removed);
    return { roles: { owner: r.owner, mods: r.mods ?? {}, joined: r.joined ?? {}, at: r.at ?? 0, ...(Object.keys(removed).length ? { removed } : {}) }, etag: obj.httpEtag };
  } catch {
    return null;
  }
}
