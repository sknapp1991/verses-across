"use client";
/**
 * Books whose title or author matches a search (src/lib/book-match.ts), as links: above the passage hits in the
 * Library's all-books search, and in the left list for the other site's books ("plato" on Library Across: "On Verses
 * Across: Plato, The Republic"). User test Dec 23, H4/H5.
 */
import Link from "next/link";
import { findBooks, type BookMatch } from "@/lib/book-match";
import { SITE_NAMES, SITE_SIDE, type Side } from "@/lib/site";

export function BookMatches({
  query,
  side = SITE_SIDE,
  only,
  limit = 6,
  heading,
  onNavigate,
}: {
  query: string;
  side?: Side;
  /** "here": this side's books only; "other": only the other site's */
  only?: "here" | "other";
  limit?: number;
  heading?: string;
  onNavigate?: () => void;
}) {
  const list = findBooks(query, side, 40)
    .filter((m) => (only === "here" ? m.side === side : only === "other" ? m.side !== side : true))
    .slice(0, limit);
  if (!list.length) return null;
  return (
    <div className="space-y-1">
      {heading && <p className="px-1 text-xs font-semibold uppercase tracking-wide text-faint">{heading}</p>}
      <ul className="space-y-1">
        {list.map((m) => (
          <BookMatchRow key={`${m.work}/${m.book}`} m={m} side={side} onNavigate={onNavigate} />
        ))}
      </ul>
    </div>
  );
}

function BookMatchRow({ m, side, onNavigate }: { m: BookMatch; side: Side; onNavigate?: () => void }) {
  const away = m.side !== side;
  const sub = [m.byline, away ? `On ${SITE_NAMES[m.side]}` : `${m.entry.religion.name} · ${m.entry.collection.name}`].filter(Boolean).join(" · ");
  return (
    <li>
      <Link href={m.href} onClick={onNavigate} className="flex min-h-11 flex-col justify-center rounded-lg border border-line px-3 py-1.5 hover:border-accent">
        <span className="font-medium text-accent">
          {m.name}
          {away && <span aria-hidden> ↗</span>}
        </span>
        {sub && <span className="text-xs text-faint">{sub}</span>}
      </Link>
    </li>
  );
}
