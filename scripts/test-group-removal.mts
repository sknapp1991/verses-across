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
 */
import { sha256hex, type Bucket } from "../src/lib/sync-server";
import { getGroup, postChat, putCard, rolesAction, deleteCard } from "../src/lib/group-server";
import { readRoles } from "../src/lib/group-roles-server";
import { cleanRemoved, clearRemovedNames, forgetRemovedName, isRemoved, MAX_REMOVED, noteRemovedName, REMOVED_NAMES_KEY, REMOVED_TEXT, removedNames, removeProblem, unremoveProblem } from "../src/lib/group-removal";

let pass = 0;
let fail = 0;
function check(name: string, ok: unknown, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? `  (${detail})` : ""}`);
}

/* ---- an in-memory bucket (as in scripts/test-group-listings.mts) ---- */
type Obj = { data: ArrayBuffer; uploaded: Date; etag: string };
function fakeBucket(): Bucket & { store: Map<string, Obj>; failNextRolesPut: boolean; beforePut: ((key: string) => void) | null } {
  const store = new Map<string, Obj>();
  const meta = (key: string, o: Obj) => ({ key, httpEtag: `"${o.etag}"`, uploaded: o.uploaded, size: o.data.byteLength });
  const b = {
    store,
    failNextRolesPut: false,
    beforePut: null as ((key: string) => void) | null,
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
      const cur = store.get(key);
      if (b.failNextRolesPut && key.endsWith("/roles")) {
        b.failNextRolesPut = false;
        return null; // (someone else wrote the roles first)
      }
      if (opts?.onlyIf?.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null;
      const o = { data: value, uploaded: new Date(), etag: crypto.randomUUID().slice(0, 8) };
      store.set(key, o);
      return { httpEtag: `"${o.etag}"` };
    },
    async delete(key: string) {
      store.delete(key);
    },
    async list({ prefix, limit = 1000 }: { prefix: string; limit?: number }) {
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit);
      return { objects: keys.map((k) => ({ key: k, uploaded: store.get(k)!.uploaded, size: store.get(k)!.data.byteLength })) };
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
r = await act(lead, "remove", out.id);
check("someone never in the group can't be removed", r.status === 400 && (await body(r)).error === "Pick someone in the group.");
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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
