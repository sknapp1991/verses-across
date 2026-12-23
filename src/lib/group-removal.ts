/**
 * Removing someone from a study group, step 1 (Dec 23, docs/group-member-removal-plan.md): a block on the server, by
 * member id. The group's plain roles file (group/<gid>/roles) gets `removed: { [memberId]: at }`; the roles route's
 * `remove` action adds to it (the leader, or a co-leader for anyone but a co-leader), `unremove` (the leader only)
 * takes someone off it again, and the chat POST, card PUT and roles routes refuse those ids. It doesn't stop reading (anyone with the code
 * can), or joining again under a new id: that needs the group to move to a new code (the plan's step 2).
 *
 * The rules here are shared by the server (src/lib/group-server.ts) and the app (the ⋯ menus offer only what the server
 * will take). Pure, no server imports, so scripts/test-group-removal.mts runs it in Node and old Safari can load it.
 */

const ID = /^[a-f0-9]{64}$/;
/** At most this many removed ids per group (a group holds 50 people; past this, the group should move to a new code). */
export const MAX_REMOVED = 300;

export type RemovedMap = Record<string, number>;
type RolesLike = { owner: string; mods: Record<string, number>; removed?: RemovedMap } | null | undefined;

/** The removed list from a stored roles file: member ids with a time; anything else dropped. */
export function cleanRemoved(v: unknown): RemovedMap {
  const out: RemovedMap = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [id, at] of Object.entries(v as Record<string, unknown>)) if (ID.test(id) && typeof at === "number" && Number.isFinite(at)) out[id] = at;
  return out;
}

export const isRemoved = (roles: RolesLike, id: string) => !!roles?.removed && Object.prototype.hasOwnProperty.call(roles.removed, id);

/** The one line a removed member's app and the server both use. */
export const REMOVED_TEXT = "You were removed from this group.";

/** Why `me` can't remove `target` (a plain sentence), or null when they can. */
export function removeProblem(roles: RolesLike, me: string, target: string): string | null {
  if (!roles) return "This group has no leader yet.";
  if (isRemoved(roles, me)) return REMOVED_TEXT;
  const owner = roles.owner === me;
  if (!owner && !(me in roles.mods)) return "Only the group leader and co-leaders can remove someone.";
  if (!ID.test(target)) return "Pick someone in the group.";
  if (target === me) return "You can't remove yourself. Use Leave this group instead.";
  if (target === roles.owner) return "The group leader can't be removed.";
  if (target in roles.mods && !owner) return "Only the group leader can remove a co-leader.";
  if (isRemoved(roles, target)) return "They were already removed.";
  if (Object.keys(roles.removed ?? {}).length >= MAX_REMOVED) return "This group has removed too many people. Start a new group and invite the others.";
  return null;
}

/**
 * Why `me` can't undo a removal, or null when they can. The leader only (Fable, Dec 23): who removed whom isn't kept,
 * so a co-leader can't be limited to undoing their own removals; and a co-leader mustn't undo the leader's.
 */
export function unremoveProblem(roles: RolesLike, me: string, target: string): string | null {
  if (!roles) return "This group has no leader yet.";
  if (isRemoved(roles, me)) return REMOVED_TEXT;
  if (roles.owner !== me) return "Only the group leader can let someone back in.";
  if (!isRemoved(roles, target)) return "They aren't removed.";
  return null;
}

/*
 * Names of the people this device removed, so Settings can say "Sam (removed Dec 23) · Let back in": the server only
 * has ids (names are sealed in the cards, and a removed member's card is deleted). Kept in this browser only, never
 * synced; when the browser won't save (storage full, blocked, none), an in-memory copy holds it for this page view,
 * as src/lib/group-safety.ts does for mutes.
 */
export const REMOVED_NAMES_KEY = "va-group-removed-names:v1";
type NameStore = Pick<Storage, "getItem" | "setItem">;
type AllNames = Record<string, Record<string, string>>;
const memory = new Map<NameStore | null, AllNames>();
const local = (): NameStore | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};
function readNames(store: NameStore | null): AllNames {
  const had = memory.get(store);
  if (had) return had;
  let all: AllNames = {};
  try {
    const v = JSON.parse(store?.getItem(REMOVED_NAMES_KEY) ?? "{}");
    if (v && typeof v === "object" && !Array.isArray(v)) all = v as AllNames;
  } catch {
    /* damaged: nothing */
  }
  memory.set(store, all);
  return all;
}
function writeNames(all: AllNames, store: NameStore | null) {
  memory.set(store, all);
  try {
    store?.setItem(REMOVED_NAMES_KEY, JSON.stringify(all));
  } catch {
    /* full or blocked: the in-memory copy holds it */
  }
}
/** The names this device knows for a group's removed ids (only strings, at most 40 letters each). */
export function removedNames(code: string, store: NameStore | null = local()): Record<string, string> {
  const g = readNames(store)[code];
  const out: Record<string, string> = {};
  if (!g || typeof g !== "object") return out;
  for (const [id, name] of Object.entries(g)) if (ID.test(id) && typeof name === "string") out[id] = name.slice(0, 40);
  return out;
}
export function noteRemovedName(code: string, id: string, name: string, store: NameStore | null = local()) {
  const all = { ...readNames(store) };
  all[code] = { ...removedNames(code, store), [id]: name.slice(0, 40) };
  writeNames(all, store);
}
/** Forget every name for a group (leaving it). */
export function clearRemovedNames(code: string, store: NameStore | null = local()) {
  const all = { ...readNames(store) };
  if (!(code in all)) return;
  delete all[code];
  writeNames(all, store);
}
export function forgetRemovedName(code: string, id: string, store: NameStore | null = local()) {
  const all = { ...readNames(store) };
  const g = removedNames(code, store);
  delete g[id];
  if (Object.keys(g).length) all[code] = g;
  else delete all[code];
  writeNames(all, store);
}

/* ---- Step 2 (Dec 23): moving the group to a new code (src/lib/group-move.ts has the sealing) ---- */

/** The one line the app shows, and (with "Reload…") what the server answers an old app's write with. */
export const MOVED_TEXT = "This group moved to a new code.";
export const MOVED_SERVER_TEXT = "This group moved to a new code. Reload the page to follow it.";
/** The hand-off (and the old chat) stay this long. */
export const MOVE_KEEP_MS = 90 * 86_400_000;
/**
 * (Dec 23, step 4) An open group's listing waits this long after a move for the leader's app to move it to the new code
 * (src/lib/group-listings-server.ts moveListing); joining from it is refused meanwhile, and after it the listing goes.
 */
export const MOVE_RELIST_GRACE_MS = 60 * 60_000;
/**
 * (Dec 23, step 5) A move request is long finished after this: the housekeeping (src/lib/group-housekeeping.ts) only
 * touches a hand-off that never became the move, or a new group that was never used, once this has passed.
 */
export const MOVE_SETTLE_MS = 86_400_000;
/** At most this many entries (a group holds 50 people), and these sizes (base64 letters). */
export const MOVE_MAX_ENTRIES = 60;
export const MOVE_ENTRY_MAX = 800;
export const MOVE_LEAD_MAX = 2000;

type MoveRolesLike = { owner: string; mods: Record<string, number>; removed?: Record<string, number>; moved?: { at: number } } | null | undefined;

/** Why `me` can't move the group (a plain sentence), or null when they can. The leader only. */
export function moveProblem(roles: MoveRolesLike, me: string): string | null {
  if (!roles) return "This group has no leader yet.";
  if (isRemoved(roles, me)) return REMOVED_TEXT;
  if (roles.moved) return "This group already moved to a new code.";
  if (roles.owner !== me) return "Only the group leader can move the group to a new code.";
  return null;
}

/** Clean a stored `moved` mark ({ at, n }); anything else is null. */
export function cleanMoved(v: unknown): { at: number; n: string } | null {
  if (!v || typeof v !== "object") return null;
  const m = v as { at?: unknown; n?: unknown };
  return typeof m.at === "number" && Number.isFinite(m.at) && typeof m.n === "string" && /^[a-f0-9]{16,64}$/.test(m.n) ? { at: m.at, n: m.n } : null;
}

/** Clean a stored `carry` list (a new group's: old member id → { m?: co-leader since, j: joined }). */
export function cleanCarry(v: unknown): Record<string, { m?: number; j: number }> {
  const out: Record<string, { m?: number; j: number }> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [id, x] of Object.entries(v as Record<string, unknown>)) {
    const c = x as { m?: unknown; j?: unknown } | null;
    if (!ID.test(id) || !c || typeof c !== "object" || typeof c.j !== "number") continue;
    out[id] = { j: c.j, ...(typeof c.m === "number" ? { m: c.m } : {}) };
  }
  return out;
}
