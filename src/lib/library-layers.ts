/**
 * Library layers (Skylar, Dec 2: "some of the stuff under christianity I wouldnt count as scripture, but more as
 * commentary to scripture ... compartmentalized ... still intuitive to get to and readily available").
 *
 * Each tradition's shelves (catalog collections) sit in one of three layers, in this order:
 *  1. "scripture": what the tradition itself reads as scripture (shown open);
 *  2. "beyond": "Beyond the canon": books some churches or schools count as scripture and others don't, or texts
 *     read beside scripture (Islam's Hadith); collapsed, with a count;
 *  3. "teaching": "Teaching & commentary": commentary, theology, law, philosophy and legends; collapsed, with a count.
 * A collection's layer is its optional `layer` in data/catalog.json ("scripture" when absent). A tradition may rename a
 * layer for itself (`layers` on the religion: Judaism's "Oral Torah, commentary & later writings", Islam's "Hadith").
 * A layer with nothing in it doesn't show, and a tradition with only scripture shows as it always did (no layer rows).
 * Library Across's shelves have no layers.
 *
 * Plain functions: no React, no storage, so scripts/test-layers.mts can check them.
 */

export type Layer = "scripture" | "beyond" | "teaching";
export const LAYERS: readonly Layer[] = ["scripture", "beyond", "teaching"];
export const LAYER_LABELS: Record<Layer, string> = {
  scripture: "Scripture",
  beyond: "Beyond the canon",
  teaching: "Teaching & commentary",
};

type Col = { id: string; layer?: Layer; section?: string; items: { work?: string; id: string; chapters?: number; status?: string }[] };

/**
 * Where a shelf goes this time: an override first, else its `layer`, else scripture.
 *
 * The hook for a future "canon" setting (not built): a reader who reads, say, the Catholic or Ethiopian Bible would
 * pass overrides that move those shelves into Scripture, e.g. { "christianity/apocrypha": "scripture" }. Keys are
 * "<religion id>/<collection id>".
 */
export type LayerOverrides = Readonly<Record<string, Layer>>;
export const layerOf = (religionId: string, c: Col, overrides?: LayerOverrides): Layer => overrides?.[`${religionId}/${c.id}`] ?? c.layer ?? "scripture";

/** A tradition's shelves by layer, in layer order (each keeping the catalog's order); empty layers left out. */
export function layerGroups<C extends Col>(religionId: string, cols: readonly C[], overrides?: LayerOverrides): { layer: Layer; cols: C[] }[] {
  return LAYERS.map((layer) => ({ layer, cols: cols.filter((c) => layerOf(religionId, c, overrides) === layer) })).filter((g) => g.cols.length > 0);
}

/** Whether a tradition shows layer rows: not when everything it has is scripture (it looks as it always did). */
export const hasLayers = (groups: readonly { layer: Layer }[]) => groups.some((g) => g.layer !== "scripture");

/** A layer's name in a tradition (its own label when it has one). */
export const layerLabel = (religion: { layers?: Partial<Record<Layer, string>> }, layer: Layer) => religion.layers?.[layer] ?? LAYER_LABELS[layer];

/**
 * What a closed layer holds: its shelves as the menu shows them (shelves gathered under one `section`, like the
 * Ethiopian Orthodox canon, are one row, so they count once), and its readable books (a book on two shelves, like
 * 1 Enoch, counts once; "coming soon" books don't count).
 */
export function layerCount(cols: readonly Col[]): { shelves: number; books: number } {
  const seen = new Set<string>();
  for (const c of cols) for (const i of c.items) if (i.work && i.chapters && i.status !== "coming-soon") seen.add(`${i.work}/${i.id}`);
  const rows = new Set(cols.map((c) => (c.section ? `s:${c.section}` : `c:${c.id}`)));
  return { shelves: rows.size, books: seen.size };
}

/** "3 shelves, 21 books"; a layer of one shelf shows its books straight away, so just "9 books". */
export function countLine({ shelves, books }: { shelves: number; books: number }): string {
  const b = `${books} ${books === 1 ? "book" : "books"}`;
  return shelves > 1 ? `${shelves} shelves, ${b}` : b;
}

/** A layer of one shelf (and no section) shows that shelf's books directly under the layer row (one tap, not two). */
export const flatLayer = (cols: readonly Col[]) => cols.length === 1 && !cols[0].section && cols[0].items.length > 1;

/**
 * A layer that holds a single book (one shelf of one book, like Yoga's Hatha Yoga Pradipika) shows that book in the
 * layer's place, named with the layer, instead of a row that hides one book.
 */
export const soleBook = (cols: readonly Col[]) => cols.length === 1 && !cols[0].section && cols[0].items.length === 1;

/**
 * Whether a layer row is open. Scripture: open. The others: closed, unless it holds the book being read (always
 * opened for it), or Advanced's "Show all layers open" is on (Simple ignores that setting). `toggled` is the reader's
 * own tap on this row, which wins (a reader may close even the current book's layer; "Show where I am" reopens it,
 * and opening another book clears that tap for the new book's layer: see `forgetForBook`).
 */
export function layerOpen(o: { layer: Layer; holdsCurrent: boolean; simple: boolean; allOpen: boolean; toggled?: boolean }): boolean {
  if (o.toggled !== undefined) return o.toggled;
  if (o.layer === "scripture" || o.holdsCurrent) return true;
  return !o.simple && o.allOpen;
}

/** The menu's row id for a layer of a tradition. */
export const layerId = (religionId: string, layer: Layer) => `l:${religionId}/${layer}`;

/**
 * When the reader opens another book, its layer must open: drop any earlier tap that closed that layer row (ids in
 * `path` that are layer ids). Everything else the reader opened or closed stays as it was.
 */
export function forgetForBook(toggled: Readonly<Record<string, boolean>>, path: Iterable<string>): Record<string, boolean> {
  const next = { ...toggled };
  let changed = false;
  for (const id of path)
    if (id.startsWith("l:") && id in next) {
      delete next[id];
      changed = true;
    }
  return changed ? next : (toggled as Record<string, boolean>);
}
