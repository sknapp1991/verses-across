/**
 * Articles and the private Study lab pages that go deeper on the same subject (my brother, hub 2eb87843: "if we have
 * articles that have applicable study lab related material, we can cross reference"). Shown in an article's Further
 * study box on a founder's device only (founder-gate.tsx LabLinksSlot): this file names the lab's addresses, so it is
 * loaded only after that check and no public bundle carries it. When a lab page graduates, link it publicly instead.
 * Add a line when a new article or lab page matches.
 */
import { ANGELS_PATH, FEASTS_PATH, TEMPLES_PATH, TREES_PATH } from "./private-lab";

export type LabLink = { href: string; text: string };

export const ARTICLE_LAB_LINKS: Record<string, LabLink[]> = {
  "world-tree": [{ href: TREES_PATH, text: "Sacred trees across the traditions" }],
  "eden-what-if": [{ href: TREES_PATH, text: "Sacred trees: the trees of life and knowledge" }],
  "enoch-8": [{ href: ANGELS_PATH, text: "Angels and spiritual beings" }],
  worship: [{ href: TEMPLES_PATH, text: "Tabernacle and Temples" }],
  "sanctity-of-rhythm": [{ href: FEASTS_PATH, text: "Feasts and the sacred calendar" }],
};
