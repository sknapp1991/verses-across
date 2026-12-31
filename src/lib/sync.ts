"use client";
/**
 * Sync codes: keep notes, highlights, favorites, progress, goals, plans and settings the same on every
 * device that has the same code. No account: the code is the key. Everything is encrypted on the
 * device (secret-code.ts) before upload; the server stores bytes it can't read.
 *
 * Merging: study items by newest change (deletions are remembered for 90 days); reading activity per
 * device (each device only adds to its own, so totals never double; the device id outlives turning sync
 * off and on); goals, plans and settings entry by entry (each goal, each plan, each setting), the most
 * recently changed one winning, with removals remembered, so changes on two devices don't undo each other.
 * Articles (read ticks, saved items, reflection answers) and study groups go the same way, entry by entry (my brother's
 * ticket 2d90a8f3, Nov 25). A group joined from two browsers is one member after syncing: the identity holding a role
 * (owner, then mod), else the one that joined first, is kept everywhere, and the other's card is taken out of the group.
 * Highlights and notes in the articles' text go in an area of their own ("marks", Dec 3), so a client from before
 * them never sees, and never takes back, any of them; each keeps its own time.
 * The study lab's earned badges and badges the team gave (issued tokens) go entry by entry too ("lab", "badges"; Nov 26).
 * Garland's design (garland.ts, va-garland:v1) is one entry, the newest whole design winning ("garland"; Nov 28).
 * Garland's finds (finds.ts, va-finds:v1) go entry by entry, one per find kept ("finds"; Nov 29). Finds are never
 * taken back, so a find kept on any device ends up kept on all of them.
 * Depth for experience (depth.ts, va-depth:v1; Dec 23) goes one entry per kind, each a list of keys joined on every
 * device ("depth", sync-merge.ts unionEntries): nothing is ever taken back, so a device never counts less than another.
 * (Dec 23, user test D1/D2) The reader's own plans, made with the helper (plans.ts, va-plans-custom:v1), go entry by
 * entry, one per plan ("custom"; only their start was synced before, so they were missing on the other device). The
 * last place read, one per site (last-place.ts, "place"), carries its own time: the newer place wins, nothing is ever
 * taken back. Both are areas of their own, so an older client passes them through untouched (withUnknownAreas).
 */
import { useSyncExternalStore } from "react";
import { getActivity, getOtherActivity, getOwnActivity, setOtherActivity, type Activity } from "./activity";
import { noteRepair, studyDaysOf } from "./streak-care";
import { cleanRestDays, isStreakView } from "./streak-view";
import { cleanLetterSpacing, cleanWordSpacing, SPACING_KEYS, SPACING_OFF_JSON } from "./text-spacing";
import { getGoals, setGoals, type Goal } from "./goals";
import { getCustomPlans, getStartedPlans, setCustomPlansFromSync, setStartedPlans } from "./plans";
import { PLACE_AREA, placeTime, readPlaces, setPlacesFromSync } from "./last-place";
import { savePosition } from "./reading-position";
import { deriveKeys, newCode, normalizeCode, open, seal, type CodeKeys } from "./secret-code";
import { cleanCanon, getSettings, SYNCED_SETTINGS, updateSettings, type Settings } from "./settings";
import { cleanChoice, cleanOn, incomingOff, migrateOff } from "./my-scriptures";
import { onLocalChange, stampOf } from "./stamps";
import { mergeEntries, noteTime, resolveByOwnTime, restoreDropped, unionEntries, withoutUnsentEmpty, TOMBSTONE_DAYS, withUnknownAreas, type Entries, restoreRestDays, withoutUnsentRestDays } from "./sync-merge";
import { DEPTH_KINDS, keepDepth, MAX_PER_KIND, setDepthFromSync, type DepthKind } from "./depth";
import { allItems, getDeleted, mergeFromSync, onStudyChange, type StudyItem } from "./study";
import { toast } from "./ui-store";
import { isPrivate, PrivateModeError } from "./privacy";
import { dropIdentity, flushDrops, getGroups, pickIdentity, setGroupsFromSync, type MyGroup } from "./groups";
import { readEarned, setEarnedFromSync } from "./lab-badges";
import { savedBadges, setBadgesFromSync, tokenId } from "./issued-badges";

type Payload = {
  v: 1;
  at: number;
  items: StudyItem[];
  deleted: Record<string, number>;
  activity: Record<string, Activity>;
  goals: { at: number; list: Goal[] };
  plans: { at: number; data: Record<string, { start: number }> };
  settings: { at: number; data: Partial<Settings> };
  devices: Record<string, { name: string; seen: number }>;
  /** Entry-by-entry versions of goals, plans and settings (newer clients); the blobs above stay for older ones. */
  entries?: Partial<Record<Area, Entries>>;
};

/** lab: the study lab's earned badges (badge id -> day earned); badges: issued badge tokens, by badge id (Nov 26). */
/** custom: the reader's own plans, by id; place: the last place read, by site (Dec 23). */
type Area = "goals" | "plans" | "settings" | "articles" | "marks" | "groups" | "lab" | "badges" | "garland" | "finds" | "depth" | "custom" | "place";
const AREAS: Area[] = ["goals", "plans", "settings", "articles", "marks", "groups", "lab", "badges", "garland", "finds", "depth", "custom", "place"];
/** Garland's storage (garland.ts; read here directly so its code stays out of this bundle). */
const GARLAND = { key: "va-garland:v1", event: "va-garland" } as const;
/** Garland's finds (finds.ts): `found` is find id -> when it was found; the rest of the object stays on this device. */
const FINDS = { key: "va-finds:v1", event: "va-finds" } as const;
const FINDS_DAY = "@day";
/** Articles' storage on the device (article-study.ts, article-reader.tsx): what's saved, read, answered and highlighted. */
const ART = { saved: "va-article-saved:v1", read: "va-article-read:v1", answers: "va-article-answers:v1", marks: "va-article-marks:v1", rereads: "va-article-rereads:v1" } as const;
const readJson = <T,>(key: string, empty: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? empty;
  } catch {
    return empty;
  }
};

type Saved = { code: string; device: string; etag: string | null; last: number };
export type SyncState = {
  on: boolean;
  code: string | null;
  status: "off" | "syncing" | "ok" | "error";
  last: number;
  error: string | null;
  devices: number;
  /** A sync link was opened: the code waiting for the person to confirm. */
  pending: string | null;
};

const KEY = "va-sync:v1";
const ENTRIES_KEY = "va-sync-entries:v1";
const DEVICE_KEY = "va-sync-device:v1";
let state: SyncState = { on: false, code: null, status: "off", last: 0, error: null, devices: 0, pending: null };
const OFF = state;
const subs = new Set<() => void>();
const set = (p: Partial<SyncState>) => {
  state = { ...state, ...p };
  subs.forEach((l) => l());
};
export function useSync() {
  return useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => state,
    () => OFF,
  );
}

function readSaved(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    return s?.code ? s : null;
  } catch {
    return null;
  }
}
function writeSaved(s: Saved | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

/** This device's id in the synced reading activity. Kept when sync is turned off, so rejoining never counts its history twice. */
function deviceId(fallback?: string): string {
  try {
    const id = localStorage.getItem(DEVICE_KEY);
    if (id) return id;
    const fresh = fallback ?? crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, fresh);
    return fresh;
  } catch {
    return fallback ?? crypto.randomUUID();
  }
}

function readEntries(): Record<Area, Entries> {
  try {
    return { goals: {}, plans: {}, settings: {}, articles: {}, marks: {}, groups: {}, lab: {}, badges: {}, garland: {}, finds: {}, depth: {}, custom: {}, place: {}, ...(JSON.parse(localStorage.getItem(ENTRIES_KEY) ?? "{}") as Partial<Record<Area, Entries>>) };
  } catch {
    return { goals: {}, plans: {}, settings: {}, articles: {}, marks: {}, groups: {}, lab: {}, badges: {}, garland: {}, finds: {}, depth: {}, custom: {}, place: {} };
  }
}
function writeEntries(e: Record<Area, Entries>) {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(e));
  } catch {
    /* private mode */
  }
}

/** What this device has now, per area, as key -> JSON. */
function localValues(area: Area): Record<string, string> {
  const out: Record<string, string> = {};
  if (area === "goals") for (const g of getGoals()) out[g.id] = JSON.stringify(g);
  else if (area === "plans") for (const [id, p] of Object.entries(getStartedPlans())) out[id] = JSON.stringify(p);
  else if (area === "custom") for (const p of getCustomPlans()) out[p.id] = JSON.stringify(p);
  else if (area === PLACE_AREA) for (const [side, p] of Object.entries(readPlaces())) out[side] = JSON.stringify(p);
  else if (area === "articles") {
    // s:<id> a saved item · r:<slug>|<depth> the day it was marked read · a:<question key> a reflection answer
    for (const [id, ref] of Object.entries(readJson<Record<string, unknown>>(ART.saved, {}))) out[`s:${id}`] = JSON.stringify(ref);
    for (const [slug, depths] of Object.entries(readJson<Record<string, Record<string, string>>>(ART.read, {})))
      for (const [d, day] of Object.entries(depths ?? {})) if (day) out[`r:${slug}|${d}`] = JSON.stringify(day);
    for (const [k, v] of Object.entries(readJson<Record<string, string>>(ART.answers, {}))) if (v) out[`a:${k}`] = JSON.stringify(v);
    // h:<slug>|<depth> the earlier days it was read (hub 0a1e0aaf: read again)
    for (const [k, days] of Object.entries(readJson<Record<string, string[]>>(ART.rereads, {}))) if (Array.isArray(days) && days.length) out[`h:${k}`] = JSON.stringify(days);
  } else if (area === "marks")
    // each highlight or note in the articles' text, by its id
    for (const [id, m] of Object.entries(readJson<Record<string, unknown>>(ART.marks, {}))) out[id] = JSON.stringify(m);
  else if (area === "groups") for (const g of getGroups()) out[g.code] = JSON.stringify(g);
  else if (area === "lab") for (const [id, day] of Object.entries(readEarned())) out[id] = JSON.stringify(day);
  else if (area === "depth") {
    // each kind's keys, sorted (the same JSON for the same set on every device); the study pages' records folded in first
    const kept = keepDepth(getActivity());
    for (const k of DEPTH_KINDS) if (kept[k].length) out[k] = JSON.stringify([...kept[k]].sort());
  }
  else if (area === "garland") {
    const d = readJson<unknown>(GARLAND.key, null);
    if (d && typeof d === "object") out.design = JSON.stringify(d);
  } else if (area === "finds") {
    const f = readJson<{ found?: Record<string, unknown>; day?: unknown } | null>(FINDS.key, null);
    for (const [id, t] of Object.entries(f?.found ?? {})) if (typeof t === "number") out[id] = JSON.stringify(t);
    // the last day a world drop was found, so the one-a-day limit holds across devices
    if (typeof f?.day === "string") out[FINDS_DAY] = JSON.stringify(f.day);
  }
  else if (area === "badges")
    // each kept badge (token + its holder key; sync is end-to-end encrypted), kinds this app doesn't know included
    for (const kb of savedBadges()) {
      const id = tokenId(kb.t);
      if (id) out[id] = JSON.stringify(kb);
    }
  else for (const [k, v] of Object.entries(pickSettings(getSettings()))) out[k] = JSON.stringify(v ?? null);
  return out;
}

/** The articles' storage rebuilt from synced entries (then the bookcase, My Study and badges update). */
function applyArticles(live: [string, { at: number; v: string }][]) {
  const saved: Record<string, unknown> = {};
  const read: Record<string, Record<string, string>> = {};
  const answers: Record<string, string> = {};
  const rereads: Record<string, string[]> = {};
  for (const [k, e] of live) {
    const v = JSON.parse(e.v);
    if (k.startsWith("s:")) saved[k.slice(2)] = v;
    else if (k.startsWith("r:")) {
      const [slug, d] = [k.slice(2, k.lastIndexOf("|")), k.slice(k.lastIndexOf("|") + 1)];
      (read[slug] ??= {})[d] = v;
    } else if (k.startsWith("a:")) answers[k.slice(2)] = v;
    else if (k.startsWith("h:") && Array.isArray(v)) rereads[k.slice(2)] = [...new Set(v.filter((d: unknown): d is string => typeof d === "string"))].sort();
  }
  try {
    localStorage.setItem(ART.saved, JSON.stringify(saved));
    localStorage.setItem(ART.read, JSON.stringify(read));
    localStorage.setItem(ART.answers, JSON.stringify(answers));
    localStorage.setItem(ART.rereads, JSON.stringify(rereads));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event("va-article-study"));
  window.dispatchEvent(new Event("va-progress"));
}

/**
 * Before merging groups: a group this device is in under one identity and the synced copy under another (joined from
 * two browsers) keeps one identity, the same on every device: owner, then mod, then the first to join. The synced entry
 * is replaced by the kept one (stamped newer, so every device takes it) and the other card leaves the group.
 */
async function oneIdentityPerGroup(remote: Entries | null): Promise<Entries | null> {
  if (!remote) return remote;
  const out: Entries = { ...remote };
  const newest = Math.max(Date.now(), ...Object.values(remote).map((e) => e.at)) + 1;
  for (const mine of getGroups()) {
    const r = remote[mine.code];
    if (!r?.v) continue;
    const theirs = JSON.parse(r.v) as MyGroup;
    if (theirs.secret === mine.secret) continue;
    const pick = await pickIdentity(mine, theirs);
    if (pick === "gone") continue; // the group no longer exists: the synced copy stands, nothing to remove
    if (!pick) {
      delete out[mine.code]; // roles unreadable (offline?): keep this device's identity for now, decide next time
      continue;
    }
    out[mine.code] = { at: newest, v: JSON.stringify(pick.keep) };
    await dropIdentity(pick.drop).catch(() => null); // (kept in a retry list until the server confirms)
  }
  return out;
}

/** Older payloads only have whole blobs: read them as entries all stamped with the blob's time. */
function legacyEntries(remote: Payload, area: Area): Entries {
  const out: Entries = {};
  if (area === "articles" || area === "marks" || area === "groups" || area === "lab" || area === "badges" || area === "garland" || area === "finds" || area === "depth" || area === "custom" || area === PLACE_AREA) return out; // (not in older payloads)
  if (area === "goals") for (const g of remote.goals?.list ?? []) out[g.id] = { at: remote.goals.at, v: JSON.stringify(g) };
  else if (area === "plans") for (const [id, p] of Object.entries(remote.plans?.data ?? {})) out[id] = { at: remote.plans.at, v: JSON.stringify(p) };
  else for (const [k, v] of Object.entries(remote.settings?.data ?? {})) out[k] = { at: remote.settings.at, v: JSON.stringify(v ?? null) };
  return out;
}

/**
 * Merge one area entry by entry. Local changes since the last sync are stamped with the area's last
 * local change time; a removed entry becomes a removal marker. For each key the newer side wins
 * (on a tie, the synced copy). Applies the result here and returns it for upload.
 */
/** A highlight's own time (article-reading.ts ArticleMark.at), if it has one. */
function markTime(v: string): number | undefined {
  try {
    const at = (JSON.parse(v) as { at?: unknown }).at;
    return typeof at === "number" && Number.isFinite(at) ? at : undefined;
  } catch {
    return undefined;
  }
}

function mergeArea(area: Area, remote: Entries | null, known: Entries): Entries {
  // settings' addonsOn: an empty record never synced is a default, not sent (sync-merge.ts withoutUnsentEmpty); the same
  // for letter and word spacing left off (Dec 22), which older clients don't know either
  const now =
    area === "settings"
      ? withoutUnsentRestDays(withoutUnsentEmpty(withoutUnsentEmpty(localValues(area), known, ["addonsOn", "partsOff"]), known, SPACING_KEYS, SPACING_OFF_JSON), known)
      : localValues(area);
  // A device joining an existing code: its settings (mostly defaults) shouldn't override the synced ones.
  const joining = area === "settings" && remote !== null && !Object.keys(known).length;
  // (the last place: only each place's own time counts; the area's stamp, refreshed by a read on the other site, could
  // otherwise lift an older place of this site over a newer synced one, e.g. after sync is turned off and on)
  const stamp = joining || area === PLACE_AREA ? 0 : stampOf(area);
  const merged = mergeEntries(now, remote, known, {
    stamp,
    // finds, depth and the last place are never taken back: no removal markers, and a synced removal is ignored
    keepsAll: area === "finds" || area === "depth" || area === PLACE_AREA,
    // the last place carries its own time: a place read later wins, whichever device synced last
    ...(area === PLACE_AREA ? { stampFor: (_k: string, v: string) => placeTime(v) } : {}),
    // a highlight carries its own time (two devices editing different highlights never clash); its removal markers
    // are forgotten after 90 days
    ...(area === "marks"
      ? { stampFor: (_k: string, v: string) => markTime(v), forgetAfter: TOMBSTONE_DAYS * 86_400_000, today: Date.now() }
      : {}),
  });
  // a reflection answered differently on two devices before they first synced: keep both texts, not just the newer
  if (area === "articles")
    for (const [k, e] of Object.entries(remote ?? {})) {
      if (!k.startsWith("a:") || known[k] || !e.v || !now[k] || e.v === now[k]) continue;
      const [a, b] = [JSON.parse(now[k]) as unknown, JSON.parse(e.v) as unknown];
      if (typeof a !== "string" || typeof b !== "string") continue;
      merged[k] = { at: Math.max(e.at, merged[k]?.at ?? 0) + 1, v: JSON.stringify(a.includes(b) ? a : b.includes(a) ? b : b + "\n\n" + a) };
    }
  // the private lab's learning-path notes carry their own time: the later-written note wins, not the later sync
  if (area === "lab") resolveByOwnTime(merged, now, remote, (k) => k.startsWith("lp:n:"), noteTime);
  // depth: each kind's list joined with the synced one, never the newer replacing the older (add-only)
  if (area === "depth") unionEntries(merged, now, remote, (k) => MAX_PER_KIND[k as DepthKind] ?? 2000);
  // an older client drops the keys it doesn't know (the opt-in record addonsOn, the newer parts' partsOff, letter and word spacing): put this device's
  // back (sync-merge.ts restoreDropped)
  if (area === "settings") {
    restoreDropped(merged, now, ["addonsOn", "partsOff"]);
    restoreDropped(merged, now, SPACING_KEYS, SPACING_OFF_JSON);
    restoreRestDays(merged, now);
  }

  const changed = Object.keys(merged).some((k) => (merged[k].v ?? undefined) !== now[k]);
  if (changed) {
    const live = Object.entries(merged).filter(([, e]) => e.v !== null) as [string, { at: number; v: string }][];
    if (area === "goals") {
      const order = getGoals().map((g) => g.id);
      const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
      live.sort(([a], [b]) => rank(a) - rank(b));
      setGoals(live.map(([, e]) => JSON.parse(e.v) as Goal), true);
    } else if (area === "plans") setStartedPlans(Object.fromEntries(live.map(([k, e]) => [k, JSON.parse(e.v)])));
    else if (area === "custom") setCustomPlansFromSync(live.map(([, e]) => JSON.parse(e.v) as unknown));
    else if (area === PLACE_AREA) {
      // a newer place from another device: "Continue reading" goes there, and the chapter opens at its verse
      const theirs: Record<string, unknown> = {};
      for (const [k, e] of live) theirs[k] = JSON.parse(e.v) as unknown;
      for (const p of setPlacesFromSync(theirs)) if (p.v) savePosition(p.k, p.v);
    }
    else if (area === "articles") applyArticles(live);
    else if (area === "marks") {
      const marks: Record<string, unknown> = {};
      for (const [k, e] of live) marks[k] = JSON.parse(e.v);
      try {
        localStorage.setItem(ART.marks, JSON.stringify(marks));
      } catch {
        /* private mode */
      }
      window.dispatchEvent(new Event("va-article-study"));
    }
    else if (area === "groups") {
      const order = getGroups().map((g) => g.code);
      const rank = (c: string) => (order.includes(c) ? order.indexOf(c) : order.length);
      live.sort(([a], [b]) => rank(a) - rank(b));
      // a group left on another device: this device's card goes too (it may have republished it meanwhile). (Dec 23) Not
      // a group that moved to a new code: its card stays in the old group, so the old chat still shows names
      const synced = live.map(([, e]) => JSON.parse(e.v) as MyGroup);
      const movedFrom = new Set(synced.map((x) => x.prev?.code).filter((c): c is string => typeof c === "string"));
      for (const g of getGroups()) if (!live.some(([c]) => c === g.code) && !movedFrom.has(g.code)) void dropIdentity(g).catch(() => null);
      setGroupsFromSync(synced);
    } else if (area === "lab") {
      const earned: Record<string, string> = {};
      for (const [k, e] of live) {
        const v = JSON.parse(e.v) as unknown;
        if (typeof v === "string") earned[k] = v;
      }
      setEarnedFromSync(earned);
    } else if (area === "depth") {
      const theirs: Record<string, unknown> = {};
      for (const [k, e] of live) theirs[k] = JSON.parse(e.v) as unknown;
      setDepthFromSync(theirs); // (joined with this device's; cleaned there)
    } else if (area === "garland") {
      const d = live.find(([k]) => k === "design");
      try {
        // one step back: the design this device had before sync overwrote it
        const before = localStorage.getItem(GARLAND.key);
        if (before !== null && before !== (d ? d[1].v : null)) localStorage.setItem(`${GARLAND.key}:prev`, before);
        if (d) localStorage.setItem(GARLAND.key, d[1].v);
        else localStorage.removeItem(GARLAND.key);
      } catch {
        /* private mode */
      }
      window.dispatchEvent(new Event(GARLAND.event));
    } else if (area === "finds") {
      // every find kept anywhere (a removal marker can't take one back: finds are never removed on purpose)
      const f = readJson<Record<string, unknown> | null>(FINDS.key, null) ?? {};
      const found: Record<string, number> = { ...((f.found as Record<string, number>) ?? {}) };
      let day = typeof f.day === "string" ? f.day : "";
      for (const [k, e] of live) {
        const t = JSON.parse(e.v) as unknown;
        if (k === FINDS_DAY) {
          if (typeof t === "string" && t > day) day = t; // the later day wins ("2026-11-29" sorts as text)
        } else if (typeof t === "number" && !found[k]) found[k] = t;
      }
      try {
        localStorage.setItem(FINDS.key, JSON.stringify({ v: 1, ...f, found, ...(day ? { day } : {}) }));
      } catch {
        /* private mode */
      }
      window.dispatchEvent(new Event(FINDS.event));
    } else if (area === "badges") {
      // the newest kept first, as on the device that kept it; each token is checked again wherever it's shown
      const order = savedBadges().map((kb) => tokenId(kb.t));
      const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : -1);
      live.sort(([a], [b]) => rank(a) - rank(b));
      setBadgesFromSync(live.map(([, e]) => JSON.parse(e.v) as unknown));
    } else {
      const patch: Record<string, unknown> = {};
      for (const [k, e] of live) if ((SYNCED_SETTINGS as readonly string[]).includes(k) && e.v !== now[k]) patch[k] = JSON.parse(e.v);
      // My scriptures from another device: cleaned like a saved one; a real choice also answers Home's one-time card
      if ("myScriptures" in patch) {
        patch.myScriptures = cleanChoice(patch.myScriptures);
        if ((patch.myScriptures as string[]).length) patch.scripturesAsked = true;
      }
      // (an addonsOff speaks only for the first seven add-ons, partsOff for the newer: an older client strips those from
      // addonsOff; my-scriptures.ts incomingOff)
      if ("addonsOff" in patch || "partsOff" in patch) Object.assign(patch, incomingOff(patch, getSettings()));
      if ("addonsOn" in patch) patch.addonsOn = cleanOn(patch.addonsOn);
      // an older client drops the late add-ons' ids and syncs its list back: read it as the choice it was
      // (my-scriptures.ts migrateOff; idempotent, and a reader's own opt-in, addonsOn, is kept)
      if ("addonsOff" in patch || "partsOff" in patch || "myScriptures" in patch || "addonsOn" in patch) {
        const s = getSettings();
        const chosen = (patch.myScriptures as string[] | undefined) ?? s.myScriptures;
        const off = (patch.addonsOff as string[] | undefined) ?? s.addonsOff;
        const fixed = migrateOff(chosen, off, (patch.addonsOn as string[] | undefined) ?? s.addonsOn);
        if (fixed.join() !== off.join() || "addonsOff" in patch) patch.addonsOff = fixed;
      }
      // "Which books are in your Bible?" from another device: anything unknown reads as "any"
      if ("bibleCanon" in patch) patch.bibleCanon = cleanCanon(patch.bibleCanon);
      // (Dec 22) the streak setting from another device: anything unknown reads as never chosen
      if ("streakView" in patch) patch.streakView = isStreakView(patch.streakView) ? patch.streakView : null;
      // (Dec 22) letter and word spacing from another device: only the steps offered, anything else is off
      if ("letterSpacing" in patch) patch.letterSpacing = cleanLetterSpacing(patch.letterSpacing);
      if ("wordSpacing" in patch) patch.wordSpacing = cleanWordSpacing(patch.wordSpacing);
      if ("restDays" in patch) patch.restDays = cleanRestDays(patch.restDays);
      if (Object.keys(patch).length) updateSettings(patch as Partial<Settings>, true);
    }
  }
  return merged;
}

function deviceName() {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Device";
  const br = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return br ? `${os} · ${br}` : os;
}

let keys: { code: string; k: CodeKeys } | null = null;
async function keysFor(code: string) {
  if (keys?.code !== code) keys = { code, k: await deriveKeys(code, "sync") };
  return keys.k;
}

function pickSettings(s: Settings): Partial<Settings> {
  const out: Record<string, unknown> = {};
  for (const k of SYNCED_SETTINGS) out[k] = s[k];
  return out as Partial<Settings>;
}

/** Merge what's on the server into this device, then build the combined payload to upload. */
async function mergeAndBuild(remote: Payload | null, device: string): Promise<Payload> {
  const now = Date.now();
  await flushDrops().catch(() => null); // group cards still to take out (an extra identity, a group left elsewhere)
  let deleted = getDeleted();
  if (remote) {
    deleted = await mergeFromSync(remote.items ?? [], remote.deleted ?? {});
    const others = { ...getOtherActivity() };
    for (const [d, a] of Object.entries(remote.activity ?? {})) if (d !== device) others[d] = a;
    const before = getActivity();
    setOtherActivity(others);
    // (Dec 22) another device's days filled a gap and the streak grew: one quiet line, once (streak-care.ts)
    noteRepair(before, getActivity(), studyDaysOf(await allItems()));
  }
  const known = readEntries();
  const entries = {} as Record<Area, Entries>; // (plus, at upload, any area a newer client added: withUnknownAreas)
  for (const area of AREAS) {
    let r = remote ? (remote.entries?.[area] ?? legacyEntries(remote, area)) : null;
    if (area === "groups") r = await oneIdentityPerGroup(r);
    entries[area] = mergeArea(area, r, known[area]);
  }
  writeEntries(entries);
  const newest = (e: Entries) => Math.max(0, ...Object.values(e).map((x) => x.at));
  const activity: Record<string, Activity> = { ...(remote?.activity ?? {}), ...getOtherActivity(), [device]: getOwnActivity() };
  const devices = { ...(remote?.devices ?? {}), [device]: { name: deviceName(), seen: now } };
  return {
    v: 1,
    at: now,
    items: await allItems(),
    deleted,
    activity,
    goals: { at: newest(entries.goals), list: getGoals() },
    plans: { at: newest(entries.plans), data: getStartedPlans() },
    settings: { at: newest(entries.settings), data: pickSettings(getSettings()) },
    devices,
    entries: withUnknownAreas(entries, remote?.entries) as Partial<Record<Area, Entries>>,
  };
}

let running: Promise<void> | null = null;
let again = false;

/** Pull, merge, push (retrying if another device wrote in between). */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    const saved = readSaved();
    if (!saved) return;
    if (isPrivate()) return set({ status: "error", error: new PrivateModeError("Sync").message }); // paused; resumes when it's off
    set({ status: "syncing", error: null });
    try {
      const k = await keysFor(saved.code);
      for (let attempt = 0; attempt < 4; attempt++) {
        if (isPrivate()) return set({ status: "error", error: new PrivateModeError("Sync").message }); // switched on mid-sync
        const res = await fetch(`/api/sync/${k.id}`, { cache: "no-store" });
        let remote: Payload | null = null;
        let etag: string | null = null;
        if (res.ok) {
          etag = res.headers.get("etag");
          try {
            remote = await open<Payload>(k.key, await res.arrayBuffer());
          } catch {
            throw new Error("This code’s data couldn’t be unlocked.");
          }
        } else if (res.status === 404 && (saved.etag || saved.last)) {
          // The synced copy was deleted (on this or another device): stop here instead of re-creating it.
          turnOffSync();
          toast("The synced copy was deleted, so sync is off on this device. Your data here is kept.", 6000);
          return;
        } else if (res.status !== 404) throw new Error((await res.json().catch(() => null))?.error ?? "Sync is unavailable right now.");
        const payload = await mergeAndBuild(remote, saved.device);
        if (isPrivate()) return set({ status: "error", error: new PrivateModeError("Sync").message }); // nothing uploads
        const put = await fetch(`/api/sync/${k.id}`, {
          method: "PUT",
          headers: { "content-type": "application/octet-stream", ...(etag ? { "if-match": etag } : { "if-none-match": "*" }) },
          body: (await seal(k.key, payload)) as BodyInit,
        });
        if (put.status === 412) continue; // another device just synced: merge again
        if (!put.ok) throw new Error((await put.json().catch(() => null))?.error ?? "Couldn’t upload.");
        if (readSaved()?.code !== saved.code) return; // turned off or switched while this was running
        const last = Date.now();
        writeSaved({ ...saved, etag: put.headers.get("etag"), last });
        set({ status: "ok", last, devices: Object.keys(payload.devices).length });
        return;
      }
      throw new Error("Other devices are busy syncing. Trying again shortly.");
    } catch (e) {
      set({ status: "error", error: navigator.onLine ? (e as Error).message : "Offline: will sync when you’re back online." });
    }
  })().finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return running;
}

/** Start syncing with a new code (returns it). */
export async function turnOnSync(): Promise<string> {
  if (isPrivate()) throw new PrivateModeError("Sync");
  const code = newCode();
  writeSaved({ code, device: deviceId(), etag: null, last: 0 });
  set({ on: true, code, status: "syncing", pending: null });
  await syncNow();
  return code;
}

/** Join an existing code from another device. Returns an error message, or null when joined. */
export async function joinSync(input: string): Promise<string | null> {
  const code = normalizeCode(input);
  if (!code) return "That doesn’t look like a sync code (25 letters and numbers).";
  if (isPrivate()) return new PrivateModeError("Sync").message;
  const k = await deriveKeys(code, "sync");
  const res = await fetch(`/api/sync/${k.id}`, { cache: "no-store" }).catch(() => null);
  if (!res) return "You’re offline.";
  if (res.status === 404) return "No data was found for that code. Check it and try again.";
  if (!res.ok) return "Sync is unavailable right now.";
  try {
    await open(k.key, await res.arrayBuffer());
  } catch {
    return "That code didn’t unlock anything. Check it and try again.";
  }
  const prev = readSaved();
  if (running) await running.catch(() => null);
  writeSaved({ code, device: deviceId(prev?.device), etag: null, last: 0 });
  set({ on: true, code, status: "syncing", pending: null });
  await syncNow();
  return null;
}

/** Stop syncing on this device (data stays here and on the other devices). */
export function turnOffSync() {
  const saved = readSaved();
  if (saved) deviceId(saved.device); // keep this device's id for next time
  writeSaved(null);
  setOtherActivity({});
  try {
    localStorage.removeItem(ENTRIES_KEY);
  } catch {
    /* private mode */
  }
  set({ on: false, code: null, status: "off", last: 0, error: null, devices: 0 });
}

/** Delete the synced copy from the server. Other devices notice on their next sync and turn sync off. */
export async function deleteSyncedData(): Promise<boolean> {
  const saved = readSaved();
  if (!saved) return true;
  const k = await keysFor(saved.code);
  turnOffSync(); // first, so no sync on this device can upload it again
  if (running) await running.catch(() => null);
  const res = await fetch(`/api/sync/${k.id}`, { method: "DELETE" }).catch(() => null);
  return !!res && (res.ok || res.status === 404);
}

/** A sync link was opened: connect after the person confirms, or forget it. */
export async function confirmPendingSync(yes: boolean): Promise<string | null> {
  const code = state.pending;
  set({ pending: null });
  if (!yes || !code) return null;
  return joinSync(code);
}

/* ---------- automatic syncing ---------- */

let started = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const soon = (ms = 4000) => {
  if (!readSaved()) return;
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), ms);
};

export function startSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  const saved = readSaved();
  if (saved) set({ on: true, code: saved.code, last: saved.last, status: "ok" });
  // A sync link (#sync=CODE) from a QR code or message: ask before connecting (a link from someone
  // else would otherwise copy this device's notes into their sync), then tidy the address bar.
  const m = /[#&]sync=([0-9A-Za-z-]+)/.exec(location.hash);
  if (m) history.replaceState(null, "", location.pathname + location.search);
  const code = m ? normalizeCode(m[1]) : null;
  if (code && code !== saved?.code) set({ pending: code });
  if (saved) void syncNow();
  onStudyChange(() => soon());
  onLocalChange(() => soon());
  setInterval(() => document.visibilityState === "visible" && soon(0), 3 * 60_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") soon(500);
    else if (readSaved()) void syncNow(); // leaving: upload reading time
  });
  window.addEventListener("online", () => soon(500));
}
