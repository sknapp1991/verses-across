"use client";
/**
 * Highlights, favorites, "study later", notes and studied chapters, saved on this device in IndexedDB.
 * Everything is loaded into memory once (it is small) and read with useStudy(); writes go to the
 * backend and are broadcast to other open tabs.
 */
import { useSyncExternalStore } from "react";
import type { StudyBackend, StudyItem, StudyKind, StudyRef } from "./storage";
import { SITE_NAME } from "./site";

export type { StudyItem, StudyKind, StudyRef };

/** Highlight colours: soft enough to read through in light and dark themes. */
export const HIGHLIGHTS = [
  { id: "yellow", label: "Yellow", bg: "rgb(250 204 21 / 0.32)", dot: "#eab308" },
  { id: "green", label: "Green", bg: "rgb(34 197 94 / 0.26)", dot: "#22c55e" },
  { id: "blue", label: "Blue", bg: "rgb(59 130 246 / 0.26)", dot: "#3b82f6" },
  { id: "pink", label: "Pink", bg: "rgb(236 72 153 / 0.24)", dot: "#ec4899" },
  { id: "orange", label: "Orange", bg: "rgb(249 115 22 / 0.28)", dot: "#f97316" },
] as const;
/** Twelve more to add with "+" (my brother's ticket 74253cbe): each reader keeps the ones they add (settings.highlightExtra). */
export const EXTRA_HIGHLIGHTS = [
  { id: "red", label: "Red", bg: "rgb(239 68 68 / 0.26)", dot: "#ef4444" },
  { id: "rose", label: "Rose", bg: "rgb(244 63 94 / 0.24)", dot: "#f43f5e" },
  { id: "purple", label: "Purple", bg: "rgb(168 85 247 / 0.24)", dot: "#a855f7" },
  { id: "violet", label: "Violet", bg: "rgb(139 92 246 / 0.24)", dot: "#8b5cf6" },
  { id: "indigo", label: "Indigo", bg: "rgb(99 102 241 / 0.24)", dot: "#6366f1" },
  { id: "sky", label: "Sky", bg: "rgb(14 165 233 / 0.24)", dot: "#0ea5e9" },
  { id: "cyan", label: "Cyan", bg: "rgb(6 182 212 / 0.24)", dot: "#06b6d4" },
  { id: "teal", label: "Teal", bg: "rgb(20 184 166 / 0.24)", dot: "#14b8a6" },
  { id: "lime", label: "Lime", bg: "rgb(132 204 22 / 0.26)", dot: "#84cc16" },
  { id: "amber", label: "Amber", bg: "rgb(245 158 11 / 0.28)", dot: "#f59e0b" },
  { id: "brown", label: "Brown", bg: "rgb(161 98 7 / 0.26)", dot: "#a16207" },
  { id: "gray", label: "Grey", bg: "rgb(120 113 108 / 0.28)", dot: "#78716c" },
] as const;
export type HighlightColour = { id: string; label: string; bg: string; dot: string };
const ALL_HIGHLIGHTS: readonly HighlightColour[] = [...HIGHLIGHTS, ...EXTRA_HIGHLIGHTS];
/** The colours a reader picks from: the five, then the extra ones they added, in the order added. */
export const highlightColours = (extra: readonly string[] = []): HighlightColour[] => [
  ...HIGHLIGHTS,
  ...extra.flatMap((id) => EXTRA_HIGHLIGHTS.filter((h) => h.id === id)),
];
export const highlightColour = (id?: string) => ALL_HIGHLIGHTS.find((h) => h.id === id);
export const highlightBg = (id?: string) => highlightColour(id)?.bg;

export const refKey = (r: StudyRef) => `${r.work}/${r.book}/${r.chapter}${r.verse ? `:${r.verse}` : ""}`;
export const itemId = (kind: StudyKind, r: StudyRef) => `${kind}:${refKey(r)}`;

/* ---------- IndexedDB backend (in-memory fallback, e.g. private browsing) ---------- */

const DB = "globalstudy"; // internal name from before the rename to Verses Across; kept so saved data stays
const STORE = "study";

function idbBackend(): StudyBackend {
  let dbp: Promise<IDBDatabase> | null = null;
  const open = () =>
    (dbp ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  const tx = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const r = fn(db.transaction(STORE, mode).objectStore(STORE));
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  };
  return {
    getAll: () => tx("readonly", (s) => s.getAll() as IDBRequest<StudyItem[]>),
    put: async (item) => void (await tx("readwrite", (s) => s.put(item))),
    delete: async (id) => void (await tx("readwrite", (s) => s.delete(id))),
  };
}

function memoryBackend(): StudyBackend {
  const m = new Map<string, StudyItem>();
  return {
    getAll: async () => [...m.values()],
    put: async (i) => void m.set(i.id, i),
    delete: async (id) => void m.delete(id),
  };
}

let backend: StudyBackend | null = null;
function getBackend() {
  if (!backend) backend = typeof indexedDB !== "undefined" ? idbBackend() : memoryBackend();
  return backend;
}

/* ---------- in-memory store ---------- */

type Snapshot = { ready: boolean; items: Map<string, StudyItem> };
const EMPTY: Snapshot = { ready: false, items: new Map() };
let snap: Snapshot = EMPTY;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((l) => l());
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("globalstudy-study") : null;

function load(force = false) {
  if (loading && !force) return loading;
  loading = getBackend()
    .getAll()
    .catch(() => {
      backend = memoryBackend(); // IndexedDB blocked: keep working for this visit
      return [] as StudyItem[];
    })
    .then((list) => {
      snap = { ready: true, items: new Map(list.map((i) => [i.id, i])) };
      emit();
    });
  return loading;
}
channel?.addEventListener("message", () => load(true));

function subscribe(l: () => void) {
  subs.add(l);
  load();
  return () => subs.delete(l);
}

export function useStudy(): Snapshot {
  return useSyncExternalStore(subscribe, () => snap, () => EMPTY);
}

/* Deleted items, remembered for 90 days so a delete also reaches other synced devices. */
const DELETED = "va-study-deleted:v1";
export function getDeleted(): Record<string, number> {
  try {
    const d = JSON.parse(localStorage.getItem(DELETED) ?? "{}") as Record<string, number>;
    const cutoff = Date.now() - 90 * 86_400_000;
    for (const [k, t] of Object.entries(d)) if (t < cutoff) delete d[k];
    return d;
  } catch {
    return {};
  }
}
function setDeleted(d: Record<string, number>) {
  try {
    localStorage.setItem(DELETED, JSON.stringify(d));
  } catch {
    /* private mode */
  }
}

/** Called after every local change (sync uses it to upload soon after). */
const changeHooks = new Set<() => void>();
export const onStudyChange = (fn: () => void) => (changeHooks.add(fn), () => void changeHooks.delete(fn));

async function write(item: StudyItem | null, deleteId?: string, fromSync = false) {
  await load();
  const items = new Map(snap.items);
  if (item) items.set(item.id, item);
  if (deleteId) items.delete(deleteId);
  snap = { ready: true, items };
  emit();
  if (deleteId && !fromSync) setDeleted({ ...getDeleted(), [deleteId]: Date.now() });
  if (item && !fromSync) {
    const d = getDeleted();
    if (d[item.id]) {
      delete d[item.id];
      setDeleted(d);
    }
  }
  try {
    if (item) await getBackend().put(item);
    if (deleteId) await getBackend().delete(deleteId);
    channel?.postMessage("changed");
  } catch {
    /* storage full / blocked: the change stays for this visit */
  }
  if (!fromSync) changeHooks.forEach((f) => f());
}

/** Everything saved, once loaded (for sync). */
export async function allItems(): Promise<StudyItem[]> {
  await load();
  return [...snap.items.values()];
}

/**
 * Merge items and deletions from another device: the newer change wins.
 * Returns the merged deletion list.
 */
/** Re-read times as stored: numbers only, not before the mark itself, each once, oldest first (at most 1,000). */
function cleanAgain(x: unknown, since: number): number[] {
  if (!Array.isArray(x)) return [];
  const ok = x.filter((t): t is number => typeof t === "number" && Number.isFinite(t) && t >= (since || 0));
  return [...new Set(ok)].sort((a, b) => a - b).slice(-1000);
}

export async function mergeFromSync(remote: StudyItem[], remoteDeleted: Record<string, number>): Promise<Record<string, number>> {
  await load();
  const deleted = { ...remoteDeleted };
  for (const [k, t] of Object.entries(getDeleted())) deleted[k] = Math.max(deleted[k] ?? 0, t);
  for (const it of remote) {
    if (!it || !KINDS.includes(it.kind) || typeof it.id !== "string") continue;
    if ((deleted[it.id] ?? 0) >= it.updatedAt) continue;
    const mine = snap.items.get(it.id);
    if (it.kind === "studied") {
      const theirs = cleanAgain(it.again, it.createdAt);
      if (theirs.length) it.again = theirs;
      else delete it.again;
      const plan = cleanAgain(it.planAt, it.createdAt).slice(-200);
      if (plan.length) it.planAt = plan;
      else delete it.planAt;
    }
    // Re-reads on two devices: both kept (the times, joined), whichever device saved last. Times from
    // before the mark was made (an older mark that was undone and made again) don't come back.
    if (mine && it.kind === "studied" && (mine.again?.length || it.again?.length || mine.againUndone?.length || it.againUndone?.length || mine.planAt?.length || it.planAt?.length)) {
      const base = mine.updatedAt < it.updatedAt ? it : mine;
      // times taken back on either device stay taken back
      const undone = cleanAgain([...(mine.againUndone ?? []), ...(it.againUndone ?? [])], 0);
      const again = cleanAgain([...(mine.again ?? []), ...(it.again ?? [])], base.createdAt).filter((t) => !undone.includes(t));
      // a reading plan's ticks (planAt) are joined the same way
      const planAt = cleanAgain([...(mine.planAt ?? []), ...(it.planAt ?? [])], base.createdAt).filter((t) => !undone.includes(t)).slice(-200);
      if (again.length !== (mine.again?.length ?? 0) || planAt.length !== (mine.planAt?.length ?? 0) || base !== mine || undone.length !== (mine.againUndone?.length ?? 0)) {
        const { again: _a, planAt: _p, ...rest } = base;
        void _a;
        void _p;
        await write({ ...rest, ...(again.length ? { again } : {}), ...(planAt.length ? { planAt } : {}), ...(undone.length ? { againUndone: undone } : {}), updatedAt: Math.max(mine.updatedAt, it.updatedAt) }, undefined, true);
      }
      continue;
    }
    if (!mine || mine.updatedAt < it.updatedAt) await write(it, undefined, true);
  }
  for (const [id, t] of Object.entries(deleted)) {
    const mine = snap.items.get(id);
    if (mine && mine.updatedAt <= t) await write(null, id, true);
  }
  setDeleted(deleted);
  return deleted;
}

function make(kind: StudyKind, r: StudyRef, extra: Partial<StudyItem> = {}): StudyItem {
  const id = itemId(kind, r);
  const now = Date.now();
  const old = snap.items.get(id);
  return {
    work: r.work,
    book: r.book,
    chapter: r.chapter,
    ...(r.verse ? { verse: r.verse } : {}),
    id,
    kind,
    createdAt: old?.createdAt ?? now,
    updatedAt: now,
    ...extra,
  };
}

export const getItem = (kind: StudyKind, r: StudyRef) => snap.items.get(itemId(kind, r));

export function setHighlight(r: StudyRef, color: string | null) {
  return color ? write(make("highlight", r, { color })) : write(null, itemId("highlight", r));
}

/** Sent when a verse is favorited (detail: the StudyRef). Dec 22: nothing listens now (Garland's random drop on favoriting was removed); kept for anything that may want it. */
export const FAVORITE_EVENT = "va-favorited";

/** Toggle a favorite / study-later / studied mark. Returns the new state. */
export function toggle(kind: "favorite" | "later" | "studied", r: StudyRef): boolean {
  const on = !getItem(kind, r);
  if (on) write(make(kind, r));
  else write(null, itemId(kind, r));
  if (on && kind === "favorite" && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(FAVORITE_EVENT, { detail: r }));
  return on;
}

/** Mark an already-studied chapter as studied again (a re-read). Returns how many times it's been studied. */
export function studyAgain(r: StudyRef): number {
  const old = getItem("studied", r);
  if (!old) return toggle("studied", r) ? 1 : 0;
  const now = Date.now();
  const again = [...(old.again ?? []), now];
  write({ ...old, again, updatedAt: now });
  return again.length + 1;
}

/** Take back the most recent "studied again" (a tap by mistake); the first time and earlier re-reads stay. */
export function undoStudyAgain(r: StudyRef): number {
  const old = getItem("studied", r);
  if (!old?.again?.length) return timesStudied(old);
  const again = old.again.slice(0, -1);
  const againUndone = [...(old.againUndone ?? []), old.again[old.again.length - 1]].slice(-200);
  const { again: _drop, ...rest } = old;
  void _drop;
  write({ ...rest, ...(again.length ? { again } : {}), againUndone, updatedAt: Date.now() });
  return again.length + 1;
}

/**
 * Take back a "Read in N days" plan's ticks made on or after `since` (book-plan-progress.ts setPlanTick): its plan
 * ticks from then (planAt, remembered as undone so sync doesn't bring them back), and the mark itself if it was first
 * made then and has no re-reads. Real "Studied again" times are left alone, and so are marks from before.
 */
export function untickSince(r: StudyRef, since: number): Promise<void> {
  const old = getItem("studied", r);
  if (!old) return Promise.resolve();
  if (old.createdAt >= since && !old.again?.length) return write(null, old.id);
  const keepPlan = (old.planAt ?? []).filter((t) => t < since);
  const gone = (old.planAt ?? []).filter((t) => t >= since);
  if (!gone.length) return Promise.resolve();
  const { planAt: _dropPlan, ...rest } = old;
  void _dropPlan;
  return write({ ...rest, ...(keepPlan.length ? { planAt: keepPlan } : {}), againUndone: [...(old.againUndone ?? []), ...gone].slice(-200), updatedAt: Date.now() });
}

/**
 * Take back one tick made on or after `since` (a plan whose chapters come up more than once, M'Cheyne:
 * book-plan-progress.ts setPlanTick): the latest plan tick (planAt), else the latest "studied again", else the mark
 * itself when it was made then and is the only one. Taken-back times are remembered as undone, so sync doesn't bring them back.
 */
export function untickOnceSince(r: StudyRef, since: number): Promise<void> {
  const old = getItem("studied", r);
  if (!old) return Promise.resolve();
  const lastFrom = (xs: number[] | undefined) => (xs ?? []).filter((t) => t >= since).sort((a, b) => a - b).pop();
  const field: "planAt" | "again" | null = lastFrom(old.planAt) !== undefined ? "planAt" : lastFrom(old.again) !== undefined ? "again" : null;
  if (!field) return old.createdAt >= since && !old.again?.length && !old.planAt?.length ? write(null, old.id) : Promise.resolve();
  const gone = lastFrom(old[field]) as number;
  const kept = (old[field] ?? []).filter((t) => t !== gone);
  const { [field]: _drop, ...rest } = old;
  void _drop;
  return write({ ...rest, ...(kept.length ? { [field]: kept } : {}), againUndone: [...(old.againUndone ?? []), gone].slice(-200), updatedAt: Date.now() });
}

/**
 * Tick a chapter for a "Read in N days" plan (book-plan-progress.ts setPlanTick): a new "studied" mark, or, when it
 * was studied before, the time in `planAt` (not a re-read: no "studied again" XP, so one tap on a day can't run it up).
 */
export function markForPlan(r: StudyRef): Promise<void> {
  const old = getItem("studied", r);
  if (!old) return write(make("studied", r));
  const now = Date.now();
  return write({ ...old, planAt: [...(old.planAt ?? []), now].slice(-200), updatedAt: now });
}

/** How many times a chapter has been studied (0 = not yet). */
export const timesStudied = (it: StudyItem | undefined) => (it ? 1 + (it.again?.length ?? 0) : 0);

export function saveNote(r: StudyRef, text: string) {
  const t = text.trim();
  return t ? write(make("note", r, { text: t })) : write(null, itemId("note", r));
}

export function removeItem(id: string) {
  return write(null, id);
}

/** Per-verse marks for one chapter, for rendering: verse → { highlight, favorite, later, note }. */
export function chapterMarks(items: Map<string, StudyItem>, work: string, book: string, chapter: number) {
  const prefix = `${work}/${book}/${chapter}:`;
  const out = new Map<string, Partial<Record<StudyKind, StudyItem>>>();
  for (const it of items.values()) {
    if (!it.verse) continue;
    const key = `${it.work}/${it.book}/${it.chapter}:`;
    if (key !== prefix) continue;
    const m = out.get(it.verse) ?? {};
    m[it.kind] = it;
    out.set(it.verse, m);
  }
  return out;
}

/** "11/03/26 9:41 PM" */
export function formatStamp(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  const h = d.getHours() % 12 || 12;
  return `${p(d.getMonth() + 1)}/${p(d.getDate())}/${p(d.getFullYear() % 100)} ${h}:${p(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

/* ---------- backup ---------- */

export function exportJson(): string {
  return JSON.stringify({ app: SITE_NAME, version: 1, exportedAt: new Date().toISOString(), items: [...snap.items.values()] }, null, 1);
}

const KINDS: StudyKind[] = ["highlight", "favorite", "later", "note", "studied"];

/** Merge a backup file: newer entries win. Returns how many were added or updated. */
export async function importJson(text: string): Promise<number> {
  const data = JSON.parse(text) as { items?: unknown[] };
  if (!Array.isArray(data.items)) throw new Error("Not a Verses Across or Library Across backup file");
  await load();
  let n = 0;
  for (const raw of data.items) {
    const it = raw as StudyItem;
    if (!it || !KINDS.includes(it.kind) || typeof it.work !== "string" || typeof it.book !== "string" || !Number.isInteger(it.chapter))
      continue;
    const createdAt = Number(it.createdAt) || Date.now();
    const againUndone = it.kind === "studied" ? cleanAgain(it.againUndone, 0) : [];
    const again = it.kind === "studied" ? cleanAgain(it.again, createdAt).filter((t) => !againUndone.includes(t)) : [];
    // a reading plan's ticks (planAt), as exportJson writes them
    const planAt = it.kind === "studied" ? cleanAgain(it.planAt, createdAt).filter((t) => !againUndone.includes(t)).slice(-200) : [];
    const clean = make(it.kind, { work: it.work, book: it.book, chapter: it.chapter, verse: it.verse ? String(it.verse) : undefined }, {
      ...(it.color ? { color: String(it.color) } : {}),
      ...(it.text ? { text: String(it.text).slice(0, 20000) } : {}),
      ...(again.length ? { again } : {}),
      ...(againUndone.length ? { againUndone } : {}),
      ...(planAt.length ? { planAt } : {}),
      createdAt,
      updatedAt: Number(it.updatedAt) || Date.now(),
    });
    const old = snap.items.get(clean.id);
    if (old && old.updatedAt >= clean.updatedAt) continue;
    await write(clean);
    n++;
  }
  return n;
}
