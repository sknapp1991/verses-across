/**
 * One member's encrypted card in a study group. The member id is the SHA-256 of a secret only that
 * member's device holds (sent as x-member-key), so nobody else in the group can overwrite or remove it.
 * (Dec 23) A removed member's id can't write a card (src/lib/group-server.ts putCard); the rate limit comes first.
 */
import { syncBucket } from "@/lib/sync-server";
import { deleteCard, putCard } from "@/lib/group-server";

type Ctx = { params: Promise<{ gid: string; member: string }> };

export async function PUT(request: Request, ctx: Ctx) {
  const { gid, member } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return putCard(request, gid, member, bucket);
}

export async function DELETE(request: Request, ctx: Ctx) {
  const { gid, member } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return deleteCard(request, gid, member, bucket);
}
