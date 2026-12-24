"use client";
/**
 * Beyond the Bible (Time and place, study lab): the same kind of map for places behind other scriptures on the site:
 * the Buddha's life, the Quran's story, the Gita and the Mahabharata, Guru Nanak's journeys. A second map in its own
 * projection (BEYOND_PROJ, Arabia to Bengal); the places and their notes are in src/lib/time-and-place-beyond.ts.
 * Sets are shown side by side in no order of importance. Study lab v3 (hub 8d67bf83): the sets above the map on a
 * phone and in the panel beside it on a computer; a place pointed at in the list lights its pin, and the reverse.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BEYOND, BEYOND_SIZE, BEYOND_SURE, beyondProject, type BeyondPlace } from "@/lib/time-and-place-beyond";
import type { MapOutline } from "@/lib/time-and-place";
import { Dot, MapView, fitBox, loadJson, type Box, type MapApi, type MapDot, type MapRoute } from "./time-and-place-map";
import { RefText } from "./ref-link";
import { MapStage, PanelTitle, useRevealRow } from "./time-and-place-stage";

const WORLD = {
  size: BEYOND_SIZE,
  wide: { x: 0, y: 0, w: BEYOND_SIZE.w, h: (BEYOND_SIZE.w * 3) / 4 } as Box,
  detailUrl: null,
};

const pos = (p: BeyondPlace) => {
  const [x, y] = beyondProject(p.lon, p.lat);
  return { x, y };
};

export function Beyond({ set: setId, setSet }: { set: string; setSet: (id: string) => void }) {
  const set = BEYOND.find((s) => s.id === setId) ?? BEYOND[0];
  const [outline, setOutline] = useState<MapOutline | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [overRow, setOverRow] = useState<string | null>(null);
  const [overPin, setOverPin] = useState<string | null>(null);
  useRevealRow(overPin);
  const control = useRef<MapApi | null>(null);

  useEffect(() => {
    let live = true;
    loadJson<MapOutline>("/places/beyond-map.json").then(
      (o) => {
        if (!live) return;
        setOutline(o);
        setFailed(!o);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  const dots: MapDot[] = useMemo(() => set.places.map((p) => ({ id: p.id, n: p.n, c: p.c, a: p.a, ...pos(p) })), [set]);
  const routes: MapRoute[] = useMemo(
    () =>
      (set.routes ?? []).map((r) => ({
        id: r.id,
        label: r.label,
        kind: set.id === "quran" ? "main" : "alt",
        pts: r.pts.map(([lon, lat]) => beyondProject(lon, lat)),
      })),
    [set],
  );
  const home = fitBox(dots, 300);
  useEffect(() => {
    control.current?.flyTo(fitBox(dots, 300));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the set changes
  }, [set.id]);

  const sel = set.places.find((p) => p.id === picked) ?? null;

  const top = (
    <>
      <PanelTitle kicker="Beyond the Bible" view="beyond" sub="Places behind other scriptures on the site, on the same kind of map.">
        {set.title}
      </PanelTitle>
      <ul className="flex flex-wrap gap-1.5" aria-label="Sets of places">
        {BEYOND.map((s) => (
          <li key={s.id}>
            <button
              onClick={() => {
                setSet(s.id);
                setPicked(null);
              }}
              aria-pressed={s.id === set.id}
              className={`min-h-11 rounded-full border px-3 text-sm ${
                s.id === set.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-paper text-ink hover:bg-raised"
              }`}
            >
              {s.short}
            </button>
          </li>
        ))}
      </ul>
    </>
  );

  const map = (
    <>
      {failed && (
        <p className="mb-2 text-sm text-muted">
          The map couldn&apos;t be loaded.{" "}
          <button className="min-h-11 text-accent hover:underline" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>
        </p>
      )}
      <MapView
        outline={outline}
        initial={home}
        home={home}
        homeLabel="Back to this set's places"
        dots={dots}
        picked={picked}
        pick={(id) => setPicked(id === picked ? null : id)}
        routes={routes}
        controlRef={control}
        world={WORLD}
        label={`Map: ${set.title}, ${set.places.length} places`}
        lit={overRow}
        onPoint={setOverPin}
      />
    </>
  );

  const below = (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      {[2, 1, 0].map((c) => (
        <li key={c} className="flex items-center gap-1">
          <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden className="tp-map">
            <Dot c={c} r={4.5} />
          </svg>
          {BEYOND_SURE[c]}
        </li>
      ))}
      {set.routes && <li>Lines: rough sketches of traditional routes</li>}
    </ul>
  );

  const panel = (
    <>
      {sel && <PlaceCard place={sel} close={() => setPicked(null)} />}
      <div className="space-y-1">
        <p className="text-sm text-ink">
          <RefText text={set.intro} />
        </p>
        <p className="text-xs text-muted">{set.caution}</p>
      </div>
      <div>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-faint">The places ({set.places.length})</h3>
        <ul>
          {set.places.map((p) => {
            const lit = overRow === p.id || overPin === p.id;
            return (
              <li key={p.id} data-row-id={p.id}>
                <button
                  onClick={() => {
                    setPicked(p.id);
                    control.current?.flyTo(fitBox([pos(p)], 400));
                  }}
                  onMouseEnter={() => setOverRow(p.id)}
                  onMouseLeave={() => setOverRow(null)}
                  onFocus={() => setOverRow(p.id)}
                  onBlur={() => setOverRow(null)}
                  aria-pressed={picked === p.id}
                  className={`flex min-h-11 w-full items-start gap-2 rounded-xl px-2 py-1.5 text-left outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent ${lit || picked === p.id ? "bg-raised" : ""}`}
                  style={{ boxShadow: lit ? "inset 3px 0 0 var(--accent)" : undefined }}
                >
                  <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden className="tp-map mt-1 shrink-0">
                    <Dot c={p.c} r={4.5} />
                  </svg>
                  <span>
                    <span className="font-semibold text-ink">{p.n}</span> <span className="text-sm text-muted">{p.note}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );

  return <MapStage label={`${set.title}: its places`} top={top} map={map} below={below} panel={panel} />;
}

function PlaceCard({ place, close }: { place: BeyondPlace; close: () => void }) {
  return (
    <article className="space-y-2 border-l-2 border-accent pl-3" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-serif text-xl font-semibold text-ink">{place.n}</h3>
        <button onClick={close} className="-mr-2 h-11 w-11 shrink-0 rounded-lg text-sm text-muted hover:bg-raised" aria-label="Close">
          ✕
        </button>
      </div>
      <p className="text-ink"><RefText text={place.note} /></p>
      <p className="text-sm text-muted">
        <span className="font-semibold text-ink">{BEYOND_SURE[place.c]}.</span> {place.basis}
        {place.a ? " The dot marks a rough centre of a wider area." : ""}
      </p>
      {place.read && (
        <ul className="space-y-1 text-sm">
          {place.read.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="inline-flex min-h-11 items-center text-accent hover:underline">
                Read {r.label} →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
