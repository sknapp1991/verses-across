/**
 * The "Sources" row under an Ask AI answer (docs/psychology-for-people-and-ai.md, "Ask AI guidelines beyond care";
 * honesty.ts): the site's own pages the answer drew on, collected by the Worker (route.ts), never built from what the
 * model wrote. Sent once as {"t":"sources"} before "done" (protocol.ts); the window shows them as links.
 *
 * Two kinds of evidence:
 *  - used: what certainly went into the answer. Claude: a chapter get_passage returned, an entry reference_lookup
 *    returned (results that went back to the model: loop.ts onResults); the fallbacks: the reference notes in their
 *    prompt. Any service: the verse the reader attached.
 *  - cited: pages that were only in front of the model (search_texts hits; the chapter on screen in a fallback's
 *    prompt; themes and articles catalog_lookup listed). They count only when the finished answer cites that chapter or
 *    writes that page's path (citedChapters). The answer's text is used only as this filter: it never makes a link.
 * catalog_lookup gives nothing for works, versions and books: the model sees one line of facts, not the page. The
 * book-facts table has no page on the site, so it is never listed.
 * The answer's closing "Next:" line (suggested questions) is never a citation.
 *
 * Kept: our own addresses only (protocol.ts isSource), each page once, at most MAX_SOURCES, the passages first,
 * then reference entries, themes and articles, in the order they were used.
 */
import { findRefs } from "../refs";
import { stripEntities } from "../entities";
import { isSource, MAX_SOURCES, type Source, type SourceKind } from "./protocol";

const RANK: Record<SourceKind, number> = { passage: 0, ref: 1, theme: 2, article: 3 };

/** The address without its ?v= versions and #v verse: the same chapter read twice (in other versions) counts once. */
export const pageKey = (href: string) => href.split(/[?#]/)[0];

/** The answer without its closing "Next: question | question" line (the window's splitNext): a suggested question is not a citation. */
export const withoutNextLine = (answer: string) => answer.replace(/\n\s*\**\s*Next\s*:?\**\s*:?\s*[^\n]*\s*$/i, "");

/** A theme's or an article's path as an answer writes it (bare, or in a Markdown link; never inside an outside address). */
const PAGE_PATH = /(^|[\s([\u201c"'\u2018])(\/(?:themes|articles)\/[a-z0-9][a-z0-9-]{0,80})/g;

/** The pages the answer cites, as page keys ("/read/bible/jhn/3", "/themes/love"); its "Next:" line left out. */
export function citedChapters(answer: string, preferWork?: string): Set<string> {
  const out = new Set<string>();
  const body = stripEntities(withoutNextLine(answer));
  for (const r of findRefs(body, preferWork)) out.add(`/read/${r.ref.work}/${r.ref.book}/${r.ref.chapter}`);
  for (const m of body.matchAll(PAGE_PATH)) out.add(m[2]);
  return out;
}

export type SourceCollector = {
  /** Sources that went into the answer; bad ones are dropped. */
  add: (list: readonly Source[] | undefined) => void;
  /** Pages that were only in front of the model (never a reference entry): kept only if the answer cites them (list). */
  addIfCited: (list: readonly Source[] | undefined) => void;
  /** Forget them all (the answer was thrown away, or it was only a question to the reader). */
  clear: () => void;
  /** What the reader sees: `cited` the answer's pages (citedChapters); deduped, passages first, at most MAX_SOURCES. */
  list: (cited?: ReadonlySet<string>) => Source[];
};

export function sourceCollector(): SourceCollector {
  let items: { s: Source; ifCited: boolean }[] = [];
  const put = (list: readonly Source[] | undefined, ifCited: boolean) => {
    for (const s of list ?? []) {
      if (!isSource(s)) continue;
      if (ifCited && s.kind === "ref") continue;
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
