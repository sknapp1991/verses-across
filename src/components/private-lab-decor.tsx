"use client";
/**
 * The background layer of each picture view of the private lab index (my brother, hub f2aa834b): night sky, orbits,
 * river, map outline, tree, clouds, shelves and petals. The geometry comes from the view's layout
 * (src/lib/private-lab-layouts.ts); anything that moves is moved by the engine's one animation frame
 * (src/components/private-lab-web.tsx) through `tickRef`, a few attribute writes per frame. Theme tokens only (light
 * and dark), no blur filters, no opacity-modified colours; Safari 15.6 safe.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MutableRefObject } from "react";
import type { Extra, Pt } from "@/lib/private-lab-layouts";
import { GAME_I } from "@/lib/private-lab-views";
import { loadJson } from "./time-and-place-map";

/** What the engine hands the decoration each frame. clock: animation time (ms, stands still with Morph off, reduced
 * motion or while a page is held); live: it is moving; sway: the tree's tilt (radians); angles: each page's turn. */
export type DecorFrame = { clock: number; live: boolean; sway: number; angles: number[]; nodes: Pt[] };
export type DecorTick = (f: DecorFrame) => void;

type Props = {
  extra: Extra | undefined;
  w: number;
  h: number;
  tickRef: MutableRefObject<DecorTick | null>;
  /** Bloom: open or close the flower (the centre's button). */
  onHeart?: () => void;
};

const f1 = (n: number) => n.toFixed(1);
const deg = (a: number) => (a * 180) / Math.PI;

/* The theme fills, as solid tokens or dotted patterns (Theme clouds and Bloom). */
const THEME_FILL: Record<string, string> = {
  people: "fill-trad-soft",
  history: "fill-line",
  worship: "fill-accent-soft",
  game: "fill-raised",
};

/** A safe id for url(#…) references. */
function useSafeId(prefix: string) {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function LabDecor(props: Props) {
  const { extra } = props;
  if (!extra) return null;
  switch (extra.kind) {
    case "constellation":
      return <Sky {...props} extra={extra} />;
    case "orbit":
      return <Orbits extra={extra} />;
    case "river":
      return <River {...props} extra={extra} />;
    case "map":
      return <MapBack {...props} extra={extra} />;
    case "tree":
      return <Tree {...props} extra={extra} />;
    case "clouds":
      return <Clouds extra={extra} />;
    case "shelf":
      return <Shelves extra={extra} />;
    case "bloom":
      return <Petals {...props} extra={extra} />;
  }
}

/* ---------------- Constellation ---------------- */

function Sky({ extra, w, h, tickRef }: Props & { extra: Extract<Extra, { kind: "constellation" }> }) {
  const grad = useSafeId("labsky");
  const starEls = useRef<(SVGCircleElement | null)[]>([]);
  const lineEls = useRef<(SVGPolylineElement | null)[]>([]);
  useLayoutEffect(() => {
    tickRef.current = ({ clock, live, nodes }) => {
      if (live)
        extra.stars.forEach((s, k) => {
          starEls.current[k]?.setAttribute("r", f1(s.r * (0.7 + 0.35 * Math.sin(clock * s.f + s.p))));
        });
      extra.groups.forEach((g, k) => {
        lineEls.current[k]?.setAttribute("points", g.members.map((i) => `${f1(nodes[i].x)},${f1(nodes[i].y)}`).join(" "));
      });
    };
    return () => {
      tickRef.current = null;
    };
  }, [extra, tickRef]);
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--accent-soft)] dark:[stop-color:var(--paper)]" />
          <stop offset="1" className="[stop-color:var(--trad-soft)] dark:[stop-color:var(--panel)]" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#${grad})`} />
      {extra.stars.map((s, k) => (
        <circle
          key={k}
          ref={(el) => {
            starEls.current[k] = el;
          }}
          cx={f1(s.x)}
          cy={f1(s.y)}
          r={f1(s.r)}
          className="fill-faint dark:fill-muted"
        />
      ))}
      {extra.groups.map((g, k) => (
        <polyline
          key={g.name}
          ref={(el) => {
            lineEls.current[k] = el;
          }}
          fill="none"
          className="stroke-accent"
          strokeWidth={1}
          strokeDasharray="1 5"
          strokeLinecap="round"
        />
      ))}
      {extra.groups.map((g) => (
        <text key={g.name} x={f1(g.x)} y={f1(g.y)} textAnchor="middle" fontSize={10} letterSpacing="0.12em" className="fill-muted">
          {g.name.toUpperCase()}
        </text>
      ))}
    </g>
  );
}

/* ---------------- Orbit ---------------- */

function Orbits({ extra }: { extra: Extract<Extra, { kind: "orbit" }> }) {
  const { cx, cy } = extra;
  const sun = Math.min(extra.rings[0].rx, extra.rings[0].ry) * 0.45;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <circle cx={cx} cy={cy} r={f1(sun)} className="fill-accent-soft" />
      <circle cx={cx} cy={cy} r={f1(sun * 0.62)} className="fill-trad-soft" />
      {extra.rings.map((r, k) => (
        <ellipse key={k} cx={cx} cy={cy} rx={f1(r.rx)} ry={f1(r.ry)} fill="none" className="stroke-line" strokeWidth={1.25} strokeDasharray={k ? "2 6" : "4 4"} />
      ))}
    </g>
  );
}

/* ---------------- Timeline river ---------------- */

function riverPath(line: { x: number; y: number; nx: number; ny: number }[], clock: number, amp: number) {
  let d = "";
  line.forEach((p, s) => {
    const o = amp * Math.sin(s * 0.55 - clock * 0.0011);
    d += `${s ? "L" : "M"}${f1(p.x + p.nx * o)} ${f1(p.y + p.ny * o)}`;
  });
  return d;
}

function River({ extra, tickRef }: Props & { extra: Extract<Extra, { kind: "river" }> }) {
  const bank = useRef<SVGPathElement>(null);
  const water = useRef<SVGPathElement>(null);
  const flow = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    tickRef.current = ({ clock, live }) => {
      if (!live) return;
      const d = riverPath(extra.line, clock, 2.5);
      bank.current?.setAttribute("d", d);
      water.current?.setAttribute("d", d);
      flow.current?.setAttribute("d", d);
      flow.current?.setAttribute("stroke-dashoffset", f1(-clock * 0.012));
    };
    return () => {
      tickRef.current = null;
    };
  }, [extra, tickRef]);
  const d = riverPath(extra.line, 0, 0);
  return (
    <g pointerEvents="none" aria-hidden="true">
      <path ref={bank} d={d} fill="none" className="stroke-line" strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" />
      <path ref={water} d={d} fill="none" className="stroke-raised" strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" />
      <path ref={flow} d={d} fill="none" className="stroke-faint" strokeWidth={1.25} strokeDasharray="3 15" strokeLinecap="round" />
      {extra.eras.map((e) => (
        <text
          key={e.name}
          x={f1(e.x)}
          y={f1(e.y + 3.5)}
          textAnchor="middle"
          fontSize={10}
          letterSpacing="0.06em"
          className="fill-muted stroke-raised font-semibold"
          strokeWidth={3}
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          {e.name.toUpperCase()}
        </text>
      ))}
    </g>
  );
}

/* ---------------- Map ---------------- */

type Outline = { land: string; lakes: string; rivers: string };

function MapBack({ extra, tickRef }: Props & { extra: Extract<Extra, { kind: "map" }> }) {
  const [outline, setOutline] = useState<Outline | null>(null);
  const leaderEls = useRef<(SVGLineElement | null)[]>([]);
  useEffect(() => {
    let live = true;
    loadJson<Outline>("/places/map.json").then(
      (o) => {
        if (live && o) setOutline(o);
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  useLayoutEffect(() => {
    tickRef.current = ({ nodes }) => {
      extra.anchors.forEach((a, k) => {
        const el = leaderEls.current[k];
        if (!el) return;
        el.setAttribute("x2", f1(nodes[a.i].x));
        el.setAttribute("y2", f1(nodes[a.i].y));
      });
    };
    return () => {
      tickRef.current = null;
    };
  }, [extra, tickRef]);
  const { crop, area, strip } = extra;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <svg x={0} y={0} width={area.w} height={area.h} viewBox={`${f1(crop.x)} ${f1(crop.y)} ${f1(crop.w)} ${f1(crop.h)}`} preserveAspectRatio="none">
        {outline && (
          <>
            <path d={outline.land} className="fill-paper stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <path d={outline.lakes} className="fill-panel stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <path d={outline.rivers} className="fill-none stroke-line" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      <rect x={strip.x} y={strip.y} width={strip.w} height={strip.h} className="fill-raised stroke-line" strokeWidth={1} />
      <text x={12} y={strip.y + 15} fontSize={10} letterSpacing="0.12em" className="fill-faint">
        EVERYWHERE
      </text>
      {extra.anchors.map((a, k) => (
        <line
          key={`l${a.i}`}
          ref={(el) => {
            leaderEls.current[k] = el;
          }}
          x1={f1(a.x)}
          y1={f1(a.y)}
          x2={f1(a.x)}
          y2={f1(a.y)}
          className="stroke-faint"
          strokeWidth={1}
          strokeDasharray="2 3"
        />
      ))}
      {extra.anchors.map((a) => (
        <circle key={`d${a.i}`} cx={f1(a.x)} cy={f1(a.y)} r={3} className="fill-muted stroke-paper" strokeWidth={1} />
      ))}
    </g>
  );
}

/* ---------------- Tree of life ---------------- */

function Tree({ extra, tickRef }: Props & { extra: Extract<Extra, { kind: "tree" }> }) {
  const swayG = useRef<SVGGElement>(null);
  const twigEls = useRef<(SVGLineElement | null)[]>([]);
  const { ground } = extra;
  const cx = (ground.x0 + ground.x1) / 2;
  useLayoutEffect(() => {
    let lastSway = NaN;
    tickRef.current = ({ sway, nodes }) => {
      if (sway !== lastSway) {
        swayG.current?.setAttribute("transform", `rotate(${deg(sway).toFixed(3)} ${f1(cx)} ${f1(ground.y)})`);
        lastSway = sway;
      }
      const c = Math.cos(sway);
      const s = Math.sin(sway);
      extra.twigs.forEach((t, k) => {
        const el = twigEls.current[k];
        if (!el) return;
        const dx = t.x - cx;
        const dy = t.y - ground.y;
        el.setAttribute("x1", f1(cx + dx * c - dy * s));
        el.setAttribute("y1", f1(ground.y + dx * s + dy * c));
        el.setAttribute("x2", f1(nodes[t.i].x));
        el.setAttribute("y2", f1(nodes[t.i].y));
      });
    };
    return () => {
      tickRef.current = null;
    };
  }, [extra, tickRef, cx, ground.y]);
  return (
    <g pointerEvents="none" aria-hidden="true">
      <line x1={f1(ground.x0)} x2={f1(ground.x1)} y1={f1(ground.y)} y2={f1(ground.y)} className="stroke-line" strokeWidth={2} strokeLinecap="round" />
      {extra.roots.map((d, k) => (
        <path key={k} d={d} fill="none" className="stroke-faint" strokeWidth={k < 2 ? 3 : 2} strokeLinecap="round" />
      ))}
      {extra.twigs.map((t, k) => (
        <line
          key={t.i}
          ref={(el) => {
            twigEls.current[k] = el;
          }}
          x1={f1(t.x)}
          y1={f1(t.y)}
          x2={f1(t.x)}
          y2={f1(t.y)}
          className="stroke-faint"
          strokeWidth={1.25}
          strokeLinecap="round"
        />
      ))}
      <g ref={swayG}>
        {extra.branches.map((d, k) => (
          <path key={k} d={d} fill="none" className="stroke-faint" strokeWidth={5} strokeLinecap="round" />
        ))}
        <path d={extra.trunk} className="fill-faint" />
        {extra.leaves.map((l, k) => (
          <ellipse
            key={k}
            cx={0}
            cy={0}
            rx={f1(8 * l.s)}
            ry={f1(3.6 * l.s)}
            transform={`translate(${f1(l.x)} ${f1(l.y)}) rotate(${l.a.toFixed(0)})`}
            className="fill-accent-soft stroke-accent"
            strokeWidth={0.75}
          />
        ))}
      </g>
    </g>
  );
}

/* ---------------- Theme clouds ---------------- */

function DotPattern({ id, dot, ground }: { id: string; dot: string; ground: string }) {
  return (
    <pattern id={id} width={7} height={7} patternUnits="userSpaceOnUse">
      <rect width={7} height={7} className={ground} />
      <circle cx={1.75} cy={1.75} r={0.9} className={dot} />
      <circle cx={5.25} cy={5.25} r={0.9} className={dot} />
    </pattern>
  );
}

function Clouds({ extra }: { extra: Extract<Extra, { kind: "clouds" }> }) {
  const teal = useSafeId("labdots");
  const warm = useSafeId("labwarm");
  const fillOf = (theme: string) =>
    theme === "teaching" ? { fill: `url(#${teal})` } : theme === "symbols" ? { fill: `url(#${warm})` } : { className: THEME_FILL[theme] ?? "fill-raised" };
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <DotPattern id={teal} dot="fill-heard" ground="fill-raised" />
        <DotPattern id={warm} dot="fill-trad" ground="fill-paper" />
      </defs>
      {extra.clouds.map((c) => (
        <g key={c.theme}>
          {/* a soft edge: the same puffs a little larger in the page colour, then the cloud itself */}
          <ellipse cx={f1(c.x)} cy={f1(c.y)} rx={f1(c.rx * 0.66 + 7)} ry={f1(c.ry * 0.6 + 7)} className="fill-paper" />
          {c.puffs.map((p, k) => (
            <circle key={`o${k}`} cx={f1(p.x)} cy={f1(p.y)} r={f1(p.r + 7)} className="fill-paper" />
          ))}
          <ellipse cx={f1(c.x)} cy={f1(c.y)} rx={f1(c.rx * 0.66)} ry={f1(c.ry * 0.6)} {...fillOf(c.theme)} />
          {c.puffs.map((p, k) => (
            <circle key={`i${k}`} cx={f1(p.x)} cy={f1(p.y)} r={f1(p.r)} {...fillOf(c.theme)} />
          ))}
          <text
            x={f1(c.x)}
            y={f1(c.y - c.ry * 0.62)}
            textAnchor="middle"
            fontSize={10}
            letterSpacing="0.12em"
            className="fill-muted stroke-paper font-semibold"
            strokeWidth={3}
            paintOrder="stroke"
            strokeLinejoin="round"
          >
            {c.name.toUpperCase()}
          </text>
        </g>
      ))}
    </g>
  );
}

/* ---------------- Bookshelf ---------------- */

function Shelves({ extra }: { extra: Extract<Extra, { kind: "shelf" }> }) {
  return (
    <g pointerEvents="none" aria-hidden="true">
      {extra.planks.map((p, k) => (
        <g key={k}>
          <rect x={f1(p.x0)} y={f1(p.y)} width={f1(p.x1 - p.x0)} height={7} rx={2} className="fill-line stroke-faint" strokeWidth={1} />
          <rect x={f1(p.x0 + 8)} y={f1(p.y + 7)} width={6} height={9} className="fill-line" />
          <rect x={f1(p.x1 - 14)} y={f1(p.y + 7)} width={6} height={9} className="fill-line" />
        </g>
      ))}
    </g>
  );
}

/* ---------------- Bloom ---------------- */

function Petals({ extra, tickRef, onHeart }: Props & { extra: Extract<Extra, { kind: "bloom" }> }) {
  const petalG = useRef<SVGGElement>(null);
  const { cx, cy, heart } = extra;
  useLayoutEffect(() => {
    // how open the flower is: the pages' mean distance from the centre against the open flower's
    const full = extra.petals[0] ? extra.petals[0].len * 0.66 : 1;
    let last = "";
    tickRef.current = ({ angles, nodes }) => {
      let sum = 0;
      let k = 0;
      nodes.forEach((n, i) => {
        if (i === GAME_I) return;
        sum += Math.hypot(n.x - cx, n.y - cy);
        k++;
      });
      const open = Math.min(1.05, Math.max(0.18, sum / Math.max(k, 1) / full));
      const turn = angles[0] ?? 0;
      const t = `translate(${f1(cx)} ${f1(cy)}) rotate(${deg(turn).toFixed(2)}) scale(${open.toFixed(3)})`;
      if (t !== last) {
        petalG.current?.setAttribute("transform", t);
        last = t;
      }
    };
    return () => {
      tickRef.current = null;
    };
  }, [extra, tickRef, cx, cy]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onHeart?.();
    }
  };
  return (
    <g>
      <g ref={petalG} transform={`translate(${f1(cx)} ${f1(cy)})`} pointerEvents="none" aria-hidden="true">
        {extra.petals.map((p) => {
          const { len, width } = p;
          const d = `M0 0C${f1(len * 0.3)} ${f1(-width)} ${f1(len * 0.85)} ${f1(-width * 0.75)} ${f1(len)} 0C${f1(len * 0.85)} ${f1(width * 0.75)} ${f1(len * 0.3)} ${f1(width)} 0 0Z`;
          const game = p.theme === "game";
          return (
            <path
              key={p.theme}
              d={d}
              transform={`rotate(${deg(p.a).toFixed(1)})`}
              className={game ? "fill-raised stroke-accent" : "fill-accent-soft stroke-line"}
              strokeWidth={1.25}
              strokeDasharray={game ? "3 3" : undefined}
            />
          );
        })}
      </g>
      <g
        role="button"
        tabIndex={0}
        aria-label="Open or close the flower"
        className="cursor-pointer outline-none [&:focus-visible>circle:last-child]:stroke-ink"
        onClick={onHeart}
        onKeyDown={onKey}
      >
        <circle cx={cx} cy={cy} r={Math.max(22, heart + 7)} fill="transparent" />
        <circle cx={cx} cy={cy} r={heart} className="fill-accent stroke-accent" strokeWidth={2} />
        <circle cx={cx} cy={cy} r={heart * 0.45} className="fill-accent-soft" />
        <circle cx={cx} cy={cy} r={heart + 5} fill="none" className="stroke-transparent" strokeWidth={2} strokeDasharray="4 3" />
      </g>
    </g>
  );
}
