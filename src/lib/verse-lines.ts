import type { Verse } from "./schema";

export type VersePiece = { ins: boolean; text: string };

/**
 * A verse's words and instructions in printed order. The word pieces joined together are exactly `t` (a piece that
 * isn't the last keeps its line break), so word offsets counted over them match offsets in `t`.
 */
export function versePieces(v: Pick<Verse, "t" | "ins">): VersePiece[] {
  const lines = v.t.split("\n");
  const out: VersePiece[] = [];
  let from = 0;
  const words = (to: number) => {
    if (to > from) out.push({ ins: false, text: lines.slice(from, to).join("\n") + (to < lines.length ? "\n" : "") });
    from = Math.max(from, to);
  };
  for (const n of v.ins ?? []) {
    words(n.at);
    out.push({ ins: true, text: n.t });
  }
  words(lines.length);
  return out;
}
