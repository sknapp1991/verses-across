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
  if (r?.roles.moved) return movedReply();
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
  const roles = (await readRoles(bucket, gid))?.roles;
  if (isRemoved(roles, from)) return removedReply();
  if (roles?.moved) return movedReply();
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
  const write = async (roles: Roles) => {
    const next: Roles = { ...roles, at: now };
    if (next.removed && !Object.keys(next.removed).length) delete next.removed;
    if (next.carry && !Object.keys(next.carry).length) delete next.carry;
    const data = enc(next);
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
