/**
 * The books inside the reader's chosen scriptures (the canon picker: my-scriptures.ts PRESETS / ADDONS, the Bible canon
 * of library-layers.ts), so a plan the helper proposes stays in them. Worker-side (reads the catalog); the same shelf
 * rules as the menu: a switched-off add-on sets its shelves aside, and so does the canon (Protestant hides the Catholic shelves).
 */
import { catalog } from "../catalog";
import { cleanChoice, cleanOff, effectiveCanon, effectiveOff, hiddenShelves } from "../my-scriptures";
import { canonOverrides, isCanon } from "../library-layers";

export type ScopeInput = { trads?: readonly string[]; off?: readonly string[]; canon?: string };

/** "work/book" ids the reader's choice includes; null = everything (no choice). */
export function allowedBooks(scope: ScopeInput | null | undefined): Set<string> | null {
  const trads = cleanChoice(scope?.trads).filter((id) => catalog.religions.some((r) => r.id === id));
  if (!trads.length) return null;
  const off = effectiveOff(trads, cleanOff(scope?.off));
  const canon = effectiveCanon(isCanon(scope?.canon) ? scope!.canon : "any", trads, off);
  const over = canonOverrides(canon as Parameters<typeof canonOverrides>[0]);
  const set = new Set<string>();
  for (const id of trads) {
    const r = catalog.religions.find((x) => x.id === id)!;
    const hide = hiddenShelves(id, r.collections.map((c) => c.id), off);
    for (const c of r.collections) {
      if (hide.has(c.id) || over[`${id}/${c.id}`] === "hidden") continue;
      for (const i of c.items) if (i.work) set.add(`${i.work}/${i.id}`);
    }
  }
  return set;
}
