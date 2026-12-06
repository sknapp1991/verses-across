"use client";
/**
 * "Go deeper" under a Bible chapter in the reader (hub 3f0f602e, in preview with the new landing pages:
 * landing-preview.ts, its cheap check: no founder signature on every chapter): the articles that cite a verse in this chapter, and Time and place when its map has places
 * for it. Only real matches (public/go-deeper.json, built by scripts/build-go-deeper.mts); nothing shows otherwise.
 */
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { useNewLandings } from "@/lib/landing-preview";

type GoMap = { titles: Record<string, string>; ch: Record<string, { a?: string[]; p?: 1 }> };
let data: Promise<GoMap | null> | null = null;
const load = () =>
  (data ??= fetch("/go-deeper.json")
    .then((r) => (r.ok ? (r.json() as Promise<GoMap>) : null))
    .catch(() => null));

export function GoDeeper({ work, book, chapter }: { work: string; book: string; chapter: number }) {
  const on = useNewLandings({ cheap: true });
  const [map, setMap] = useState<GoMap | null>(null);
  useEffect(() => {
    if (!on || work !== "bible") return;
    let live = true;
    void load().then((m) => live && setMap(m));
    return () => {
      live = false;
    };
  }, [on, work]);
  if (!on || work !== "bible" || !map) return null;
  const hit = map.ch[`${book}/${chapter}`];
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
