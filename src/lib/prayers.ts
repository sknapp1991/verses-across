/**
 * The reader's prayer journal (/prayers, Dec 29): for readers who keep a prayer journal or a prayer jar. Prayers are saved on this device only (localStorage va-prayers:v1); nothing is sent anywhere, in
 * Private mode or not. Not synced yet: adding a "prayers" area to sync.ts is a proposal for the owner.
 *
 * - add / remove a prayer; mark one answered on a date (YYYY-MM-DD, today by default) with an optional line, or take
 *   that back;
 * - "Pick one", like a prayer jar: a random prayer still waiting for an answer, never the same one twice in a row when
 *   there is another.
 * The pure parts (clean, add, answer, draw) take their inputs, so scripts/test-seasons.mts can check them.
 */
import { useSyncExternalStore } from "react";

export type Prayer = {
  id: string;
  text: string;
  createdAt: number;
  /** YYYY-MM-DD, when the reader marked it answered. */
  answeredOn?: string;
  /** an optional line about how it was answered */
  answerNote?: string;
};

export const KEY = "va-prayers:v1";
export const MAX_TEXT = 1000;
export const MAX_NOTE = 500;
export const MAX_PRAYERS = 2000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A saved value, cleaned: anything odd is dropped, never a crash. Newest first. */
export function cleanPrayers(v: unknown): Prayer[] {
  const list = v && typeof v === "object" && Array.isArray((v as { list?: unknown }).list) ? (v as { list: unknown[] }).list : [];
  const out: Prayer[] = [];
  const seen = new Set<string>();
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (typeof o.id !== "string" || !o.id || seen.has(o.id) || typeof o.text !== "string" || !o.text.trim()) continue;
    if (typeof o.createdAt !== "number" || !Number.isFinite(o.createdAt)) continue;
    seen.add(o.id);
    const p: Prayer = { id: o.id, text: o.text.slice(0, MAX_TEXT), createdAt: o.createdAt };
    if (typeof o.answeredOn === "string" && DAY.test(o.answeredOn)) {
      p.answeredOn = o.answeredOn;
      if (typeof o.answerNote === "string" && o.answerNote.trim()) p.answerNote = o.answerNote.slice(0, MAX_NOTE);
    }
    out.push(p);
  }
  return out.sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_PRAYERS);
}

export function addPrayer(list: Prayer[], text: string, now: number, id: string): Prayer[] {
  const t = text.trim().slice(0, MAX_TEXT);
  if (!t) return list;
  return [{ id, text: t, createdAt: now }, ...list].slice(0, MAX_PRAYERS);
}

export const removePrayer = (list: Prayer[], id: string) => list.filter((p) => p.id !== id);

/**
 * Mark answered on a day (a bad day is refused: the list comes back unchanged). A day after `latest` (today, by
 * default) becomes `latest`: iOS Safari ignores the date box's max.
 */
export function answerPrayer(list: Prayer[], id: string, day: string, note?: string, latest = today()): Prayer[] {
  if (!DAY.test(day)) return list;
  if (day > latest) day = latest;
  const n = note?.trim().slice(0, MAX_NOTE);
  return list.map((p) => (p.id === id ? { id: p.id, text: p.text, createdAt: p.createdAt, answeredOn: day, ...(n ? { answerNote: n } : {}) } : p));
}

/** Back to waiting (the answer's date and line are cleared). */
export const unanswerPrayer = (list: Prayer[], id: string) => list.map((p) => (p.id === id ? { id: p.id, text: p.text, createdAt: p.createdAt } : p));

/** The prayer jar: a random prayer still waiting, not `last` when another is there; null when none are waiting. */
export function drawPrayer(list: Prayer[], rand: number, last?: string | null): Prayer | null {
  const open = list.filter((p) => !p.answeredOn);
  if (!open.length) return null;
  const pool = open.length > 1 && last ? open.filter((p) => p.id !== last) : open;
  const i = Math.min(pool.length - 1, Math.max(0, Math.floor(rand * pool.length)));
  return pool[i];
}

/** Today on this device, as YYYY-MM-DD (local time). */
export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "2026-12-29" as the reader's own short date ("Dec 29, 2026"), read as a local day (no time zone shift). */
export function dayLabel(day: string): string {
  const m = DAY.test(day) ? day.split("-").map(Number) : null;
  if (!m) return day;
  return new Date(m[0], m[1] - 1, m[2]).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/* ---------- the device store ---------- */

const EVENT = "va-prayers";
const EMPTY: Prayer[] = [];
let cache: { raw: string | null; list: Prayer[] } | null = null;
/** null: this device's storage can't be read (the page says so instead of losing what they type). */
let broken = false;

function read(): Prayer[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    broken = false;
  } catch {
    broken = true;
    return EMPTY; // the same array every time, or useSyncExternalStore would re-render without end
  }
  if (cache && cache.raw === raw) return cache.list;
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  cache = { raw, list: cleanPrayers(parsed) };
  return cache.list;
}

/** Save the list; false when this device's storage refused it (full, or blocked). */
export function savePrayers(list: Prayer[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, list }));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(EVENT));
  return true;
}

function subscribe(l: () => void) {
  const onStorage = (e: StorageEvent) => (e.key === KEY || e.key === null) && l();
  window.addEventListener(EVENT, l);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, l);
    window.removeEventListener("storage", onStorage);
  };
}
export const usePrayers = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const prayersStorageBroken = () => broken;

export const newPrayerId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
