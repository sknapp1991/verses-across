"use client";
/**
 * "/" in the browser (src/app/page.tsx renders the plain Home first, for search engines and a first paint):
 *  - #sync=… and #group=… links go to the reader, as before (the last chapter, else the first one);
 *  - "Open on: where I left off" (Advanced's default; settings.ts openOn) with a chapter read before: that chapter;
 *  - otherwise Home (Simple's default, and every first visit), the full app's Home at the same address, with the front
 *    door ("What brings you here?", front-door.tsx) over it for a first visit that began here.
 * The server always renders the plain Home and the choice is made after mount, so the server's HTML and the first
 * client render always agree. A reader who will be sent on never sees the plain Home: the pre-paint script in
 * layout.tsx marks <html data-resume> for that case and globals.css hides it (.root-static).
 * The decision itself is simple-home.ts rootChoice (checked by scripts/test-simple-mode.mts).
 */
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_LOCATION, readHref } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { lastRead } from "@/lib/last-read";
import { isInviteHash, rootChoice } from "@/lib/simple-home";
import { AppShell } from "./app-shell";
import { FrontDoor } from "./front-door";
import { HomePage } from "./home-page";

/** Set once "/" has run in this page: coming back to "/" (Back) then shows Home at once, with no plain Home first. */
let booted = false;

function choose() {
  const ref = lastRead();
  const s = getSettings();
  const invite = isInviteHash(location.hash);
  return { ref, s, invite, choice: rootChoice({ invite, openOn: s.openOn, mode: s.uiMode, hasLast: !!ref }) };
}

export function RootHome({ children }: { children: ReactNode }) {
  const router = useRouter();
  // (false on the server and the first load, so both render the plain Home and agree)
  const [app, setApp] = useState(() => booted && choose().choice === "home");
  // (what "/" chose: the front door only goes with Home, never the reader's fallback below)
  const [choice, setChoice] = useState<"home" | "reader">("home");
  useEffect(() => {
    // the app is running: the pre-paint script's 5 s fallback (layout.tsx) leaves the plain Home hidden
    document.documentElement.setAttribute("data-root-up", "");
    booted = true;
    const { ref, s, invite, choice } = choose();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved settings are only readable in the browser
    setChoice(choice);
    if (choice === "reader") {
      const to = ref ?? DEFAULT_LOCATION;
      router.replace(readHref(to, s.versions[to.work]) + (invite ? location.hash : ""));
      // Still here after a while (offline, the chapter couldn't load): show Home instead of a blank page.
      const t = setTimeout(() => {
        if (location.pathname !== "/") return;
        document.documentElement.removeAttribute("data-resume");
        setApp(true);
      }, 4000);
      return () => clearTimeout(t);
    }
    document.documentElement.removeAttribute("data-resume");
    setApp(true);
  }, [router]);
  if (!app) return <>{children}</>;
  return (
    // (the shell reads the address with useSearchParams; "/" is built ahead of time, so the shell sits inside Suspense here)
    <Suspense fallback={children}>
      <AppShell>
        <HomePage />
        <FrontDoor choice={choice} />
      </AppShell>
    </Suspense>
  );
}
