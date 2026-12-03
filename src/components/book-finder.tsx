"use client";
/**
 * "Find a book" on the not-found page (src/app/not-found.tsx): type a book's name (and a chapter, "John 3") and pick
 * it from the list. Only this site's books; nothing is sent anywhere.
 */
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { booksOfWork, catalog, chapterTitle, readHref, sideOfWork } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

type Book = { work: string; book: string; name: string; key: string; chapters: number; where: string };
let all: Book[] | null = null;
function books(): Book[] {
  if (!all)
    all = catalog.works
      .filter((w) => sideOfWork(w.id) === SITE_SIDE)
      .flatMap((w) => booksOfWork(w.id).map((b) => ({ work: w.id, book: b.id, name: b.name, key: norm(b.name), chapters: b.chapters ?? 1, where: `${b.religion.name} · ${b.collection.name}` })));
  return all;
}

export function BookFinder() {
  const id = useId();
  const [q, setQ] = useState("");
  const hits = useMemo(() => {
    const m = /^(.*?)\s*(\d+)?$/.exec(norm(q));
    const name = m?.[1] ?? "";
    if (name.length < 2) return [];
    const ch = m?.[2] ? Number(m[2]) : 1;
    const list = books();
    const starts = list.filter((b) => b.key.startsWith(name));
    const inside = list.filter((b) => !b.key.startsWith(name) && b.key.indexOf(name) >= 0);
    return starts
      .concat(inside)
      .slice(0, 8)
      .map((b) => {
        const chapter = Math.min(Math.max(ch, 1), b.chapters);
        const entry = booksOfWork(b.work).find((x) => x.id === b.book);
        return { ...b, href: readHref({ work: b.work, book: b.book, chapter }), title: chapter > 1 ? chapterTitle(entry, chapter, b.name) : b.name };
      });
  }, [q]);
  return (
    <div className="rounded-2xl border border-line bg-panel p-4">
      <label htmlFor={id} className="block font-medium text-ink">
        Find a book
      </label>
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={SITE_SIDE === "library" ? "A title, like Pride and Prejudice" : "A name, like John 3 or Dhammapada"}
        autoComplete="off"
        className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink placeholder:text-faint focus:border-accent focus:outline-none"
      />
      {hits.length > 0 && (
        <ul className="mt-3 space-y-1">
          {hits.map((h) => (
            <li key={`${h.work}/${h.book}`}>
              <Link href={h.href} className="flex min-h-10 flex-col justify-center rounded-lg px-2 py-1 hover:bg-raised">
                <span className="font-medium text-accent">{h.title}</span>
                <span className="text-xs text-faint">{h.where}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && !hits.length && <p className="mt-3 text-sm">No book by that name here.</p>}
    </div>
  );
}
