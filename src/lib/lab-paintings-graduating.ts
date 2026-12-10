/**
 * The six graduating tools' paintings (private-lab.ts GRADUATING_PAGES): public/lab-img/tools/<name>.webp. Imported only
 * by the private lab's index (private-lab-index.tsx, Pending releases), where those tools already show, so the public
 * Study lab landing's bundle doesn't carry them. When a tool graduates, move its line to lab-paintings.ts.
 */
import { paintingIn } from "./lab-paintings";

export const GRADUATING_PAINTINGS: Record<string, string> = {
  "translation-lab": "Two open manuscripts with quill, ink and magnifying glass",
  "learn-alphabets": "Clay tablets and a writing board in a sunlit workshop",
  memorize: "A walled garden with numbered stepping stones to an open gate",
  "slow-reading": "Tea and an open book on a rainy window seat by candlelight",
  "literary-shape": "A stone bridge mirrored in calm water into a perfect circle",
  commentary: "An old book full of slips and pressed leaves, with reading glasses",
};

/** A graduating tool's painting by its address, or undefined. */
export const graduatingPainting = (href: string) => paintingIn(GRADUATING_PAINTINGS, href);
