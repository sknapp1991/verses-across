/**
 * A study group's chat (hub a3b33a99): one log per group, `groupchat/<gid>` in the sync bucket. The server only
 * moves opaque bytes: each message is encrypted on the device, with the group's key, or for a whisper ("/w name …")
 * with a key only the sender and the recipient can derive (ECDH between their devices' key pairs).
 *
 *   GET  ?etag=…   the log ({ etag, msgs }), or { same: true } when it hasn't changed since that etag
 *   POST           add a message: { ct, to? } (base64 ciphertext, and the recipient's member id for a whisper).
 *                  Only a member of the group can post: x-member-key is the secret whose SHA-256 is their member
 *                  id, and their card must be in the group.
 *   DELETE ?id=…   (Dec 29) take back one of my own messages (a shared note): x-member-key as for POST
 *   GET  /gone     (Dec 29) the messages taken back that concern me, without their words (chat/gone/route.ts)
 *
 * The log keeps the newest 300 messages from the last 90 days. (Dec 23) A member removed by the leader or a co-leader
 * can still read, but can't post (src/lib/group-server.ts postChat).
 */
import { HEX64, json, syncBucket } from "@/lib/sync-server";
import { CHAT_MAX_AGE, deleteChat, parseLog, postChat } from "@/lib/group-server";
import { chatPostLimited, listingsEnv, takeBackLimited } from "@/lib/group-listings-server";

type Ctx = { params: Promise<{ gid: string }> };
export type { ChatMsg } from "@/lib/group-server";

const bare = (etag: string) => etag.replace(/^W\//, "").replace(/"/g, "");

export async function GET(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  const since = new URL(request.url).searchParams.get("etag");
  const key = `groupchat/${gid}`;
  if (since) {
    const h = await bucket.head(key);
    if (!h) return json({ etag: null, msgs: [] });
    if (bare(h.httpEtag) === bare(since)) return json({ same: true });
  }
  const obj = await bucket.get(key);
  if (!obj) return json({ etag: null, msgs: [] });
  const cutoff = Date.now() - CHAT_MAX_AGE;
  return json({ etag: obj.httpEtag, msgs: (await parseLog(obj)).msgs.filter((m) => m.at >= cutoff) });
}

/**
 * (Dec 23) the handler is in src/lib/group-server.ts; a removed member's id is refused there. Rate limit first.
 * (Dec 29, Fable follow-up) then posts per network (20 a minute); postChat counts posts per member (60 an hour).
 */
export async function POST(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  if (await chatPostLimited(request, listingsEnv())) return json({ error: "Too many messages from your network just now. Please wait a minute." }, 429);
  return postChat(request, gid, bucket);
}

/** (Dec 29) take back my own message (a shared note): ?id=…, x-member-key. Handler in src/lib/group-server.ts. */
export async function DELETE(request: Request, ctx: Ctx) {
  const { gid } = await ctx.params;
  const bucket = await syncBucket(request);
  if (bucket instanceof Response) return bucket;
  // (Fable, Dec 29) take-backs per network too (the per-sender and per-group caps are in deleteChat)
  if (await takeBackLimited(request, listingsEnv())) return json({ error: "Too many requests. Please wait a minute." }, 429);
  return deleteChat(request, gid, bucket);
}
