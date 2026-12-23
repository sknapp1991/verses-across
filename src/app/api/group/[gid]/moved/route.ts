/**
 * (Dec 23, step 2 of docs/group-member-removal-plan.md) A group that moved to a new code: GET the hand-off, with
 * x-member-key, for the caller's own sealed entry only (src/lib/group-server.ts getMoved; src/lib/group-move.ts says
 * what the app checks before it follows). The rate limit (syncBucket) comes first. The move itself is a roles action.
 */
import { syncBucket } from "@/lib/sync-server";
import { getMoved } from "@/lib/group-server";

type Ctx = { params: Promise<{ gid: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return getMoved(request, gid, bucket);
}
