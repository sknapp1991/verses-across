"use client";
/**
 * Garland (my brother's idea, Nov 28; v1 was our proposal, v2 his "I like your suggestions. Lets do it all.", Nov 29):
 * a wreath or an arch that a reader dresses with experience. "Unlock as you level. Starting level 5 ... Xp can be used
 * to fashion it, stylized, add verses, etc. Levels unlock new features. Xp can be reused up to level cap."
 *
 * The economy: the budget is the reader's TOTAL XP (achievements.ts). Putting a piece on the garland sets XP aside for
 * it; it never takes XP or a level away. Taking a piece off frees its XP to spend again. Levels unlock kinds of pieces,
 * strand materials and crafts, and the milestones (20 centerpiece, 30 flanking plants, 40 illuminated with a second
 * ring and a stand or frame, 45 candles, 50 lanterns, 55 a crown or halo, 60 the Masterwork border), and raise the caps:
 * places on the vine, verses, rare ornaments and special places for finds (finds.ts). unlockTable() lists it all.
 * v2.1 (my brother, Nov 29: "level 60 instead of a plain background, you can change the location of backdrop"): a painted
 * scene behind the garland (BACKDROPS), inside the gilded frame from level 50 and across the whole Masterwork page at 60.
 *
 * Saved on this device (va-garland:v1, the same key as v1: older designs read fine) and synced as the "garland" area
 * (sync.ts reads the key directly). Old Safari safe: no .at, no structuredClone, no groupBy.
 */
import { useMemo, useSyncExternalStore } from "react";
import { touch } from "./stamps";
import { findBook, getVersion } from "./catalog";
import { seasonOpen, TRADITIONS } from "./seasons";
import type { StudyItem } from "./storage";

export const GARLAND_KEY = "va-garland:v1";
export const GARLAND_EVENT = "va-garland";
/** "See it as a level 3 reader" (the founder's preview of other levels; this device only, not synced). "s40" = a sample. */
export const PREVIEW_KEY = "va-garland-preview:v1";
export const GARLAND_MIN_LEVEL = 5;
export const GARLAND_MAX_LEVEL = 60;
/** The sample garlands "See it as" offers (sampleDesign). */
export const SAMPLE_LEVELS = [10, 20, 30, 39, 40, 50, 60];

/* ============================ the unlock table: tune here ============================ */

/** Shown under the table: what grows a little with every level. */
export const EVERY_LEVEL =
  "Every 2 levels after 5: one more place on the vine, up to 24 at level 37. From level 40 a second ring: 8 more places, then one more every 2 levels (42 in all at 60). And with every level the leaves grow fuller, the strand richer, and from level 8 another gold bead joins the strand.";

/** The milestone levels (garland-art.tsx draws each; the unlock table and the page name them from here). */
export const MILESTONE = { centre: 20, flanks: 30, illum: 40, candles: 45, lanterns: 50, framedScene: 50, crown: 55, master: 60, scene: 60 } as const;
const OUTER_MAX = 24;
/** Slot numbers from here up are on the second ring (level 40). */
export const INNER_FIRST = OUTER_MAX;
/** Places on the outer vine (8 at level 5, one more every 2 levels, 24 at most). */
export const outerSlotsAt = (level: number) => (level < GARLAND_MIN_LEVEL ? 0 : Math.min(OUTER_MAX, 8 + Math.floor((level - GARLAND_MIN_LEVEL) / 2)));
/** Places on the second ring (8 at level 40, one more every 2 levels, 18 at 60). */
export const innerSlotsAt = (level: number) => (level < MILESTONE.illum ? 0 : Math.min(18, 8 + Math.floor((level - MILESTONE.illum) / 2)));
/** All places at a level. Slots 0-23 are the outer vine, 24 and up the second ring. */
export const slotsAt = (level: number) => outerSlotsAt(level) + innerSlotsAt(level);
export const MAX_SLOTS = OUTER_MAX + 18;
/** Is this place open at this level? */
export const slotOpen = (slot: number, level: number) => (slot < OUTER_MAX ? slot < outerSlotsAt(level) : slot - OUTER_MAX < innerSlotsAt(level));
/** The open places at a level, in order. */
export function openSlots(level: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < outerSlotsAt(level); i++) out.push(i);
  for (let i = 0; i < innerSlotsAt(level); i++) out.push(INNER_FIRST + i);
  return out;
}
/** Pinned verses at a level (1 at level 15, one more every 3 levels, 12 at most: level 48). */
export const versesAt = (level: number) => (level < 15 ? 0 : Math.min(12, 1 + Math.floor((level - 15) / 3)));
/** Rare ornaments at a level (1 at level 24, one more every 4 levels, 10 at most: level 60). */
export const raresAt = (level: number) => (level < 24 ? 0 : Math.min(10, 1 + Math.floor((level - 24) / 4)));
/** Special places for finds (1 at level 5, one more every 10 levels, 6 at most: level 55). */
export const findHooksAt = (level: number) => (level < GARLAND_MIN_LEVEL ? 0 : Math.min(6, 1 + Math.floor((level - GARLAND_MIN_LEVEL) / 10)));
export const MAX_HOOKS = 6;

export type PieceKind = "leaf" | "flower" | "verse" | "rare" | "season";
export type Piece = { id: string; kind: PieceKind; name: string; level: number; xp: number; season?: string; fixed?: boolean };
/** What hangs in a place on the vine: its level and what it sets aside. `fixed`: drawn in its own colours. */
export const PIECES: Piece[] = [
  { id: "leaf", kind: "leaf", name: "Leaves", level: 5, xp: 150 },
  { id: "berry", kind: "leaf", name: "Berries", level: 5, xp: 200 },
  { id: "fern", kind: "leaf", name: "Fern", level: 6, xp: 250 },
  { id: "gold-leaf", kind: "leaf", name: "Gold leaf", level: 40, xp: 2500, fixed: true },
  { id: "daisy", kind: "flower", name: "Daisy", level: 8, xp: 500 },
  { id: "bell", kind: "flower", name: "Bell", level: 9, xp: 600 },
  { id: "rose", kind: "flower", name: "Rose", level: 11, xp: 800 },
  { id: "lily", kind: "flower", name: "Lily", level: 32, xp: 2000 },
  { id: "pomegranate", kind: "flower", name: "Pomegranate", level: 36, xp: 2400, fixed: true },
  { id: "verse", kind: "verse", name: "A verse", level: 15, xp: 1500 },
  { id: "pearl", kind: "rare", name: "Pearl", level: 24, xp: 3000, fixed: true },
  { id: "star", kind: "rare", name: "Star", level: 24, xp: 4000, fixed: true },
  { id: "sun", kind: "rare", name: "Sun", level: 24, xp: 4000, fixed: true },
  { id: "gem", kind: "rare", name: "Cut gem", level: 28, xp: 5000 },
  { id: "crystal", kind: "rare", name: "Crystal", level: 46, xp: 7000, fixed: true },
  { id: "orb", kind: "rare", name: "Gilded orb", level: 52, xp: 9000, fixed: true },
  // the seasons (seasons.ts): open only in their window, and only for traditions the reader picked
  ...TRADITIONS.map((t): Piece => ({ id: `season-${t.id}`, kind: "season", name: t.ornament, level: GARLAND_MIN_LEVEL, xp: 100, season: t.id, fixed: true })),
];
export type Option = { id: string; name: string; level: number; xp: number; note?: string };
/** The garland's shapes (garland-art.tsx FORMS draws each; places run evenly along the whole line). v2.1 added five. */
export const SHAPES: Option[] = [
  { id: "wreath", name: "Wreath", level: 5, xp: 0 },
  { id: "arch", name: "Arch", level: 10, xp: 500 },
  { id: "heart", name: "Heart", level: 16, xp: 1500 },
  { id: "almond", name: "Almond oval", level: 26, xp: 3000, note: "A tall pointed oval" },
  { id: "gate", name: "Double arch", level: 36, xp: 4500, note: "Two arches side by side, like a gate" },
  { id: "rosette", name: "Rosette", level: 46, xp: 6000, note: "A ring with eight soft petals" },
  { id: "knot", name: "Knot ring", level: 52, xp: 8000, note: "Two strands woven over and under, knotwork style" },
];

/**
 * v2.1 progressions: the garland grows a little richer with every level, not only at the milestones. From level 5 to
 * 60 the leaves along the strand grow denser and a little larger, the strand a little heavier, the filigree finer,
 * and gold beads appear along the strand (from goldFrom, one more every goldEvery levels).
 */
export const PROGRESSION = { leafStep: [1.35, 0.72], leafSize: [0.85, 1.12], strandWeight: [0.9, 1.15], filigreeStep: [1.15, 0.8], goldFrom: 8, goldEvery: 2, goldMax: 26 } as const;
export function progression(level: number) {
  const t = Math.max(0, Math.min(1, (level - GARLAND_MIN_LEVEL) / (GARLAND_MAX_LEVEL - GARLAND_MIN_LEVEL)));
  const lerp = (r: readonly [number, number]) => r[0] + (r[1] - r[0]) * t;
  const P = PROGRESSION;
  return {
    t,
    leafStep: lerp(P.leafStep),
    leafSize: lerp(P.leafSize),
    strandWeight: lerp(P.strandWeight),
    filigreeStep: lerp(P.filigreeStep),
    gold: level < P.goldFrom ? 0 : Math.min(P.goldMax, 1 + Math.floor((level - P.goldFrom) / P.goldEvery)),
  };
}
/** The leaves along the strand (v1's "vine"). */
export const VINES: Option[] = [
  { id: "twine", name: "Sprigs", level: 5, xp: 0 },
  { id: "olive", name: "Olive", level: 5, xp: 300 },
  { id: "ivy", name: "Ivy", level: 10, xp: 800 },
  { id: "laurel", name: "Laurel", level: 18, xp: 1500 },
  { id: "gilded", name: "Gilded", level: 20, xp: 5000 },
];

/** The strand the garland is made on: its material (and how it's drawn, garland-art.tsx STRAND_LOOK). */
export type Strand = Option & { crafts: { braided: number; filigree: number } };
export const STRANDS: Strand[] = [
  { id: "thread", name: "Thread", level: 5, xp: 0, crafts: { braided: 9, filigree: 16 } },
  { id: "wood", name: "Wood", level: 5, xp: 200, crafts: { braided: 10, filigree: 18 } },
  { id: "linen", name: "Linen", level: 8, xp: 600, crafts: { braided: 12, filigree: 20 } },
  { id: "wool", name: "Wool", level: 11, xp: 1200, crafts: { braided: 15, filigree: 23 } },
  { id: "silk", name: "Silk", level: 14, xp: 2500, crafts: { braided: 19, filigree: 27 } },
  { id: "copper", name: "Copper", level: 17, xp: 4000, crafts: { braided: 22, filigree: 31 } },
  { id: "bronze", name: "Bronze", level: 21, xp: 6500, crafts: { braided: 26, filigree: 36 } },
  { id: "tin", name: "Tin", level: 24, xp: 8000, crafts: { braided: 29, filigree: 42 } },
  { id: "silver", name: "Silver", level: 28, xp: 12000, crafts: { braided: 34, filigree: 48 } },
  { id: "gold", name: "Gold", level: 33, xp: 20000, crafts: { braided: 45, filigree: 57 } },
];
export type Craft = "plain" | "braided" | "filigree";
export const CRAFTS: { id: Craft; name: string; note: string }[] = [
  { id: "plain", name: "Plain", note: "One smooth strand" },
  { id: "braided", name: "Braided", note: "Three strands plaited" },
  { id: "filigree", name: "Filigree", note: "Fine scrollwork along it" },
];
export const strandOf = (id: string) => STRANDS.find((s) => s.id === id) ?? STRANDS[0];
/** The level a craft opens for a material. */
export const craftLevel = (strand: string, craft: string) => {
  const s = strandOf(strand);
  return craft === "braided" ? s.crafts.braided : craft === "filigree" ? s.crafts.filigree : s.level;
};
/** What a craft sets aside on top of the material: half its cost again for braided, more for filigree. */
export const craftXp = (strand: string, craft: string) => {
  const s = strandOf(strand);
  return craft === "braided" ? Math.max(300, Math.round(s.xp * 0.5)) : craft === "filigree" ? Math.max(800, Math.round(s.xp * 1.2)) : 0;
};

export const RIBBONS: Option[] = [
  { id: "none", name: "No ribbon", level: 5, xp: 0 },
  { id: "knot", name: "Knot", level: 12, xp: 1000 },
  { id: "bow", name: "Bow", level: 12, xp: 1200 },
  { id: "streamers", name: "Streamers", level: 14, xp: 1500 },
];
export const GLOW: Option = { id: "glow", name: "Glow", level: 30, xp: 2500 };
/** Reading story: a bead on the strand for every whole book studied (finishedBooks). */
export const STORY: Option = { id: "story", name: "Reading story beads", level: 12, xp: 500, note: "A bead on the strand for every whole book you've studied" };

/* the milestones */
export const CENTRES: Option[] = [
  { id: "none", name: "None", level: MILESTONE.centre, xp: 0 },
  { id: "book", name: "Open book", level: MILESTONE.centre, xp: 3000 },
  { id: "dove", name: "Dove", level: MILESTONE.centre, xp: 3000 },
  { id: "olive", name: "Olive branch", level: MILESTONE.centre, xp: 3000 },
  { id: "lamp", name: "Oil lamp", level: MILESTONE.centre, xp: 3500 },
  { id: "medallion", name: "Verse medallion", level: MILESTONE.centre, xp: 4000, note: "A pinned verse in a gold medallion" },
];
export const FLANKS: Option[] = [
  { id: "none", name: "None", level: MILESTONE.flanks, xp: 0 },
  { id: "lilies", name: "Lilies", level: MILESTONE.flanks, xp: 6000 },
  { id: "wheat", name: "Wheat and poppies", level: MILESTONE.flanks, xp: 6000 },
  { id: "roses", name: "Rose bushes", level: MILESTONE.flanks, xp: 6000 },
];
/** Level 40: illuminated (gold leaf and a soft light along the vine; free, on unless switched off) and a second ring. */
export const ILLUMINATED: Option = { id: "illum", name: "Illuminated", level: MILESTONE.illum, xp: 0, note: "Gold leaf and a soft light moving along the vine" };
export const STANDS: Option[] = [
  { id: "none", name: "None", level: MILESTONE.illum, xp: 0 },
  { id: "stand", name: "Display stand", level: MILESTONE.illum, xp: 6000 },
  { id: "frame", name: "Gilded frame", level: MILESTONE.illum, xp: 9000 },
];
export const CANDLES: Option = { id: "candles", name: "Candles", level: MILESTONE.candles, xp: 8000 };
export const LANTERNS: Option = { id: "lanterns", name: "Stained-glass lanterns", level: MILESTONE.lanterns, xp: 12000 };
export const CROWNS: Option[] = [
  { id: "none", name: "None", level: MILESTONE.crown, xp: 0 },
  { id: "crown", name: "Crown", level: MILESTONE.crown, xp: 15000 },
  { id: "halo", name: "Halo arch", level: MILESTONE.crown, xp: 15000 },
];
/** Level 60: an illuminated-manuscript border and the reader's name lettered like a title page (free, on unless switched off). */
export const MASTERWORK: Option = { id: "master", name: "Masterwork", level: MILESTONE.master, xp: 0, note: "An illuminated border, with your name lettered like a title page" };
/**
 * v2.1: the painted backdrop (garland-art.tsx draws each scene as layered SVG). From level 50 it fills the gilded frame;
 * at 60 it fills the whole Masterwork page. Free, like the other display milestones; "plain" keeps the dark backing.
 * Each scene's colours start from the Masterwork's own (lapis, vermilion, gold leaf, cream): `sky` is its main
 * gradient (top to horizon), `light` its glow (moon, sun, lamp, light shafts), `veil` how much it's darkened so the
 * garland stays in front.
 */
export type Backdrop = Option & { sky: string[]; light: string; veil: number };
export const BACKDROPS: Backdrop[] = [
  { id: "plain", name: "Plain", level: MILESTONE.framedScene, xp: 0, sky: ["#1f2f3d"], light: "#ffe6a0", veil: 0 },
  { id: "grove", name: "Olive grove at dusk", level: MILESTONE.framedScene, xp: 0, note: "Old olive trees, a crescent moon and the evening star", sky: ["#16234a", "#2f3566", "#6a4064", "#c0603e", "#e8a25a"], light: "#f1c94f", veil: 0.16 },
  { id: "desert", name: "Desert under stars", level: MILESTONE.framedScene, xp: 0, note: "Dunes, palms by a far spring, and the Milky Way", sky: ["#060a20", "#0d1638", "#1c2552", "#3a3566"], light: "#f4ead2", veil: 0.06 },
  { id: "cloister", name: "Cloister garden", level: MILESTONE.framedScene, xp: 0, note: "A stone arcade round a garden, in the last light", sky: ["#26386a", "#4a5288", "#b77a6a", "#efb56a"], light: "#ffd98a", veil: 0.26 },
  { id: "lake", name: "Lakeshore at dawn", level: MILESTONE.framedScene, xp: 0, note: "Hills, still water, a fishing boat and the sun coming up", sky: ["#1b2a5c", "#45457c", "#a3566a", "#e48a5a", "#f6cf86"], light: "#fff1c4", veil: 0.22 },
  { id: "hall", name: "Hall of light", level: MILESTONE.framedScene, xp: 0, note: "Tall columns and light falling from a high window", sky: ["#14121e", "#221d2e", "#2e2638"], light: "#ffe6a0", veil: 0.1 },
  { id: "library", name: "Reading room by lamplight", level: MILESTONE.framedScene, xp: 0, note: "Shelves of books, a lamp, and the moon at the window", sky: ["#0e1636", "#1d2c62", "#26519c"], light: "#ffcf6b", veil: 0.24 },
];
export const backdropOf = (id: string) => BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[0];
/** The scene a level 60 garland starts with (the reader can choose another, or Plain). */
export const DEFAULT_BACKDROP = "grove";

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
  { id: "lapis", name: "Lapis", hex: "#26519c", level: 35 },
  { id: "vermilion", name: "Vermilion", hex: "#d2462c", level: 35 },
];

/**
 * What each level opens (the table readers see), worked out from the lists above so it can't drift from them: the
 * shapes, strands and crafts, leaves, pieces, ribbons, colours and milestones at their levels, plus where the caps grow.
 */
export function unlockTable(): { level: number; items: string[] }[] {
  const at = new Map<number, string[]>();
  const add = (level: number, what: string) => {
    const l = Math.max(GARLAND_MIN_LEVEL, level);
    const list = at.get(l) ?? [];
    list.push(what);
    at.set(l, list);
  };
  add(GARLAND_MIN_LEVEL, `Your garland, with ${slotsAt(GARLAND_MIN_LEVEL)} places on the vine and 1 special place for a find`);
  for (const o of SHAPES) add(o.level, `${o.name} shape`);
  for (const s of STRANDS) {
    add(s.level, `${s.name} strand`);
    add(s.crafts.braided, `Braided ${s.name.toLowerCase()}`);
    add(s.crafts.filigree, `${s.name} filigree`);
  }
  for (const o of VINES) if (o.id !== "twine") add(o.level, `${o.name} leaves`);
  for (const p of PIECES) if (p.kind === "leaf" || p.kind === "flower" || p.kind === "rare") add(p.level, p.name);
  for (const o of RIBBONS) if (o.id !== "none") add(o.level, `${o.name} ribbon`);
  const colourLevels: number[] = [];
  for (const c of COLOURS) if (colourLevels.indexOf(c.level) < 0) colourLevels.push(c.level);
  for (const l of colourLevels) {
    const count = COLOURS.filter((c) => c.level === l).length;
    add(l, l === COLOURS[0].level ? `${count} colours, and season ornaments if you choose` : `${count} more colours`);
  }
  add(STORY.level, STORY.name);
  add(GLOW.level, GLOW.name);
  add(MILESTONE.centre, `Milestone: a centerpiece (${CENTRES.filter((o) => o.id !== "none").map((o) => o.name.toLowerCase()).join(", ")})`);
  add(MILESTONE.flanks, `Milestone: flanking plants on both sides (${FLANKS.filter((o) => o.id !== "none").map((o) => o.name.toLowerCase()).join(", ")})`);
  add(MILESTONE.illum, `Milestone: illuminated in gold leaf, a second ring with ${innerSlotsAt(MILESTONE.illum)} more places, and a display stand or gilded frame`);
  add(CANDLES.level, `Milestone: ${CANDLES.name.toLowerCase()}`);
  add(LANTERNS.level, `Milestone: ${LANTERNS.name.toLowerCase()}`);
  add(MILESTONE.crown, "Milestone: a crown or a halo arch over the top");
  add(MASTERWORK.level, `Milestone: the Masterwork, an illuminated border with your name lettered like a title page`);
  const scenes = BACKDROPS.filter((b) => b.id !== "plain").map((b) => b.name.toLowerCase());
  add(MILESTONE.framedScene, `Milestone: a painted backdrop in the gilded frame (${scenes.join(", ")})`);
  add(MILESTONE.scene, "The painted backdrop fills the whole Masterwork page");
  for (let l = 2; l <= GARLAND_MAX_LEVEL; l++) {
    const v = versesAt(l);
    if (v > versesAt(l - 1)) add(l, v === 1 ? "1 pinned verse" : `Room for ${v} pinned verses`);
    const r = raresAt(l);
    if (r > raresAt(l - 1)) add(l, r === 1 ? "1 rare ornament" : `Room for ${r} rare ornaments`);
    const h = findHooksAt(l);
    if (h > findHooksAt(l - 1) && l > GARLAND_MIN_LEVEL) add(l, `${h} special places for finds`);
  }
  return [...at.entries()].sort((x, y) => x[0] - y[0]).map(([level, items]) => ({ level, items }));
}

/* ============================ the design ============================ */

/** A pinned verse: where it is and the version its text is read from. */
export type VerseRef = { work: string; book: string; chapter: number; verse: string; ver: string };
export type GarlandItem = { slot: number; piece: string; colour: string; ref?: VerseRef };
export type Design = {
  v: 1 | 2;
  shape: string;
  /** The leaves along the strand. */
  vine: string;
  vineColour: string;
  strand: string;
  craft: string;
  ribbon: string;
  ribbonColour: string;
  glow: boolean;
  story: boolean;
  centre: string;
  centreRef?: VerseRef;
  flanks: string;
  /** Level 40's light: on unless switched off. */
  illum: boolean;
  stand: string;
  candles: boolean;
  lanterns: boolean;
  crown: string;
  /** Level 60's border: on unless switched off. */
  master: boolean;
  /** The name lettered on the Masterwork (typed or picked by the reader; never filled in for them). */
  title: string;
  /** v2.1: the painted scene behind it (BACKDROPS; in the frame from 50, the whole page at 60). */
  backdrop: string;
  /** Finds hung in the special places, by place ("" = empty). */
  finds: string[];
  /** Traditions whose season ornaments the reader wants to see (none by default). */
  seasons: string[];
  /** In the order they were put on (when XP or a level falls short, the newest are put away first). */
  items: GarlandItem[];
  /** When it last changed (sync keeps the newest). */
  at: number;
};

export const EMPTY: Design = {
  v: 2,
  shape: "wreath",
  vine: "twine",
  vineColour: "forest",
  strand: "thread",
  craft: "plain",
  ribbon: "none",
  ribbonColour: "berry",
  glow: false,
  story: false,
  centre: "none",
  flanks: "none",
  illum: true,
  stand: "none",
  candles: false,
  lanterns: false,
  crown: "none",
  master: true,
  title: "",
  backdrop: DEFAULT_BACKDROP,
  finds: [],
  seasons: [],
  items: [],
  at: 0,
};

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
// (built from a string: the property escapes need ES2018, newer than the TypeScript target; Safari 15.6 has them)
const TITLE_CHARS = new RegExp("[^\\p{L}\\p{M}\\p{N} .,'’&-]", "gu");
/** Letters, digits, spaces and a little punctuation, 40 at most (the Masterwork title). */
export const cleanTitle = (x: unknown) =>
  typeof x === "string"
    ? x
        .replace(TITLE_CHARS, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 40)
    : "";
/** A design read from storage or sync, cleaned (unknown pieces and broken entries dropped; v1 designs read as v2). */
export function cleanDesign(x: unknown): Design {
  if (!x || typeof x !== "object") return { ...EMPTY, items: [], finds: [], seasons: [] };
  const d = x as Record<string, unknown>;
  const pick = (list: Option[], v: unknown, dflt: string) => (typeof v === "string" && optionOf(list, v) ? v : dflt);
  const colour = (v: unknown, dflt: string) => (typeof v === "string" && COLOURS.some((c) => c.id === v) ? v : dflt);
  const items: GarlandItem[] = [];
  for (const it of Array.isArray(d.items) ? d.items.slice(0, 60) : []) {
    if (!it || typeof it !== "object") continue;
    const i = it as Record<string, unknown>;
    const piece = typeof i.piece === "string" ? pieceOf(i.piece) : undefined;
    const slot = typeof i.slot === "number" && i.slot >= 0 && i.slot < MAX_SLOTS ? Math.floor(i.slot) : -1;
    if (!piece || slot < 0 || items.some((o) => o.slot === slot)) continue;
    const ref = piece.kind === "verse" ? cleanRef(i.ref) : undefined;
    if (piece.kind === "verse" && !ref) continue;
    items.push({ slot, piece: piece.id, colour: colour(i.colour, "forest"), ...(ref ? { ref } : {}) });
  }
  const finds: string[] = [];
  for (const f of Array.isArray(d.finds) ? d.finds.slice(0, MAX_HOOKS) : []) finds.push(typeof f === "string" && ID.test(f) && finds.indexOf(f) < 0 ? f : "");
  const seasons = (Array.isArray(d.seasons) ? d.seasons : []).filter((s, i, all): s is string => typeof s === "string" && TRADITIONS.some((t) => t.id === s) && all.indexOf(s) === i);
  const centreRef = cleanRef(d.centreRef);
  return {
    v: 2,
    shape: pick(SHAPES, d.shape, "wreath"),
    vine: pick(VINES, d.vine, "twine"),
    vineColour: colour(d.vineColour, "forest"),
    strand: pick(STRANDS, d.strand, "thread"),
    craft: typeof d.craft === "string" && CRAFTS.some((c) => c.id === d.craft) ? d.craft : "plain",
    ribbon: pick(RIBBONS, d.ribbon, "none"),
    ribbonColour: colour(d.ribbonColour, "berry"),
    glow: d.glow === true,
    story: d.story === true,
    centre: pick(CENTRES, d.centre, "none"),
    ...(centreRef ? { centreRef } : {}),
    flanks: pick(FLANKS, d.flanks, "none"),
    illum: d.illum !== false,
    stand: pick(STANDS, d.stand, "none"),
    candles: d.candles === true,
    lanterns: d.lanterns === true,
    crown: pick(CROWNS, d.crown, "none"),
    master: d.master !== false,
    title: cleanTitle(d.title),
    backdrop: pick(BACKDROPS, d.backdrop, DEFAULT_BACKDROP),
    finds,
    seasons,
    items,
    at: typeof d.at === "number" && isFinite(d.at) ? d.at : 0,
  };
}

export function readDesign(): Design {
  try {
    return cleanDesign(JSON.parse(localStorage.getItem(GARLAND_KEY) ?? "null"));
  } catch {
    return cleanDesign(null);
  }
}
export function saveDesign(d: Design) {
  try {
    localStorage.setItem(GARLAND_KEY, JSON.stringify({ ...d, v: 2, at: Date.now() }));
  } catch {
    /* private mode: not kept */
  }
  touch("garland");
  if (typeof window !== "undefined") window.dispatchEvent(new Event(GARLAND_EVENT));
}

/** `backdrop`: a sample shown with that scene ("s60~lake"). */
export type Preview = { level: number; sample: boolean; backdrop?: string };
const parsePreview = (raw: string | null): Preview | null => {
  if (!raw) return null;
  const sample = raw.charAt(0) === "s";
  const [num, scene] = (sample ? raw.slice(1) : raw).split("~");
  const n = Number(num);
  if (!(n >= 1 && n <= GARLAND_MAX_LEVEL)) return null;
  return { level: Math.floor(n), sample, ...(sample && scene && BACKDROPS.some((b) => b.id === scene) ? { backdrop: scene } : {}) };
};
/** The "See it as" value of a preview ("" = me), the same as stored. */
export const previewValue = (p: Preview | null) => (p ? `${p.sample ? "s" : ""}${p.level}${p.sample && p.backdrop ? `~${p.backdrop}` : ""}` : "");
/** The preview (null = the reader's own garland). */
export function readPreview(): Preview | null {
  try {
    return parsePreview(localStorage.getItem(PREVIEW_KEY));
  } catch {
    return null;
  }
}
export function setPreview(p: Preview | null) {
  try {
    if (p === null) localStorage.removeItem(PREVIEW_KEY);
    else localStorage.setItem(PREVIEW_KEY, previewValue(p));
  } catch {
    /* fine */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(GARLAND_EVENT));
}

/* ============================ the budget ============================ */

const xpOfOption = (list: Option[], id: string) => optionOf(list, id)?.xp ?? 0;
/** XP the frame sets aside (shape, strand and craft, leaves, ribbon, glow, story beads and the milestones). */
export const frameCost = (d: Design) =>
  xpOfOption(SHAPES, d.shape) +
  xpOfOption(VINES, d.vine) +
  xpOfOption(STRANDS, d.strand) +
  craftXp(d.strand, d.craft) +
  xpOfOption(RIBBONS, d.ribbon) +
  (d.glow ? GLOW.xp : 0) +
  (d.story ? STORY.xp : 0) +
  xpOfOption(CENTRES, d.centre) +
  xpOfOption(FLANKS, d.flanks) +
  xpOfOption(STANDS, d.stand) +
  (d.candles ? CANDLES.xp : 0) +
  (d.lanterns ? LANTERNS.xp : 0) +
  xpOfOption(CROWNS, d.crown);
export const itemCost = (it: GarlandItem) => pieceOf(it.piece)?.xp ?? 0;

/**
 * The garland as a reader at this level with this much XP sees it: the frame falls back to what the level allows,
 * and pieces past a cap, a level, a season or the XP are "put away" (kept in the design, not shown, not counted) until
 * they fit. `found`: the finds this reader keeps (others in the special places are left off). `now`: for the seasons.
 */
export function shown(d: Design, level: number, xp: number, found: Record<string, number> = {}, now = Date.now()) {
  const allowed = (list: Option[], id: string, dflt: string) => {
    const o = optionOf(list, id);
    return o && o.level <= level ? id : dflt;
  };
  const colourOk = (id: string, dflt: string) => ((COLOURS.find((c) => c.id === id)?.level ?? 99) <= level ? id : dflt);
  const strand = allowed(STRANDS, d.strand, "thread");
  let frame: Design = {
    ...d,
    shape: allowed(SHAPES, d.shape, "wreath"),
    vine: allowed(VINES, d.vine, "twine"),
    vineColour: colourOk(d.vineColour, "forest"),
    strand,
    craft: craftLevel(strand, d.craft) <= level ? d.craft : "plain",
    ribbon: allowed(RIBBONS, d.ribbon, "none"),
    ribbonColour: colourOk(d.ribbonColour, "berry"),
    glow: d.glow && GLOW.level <= level,
    story: d.story && STORY.level <= level,
    centre: d.centre === "medallion" && !d.centreRef ? "none" : allowed(CENTRES, d.centre, "none"),
    flanks: allowed(FLANKS, d.flanks, "none"),
    illum: d.illum && ILLUMINATED.level <= level,
    stand: allowed(STANDS, d.stand, "none"),
    candles: d.candles && CANDLES.level <= level,
    lanterns: d.lanterns && LANTERNS.level <= level,
    crown: allowed(CROWNS, d.crown, "none"),
    master: d.master && MASTERWORK.level <= level,
    backdrop: allowed(BACKDROPS, d.backdrop, "plain"),
  };
  // a frame that costs more than the XP: drop the extras, the dearest milestones first
  const drops: Partial<Design>[] = [
    { crown: "none" },
    { lanterns: false },
    { candles: false },
    { stand: "none" },
    { flanks: "none" },
    { centre: "none" },
    { craft: "plain" },
    { strand: "thread", craft: "plain" },
    { vine: "twine" },
    { glow: false },
    { story: false },
    { ribbon: "none" },
    { shape: "wreath" },
  ];
  for (const patch of drops) if (frameCost(frame) > xp) frame = { ...frame, ...patch };
  let spent = frameCost(frame);
  const slots = slotsAt(level);
  const caps: Record<PieceKind, number> = { leaf: 99, flower: 99, verse: versesAt(level), rare: raresAt(level), season: 99 };
  const used: Record<PieceKind, number> = { leaf: 0, flower: 0, verse: 0, rare: 0, season: 0 };
  const on: GarlandItem[] = [];
  const away: GarlandItem[] = [];
  for (const it of d.items) {
    const p = pieceOf(it.piece);
    const outOfSeason = !!p?.season && (d.seasons.indexOf(p.season) < 0 || !seasonOpen(p.season, now));
    if (!p || p.level > level || !slotOpen(it.slot, level) || outOfSeason || used[p.kind] >= caps[p.kind] || spent + p.xp > xp) {
      away.push(it);
      continue;
    }
    used[p.kind]++;
    spent += p.xp;
    on.push({ ...it, colour: colourOk(it.colour, "forest") });
  }
  const hooks = findHooksAt(level);
  const finds: string[] = [];
  for (let i = 0; i < hooks; i++) {
    const f = d.finds[i] ?? "";
    finds.push(f && found[f] ? f : "");
  }
  return { design: { ...frame, items: on, finds }, away, spent, free: Math.max(0, xp - spent), slots, used, caps, hooks };
}

/** The next level that raises a cap or opens something, after this one (for "one more at level N"). */
export function nextCapLevel(f: (level: number) => number, level: number): number | null {
  for (let l = level + 1; l <= GARLAND_MAX_LEVEL; l++) if (f(l) > f(level)) return l;
  return null;
}

/* ============================ reading story ============================ */

/** Books studied from start to end ("work/book"), the same count as the badges' booksDone (achievements.ts). */
export function finishedBooks(items: Iterable<StudyItem>): string[] {
  const per = new Map<string, number>();
  for (const it of items) if (it.kind === "studied") per.set(`${it.work}/${it.book}`, (per.get(`${it.work}/${it.book}`) ?? 0) + 1);
  const out: string[] = [];
  for (const [k, n] of per) {
    const [w, b] = k.split("/");
    const total = findBook(w, b)?.chapters ?? 0;
    if (total > 0 && n >= total) out.push(k);
  }
  return out.sort();
}

/* ============================ the sample garlands ============================ */

/** A dressed garland for "See it as" and the preview picture: what a reader at this level might make (`backdrop`: its scene). */
export function sampleDesign(level: number, backdrop: string = DEFAULT_BACKDROP): Design {
  const best = (list: Option[]) => list.filter((o) => o.level <= level && o.id !== "none").sort((a, b) => b.level - a.level)[0]?.id ?? "none";
  const strands = STRANDS.filter((s) => s.level <= level);
  const strand = strands[strands.length - 1]?.id ?? "thread";
  const craft = craftLevel(strand, "filigree") <= level ? "filigree" : craftLevel(strand, "braided") <= level ? "braided" : "plain";
  const cycle = ["leaf", "rose", "berry", "daisy", "fern", "bell", "lily", "gold-leaf", "pomegranate"].filter((id) => (pieceOf(id)?.level ?? 99) <= level);
  const colours = ["forest", "berry", "sage", "rose", "gold", "plum", "sky", "amber"].filter((id) => (COLOURS.find((c) => c.id === id)?.level ?? 99) <= level);
  const items: GarlandItem[] = [];
  const rares = ["star", "pearl", "sun", "gem", "crystal", "orb"].filter((id) => (pieceOf(id)?.level ?? 99) <= level);
  let r = 0;
  openSlots(level).forEach((slot, i) => {
    const rare = rares.length && i % 4 === 2 && r < raresAt(level) ? rares[r++ % rares.length] : null;
    items.push({ slot, piece: rare ?? cycle[i % cycle.length], colour: colours[i % colours.length] });
  });
  const centres = CENTRES.filter((o) => o.level <= level && o.id !== "none" && o.id !== "medallion");
  return cleanDesign({
    shape: "wreath",
    vine: level >= 20 ? "laurel" : level >= 10 ? "ivy" : "olive",
    vineColour: "forest",
    strand,
    craft,
    ribbon: level >= 12 ? "bow" : "none",
    ribbonColour: level >= MILESTONE.illum ? "gold" : "berry",
    glow: false,
    story: level >= STORY.level,
    centre: centres.length ? centres[Math.floor(level / 10) % centres.length].id : "none",
    flanks: level >= 30 ? (level >= 50 ? "roses" : "lilies") : "none",
    illum: true,
    stand: level >= MILESTONE.illum ? (level >= MILESTONE.lanterns ? "frame" : "stand") : "none",
    candles: level >= CANDLES.level,
    lanterns: level >= LANTERNS.level,
    crown: level >= 55 ? best(CROWNS) : "none",
    master: true,
    title: level >= MASTERWORK.level ? "Your Name" : "",
    backdrop,
    finds: ["amber-bead", "sea-glass", "dawn-bead", "threefold-cord", "dew-pearl", "lab-key"].slice(0, findHooksAt(level)),
    items,
  });
}
/** The sample's finds, as if kept (so the special places show). */
export const SAMPLE_FOUND: Record<string, number> = { "amber-bead": 1, "sea-glass": 1, "dawn-bead": 1, "threefold-cord": 1, "dew-pearl": 1, "lab-key": 1 };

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
/** The saved design and the preview, kept current (saved here, synced in, or changed in another tab). */
export function useGarland(): { design: Design; preview: Preview | null } {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "|");
  return useMemo(() => {
    const bar = raw.indexOf("|");
    let design: Design;
    try {
      design = cleanDesign(JSON.parse(raw.slice(bar + 1) || "null"));
    } catch {
      design = cleanDesign(null);
    }
    return { design, preview: parsePreview(raw.slice(0, bar)) };
  }, [raw]);
}
