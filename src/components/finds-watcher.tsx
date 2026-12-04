"use client";
/**
 * Garland finds, found (src/lib/finds.ts): mounted app-wide, but loaded only on a founder's device until Garland
 * launches (founder-gate.tsx FindsSlot), so for every other reader this code never runs.
 * - milestones: checked whenever the stats change (once the study data has loaded);
 * - world drops: a verse favorited while reading (study.ts sends FAVORITE_EVENT; nothing listens for anyone else);
 * - secrets: reading at dawn (5 to 7 in the morning, local time) and one chapter read in three languages, checked
 *   while reading (the activity tracker ticks); the private lab's key is granted by the lab page itself.
 * A new find shows a quiet toast, "You found: Amber bead", with a link to the Garland.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FindArt } from "./find-art";
import { useStats } from "./progress-panel";
import { dayKey, useActivity } from "@/lib/activity";
import { DEFAULT_VERSIONS, getVersion } from "@/lib/catalog";
import { checkMilestones, findOf, FOUND_EVENT, grant, noteLanguages, readFinds, rollWorldDrop } from "@/lib/finds";
import { GARLAND_PATH } from "@/lib/private-lab";
import { getSettings } from "@/lib/settings";
import { FAVORITE_EVENT, useStudy } from "@/lib/study";

/** The chapter on screen and the languages of the versions shown with it. */
function reading(): { chapter: string; langs: string[] } | null {
  const m = /^\/read\/([^/]+)\/([^/]+)\/(\d+)/.exec(location.pathname);
  if (!m) return null;
  const q = new URLSearchParams(location.search).get("v");
  const versions = q ? q.split(",") : (getSettings().versions[m[1]] ?? DEFAULT_VERSIONS[m[1]] ?? []);
  const langs: string[] = [];
  for (const v of versions) {
    const l = getVersion(v)?.language;
    if (l && langs.indexOf(l) < 0) langs.push(l);
  }
  return { chapter: `${m[1]}/${m[2]}/${m[3]}`, langs };
}

export function FindsWatcher() {
  const stats = useStats();
  const { ready } = useStudy();
  const activity = useActivity();
  const [shown, setShown] = useState<{ ids: string[]; at: number } | null>(null);
  const last = useRef(0);

  // milestones (granted once each; the stats only ever grow)
  useEffect(() => {
    if (ready) checkMilestones(stats);
  }, [ready, stats]);

  // the quiet toast
  useEffect(() => {
    const on = (e: Event) => {
      const ids = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(ids) && ids.length) setShown({ ids, at: Date.now() });
    };
    window.addEventListener(FOUND_EVENT, on);
    return () => window.removeEventListener(FOUND_EVENT, on);
  }, []);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), 7000);
    return () => clearTimeout(t);
  }, [shown]);

  // world drops: a verse favorited while reading
  useEffect(() => {
    const on = (e: Event) => {
      const r = (e as CustomEvent<{ work: string; book: string; chapter: number; verse?: string }>).detail;
      if (!r || !r.verse || location.pathname.indexOf("/read/") !== 0) return;
      rollWorldDrop(`${r.work}/${r.book}/${r.chapter}:${r.verse}`, dayKey());
    };
    window.addEventListener(FAVORITE_EVENT, on);
    return () => window.removeEventListener(FAVORITE_EVENT, on);
  }, []);

  // secrets, while reading (the tracker ticks every few seconds; looked at every 10 seconds at most)
  useEffect(() => {
    const now = Date.now();
    if (now - last.current < 10_000 || document.visibilityState !== "visible") return;
    last.current = now;
    const r = reading();
    if (!r) return;
    const h = new Date().getHours();
    if (h >= 5 && h < 7 && !readFinds().found["dawn-bead"]) grant(["dawn-bead"]);
    if (r.langs.length) noteLanguages(r.chapter, r.langs);
  }, [activity]);

  if (!shown) return null;
  const first = findOf(shown.ids[0]);
  if (!first) return null;
  const more = shown.ids.length - 1;
  return (
    <div role="status" data-one-note className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-2 rounded-full border border-line bg-panel py-1.5 pl-2 pr-4 text-sm text-ink shadow-lg">
      <FindArt f={first} size={30} />
      <span>
        You found: <span className="font-semibold">{first.name}</span>
        {more > 0 ? ` and ${more} more` : ""}
      </span>
      <Link href={GARLAND_PATH} onClick={() => setShown(null)} className="font-medium text-accent hover:underline">
        See it
      </Link>
      <button type="button" onClick={() => setShown(null)} aria-label="Close" className="-mr-2 flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised">
        ×
      </button>
    </div>
  );
}
