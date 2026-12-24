"use client";
/**
 * Journeys (Time and place, study lab, hub 7a62bb28): a route drawn on the map and played stop by stop, the map
 * following, each stop with its KJV verses. Stops and references are curated in src/lib/time-and-place-journeys.ts
 * and resolved (coordinates, checked references) into public/places/journeys.json by scripts/build-places.mts.
 * Study lab v3 (hub 8d67bf83): the map in the middle, the journey, the player, the stop and every stop in the panel
 * beside it (time-and-place-stage.tsx); a stop pointed at in the list lights its pin, and the reverse.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { findBook } from "@/lib/catalog";
import { fetchBook, type BookFile } from "@/lib/chapter-store";
import { noteLab } from "@/lib/lab-badges";
import { MARK_LABEL, SURE_LABEL, type MapOutline } from "@/lib/time-and-place";
import type { Journey, JourneyGroup } from "@/lib/time-and-place-journeys";
import { ERAS } from "@/lib/time-and-place-eras";
import { MapView, fitBox, loadJson, type MapApi, type MapDot, type MapRoute } from "./time-and-place-map";
import { MapStage, PanelRule, PanelTitle, useRevealRow } from "./time-and-place-stage";
import { RefText, foundRef, RefLink } from "./ref-link";

const KJV = ["kjv"];

const STEP_MS = 3500;
const field = "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink";
const GROUPS: JourneyGroup[] = ["Old Testament", "The Gospels", "Paul"];

/**
 * Where to open: a journey, and if asked for from a chapter, its route and stop. `play`: start playing at once (the
 * Start step); `k`: a fresh number each time it is asked for, so asking again starts it again.
 */
export type JourneyStart = { id: string; route?: number; step?: number; play?: boolean; k?: number };

/** `start`: the journey to open on (?journey=paul2, or a chapter's "Follow" button); an unknown id falls back to the first. */
export function Journeys({ outline, openPlace, start }: { outline: MapOutline | null; openPlace: (id: string) => void; start?: JourneyStart }) {
  const [data, setData] = useState<Journey[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [jid, setJid] = useState(start?.id ?? "abraham");
  const [ri, setRi] = useState(start?.route ?? 0);
  const [step, setStep] = useState(start?.step ?? 0);
  // (with reduced motion it still steps, but the map jumps instead of gliding: MapView's flyTo)
  const [playing, setPlaying] = useState(!!start?.play);
  const [overRow, setOverRow] = useState<string | null>(null); // a stop pointed at in the list: its pin lights
  const [overPin, setOverPin] = useState<string | null>(null); // a pin pointed at: its stop lights
  useRevealRow(overPin);
  const [texts, setTexts] = useState<Record<string, BookFile>>({});
  const control = useRef<MapApi | null>(null);

  useEffect(() => {
    let live = true;
    loadJson<Journey[]>("/places/journeys.json").then(
      (d) => {
        if (live) {
          setData(d);
          setFailed(!d || !d.length); // (a missing file is a failure, not endless loading)
        }
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  const journey = data?.find((j) => j.id === jid) ?? data?.[0] ?? null;
  const route = journey ? (journey.routes[ri] ?? journey.routes[0]) : null;
  const stops = useMemo(() => route?.stops ?? [], [route]);
  const at = Math.min(step, Math.max(0, stops.length - 1));
  const stop = stops[at];
  const stopId = stop?.id;
  useEffect(() => {
    if (stopId) noteLab("places", stopId.split("/")[0]); // (the Cartographer badge: each place once)
  }, [stopId]);

  const choose = (id: string, r = 0) => {
    setJid(id);
    setRi(r);
    setStep(0);
    setPlaying(false);
  };

  // The map follows: the whole route when a journey or route is chosen, then each leg
  const routeKey = `${journey?.id}:${route?.id}`;
  const lastRoute = useRef("");
  useEffect(() => {
    const c = control.current;
    if (!c || !stops.length) return;
    if (lastRoute.current !== routeKey) {
      const first = !lastRoute.current;
      lastRoute.current = routeKey;
      c.set(fitBox(stops, 300));
      if (!(first && at > 0)) return; // (opened on a later stop: fly on to it)
    }
    const leg = at > 0 ? [stops[at - 1], stops[at]] : [stops[at]];
    c.flyTo(fitBox(leg, 320));
  }, [routeKey, at, stops]);

  // Play: one stop every few seconds, stopping at the end
  useEffect(() => {
    if (!playing || !stops.length) return; // (asked to play before the stops arrive: wait for them)
    if (at >= stops.length - 1) {
      const t = setTimeout(() => setPlaying(false), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep(at + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, at, stops.length]);

  // KJV text for this stop's verses
  const needBooks = useMemo(() => Array.from(new Set((stop?.r ?? []).map((r) => r[0]))), [stop]);
  useEffect(() => {
    let live = true;
    for (const b of needBooks)
      if (!texts[b])
        fetchBook("bible", "kjv", b)
          .then((bf) => live && setTexts((t) => ({ ...t, [b]: bf })))
          .catch(() => {});
    return () => {
      live = false;
    };
  }, [needBooks, texts]);

  const dots: MapDot[] = useMemo(() => stops.map((s, i) => ({ id: `${s.id}#${i}`, n: s.n, x: s.x, y: s.y, c: s.mark ? 0 : s.c, num: i + 1 })), [stops]); // (a dashed pin: not firm)
  const routes: MapRoute[] = useMemo(() => {
    if (!journey || !route) return [];
    const out: MapRoute[] = [];
    journey.routes.forEach((r) => {
      if (r.id === route.id) return;
      out.push({ id: r.id, pts: r.stops.map((s) => [s.x, s.y] as [number, number]), kind: "alt", label: r.label });
    });
    const pts = stops.map((s) => [s.x, s.y] as [number, number]);
    out.push({ id: `${route.id}-ahead`, pts: pts.slice(at), kind: "ahead" });
    out.push({ id: `${route.id}-done`, pts: pts.slice(0, at + 1), kind: "main" });
    return out;
  }, [journey, route, stops, at]);

  if (failed)
    return (
      <p className="text-sm text-muted">
        The journeys couldn&apos;t be loaded.{" "}
        <button className="min-h-11 text-accent hover:underline" onClick={() => setAttempt((a) => a + 1)}>
          Try again
        </button>
      </p>
    );
  if (!data || !journey || !route || !stop) return <p className="text-sm text-muted">Loading journeys…</p>;

  const name = (b: string) => findBook("bible", b)?.name ?? b;
  const verse = (b: string, c: number, v: number) => texts[b]?.chapters[String(c)]?.verses.find((x) => x.v === String(v))?.t;
  const era = ERAS.find((e) => e.id === journey.era);
  const btn = "flex min-h-11 items-center justify-center rounded-xl border border-line bg-paper px-3 text-sm text-ink hover:bg-raised disabled:opacity-40";
  const go = (i: number) => {
    setPlaying(false);
    setStep(i);
  };

  const top = (
    <>
      <PanelTitle kicker="Journey" view="journeys" sub={`${stops.length} stops${era ? ` · ${era.name}` : ""}`}>
        {journey.title}
      </PanelTitle>
      <label className="block">
        <span className="sr-only">Journey</span>
        <select className={field} value={journey.id} onChange={(e) => choose(e.target.value)}>
          {GROUPS.map((g) => (
            <optgroup key={g} label={g}>
              {data
                .filter((j) => j.group === g)
                .map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {/* the player: under the map on a phone too (the panel's first part) */}
      <div className="flex items-center gap-2">
        <button className={`${btn} w-11 px-0`} disabled={at === 0} onClick={() => go(at - 1)} aria-label="Previous stop">
          ←
        </button>
        <button
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink shadow"
          onClick={() => {
            if (!playing && at >= stops.length - 1) setStep(0);
            setPlaying(!playing);
          }}
        >
          <span aria-hidden>{playing ? "❚❚" : "▶"}</span>
          {playing ? "Pause" : at >= stops.length - 1 ? "Play again" : at > 0 ? "Play on" : "Play the journey"}
        </button>
        <button className={`${btn} w-11 px-0`} disabled={at >= stops.length - 1} onClick={() => go(at + 1)} aria-label="Next stop">
          →
        </button>
      </div>
      <div>
        <p className="mb-1 text-xs text-muted" aria-live="polite">
          Stop {at + 1} of {stops.length}: <span className="text-ink">{stop.n}</span>
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Stops" aria-valuemin={1} aria-valuemax={stops.length} aria-valuenow={at + 1}>
          <div className="h-full rounded-full bg-accent" style={{ width: `${((at + 1) / stops.length) * 100}%` }} />
        </div>
      </div>
    </>
  );

  const map = (
    <MapView
      outline={outline}
      initial={fitBox(stops, 300)}
      home={fitBox(stops, 300)}
      homeLabel="The whole route"
      dots={dots}
      picked={`${stop.id}#${at}`}
      pick={(id) => {
        const i = Number(id.split("#")[1]);
        if (Number.isFinite(i)) go(i);
      }}
      routes={routes}
      controlRef={control}
      label={`${journey.title}: ${stops.length} stops`}
      lit={overRow}
      onPoint={setOverPin}
    />
  );

  const below = (
    <div className="space-y-2">
      <p className="text-xs text-faint">The lines join the stops in order. They are not the exact roads or sea lanes taken. A dashed pin is not a firm site.</p>
      <p className="max-w-3xl text-sm text-muted">
        <RefText text={journey.summary} />
      </p>
      {era && (
        <p className="text-xs text-muted">
          Era: {era.name}. {era.dates}
        </p>
      )}
    </div>
  );

  const panel = (
    <>
      {journey.caution && <p className="border-l-2 border-accent pl-3 text-sm text-ink">{journey.caution}</p>}
      {journey.routes.length > 1 && (
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-faint">Proposed route</p>
          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label="Proposed route"
            onKeyDown={(e) => {
              const n = journey.routes.length;
              const cur = journey.routes.indexOf(route);
              const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const next = (cur + d + n) % n;
              choose(journey.id, next);
              const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]");
              btns[next]?.focus();
            }}
          >
            {journey.routes.map((r, i) => (
              <button
                key={r.id}
                role="radio"
                aria-checked={r.id === route.id}
                tabIndex={r.id === route.id ? 0 : -1}
                onClick={() => choose(journey.id, i)}
                className={`min-h-11 rounded-full border px-3 text-sm ${
                  r.id === route.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-paper text-ink hover:bg-raised"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {route.note && (
            <p className="mt-1 text-xs text-muted">
              <RefText text={route.note} />
            </p>
          )}
        </div>
      )}

      <article className="space-y-3 border-l-2 border-accent pl-3">
        <div>
          <h3 className="font-serif text-xl font-semibold text-ink">
            {at + 1}. {stop.n}
          </h3>
          {stop.note && (
            <p className="text-ink">
              <RefText text={stop.note} />
            </p>
          )}
          {stop.mark ? (
            <p className="text-sm text-muted">
              {stop.m && stop.m !== stop.n && !stop.g ? `${stop.mark === "tradition" ? "Traditionally identified with" : "Shown at"} ${stop.m}. ` : ""}
              <span className="font-semibold text-ink">{MARK_LABEL[stop.mark]}:</span> {stop.why}
            </p>
          ) : stop.g ? (
            <p className="text-sm text-muted">The region of {stop.n}: the dot only marks roughly where it lay.</p>
          ) : (
            <p className="text-sm text-muted">
              {stop.m && stop.m !== stop.n ? `Identified with ${stop.m}. ` : ""}
              <span className="font-semibold">{SURE_LABEL[stop.c]}</span>
              {stop.c === 0 ? ": this location is uncertain or one proposal among several." : "."}
              {stop.a ? " The dot marks a wider area (an island, a river or a stretch of country), not one spot." : ""}
            </p>
          )}
        </div>
        <ul className="space-y-2">
          {stop.r.map(([b, c, v0, v1]) => {
            const vs = Array.from({ length: v1 - v0 + 1 }, (_, k) => v0 + k);
            return (
              <li key={`${b}${c}:${v0}`} className="text-ink">
                <span className="mr-1 text-sm font-semibold">
                  <RefLink
                    r={foundRef({ book: b, chapter: c, verse: v0, endVerse: v1 > v0 ? v1 : undefined }, `${name(b)} ${c}:${v0}${v1 > v0 ? `-${v1}` : ""}`)}
                    versions={KJV}
                    className="text-accent hover:underline"
                  />
                </span>
                <span className="font-serif">
                  {vs.map((v) => (
                    <span key={v}>
                      {vs.length > 1 && <sup className="mr-0.5 text-faint">{v}</sup>}
                      {verse(b, c, v) ?? "…"}{" "}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-faint">KJV.</p>
        <button onClick={() => openPlace(stop.id)} className="min-h-11 text-sm text-accent hover:underline">
          Open the place page for {stop.n} →
        </button>
      </article>

      <PanelRule />
      {/* the map in words: every stop in order, each lighting its pin */}
      <div>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-faint">All {stops.length} stops as a list</h3>
        <ol>
          {stops.map((s, i) => {
            const id = `${s.id}#${i}`;
            const lit = overRow === id || overPin === id;
            const here = i === at;
            return (
              <li key={id} data-row-id={id}>
                <button
                  onClick={() => go(i)}
                  onMouseEnter={() => setOverRow(id)}
                  onMouseLeave={() => setOverRow(null)}
                  onFocus={() => setOverRow(id)}
                  onBlur={() => setOverRow(null)}
                  aria-current={here ? "step" : undefined}
                  className={`flex min-h-11 w-full items-start gap-3 rounded-xl px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${lit || here ? "bg-raised" : ""}`}
                  style={{ boxShadow: lit ? "inset 3px 0 0 var(--accent)" : undefined }}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-accent text-xs font-bold tabular-nums ${i <= at ? "bg-accent text-accent-ink" : "text-ink"} ${s.mark || s.c === 0 ? "border-dashed" : ""}`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-ink ${here ? "font-semibold" : ""}`}>
                      <span className="sr-only">{i + 1}. </span>
                      {s.n}
                    </span>
                    <span className="block text-xs text-faint">
                      {s.r.length ? `${name(s.r[0][0])} ${s.r[0][1]}:${s.r[0][2]}` : ""}
                      {s.mark ? ` · ${MARK_LABEL[s.mark].toLowerCase()}` : ""}
                    </span>
                    {s.note && <span className="block text-xs text-muted">{s.note}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );

  return <MapStage label={`${journey.title}: the journey`} top={top} map={map} below={below} panel={panel} />;
}
