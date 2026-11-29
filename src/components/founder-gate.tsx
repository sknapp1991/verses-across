"use client";
/**
 * The private lab's gate (my brother, Nov 28: "synced to my snoopwiggy founder id"). The site has no accounts, so the
 * lab opens only on a device that keeps a valid Founder badge (issued-badges.ts keptFounder: the team's signature, not
 * revoked, and the badge's own holder key). Everyone else sees "This lab is private." and nothing more: the lab's pages
 * and Garland's code are separate chunks loaded only after the check passes.
 *
 * GarlandSlot is the Progress entry: for now only a founder's device sees it; GARLAND_LAUNCHED opens it to everyone
 * (greyed with the unlock table below level 5).
 */
import { useEffect, useState, type ComponentType } from "react";
import { BADGES_EVENT, keptFounder } from "@/lib/issued-badges";
import { SITE_SIDE } from "@/lib/site";

/** Launch switch: true shows Garland in Progress for every reader on Verses Across. */
const GARLAND_LAUNCHED = false;

/** Is this device a founder's? null while checking. Re-checked when kept badges change (a badge kept, or synced in). */
function useFounder(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    const check = () => {
      void keptFounder().then(
        (b) => live && setOk(!!b),
        () => live && setOk(false),
      );
    };
    check();
    window.addEventListener(BADGES_EVENT, check);
    return () => {
      live = false;
      window.removeEventListener(BADGES_EVENT, check);
    };
  }, []);
  return ok;
}

type Page = "index" | "garland";
const load = (page: Page): Promise<ComponentType> =>
  page === "garland" ? import("./garland-view").then((m) => m.GarlandView) : import("./private-lab-index").then((m) => m.PrivateLabIndex);

export function FounderGate({ page }: { page: Page }) {
  const ok = useFounder();
  const [View, setView] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!ok) return;
    let live = true;
    void load(page).then((C) => live && setView(() => C));
    return () => {
      live = false;
    };
  }, [ok, page]);
  if (ok && View) return <View />;
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">{ok === false && <p className="text-muted">This lab is private.</p>}</div>
    </main>
  );
}

/** Garland in Progress: nothing at all unless this device is a founder's (or Garland has launched). */
export function GarlandSlot({ level, xp }: { level: number; xp: number }) {
  const ok = useFounder();
  const [Entry, setEntry] = useState<ComponentType<{ level: number; xp: number }> | null>(null);
  const open = SITE_SIDE === "scriptures" && (GARLAND_LAUNCHED || ok === true);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("./garland-entry").then((m) => live && setEntry(() => m.GarlandEntry));
    return () => {
      live = false;
    };
  }, [open]);
  return open && Entry ? <Entry level={level} xp={xp} /> : null;
}
