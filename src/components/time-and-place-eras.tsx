"use client";
/**
 * Eras (Time and place, study lab, hub 7a62bb28): a slider across the periods of the biblical story. The map lights
 * up the places named in the chapters set in that era, over soft shapes for the rough reach of the main powers of the
 * time (hand-drawn, approximate; src/lib/time-and-place-eras.ts). Study lab v3 (hub 8d67bf83): the slider above the
 * map on a phone and in the panel beside it on a computer, with the era's powers and its places; a place pointed at in
 * the list lights its pin, and the reverse (time-and-place-stage.tsx).
 */
import { useMemo, useState } from "react";
import { project, spanLabel, type IndexPlace, type MapOutline } from "@/lib/time-and-place";
import { ERAS, POWERS } from "@/lib/time-and-place-eras";
import { MapView, WIDE, type MapDot, type MapRegion } from "./time-and-place-map";
import { MapStage, PanelTitle, useRevealRow } from "./time-and-place-stage";
import { RefText } from "./ref-link";

/** A phone shows this many of an era's places until "Show all". */
const PHONE_CHIPS = 12;

export function Eras({
  outline,
  index,
  picked,
  pick,
}: {
  outline: MapOutline | null;
  index: IndexPlace[] | null;
  picked: string | null;
  pick: (id: string) => void;
}) {
  const [ei, setEi] = useState(3);
  const era = ERAS[ei];
  const [overRow, setOverRow] = useState<string | null>(null);
  const [overPin, setOverPin] = useState<string | null>(null);
  useRevealRow(overPin);

  const dots: MapDot[] = useMemo(() => {
    if (!index) return [];
    const bit = 1 << ei;
    return index
      .filter((p) => p.x !== undefined && ((p.e ?? 0) & bit) !== 0)
      .map((p) => ({ id: p.id, n: p.n, x: p.x!, y: p.y!, c: p.c, a: p.a, w: p.w }));
  }, [index, ei]);

  const regions: MapRegion[] = useMemo(
    () =>
      era.powers.map((id, i) => {
        const pw = POWERS[id];
        const d = pw.shape.map(([lon, lat], k) => `${k ? "L" : "M"}${project(lon, lat).join(" ")}`).join("") + "Z";
        const [lx, ly] = project(pw.label[0], pw.label[1]);
        return { id, d, label: pw.name, sub: pw.when, lx, ly, tone: i % 2 };
      }),
    [era],
  );

  const top = (
    <>
      <PanelTitle kicker="Eras" view="eras" sub={`c. ${spanLabel(era.span)}`}>
        {era.name}
      </PanelTitle>
      <label className="block">
        <span className="sr-only">Era</span>
        <input
          type="range"
          min={0}
          max={ERAS.length - 1}
          step={1}
          value={ei}
          onChange={(e) => setEi(Number(e.target.value))}
          className="h-11 w-full accent-[var(--accent)]"
          aria-valuetext={`${era.name}, ${spanLabel(era.span)}`}
        />
      </label>
      <div className="-mt-2 flex justify-between text-[10px] text-faint" aria-hidden>
        <span>Patriarchs</span>
        <span>Rome</span>
      </div>
    </>
  );

  const [allChips, setAllChips] = useState(-1); // the era whose whole list is open on a phone
  const chipsOpen = allChips === ei;
  const top60 = dots
    .slice()
    .sort((a, b) => (b.w ?? 0) - (a.w ?? 0))
    .slice(0, 60);

  const panel = (
    <>
      <div className="space-y-2">
        <p className="text-sm text-ink">{era.dates}</p>
        {era.note && (
          <p className="text-sm text-muted">
            <RefText text={era.note} />
          </p>
        )}
        <ul className="space-y-1 text-sm text-muted">
          {regions.map((g) => (
            <li key={g.id} className="flex items-center gap-2">
              <span
                className={`inline-block h-3 w-5 shrink-0 rounded-sm border border-dashed ${g.tone ? "border-muted bg-raised" : "border-accent bg-accent-soft"}`}
                aria-hidden
              />
              <span>
                <span className="font-semibold text-ink">{g.label}</span>: {g.sub} (approximate reach)
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-faint">
          {index ? `${dots.length} places named in the books and chapters set in this era.` : "Loading places…"} Shapes are rough sketches of
          each power&apos;s reach, not borders.
        </p>
      </div>
      {/* the map in words: the lit places, the most often named first */}
      {dots.length > 0 && (
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-faint">These places as a list</h3>
          {/* (a phone shows the first 12 until "Show all"; CSS only, the same markup on every screen) */}
          <ul id="tp-era-places" className="flex flex-wrap gap-1.5">
            {top60.map((d, i) => {
              const lit = overRow === d.id || overPin === d.id || picked === d.id;
              return (
                <li key={d.id} data-row-id={d.id} className={i >= PHONE_CHIPS && !chipsOpen && picked !== d.id ? "hidden lg:block" : undefined}>
                  <button
                    onClick={() => pick(d.id)}
                    onMouseEnter={() => setOverRow(d.id)}
                    onMouseLeave={() => setOverRow(null)}
                    onFocus={() => setOverRow(d.id)}
                    onBlur={() => setOverRow(null)}
                    aria-pressed={picked === d.id}
                    className={`min-h-11 rounded-full border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${lit ? "border-accent bg-accent-soft text-ink" : "border-line bg-paper text-ink hover:bg-raised"}`}
                  >
                    {d.n}
                    {d.c === 0 ? " (uncertain)" : ""}
                  </button>
                </li>
              );
            })}
          </ul>
          {top60.length > PHONE_CHIPS && (
            <button
              type="button"
              aria-expanded={chipsOpen}
              aria-controls="tp-era-places"
              onClick={() => setAllChips(chipsOpen ? -1 : ei)}
              className="mt-1 min-h-11 text-sm font-medium text-accent hover:underline lg:hidden"
            >
              {chipsOpen ? "Show fewer" : `Show all ${top60.length}`}
            </button>
          )}
          {dots.length > 60 && <p className="mt-1 text-xs text-faint">The 60 most often named of {dots.length}. Find a place above for the rest.</p>}
        </div>
      )}
    </>
  );

  return (
    <MapStage
      label={`${era.name}: its powers and places`}
      top={top}
      map={
        <MapView
          outline={outline}
          initial={WIDE}
          home={WIDE}
          homeLabel="The whole region"
          dots={dots}
          picked={picked}
          pick={pick}
          regions={regions}
          label={`${era.name}: ${dots.length} places`}
          lit={overRow}
          onPoint={setOverPin}
        />
      }
      panel={panel}
    />
  );
}
