"use client";
/**
 * The Study lab's shared tool layout (Study lab v3, docs/study-lab-design-v3.md; my brother's eight reopened tickets,
 * Dec 24: "very blocky", "boxy, clunky", "a lot of scrolling", "a lot of information up front", "more artistic/flowy",
 * "make better use of desktop screen space across all study lab items").
 *
 *   ToolShell     the page: top bar, hero, "Start here" steps, then section nav | content | side panel
 *   ToolHero      a calm band: kicker, title, one-line lede, the tool's painting fading in from the right (phones: above)
 *   StartSteps    "Start here": 2-4 numbered steps, the first in the accent colour, joined by a soft line
 *   SectionNav    a sticky rail of the page's sections on a computer (the one in view lit), a chip row on a phone
 *   FlowSection   a section without a box: kicker, heading, lede, content, and its extras behind "Show more"
 *   Reveal        the "Show more" itself (progressive disclosure: basics first, the rest when asked)
 *
 * Phones (Simple mode's home) get one column in reading order: hero, steps, sections; nothing sticky but the top bar.
 * Safari 15.6: no :has, no color-mix, no Array.at; the rail measures with plain layout reads (no observers needed).
 *
 * Sticky things sit just below the top bar (my brother, hub fee6cfd5: the rail's title and the key's head slid under
 * it). The bar is 94px with the Articles | Study lab tabs and 53px without (Themes), plus a notch, so the shell
 * measures it into --tool-bar. Everything inside can use --tool-top (where to stick) and --tool-room (the height left
 * on screen below that); the values in the classes are what holds until the bar is measured.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LAB_IMG_H, LAB_IMG_W, labPainting } from "@/lib/lab-paintings";
import { LabTopBar } from "../lab-top-bar";

export type StartStep = {
  label: string;
  /** One short line under the label (what you'll see). */
  hint?: string;
  /** A link (an anchor on the page or another address) or an action. */
  href?: string;
  onClick?: () => void;
};

export type ShellSection = {
  id: string;
  label: string;
  /** A tradition's id (Themes): the rail's dot takes its hue (globals.css [data-trad] --tc). */
  trad?: string;
  /** A colour of the section's own (6-digit hex): the rail draws a coloured globe with `glyph` in it (Letters as
   *  numbers: the same colour and sign as the section's heading tile; globals.css .lab-orb). */
  hue?: string;
  glyph?: string;
};

/**
 * How the rail lights what's on screen: "one" (the section being read; the default), or "seen" (every section in view
 * lit, the one being read ringed: for sections side by side in a grid, Themes' traditions).
 */
export type RailSpy = "one" | "seen";

export function ToolShell({
  kicker,
  title,
  lede,
  painting,
  about,
  actions,
  steps,
  sections,
  aside,
  children,
  barExtra,
  bar,
  spot,
  compact,
  inside,
  wideAside,
  asideWideOnly,
  asideRail,
  after,
  railSpy,
  railFlash,
}: {
  kicker: string;
  title: string;
  lede: ReactNode;
  /** The tool's address, for its painting (lab-paintings.ts), or a painting of its own (Themes, not a lab tool). */
  painting?: string | { src: string; alt: string };
  /** The longer introduction, folded under the lede. */
  about?: ReactNode;
  /** Buttons beside the title (Ask AI…). */
  actions?: ReactNode;
  steps?: StartStep[];
  sections?: ShellSection[];
  /** A side panel on wide screens (details of what's chosen, a map, a legend); below the content on narrower ones. */
  aside?: ReactNode;
  children: ReactNode;
  barExtra?: ReactNode;
  /** A top bar of the page's own instead of the lab's (Themes: not a lab tool, and on Library Across too). */
  bar?: ReactNode;
  spot?: string;
  /** A shorter hero and a one-row "Start here", for a tool whose main picture should be on the first screen. */
  compact?: boolean;
  /** Drawn inside LabPage (which owns the scrolling <main> beside Ask AI's window): a plain <div>, no <main> of its own. */
  inside?: boolean;
  /** A wider side panel (28rem instead of 22rem), for two texts side by side (Echoes). */
  wideAside?: boolean;
  /** A narrow side panel already from 1024px, held on the right (Letters as numbers' letter key; Word journeys' word card, with no `sections`). */
  asideRail?: boolean;
  /** The side panel only from 1280px (a tool that shows its details another way below that): nothing drawn under the content. */
  asideWideOnly?: boolean;
  /** Full-width content under the columns (a map, the page's notes). */
  after?: ReactNode;
  /** The rail's lighting (SectionNav `spy`): "one" unless asked. */
  railSpy?: RailSpy;
  /** Light a section briefly, fading out, when it's chosen from the rail (SectionNav `flash`). Off unless asked. */
  railFlash?: boolean;
}) {
  const cols = asideRail && sections?.length && aside
    ? "lg:grid-cols-[10rem_minmax(0,1fr)_14rem] xl:grid-cols-[11rem_minmax(0,1fr)_22rem]"
    : asideRail && aside
    ? "lg:grid-cols-[minmax(0,1fr)_16rem] xl:grid-cols-[minmax(0,1fr)_22rem]"
    : sections?.length
    ? aside
      ? wideAside
        ? "lg:grid-cols-[11rem_minmax(0,1fr)] xl:grid-cols-[11rem_minmax(0,1fr)_28rem]"
        : "lg:grid-cols-[11rem_minmax(0,1fr)] xl:grid-cols-[11rem_minmax(0,1fr)_22rem]"
      : "lg:grid-cols-[11rem_minmax(0,1fr)]"
    : aside
      ? wideAside
        ? "xl:grid-cols-[minmax(0,1fr)_28rem]"
        : "xl:grid-cols-[minmax(0,1fr)_22rem]"
      : "";
  const Frame = inside ? "div" : "main";
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current;
    // the bar is the frame's first child (LabTopBar, or a bar of the page's own: both SlimTopBar)
    const top = el?.firstElementChild as HTMLElement | null | undefined;
    if (!el || !top) return;
    const set = () => {
      const h = top.getBoundingClientRect().height;
      if (h) el.style.setProperty("--tool-bar", `${Math.round(h)}px`);
    };
    set();
    window.addEventListener("resize", set);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(set);
    ro?.observe(top);
    return () => {
      window.removeEventListener("resize", set);
      ro?.disconnect();
    };
  }, []);
  const offsets = `${bar ? "[--tool-top:calc(var(--tool-bar,3.3125rem)+0.75rem)]" : "[--tool-top:calc(var(--tool-bar,5.875rem)+0.75rem)]"} [--tool-room:calc(100vh-var(--tool-top)-1rem)]`;
  return (
    // (inside: no overflow rule of its own. overflow-x: hidden would make this div a scroll container, and the sticky
    // section rail and side panel would then stick to it, which never scrolls, instead of to LabPage's <main>)
    <Frame ref={frame} className={`${inside ? "" : "h-app overflow-y-auto overflow-x-hidden "}${offsets} bg-paper text-muted`}>
      {bar ?? <LabTopBar extra={barExtra} spot={spot} />}
      <ToolHero kicker={kicker} title={title} lede={lede} painting={painting} about={about} actions={actions} compact={compact} />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 leading-relaxed md:px-8">
        {steps && steps.length > 0 && <StartSteps steps={steps} compact={compact} />}
        <div className={`${compact ? "mt-5" : "mt-8"} lg:grid ${asideRail ? "lg:gap-6 xl:gap-10" : "lg:gap-10"} ${cols}`}>
          {sections && sections.length > 0 && <SectionNav sections={sections} spy={railSpy} flash={railFlash} />}
          <div className="min-w-0 space-y-14">{children}</div>
          {/* (no taller than the screen below the bar, scrolling itself if it must; the half-step of padding keeps a
              panel's focus ring from being clipped) */}
          {aside && asideRail && <aside className="mt-10 min-w-0 lg:sticky lg:top-[var(--tool-top)] lg:-m-0.5 lg:max-h-[var(--tool-room)] lg:self-start lg:overflow-y-auto lg:p-0.5">{aside}</aside>}
          {aside && !asideRail && <aside className={`${asideWideOnly ? "hidden xl:block" : "mt-10"} min-w-0 xl:sticky xl:top-[var(--tool-top)] xl:-m-0.5 xl:max-h-[var(--tool-room)] xl:self-start xl:overflow-y-auto xl:p-0.5`}>{aside}</aside>}
        </div>
        {after && <div className="mt-14 min-w-0 space-y-14">{after}</div>}
      </div>
    </Frame>
  );
}

/** The hero band: words on the left, the painting fading in on the right (a short band above them on a phone). */
export function ToolHero({ kicker, title, lede, painting, about, actions, compact }: { kicker: string; title: string; lede: ReactNode; painting?: string | { src: string; alt: string }; about?: ReactNode; actions?: ReactNode; compact?: boolean }) {
  const p = typeof painting === "string" ? labPainting(painting) : painting;
  // a tool's own painting is decoration (its name says it all); a painting passed in is described (Themes)
  const described = typeof painting === "object";
  return (
    <header className="relative overflow-hidden">
      {p && (
        <div aria-hidden={described ? undefined : true} className={`relative ${compact ? "h-24" : "h-36"} sm:h-44 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[55%]`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- our own painting, one small webp */}
          <img src={p.src} alt={described ? p.alt : ""} width={LAB_IMG_W} height={LAB_IMG_H} decoding="async" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
          {/* the fade into the page: down on a phone, sideways on a computer (plain gradients, Safari 15.6) */}
          <span className="absolute inset-0 md:hidden" style={{ background: "linear-gradient(to bottom, transparent 35%, var(--paper))" }} />
          <span className="absolute inset-0 hidden md:block" style={{ background: "linear-gradient(to right, var(--paper), transparent 45%), linear-gradient(to top, var(--paper), transparent 30%)" }} />
        </div>
      )}
      <div className={`relative mx-auto max-w-[88rem] px-4 pb-2 md:px-8 ${compact ? "md:pb-4 md:pt-5" : "md:pb-10 md:pt-12"}`}>
        <div className={`${p ? "-mt-10 md:mt-0" : "pt-8"} max-w-2xl md:max-w-[46%]`}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">{kicker}</p>
            {actions && <div className="shrink-0 md:hidden">{actions}</div>}
          </div>
          <h1 className="mt-1 font-serif text-3xl font-semibold leading-tight text-ink md:text-4xl">{title}</h1>
          <div className="mt-2 text-base md:text-lg">{lede}</div>
          {(about || actions) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              {about && <Reveal more="About this tool" less="Less about this tool">{about}</Reveal>}
              {actions && <div className="hidden md:block">{actions}</div>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/** "Start here": numbered steps; the first is the one main action, in the accent colour. */
export function StartSteps({ steps, label = "Start here", compact }: { steps: StartStep[]; label?: string; compact?: boolean }) {
  return (
    <nav aria-label={label} className="mt-4 md:mt-0">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">{label}</p>
      <ol className={`relative mt-3 grid gap-2 sm:auto-cols-fr sm:grid-flow-col sm:gap-4 ${compact ? "auto-cols-fr grid-flow-col" : ""}`}>
        {/* the soft line joining the steps (decoration, from 640px) */}
        <span aria-hidden className={`absolute left-5 right-5 top-5 h-px ${compact ? "hidden" : "hidden sm:block"}`} style={{ background: "linear-gradient(to right, var(--accent), var(--line) 60%, transparent)" }} />
        {steps.map((s, i) => {
          const first = i === 0;
          const inner = (
            <>
              <span aria-hidden className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-serif text-lg font-semibold tabular-nums ${first ? "bg-accent text-accent-ink shadow-md" : "border border-line bg-paper text-ink"}`}>
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-medium leading-snug text-ink">{s.label}</span>
                {s.hint && <span className="block text-sm leading-snug text-faint">{s.hint}</span>}
              </span>
            </>
          );
          const cls = `group flex min-h-11 items-start gap-3 rounded-2xl py-1 pr-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${compact ? "flex-col gap-2 md:flex-row md:gap-3" : "sm:flex-col sm:gap-2"}`;
          return (
            <li key={i}>
              {s.href ? (
                s.href.charAt(0) === "#" ? (
                  <a href={s.href} onClick={() => focusSection(s.href!.slice(1))} className={`${cls} hover:text-ink`}>
                    {inner}
                  </a>
                ) : (
                  <Link href={s.href} className={`${cls} hover:text-ink`}>
                    {inner}
                  </Link>
                )
              ) : s.onClick ? (
                <button type="button" onClick={s.onClick} className={`${cls} w-full`}>
                  {inner}
                </button>
              ) : (
                <div className={cls}>{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Moves keyboard focus to a section after its anchor scrolls it in (sections are tabIndex -1). */
function focusSection(id: string) {
  const el = document.getElementById(id);
  if (el) window.setTimeout(() => el.focus({ preventScroll: true }), 0);
}

/** The nearest ancestor that scrolls (LabPage's or ToolShell's <main>), else the page itself. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

/** Turn off every rail light (.lab-flash, as the Study lab landing's unlightAll: a quick second click leaves one lit). */
function unlightRail() {
  const lit = document.querySelectorAll("[data-flash][data-rail-flash]");
  for (let i = 0; i < lit.length; i++) lit[i].removeAttribute("data-flash");
}

/** Whether a section is held in place on screen (it, or something it's in, sticky or fixed: Letters' key in the side panel). */
function pinned(el: HTMLElement, stop: HTMLElement | null): boolean {
  for (let e: HTMLElement | null = el; e && e !== stop; e = e.parentElement) {
    const p = getComputedStyle(e).position;
    if (p === "sticky" || p === "fixed") return true;
  }
  return false;
}

/**
 * What the rail lights, measured from where the sections are (plain layout reads on scroll, one per frame; any browser):
 *  - seen: every section with a fair share of itself on screen (48px, or half of a short one) below the top bar
 *  - on: the section being read: the last whose top has passed a reading line a quarter down the screen. Near the end
 *    of the page the line slides down to the bottom, so short closing sections get their turn and the last one is lit
 *    at the bottom. Sections side by side (a grid row) share a top: the first of the row. A section held in place
 *    (sticky or fixed, e.g. a side panel) is lit when seen but never takes the dot this way (only by a click).
 */
function measureSections(list: string[]): { on: string; seen: string[] } | null {
  let firstEl: HTMLElement | null = null;
  for (const id of list) {
    firstEl = document.getElementById(id);
    if (firstEl) break;
  }
  if (!firstEl) return null;
  const sc = scrollerOf(firstEl);
  const vTop = sc ? Math.max(0, sc.getBoundingClientRect().top) : 0;
  const vBot = sc ? Math.min(window.innerHeight, sc.getBoundingClientRect().bottom) : window.innerHeight;
  const bandTop = vTop + 64; // under the sticky top bar
  const se = sc ?? document.scrollingElement ?? document.documentElement;
  const left = se.scrollHeight - se.clientHeight - se.scrollTop;
  const p = Math.max(0, Math.min(1, 1 - left / Math.max(1, (vBot - vTop) * 0.6)));
  const line = bandTop + (vBot - bandTop) * (0.25 + 0.75 * p);
  const seen: string[] = [];
  let on = "";
  let onTop = 0;
  for (const id of list) {
    const el = document.getElementById(id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.height === 0 && r.width === 0) continue; // folded (display: none)
    const vis = Math.min(r.bottom, vBot) - Math.max(r.top, bandTop);
    if (vis >= Math.min(48, r.height * 0.5)) seen.push(id);
    // (a section held in place, as a sticky side panel, is always "past the line": it never takes the dot by scrolling)
    if (r.top <= line + 1 && (!on || r.top > onTop + 4) && !pinned(el, sc)) {
      on = id;
      onTop = r.top;
    }
  }
  return { on: on || seen[0] || list[0], seen };
}

/**
 * The page's sections: a sticky rail with a thread down it on a computer (the section in view lit), a sideways chip
 * row on a phone and tablet.
 *
 * Round 3 (my brother on Themes, hub d8512f88: the dot "skips over or doesnt fill in all being seen. if i click
 * christianity, the dot goes back to ancient egypt"): the rail measures where the sections are as the page scrolls
 * (measureSections) instead of an IntersectionObserver's narrow band, so short sections and the last one light; a
 * section chosen from the rail stays lit while the page scrolls to it and for as long as it's on screen (it isn't
 * overridden by the section beside it); `spy="seen"` lights every section in view; `flash` lights the chosen section
 * briefly with a slow fade (.lab-flash, as on the Study lab landing; still and quick with reduced motion).
 */
export function SectionNav({ sections, label = "On this page", spy: mode = "one", flash = false, wrap = false }: { sections: ShellSection[]; label?: string; spy?: RailSpy; flash?: boolean; /** phones: wrap the chips onto more lines instead of a sideways-scrolling row (info pages; a row cut at the screen edge read as overflow, Dec 30) */ wrap?: boolean }) {
  const [on, setOn] = useState(sections[0]?.id ?? "");
  const [seen, setSeen] = useState<string[]>([]);
  // "you are here" is claimed only while the measuring can keep it true (none before it runs)
  const [spy, setSpy] = useState(false);
  // a section chosen from the rail: held while the page scrolls there (`lock`), then kept while it's on screen (`chosen`)
  const lock = useRef("");
  const chosen = useRef("");
  const settle = useRef(0);
  const fade = useRef(0);
  const measureRef = useRef<() => void>(() => {});
  const row = useRef<HTMLUListElement>(null);
  // (a tool may pass a new array each render: the measuring follows the ids, not the array)
  const ids = sections.map((s) => s.id).join("\n");
  // coloured globes: the thread behind them runs through their colours
  const orbs = sections.some((s) => s.hue);
  const thread = orbs ? ({ "--orb-thread": `linear-gradient(to bottom, ${sections.map((s) => s.hue ?? "#888888").join(", ")})` } as CSSProperties) : undefined;
  // the last "seen" list set, so a frame that changes nothing sets nothing
  const seenKey = useRef("");
  useEffect(() => {
    if (!ids) return;
    const list = ids.split("\n");
    let raf = 0;
    const measure = () => {
      raf = 0;
      if (lock.current) return;
      const m = measureSections(list);
      if (!m) return;
      let cur = m.on;
      if (chosen.current && m.seen.indexOf(chosen.current) >= 0) cur = chosen.current;
      else chosen.current = "";
      const next = m.seen.indexOf(cur) >= 0 ? m.seen : m.seen.concat(cur);
      setOn(cur);
      const key = next.join("\n");
      if (key !== seenKey.current) {
        seenKey.current = key;
        setSeen(next);
      }
    };
    measureRef.current = measure;
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };
    const onScroll = () => {
      if (lock.current) {
        // the page is still moving to the chosen section: wait until it rests
        window.clearTimeout(settle.current);
        settle.current = window.setTimeout(release, 160);
        return;
      }
      // "one": the section clicked keeps the dot only until the reader scrolls on (then the dot follows the reading);
      // "seen": for as long as it's on screen (the one beside it in a row mustn't take it)
      if (mode !== "seen") chosen.current = "";
      schedule();
    };
    const release = () => {
      lock.current = "";
      measure();
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    // sections growing or shrinking ("N more", a folded list opening, a late image) move the others: measure again
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(schedule);
      for (const id of list) {
        const el = document.getElementById(id);
        if (el) ro.observe(el);
      }
    }
    measure();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser, after mount
    setSpy(true);
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", schedule);
      if (ro) ro.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
      window.clearTimeout(settle.current);
      lock.current = "";
    };
  }, [ids, mode]);
  useEffect(
    () => () => {
      window.clearTimeout(fade.current);
    },
    [],
  );
  // the rail keeps the lit item in sight: a phone's chip row sideways, a computer's rail (taller than the window, as
  // Themes' 20 sections) up and down. Only the rail's own scroll moves, never the page.
  useEffect(() => {
    const ul = row.current;
    if (!ul) return;
    const a = ul.querySelector(`a[href="#${on}"]`) as HTMLElement | null;
    const li = a?.parentElement;
    if (!li) return;
    if (ul.scrollWidth > ul.clientWidth + 1 && (li.offsetLeft < ul.scrollLeft || li.offsetLeft + li.offsetWidth > ul.scrollLeft + ul.clientWidth)) ul.scrollLeft = Math.max(0, li.offsetLeft - 16);
    if (ul.scrollHeight > ul.clientHeight + 1 && (li.offsetTop < ul.scrollTop || li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight)) ul.scrollTop = Math.max(0, li.offsetTop - ul.clientHeight / 3);
  }, [on]);
  const choose = (id: string) => {
    lock.current = id;
    chosen.current = id;
    setOn(id);
    seenKey.current = id;
    setSeen([id]);
    // no scroll at all (already there): let go soon; a scroll keeps it until the page rests (onScroll)
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      lock.current = "";
      measureRef.current();
    }, 700);
    focusSection(id);
    if (flash) {
      const el = document.getElementById(id);
      window.clearTimeout(fade.current);
      unlightRail();
      if (el) {
        el.classList.add("lab-flash");
        el.setAttribute("data-rail-flash", "");
        void el.offsetWidth;
        el.setAttribute("data-flash", "");
        // lit while the page gets there, then a slow fade (globals.css .lab-flash)
        fade.current = window.setTimeout(unlightRail, 1600);
      }
    }
  };
  return (
    // (the whole rail sticks, its title too)
    <nav aria-label={label} className="-mx-4 mb-8 px-4 lg:sticky lg:top-[var(--tool-top,6.625rem)] lg:z-[1] lg:mx-0 lg:mb-0 lg:self-start lg:px-0">
      <p className="mb-2 hidden text-xs font-semibold uppercase tracking-[0.18em] text-faint lg:block">{label}</p>
      {/* (a computer's rail no taller than the window, scrolling itself if it must; its thread is the rail's own
          background, so it runs the whole list as the list scrolls: .lab-rail in globals.css) */}
      <ul ref={row} style={thread} className={`${orbs ? "lab-rail-orbs " : ""}lab-rail relative flex gap-2 ${wrap ? "flex-wrap lg:flex-nowrap" : "overflow-x-auto"} pb-1 lg:max-h-[calc(var(--tool-room,calc(100vh-7.625rem))-1.5rem)] lg:flex-col lg:gap-0 lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0`}>
        {sections.map((s) => {
          const cur = s.id === on;
          // "seen": every section in view; "one": the one being read
          const lit = cur || (mode === "seen" && seen.indexOf(s.id) >= 0);
          const hue: CSSProperties | undefined = s.trad && lit ? { background: "var(--tc, var(--accent))", borderColor: "var(--tc, var(--accent))" } : undefined;
          const ring: CSSProperties | undefined = cur && spy && mode === "seen" ? { boxShadow: `0 0 0 3px ${s.trad ? "var(--tc-soft, var(--accent-soft))" : "var(--accent-soft)"}` } : undefined;
          return (
            <li key={s.id} className="shrink-0" data-trad={s.trad}>
              <a
                href={`#${s.id}`}
                aria-current={spy && cur ? "location" : undefined}
                data-lit={lit ? "" : undefined}
                onClick={() => choose(s.id)}
                className={`flex min-h-11 items-center gap-3 rounded-full border px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none lg:rounded-none lg:border-0 lg:px-0 ${lit ? "border-accent bg-accent-soft text-ink lg:bg-transparent" : "border-line bg-panel text-muted hover:text-ink lg:bg-transparent"} ${cur && mode === "seen" ? "font-semibold" : ""}`}
              >
                {s.hue ? (
                  // (the glyph sits in a globe of the section's colour; it floats, and the one being read sends out a ring)
                  <span aria-hidden className={`lab-orb relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-serif text-sm leading-none lg:h-8 lg:w-8 lg:text-base ${cur ? "lab-orb-on" : ""}`} style={{ "--orb": s.hue } as CSSProperties}>
                    <span className="relative z-10">{s.glyph}</span>
                  </span>
                ) : (
                  <span aria-hidden style={hue || ring ? { ...hue, ...ring } : undefined} className={`relative z-10 hidden h-[15px] w-[15px] shrink-0 rounded-full border-2 transition-colors duration-300 motion-reduce:transition-none lg:block ${lit ? "border-accent bg-accent" : "border-line bg-paper"}`} />
                )}
                {s.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * A section without a box: a kicker, a serif heading, a short lede, the content, and anything extra folded behind
 * "Show more". Sections are told apart by space and a fading rule, not borders.
 */
export function FlowSection({ id, kicker, title, lede, more, moreLabel = "Show more", children }: { id: string; kicker?: string; title: string; lede?: ReactNode; more?: ReactNode; moreLabel?: string; children?: ReactNode }) {
  return (
    // (scroll-mt: the sticky bar (--bar-h) plus the 44px section tabs plus a notch, with a little room: Fable, Dec 24)
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="scroll-mt-[calc(var(--bar-h,3.3125rem)+2.75rem+env(safe-area-inset-top)+0.5rem)] outline-none">
      <span aria-hidden className="mb-6 block h-px" style={{ background: "linear-gradient(to right, var(--line), transparent 70%)" }} />
      {kicker && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">{kicker}</p>}
      <h2 id={`${id}-title`} className="font-serif text-2xl font-semibold leading-tight text-ink">
        {title}
      </h2>
      {lede && <div className="mt-1.5 max-w-3xl">{lede}</div>}
      {children && <div className="mt-5">{children}</div>}
      {more && (
        <div className="mt-4">
          <Reveal more={moreLabel}>{more}</Reveal>
        </div>
      )}
    </section>
  );
}

/** A "Show more" button and what it shows (aria-expanded, aria-controls; the content stays in the page, hidden). */
export function Reveal({ more, less = "Show less", children }: { more: string; less?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
      >
        {open ? less : more}
        <span aria-hidden className={`inline-block transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div id={id} hidden={!open} className="pt-2">
        {children}
      </div>
    </div>
  );
}
