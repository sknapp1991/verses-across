"use client";
/**
 * The badges button in the new landing pages' top bar (hub 3f0f602e): a trophy and "earned/all" (the
 * Articles' and the Study lab's), opening a panel with what's next, then each set, the page's own first.
 * Article badges: article-badge-rules.ts; lab badges: lab-badges.ts. Both kept on this device and synced together.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BarPopup } from "./article-top-bar";
import { TrophyIcon } from "./icons";
import { ARTICLE_BADGES, type BadgeProgress } from "@/lib/article-badge-rules";
import { LAB_BADGES, LAB_EVENT, labStatus, type LabStatus } from "@/lib/lab-badges";
import { useArticleBadges, useEarned } from "@/lib/landing-data";

type Listed = { slug: string; volume: number; title?: string; series?: string; depths: Partial<Record<string, unknown>> };
type Row = { id: string; name: string; icon: string; how: string; href: string; earned: boolean; since?: string; have: number; need: number; set: "articles" | "lab" };

function useLabStatus(): Record<string, LabStatus> | null {
  const [s, setS] = useState<Record<string, LabStatus> | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => void labStatus().then((x) => live && setS(x), () => live && setS({}));
    load();
    window.addEventListener(LAB_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(LAB_EVENT, load);
    };
  }, []);
  return s;
}

const dayLabel = (d?: string) => {
  if (!d) return "";
  const t = Date.parse(`${d}T12:00:00`);
  return isNaN(t) ? "" : new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

function BadgeRow({ b, onGo }: { b: Row; onGo: () => void }) {
  return (
    <li>
      <Link
        href={b.href}
        onClick={onGo}
        className={`flex min-h-11 items-start gap-3 rounded-lg border p-2.5 outline-none focus-visible:ring-2 focus-visible:ring-accent ${b.earned ? "border-accent bg-accent-soft" : "border-line bg-paper hover:bg-raised"}`}
      >
        <span aria-hidden className={`text-xl leading-none ${b.earned ? "" : "opacity-50 grayscale"}`}>
          {b.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-semibold ${b.earned ? "text-ink" : "text-muted"}`}>
            {b.name}
            {b.earned && <span className="sr-only"> (earned)</span>}
          </span>
          <span className="block text-xs text-muted">{b.earned && b.since ? `Earned ${dayLabel(b.since)}` : b.how}</span>
          {!b.earned && b.need > 1 && (
            <span className="mt-1 flex items-center gap-2 text-[11px] text-faint">
              <span aria-hidden className="h-1 w-16 overflow-hidden rounded-full bg-line">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((b.have / b.need) * 100)}%` }} />
              </span>
              {b.have} of {b.need}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

/** The trophy button and its panel. `first`: which set this page shows first. */
export function BadgesButton({ articles, first }: { articles: Listed[]; first: "articles" | "lab" }) {
  const art = useArticleBadges(articles);
  const lab = useLabStatus();
  const earned = useEarned();
  const rows = useMemo(() => {
    const a: Row[] = ARTICLE_BADGES.map((b) => {
      const p: BadgeProgress = art?.[b.id] ?? { have: 0, need: 1 };
      const on = !!earned[b.id] || p.have >= p.need;
      return { ...b, set: "articles", earned: on, since: earned[b.id], have: Math.min(p.have, p.need), need: p.need };
    });
    const l: Row[] = LAB_BADGES.map((b) => {
      const s = lab?.[b.id];
      return { ...b, set: "lab", earned: !!s?.earned, since: s?.since, have: s?.have ?? 0, need: s?.need ?? 1 };
    });
    return { a, l };
  }, [art, lab, earned]);
  const all = [...rows.a, ...rows.l];
  const count = all.filter((r) => r.earned).length;
  const ready = !!art && !!lab;
  // what's next: the two closest to done that are started, else the first two not earned on this page's set
  const open = all.filter((r) => !r.earned);
  const started = open.filter((r) => r.have > 0).sort((x, y) => y.have / y.need - x.have / x.need);
  const next = (started.length ? started : open.filter((r) => r.set === first)).slice(0, 2);
  const sets = first === "articles" ? (["articles", "lab"] as const) : (["lab", "articles"] as const);
  return (
    <BarPopup
      id="landing-badges"
      label={ready ? `Your badges: ${count} of ${all.length} earned` : "Your badges"}
      title="Your badges"
      wide
      pill
      icon={
        <>
          <TrophyIcon width={18} height={18} />
          <span className="text-sm font-medium tabular-nums">{ready ? `${count}/${all.length}` : "…"}</span>
        </>
      }
    >
      {(close) => (
        <div className="space-y-4">
          <p className="font-serif text-lg font-semibold">
            Your badges{" "}
            {ready && (
              <span className="text-sm font-normal text-faint">
                {count} of {all.length}
              </span>
            )}
          </p>
          {next.length > 0 && (
            <section aria-label="What's next" className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-faint">What&rsquo;s next</p>
              <ul className="space-y-1.5">
                {next.map((b) => (
                  <BadgeRow key={`next-${b.id}`} b={b} onGo={close} />
                ))}
              </ul>
            </section>
          )}
          {sets.map((set) => {
            const list = set === "articles" ? rows.a : rows.l;
            const n = list.filter((r) => r.earned).length;
            return (
              <section key={set} aria-label={set === "articles" ? "Article badges" : "Study lab badges"} className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-faint">
                  {set === "articles" ? "Articles" : "Study lab"} · {n} of {list.length}
                </p>
                <ul className="space-y-1.5">
                  {list.map((b) => (
                    <BadgeRow key={b.id} b={b} onGo={close} />
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="text-xs text-muted">Kept on this device, and on your other devices if you use a sync code.</p>
        </div>
      )}
    </BarPopup>
  );
}
