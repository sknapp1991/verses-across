"use client";
/**
 * Garland (my brother's idea, Nov 28; v1 is our proposal for him to refine): a wreath or an arch that a reader dresses
 * with experience. "Unlock as you level. Starting level 5 ... Xp can be used to fashion it, stylized, add verses, etc.
 * Levels unlock new features. Xp can be reused up to level cap."
 *
 * The economy: the budget is the reader's TOTAL XP (achievements.ts). Putting a piece on the garland sets XP aside for
 * it; it never takes XP or a level away. Taking a piece off frees its XP to spend again. Levels unlock kinds of pieces
 * (PIECES, VINES, RIBBONS; unlockTable() lists them by level) and raise the caps: places on the vine, verses, rare ornaments.
 *
 * Saved on this device (va-garland:v1) and synced as the "garland" area (sync.ts reads the key directly).
 * Old Safari safe: no .at, no structuredClone, no groupBy.
 */
import { useMemo, useSyncExternalStore } from "react";
import { touch } from "./stamps";
import { findBook, getVersion } from "./catalog";

export const GARLAND_KEY = "va-garland:v1";
export const GARLAND_EVENT = "va-garland";
/** "See it as a level 3 reader" (the founder's preview of other levels; this device only, not synced). */
export const PREVIEW_KEY = "va-garland-preview:v1";
export const GARLAND_MIN_LEVEL = 5;

/* ============================ the unlock table: tune here ============================ */

/** Shown under the table: what grows a little with every level. */
export const EVERY_LEVEL = "Every 2 levels after 5: one more place on the vine, up to 24.";

/** Places on the vine at a level (8 at level 5, one more every 2 levels, 24 at most). */
export const slotsAt = (level: number) => (level < GARLAND_MIN_LEVEL ? 0 : Math.min(24, 8 + Math.floor((level - GARLAND_MIN_LEVEL) / 2)));
/** Pinned verses at a level (1 at level 15, one more every 3 levels, 8 at most). */
export const versesAt = (level: number) => (level < 15 ? 0 : Math.min(8, 1 + Math.floor((level - 15) / 3)));
/** Rare ornaments at a level (1 at level 24, one more every 4 levels, 6 at most). */
export const raresAt = (level: number) => (level < 24 ? 0 : Math.min(6, 1 + Math.floor((level - 24) / 4)));

export type PieceKind = "leaf" | "flower" | "verse" | "rare";
export type Piece = { id: string; kind: PieceKind; name: string; level: number; xp: number };
/** What hangs in a place on the vine: its level and what it sets aside. */
export const PIECES: Piece[] = [
  { id: "leaf", kind: "leaf", name: "Leaves", level: 5, xp: 150 },
  { id: "berry", kind: "leaf", name: "Berries", level: 5, xp: 200 },
  { id: "fern", kind: "leaf", name: "Fern", level: 6, xp: 250 },
  { id: "gold-leaf", kind: "leaf", name: "Gold leaf", level: 40, xp: 2500 },
  { id: "daisy", kind: "flower", name: "Daisy", level: 8, xp: 500 },
  { id: "bell", kind: "flower", name: "Bell", level: 9, xp: 600 },
  { id: "rose", kind: "flower", name: "Rose", level: 11, xp: 800 },
  { id: "verse", kind: "verse", name: "A verse", level: 15, xp: 1500 },
  { id: "pearl", kind: "rare", name: "Pearl", level: 24, xp: 3000 },
  { id: "star", kind: "rare", name: "Star", level: 24, xp: 4000 },
  { id: "sun", kind: "rare", name: "Sun", level: 24, xp: 4000 },
  { id: "gem", kind: "rare", name: "Cut gem", level: 28, xp: 5000 },
];
export type Option = { id: string; name: string; level: number; xp: number };
export const SHAPES: Option[] = [
  { id: "wreath", name: "Wreath", level: 5, xp: 0 },
  { id: "arch", name: "Arch", level: 10, xp: 500 },
];
export const VINES: Option[] = [
  { id: "twine", name: "Twine", level: 5, xp: 0 },
  { id: "olive", name: "Olive", level: 5, xp: 300 },
  { id: "ivy", name: "Ivy", level: 10, xp: 800 },
  { id: "laurel", name: "Laurel", level: 18, xp: 1500 },
  { id: "gilded", name: "Gilded", level: 20, xp: 5000 },
];
export const RIBBONS: Option[] = [
  { id: "none", name: "No ribbon", level: 5, xp: 0 },
  { id: "knot", name: "Knot", level: 12, xp: 1000 },
  { id: "bow", name: "Bow", level: 12, xp: 1200 },
  { id: "streamers", name: "Streamers", level: 14, xp: 1500 },
];
export const GLOW: Option = { id: "glow", name: "Glow", level: 30, xp: 2500 };
/** The palette: the artwork's own colours (they read the same in light and dark themes, like the medals). */
export const COLOURS: { id: string; name: string; hex: string; level: number }[] = [
  { id: "forest", name: "Forest", hex: "#3f7d4a", level: 5 },
  { id: "sage", name: "Sage", hex: "#8fae7e", level: 5 },
  { id: "berry", name: "Berry", hex: "#b3364a", level: 5 },
  { id: "sky", name: "Sky", hex: "#5f8fc4", level: 5 },
  { id: "gold", name: "Gold", hex: "#d4a017", level: 12 },
  { id: "rose", name: "Rose", hex: "#e58fa3", level: 12 },
  { id: "plum", name: "Plum", hex: "#7a4d8f", level: 12 },
  { id: "cream", name: "Cream", hex: "#f3e6c4", level: 12 },
  { id: "amber", name: "Amber", hex: "#d9822b", level: 12 },
  { id: "slate", name: "Slate", hex: "#5a6b7d", level: 12 },
];

/**
 * What each level opens (the table readers see), worked out from the lists above so it can't drift from them: the
 * shapes, vines, pieces, ribbons, colours and glow at their levels, plus where the verse and rare-ornament caps grow.
 */
export function unlockTable(): { level: number; items: string[] }[] {
  const at = new Map<number, string[]>();
  const add = (level: number, what: string) => {
    const l = Math.max(GARLAND_MIN_LEVEL, level);
    const list = at.get(l) ?? [];
    list.push(what);
    at.set(l, list);
  };
  add(GARLAND_MIN_LEVEL, `Your garland, with ${slotsAt(GARLAND_MIN_LEVEL)} places on the vine`);
  for (const o of SHAPES) add(o.level, `${o.name} shape`);
  for (const o of VINES) add(o.level, `${o.name} vine`);
  for (const p of PIECES) if (p.kind !== "verse" && p.kind !== "rare") add(p.level, p.name);
  for (const p of PIECES) if (p.kind === "rare") add(p.level, p.name);
  for (const o of RIBBONS) if (o.id !== "none") add(o.level, `${o.name} ribbon`);
  const colourLevels: number[] = [];
  for (const c of COLOURS) if (colourLevels.indexOf(c.level) < 0) colourLevels.push(c.level);
  for (const l of colourLevels) {
    const count = COLOURS.filter((c) => c.level === l).length;
    add(l, l === COLOURS[0].level ? `${count} colours` : `${count} more colours`);
  }
  add(GLOW.level, GLOW.name);
  for (let l = 2; l <= 60; l++) {
    const v = versesAt(l);
    if (v > versesAt(l - 1)) add(l, v === 1 ? "1 pinned verse" : `Room for ${v} pinned verses`);
    const r = raresAt(l);
    if (r > raresAt(l - 1)) add(l, r === 1 ? "1 rare ornament" : `Room for ${r} rare ornaments`);
  }
  return [...at.entries()].sort((x, y) => x[0] - y[0]).map(([level, items]) => ({ level, items }));
}

/* ============================ the design ============================ */

/** A pinned verse: where it is and the version its text is read from. */
export type VerseRef = { work: string; book: string; chapter: number; verse: string; ver: string };
export type GarlandItem = { slot: number; piece: string; colour: string; ref?: VerseRef };
export type Design = {
  v: 1;
  shape: string;
  vine: string;
  vineColour: string;
  ribbon: string;
  ribbonColour: string;
  glow: boolean;
  /** In the order they were put on (when XP or a level falls short, the newest are put away first). */
  items: GarlandItem[];
  /** When it last changed (sync keeps the newest). */
  at: number;
};

export const EMPTY: Design = { v: 1, shape: "wreath", vine: "twine", vineColour: "forest", ribbon: "none", ribbonColour: "berry", glow: false, items: [], at: 0 };

export const pieceOf = (id: string) => PIECES.find((p) => p.id === id);
const optionOf = (list: Option[], id: string) => list.find((o) => o.id === id);
export const colourHex = (id: string) => (COLOURS.find((c) => c.id === id) ?? COLOURS[0]).hex;

const ID = /^[a-z0-9-]{1,40}$/;
const NUM = /^[1-9]\d{0,3}$/;
/** A pinned verse from storage or sync: a known book and a version of that work, whole positive numbers. Else dropped. */
function cleanRef(x: unknown): VerseRef | undefined {
  if (!x || typeof x !== "object") return undefined;
  const r = x as Record<string, unknown>;
  const { work, book, ver, verse, chapter } = r;
  if (typeof work !== "string" || typeof book !== "string" || typeof ver !== "string" || !ID.test(work) || !ID.test(book) || !ID.test(ver)) return undefined;
  if (typeof verse !== "string" || !NUM.test(verse)) return undefined;
  if (typeof chapter !== "number" || !Number.isInteger(chapter) || chapter < 1) return undefined;
  const b = findBook(work, book);
  const v = getVersion(ver);
  if (!b || chapter > (b.chapters ?? 0) || !v || v.work !== work) return undefined;
  return { work, book, chapter, verse, ver };
}
/** A design read from storage or sync, cleaned (unknown pieces and broken entries dropped). */
export function cleanDesign(x: unknown): Design {
  if (!x || typeof x !== "object") return { ...EMPTY, items: [] };
  const d = x as Record<string, unknown>;
  const pick = (list: Option[], v: unknown, dflt: string) => (typeof v === "string" && optionOf(list, v) ? v : dflt);
  const colour = (v: unknown, dflt: string) => (typeof v === "string" && COLOURS.some((c) => c.id === v) ? v : dflt);
  const items: GarlandItem[] = [];
  for (const it of Array.isArray(d.items) ? d.items.slice(0, 40) : []) {
    if (!it || typeof it !== "object") continue;
    const i = it as Record<string, unknown>;
    const piece = typeof i.piece === "string" ? pieceOf(i.piece) : undefined;
    const slot = typeof i.slot === "number" && i.slot >= 0 && i.slot < 24 ? Math.floor(i.slot) : -1;
    if (!piece || slot < 0 || items.some((o) => o.slot === slot)) continue;
    const ref = piece.kind === "verse" ? cleanRef(i.ref) : undefined;
    if (piece.kind === "verse" && !ref) continue;
    items.push({ slot, piece: piece.id, colour: colour(i.colour, "forest"), ...(ref ? { ref } : {}) });
  }
  return {
    v: 1,
    shape: pick(SHAPES, d.shape, "wreath"),
    vine: pick(VINES, d.vine, "twine"),
    vineColour: colour(d.vineColour, "forest"),
    ribbon: pick(RIBBONS, d.ribbon, "none"),
    ribbonColour: colour(d.ribbonColour, "berry"),
    glow: d.glow === true,
    items,
    at: typeof d.at === "number" && isFinite(d.at) ? d.at : 0,
  };
}

export function readDesign(): Design {
  try {
    return cleanDesign(JSON.parse(localStorage.getItem(GARLAND_KEY) ?? "null"));
  } catch {
    return { ...EMPTY, items: [] };
  }
}
export function saveDesign(d: Design) {
  try {
    localStorage.setItem(GARLAND_KEY, JSON.stringify({ ...d, at: Date.now() }));
  } catch {
    /* private mode: not kept */
  }
  touch("garland");
  if (typeof window !== "undefined") window.dispatchEvent(new Event(GARLAND_EVENT));
}

/** The preview level (null = the reader's own). */
export function readPreview(): number | null {
  try {
    const n = Number(localStorage.getItem(PREVIEW_KEY));
    return n >= 1 && n <= 60 ? Math.floor(n) : null;
  } catch {
    return null;
  }
}
export function setPreview(level: number | null) {
  try {
    if (level === null) localStorage.removeItem(PREVIEW_KEY);
    else localStorage.setItem(PREVIEW_KEY, String(level));
  } catch {
    /* fine */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(GARLAND_EVENT));
}

/* ============================ the budget ============================ */

const xpOfOption = (list: Option[], id: string) => optionOf(list, id)?.xp ?? 0;
/** XP the vine itself sets aside (shape, vine, ribbon, glow). */
export const frameCost = (d: Design) => xpOfOption(SHAPES, d.shape) + xpOfOption(VINES, d.vine) + xpOfOption(RIBBONS, d.ribbon) + (d.glow ? GLOW.xp : 0);
export const itemCost = (it: GarlandItem) => pieceOf(it.piece)?.xp ?? 0;

/**
 * The garland as a reader at this level with this much XP sees it: the frame falls back to what the level allows,
 * and pieces past a cap, a level or the XP are "put away" (kept in the design, not shown, not counted) until they fit.
 */
export function shown(d: Design, level: number, xp: number) {
  const allowed = (list: Option[], id: string, dflt: string) => {
    const o = optionOf(list, id);
    return o && o.level <= level ? id : dflt;
  };
  const colourOk = (id: string, dflt: string) => ((COLOURS.find((c) => c.id === id)?.level ?? 99) <= level ? id : dflt);
  let frame: Design = {
    ...d,
    shape: allowed(SHAPES, d.shape, "wreath"),
    vine: allowed(VINES, d.vine, "twine"),
    vineColour: colourOk(d.vineColour, "forest"),
    ribbon: allowed(RIBBONS, d.ribbon, "none"),
    ribbonColour: colourOk(d.ribbonColour, "berry"),
    glow: d.glow && GLOW.level <= level,
  };
  // a frame that costs more than the XP: drop the extras, the dearest first
  if (frameCost(frame) > xp) frame = { ...frame, vine: "twine" };
  if (frameCost(frame) > xp) frame = { ...frame, glow: false };
  if (frameCost(frame) > xp) frame = { ...frame, ribbon: "none" };
  if (frameCost(frame) > xp) frame = { ...frame, shape: "wreath" };
  let spent = frameCost(frame);
  const slots = slotsAt(level);
  const caps: Record<PieceKind, number> = { leaf: 99, flower: 99, verse: versesAt(level), rare: raresAt(level) };
  const used: Record<PieceKind, number> = { leaf: 0, flower: 0, verse: 0, rare: 0 };
  const on: GarlandItem[] = [];
  const away: GarlandItem[] = [];
  for (const it of d.items) {
    const p = pieceOf(it.piece);
    if (!p || p.level > level || it.slot >= slots || used[p.kind] >= caps[p.kind] || spent + p.xp > xp) {
      away.push(it);
      continue;
    }
    used[p.kind]++;
    spent += p.xp;
    on.push({ ...it, colour: colourOk(it.colour, "forest") });
  }
  return { design: { ...frame, items: on }, away, spent, free: Math.max(0, xp - spent), slots, used, caps };
}

/** The next level that raises a cap or opens something, after this one (for "one more at level N"). */
export function nextCapLevel(f: (level: number) => number, level: number): number | null {
  for (let l = level + 1; l <= 60; l++) if (f(l) > f(level)) return l;
  return null;
}

/* ============================ live on the page ============================ */

function subscribe(f: () => void) {
  window.addEventListener(GARLAND_EVENT, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(GARLAND_EVENT, f);
    window.removeEventListener("storage", f);
  };
}
const snapshot = () => {
  try {
    return `${localStorage.getItem(PREVIEW_KEY) ?? ""}|${localStorage.getItem(GARLAND_KEY) ?? ""}`;
  } catch {
    return "|";
  }
};
/** The saved design and the preview level, kept current (saved here, synced in, or changed in another tab). */
export function useGarland(): { design: Design; preview: number | null } {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "|");
  return useMemo(() => {
    const bar = raw.indexOf("|");
    const n = Number(raw.slice(0, bar));
    let design: Design;
    try {
      design = cleanDesign(JSON.parse(raw.slice(bar + 1) || "null"));
    } catch {
      design = cleanDesign(null);
    }
    return { design, preview: n >= 1 && n <= 60 ? Math.floor(n) : null };
  }, [raw]);
}
