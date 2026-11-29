"use client";
/**
 * Garland, v2 (my brother's idea, Nov 28; v2 approved Nov 29: "I like your suggestions. Lets do it all."): a wreath or
 * an arch dressed with XP (src/lib/garland.ts has the rules and the unlock table; garland-art.tsx draws it). Loaded only
 * after the private lab's founder gate passes (founder-gate.tsx).
 *
 * Tap a place on the vine to hang a piece (leaves, flowers, a pinned verse, a rare ornament, a season ornament) or take
 * one off, which frees its XP to spend again. Below: the strand (material and craft), the leaves and ribbon, the
 * milestones (levels 20 to 60), the Finds drawer, the seasons, and "Save as image". "See it as" previews the page for
 * a reader at any level from 3 to 60, or a sample garland (this device only; changes are off while previewing).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { GarlandArt } from "./garland-art";
import { LockedGarland, UnlockTable } from "./garland-unlocks";
import { useStats } from "./progress-panel";
import { levelOf, xpForLevel, xpOf } from "@/lib/achievements";
import { chapterTitle, DEFAULT_VERSIONS, findBook, getVersion, readHref } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import { FINDS, knownFound, useFinds } from "@/lib/finds";
import {
  BACKDROPS,
  CANDLES,
  CENTRES,
  cleanTitle,
  COLOURS,
  CRAFTS,
  craftLevel,
  craftXp,
  CROWNS,
  finishedBooks,
  FLANKS,
  frameCost,
  GARLAND_MAX_LEVEL,
  GARLAND_MIN_LEVEL,
  GLOW,
  ILLUMINATED,
  INNER_FIRST,
  LANTERNS,
  MASTERWORK,
  MILESTONE,
  nextCapLevel,
  PIECES,
  pieceOf,
  previewValue,
  raresAt,
  RIBBONS,
  SAMPLE_FOUND,
  SAMPLE_LEVELS,
  sampleDesign,
  saveDesign,
  setPreview,
  SHAPES,
  shown,
  slotsAt,
  STANDS,
  STORY,
  strandOf,
  STRANDS,
  useGarland,
  versesAt,
  VINES,
  type Design,
  type GarlandItem,
  type Option,
  type Piece,
  type PieceKind,
  type VerseRef,
} from "@/lib/garland";
import { getGroups } from "@/lib/groups";
import { keptVerified } from "@/lib/issued-badges";
import { PRIVATE_LAB_PATH } from "@/lib/private-lab";
import { findRefs } from "@/lib/refs";
import { seasonOpen, TRADITIONS, windowWords } from "@/lib/seasons";
import { getSettings, useMediaQuery } from "@/lib/settings";
import { useStudy } from "@/lib/study";

const n = (x: number) => x.toLocaleString();
const PREVIEW_LEVELS: number[] = [];
for (let l = 3; l <= GARLAND_MAX_LEVEL; l++) PREVIEW_LEVELS.push(l);
const KIND_NAMES: Record<PieceKind, string> = { leaf: "Leaves and berries", flower: "Flowers and fruit", verse: "Pinned verse", rare: "Rare ornaments", season: "Season ornaments" };

const refLabel = (r: { work: string; book: string; chapter: number; verse?: string }) => `${chapterTitle(findBook(r.work, r.book), r.chapter, r.book)}${r.verse ? `:${r.verse}` : ""}`;

/** A verse's text in the version it was pinned from (null while loading, "" when it can't be read). */
async function verseText(r: VerseRef): Promise<string> {
  const file = await fetchBook(r.work, r.ver, r.book);
  const verses = file.chapters[String(r.chapter)]?.verses ?? [];
  const v = verses.find((x) => x.v === r.verse);
  if (!v) return "";
  if (!v.cont) return v.t;
  // a verse printed together with another: show the cell that holds it
  const [c, vv] = v.cont.split(":");
  return (file.chapters[c]?.verses ?? []).find((x) => x.v === vv)?.t ?? "";
}
function useVerseText(r: VerseRef | undefined): string | null {
  const key = r ? `${r.work}/${r.ver}/${r.book}/${r.chapter}/${r.verse}` : "";
  const [got, setGot] = useState<{ key: string; text: string } | null>(null);
  useEffect(() => {
    if (!r) return;
    let live = true;
    verseText(r).then(
      (text) => live && setGot({ key, text }),
      () => live && setGot({ key, text: "" }),
    );
    return () => {
      live = false;
    };
    // the key covers every field of r
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return got && got.key === key ? got.text : null;
}

/** The tap card of a pinned verse: its text exactly as written, the reference and the version. */
function VerseCard({ r }: { r: VerseRef }) {
  const text = useVerseText(r);
  const v = getVersion(r.ver);
  return (
    <figure className="space-y-1.5 rounded-xl border border-line bg-raised p-3">
      <blockquote className="font-serif text-ink">{text === null ? <span className="text-sm text-faint">Loading the verse…</span> : text || <span className="text-sm text-muted">This verse&apos;s text couldn&apos;t be loaded.</span>}</blockquote>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted">
        <span>
          {refLabel(r)}
          {v ? ` · ${v.abbr}` : ""}
        </span>
        <Link href={readHref({ work: r.work, book: r.book, chapter: r.chapter }, [r.ver], r.verse)} className="text-accent hover:underline">
          Read it →
        </Link>
      </figcaption>
    </figure>
  );
}

/** Choose a verse to pin: from highlights and favorites, or typed as a reference. */
function VersePicker({ onPick, onCancel }: { onPick: (r: VerseRef) => void; onCancel: () => void }) {
  const { items } = useStudy();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const saved = useMemo(() => {
    const seen = new Set<string>();
    const out: { work: string; book: string; chapter: number; verse: string; kind: string; at: number }[] = [];
    for (const it of items.values()) {
      if ((it.kind !== "highlight" && it.kind !== "favorite") || !it.verse) continue;
      const k = `${it.work}/${it.book}/${it.chapter}:${it.verse}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ work: it.work, book: it.book, chapter: it.chapter, verse: it.verse, kind: it.kind, at: it.createdAt });
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 40);
  }, [items]);
  const pick = async (r: { work: string; book: string; chapter: number; verse: string }) => {
    const ver = getSettings().versions[r.work]?.[0] ?? DEFAULT_VERSIONS[r.work]?.[0];
    if (!ver) {
      setErr("That text can't be pinned yet.");
      return;
    }
    setBusy(true);
    setErr("");
    const ref: VerseRef = { work: r.work, book: r.book, chapter: r.chapter, verse: r.verse, ver };
    const text = await verseText(ref).catch(() => "");
    setBusy(false);
    if (!text) setErr(`Couldn't find the text of ${refLabel(r)}. Check the reference, or try again when online.`);
    else onPick(ref);
  };
  const find = () => {
    const f = findRefs(typed.trim())[0];
    if (!f || !f.verse) {
      setErr("Type a book, chapter and verse, like John 3:16 or Psalm 23:1.");
      return;
    }
    void pick({ work: f.ref.work, book: f.ref.book, chapter: f.ref.chapter, verse: f.verse });
  };
  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          find();
        }}
        className="flex gap-2"
      >
        <label className="sr-only" htmlFor="garland-ref">
          A verse reference
        </label>
        <input
          id="garland-ref"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="John 3:16"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-ink"
          autoComplete="off"
          maxLength={40}
        />
        <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink disabled:opacity-60">
          Pin
        </button>
      </form>
      {err && (
        <p role="alert" className="text-sm text-muted">
          {err}
        </p>
      )}
      {saved.length ? (
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">From your highlights and favorites</p>
          <ul className="max-h-56 space-y-1 overflow-y-auto">
            {saved.map((s) => (
              <li key={`${s.work}/${s.book}/${s.chapter}:${s.verse}`}>
                <button type="button" disabled={busy} onClick={() => void pick(s)} className="flex min-h-10 w-full items-center justify-between rounded-lg px-2 text-left text-sm text-ink hover:bg-raised">
                  <span>{refLabel(s)}</span>
                  <span className="text-xs text-faint">{s.kind === "favorite" ? "♥ favorite" : "highlight"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-faint">Highlight or favorite a verse while reading and it shows here, ready to pin.</p>
      )}
      <button type="button" onClick={onCancel} className="text-sm text-accent hover:underline">
        Cancel
      </button>
    </div>
  );
}

function Swatches({ value, level, onPick, label }: { value: string; level: number; onPick: (id: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {COLOURS.map((c) => {
        const locked = c.level > level;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={value === c.id}
            aria-label={locked ? `${c.name}, opens at level ${c.level}` : c.name}
            title={locked ? `${c.name}: level ${c.level}` : c.name}
            disabled={locked}
            onClick={() => onPick(c.id)}
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${value === c.id ? "border-accent" : "border-line"} disabled:cursor-not-allowed`}
          >
            <span className="block h-6 w-6 rounded-full" style={{ background: locked ? "#9a958c" : c.hex }} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

/** One choice from a list (shape, strand, craft, leaves, ribbon, a milestone): its cost, or the level it opens at. */
function Chips({ list, value, level, room, onPick, label }: { list: Option[]; value: string; level: number; room: (o: Option) => boolean; onPick: (id: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {list.map((o) => {
        const locked = o.level > level;
        const dear = !locked && value !== o.id && !room(o);
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            disabled={locked || dear}
            onClick={() => onPick(o.id)}
            title={o.note}
            className={`min-h-10 rounded-xl border px-3 text-left text-sm ${value === o.id ? "border-accent bg-accent-soft text-accent" : "border-line text-ink hover:bg-raised"} disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent`}
          >
            <span className="block font-medium">{o.name}</span>
            <span className="block text-[11px] text-muted">{locked ? `Level ${o.level}` : o.xp ? `${n(o.xp)} XP${dear ? ", not enough free" : ""}` : "Free"}</span>
          </button>
        );
      })}
    </div>
  );
}

/** An on/off milestone or extra: its cost, or the level it opens at. */
function Toggle({ o, on, level, free, onChange, note }: { o: Option; on: boolean; level: number; free: number; onChange: (on: boolean) => void; note?: string }) {
  const locked = o.level > level;
  return (
    <label className={`flex min-h-11 items-center justify-between gap-3 text-sm ${locked ? "text-faint" : "text-ink"}`}>
      <span>
        {o.name} <span className="text-xs text-muted">{locked ? `level ${o.level}` : o.xp ? `${n(o.xp)} XP` : "free"}</span>
        {(note ?? o.note) && <span className="block text-xs text-muted">{note ?? o.note}</span>}
      </span>
      <input type="checkbox" className="h-5 w-5 shrink-0" checked={on && !locked} disabled={locked || (!on && o.xp > free)} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

const Heading = ({ children }: { children: string }) => <p className="text-xs font-semibold uppercase tracking-wide text-faint">{children}</p>;

/* ---------------- the saved image ---------------- */

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
/** The garland as a PNG (drawn on a canvas on this device), or as the SVG itself where the canvas can't be read back (old Safari). Nothing is uploaded. */
async function saveImage(svg: SVGSVGElement): Promise<"png" | "svg"> {
  const vb = svg.viewBox.baseVal;
  const W = 1400;
  const H = Math.round((W * vb.height) / Math.max(1, vb.width));
  let xml = new XMLSerializer().serializeToString(svg);
  if (xml.indexOf("http://www.w3.org/2000/svg") < 0) xml = xml.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  xml = xml.replace("<svg", `<svg width="${W}" height="${H}"`);
  const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  try {
    const url = URL.createObjectURL(svgBlob);
    // the address is let go once the image loads or fails, or after a minute whatever happens
    const drop = setTimeout(() => URL.revokeObjectURL(url), 60_000);
    const img = new Image();
    await new Promise<void>((ok, fail) => {
      img.onload = () => {
        clearTimeout(drop);
        ok();
      };
      img.onerror = () => {
        clearTimeout(drop);
        URL.revokeObjectURL(url);
        fail(new Error("image"));
      };
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, W, H);
    URL.revokeObjectURL(url);
    // a tainted canvas throws here (or gives null): fall back to the SVG file
    const png = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
    if (!png) throw new Error("png");
    download(png, "my-garland.png");
    return "png";
  } catch {
    download(svgBlob, "my-garland.svg");
    return "svg";
  }
}

type FindsProps = { level: number; hooks: number; hung: string[]; editable: boolean; onHang: (id: string) => void; onTakeDown: (place: number) => void };

export function GarlandView() {
  const stats = useStats();
  const { ready, items: studyItems } = useStudy();
  const found = useFinds();
  const realXp = xpOf(stats);
  const real = levelOf(realXp).level;
  const { design: own, preview } = useGarland();
  const level = preview?.level ?? real;
  const sample = !!preview?.sample;
  const design = sample ? sampleDesign(level, preview?.backdrop) : own;
  const xp = sample ? Number.MAX_SAFE_INTEGER : preview ? xpForLevel(level) : realXp;
  const viewOnly = preview !== null;
  const s = shown(design, level, xp, sample ? SAMPLE_FOUND : found);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)", true);
  const books = useMemo(() => (sample ? ["bible/gen", "bible/rut", "bible/jon", "bible/mrk", "bible/jhn", "bible/jas"] : finishedBooks(studyItems.values())), [sample, studyItems]);
  const [sel, setSel] = useState<number | null>(null);
  const [picking, setPicking] = useState<"slot" | "centre" | null>(null);
  const [lastColour, setLastColour] = useState("forest");
  const [Finds, setFinds] = useState<ComponentType<FindsProps> | null>(null);
  const [findsOpen, setFindsOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState("");
  const exportRef = useRef<SVGSVGElement | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);

  // the Finds drawer's code loads when it's first opened
  useEffect(() => {
    if (!findsOpen || Finds) return;
    let live = true;
    void import("./garland-finds").then((m) => live && setFinds(() => m.GarlandFinds));
    return () => {
      live = false;
    };
  }, [findsOpen, Finds]);
  // names the reader could letter on the Masterwork: their kept badges and their study-group names (offered, never filled in)
  useEffect(() => {
    if (level < MASTERWORK.level || viewOnly) return;
    let live = true;
    void keptVerified()
      .catch(() => [])
      .then((bs) => {
        if (!live) return;
        const all = [...bs.map((b) => b.n), ...getGroups().map((g) => g.me)].map(cleanTitle).filter(Boolean);
        setNames(all.filter((x, i) => all.indexOf(x) === i).slice(0, 6));
      });
    return () => {
      live = false;
    };
  }, [level, viewOnly]);
  // the saved image: drawn from a still copy once it's on the page
  useEffect(() => {
    if (!exporting || !exportRef.current) return;
    let live = true;
    void saveImage(exportRef.current).then((how) => {
      if (!live) return;
      setExporting(false);
      setSaved(how === "png" ? "Saved as a picture (PNG) on this device." : "This browser can't make a PNG here, so it saved the drawing as an SVG file instead.");
    });
    return () => {
      live = false;
    };
  }, [exporting]);

  const save = (d: Design) => {
    if (!viewOnly && ready) saveDesign(d);
  };
  const choose = (slot: number) => {
    setSel(sel === slot ? null : slot);
    setPicking(null);
  };
  const atSlot = sel === null ? undefined : design.items.find((it) => it.slot === sel);
  const showing = atSlot ? s.design.items.some((it) => it.slot === atSlot.slot) : false;

  const add = (p: Piece, ref?: VerseRef) => {
    if (sel === null) return;
    const it: GarlandItem = { slot: sel, piece: p.id, colour: lastColour, ...(ref ? { ref } : {}) };
    save({ ...design, items: [...design.items.filter((x) => x.slot !== sel), it] });
    setPicking(null);
  };
  const remove = (slot: number) => save({ ...design, items: design.items.filter((x) => x.slot !== slot) });
  const recolour = (slot: number, colour: string) => {
    setLastColour(colour);
    save({ ...design, items: design.items.map((x) => (x.slot === slot ? { ...x, colour } : x)) });
  };
  /** Can this piece go in the chosen place now? (why not, otherwise) */
  const why = (p: Piece): string | null => {
    if (p.level > level) return `Level ${p.level}`;
    if (p.season && !seasonOpen(p.season)) return "Out of season";
    const cap = s.caps[p.kind];
    if (s.used[p.kind] >= cap) {
      const next = nextCapLevel(p.kind === "verse" ? versesAt : raresAt, level);
      return next ? `${cap} of ${cap} hung, one more at level ${next}` : `${cap} of ${cap} hung`;
    }
    if (p.xp > s.free) return `Needs ${n(p.xp)} XP free`;
    return null;
  };
  /** Swapping a frame option: does the difference fit in the free XP? */
  const room = (patch: Partial<Design>) => frameCost({ ...s.design, ...patch }) - frameCost(s.design) <= s.free;

  const slotLabel = (slot: number) => {
    const it = s.design.items.find((x) => x.slot === slot);
    const p = it ? pieceOf(it.piece) : undefined;
    const where = slot >= INNER_FIRST ? `Inner ring, place ${slot - INNER_FIRST + 1}` : `Place ${slot + 1}`;
    return it && p ? `${where}: ${p.name}${it.ref ? `, ${refLabel(it.ref)}` : ""}` : `${where}: empty`;
  };
  /** Hang a find in the first empty special place (the places past this level's count stay as they are). */
  const hang = (id: string) => {
    const next = s.design.finds.slice();
    const free = next.indexOf("");
    if (free < 0 || next.indexOf(id) >= 0) return;
    next[free] = id;
    const all = design.finds.slice();
    for (let i = 0; i < next.length; i++) all[i] = next[i];
    save({ ...design, finds: all });
  };
  const takeDown = (place: number) => save({ ...design, finds: design.finds.map((f, i) => (i === place ? "" : f)) });
  const verses = s.design.items.filter((it) => it.ref);
  const kinds: PieceKind[] = ["leaf", "flower", "verse", "rare", ...(design.seasons.length ? (["season"] as PieceKind[]) : [])];
  const strand = strandOf(s.design.strand);
  const craftOptions: Option[] = CRAFTS.map((c) => ({ id: c.id, name: c.name, note: c.note, level: craftLevel(strand.id, c.id), xp: craftXp(strand.id, c.id) }));
  const placeName = sel === null ? "" : sel >= INNER_FIRST ? `Inner ring, place ${sel - INNER_FIRST + 1}` : `Place ${sel + 1}`;
  const editable = !viewOnly && ready;
  const foundCount = knownFound(found);
  const centreLabel = s.design.centreRef ? refLabel(s.design.centreRef) : undefined;
  const titleValue = titleDraft ?? design.title;

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <p className="text-sm">
          <Link href={PRIVATE_LAB_PATH} className="text-accent hover:underline">
            ← Private lab
          </Link>
        </p>
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Garland</h1>
          <p className="text-muted">
            Level {real} · {n(realXp)} XP on this device. Dress your garland with XP: putting a piece on sets XP aside, taking it off gives it back to spend again. Spending XP here never lowers your level or XP.
          </p>
        </header>

        {/* the founder's preview of other levels, and the sample garlands */}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="garland-preview" className="text-muted">
            See it as
          </label>
          <select
            id="garland-preview"
            value={previewValue(preview)}
            onChange={(e) => {
              setSel(null);
              const v = e.target.value;
              const [num, scene] = v.replace("s", "").split("~");
              setPreview(v ? { level: Number(num), sample: v.charAt(0) === "s", ...(scene ? { backdrop: scene } : {}) } : null);
            }}
            className="min-h-10 rounded-xl border border-line bg-panel px-2 text-ink"
          >
            <option value="">Me (level {real})</option>
            <optgroup label="Sample garlands">
              {SAMPLE_LEVELS.map((l) => (
                <option key={`s${l}`} value={`s${l}`}>
                  A sample at level {l}
                </option>
              ))}
            </optgroup>
            <optgroup label={`Backdrops at level ${MILESTONE.scene}`}>
              {BACKDROPS.map((b) => (
                <option key={`b${b.id}`} value={`s${MILESTONE.scene}~${b.id}`}>
                  {b.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="My garland as a reader at">
              {PREVIEW_LEVELS.filter((l) => l !== real).map((l) => (
                <option key={l} value={l}>
                  Level {l}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        {viewOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-accent-soft px-3 py-2 text-sm text-ink">
            <span>{sample ? `A sample garland for a level ${level} reader. Changes are off while previewing.` : `Preview: as a level ${level} reader with ${n(xp)} XP. Changes are off while previewing; Progress shows it this way too.`}</span>
            <button type="button" onClick={() => setPreview(null)} className="min-h-9 rounded-lg px-2 font-medium text-accent hover:underline">
              Back to me
            </button>
          </div>
        )}

        {level < GARLAND_MIN_LEVEL ? (
          <LockedGarland level={level} />
        ) : (
          <>
            <div className="rounded-2xl border border-line bg-panel p-3">
              <GarlandArt
                design={s.design}
                level={level}
                editing={editable}
                selected={sel}
                onSlot={choose}
                slotLabel={slotLabel}
                animate={!still}
                books={books}
                centreLabel={centreLabel}
                label={`Your garland: ${s.design.items.length} ${s.design.items.length === 1 ? "piece" : "pieces"}${level >= MILESTONE.illum && s.design.illum ? ", illuminated" : ""}`}
                className="mx-auto w-full max-w-md"
              />
              {editable && sel === null && <p className="text-center text-xs text-faint">Tap a place on the vine to hang something there.</p>}
              {!viewOnly && !ready && (
                <p role="status" className="text-center text-xs text-faint">
                  Loading your saved verses and XP…
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button type="button" onClick={() => setExporting(true)} disabled={exporting} className="min-h-10 rounded-xl border border-line px-3 text-sm font-medium text-ink hover:bg-raised disabled:opacity-60">
                  {exporting ? "Saving…" : "Save as image"}
                </button>
              </div>
              {saved && (
                <p role="status" className="mt-1 text-center text-xs text-muted">
                  {saved} Nothing is uploaded.
                </p>
              )}
              {exporting && (
                <div className="hidden" aria-hidden>
                  <GarlandArt design={s.design} level={level} books={books} centreLabel={centreLabel} background="#f7f3ea" svgRef={exportRef} />
                </div>
              )}
            </div>

            {/* the budget */}
            <section aria-label="Your XP" className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-ink">
                  <span className="font-semibold tabular-nums">{sample ? "—" : n(s.free)}</span> XP free
                </span>
                <span className="text-xs tabular-nums text-muted">{sample ? `${n(s.spent)} XP in this sample` : `${n(s.spent)} of ${n(xp)} set aside`}</span>
              </div>
              {!sample && (
                <div
                  role="progressbar"
                  aria-label="XP set aside"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={xp ? Math.round((s.spent / xp) * 100) : 0}
                  className="h-2.5 overflow-hidden rounded-full bg-line"
                >
                  <div className="h-full rounded-full bg-accent" style={{ width: `${xp ? Math.min(100, (s.spent / xp) * 100) : 0}%` }} />
                </div>
              )}
              <p className="text-xs text-muted">
                {s.slots} places on the vine · verses {s.used.verse} of {s.caps.verse} · rare {s.used.rare} of {s.caps.rare} · {s.hooks} special {s.hooks === 1 ? "place" : "places"} for finds
              </p>
              {s.away.length > 0 && !sample && (
                <p className="text-xs text-muted">
                  {s.away.length === 1 ? "1 piece is" : `${s.away.length} pieces are`} put away until {s.away.length === 1 ? "it fits" : "they fit"} again (a level, a place, XP or its season). Nothing is lost.
                </p>
              )}
            </section>

            {/* the chosen place */}
            {editable && sel !== null && (
              <section aria-label={placeName} className="space-y-3 rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold text-ink">{placeName}</h2>
                  <button type="button" onClick={() => setSel(null)} className="min-h-9 px-2 text-sm text-accent hover:underline">
                    Done
                  </button>
                </div>
                {atSlot ? (
                  <div className="space-y-3">
                    <p className="text-sm text-ink">
                      {pieceOf(atSlot.piece)?.name}
                      <span className="text-muted"> · {n(pieceOf(atSlot.piece)?.xp ?? 0)} XP set aside</span>
                      {!showing && <span className="block text-xs text-muted">Put away for now: it needs a higher level, more XP, a free place of its kind, or its season.</span>}
                    </p>
                    {atSlot.ref && <VerseCard r={atSlot.ref} />}
                    {!pieceOf(atSlot.piece)?.fixed && <Swatches label="Its colour" value={atSlot.colour} level={level} onPick={(c) => recolour(atSlot.slot, c)} />}
                    <button type="button" onClick={() => remove(atSlot.slot)} className="min-h-11 w-full rounded-xl border border-line text-sm font-medium text-ink hover:bg-raised">
                      Take it off ({n(pieceOf(atSlot.piece)?.xp ?? 0)} XP back)
                    </button>
                  </div>
                ) : picking === "slot" ? (
                  <VersePicker onPick={(r) => add(PIECES.find((p) => p.id === "verse")!, r)} onCancel={() => setPicking(null)} />
                ) : (
                  <div className="space-y-3">
                    {kinds.map((k) => (
                      <div key={k} className="space-y-1.5">
                        <Heading>{KIND_NAMES[k]}</Heading>
                        <div className="flex flex-wrap gap-2">
                          {PIECES.filter((p) => p.kind === k && (!p.season || design.seasons.indexOf(p.season) >= 0)).map((p) => {
                            const no = why(p);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                disabled={!!no}
                                onClick={() => (p.kind === "verse" ? setPicking("slot") : add(p))}
                                className="min-h-10 rounded-xl border border-line px-3 text-left text-sm text-ink hover:bg-raised disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent"
                              >
                                <span className="block font-medium">{p.name}</span>
                                <span className="block text-[11px] text-muted">{no ?? `${n(p.xp)} XP`}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <div className="space-y-1.5">
                      <Heading>Colour for new pieces</Heading>
                      <Swatches label="Colour for new pieces" value={lastColour} level={level} onPick={setLastColour} />
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* the strand, the leaves and the ribbon */}
            {editable && (
              <section aria-label="The strand" className="space-y-4 rounded-2xl border border-line bg-panel p-4">
                <h2 className="font-serif text-lg font-semibold text-ink">The strand</h2>
                <div className="space-y-1.5">
                  <Heading>Shape</Heading>
                  <Chips label="Shape" list={SHAPES} value={s.design.shape} level={level} room={(o) => room({ shape: o.id })} onPick={(id) => save({ ...design, shape: id })} />
                </div>
                <div className="space-y-1.5">
                  <Heading>Material</Heading>
                  <Chips
                    label="Material"
                    list={STRANDS}
                    value={s.design.strand}
                    level={level}
                    room={(o) => room({ strand: o.id, craft: craftLevel(o.id, s.design.craft) <= level ? s.design.craft : "plain" })}
                    onPick={(id) => save({ ...design, strand: id, craft: craftLevel(id, design.craft) <= level ? design.craft : "plain" })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Heading>{`Craft (${strand.name.toLowerCase()})`}</Heading>
                  <Chips label="Craft" list={craftOptions} value={s.design.craft} level={level} room={(o) => room({ craft: o.id })} onPick={(id) => save({ ...design, craft: id })} />
                </div>
                <div className="space-y-1.5">
                  <Heading>Leaves</Heading>
                  <Chips label="Leaves" list={VINES} value={s.design.vine} level={level} room={(o) => room({ vine: o.id })} onPick={(id) => save({ ...design, vine: id })} />
                </div>
                {s.design.vine !== "gilded" && (
                  <div className="space-y-1.5">
                    <Heading>Leaf colour</Heading>
                    <Swatches label="Leaf colour" value={s.design.vineColour} level={level} onPick={(c) => save({ ...design, vineColour: c })} />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Heading>Ribbon</Heading>
                  <Chips label="Ribbon" list={RIBBONS} value={s.design.ribbon} level={level} room={(o) => room({ ribbon: o.id })} onPick={(id) => save({ ...design, ribbon: id })} />
                </div>
                {s.design.ribbon !== "none" && (
                  <div className="space-y-1.5">
                    <Heading>Ribbon colour</Heading>
                    <Swatches label="Ribbon colour" value={s.design.ribbonColour} level={level} onPick={(c) => save({ ...design, ribbonColour: c })} />
                  </div>
                )}
                <Toggle o={GLOW} on={s.design.glow} level={level} free={s.free} onChange={(on) => save({ ...design, glow: on })} />
                <Toggle o={STORY} on={s.design.story} level={level} free={s.free} onChange={(on) => save({ ...design, story: on })} note={`${STORY.note}: ${books.length} so far.`} />
              </section>
            )}

            {/* the milestones */}
            {editable && (
              <section aria-label="Milestones" className="space-y-4 rounded-2xl border border-line bg-panel p-4">
                <h2 className="font-serif text-lg font-semibold text-ink">Milestones</h2>
                <div className="space-y-1.5">
                  <Heading>{`Centerpiece (level ${MILESTONE.centre})`}</Heading>
                  {picking === "centre" ? (
                    <VersePicker
                      onPick={(r) => {
                        save({ ...design, centre: "medallion", centreRef: r });
                        setPicking(null);
                      }}
                      onCancel={() => setPicking(null)}
                    />
                  ) : (
                    <Chips
                      label="Centerpiece"
                      list={CENTRES}
                      value={s.design.centre}
                      level={level}
                      room={(o) => room({ centre: o.id })}
                      onPick={(id) => (id === "medallion" && !design.centreRef ? setPicking("centre") : save({ ...design, centre: id }))}
                    />
                  )}
                  {s.design.centre === "medallion" && s.design.centreRef && picking !== "centre" && (
                    <div className="space-y-2">
                      <VerseCard r={s.design.centreRef} />
                      <button type="button" onClick={() => setPicking("centre")} className="text-sm text-accent hover:underline">
                        Choose another verse
                      </button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Heading>{`Flanking plants (level ${MILESTONE.flanks})`}</Heading>
                  <Chips label="Flanking plants" list={FLANKS} value={s.design.flanks} level={level} room={(o) => room({ flanks: o.id })} onPick={(id) => save({ ...design, flanks: id })} />
                </div>
                <Toggle o={ILLUMINATED} on={s.design.illum} level={level} free={s.free} onChange={(on) => save({ ...design, illum: on })} note={`${ILLUMINATED.note}${still ? " (still here: your device asks for less motion)" : ""}. The second ring comes with level ${MILESTONE.illum} too.`} />
                <div className="space-y-1.5">
                  <Heading>{`Stand or frame (level ${MILESTONE.illum})`}</Heading>
                  <Chips label="Stand or frame" list={STANDS} value={s.design.stand} level={level} room={(o) => room({ stand: o.id })} onPick={(id) => save({ ...design, stand: id })} />
                </div>
                <Toggle o={CANDLES} on={s.design.candles} level={level} free={s.free} onChange={(on) => save({ ...design, candles: on })} note="Four candles with a soft flicker" />
                <Toggle o={LANTERNS} on={s.design.lanterns} level={level} free={s.free} onChange={(on) => save({ ...design, lanterns: on })} />
                <div className="space-y-1.5">
                  <Heading>{`Crown or halo (level ${MILESTONE.crown})`}</Heading>
                  <Chips label="Crown or halo" list={CROWNS} value={s.design.crown} level={level} room={(o) => room({ crown: o.id })} onPick={(id) => save({ ...design, crown: id })} />
                </div>
                <div className="space-y-1.5">
                  <Heading>{`Backdrop (level ${MILESTONE.framedScene} in the frame, level ${MILESTONE.scene} the whole page)`}</Heading>
                  <Chips label="Backdrop" list={BACKDROPS} value={s.design.backdrop} level={level} room={() => true} onPick={(id) => save({ ...design, backdrop: id })} />
                  {level >= MILESTONE.framedScene && level < MILESTONE.scene && s.design.backdrop !== "plain" && s.design.stand !== "frame" && (
                    <p className="text-xs text-muted">{`It shows inside the gilded frame until level ${MILESTONE.scene}, when it fills the whole page.`}</p>
                  )}
                </div>
                <Toggle o={MASTERWORK} on={s.design.master} level={level} free={s.free} onChange={(on) => save({ ...design, master: on })} />
                {level >= MASTERWORK.level && s.design.master && (
                  <div className="space-y-2">
                    <label htmlFor="garland-title" className="block text-sm text-ink">
                      The name lettered at the top
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="garland-title"
                        value={titleValue}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onBlur={() => {
                          if (titleDraft !== null) save({ ...design, title: cleanTitle(titleDraft) });
                          setTitleDraft(null);
                        }}
                        maxLength={40}
                        autoComplete="off"
                        placeholder="Leave empty for no name"
                        className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-ink"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          save({ ...design, title: cleanTitle(titleValue) });
                          setTitleDraft(null);
                        }}
                        className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink"
                      >
                        Letter it
                      </button>
                    </div>
                    {names.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span>Or use a name you already go by here:</span>
                        {names.map((nm) => (
                          <button key={nm} type="button" onClick={() => save({ ...design, title: nm })} className="min-h-9 rounded-lg border border-line px-2 text-ink hover:bg-raised">
                            {nm}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* the Finds drawer (its code loads when opened) */}
            <section aria-label="Finds" className="space-y-3 rounded-2xl border border-line bg-panel p-4">
              <button type="button" aria-expanded={findsOpen} onClick={() => setFindsOpen(!findsOpen)} className="flex min-h-10 w-full items-center justify-between text-left">
                <span>
                  <span className="block font-serif text-lg font-semibold text-ink">Finds</span>
                  <span className="block text-xs text-muted">
                    {sample ? "Ornaments found along the way." : `${foundCount} of ${FINDS.length} found. Ornaments found along the way, hung in the special places.`}
                  </span>
                </span>
                <span aria-hidden className={`text-muted transition motion-reduce:transition-none ${findsOpen ? "rotate-90" : ""}`}>
                  ›
                </span>
              </button>
              {findsOpen && (Finds ? <Finds level={level} hooks={s.hooks} hung={s.design.finds} editable={editable} onHang={hang} onTakeDown={takeDown} /> : <p className="text-sm text-faint">Opening the drawer…</p>)}
            </section>

            {/* the seasons */}
            {editable && (
              <details className="space-y-3 rounded-2xl border border-line bg-panel p-4">
                <summary className="min-h-10 cursor-pointer font-serif text-lg font-semibold text-ink">Seasons</summary>
                <p className="text-sm text-muted">Festival ornaments for the traditions you choose, open around each festival. None are shown unless you pick them. Dates are worked out, so they are approximate.</p>
                <ul className="space-y-1">
                  {TRADITIONS.map((t) => {
                    const on = design.seasons.indexOf(t.id) >= 0;
                    return (
                      <li key={t.id}>
                        <label className="flex min-h-11 items-start gap-3 text-sm text-ink">
                          <input
                            type="checkbox"
                            className="mt-1 h-5 w-5 shrink-0"
                            checked={on}
                            onChange={(e) => save({ ...design, seasons: e.target.checked ? [...design.seasons, t.id] : design.seasons.filter((x) => x !== t.id) })}
                          />
                          <span>
                            <span className="block font-medium">{t.name}</span>
                            <span className="block text-xs text-muted">
                              {t.ornament}: {t.line} {windowWords(t.id)}.
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}

            {/* pinned verses, each with its text */}
            {verses.length > 0 && (
              <section aria-label="Pinned verses" className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">Pinned verses</h2>
                {verses.map((it) => (
                  <VerseCard key={it.slot} r={it.ref!} />
                ))}
              </section>
            )}

            <UnlockTable level={level} />
            <p className="text-xs text-faint">
              Places on the vine now: {slotsAt(level)}. Saved on this device{" "}
              {preview === null ? "and, with a sync code, on your other devices." : "(previewing doesn't change it)."}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
