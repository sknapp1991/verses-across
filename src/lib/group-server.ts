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
 *
 * Stored in the clear at group/<gid>/roles: { owner, mods: { id: since }, joined: { id: first seen }, removed?: { id:
 * when }, at }. "Active" is a member's card written within 30 days (every member's app rewrites its card when it opens
 * the group).
 */
import { body, HEX64, json, sha256hex, toBase64, type Bucket } from "./sync-server";
import { readRoles, type Roles } from "./group-roles-server";
import { isRemoved, REMOVED_TEXT, removeProblem, unremoveProblem } from "./group-removal";

const AWAY = 30 * 86_400_000;
const bare = (etag: string) => etag.replace(/^W\//, "").replace(/"/g, "");
const removedReply = () => json({ error: REMOVED_TEXT, removed: true }, 403);

/** Members (id → when their card was last written); removed ids left out, even if a card of theirs slipped back. */
async function members(bucket: Bucket, gid: string, roles: Roles | null) {
  const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: 60 });
  const m = new Map<string, number>();
  for (const o of objects) {
    const id = o.key.slice(`group/${gid}/`.length);
    if (HEX64.test(id) && !isRemoved(roles, id)) m.set(id, o.uploaded.getTime());
  }
  return m;
}

/* ---------------- GET /api/group/<gid> ---------------- */

/** Every member's sealed card, the sealed details ("meta") and the roles. A removed member's card isn't listed. */
export async function getGroup(gid: string, bucket: Bucket): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: 60 });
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

/** PUT: write my card (a removed id is refused). A new member is noted in `joined`, for takeovers. */
export async function putCard(request: Request, gid: string, member: string, bucket: Bucket): Promise<Response> {
  const key = await cardCheck(request, gid, member);
  if (key instanceof Response) return key;
  const r = await readRoles(bucket, gid);
  if (isRemoved(r?.roles, member)) return removedReply();
  const data = await body(request, 16 * 1024);
  if (data instanceof Response) return data;
  if (!(await bucket.head(key))) {
    const { objects } = await bucket.list({ prefix: `group/${gid}/`, limit: 60 });
    const people = objects.filter((o) => HEX64.test(o.key.slice(`group/${gid}/`.length))).length;
    if (people >= 50) return json({ error: "This group is full (50 people)." }, 409);
    // a new member: when they joined, for who takes over a group whose owner is away
    if (r && !(member in r.roles.joined)) {
      const roles = { ...r.roles, joined: { ...r.roles.joined, [member]: Date.now() } };
      await bucket.put(`group/${gid}/roles`, new TextEncoder().encode(JSON.stringify(roles)).buffer as ArrayBuffer, { onlyIf: { etagMatches: bare(r.etag) } });
    }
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
type Log = { v: 1; msgs: ChatMsg[] };
export const CHAT_KEEP = 300;
export const CHAT_MAX_AGE = 90 * 86400_000;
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

/** Add a message: { ct, to? }. Only a member whose card is in the group, and never a removed id. */
export async function postChat(request: Request, gid: string, bucket: Bucket): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const secret = request.headers.get("x-member-key") ?? "";
  if (secret.length < 32) return json({ error: "Not allowed" }, 403);
  const from = await sha256hex(secret);
  if (isRemoved((await readRoles(bucket, gid))?.roles, from)) return removedReply();
  // only someone whose card is in the group
  if (!(await bucket.head(`group/${gid}/${from}`))) return json({ error: "Join the group to chat." }, 403);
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
  const msg: ChatMsg = { id: crypto.randomUUID().slice(0, 12), from, at: Date.now(), ct: input.ct, ...(input.to ? { to: input.to as string } : {}) };
  const key = `groupchat/${gid}`;
  // Append with optimistic locking: if someone else wrote first, read again and retry.
  for (let attempt = 0; attempt < 5; attempt++) {
    const obj = await bucket.get(key);
    const log: Log = obj ? await parseLog(obj) : { v: 1, msgs: [] };
    const cutoff = Date.now() - CHAT_MAX_AGE;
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

/* ---------------- POST /api/group/<gid>/roles ---------------- */

// (the same 30 days and next-in-line rule as myRole() in src/lib/groups.ts, which shows the Take over button)
export async function rolesAction(request: Request, gid: string, bucket: Bucket, now = Date.now()): Promise<Response> {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  const key = request.headers.get("x-member-key") ?? "";
  if (key.length < 32) return json({ error: "Not allowed" }, 403);
  const me = await sha256hex(key);
  const b = ((await request.json().catch(() => null)) ?? {}) as { action?: string; target?: string };
  const cur = await readRoles(bucket, gid);
  if (isRemoved(cur?.roles, me)) return removedReply();
  const all = await members(bucket, gid, cur?.roles ?? null);
  if (!all.has(me)) return json({ error: "You're not in this group." }, 403);
  const active = (id: string) => (all.get(id) ?? 0) > now - AWAY;
  const write = async (roles: Roles) => {
    const next: Roles = { ...roles, at: now };
    if (next.removed && !Object.keys(next.removed).length) delete next.removed;
    const data = new TextEncoder().encode(JSON.stringify(next)).buffer as ArrayBuffer;
    const r = cur ? await bucket.put(`group/${gid}/roles`, data, { onlyIf: { etagMatches: bare(cur.etag) } }) : await bucket.put(`group/${gid}/roles`, data);
    return r ? json({ ok: true, roles: next }) : json({ error: "Someone changed the group's roles first. Try again." }, 412);
  };

  if (b.action === "claim") {
    if (cur) return json({ error: "This group already has a leader." }, 409);
    const res = await write({ owner: me, mods: {}, joined: Object.fromEntries([...all.keys()].map((id) => [id, now])), at: now });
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
    // someone with a card here now, or who was here (a card already gone: blocks it coming back under that id)
    if (!all.has(target) && !(target in roles.joined)) return json({ error: "Pick someone in the group." }, 400);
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
    return write({ ...roles, removed });
  }
  return json({ error: "Unknown action" }, 400);
}
