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

  useEffect(() => {
    const bar = nav.current;
    const box = bar?.closest<HTMLElement>("[data-trad-scroll]");
    if (!bar || !box) return;

    const heads = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((x): x is HTMLElement => !!x);
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        try {
          sessionStorage.setItem(KEY(trad), String(Math.round(box.scrollTop)));
        } catch {}
        // the section whose heading is the last one above a line a little below the bar
        const line = box.getBoundingClientRect().top + bar.offsetHeight + 24;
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
    return () => {
      box.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [trad, ids]);

  const go = (e: React.MouseEvent, id: string) => {
    const bar = nav.current;
    const box = bar?.closest<HTMLElement>("[data-trad-scroll]");
    const target = document.getElementById(id);
    if (!bar || !box || !target) return; // the plain #link still works
    e.preventDefault();
    const top =
      target.getBoundingClientRect().top -
      box.getBoundingClientRect().top +
      box.scrollTop -
      bar.offsetHeight -
      12;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // no #hash in the address: it would stop Back from bringing you to the place you left
    box.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  };

  return (
    <nav
      ref={nav}
      aria-label="On this page"
      className="sticky top-0 z-10 grid grid-cols-5 gap-1 border-b border-line bg-paper/95 px-3 py-1.5 backdrop-blur sm:flex sm:flex-wrap sm:gap-1.5 sm:px-5 sm:py-2 md:px-10"
    >
      {items.map((n) => {
        const on = n.id === active;
        return (
          <a
            key={n.id}
            data-id={n.id}
            href={`#${n.id}`}
            onClick={(e) => go(e, n.id)}
            aria-current={on ? "location" : undefined}
            title={n.title}
            className={`truncate rounded-full border px-1 py-1 text-center text-[11px] leading-tight transition-colors sm:px-2.5 sm:text-xs ${
              on
                ? "border-[var(--tc,var(--accent))] font-semibold text-ink"
                : "border-line text-muted hover:border-[var(--tc,var(--accent))] hover:text-ink"
            }`}
            style={
              on
                ? {
                    background:
                      "color-mix(in srgb, var(--tc, var(--accent)) 22%, transparent)",
                  }
                : undefined
            }
          >
            <span className="sm:hidden">{SHORT[n.id] ?? n.title}</span>
            <span className="hidden sm:inline">{n.title}</span>
          </a>
        );
      })}
    </nav>
  );
}
