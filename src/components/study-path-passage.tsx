"use client";
/**
 * A study path reading's text, shown right on the day (Study paths v2, my brother's hub ticket 67f64799: "embed the
 * reading, minimize jumping back and forth"). The verses the day names, or the whole chapter: its first verses with
 * "Show the whole chapter" (no jump). Read in the reader's first chosen version for that work (Settings), else the
 * site's default; a version without the chapter falls through to the next. Loaded through the reader's own book cache
 * (chapter-store.ts fetchBook), so opening the reading in the reader afterwards costs nothing.
 *
 * When nothing loads (offline, a work whose texts live elsewhere), it says so and offers the reader link instead.
 * Rendered only on the client after a day is opened (study-paths.tsx), and the fetch is in an effect: prerender safe.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { defaultVersionIds, getVersion, parseVersionParam } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import { useSettings } from "@/lib/settings";

/** A whole chapter shows this many verses until "Show the whole chapter" (a few more than this show at once). */
const FIRST = 12;

/** `id`: "chapter:verse" of the cell; `label`: its number as this version prints it; `note`: why it is here. */
type Line = { id: string; label: string; t: string; note?: string };
type Cell = { v: string; t: string; n?: string; to?: string; cont?: string };
type Got = { key: string; version: string; lines: Line[] } | { key: string; failed: true };

export function StudyPathPassage({
  parts,
  href,
  label,
}: {
  parts: { work: string; book: string; chapter: number; verse?: string; endVerse?: string };
  /** The reading in the reader (with ?path=&day=), for the fallback. */
  href: string;
  label: string;
}) {
  const settings = useSettings();
  const saved = parseVersionParam(parts.work, settings.versions[parts.work]?.join(","));
  // the reader's own choice first, then the defaults (one version: the day stays short on a phone)
  const tries = [...new Set([...saved, ...defaultVersionIds(parts.work)])];
  const key = `${parts.work}/${parts.book}/${parts.chapter}:${parts.verse ?? ""}-${parts.endVerse ?? ""}/${tries.join(",")}`;
  const [got, setGot] = useState<Got | null>(null);
  const [whole, setWhole] = useState(false);
  // "Try again" after a failed load (fetchBook forgets a failed request, so the next try fetches afresh)
  const [attempt, setAttempt] = useState(0);
  // "Show the whole chapter" goes away once pressed: focus moves to the first verse it showed
  const more = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (whole) more.current?.focus({ preventScroll: true });
  }, [whole]);

  useEffect(() => {
    let live = true;
    const from = parts.verse ? parseInt(parts.verse, 10) : NaN;
    const to = parts.endVerse ? parseInt(parts.endVerse, 10) : from;
    const ch = parts.chapter;
    const label = (x: Cell, c: number) => x.n ?? `${c === ch ? "" : `${c}:`}${x.v}${x.to ? `–${x.to}` : ""}`;
    /**
     * The verses asked for (all of them, for a whole chapter). A verse this version has combined with an earlier one
     * (`cont`: "c:v", the reader's "↑ see v. 2") brings in that cell, once, so the text is whole and in this version.
     */
    const pick = (chapters: Record<string, { verses: Cell[] } | undefined>) => {
      const out: Line[] = [];
      const seen = new Set<string>();
      for (const x of chapters[String(ch)]?.verses ?? []) {
        const n = parseInt(x.v, 10);
        if (isFinite(from) && !(n >= from && n <= (isFinite(to) ? to : from))) continue;
        if (x.cont) {
          const [c, vv] = x.cont.split(":");
          const at = chapters[c]?.verses.find((y) => y.v === vv && !y.cont && y.t);
          const id = `${c}:${vv}`;
          if (at && !seen.has(id)) {
            seen.add(id);
            out.push({ id, label: label(at, Number(c)), t: at.t, note: `Verse ${x.v} is part of ${Number(c) === ch ? `verse ${vv}` : x.cont} in this version.` });
          }
          continue;
        }
        const id = `${ch}:${x.v}`;
        if (x.t && !seen.has(id)) {
          seen.add(id);
          out.push({ id, label: label(x, ch), t: x.t });
        }
      }
      return out;
    };
    (async () => {
      for (const id of tries) {
        try {
          const b = await fetchBook(parts.work, id, parts.book);
          const lines = pick(b.chapters as Record<string, { verses: Cell[] } | undefined>);
          if (lines.length) return { key, version: id, lines };
        } catch {
          /* (this version lacks the book, or the network failed: try the next) */
        }
      }
      return { key, failed: true as const };
    })().then((g) => {
      if (live) setGot(g);
    });
    return () => {
      live = false;
    };
    // (`tries` is spelled out in `key`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const now = got && got.key === key ? got : null;
  if (!now)
    return (
      <p className="animate-pulse py-2 text-sm text-muted motion-reduce:animate-none" role="status">
        Loading the text…
      </p>
    );
  if ("failed" in now)
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1 text-sm text-muted">
        <span>This text couldn&rsquo;t be shown here.</span>
        <button
          type="button"
          onClick={() => {
            setGot(null);
            setAttempt((a) => a + 1);
          }}
          className="min-h-9 rounded-lg border border-line px-3 text-ink hover:bg-raised"
        >
          Try again
        </button>
        <Link href={href} className="font-medium text-accent underline-offset-2 hover:underline">
          Open {label} in the reader →
        </Link>
      </div>
    );

  const v = getVersion(now.version);
  const long = !parts.verse && now.lines.length > FIRST + 3;
  const shown = long && !whole ? now.lines.slice(0, FIRST) : now.lines;
  return (
    <div>
      <div dir={v?.dir ?? "ltr"} lang={v?.language} className="space-y-2 font-serif text-[1.0625rem] leading-relaxed text-ink">
        {shown.map((x, i) => (
          <p key={x.id} ref={whole && i === FIRST ? more : undefined} tabIndex={whole && i === FIRST ? -1 : undefined} title={x.note} className="outline-none">
            <sup className="mr-1 font-sans text-[0.65rem] font-semibold text-faint">{x.label}</sup>
            {x.t}
            {x.note && <span className="ml-1 font-sans text-xs italic text-faint">({x.note})</span>}
          </p>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {/* one way: folding a long chapter back up would leave the reader far down the page */}
        {long && !whole ? (
          <button type="button" onClick={() => setWhole(true)} className="min-h-9 rounded-lg border border-line px-3 text-sm text-ink hover:bg-raised">
            Show the whole chapter ({now.lines.length} verses)
          </button>
        ) : (
          <span />
        )}
        <span className="text-[0.7rem] text-faint">
          {v?.abbr ?? now.version}
          {v?.kind === "ai" ? " · AI translation" : ""}
        </span>
      </div>
    </div>
  );
}
