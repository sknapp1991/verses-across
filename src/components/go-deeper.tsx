"use client";
/**
 * "Go deeper" under a Bible chapter in the reader (hub 3f0f602e): the articles that cite a verse in this chapter, and
 * Time and place when its map has places for it. Only real matches (public/go-deeper.json, built by
 * scripts/build-go-deeper.mts, which scripts/build-articles.mts runs); nothing shows otherwise. The JSON (about 15 KB,
 * 2.5 KB gzipped) is fetched once per visit, only when a Bible chapter is shown and only after it has painted.
 */
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";

type GoMap = { titles: Record<string, string>; ch: Record<string, { a?: string[]; p?: 1 }> };
let data: Promise<GoMap | null> | null = null;
const load = () =>
  (data ??= fetch("/go-deeper.json")
    .then((r) => (r.ok ? (r.json() as Promise<GoMap>) : null))
    .then((m) => (m && m.ch && m.titles ? m : null))
    .then((m) => {
      if (!m) data = null; // a failed load can be tried again on the next chapter
      return m;
    })
    .catch(() => {
      data = null;
      return null;
    }));

export function GoDeeper({ work, book, chapter }: { work: string; book: string; chapter: number }) {
  const [map, setMap] = useState<GoMap | null>(null);
  useEffect(() => {
    if (work !== "bible") return;
    let live = true;
    // after the chapter has painted: when the browser is idle (Safari 15.6 has no requestIdleCallback: a short timeout)
    const go = () => void load().then((m) => live && setMap(m));
    const idle = typeof window.requestIdleCallback === "function";
    const id = idle ? window.requestIdleCallback(go, { timeout: 2000 }) : window.setTimeout(go, 300);
    return () => {
      live = false;
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, [work]);
  if (work !== "bible" || !map) return null;
  const hit = map.ch?.[`${book}/${chapter}`];
  const articles = (hit?.a ?? []).filter((s) => map.titles[s]).slice(0, 3);
  if (!articles.length && !hit?.p) return null;
  const links = [
    ...articles.map((s) => ({ href: `/articles/${s}`, text: map.titles[s], kind: "Article" })),
    ...(hit?.p ? [{ href: `/time-and-place?ch=${book}.${chapter}`, text: "the places in this chapter on a map", kind: "Time and place" }] : []),
  ];
  return (
    <nav aria-label="Go deeper" className="mx-auto max-w-3xl px-4 pt-6 text-sm leading-relaxed text-muted md:px-8">
      <span className="font-medium text-ink">Go deeper: </span>
      {links.map((l, i) => (
        <Fragment key={l.href}>
          {i > 0 && " · "}
          <Link href={l.href} className="inline-block py-2.5 text-accent underline-offset-2 hover:underline">
            {l.text}
          </Link>
          <span className="text-faint"> ({l.kind === "Article" ? "article" : "Time and place"})</span>
        </Fragment>
      ))}
    </nav>
  );
}
