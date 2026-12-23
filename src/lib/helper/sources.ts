/**
 * The "Sources" row under an Ask AI answer (docs/psychology-for-people-and-ai.md, "Ask AI guidelines beyond care";
 * honesty.ts): the site's own pages the answer drew on, collected by the Worker (route.ts), never built from what the
 * model wrote. Sent once as {"t":"sources"} before "done" (protocol.ts); the window shows them as links.
 *
 * Two kinds of evidence:
 *  - used: what certainly went into the answer. Claude: a chapter get_passage returned, an entry reference_lookup
 *    returned (results that went back to the model: loop.ts onResults); the fallbacks: the reference notes in their
 *    prompt. Any service: the verse the reader attached.
 *  - cited: chapters that were only in front of the model (search_texts hits; the chapter on screen in a fallback's
 *    prompt). They count only when the finished answer cites that chapter (citedChapters). The answer's text is used
 *    only as this filter: it never makes a link.
 * catalog_lookup gives none: the model sees one line of facts about a work, not the page.
 * The answer's closing "Next:" line (suggested questions) is never a citation.
 *
 * Kept: our own addresses only (protocol.ts SOURCE_HREF), each page once, at most MAX_SOURCES, the passages first,
 * then the reference entries, in the order they were used.
 */
import { findRefs } from "../refs";
import { stripEntities } from "../entities";
import { isSource, MAX_SOURCES, type Source, type SourceKind } from "./protocol";

const RANK: Record<SourceKind, number> = { passage: 0, ref: 1 };

/** The address without its ?v= versions and #v verse: the same chapter read twice (in other versions) counts once. */
export const pageKey = (href: string) => href.split(/[?#]/)[0];

/** The answer without its closing "Next: question | question" line (the window's splitNext): a suggested question is not a citation. */
export const withoutNextLine = (answer: string) => answer.replace(/\n\s*\**\s*Next\s*:?\**\s*:?\s*[^\n]*\s*$/i, "");

/** The chapters the answer cites, as their page keys ("/read/bible/jhn/3"); its "Next:" line left out. */
export function citedChapters(answer: string, preferWork?: string): Set<string> {
  const out = new Set<string>();
  for (const r of findRefs(stripEntities(withoutNextLine(answer)), preferWork)) out.add(`/read/${r.ref.work}/${r.ref.book}/${r.ref.chapter}`);
  return out;
}

export type SourceCollector = {
  /** Sources that went into the answer; bad ones are dropped. */
  add: (list: readonly Source[] | undefined) => void;
  /** Chapters that were only in front of the model: kept only if the answer cites them (list). */
  addIfCited: (list: readonly Source[] | undefined) => void;
  /** Forget them all (the answer was thrown away, or it was only a question to the reader). */
  clear: () => void;
  /** What the reader sees: `cited` the answer's chapters (citedChapters); deduped, passages first, at most MAX_SOURCES. */
  list: (cited?: ReadonlySet<string>) => Source[];
};

export function sourceCollector(): SourceCollector {
  let items: { s: Source; ifCited: boolean }[] = [];
  const put = (list: readonly Source[] | undefined, ifCited: boolean) => {
    for (const s of list ?? []) {
      if (!isSource(s)) continue;
      if (ifCited && s.kind !== "passage") continue;
      const k = pageKey(s.href);
      const at = items.findIndex((x) => pageKey(x.s.href) === k);
      const clean = { kind: s.kind, label: s.label, href: s.href };
      if (at < 0) items.push({ s: clean, ifCited });
      // a chapter first only listed (a one-verse search hit), then certainly read (get_passage): it keeps its place,
      // takes the read's label and address, and no longer needs a citation. Used twice: the first read stays.
      else if (!ifCited && items[at].ifCited) items[at] = { s: clean, ifCited: false };
    }
  };
  return {
    add: (list) => put(list, false),
    addIfCited: (list) => put(list, true),
    clear() {
      items = [];
    },
    list(cited) {
      return items
        .map((x, i) => ({ ...x, i }))
        .filter((x) => !x.ifCited || !!cited?.has(pageKey(x.s.href)))
        .sort((a, b) => RANK[a.s.kind] - RANK[b.s.kind] || a.i - b.i)
        .slice(0, MAX_SOURCES)
        .map((x) => x.s);
    },
  };
}
