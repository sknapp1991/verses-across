/**
 * The reader's deep links into the Study lab (Dec 23, docs/recs-study-lab-dec23.md #2), shown only when the tool has
 * something for the place: the verse menu's "On the map" (here) and "Echoes" (echoes.ts echoesHref), the Interlinear's
 * "Follow this word" (journey-words.ts). scripts/test-lab-deep-links.mts checks them.
 */

/** public/go-deeper.json (scripts/build-go-deeper.mts): `p` when Time and place has places for the chapter. */
export type GoDeeperMap = { titles: Record<string, string>; ch: Record<string, { a?: string[]; p?: 1 }> };

/**
 * Time and place opened on a Bible chapter's places (/time-and-place?ch=gen.12), or null when it has none. The file
 * keys chapters "bible/gen/12" (Dec 23); the older "gen/12" is read too, so either build works.
 */
export function mapHref(go: GoDeeperMap | null | undefined, work: string, book: string, chapter: number): string | null {
  if (work !== "bible" || !go?.ch) return null;
  const hit = go.ch[`${work}/${book}/${chapter}`] ?? go.ch[`${book}/${chapter}`];
  return hit?.p ? `/time-and-place?ch=${book}.${chapter}` : null;
}

let go: Promise<GoDeeperMap | null> | null = null;
/**
 * The same small file the chapter's Go deeper line reads (about 4 KB gzipped; the browser's cache serves the second
 * request), once per visit; a failed load is tried again next time.
 */
export function loadGoDeeperMap(): Promise<GoDeeperMap | null> {
  go ??= fetch("/go-deeper.json")
    .then((r) => (r.ok ? (r.json() as Promise<GoDeeperMap>) : null))
    .then((m) => (m && m.ch ? m : null))
    .catch(() => null)
    .then((m) => {
      if (!m) go = null;
      return m;
    });
  return go;
}
