"use client";
/**
 * The private lab index's "Web" view (my brother, hub f2aa834b): the lab pages as floating nodes, joined where the pages
 * really link to each other (src/lib/private-lab-web.ts, built by scripts/build-lab-web.mts) plus a few dashed thematic
 * links. A small built-in force layout (no library: repulsion, springs, centring, collision) settles, then each node drifts on a
 * slow sine (none with reduced motion). Positions are written straight to the SVG from requestAnimationFrame (no React
 * render per frame), and the loop stops when the tab is hidden, the view is off-screen, or (reduced motion) it settles.
 *
 * Phone: taller canvas, 44 px hit areas, tap highlights and a second tap opens, minor labels show only when highlighted,
 * and the card docks under the canvas. Desktop: hover highlights, a click opens, the card sits beside the node.
 * Keyboard: Tab through the nodes (focus highlights), Enter opens. Safari 15.6 safe (no newer APIs).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { PRIVATE_PAGES } from "@/lib/private-lab";
import { LAB_EDGES } from "@/lib/private-lab-web";

const SHORT: Record<string, string> = {
  garland: "Garland",
  covenants: "Covenants",
  music: "Music",
  kingdoms: "Kingdoms",
  sin: "Sin",
  visions: "Visions",
  characters: "People",
  feasts: "Feasts",
  temples: "Temples",
  names: "Names of God",
  genealogies: "Genealogies",
  women: "Women",
  parables: "Parables",
  angels: "Angels",
  miracles: "Miracles",
  "daily-life": "Daily life",
  numbers: "Numbers",
  battles: "Battles",
};

const PAGES = PRIVATE_PAGES.map((p) => {
  const id = p.href.slice(p.href.lastIndexOf("/") + 1);
  const short = SHORT[id] ?? p.title;
  return { ...p, id, short, label: id === "garland" ? `${short} (game)` : short };
});
const INDEX = new Map(PAGES.map((p, i) => [p.id, i]));
const EDGES = LAB_EDGES.filter((e) => INDEX.has(e.a) && INDEX.has(e.b)).map((e) => ({ ...e, i: INDEX.get(e.a)!, j: INDEX.get(e.b)! }));
const NEIGHBOURS = PAGES.map((_, n) => new Set(EDGES.filter((e) => e.i === n || e.j === n).map((e) => (e.i === n ? e.j : e.i))));
const DEGREE = NEIGHBOURS.map((s) => s.size);
const GAME = "garland";

const radiusOf = (i: number, phone: boolean) => (PAGES[i].id === GAME ? 13 : 8 + Math.min(DEGREE[i], 12) * 1.4) * (phone ? 0.85 : 1);
/** Phone hides the labels of lightly linked pages until they are highlighted, so labels don't pile up. */
const labelAlways = (i: number, phone: boolean) => !phone || DEGREE[i] >= 4 || PAGES[i].id === GAME;
const labelHalf = (i: number, phone: boolean) => PAGES[i].label.length * (phone ? 3.1 : 3.4);

type SimNode = { x: number; y: number; vx: number; vy: number; r: number; cr: number; padX: number; held: boolean; ph: number; tx: number; ty: number };
type Sim = { nodes: SimNode[]; alpha: number; w: number; h: number; phone: boolean };
type Size = { w: number; h: number; phone: boolean };
const CARD_W = 272;

export function PrivateLabWeb() {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const nodeEls = useRef<(SVGGElement | null)[]>([]);
  const edgeEls = useRef<(SVGLineElement | null)[]>([]);
  const sim = useRef<Sim | null>(null);
  const shown = useRef<{ x: number; y: number }[]>(PAGES.map(() => ({ x: 0, y: 0 })));
  const kick = useRef<(alpha: number) => void>(() => {});
  const drag = useRef<{ i: number; pointer: number; sx: number; sy: number; moved: boolean; type: string } | null>(null);
  const clearTimer = useRef(0);
  const [size, setSize] = useState<Size | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [cardAt, setCardAt] = useState<{ x: number; y: number } | null>(null);
  const [ringed, setRinged] = useState<number | null>(null); // keyboard focus (focus-visible), shown apart from hover

  // measure the space (and again on resize, debounced)
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let timer = 0;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      if (!(w >= 100)) return; // not laid out yet (or hidden)
      const phone = w < 640;
      const vh = window.innerHeight || 700;
      const h = Math.round(phone ? Math.min(620, Math.max(400, vh * 0.66)) : Math.min(700, Math.max(460, w * 0.56)));
      // a phone's address bar changes the height while scrolling: ignore small height changes
      setSize((s) => (s && s.w === w && Math.abs(s.h - h) < 80 ? s : { w, h, phone }));
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 150);
    };
    const first = requestAnimationFrame(measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(later) : null;
    ro?.observe(el);
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(first);
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener("resize", later);
    };
  }, []);

  // the layout: (re)built for each size, keeping the old positions scaled when resizing
  useLayoutEffect(() => {
    if (!size) return;
    const { w, h, phone } = size;
    const prev = sim.current;
    const nodes: SimNode[] = PAGES.map((_, i) => {
      const r = radiusOf(i, phone);
      const half = labelHalf(i, phone);
      const old = prev?.nodes[i];
      const a = (i / PAGES.length) * Math.PI * 2;
      return {
        x: old && prev ? (old.x / prev.w) * w : w / 2 + Math.cos(a) * w * 0.3,
        y: old && prev ? (old.y / prev.h) * h : h / 2 + Math.sin(a) * h * 0.3,
        vx: 0,
        vy: 0,
        r,
        cr: r + 8 + (labelAlways(i, phone) ? half * 0.55 : 0),
        padX: Math.max(r, labelAlways(i, phone) ? half : 0) + 6,
        held: false,
        ph: i * 2.399,
        // Garland (a game, no study links) rests in the top corner instead of the middle of the web
        tx: PAGES[i].id === GAME ? w - Math.max(r, half) - 16 : w / 2,
        ty: PAGES[i].id === GAME ? r + 28 : h / 2,
      };
    });
    const s: Sim = { nodes, alpha: prev ? 0.5 : 1, w, h, phone };
    sim.current = s;
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const spring = Math.min(w, h) * (phone ? 0.25 : 0.21);
    const repel = phone ? 1500 : 2800;

    const tick = () => {
      const n = s.nodes;
      const a = s.alpha;
      for (let i = 0; i < n.length; i++) {
        for (let j = i + 1; j < n.length; j++) {
          let dx = n[j].x - n[i].x;
          let dy = n[j].y - n[i].y;
          if (dx * dx + dy * dy < 1) {
            // on top of each other: nudge apart in a fixed direction per pair
            dx = Math.cos(i * 7 + j) || 0.5;
            dy = Math.sin(i * 7 + j) || 0.5;
          }
          const d2 = Math.max(dx * dx + dy * dy, 1);
          const d = Math.sqrt(d2);
          let f = (repel * a) / d2;
          const min = n[i].cr + n[j].cr;
          if (d < min) f += ((min - d) / 2) * 0.5;
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          n[i].vx -= fx;
          n[i].vy -= fy;
          n[j].vx += fx;
          n[j].vy += fy;
        }
      }
      for (const e of EDGES) {
        const p = n[e.i];
        const q = n[e.j];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const d = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const f = (d - spring) * (e.kind === "thematic" ? 0.02 : 0.04) * a;
        p.vx += (dx / d) * f;
        p.vy += (dy / d) * f;
        q.vx -= (dx / d) * f;
        q.vy -= (dy / d) * f;
      }
      for (const p of n) {
        if (p.held) {
          p.vx = 0;
          p.vy = 0;
          continue;
        }
        const pull = p.tx === w / 2 ? 0.014 : 0.08;
        p.vx = (p.vx + (p.tx - p.x) * pull * a) * 0.6;
        p.vy = (p.vy + (p.ty - p.y) * pull * a) * 0.6;
        p.x = Math.min(w - p.padX, Math.max(p.padX, p.x + p.vx));
        p.y = Math.min(h - p.r - 20, Math.max(p.r + 6, p.y + p.vy));
      }
      s.alpha *= 0.975;
    };

    const draw = (t: number) => {
      const n = s.nodes;
      for (let i = 0; i < n.length; i++) {
        const x = n[i].x + (reduced || n[i].held ? 0 : Math.sin(t * 0.00055 + n[i].ph) * 3);
        const y = n[i].y + (reduced || n[i].held ? 0 : Math.cos(t * 0.00047 + n[i].ph * 1.3) * 3);
        shown.current[i] = { x, y };
        nodeEls.current[i]?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      }
      EDGES.forEach((e, k) => {
        const line = edgeEls.current[k];
        if (!line) return;
        line.setAttribute("x1", shown.current[e.i].x.toFixed(1));
        line.setAttribute("y1", shown.current[e.i].y.toFixed(1));
        line.setAttribute("x2", shown.current[e.j].x.toFixed(1));
        line.setAttribute("y2", shown.current[e.j].y.toFixed(1));
      });
    };

    let raf = 0;
    let onScreen = true;
    const canRun = () => !document.hidden && onScreen;
    const frame = (t: number) => {
      raf = 0;
      if (s.alpha > 0.01 || drag.current) tick();
      draw(t);
      if (canRun() && (!reduced || s.alpha > 0.01 || drag.current)) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && canRun()) raf = requestAnimationFrame(frame);
    };
    kick.current = (alpha: number) => {
      s.alpha = Math.max(s.alpha, alpha);
      start();
    };
    if (reduced) while (s.alpha > 0.01) tick();
    draw(typeof performance !== "undefined" ? performance.now() : 0);
    start();

    const onVisibility = () => {
      if (!document.hidden) return start();
      cancelAnimationFrame(raf);
      raf = 0;
    };
    document.addEventListener("visibilitychange", onVisibility);
    const io =
      typeof IntersectionObserver !== "undefined" && svg.current
        ? new IntersectionObserver((entries) => {
            onScreen = entries[entries.length - 1].isIntersecting;
            if (onScreen) start();
            else {
              cancelAnimationFrame(raf);
              raf = 0;
            }
          })
        : null;
    if (io && svg.current) io.observe(svg.current);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
      kick.current = () => {};
    };
  }, [size]);

  useEffect(() => () => window.clearTimeout(clearTimer.current), []);

  const open = (i: number) => router.push(PAGES[i].href);
  const select = (i: number) => {
    window.clearTimeout(clearTimer.current);
    setActive(i);
    setCardAt({ ...shown.current[i] });
  };
  const clearSoon = () => {
    window.clearTimeout(clearTimer.current);
    clearTimer.current = window.setTimeout(() => setActive(null), 200);
  };
  const keep = () => window.clearTimeout(clearTimer.current);

  const toSvg = (e: ReactPointerEvent) => {
    const rect = svg.current!.getBoundingClientRect();
    const s = sim.current!;
    return { x: ((e.clientX - rect.left) * s.w) / Math.max(rect.width, 1), y: ((e.clientY - rect.top) * s.h) / Math.max(rect.height, 1) };
  };
  const onDown = (i: number) => (e: ReactPointerEvent<SVGGElement>) => {
    if (drag.current) return; // a second finger: keep following the first
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { i, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, type: e.pointerType };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* fine without capture */
    }
  };
  const onMove = (e: ReactPointerEvent<SVGGElement>) => {
    const d = drag.current;
    const s = sim.current;
    if (!d || !s || d.pointer !== e.pointerId) return;
    if (!d.moved && Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 6) return;
    d.moved = true;
    const p = toSvg(e);
    const node = s.nodes[d.i];
    node.held = true;
    node.x = Math.min(s.w - node.r, Math.max(node.r, p.x));
    node.y = Math.min(s.h - node.r, Math.max(node.r, p.y));
    kick.current(0.3);
  };
  const onUp = (e: ReactPointerEvent<SVGGElement>) => {
    const d = drag.current;
    const s = sim.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (s) s.nodes[d.i].held = false;
    if (d.moved) {
      kick.current(0.15);
      if (d.type === "mouse") select(d.i);
      return;
    }
    if (d.type === "mouse" || active === d.i) open(d.i);
    else select(d.i);
  };
  const onCancel = () => {
    const d = drag.current;
    if (d && sim.current) sim.current.nodes[d.i].held = false;
    drag.current = null;
  };
  const onKey = (i: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      open(i);
    }
  };

  const phone = size?.phone ?? false;
  const hot = active !== null ? NEIGHBOURS[active] : null;
  const card = active !== null ? PAGES[active] : null;
  const linkedWith =
    active !== null
      ? EDGES.filter((e) => e.i === active || e.j === active).map((e) => {
          const other = PAGES[e.i === active ? e.j : e.i].short;
          return e.kind === "thematic" && e.label ? `${other} (${e.label})` : other;
        })
      : [];

  const cardBody = card && (
    <>
      <p className="font-serif text-lg font-semibold text-ink">{card.title}</p>
      <p className={`mt-1 text-sm text-muted ${phone ? "line-clamp-3" : "line-clamp-4"}`}>{card.note}</p>
      {linkedWith.length > 0 && <p className="mt-2 text-xs text-faint">Linked with: {linkedWith.join(", ")}</p>}
      <Link
        href={card.href}
        className="mt-3 inline-flex min-h-[44px] items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink hover:underline"
      >
        Open {card.short} →
      </Link>
    </>
  );

  let cardStyle: { left: number; top?: number; bottom?: number } | null = null;
  if (!phone && size && cardAt && active !== null) {
    const r = radiusOf(active, false);
    const right = cardAt.x + r + 14;
    const left = right + CARD_W > size.w - 8 ? cardAt.x - r - 14 - CARD_W : right;
    cardStyle =
      cardAt.y > size.h / 2
        ? { left: Math.max(8, left), bottom: Math.max(8, size.h - cardAt.y - 30) }
        : { left: Math.max(8, left), top: Math.max(8, cardAt.y - 30) };
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {phone ? "Tap a page to see what it links to, tap it again to open it. Drag to rearrange." : "Hover a page to see what it links to, click to open it. Drag to rearrange."}{" "}
        Solid lines are links between pages, dashed lines are related themes, and bigger circles have more links.
      </p>
      <div ref={wrap} className="relative w-full overflow-hidden rounded-2xl border border-line bg-panel">
        {size ? (
          <svg
            ref={svg}
            width={size.w}
            height={size.h}
            viewBox={`0 0 ${size.w} ${size.h}`}
            role="group"
            aria-label="The lab's pages as a web: each page is a link, joined to the pages it relates to"
            className="block select-none"
          >
            <rect
              width={size.w}
              height={size.h}
              fill="transparent"
              onClick={() => {
                window.clearTimeout(clearTimer.current);
                setActive(null);
              }}
            />
            <g aria-hidden="true">
              {EDGES.map((e, k) => {
                const lit = active !== null && (e.i === active || e.j === active);
                return (
                  <line
                    key={`${e.a}-${e.b}`}
                    ref={(el) => {
                      edgeEls.current[k] = el;
                    }}
                    className={lit ? "stroke-accent" : active !== null ? "stroke-line" : "stroke-faint"}
                    strokeWidth={lit ? 2.25 : 1.25}
                    strokeDasharray={e.kind === "thematic" ? "5 5" : undefined}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
            {PAGES.map((p, i) => {
              const on = active === i;
              const near = !!hot && hot.has(i);
              const dim = active !== null && !on && !near;
              const r = radiusOf(i, phone);
              const game = p.id === GAME;
              const shape = on
                ? "fill-accent stroke-accent"
                : near
                  ? "fill-accent-soft stroke-accent"
                  : dim
                    ? "fill-raised stroke-line"
                    : game
                      ? "fill-panel stroke-accent"
                      : "fill-accent-soft stroke-accent";
              return (
                <g
                  key={p.id}
                  ref={(el) => {
                    nodeEls.current[i] = el;
                  }}
                  role="link"
                  tabIndex={0}
                  aria-label={`${p.title}${game ? " (a game)" : ""}, ${DEGREE[i]} ${DEGREE[i] === 1 ? "link" : "links"}`}
                  className="cursor-pointer outline-none"
                  style={{ touchAction: "none" }}
                  onPointerDown={onDown(i)}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onCancel}
                  onPointerEnter={(e) => e.pointerType === "mouse" && !drag.current && select(i)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && !drag.current && clearSoon()}
                  onFocus={(e) => {
                    select(i);
                    let visible = true;
                    try {
                      visible = e.currentTarget.matches(":focus-visible");
                    } catch {
                      /* older browser: always show the ring */
                    }
                    setRinged(visible ? i : null);
                  }}
                  onBlur={() => {
                    setRinged(null);
                    clearSoon();
                  }}
                  onKeyDown={onKey(i)}
                >
                  <circle r={Math.max(22, r + 6)} fill="transparent" />
                  {on && <circle r={r + 5} fill="none" className="stroke-accent" strokeWidth={1.5} />}
                  {ringed === i && <circle r={(game ? r * 1.42 : r) + 9} fill="none" className="stroke-ink" strokeWidth={2} strokeDasharray="4 3" />}
                  {game ? (
                    <rect
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      rx={r * 0.3}
                      transform="rotate(45)"
                      className={shape}
                      strokeWidth={on ? 2.5 : 1.75}
                      strokeDasharray={on ? undefined : "3 3"}
                    />
                  ) : (
                    <circle r={r} className={shape} strokeWidth={on || near ? 2.5 : 1.5} />
                  )}
                  {(labelAlways(i, phone) || on || near) && (
                    <text
                      y={(game ? r * 1.42 : r) + (phone ? 13 : 15)}
                      textAnchor="middle"
                      fontSize={phone ? 11 : 12.5}
                      className={`stroke-panel ${dim ? "fill-faint" : "fill-ink"} ${on ? "font-semibold" : ""}`}
                      strokeWidth={3}
                      paintOrder="stroke"
                      strokeLinejoin="round"
                    >
                      {p.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        ) : (
          <div className="h-[460px]" />
        )}
        {!phone && cardBody && cardStyle && (
          <div
            className="absolute rounded-2xl border border-line bg-raised p-4 shadow-lg"
            style={{ ...cardStyle, width: CARD_W }}
            onPointerEnter={keep}
            onPointerLeave={clearSoon}
            onFocus={keep}
            onBlur={clearSoon}
          >
            {cardBody}
          </div>
        )}
      </div>
      {phone && (
        <div className="min-h-[148px] rounded-2xl border border-line bg-raised p-4" aria-live="polite">
          {cardBody || <p className="text-sm text-muted">Tap a page above to see it here.</p>}
        </div>
      )}
    </div>
  );
}
