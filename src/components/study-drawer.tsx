"use client";
/**
 * The Study Lab drawer's shell (desktop): the toolbar button, and the docked column beside the text. The contents
 * (study-drawer-body.tsx) and all their data are only fetched once the drawer is showing. A phone bottom sheet can
 * later put the same body in a SnapSheet.
 */
import dynamic from "next/dynamic";
import { useEffect, type RefObject } from "react";
import { useMediaQuery, useSettings } from "@/lib/settings";
import { useT } from "@/i18n/use-t";
import {
  DRAWER_QUERY,
  DRAWER_TOGGLE_ID,
  DRAWER_W,
  hasStudyDrawer,
  setDrawerMounted,
  setStudyDrawer,
  useStudyDrawerOpen,
  useStudyDrawerShowing,
  useStudyVerse,
  type DrawerVerse,
} from "@/lib/study-drawer";

const Body = dynamic(() => import("./study-drawer-body").then((m) => m.StudyDrawerBody), {
  ssr: false,
  loading: () => <p className="px-4 py-3 text-sm text-muted">Loading…</p>,
});

export const STUDY_DRAWER_ID = "study-drawer";

export function StudyDrawerButton() {
  const open = useStudyDrawerOpen();
  const t = useT();
  const wide = useMediaQuery(DRAWER_QUERY, false); // (only where the drawer can show)
  if (!hasStudyDrawer || !wide) return null;
  return (
    <button
      id={DRAWER_TOGGLE_ID}
      type="button"
      aria-expanded={open}
      aria-controls={open ? STUDY_DRAWER_ID : undefined}
      aria-label={t("reader.drawer")}
      title={t("reader.drawerTitle")}
      onClick={() => setStudyDrawer(!open)}
      className={`flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2 text-sm ${
        open ? "border-accent bg-accent-soft text-accent" : "border-line bg-raised text-muted hover:text-ink"
      }`}
    >
      {/* an icon like its neighbours (Width, Aa), the word only on wide screens (my brother, hub d0f467e1: the text
          button looked clunky in the reading's bar) */}
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 3h6M10 3v6.5L4.6 18.2A1.9 1.9 0 0 0 6.2 21h11.6a1.9 1.9 0 0 0 1.6-2.8L14 9.5V3" />
        <path d="M7.5 15h9" />
      </svg>
      <span className="hidden 2xl:inline">{t("reader.drawerShort")}</span>
    </button>
  );
}

/** `chapter`: the one on screen. The verse shown is the last one tapped in it (or the one the link pointed at). */
export function StudyDrawer({ chapter, scroller }: { chapter: { work: string; book: string; chapter: number }; scroller: RefObject<HTMLDivElement | null> }) {
  const verse = useStudyVerse();
  const showing = useStudyDrawerShowing();
  const { xrefMode } = useSettings();
  useEffect(() => {
    setDrawerMounted(true);
    return () => setDrawerMounted(false);
  }, []);
  let shown: DrawerVerse | null = verse && verse.work === chapter.work && verse.book === chapter.book && verse.chapter === chapter.chapter ? verse : null;
  if (showing && !shown) {
    const m = /^#v(\d+)/.exec(window.location.hash);
    if (m) shown = { work: chapter.work, book: chapter.book, chapter: chapter.chapter, verse: m[1] };
  }
  // Mark the verse being studied (the cross references' own mark, so left alone while that mode is on). After every
  // render of the reader, so rows that have only just loaded (a link to #v16) are marked too. The next chapter's
  // preview (aria-hidden) has the same verse numbers and is left out.
  const marked = showing && !xrefMode && shown ? shown.verse : "";
  useEffect(() => {
    if (!marked || !scroller.current) return;
    const els = Array.from(scroller.current.querySelectorAll(`[data-v="${CSS.escape(marked)}"]`)).filter((el) => !el.closest("[aria-hidden]"));
    els.forEach((el) => el.classList.add("is-xref"));
    return () => els.forEach((el) => el.classList.remove("is-xref"));
  });
  // Escape closes it from the reading too, not only from inside: unless something on top has the key (a dialog, the
  // verse's quick bar, an open toolbar box, a text field).
  useEffect(() => {
    if (!showing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as Node;
      const drawer = document.getElementById(STUDY_DRAWER_ID);
      const inDrawer = !!drawer && drawer.contains(t);
      if (!inDrawer && t !== document.body && !(scroller.current && scroller.current.contains(t))) return;
      if ((t as Element).closest?.("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector(`dialog[open], [role="dialog"][aria-label^="Verse "], [data-no-swipe] [aria-expanded="true"]:not(#${DRAWER_TOGGLE_ID})`)) return;
      setStudyDrawer(false);
      // focus goes back to the button unless the reader was in the text (which keeps its place)
      if (inDrawer || t === document.body) document.getElementById(DRAWER_TOGGLE_ID)?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showing, scroller]);
  if (!showing) return null;
  return (
    <aside
      id={STUDY_DRAWER_ID}
      aria-label="Study Lab"
      data-no-swipe
      style={{ width: DRAWER_W }}
      className="flex shrink-0 flex-col border-l border-line bg-panel"
    >
      <Body verse={shown} />
    </aside>
  );
}
