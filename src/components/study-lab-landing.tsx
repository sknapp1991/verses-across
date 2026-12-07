"use client";
/**
 * The Study lab index (hub 3f0f602e, my brother: "good with all"; public since "lets make both landings new and
 * published for both"), rendered on the server (src/app/study-lab/page.tsx passes the published articles for the
 * Article badges); this device's progress (rings, earned badges, Continue) fills in after hydration. The whole
 * width on a desktop with the public tools grouped in a left rail (study-lab.ts LAB_GROUPS), a "Continue" strip (the
 * tool you were last in, and one to try today), cards that lift on hover with a "What's inside" line and a ring
 * for a badge you've started, and the badges in a button in the top bar (the full shelf, with any badges given to
 * you, folded at the bottom). Under 1024px the rail becomes a row of chips; phones keep one column.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { LAB_GROUPS, PUBLIC_LAB_PAGES } from "@/lib/study-lab";
import { LAB_BADGES, LAB_EVENT, labStatus, type LabStatus } from "@/lib/lab-badges";
import { readLabLast, useDayNumber } from "@/lib/landing-data";
import { ARTICLES_CROSS, crossLinksOn } from "@/lib/cross-links";
import { SITE_SIDE } from "@/lib/site";
import { LabTopBar } from "./lab-top-bar";
import { LabBadgesShelf } from "./lab-badges-shelf";
import { BadgesButton } from "./landing-badges";
import { LabLensArt } from "./landing-hero-art";
import { AccentEdge, CrossLink, LIVE_CARD, ProgressRing, RAIL_ITEM, railItemState, WhatsInside } from "./landing-bits";

type Tool = (typeof PUBLIC_LAB_PAGES)[number];
type Listed = { slug: string; volume: number; title?: string; series?: string; depths: Partial<Record<string, unknown>> };

const toolOf = (href: string) => PUBLIC_LAB_PAGES.find((p) => p.href === href);
const groupOf = (href: string) => LAB_GROUPS.find((g) => g.hrefs.indexOf(href) >= 0);

/** The published articles' slug, volume, depths, title and series: what the Article badges in the badges button count. */
export type ListedArticle = Listed;

export function StudyLabLanding({ articles }: { articles: Listed[] }) {
  const [group, setGroup] = useState("");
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

  // one tool to try today (changes daily; never the one you were last in)
  const others = PUBLIC_LAB_PAGES.filter((p) => p.href !== last?.href);
  const today = day === null ? undefined : others[day % others.length];
  const groups = group ? LAB_GROUPS.filter((g) => g.id === group) : LAB_GROUPS;

  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <LabTopBar extra={<BadgesButton articles={articles} first="lab" />} />
      <div className="mx-auto max-w-[88rem] px-4 pb-16 pt-6 leading-relaxed md:px-8">
        <header className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <LabLensArt className="h-20 w-40 shrink-0 text-faint sm:h-24 sm:w-48" />
          <div className="min-w-0 flex-1 basis-80 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Study lab</p>
            <h1 className="font-serif text-3xl font-semibold text-ink">Deeper ways in</h1>
            <p className="max-w-3xl">Tools for going further into the texts: maps and time, the original words, courses, echoes between the books, and a little play.</p>
            {/* the articles, next door (hub 21f5c6fa; Verses Across only) */}
            {crossLinksOn(SITE_SIDE) && (
              <div className="pt-1">
                <CrossLink href={ARTICLES_CROSS.href} name={ARTICLES_CROSS.name} line={ARTICLES_CROSS.line} />
              </div>
            )}
          </div>
        </header>

        {(last || today) && (
          <section aria-label="Continue" className="mt-6 grid gap-3 md:grid-cols-2">
            {last && <StripCard tool={last} kicker="Continue where you left off" mark="↻" />}
            {today && <StripCard tool={today} kicker="Try today" mark="✦" />}
          </section>
        )}

        <div className="mt-8 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[17rem_minmax(0,1fr)]">
          <nav aria-label="Tool groups" className="lg:sticky lg:top-[calc(var(--bar-h,3.3125rem)+1rem)] lg:self-start">
            <p className="mb-2 hidden text-xs font-semibold uppercase tracking-wide text-faint lg:block">Find a tool</p>
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
              <li className="shrink-0 lg:shrink">
                <button type="button" aria-pressed={group === ""} onClick={() => setGroup("")} className={`${RAIL_ITEM} ${railItemState(group === "")}`}>
                  <span className="font-medium">All tools</span>
                  <span className="ml-auto pl-2 text-xs text-faint tabular-nums">{PUBLIC_LAB_PAGES.length}</span>
                </button>
              </li>
              {LAB_GROUPS.map((g) => (
                <li key={g.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    aria-pressed={group === g.id}
                    onClick={() => setGroup(group === g.id ? "" : g.id)}
                    title={g.note}
                    className={`${RAIL_ITEM} ${railItemState(group === g.id)}`}
                  >
                    <span className="whitespace-nowrap lg:whitespace-normal">{g.name}</span>
                    <span className="ml-auto pl-2 text-xs text-faint tabular-nums">{g.hrefs.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-4 min-w-0 space-y-8 lg:mt-0">
            <p role="status" className="sr-only">
              {group ? `Showing ${groups[0]?.name ?? ""}` : ""}
            </p>
            {groups.map((g) => (
              <section key={g.id} aria-labelledby={`lab-group-${g.id}`} className="space-y-3">
                <div>
                  <h2 id={`lab-group-${g.id}`} className="font-serif text-xl font-semibold text-ink">
                    {g.name}
                  </h2>
                  <p className="text-sm">{g.note}</p>
                </div>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {g.hrefs.map((h) => {
                    const t = toolOf(h);
                    return t ? <ToolCard key={h} tool={t} status={status} /> : null;
                  })}
                </ul>
              </section>
            ))}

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
      </div>
    </main>
  );
}

function StripCard({ tool, kicker, mark }: { tool: Tool; kicker: string; mark: string }) {
  return (
    <Link href={tool.href} className={`${LIVE_CARD} flex items-center gap-4 p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent`}>
      <AccentEdge />
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xl text-accent">
        {mark}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-wide text-accent">{kicker}</span>
        <span className="block truncate font-serif text-lg font-semibold text-ink">{tool.title}</span>
        <span className="block truncate text-xs">{groupOf(tool.href)?.name}</span>
      </span>
    </Link>
  );
}

function ToolCard({ tool, status }: { tool: Tool; status: Record<string, LabStatus> | null }) {
  // the tool's next badge not earned yet (Far traveler after Cartographer); its last one once all are earned
  const mine = LAB_BADGES.filter((b) => b.href === tool.href);
  const badge = mine.find((b) => !status?.[b.id]?.earned) ?? mine[mine.length - 1];
  const s = badge ? status?.[badge.id] : undefined;
  const started = !!s && !s.earned && s.have > 0;
  return (
    <li className={`${LIVE_CARD} flex flex-col p-4`}>
      <AccentEdge />
      <div className="flex items-start gap-3">
        <p className="min-w-0 flex-1 font-serif text-lg font-semibold leading-snug text-ink">
          <Link href={tool.href} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">
            {tool.title}
          </Link>
        </p>
        {started && s && badge && <ProgressRing frac={s.have / s.need} label={`${badge.name} badge`} unit="done" />}
        {s?.earned && badge && (
          <span role="img" aria-label={`${badge.name} badge earned`} title={`${badge.name}: earned`} className="text-xl leading-none">
            {badge.icon}
          </span>
        )}
      </div>
      <p className="mt-1.5 line-clamp-2 text-sm">{tool.note}</p>
      <WhatsInside>
        <p>{tool.note}</p>
        {badge && (
          <p>
            <span className="font-semibold text-ink">
              Badge: <span aria-hidden>{badge.icon}</span> {badge.name}.{" "}
            </span>
            {badge.how}
            {s && !s.earned && s.need > 1 ? ` (${s.have} of ${s.need} so far)` : s?.earned ? " Earned." : ""}
          </p>
        )}
      </WhatsInside>
      <p className="mt-auto pt-1 text-sm font-medium text-accent">
        Open <span aria-hidden>→</span>
      </p>
    </li>
  );
}
