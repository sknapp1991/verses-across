"use client";
/**
 * The "On this page" bar of a tradition landing page (my brother, hub 6cd64bea, Dec 10, from his phone):
 * - every section chip visible at once (they wrap; no hidden chips off the right edge), and the bar stays at the top;
 * - the chip of the section you are reading lights up as you scroll, so the bar and the page agree;
 * - tapping a chip lands on that section's heading, just under the bar (not under it, not a screen too far);
 * - your place is kept: follow a link to the reader and come back (Back), and the page opens where you left it.
 * The page is its own scroll box (tradition-landing.tsx), so the browser can't restore the place by itself.
 * Dec 12 (hub 6cd64bea, reopened): "the chips are now uneven - can they fill the viewable space without uneven gaps?
 * ... more condensed": on phones the chips are an even 5-column grid with short names (two tidy rows); from sm up
 * they wrap with their full titles.
 * Dec 28 test round: the phone chips were ~24px tall, too small to tap; now 40px (44px on any touch screen). On phones
 * the full grid stays at the top of the page (every chip in sight), and once it scrolls away a single 44px row stays
 * instead (Fable: 14 chips made a ~153px sticky bar): the section you are in, and "Sections" to open the whole grid.
 * The row takes no room in the page (it floats in a 0-height sticky strip), so nothing jumps when it appears.
 * Desktop and tablets (sm up) unchanged: the wrapping bar stays at the top.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Item = { id: string; title: string };
/** Short chip names for phones (the full titles vary per tradition: "Teachers and scholars", "Deities and figures"). */
const SHORT: Record<string, string> = {
  beliefs: "Ideas",
  origins: "Origins",
  figures: "People",
  canon: "Texts",
  timeline: "Timeline",
  where: "Where",
  practice: "Practice",
  branches: "Branches",
  passages: "Passages",
  start: "Read",
  // the tradition's own page adds these (tradition-hub.tsx)
  texts: "All texts",
  articles: "Articles",
  themes: "Themes",
  paths: "Paths",
};
const KEY = (trad: string) => `va-trad-scroll:${trad}`;

export function TraditionNav({ trad, items }: { trad: string; items: Item[] }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string>("");
  // the ids as one string, so a new `items` array with the same sections doesn't re-run the effects
  const ids = items.map((n) => n.id).join(" ");

  // back where you were (unless the address names a section): before paint, and once more a frame later in case
  // pictures or fonts were still settling the page's height
  useLayoutEffect(() => {
    const box = nav.current?.closest<HTMLElement>("[data-trad-scroll]");
    if (!box || location.hash) return;
    let saved = 0;
    try {
      saved = Number(sessionStorage.getItem(KEY(trad))) || 0;
    } catch {}
    if (saved <= 0) return;
    box.scrollTop = saved;
    const id = requestAnimationFrame(() => {
      if (Math.abs(box.scrollTop - saved) > 2) box.scrollTop = saved;
    });
    return () => cancelAnimationFrame(id);
  }, [trad]);

  // phones, once the grid has scrolled away: the one-row bar, and whether its "Sections" grid is open
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  /** The height of whatever bar sits at the top: the one-row bar on phones, else the whole bar. */
  const barHeight = (bar: HTMLElement) => (window.matchMedia("(max-width: 639.98px)").matches ? ROW_H : bar.offsetHeight);

  useEffect(() => {
    const bar = nav.current;
    const box = bar?.closest<HTMLElement>("[data-trad-scroll]");
    if (!bar || !box) return;

    const heads = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((x): x is HTMLElement => !!x);
    const phone = window.matchMedia("(max-width: 639.98px)");
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        try {
          sessionStorage.setItem(KEY(trad), String(Math.round(box.scrollTop)));
        } catch {}
        const boxTop = box.getBoundingClientRect().top;
        const away = phone.matches && bar.getBoundingClientRect().bottom <= boxTop + 1;
        setCompact(away);
        if (!away) setOpen(false);
        // the section whose heading is the last one above a line a little below the bar
        const line = boxTop + barHeight(bar) + 24;
        let cur = "";
        for (const h of heads) {
          if (h.getBoundingClientRect().top <= line) cur = h.id;
          else break;
        }
        // at the very bottom the last section counts, even if its heading never reached the line
        if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4 && heads.length)
          cur = heads[heads.length - 1].id;
        setActive(cur);
      });
    };
    onScroll();
    box.addEventListener("scroll", onScroll, { passive: true });
    phone.addEventListener?.("change", onScroll);
    return () => {
      box.removeEventListener("scroll", onScroll);
      phone.removeEventListener?.("change", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [trad, ids]);

  // the open grid closes with Esc
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (e: React.MouseEvent, id: string) => {
    const bar = nav.current;
    const box = bar?.closest<HTMLElement>("[data-trad-scroll]");
    const target = document.getElementById(id);
    setOpen(false);
    if (!bar || !box || !target) return; // the plain #link still works
    e.preventDefault();
    const top =
      target.getBoundingClientRect().top -
      box.getBoundingClientRect().top +
      box.scrollTop -
      barHeight(bar) -
      12;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // no #hash in the address: it would stop Back from bringing you to the place you left
    box.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  };

  const chips = (short: boolean) =>
    items.map((n) => {
      const on = n.id === active;
      return (
        <a
          key={n.id}
          data-id={n.id}
          href={`#${n.id}`}
          onClick={(e) => go(e, n.id)}
          aria-current={on ? "location" : undefined}
          title={n.title}
          className={`flex min-h-10 min-w-0 items-center justify-center overflow-hidden rounded-full border px-1 py-1 text-center text-[11px] leading-tight transition-colors sm:px-2.5 sm:text-xs pointer-coarse:min-h-11 ${
            on
              ? "tc-tint border-[var(--tc,var(--accent))] font-semibold text-ink"
              : "border-line text-muted hover:border-[var(--tc,var(--accent))] hover:text-ink"
          }`}
        >
          {short ? (
            <>
              <span className="truncate sm:hidden">{SHORT[n.id] ?? n.title}</span>
              <span className="hidden truncate sm:inline">{n.title}</span>
            </>
          ) : (
            <span className="truncate">{SHORT[n.id] ?? n.title}</span>
          )}
        </a>
      );
    });
  const here = items.find((n) => n.id === active);

  return (
    <>
      {/* phones: the one-row bar, in a 0-height sticky strip so it takes no room in the page */}
      <div className="sticky top-0 z-20 h-0 sm:hidden" hidden={!compact}>
        <div className="absolute inset-x-0 top-0 border-b border-line bg-paper/95 px-3 shadow-sm backdrop-blur">
          <div className="flex h-11 items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm">
              <span className="sr-only">You are in: </span>
              <span className={here ? "font-semibold text-ink" : "text-muted"}>{here?.title ?? "Overview"}</span>
            </span>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`trad-sections-${trad}`}
              onClick={() => setOpen((o) => !o)}
              className="tc-tint flex min-h-11 shrink-0 items-center gap-1 rounded-full px-4 text-sm font-medium text-ink"
            >
              Sections
              <span aria-hidden className={`text-xs transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
                ▾
              </span>
            </button>
          </div>
          {open && (
            <nav id={`trad-sections-${trad}`} aria-label="Sections on this page" className="grid animate-[chip-in_200ms_ease-out] grid-cols-4 gap-1 pb-2 motion-reduce:animate-none">
              {chips(false)}
            </nav>
          )}
        </div>
      </div>
      <nav
        ref={nav}
        aria-label="On this page"
        className="relative z-10 grid grid-cols-5 gap-1 border-b border-line bg-paper/95 px-3 py-1.5 backdrop-blur sm:sticky sm:top-0 sm:flex sm:flex-wrap sm:gap-1.5 sm:px-5 sm:py-2 md:px-10"
      >
        {chips(true)}
      </nav>
    </>
  );
}

/** The one-row bar's height on phones (h-11). */
const ROW_H = 44;
