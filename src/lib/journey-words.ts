/**
 * Does a Strong's number have a Word journey (/word-journeys?w=…) with places? (docs/recs-study-lab-dec23.md #2, the
 * Interlinear's "Follow this word".) One bit per number (journey-words-data.ts, scripts/build-journey-words.mts), so
 * the reader never downloads a concordance shard just to decide whether to show a link. Safari 15.6: atob only.
 */
import { JOURNEY_BITS } from "./journey-words-data";

const decoded: Partial<Record<"H" | "G", Uint8Array>> = {};
function bitsOf(l: "H" | "G"): Uint8Array {
  let b = decoded[l];
  if (!b) {
    const s = atob(JOURNEY_BITS[l]);
    b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    decoded[l] = b;
  }
  return b;
}

/** "H2617", "H2617A", "G0026" (an interlinear word's tag): true when its journey has at least one place. */
export function hasJourney(tag: string): boolean {
  const m = /^([HG])(\d{4})/.exec(tag ?? "");
  if (!m) return false;
  const n = Number(m[2]);
  if (m[1] === "H" && n >= 9000) return false; // (STEP's prefix and suffix tags: grammar, not words)
  const b = bitsOf(m[1] as "H" | "G");
  return (n >> 3) < b.length && (b[n >> 3] & (1 << (n & 7))) !== 0;
}

/** The Word journeys address for a tag: /word-journeys?w=H2617 (the short form, as the page writes it). */
export const journeyHref = (tag: string) => {
  const m = /^([HG])0*(\d{1,4})/.exec(tag ?? "");
  return m ? `/word-journeys?w=${m[1]}${m[2]}` : "/word-journeys";
};
