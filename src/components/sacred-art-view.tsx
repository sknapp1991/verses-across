"use client";
/**
 * Sacred art across the ages (private lab, my brother, hub b085989b: "deep dive each subject for historical analysis
 * of art ... preview the art on our site without leaving ... maybe a museum tour over time"): about fifty works from
 * the catacombs to 1900 across seven traditions, filtered by era and tradition; the same story by many hands; and a
 * guided walk (at the top of the page). Pictures come from Wikimedia Commons (Public domain or CC0 only, checked by
 * scripts/build-sacred-commons.mts) and load only when asked for; the viewer zooms with pinch, drag, wheel, buttons
 * and keys. Data: src/lib/sacred-art.ts. Loaded only behind the founder gate (founder-gate.tsx).
 * Old Safari safe: Pointer Events, no newer APIs.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ART_ERAS, STORIES, TOUR, TRADITIONS, WORKS, textParts, workById, type ArtEra, type ArtTradition, type TextRef, type TourStop, type Work } from "@/lib/sacred-art";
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

/**
 * `wrap`: past the last picture comes the first (the gallery); the walk stops at its ends instead. `returnFocus`: where
 * focus goes on close when the element that opened the viewer is gone (the walk's picture, after stepping along it).
 */
function Viewer({
  list,
  index,
  onIndex,
  onClose,
  wrap = true,
  returnFocus,
}: {
  list: Work[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  wrap?: boolean;
  returnFocus?: () => HTMLElement | null;
}) {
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
  const returnRef = useRef(returnFocus);
  useEffect(() => {
    returnRef.current = returnFocus;
  });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    return () => {
      const back = before && before.isConnected ? before : (returnRef.current?.() ?? null);
      if (back && back.focus) back.focus();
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

  const many = list.length > 1;
  const canGo = (d: number) => many && (wrap || (index + d >= 0 && index + d < list.length));
  const go = (d: number) => {
    // one picture: nothing to step to (stepping "to itself" left it stuck on Loading)
    if (!canGo(d)) return;
    setView({ s: 1, x: 0, y: 0 });
    setLoaded(false);
    setBroken(false);
    onIndex((index + d + list.length) % list.length);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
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
        {many && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={!canGo(-1)}
              aria-label="Previous picture"
              className="absolute left-1 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-black/50 text-2xl hover:bg-black/70 disabled:opacity-30"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={!canGo(1)}
              aria-label="Next picture"
              className="absolute right-1 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-black/50 text-2xl hover:bg-black/70 disabled:opacity-30"
            >
              ›
            </button>
          </>
        )}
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

/* ---------------- the walk ---------------- */

/**
 * The walk, second round (my brother, hub b085989b: "the walk is a really cool feature. add a 2nd round of
 * improvements to that. move it up top"): rooms by era, "Stop 4 of 25" with a progress bar and a map of every stop,
 * previous/next with buttons, arrow keys and a swipe on the picture, a "look closer" detail, the scripture as a verse
 * card, and it remembers where you stopped. Each picture loads as you reach it (you asked for it by starting the
 * walk) and the next one is fetched ahead; all from Wikimedia Commons with no referrer, as everywhere on the page.
 */
type WalkStop = TourStop & { w: Work; room: number };
const WALK_KEY = "va-art-walk:v1";
const STOPS: WalkStop[] = TOUR.flatMap((t) => {
  const w = workById.get(t.id);
  return w && COMMONS[w.file] ? [{ ...t, w, room: 0 }] : [];
});
const ROOMS = ART_ERAS.filter((e) => STOPS.some((s) => s.w.era === e.id)).map((e, i) => ({ ...e, n: i + 1 }));
for (const s of STOPS) s.room = ROOMS.findIndex((r) => r.id === s.w.era);
/** The tour's works, one list, so the viewer opened from the walk steps through the walk. */
const WALK_WORKS = STOPS.map((s) => s.w);
const WALK_SIZES = "(min-width: 768px) 60vw, 100vw";
/** The 500 px thumbnail and the 1280 px view as a srcset, so a big screen gets the sharper one. */
function srcSetOf(w: Work) {
  const f = COMMONS[w.file];
  return f && f.thumb && f.large && f.w > 500 ? `${f.thumb} 500w, ${f.large} ${Math.min(1280, f.w)}w` : undefined;
}

/** The picture at a stop: loads as soon as you reach it; tap (or click) opens the full-screen viewer. */
function WalkPicture({ w, onOpen }: { w: Work; onOpen: () => void }) {
  const f = COMMONS[w.file];
  const [failed, setFailed] = useState(false);
  const { handlers: lensHandlers, lens } = useLens(true, w.id);
  if (!f) return null;
  if (failed)
    return (
      <p className="rounded-xl bg-raised p-4 text-sm text-faint">
        The picture couldn&rsquo;t be loaded.{" "}
        <a href={f.page} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          See it on Wikimedia Commons ↗
        </a>
      </p>
    );
  return (
    <button type="button" data-walk-picture onClick={onOpen} className="group block w-full overflow-hidden rounded-xl" aria-label={`Open ${w.title} full screen to look closer`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a public-domain picture served by Wikimedia Commons */}
      <img
        src={f.thumb ?? f.full}
        srcSet={srcSetOf(w)}
        sizes={WALK_SIZES}
        alt={`${w.title}, ${w.artist}`}
        width={f.w}
        height={f.h}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailed(true)}
        {...lensHandlers}
        className="mx-auto block h-auto max-h-[75vh] w-full select-none rounded-xl object-contain transition-opacity group-hover:opacity-90 motion-reduce:transition-none"
        style={{ aspectRatio: `${f.w} / ${f.h}` }}
      />
      {lens}
    </button>
  );
}

/**
 * 2-3 related works for a stop, as small pictures under it (my brother, same ticket: "clean up the 'in between'
 * spaces ... add more pics"): the same story by other hands where the page has one, else the same tradition in other
 * eras. Small thumbnails, loaded lazily with the stop; each opens the viewer.
 */
function relatedTo(w: Work): { label: string; works: Work[] } {
  const story = STORIES.find((st) => st.works.includes(w.id));
  if (story) {
    const works = story.works.filter((id) => id !== w.id).map((id) => workById.get(id)!).filter((x) => x && COMMONS[x.file]);
    if (works.length) return { label: `${story.title}, by other hands`, works: works.sort((a, b) => a.year - b.year).slice(0, 3) };
  }
  const same = SHOWN.filter((x) => x.id !== w.id && x.tradition === w.tradition);
  // other eras first, nearest in time; then the same era
  const near = (l: Work[]) => l.sort((a, b) => Math.abs(a.year - w.year) - Math.abs(b.year - w.year));
  const pick = [...near(same.filter((x) => x.era !== w.era)), ...near(same.filter((x) => x.era === w.era))];
  const works = pick.slice(0, 3).sort((a, b) => a.year - b.year);
  return { label: `More ${TRAD_NAME.get(w.tradition)} art in the gallery`, works };
}

function Related({ w, onOpen }: { w: Work; onOpen: (list: Work[], id: string) => void }) {
  const { label, works } = useMemo(() => relatedTo(w), [w]);
  if (!works.length) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</p>
      <ul className="mt-1 grid grid-cols-3 gap-2">
        {works.map((x) => {
          const f = COMMONS[x.file]!;
          return (
            <li key={x.id}>
              <button type="button" onClick={() => onOpen(works, x.id)} className="group block w-full text-left" aria-label={`Open ${x.title}, ${x.date}, in the viewer`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a public-domain picture served by Wikimedia Commons */}
                <img
                  src={f.thumb ?? f.full}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="block aspect-square w-full rounded-lg bg-raised object-cover transition-opacity group-hover:opacity-85 motion-reduce:transition-none"
                />
                <span className="mt-0.5 block truncate text-xs text-muted">{x.date}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Every stop, room by room: a button for each, to jump straight there. */
function StopMap({ at, onGo }: { at: number | null; onGo: (i: number) => void }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {ROOMS.map((r, ri) => (
        <li key={r.id}>
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">
            Room {r.n} · {r.name} · {r.span}
          </p>
          <ol className="mt-1">
            {STOPS.map((s, i) =>
              s.room !== ri ? null : (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onGo(i)}
                    aria-current={i === at ? "step" : undefined}
                    className={`flex min-h-11 w-full items-baseline gap-2 rounded-lg px-2 py-1 text-left text-sm hover:bg-raised ${i === at ? "bg-raised font-semibold text-ink" : "text-ink"}`}
                  >
                    <span className="w-6 shrink-0 text-right text-xs tabular-nums text-faint">{i + 1}</span>
                    <span className="min-w-0">
                      {s.w.title}
                      <span className="block text-xs font-normal text-muted">
                        {s.w.date} · {TRAD_NAME.get(s.w.tradition)}
                      </span>
                    </span>
                  </button>
                </li>
              ),
            )}
          </ol>
        </li>
      ))}
    </ol>
  );
}

function Walk({
  stop,
  onStop,
  onOpen,
  onOpenList,
  paused,
}: {
  stop: number | null;
  onStop: (i: number | null) => void;
  onOpen: (i: number) => void;
  onOpenList: (list: Work[], id: string) => void;
  paused: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);

  // where this browser stopped last time (only readable after hydration)
  useEffect(() => {
    try {
      const id = (JSON.parse(localStorage.getItem(WALK_KEY) ?? "null") as { id?: string } | null)?.id;
      const i = STOPS.findIndex((s) => s.id === id);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- this browser's saved stop is only readable after hydration
      if (i > 0) setSaved(i);
    } catch {
      /* no storage: the walk starts at the beginning */
    }
  }, []);

  // remember the stop (also when the viewer moves along the walk), and fetch the next picture ahead
  useEffect(() => {
    if (stop === null) return;
    try {
      localStorage.setItem(WALK_KEY, JSON.stringify({ id: STOPS[stop].id }));
    } catch {
      /* private mode: nothing to remember */
    }
    const next = STOPS[stop + 1];
    const f = next && COMMONS[next.w.file];
    if (!f) return;
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    const set = srcSetOf(next.w);
    if (set) {
      img.sizes = WALK_SIZES;
      img.srcset = set;
    }
    img.src = f.thumb ?? f.full;
  }, [stop]);

  const go = (i: number) => {
    const n = clamp(i, 0, STOPS.length - 1);
    onStop(n);
    setFinished(false);
    setMapOpen(false);
    // bring the stop's top into view when it has scrolled up out of sight
    requestAnimationFrame(() => {
      const el = box.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    });
  };
  const end = () => {
    // ended at the first stop: nothing to continue
    setSaved(stop !== null && stop > 0 ? stop : null);
    setMapOpen(false);
    onStop(null);
  };
  const finish = () => {
    try {
      localStorage.removeItem(WALK_KEY);
    } catch {
      /* nothing saved */
    }
    setSaved(null);
    setFinished(true);
    setMapOpen(false);
    onStop(null);
  };

  // arrow keys move along the walk while it is on screen (not while typing, nor while the viewer is open)
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  useEffect(() => {
    if (stop === null || paused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      // a verse card, a menu or a slider has its own use for the arrows
      if (t && t.closest && t.closest('[role="dialog"], [role="menu"], [role="listbox"], [role="slider"]')) return;
      const r = box.current?.getBoundingClientRect();
      if (!r || r.bottom < 80 || r.top > window.innerHeight - 80) return;
      e.preventDefault();
      goRef.current(stop + (e.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stop, paused]);

  // a sideways swipe on the picture: next or previous stop. No pointer capture (it took the picture button's click).
  const swipeHandlers = {
    onPointerDown: (e: ReactPointerEvent) => {
      swiped.current = false;
      swipe.current = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const s = swipe.current;
      swipe.current = null;
      if (!s || s.id !== e.pointerId || stop === null) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
        swiped.current = true;
        // a touch swipe sends no click to swallow: let the flag go on its own
        window.setTimeout(() => {
          swiped.current = false;
        }, 400);
        go(stop + (dx < 0 ? 1 : -1));
      }
    },
    onPointerCancel: () => {
      swipe.current = null;
    },
    onClickCapture: (e: React.MouseEvent) => {
      // the click that ends a swipe doesn't also open the viewer
      if (swiped.current) {
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };

  const s = stop === null ? null : STOPS[stop];
  const room = s ? ROOMS[s.room] : null;
  const sf = s ? COMMONS[s.w.file] : undefined;
  const tall = !!sf && sf.h > sf.w * 1.05;
  const entering = s && stop !== null && (stop === 0 || STOPS[stop - 1].room !== s.room);
  const first = STOPS[0];
  const last = STOPS[STOPS.length - 1];
  const mapButton = (
    <button
      type="button"
      onClick={() => setMapOpen((v) => !v)}
      aria-expanded={mapOpen}
      aria-controls="walk-map"
      className="min-h-11 rounded-full border border-line px-4 text-sm text-ink hover:bg-raised"
    >
      {mapOpen ? "Hide the map" : `Map of all ${STOPS.length} stops`}
    </button>
  );
  const map = mapOpen && (
    <div id="walk-map" className="rounded-xl border border-line bg-paper p-3">
      <StopMap at={stop} onGo={go} />
    </div>
  );

  return (
    <div ref={box} className="scroll-mt-16 space-y-4 rounded-2xl border border-line bg-panel p-4 sm:p-5">
      <p className="sr-only" aria-live="polite">
        {s && stop !== null ? `Stop ${stop + 1} of ${STOPS.length}: ${s.w.title}${entering && room ? `. Room ${room.n}, ${room.name}` : ""}` : ""}
      </p>
      {!s || stop === null ? (
        <div className="space-y-4">
          {finished ? (
            <p className="font-serif text-lg text-ink">
              You walked all {STOPS.length} stops, from {first.w.made}, {first.w.date}, to {last.w.made}, {last.w.date}.
            </p>
          ) : (
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-2 text-sm text-muted" aria-label="The rooms of the walk">
              {ROOMS.map((r, i) => (
                <li key={r.id} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden className="text-faint">→</span>}
                  <span className="rounded-full border border-line bg-paper px-3 py-1">
                    <span className="text-ink">{r.name}</span> <span className="text-faint">· {STOPS.filter((x) => x.room === i).length}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {saved !== null && !finished ? (
              <>
                <button type="button" onClick={() => go(saved)} className="min-h-12 rounded-full bg-accent px-6 text-base font-semibold text-accent-ink shadow-sm hover:opacity-90">
                  Continue the walk at stop {saved + 1} →
                </button>
                <button type="button" onClick={() => go(0)} className="min-h-11 rounded-full border border-line px-4 text-sm text-ink hover:bg-raised">
                  Start from the beginning
                </button>
              </>
            ) : (
              <button type="button" onClick={() => go(0)} className="min-h-12 rounded-full bg-accent px-6 text-base font-semibold text-accent-ink shadow-sm hover:opacity-90">
                {finished ? "Walk it again →" : "Start the walk →"}
              </button>
            )}
            {mapButton}
          </div>
          {saved !== null && !finished && <p className="text-sm text-muted">Last time you stopped at {STOPS[saved].w.title}.</p>}
          {map}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink">
                Stop {stop + 1} of {STOPS.length}
              </span>
              {room && (
                <>
                  {" "}
                  · Room {room.n}, {room.name}
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {mapButton}
              <button type="button" onClick={end} className="min-h-11 px-2 text-sm text-accent hover:underline">
                End the walk
              </button>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="How far along the walk"
            aria-valuemin={1}
            aria-valuemax={STOPS.length}
            aria-valuenow={stop + 1}
            aria-valuetext={`Stop ${stop + 1} of ${STOPS.length}`}
            className="h-1 overflow-hidden rounded-full bg-raised"
          >
            <div className="h-full bg-accent transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((stop + 1) / STOPS.length) * 100}%` }} />
          </div>
          {map}
          <div className="tour-card space-y-4" key={s.id}>
            {entering && room && (
              <div className="border-b border-line pb-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">You enter room {room.n} of {ROOMS.length}</p>
                <p className="font-serif text-xl font-semibold text-ink">
                  {room.name} <span className="text-base font-normal text-muted">· {room.span}</span>
                </p>
              </div>
            )}
            <div className={`grid gap-5 ${tall ? "md:grid-cols-2" : "md:grid-cols-5"}`}>
              <figure className={`space-y-2 ${tall ? "" : "md:col-span-3"}`} style={{ touchAction: "pan-y" }} {...swipeHandlers}>
                <WalkPicture w={s.w} onOpen={() => onOpen(stop)} />
                <figcaption className="text-xs text-faint">Tap the picture to look closer; swipe it for the next stop.</figcaption>
              </figure>
              <div className={`space-y-3 ${tall ? "" : "md:col-span-2"}`}>
                <h3 className="font-serif text-2xl font-semibold leading-snug text-ink">{s.w.title}</h3>
                <Facts w={s.w} />
                <p className="font-serif text-lg leading-relaxed text-ink">
                  <RefText text={s.note} />
                </p>
                {s.closer !== undefined && (
                  <div className="rounded-xl border border-line bg-raised p-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">Look closer</p>
                    <p className="mt-1 text-sm text-ink">{s.w.look[s.closer]}</p>
                  </div>
                )}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{s.closer !== undefined ? "Also look for" : "Look for"}</h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
                    {s.w.look
                      .filter((_, i) => i !== s.closer)
                      .map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                  </ul>
                </div>
                <Credit w={s.w} />
                <Related w={s.w} onOpen={onOpenList} />
              </div>
            </div>
          </div>
          <div className="flex items-stretch justify-between gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={() => go(stop - 1)}
              disabled={stop === 0}
              aria-label={stop > 0 ? `Previous stop: ${STOPS[stop - 1].w.title}` : "Previous stop"}
              className="min-h-11 max-w-[48%] rounded-full border border-line px-4 py-1 text-left text-sm text-ink hover:bg-raised disabled:opacity-40"
            >
              ← Previous
              {stop > 0 && <span className="hidden truncate text-xs text-muted sm:block">{STOPS[stop - 1].w.title}</span>}
            </button>
            {stop < STOPS.length - 1 ? (
              <button
                type="button"
                onClick={() => go(stop + 1)}
                aria-label={`Next stop: ${STOPS[stop + 1].w.title}`}
                className="min-h-11 max-w-[48%] rounded-full bg-accent px-5 py-1 text-right text-sm font-semibold text-accent-ink hover:opacity-90"
              >
                Next stop →
                <span className="hidden truncate text-xs font-normal opacity-80 sm:block">{STOPS[stop + 1].w.title}</span>
              </button>
            ) : (
              <button type="button" onClick={finish} className="min-h-11 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink hover:opacity-90">
                Finish the walk
              </button>
            )}
          </div>
          <p className="hidden text-xs text-faint sm:block">The arrow keys move between stops too.</p>
        </>
      )}
    </div>
  );
}

/* ---------------- the page ---------------- */

/** The stories' row on wide screens: one column per work, so two or three works fill the row instead of leaving a gap. */
const STORY_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

const CONTENTS: [string, string][] = [
  ["walk", "The walk"],
  ["gallery", "Gallery"],
  ["stories", "Same story, many hands"],
];

export function SacredArtView() {
  const [era, setEra] = useState<ArtEra | "all">("all");
  const [trad, setTrad] = useState<ArtTradition | "all">("all");
  const [shown, setShown] = useState<Set<string>>(() => new Set());
  const [viewer, setViewer] = useState<{ list: Work[]; index: number } | null>(null);
  const [stop, setStop] = useState<number | null>(null);

  const show = (id: string) => setShown((s) => new Set(s).add(id));
  const showMany = (ids: string[]) => setShown((s) => new Set([...Array.from(s), ...ids]));
  const list = useMemo(() => SHOWN.filter((w) => (era === "all" || w.era === era) && (trad === "all" || w.tradition === trad)), [era, trad]);
  const open = (l: Work[], id: string) => {
    show(id);
    setViewer({ list: l, index: Math.max(0, l.findIndex((w) => w.id === id)) });
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const w of SHOWN) if (trad === "all" || w.tradition === trad) c.set(w.era, (c.get(w.era) ?? 0) + 1);
    return c;
  }, [trad]);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-6">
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

        <Section
          id="walk"
          title="The walk"
          intro={`A guided tour through time: ${STOPS.length} stops in ${ROOMS.length} rooms, from the catacombs of Rome to 1898, like walking from room to room in a museum. Each picture loads from Wikimedia Commons as you reach it.`}
        >
          <Walk stop={stop} onStop={setStop} onOpen={(i) => setViewer({ list: WALK_WORKS, index: i })} onOpenList={open} paused={!!viewer} />
        </Section>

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
          <ul className="gap-4 sm:columns-2 lg:columns-3">
            {list.map((w) => (
              <li key={w.id} id={`art-${w.id}`} className="mb-4 inline-flex w-full break-inside-avoid flex-col gap-2 rounded-2xl border border-line bg-panel p-3">
                <Picture w={w} shown={shown.has(w.id)} onShow={() => show(w.id)} onOpen={() => open(list, w.id)} />
                <h3 className="font-serif text-lg font-semibold leading-snug text-ink">{w.title}</h3>
                <Facts w={w} />
                <LookFor w={w} />
                <div className="flex flex-wrap items-center gap-x-3">
                  <button type="button" onClick={() => open(list, w.id)} className="min-h-11 text-sm font-medium text-accent hover:underline">
                    Open in viewer
                  </button>
                </div>
                {/* the credit's room is kept before the picture loads, so a card doesn't grow and jump columns */}
                <div className={shown.has(w.id) ? undefined : "invisible"} aria-hidden={shown.has(w.id) ? undefined : true}>
                  <Credit w={w} />
                </div>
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
                <ol className={`flex snap-x gap-3 overflow-x-auto pb-2 lg:grid lg:overflow-visible lg:pb-0 ${STORY_COLS[Math.min(works.length, 4)] ?? ""}`}>
                  {works.map((w) => (
                    <li key={w.id} className="w-60 shrink-0 snap-start space-y-1 sm:w-64 lg:w-auto">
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

        <p className="border-t border-line pt-4 text-xs text-faint">
          Pictures: Wikimedia Commons, each marked Public domain or CC0 there (licences checked with the Commons API; credits and links on each picture).
          Dates and places follow the holding museums and libraries where they give them; &ldquo;c.&rdquo; marks a scholar&rsquo;s estimate. Readings of what
          a picture means are given as readings.
        </p>
      </div>
      {viewer && (
        <Viewer
          list={viewer.list}
          index={viewer.index}
          onIndex={(i) => {
            show(viewer.list[i].id);
            setViewer({ ...viewer, index: i });
            // the viewer opened from the walk walks along with it
            if (viewer.list === WALK_WORKS && stop !== null) setStop(i);
          }}
          onClose={() => setViewer(null)}
          wrap={viewer.list !== WALK_WORKS}
          returnFocus={() => document.querySelector<HTMLElement>("[data-walk-picture]")}
        />
      )}
    </main>
  );
}
