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
