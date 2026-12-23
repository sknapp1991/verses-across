/**
 * Our reference entries in the browser (src/lib/ref.ts): the name cards in Ask AI's answers look a marked name up
 * here before Wikipedia (src/components/entity-link.tsx; docs/knowledge-base-plan.md section 5). The index loads once,
 * the first time a card opens (about 60 KB), then the entry's small shard; the service worker keeps both for offline.
 */
import { buildRefLookup, REF_INDEX_PATH, REF_KIND_LABEL, REF_PUBLIC, refHref, refKey, refShardPath, type RefIndex, type RefShard } from "./ref";
import { SITE_NAMES } from "./site";
import type { OwnPage } from "./own-pages";

let loaded: Promise<{ index: RefIndex; lookup: Map<string, string[]> } | null> | null = null;
function refIndex() {
  if (!loaded) {
    loaded = fetch(REF_INDEX_PATH)
      .then((r) => (r.ok ? (r.json() as Promise<RefIndex>) : null))
      .then((index) => (index?.rows ? { index, lookup: buildRefLookup(index) } : null))
      .catch(() => null);
    loaded.then((x) => {
      if (!x) loaded = null; // a failed load can be tried again
    });
  }
  return loaded;
}

const pages = new Map<string, Promise<OwnPage | null>>();
/**
 * Our entry for a marked name (its [[title]], not the shown text), as a card page; null when we have none. Exact
 * names only (any spelling we know): a card must not open the wrong entry.
 */
export function refPage(title: string): Promise<OwnPage | null> {
  const key = title;
  let p = pages.get(key);
  if (!p) {
    p = refIndex().then(async (x) => {
      if (!x) return null;
      // the marked title only, never the shown text: [[Dan (son of Jacob)|Dan]] must not open the city of Dan
      const slug = x.lookup.get(refKey(title))?.[0];
      const r = slug ? x.index.rows.find((row) => row.s === slug) : undefined;
      if (!r) return null;
      const shard = (await fetch(refShardPath(r.s))
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null)) as RefShard | null;
      const e = shard?.[r.s];
      if (!e) return null;
      return {
        key: `ref:${e.slug}`,
        title: e.name,
        href: refHref(e.slug),
        site: SITE_NAMES.scriptures,
        description: `${REF_KIND_LABEL[e.kind]} · ${e.line}`,
        extract: e.summary,
        ...(REF_PUBLIC ? {} : { lab: true }),
      };
    });
    p.then((v) => v === null && pages.delete(key));
    pages.set(key, p);
  }
  return p;
}
