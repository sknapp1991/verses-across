/**
 * What the Study Lab has for one verse (the reader's drawer, components/study-drawer-body.tsx). Each section loads on
 * its own, from the same small static files the Lab's tools read, so nothing here runs until the drawer is showing.
 * No React here: scripts/test-study-drawer.mts reads it too.
 */
import { findBook, readHref } from "./catalog";
import { echoesIn, expandRef, loadEchoIndex, loadQuotes, loadStories, parseVerse } from "./echoes";
import { loadGoDeeperMap, mapHref } from "./lab-links";
import { passageRef } from "./passage-ref";
import { loadThemeNames, loadThemeRefsStrict } from "./themes";
import type { DrawerVerse } from "./study-drawer";

export type DrawerLink = { label: string; href: string; tag?: string };
/** One interlinear word: [original, transliteration, gloss, Strong's number, grammar index]. */
export type DrawerWord = [string, string, string, string, number];
export type DrawerData = {
  echoes: DrawerLink[];
  words: DrawerWord[];
  places: { names: string[]; href: string } | null;
  articles: DrawerLink[];
  pop: DrawerLink[];
  themes: DrawerLink[];
};

export const drawerRef = (v: DrawerVerse) => `${v.work}/${v.book}/${v.chapter}:${v.verse}`;

/** "bible/isa/7:14" → "Isaiah 7:14", and where it opens in the reader. */
function passage(ref: string): { label: string; href: string } {
  const r = parseVerse(ref);
  return { label: passageRef(r, r.verse, r.end), href: readHref(r, undefined, r.verse) };
}

async function echoes(v: DrawerVerse): Promise<DrawerLink[]> {
  const ref = drawerRef(v);
  const bits = (await loadEchoIndex())[ref];
  if (!bits) return [];
  const [q, s] = await Promise.all([bits & 1 ? loadQuotes() : null, bits & 2 ? loadStories() : null]);
  const hit = echoesIn(ref, q ? q.items : [], s ? s.items : []);
  const out: DrawerLink[] = [];
  for (const item of hit.quotes) {
    const kind = item.kind === "quote" ? "Quot" : "Allud";
    if (expandRef(item.nt).indexOf(ref) >= 0) for (const o of item.ot) out.push({ ...passage(o), tag: kind === "Quot" ? "Quotes" : "Alludes to" });
    else out.push({ ...passage(item.nt), tag: kind === "Quot" ? "Quoted in" : "Alluded to in" });
  }
  for (const story of hit.stories) out.push({ label: story.title, href: `/echoes?v=${ref}&story=${story.id}`, tag: "Told across traditions" });
  return out;
}

type PlacesFile = { places?: { n: string; v?: Record<string, number[]> }[] };
const placeFiles = new Map<string, Promise<PlacesFile>>();
function loadBookPlaces(book: string): Promise<PlacesFile> {
  let p = placeFiles.get(book);
  if (!p) {
    p = fetch(`/places/${book}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<PlacesFile>;
    });
    placeFiles.set(book, p);
    p.catch(() => placeFiles.delete(book));
  }
  return p;
}

/** The places this verse itself names (not the whole chapter's). */
async function places(v: DrawerVerse): Promise<DrawerData["places"]> {
  if (v.work !== "bible") return null;
  const go = await loadGoDeeperMap();
  if (!go) throw new Error("go-deeper");
  const href = mapHref(go, v.work, v.book, v.chapter);
  if (!href) return null;
  const n = parseInt(v.verse, 10);
  const names = ((await loadBookPlaces(v.book)).places ?? []).filter((p) => (p.v?.[String(v.chapter)] ?? []).indexOf(n) >= 0).map((p) => p.n);
  return names.length ? { names, href: `${href}&v=${n}` } : null;
}

/** Articles that cite this chapter (go-deeper.json counts by chapter, not verse). */
async function articles(v: DrawerVerse): Promise<DrawerLink[]> {
  const go = await loadGoDeeperMap();
  if (!go) throw new Error("go-deeper");
  return (go.ch[`${v.work}/${v.book}/${v.chapter}`]?.a ?? []).map((slug) => ({ label: go.titles[slug] ?? slug, href: `/articles/${slug}` }));
}

/** Is `verse` inside a reference's verse text ("16", "25-28", "3, 5")? */
export function verseInList(list: string, verse: number): boolean {
  return list.split(",").some((part) => {
    const [a, b] = part.split(/[-\u2013]/);
    const from = parseInt(a, 10);
    const to = b === undefined ? from : parseInt(b, 10);
    return verse >= from && verse <= to;
  });
}

type PopRefs = Record<string, [string, string, string, string][]>;
let popFile: Promise<PopRefs> | null = null;
/** The small verse → item file (scripts/build-pop-refs.mts), not the whole pop-culture list. */
function loadPopRefs(): Promise<PopRefs> {
  if (!popFile) {
    popFile = fetch("/pop-refs.json").then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<PopRefs>;
    });
    popFile.catch(() => {
      popFile = null;
    });
  }
  return popFile;
}

/** Pop culture Bible items that cite this verse. */
async function pop(v: DrawerVerse): Promise<DrawerLink[]> {
  const n = parseInt(v.verse, 10);
  const seen: Record<string, true> = {};
  const out: DrawerLink[] = [];
  for (const [verses, id, title, section] of (await loadPopRefs())[`${v.work}/${v.book}/${v.chapter}`] ?? []) {
    if (seen[id] || !verseInList(verses, n)) continue;
    seen[id] = true;
    out.push({ label: title, href: `/pop-culture-bible/${id}`, tag: section });
  }
  return out;
}

/** Themes this verse is one of the strongest examples of. */
async function themes(v: DrawerVerse): Promise<DrawerLink[]> {
  const ids = (await loadThemeRefsStrict())[drawerRef(v)] ?? [];
  if (!ids.length) return [];
  const names = await loadThemeNames();
  return ids.map((id) => ({ label: names[id] ?? id.replace(/-/g, " "), href: `/themes/${id}` }));
}

/** The Bible's Old and New Testament have Hebrew / Greek words here (as interlinear-panel.tsx hasInterlinear). */
export const hasWords = (v: DrawerVerse) => v.work === "bible" && ["ot", "nt"].indexOf(findBook(v.work, v.book)?.collection.id ?? "") >= 0;

type Chapter = Record<string, DrawerWord[]> | null;

/** Starts every section's lookup for one verse. Each can fail on its own (offline); none holds another up. */
export function drawerLoaders(v: DrawerVerse, chapterWords: (book: string, chapter: number) => Promise<Chapter>): { [K in keyof DrawerData]: Promise<DrawerData[K]> } {
  return {
    echoes: echoes(v),
    words: hasWords(v)
      ? chapterWords(v.book, v.chapter).then((c) => {
          if (!c) throw new Error("interlinear");
          return c[v.verse] ?? [];
        })
      : Promise.resolve([]),
    places: places(v),
    articles: articles(v),
    pop: pop(v),
    themes: themes(v),
  };
}
