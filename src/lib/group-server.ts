/**
 * Study groups, server side: the handlers behind src/app/api/group/[gid]/route.ts (GET), [member]/route.ts (a card),
 * roles/route.ts and chat/route.ts (POST). Each route first gets the bucket from syncBucket(), which checks the
 * per-network rate limit before anything else, then hands it here; so scripts/test-group-removal.mts runs these on an
 * in-memory bucket, with no Cloudflare. (Moved out of the routes Dec 23, for removing a member: the plan's step 1.)
 *
 * Roles (my brother's ticket a92da77c, Nov 24): who is the owner and who are moderators, by member id (the SHA-256 of a
 * secret only that member's device holds; never a name or anything readable). Only the owner and moderators may change
 * the group's details (its readings and focus: PUT /api/group/<gid> checks this list).
 *
 *   POST /api/group/<gid>/roles { action, target? } with x-member-key (the caller's secret):
 *     claim      a group with no owner yet (made before roles): the first member to claim it becomes the owner
 *     mod/unmod  the owner makes a member a moderator, or not
 *     owner      the owner hands the group to another member (and becomes a moderator)
 *     takeover   the owner has been away 30 days: the longest-serving active moderator becomes the owner; with no
 *                active moderator, the longest-standing active member may (the old owner stays, as a moderator)
 *     remove     (Dec 23) the owner, or a moderator (not of another moderator), removes a member: their id goes on
 *                `removed` and their card is deleted. From then on the chat POST, card PUT and roles routes refuse
 *                that id. They can still read, and could join again under a new id (src/lib/group-removal.ts)
 *     unremove   the owner takes someone off `removed` (owner only: Fable, Dec 23); their app puts its card back when
 *                it next opens the group
 *     move       (Dec 23, step 2) the owner moves the group to a new code: { to: gid2, lead, entries } with
 *                x-new-member-key (the owner's secret in gid2). The new group (its details and the owner's card,
 *                written by the owner's app first) gets its roles; the hand-off goes to groupmoved/<gid>/<n>; the
 *                old roles get `moved` (compare-and-set: the first move wins). From then on the old group only reads
 *                (src/lib/group-move.ts explains the hand-off and what a member's app checks)
 *     carry      (in the NEW group) a member proves their old id (x-old-member-key) and gets back their co-leader
 *                place and join time from `carry`; once per old id
 *
 * Stored in the clear at group/<gid>/roles: { owner, mods: { id: since }, joined: { id: first seen }, removed?: { id:
 * when }, moved?: { at, n }, from?: gid, carry?: { oldId: { m?, j } }, at }. "Active" is a member's card written within 30 days (every member's app rewrites its card when it opens
 * the group).
 */
import { body, conditionalPut, HEX64, json, sha256hex, toBase64, type Bucket } from "./sync-server";
import { MOVING_PREFIX, readRoles, type Roles } from "./group-roles-server";
import {
  isRemoved,
  MOVE_ENTRY_MAX,
  MOVE_KEEP_MS,
  MOVE_LEAD_MAX,
  MOVE_MAX_ENTRIES,
  moveProblem,
  MOVED_SERVER_TEXT,
  REMOVED_TEXT,
  removeProblem,
  unremoveProblem,
} from "./group-removal";
import { CHAT_KEEP, CHAT_MAX_AGE, CHAT_POSTS_NEW_MEMBER, CHAT_POSTS_PER_HOUR, MSG_ID, TAKE_BACKS_PER_DAY, TAKE_BACKS_PER_GROUP, TAKEN_BACK_LIST_MAX } from "./open-groups";

const AWAY = 30 * 86_400_000;
const bare = (etag: string) => etag.replace(/^W\//, "").replace(/"/g, "");
const removedReply = () => json({ error: REMOVED_TEXT, removed: true }, 403);
/** (Dec 23, step 2) the group moved to a new code: it only reads now. An old app shows this line, so it says what to do. */
const movedReply = () => json({ error: MOVED_SERVER_TEXT, moved: true }, 409);
const enc = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).buffer as ArrayBuffer;
const B64ANY = /^[A-Za-z0-9+/=]+$/;

/** A JSON body of at most `max` bytes (refused while reading, so a huge one is never held); null when too large or bad. */
async function cappedJson(request: Request, max: number): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length") ?? 0) > max) return null;
  if (!request.body) return {};
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.byteLength;
  }
  try {
    const v = JSON.parse(new TextDecoder().decode(all) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Members (id → when their card was last written); removed ids left out, even if a card of theirs slipped back. */
async function members(bucket: Bucket, gid: string, roles: Roles | null) {
  const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: CARD_LIST_LIMIT });
  const m = new Map<string, number>();
  for (const o of objects) {
    const id = o.key.slice(`group/${gid}/`.length);
    if (HEX64.test(id) && !isRemoved(roles, id)) m.set(id, o.uploaded.getTime());
  }
  return m;
}

/**
 * (Fable LOW, Dec 29; Dec 30) At most this many join times are kept for ids with no card here now (members who left).
 * They are kept a while so the leader can still remove someone who left by their id (rolesAction "remove" accepts an id
 * found in `joined`); past this many, the ones who joined longest ago go. Kept always: everyone with a card, the
 * owner, co-leaders and removed ids (a removed member still reads and may report: recordFor needs their join time).
 */
export const JOINED_GONE_MAX = 100;
/** (Fable LOW, Dec 30) one listing size for cards everywhere (the 50-person cap plus roles and slack). */
const CARD_LIST_LIMIT = 60;
/**
 * `joined` without the entries of ids that have no card here now, beyond JOINED_GONE_MAX (newest kept), so the map
 * can't grow without bound as people come and go. Used on every roles write that touches `joined` (putCard's join
 * time, rolesAction's write). Dropping an entry only ever makes a later return count as joining "now": for recordFor
 * that hides records from before (fail closed), never shows more. A newcomer whose card isn't written yet has the
 * newest join time, so it is never the one dropped.
 */
export function pruneJoined(roles: Pick<Roles, "owner" | "mods" | "joined" | "removed">, cards: Iterable<string>): Record<string, number> {
  const keep = new Set<string>(cards);
  keep.add(roles.owner);
  for (const id of Object.keys(roles.mods ?? {})) keep.add(id);
  for (const id of Object.keys(roles.removed ?? {})) keep.add(id);
  const out: Record<string, number> = {};
  const gone: [string, number][] = [];
  for (const [id, at] of Object.entries(roles.joined ?? {})) {
    if (keep.has(id)) out[id] = at;
    else gone.push([id, at]);
  }
  gone.sort((a, b) => b[1] - a[1]);
  for (const [id, at] of gone.slice(0, JOINED_GONE_MAX)) out[id] = at;
  return out;
}
/** The ids with a card in the group now (removed or not: pruneJoined keeps removed ids anyway). */
async function cardIds(bucket: Bucket, gid: string) {
  const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: CARD_LIST_LIMIT });
  return objects.map((o) => o.key.slice(`group/${gid}/`.length)).filter((id) => HEX64.test(id));
}

/* ---------------- GET /api/group/<gid> ---------------- */

/** Every member's sealed card, the sealed details ("meta") and the roles. A removed member's card isn't listed. */
export async function getGroup(gid: string, bucket: Bucket): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: CARD_LIST_LIMIT });
  const roles = await readRoles(bucket, gid);
  const docs = await Promise.all(
    objects
      .filter((o) => !o.key.endsWith("/roles") && !isRemoved(roles?.roles, o.key.slice(`group/${gid}/`.length)))
      .map(async (o) => {
        const obj = await bucket.get(o.key);
        return obj ? { id: o.key.slice(`group/${gid}/`.length), etag: obj.httpEtag, at: obj.uploaded.toISOString(), data: toBase64(await obj.arrayBuffer()) } : null;
      }),
  );
  const list = docs.filter((d) => !!d);
  if (!list.length) return json({ error: "No such group" }, 404);
  return json({ meta: list.find((d) => d.id === "meta") ?? null, members: list.filter((d) => d.id !== "meta"), roles: roles?.roles ?? null });
}

/* ---------------- a member's card ---------------- */

async function cardCheck(request: Request, gid: string, member: string) {
  if (!HEX64.test(gid) || !HEX64.test(member)) return json({ error: "Not found" }, 404);
  const key = request.headers.get("x-member-key") ?? "";
  if (key.length < 32 || (await sha256hex(key)) !== member) return json({ error: "Not allowed" }, 403);
  return `group/${gid}/${member}`;
}

/**
 * PUT: write my card (a removed id is refused). A new member is noted in `joined`, for takeovers, for which take-back
 * records concern them (recordFor) and for the new-member post cap (postChat). (Fable, Dec 29) That write is retried
 * until it lands (compare-and-set), and made on any PUT while the id has no entry, not only the first, so a newcomer
 * racing other writes can't end up without one.
 */
export async function putCard(request: Request, gid: string, member: string, bucket: Bucket): Promise<Response> {
  const key = await cardCheck(request, gid, member);
  if (key instanceof Response) return key;
  const r = await readRoles(bucket, gid);
  if (isRemoved(r?.roles, member)) return removedReply();
  if (r?.roles.moved) return movedReply();
  const data = await body(request, 16 * 1024);
  if (data instanceof Response) return data;
  if (!(await bucket.head(key))) {
    const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: CARD_LIST_LIMIT });
    const people = objects.filter((o) => HEX64.test(o.key.slice(`group/${gid}/`.length))).length;
    if (people >= 50) return json({ error: "This group is full (50 people)." }, 409);
  }
  // a member with no join time yet (new, or a first write that lost a race): now, retried until it lands
  for (let cur = r, attempt = 0; cur && !(member in cur.roles.joined); attempt++) {
    if (attempt >= 8) return json({ error: "Busy. Try again." }, 409);
    // (Dec 30) and the join times of people long gone pruned (pruneJoined), so the map stays bounded
    const roles = { ...cur.roles, joined: pruneJoined({ ...cur.roles, joined: { ...cur.roles.joined, [member]: Date.now() } }, [...(await cardIds(bucket, gid)), member]) };
    if (await bucket.put(`group/${gid}/roles`, enc(roles), { onlyIf: { etagMatches: bare(cur.etag) } })) break;
    cur = await readRoles(bucket, gid);
    if (isRemoved(cur?.roles, member)) return removedReply();
    if (cur?.roles.moved) return movedReply();
  }
  await bucket.put(key, data);
  // (Fable, Dec 23) a removal that landed while this request was reading the body: the card mustn't stay
  if (isRemoved((await readRoles(bucket, gid))?.roles, member)) {
    await bucket.delete(key);
    return removedReply();
  }
  return json({ ok: true });
}

/** DELETE: take my card away (leaving). Allowed for a removed id too: it only removes. */
export async function deleteCard(request: Request, gid: string, member: string, bucket: Bucket): Promise<Response> {
  const key = await cardCheck(request, gid, member);
  if (key instanceof Response) return key;
  await bucket.delete(key);
  return json({ ok: true });
}

/* ---------------- POST /api/group/<gid>/chat ---------------- */

export type ChatMsg = { id: string; from: string; to?: string; at: number; ct: string };
/**
 * (Dec 29, Fable) A message its sender took back (deleteChat): no content, only who sent it (and to whom, for a
 * whisper), when, a SHA-256 of its sealed bytes and when it was taken back. Kept CHAT_MAX_AGE after that, so a member who
 * already had the message can still report it (src/lib/group-listings-server.ts reportMessage): their app sends the
 * same hash, which proves the message existed from that sender. (Fable, Dec 29, round 3) Kept in their own object,
 * `groupchat-gone/<gid>` (goneKey), so the chat's reads and posts never carry them: only a take-back, a report and
 * (Dec 29, follow-up) GET chat/gone read it. That one sends a member, when their chat opens, the records that concern
 * them, without the hash (listTakenBack), so they can report a taken-back message after reopening the app: by its id
 * alone (reportMessage `rec`).
 */
export type ChatTombstone = { id: string; from: string; to?: string; at: number; h: string; del: number };
type Log = { v: 1; msgs: ChatMsg[] };
type Gone = { v: 1; gone: ChatTombstone[] };
export const goneKey = (gid: string) => `groupchat-gone/${gid}`;
/** The tombstones still kept for a group (none when its object is missing or damaged). */
export async function readTombstones(bucket: Pick<Bucket, "get">, gid: string, now = Date.now()): Promise<{ list: ChatTombstone[]; etag: string | null }> {
  const obj = await bucket.get(goneKey(gid));
  if (!obj) return { list: [], etag: null };
  try {
    return { list: liveTombstones(JSON.parse(new TextDecoder().decode(await obj.arrayBuffer())) as Gone, now), etag: obj.httpEtag };
  } catch {
    return { list: [], etag: obj.httpEtag };
  }
}
/**
 * The tombstones still kept (taken back within CHAT_MAX_AGE). (Fable, Dec 29) None is ever pushed out by count, so no
 * one's later take-backs can evict another record; their number is bounded instead by TAKE_BACKS_PER_DAY per sender
 * and TAKE_BACKS_PER_GROUP per group (deleteChat), and per network by the route (takeBackLimited).
 */
export const liveTombstones = (log: { gone?: unknown }, now = Date.now()): ChatTombstone[] =>
  (Array.isArray(log.gone) ? (log.gone as ChatTombstone[]) : []).filter((t) => t && typeof t.id === "string" && typeof t.h === "string" && typeof t.del === "number" && t.del >= now - CHAT_MAX_AGE);
export { CHAT_KEEP, CHAT_MAX_AGE };
/**
 * (Dec 29, follow-up) Whether a take-back record concerns member `me`, i.e. they could have seen the message: not their
 * own; a whisper only if it was to them; and only if the group's roles say they joined before it was taken back. (Fable,
 * Dec 29) A group with roles but no join time for them: no (putCard always writes one, so a missing one is a lost race,
 * never "anyone"). Only a group with no roles at all (from before roles: no join times) counts anyone in it. Join times
 * written by a claim are 0, "before anything" (rolesAction claim), so claiming a group can't hide earlier records.
 * Used for the list (listTakenBack) and for a report by id. (Dec 30) Join times of people who left are pruned past
 * JOINED_GONE_MAX (pruneJoined); one who comes back counts as joining then, which only hides more. A group that moved:
 * the new group's join times come from `carry` (the old time, or the move's time for a member who had none), so
 * nothing from before the move is ever opened to them there.
 */
export const recordFor = (t: ChatTombstone, me: string, roles?: Pick<Roles, "joined"> | null) => {
  if (t.from === me || (t.to && t.to !== me)) return false;
  if (!roles) return true;
  const j = roles.joined?.[me];
  return typeof j === "number" && j <= t.del;
};
const B64 = /^[A-Za-z0-9+/=]{24,8000}$/;
/** The stored log; a damaged one counts as empty (rather than blocking the chat for good). */
export const parseLog = async (obj: { arrayBuffer(): Promise<ArrayBuffer> }): Promise<Log> => {
  try {
    const log = JSON.parse(new TextDecoder().decode(await obj.arrayBuffer())) as Log;
    return Array.isArray(log?.msgs) ? log : { v: 1, msgs: [] };
  } catch {
    return { v: 1, msgs: [] };
  }
};

/**
 * Add a message: { ct, to? }. Only a member whose card is in the group, and never a removed id.
 * (Dec 29, Fable follow-up) At most CHAT_POSTS_PER_HOUR per member in any 60 minutes, and CHAT_POSTS_NEW_MEMBER while
 * the member joined under an hour ago, counted from the log itself (429 after), so one member can't push the group's
 * other messages out of the CHAT_KEEP kept by posting junk; the route also limits each network to 20 a minute
 * (chatPostLimited). The 300 cap itself is unchanged.
 * The real bound, plainly: member ids are free and a group holds 50 cards, so this slows a flood, it doesn't stop one.
 * From one network: 20 a minute (1,200 an hour). From many networks: a fresh id 20 in its first hour (49 free seats:
 * about 980), an older one 60 an hour. Someone with 5 ids over an hour old, or 15 fresh ones, can still push out the
 * 300 within the hour. What stays: reports already filed (below), and leaders removing members. A message already reported isn't lost when it's
 * pushed out: the report keeps its own copy (the fingerprint, and the words only if the reporter ticked the box).
 * (Known: a member's own messages pushed out by others, or taken back, no longer count; both only lower the count.)
 */
export async function postChat(request: Request, gid: string, bucket: Bucket, now = Date.now()): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const secret = request.headers.get("x-member-key") ?? "";
  if (secret.length < 32) return json({ error: "Not allowed" }, 403);
  const from = await sha256hex(secret);
  const roles = (await readRoles(bucket, gid))?.roles;
  if (isRemoved(roles, from)) return removedReply();
  if (roles?.moved) return movedReply();
  // only someone whose card is in the group
  if (!(await bucket.head(`group/${gid}/${from}`))) return json({ error: "Join the group to chat." }, 403);
  // (Fable, Dec 29) a member who joined under an hour ago (by the roles; none there yet counts as new) has a lower cap.
  // A group from before roles has no join times: only the per-member and per-network caps apply there.
  const joinedAt = roles?.joined?.[from];
  const isNew = !!roles && !(typeof joinedAt === "number" && joinedAt <= now - 3_600_000);
  let input: { ct?: unknown; to?: unknown };
  if (Number(request.headers.get("content-length") ?? 0) > 9000) return json({ error: "That message is too long." }, 413);
  try {
    const raw = await request.text();
    if (raw.length > 9000) return json({ error: "That message is too long." }, 413);
    input = JSON.parse(raw);
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  if (typeof input.ct !== "string" || !B64.test(input.ct)) return json({ error: "Bad request" }, 400);
  if (input.to !== undefined && (typeof input.to !== "string" || !HEX64.test(input.to))) return json({ error: "Bad request" }, 400);
  const msg: ChatMsg = { id: crypto.randomUUID().slice(0, 12), from, at: now, ct: input.ct, ...(input.to ? { to: input.to as string } : {}) };
  const key = `groupchat/${gid}`;
  // Append with optimistic locking: if someone else wrote first, read again and retry.
  for (let attempt = 0; attempt < 5; attempt++) {
    const obj = await bucket.get(key);
    const log: Log = obj ? await parseLog(obj) : { v: 1, msgs: [] };
    const mine = log.msgs.filter((m) => m.from === from && m.at > now - 3_600_000).length;
    if (isNew && mine >= CHAT_POSTS_NEW_MEMBER)
      return json({ error: `New members can send up to ${CHAT_POSTS_NEW_MEMBER} messages in their first hour. Please wait a little, then try again.` }, 429);
    if (mine >= CHAT_POSTS_PER_HOUR) return json({ error: "You’ve sent a lot of messages in the last hour. Please wait a little, then try again." }, 429);
    const cutoff = now - CHAT_MAX_AGE;
    log.msgs = [...log.msgs.filter((m) => m.at >= cutoff), msg].slice(-CHAT_KEEP);
    const data = new TextEncoder().encode(JSON.stringify(log)).buffer as ArrayBuffer;
    if (!obj) {
      if (await bucket.head(key)) continue; // created meanwhile
      const r = await bucket.put(key, data);
      return json({ ok: true, msg, etag: r?.httpEtag ?? null });
    }
    const r = await bucket.put(key, data, { onlyIf: { etagMatches: bare(obj.httpEtag) } });
    if (r) return json({ ok: true, msg, etag: r.httpEtag });
  }
  return json({ error: "Busy. Try again." }, 409);
}

/* ---------------- DELETE /api/group/<gid>/chat?id=… ---------------- */

/**
 * (Dec 29, shared study notes) Take back one of my own messages: the app offers it for a note sent to the group (a
 * note card), so the sharer can unshare. The server can't tell a note from any other message (they're sealed), so
 * the rule is only "your own": the message's `from` must be the SHA-256 of x-member-key. Allowed for a removed id and
 * in a group that moved (it only removes). Gone already (aged out, or taken back on another device) counts as done.
 * The words go; a content-free tombstone stays 90 days (ChatTombstone) so the message can still be reported. At most
 * TAKE_BACKS_PER_DAY a day per sender and TAKE_BACKS_PER_GROUP kept per group (429 after), and no tombstone is ever
 * pushed out. (The route also counts take-backs per network: group-listings-server.ts takeBackLimited.)
 */
export async function deleteChat(request: Request, gid: string, bucket: Bucket, now = Date.now()): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const secret = request.headers.get("x-member-key") ?? "";
  if (secret.length < 32) return json({ error: "Not allowed" }, 403);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!MSG_ID.test(id)) return json({ error: "Bad request" }, 400);
  const from = await sha256hex(secret);
  const key = `groupchat/${gid}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const obj = await bucket.get(key);
    if (!obj) return json({ ok: true, gone: true });
    const log = await parseLog(obj);
    const msg = log.msgs.find((m) => m.id === id);
    if (!msg) return json({ ok: true, gone: true });
    if (msg.from !== from) return json({ error: "You can only take back your own message." }, 403);
    // (Fable, Dec 29) the record first, in its own object: at most TAKE_BACKS_PER_DAY a day per sender, and at most
    // TAKE_BACKS_PER_GROUP kept in a group (member ids are free to make): refused beyond either, nothing ever evicted
    const { list, etag } = await readTombstones(bucket, gid, now);
    if (!list.some((t) => t.id === id)) {
      if (list.filter((t) => t.from === from && t.del > now - 86_400_000).length >= TAKE_BACKS_PER_DAY)
        return json({ error: "You’ve taken back a lot of messages today. Please try again tomorrow." }, 429);
      if (list.length >= TAKE_BACKS_PER_GROUP) return json({ error: "Too many messages have been taken back in this group lately. Please try again later." }, 429);
      const t: ChatTombstone = { id: msg.id, from: msg.from, ...(msg.to ? { to: msg.to } : {}), at: msg.at, h: await sha256hex(String(msg.ct)), del: now };
      const data = enc({ v: 1, gone: [...list, t] } satisfies Gone);
      const w = etag ? await bucket.put(goneKey(gid), data, { onlyIf: { etagMatches: bare(etag) } }) : (await bucket.head(goneKey(gid))) ? null : await bucket.put(goneKey(gid), data);
      if (!w) continue; // someone else's take-back landed first: read both again
      // (Fable, Dec 29, round 4) the very first record has no etag to match, and the bucket can't put "only if absent":
      // two first take-backs at once could each create the object, and the last would win. Read it back; if mine isn't
      // there, go round again (the list now has theirs, with an etag, so mine is added after it).
      if (!etag && !(await readTombstones(bucket, gid, now)).list.some((t) => t.id === id)) continue;
    }
    // then the words go (if this write loses a race, the loop finds the record already there and only retries this)
    log.msgs = log.msgs.filter((m) => m.id !== id);
    const r = await bucket.put(key, enc(log), { onlyIf: { etagMatches: bare(obj.httpEtag) } });
    if (r) return json({ ok: true, etag: r.httpEtag });
  }
  return json({ error: "Busy. Try again." }, 409);
}

/* ---------------- GET /api/group/<gid>/chat/gone ---------------- */

/** One take-back record as a member's app gets it: no words and no fingerprint. */
export type TakenBackRef = { id: string; from: string; sentAt: number; deletedAt: number; whisper?: true };

/**
 * (Dec 29, Fable follow-up) The messages taken back in the last 90 days that concern the caller (recordFor: not their
 * own, a whisper only if to them, not from before they joined), newest TAKEN_BACK_LIST_MAX first, so their app can show
 * "<name> took back a message · Report…" after the chat is reopened. x-member-key; only someone whose card is in the
 * group, or who was removed from it (they still read the chat, and can report). The app calls this once when the chat
 * opens, not on every check: it is the only chat read that opens the records' object.
 */
export async function listTakenBack(request: Request, gid: string, bucket: Bucket, now = Date.now()): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const secret = request.headers.get("x-member-key") ?? "";
  if (secret.length < 32) return json({ error: "Not allowed" }, 403);
  const me = await sha256hex(secret);
  const roles = (await readRoles(bucket, gid))?.roles ?? null;
  if (!(await bucket.head(`group/${gid}/${me}`)) && !isRemoved(roles, me)) return json({ error: "Open the group again, then try." }, 403);
  const { list } = await readTombstones(bucket, gid, now);
  const gone: TakenBackRef[] = list
    .filter((t) => recordFor(t, me, roles))
    .sort((a, b) => b.del - a.del)
    .slice(0, TAKEN_BACK_LIST_MAX)
    .map((t) => ({ id: t.id, from: t.from, sentAt: t.at, deletedAt: t.del, ...(t.to ? { whisper: true as const } : {}) }));
  return json({ gone });
}

/* ---------------- POST /api/group/<gid>/roles ---------------- */

// (the same 30 days and next-in-line rule as myRole() in src/lib/groups.ts, which shows the Take over button)
export async function rolesAction(request: Request, gid: string, bucket: Bucket, now = Date.now()): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const key = request.headers.get("x-member-key") ?? "";
  if (key.length < 32) return json({ error: "Not allowed" }, 403);
  const me = await sha256hex(key);
  // (Dec 23) capped: a move carries up to 60 sealed entries
  const raw = await cappedJson(request, 96 * 1024);
  if (!raw) return json({ error: "Bad request" }, 400);
  const b = raw as { action?: string; target?: string; to?: unknown; lead?: unknown; entries?: unknown };
  const cur = await readRoles(bucket, gid);
  if (isRemoved(cur?.roles, me)) return removedReply();
  if (cur?.roles.moved) return movedReply();
  const all = await members(bucket, gid, cur?.roles ?? null);
  if (!all.has(me)) return json({ error: "You're not in this group." }, 403);
  const active = (id: string) => (all.get(id) ?? 0) > now - AWAY;
  const write = async (roles: Roles, alsoKeep: string[] = []) => {
    // (Dec 30) every roles write also prunes the join times of people long gone (pruneJoined)
    const next: Roles = { ...roles, joined: pruneJoined(roles, [...all.keys(), ...alsoKeep]), at: now };
    if (next.removed && !Object.keys(next.removed).length) delete next.removed;
    if (next.carry && !Object.keys(next.carry).length) delete next.carry;
    const data = enc(next);
    const r = cur ? await bucket.put(`group/${gid}/roles`, data, { onlyIf: { etagMatches: bare(cur.etag) } }) : await bucket.put(`group/${gid}/roles`, data);
    return r ? json({ ok: true, roles: next }) : json({ error: "Someone changed the group's roles first. Try again." }, 412);
  };

  if (b.action === "claim") {
    if (cur) return json({ error: "This group already has a leader." }, 409);
    // (Fable, Dec 29) the members here now joined at some unknown time before the claim: 0, "before anything", never
    // "now" (that would let a sender take a message back, then claim, and hide its record from everyone: recordFor).
    // The takeover order among them is unchanged (they all tie, as they did with "now").
    const res = await write({ owner: me, mods: {}, joined: Object.fromEntries([...all.keys()].map((id) => [id, 0])), at: now });
    // two claims at once: both wrote; only the one whose write stands is the owner
    const after = await readRoles(bucket, gid);
    if (after?.roles.owner !== me) return json({ error: "Someone else became the group leader just now." }, 409);
    return res;
  }
  if (!cur) return json({ error: "This group has no leader yet." }, 409);
  const roles = cur.roles;
  const target = typeof b.target === "string" ? b.target : "";
  if (b.action === "mod" || b.action === "unmod" || b.action === "owner") {
    if (roles.owner !== me) return json({ error: "Only the group leader can do that." }, 403);
    if (!all.has(target) || target === me) return json({ error: "Pick someone in the group." }, 400);
    const mods = { ...roles.mods };
    if (b.action === "mod") mods[target] = mods[target] ?? now;
    if (b.action === "unmod") delete mods[target];
    if (b.action === "owner") {
      delete mods[target];
      mods[me] = now; // the old owner stays, as a moderator
      return write({ ...roles, owner: target, mods });
    }
    return write({ ...roles, mods });
  }
  if (b.action === "takeover") {
    if (roles.owner === me) return json({ error: "You're already the group leader." }, 400);
    if (active(roles.owner)) return json({ error: "The group leader has been here in the last 30 days." }, 403);
    // the longest-serving moderator who is still active; else the longest-standing active member
    const activeMods = Object.entries(roles.mods).filter(([id]) => all.has(id) && active(id)).sort((x, y) => x[1] - y[1]);
    const activeMembers = [...all.keys()].filter((id) => active(id) && id !== roles.owner).sort((x, y) => (roles.joined[x] ?? now) - (roles.joined[y] ?? now));
    const next = activeMods.length ? activeMods[0][0] : activeMembers[0];
    if (next !== me) return json({ error: "Someone else is next in line to take over." }, 403);
    // the old owner stays on as a moderator, if they're still in the group
    const nextMods = { ...roles.mods, ...(all.has(roles.owner) ? { [roles.owner]: now } : {}) };
    delete nextMods[me];
    return write({ ...roles, owner: me, mods: nextMods });
  }
  if (b.action === "remove") {
    const problem = removeProblem(roles, me, target);
    if (problem === "They were already removed.") {
      await bucket.delete(`group/${gid}/${target}`); // (Fable, Dec 23) asking again clears a card that slipped back
      return json({ error: problem }, 409);
    }
    if (problem) return json({ error: problem }, 403);
    // someone with a card here now, or who was here (a card already gone: blocks it coming back under that id).
    // (Fable MED, Dec 30) any well-formed id, not only one still in `joined`: pruning keeps just the newest
    // JOINED_GONE_MAX leavers, so join-and-leave churn could otherwise push someone out of reach of a block.
    // removeProblem's MAX_REMOVED still bounds the list.
    if (!all.has(target) && !HEX64.test(target)) return json({ error: "Pick someone in the group." }, 400);
    const mods = { ...roles.mods };
    delete mods[target]; // (a co-leader removed by the leader stops being one)
    const res = await write({ ...roles, mods, removed: { ...(roles.removed ?? {}), [target]: now } });
    // the card goes only once the block stands (a 412 above leaves both as they were)
    if (res.ok) await bucket.delete(`group/${gid}/${target}`);
    return res;
  }
  if (b.action === "unremove") {
    const problem = unremoveProblem(roles, me, target);
    if (problem) return json({ error: problem }, problem === "They aren't removed." ? 409 : 403);
    const removed = { ...(roles.removed ?? {}) };
    delete removed[target];
    // (Fable LOW, Dec 30) keep their join time through this write (they have no card yet)
    return write({ ...roles, removed }, [target]);
  }
  if (b.action === "move") return moveAction(request, gid, bucket, cur, all, me, b, now);
  if (b.action === "carry") {
    // in the new group: a member who was in the old one proves their old id and gets their place back
    const oldKey = request.headers.get("x-old-member-key") ?? "";
    if (!roles.from || oldKey.length < 32) return json({ error: "Nothing to carry over." }, 400);
    const old = await sha256hex(oldKey);
    const c = roles.carry?.[old];
    if (!c) return json({ error: "Nothing to carry over." }, 409);
    const carry = { ...(roles.carry ?? {}) };
    delete carry[old];
    const mods = { ...roles.mods };
    if (typeof c.m === "number" && me !== roles.owner) mods[me] = c.m;
    return write({ ...roles, mods, joined: { ...roles.joined, [me]: Math.min(c.j, roles.joined[me] ?? c.j) }, carry });
  }
  return json({ error: "Unknown action" }, 400);
}

/** (Dec 24, review) At most this many move notes per new gid (each try of a move makes a new gid). */
export const MOVE_NOTES_MAX = 5;

/*
 * The move (Dec 23, step 2). Checked: the caller is the owner (moveProblem); the new gid is fresh (no roles, only its
 * details and the owner's new card); every entry is for someone in the group now (a card, not removed) or the owner;
 * at most 60, each a short base64 string. Written in this order, so a lost race leaves nothing that matters: (Dec 23,
 * step 5) a note at groupmoving/<gid2>/<n> once the whole request is checked (at most MOVE_NOTES_MAX), the hand-off under
 * a fresh name, the new group's roles, then the old roles' `moved` mark (compare-and-set, the commit). A lost
 * compare-and-set deletes the hand-off; the new group and the note stay, and the housekeeping removes that new group a
 * day later if the move never stood (src/lib/group-housekeeping.ts). The new gid isn't stored anywhere the old code
 * can read.
 */
async function moveAction(
  request: Request,
  gid: string,
  bucket: Bucket,
  cur: { roles: Roles; etag: string },
  all: Map<string, number>,
  me: string,
  b: { to?: unknown; lead?: unknown; entries?: unknown },
  now: number,
): Promise<Response> {
  const roles = cur.roles;
  const problem = moveProblem(roles, me);
  if (problem) return json({ error: problem }, 403);
  const to = typeof b.to === "string" ? b.to : "";
  if (!HEX64.test(to) || to === gid) return json({ error: "Bad request" }, 400);
  const newKey = request.headers.get("x-new-member-key") ?? "";
  if (newKey.length < 32) return json({ error: "Bad request" }, 400);
  const owner2 = await sha256hex(newKey);
  // the new group: fresh, with the owner's details and card already there, and nothing else
  const { objects } = await bucket.list({ prefix: `group/${to}/`, limit: 10 });
  const names = objects.map((o) => o.key.slice(`group/${to}/`.length)).sort();
  if (names.length !== 2 || !names.includes("meta") || !names.includes(owner2)) return json({ error: "The new group isn't ready. Try again." }, 409);
  if (typeof b.lead !== "string" || b.lead.length < 24 || b.lead.length > MOVE_LEAD_MAX || !B64ANY.test(b.lead)) return json({ error: "Bad request" }, 400);
  const raw = b.entries;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return json({ error: "Bad request" }, 400);
  const entries = Object.entries(raw as Record<string, unknown>);
  if (!entries.length || entries.length > MOVE_MAX_ENTRIES) return json({ error: "Bad request" }, 400);
  const to2: Record<string, string> = {};
  for (const [id, ct] of entries) {
    if (typeof ct !== "string" || ct.length < 24 || ct.length > MOVE_ENTRY_MAX || !B64ANY.test(ct)) return json({ error: "Bad request" }, 400);
    // never for someone removed; only for people in the group now
    if (isRemoved(roles, id)) return json({ error: "Someone who was removed can't be handed the new code." }, 403);
    if (!all.has(id)) return json({ error: "The new code can only go to people in the group. Refresh and try again." }, 400);
    to2[id] = ct;
  }
  if (!to2[me]) return json({ error: "Bad request" }, 400);
  // (Dec 23, step 5) from here on, whatever happens, a note says this request may have left a new group behind, so the
  // housekeeping can find it if the move doesn't stand (src/lib/group-housekeeping.ts). Kept under the NEW gid only:
  // nothing the old code reaches names it, and no route serves it. (Dec 24, review) Written only once the request is
  // valid, and at most MOVE_NOTES_MAX per new gid: a new group is made for each try (newCode), so a few notes are
  // plenty, and a leader resending one request can't fill the bucket or stall the housekeeping. (A request refused
  // above leaves its new group with no note: the "not covered" case in the plan, as a request that never arrived.)
  const { objects: had } = await bucket.list({ prefix: `${MOVING_PREFIX}${to}/`, limit: MOVE_NOTES_MAX });
  if (had.length >= MOVE_NOTES_MAX) return json({ error: "Too many tries for this new group. Start the move again." }, 429);
  const n = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
  await bucket.put(`${MOVING_PREFIX}${to}/${n}`, enc({ v: 1, from: gid, owner: owner2, at: now }));
  // what carries over, by old id: co-leader times and join times, for the people in the group now (not the owner)
  const carry: Record<string, { m?: number; j: number }> = {};
  for (const id of all.keys()) {
    if (id === me || isRemoved(roles, id)) continue;
    carry[id] = { j: roles.joined[id] ?? now, ...(typeof roles.mods[id] === "number" ? { m: roles.mods[id] } : {}) };
  }
  const handoffKey = `groupmoved/${gid}/${n}`;
  const roles2Key = `group/${to}/roles`;
  await bucket.put(handoffKey, enc({ v: 1, by: me, at: now, lead: b.lead, to: to2 }));
  // (Fable, Dec 23) the new roles only if none are there, and marked with this move's `n`: a second move naming the
  // same new gid at the same moment can't overwrite them, and this request removes only what it wrote
  const roles2: Roles & { mv: string } = { owner: owner2, mods: {}, joined: { [owner2]: roles.joined[me] ?? now }, at: now, from: gid, mv: n, ...(Object.keys(carry).length ? { carry } : {}) };
  const mine2 = async () => {
    const o = await bucket.get(roles2Key);
    if (!o) return null;
    try {
      return (JSON.parse(new TextDecoder().decode(await o.arrayBuffer())) as { mv?: unknown }).mv === n ? o.httpEtag : null;
    } catch {
      return null;
    }
  };
  // a lost commit: only the hand-off goes. (Fable, Dec 23) The new roles stay: a retry always makes a new code, so they
  // can't be reached by anyone, and never deleting them makes this path safe whatever else raced it
  const undo = () => bucket.delete(handoffKey);
  if (await bucket.head(roles2Key)) {
    await bucket.delete(handoffKey);
    return json({ error: "The new group isn't ready. Try again." }, 409);
  }
  await bucket.put(roles2Key, enc(roles2));
  if (!(await mine2())) {
    await bucket.delete(handoffKey); // (another move wrote the new roles meanwhile: theirs stay)
    return json({ error: "The new group isn't ready. Try again." }, 409);
  }
  // the commit: the old roles' `moved` mark, by compare-and-set. (Fable, Dec 23) If only `joined` changed meanwhile (a
  // newcomer's card), try again on the fresh roles, so someone joining over and over can't block a move; the newcomer
  // simply has no entry (they need a new invite). Anything else changed: refused, nothing left behind.
  const same = (x: Roles) =>
    x.owner === roles.owner && !x.moved && JSON.stringify(x.mods) === JSON.stringify(roles.mods) && JSON.stringify(x.removed ?? {}) === JSON.stringify(roles.removed ?? {});
  let base = cur;
  let next: Roles;
  for (let attempt = 0; ; attempt++) {
    next = { ...base.roles, moved: { at: now, n }, at: now };
    if (await bucket.put(`group/${gid}/roles`, enc(next), { onlyIf: { etagMatches: bare(base.etag) } })) break;
    const again = attempt < 4 ? await readRoles(bucket, gid) : null;
    if (!again || !same(again.roles)) {
      await undo();
      return json({ error: "Someone changed the group's roles first. Try again." }, 412);
    }
    base = again;
  }
  return json({ ok: true, roles: next, moved: Object.keys(to2).length - 1 });
}

/* ---------------- GET /api/group/<gid>/moved ---------------- */

/**
 * (Dec 23, step 2) The hand-off, for one member: { by, at, lead, entry } with only the caller's own entry (null when
 * there is none: someone removed, someone with no whisper key, someone not in the group). Kept 90 days.
 */
export async function getMoved(request: Request, gid: string, bucket: Bucket, now = Date.now()): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const key = request.headers.get("x-member-key") ?? "";
  if (key.length < 32) return json({ error: "Not allowed" }, 403);
  const me = await sha256hex(key);
  const moved = (await readRoles(bucket, gid))?.roles.moved;
  if (!moved) return json({ error: "This group hasn't moved." }, 404);
  if (now - moved.at > MOVE_KEEP_MS) return json({ error: "The move was more than 90 days ago. Ask the group leader for the new invite link." }, 410);
  const obj = await bucket.get(`groupmoved/${gid}/${moved.n}`);
  if (!obj) return json({ error: "This group hasn't moved." }, 404);
  try {
    const h = JSON.parse(new TextDecoder().decode(await obj.arrayBuffer())) as { by?: unknown; at?: unknown; lead?: unknown; to?: Record<string, unknown> };
    const entry = h.to && Object.prototype.hasOwnProperty.call(h.to, me) && typeof h.to[me] === "string" ? (h.to[me] as string) : null;
    return json({ by: h.by, at: h.at, lead: h.lead, entry });
  } catch {
    return json({ error: "This group hasn't moved." }, 404);
  }
}

/* ---------------- PUT /api/group/<gid> (the details) ---------------- */

/**
 * Replace the group's sealed details. Once a group has an owner, only the owner and co-leaders may; a group made before
 * roles stays open to every member until someone claims it. (Dec 23) A moved group refuses. Moved here from the route.
 */
export async function putMeta(request: Request, gid: string, bucket: Bucket): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const roles = await readRoles(bucket, gid);
  if (roles) {
    if (roles.roles.moved) return movedReply();
    const key = request.headers.get("x-member-key") ?? "";
    const me = key.length >= 32 ? await sha256hex(key) : "";
    if (!me || (me !== roles.roles.owner && !(me in roles.roles.mods))) return json({ error: "Only the group leader and co-leaders can change its readings." }, 403);
  }
  const data = await body(request, 16 * 1024);
  if (data instanceof Response) return data;
  return conditionalPut(bucket, `group/${gid}/meta`, data, request);
}
