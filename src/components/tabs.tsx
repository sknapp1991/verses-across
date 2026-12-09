"use client";
/**
 * Reading tabs: one tab per book you open (Matthew 5 | Exodus 3 | …), remembering the chapter.
 * Saved on the device. Tap to switch, ✕ to close, swipe sideways on the bar for the previous/next
 * tab, and drag a tab to reorder (mouse: drag; touch: press and hold, then drag).
 * When tabs come from more than one tradition (Christianity, Judaism…), a row above them switches
 * between those groups, returning to the tab you last used in each. On a phone that row is folded
 * into the tab row: the other traditions follow the books as orange chips (the tradition you're in is
 * named under the chapter title), so the chrome is one row shorter.
 *
 * Verses Across: the articles and Study lab pages you open get tabs in the same row too (my brother, hub 531db170:
 * "so it is easier to cycle back and forth between the two"), in their own groups, "Articles" and "Study lab", each
 * remembering where you were (an article's depth, a study path's day, a lab page's address). The row shows on those
 * pages under their top bar (PageTabs, placed by article-top-bar.tsx SlimTopBar). What each saved tab is: tab-kinds.ts.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { chapterTitle, findBook, readHref, sideOfWork, tabOnThisSite, type BookRef } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { getSettings, MAX_TABS, updateSettings, useSettings } from "@/lib/settings";
import { fallbackLabel, isBookTab, keepLabels, pageGroup, pageHref, pageTab, TAB_HERE, tabId, tabKind, validTab, withTab } from "@/lib/tab-kinds";
import { CloseIcon } from "./icons";
import { useReaderState } from "./use-reader-state";

const key = (r: BookRef) => `${r.work}/${r.book}/${r.chapter}`;
const parse = (t: string): BookRef => {
  const [work, book, ch] = t.split("/");
  return { work, book, chapter: Number(ch) };
};
const groupOf = (t: string) => {
  if (!isBookTab(t)) return pageGroup(t);
  const r = parse(t);
  const b = findBook(r.work, r.book);
  return { id: b?.religion.id ?? r.work, name: b?.religion.name ?? r.work };
};

/**
 * Open `t` in the tab row (update its tab, or add one), most recent first; `label` names a page tab. Read the saved
 * tabs at the moment of the update: during hydration the rendered settings are still the defaults (no tabs), and acting
 * on those would wipe the user's saved tabs. Articles and lab pages: Verses Across only.
 */
export function rememberTab(t: string, label?: string, onlyIfOpen = false) {
  if (!validTab(t) || (!isBookTab(t) && SITE_SIDE !== "scriptures")) return;
  const { tabs, tabsRecent, tabLabels } = getSettings();
  // (`onlyIfOpen`: noting where a page was as you leave it: a tab closed meanwhile stays closed)
  if (onlyIfOpen && !tabs.some((x) => tabId(x) === tabId(t))) return;
  const next = withTab({ tabs, tabsRecent, tabLabels }, t, MAX_TABS, label);
  if (next) updateSettings(next);
}

/** Keep the tab list in step with where the reader is (update the current book's tab, or add one). */
export function useTabsSync() {
  const { ref, entry, home } = useReaderState();
  const current = key(ref);
  useEffect(() => {
    // (a book of the other site is only passing through on its way there: MovedAway)
    if (home || !entry || sideOfWork(current.split("/")[0]) !== SITE_SIDE) return;
    rememberTab(current);
  }, [current, entry, home]);
}

const noSubscribe = () => () => {};

/** The reader's tab row (app-shell.tsx): the book on screen is the open tab. */
export function TabBar() {
  const { ref, versions, home } = useReaderState();
  return <TabRow current={home ? undefined : tabId(key(ref))} versions={versions} />; // the home page: no tab is the open one
}

/**
 * The tab row on an article or Study lab page (under its top bar). `tab`: this page's tab and name (null: the page has
 * none, e.g. the Articles index; `group` then picks the group shown). `live`: the tab's kind ("p" or "f") for a lab page
 * that keeps its place in the address: read again as you leave, so the tab comes back to the same spot.
 */
export function PageTabs({ tab, group, live }: { tab: { t: string; label: string } | null; group?: string; live?: "p" | "f" }) {
  const t = tab?.t;
  const label = tab?.label;
  useEffect(() => {
    if (t) rememberTab(t, label);
  }, [t, label]);
  const refresh = useCallback(() => {
    if (!live || !t) return;
    const now = pageTab(live, window.location.pathname + window.location.search);
    // (only the same tab: a page that has already moved on to another one leaves it as it was)
    if (now && tabId(now) === tabId(t)) rememberTab(now, undefined, true);
  }, [live, t]);
  useEffect(() => refresh, [refresh]); // (leaving the page)
  if (SITE_SIDE !== "scriptures") return null;
  return (
    // (the slot keeps the row's room from the first paint, like the reader's; Simple mode hides it: globals.css)
    <div className="tabbar-slot">
      <TabRow current={t ? tabId(t) : undefined} group={group} edge="top" onLeave={refresh} />
    </div>
  );
}

/** Founder-only lab tabs show only on a device that passes the founder check (founder-gate.tsx); checked only if there are any. */
function useFounderTabs(any: boolean): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!any) return;
    let live = true;
    void import("@/lib/issued-badges")
      .then((m) => m.keptFounder())
      .then(
        (b) => live && setOk(!!b),
        () => live && setOk(false),
      );
    return () => {
      live = false;
    };
  }, [any]);
  return ok;
}

/** Is this saved tab shown on this site (and device)? */
const shownHere = (t: string, founder: boolean) => {
  const kind = tabKind(t);
  if (!validTab(t)) return false;
  if (kind === "book") return tabOnThisSite(t.split("/")[0]);
  return SITE_SIDE === "scriptures" && (kind !== "founder" || founder);
};

function TabRow({
  current,
  versions,
  group,
  edge = "bottom",
  onLeave,
}: {
  /** The open tab's id (tab-kinds.ts tabId), if this page has one. */
  current?: string;
  versions?: string[];
  /** The group to show when no tab is open here. */
  group?: string;
  /** Where the row's border goes: under it (the reader) or over it (under a page's top bar). */
  edge?: "top" | "bottom";
  /** Called before a tab of the row opens another page. */
  onLeave?: () => void;
}) {
  const { tabs: saved, tabsRecent, tabLabels } = useSettings();
  // The room kept for this bar before the saved settings were read (layout.tsx, data-tabs): from here on the bar
  // itself (or its absence) is right, so the reserved room goes.
  const client = useSyncExternalStore(noSubscribe, () => true, () => false);
  useEffect(() => {
    if (client) document.documentElement.removeAttribute("data-tabs");
  }, [client]);
  const founder = useFounderTabs(saved.some((t) => tabKind(t) === "founder"));
  // This site's tabs only (Verses Across / Library Across); the other site's tabs live there. The same test as the
  // script in layout.tsx that keeps this bar's space before the first paint.
  const tabs = saved.filter((t) => shownHere(t, founder));
  /** Save a new order or set of the shown tabs; the ones not shown here (another site's, a lab not open here) stay. */
  const saveTabs = (next: string[]) => {
    const all = [...next, ...saved.filter((t) => !tabs.includes(t))];
    updateSettings({ tabs: all, tabLabels: keepLabels(all, tabLabels) });
  };
  const router = useRouter();
  const hrefOf = (t: string) => (isBookTab(t) ? readHref(parse(t), versions) : pageHref(t));
  const labelOf = (t: string) => {
    if (!isBookTab(t)) return tabLabels[tabId(t)] ?? fallbackLabel(t);
    const r = parse(t);
    return chapterTitle(findBook(r.work, r.book), r.chapter, r.book);
  };
  /** Another page of the same address (two study paths): the page is told first and may open it itself. */
  const samePage = (href: string) => !/^https?:/.test(href) && href.split(/[?#]/)[0] === window.location.pathname;
  const go = (t: string, leaving = true) => {
    if (leaving) onLeave?.();
    const href = hrefOf(t);
    if (!isBookTab(t) && samePage(href)) {
      const handled = !window.dispatchEvent(new CustomEvent(TAB_HERE, { detail: href, cancelable: true }));
      if (!handled) window.location.assign(href);
      return;
    }
    router.push(href);
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  const barRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLAnchorElement>(null);
  // Phone: are the other traditions' chips (at the end of the row) in view? If not, a button slides there.
  const [othersInView, setOthersInView] = useState(true);
  const onBarScroll = () => {
    const bar = barRef.current;
    const chips = bar?.querySelector<HTMLElement>("[data-other-traditions]");
    if (!bar || !chips) return;
    setOthersInView(chips.offsetLeft + 24 <= bar.scrollLeft + bar.clientWidth);
  };
  useEffect(() => {
    onBarScroll();
    window.addEventListener("resize", onBarScroll);
    return () => window.removeEventListener("resize", onBarScroll);
  });

  // Groups (traditions, then Articles and Study lab) in the order their first tab appears.
  const groups: { id: string; name: string }[] = [];
  for (const t of tabs) {
    const g = groupOf(t);
    if (!groups.some((x) => x.id === g.id)) groups.push(g);
  }
  const activeTab = current ? tabs.find((t) => tabId(t) === current) : undefined;
  const activeGroup = activeTab ? groupOf(activeTab).id : group && groups.some((g) => g.id === group) ? group : groups[0]?.id;
  const visible = tabs.filter((t) => groupOf(t).id === activeGroup);
  const activeIndex = activeTab ? visible.indexOf(activeTab) : -1;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeIndex]);

  /* ---------- drag to reorder ---------- */
  const [drag, setDrag] = useState<{ tab: string; over: number; x: number } | null>(null);
  const dragRef = useRef<{ tab: string; startX: number; startY: number; active: boolean; timer: number; pointer: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const indexAt = (clientX: number) => {
    const els = [...(barRef.current?.querySelectorAll<HTMLElement>("[data-tab]") ?? [])];
    const i = els.findIndex((el) => clientX < el.getBoundingClientRect().left + el.offsetWidth / 2);
    return i === -1 ? els.length - 1 : i;
  };
  const begin = (tab: string, clientX: number) => {
    const d = dragRef.current;
    if (!d) return;
    d.active = true;
    suppressClick.current = true;
    navigator.vibrate?.(15);
    setDrag({ tab, over: indexAt(clientX), x: clientX });
  };
  const drop = (e?: React.PointerEvent) => {
    const d = dragRef.current;
    // A mouse that ended up elsewhere was a drag, even if no move events arrived in between.
    if (d && !d.active && e?.type === "pointerup" && e.pointerType === "mouse" && Math.abs(e.clientX - d.startX) > 6) {
      d.active = true;
      suppressClick.current = true;
    }
    if (d?.active) {
      // Reorder within the full list: put the dragged tab where the target visible tab is.
      const over = e && e.type === "pointerup" ? indexAt(e.clientX) : (drag?.over ?? -1);
      const target = visible[over];
      if (target && target !== d.tab) {
        const rest = tabs.filter((t) => t !== d.tab);
        const at = rest.indexOf(target);
        const from = visible.indexOf(d.tab);
        rest.splice(over > from ? at + 1 : at, 0, d.tab);
        saveTabs(rest);
      }
    }
    if (d) clearTimeout(d.timer);
    dragRef.current = null;
    setDrag(null);
    setTimeout(() => (suppressClick.current = false), 0);
  };

  // While dragging on a touch screen, stop the bar from scrolling.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const onMove = (e: TouchEvent) => {
      if (dragRef.current?.active && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", onMove, { passive: false });
    return () => el.removeEventListener("touchmove", onMove);
  }, [tabs.length]);

  // Swipe across the bar (not a scroll of an overflowing bar) to go to the previous / next tab.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    let x0 = 0, y0 = 0, scroll0 = 0;
    const onStart = (e: TouchEvent) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      scroll0 = el.scrollLeft;
    };
    const onEnd = (e: TouchEvent) => {
      if (dragRef.current?.active || suppressClick.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 50 || Math.abs(dy) > 40 || Math.abs(el.scrollLeft - scroll0) > 4) return;
      const to = activeIndex + (dx < 0 ? 1 : -1);
      if (to >= 0 && to < visible.length) goRef.current(visible[to]);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
    };
  }, [activeIndex, visible]);

  if (tabs.length < 2) return null;

  const close = (t: string) => {
    const next = tabs.filter((x) => x !== t);
    saveTabs(next);
    if (t === activeTab && next.length) {
      // Prefer a neighbour in the same group, else the most recent tab anywhere.
      const sameGroup = next.filter((x) => groupOf(x).id === activeGroup);
      const i = visible.indexOf(t);
      const pick = sameGroup[Math.min(i, sameGroup.length - 1)] ?? next.find((x) => tabId(x) === tabsRecent.find((b) => next.some((y) => tabId(y) === b))) ?? next[0];
      go(pick, false); // (the tab just closed: nothing to note)
    }
  };
  const openGroup = (id: string) => {
    const inGroup = tabs.filter((t) => groupOf(t).id === id);
    const last = tabsRecent.map((b) => inGroup.find((t) => tabId(t) === b)).find(Boolean) ?? inGroup[0];
    if (last) go(last);
  };

  const counted = groups.map((g) => ({ ...g, count: tabs.filter((t) => groupOf(t).id === g.id).length }));
  return (
    <div className={`shrink-0 border-line bg-panel ${edge === "top" ? "border-t" : "border-b"}`}>
      {/* Desktop: the traditions on their own row. Phone: one row — the books, then the other traditions as chips. */}
      {groups.length > 1 && (
        <div className="hidden desk:block">
          <GroupRow
            groups={counted}
            active={activeGroup}
            onOpen={openGroup}
            onReorder={(order) => saveTabs(order.flatMap((id) => tabs.filter((t) => groupOf(t).id === id)))}
          />
        </div>
      )}
      <div className="relative">
      <div ref={barRef} onScroll={onBarScroll} className="flex h-11 items-stretch gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
      <div role="tablist" aria-label="Open tabs" className="flex items-stretch gap-1">
        {visible.map((t, i) => {
          const active = i === activeIndex;
          const title = labelOf(t);
          const dragging = drag?.tab === t;
          const showDrop = drag && !dragging && drag.over === i;
          return (
            <div
              key={tabId(t)}
              data-tab
              className={`flex shrink-0 select-none items-center rounded-t-lg border-b-2 transition-opacity ${
                active ? "border-accent bg-raised" : "border-transparent hover:bg-raised"
              } ${dragging ? "opacity-50" : ""} ${showDrop ? "outline-2 outline-dashed outline-accent" : ""}`}
              onPointerDown={(e) => {
                if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
                const d = { tab: t, startX: e.clientX, startY: e.clientY, active: false, timer: 0, pointer: e.pointerId, moved: false };
                dragRef.current = d;
                // Touch: press and hold to pick the tab up (a quick swipe still scrolls / switches tabs).
                if (e.pointerType !== "mouse") d.timer = window.setTimeout(() => begin(t, d.startX), 400);
              }}
              onPointerMove={(e) => {
                const d = dragRef.current;
                if (!d || d.tab !== t) return;
                const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
                if (!d.active) {
                  if (e.pointerType === "mouse" && dist > 6) {
                    try {
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    } catch {
                      /* synthetic pointer */
                    }
                    begin(t, e.clientX);
                  } else if (e.pointerType !== "mouse" && dist > 8) {
                    clearTimeout(d.timer); // moved before the hold: it's a scroll/swipe
                    dragRef.current = null;
                  }
                  return;
                }
                setDrag({ tab: t, over: indexAt(e.clientX), x: e.clientX });
              }}
              onPointerUp={drop}
              onPointerCancel={drop}
              onContextMenu={(e) => dragRef.current?.active && e.preventDefault()}
            >
              <Link
                ref={active ? activeRef : undefined}
                role="tab"
                aria-selected={active}
                href={hrefOf(t)}
                draggable={false}
                onClick={(e) => {
                  if (suppressClick.current) e.preventDefault();
                  else if (!active && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    // (a page tab: its page notes where you are first; one address, two tabs: study-paths.tsx)
                    if (!isBookTab(t) || onLeave) {
                      e.preventDefault();
                      go(t);
                    }
                  }
                }}
                title={`${title} (drag to reorder)`}
                className={`flex h-full items-center whitespace-nowrap pl-3 pr-1 text-sm ${active ? "font-semibold text-ink" : "text-muted"}`}
              >
                <span className="max-w-[14rem] truncate">{title}</span>
              </Link>
              <button
                type="button"
                aria-label={`Close ${title} tab`}
                onClick={() => close(t)}
                className="flex h-full w-8 items-center justify-center text-faint hover:text-ink"
              >
                <CloseIcon width={14} height={14} />
              </button>
            </div>
          );
        })}
      </div>
      {groups.length > 1 && (
        <div role="group" aria-label="Other groups of tabs" data-other-traditions className="flex items-center gap-1 pl-1 desk:hidden">
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />
          {counted
            .filter((g) => g.id !== activeGroup)
            .map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => openGroup(g.id)}
                title={g.id.startsWith("@") ? `Switch to your ${g.name} tabs` : `Switch to your ${g.name} books`}
                className="flex h-full shrink-0 select-none items-center"
              >
                <span className="flex min-h-7 items-center gap-1 rounded-full bg-trad-soft/70 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-trad">
                  {g.name}
                  <span className="font-normal tabular-nums opacity-75">{g.count}</span>
                </span>
              </button>
            ))}
        </div>
      )}
      </div>
      {/* Phone, many books open: a button at the right edge slides the row to the other traditions (my brother's
          ticket 723bec45: 17 Christianity tabs to scroll past to reach Islam or Judaism). Hidden once they're in view. */}
      {groups.length > 1 && !othersInView && (
        <button
          type="button"
          onClick={() => {
            const bar = barRef.current;
            const chips = bar?.querySelector<HTMLElement>("[data-other-traditions]");
            if (bar && chips) bar.scrollTo({ left: chips.offsetLeft - 8, behavior: "smooth" });
          }}
          aria-label="Show your other groups of tabs"
          title="Other traditions"
          className="absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-panel via-panel/95 to-transparent pl-5 pr-1.5 desk:hidden"
        >
          <span className="flex min-h-8 items-center gap-0.5 rounded-full bg-trad-soft px-2.5 text-[11px] font-semibold uppercase tracking-wide text-trad shadow-sm">
            {counted.filter((g) => g.id !== activeGroup).length} more
            <span aria-hidden className="text-sm leading-none">
              ›
            </span>
          </span>
        </button>
      )}
      </div>
    </div>
  );
}

/**
 * The traditions row (orange, set apart from the book tabs under it). Drag one sideways to move it
 * (touch: press and hold, then drag); its books move with it.
 */
function GroupRow({
  groups,
  active,
  onOpen,
  onReorder,
}: {
  groups: { id: string; name: string; count: number }[];
  active?: string;
  onOpen: (id: string) => void;
  onReorder: (order: string[]) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; over: number } | null>(null);
  const d = useRef<{ id: string; x: number; y: number; active: boolean; timer: number } | null>(null);
  const suppress = useRef(false);
  const indexAt = (x: number) => {
    const els = [...(row.current?.querySelectorAll<HTMLElement>("[data-group]") ?? [])];
    const i = els.findIndex((el) => x < el.getBoundingClientRect().left + el.offsetWidth / 2);
    return i === -1 ? els.length - 1 : i;
  };
  const start = (id: string, x: number) => {
    if (!d.current) return;
    d.current.active = true;
    suppress.current = true;
    navigator.vibrate?.(15);
    setDrag({ id, over: indexAt(x) });
  };
  const end = (e: React.PointerEvent) => {
    const cur = d.current;
    if (cur) clearTimeout(cur.timer);
    if (cur?.active && e.type === "pointerup") {
      const over = indexAt(e.clientX);
      const ids = groups.map((g) => g.id).filter((id) => id !== cur.id);
      const from = groups.findIndex((g) => g.id === cur.id);
      if (over !== from) {
        ids.splice(over, 0, cur.id);
        onReorder(ids);
      }
    }
    d.current = null;
    setDrag(null);
    setTimeout(() => (suppress.current = false), 0);
  };
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const onMove = (e: TouchEvent) => {
      if (d.current?.active && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", onMove, { passive: false });
    return () => el.removeEventListener("touchmove", onMove);
  }, []);
  return (
    <div ref={row} role="tablist" aria-label="Traditions" className="flex gap-1 overflow-x-auto bg-trad-soft/40 px-2 py-1 [scrollbar-width:none]">
      {groups.map((g, i) => {
        const on = g.id === active;
        const dragging = drag?.id === g.id;
        const showDrop = drag && !dragging && drag.over === i;
        return (
          <button
            key={g.id}
            data-group
            type="button"
            role="tab"
            aria-selected={on}
            title="Drag to move"
            onClick={() => !suppress.current && !on && onOpen(g.id)}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              const cur = { id: g.id, x: e.clientX, y: e.clientY, active: false, timer: 0 };
              d.current = cur;
              if (e.pointerType !== "mouse") cur.timer = window.setTimeout(() => start(g.id, cur.x), 400);
            }}
            onPointerMove={(e) => {
              const cur = d.current;
              if (!cur || cur.id !== g.id) return;
              const dist = Math.hypot(e.clientX - cur.x, e.clientY - cur.y);
              if (!cur.active) {
                if (e.pointerType === "mouse" && dist > 6) {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    /* synthetic pointer */
                  }
                  start(g.id, e.clientX);
                } else if (e.pointerType !== "mouse" && dist > 8) {
                  clearTimeout(cur.timer);
                  d.current = null;
                }
                return;
              }
              setDrag({ id: g.id, over: indexAt(e.clientX) });
            }}
            onPointerUp={end}
            onPointerCancel={end}
            onContextMenu={(e) => d.current?.active && e.preventDefault()}
            className={`flex min-h-8 shrink-0 select-none items-center gap-1.5 rounded-full px-3 text-xs font-semibold uppercase tracking-wide ${
              on ? "bg-trad text-paper" : "text-trad hover:bg-trad-soft"
            } ${dragging ? "opacity-50" : ""} ${showDrop ? "outline-2 outline-dashed outline-trad" : ""}`}
          >
            {g.name}
            <span className="font-normal tabular-nums opacity-75">{g.count}</span>
          </button>
        );
      })}
    </div>
  );
}
