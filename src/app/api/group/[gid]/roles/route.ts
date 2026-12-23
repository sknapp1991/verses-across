/**
 * A study group's roles: claim, mod/unmod, owner, takeover, and (Dec 23) remove/unremove a member. The rules and the
 * handler are in src/lib/group-server.ts (rolesAction); the rate limit (syncBucket) comes first.
 */
import { syncBucket } from "@/lib/sync-server";
import { rolesAction } from "@/lib/group-server";

type Ctx = { params: Promise<{ gid: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return rolesAction(request, gid, bucket);
}
