"use client";
/**
 * Garland, v1 (my brother's idea, Nov 28; the design is our proposal for him to refine): a wreath or an arch dressed
 * with XP (src/lib/garland.ts has the rules and the unlock table; garland-art.tsx draws it). Loaded only after the
 * private lab's founder gate passes (founder-gate.tsx).
 *
 * Tap a place on the vine to hang a piece (leaves, flowers, a pinned verse, a rare ornament) or take one off, which
 * frees its XP to spend again. The vine, its colour, a ribbon and a glow are chosen below. "See it as" previews the
 * page for a reader at another level (this device only; changes are off while previewing).
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GarlandArt } from "./garland-art";
import { LockedGarland, UnlockTable } from "./garland-unlocks";
import { useStats } from "./progress-panel";
import { levelOf, xpForLevel, xpOf } from "@/lib/achievements";
import { chapterTitle, DEFAULT_VERSIONS, findBook, getVersion, readHref } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import {
  COLOURS,
  frameCost,
  GARLAND_MIN_LEVEL,
  GLOW,
  nextCapLevel,
  PIECES,
  pieceOf,
  raresAt,
  RIBBONS,
  saveDesign,
  setPreview,
  SHAPES,
  shown,
  slotsAt,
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
import { PRIVATE_LAB_PATH } from "@/lib/private-lab";
import { findRefs } from "@/lib/refs";
import { getSettings } from "@/lib/settings";
import { useStudy } from "@/lib/study";

const n = (x: number) => x.toLocaleString();
const PREVIEW_LEVELS = [3, 6, 9, 11, 13, 16, 19, 21, 25, 30, 40];
const KIND_NAMES: Record<PieceKind, string> = { leaf: "Leaves and berries", flower: "Flowers", verse: "Pinned verse", rare: "Rare ornaments" };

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

/** One choice of shape, vine or ribbon: its cost, or the level it opens at. */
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

export function GarlandView() {
  const stats = useStats();
  const { ready } = useStudy();
  const realXp = xpOf(stats);
  const real = levelOf(realXp).level;
  const { design, preview } = useGarland();
  const level = preview ?? real;
  const xp = preview !== null ? xpForLevel(preview) : realXp;
  const viewOnly = preview !== null;
  const s = shown(design, level, xp);
  const [sel, setSel] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [lastColour, setLastColour] = useState("forest");

  const save = (d: Design) => {
    if (!viewOnly && ready) saveDesign(d);
  };
  const choose = (slot: number) => {
    setSel(sel === slot ? null : slot);
    setPicking(false);
  };
  const atSlot = sel === null ? undefined : design.items.find((it) => it.slot === sel);
  const showing = atSlot ? s.design.items.some((it) => it.slot === atSlot.slot) : false;

  const add = (p: Piece, ref?: VerseRef) => {
    if (sel === null) return;
    const it: GarlandItem = { slot: sel, piece: p.id, colour: lastColour, ...(ref ? { ref } : {}) };
    save({ ...design, items: [...design.items.filter((x) => x.slot !== sel), it] });
    setPicking(false);
  };
  const remove = (slot: number) => save({ ...design, items: design.items.filter((x) => x.slot !== slot) });
  const recolour = (slot: number, colour: string) => {
    setLastColour(colour);
    save({ ...design, items: design.items.map((x) => (x.slot === slot ? { ...x, colour } : x)) });
  };
  /** Can this piece go in the chosen place now? (why not, otherwise) */
  const why = (p: Piece): string | null => {
    if (p.level > level) return `Level ${p.level}`;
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
    return it && p ? `Place ${slot + 1}: ${p.name}${it.ref ? `, ${refLabel(it.ref)}` : ""}` : `Place ${slot + 1}: empty`;
  };
  const verses = s.design.items.filter((it) => it.ref);
  const kinds: PieceKind[] = ["leaf", "flower", "verse", "rare"];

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

        {/* the founder's preview of other levels */}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="garland-preview" className="text-muted">
            See it as
          </label>
          <select
            id="garland-preview"
            value={preview ?? ""}
            onChange={(e) => {
              setSel(null);
              setPreview(e.target.value ? Number(e.target.value) : null);
            }}
            className="min-h-10 rounded-xl border border-line bg-panel px-2 text-ink"
          >
            <option value="">Me (level {real})</option>
            {PREVIEW_LEVELS.filter((l) => l !== real).map((l) => (
              <option key={l} value={l}>
                A level {l} reader
              </option>
            ))}
          </select>
        </div>
        {viewOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-accent-soft px-3 py-2 text-sm text-ink">
            <span>
              Preview: as a level {preview} reader with {n(xp)} XP. Changes are off while previewing; Progress shows it this way too.
            </span>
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
                slots={s.slots}
                editing={!viewOnly && ready}
                selected={sel}
                onSlot={choose}
                slotLabel={slotLabel}
                label={`Your garland: ${s.design.items.length} ${s.design.items.length === 1 ? "piece" : "pieces"}`}
                className="mx-auto w-full max-w-md"
              />
              {!viewOnly && ready && sel === null && <p className="text-center text-xs text-faint">Tap a place on the vine to hang something there.</p>}
              {!viewOnly && !ready && (
                <p role="status" className="text-center text-xs text-faint">
                  Loading your saved verses and XP…
                </p>
              )}
            </div>

            {/* the budget */}
            <section aria-label="Your XP" className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-ink">
                  <span className="font-semibold tabular-nums">{n(s.free)}</span> XP free
                </span>
                <span className="text-xs tabular-nums text-muted">
                  {n(s.spent)} of {n(xp)} set aside
                </span>
              </div>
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
              <p className="text-xs text-muted">
                {s.slots} places on the vine · verses {s.used.verse} of {s.caps.verse} · rare {s.used.rare} of {s.caps.rare}
              </p>
              {s.away.length > 0 && (
                <p className="text-xs text-muted">
                  {s.away.length === 1 ? "1 piece is" : `${s.away.length} pieces are`} put away until {s.away.length === 1 ? "it fits" : "they fit"} again (a level, a place or XP {s.away.length === 1 ? "it needs" : "they need"}). Nothing is lost.
                </p>
              )}
            </section>

            {/* the chosen place */}
            {!viewOnly && ready && sel !== null && (
              <section aria-label={`Place ${sel + 1}`} className="space-y-3 rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold text-ink">Place {sel + 1}</h2>
                  <button type="button" onClick={() => setSel(null)} className="min-h-9 px-2 text-sm text-accent hover:underline">
                    Done
                  </button>
                </div>
                {atSlot ? (
                  <div className="space-y-3">
                    <p className="text-sm text-ink">
                      {pieceOf(atSlot.piece)?.name}
                      <span className="text-muted"> · {n(pieceOf(atSlot.piece)?.xp ?? 0)} XP set aside</span>
                      {!showing && <span className="block text-xs text-muted">Put away for now: it needs a higher level, more XP or a free slot of its kind.</span>}
                    </p>
                    {atSlot.ref && <VerseCard r={atSlot.ref} />}
                    {atSlot.piece !== "gold-leaf" && !["star", "sun", "pearl"].includes(atSlot.piece) && <Swatches label="Its colour" value={atSlot.colour} level={level} onPick={(c) => recolour(atSlot.slot, c)} />}
                    <button type="button" onClick={() => remove(atSlot.slot)} className="min-h-11 w-full rounded-xl border border-line text-sm font-medium text-ink hover:bg-raised">
                      Take it off ({n(pieceOf(atSlot.piece)?.xp ?? 0)} XP back)
                    </button>
                  </div>
                ) : picking ? (
                  <VersePicker onPick={(r) => add(PIECES.find((p) => p.id === "verse")!, r)} onCancel={() => setPicking(false)} />
                ) : (
                  <div className="space-y-3">
                    {kinds.map((k) => (
                      <div key={k} className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-faint">{KIND_NAMES[k]}</p>
                        <div className="flex flex-wrap gap-2">
                          {PIECES.filter((p) => p.kind === k).map((p) => {
                            const no = why(p);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                disabled={!!no}
                                onClick={() => (p.kind === "verse" ? setPicking(true) : add(p))}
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
                      <p className="text-xs font-semibold uppercase tracking-wide text-faint">Colour for new pieces</p>
                      <Swatches label="Colour for new pieces" value={lastColour} level={level} onPick={setLastColour} />
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* the vine and the ribbon */}
            {!viewOnly && ready && (
              <section aria-label="The vine" className="space-y-4 rounded-2xl border border-line bg-panel p-4">
                <h2 className="font-serif text-lg font-semibold text-ink">The vine</h2>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-faint">Shape</p>
                  <Chips label="Shape" list={SHAPES} value={s.design.shape} level={level} room={(o) => room({ shape: o.id })} onPick={(id) => save({ ...design, shape: id })} />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-faint">Vine</p>
                  <Chips label="Vine" list={VINES} value={s.design.vine} level={level} room={(o) => room({ vine: o.id })} onPick={(id) => save({ ...design, vine: id })} />
                </div>
                {s.design.vine !== "gilded" && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-faint">Leaf colour</p>
                    <Swatches label="Leaf colour" value={s.design.vineColour} level={level} onPick={(c) => save({ ...design, vineColour: c })} />
                  </div>
                )}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-faint">Ribbon</p>
                  <Chips label="Ribbon" list={RIBBONS} value={s.design.ribbon} level={level} room={(o) => room({ ribbon: o.id })} onPick={(id) => save({ ...design, ribbon: id })} />
                </div>
                {s.design.ribbon !== "none" && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-faint">Ribbon colour</p>
                    <Swatches label="Ribbon colour" value={s.design.ribbonColour} level={level} onPick={(c) => save({ ...design, ribbonColour: c })} />
                  </div>
                )}
                <label className={`flex min-h-11 items-center justify-between gap-3 text-sm ${GLOW.level > level ? "text-faint" : "text-ink"}`}>
                  <span>
                    Glow <span className="text-xs text-muted">{GLOW.level > level ? `level ${GLOW.level}` : `${n(GLOW.xp)} XP`}</span>
                  </span>
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    checked={s.design.glow}
                    disabled={GLOW.level > level || (!s.design.glow && GLOW.xp > s.free)}
                    onChange={(e) => save({ ...design, glow: e.target.checked })}
                  />
                </label>
              </section>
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
