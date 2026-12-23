/**
 * Study groups: GET returns every member's encrypted card, the group's encrypted details ("meta") and its roles (who
 * is the owner and who are moderators, by member id: ./roles/route.ts). PUT replaces the details: once a group has
 * an owner, only the owner and moderators may (x-member-key), e.g. to add a book or set the focus (hub a92da77c);
 * a group made before roles stays open to every member until someone claims it. (Dec 23) A group that moved to a new
 * code refuses (src/lib/group-server.ts putMeta).
 */
import { HEX64, json, syncBucket } from "@/lib/sync-server";
import { getGroup, putMeta } from "@/lib/group-server";

type Ctx = { params: Promise<{ gid: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return getGroup(gid, bucket); // (src/lib/group-server.ts: a removed member's card isn't listed, Dec 23)
}

export async function PUT(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return putMeta(request, gid, bucket);
}
