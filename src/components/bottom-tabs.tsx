"use client";
/**
 * Phone: the bottom tab bar (Settings > Reading > "Bottom tabs (try it)", off until the owner has tried it): Read,
 * Search, My Study, Guided (was Plans) and More. The top bar then drops Menu, Home and Search (they carry .bt-drop) and keeps the
 * title, Listen and Ask. More opens the Menu (Home, My Study, Plans, Settings, its More row for the tools, and the
 * library), so nothing the top bar had is out of reach.
 *
 * Whether it shows is CSS from the first paint (html[data-btabs], theme-script.ts, globals.css); this keeps that attribute
 * in step with the setting, slides the bar away while the chapter scrolls down and brings it back on scroll up, near the
 * chapter's end, and whenever a sheet or the menu opens (tabbar.ts holds the hidden state; things that sit above the bar
 * follow --tabbar-h). Verses Across only: it stays out of Library Across, which shares this code.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { DEFAULT_VERSIONS, readHref } from "@/lib/catalog";
import { lastRead } from "@/lib/last-read";
import { getSettings, useSettings } from "@/lib/settings";
import { SITE_SIDE } from "@/lib/site";
import { setTabbarHidden, useTabbarHidden } from "@/lib/tabbar";
import { isShowing, openPanel, useUi, type PanelId } from "@/lib/ui-store";
import { BookIcon, CalendarIcon, LibraryIcon, MoreIcon, SearchIcon } from "./icons";
import { openSearch } from "./search-store";
import { useT } from "@/i18n/use-t";

const noSubscribe = () => () => {};
const CHAPTER = /^\/read\/[^/]+\/[^/]+\/\d+/;

export function BottomTabs({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
  const pathname = usePathname();
  const u = useUi();
  const { xrefMode, bottomTabs } = useSettings();
  const hidden = useTabbarHidden();
  const onChapter = CHAPTER.test(pathname);
  // where Read goes from Home: the chapter last read on this device (read on the client only, as Home does)
  const lastKey = useSyncExternalStore(noSubscribe, () => JSON.stringify(lastRead()), () => "null");
  const last = JSON.parse(lastKey) as ReturnType<typeof lastRead>;
  const readTo = last ? readHref(last, getSettings().versions[last.work] ?? DEFAULT_VERSIONS[last.work]) : "/read";

  // The attribute follows the setting (getSettings(): the saved value, not the first server-matching render's).
  useEffect(() => {
    if (SITE_SIDE !== "scriptures") return;
    document.documentElement.toggleAttribute("data-btabs", getSettings().bottomTabs);
  }, [bottomTabs]);

  // Any panel, sheet, verse menu or the menu itself open: the bar is back (and stays while they are).
  const covered = !!u.panel || u.sheet != null || !!u.menu || moreOpen;
  const coveredNow = useRef(covered);
  useEffect(() => {
    coveredNow.current = covered;
    if (covered) setTabbarHidden(false);
  }, [covered]);
  // A new page: back too.
  useEffect(() => {
    setTabbarHidden(false);
  }, [pathname]);
  useEffect(() => () => setTabbarHidden(false), []);

  // Scrolling down in the reader (only the chapter's own scroller carries data-bt-scroll) slides it away; up, the
  // top and the chapter's end bring it back. A little travel first, so a jitter doesn't flicker it.
  useEffect(() => {
    if (SITE_SIDE !== "scriptures") return;
    const seen = new WeakMap<Element, number>();
    let travel = 0;
    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement) || !el.hasAttribute("data-bt-scroll")) return;
      const top = el.scrollTop;
      const d = top - (seen.get(el) ?? top);
      seen.set(el, top);
      if (!d) return;
      travel = Math.sign(d) === Math.sign(travel) ? travel + d : d;
      const nearEnd = top + el.clientHeight >= el.scrollHeight - 160;
      if (top < 48 || nearEnd || travel < -14 || coveredNow.current) setTabbarHidden(false);
      else if (travel > 28) setTabbarHidden(true);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true }); // (scroll doesn't bubble)
    return () => document.removeEventListener("scroll", onScroll, true);
  }, []);

  const t = useT();
  if (SITE_SIDE !== "scriptures") return null;
  const panelOn = (id: PanelId) => isShowing(u, xrefMode, id);
  const reading = !panelOn("search") && !panelOn("study") && !panelOn("plans") && !moreOpen;
  return (
    <nav
      data-bt-bar
      data-no-swipe
      aria-label={t("tabs.main")}
      inert={hidden || undefined}
      aria-hidden={hidden || undefined}
      className="bt-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] print:hidden"
    >
      <ul className="grid h-14 w-full grid-cols-5">
        <li className="flex">
          <Link
            href={onChapter ? pathname : readTo}
            onClick={(e) => {
              if (!onChapter) return;
              // already reading: the tab takes you back to the top of the chapter
              e.preventDefault();
              document.querySelector("[data-bt-scroll]")?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-current={reading ? "page" : undefined}
            className={tab(reading)}
          >
            <Face icon={<BookIcon />} label={t("tabs.read")} />
          </Link>
        </li>
        <li className="flex">
          <button type="button" onClick={() => openSearch()} aria-current={panelOn("search") ? "page" : undefined} className={tab(panelOn("search"))}>
            <Face icon={<SearchIcon />} label={t("tabs.search")} />
          </button>
        </li>
        <li className="flex">
          <button type="button" onClick={() => openPanel("study")} aria-current={panelOn("study") ? "page" : undefined} className={tab(panelOn("study"))}>
            <Face icon={<LibraryIcon />} label={t("tabs.study")} />
          </button>
        </li>
        <li className="flex">
          <button type="button" onClick={() => openPanel("plans")} aria-current={panelOn("plans") ? "page" : undefined} className={tab(panelOn("plans"))}>
            <Face icon={<CalendarIcon />} label={t("tabs.guided")} />
          </button>
        </li>
        <li className="flex">
          <button type="button" onClick={onMore} aria-current={moreOpen ? "page" : undefined} className={tab(moreOpen)}>
            <Face icon={<MoreIcon />} label={t("tabs.more")} />
          </button>
        </li>
      </ul>
    </nav>
  );
}

const tab = (on: boolean) =>
  `flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium leading-none hover:bg-raised ${on ? "text-accent" : "text-muted hover:text-ink"}`;

function Face({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <>
      <span aria-hidden className="flex h-6 items-center">
        {icon}
      </span>
      <span className="bt-label max-w-full truncate">{label}</span>
    </>
  );
}
