/**
 * Depth, for experience (Dec 23, docs/psychology-for-people-and-ai.md rec. 4: "Give XP to depth, not only volume, and
 * only ever add"). Six kinds of slower, deeper study:
 * - path: a Study path lesson ticked (study-paths:v1), once each;
 * - memorize: a Memorize card reviewed on this device (memorize.tsx calls noteMemorizeReview), once per card per day, at
 *   most MEMORIZE_PER_DAY cards a day (an imported deck's past reviews earn nothing);
 * - slow: a Slow reading passage sat with, once per passage per day (va-slow-reading:journal:v1, one entry each);
 * - compare: a chapter read for 30 seconds side by side with a second version (activity.ts), once per chapter;
 * - words: a verse whose original words were looked into (a word tapped in Original words), once per verse;
 * - returned: a chapter come back to (read or heard) 3 days or more after the first time (activity.ts days);
 * - plan: a day of a "Read this book in N days" plan read (book-plans.ts; plan-walk-bar.tsx and the Plans panel call
 *   notePlanDay), once per plan day, at most PLAN_DAYS_PER_DAY a day on each device (so restarting a plan over and over
 *   can't run it up).
 *
 * Private: every key is a short one-way hash (FNV-1a, 10 hex characters; unsalted, so not secret: a short list of chapters could be matched by guessing), so the record,
 * which syncs end-to-end encrypted, does not spell out what was read. Memorize keeps the day after its hash ("h:…@2026-12-23") for the daily
 * cap. Keys kept before hashing are hashed when read (cleanDepth).
 *
 * Add-only: what is counted is kept here (va-depth:v1) as a set of keys per kind, and the sets only ever grow. Clearing a
 * Memorize deck, the Slow reading journal or a study path later takes nothing back. Sync carries the sets (the "depth"
 * area) and joins them, so a device never ends up with fewer. Reflections and the Hard days page are not counted on
 * purpose (calm, unscored), and nothing here nags, notifies or keeps a streak.
 *
 * Plain storage calls and arrays only (old Safari: no .at, no structuredClone, no lookbehind).
 */
import type { Activity } from "./activity";
import { touch } from "./stamps";

export const DEPTH_KEY = "va-depth:v1";
/** Fired on window when the kept sets grow (here or from sync), so Progress re-counts. */
export const DEPTH_EVENT = "va-depth";

export type DepthKind = "path" | "memorize" | "slow" | "compare" | "words" | "returned" | "plan";
export const DEPTH_KINDS: DepthKind[] = ["path", "memorize", "slow", "compare", "words", "returned", "plan"];
export type DepthSets = Record<DepthKind, string[]>;
export type DepthCounts = Record<DepthKind, number>;

/**
 * The most kept per kind (past it a kind stops growing; it never shrinks: a record already past it, kept under an older
 * cap, keeps what it has: unionDepth). Sized so the whole record stays under about
 * 187 KB at the true worst case (every kind full, Memorize spread over 365 distinct days; scripts/test-xp-depth.mts
 * builds it and holds it under 190 KB): 3,650 × 26 bytes (memorize, with its day: 10 a day for a year), 1,500 × 15
 * (compare), 1,300 × 15 (returned), 1,000 × 15 (path, slow, words), 300 × 15 (book plan days). Compare and returned
 * were 2,000 and 1,500 until the plan days came (Dec 23). Compare began that day, but returned is filled from the whole
 * reading history (keepDepth), so a long-time reader's record may already be past 1,300: it is kept whole, as above.
 */
export const MAX_PER_KIND: Record<DepthKind, number> = { path: 1000, slow: 1000, memorize: 3650, compare: 1500, words: 1000, returned: 1300, plan: 300 };
/** Book plan days counted a day on one device, at most (book-plans.ts; +45 XP a day at most). */
export const PLAN_DAYS_PER_DAY = 3;
/** Memorize counts at most this many cards a day (so at most +100 XP a day from it; Dec 23). */
export const MEMORIZE_PER_DAY = 10;
/** "Came back to it": read or heard again this many days or more after the first time. */
export const RETURN_GAP_DAYS = 3;

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HASHED = /^h:[0-9a-f]{10}$/;
const HASHED_DAY = /^h:[0-9a-f]{10}@\d{4}-\d{2}-\d{2}$/;

/* ---------------- one-way keys ---------------- */

function fnv1a(s: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
const hex8 = (n: number) => ("00000000" + n.toString(16)).slice(-8);
/** "h:" and 10 hex characters: the same text always gives the same key, and the key can't be read back. */
export function hashKey(s: string): string {
  return `h:${(hex8(fnv1a(s, 0x811c9dc5)) + hex8(fnv1a(s, 0x01000193))).slice(0, 10)}`;
}
/** A Memorize review's key: the card, hashed, and the day (for the daily cap). */
export const memorizeKey = (cardId: string, day: string) => `${hashKey(cardId)}@${day}`;
const dayOfKey = (k: string) => k.slice(k.lastIndexOf("@") + 1);

/**
 * A kept key in its current form: hashed keys as they are; a key from before hashing (Dec 23, never synced as such
 * outside testing) hashed now; anything else dropped (null). Slow reading's older "<entry id>@<time>" becomes its
 * entry (one per passage per day); the lab's "t:"/"j:" entries no longer count.
 */
export function normalizeKey(kind: DepthKind, k: unknown): string | null {
  if (typeof k !== "string" || !k || k.length > 200) return null;
  if (kind === "memorize") {
    if (HASHED_DAY.test(k)) return k;
    const at = k.lastIndexOf("@");
    return at > 0 && DAY.test(k.slice(at + 1)) ? memorizeKey(k.slice(0, at), k.slice(at + 1)) : null;
  }
  if (HASHED.test(k)) return k;
  if (kind === "slow") return hashKey(k.indexOf("@") > 0 ? k.slice(0, k.lastIndexOf("@")) : k);
  if ((kind === "compare" && k.indexOf("t:") === 0) || (kind === "words" && k.indexOf("j:") === 0)) return null;
  return hashKey(k);
}

/* ---------------- the record ---------------- */

export const emptyDepth = (): DepthSets => ({ path: [], memorize: [], slow: [], compare: [], words: [], returned: [], plan: [] });

/** How many distinct current keys a record's list holds (what a kind already has, for the grandfathered cap). */
function keyCount(kind: DepthKind, list: unknown): number {
  if (!Array.isArray(list)) return 0;
  const s = new Set<string>();
  for (const raw of list) {
    const v = normalizeKey(kind, raw);
    if (v) s.add(v);
  }
  return s.size;
}

/**
 * Records joined, kind by kind: everything in the first, then what the next ones add, each key once, up to the kind's
 * cap (and for Memorize, up to MEMORIZE_PER_DAY a day). The first record's keys always come first, so joining never
 * gives fewer than the first had. The cap is grandfathered: a kind that already holds more than MAX_PER_KIND (kept
 * under an older, higher cap) keeps all it has and stops growing there, never trimmed; the same rule as sync's
 * unionEntries (max of the cap and either side's length), so the two never disagree and nothing loops.
 */
export function unionDepth(...records: Partial<DepthSets>[]): DepthSets {
  const out = emptyDepth();
  for (const k of DEPTH_KINDS) {
    const seen = new Set<string>();
    const perDay = new Map<string, number>();
    let cap = MAX_PER_KIND[k];
    for (const r of records) if (Array.isArray(r[k]) && r[k]!.length > cap) cap = Math.max(cap, keyCount(k, r[k]));
    for (const r of records)
      for (const raw of Array.isArray(r[k]) ? r[k]! : []) {
        if (seen.size >= cap) break;
        const v = normalizeKey(k, raw);
        if (!v || seen.has(v)) continue;
        if (k === "memorize") {
          const d = dayOfKey(v);
          if ((perDay.get(d) ?? 0) >= MEMORIZE_PER_DAY) continue;
          perDay.set(d, (perDay.get(d) ?? 0) + 1);
        }
        seen.add(v);
      }
    out[k] = [...seen];
  }
  return out;
}

/** A saved or synced record, cleaned: current keys only (older ones hashed), each once, within the caps. */
export function cleanDepth(x: unknown): DepthSets {
  const o = obj(x);
  const r: Partial<DepthSets> = {};
  for (const k of DEPTH_KINDS) if (Array.isArray(o[k])) r[k] = o[k] as string[];
  return unionDepth(r);
}

/** Memorize keys counted with the daily cap: each day gives at most MEMORIZE_PER_DAY. */
export function memorizeCount(keys: string[]): number {
  const perDay = new Map<string, number>();
  for (const k of keys) perDay.set(dayOfKey(k), (perDay.get(dayOfKey(k)) ?? 0) + 1);
  let n = 0;
  perDay.forEach((c) => (n += Math.min(c, MEMORIZE_PER_DAY)));
  return n;
}

/** How many of each kind count (Memorize with its daily cap). Adding keys never lowers any of them. */
export function depthCounts(s: Partial<DepthSets>): DepthCounts {
  const out = {} as DepthCounts;
  for (const k of DEPTH_KINDS) {
    const list = Array.isArray(s[k]) ? s[k]! : [];
    out[k] = k === "memorize" ? memorizeCount(list) : list.length;
  }
  return out;
}

/* ---------------- what the study pages already keep ---------------- */

const dayNumber = (day: string) => Math.round(Date.parse(`${day}T12:00:00Z`) / 86_400_000);

/** Chapters ("work/book/chapter") read or heard again RETURN_GAP_DAYS or more after the first day they were (not hashed). */
export function returnedChapters(a: Activity): string[] {
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  for (const [day, d] of Object.entries(a.days ?? {})) {
    const n = dayNumber(day);
    if (!isFinite(n)) continue;
    for (const c of [...(d.ch ?? []), ...(d.hc ?? [])]) {
      if (typeof c !== "string" || !c) continue;
      if (!first.has(c) || n < first.get(c)!) first.set(c, n);
      if (!last.has(c) || n > last.get(c)!) last.set(c, n);
    }
  }
  const out: string[] = [];
  for (const [c, f] of first) if (last.get(c)! - f >= RETURN_GAP_DAYS) out.push(c);
  return out.sort();
}

/**
 * The depth the study pages' own records show now, as hashed keys (`read` gives a stored value as parsed JSON, or
 * null). Pure, so the test can feed it old saves. Memorize isn't read here: only reviews done on this device count.
 */
export function depthFromStores(read: (key: string) => unknown): Partial<DepthSets> {
  // Study paths: each lesson ticked
  const path: string[] = [];
  for (const [id, p] of Object.entries(obj(obj(read("study-paths:v1")).paths))) {
    const done = obj(obj(p).done);
    for (const [wd, v] of Object.entries(done)) if (v === true && /^\d+-\d+$/.test(wd)) path.push(hashKey(`${id}:${wd}`));
  }
  // Slow reading: each journal entry (one passage on one day), however many sittings it has
  const slow: string[] = [];
  const journal = read("va-slow-reading:journal:v1");
  if (Array.isArray(journal))
    for (const e of journal) {
      const id = obj(e).id;
      const sittings = obj(e).sittings;
      if (typeof id === "string" && id && Array.isArray(sittings) && sittings.length) slow.push(hashKey(id));
    }
  return { path, slow };
}

/* ---------------- on the device ---------------- */

let cache: { raw: string | null; sets: DepthSets } | null = null;

/** The kept record (cleaned, older keys hashed; empty where storage is blocked or unreadable). */
export function readDepth(): DepthSets {
  let raw: string | null = null;
  try {
    raw = typeof localStorage === "undefined" ? null : localStorage.getItem(DEPTH_KEY);
  } catch {
    raw = null;
  }
  if (cache && cache.raw === raw) return cache.sets;
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  const sets = cleanDepth(parsed);
  // keys kept before hashing: stored hashed from now on, so the plain ones don't stay on the device either
  const o = obj(parsed);
  const plain = DEPTH_KINDS.some((k) => Array.isArray(o[k]) && (o[k] as unknown[]).some((v) => typeof v !== "string" || !(k === "memorize" ? HASHED_DAY : HASHED).test(v)));
  if (plain) {
    const next = JSON.stringify(sets);
    try {
      localStorage.setItem(DEPTH_KEY, next);
      raw = next;
    } catch {
      /* private browsing: hashed again next time */
    }
  }
  cache = { raw, sets };
  return sets;
}

/** Save `next` if it holds more keys than what's kept (never fewer); true if it grew. */
function save(next: DepthSets, fromSync = false): boolean {
  const kept = readDepth();
  if (!DEPTH_KINDS.some((k) => next[k].length > kept[k].length)) return false;
  try {
    localStorage.setItem(DEPTH_KEY, JSON.stringify(next));
  } catch {
    return false; // private browsing or full: counted another time
  }
  if (!fromSync) touch("depth");
  if (typeof window !== "undefined") window.dispatchEvent(new Event(DEPTH_EVENT));
  return true;
}

/** One more thing done in depth (`key` in plain words; it is hashed here). Each counts once, ever. */
export function noteDepth(kind: Exclude<DepthKind, "memorize">, key: string) {
  if (!key) return;
  save(unionDepth(readDepth(), { [kind]: [hashKey(key)] }));
}

const PLAN_DAY_COUNT = "va-depth-plan-day:v1";
/**
 * A day of a book plan read (`key`: "<plan id>@<since>#<first>-<last chapter>", book-plan-progress.ts planDayKeys;
 * hashed here). Once per plan day ever, and at most
 * PLAN_DAYS_PER_DAY new ones a day on this device (`today`: local YYYY-MM-DD); a day past the cap is counted on a later
 * day, when it is seen again. True if it was counted now.
 */
export function notePlanDay(key: string, today: string): boolean {
  if (!key || !DAY.test(today)) return false;
  const h = hashKey(key);
  const kept = readDepth();
  if (kept.plan.indexOf(h) >= 0) return false;
  let count = { d: today, n: 0 };
  try {
    const c = obj(JSON.parse(localStorage.getItem(PLAN_DAY_COUNT) ?? "null"));
    if (c.d === today && typeof c.n === "number") count = { d: today, n: c.n };
  } catch {
    /* unreadable: a fresh count */
  }
  if (count.n >= PLAN_DAYS_PER_DAY) return false;
  if (!save(unionDepth(kept, { plan: [h] }))) return false;
  try {
    localStorage.setItem(PLAN_DAY_COUNT, JSON.stringify({ d: today, n: count.n + 1 }));
  } catch {
    /* private browsing */
  }
  return true;
}

/** A Memorize card reviewed here today (memorize.tsx): once per card per day, at most MEMORIZE_PER_DAY a day. */
export function noteMemorizeReview(cardId: string, day: string) {
  if (!cardId || !DAY.test(day)) return;
  save(unionDepth(readDepth(), { memorize: [memorizeKey(cardId, day)] }));
}

const readJson = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

/**
 * Fold what the study pages show now (and the chapters come back to, from `a`) into the kept record, so it stays
 * counted even if those pages' data is cleared later. Cheap when nothing is new (no write). Progress calls it as it
 * checks badges; sync calls it before sending.
 */
export function keepDepth(a?: Activity): DepthSets {
  const kept = readDepth();
  if (typeof localStorage === "undefined") return kept;
  const live = depthFromStores(readJson);
  if (a) live.returned = returnedChapters(a).map(hashKey);
  const next = unionDepth(kept, live);
  return save(next) ? next : kept;
}

/** Another device's record, from sync: joined after this one's (this device's keys first; nothing taken away). */
export function setDepthFromSync(theirs: unknown) {
  save(unionDepth(readDepth(), cleanDepth(theirs)), true);
}
