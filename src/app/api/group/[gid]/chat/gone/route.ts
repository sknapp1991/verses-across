/**
 * (Dec 29, Fable follow-up) GET /api/group/<gid>/chat/gone with x-member-key: the messages taken back in the last 90
 * days that concern this member, without their words or fingerprint ({ gone: [{ id, from, sentAt, deletedAt,
 * whisper? }] }, newest 50), so the app can offer "Report…" after the chat is reopened. The app asks once when the chat
 * opens, not on every check. Handler: src/lib/group-server.ts listTakenBack. The network's rate limit first.
 */
import { syncBucket } from "@/lib/sync-server";
import { listTakenBack } from "@/lib/group-server";

type Ctx = { params: Promise<{ gid: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  return listTakenBack(request, gid, bucket);
}
