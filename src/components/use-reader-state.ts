"use client";
import { useCallback, useEffect, useMemo, useReducer, useSyncExternalStore } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_LOCATION,
  DEFAULT_VERSIONS,
  findBook,
  parseVersionParam,
  sortVersions,
  versionsForWork,
  type BookRef,
} from "@/lib/catalog";
import { updateSettings, useSettings } from "@/lib/settings";
import { useMode } from "@/lib/mode";
import { mergeIntoSaved, simpleVersions } from "@/lib/mode-versions";

/**
 * The chapter in the address bar, read directly. Offline, a chapter never opened before is shown by the
 * service worker in another chapter's saved page (public/sw.js); the router then still describes that
 * page, so the reader follows the real address instead. Online the two always agree.
 */
type Loc = { work: string; book: string; chapter: string; v: string | null };
let locHref = "";
let loc: Loc | null = null;
function addressSnapshot(): Loc | null {
  const href = window.location.href;
  if (href !== locHref) {
    locHref = href;
    const m = /^\/read\/([^/]+)\/([^/]+)\/(\d+)\/?$/.exec(window.location.pathname);
    loc = m ? { work: m[1], book: m[2], chapter: m[3], v: new URLSearchParams(window.location.search).get("v") } : null;
  }
  return loc;
}
const noSubscribe = () => () => {};

/**
 * Current location (from the URL path) and selected versions (from ?v=, else saved, else defaults). `versions` are the
 * ones shown (only the first in Simple mode); `allVersions` every one chosen.
 */
export function useReaderState() {
  const routerParams = useParams<{ work?: string; book?: string; chapter?: string }>();
  const routerSearch = useSearchParams();
  const address = useSyncExternalStore(noSubscribe, addressSnapshot, () => null);
  const differs =
    !!address && !!routerParams.work && (address.work !== routerParams.work || address.book !== routerParams.book || address.chapter !== routerParams.chapter);
  // Right after a link is followed the router already names the new chapter while the address bar still
  // shows the old one (Next.js updates it as the new page is put on screen). Look again once it has: without
  // this the tab bar kept the old chapter until something else redrew it (the first click seemed lost).
  const [, recheck] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (differs) recheck();
  }, [differs, routerParams.work, routerParams.book, routerParams.chapter]);
  const params = differs ? address : routerParams;
  const search = differs ? new URLSearchParams(address.v ? `v=${address.v}` : "") : routerSearch;
  const router = useRouter();
  const pathname = usePathname();
  const settings = useSettings();

  const work = params.work ?? DEFAULT_LOCATION.work;
  const book = params.book ?? DEFAULT_LOCATION.book;
  const chapter = params.chapter ? Number(params.chapter) : DEFAULT_LOCATION.chapter;
  const ref: BookRef = useMemo(() => ({ work, book, chapter }), [work, book, chapter]);
  const entry = findBook(work, book);
  const vParam = search.get("v");
  const savedForWork = settings.versions[work];

  // Simple mode (src/lib/mode.ts; read from html[data-mode] on the first render, so one column from the start)
  const { simple } = useMode();
  const { versions, allVersions } = useMemo(() => {
    // The user's own order (URL, else saved) is kept as-is; only the defaults use catalog order.
    const fromUrl = parseVersionParam(work, vParam);
    const saved = parseVersionParam(work, savedForWork?.join(","));
    const defaults = sortVersions(DEFAULT_VERSIONS[work] ?? versionsForWork(work).slice(0, 1).map((v) => v.id));
    // Simple: one version shown, and the full list is the SAVED one (a Simple link's ?v=kjv never stands in for it;
    // lib/mode-versions.ts). Picking a version there only moves it to the front of that list.
    if (simple) {
      const s = simpleVersions(fromUrl, saved, defaults);
      return { versions: s.shown, allVersions: s.full };
    }
    const all = fromUrl.length ? fromUrl : saved.length ? saved : defaults;
    return { versions: all, allVersions: all };
  }, [work, vParam, savedForWork, simple]);

  /** `keepSaved`: an edit in the version chooser; an address with one version doesn't replace a longer saved list. */
  const setVersions = useCallback(
    (ids: string[], opts?: { keepSaved?: boolean }) => {
      const next = [...new Set(ids)];
      if (!next.length) return;
      const toSave = opts?.keepSaved ? mergeIntoSaved(next, parseVersionParam(work, vParam), parseVersionParam(work, settings.versions[work]?.join(","))) : next;
      updateSettings({ versions: { ...settings.versions, [work]: toSave } });
      // The address bar's path (offline, the router may describe a stand-in page: see addressSnapshot).
      router.replace(`${differs ? window.location.pathname : pathname}?v=${next.join(",")}${window.location.hash}`, { scroll: false });
    },
    [router, pathname, differs, settings.versions, work, vParam],
  );

  /** The home page (/read, or "/" showing Home: src/app/page.tsx): no chapter is open, so nothing may be recorded as read. */
  const home = pathname === "/read" || pathname === "/read/" || pathname === "/";
  return { ref, entry, versions, allVersions, setVersions, home };
}
