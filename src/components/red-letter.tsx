"use client";
/**
 * Red-letter words of Jesus (toggle). Ranges come from public/redletter (scripts/build-redletter.ts);
 * only versions whose source marks the words of Jesus have them (KJV, WEB, French LSG).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { updateSettings, useSettings } from "@/lib/settings";
import { Switch } from "./controls";
import { SITE_SIDE } from "@/lib/site";
import { verseMarks, versePieces } from "@/lib/strongs-marks";
import { snMark, useVerseTags } from "./strongs-numbers";

type Ranges = Record<string, [number, number][]>; // "ch:v" → [start, end)
let index: Promise<Record<string, string[]>> | null = null;
const books = new Map<string, Promise<Ranges | null>>();

function load(version: string, book: string) {
  index ??= fetch("/redletter/index.json")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  const k = `${version}/${book}`;
  if (!books.has(k))
    books.set(
      k,
      index.then((ix) =>
        ix[version]?.includes(book)
          ? fetch(`/redletter/${version}/${book}.json`)
              .then((r) => (r.ok ? (r.json() as Promise<Ranges>) : null))
              .catch(() => null)
          : null,
      ),
    );
  return books.get(k)!;
}

/** version id → its ranges for this book (only while the toggle is on, and only for the Bible). */
export function useRedLetter(work: string, book: string, versions: string[]) {
  const { redLetter } = useSettings();
  const on = redLetter && work === "bible";
  const key = `${book}|${versions.join(",")}`;
  const [got, setGot] = useState<{ key: string; map: Map<string, Ranges> } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const [b, list] = key.split("|");
    Promise.all(list.split(",").map((v) => load(v, b).then((r) => [v, r] as const))).then((all) => {
      if (live) setGot({ key, map: new Map(all.filter((x): x is readonly [string, Ranges] => !!x[1])) });
    });
    return () => {
      live = false;
    };
  }, [on, key]);
  return on && got?.key === key ? got.map : EMPTY;
}

const EMPTY = new Map<string, Ranges>();
export const RedLetterCtx = createContext<Map<string, Ranges>>(EMPTY);

/**
 * The verse text, with the words of Jesus in red when there are any, and (KJV+, strongs-numbers.tsx) a small Strong's
 * number after each tagged word when those are on.
 */
export function VerseWords({ t, version, chapter, v }: { t: string; version: string; chapter: number; v: string }): ReactNode {
  const r = useContext(RedLetterCtx).get(version)?.[`${chapter}:${v}`];
  const tags = useVerseTags(version, chapter, v);
  const marks = useMemo(() => verseMarks(t, tags), [t, tags]);
  if (!r?.length && !marks.length) return t;
  return versePieces(t, r ?? [], marks).map((p, i) =>
    "mark" in p ? (
      snMark(p.mark, version, `m${i}`)
    ) : p.red ? (
      <span key={i} className="red-letter">
        {p.text}
      </span>
    ) : (
      p.text
    ),
  );
}

/** The toggle (the top bar's display options and the More sheet). Not on Library Across: it has no Bible. */
export function RedLetterToggle() {
  const { redLetter } = useSettings();
  if (SITE_SIDE === "library") return null;
  return (
    <Switch
      checked={redLetter}
      onChange={(on) => updateSettings({ redLetter: on })}
      label="Words of Jesus in red"
      hint="KJV, WEB and the French Louis Segond mark them"
    />
  );
}
