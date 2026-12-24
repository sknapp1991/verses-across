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
 * Safari 15.6: no :has, no color-mix, no Array.at; IntersectionObserver is optional (the nav still links without it).
 */
import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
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

export type ShellSection = { id: string; label: string };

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
  after,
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
  /** The side panel only from 1280px (a tool that shows its details another way below that): nothing drawn under the content. */
  asideWideOnly?: boolean;
  /** Full-width content under the columns (a map, the page's notes). */
  after?: ReactNode;
}) {
  const cols = sections?.length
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
  return (
    // (inside: no overflow rule of its own. overflow-x: hidden would make this div a scroll container, and the sticky
    // section rail and side panel would then stick to it, which never scrolls, instead of to LabPage's <main>)
    <Frame className={`${inside ? "" : "h-app overflow-y-auto overflow-x-hidden "}bg-paper text-muted`}>
      {bar ?? <LabTopBar extra={barExtra} spot={spot} />}
      <ToolHero kicker={kicker} title={title} lede={lede} painting={painting} about={about} actions={actions} compact={compact} />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 leading-relaxed md:px-8">
        {steps && steps.length > 0 && <StartSteps steps={steps} compact={compact} />}
        <div className={`${compact ? "mt-5" : "mt-8"} lg:grid lg:gap-10 ${cols}`}>
          {sections && sections.length > 0 && <SectionNav sections={sections} />}
          <div className="min-w-0 space-y-14">{children}</div>
          {aside && <aside className={`${asideWideOnly ? "hidden xl:block" : "mt-10"} min-w-0 xl:sticky xl:top-20 xl:mt-0 xl:self-start`}>{aside}</aside>}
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

/**
 * The page's sections: a sticky rail with a thread down it on a computer (the section in view lit, by
 * IntersectionObserver when there is one), a sideways chip row on a phone and tablet.
 */
export function SectionNav({ sections, label = "On this page" }: { sections: ShellSection[]; label?: string }) {
  const [on, setOn] = useState(sections[0]?.id ?? "");
  // "you are here" is claimed only while the observer can keep it true (none on old browsers, and none before it runs)
  const [spy, setSpy] = useState(false);
  // (a tool may pass a new array each render: the observer follows the ids, not the array)
  const ids = sections.map((s) => s.id).join("\n");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !ids) return;
    const list = ids.split("\n");
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) seen.set(e.target.id, e.isIntersecting);
        const first = list.find((id) => seen.get(id));
        if (first) setOn(first);
      },
      { rootMargin: "-15% 0px -55% 0px" },
    );
    for (const id of list) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser, after mount
    setSpy(true);
    return () => io.disconnect();
  }, [ids]);
  return (
    <nav aria-label={label} className="-mx-4 mb-8 px-4 lg:mx-0 lg:mb-0 lg:px-0">
      <p className="mb-2 hidden text-xs font-semibold uppercase tracking-[0.18em] text-faint lg:block">{label}</p>
      <ul className="relative flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:flex-col lg:gap-0 lg:overflow-visible lg:pb-0">
        <span aria-hidden className="absolute bottom-3 left-[7px] top-3 hidden w-px bg-line lg:block" />
        {sections.map((s) => {
          const lit = s.id === on;
          return (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                aria-current={spy && lit ? "location" : undefined}
                onClick={() => {
                  setOn(s.id);
                  focusSection(s.id);
                }}
                className={`flex min-h-11 items-center gap-3 rounded-full border px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none lg:rounded-none lg:border-0 lg:px-0 ${lit ? "border-accent bg-accent-soft text-ink lg:bg-transparent" : "border-line bg-panel text-muted hover:text-ink lg:bg-transparent"}`}
              >
                <span aria-hidden className={`relative z-10 hidden h-[15px] w-[15px] shrink-0 rounded-full border-2 lg:block ${lit ? "border-accent bg-accent" : "border-line bg-paper"}`} />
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
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="scroll-mt-24 outline-none">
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
