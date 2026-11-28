"use client";
/**
 * Height profile (How far, Time and place, study lab): the ground's height along the straight line between two
 * places, from the coarse ETOPO1 grid (public/places/elevation.json, scripts/build-terrain.mts), with the climb and
 * the drop. Only inside the grid (Israel, Jordan, southern Lebanon and Syria).
 */
import { useEffect, useMemo, useState, type PointerEvent } from "react";
import { FEET_PER_M, PROFILE_GRID, profileBetween, type ElevationFile } from "@/lib/time-and-place-terrain";
import { loadJson } from "./time-and-place-map";

const VW = 600;
const VH = 200;
const PAD = { l: 52, r: 12, t: 12, b: 26 };

const fmt = (n: number) => Math.round(n).toLocaleString("en");
const mft = (m: number) => `${fmt(m)} m (${fmt(m * FEET_PER_M)} ft)`;

export const inProfileGrid = (lon: number, lat: number) =>
  lon >= PROFILE_GRID.west && lon <= PROFILE_GRID.east && lat >= PROFILE_GRID.south && lat <= PROFILE_GRID.north;

export function HeightProfile({
  a,
  b,
  km,
}: {
  a: { n: string; lon: number; lat: number };
  b: { n: string; lon: number; lat: number };
  km: number;
}) {
  const [file, setFile] = useState<ElevationFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    loadJson<ElevationFile>("/places/elevation.json").then(
      (f) => {
        if (!live) return;
        setFile(f);
        setFailed(!f);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  const prof = useMemo(() => (file ? profileBetween(file, [a.lon, a.lat], [b.lon, b.lat], km) : null), [file, a.lon, a.lat, b.lon, b.lat, km]);

  if (failed)
    return (
      <p className="text-sm text-muted">
        The heights couldn&apos;t be loaded.{" "}
        <button className="text-accent hover:underline" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </p>
    );
  if (!file) return <p className="text-sm text-muted">Loading heights…</p>;
  if (!prof)
    return (
      <p className="text-xs text-faint">
        Part of this line runs outside the height data (Israel, Jordan and southern Lebanon), so there&apos;s no profile for it.
      </p>
    );

  // y scale: rounded to a step, always including sea level, at most five steps (so 0 is always a tick)
  const span = (st: number) => Math.max(1, Math.ceil(prof.max / st) - Math.floor(Math.min(prof.min, 0) / st));
  const step = [100, 250, 500, 1000, 2000].find((st) => span(st) <= 5) ?? 5000;
  const lo = Math.floor(Math.min(prof.min, 0) / step) * step;
  const hi = Math.max(lo + step, Math.ceil(Math.max(prof.max, 0) / step) * step);
  const x = (k: number) => PAD.l + (k / km) * (VW - PAD.l - PAD.r);
  const y = (m: number) => PAD.t + ((hi - m) / (hi - lo)) * (VH - PAD.t - PAD.b);
  const line = prof.pts.map((p, i) => `${i ? "L" : "M"}${x(p.km).toFixed(1)} ${y(p.m).toFixed(1)}`).join("");
  const area = `${line}L${x(km).toFixed(1)} ${y(lo)}L${x(0)} ${y(lo)}Z`;
  const ticks: number[] = [];
  for (let m = lo; m <= hi; m += step) ticks.push(m);
  const start = prof.pts[0].m;
  const end = prof.pts[prof.pts.length - 1].m;
  const h = hover === null ? null : prof.pts[hover];

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * VW;
    const f = (vx - PAD.l) / (VW - PAD.l - PAD.r);
    if (f < 0 || f > 1) return setHover(null);
    setHover(Math.round(f * (prof.pts.length - 1)));
  };

  return (
    <div className="space-y-2 border-t border-line pt-3">
      <h3 className="text-sm font-semibold text-ink">Up and down along the way</h3>
      <p className="text-sm text-ink">
        {a.n} is at about {mft(start)}, {b.n} at about {mft(end)}.{" "}
        {end - start > 20 ? `That's ${fmt(end - start)} m uphill overall.` : start - end > 20 ? `That's ${fmt(start - end)} m downhill overall.` : ""}
      </p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-paper p-2">
          <dt className="text-xs text-muted">Climb</dt>
          <dd className="font-semibold text-ink">{mft(prof.climb)}</dd>
        </div>
        <div className="rounded-lg bg-paper p-2">
          <dt className="text-xs text-muted">Drop</dt>
          <dd className="font-semibold text-ink">{mft(prof.drop)}</dd>
        </div>
      </dl>
      <svg
        viewBox={`0 0 ${VW} ${VH}`}
        className="block h-auto w-full select-none"
        style={{ touchAction: "pan-y" }}
        role="img"
        aria-label={`Height profile from ${a.n} (${fmt(start)} m) to ${b.n} (${fmt(end)} m): highest ${fmt(prof.max)} m, lowest ${fmt(prof.min)} m.`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((m) => (
          <g key={m}>
            <line
              x1={PAD.l}
              x2={VW - PAD.r}
              y1={y(m)}
              y2={y(m)}
              className="stroke-line"
              strokeWidth={1}
              strokeDasharray={m === 0 ? "5 4" : undefined}
            />
            <text x={PAD.l - 6} y={y(m) + 4} textAnchor="end" fontSize={11} className="fill-muted">
              {m === 0 ? "sea level" : `${fmt(m)} m`}
            </text>
          </g>
        ))}
        <path d={area} className="fill-accent-soft" />
        <path d={line} className="fill-none stroke-accent" strokeWidth={2} strokeLinejoin="round" />
        <text x={PAD.l} y={VH - 8} fontSize={11} className="fill-muted">
          {a.n}
        </text>
        <text x={VW - PAD.r} y={VH - 8} fontSize={11} textAnchor="end" className="fill-muted">
          {b.n}, {fmt(km)} km
        </text>
        {h && (
          <g pointerEvents="none">
            <line x1={x(h.km)} x2={x(h.km)} y1={PAD.t} y2={VH - PAD.b} className="stroke-muted" strokeWidth={1} />
            <circle cx={x(h.km)} cy={y(h.m)} r={4} className="fill-accent stroke-paper" strokeWidth={2} />
            <text
              x={x(h.km) + (x(h.km) > VW / 2 ? -8 : 8)}
              y={PAD.t + 12}
              fontSize={12}
              textAnchor={x(h.km) > VW / 2 ? "end" : "start"}
              className="fill-ink font-semibold"
              style={{ paintOrder: "stroke", stroke: "var(--panel)", strokeWidth: 4, strokeLinejoin: "round" }}
            >
              {fmt(h.km)} km: {fmt(h.m)} m ({fmt(h.m * FEET_PER_M)} ft)
            </text>
          </g>
        )}
      </svg>
      <p className="text-xs text-faint">
        Heights along a straight line between the two map points, not the road. They come from a grid with cells about 1.8 km
        across, so small hills and valleys are smoothed out, and the climb and drop are on the low side.
      </p>
    </div>
  );
}
