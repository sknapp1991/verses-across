"use client";
/**
 * "New to this? Start here" (Dec 15): a quiet link that starts a short starter plan (lib/starter-plans.ts) and opens its
 * first reading; with more than one tradition to pick from (Everything) it opens a small chooser first. Also the
 * "Before you start" card: four or five plain tips, shown once on a starter plan's first day, and from the plan after.
 * Verses Across only (Library Across has no starter plans and never shows these).
 */
import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { DEFAULT_VERSIONS, readHref } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { SITE_SIDE } from "@/lib/site";
import { startPlan, getStartedPlans } from "@/lib/plans";
import { starterById, starterDays, startersFor, tipsDue, type Starter } from "@/lib/starter-plans";
import { toast } from "@/lib/ui-store";
import { CloseIcon } from "./icons";
import { tNow } from "@/i18n/use-t";

const versionsOf = (work: string) => getSettings().versions[work] ?? DEFAULT_VERSIONS[work] ?? [];
export const hrefOfFirst = (s: Starter) => readHref(starterDays(s)[0].refs[0], versionsOf(s.work));

/** Starts the plan (unless it already is) and says so; the link it sits on then opens Day 1. */
export function begin(s: Starter) {
  if (!getStartedPlans()[s.id]) {
    startPlan(s.id);
    toast(tNow("toast.started", { name: s.name }));
  }
}

/**
 * `trads`: the traditions the reader chose (none = everything). One starter fits: the link opens it at once; else a
 * small chooser lists them. `before`: runs first (Home's card saves the choice).
 */
export function StartHereLink({ trads, before, className = "" }: { trads: readonly string[]; before?: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (SITE_SIDE !== "scriptures") return null;
  const list = startersFor(trads);
  if (list.length === 1) {
    const s = list[0];
    return (
      <Link
        href={hrefOfFirst(s)}
        onClick={() => {
          before?.();
          begin(s);
        }}
        className={`inline-flex min-h-11 items-center text-sm font-medium text-accent-text underline-offset-2 hover:underline ${className}`}
      >
        New to this? Start here
      </Link>
    );
  }
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent-text underline-offset-2 hover:underline">
        New to this? Start here
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ul id={id} className="mt-1 space-y-1">
          {list.map((s) => (
            <li key={s.id}>
              <Link
                href={hrefOfFirst(s)}
                onClick={() => {
                  before?.();
                  begin(s);
                }}
                className="block rounded-xl border border-line bg-raised px-3 py-2 hover:border-faint"
              >
                <span className="block text-sm font-semibold text-ink">{s.name}</span>
                <span className="block text-xs text-muted">{s.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- "Before you start" ---------- */

const KEY = "va-starter-tips:v1"; // the starter plans whose card was dismissed (per device)
const subs = new Set<() => void>();
const subscribe = (l: () => void) => (subs.add(l), () => void subs.delete(l));
const readRaw = () => {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
const parse = (raw: string): string[] => {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};
function dismiss(planId: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set([...parse(readRaw()), planId])]));
  } catch {
    /* private mode: hidden until the next visit */
  }
  subs.forEach((l) => l());
}

const TipList = ({ tips }: { tips: readonly string[] }) => (
  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
    {tips.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

/** The card on Home's plan step: only on a starter plan's first day, once (✕ or "Got it" puts it away). */
export function BeforeYouStart({ planId, dayIndex }: { planId: string; dayIndex: number }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '["*"]'); // (hidden on the server, so it never flashes)
  const s = starterById(planId);
  if (!s || raw === '["*"]' || !tipsDue(planId, dayIndex, parse(raw))) return null;
  return (
    <section aria-label="Before you start" className="relative rounded-xl border border-line bg-raised py-2.5 pl-3 pr-12">
      <h3 className="text-sm font-semibold text-ink">Before you start</h3>
      <TipList tips={s.tips} />
      <button type="button" onClick={() => dismiss(planId)} className="mt-2 min-h-9 rounded-lg border border-line px-3 text-sm hover:border-faint">
        Got it
      </button>
      <button type="button" onClick={() => dismiss(planId)} aria-label="Hide this card" title="Hide" className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-faint hover:bg-panel hover:text-ink">
        <CloseIcon width={14} height={14} />
      </button>
    </section>
  );
}

/** The same tips, folded, inside a starter plan in the Plans panel (always there). */
export function TipsFold({ planId }: { planId: string }) {
  const s = starterById(planId);
  if (!s) return null;
  return (
    <details className="mt-1.5 rounded-lg bg-raised px-3 py-1.5">
      <summary className="min-h-9 cursor-pointer content-center text-sm font-medium text-ink">Before you start</summary>
      <TipList tips={s.tips} />
    </details>
  );
}
