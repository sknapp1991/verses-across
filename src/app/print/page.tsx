/**
 * /print?p=…: a book, a whole work or a picked bundle, laid out for the browser's own "Save as PDF"
 * (src/lib/print-book.ts has the address format). The page checks the selection (a version that may not be copied,
 * or an unknown one, is a 404); the text itself is fetched and laid out in the browser from the same book files the
 * reader uses, so the server does almost no work however big the selection is. Never indexed.
 */
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { PrintView } from "@/components/print-view";
import { getVersion, sideOfWork, versionsForWork } from "@/lib/catalog";
import { loadOfflineIndex } from "@/lib/landing-server";
import { booksFor, MAX_BYTES, parseSelection, pdfBlocked, pdfVersionFor, printHref, selectionBytes, type ResolvedItem } from "@/lib/print-book";
import { printTitle } from "@/lib/print-title";
import { ORIGINS, SITE_SIDE } from "@/lib/site";

export const dynamic = "force-dynamic";

type Search = Promise<{ p?: string | string[] }>;

async function selection(searchParams: Search) {
  const { p } = await searchParams;
  const items = typeof p === "string" ? parseSelection(p) : null;
  if (!items) return null;
  if (items.some((i) => pdfBlocked(getVersion(i.version)!))) return null;
  const index = await loadOfflineIndex();
  // without it the sizes aren't known, and the cap wouldn't hold
  if (!index) return null;
  return { p: p as string, items, index, resolved: items.map((i) => booksFor(i, index)!) };
}

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const s = await selection(searchParams);
  if (!s) notFound();
  return { title: printTitle(s.resolved), robots: { index: false, follow: false } };
}

export default async function PrintPage({ searchParams }: { searchParams: Search }) {
  const s = await selection(searchParams);
  if (!s) notFound();
  const { items, index, resolved, p } = s;
  // the other site's books are printed there
  const sides = new Set(resolved.map((r) => sideOfWork(r.version.work)));
  if (!sides.has(SITE_SIDE)) {
    if (sides.size > 1) notFound();
    permanentRedirect(`${ORIGINS[[...sides][0]]}/print?p=${p}`);
  }
  // one book, asked for in a version that hasn't got it: a version that has
  if (items.length === 1 && items[0].books?.length === 1 && !resolved[0].books.length) {
    const other = pdfVersionFor(resolved[0].version.work, [], index, items[0].books[0]);
    if (other) redirect(printHref([{ version: other.id, books: items[0].books }]));
  }
  if (resolved.some((r) => !r.books.length)) notFound();
  const bytes = selectionBytes(resolved, index);
  // the other versions a single item can be switched to
  const one: ResolvedItem | null = resolved.length === 1 ? resolved[0] : null;
  const choices = one
    ? versionsForWork(one.version.work)
        .filter((v) => !pdfBlocked(v))
        .filter((v) => {
          const has = index?.texts[`${v.work}/${v.id}`]?.books;
          return !has || (one.whole ? Object.keys(has).length > 0 : one.books.every((b) => !!has[b.id]));
        })
        .map((v) => ({ id: v.id, label: `${v.abbr} · ${v.name}` }))
    : [];
  return (
    <PrintView
      key={p}
      sel={p}
      items={resolved.map((r) => ({ version: r.version.id, books: r.books.map((b) => b.id), whole: r.whole }))}
      bytes={bytes}
      tooBig={bytes > MAX_BYTES}
      choices={choices}
    />
  );
}
