"use client";
/**
 * A plant's short lesson (my brother, hub 1f114941: "add flora to the path. if clicked, it can be a mini pop up lesson
 * about ancient plants relative to the path"): opened from a plant on the trail or from the overview's "Along the
 * way". A small card beside the trail on a desktop, a sheet at the foot of the screen on a phone. Not modal: the page
 * stays usable; Escape, the close button or a click elsewhere closes it, and focus goes back to the plant.
 * The lessons are data/study-paths/flora.json, resolved on the server (study-paths.ts resolvedFlora).
 */
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import type { ResolvedPlant } from "@/lib/study-paths";
import { PlantArt } from "./trail-art";

/** The plant's drawing on its own, as a small picture (decoration). */
export function PlantIcon({ id, size = 28 }: { id: string; size?: number }) {
  return (
    <svg aria-hidden focusable="false" viewBox="-14 -30 28 32" width={size} height={size * (32 / 28)} className="shrink-0">
      <PlantArt id={id} x={0} y={0} />
    </svg>
  );
}

export function FloraLesson({ plant, onClose, from }: { plant: ResolvedPlant; onClose: (refocus: boolean) => void; from: HTMLElement | null }) {
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  // (beside the trail's column on a desktop: --trail-col, set on the page by study-paths.tsx)

  useEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [plant.id]);

  // Escape (with focus in the lesson or on the trail, not while typing in a day's notes), or a click or tap outside
  // the card (not a touch that starts a scroll; not the plant that opened it: that one toggles)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const a = document.activeElement;
      const here = !a || a === document.body || box.current?.contains(a) || !!a.closest("[data-trail], [data-trail-plants]");
      if (e.key === "Escape" && here) {
        e.preventDefault();
        onClose(true);
      }
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!t || box.current?.contains(t) || from?.contains(t)) return;
      onClose(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onDown);
    };
  }, [onClose, from]);

  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-no-swipe
      className="fixed inset-x-0 bottom-0 z-40 max-h-[70vh] overflow-y-auto rounded-t-2xl border border-line bg-raised px-5 pt-4 pb-[calc(1.5rem_+_env(safe-area-inset-bottom))] shadow-2xl lg:inset-x-auto lg:bottom-6 lg:left-[calc(var(--trail-col)_+_1rem)] lg:w-[24rem] lg:rounded-2xl lg:pb-5"
    >
      <div className="flex items-start gap-3">
        <PlantIcon id={plant.id} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.15em]" style={{ color: "var(--trail-ink)" }}>
            Along the way
          </p>
          <h2 id={titleId} ref={head} tabIndex={-1} className="font-serif text-xl font-semibold leading-tight text-ink outline-none">
            {plant.name}
          </h2>
          <p className="text-xs italic text-muted">{plant.names}</p>
        </div>
        <button
          type="button"
          onClick={() => onClose(true)}
          aria-label="Close the lesson"
          className="-mt-1 -mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl text-muted hover:bg-panel hover:text-ink"
        >
          ×
        </button>
      </div>
      <p className="mt-3 leading-relaxed text-ink">{plant.lesson}</p>
      {plant.why && (
        <p className="mt-3 rounded-lg bg-panel px-3 py-2 text-sm leading-snug text-muted">
          <span className="font-semibold text-ink">On this path: </span>
          {plant.why}
        </p>
      )}
      {plant.refs.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold text-ink">Read</p>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {plant.refs.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="inline-flex min-h-9 items-center text-sm text-accent underline-offset-2 hover:underline">
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
