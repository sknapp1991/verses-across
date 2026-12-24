/**
 * Study groups' housekeeping in the sync bucket (Dec 23, docs/group-member-removal-plan.md step 5). Run once a day by
 * the Worker's cron (custom-worker.ts); scripts/test-group-removal.mts runs it on an in-memory bucket. It knows what a
 * move leaves behind (src/lib/group-server.ts moveAction) and removes only what no group can still need:
 *
 *  1. Hand-offs (groupmoved/<gid>/<n>).
 *     - The move's own hand-off (the old roles' `moved.n` is n): removed 90 days after the move (MOVE_KEEP_MS). Before
 *       that it's how a member who was away finds the new code; after it, GET …/moved already answers 410. (Fable,
 *       Dec 23) A tiny groupmoved/<gid>/gone takes its place first, so the hub's Analytics (list only) still knows the
 *       old gid moved and doesn't count it as a group again; it's never removed, and this run skips it.
 *     - Any other hand-off (a move request that lost its race and couldn't tidy up, e.g. the Worker stopped): removed a
 *       day after it was written (MOVE_SETTLE_MS). Only the hand-off named by `moved.n` is ever served, and a request
 *       can only commit with its own n, within the request.
 *     - Old roles missing or unreadable: kept until 90 days, then removed (never served either way).
 *
 *  2. A new group a failed move left behind (group/<gid2>/: its details, the owner's card, perhaps its roles). The move
 *     request leaves a note at groupmoving/<gid2>/<n> = { from, owner, at } once it knows gid2 is this owner's
 *     fresh group and the request is valid (at most MOVE_NOTES_MAX per gid2). Once every note for gid2 is a day old, gid2 is removed only when ALL of these hold:
 *     - no note's move stood: for each note, the `from` group's roles are readable and their `moved.n` isn't the note's
 *       n (a move that stood keeps gid2, whichever twin request's note names it);
 *     - gid2 holds nothing but `meta`, cards of the notes' owners, and roles written by one of the notes' requests
 *       (`mv`); any other card, or roles without such an `mv` (a carry, a claim), means it's in use;
 *     - nothing in gid2 was written more than 10 minutes after the newest note (a group in use rewrites its cards);
 *     - gid2 has no chat and no hand-off of its own.
 *     Otherwise gid2 is left as it is. Its notes go once the move is known to have stood (a day on), or after 90 days.
 *     Deleting goes cards, details, roles, then the notes last, so a run stopped halfway is finished by the next one.
 *
 *  Limits per run (Fable, Dec 23): pages of keys per list, deletes, and bucket calls in all (the Worker's subrequest
 *  cap), checked on every delete and (Dec 24, review) on every note read; each list starts at a random point and wraps
 *  round, so a big backlog doesn't always stop at the same place. The move request writes at most MOVE_NOTES_MAX notes
 *  per new gid (src/lib/group-server.ts), so one gid2's notes fit easily in a run.
 *
 *  Nothing here is opened that the server couldn't read before: the roles are plain, the notes are the server's own,
 *  and sealed objects are only listed and deleted. R2 has no conditional delete; that is safe here because nobody but
 *  the server knows an unused gid2 (its code was only ever in the leader's app, which drops it when the move fails).
 *
 *  Not covered (docs/group-member-removal-plan.md, step 5): a move whose request never reached the server, or that
 *  stopped before the new group had both its details and the owner's card, leaves those one or two objects with no
 *  note. They look exactly like a new one-person group made before roles existed, so they're left alone.
 */
import type { Bucket } from "./sync-server";
import {
  MOVED_PREFIX,
  MOVING_PREFIX,
  readRoles,
  rolesMv,
  type Roles,
} from "./group-roles-server";
import { MOVE_KEEP_MS, MOVE_SETTLE_MS } from "./group-removal";

const HEX64 = /^[a-f0-9]{64}$/;
const N = /^[a-f0-9]{16,64}$/;
/** Anything in a new group written this long after its newest note means someone is using it. */
export const ORPHAN_QUIET_MS = 10 * 60_000;

export type HousekeepingResult = {
  /** hand-offs removed */
  handoffs: number;
  /** unused new groups removed */
  orphans: number;
  /** objects deleted in all */
  deleted: number;
  /** move notes removed (their move stood, or 90 days passed) */
  notes: number;
  /** false: a list stopped at the page limit, or the run's deletes or bucket calls ran out; the rest waits */
  complete: boolean;
};

type Listed = { key: string; uploaded: Date };

/**
 * Every key under a prefix, up to `pages` pages of `size`, starting after `start` (a key under the prefix) and wrapping
 * round to the beginning up to it; `complete` false if it stopped early. `start` null: from the beginning.
 */
async function listAll(
  bucket: Bucket,
  prefix: string,
  pages: number,
  size: number,
  start: string | null,
): Promise<{ objects: Listed[]; complete: boolean }> {
  const objects: Listed[] = [];
  let left = pages;
  const pass = async (startAfter: string | null, until: string | null) => {
    let cursor: string | undefined;
    while (left > 0) {
      left--;
      const r = await bucket.list({
        prefix,
        limit: size,
        ...(cursor ? { cursor } : startAfter ? { startAfter } : {}),
      });
      for (const o of r.objects) {
        if (until !== null && o.key > until) return true;
        objects.push(o);
      }
      if (!r.truncated || !r.cursor) return true;
      cursor = r.cursor;
    }
    return false;
  };
  if (start === null) return { objects, complete: await pass(null, null) };
  if (!(await pass(start, null))) return { objects, complete: false };
  return { objects, complete: await pass(null, start) };
}

const STOP = new Error("housekeeping: limit reached");

type Note = {
  key: string;
  n: string;
  from: string | null;
  owner: string | null;
  at: number;
};

/**
 * `o`: limits (pages of `pageSize` keys per list, deletes, bucket calls in all) and where the lists start (`start`:
 * two hex digits; null from the beginning; default random). The tests make them small or fixed.
 */
export async function groupHousekeeping(
  bucket0: Bucket,
  now = Date.now(),
  o: {
    pages?: number;
    pageSize?: number;
    maxDeletes?: number;
    maxCalls?: number;
    start?: string | null;
  } = {},
): Promise<HousekeepingResult> {
  const pages = o.pages ?? 5;
  const size = o.pageSize ?? 1000;
  let budget = o.maxDeletes ?? 2000;
  const maxCalls = o.maxCalls ?? 800;
  const start =
    o.start === undefined
      ? Math.floor(Math.random() * 256)
          .toString(16)
          .padStart(2, "0")
      : o.start;
  const out: HousekeepingResult = {
    handoffs: 0,
    orphans: 0,
    deleted: 0,
    notes: 0,
    complete: true,
  };
  // every bucket call counted (a Worker run has a cap on subrequests)
  let calls = 0;
  const bucket: Bucket = {
    get: (k) => (calls++, bucket0.get(k)),
    head: (k) => (calls++, bucket0.head(k)),
    put: (k, v, x) => (calls++, bucket0.put(k, v, x)),
    delete: (k) => (calls++, bucket0.delete(k)),
    list: (x) => (calls++, bucket0.list(x)),
  };
  const spent = () => {
    if (budget > 0 && calls < maxCalls) return false;
    out.complete = false;
    return true;
  };
  // (Fable, Dec 23) the limits are checked on every delete, not only between items: Stop ends the run where it is
  // (a new group half removed is finished by the next run; its notes go last)
  const del = async (key: string) => {
    if (budget <= 0 || calls >= maxCalls) throw STOP;
    await bucket.delete(key);
    out.deleted++;
    budget--;
  };
  const rolesCache = new Map<string, Promise<Roles | null>>();
  const rolesOf = (gid: string) => {
    let p = rolesCache.get(gid);
    if (!p)
      rolesCache.set(
        gid,
        (p = readRoles(bucket, gid).then((r) => r?.roles ?? null)),
      );
    return p;
  };

  try {
    /* 1. hand-offs */
    const h = await listAll(
      bucket,
      MOVED_PREFIX,
      pages,
      size,
      start === null ? null : MOVED_PREFIX + start,
    );
    if (!h.complete) out.complete = false;
    for (const obj of h.objects) {
      if (spent()) break;
      const [gid, n, extra] = obj.key.slice(MOVED_PREFIX.length).split("/");
      if (!HEX64.test(gid ?? "") || !N.test(n ?? "") || extra !== undefined)
        continue; // (not ours: left alone)
      const written = new Date(obj.uploaded).getTime();
      const roles = await rolesOf(gid);
      const moved = roles?.moved;
      if (moved && moved.n === n) {
        if (now - Math.max(moved.at, written) > MOVE_KEEP_MS) {
          // (the marker first: the old gid stays known as moved once its hand-off is gone)
          await bucket.put(
            `${MOVED_PREFIX}${gid}/gone`,
            new TextEncoder().encode(JSON.stringify({ v: 1, at: moved.at }))
              .buffer as ArrayBuffer,
          );
          await del(obj.key);
          out.handoffs++;
        }
      } else if (
        roles ? now - written > MOVE_SETTLE_MS : now - written > MOVE_KEEP_MS
      ) {
        await del(obj.key);
        out.handoffs++;
      }
    }

    /* 2. new groups a failed move left behind */
    const m = await listAll(
      bucket,
      MOVING_PREFIX,
      pages,
      size,
      start === null ? null : MOVING_PREFIX + start,
    );
    const byGid = new Map<string, Listed[]>();
    for (const obj of m.objects) {
      const [gid2, n, extra] = obj.key.slice(MOVING_PREFIX.length).split("/");
      if (!HEX64.test(gid2 ?? "") || !N.test(n ?? "") || extra !== undefined)
        continue;
      const list = byGid.get(gid2) ?? [];
      list.push(obj);
      byGid.set(gid2, list);
    }
    if (!m.complete) {
      out.complete = false;
      // the last group's notes may run on into the next page: it waits for a run that sees them all
      const last = m.objects.length
        ? m.objects[m.objects.length - 1].key
            .slice(MOVING_PREFIX.length)
            .split("/")[0]
        : "";
      byGid.delete(last);
    }
    for (const [gid2, listed] of byGid) {
      if (spent()) break;
      const notes: Note[] = [];
      for (const obj of listed) {
        // (Dec 24, review) every note costs a call: past the budget the run stops here (complete: false) and the next
        // run starts over at a random point, so one new group with many notes can't take the Worker past its cap
        if (spent()) throw STOP;
        const n = obj.key.slice(MOVING_PREFIX.length).split("/")[1];
        const got = await bucket.get(obj.key);
        if (!got) continue;
        let v: { from?: unknown; owner?: unknown; at?: unknown } = {};
        try {
          v = JSON.parse(
            new TextDecoder().decode(await got.arrayBuffer()),
          ) as typeof v;
        } catch {
          /* unreadable: counted as a note we can't act on (below) */
        }
        const written = new Date(obj.uploaded).getTime();
        notes.push({
          key: obj.key,
          n,
          from:
            typeof v.from === "string" && HEX64.test(v.from) ? v.from : null,
          owner:
            typeof v.owner === "string" && HEX64.test(v.owner) ? v.owner : null,
          at: Math.max(
            written,
            typeof v.at === "number" && Number.isFinite(v.at) ? v.at : 0,
          ),
        });
      }
      if (!notes.length) continue;
      const newest = Math.max(...notes.map((x) => x.at));
      if (now - newest <= MOVE_SETTLE_MS) continue; // (a move may still be under way: wait)
      // (Dec 24, review) counted one by one (a run can stop between two). When a move stood, its own note goes last:
      // a run stopped part way still holds the proof that gid2 is the live group, for the next run
      const dropNotes = async (last: string | null = null) => {
        const order = [...notes.filter((x) => x.n !== last), ...notes.filter((x) => x.n === last)];
        for (const x of order) {
          await del(x.key);
          out.notes++;
        }
      };
      const dropNotesWhenOld = async () => {
        if (now - newest > MOVE_KEEP_MS) await dropNotes();
      };
      // did one of these moves stand? Then gid2 is the live group: keep it, and the notes have done their work
      let stood: string | null = null;
      let unsure = false;
      for (const x of notes) {
        if (!x.from || !x.owner) {
          unsure = true;
          continue;
        }
        const r = await rolesOf(x.from);
        if (!r) unsure = true;
        else if (r.moved?.n === x.n) stood = x.n;
      }
      if (stood) {
        await dropNotes(stood);
        continue;
      }
      if (unsure) {
        await dropNotesWhenOld();
        continue;
      }
      // never used: only the details, the notes' owners' cards, and roles one of these requests wrote
      const owners = new Set(notes.map((x) => x.owner!));
      const ns = new Set(notes.map((x) => x.n));
      const { objects: inGroup } = await bucket.list({
        prefix: `group/${gid2}/`,
        limit: 60,
      });
      let inUse = inGroup.length >= 60;
      for (const obj of inGroup) {
        const name = obj.key.slice(`group/${gid2}/`.length);
        if (new Date(obj.uploaded).getTime() > newest + ORPHAN_QUIET_MS)
          inUse = true;
        else if (name === "meta" || owners.has(name)) continue;
        else if (name === "roles") {
          const mv = await rolesMv(bucket, gid2);
          if (!mv || !ns.has(mv)) inUse = true;
        } else inUse = true;
      }
      if (!inUse && (await bucket.head(`groupchat/${gid2}`))) inUse = true;
      if (
        !inUse &&
        (await bucket.list({ prefix: `${MOVED_PREFIX}${gid2}/`, limit: 1 }))
          .objects.length
      )
        inUse = true;
      if (inUse) {
        await dropNotesWhenOld();
        continue;
      }
      // cards, then the details, then the roles; the notes last (a run stopped halfway is finished by the next one)
      const order = (name: string) =>
        name === "roles" ? 2 : name === "meta" ? 1 : 0;
      const keys = inGroup
        .map((x) => x.key)
        .sort(
          (a, b) =>
            order(a.slice(a.lastIndexOf("/") + 1)) -
            order(b.slice(b.lastIndexOf("/") + 1)),
        );
      for (const k of keys) await del(k);
      await dropNotes();
      out.orphans++;
    }
  } catch (e) {
    if (e !== STOP) throw e;
    out.complete = false;
  }
  return out;
}
