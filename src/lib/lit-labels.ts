/**
 * Library books' own chapter labels (data/lit-chapter-labels.json, built by scripts/build-lit-chapter-labels.mts).
 * A Library chapter's address keeps its file number (/read/lit-frankenstein/frankenstein/5, so links in the wild
 * keep working), but the site names it the way the book does: file 5 of Frankenstein is "Chapter 1", file 1 of
 * Pride and Prejudice is "Preface". User test Dec 23, H2.
 */
import raw from "../../data/lit-chapter-labels.json";

type Segment = string | [template: string, first: number, count: number];

/** What a file is called: its own label ("Chapter 1", "Preface"), or its place in the book itself (named chapters). */
export type LitLabel = { own: string } | { n: number };

const decoded = new Map<string, LitLabel[]>();

export function litLabels(work: string): LitLabel[] | undefined {
  let list = decoded.get(work);
  if (list) return list;
  const segs = (raw as unknown as Record<string, Segment[]>)[work];
  if (!segs) return undefined;
  list = [];
  for (const s of segs) {
    if (typeof s === "string") list.push({ own: s });
    else for (let i = 0; i < s[2]; i++) list.push(s[0] === "" ? { n: s[1] + i } : { own: s[0].replace("#", String(s[1] + i)) });
  }
  decoded.set(work, list);
  return list;
}

/** File `chapter` of a Library book, as the book names it (undefined: no label, the file number stands). */
export const litLabel = (work: string, chapter: number): LitLabel | undefined => litLabels(work)?.[chapter - 1];

const core = (s: string) => s.toLowerCase().replace(/^(the|a|an) /, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * "Frankenstein, Chapter 1", "Pride and Prejudice, Preface", "Moby-Dick 1" (named chapters counted from where the book
 * begins); a label that already starts with the book's name stands alone. Undefined when the book has no labels.
 */
export function litChapterTitle(work: string, name: string, chapter: number): string | undefined {
  const l = litLabel(work, chapter);
  if (!l) return undefined;
  if ("n" in l) return `${name} ${l.n}`;
  return core(l.own).startsWith(core(name)) ? l.own : `${name}, ${l.own}`;
}
