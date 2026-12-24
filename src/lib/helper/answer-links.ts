/**
 * Site pages named in an answer ("/themes/forgiveness", "[the Forgiveness theme](/themes/forgiveness)") become
 * tappable links in the Ask window (src/components/ai-window.tsx; user test Dec 23, problem 5). Only this site's own
 * pages that the helper may open (paths.ts safeInternalPath), and a theme only if it exists: no scheme, host, query or
 * anything else. A Markdown link to anywhere else shows its text only; a bare outside address stays plain text.
 * Pure, no lookbehind (Safari 15.6), so scripts/test-helper.mts checks it.
 */
import { safeInternalPath } from "./paths";

/** `href` null: a Markdown link we won't follow (outside, unsafe or unknown): show its text only. */
export type SiteLink = { start: number; end: number; href: string | null; label: string };

/**
 * A theme page counts only when that theme exists (`themes`: the ids from /themes/index.json; until they have
 * loaded, no theme path is a link). Other pages: safeInternalPath's list.
 */
function known(href: string | null, themes: ReadonlySet<string> | null | undefined): string | null {
  if (!href) return null;
  if (href.startsWith("/themes/")) return themes?.has(href.slice(8)) ? href : null;
  return href;
}
/** Whether a text names a theme page (the window then loads the theme ids). */
export const mentionsThemePath = (s: string) => s.indexOf("/themes/") >= 0;

/** [label](address): a Markdown link; only one to our own pages is followed. */
const MD_LINK = /\[([^\]\n]{1,80})\]\(([^\s()]{1,300})\)/g;
/** A bare path, after a space, a bracket or a quote, ending before a space or closing punctuation ("/x?v=1", "/x.json": no link). */
const BARE = /(^|[\s(“"'‘])(\/[a-z][a-z0-9-]{0,40}(?:\/[a-z0-9][a-z0-9-]{0,80}){0,3}(?:#v\d{1,3}[a-z]?)?)(?=[\s)”"'’]|[.,;:!?](?:[\s)”"'’]|$)|$)/g;

export function findSiteLinks(s: string, themes?: ReadonlySet<string> | null): SiteLink[] {
  const out: SiteLink[] = [];
  if (s.indexOf("/") < 0 && s.indexOf("](") < 0) return out;
  for (const m of s.matchAll(MD_LINK)) {
    const label = m[1].replace(/[*_`]/g, "").trim();
    if (label) out.push({ start: m.index!, end: m.index! + m[0].length, href: known(safeInternalPath(m[2]), themes), label });
  }
  const taken = (a: number, b: number) => out.some((l) => a < l.end && b > l.start);
  for (const m of s.matchAll(BARE)) {
    const start = m.index! + m[1].length;
    const end = start + m[2].length;
    if (taken(start, end)) continue;
    const href = known(safeInternalPath(m[2]), themes);
    if (href) out.push({ start, end, href, label: m[2] });
  }
  return out.sort((a, b) => a.start - b.start);
}
