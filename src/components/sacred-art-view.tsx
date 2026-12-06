"use client";
/**
 * Sacred art across the ages (private lab, my brother, hub b085989b: "deep dive each subject for historical analysis
 * of art ... preview the art on our site without leaving ... maybe a museum tour over time"): about fifty works from
 * the catacombs to 1900 across seven traditions, filtered by era and tradition; the same story by many hands; and a
 * guided walk. Pictures come from Wikimedia Commons (Public domain or CC0 only, checked by
 * scripts/build-sacred-commons.mts) and load only when asked for; the viewer zooms with pinch, drag, wheel, buttons
 * and keys. Data: src/lib/sacred-art.ts. Loaded only behind the founder gate (founder-gate.tsx).
 * Old Safari safe: Pointer Events, no newer APIs.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ART_ERAS, STORIES, TOUR, TRADITIONS, WORKS, textParts, workById, type ArtEra, type ArtTradition, type TextRef, type Work } from "@/lib/sacred-art";
import { COMMONS } from "@/lib/sacred-commons";
import { SACRED_MUSIC_PATH } from "@/lib/private-lab";
import { useMediaQuery } from "@/lib/settings";
import { LabTopBar } from "./lab-top-bar";
import { foundRef, RefLink, RefText } from "./ref-link";

const TRAD_NAME = new Map<string, string>(TRADITIONS.map((t) => [t.id, t.name]));
const ERA_NAME = new Map<string, string>(ART_ERAS.map((e) => [e.id, e.name]));
/** Only works whose picture passed the licence check. */
const SHOWN = WORKS.filter((w) => !!COMMONS[w.file]).sort((a, b) => a.year - b.year);

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- the magnifier ---------------- */

/**
 * Hover zoom (my brother, hub b085989b): with a mouse over a loaded picture, a round lens follows the cursor and shows
 * that spot at 2.5x. It draws the picture already on screen as its background (no new download), never takes a
 * click or a drag (pointer-events: none), and stays off on touch screens. Static, so nothing to slow for reduced motion.
 */
const LENS = 180;
const LENS_ZOOM = 2.5;
type LensAt = { x: number; y: number; src: string; bw: number; bh: number; bx: number; by: number };

/** Where the lens goes for this pointer, or null (not a mouse, not loaded, or off the picture's drawn area). */
function lensAt(e: ReactPointerEvent<HTMLImageElement>): LensAt | null {
  const img = e.currentTarget;
  if (e.pointerType !== "mouse" || e.buttons || !img.complete || !img.naturalWidth || !img.naturalHeight) return null;
  const r = img.getBoundingClientRect();
  // object-fit: contain: the picture is drawn centred inside the element's box
  const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const cw = img.naturalWidth * k;
  const ch = img.naturalHeight * k;
  const px = e.clientX - r.left - (r.width - cw) / 2;
  const py = e.clientY - r.top - (r.height - ch) / 2;
  if (px < 0 || py < 0 || px > cw || py > ch) return null;
  return { x: e.clientX, y: e.clientY, src: img.currentSrc || img.src, bw: cw * LENS_ZOOM, bh: ch * LENS_ZOOM, bx: LENS / 2 - px * LENS_ZOOM, by: LENS / 2 - py * LENS_ZOOM };
}

/**
 * The lens's pointer handlers for an <img>, and the lens itself (drawn into the body, above the viewer). `picture`:
 * when it changes (the viewer's next picture) the lens goes until the mouse moves again.
 */
function useLens(enabled = true, picture = "") {
  const mouse = useMediaQuery("(hover: hover) and (pointer: fine)", false);
  const [at, setAt] = useState<LensAt | null>(null);
  const [of, setOf] = useState(picture);
  if (of !== picture) {
    setOf(picture);
    setAt(null);
  }
  const on = mouse && enabled;
  const handlers = {
    onPointerMove: (e: ReactPointerEvent<HTMLImageElement>) => setAt(on ? lensAt(e) : null),
    onPointerLeave: () => setAt(null),
    onPointerDown: () => setAt(null),
  };
  const lens =
    on && at
      ? createPortal(
          <div
            aria-hidden
            className="pointer-events-none fixed z-[70] overflow-hidden rounded-full border-2 border-line bg-paper shadow-2xl"
            style={{ left: at.x - LENS / 2, top: at.y - LENS / 2, width: LENS, height: LENS }}
          >
            {/* the same picture, same address and no-referrer as the one on screen, so the browser reuses it */}
            {/* eslint-disable-next-line @next/next/no-img-element -- a public-domain picture served by Wikimedia Commons */}
            <img
              src={at.src}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute max-w-none select-none"
              style={{ left: at.bx, top: at.by, width: at.bw, height: at.bh }}
            />
          </div>,
          document.body,
        )
      : null;
  return { handlers, lens };
}

/* ---------------- small pieces ---------------- */

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

/** The text a work shows: hover (or tap on a phone) shows the passage in a card; click opens it in the reader. */
function TextLink({ r, className = "text-accent hover:underline" }: { r: TextRef; className?: string }) {
  return <RefLink r={foundRef(textParts(r), r.l)} className={className} />;
}

function Chip({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      className={
        on
          ? "min-h-11 rounded-full border border-accent bg-accent px-3 text-sm text-accent-ink"
          : "min-h-11 rounded-full border border-line bg-panel px-3 text-sm text-ink hover:bg-raised"
      }
    >
      {children}
    </button>
  );
}

/** The picture, or a button to load it (nothing is fetched from Commons until it is shown). */
function Picture({ w, shown, onShow, onOpen, tall }: { w: Work; shown: boolean; onShow: () => void; onOpen: () => void; tall?: boolean }) {
  const f = COMMONS[w.file];
  const [failed, setFailed] = useState(false);
  const { handlers: lensHandlers, lens } = useLens();
  if (!f) return null;
  const ratio = f.w && f.h ? Math.min(Math.max(f.h / f.w, 0.5), 1.6) : 0.75;
  const box = tall ? "max-h-[60vh]" : "";
  if (!shown)
    return (
      <button
        type="button"
        onClick={onShow}
        className="flex w-full items-center justify-center rounded-xl border border-dashed border-line bg-raised px-3 text-center text-sm text-muted hover:text-ink"
        style={{ aspectRatio: `${1 / ratio}`, minHeight: 88 }}
        aria-label={`Show the picture of ${w.title} (loads from Wikimedia Commons)`}
      >
        <span>
          <span aria-hidden className="mb-1 block text-2xl text-accent">
            ▣
          </span>
          Show picture
          <span className="block text-xs text-faint">loads from Wikimedia Commons</span>
        </span>
      </button>
    );
  if (failed) return <p className="rounded-xl bg-raised p-3 text-xs text-faint">The picture couldn&rsquo;t be loaded from Wikimedia Commons.</p>;
  return (
    <button type="button" onClick={onOpen} className="group block w-full overflow-hidden rounded-xl bg-raised" aria-label={`Open ${w.title} in the viewer`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a public-domain picture served by Wikimedia Commons */}
      <img
        src={f.thumb ?? f.full}
        alt={`${w.title}, ${w.artist}`}
        width={f.w}
        height={f.h}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        {...lensHandlers}
        className={`mx-auto block h-auto w-full object-contain transition-opacity group-hover:opacity-90 motion-reduce:transition-none ${box}`}
        style={{ aspectRatio: `${f.w} / ${f.h}` }}
      />
      {lens}
    </button>
  );
}

function Credit({ w }: { w: Work }) {
  const f = COMMONS[w.file];
  if (!f) return null;
  return (
    <p className="text-xs text-faint">
      {w.pictureNote && <span className="block">{w.pictureNote}</span>}
      Picture: {f.credit} · {f.licence} ·{" "}
      <a href={f.page} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
        Wikimedia Commons ↗
      </a>
    </p>
  );
}

function Facts({ w }: { w: Work }) {
  return (
    <>
      <p className="text-sm text-muted">
        <span className="font-semibold text-ink">{w.artist}</span> · {w.date}
      </p>
      <p className="text-xs text-faint">
        {TRAD_NAME.get(w.tradition)} · {w.kind} · Made in {w.made} · Now: {w.now}
      </p>
      <p className="text-sm">
        <span className="text-faint">Shows: </span>
        {w.text ? <TextLink r={w.text} /> : <span className="text-muted">{w.textNote}</span>}
      </p>
    </>
  );
}

function LookFor({ w }: { w: Work }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">Look for</h4>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
        {w.look.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- the viewer ---------------- */

type View = { s: number; x: number; y: number };
const MIN = 1;
const MAX = 6;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Viewer({ list, index, onIndex, onClose }: { list: Work[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const w = list[index];
  const f = COMMONS[w.file];
  const [view, setView] = useState<View>({ s: 1, x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  // the hover lens, only while the picture is at its fitted size (zoomed in, the picture itself is the zoom)
  const src = f ? (f.large ?? f.thumb ?? f.full) : "";
  const { handlers: lensHandlers, lens } = useLens(view.s <= 1, src);
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  const [showInfo, setShowInfo] = useState(true);
  const [gesture, setGesture] = useState(false);

  // focus the close button on open and give focus back on close
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    return () => {
      if (before && before.focus) before.focus();
    };
  }, []);

  const zoomAt = useCallback((factor: number, cx = 0, cy = 0) => {
    setView((v) => {
      const s = clamp(v.s * factor, MIN, MAX);
      const k = s / v.s;
      // keep the point under (cx, cy) (relative to the stage centre) where it is
      const x = s === 1 ? 0 : cx - (cx - v.x) * k;
      const y = s === 1 ? 0 : cy - (cy - v.y) * k;
      return { s, x, y };
    });
  }, []);

  // the wheel zooms (needs a non-passive listener to stop the page scrolling)
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const go = (d: number) => {
    setView({ s: 1, x: 0, y: 0 });
    setLoaded(false);
    setBroken(false);
    onIndex((index + d + list.length) % list.length);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const panning = viewRef.current.s > 1;
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "+" || e.key === "=") zoomAt(1.4);
    else if (e.key === "-" || e.key === "_") zoomAt(1 / 1.4);
    else if (e.key === "0") setView({ s: 1, x: 0, y: 0 });
    else if (e.key === "ArrowLeft") {
      if (panning) setView((v) => ({ ...v, x: v.x + 60 }));
      else go(-1);
    } else if (e.key === "ArrowRight") {
      if (panning) setView((v) => ({ ...v, x: v.x - 60 }));
      else go(1);
    }
    else if (e.key === "ArrowUp" && panning) setView((v) => ({ ...v, y: v.y + 60 }));
    else if (e.key === "ArrowDown" && panning) setView((v) => ({ ...v, y: v.y - 60 }));
    else if (e.key === "Tab") {
      // keep focus inside the dialog
      const root = e.currentTarget as HTMLElement;
      const items = Array.from(root.querySelectorAll<HTMLElement>("button, a[href]")).filter((el) => !el.hasAttribute("disabled"));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    } else return;
    e.preventDefault();
  };

  const onDown = (e: React.PointerEvent) => {
    // The ‹ › buttons sit on the stage: capturing their pointer sent the click to the stage, so they never worked.
    if ((e.target as HTMLElement).closest("button, a")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    swipe.current = pointers.current.size === 0 ? { x: e.clientX, y: e.clientY } : null;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setGesture(true);
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: viewRef.current.s };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = Array.from(pointers.current.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const r = stage.current!.getBoundingClientRect();
      const cx = (a.x + b.x) / 2 - r.left - r.width / 2;
      const cy = (a.y + b.y) / 2 - r.top - r.height / 2;
      const target = clamp((pinch.current.s * d) / pinch.current.d, MIN, MAX);
      zoomAt(target / viewRef.current.s, cx, cy);
    } else if (viewRef.current.s > 1) {
      setView((v) => ({ ...v, x: v.x + now.x - prev.x, y: v.y + now.y - prev.y }));
    }
  };
  const onUp = (e: React.PointerEvent) => {
    // A swipe at the fitted size (one finger or the mouse, mostly sideways): the next or previous picture.
    const start = swipe.current;
    if (start && e.type === "pointerup" && pointers.current.size === 1 && viewRef.current.s <= 1) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }
    if (pointers.current.size > 1) swipe.current = null;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) setGesture(false);
  };

  if (!f) return null;
  return (
    <div
      role="dialog"
      tabIndex={-1}
      aria-modal="true"
      aria-label={`${w.title}: picture viewer`}
      onKeyDown={onKey}
      className="fixed inset-0 z-50 flex flex-col bg-black/90 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-white"
    >
      <div className="flex items-center gap-1 px-2 py-1">
        <p className="min-w-0 flex-1 truncate px-2 text-sm">
          {w.title} <span className="text-white/60">· {index + 1} of {list.length}</span>
        </p>
        <button type="button" onClick={() => zoomAt(1 / 1.4)} aria-label="Zoom out" className="min-h-11 min-w-11 rounded-lg text-xl hover:bg-white/10">
          −
        </button>
        <button type="button" onClick={() => setView({ s: 1, x: 0, y: 0 })} aria-label="Fit the picture" className="min-h-11 min-w-11 rounded-lg text-sm hover:bg-white/10">
          {Math.round(view.s * 100)}%
        </button>
        <button type="button" onClick={() => zoomAt(1.4)} aria-label="Zoom in" className="min-h-11 min-w-11 rounded-lg text-xl hover:bg-white/10">
          +
        </button>
        <button type="button" onClick={() => setShowInfo((v) => !v)} aria-pressed={showInfo} aria-label="Show the notes" className="min-h-11 min-w-11 rounded-lg text-sm hover:bg-white/10">
          ⓘ
        </button>
        <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close the viewer" className="min-h-11 min-w-11 rounded-lg text-xl hover:bg-white/10">
          ✕
        </button>
      </div>
      <div
        ref={stage}
        className="relative min-h-0 flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        style={{ touchAction: "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => {
          const r = stage.current!.getBoundingClientRect();
          if (viewRef.current.s > 1) setView({ s: 1, x: 0, y: 0 });
          else zoomAt(2.5, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
        }}
      >
        {!loaded && !broken && <p className="absolute inset-0 flex items-center justify-center text-sm text-white/70">Loading from Wikimedia Commons…</p>}
        {broken && (
          <p className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm text-white/80">
            Couldn&rsquo;t load the picture.
            <a href={f.page} target="_blank" rel="noopener noreferrer" className="underline">
              See it on Wikimedia Commons ↗
            </a>
          </p>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element -- a public-domain picture served by Wikimedia Commons */}
        <img
          key={src}
          src={src}
          alt={`${w.title}, ${w.artist}`}
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setBroken(true)}
          {...lensHandlers}
          className="absolute inset-0 m-auto max-h-full max-w-full select-none object-contain"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
            transition: gesture || reducedMotion() ? "none" : "transform 120ms ease-out",
          }}
        />
        {lens}
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous picture"
          className="absolute left-1 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-black/50 text-2xl hover:bg-black/70"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next picture"
          className="absolute right-1 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-black/50 text-2xl hover:bg-black/70"
        >
          ›
        </button>
      </div>
      {showInfo && (
        <div className="max-h-[38vh] overflow-y-auto border-t border-white/15 px-4 py-3 text-sm">
          <p className="font-semibold">
            {w.title} <span className="font-normal text-white/70">· {w.artist} · {w.date}</span>
          </p>
          {w.text && (
            <p className="mt-1 text-white/85">
              <span className="text-white/60">Shows: </span>
              <TextLink r={w.text} className="text-white underline decoration-white/50 underline-offset-2 hover:decoration-white" />
            </p>
          )}
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-white/85">
            {w.look.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-white/60">
            {w.pictureNote && <span className="block">{w.pictureNote}</span>}
            Picture: {f.credit} · {f.licence} ·{" "}
            <a href={f.page} target="_blank" rel="noopener noreferrer" className="text-white underline">
              Wikimedia Commons ↗
            </a>
            {" · "}Pinch, drag, double-tap or the wheel to zoom; arrow keys for next and previous.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["gallery", "Gallery"],
  ["stories", "Same story, many hands"],
  ["walk", "The walk"],
];

export function SacredArtView() {
  const [era, setEra] = useState<ArtEra | "all">("all");
  const [trad, setTrad] = useState<ArtTradition | "all">("all");
  const [shown, setShown] = useState<Set<string>>(() => new Set());
  const [viewer, setViewer] = useState<{ list: Work[]; index: number } | null>(null);
  const [stop, setStop] = useState<number | null>(null);
  const walkRef = useRef<HTMLDivElement>(null);

  const show = (id: string) => setShown((s) => new Set(s).add(id));
  const showMany = (ids: string[]) => setShown((s) => new Set([...Array.from(s), ...ids]));
  const list = useMemo(() => SHOWN.filter((w) => (era === "all" || w.era === era) && (trad === "all" || w.tradition === trad)), [era, trad]);
  const open = (l: Work[], id: string) => {
    show(id);
    setViewer({ list: l, index: Math.max(0, l.findIndex((w) => w.id === id)) });
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

  const tour = useMemo(() => TOUR.filter((t) => workById.has(t.id) && COMMONS[workById.get(t.id)!.file]), []);
  const stopWork = stop === null ? null : workById.get(tour[stop].id)!;
  const step = (d: number) => {
    const next = stop === null ? 0 : Math.min(tour.length - 1, Math.max(0, stop + d));
    setStop(next);
    // the walk loads each picture as you reach it (you asked for it by starting the walk)
    show(tour[next].id);
    requestAnimationFrame(() => walkRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }));
  };

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const w of SHOWN) if (trad === "all" || w.tradition === trad) c.set(w.era, (c.get(w.era) ?? 0) + 1);
    return c;
  }, [trad]);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Sacred art across the ages</h1>
          <p className="max-w-3xl text-muted">
            {SHOWN.length} works from the catacombs of Rome to 1900: Jewish, Christian, Islamic, Hindu, Buddhist, Sikh, Daoist and Shinto. Each one with the
            story it tells, a link to the text where the site has it, and three things to look for. Pictures come from Wikimedia Commons, only ones in the
            public domain, and load only when you ask. Tap a picture to look closer.
          </p>
          <p className="max-w-3xl text-sm text-faint">
            Islamic art here is calligraphy, pattern and manuscript painting; following the wish of many Muslims, no picture of the Prophet Muhammad is
            shown. For music across the same traditions, see{" "}
            <Link href={SACRED_MUSIC_PATH} className="text-accent hover:underline">
              Sacred music across the ages
            </Link>
            .
          </p>
          <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-1">
            {CONTENTS.map(([id, label]) => (
              <button key={id} type="button" onClick={() => goTo(id)} className="min-h-11 rounded-full border border-line bg-panel px-4 text-sm text-ink hover:bg-raised">
                {label}
              </button>
            ))}
          </nav>
        </header>

        <Section id="gallery" title="Gallery" intro="Pick an era on the strip and a tradition to narrow the wall.">
          <div role="group" aria-label="Era" className="grid grid-cols-3 gap-1 sm:grid-cols-6">
            <button
              type="button"
              onClick={() => setEra("all")}
              aria-pressed={era === "all"}
              className={`min-h-11 rounded-lg border px-2 py-1 text-left text-sm ${era === "all" ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
            >
              All eras
              <span className="block text-xs opacity-75">{Array.from(counts.values()).reduce((a, b) => a + b, 0)} works</span>
            </button>
            {ART_ERAS.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setEra(e.id)}
                aria-pressed={era === e.id}
                className={`min-h-11 rounded-lg border px-2 py-1 text-left text-sm ${era === e.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
              >
                {e.name}
                <span className="block text-xs opacity-75">
                  {e.span} · {counts.get(e.id) ?? 0}
                </span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="Tradition" className="flex flex-wrap gap-2">
            <Chip on={trad === "all"} onClick={() => setTrad("all")}>
              All traditions
            </Chip>
            {TRADITIONS.map((t) => (
              <Chip key={t.id} on={trad === t.id} onClick={() => setTrad(t.id)}>
                {t.name}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <p className="text-muted" aria-live="polite">
              {list.length} {list.length === 1 ? "work" : "works"}
              {era !== "all" && ` · ${ERA_NAME.get(era)}`}
              {trad !== "all" && ` · ${TRAD_NAME.get(trad)}`}
            </p>
            {list.some((w) => !shown.has(w.id)) && (
              <button type="button" onClick={() => showMany(list.map((w) => w.id))} className="min-h-11 px-2 text-accent hover:underline">
                Show all {list.length} pictures
              </button>
            )}
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((w) => (
              <li key={w.id} id={`art-${w.id}`} className="flex flex-col gap-2 rounded-2xl border border-line bg-panel p-3">
                <Picture w={w} shown={shown.has(w.id)} onShow={() => show(w.id)} onOpen={() => open(list, w.id)} />
                <h3 className="font-serif text-lg font-semibold leading-snug text-ink">{w.title}</h3>
                <Facts w={w} />
                <LookFor w={w} />
                <div className="mt-auto flex flex-wrap items-center gap-x-3 pt-1">
                  <button type="button" onClick={() => open(list, w.id)} className="min-h-11 text-sm font-medium text-accent hover:underline">
                    Open in viewer
                  </button>
                </div>
                {shown.has(w.id) && <Credit w={w} />}
              </li>
            ))}
          </ul>
          {list.length === 0 && <p className="text-muted">No works for that era and tradition yet.</p>}
        </Section>

        <Section
          id="stories"
          title="Same story, many hands"
          intro="One scene, told again and again across the centuries, side by side in the order they were made."
        >
          {STORIES.map((st) => {
            const works = st.works.map((id) => workById.get(id)!).filter((w) => w && COMMONS[w.file]).sort((a, b) => a.year - b.year);
            const hidden = works.some((w) => !shown.has(w.id));
            return (
              <div key={st.id} className="space-y-3 rounded-2xl border border-line bg-panel p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-ink">{st.title}</h3>
                  <TextLink r={st.text} />
                </div>
                <p className="text-sm text-muted"><RefText text={st.intro} /></p>
                {hidden && (
                  <button type="button" onClick={() => showMany(works.map((w) => w.id))} className="min-h-11 text-sm text-accent hover:underline">
                    Show all {works.length} pictures
                  </button>
                )}
                <ol className="flex snap-x gap-3 overflow-x-auto pb-2">
                  {works.map((w) => (
                    <li key={w.id} className="w-60 shrink-0 snap-start space-y-1 sm:w-64">
                      <p className="text-sm font-semibold text-accent">{w.date}</p>
                      <Picture w={w} shown={shown.has(w.id)} onShow={() => show(w.id)} onOpen={() => open(works, w.id)} />
                      <p className="text-sm font-medium text-ink">{w.title}</p>
                      <p className="text-xs text-muted">
                        {w.artist} · {TRAD_NAME.get(w.tradition)} · {w.made}
                      </p>
                      <p className="text-xs text-ink">{w.look[0]}</p>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </Section>

        <Section
          id="walk"
          title="The walk"
          intro={`A guided tour through time in ${tour.length} stops, like walking from room to room in a museum. The walk loads each picture from Wikimedia Commons as you reach it.`}
        >
          <div ref={walkRef} className="scroll-mt-16 space-y-4 rounded-2xl border border-line bg-panel p-4">
            {stop === null || !stopWork ? (
              <div className="space-y-3">
                <ol className="flex flex-wrap gap-1 text-xs text-muted">
                  {tour.map((t, i) => (
                    <li key={t.id}>
                      {i > 0 && <span aria-hidden> → </span>}
                      {workById.get(t.id)!.date}
                    </li>
                  ))}
                </ol>
                <button type="button" onClick={() => step(0)} className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-accent-ink">
                  Start the walk
                </button>
              </div>
            ) : (
              <div className="tour-card space-y-3" key={stopWork.id}>
                <div className="flex items-center justify-between gap-2 text-sm text-muted">
                  <span>
                    Stop {stop + 1} of {tour.length} · {ERA_NAME.get(stopWork.era)}
                  </span>
                  <button type="button" onClick={() => setStop(null)} className="min-h-11 px-2 text-accent hover:underline">
                    End the walk
                  </button>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden>
                  <div className="h-full bg-accent" style={{ width: `${((stop + 1) / tour.length) * 100}%` }} />
                </div>
                <p className="font-serif text-lg text-ink" aria-live="polite">
                  {tour[stop].note}
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <Picture w={stopWork} shown={shown.has(stopWork.id)} onShow={() => show(stopWork.id)} onOpen={() => open(tour.map((t) => workById.get(t.id)!), stopWork.id)} tall />
                  <div className="space-y-2">
                    <h3 className="font-serif text-xl font-semibold text-ink">{stopWork.title}</h3>
                    <Facts w={stopWork} />
                    <LookFor w={stopWork} />
                    <Credit w={stopWork} />
                  </div>
                </div>
                <div className="flex justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    disabled={stop === 0}
                    className="min-h-11 rounded-full border border-line px-4 text-sm text-ink hover:bg-raised disabled:opacity-40"
                  >
                    ← Previous stop
                  </button>
                  {stop < tour.length - 1 ? (
                    <button type="button" onClick={() => step(1)} className="min-h-11 rounded-full bg-accent px-4 text-sm font-medium text-accent-ink">
                      Next stop →
                    </button>
                  ) : (
                    <button type="button" onClick={() => setStop(null)} className="min-h-11 rounded-full bg-accent px-4 text-sm font-medium text-accent-ink">
                      Finish
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </Section>

        <p className="border-t border-line pt-4 text-xs text-faint">
          Pictures: Wikimedia Commons, each marked Public domain or CC0 there (licences checked with the Commons API; credits and links on each picture).
          Dates and places follow the holding museums and libraries where they give them; &ldquo;c.&rdquo; marks a scholar&rsquo;s estimate. Readings of what
          a picture means are given as readings.
        </p>
      </div>
      {viewer && <Viewer list={viewer.list} index={viewer.index} onIndex={(i) => { show(viewer.list[i].id); setViewer({ ...viewer, index: i }); }} onClose={() => setViewer(null)} />}
    </main>
  );
}
