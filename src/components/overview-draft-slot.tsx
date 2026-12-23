"use client";
/**
 * A book's overview while it is still a draft (src/lib/book-overviews.ts; roadmap ST, Skylar and my brother Dec 23):
 * nothing at all unless this device keeps a valid Founder badge, the same check as the private lab's gate
 * (founder-gate.tsx, issued-badges.ts keptFounder). Its own small file; the badge check, the overviews and their view
 * load only on a page that has a draft, and the overviews only after the check passes, so a draft never appears on
 * anyone else's page. That is not secrecy: the overviews' chunk is a public static file anyone could fetch, and the
 * JSON is in the public repo. Folded open under a Draft note, so a founder can fold it away and see the page as
 * everyone else does.
 */
import { useEffect, useState, type ComponentType } from "react";
import { SITE_SIDE } from "@/lib/site";
import type { OverviewView } from "@/lib/book-overviews";

type Loaded = { C: ComponentType<{ view: OverviewView; id?: string }>; v: OverviewView };

export function OverviewDraftSlot({ work, book }: { work: string; book: string }) {
  const [ok, setOk] = useState(false);
  const [got, setGot] = useState<Loaded | null>(null);
  // the founder check, re-run when kept badges change (a badge kept, or synced in)
  useEffect(() => {
    if (SITE_SIDE !== "scriptures") return;
    let live = true;
    let off = () => {};
    void import("@/lib/issued-badges").then((m) => {
      if (!live) return;
      const check = () => void m.keptFounder().then((b) => live && setOk(!!b), () => live && setOk(false));
      check();
      window.addEventListener(m.BADGES_EVENT, check);
      off = () => window.removeEventListener(m.BADGES_EVENT, check);
    });
    return () => {
      live = false;
      off();
    };
  }, []);
  useEffect(() => {
    if (!ok) return;
    let live = true;
    void Promise.all([import("@/lib/book-overviews-data"), import("@/lib/book-overviews"), import("./book-overview"), import("@/lib/ref")]).then(([data, lib, comp, ref]) => {
      const o = data.overviewOf(work, book);
      if (live && o && !(o.published && o.authoring.checkedBy)) setGot({ C: comp.BookOverview, v: lib.overviewView(o, ref.REF_PUBLIC) });
    });
    return () => {
      live = false;
    };
  }, [ok, work, book]);
  if (!ok || !got) return null;
  const { C, v } = got;
  return (
    <details open className="rounded-xl border border-dashed border-line p-3 sm:p-4">
      <summary className="cursor-pointer py-2.5 text-sm font-semibold text-ink">
        Draft overview <span className="font-normal text-faint">(only founder devices see this until it&rsquo;s published)</span>
      </summary>
      <C view={v} id="overview-draft-h" />
    </details>
  );
}
