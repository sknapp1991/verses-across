/**
 * Removing a member from a study group, step 1 (Dec 23, docs/group-member-removal-plan.md): the server-side block.
 * The real handlers from src/lib/group-server.ts (the routes are thin wrappers around them) on an in-memory bucket.
 * Run: npx tsx scripts/test-group-removal.mts
 *
 *  - the shared rule (removeProblem / unremoveProblem): who may remove whom
 *  - remove: only the leader, or a co-leader for a plain member; never the leader, never oneself; the card goes; a
 *    co-leader removed by the leader stops being one; a lost race (412) leaves the card
 *  - a removed id: the chat POST, the card PUT and the roles route refuse it (with `removed: true` for the app); the
 *    GET list leaves its card out even if one slipped back; it can still read the chat and the group
 *  - unremove: the leader only; the member can write their card and post again
 *  - (Fable, Dec 23) a card PUT that races a removal is deleted after its write; removing again clears a slipped card
 *  - other members and roles writes keep `removed` (the card PUT's joined bookkeeping, mod, owner)
 *  - this device's names for removed ids, with the in-memory copy when storage fails
 *
 * Step 2 (Dec 23): the group moves to a new code (src/lib/group-move.ts, rolesAction "move"/"carry", getMoved):
 *  - only the leader may move (a co-leader, a member and a removed id are refused); a removed id can't be handed an
 *    entry, nor someone not in the group; the new gid must be fresh; a lost race leaves nothing behind
 *  - the stored hand-off has no entry for the removed id; each member gets only their own entry; members open theirs
 *    (the leader's too, for their other devices); someone with no whisper key and the removed id get none
 *  - the old group refuses writes (card, chat, details, roles, a second move) and still reads; leaving still works
 *  - a forged or replayed hand-off is refused: another member's entry, one sealed by someone else, one copied from
 *    another group, a `by` that isn't the leader, a swapped leader key against the pin
 *  - carry: a co-leader gets their place back in the new group, once per old id; the removed id has nothing to carry
 *
 * Step 5 (Dec 23): the housekeeping (src/lib/group-housekeeping.ts), on a fresh bucket with real moves:
 *  - nothing is touched for a day; then a new group a failed move left behind goes (details, card, roles, note), the
 *    one the move stood on stays (only its note goes); the hand-off stays 90 days, then goes; the old group stays
 *  - never removed: a new group with someone else's card, a chat, a hand-off of its own, roles without the request's
 *    mark (a carry), anything written after the move, or whose old group can't be read; twin requests' notes (the move
 *    stood under one of them) keep it; a stray hand-off goes after a day, one with no roles only after 90 days
 *  - a list cut short leaves the last new group for the next run; a run stopped halfway is finished by the next
 *  - (Fable, Dec 23) the `gone` marker after 90 days; an unreadable note; the delete and call limits; a random start
 *    that wraps round
 */
import { sha256hex, type Bucket } from "../src/lib/sync-server";
import { getGroup, postChat, putCard, rolesAction, deleteCard } from "../src/lib/group-server";
import { readRoles } from "../src/lib/group-roles-server";
import { cleanRemoved, clearRemovedNames, forgetRemovedName, isRemoved, MAX_REMOVED, MOVE_KEEP_MS, moveProblem, noteRemovedName, REMOVED_NAMES_KEY, REMOVED_TEXT, removedNames, removeProblem, unremoveProblem } from "../src/lib/group-removal";
import { getMoved, putMeta } from "../src/lib/group-server";
import { moveSecret, openHandoff, pairKey, sealHandoff, splitMoving, type Handoff } from "../src/lib/group-move";
import { deriveKeys, newCode, seal } from "../src/lib/secret-code";
import { groupHousekeeping, ORPHAN_QUIET_MS } from "../src/lib/group-housekeeping";
import { MOVE_SETTLE_MS } from "../src/lib/group-removal";
import { MOVE_NOTES_MAX } from "../src/lib/group-server";

let pass = 0;
let fail = 0;
function check(name: string, ok: unknown, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? `  (${detail})` : ""}`);
}

/* ---- an in-memory bucket (as in scripts/test-group-listings.mts) ---- */
type Obj = { data: ArrayBuffer; uploaded: Date; etag: string };
type Hook = { key: string; run: () => void } | null;
function fakeBucket(): Bucket & { store: Map<string, Obj>; failNextRolesPut: boolean; beforePut: ((key: string) => void) | null; beforePutOf: Hook; afterPutOf: Hook } {
  const store = new Map<string, Obj>();
  const meta = (key: string, o: Obj) => ({ key, httpEtag: `"${o.etag}"`, uploaded: o.uploaded, size: o.data.byteLength });
  const b = {
    store,
    failNextRolesPut: false,
    beforePut: null as ((key: string) => void) | null,
    beforePutOf: null as Hook, // (once, just before a write to that key)
    afterPutOf: null as Hook, // (once, just after a write to that key)
    async get(key: string) {
      const o = store.get(key);
      return o ? { ...meta(key, o), arrayBuffer: async () => o.data } : null;
    },
    async head(key: string) {
      const o = store.get(key);
      return o ? meta(key, o) : null;
    },
    async put(key: string, value: ArrayBuffer, opts?: { onlyIf?: { etagMatches?: string } }) {
      if (b.beforePut) {
        const f = b.beforePut;
        b.beforePut = null;
        f(key); // (something that lands just before this write: a removal while a card PUT read its body)
      }
      if (b.beforePutOf?.key === key) {
        const h = b.beforePutOf;
        b.beforePutOf = null;
        h.run();
      }
      const cur = store.get(key);
      if (b.failNextRolesPut && key.endsWith("/roles")) {
        b.failNextRolesPut = false;
        return null; // (someone else wrote the roles first)
      }
      if (opts?.onlyIf?.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null;
      const o = { data: value, uploaded: new Date(), etag: crypto.randomUUID().slice(0, 8) };
      store.set(key, o);
      if (b.afterPutOf?.key === key) {
        const h = b.afterPutOf;
        b.afterPutOf = null;
        h.run();
      }
      return { httpEtag: `"${o.etag}"` };
    },
    async delete(key: string) {
      store.delete(key);
    },
    async list({ prefix, limit = 1000, cursor, startAfter }: { prefix: string; limit?: number; cursor?: string; startAfter?: string }) {
      // (paged like R2: `cursor` is where the next page starts, `truncated` when there's more; `startAfter` a key)
      const all = [...store.keys()].filter((k) => k.startsWith(prefix) && (!startAfter || k > startAfter)).sort();
      const start = cursor ? Number(cursor) : 0;
      const keys = all.slice(start, start + limit);
      const more = start + limit < all.length;
      return { objects: keys.map((k) => ({ key: k, uploaded: store.get(k)!.uploaded, size: store.get(k)!.data.byteLength })), truncated: more, ...(more ? { cursor: String(start + limit) } : {}) };
    },
  };
  return b;
}

const secret = () => [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
const card = () => new TextEncoder().encode("sealed-card-bytes-" + secret()).buffer as ArrayBuffer;
const ct = () => btoa("x".repeat(40));
const gid = "a".repeat(64);
const url = `https://example.test/api/group/${gid}`;
type Person = { secret: string; id: string };
const person = async (): Promise<Person> => {
  const s = secret();
  return { secret: s, id: await sha256hex(s) };
};
const roles = (p: Person, action: string, target?: string) =>
  new Request(`${url}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": p.secret }, body: JSON.stringify({ action, ...(target ? { target } : {}) }) });
const put = (p: Person, as = p) => putCard(new Request(`${url}/${as.id}`, { method: "PUT", headers: { "x-member-key": p.secret }, body: card() }), gid, as.id, bucket);
const post = (p: Person) => postChat(new Request(`${url}/chat`, { method: "POST", headers: { "x-member-key": p.secret }, body: JSON.stringify({ ct: ct() }) }), gid, bucket);
const act = (p: Person, action: string, target?: string) => rolesAction(roles(p, action, target), gid, bucket);
const body = async (r: Response) => (await r.json()) as { ok?: boolean; error?: string; removed?: boolean; roles?: { removed?: Record<string, number>; mods: Record<string, number>; owner: string }; members?: { id: string }[] };

const bucket = fakeBucket();
const lead = await person();
const co = await person();
const sam = await person();
const ann = await person();
const out = await person(); // never joined

/* ---- the shared rule ---- */
const R = { owner: lead.id, mods: { [co.id]: 1 }, removed: { [ann.id]: 5 } };
check("leader may remove a member", removeProblem(R, lead.id, sam.id) === null);
check("leader may remove a co-leader", removeProblem(R, lead.id, co.id) === null);
check("a co-leader may remove a plain member", removeProblem(R, co.id, sam.id) === null);
check("a co-leader may not remove another co-leader", /Only the group leader/.test(removeProblem({ ...R, mods: { [co.id]: 1, [sam.id]: 2 } }, co.id, sam.id) ?? ""));
check("nobody removes the leader", /leader can't be removed/.test(removeProblem(R, co.id, lead.id) ?? ""));
check("nobody removes themselves", /yourself/.test(removeProblem(R, lead.id, lead.id) ?? ""));
check("a plain member can't remove anyone", /Only the group leader and co-leaders/.test(removeProblem(R, sam.id, co.id) ?? ""));
check("a removed id can't remove anyone", removeProblem({ ...R, mods: { [ann.id]: 1 } }, ann.id, sam.id) === REMOVED_TEXT);
check("already removed: said plainly", removeProblem(R, lead.id, ann.id) === "They were already removed.");
check("no roles: no removing", !!removeProblem(null, lead.id, sam.id));
check("not an id: refused", !!removeProblem(R, lead.id, "sam"));
const many = Object.fromEntries(Array.from({ length: MAX_REMOVED }, (_, i) => [i.toString(16).padStart(64, "0"), i]));
check("a cap on the removed list", /too many/.test(removeProblem({ ...R, removed: many }, lead.id, sam.id) ?? ""));
check("unremove: the leader, someone removed", unremoveProblem(R, lead.id, ann.id) === null);
check("unremove: not a co-leader (leader only)", /Only the group leader/.test(unremoveProblem(R, co.id, ann.id) ?? ""));
check("unremove: not by a plain member, not someone not removed", !!unremoveProblem(R, sam.id, ann.id) && !!unremoveProblem(R, lead.id, sam.id));
check("cleanRemoved keeps only ids with times", JSON.stringify(cleanRemoved({ [sam.id]: 3, bad: 1, [co.id]: "x", __proto__: 1 })) === JSON.stringify({ [sam.id]: 3 }));
check("cleanRemoved: junk is an empty list", Object.keys(cleanRemoved([1, 2])).length === 0 && Object.keys(cleanRemoved(null)).length === 0);
check("isRemoved doesn't trip on inherited names", !isRemoved({ owner: lead.id, mods: {}, removed: {} }, "toString"));

/* ---- a group: leader, co-leader, Sam and Ann ---- */
for (const p of [lead, co, sam, ann]) check(`card written (${[lead, co, sam, ann].indexOf(p)})`, (await put(p)).ok);
bucket.store.set(`group/${gid}/meta`, { data: card(), uploaded: new Date(), etag: "m1" });
check("the leader claims the group", (await body(await act(lead, "claim"))).ok === true);
check("the leader makes a co-leader", (await body(await act(lead, "mod", co.id))).ok === true);
check("Sam can post", (await post(sam)).status === 200);

/* ---- who may remove, on the real route ---- */
let r = await act(sam, "remove", ann.id);
check("a plain member can't remove (403, plain words)", r.status === 403 && /Only the group leader and co-leaders/.test((await body(r)).error ?? ""));
r = await act(co, "remove", lead.id);
check("a co-leader can't remove the leader", r.status === 403);
// (Fable MED, Dec 30) any well-formed id may be blocked ahead (pruned leavers stay blockable); a malformed one can't
r = await act(lead, "remove", "not-an-id");
check("a malformed id can't be removed", r.status === 403 && (await body(r)).error === "Pick someone in the group.");
r = await act(out, "remove", sam.id);
check("someone not in the group can't remove", r.status === 403);

bucket.failNextRolesPut = true;
r = await act(co, "remove", sam.id);
check("a lost race: 412, and Sam's card stays", r.status === 412 && bucket.store.has(`group/${gid}/${sam.id}`) && !isRemoved((await readRoles(bucket, gid))?.roles, sam.id));

r = await act(co, "remove", sam.id);
const rr = await body(r);
check("a co-leader removes Sam", r.status === 200 && !!rr.roles?.removed?.[sam.id]);
check("Sam's card is deleted", !bucket.store.has(`group/${gid}/${sam.id}`));
check("Sam is on the stored removed list", isRemoved((await readRoles(bucket, gid))?.roles, sam.id));

/* ---- what Sam can and can't do now ---- */
r = await post(sam);
let j = await body(r);
check("Sam's chat POST is refused, plainly, with removed: true", r.status === 403 && j.error === REMOVED_TEXT && j.removed === true);
r = await put(sam);
j = await body(r);
check("Sam's card PUT is refused (no rejoining under this id)", r.status === 403 && j.removed === true && !bucket.store.has(`group/${gid}/${sam.id}`));
r = await act(sam, "takeover");
check("the roles route refuses Sam", r.status === 403 && (await body(r)).removed === true);
r = await getGroup(gid, bucket);
j = await body(r);
check("Sam can still read the group (GET works), without a card of his", r.status === 200 && !j.members?.some((m) => m.id === sam.id) && j.members?.length === 3);
// a card that slipped back (a PUT that read the roles just before the removal): still not listed, still can't post
bucket.store.set(`group/${gid}/${sam.id}`, { data: card(), uploaded: new Date(), etag: "slip" });
j = await body(await getGroup(gid, bucket));
check("a card that slipped back isn't listed", !j.members?.some((m) => m.id === sam.id));
check("and still can't post", (await post(sam)).status === 403);
check("and isn't counted as a member for roles", (await act(lead, "mod", sam.id)).status === 400);
r = await act(lead, "remove", sam.id);
check("removing again clears a card that slipped back (409, card gone)", r.status === 409 && !bucket.store.has(`group/${gid}/${sam.id}`));
check("Sam can still leave (DELETE is allowed)", (await deleteCard(new Request(`${url}/${sam.id}`, { method: "DELETE", headers: { "x-member-key": sam.secret } }), gid, sam.id, bucket)).status === 200);
r = await act(lead, "remove", sam.id);
check("removing twice: said plainly (409)", r.status === 409 && (await body(r)).error === "They were already removed.");

/* ---- the list survives the other writes ---- */
const ben = await person();
check("a new member joins", (await put(ben)).ok);
const after = (await readRoles(bucket, gid))?.roles;
check("the card PUT's joined note keeps the removed list", !!after?.joined[ben.id] && isRemoved(after, sam.id));
check("mod and unmod keep it", (await act(lead, "mod", ben.id)).ok && (await act(lead, "unmod", ben.id)).ok && isRemoved((await readRoles(bucket, gid))?.roles, sam.id));
check("others still post", (await post(ann)).status === 200);

/* ---- the leader removes the co-leader ---- */
r = await act(lead, "remove", co.id);
j = await body(r);
check("the leader removes a co-leader: no longer a co-leader", r.status === 200 && !(co.id in (j.roles?.mods ?? {})) && !!j.roles?.removed?.[co.id]);
r = await act(co, "unremove", sam.id);
check("a removed co-leader can't undo anything", r.status === 403 && (await body(r)).removed === true);

/* ---- a removal that lands while a card PUT is under way ---- */
const cy = await person();
check("Cy joins", (await put(cy)).ok);
bucket.beforePut = (key) => {
  if (!key.endsWith(cy.id)) return;
  const cur = bucket.store.get(`group/${gid}/roles`)!;
  const roles = JSON.parse(new TextDecoder().decode(cur.data));
  roles.removed = { ...(roles.removed ?? {}), [cy.id]: Date.now() };
  bucket.store.set(`group/${gid}/roles`, { data: new TextEncoder().encode(JSON.stringify(roles)).buffer as ArrayBuffer, uploaded: new Date(), etag: "race1" });
};
r = await put(cy);
check("a card written just as its id was removed is deleted after the write", r.status === 403 && (await body(r)).removed === true && !bucket.store.has(`group/${gid}/${cy.id}`));

/* ---- undo ---- */
r = await act(ann, "unremove", sam.id);
check("a plain member can't let someone back in", r.status === 403);
r = await act(lead, "mod", ann.id);
r = await act(ann, "unremove", sam.id);
check("a co-leader can't let someone back in either (leader only)", r.status === 403 && /Only the group leader/.test((await body(r)).error ?? ""));
await act(lead, "unmod", ann.id);
r = await act(lead, "unremove", sam.id);
j = await body(r);
check("the leader lets Sam back in", r.status === 200 && !j.roles?.removed?.[sam.id]);
check("Sam can write his card again", (await put(sam)).ok);
check("and post again", (await post(sam)).status === 200);
r = await act(lead, "unremove", sam.id);
check("letting in someone not removed: said plainly", r.status === 409);
check("the leader lets Cy back in", (await act(lead, "unremove", cy.id)).ok);
check("the leader lets the co-leader back in (as a member)", (await act(lead, "unremove", co.id)).ok && !((await readRoles(bucket, gid))?.roles.removed));
check("an empty removed list isn't stored", !new TextDecoder().decode(bucket.store.get(`group/${gid}/roles`)!.data).includes("removed"));
check("unknown actions are still refused", (await act(lead, "bogus")).status === 400);

/* ---- names of removed people, on this device ---- */
const mapStore = () => {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, String(v)) };
};
const ns = mapStore();
noteRemovedName("G1", sam.id, "Sam", ns);
noteRemovedName("G1", ann.id, "A".repeat(90), ns);
check("names kept per group", removedNames("G1", ns)[sam.id] === "Sam" && removedNames("G2", ns)[sam.id] === undefined);
check("long names are cut", removedNames("G1", ns)[ann.id].length === 40);
forgetRemovedName("G1", sam.id, ns);
forgetRemovedName("G1", ann.id, ns);
check("forgetting the last name drops the group", !(ns.map.get(REMOVED_NAMES_KEY) ?? "").includes("G1"));
noteRemovedName("G1", sam.id, "Sam", ns);
noteRemovedName("G2", sam.id, "Sam", ns);
clearRemovedNames("G1", ns);
check("leaving a group clears its names only", !removedNames("G1", ns)[sam.id] && removedNames("G2", ns)[sam.id] === "Sam");
const full = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
noteRemovedName("G1", sam.id, "Sam", full);
check("storage full: the name holds in memory for this page view", removedNames("G1", full)[sam.id] === "Sam");
noteRemovedName("G1", sam.id, "Sam", null);
check("no storage at all: no throw, held in memory", removedNames("G1", null)[sam.id] === "Sam");
const bad = mapStore();
bad.setItem(REMOVED_NAMES_KEY, JSON.stringify({ G1: { [sam.id]: 7, notanid: "x", [ann.id]: "Ann" } }));
check("damaged entries are cleaned", JSON.stringify(removedNames("G1", bad)) === JSON.stringify({ [ann.id]: "Ann" }));

/* ================= step 2: the group moves to a new code ================= */
{
  type Dh = { pub: JsonWebKey; priv: JsonWebKey };
  const makeDh = async (): Promise<Dh> => {
    const pair = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"])) as CryptoKeyPair;
    return { pub: await crypto.subtle.exportKey("jwk", pair.publicKey), priv: await crypto.subtle.exportKey("jwk", pair.privateKey) };
  };
  const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");
  const code1 = newCode();
  const k1 = await deriveKeys(code1, "group");
  const g1 = k1.id;
  const u1 = `https://example.test/api/group/${g1}`;
  const P = async () => ({ ...(await person()), dh: await makeDh() });
  const L = await P(); // the leader
  const C = await P(); // a co-leader
  const A = await P(); // Ann, has opened the chat
  const B = { ...(await person()), dh: undefined as Dh | undefined }; // Ben, never opened the chat: no whisper key
  const S = await P(); // Sam, to be removed
  const putIn = (gid: string, p: Person, secretKey = p.secret) =>
    putCard(new Request(`https://example.test/api/group/${gid}/${p.id}`, { method: "PUT", headers: { "x-member-key": secretKey }, body: card() }), gid, p.id, bucket);
  const act1 = (p: Person, action: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) =>
    rolesAction(new Request(`${u1}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": p.secret, ...headers }, body: JSON.stringify({ action, ...extra }) }), g1, bucket);
  for (const p of [L, C, A, B, S]) await putIn(g1, p);
  bucket.store.set(`group/${g1}/meta`, { data: card(), uploaded: new Date(), etag: "m2" });
  await act1(L, "claim");
  await act1(L, "mod", { target: C.id });
  check("move setup: Sam removed (step 1)", (await act1(L, "remove", { target: S.id })).ok);

  // the new group, as the leader's app makes it first: details (if-none-match) and the leader's new card
  const fresh = async (from: typeof L) => {
    const code2 = newCode();
    const k2 = await deriveKeys(code2, "group");
    const s2 = await moveSecret(from.secret, code2);
    const id2 = await sha256hex(s2);
    const m = await putMeta(new Request(`https://example.test/api/group/${k2.id}`, { method: "PUT", headers: { "if-none-match": "*" }, body: card() }), k2.id, bucket);
    const c = await putIn(k2.id, { secret: s2, id: id2 });
    return { code2, k2, s2, id2, ok: m.ok && c.ok };
  };
  const n2 = await fresh(L);
  check("the new group's details and the leader's card go in first", n2.ok);
  check("moveSecret is the same on every device (and differs per code)", (await moveSecret(L.secret, n2.code2)) === n2.s2 && (await moveSecret(L.secret, newCode())) !== n2.s2);
  const members = [C, A, B, S].map((p) => ({ id: p.id, pub: p.dh?.pub }));
  const honest = await sealHandoff({ gid: g1, oldKey: k1.key, me: L.id, dh: L.dh, code2: n2.code2, members: members.filter((m) => m.id !== S.id) });
  check("sealing: Ben (no whisper key) needs a new invite", honest.missing.length === 1 && honest.missing[0] === B.id && !(B.id in honest.to));
  check("sealing: an entry for the leader, the co-leader and Ann", !!honest.to[L.id] && !!honest.to[C.id] && !!honest.to[A.id]);
  const move = (p: Person, to: string, entries: Record<string, string>, newKey: string, lead = honest.lead) =>
    act1(p, "move", { to, lead, entries }, { "x-new-member-key": newKey });

  /* who may move */
  check("moveProblem: the leader only", moveProblem({ owner: L.id, mods: { [C.id]: 1 } }, L.id) === null && /Only the group leader/.test(moveProblem({ owner: L.id, mods: { [C.id]: 1 } }, C.id) ?? ""));
  let r = await move(C, n2.k2.id, honest.to, n2.s2);
  check("a co-leader can't move the group (403)", r.status === 403 && /Only the group leader can move/.test((await body(r)).error ?? ""));
  r = await move(A, n2.k2.id, honest.to, n2.s2);
  check("a member can't move the group (403)", r.status === 403);
  r = await move(S, n2.k2.id, honest.to, n2.s2);
  check("the removed id can't move it (403, removed)", r.status === 403 && (await body(r)).removed === true);
  r = await move(out, n2.k2.id, honest.to, n2.s2);
  check("someone not in the group can't move it", r.status === 403);

  /* what the leader may send */
  const samEntry = b64(await seal(await pairKey(L.dh.priv, S.dh.pub), { v: 1, from: g1, for: S.id, code: n2.code2, at: Date.now() }));
  r = await move(L, n2.k2.id, { ...honest.to, [S.id]: samEntry }, n2.s2);
  check("an entry for the removed id is refused (403), plainly", r.status === 403 && /removed can't be handed/.test((await body(r)).error ?? ""));
  r = await move(L, n2.k2.id, { ...honest.to, [out.id]: samEntry }, n2.s2);
  check("an entry for someone not in the group is refused (400)", r.status === 400);
  const noSelf: Record<string, string> = { ...honest.to };
  delete noSelf[L.id];
  check("no entry for the leader: refused", (await move(L, n2.k2.id, noSelf, n2.s2)).status === 400);
  check("a bad entry (not base64) is refused", (await move(L, n2.k2.id, { ...honest.to, [A.id]: "not base64 at all!!!!!!!!!!!!" }, n2.s2)).status === 400);
  check("the new gid can't be the old one", (await move(L, g1, honest.to, n2.s2)).status === 400);
  const busy = await fresh(L);
  bucket.store.set(`group/${busy.k2.id}/${"e".repeat(64)}`, { data: card(), uploaded: new Date(), etag: "x" });
  check("a new gid that isn't fresh (someone else's card there) is refused", (await move(L, busy.k2.id, honest.to, busy.s2)).status === 409);
  check("a new key that doesn't match the card there is refused", (await move(L, n2.k2.id, honest.to, secret())).status === 409);

  /* a lost race: someone changes the roles (a real change) just before the commit; nothing is left behind */
  const rolesKey1 = `group/${g1}/roles`;
  const edit1 = (f: (x: Record<string, unknown>) => void) => {
    const cur = bucket.store.get(rolesKey1)!;
    const x = JSON.parse(new TextDecoder().decode(cur.data)) as Record<string, unknown>;
    f(x);
    bucket.store.set(rolesKey1, { data: new TextEncoder().encode(JSON.stringify(x)).buffer as ArrayBuffer, uploaded: new Date(), etag: crypto.randomUUID().slice(0, 8) });
  };
  bucket.beforePutOf = { key: rolesKey1, run: () => edit1((x) => void ((x.mods as Record<string, number>)[A.id] = 1)) };
  r = await move(L, n2.k2.id, honest.to, n2.s2);
  const left = [...bucket.store.keys()].filter((k) => k.startsWith(`groupmoved/${g1}/`));
  // (Fable, Dec 23) the new roles are left (unreachable: a retry makes a new code); only the hand-off goes
  check("a lost race (the roles really changed): 412, no hand-off left, the old group not moved", r.status === 412 && left.length === 0 && !(await readRoles(bucket, g1))?.roles.moved);
  check("…the new gid's roles are left in place (never deleted)", !!bucket.store.get(`group/${n2.k2.id}/roles`));
  bucket.store.delete(`group/${n2.k2.id}/roles`); // (only so this test can reuse the same new gid below)
  edit1((x) => void delete (x.mods as Record<string, number>)[A.id]);

  /* another move writes the new gid's roles right after this one did: this one stops, and theirs stay */
  const roles2Key = `group/${n2.k2.id}/roles`;
  bucket.afterPutOf = { key: roles2Key, run: () => bucket.store.set(roles2Key, { data: new TextEncoder().encode(JSON.stringify({ owner: n2.id2, mods: {}, joined: {}, at: 1, mv: "f".repeat(32) })).buffer as ArrayBuffer, uploaded: new Date(), etag: "other" }) };
  r = await move(L, n2.k2.id, honest.to, n2.s2);
  check("a second move to the same new gid at once: this one stops (409), the other's roles stay", r.status === 409 && bucket.store.get(roles2Key)?.etag === "other" && ![...bucket.store.keys()].some((k) => k.startsWith(`groupmoved/${g1}/`)) && !(await readRoles(bucket, g1))?.roles.moved);
  bucket.store.delete(roles2Key);

  /* the move; a newcomer's card lands just before the commit (only `joined` changes): the commit is tried again */
  const late = await person();
  bucket.beforePutOf = { key: rolesKey1, run: () => edit1((x) => void ((x.joined as Record<string, number>)[late.id] = Date.now())) };
  r = await move(L, n2.k2.id, honest.to, n2.s2);
  const mj = (await r.json()) as { ok?: boolean; moved?: number };
  check("the leader moves the group (a newcomer joining just then doesn't block it)", r.status === 200 && mj.ok === true && mj.moved === 2);
  check("…and the newcomer's join time is kept in the moved roles", !!(await readRoles(bucket, g1))?.roles.joined[late.id]);
  check("a second move to the same new gid afterwards is refused, and the new roles stay", (await move(L, n2.k2.id, honest.to, n2.s2)).status === 409 && (await readRoles(bucket, n2.k2.id))?.roles.owner === n2.id2);
  const oldRoles = (await readRoles(bucket, g1))?.roles;
  check("the old group is marked moved", !!oldRoles?.moved);
  const stored = JSON.parse(new TextDecoder().decode(bucket.store.get(`groupmoved/${g1}/${oldRoles!.moved!.n}`)!.data)) as { by: string; to: Record<string, string> };
  check("the stored hand-off has no entry for the removed id (nor Ben)", !(S.id in stored.to) && !(B.id in stored.to) && stored.by === L.id);
  check("the new gid isn't stored anywhere the old code can read", ![...bucket.store.entries()].some(([k, o]) => (k.startsWith(`group/${g1}/`) || k.startsWith(`groupmoved/${g1}/`) || k === `groupchat/${g1}`) && new TextDecoder().decode(o.data).includes(n2.k2.id)));
  const roles2 = (await readRoles(bucket, n2.k2.id))?.roles;
  check("the new group's roles: the leader's new id, from the old gid", roles2?.owner === n2.id2 && roles2?.from === g1);
  check("carry: the co-leader (with their time), Ann and Ben; not Sam, not the leader", !!roles2?.carry?.[C.id]?.m && !!roles2?.carry?.[A.id] && !!roles2?.carry?.[B.id] && !roles2?.carry?.[S.id] && !roles2?.carry?.[L.id]);

  /* the old group only reads now */
  const chat1 = (p: Person) => postChat(new Request(`${u1}/chat`, { method: "POST", headers: { "x-member-key": p.secret }, body: JSON.stringify({ ct: ct() }) }), g1, bucket);
  r = await putIn(g1, A);
  const jj = await body(r);
  check("the old group refuses a card (409, moved: true, says to reload)", r.status === 409 && (jj as { moved?: boolean }).moved === true && /Reload the page/.test(jj.error ?? ""));
  check("the old group refuses a chat message", (await chat1(A)).status === 409);
  check("the old group refuses new details", (await putMeta(new Request(u1, { method: "PUT", headers: { "x-member-key": L.secret, "if-none-match": "*" }, body: card() }), g1, bucket)).status === 409);
  check("the old group refuses roles changes", (await act1(L, "mod", { target: A.id })).status === 409);
  const again = await fresh(L);
  check("a second move does nothing (409)", (await move(L, again.k2.id, honest.to, again.s2)).status === 409);
  check("a new member can't join the old group", (await putIn(g1, await person())).status === 409);
  r = await getGroup(g1, bucket);
  check("the old group still reads (cards and roles)", r.status === 200 && ((await body(r)).members?.length ?? 0) === 4);

  /* each member's hand-off: only their own entry */
  const fetchH = async (p: Person, now?: number) => {
    const res = await getMoved(new Request(`${u1}/moved`, { headers: { "x-member-key": p.secret } }), g1, bucket, now);
    return { status: res.status, h: (await res.json()) as Handoff & { error?: string } };
  };
  const hA = await fetchH(A);
  check("Ann gets her own entry only", hA.status === 200 && hA.h.entry === stored.to[A.id] && !("to" in hA.h));
  const opened = async (p: { id: string; dh?: Dh }, h: Handoff, o: { gid?: string; key?: CryptoKey; pinned?: { id: string; x: string; y: string } | null; owner?: string } = {}) =>
    openHandoff({ h, gid: o.gid ?? g1, oldCode: code1, oldKey: o.key ?? k1.key, me: p.id, dh: p.dh, owner: o.owner ?? L.id, pinned: o.pinned ?? null });
  let got = await opened(A, hA.h);
  check("Ann opens her entry: the new code", "code" in got && got.code === n2.code2);
  const pinL = { id: L.id, x: L.dh.pub.x!, y: L.dh.pub.y! };
  got = await opened(A, hA.h, { pinned: pinL });
  check("…and with the leader's key pinned on her device", "code" in got && got.code === n2.code2);
  got = await opened(C, (await fetchH(C)).h);
  check("the co-leader opens theirs", "code" in got && got.code === n2.code2);
  got = await opened(L, (await fetchH(L)).h);
  check("the leader's other devices open the leader's own entry", "code" in got && got.code === n2.code2);
  const hB = await fetchH(B);
  got = await opened(B, hB.h);
  check("Ben has no entry: told to ask for the new invite link", hB.h.entry === null && "error" in got && /wasn’t handed/.test(got.error));
  const hS = await fetchH(S);
  got = await opened(S, hS.h);
  check("Sam (removed) gets no entry, and can't open anything", hS.status === 200 && hS.h.entry === null && "error" in got);
  check("the hand-off needs a member key", (await getMoved(new Request(`${u1}/moved`), g1, bucket)).status === 403);
  check("after 90 days the hand-off is gone (410)", (await fetchH(A, Date.now() + MOVE_KEEP_MS + 1000)).status === 410);
  check("a group that never moved has no hand-off (404)", (await getMoved(new Request(`${url}/moved`, { headers: { "x-member-key": lead.secret } }), gid, bucket)).status === 404);

  /* forged and replayed hand-offs */
  got = await opened(A, { ...hA.h, entry: stored.to[C.id] });
  check("another member's entry doesn't open for Ann", "error" in got);
  // Sam has the old code (so the old key) and his own whisper key: he seals a hand-off to his own new code
  const evil = newCode();
  const forgedLead = b64(await seal(k1.key, { id: L.id, pub: S.dh.pub }));
  const forgedEntry = b64(await seal(await pairKey(S.dh.priv, A.dh.pub), { v: 1, from: g1, for: A.id, code: evil, at: Date.now() }));
  got = await opened(A, { ...hA.h, entry: forgedEntry });
  check("an entry sealed by someone else (with the real leader key) doesn't open", "error" in got);
  got = await opened(A, { ...hA.h, lead: forgedLead, entry: forgedEntry }, { pinned: pinL });
  check("a swapped leader key is refused when Ann's device pinned the real one", "error" in got);
  got = await opened(A, { ...hA.h, lead: forgedLead, entry: forgedEntry });
  check("(documented risk) with no pin, a swapped leader key is believed: it takes the old code AND the server", "code" in got && got.code === evil);
  r = await act1(S, "move", { to: n2.k2.id, lead: forgedLead, entries: { [S.id]: forgedEntry } }, { "x-new-member-key": secret() });
  check("…and the server won't store Sam's hand-off (he isn't the leader)", r.status === 403 || r.status === 409);
  got = await opened(A, { ...hA.h, by: C.id });
  check("a hand-off whose `by` isn't the leader is refused", "error" in got);
  got = await opened(A, hA.h, { owner: C.id });
  check("a hand-off when the roles name another leader is refused", "error" in got);
  // replayed into another group (the new one, later moved again): its lead opens there, but the entry names the old gid
  const replayLead = b64(await seal(n2.k2.key, { id: L.id, pub: L.dh.pub }));
  got = await opened(A, { by: L.id, at: Date.now(), lead: replayLead, entry: stored.to[A.id] }, { gid: n2.k2.id, key: n2.k2.key });
  check("a hand-off replayed into another group is refused (it names the old gid)", "error" in got);
  const wrongFor = b64(await seal(await pairKey(L.dh.priv, A.dh.pub), { v: 1, from: g1, for: C.id, code: n2.code2, at: Date.now() }));
  got = await opened(A, { ...hA.h, entry: wrongFor });
  check("an entry that names someone else is refused", "error" in got);
  const backHome = b64(await seal(await pairKey(L.dh.priv, A.dh.pub), { v: 1, from: g1, for: A.id, code: code1, at: Date.now() }));
  check("an entry pointing back at the old code is refused", "error" in (await opened(A, { ...hA.h, entry: backHome })));

  /* following: Ann and the co-leader join the new code and carry their places over */
  const g2 = n2.k2.id;
  const act2 = (p: { secret: string }, action: string, oldKey?: string) =>
    rolesAction(new Request(`https://example.test/api/group/${g2}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": p.secret, ...(oldKey ? { "x-old-member-key": oldKey } : {}) }, body: JSON.stringify({ action }) }), g2, bucket);
  const A2 = { secret: await moveSecret(A.secret, n2.code2), id: "" };
  A2.id = await sha256hex(A2.secret);
  const C2 = { secret: await moveSecret(C.secret, n2.code2), id: "" };
  C2.id = await sha256hex(C2.secret);
  check("Ann's card goes into the new group", (await putIn(g2, A2)).ok);
  check("the co-leader's card goes in", (await putIn(g2, C2)).ok);
  r = await act2(A2, "carry", A.secret);
  check("Ann carries her join time over", r.status === 200 && (await readRoles(bucket, g2))!.roles.joined[A2.id] === oldRoles!.joined[A.id]);
  r = await act2(C2, "carry", C.secret);
  check("the co-leader is a co-leader again in the new group", r.status === 200 && C2.id in (await readRoles(bucket, g2))!.roles.mods);
  check("carrying twice does nothing (409)", (await act2(C2, "carry", C.secret)).status === 409);
  const S2 = await person();
  await putIn(g2, S2);
  check("Sam (removed) has nothing to carry, even with a card there", (await act2(S2, "carry", S.secret)).status === 409);
  check("a carry with someone else's old key that's already used: nothing", (await act2(S2, "carry", A.secret)).status === 409);
  check("carry needs the old key", (await act2(A2, "carry")).status === 400);
  check("the new group takes chat (it isn't moved)", (await postChat(new Request(`https://example.test/api/group/${g2}/chat`, { method: "POST", headers: { "x-member-key": A2.secret }, body: JSON.stringify({ ct: ct() }) }), g2, bucket)).status === 200);
  /* (Fable, Dec 23) only the people the leader confirmed are handed the code */
  const Sam2 = { id: "5".repeat(64), name: "Sam again" };
  const nowList = [{ id: L.id, mine: true, name: "Lee" }, { id: A.id, name: "Ann" }, { id: C.id, name: "Cy" }, Sam2, { id: S.id, name: "Sam" }];
  const split = splitMoving(nowList, [A.id, C.id, S.id], { [S.id]: 1 });
  check("splitMoving: the confirmed are moved; the removed never", split.moving.map((m) => m.id).join() === [A.id, C.id].join());
  check("splitMoving: someone who joined after the leader confirmed (Sam under another name) needs an invite", split.later.length === 1 && split.later[0].id === Sam2.id);
  check("splitMoving: someone who left since isn't moved", splitMoving([{ id: A.id }], [A.id, C.id], {}).moving.length === 1);

  check("leaving the old group still works (a delete only removes)", (await deleteCard(new Request(`${u1}/${A.id}`, { method: "DELETE", headers: { "x-member-key": A.secret } }), g1, A.id, bucket)).status === 200);
}

/* (Fable, Dec 23) the same move sent twice: the twin commits first; the loser must not take the new group's roles */
{
  const code = newCode();
  const k = await deriveKeys(code, "group");
  const L3 = await person();
  const M3 = await person();
  const put3 = (p: Person) => putCard(new Request(`https://example.test/api/group/${k.id}/${p.id}`, { method: "PUT", headers: { "x-member-key": p.secret }, body: card() }), k.id, p.id, bucket);
  await put3(L3);
  await put3(M3);
  bucket.store.set(`group/${k.id}/meta`, { data: card(), uploaded: new Date(), etag: "m3" });
  const act3 = (extra: Record<string, unknown>, headers: Record<string, string> = {}) =>
    rolesAction(new Request(`https://example.test/api/group/${k.id}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": L3.secret, ...headers }, body: JSON.stringify(extra) }), k.id, bucket);
  await act3({ action: "claim" });
  const c2 = newCode();
  const k2 = await deriveKeys(c2, "group");
  const s2 = await moveSecret(L3.secret, c2);
  const id2 = await sha256hex(s2);
  await putMeta(new Request(`https://example.test/api/group/${k2.id}`, { method: "PUT", headers: { "if-none-match": "*" }, body: card() }), k2.id, bucket);
  await putCard(new Request(`https://example.test/api/group/${k2.id}/${id2}`, { method: "PUT", headers: { "x-member-key": s2 }, body: card() }), k2.id, id2, bucket);
  const key3 = `group/${k.id}/roles`;
  bucket.beforePutOf = {
    key: key3,
    run: () => {
      // the twin request's commit lands first (the same new gid, a different hand-off name)
      const cur = bucket.store.get(key3)!;
      const x = JSON.parse(new TextDecoder().decode(cur.data)) as Record<string, unknown>;
      x.moved = { at: Date.now(), n: "a".repeat(32) };
      bucket.store.set(key3, { data: new TextEncoder().encode(JSON.stringify(x)).buffer as ArrayBuffer, uploaded: new Date(), etag: "twin" });
    },
  };
  const entries = { [L3.id]: btoa("y".repeat(60)) };
  const r3 = await act3({ action: "move", to: k2.id, lead: btoa("z".repeat(60)), entries }, { "x-new-member-key": s2 });
  const roles3 = (await readRoles(bucket, k2.id))?.roles;
  check("the same move twice: the loser gets 412 and leaves the new group's roles in place", r3.status === 412 && roles3?.owner === id2 && roles3?.from === k.id);
}

/* ================= step 5: the housekeeping ================= */
{
  const hb = fakeBucket();
  const DAY = 86_400_000;
  const t0 = Date.now();
  const keysOf = (prefix: string) => [...hb.store.keys()].filter((k) => k.startsWith(prefix));
  const setOld = (key: string, at: number) => {
    const o = hb.store.get(key)!;
    hb.store.set(key, { ...o, uploaded: new Date(at) });
  };
  /** a group: the leader and a member, its details, its roles (the leader claims) */
  const group = async () => {
    const code = newCode();
    const k = await deriveKeys(code, "group");
    const L = await person();
    const M = await person();
    for (const p of [L, M]) await putCard(new Request(`https://example.test/api/group/${k.id}/${p.id}`, { method: "PUT", headers: { "x-member-key": p.secret }, body: card() }), k.id, p.id, hb);
    hb.store.set(`group/${k.id}/meta`, { data: card(), uploaded: new Date(), etag: "m" });
    const act = (extra: Record<string, unknown>, headers: Record<string, string> = {}) =>
      rolesAction(new Request(`https://example.test/api/group/${k.id}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": L.secret, ...headers }, body: JSON.stringify(extra) }), k.id, hb);
    await act({ action: "claim" });
    return { code, gid: k.id, L, M, act };
  };
  /** the leader's app's first steps of a move: the new group's details and the leader's card there */
  const newGroup = async (L: Person) => {
    const code2 = newCode();
    const k2 = await deriveKeys(code2, "group");
    const s2 = await moveSecret(L.secret, code2);
    const id2 = await sha256hex(s2);
    await putMeta(new Request(`https://example.test/api/group/${k2.id}`, { method: "PUT", headers: { "if-none-match": "*" }, body: card() }), k2.id, hb);
    await putCard(new Request(`https://example.test/api/group/${k2.id}/${id2}`, { method: "PUT", headers: { "x-member-key": s2 }, body: card() }), k2.id, id2, hb);
    return { code2, gid2: k2.id, s2, id2 };
  };
  const entries = (G: { L: Person; M: Person }) => ({ [G.L.id]: btoa("y".repeat(60)), [G.M.id]: btoa("w".repeat(60)) });
  const moveTo = (G: Awaited<ReturnType<typeof group>>, n: Awaited<ReturnType<typeof newGroup>>, e: Record<string, string> = entries(G)) =>
    G.act({ action: "move", to: n.gid2, lead: btoa("z".repeat(60)), entries: e }, { "x-new-member-key": n.s2 });

  // a failed attempt (the roles really changed just before the commit), then the move that stands
  const G = await group();
  const failed = await newGroup(G.L);
  const rk = `group/${G.gid}/roles`;
  hb.beforePutOf = {
    key: rk,
    run: () => {
      const cur = hb.store.get(rk)!;
      const x = JSON.parse(new TextDecoder().decode(cur.data)) as { mods: Record<string, number> };
      x.mods[G.M.id] = 1;
      hb.store.set(rk, { data: new TextEncoder().encode(JSON.stringify(x)).buffer as ArrayBuffer, uploaded: new Date(), etag: crypto.randomUUID().slice(0, 8) });
    },
  };
  check("housekeeping setup: a move that loses its race (412)", (await moveTo(G, failed)).status === 412);
  check("…it leaves its new group (details, card, roles) and a note naming it", keysOf(`group/${failed.gid2}/`).length === 3 && keysOf(`groupmoving/${failed.gid2}/`).length === 1);
  const note = JSON.parse(new TextDecoder().decode(hb.store.get(keysOf(`groupmoving/${failed.gid2}/`)[0])!.data)) as { from: string; owner: string };
  check("…the note says where from and whose card (and nothing the old code reaches names it)", note.from === G.gid && note.owner === failed.id2 && !keysOf(`group/${G.gid}/`).concat(keysOf(`groupmoved/${G.gid}/`)).some((k) => new TextDecoder().decode(hb.store.get(k)!.data).includes(failed.gid2)));
  // (Dec 24, review) a request that isn't valid (no entry for the leader) is refused before any note is written
  const refused = await newGroup(G.L);
  const noLead = entries(G);
  delete noLead[G.L.id];
  check("a move that isn't valid (400) leaves no note (checked first)", (await moveTo(G, refused, noLead)).status === 400 && keysOf(`groupmoving/${refused.gid2}/`).length === 0 && keysOf(`group/${refused.gid2}/`).length === 2);
  check("…nor does one with a bad lead", (await G.act({ action: "move", to: refused.gid2, lead: "!", entries: entries(G) }, { "x-new-member-key": refused.s2 })).status === 400 && keysOf(`groupmoving/${refused.gid2}/`).length === 0);
  check("…nor one handing the code to someone not in the group", (await moveTo(G, refused, { ...entries(G), ["5".repeat(64)]: btoa("q".repeat(60)) })).status === 400 && keysOf(`groupmoving/${refused.gid2}/`).length === 0);
  // (Dec 24, review) at most MOVE_NOTES_MAX notes per new gid: past that the request is refused, with nothing written
  const capped = await newGroup(G.L);
  for (let i = 0; i < MOVE_NOTES_MAX; i++)
    hb.store.set(`groupmoving/${capped.gid2}/${"b".repeat(16)}${i.toString(16).padStart(16, "0")}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: G.gid, owner: capped.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "cap" });
  const handoffsBefore = keysOf(`groupmoved/${G.gid}/`).length;
  const cr = await moveTo(G, capped);
  check(`past ${MOVE_NOTES_MAX} notes for one new group: refused (429), no new note, no hand-off, no roles`, cr.status === 429 && keysOf(`groupmoving/${capped.gid2}/`).length === MOVE_NOTES_MAX && keysOf(`groupmoved/${G.gid}/`).length === handoffsBefore && !hb.store.has(`group/${capped.gid2}/roles`));
  check("…and the old group hasn't moved", !(await readRoles(hb, G.gid))?.roles.moved);
  // (left as notes for a failed move: the housekeeping removes this new group with its 5 notes a day on)
  const good = await newGroup(G.L);
  check("housekeeping setup: the move that stands", (await moveTo(G, good)).status === 200);
  const handoff = keysOf(`groupmoved/${G.gid}/`);
  check("…one hand-off, and a note for the new group too", handoff.length === 1 && keysOf(`groupmoving/${good.gid2}/`).length === 1);
  const oldGroup = keysOf(`group/${G.gid}/`).sort().join();
  const goodGroup = () => keysOf(`group/${good.gid2}/`).sort().join();
  const goodBefore = goodGroup();

  let h = await groupHousekeeping(hb, t0 + 60_000);
  check("within a day nothing is touched", h.deleted === 0 && keysOf(`group/${failed.gid2}/`).length === 3 && keysOf(`group/${refused.gid2}/`).length === 2 && keysOf(`groupmoving/${capped.gid2}/`).length === MOVE_NOTES_MAX);
  h = await groupHousekeeping(hb, t0 + 2 * DAY);
  check("a day on: the failed attempt's new group goes (details, card, roles, note)", keysOf(`group/${failed.gid2}/`).length === 0 && keysOf(`groupmoving/${failed.gid2}/`).length === 0);
  check("…the capped one's too, with all its notes", keysOf(`group/${capped.gid2}/`).length === 0 && keysOf(`groupmoving/${capped.gid2}/`).length === 0 && h.orphans === 2);
  check("…the refused one has no note, so it's left alone (the plan's 'not covered' case)", keysOf(`group/${refused.gid2}/`).length === 2);
  check("…the new group the move stood on stays whole; only its note goes", goodGroup() === goodBefore && keysOf(`groupmoving/${good.gid2}/`).length === 0);
  check("…the hand-off and the old group stay", keysOf(`groupmoved/${G.gid}/`).join() === handoff.join() && keysOf(`group/${G.gid}/`).sort().join() === oldGroup);
  h = await groupHousekeeping(hb, t0 + 89 * DAY);
  check("at 89 days the hand-off is still there", keysOf(`groupmoved/${G.gid}/`).length === 1 && h.deleted === 0);
  h = await groupHousekeeping(hb, t0 + 91 * DAY);
  check("past 90 days the hand-off goes; the old group and the new one stay", !hb.store.has(handoff[0]) && h.handoffs === 1 && keysOf(`group/${G.gid}/`).sort().join() === oldGroup && goodGroup() === goodBefore);
  check("…and a `gone` marker takes its place (the hub still knows the old gid moved)", keysOf(`groupmoved/${G.gid}/`).join() === `groupmoved/${G.gid}/gone`);
  h = await groupHousekeeping(hb, t0 + 400 * DAY);
  check("…the marker is never removed, and a later run skips it", hb.store.has(`groupmoved/${G.gid}/gone`) && h.handoffs === 0);

  /* what it must never remove */
  const later = t0 + 2 * DAY;
  /** a note and a new group as a failed move leaves them, from group F */
  const leftover = async (F: Awaited<ReturnType<typeof group>>, withRoles = true) => {
    const n = await newGroup(F.L);
    const nn = "c".repeat(16) + secret().slice(0, 16);
    hb.store.set(`groupmoving/${n.gid2}/${nn}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: F.gid, owner: n.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "n" });
    if (withRoles) hb.store.set(`group/${n.gid2}/roles`, { data: new TextEncoder().encode(JSON.stringify({ owner: n.id2, mods: {}, joined: {}, at: 1, from: F.gid, mv: nn })).buffer as ArrayBuffer, uploaded: new Date(), etag: "r" });
    return { ...n, nn };
  };
  const F = await group();
  const control = await leftover(F);
  const withOther = await leftover(F);
  hb.store.set(`group/${withOther.gid2}/${"9".repeat(64)}`, { data: card(), uploaded: new Date(), etag: "o" });
  const withChat = await leftover(F);
  hb.store.set(`groupchat/${withChat.gid2}`, { data: card(), uploaded: new Date(), etag: "c" });
  const withHandoff = await leftover(F);
  hb.store.set(`groupmoved/${withHandoff.gid2}/${"d".repeat(32)}`, { data: card(), uploaded: new Date(), etag: "h" });
  // (its own move stood: its roles name the hand-off; `mv` kept here so only the hand-off rule can keep it)
  hb.store.set(`group/${withHandoff.gid2}/roles`, { data: new TextEncoder().encode(JSON.stringify({ owner: withHandoff.id2, mods: {}, joined: {}, at: 1, from: F.gid, mv: withHandoff.nn, moved: { at: Date.now(), n: "d".repeat(32) } })).buffer as ArrayBuffer, uploaded: new Date(), etag: "rh" });
  const carried = await leftover(F);
  hb.store.set(`group/${carried.gid2}/roles`, { data: new TextEncoder().encode(JSON.stringify({ owner: carried.id2, mods: {}, joined: {}, at: 1, from: F.gid })).buffer as ArrayBuffer, uploaded: new Date(), etag: "r2" });
  const written = await leftover(F);
  setOld(`group/${written.gid2}/meta`, Date.now() + ORPHAN_QUIET_MS + 60_000);
  const noOld = await leftover(F);
  const gone = "7".repeat(64);
  const noOldNote = keysOf(`groupmoving/${noOld.gid2}/`)[0];
  hb.store.set(noOldNote, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: gone, owner: noOld.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "n2" });
  // twin requests: two notes for one new group; the move stood under the second one's n
  const T = await group();
  const twin = await leftover(T);
  const n2 = "e".repeat(32);
  hb.store.set(`groupmoving/${twin.gid2}/${n2}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: T.gid, owner: twin.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "n3" });
  const tr = `group/${T.gid}/roles`;
  const tx = JSON.parse(new TextDecoder().decode(hb.store.get(tr)!.data)) as Record<string, unknown>;
  hb.store.set(tr, { data: new TextEncoder().encode(JSON.stringify({ ...tx, moved: { at: Date.now(), n: n2 } })).buffer as ArrayBuffer, uploaded: new Date(), etag: "t" });
  // stray hand-offs: one that never became the move (old roles not moved), one whose group has no roles at all
  const stray = `groupmoved/${F.gid}/${"f".repeat(32)}`;
  hb.store.set(stray, { data: card(), uploaded: new Date(), etag: "s" });
  const noRoles = `groupmoved/${"6".repeat(64)}/${"f".repeat(32)}`;
  hb.store.set(noRoles, { data: card(), uploaded: new Date(), etag: "s2" });
  hb.store.set(`groupmoved/not-a-gid/x`, { data: card(), uploaded: new Date(), etag: "s3" });

  const keep = [withOther, withChat, withHandoff, carried, written, noOld, twin];
  const snap = (n: { gid2: string }) => keysOf(`group/${n.gid2}/`).sort().join();
  const before = keep.map(snap);
  h = await groupHousekeeping(hb, later);
  check("the control leftover goes (so the cases below are really kept, not missed)", keysOf(`group/${control.gid2}/`).length === 0);
  const names = ["someone else's card", "a chat", "a hand-off of its own", "roles without the request's mark (a carry)", "something written after the move", "an old group that can't be read", "twin notes, the move stood under one"];
  keep.forEach((n, i) => check(`kept: a new group with ${names[i]}`, snap(n) === before[i] && snap(n) !== ""));
  check("…the twin's notes go (the move stood); the unreadable one's note stays for now", keysOf(`groupmoving/${twin.gid2}/`).length === 0 && hb.store.has(noOldNote));
  check("a stray hand-off (never the move) goes after a day", !hb.store.has(stray));
  check("a hand-off whose group has no roles stays until 90 days; a key that isn't ours is left alone", hb.store.has(noRoles) && hb.store.has(`groupmoved/not-a-gid/x`));
  h = await groupHousekeeping(hb, t0 + 91 * DAY);
  check("…after 90 days it goes, and the notes kept for groups left alone go too (the groups stay)", !hb.store.has(noRoles) && !hb.store.has(noOldNote) && snap(noOld) === before[5] && snap(withOther) === before[0]);
  check("a fresh stray hand-off isn't touched", await (async () => {
    hb.store.set(stray, { data: card(), uploaded: new Date(), etag: "s4" });
    await groupHousekeeping(hb, Date.now() + 60_000);
    return hb.store.has(stray);
  })());

  // an unreadable note: its group is left alone (the note goes after 90 days)
  const U = await group();
  const unread = await leftover(U);
  const unreadNote = keysOf(`groupmoving/${unread.gid2}/`)[0];
  hb.store.set(unreadNote, { data: new TextEncoder().encode("not json").buffer as ArrayBuffer, uploaded: new Date(), etag: "u" });
  const unreadBefore = snap(unread);
  await groupHousekeeping(hb, later);
  check("an unreadable note: its new group is left alone", snap(unread) === unreadBefore && hb.store.has(unreadNote));
  await groupHousekeeping(hb, t0 + 95 * DAY);
  check("…after 90 days the note goes, the group still stays", snap(unread) === unreadBefore && !hb.store.has(unreadNote));

  // limits: deletes and bucket calls per run; what's left is done by the next run
  const Lm = await group();
  const lm = [await leftover(Lm), await leftover(Lm), await leftover(Lm)];
  h = await groupHousekeeping(hb, later + 100 * DAY, { maxDeletes: 2 });
  check("maxDeletes: the run stops early and says so", !h.complete && h.orphans <= 1 && lm.filter((n) => snap(n) !== "").length >= 2);
  h = await groupHousekeeping(hb, later + 100 * DAY, { maxDeletes: 1 });
  check("maxDeletes is kept inside an item too (exactly 1 delete)", !h.complete && h.deleted === 1);
  h = await groupHousekeeping(hb, later + 100 * DAY, { maxCalls: 3 });
  check("maxCalls: the run stops early and says so", !h.complete && h.deleted === 0);
  h = await groupHousekeeping(hb, later + 100 * DAY);
  check("…the next full run finishes them", h.complete && lm.every((n) => snap(n) === ""));
  // the lists start at a random point and wrap round: every start sees everything
  const W = await group();
  const wr = [await leftover(W), await leftover(W), await leftover(W), await leftover(W)];
  h = await groupHousekeeping(hb, later + 100 * DAY, { start: wr[2].gid2.slice(0, 2) });
  check("a run starting in the middle wraps round and removes all of them", h.complete && wr.every((n) => snap(n) === ""));

  // a list cut short: the last new group in it waits for the next run; a run that stops halfway is finished next time
  const P1 = await group();
  const a = await leftover(P1);
  const b = await leftover(P1);
  h = await groupHousekeeping(hb, later + 100 * DAY, { pages: 1, pageSize: 1, start: null });
  check("a list cut short: not complete, and nothing past where it stopped is removed", !h.complete && snap(a) !== "" && snap(b) !== "");
  const [firstG] = [a, b].sort((x, y) => (x.gid2 < y.gid2 ? -1 : 1));
  hb.store.delete(`group/${firstG.gid2}/meta`); // (a run that stopped after deleting some of it)
  h = await groupHousekeeping(hb, later + 100 * DAY);
  check("…the next full run removes both, a half-removed one included", h.complete && snap(a) === "" && snap(b) === "" && keysOf(`groupmoving/${a.gid2}/`).length === 0);
  check("(MOVE_SETTLE_MS is a day)", MOVE_SETTLE_MS === DAY);

  /* (Dec 24, review) many notes on one new group (older data, before the cap): the run stays under its call budget */
  {
    const B = await group();
    const big = await leftover(B);
    for (let i = 0; i < 300; i++)
      hb.store.set(`groupmoving/${big.gid2}/${"a".repeat(16)}${i.toString(16).padStart(16, "0")}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: B.gid, owner: big.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "many" });
    let calls = 0;
    const counted: Bucket = {
      get: (k) => (calls++, hb.get(k)),
      head: (k) => (calls++, hb.head(k)),
      put: (k, v, x) => (calls++, hb.put(k, v, x)),
      delete: (k) => (calls++, hb.delete(k)),
      list: (x) => (calls++, hb.list(x)),
    };
    const run = await groupHousekeeping(counted, later + 100 * DAY, { maxCalls: 50, start: null }).then(
      (r) => r,
      () => null,
    );
    check("300 notes on one new group: the run doesn't throw, stops at its call budget, and says it's not complete", !!run && !run.complete && calls <= 50 + 1, `calls ${calls}`);
    check("…and removes nothing of it on that run", snap(big) !== "" && keysOf(`groupmoving/${big.gid2}/`).length === 301);
    const full = await groupHousekeeping(hb, later + 100 * DAY, { maxCalls: 2000, maxDeletes: 2000 });
    check("…a run with room enough finishes it", full.complete && snap(big) === "" && keysOf(`groupmoving/${big.gid2}/`).length === 0);
  }

  /* (Dec 24, review) a run stopped part way through dropping a twin's notes: the note of the move that stood goes last */
  {
    const T2 = await group();
    const tw = await leftover(T2);
    const stoodN = "0".repeat(32); // (sorts before the other note's n, so a plain order would drop it first)
    hb.store.set(`groupmoving/${tw.gid2}/${stoodN}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: T2.gid, owner: tw.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "tw" });
    const r2 = `group/${T2.gid}/roles`;
    const t2 = JSON.parse(new TextDecoder().decode(hb.store.get(r2)!.data)) as Record<string, unknown>;
    hb.store.set(r2, { data: new TextEncoder().encode(JSON.stringify({ ...t2, moved: { at: Date.now(), n: stoodN } })).buffer as ArrayBuffer, uploaded: new Date(), etag: "t2" });
    const twBefore = snap(tw);
    h = await groupHousekeeping(hb, later + 100 * DAY, { maxDeletes: 1 });
    check("twin, stopped after one delete: the losing note went, the stood note stays", !h.complete && h.notes === 1 && hb.store.has(`groupmoving/${tw.gid2}/${stoodN}`) && !hb.store.has(`groupmoving/${tw.gid2}/${tw.nn}`));
    check("…and the live new group is untouched", snap(tw) === twBefore);
    h = await groupHousekeeping(hb, later + 100 * DAY);
    check("…the next run drops the last note and still keeps the live group", h.complete && keysOf(`groupmoving/${tw.gid2}/`).length === 0 && snap(tw) === twBefore);
  }

  /* (Dec 24, re-review) three notes, the stood one sorting first: stopped after two deletes, only the stood note is left */
  {
    const T3 = await group();
    const t3 = await leftover(T3);
    const stood3 = "0".repeat(32);
    const loser2 = "f".repeat(32);
    for (const n of [stood3, loser2])
      hb.store.set(`groupmoving/${t3.gid2}/${n}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: T3.gid, owner: t3.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "t3" });
    const r3 = `group/${T3.gid}/roles`;
    const x3 = JSON.parse(new TextDecoder().decode(hb.store.get(r3)!.data)) as Record<string, unknown>;
    hb.store.set(r3, { data: new TextEncoder().encode(JSON.stringify({ ...x3, moved: { at: Date.now(), n: stood3 } })).buffer as ArrayBuffer, uploaded: new Date(), etag: "t3r" });
    const t3Before = snap(t3);
    h = await groupHousekeeping(hb, later + 100 * DAY, { maxDeletes: 2 });
    check("dropNotes stopped midway (3 notes, 2 deletes): both losing notes went, the stood note is the one left", !h.complete && h.notes === 2 && keysOf(`groupmoving/${t3.gid2}/`).join() === `groupmoving/${t3.gid2}/${stood3}`);
    check("…the live new group is untouched", snap(t3) === t3Before);
    h = await groupHousekeeping(hb, later + 100 * DAY);
    check("…the next run removes the stood note, keeps the group", h.complete && keysOf(`groupmoving/${t3.gid2}/`).length === 0 && snap(t3) === t3Before);
  }

  /* (Dec 24, re-review) spent() inside the note loop: the run stops between two note reads, not after reading them all */
  {
    const S = await group();
    const sg = await leftover(S);
    for (let i = 0; i < 4; i++)
      hb.store.set(`groupmoving/${sg.gid2}/${"9".repeat(16)}${i.toString(16).padStart(16, "0")}`, { data: new TextEncoder().encode(JSON.stringify({ v: 1, from: S.gid, owner: sg.id2, at: Date.now() })).buffer as ArrayBuffer, uploaded: new Date(), etag: "sp" });
    let calls = 0;
    let noteReads = 0;
    const counted: Bucket = {
      get: (k) => (calls++, k.startsWith(`groupmoving/${sg.gid2}/`) && noteReads++, hb.get(k)),
      head: (k) => (calls++, hb.head(k)),
      put: (k, v, x) => (calls++, hb.put(k, v, x)),
      delete: (k) => (calls++, hb.delete(k)),
      list: (x) => (calls++, hb.list(x)),
    };
    // a dry run with room to spare: how many calls come before the first note read
    const before = snap(sg);
    const lists = 2; // (one list each for hand-offs and notes, everything fits in a page)
    const r = await groupHousekeeping(counted, later + 100 * DAY, { maxCalls: lists + 2, start: null }).then(
      (x) => x,
      () => null,
    );
    check("spent() in the note loop: the run returns (no throw), not complete, within its budget", !!r && !r.complete && calls <= lists + 2, `calls ${calls}`);
    check("…it stopped part way through the notes (read some, fewer than all 5), and deleted nothing", noteReads > 0 && noteReads < 5 && r?.deleted === 0 && snap(sg) === before, `reads ${noteReads}`);
    h = await groupHousekeeping(hb, later + 100 * DAY);
    check("…the next full run finishes it", h.complete && snap(sg) === "" && keysOf(`groupmoving/${sg.gid2}/`).length === 0);
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
