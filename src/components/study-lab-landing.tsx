"use client";
/**
 * The Study lab index, v4 (my brother's second review on hub 2e7c22cb, Dec 24: "I like new layout. Improve further.
 * Don't have dead spaces. Let landing page explain what study lab is better", "It still looks too plain to me, a
 * bolder pop"). Design: docs/study-lab-design-v3.md "The landing page, v4".
 *
 * Rendered on the server (src/app/study-lab/page.tsx passes the published articles for the Article badges); this
 * device's progress (rings, earned badges, Continue, today's pick) fills in after hydration, each in a place that is
 * already drawn: the main card has a min-height that holds its tallest tool (measured at 390, 1280 and 1440 by
 * scripts/preview-lab-landing.mts --cards), so nothing below moves.
 *
 * The look is the lab's own: lenses. Each tool is a lens on the texts, a round window on its painting, ringed in its
 * group's colour, with fine lines joining them (the trail's cairns stay on Study paths, where they belong).
 * - The top: the name (on a phone with the seven lenses in one short row) and a plain explanation of what the lab is
 *   and who it's for; on a phone the main card next; then "Find your way" (the four
 *   groups, their full notes, no ellipsis; a click scrolls to the group, moves focus there and lights it briefly).
 *   On the right, the seven tools as a constellation of lenses, and the one main card under it: "Continue where you
 *   left off" (or "Start here" on a first visit). The whole card is one link; hovering its picture says "Open".
 * - The seven tools in their four groups on one wide grid (Read deeper and Maps and time on the first row, Words and
 *   Play on the second, Themes next door in the last place). Each group's head: its lens, name, a fine line in its
 *   colour, and its note. "Try today" is a small tag on one tool's painting.
 * - The landing links only to the tools and top-level places, never into one tool's items (his note on the three
 *   Pop culture sayings: "let's not have it jump rank or hierarchy").
 * - The badges stay in a button in the top bar, with the full shelf folded at the bottom.
 */
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { LAB_GROUPS, PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { LAB_BADGES, LAB_EVENT, labStatus, type LabStatus } from "@/lib/lab-badges";
import { readLabLast, useDayNumber } from "@/lib/landing-data";
import { ORIGINS } from "@/lib/site";
import { LAB_IMG_H, LAB_IMG_W, labPainting } from "@/lib/lab-paintings";
import { LabTopBar } from "./lab-top-bar";
import { LabBadgesShelf } from "./lab-badges-shelf";
import { BadgesButton } from "./landing-badges";
import { ProgressRing } from "./landing-bits";

type Tool = (typeof PUBLIC_LAB_PAGES)[number];
type Listed = { slug: string; volume: number; title?: string; series?: string; depths: Partial<Record<string, unknown>> };

const toolOf = (href: string) => PUBLIC_LAB_PAGES.find((p) => p.href === href);
const groupOf = (href: string) => LAB_GROUPS.find((g) => g.hrefs.indexOf(href) >= 0);
/** The first visit's main card: the guided courses. */
const START = "/study-paths";
/** A group's width on the wide grid, by how many tools it has (literal classes, for Tailwind). */
const SPAN: Record<number, string> = { 1: "xl:col-span-1", 2: "xl:col-span-2", 3: "xl:col-span-3", 4: "xl:col-span-4" };
const COLS: Record<number, string> = { 1: "xl:grid-cols-1", 2: "xl:grid-cols-2", 3: "xl:grid-cols-3", 4: "xl:grid-cols-4" };

/**
 * Each group's colour (rings, its fine line, the light on a jump): mid tones that read on light and dark paper and
 * beside every palette's accent. Decoration only; text stays in the page's ink.
 */
export const GROUP_COLOUR: Record<string, { c: string; soft: string }> = {
  "read-deeper": { c: "#e0a548", soft: "rgba(224, 165, 72, 0.22)" },
  "maps-time": { c: "#5b9bd5", soft: "rgba(91, 155, 213, 0.22)" },
  words: { c: "#b48ad6", soft: "rgba(180, 138, 214, 0.22)" },
  play: { c: "#e07a6b", soft: "rgba(224, 122, 107, 0.22)" },
};
const colourOf = (href: string) => GROUP_COLOUR[groupOf(href)?.id ?? ""] ?? { c: "var(--accent)", soft: "transparent" };
/** CSS custom properties for a group's colour (read by .lab-flash and the lenses in globals.css). */
const vars = (c: { c: string; soft: string }) => ({ "--g": c.c, "--g-soft": c.soft }) as CSSProperties;

/**
 * The constellation: where each tool's lens sits (centre x and y in % of the box, d = diameter in % of its width) and
 * the fine lines between them (inside a group in its colour; between groups faint). The box is 16:10.
 */
const BOX = 16 / 10;
const LENSES: Record<string, { x: number; y: number; d: number }> = {
  "/study-paths": { x: 17, y: 35, d: 28 },
  "/echoes": { x: 45, y: 22, d: 18 },
  "/pop-culture-bible": { x: 44, y: 70, d: 19 },
  "/time-and-place": { x: 68, y: 50, d: 22 },
  "/word-journeys": { x: 14, y: 82, d: 15 },
  "/aleph-alpha-alif": { x: 88, y: 16, d: 15 },
  "/speed-reader": { x: 88, y: 80, d: 15 },
};
const LINKS: [string, string][] = [
  ["/study-paths", "/echoes"],
  ["/echoes", "/pop-culture-bible"],
  ["/pop-culture-bible", "/study-paths"],
  ["/aleph-alpha-alif", "/speed-reader"],
  ["/echoes", "/aleph-alpha-alif"],
  ["/echoes", "/time-and-place"],
  ["/pop-culture-bible", "/time-and-place"],
  ["/time-and-place", "/speed-reader"],
  ["/study-paths", "/word-journeys"],
  ["/word-journeys", "/pop-culture-bible"],
];

/** A few of the themes next door, as a small cloud (each one a real theme of this site; scripts/test-lab-landing.mts). */
export const NEXT_DOOR_THEMES = ["Forgiveness", "The great flood", "Exile and homeland", "Prayer", "Light and darkness", "Wisdom", "Creation", "Gratitude", "Justice"];

/** "Seven": the number of public tools in words (the top's first sentence follows PUBLIC_LAB_PAGES). */
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const countWord = (n: number) => WORDS[n] ?? String(n);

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

  // the main card: where you left off, else Study paths; and one tool to try today (changes daily; never the main card's)
  const main = last ?? toolOf(START) ?? PUBLIC_LAB_PAGES[0];
  const others = PUBLIC_LAB_PAGES.filter((p) => p.href !== main.href);
  const today = day === null ? undefined : others[day % others.length]?.href;
  // the cells the groups fill on the wide grid (4 a row); what's left of the last row is Themes' place
  const used = LAB_GROUPS.reduce((n, g) => n + g.hrefs.length, 0);
  const spare = (4 - (used % 4)) % 4;

  return (
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted">
      <LabTopBar extra={<BadgesButton articles={articles} first="lab" />} />
      <div className="relative">
        {/* a soft wash of the four groups' colours behind the top (decoration) */}
        <span aria-hidden className="lab-trail pointer-events-none absolute inset-0" />
        <span aria-hidden className="lab-wash pointer-events-none absolute inset-x-0 top-0 h-[44rem]" />
        <div className="relative mx-auto max-w-[88rem] px-4 pb-16 pt-6 leading-relaxed md:px-8 md:pt-10">
          {/* (.lab-top in globals.css: on a phone the name, the main card, then Find your way; from 1024px the name and
              Find your way on the left, the lenses and the main card on the right) */}
          <div className="lab-top grid grid-cols-1 gap-8 lg:gap-x-12 lg:gap-y-6">
            {/* the name, and what the lab is and who it's for */}
            <header className="lab-top-intro">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Verses Across</p>
              <h1 className="mt-1 font-serif text-5xl font-semibold leading-none text-ink md:text-6xl">Study lab</h1>
              <LensRow />
              <p className="mt-5 max-w-2xl text-lg text-ink md:text-xl">
                {countWord(PUBLIC_LAB_PAGES.length)} tools for looking closer at the scriptures: where a chapter happens on a map, what a Hebrew or Greek word meant, where one text quotes another, and short guided courses.
              </p>
              <p className="mt-3 max-w-2xl md:text-lg">For anyone reading here; no Hebrew or Greek needed. Most tools begin with a &ldquo;Start here&rdquo;, and your progress and badges are kept in this browser.</p>
            </header>

            <div className="lab-top-right flex flex-col gap-5">
              <Constellation />
              <MainCard tool={main} kicker={last ? "Continue where you left off" : "Start here"} first={!last} />
            </div>

            {/* the four groups to jump to */}
            <div className="lab-top-find">
              <FindYourWay />
            </div>
          </div>

          {/* the tools, in their groups, on one wide grid */}
          <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-12 xl:mt-16 xl:grid-cols-4">
            {LAB_GROUPS.map((g) => {
              const n = g.hrefs.length;
              return (
                <section
                  key={g.id}
                  id={`lab-group-${g.id}`}
                  tabIndex={-1}
                  aria-labelledby={`lab-group-${g.id}-name`}
                  className={`lab-flash scroll-mt-28 outline-none ${SPAN[n] ?? ""}`}
                  style={vars(GROUP_COLOUR[g.id] ?? { c: "var(--accent)", soft: "transparent" })}
                >
                  <GroupHead id={g.id} name={g.name} note={g.note} lens={g.hrefs[0]} />
                  <ul className={`mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 ${n > 2 ? "lg:grid-cols-3" : ""} ${COLS[n] ?? ""}`}>
                    {g.hrefs.map((h) => {
                      const t = toolOf(h);
                      return t ? <ToolCard key={h} tool={t} status={status} today={today === h} /> : null;
                    })}
                  </ul>
                </section>
              );
            })}
            {spare > 0 && <NextDoor span={SPAN[spare] ?? ""} />}
          </div>

          <div className="mt-14 space-y-4">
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

            {/* the two sites (my brother: "also link libraryacross at the bottom next to verses") */}
            <nav aria-label="Our sites" className="flex flex-wrap items-center gap-x-2 text-sm text-faint">
              <Link href="/" className="inline-flex min-h-11 items-center text-accent hover:underline">
                Verses Across
              </Link>
              <span aria-hidden>·</span>
              <a href={ORIGINS.library} className="inline-flex min-h-11 items-center text-accent hover:underline">
                Library Across
              </a>
            </nav>
          </div>
        </div>
      </div>
    </main>
  );
}

/**
 * Scroll to a group, move focus to it, and light it briefly in its colour (.lab-flash in globals.css: the light fades
 * out over a second; with reduced motion the jump is instant and the light goes without fading). The plain #anchor
 * still works without script.
 */
let flashTimer = 0;
/** Turn off every group's light (a quick second jump must not leave the first group lit). */
export function unlightAll(root: ParentNode = document) {
  const lit = root.querySelectorAll("[data-flash]");
  for (let i = 0; i < lit.length; i++) lit[i].removeAttribute("data-flash");
}
function jumpTo(e: MouseEvent<HTMLAnchorElement>, id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const still = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  el.focus({ preventScroll: true });
  if (history.replaceState) history.replaceState(history.state, "", `#${id}`);
  // (every light off, a layout read, then this one on: so a second click on the same group lights it again, and a
  // click on another group within the second leaves only that one lit; one timer, cleared each time)
  window.clearTimeout(flashTimer);
  unlightAll();
  void el.offsetWidth;
  el.setAttribute("data-flash", "");
  flashTimer = window.setTimeout(unlightAll, 1400);
}

/** "Find your way": the four groups, each with its lens, name and full note (wrapping, never cut off). */
function FindYourWay() {
  return (
    <nav aria-label="Tool groups">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">Find your way</p>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {LAB_GROUPS.map((g) => (
          <li key={g.id} className="flex">
            <a
              href={`#lab-group-${g.id}`}
              onClick={(e) => jumpTo(e, `lab-group-${g.id}`)}
              style={vars(GROUP_COLOUR[g.id] ?? { c: "var(--accent)", soft: "transparent" })}
              className="lab-way group/j flex min-h-11 w-full items-start gap-3 rounded-2xl bg-panel px-3 py-3 lg:py-3.5 outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
            >
              <Lens href={g.hrefs[0]} size={36} eager />
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-lg font-semibold leading-snug text-ink group-hover/j:text-accent">{g.name}</span>
                <span className="mt-0.5 block text-sm leading-snug">{g.note}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A small round lens on a tool's painting, ringed in its group's colour (decoration). */
function Lens({ href, size, eager = false }: { href: string; size: number; eager?: boolean }) {
  const p = labPainting(href);
  return (
    <span aria-hidden className="lab-lens relative block shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size, ...vars(colourOf(href)) }}>
      {p && (
        // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
        <img src={p.src} alt="" width={LAB_IMG_W} height={LAB_IMG_H} loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      )}
    </span>
  );
}

/**
 * On a phone, in place of the constellation: the seven lenses in one short row that scrolls sideways, each named
 * (a shortcut like the constellation: hidden from screen readers and Tab).
 */
function LensRow() {
  return (
    <div aria-hidden className="lab-row -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-1 sm:hidden">
      {/* (in the groups' order, so the colours run together) */}
      {LAB_GROUPS.reduce<string[]>((all, g) => all.concat(g.hrefs), []).map((h) => {
        const t = toolOf(h);
        if (!t) return null;
        const p = labPainting(t.href);
        return (
          <Link key={t.href} href={t.href} tabIndex={-1} className="flex w-[4.25rem] shrink-0 flex-col items-center gap-1.5 text-center" style={vars(colourOf(t.href))}>
            <span className="lab-lens lab-lens-row relative block h-14 w-14 overflow-hidden rounded-full bg-raised">
              {p && (
                // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
                <img src={p.src} alt="" width={LAB_IMG_W} height={LAB_IMG_H} loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </span>
            <span className="text-[0.68rem] font-medium leading-tight text-ink">{t.title}</span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * The seven tools as a constellation of lenses joined by fine lines, each named under its lens. A shortcut for the
 * mouse (each lens opens its tool); hidden from screen readers and Tab, where the cards below carry the same links.
 * Hidden on a phone, where LensRow shows them in one short row.
 */
function Constellation() {
  const at = (h: string) => LENSES[h] ?? { x: 50, y: 50, d: 10 };
  return (
    <div aria-hidden className="relative hidden aspect-[16/10] w-full sm:block">
      <svg viewBox={`0 0 100 ${100 / BOX}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        {LINKS.map(([a, b]) => {
          const A = at(a);
          const B = at(b);
          const same = groupOf(a) === groupOf(b);
          return (
            <line
              key={a + b}
              x1={A.x}
              y1={A.y / BOX}
              x2={B.x}
              y2={B.y / BOX}
              vectorEffect="non-scaling-stroke"
              style={{ stroke: same ? colourOf(a).c : "var(--faint)", strokeWidth: same ? 1.5 : 1, strokeDasharray: same ? undefined : "3 5", opacity: same ? 0.75 : 0.5 }}
            />
          );
        })}
      </svg>
      {PUBLIC_LAB_PAGES.map((t, i) => {
        const L = at(t.href);
        const p = labPainting(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            tabIndex={-1}
            className="lab-star group/s absolute flex flex-col items-center"
            style={{ left: `${L.x - L.d / 2}%`, top: `${L.y - (L.d * BOX) / 2}%`, width: `${L.d}%`, animationDelay: `${i * 70}ms`, ...vars(colourOf(t.href)) }}
          >
            <span className="lab-lens lab-lens-big relative block aspect-square w-full overflow-hidden rounded-full bg-raised">
              {p && (
                // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
                <img src={p.src} alt="" width={LAB_IMG_W} height={LAB_IMG_H} loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </span>
            <span className="mt-1.5 whitespace-nowrap rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-ink shadow-sm group-hover/s:text-accent">{t.title}</span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * The one main card: "Continue where you left off" (or "Start here"). The whole card is one link; hovering or
 * focusing it dims the picture and says "Open". The picture has its own clipped, rounded box and nothing scales
 * inside it (the v3 card scaled its painting past the fade under the words: the glitch my brother saw).
 */
function MainCard({ tool, kicker, first }: { tool: Tool; kicker: string; first: boolean }) {
  const p = labPainting(tool.href);
  return (
    <Link
      href={tool.href}
      aria-labelledby="lab-main-title lab-main-kicker"
      className="lab-main group/c flex min-h-[15rem] items-stretch gap-4 sm:min-h-[11.25rem] lg:mt-auto rounded-3xl bg-panel p-3 shadow-sm outline-none ring-1 ring-line transition hover:shadow-lg hover:ring-accent focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none sm:gap-5 sm:p-4"
    >
      <span className="lab-clip relative block aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-2xl bg-raised sm:aspect-[16/10] sm:w-44">
        {p && (
          // (a new image for a new tool, never the old picture under the new title; high priority only for the
          // server's default, Study paths)
          // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
          <img key={tool.href} src={p.src} alt="" width={LAB_IMG_W} height={LAB_IMG_H} loading="eager" decoding="async" fetchPriority={first ? "high" : undefined} className="absolute inset-0 h-full w-full object-cover" />
        )}
        <span aria-hidden className="lab-open absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-ink shadow">Open&nbsp;→</span>
        </span>
      </span>
      <span className="flex min-w-0 flex-col justify-center py-1">
        <span id="lab-main-kicker" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
          {kicker}
        </span>
        <span id="lab-main-title" className="mt-1 font-serif text-2xl font-semibold leading-tight text-ink group-hover/c:text-accent md:text-3xl">
          {tool.title}
        </span>
        <span className="mt-1 text-sm leading-snug">{tool.note}</span>
      </span>
    </Link>
  );
}

/** A group's head: its lens, name, a fine line in its colour running on, and its note. */
function GroupHead({ id, name, note, lens }: { id: string; name: string; note: string; lens: string }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Lens href={lens} size={30} />
        <h2 id={`lab-group-${id}-name`} className="min-w-0 font-serif text-xl font-semibold leading-tight text-ink md:text-2xl xl:text-xl">
          {name}
        </h2>
        <span aria-hidden className="lab-rule h-px min-w-0 flex-1" />
      </div>
      <p className="mt-1.5 text-sm xl:min-h-[2.75rem]">{note}</p>
    </div>
  );
}

/**
 * A tool without a box: its painting (a short row on a phone, on top from 640px), title and its full note (never cut
 * off), its badge's ring or earned mark on the painting, and "Try today" on today's pick. The whole card opens the tool.
 */
function ToolCard({ tool, status, today }: { tool: Tool; status: Record<string, LabStatus> | null; today: boolean }) {
  // the tool's next badge not earned yet (Far traveler after Cartographer); its last one once all are earned
  const mine = LAB_BADGES.filter((b) => b.href === tool.href);
  const badge = mine.find((b) => !status?.[b.id]?.earned) ?? mine[mine.length - 1];
  const s = badge ? status?.[badge.id] : undefined;
  const started = !!s && !s.earned && s.have > 0;
  const p = labPainting(tool.href);
  return (
    <li className="group relative grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 sm:block">
      {/* (the shadow on a box of its own: .lab-clip's mask would clip it) */}
      <span className="block self-start rounded-2xl shadow-sm transition-shadow duration-300 group-hover:shadow-lg group-focus-within:shadow-lg motion-reduce:transition-none">
      <span className="lab-clip relative block aspect-[4/3] overflow-hidden rounded-2xl bg-raised sm:aspect-[16/9]">
        {p ? (
          // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size
          <img src={p.src} alt="" width={LAB_IMG_W} height={LAB_IMG_H} loading="lazy" decoding="async" className="lab-zoom absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span aria-hidden className="absolute inset-0 bg-accent-soft" />
        )}
        {today && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-accent-ink shadow sm:left-2 sm:top-2 sm:px-2.5 sm:text-xs">Try today</span>
        )}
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
      </span>
      <div className="min-w-0 sm:pt-3">
        <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
          <Link href={tool.href} className="outline-none transition-colors after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-accent focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent motion-reduce:transition-none">
            {tool.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm">{tool.note}</p>
      </div>
    </li>
  );
}

/**
 * Next door, in the grid's spare place: Themes (not a lab tool; the reader's themes across the scriptures), headed like
 * a group, with a small cloud of real themes where a painting would be (my brother: "like next door themes. make
 * better"; hub d8512f88 "how can we incorporate themes better?").
 */
function NextDoor({ span }: { span: string }) {
  const tones = LAB_GROUPS.map((g) => (GROUP_COLOUR[g.id] ?? { c: "var(--accent)" }).c);
  const sizes = ["sm:text-xl", "sm:text-sm", "sm:text-base", "sm:text-lg", "sm:text-sm", "sm:text-lg", "sm:text-base", "sm:text-sm", "sm:text-base"];
  return (
    <section aria-labelledby="lab-nearby" className={span}>
      <div>
        <div className="flex items-center gap-3">
          <span aria-hidden className="block h-[30px] w-[30px] shrink-0 rounded-full border-2 border-dashed border-accent" />
          <h2 id="lab-nearby" className="min-w-0 font-serif text-xl font-semibold leading-tight text-ink md:text-2xl xl:text-xl">
            Next door
          </h2>
          <span aria-hidden className="h-px min-w-0 flex-1" style={{ background: "linear-gradient(to right, var(--accent), transparent)" }} />
        </div>
        <p className="mt-1.5 text-sm xl:min-h-[2.75rem]">Not a lab tool: one theme at a time, read across traditions.</p>
      </div>
      <Link href="/themes" className="group/n mt-5 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent sm:block">
        <span aria-hidden className="lab-cloud relative flex aspect-[4/3] flex-wrap content-center items-center justify-center gap-x-2 overflow-hidden rounded-2xl px-2 py-2 text-center shadow-sm transition-shadow duration-300 group-hover/n:shadow-lg sm:aspect-[16/9] sm:gap-x-3 sm:gap-y-1 sm:px-4 sm:py-3 motion-reduce:transition-none">
          {NEXT_DOOR_THEMES.map((t, i) => (
            <span key={t} className={`font-serif text-xs font-semibold leading-tight ${sizes[i % sizes.length]} ${i < 3 ? "" : "hidden sm:inline"}`} style={{ color: tones[i % tones.length] }}>
              {t}
            </span>
          ))}
        </span>
        <span className="block min-w-0 sm:pt-3">
          <span className="block font-serif text-xl font-semibold leading-snug text-ink group-hover/n:text-accent">Themes&nbsp;→</span>
          <span className="mt-1 block text-sm">Forgiveness, the flood, exile, mercy: over 60 themes, each with passages from many traditions side by side.</span>
        </span>
      </Link>
    </section>
  );
}
