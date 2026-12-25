/**
 * The entry-by-entry merge behind sync (sync.ts mergeArea), kept pure so scripts/test-sync-merge.mts can check it:
 * each key's newest change wins; a key this device had and no longer has becomes a removal marker.
 */

/** key -> when it last changed and its value as JSON (null = removed). */
export type Entries = Record<string, { at: number; v: string | null }>;

export type MergeOptions = {
  /** when this device's own changes count as made (the area's last local change) */
  stamp: number;
  /** a newer stamp for one entry of its own (a highlight's own time), else `stamp` */
  stampFor?: (key: string, v: string) => number | undefined;
  /** never take an entry back: no removal markers, and synced removals are ignored (Garland's finds) */
  keepsAll?: boolean;
  /** removal markers older than this many ms are forgotten (with `today`) */
  forgetAfter?: number;
  today?: number;
};

/** 90 days, as the study items' deletions (study.ts). */
export const TOMBSTONE_DAYS = 90;

/**
 * This device's values (`now`), what was last synced from it (`known`) and the server's entries (`remote`, null when
 * there is no server copy yet): the merged entries.
 */
export function mergeEntries(now: Record<string, string>, remote: Entries | null, known: Entries, o: MergeOptions): Entries {
  const mine: Entries = { ...known };
  for (const [k, v] of Object.entries(now)) if (mine[k]?.v !== v) mine[k] = { at: Math.max(o.stamp, o.stampFor?.(k, v) ?? 0), v };
  if (!o.keepsAll) for (const [k, e] of Object.entries(mine)) if (e.v !== null && !(k in now)) mine[k] = { at: o.stamp, v: null };
  const merged: Entries = { ...mine };
  for (const [k, e] of Object.entries(remote ?? {})) if ((!merged[k] || e.at >= merged[k].at) && !(o.keepsAll && e.v === null)) merged[k] = e;
  if (o.keepsAll) for (const [k, e] of Object.entries(merged)) if (e.v === null) delete merged[k];
  if (o.forgetAfter && o.today) for (const [k, e] of Object.entries(merged)) if (e.v === null && o.today - e.at > o.forgetAfter) delete merged[k];
  return merged;
}

/**
 * The areas to upload: this client's merged ones, and any area a newer client wrote that this one doesn't know yet
 * (kept as it came, so an older client never drops a newer one's data).
 */
export function withUnknownAreas<A extends string>(mine: Record<A, Entries>, remote: Partial<Record<string, Entries>> | undefined): Record<string, Entries> {
  const out: Record<string, Entries> = {};
  for (const [k, e] of Object.entries(remote ?? {})) if (e && !(k in mine)) out[k] = e;
  return { ...out, ...mine };
}

/**
 * Entries that carry their own time inside the value (the private lab's learning-path notes, "lp:n:" keys in the "lab"
 * area): the area-wide stamp would let an older offline edit beat a newer one, so where both sides hold a different
 * value, keep the one written later by its own time (on a tie, or with no times, the synced copy, as everywhere).
 * Changes `merged` in place, stamping the kept value just above both sides so every device takes it.
 */
export function resolveByOwnTime(
  merged: Entries,
  now: Record<string, string>,
  remote: Entries | null,
  match: (k: string) => boolean,
  timeOf: (v: string) => number,
): void {
  for (const [k, e] of Object.entries(remote ?? {})) {
    if (!match(k) || !e.v || !now[k] || e.v === now[k]) continue;
    const v = timeOf(now[k]) > timeOf(e.v) ? now[k] : e.v;
    merged[k] = { at: Math.max(e.at, merged[k]?.at ?? 0) + 1, v };
  }
}

/**
 * Keys an older client doesn't know (settings' addonsOn, the late add-ons' opt-in record): it merges them in, then marks
 * them removed on its next sync, and a device joining after that would start without them. A new client never removes
 * these keys itself, so a removal here with a real value on this device is put back, stamped just above the removal so
 * every device takes it again. `empty` is the key's no-value JSON (nothing to put back). Changes `merged` in place.
 */
export function restoreDropped(merged: Entries, now: Record<string, string>, keys: readonly string[], empty = "[]"): void {
  for (const k of keys) {
    const e = merged[k];
    if (e && e.v === null && now[k] !== undefined && now[k] !== empty) merged[k] = { at: e.at + 1, v: now[k] };
  }
}

/**
 * The other half of restoreDropped: an empty record this device never synced a value for is its default, not a choice,
 * so it isn't sent (a device joining while an older client has the key marked removed would otherwise upload its
 * empty default over the opt-in another device puts back). Returns `now` without those keys.
 */
export function withoutUnsentEmpty(now: Record<string, string>, known: Entries, keys: readonly string[], empty = "[]"): Record<string, string> {
  const out = { ...now };
  for (const k of keys) if (out[k] === empty && !known[k]?.v) delete out[k];
  return out;
}

/**
 * Rest days a week (settings' restDays): each device has the default, 1, without ever choosing it, so an unsynced 1 is
 * not sent (it mustn't beat another device's 0 or 2); once a value has synced, a change back to 1 is sent like any other.
 * An older client doesn't know the key and marks it removed, so it is put back (restoreDropped, whatever its value).
 */
export const withoutUnsentRestDays = (now: Record<string, string>, known: Entries) => withoutUnsentEmpty(now, known, ["restDays"], "1");
export const restoreRestDays = (merged: Entries, now: Record<string, string>) => restoreDropped(merged, now, ["restDays"], "");

/** A learning-path note's own time: the entry is JSON of a string that holds JSON {t, x}; older plain notes have none (0). */
export function noteTime(v: string): number {
  try {
    const inner = JSON.parse(v) as unknown;
    if (typeof inner !== "string") return 0;
    const t = (JSON.parse(inner) as { t?: unknown }).t;
    return typeof t === "number" && isFinite(t) ? t : 0;
  } catch {
    return 0;
  }
}

/** A value that should be a JSON list of strings, as that list ([] when it isn't one). */
function stringList(v: string | null | undefined): string[] {
  if (!v) return [];
  try {
    const x = JSON.parse(v) as unknown;
    return Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Add-only lists (depth for experience, depth.ts, Dec 23: each entry a JSON list of keys): where this device and the
 * synced copy both hold a list, keep the two joined (sorted, each key once), stamped just above both so every device takes
 * it. A list is never replaced by a shorter one. `max` (a number, or one per key) keeps a list from growing past that
 * many: this device's keys are kept first, then the synced ones fill the rest, so the result is never below either side
 * when each side is within it. Changes `merged` in place (run it after mergeEntries with keepsAll).
 */
export function unionEntries(merged: Entries, now: Record<string, string>, remote: Entries | null, max: number | ((key: string) => number) = 5000): void {
  const keys = new Set([...Object.keys(now), ...Object.keys(remote ?? {})]);
  keys.forEach((k) => {
    const mine = stringList(now[k]);
    const theirs = stringList(remote?.[k]?.v);
    if (!mine.length && !theirs.length) return;
    const cap = Math.max(typeof max === "number" ? max : max(k), mine.length, theirs.length);
    const kept = new Set<string>();
    for (const v of [...mine, ...theirs]) {
      if (kept.size >= cap) break;
      kept.add(v);
    }
    const v = JSON.stringify([...kept].sort());
    if (merged[k]?.v === v) return;
    merged[k] = { at: Math.max(remote?.[k]?.at ?? 0, merged[k]?.at ?? 0) + 1, v };
  });
}
