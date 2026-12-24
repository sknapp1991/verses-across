/**
 * Doorway pages for sacred texts we deliberately don't show, because the community keeps them for initiates or for
 * the owners of that knowledge (docs/restricted-texts-plan.md). A doorway is our own short description: who, what is
 * publicly known, why it isn't here, and where to read about it. It never quotes, summarises, guesses at or links to
 * the restricted material. The words live in data/doorways/<id>.json; the page is /read/<id> (Verses Across only).
 * They are not catalog works: no text files, chapters or search entries.
 * Checked by scripts/test-restricted-doorways.mts, which also holds the list of allowed outside links.
 */
import druze from "../../data/doorways/druze-epistles-of-wisdom.json";
import alawite from "../../data/doorways/alawite-sacred-books.json";
import aboriginal from "../../data/doorways/aboriginal-secret-sacred.json";

export type Doorway = {
  id: string;
  /** The tradition (catalog religion id) whose directory entry, tradition page and sitemap part list it. */
  religion: string;
  community: string;
  title: string;
  summary: string;
  about: string[];
  text: string;
  why: string;
  links: { label: string; url: string; note: string }[];
  books: string[];
  /** The heading over `here`, when it isn't "What you can read here"; an empty `here` shows no section. */
  hereTitle?: string;
  here: { label: string; href: string; note: string }[];
};

export const DOORWAYS: readonly Doorway[] = [druze, alawite, aboriginal];

export const doorwayPath = (id: string) => `/read/${id}`;
export const findDoorway = (id: string) => DOORWAYS.find((d) => d.id === id);
export const doorwaysOf = (religion: string) => DOORWAYS.filter((d) => d.religion === religion);
