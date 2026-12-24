"use client";
/**
 * The Study lab index (hub 3f0f602e, my brother: "good with all"; public since "lets make both landings new and
 * published for both"), rendered on the server (src/app/study-lab/page.tsx passes the published articles for the
 * Article badges); this device's progress (rings, earned badges, Continue) fills in after hydration.
 *
 * The face lift (hub 67f64799: "let's give the Study lab landing page a face lift too, like articles"): a calm
 * one-line header; a big hero card with the tool's painting (the last public tool you used, "Continue"; on a first
 * visit Study paths, "Start here") and one to try today; every tool card with its painting (lab-paintings.ts); and the
 * four groups (study-lab.ts LAB_GROUPS) as stops on one footpath winding down the page, a cairn at each group, the path
 * passing each group's cards (LabTrailGrid; geometry in lab-trail.ts). Phones: the path runs down the left side.
 * The badges stay in a button in the top bar, with the full shelf (and any badges given to you) folded at the bottom.
 * Each card's "Try this" (Dec 23, docs/recs-study-lab-dec23.md #4, in place of a "What's inside" fold that repeated the
 * card's note): two links straight into a real example (study-lab.ts LAB_TRY), above the card's whole-card link.
 */
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { LAB_GROUPS, LAB_TRY, PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { LAB_BADGES, LAB_EVENT, labStatus, type LabStatus } from "@/lib/lab-badges";
import { readLabLast, useDayNumber } from "@/lib/landing-data";
import { ARTICLES_CROSS, crossLinksOn } from "@/lib/cross-links";
import { SITE_SIDE } from "@/lib/site";
import { LAB_IMG_H, LAB_IMG_W, labPainting } from "@/lib/lab-paintings";
import { footfallBatches, labTrail, type LabTrail, type TrailStop } from "@/lib/lab-trail";
import { LabTopBar } from "./lab-top-bar";
import { LabBadgesShelf } from "./lab-badges-shelf";
import { BadgesButton } from "./landing-badges";
import { AccentEdge, CrossLink, LIVE_CARD, ProgressRing } from "./landing-bits";

type Tool = (typeof PUBLIC_LAB_PAGES)[number];
type Listed = { slug: string; volume: number; title?: string; series?: string; depths: Partial<Record<string, unknown>> };

const toolOf = (href: string) => PUBLIC_LAB_PAGES.find((p) => p.href === href);
const groupOf = (href: string) => LAB_GROUPS.find((g) => g.hrefs.indexOf(href) >= 0);
/** A layout effect in the browser (before paint), a plain effect on the server (where it never runs). */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** The first visit's hero: the guided courses. */
const START = "/study-paths";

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

  return (
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted">
      <LabTopBar extra={<BadgesButton articles={articles} first="lab" />} />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 pt-6 leading-relaxed md:px-8">
        {/* one calm line: the name, what it is, and the articles next door */}
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-serif text-3xl font-semibold text-ink">Study lab</h1>
          <p className="min-w-0 flex-1 basis-72">Deeper ways into the texts: maps and time, the original words, courses, echoes between the books, and a little play.</p>
          {/* the articles, next door (hub 21f5c6fa; Verses Across only) */}
          {crossLinksOn(SITE_SIDE) && (
            <div className="shrink-0">
              <CrossLink href={ARTICLES_CROSS.href} name={ARTICLES_CROSS.name} line={ARTICLES_CROSS.line} />
            </div>
          )}
        </header>

        <Hero tool={hero} kicker={last ? "Continue where you left off" : "Start here"} today={today} first={!last} />

        {/* the stops on the trail, to jump to */}
        <nav aria-label="Tool groups" className="mt-8 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-faint">On this trail:</span>
          {LAB_GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#lab-group-${g.id}`}
              onClick={() => document.getElementById(`lab-group-${g.id}`)?.focus({ preventScroll: true })}
              title={g.note}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-panel px-3 text-ink outline-none transition hover:border-accent focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
            >
              {g.name}
              <span className="text-xs text-faint tabular-nums">{g.hrefs.length}</span>
            </a>
          ))}
        </nav>

        <LabTrailGrid status={status} />

        <div className="mt-10 space-y-6">
          <details className="group/shelf rounded-2xl border border-line bg-panel">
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
            <Link href="/" className="text-accent hover:underline">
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
      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
    />
  );
}

/** The big card on top: its painting, the kicker, title, note and group; and one tool to try today beside it. */
function Hero({ tool, kicker, today, first }: { tool: Tool; kicker: string; today?: Tool; first: boolean }) {
  return (
    <div className="mt-6 space-y-3">
      <section aria-labelledby="lab-hero" className={`${LIVE_CARD} grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]`}>
        <AccentEdge />
        <div className="relative aspect-[16/9] overflow-hidden bg-raised md:aspect-auto md:min-h-[20rem]">
          {/* (a new image for a new tool, never the old picture under the new title; high priority only for the
              server's default, Study paths) */}
          <Painting key={tool.href} href={tool.href} eager alt priority={first} />
        </div>
        <div className="flex flex-col justify-center gap-2 p-5 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-text">{kicker}</p>
          <h2 id="lab-hero" className="font-serif text-2xl font-semibold leading-tight text-ink md:text-3xl">
            <Link href={tool.href} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
              {tool.title}
            </Link>
          </h2>
          <p className="md:text-lg">{tool.note}</p>
          <p className="text-sm text-faint">{groupOf(tool.href)?.name}</p>
          <p className="pt-1 text-sm font-medium text-accent">
            Open <span aria-hidden>→</span>
          </p>
        </div>
      </section>
      {/* "Try today" is known only after hydration: its row is kept the same height before, so nothing below jumps */}
      <div className="min-h-[4.75rem]">
        {today && (
          <Link href={today.href} className={`${LIVE_CARD} flex items-center gap-4 p-3 outline-none focus-visible:ring-2 focus-visible:ring-accent`}>
            <AccentEdge />
            <span aria-hidden className="relative block h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-raised">
              <Painting href={today.href} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold uppercase tracking-wide text-accent-text">Try today</span>
              <span className="block truncate font-serif text-lg font-semibold text-ink">{today.title}</span>
            </span>
            <span aria-hidden className="ml-auto pr-2 text-accent">
              →
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}

/** A small cairn of three stones (the Study paths' waymark, a little taller), with a sprig of green on top. */
function Cairn() {
  return (
    <svg viewBox="-22 -30 44 44" width="44" height="44" aria-hidden focusable="false" className="overflow-visible">
      <g style={{ fill: "var(--trail-cairn)", stroke: "var(--trail-stone-edge)", strokeWidth: 1.3 }}>
        <ellipse cx={0} cy={6} rx={17} ry={7.5} />
        <ellipse cx={-1} cy={-6} rx={12.5} ry={6.2} />
        <ellipse cx={1.5} cy={-16} rx={8} ry={5} />
      </g>
      <path d="M1.5 -20 Q0 -27 -4 -28 M1.5 -21 Q4 -27 8 -26" style={{ fill: "none", stroke: "var(--vine)", strokeWidth: 1.6, strokeLinecap: "round" }} />
    </svg>
  );
}

/**
 * The four groups as stops on one footpath. Each group: its cairn in the side lane (left, then right, … from 640px;
 * always left on a phone), its name and note beside it, and its cards (odd groups fill from the right, so the path
 * meets them where it arrives). The path is drawn behind, once the page is measured, and walks in when it comes into
 * view (at once with reduced motion). It is decoration (aria-hidden): the groups are headed sections of links.
 */
function LabTrailGrid({ status }: { status: Record<string, LabStatus> | null }) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [trail, setTrail] = useState<LabTrail | null>(null);
  const [walk, setWalk] = useState<"wait" | "go" | "done">("wait");
  const glow = `lab-lamp-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;

  useEffect(() => {
    const box = wrap.current;
    if (!box) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const base = box.getBoundingClientRect();
        const cs = window.getComputedStyle(box);
        const padL = parseFloat(cs.paddingLeft) || 0;
        const padR = parseFloat(cs.paddingRight) || 0;
        const stops: TrailStop[] = Array.from(box.querySelectorAll<HTMLElement>("[data-stop]")).map((sec) => {
          const c = sec.querySelector("[data-cairn]")?.getBoundingClientRect();
          const cairn = c ? { x: c.left - base.left + c.width / 2, y: c.top - base.top + c.height / 2 } : { x: padL / 2, y: sec.getBoundingClientRect().top - base.top };
          const cards = Array.from(sec.querySelectorAll<HTMLElement>("li[data-card]")).map((li) => {
            const r = li.getBoundingClientRect();
            const p = li.querySelector("[data-cover]")?.getBoundingClientRect();
            return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height, ay: p ? p.top - r.top + p.height / 2 : r.height * 0.3 };
          });
          return { cairn, cards };
        });
        const t = labTrail(stops, { left: padL / 2, right: base.width - padR / 2 }, 0, base.height - 8, padR < 4 ? true : undefined);
        setTrail((prev) => (prev && t && prev.d === t.d ? prev : t));
      });
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(box);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // walk in once, when it comes into view; at once with reduced motion, on one column (a phone) or without the APIs
  useEffect(() => {
    if (!trail || walk !== "wait") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || trail.oneColumn || typeof IntersectionObserver === "undefined" || !svg.current || typeof svg.current.animate !== "function") {
      setWalk("done");
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          setWalk("go");
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, [trail, walk]);
  // (before paint: the frame that shows the trail already has it hidden at its start, no full-trail flash)
  useBeforePaint(() => {
    const el = svg.current;
    if (walk !== "go" || !el) return;
    const D = 2400;
    const paths = Array.from(el.querySelectorAll<SVGPathElement>("[data-path]"));
    const anims: Animation[] = [];
    for (const p of paths) {
      const len = Math.ceil(p.getTotalLength());
      p.style.strokeDasharray = `${len} ${len}`;
      anims.push(p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: D, easing: "ease-in-out", fill: "backwards" }));
    }
    el.querySelectorAll<SVGElement>("[data-at]").forEach((g) => {
      const at = Number(g.dataset.at) || 0;
      anims.push(g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: at * D * 0.95, easing: "ease-out", fill: "backwards" }));
    });
    const t = window.setTimeout(() => setWalk("done"), D + 500);
    return () => {
      window.clearTimeout(t);
      for (const a of anims) a.cancel();
      for (const p of paths) p.style.strokeDasharray = "";
    };
    // (the trail redrawn mid-walk, after a resize: walk again with the new length)
  }, [walk, trail]);

  return (
    <div ref={wrap} className="relative mt-6 pl-10 sm:px-14">
      {trail && (
        <svg ref={svg} aria-hidden focusable="false" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" style={walk === "wait" ? { visibility: "hidden" } : undefined}>
          <defs>
            <radialGradient id={glow}>
              <stop offset="0%" style={{ stopColor: "var(--trail-glow)", stopOpacity: 0.55 }} />
              <stop offset="100%" style={{ stopColor: "var(--trail-glow)", stopOpacity: 0 }} />
            </radialGradient>
          </defs>
          {/* worn earth: a wide soft band, a firmer middle, and a dusty edge */}
          <g style={{ fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }}>
            <path data-path d={trail.d} style={{ stroke: "var(--trail-earth)", strokeWidth: 22, strokeOpacity: 0.55 }} />
            <path data-path d={trail.d} style={{ stroke: "var(--trail-earth)", strokeWidth: 12 }} />
            {/* (its own dashes: not one of the walked paths, it fades in at the end) */}
            <path data-at={0.9} d={trail.d} style={{ stroke: "var(--trail-dust)", strokeWidth: 1.2, strokeOpacity: 0.5, strokeDasharray: "2 9" }} />
          </g>
          <g style={{ fill: "var(--trail-dust)", fillOpacity: 0.75 }}>
            {/* in about twelve batches along the way: one fade each in the walk-in */}
            {footfallBatches(trail.footfalls, 12).map((b) => (
              <g key={b.at} data-at={b.at}>
                {b.items.map((f, i) => (
                  <ellipse key={i} cx={f.x} cy={f.y} rx={3} ry={1.8} transform={`rotate(${f.a} ${f.x} ${f.y})`} />
                ))}
              </g>
            ))}
          </g>
          {/* the lamp at the end of the path ("a light unto my path") */}
          <g data-at={1} transform={`translate(${trail.end.x} ${trail.end.y - 10})`}>
            <circle r={16} fill={`url(#${glow})`} />
            <path d="M-4 -9 A4 4 0 0 1 4 -9" style={{ fill: "none", stroke: "var(--trail-lit-edge)", strokeWidth: 1.4 }} />
            <path d="M-5 -6 H5 L4 -8 H-4 Z" style={{ fill: "var(--trail-lit-edge)" }} />
            <path d="M-5 -6 H5 V5 Q0 8 -5 5 Z" style={{ fill: "var(--trail-lit)", stroke: "var(--trail-lit-edge)", strokeWidth: 1.2 }} />
            <ellipse cx={0} cy={0} rx={1.8} ry={3.2} fill="#fff6d2" />
          </g>
        </svg>
      )}
      <div className="relative space-y-16 pb-10">
        {LAB_GROUPS.map((g, gi) => {
          const right = gi % 2 === 1;
          return (
            <section key={g.id} id={`lab-group-${g.id}`} data-stop tabIndex={-1} aria-labelledby={`lab-group-${g.id}-name`} className="scroll-mt-24 space-y-4 outline-none">
              <div className={`relative ${right ? "sm:text-right" : ""}`}>
                <span data-cairn className={`absolute top-1/2 flex w-10 -translate-y-1/2 justify-center -left-10 sm:w-14 ${right ? "sm:left-auto sm:-right-14" : "sm:-left-14"}`}>
                  <Cairn />
                </span>
                <h2 id={`lab-group-${g.id}-name`} className="font-serif text-xl font-semibold text-ink">
                  {g.name}
                </h2>
                <p className="text-sm">{g.note}</p>
              </div>
              {/* (odd groups sit to the right from 640px, where the path comes in; the HTML order is the order you see) */}
              <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {g.hrefs.map((h, i) => {
                  const t = toolOf(h);
                  return t ? <ToolCard key={h} tool={t} status={status} start={i === 0 && right ? rightStart(g.hrefs.length) : ""} /> : null;
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Where a right-hand group's first card starts so the row ends at the right: with 1 card, the last column (2 or 3);
 * with 2 of 3, the middle. (Literal classes, for Tailwind.)
 */
function rightStart(n: number) {
  if (n === 1) return "sm:col-start-2 lg:col-start-3";
  if (n === 2) return "lg:col-start-2";
  return "";
}

/** Two real examples, each opening the tool on it (above the whole-card link, so each can be tapped on its own). */
function TryThis({ tool }: { tool: Tool }) {
  const examples = LAB_TRY[tool.href] ?? [];
  if (!examples.length) return null;
  return (
    <div className="relative z-10 mt-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Try this</p>
      <ul>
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

function ToolCard({ tool, status, start = "" }: { tool: Tool; status: Record<string, LabStatus> | null; start?: string }) {
  // the tool's next badge not earned yet (Far traveler after Cartographer); its last one once all are earned
  const mine = LAB_BADGES.filter((b) => b.href === tool.href);
  const badge = mine.find((b) => !status?.[b.id]?.earned) ?? mine[mine.length - 1];
  const s = badge ? status?.[badge.id] : undefined;
  const started = !!s && !s.earned && s.have > 0;
  return (
    <li data-card className={`${LIVE_CARD} flex flex-col ${start}`}>
      <AccentEdge />
      <span data-cover className="relative block aspect-[16/9] overflow-hidden border-b border-line bg-raised">
        <Painting href={tool.href} />
        {started && s && badge && (
          <span className="absolute right-2 top-2">
            <ProgressRing frac={s.have / s.need} label={`${badge.name} badge`} unit="done" />
          </span>
        )}
        {s?.earned && badge && (
          <span role="img" aria-label={`${badge.name} badge earned`} title={`${badge.name}: earned`} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-panel text-xl leading-none shadow-sm">
            {badge.icon}
          </span>
        )}
      </span>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-serif text-lg font-semibold leading-snug text-ink">
          <Link href={tool.href} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
            {tool.title}
          </Link>
        </p>
        <p className="mt-1.5 line-clamp-2 text-sm">{tool.note}</p>
        <TryThis tool={tool} />
        <p className="mt-auto pt-1 text-sm font-medium text-accent">
          Open <span aria-hidden>→</span>
        </p>
      </div>
    </li>
  );
}
