"use client";
/**
 * The Study lab index, v3 (my brother, hub 2e7c22cb, Dec 24: "also give the study lab main landing page an update";
 * with the lab-wide notes on the other seven tickets: "very blocky", "a lot of scrolling", "more artistic/flowy",
 * "make better use of desktop screen space"). Design: docs/study-lab-design-v3.md "The landing page".
 *
 * Rendered on the server (src/app/study-lab/page.tsx passes the published articles for the Article badges); this
 * device's progress (rings, earned badges, Continue) fills in after hydration.
 *
 * - The top: the name and one line on the left with a short "Find your way" list of the four groups (jump links), and
 *   the one main card on the right: the last public tool you used ("Continue where you left off") or, on a first
 *   visit, Study paths ("Start here"), its painting full width with its two real examples; "Try today" under it.
 * - The seven tools in their four groups (study-lab.ts LAB_GROUPS) on one wide grid on a computer (Read deeper and Maps
 *   and time on the first row, Words and Play on the second, with Themes next door in the last place): one desktop
 *   screen, not four stacked bands. Each group's name has a cairn and a short stretch of path running on to the next
 *   group (decoration; it walks in once, at once with reduced motion), and the last ends at the lamp.
 * - Cards without boxes: the painting, the title and two lines; "Try this" (study-lab.ts LAB_TRY, Dec 23 recs #4)
 *   under it from 640px, folded behind "Try an example" on a phone, so a phone sees seven short rows.
 * - The badges stay in a button in the top bar, with the full shelf folded at the bottom.
 */
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { LAB_GROUPS, LAB_TRY, PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { LAB_BADGES, LAB_EVENT, labStatus, type LabStatus } from "@/lib/lab-badges";
import { readLabLast, useDayNumber } from "@/lib/landing-data";
import { ARTICLES_CROSS, crossLinksOn } from "@/lib/cross-links";
import { SITE_SIDE } from "@/lib/site";
import { LAB_IMG_H, LAB_IMG_W, labPainting } from "@/lib/lab-paintings";
import { LabTopBar } from "./lab-top-bar";
import { LabBadgesShelf } from "./lab-badges-shelf";
import { BadgesButton } from "./landing-badges";
import { CrossLink, ProgressRing } from "./landing-bits";

type Tool = (typeof PUBLIC_LAB_PAGES)[number];
type Listed = { slug: string; volume: number; title?: string; series?: string; depths: Partial<Record<string, unknown>> };

const toolOf = (href: string) => PUBLIC_LAB_PAGES.find((p) => p.href === href);
const groupOf = (href: string) => LAB_GROUPS.find((g) => g.hrefs.indexOf(href) >= 0);
/** The first visit's hero: the guided courses. */
const START = "/study-paths";
/** A group's width on the wide grid, by how many tools it has (literal classes, for Tailwind). */
const SPAN: Record<number, string> = { 1: "xl:col-span-1", 2: "xl:col-span-2", 3: "xl:col-span-3", 4: "xl:col-span-4" };
const COLS: Record<number, string> = { 1: "xl:grid-cols-1", 2: "xl:grid-cols-2", 3: "xl:grid-cols-3", 4: "xl:grid-cols-4" };

/** The published articles' slug, volume, depths, title and series: what the Article badges in the badges button count. */
export type ListedArticle = Listed;

export function StudyLabLanding({ articles }: { articles: Listed[] }) {
  const [status, setStatus] = useState<Record<string, LabStatus> | null>(null);
  const [last, setLast] = useState<Tool | undefined>(undefined);
  const day = useDayNumber();
  useEffect(() => {
    let live = true;
    const load = () => void labStatus().then((s) => live && setStatus(s), () => live && setStatus({}));
    load();
    const l = readLabLast();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's storage is only readable after hydration
    setLast(l ? toolOf(l.href) : undefined);
    window.addEventListener(LAB_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(LAB_EVENT, load);
    };
  }, []);

  // the hero: where you left off, else Study paths; and one tool to try today (changes daily; never the hero's)
  const hero = last ?? toolOf(START) ?? PUBLIC_LAB_PAGES[0];
  const others = PUBLIC_LAB_PAGES.filter((p) => p.href !== hero.href);
  const today = day === null ? undefined : others[day % others.length];
  // the cells the groups fill on the wide grid (4 a row); what's left of the last row is Themes' place
  const used = LAB_GROUPS.reduce((n, g) => n + g.hrefs.length, 0);
  const spare = (4 - (used % 4)) % 4;

  return (
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted">
      <LabTopBar extra={<BadgesButton articles={articles} first="lab" />} />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 pt-6 leading-relaxed md:px-8 md:pt-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
          {/* the name, one line, the articles next door, and the four groups to jump to */}
          <header className="flex flex-col gap-4 lg:py-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Verses Across</p>
              <h1 className="mt-1 font-serif text-4xl font-semibold leading-tight text-ink md:text-5xl">Study lab</h1>
              <p className="mt-3 max-w-xl text-base md:text-lg">Deeper ways into the texts: maps and time, the original words, courses, echoes between the books, and a little play.</p>
            </div>
            {/* the articles, next door (hub 21f5c6fa; Verses Across only) */}
            {crossLinksOn(SITE_SIDE) && (
              <div className="shrink-0">
                <CrossLink href={ARTICLES_CROSS.href} name={ARTICLES_CROSS.name} line={ARTICLES_CROSS.line} />
              </div>
            )}
            <nav aria-label="Tool groups" className="hidden lg:mt-6 lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">Find your way</p>
              <ul className="mt-2">
                {LAB_GROUPS.map((g) => (
                  <li key={g.id}>
                    <a
                      href={`#lab-group-${g.id}`}
                      onClick={() => document.getElementById(`lab-group-${g.id}`)?.focus({ preventScroll: true })}
                      className="group/j flex min-h-11 items-baseline gap-3 border-b border-line py-2 outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
                    >
                      <span className="font-serif text-lg font-semibold text-ink group-hover/j:text-accent">{g.name}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{g.note}</span>
                      <span className="text-xs tabular-nums text-faint">{g.hrefs.length}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </header>

          <Hero tool={hero} kicker={last ? "Continue where you left off" : "Start here"} today={today} first={!last} />
        </div>

        {/* phones and tablets: the groups to jump to, as one row of chips */}
        <nav aria-label="Tool groups" className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 text-sm lg:hidden">
          {LAB_GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#lab-group-${g.id}`}
              onClick={() => document.getElementById(`lab-group-${g.id}`)?.focus({ preventScroll: true })}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-panel px-3 text-ink outline-none transition hover:text-accent focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
            >
              {g.name}
              <span className="text-xs text-faint tabular-nums">{g.hrefs.length}</span>
            </a>
          ))}
        </nav>

        {/* the tools, in their groups, on one wide grid */}
        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 xl:mt-14 xl:grid-cols-4">
          {LAB_GROUPS.map((g, gi) => {
            const n = g.hrefs.length;
            return (
              <section key={g.id} id={`lab-group-${g.id}`} tabIndex={-1} aria-labelledby={`lab-group-${g.id}-name`} className={`scroll-mt-24 outline-none ${SPAN[n] ?? ""}`}>
                <GroupHead id={g.id} name={g.name} note={g.note} at={gi} last={gi === LAB_GROUPS.length - 1} />
                <ul className={`mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 ${n > 2 ? "lg:grid-cols-3" : ""} ${COLS[n] ?? ""}`}>
                  {g.hrefs.map((h) => {
                    const t = toolOf(h);
                    return t ? <ToolCard key={h} tool={t} status={status} /> : null;
                  })}
                </ul>
              </section>
            );
          })}
          {spare > 0 && <Nearby span={SPAN[spare] ?? ""} />}
        </div>

        <div className="mt-14 space-y-6">
          <details className="group/shelf rounded-2xl bg-panel">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
              <span aria-hidden>🏅</span> All your lab badges, and any given to you
              <span aria-hidden className="ml-auto transition-transform group-open/shelf:rotate-180 motion-reduce:transition-none">
                ▾
              </span>
            </summary>
            <div className="px-2 pb-2">
              <LabBadgesShelf />
            </div>
          </details>

          <p className="text-xs text-faint">
            <Link href="/" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Verses Across
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

/**
 * A tool's painting filling its (positioned, fixed-ratio) box; without one, a soft panel. `alt`: describe it (the
 * hero); a card's is decorative (its title names it).
 */
function Painting({ href, eager = false, alt = false, priority = false }: { href: string; eager?: boolean; alt?: boolean; priority?: boolean }) {
  const p = labPainting(href);
  if (!p) return <span aria-hidden className="absolute inset-0 bg-accent-soft" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
    <img
      src={p.src}
      alt={alt ? p.alt : ""}
      width={LAB_IMG_W}
      height={LAB_IMG_H}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
    />
  );
}

/**
 * The one main card: the painting wide, its words on a plate fading up from the bottom (readable in light and dark),
 * Open in the accent colour, and the tool's two real examples. "Try today" sits under it.
 */
function Hero({ tool, kicker, today, first }: { tool: Tool; kicker: string; today?: Tool; first: boolean }) {
  return (
    <div className="space-y-3">
      <section aria-labelledby="lab-hero" className="group relative overflow-hidden rounded-3xl">
        {/* the whole card opens the tool, painting included: one overlay on the section (a duplicate of the title's
            link, hidden from screen readers and Tab); the title link and the examples sit above it */}
        <Link href={tool.href} aria-hidden tabIndex={-1} className="absolute inset-0 z-[1] rounded-3xl" />
        <div className="relative aspect-[16/10] sm:aspect-[16/8] lg:aspect-[16/9]">
          {/* (a new image for a new tool, never the old picture under the new title; high priority only for the
              server's default, Study paths) */}
          <Painting key={tool.href} href={tool.href} eager alt priority={first} />
          <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to top, var(--paper) 8%, transparent 62%)" }} />
        </div>
        <div className="relative -mt-24 px-5 pb-5 sm:-mt-28 md:px-8 md:pb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">{kicker}</p>
          <h2 id="lab-hero" className="mt-1 font-serif text-3xl font-semibold leading-tight text-ink md:text-4xl">
            <Link href={tool.href} className="relative z-10 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {tool.title}
            </Link>
          </h2>
          <p className="mt-1 max-w-2xl md:text-lg">{tool.note}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
            <span aria-hidden className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-accent-ink shadow-sm transition group-hover:shadow-md motion-reduce:transition-none">
              {kicker === "Start here" ? "Begin" : "Open"}&nbsp;→
            </span>
            <span className="text-sm text-faint">{groupOf(tool.href)?.name}</span>
          </div>
          <TryThis tool={tool} open />
        </div>
      </section>
      {/* "Try today" is known only after hydration: its row is kept the same height before, so nothing below jumps */}
      <div className="min-h-[3.5rem]">
        {today && (
          <Link href={today.href} className="group flex min-h-14 items-center gap-4 rounded-2xl px-1 py-1 outline-none transition hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none">
            <span aria-hidden className="relative block h-12 w-20 shrink-0 overflow-hidden rounded-xl bg-raised">
              <Painting href={today.href} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Try today</span>
              <span className="block truncate font-serif text-lg font-semibold text-ink group-hover:text-accent">{today.title}</span>
            </span>
            <span aria-hidden className="ml-auto pr-3 text-accent transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">
              →
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}

/** A small cairn of three stones (the Study paths' waymark), with a sprig of green on top. */
function Cairn() {
  return (
    <svg viewBox="-22 -30 44 44" width="34" height="34" aria-hidden focusable="false" className="shrink-0 overflow-visible">
      <g style={{ fill: "var(--trail-cairn)", stroke: "var(--trail-stone-edge)", strokeWidth: 1.3 }}>
        <ellipse cx={0} cy={6} rx={17} ry={7.5} />
        <ellipse cx={-1} cy={-6} rx={12.5} ry={6.2} />
        <ellipse cx={1.5} cy={-16} rx={8} ry={5} />
      </g>
      <path d="M1.5 -20 Q0 -27 -4 -28 M1.5 -21 Q4 -27 8 -26" style={{ fill: "none", stroke: "var(--vine)", strokeWidth: 1.6, strokeLinecap: "round" }} />
    </svg>
  );
}

/** The little lamp at the end of the path ("a light unto my path"). */
function Lamp() {
  return (
    <svg viewBox="-16 -20 32 32" width="30" height="30" aria-hidden focusable="false" className="shrink-0 overflow-visible">
      <circle r={14} cy={-2} style={{ fill: "var(--trail-glow)", opacity: 0.22 }} />
      <path d="M-4 -9 A4 4 0 0 1 4 -9" style={{ fill: "none", stroke: "var(--trail-lit-edge)", strokeWidth: 1.4 }} />
      <path d="M-5 -6 H5 L4 -8 H-4 Z" style={{ fill: "var(--trail-lit-edge)" }} />
      <path d="M-5 -6 H5 V5 Q0 8 -5 5 Z" style={{ fill: "var(--trail-lit)", stroke: "var(--trail-lit-edge)", strokeWidth: 1.2 }} />
      <ellipse cx={0} cy={0} rx={1.8} ry={3.2} fill="#fff6d2" />
    </svg>
  );
}

/**
 * A group's head: its cairn, name and note, and a stretch of worn path running on to the right (to the next group).
 * The path is decoration (aria-hidden); it walks in once, left to right (.lab-walk in globals.css: a clip-path reveal,
 * staggered by `at`), drawn at once with reduced motion. The last group's path ends at the lamp.
 */
function GroupHead({ id, name, note, at, last }: { id: string; name: string; note: string; at: number; last: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Cairn />
        <h2 id={`lab-group-${id}-name`} className="min-w-0 font-serif text-2xl font-semibold leading-tight text-ink">
          {name}
        </h2>
        <svg aria-hidden focusable="false" viewBox="0 0 200 20" preserveAspectRatio="none" width="200" height="20" className="lab-walk h-5 w-0 min-w-8 flex-1" style={{ animationDelay: `${at * 0.35}s` }}>
          <path style={{ fill: "none", stroke: "var(--trail-earth)", strokeWidth: 6, strokeLinecap: "round", opacity: 0.8 }} d="M4 10 C 40 2, 70 18, 100 10 S 160 2, 196 10" vectorEffect="non-scaling-stroke" />
          <path style={{ fill: "none", stroke: "var(--trail-dust)", strokeWidth: 1.2, strokeLinecap: "round", strokeDasharray: "2 7", opacity: 0.7 }} d="M4 10 C 40 2, 70 18, 100 10 S 160 2, 196 10" vectorEffect="non-scaling-stroke" />
        </svg>
        {last && <Lamp />}
      </div>
      <p className="mt-1 pl-[46px] text-sm">{note}</p>
    </div>
  );
}

/**
 * Two real examples, each opening the tool on it (above the whole-card link, so each can be tapped on its own). On a
 * phone they fold behind "Try an example" (seven short rows instead of seven tall cards), unless `open`.
 */
function TryThis({ tool, open = false }: { tool: Tool; open?: boolean }) {
  const examples = LAB_TRY[tool.href] ?? [];
  const [shown, setShown] = useState(open);
  const id = useId();
  if (!examples.length) return null;
  return (
    <div className="relative z-10 mt-1">
      {!open && (
        <button
          type="button"
          aria-expanded={shown}
          aria-controls={id}
          onClick={() => setShown(!shown)}
          className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent sm:hidden"
        >
          Try an example
          <span aria-hidden className={`inline-block transition-transform motion-reduce:transition-none ${shown ? "rotate-180" : ""}`}>
            ▾
          </span>
        </button>
      )}
      <ul id={id} className={shown ? "" : "hidden sm:block"}>
        {examples.map((x) => (
          <li key={x.href}>
            <Link href={x.href} className="inline-flex min-h-11 items-center py-1 text-sm leading-snug text-accent underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent">
              {x.label} <span aria-hidden>&nbsp;→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A tool without a box: its painting (a short row on a phone, on top from 640px), title, two lines, its badge's ring
 * or earned mark on the painting, and Try this. The whole card opens the tool.
 */
function ToolCard({ tool, status }: { tool: Tool; status: Record<string, LabStatus> | null }) {
  // the tool's next badge not earned yet (Far traveler after Cartographer); its last one once all are earned
  const mine = LAB_BADGES.filter((b) => b.href === tool.href);
  const badge = mine.find((b) => !status?.[b.id]?.earned) ?? mine[mine.length - 1];
  const s = badge ? status?.[badge.id] : undefined;
  const started = !!s && !s.earned && s.have > 0;
  return (
    <li className="group relative grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 sm:block">
      <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-raised shadow-sm transition-shadow duration-300 group-hover:shadow-lg group-focus-within:shadow-lg sm:aspect-[16/9] motion-reduce:transition-none">
        <Painting href={tool.href} />
        {started && s && badge && (
          <span className="absolute right-1.5 top-1.5 sm:right-2 sm:top-2">
            <ProgressRing frac={s.need > 0 ? s.have / s.need : 1} size={32} label={`${badge.name} badge`} unit="done" />
          </span>
        )}
        {s?.earned && badge && (
          <span role="img" aria-label={`${badge.name} badge earned`} title={`${badge.name}: earned`} className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-panel text-lg leading-none shadow-sm sm:right-2 sm:top-2 sm:h-9 sm:w-9 sm:text-xl">
            {badge.icon}
          </span>
        )}
      </span>
      <div className="min-w-0 sm:pt-3">
        <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
          <Link href={tool.href} className="outline-none transition-colors after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-accent focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent motion-reduce:transition-none">
            {tool.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm">{tool.note}</p>
        <TryThis tool={tool} />
      </div>
    </li>
  );
}

/**
 * Next door, in the grid's spare place: Themes (not a lab tool; the reader's themes across the scriptures), so the
 * lab and the themes meet (my brother, hub d8512f88: "how can we incorporate themes better?"; the full options are in
 * docs/study-lab-design-v3.md).
 */
function Nearby({ span }: { span: string }) {
  return (
    <section aria-labelledby="lab-nearby" className={`self-end ${span}`}>
      <p id="lab-nearby" className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">
        Next door
      </p>
      <Link href="/themes" className="group mt-3 block rounded-2xl bg-panel p-5 outline-none transition hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none">
        <span className="block font-serif text-xl font-semibold text-ink group-hover:text-accent">Themes</span>
        <span className="mt-1 block text-sm">Forgiveness, the flood, exile, mercy: over 60 themes, each with passages across traditions side by side.</span>
        <span className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent">
          Browse themes <span aria-hidden>&nbsp;→</span>
        </span>
      </Link>
    </section>
  );
}
