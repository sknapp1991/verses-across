/** The name of a print selection: its page title, and so the PDF's suggested file name. */
import { workName } from "./landing";
import type { ResolvedItem } from "./print-book";

export function itemName(it: Pick<ResolvedItem, "version" | "books" | "whole">): string {
  if (it.books.length === 1) return it.books[0].name;
  const name = workName(it.version.work);
  return it.whole ? name : `${name} (${it.books.length} books)`;
}

export const printTitle = (items: readonly ResolvedItem[]) =>
  items.length === 1 ? `${itemName(items[0])} (${items[0].version.abbr})` : items.map(itemName).join(" + ");
