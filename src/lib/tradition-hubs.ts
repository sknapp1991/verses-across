/**
 * Tradition hubs: each tradition's own page at /traditions/<id> (src/app/traditions/[id]), the address search engines
 * get for it. The app keeps opening a tradition in place, beside the menu (/read?tradition=<id>, tradition-ids.ts
 * traditionHref); that address names the hub as its main copy (canonical), so both read the same to search.
 *
 * Small and plain (the catalog and the ids only, no page text), so the reader's breadcrumb can link a hub too
 * (directory.ts traditionPageHref).
 * Which traditions have one: those with a landing page (tradition-ids.ts) and at least one readable work on this site
 * (Psychology's books are Library Across's, so it has none: its link stays the directory's).
 */
import { catalog, sideOfWork } from "./catalog";
import { SITE_SIDE, type Side } from "./site";
import { TRADITION_PAGE_IDS, type TraditionPageId } from "./tradition-ids";

/** A hub's address. */
export const hubPath = (id: string) => `/traditions/${id}`;

/** The works of a tradition's shelves that can be read (no "coming soon"), each once, in shelf order. */
export function traditionWorkIds(id: string): string[] {
  const r = catalog.religions.find((x) => x.id === id);
  const out: string[] = [];
  for (const c of r?.collections ?? []) for (const it of c.items) if (it.work && it.status !== "coming-soon" && !out.includes(it.work)) out.push(it.work);
  return out;
}

const cache = new Map<Side, TraditionPageId[]>();
/** The traditions with a hub on a site (only Verses Across has them), in the library menu's order. */
export function hubIds(side: Side = SITE_SIDE): TraditionPageId[] {
  let ids = cache.get(side);
  if (!ids) {
    ids = side === "scriptures" ? TRADITION_PAGE_IDS.filter((id) => traditionWorkIds(id).some((w) => sideOfWork(w) === side)) : [];
    cache.set(side, ids);
  }
  return ids;
}

export const hasHub = (id: string, side: Side = SITE_SIDE): id is TraditionPageId => (hubIds(side) as readonly string[]).includes(id);
