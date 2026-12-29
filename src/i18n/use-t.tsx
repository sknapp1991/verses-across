"use client";
/**
 * The interface language in React (Dec 28; the rule is ui-lang-flag.ts, the words index.ts).
 *
 * useUiLang() / useT() read the language from a small store over the settings and this device's preview flag, with
 * useSyncExternalStore: the server and the hydration render are English (as the server's HTML), then the reader's
 * language right after, so there is never a hydration mismatch. For a non-English interface the pre-paint script hides
 * the page until UiLangSync (mounted once, in the root layout) has run, so the English doesn't flash first.
 */
import { useEffect, useSyncExternalStore } from "react";
import { getSettings, subscribeSettings, updateSettings } from "@/lib/settings";
import { effectiveUiLang, uiAsked, uiParamStep, uiLangAvailable, UI_LANG_DEFAULT_ON, UI_PREVIEW_KEY, uiPreviewStored, withoutUi, type UiLang } from "./ui-lang-flag";
import { bookItem, bookLabel, groupLabel, sectionLabel, traditionLabel, translator, type MsgKey, type Translate, type Vars } from "./index";

// this device's preview flag, cached (read once; written by UiLangSync on ?ui=)
let preview: boolean | undefined;
const previewSubs = new Set<() => void>();
const readPreview = () => (preview === undefined ? (preview = uiPreviewStored()) : preview);
function setPreview(on: boolean) {
  preview = on;
  try {
    if (on) localStorage.setItem(UI_PREVIEW_KEY, "1");
    else localStorage.removeItem(UI_PREVIEW_KEY);
  } catch {
    /* private mode: kept for this page */
  }
  previewSubs.forEach((f) => f());
}

function subscribe(l: () => void) {
  previewSubs.add(l);
  const off = subscribeSettings(l);
  return () => {
    previewSubs.delete(l);
    off();
  };
}
/** The interface language now (outside React too: a toast, a handler). */
export function getUiLang(): UiLang {
  if (typeof window === "undefined") return "en";
  return effectiveUiLang(getSettings().uiLang, readPreview(), uiAsked(window.location.search));
}
const serverLang = (): UiLang => "en";

/** The interface language (English on the server and while hydrating). */
export function useUiLang(): UiLang {
  return useSyncExternalStore(subscribe, getUiLang, serverLang);
}

/** `t(key, vars)` in the reader's interface language. */
export function useT(): Translate {
  return translator(useUiLang());
}
/** A translate function for now, outside React (toasts, confirm boxes). */
export const tNow: Translate = (key, vars) => translator(getUiLang())(key, vars);
// (its language, for plural(): read when it is used)
Object.defineProperty(tNow, "uiLang", { get: getUiLang });

/** Book and section names in the interface language (Bible books as in that language's Bible: books-es/pt/fr.ts). */
export function useBookLabel() {
  const lang = useUiLang();
  return {
    book: (work: string | undefined, id: string | undefined, name: string) => bookLabel(lang, work, id, name),
    /** A catalog entry with its names in the interface language (for chapterTitle). */
    item: <T extends { work?: string; id: string; name: string; chapterName?: string }>(item: T) => bookItem(lang, item),
    section: (id: string, name: string) => sectionLabel(lang, id, name),
    tradition: (id: string, name: string, short?: boolean) => traditionLabel(lang, id, name, short),
    group: (name: string) => groupLabel(lang, name),
  };
}

/** Whether Settings offers "Interface language" on this device (UI_LANG_DEFAULT_ON: everyone; else the preview). */
export function useUiLangAvailable(): boolean {
  const p = useSyncExternalStore(subscribe, readPreview, () => false);
  return uiLangAvailable(p, UI_LANG_DEFAULT_ON);
}

/** Words for a server component: English in the server's HTML, the reader's language once in the browser. */
export function T({ k, vars }: { k: MsgKey; vars?: Vars }) {
  return <>{useT()(k, vars)}</>;
}

/** Picks the interface language (Settings). */
export function setUiLang(lang: UiLang) {
  updateSettings({ uiLang: lang });
}

/**
 * Mounted once in the root layout. Applies ?ui= (es, pt, fr: that language saved, and the preview on; en: English
 * saved, the preview off: ui-lang-flag.ts uiParamStep) and takes ui= out
 * of the address (the rest kept; the Next router follows the native history API, as strongs-numbers.tsx does for
 * ?nums=), and keeps <html lang> and html[data-ui] in step with the language; then lets the page show (data-ui-wait).
 */
export function UiLangSync() {
  const lang = useUiLang();
  useEffect(() => {
    const asked = uiAsked(window.location.search);
    if (!asked) return;
    const step = uiParamStep(asked, getSettings().uiLang);
    setPreview(step.preview);
    if (step.save) updateSettings({ uiLang: step.save });
    const { pathname, search, hash } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${withoutUi(search)}${hash}`);
  }, []);
  useEffect(() => {
    // (the hydration render is English: wait for the render with the reader's own language before showing the page)
    if (lang !== getUiLang()) return;
    const d = document.documentElement;
    if (d.lang !== lang) d.lang = lang;
    if (lang === "en") d.removeAttribute("data-ui");
    else d.setAttribute("data-ui", lang);
    d.removeAttribute("data-ui-wait");
  }, [lang]);
  return null;
}
