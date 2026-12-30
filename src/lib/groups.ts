"use client";
/**
 * Study groups: friends share a group code and see each other's progress. Each member chooses a name
 * and what to share; their card is encrypted with the group's key (only people with the code can read
 * it) and only their own device can change or remove it. No accounts.
 */
import { useSyncExternalStore } from "react";
import { dayKey, getActivity, periodStart, streaks, totals } from "./activity";
import { findBook } from "./catalog";
import { bookProgress } from "./goals";
import { earnedEverywhere, levelOf, xpOf } from "./achievements";
import { statsNow } from "./stats-now";
import { deriveKeys, fromBase64, hex, newCode, normalizeCode, open, seal, type CodeKeys } from "./secret-code";
import { allItems } from "./study";
import { isPrivate, PrivateModeError } from "./privacy";
import { touch } from "./stamps";
import { cardBadges } from "./issued-badges";
import type { ListingInput, OwnListing, PublicListing } from "./open-groups";
import { clearGroupSafety, type MessageReport } from "./group-safety";
import { clearRemovedNames, isRemoved, MOVED_TEXT, moveProblem } from "./group-removal";
import { moveSecret, openHandoff, sealHandoff, splitMoving, type Handoff } from "./group-move";
import { followListing, leaderFollowPlan, saveMoveRecord, takeMoveRecord, type ListingFollow } from "./group-listing-follow";
import { familyShare, openShare, quietForOpen, sharesBook, type Share } from "./share-defaults";
import { getStreakView } from "./settings";
import { isStreakBadge } from "./streak-view";

/** What I share with a group, and its defaults (Dec 22: open groups share nothing to compare by default): share-defaults.ts. */
export type { Share };
/** `dh`: this device's key pair for whispers in the group chat (made the first time the chat opens). `noWhispers`
 * (Dec 22, safety in groups): "Don't accept whispers" here; my card says so to the group, and whispers are hidden here. */
export type MyGroup = {
  code: string;
  name: string;
  me: string;
  secret: string;
  share: Share;
  joined: number;
  dh?: { pub: JsonWebKey; priv: JsonWebKey };
  noWhispers?: boolean;
  /** (Dec 23, step 2) the group moved here from another code: the old one, to read its chat for 90 days. */
  prev?: { code: string; secret: string; at: number };
};
/**
 * A group's shared settings (sealed with the group key, so the server never reads them). `book` is the book the group
 * is reading now; `list` (my brother's ticket a92da77c, Nov 23) the others: up next (no `done`), and finished
 * together (`done`: when). Older apps only know `book`, which stays the current one.
 */
export type GroupBook = { work: string; book: string };
/** `norm` (Dec 22): the leader's own line under the group norms at the top of the chat (at most NORM_LINE_MAX). */
/** `movedAt` (Dec 23, step 2): the group moved to this code then; the chat shows one pinned line about it. */
export type GroupMeta = { name: string; book?: GroupBook | null; list?: (GroupBook & { done?: number })[]; created: number; norm?: string; movedAt?: number };
export type Card = {
  name: string;
  at: number;
  streak?: number;
  todayMins?: number;
  weekMins?: number;
  weekChapters?: number;
  studied?: number;
  /** Chapters of the group's book studied; `of` says which book (older apps leave it out). */
  book?: { done: number; total: number; of?: { work: string; book: string } } | null;
  /** Chapters of the group's book listened to all the way through (hub 65b00b23). */
  heard?: { done: number; total: number } | null;
  /** The same for every book on the group's readings, by "work/book" (hub a92da77c: each person views any of them). */
  books?: Record<string, { studied: number; heard: number; total: number }>;
  /** The scorecard others see when they tap this member's name (only with progress shared). */
  profile?: Profile;
  reading?: { work: string; book: string; chapter: number } | null;
  /** Public key for whispers in the group chat (ECDH P-256), when this member has opened the chat. */
  pub?: JsonWebKey;
  /** (Dec 22) This member doesn't accept whispers in this group: the chat won't send them one. Sealed like the rest of
   * the card, so only the group sees it. */
  nw?: true;
  /** Badges the team gave this member (src/lib/issued-badges.ts; at most 5): each signed token with the holder's proof
   * for this group and this member id. Shown only if both verify. */
  badges?: { t: string; p: string }[];
};
export type Profile = {
  level: number;
  title: string;
  /** Earned badge ids (achievements.ts ALL_BADGES, counted the same on both sites). */
  badges: string[];
  chaptersRead: number;
  chaptersHeard: number;
  studied: number;
  /** (Dec 22) Left out when the member's streak is Hidden. */
  bestStreak?: number;
  /** All-time reading and listening, in minutes. */
  mins: number;
  traditions: number;
  booksDone: number;
};
/** `seen`: when this member's app last wrote their card (opened the group), from the server. */
export type Member = Card & { id: string; mine: boolean; seen: number };
/** Who runs the group, by member id (server: rolesAction in src/lib/group-server.ts). Null: no owner yet. */
export type Roles = {
  owner: string;
  mods: Record<string, number>;
  joined: Record<string, number>;
  at: number;
  removed?: Record<string, number>;
  /** (Dec 23, step 2) this group moved to a new code (it only reads now); `from`: the new group's old gid. */
  moved?: { at: number };
  from?: string;
};
/**
 * `gid`: the group's id on the server (what badge proofs are made for). `removed` (Dec 23): the leader or a co-leader
 * removed me (src/lib/group-removal.ts): I can still read, but not post or update my card.
 */
export type GroupView = { meta: GroupMeta | null; metaEtag: string | null; members: Member[]; roles: Roles | null; me: string; gid: string; removed: boolean; moved: { at: number } | null };

const KEY = "va-groups:v1";
let groups: MyGroup[] | null = null;
const subs = new Set<() => void>();
const NONE: MyGroup[] = [];
export function getGroups(): MyGroup[] {
  if (groups) return groups;
  try {
    const g = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    groups = Array.isArray(g) ? g : [];
  } catch {
    groups = [];
  }
  return groups!;
}
function saveGroups(next: MyGroup[], fromSync = false) {
  if (!fromSync) touch("groups"); // (sync carries the change to the other devices)
  groups = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  subs.forEach((l) => l());
  if (typeof window !== "undefined") window.dispatchEvent(new Event("va-progress")); // (badges: PROGRESS_EVENT)
}
/** The groups as synced from another device (sync.ts). */
export const setGroupsFromSync = (next: MyGroup[]) => saveGroups(next, true);

/**
 * Two identities for one group (joined from two browsers): keep the owner, then a mod, then the first to join (then the
 * smaller member id, so every device makes the same choice). Null when the group's roles couldn't be read: then nothing
 * is decided (and nothing removed) this time, so an owner is never dropped because of a bad connection.
 */
export async function pickIdentity(a: MyGroup, b: MyGroup): Promise<{ keep: MyGroup; drop: MyGroup } | "gone" | null> {
  try {
    const k = await keysAlways(a.code);
    const res = await fetch(`/api/group/${k.id}`, { cache: "no-store" });
    if (res.status === 404) return "gone";
    if (!res.ok) return null;
    const roles = ((await res.json()) as { roles?: Roles | null }).roles ?? null;
    const [ia, ib] = await Promise.all([memberId(a.secret), memberId(b.secret)]);
    const score = (id: string) => (roles?.owner === id ? 2 : roles?.mods?.[id] ? 1 : 0);
    const [sa, sb] = [score(ia), score(ib)];
    const aFirst = sa !== sb ? sa > sb : a.joined !== b.joined ? a.joined < b.joined : ia < ib;
    return aFirst ? { keep: a, drop: b } : { keep: b, drop: a };
  } catch {
    return null;
  }
}

/**
 * Cards to take out of groups (an extra identity, or a group left on another device), kept until the server has said
 * so twice at least a minute apart: a card that this browser was still publishing when it was removed goes too.
 */
const DROPS = "va-group-drops:v1";
type Drop = { code: string; secret: string; done: number; last: number };
const readDrops = (): Drop[] => {
  try {
    const d = JSON.parse(localStorage.getItem(DROPS) ?? "[]");
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
};
const writeDrops = (d: Drop[]) => {
  try {
    if (d.length) localStorage.setItem(DROPS, JSON.stringify(d));
    else localStorage.removeItem(DROPS);
  } catch {
    /* private mode */
  }
};
export function dropIdentity(g: Pick<MyGroup, "code" | "secret">) {
  const d = readDrops();
  if (!d.some((x) => x.code === g.code && x.secret === g.secret)) writeDrops([...d, { code: g.code, secret: g.secret, done: 0, last: 0 }]);
  return flushDrops();
}
/** Try the waiting removals (each sync, and when one is added). */
export async function flushDrops() {
  const start = readDrops();
  const left: Drop[] = [];
  const using = getGroups();
  for (const x of start) {
    if (using.some((g) => g.code === x.code && g.secret === x.secret)) continue; // in use again here: never remove it
    if (x.done && Date.now() - x.last < 60_000) {
      left.push(x);
      continue;
    }
    try {
      const k = await keysAlways(x.code);
      const res = await fetch(`/api/group/${k.id}/${await memberId(x.secret)}`, { method: "DELETE", headers: { "x-member-key": x.secret } });
      const ok = res.ok || res.status === 404;
      if (!ok || x.done < 1) left.push({ ...x, done: x.done + (ok ? 1 : 0), last: Date.now() });
    } catch {
      left.push(x); // offline: next time
    }
  }
  // (anything added while this ran is kept)
  const same = (x: Drop, y: Drop) => x.code === y.code && x.secret === y.secret;
  writeDrops([...left, ...readDrops().filter((n) => !start.some((x) => same(x, n)))]);
}

export function useGroups(): MyGroup[] {
  return useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    getGroups,
    () => NONE,
  );
}

const keyCache = new Map<string, Promise<CodeKeys>>();
/** Every group request starts here, so Private mode pauses them all (src/lib/privacy.ts). */
export const keysFor = (code: string) => {
  if (isPrivate()) return Promise.reject(new PrivateModeError("Study groups"));
  return keysAlways(code);
};
/** Leaving a group (a delete that carries nothing about the reader) works in Private mode too. */
const keysAlways = (code: string) => {
  let p = keyCache.get(code);
  if (!p) keyCache.set(code, (p = deriveKeys(code, "group")));
  return p;
};
/** (Dec 29) The same, for taking back a shared note (group-chat.ts deleteMyLine): it only removes. */
export const groupKeysAlways = (code: string) => keysAlways(code);
export const memberId = async (secret: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)));

/** My card for a group, from what this device knows and what I chose to share. */
async function myCard(g: MyGroup, meta: GroupMeta | null, gid: string, mid: string): Promise<Card> {
  const card: Card = { name: g.me.slice(0, 40), at: Date.now(), ...(g.dh ? { pub: g.dh.pub } : {}), ...(g.noWhispers ? { nw: true as const } : {}) };
  // badges the team gave me, only if I show them here ("Show the badges I've been given", on by default), each with a proof
  if (g.share.badges !== false) {
    const badges = await cardBadges(gid, mid).catch(() => []);
    if (badges.length) card.badges = badges;
  }
  // (Dec 22) the group's books and the rest are two choices: an open group starts with the books only. Streak, time
  // and the scorecard go only with progress shared; the streak goes unless Settings > Streak is Hidden (Quiet only
  // means no announcements: a family group keeps seeing it).
  const streakShared = getStreakView() !== "hidden";
  const progress = g.share.progress;
  const books = sharesBook(g.share);
  if (progress || books) {
    const a = getActivity();
    const items = await allItems();
    const map = new Map(items.map((i) => [i.id, i]));
    if (progress) {
      // each time through counts (re-reads too, as in the badges)
      const studyDays = items.filter((i) => i.kind === "studied").flatMap((i) => [i.createdAt, ...(Array.isArray(i.again) ? i.again : [])].map((t) => dayKey(t)));
      const t = totals(a, periodStart("week"));
      const d = a.days[dayKey()];
      if (streakShared) card.streak = streaks(a, studyDays).current;
      card.todayMins = d ? Math.round((d.r + d.l) / 60) : 0;
      card.weekMins = Math.round((t.read + t.listen) / 60);
      card.weekChapters = t.chapters;
      card.studied = items.filter((i) => i.kind === "studied").length;
    }
    if (books) {
      const bp = meta?.book ? bookProgress(map, meta.book.work, meta.book.book) : null;
      card.book = bp && meta?.book ? { ...bp, of: { work: meta.book.work, book: meta.book.book } } : null;
      if (meta?.book) {
        // chapters of the book heard (every verse played), at any time
        const prefix = `${meta.book.work}/${meta.book.book}/`;
        const total = card.book?.total ?? findBook(meta.book.work, meta.book.book)?.chapters ?? 0;
        let done = 0;
        for (const k of totals(a).heard.keys()) if (k.startsWith(prefix)) done++;
        card.heard = { done: Math.min(done, total), total };
      } else card.heard = null;
      // every book on the group's readings (the focus, up next and finished), at most 20
      const heardKeys = [...totals(a).heard.keys()];
      const readings = [...(meta?.book ? [meta.book] : []), ...(Array.isArray(meta?.list) ? meta!.list : [])].slice(0, 51);
      card.books = {};
      for (const b of readings) {
        if (!b || typeof b.work !== "string" || typeof b.book !== "string") continue;
        const p = bookProgress(map, b.work, b.book);
        const total = p?.total ?? findBook(b.work, b.book)?.chapters ?? 0;
        const prefix = `${b.work}/${b.book}/`;
        card.books[`${b.work}/${b.book}`] = { studied: p?.done ?? 0, heard: Math.min(total, heardKeys.filter((k) => k.startsWith(prefix)).length), total };
      }
    }
    if (progress) {
      const s = statsNow(a, map);
      const lv = levelOf(xpOf(s));
      card.profile = {
        level: lv.level,
        title: lv.title,
        // as both sites count them, like the level; streak badges only when the streak is shared (Fable, Dec 22)
        badges: earnedEverywhere(s)
          .filter((b) => streakShared || !isStreakBadge(b.id))
          .map((b) => b.id),
        chaptersRead: s.chaptersRead,
        chaptersHeard: s.chaptersHeard,
        studied: s.studied,
        ...(streakShared ? { bestStreak: s.bestStreak } : {}),
        mins: Math.round((s.readSecs + s.listenSecs) / 60),
        traditions: s.traditions,
        booksDone: s.booksDone,
      };
    }
  }
  if (g.share.reading) {
    const m = /^\/read\/([^/]+)\/([^/]+)\/(\d+)/.exec(location.pathname);
    card.reading = m ? { work: m[1], book: m[2], chapter: Number(m[3]) } : null;
  }
  return card;
}

async function publish(g: MyGroup, meta: GroupMeta | null) {
  const k = await keysFor(g.code);
  const mid = await memberId(g.secret);
  const res = await fetch(`/api/group/${k.id}/${mid}`, {
    method: "PUT",
    headers: { "content-type": "application/octet-stream", "x-member-key": g.secret },
    body: (await seal(k.key, await myCard(g, meta, k.id, mid))) as BodyInit,
  });
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { error?: string; removed?: boolean } | null;
    if (j?.removed) return "removed" as const; // (Dec 23) removed from the group: reading goes on
    throw new Error(j?.error ?? "Couldn’t update the group.");
  }
}

/** Everyone's cards (and refresh mine first). */
export async function loadGroup(g: MyGroup, opts: { publishFirst?: boolean } = {}): Promise<GroupView> {
  const k = await keysFor(g.code);
  const get = async () => {
    const res = await fetch(`/api/group/${k.id}`, { cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn’t load the group.");
    return (await res.json()) as { meta: { etag: string; data: string } | null; members: { id: string; data: string; at?: string }[]; roles?: Roles | null };
  };
  let raw = await get();
  let meta: GroupMeta | null = null;
  if (raw?.meta) meta = await open<GroupMeta>(k.key, fromBase64(raw.meta.data)).catch(() => null);
  if (meta) noteFinished(g, meta);
  // (Dec 23, step 2) a moved group only reads: nothing is published to it
  if (opts.publishFirst !== false && !isRemoved(raw?.roles, await memberId(g.secret)) && !raw?.roles?.moved) {
    await publish(g, meta);
    raw = await get();
  }
  if (!raw) throw new Error("This group no longer exists.");
  const mine = await memberId(g.secret);
  const members: Member[] = [];
  for (const m of raw.members) {
    const c = await open<Card>(k.key, fromBase64(m.data)).catch(() => null);
    if (c) members.push({ ...c, id: m.id, mine: m.id === mine, seen: m.at ? Date.parse(m.at) : 0 });
  }
  members.sort((a, b) => (b.weekMins ?? -1) - (a.weekMins ?? -1) || a.name.localeCompare(b.name));
  const moved = raw.roles?.moved && typeof raw.roles.moved.at === "number" ? { at: raw.roles.moved.at } : null;
  const view: GroupView = { meta, metaEtag: raw.meta?.etag ?? null, members, roles: raw.roles ?? null, me: mine, gid: k.id, removed: isRemoved(raw.roles, mine), moved };
  // (Dec 23) the leader's whisper key, as first seen here: a later hand-off must carry the same one (group-move.ts)
  if (raw.roles && !moved) {
    const lead = members.find((m) => m.id === raw!.roles!.owner);
    if (lead?.pub && typeof lead.pub.x === "string" && typeof lead.pub.y === "string") pinLeader(g.code, raw.roles.owner, lead.pub.x, lead.pub.y);
  }
  lastViews.set(g.code, view);
  viewSubs.forEach((l) => l());
  return view;
}

/*
 * The last view of each group loaded on this page (by any of the loads that already happen: startGroups' refresh, the
 * Study groups panel), kept in memory only, so Home's group card can say "2 read today" without a request of its own.
 */
const lastViews = new Map<string, GroupView>();
const viewSubs = new Set<() => void>();
export function useLastGroupView(code: string): GroupView | null {
  return useSyncExternalStore(
    (l) => {
      viewSubs.add(l);
      return () => viewSubs.delete(l);
    },
    () => lastViews.get(code) ?? null,
    () => null,
  );
}
/** How many members' cards say they read today (their card written today, with reading or listening minutes). */
export const readToday = (view: GroupView, now = Date.now()) => view.members.filter((m) => (m.todayMins ?? 0) > 0 && dayKey(m.at) === dayKey(now)).length;

/** Change the group's name or shared book. */
export async function updateMeta(g: MyGroup, meta: GroupMeta, etag: string | null) {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}`, {
    method: "PUT",
    headers: { "content-type": "application/octet-stream", "x-member-key": g.secret, ...(etag ? { "if-match": etag } : { "if-none-match": "*" }) },
    body: (await seal(k.key, meta)) as BodyInit,
  });
  if (res.status === 412) throw new Error("Someone else just changed the group. Try again.");
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn’t save.");
  if (meta.name !== g.name) saveGroups(getGroups().map((x) => (x.code === g.code ? { ...x, name: meta.name } : x)));
}

/** A roles action (claim, mod, unmod, owner, takeover; remove, unremove: Dec 23): see src/lib/group-server.ts. Throws the server's message. */
export type RoleAction = "claim" | "mod" | "unmod" | "owner" | "takeover" | "remove" | "unremove";
export async function groupRole(g: MyGroup, action: RoleAction, target?: string): Promise<Roles> {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/roles`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-member-key": g.secret },
    body: JSON.stringify({ action, ...(target ? { target } : {}) }),
  });
  const j = (await res.json().catch(() => null)) as { roles?: Roles; error?: string } | null;
  if (!res.ok || !j?.roles) throw new Error(j?.error ?? "Couldn’t change that.");
  return j.roles;
}

/** What I may do in a group: run it (owner, moderator), and whether I'm next in line to take it over (the same rule
 * as the server's takeover, rolesAction in src/lib/group-server.ts). `ownerLeft`: the owner isn't in the group. */
export function myRole(view: GroupView) {
  const r = view.roles;
  const AWAY = 30 * 86_400_000;
  const now = Date.now();
  const active = (id: string) => (view.members.find((m) => m.id === id)?.seen ?? 0) > now - AWAY;
  const owner = !!r && r.owner === view.me;
  const mod = !!r && view.me in r.mods;
  let takeover = false;
  if (r && !owner && !active(r.owner)) {
    const mods = Object.entries(r.mods).filter(([id]) => active(id)).sort((x, y) => x[1] - y[1]);
    const members = view.members.filter((m) => active(m.id) && m.id !== r.owner).sort((x, y) => (r.joined[x.id] ?? now) - (r.joined[y.id] ?? now));
    takeover = (mods.length ? mods[0][0] : members[0]?.id) === view.me;
  }
  return { owner, mod, runs: owner || mod, takeover, unclaimed: !r, ownerLeft: !!r && !view.members.some((m) => m.id === r.owner) };
}
export const roleOf = (r: Roles | null, id: string) => (r?.owner === id ? "Group leader" : r && id in r.mods ? "Co-leader" : null);

const secret = () => hex(crypto.getRandomValues(new Uint8Array(24)).buffer);

/** `open` (Dec 22): made to be listed in the directory, so it starts sharing nothing to compare (share-defaults.ts). */
export async function createGroup(name: string, me: string, book: GroupMeta["book"], open = false): Promise<MyGroup> {
  const g: MyGroup = { code: newCode(), name: name.trim().slice(0, 60) || "Study group", me: me.trim().slice(0, 40) || "Me", secret: secret(), share: open ? openShare() : familyShare(), joined: Date.now() };
  const meta: GroupMeta = { name: g.name, book: book ?? null, created: Date.now() };
  await updateMeta(g, meta, null);
  await publish(g, meta);
  // (the maker is the owner; once more after a moment if the first try fails)
  await groupRole(g, "claim").catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => groupRole(g, "claim")).catch(() => {}));
  saveGroups([...getGroups(), g]);
  return g;
}

/** Join with a code or invite link. Returns an error message, or null. `open` (Dec 22): joined from the directory. */
export async function joinGroup(input: string, me: string, open = false): Promise<string | null> {
  const code = normalizeCode(input.replace(/^.*[#&]group=/, ""));
  if (!code) return "That doesn’t look like a group code.";
  if (getGroups().some((g) => g.code === code)) return "You’re already in this group.";
  const g: MyGroup = { code, name: "Study group", me: me.trim().slice(0, 40) || "Me", secret: secret(), share: open ? openShare() : familyShare(), joined: Date.now() };
  try {
    const view = await loadGroup(g, { publishFirst: false });
    if (!view.meta) return "That code didn’t unlock a group. Check it and try again.";
    g.name = view.meta.name;
    await publish(g, view.meta);
  } catch (e) {
    return (e as Error).message === "This group no longer exists." ? "No group was found for that code." : (e as Error).message;
  }
  saveGroups([...getGroups(), g]);
  return null;
}

/** Remove my card from the group, then forget the group here. Throws (and keeps the group) if the card couldn't be removed. */
export async function leaveGroup(g: MyGroup) {
  const k = await keysAlways(g.code);
  const res = await fetch(`/api/group/${k.id}/${await memberId(g.secret)}`, { method: "DELETE", headers: { "x-member-key": g.secret } }).catch(() => null);
  if (!res || !(res.ok || res.status === 404)) throw new Error(navigator.onLine ? "Couldn’t leave the group right now. Try again." : "You’re offline. Try again when you’re back online.");
  saveGroups(getGroups().filter((x) => x.code !== g.code));
  clearGroupSafety(g.code); // (Dec 22) its mutes and hidden messages go too
  clearRemovedNames(g.code); // (Dec 23) and the names of anyone I removed from it
  forgetMoveRecord(g.code); // (Dec 24, review) and this device's record of a move from it, if any
}

export function updateMyGroup(code: string, patch: Partial<Pick<MyGroup, "me" | "share" | "dh" | "noWhispers">>) {
  saveGroups(getGroups().map((x) => (x.code === code ? { ...x, ...patch } : x)));
}

/**
 * (Dec 22) This group turned out to be open (in the directory): if I never chose what to share, my streak, time and
 * scorecard stop being shared here (the book's progress stays) and a one-time note says why. True when it changed.
 */
export function quietOpenGroup(code: string): boolean {
  const g = getGroups().find((x) => x.code === code);
  const next = g ? quietForOpen(g.share) : null;
  if (!g || !next) return false;
  updateMyGroup(code, { share: next });
  return true;
}

export const inviteLink = (g: MyGroup) => `${location.origin}/#group=${g.code}`;
export const bookLabel = (b: GroupMeta["book"]) => (b ? (findBook(b.work, b.book)?.name ?? b.book) : null);

/* ---- The reading list (hub a92da77c): add, switch, finish; nothing is replaced by accident ---- */

/** Books the group finished while I was in it, kept on this device for the "Finished together" badges. */
const FINISHED = "va-group-finished:v1";
function noteFinished(g: MyGroup, meta: GroupMeta) {
  try {
    const have = new Set<string>(JSON.parse(localStorage.getItem(FINISHED) ?? "[]"));
    const before = have.size;
    for (const x of Array.isArray(meta.list) ? meta.list : [])
      if (x && typeof x.done === "number" && x.done >= (g.joined || 0)) have.add(`${g.code}:${x.work}/${x.book}:${x.done}`);
    if (have.size !== before) {
      localStorage.setItem(FINISHED, JSON.stringify([...have]));
      window.dispatchEvent(new Event("va-progress")); // (the badges look again)
    }
  } catch {
    /* fine without */
  }
}
const same = (a: GroupBook | null | undefined, b: GroupBook | null | undefined) => !!a && !!b && a.work === b.work && a.book === b.book;
const cleanList = (meta: GroupMeta) =>
  (Array.isArray(meta.list) ? meta.list : []).filter((x) => x && typeof x.work === "string" && typeof x.book === "string").slice(-50); // (the newest 50)

/** The group's books: now, up next (in order) and finished (newest first). */
export function readingList(meta: GroupMeta | null) {
  if (!meta) return { now: null, next: [] as GroupBook[], finished: [] as (GroupBook & { done: number })[] };
  const list = cleanList(meta);
  return {
    now: meta.book ?? null,
    next: list.filter((x) => !x.done && !same(x, meta.book)),
    finished: list.filter((x): x is GroupBook & { done: number } => typeof x.done === "number").sort((a, b) => b.done - a.done),
  };
}
/** Put a book on the list, after the others (not if it's the current one or already waiting). */
export function withAdded(meta: GroupMeta, b: GroupBook): GroupMeta {
  const list = cleanList(meta);
  if (same(meta.book, b) || list.some((x) => !x.done && same(x, b))) return meta;
  return { ...meta, list: [...list, { work: b.work, book: b.book }] };
}
/** Make a book the current one; the one it replaces goes to the top of Up next. */
export function withCurrent(meta: GroupMeta, b: GroupBook): GroupMeta {
  const list = cleanList(meta).filter((x) => x.done || !same(x, b));
  const was = meta.book;
  return { ...meta, book: { work: b.work, book: b.book }, list: was && !same(was, b) ? [{ work: was.work, book: was.book }, ...list] : list };
}
/** Take a book off Up next. */
export function withRemoved(meta: GroupMeta, b: GroupBook): GroupMeta {
  return { ...meta, list: cleanList(meta).filter((x) => x.done || !same(x, b)) };
}
/** The current book is finished together: into Finished, and the first of Up next (if any) becomes current. */
export function withFinished(meta: GroupMeta): GroupMeta {
  if (!meta.book) return meta;
  const list = cleanList(meta);
  const next = list.find((x) => !x.done && !same(x, meta.book));
  return {
    ...meta,
    book: next ? { work: next.work, book: next.book } : null,
    list: [...list.filter((x) => !(next && !x.done && same(x, next))), { work: meta.book.work, book: meta.book.book, done: Date.now() }],
  };
}

/** Keep my cards fresh while reading (every 5 minutes, and when leaving the page). */
let started = false;
export function startGroups() {
  if (started || typeof window === "undefined") return;
  started = true;
  const refresh = () => {
    // (Dec 23, step 2) a group that moved to a new code: follow it, if this device was handed the code
    for (const g of getGroups()) void loadGroup(g).then((v) => (v.moved && !v.removed ? followMove(g, v) : null)).catch(() => null);
  };
  // (Dec 22) before the first background update: a group sharing progress that I never chose and that is (or was) in
  // the directory shares nothing to compare from now on (quietOpenGroup), so the card published next is the quiet one
  const quietOpen = async () => {
    for (const g of getGroups()) {
      if (g.share.chosen || !g.share.progress) continue;
      let open = openHere(g.code) || listedHere(g.code) || openKnown(g.code);
      if (open === null) {
        // (asked once, then remembered: a private group isn't asked again for a week)
        const st = await getListing(g).catch(() => null);
        if (st) noteOpenKnown(g.code, !!st.listing);
        open = !!st?.listing;
      }
      if (open) quietOpenGroup(g.code);
    }
  };
  if (getGroups().length) setTimeout(() => void quietOpen().catch(() => null).then(refresh), 8000);
  setInterval(() => document.visibilityState === "visible" && getGroups().length && refresh(), 5 * 60_000);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && getGroups().length && refresh());
}

/** An invite link was opened (#group=CODE): returns the code to offer joining. */
export function pendingInvite(): string | null {
  const m = /[#&]group=([0-9A-Za-z-]+)/.exec(location.hash);
  return m ? normalizeCode(m[1]) : null;
}

/* ---- The open groups directory (Social phase 1, hub 8b52699996be4a81; rules in src/lib/open-groups.ts) ---- */

export type ListingState = { listing: OwnListing | null; role: "owner" | "mod" | "member"; members: number; chat: boolean; allowExisting: boolean };
const errorOf = async (res: Response, fallback: string) => ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? fallback;

/** Whether this group is in the directory (anyone in the group may ask). Private mode pauses it, like every group request. */
export async function getListing(g: MyGroup): Promise<ListingState> {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/listing`, { cache: "no-store", headers: { "x-member-key": g.secret } });
  if (!res.ok) throw new Error(await errorOf(res, "Couldn’t check the directory."));
  return (await res.json()) as ListingState;
}

/** The leader lists the group (or updates its listing). The code goes with it: the server checks it's this group's. */
export async function saveListing(g: MyGroup, input: ListingInput): Promise<OwnListing> {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/listing`, {
    method: "PUT",
    headers: { "content-type": "application/json", "x-member-key": g.secret },
    body: JSON.stringify({ code: g.code, ...input }),
  });
  const j = (await res.json().catch(() => null)) as { listing?: OwnListing; error?: string } | null;
  if (!res.ok || !j?.listing) throw Object.assign(new Error(j?.error ?? "Couldn’t save the listing."), { status: res.status });
  noteListedHere(g.code);
  return j.listing;
}

/** The leader or a co-leader takes the group out of the directory. */
export async function unlistGroup(g: MyGroup) {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/listing`, { method: "DELETE", headers: { "x-member-key": g.secret } });
  if (!res.ok) throw new Error(await errorOf(res, "Couldn’t take the group out of the directory."));
}

/** The directory (browsing sends nothing about the reader, so it works in Private mode too; joining doesn't). */
export async function openListings(query: string): Promise<PublicListing[]> {
  const res = await fetch(`/api/groups/open${query ? `?${query}` : ""}`);
  if (!res.ok) throw new Error(await errorOf(res, "Couldn’t load the open groups."));
  return ((await res.json()) as { listings: PublicListing[] }).listings;
}

/** Join a group from the directory: ask for its code, then join as with any code. An error message, or null. */
export async function joinListed(lid: string, me: string): Promise<{ error: string | null; code?: string }> {
  if (isPrivate()) return { error: new PrivateModeError("Joining a group").message };
  const res = await fetch(`/api/groups/open/${lid}/join`, { method: "POST" }).catch(() => null);
  if (!res) return { error: "You’re offline. Try again when you’re back online." };
  const j = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
  if (!res.ok || !j?.code) return { error: j?.error ?? "Couldn’t join the group." };
  const code = normalizeCode(j.code);
  if (!code) return { error: "Couldn’t join the group." };
  noteOpenHere(code); // (Dec 22) an open group: its chat shows the norms at once, before the listing check answers
  if (getGroups().some((x) => x.code === code)) return { error: null, code }; // (already in it: just open it)
  const err = await joinGroup(code, me, true);
  return err ? { error: err } : { error: null, code };
}

/** Report a listing to the team (the reply is the same whatever happens). */
export async function reportListing(lid: string, report: { reason: string; note: string; website: string; openMs: number }) {
  if (isPrivate()) throw new PrivateModeError("Reporting a group");
  const res = await fetch(`/api/groups/open/${lid}/report`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(report) });
  if (!res.ok) throw new Error("Couldn’t send the report. Try again.");
}

/**
 * Report one chat message to the team (Dec 22, safety in groups; the body comes from buildMessageReport in
 * src/lib/group-safety.ts). The member key proves I'm in the group; it isn't stored. Throws the server's message
 * (too many reports, the message is gone…) so the dialog never thanks for a report that wasn't kept. Private mode
 * pauses it, like every group request.
 */
export async function reportChatMessage(g: MyGroup, report: MessageReport) {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/chat/report`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-member-key": g.secret },
    body: JSON.stringify(report),
  }).catch(() => null);
  if (!res) throw new Error(navigator.onLine ? "Couldn’t send the report. Try again." : "You’re offline. Try again when you’re back online.");
  // (Fable, Dec 22: a member hears the truth, e.g. too many reports, or the message is gone)
  if (!res.ok) throw new Error(await errorOf(res, "Couldn’t send the report. Try again."));
  // kept (stored: true), or this member's earlier report of it (stored: false): anything else wasn't kept
  const j = (await res.json().catch(() => null)) as { ok?: boolean; stored?: boolean } | null;
  if (j?.ok !== true || typeof j.stored !== "boolean") throw new Error("Couldn’t send the report. Try again.");
}

/** (Dec 22) Groups known here to be open (joined from the directory): the chat shows the group norms. */
const OPEN_HERE = "va-group-open-here:v1";
export function openHere(code: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(OPEN_HERE) ?? "[]") as string[]).includes(code);
  } catch {
    return false;
  }
}
function noteOpenHere(code: string) {
  try {
    const all = JSON.parse(localStorage.getItem(OPEN_HERE) ?? "[]") as string[];
    if (!all.includes(code)) localStorage.setItem(OPEN_HERE, JSON.stringify([...all, code].slice(-100)));
  } catch {
    /* fine without: the listing check still finds it */
  }
}

/**
 * (Dec 22) Whether a group is open (in the directory, or was), as last asked: { code: [open, when] }. Open is kept for
 * good; "not open" for a week (a private group can be listed later), so private groups aren't asked on every start.
 * Null: not known (or too old).
 */
const OPEN_KNOWN = "va-group-open-known:v1";
const OPEN_RECHECK = 7 * 86_400_000;
export function openKnown(code: string, now = Date.now()): boolean | null {
  try {
    const x = (JSON.parse(localStorage.getItem(OPEN_KNOWN) ?? "{}") as Record<string, [boolean, number]>)[code];
    if (!Array.isArray(x) || typeof x[0] !== "boolean" || typeof x[1] !== "number") return null;
    return x[0] || now - x[1] < OPEN_RECHECK ? x[0] : null;
  } catch {
    return null;
  }
}
export function noteOpenKnown(code: string, open: boolean, now = Date.now()) {
  try {
    const all = JSON.parse(localStorage.getItem(OPEN_KNOWN) ?? "{}") as Record<string, [boolean, number]>;
    all[code] = [open, now];
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - 100))) delete all[k];
    localStorage.setItem(OPEN_KNOWN, JSON.stringify(all));
  } catch {
    /* fine without: asked again next time */
  }
}

/** Groups this device listed (so a new leader after a hand-over is asked to look at the group's listing once). */
const LISTED = "va-group-listed:v1";
export function listedHere(code: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(LISTED) ?? "[]") as string[]).includes(code);
  } catch {
    return false;
  }
}
export function noteListedHere(code: string) {
  try {
    const all = JSON.parse(localStorage.getItem(LISTED) ?? "[]") as string[];
    if (!all.includes(code)) localStorage.setItem(LISTED, JSON.stringify([...all, code].slice(-100)));
  } catch {
    /* fine without */
  }
}

/* ---- Moving a group to a new code (Dec 23, docs/group-member-removal-plan.md step 2; src/lib/group-move.ts) ---- */

/** The leader's whisper key per group, as this device first saw it on the leader's card: { code: { id, x, y } }. */
const LEADER_KEYS = "va-group-leader-key:v1";
type Pin = { id: string; x: string; y: string };
function readPins(): Record<string, Pin> {
  try {
    const v = JSON.parse(localStorage.getItem(LEADER_KEYS) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, Pin>) : {};
  } catch {
    return {};
  }
}
export function pinnedLeader(code: string): Pin | null {
  const p = readPins()[code];
  return p && typeof p.id === "string" && typeof p.x === "string" && typeof p.y === "string" ? p : null;
}
/** Kept once per leader: a new leader (a hand-over) is pinned afresh; the same leader's key isn't replaced. */
function pinLeader(code: string, id: string, x: string, y: string) {
  const had = pinnedLeader(code);
  if (had && had.id === id) return;
  try {
    const all = readPins();
    all[code] = { id, x, y };
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - 100))) delete all[k];
    localStorage.setItem(LEADER_KEYS, JSON.stringify(all));
  } catch {
    /* fine without: the hand-off is then checked without the pin */
  }
}

/** This device's whisper key pair for a group, made now if it has none (as the chat does: src/lib/group-chat.ts). */
async function ensureDh(code: string): Promise<MyGroup | null> {
  const g = getGroups().find((x) => x.code === code);
  if (!g || g.dh) return g ?? null;
  const pair = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"])) as CryptoKeyPair;
  const dh = { pub: await crypto.subtle.exportKey("jwk", pair.publicKey), priv: await crypto.subtle.exportKey("jwk", pair.privateKey) };
  if (getGroups().find((x) => x.code === code)?.dh) return getGroups().find((x) => x.code === code)!; // (made meanwhile: keep the first)
  updateMyGroup(code, { dh });
  return getGroups().find((x) => x.code === code) ?? null;
}

/** Put the moved group in the old one's place (or, when it's here already, just take the old one off). */
function replaceGroup(oldCode: string, g2: MyGroup) {
  const list = getGroups();
  if (list.some((x) => x.code === g2.code)) saveGroups(list.filter((x) => x.code !== oldCode));
  else saveGroups(list.map((x) => (x.code === oldCode ? g2 : x)));
}

/** What the leader is told after a move: who was handed the new code, who needs a new invite. */
/** `listing`: what became of its open groups listing (src/lib/group-listing-follow.ts). */
export type MoveResult = { code: string; handed: string[]; needInvite: string[]; listing: ListingFollow };
const moveNotes = new Map<string, MoveResult>();
/** The move's result, for the new group's card (the old card is gone by then), until the leader taps OK (this page view). */
export const peekMoveNote = (code: string): MoveResult | null => moveNotes.get(code) ?? null;
export const dismissMoveNote = (code: string) => void moveNotes.delete(code);

/** Where the leader's own move record lives (src/lib/group-listing-follow.ts MoveRecord); null when storage is off. */
const recordStore = (): Pick<Storage, "getItem" | "setItem"> | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

/**
 * The leader moves the group to a new code. `view`: the group as the server has it now; `confirmed`: the member ids the
 * leader saw when they said yes (Fable, Dec 23: only they are handed the code; anyone who joined since needs a new
 * invite). Each is handed it sealed for them; people with no whisper key need a new invite. The group's details (name,
 * readings, focus, the leader's line) go with it; the chat starts empty. Throws a plain sentence.
 * `keepListed` (Dec 24, review): the leader's choice in the confirm for a group in the open directory. True: the
 * listing follows to the new code (so anyone, someone removed included, can join from there); false: it's taken out.
 */
export async function moveGroup(g0: MyGroup, view: GroupView, confirmed: string[], keepListed: boolean): Promise<MoveResult> {
  const problem = moveProblem(view.roles, view.me);
  if (problem) throw new Error(problem);
  if (!view.meta) throw new Error("Couldn’t read the group’s details. Refresh and try again.");
  const g = await ensureDh(g0.code);
  if (!g?.dh) throw new Error("This group isn’t on your list any more.");
  const k1 = await keysFor(g.code);
  const now = Date.now();
  const code2 = newCode();
  const k2 = await keysFor(code2);
  const g2: MyGroup = { ...g, code: code2, secret: await moveSecret(g.secret, code2), prev: { code: g.code, secret: g.secret, at: now } };
  const meta2: GroupMeta = { ...view.meta, movedAt: now };
  await updateMeta(g2, meta2, null);
  await publish(g2, meta2);
  const { moving, later } = splitMoving(view.members, confirmed, view.roles?.removed);
  const sealed = await sealHandoff({ gid: k1.id, oldKey: k1.key, me: view.me, dh: g.dh, code2, members: moving.map((m) => ({ id: m.id, pub: m.pub })), at: now });
  const name = (id: string) => moving.find((m) => m.id === id)?.name ?? "Someone";
  const handed = Object.keys(sealed.to).filter((id) => id !== view.me).map(name);
  const needInvite = [...sealed.missing.map(name), ...later.map((m) => m.name)];
  // (Dec 24, review) kept before sending: if the move stands but its reply is lost, this device follows the hand-off
  // later (followMove) and uses it to follow the listing as chosen and show who needs a new invite
  const store = recordStore();
  if (store) saveMoveRecord(store, g.code, { code: code2, keep: keepListed, handed, needInvite, at: now });
  const res = await fetch(`/api/group/${k1.id}/roles`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-member-key": g.secret, "x-new-member-key": g2.secret },
    body: JSON.stringify({ action: "move", to: k2.id, lead: sealed.lead, entries: sealed.to }),
  }).catch(() => null);
  if (!res) throw new Error(navigator.onLine ? "Couldn’t move the group right now. Try again." : "You’re offline. Try again when you’re back online.");
  if (!res.ok) {
    // (Dec 24, review) a definite no: the move didn't stand, so the record has nothing to follow
    if (store) takeMoveRecord(store, g.code);
    throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Couldn’t move the group.");
  }
  // (Dec 23, step 4) the group's listing follows it to the new code, only now the move stands (so a failed move leaves
  // it listed under the old code), or (Dec 24, review) comes out of the directory, as the leader chose. If it can't
  // follow, the old one is taken out, as before (Fable, Dec 23). An old listing nothing moved or took out hands out no
  // code, and from an hour after the move it's dropped the first time someone tries to join from it or the directory
  // refreshes it (joinOpen, listOpen)
  if (store) takeMoveRecord(store, g.code);
  const follow = await followLeaderListing(g, g2, k1.id, k2.id, keepListed);
  const result: MoveResult = { code: code2, handed, needInvite, listing: follow };
  moveNotes.set(code2, result);
  replaceGroup(g.code, g2);
  clearRemovedNames(g.code);
  return result;
}

/** (Dec 24, review) Forget this device's record of a move from an old code (the group left, or the move refused). */
function forgetMoveRecord(oldCode: string) {
  const store = recordStore();
  if (store) takeMoveRecord(store, oldCode);
}

/** This device's record of its own move from an old code, taken (it's used once). */
function recordFor(oldCode: string) {
  const store = recordStore();
  return store ? takeMoveRecord(store, oldCode) : null;
}

/** The listing's follow on the leader's device (after moveGroup, or after followMove when the reply was lost). */
async function followLeaderListing(g: MyGroup, g2: MyGroup, oldGid: string, newGid: string, keep: boolean): Promise<ListingFollow> {
  const follow = await followListing({ fetch: (u, i) => fetch(u, i), oldGid, newGid, oldSecret: g.secret, newSecret: g2.secret, oldCode: g.code, newCode: g2.code, keep }).catch(
    (): ListingFollow => "unknown",
  );
  if (follow === "relisted") {
    noteListedHere(g2.code);
    noteOpenKnown(g2.code, true);
  }
  return follow;
}

const following = new Map<string, Promise<{ ok: true; code: string } | { ok: false; error: string }>>();
/**
 * A member's app found its group moved: open this device's entry in the hand-off (checked as group-move.ts says), join
 * the new code with the same name, share choices and whisper keys (a new secret, the same on each of my devices), get
 * back a co-leader place, and put the new group in the old one's place. Sync carries it to my other devices.
 */
export function followMove(g: MyGroup, view: GroupView): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  let p = following.get(g.code);
  if (p) return p;
  p = (async () => {
    try {
      if (!view.moved || view.removed || !view.roles) return { ok: false as const, error: MOVED_TEXT };
      if (!getGroups().some((x) => x.code === g.code)) return { ok: false as const, error: MOVED_TEXT }; // (followed already)
      const k1 = await keysFor(g.code);
      const res = await fetch(`/api/group/${k1.id}/moved`, { cache: "no-store", headers: { "x-member-key": g.secret } }).catch(() => null);
      if (!res) return { ok: false as const, error: "This group moved to a new code. You’re offline, so the app will try again later." };
      if (!res.ok) return { ok: false as const, error: ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? MOVED_TEXT };
      const h = (await res.json()) as Handoff;
      const got = await openHandoff({ h, gid: k1.id, oldCode: g.code, oldKey: k1.key, me: view.me, dh: g.dh, owner: view.roles.owner, pinned: pinnedLeader(g.code) });
      if ("error" in got) return { ok: false as const, error: got.error };
      // the new group: it says it came from here, and its details open with the new key
      const k2 = await keysFor(got.code);
      const r2 = await fetch(`/api/group/${k2.id}`, { cache: "no-store" }).catch(() => null);
      const j2 = r2?.ok ? ((await r2.json()) as { meta: { data: string } | null; roles?: Roles | null }) : null;
      const meta2 = j2?.meta ? await open<GroupMeta>(k2.key, fromBase64(j2.meta.data)).catch(() => null) : null;
      if (!j2 || j2.roles?.from !== k1.id || !meta2) return { ok: false as const, error: "The new group couldn’t be opened yet. The app will try again later." };
      const g2: MyGroup = { ...g, code: got.code, name: meta2.name || g.name, secret: await moveSecret(g.secret, got.code), prev: { code: g.code, secret: g.secret, at: got.at } };
      if (!getGroups().some((x) => x.code === got.code)) {
        const pub = await publish(g2, meta2);
        if (pub === "removed") return { ok: false as const, error: "You were removed from the new group." };
        // a co-leader gets their place back (and everyone their join time); fine without
        await fetch(`/api/group/${k2.id}/roles`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-member-key": g2.secret, "x-old-member-key": g.secret },
          body: JSON.stringify({ action: "carry" }),
        }).catch(() => null);
      }
      // (Dec 24, review) the leader's own move whose reply was lost: the listing follows now (as the leader chose, when
      // this device made the move), and the note shows who was handed the code and who needs a new invite
      const plan = leaderFollowPlan(recordFor(g.code), got.code, view.roles.owner === view.me);
      if (plan.follow) {
        const listing = await followLeaderListing(g, g2, k1.id, k2.id, plan.keep);
        if (plan.note) moveNotes.set(got.code, { code: got.code, ...plan.note, listing });
        clearRemovedNames(g.code);
      }
      replaceGroup(g.code, g2);
      return { ok: true as const, code: got.code };
    } catch (e) {
      // (Fable, Dec 23) the app's Private mode, or a browser that won't let it keep anything: say how to fix it;
      // anything else (a full group, a network error): a plain note and the invite link as the way round it
      if (e instanceof PrivateModeError) return { ok: false as const, error: "Turn off Private mode, then open the group again." };
      const n = (e as { name?: string }).name;
      if (n === "QuotaExceededError" || n === "SecurityError") return { ok: false as const, error: "Turn off private browsing, then open the group again." };
      return { ok: false as const, error: `${(e as Error).message || "The app couldn’t move you to the new code."} Ask the group leader for the new invite link.` };
    }
  })().finally(() => following.delete(g.code));
  following.set(g.code, p);
  return p;
}
