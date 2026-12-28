/**
 * Tradition landing pages (my brother, hub 7de366c3): one reviewed file per tradition, data/traditions/<id>.json, in
 * one shape so every page has the same layout (src/components/tradition-landing.tsx). Server only: the menu uses
 * src/lib/tradition-ids.ts, so the pages' text never lands in the app's bundle.
 */
import christianity from "../../data/traditions/christianity.json";
import judaism from "../../data/traditions/judaism.json";
import islam from "../../data/traditions/islam.json";
import yoga from "../../data/traditions/yoga.json";
import buddhism from "../../data/traditions/buddhism.json";
import sikhism from "../../data/traditions/sikhism.json";
import hinduism from "../../data/traditions/hinduism.json";
import jainism from "../../data/traditions/jainism.json";
import zoroastrianism from "../../data/traditions/zoroastrianism.json";
import yezidi from "../../data/traditions/yezidi.json";
import mandaean from "../../data/traditions/mandaean.json";
import bahai from "../../data/traditions/bahai.json";
import taoism from "../../data/traditions/taoism.json";
import confucianism from "../../data/traditions/confucianism.json";
import shinto from "../../data/traditions/shinto.json";
import african from "../../data/traditions/african.json";
import indigenous from "../../data/traditions/indigenous.json";
import secular from "../../data/traditions/secular.json";
import grecoRoman from "../../data/traditions/greco-roman.json";
import european from "../../data/traditions/european.json";
import ancientNearEast from "../../data/traditions/ancient-near-east.json";
import psychology from "../../data/traditions/psychology.json";
import type { TraditionPageId } from "./tradition-ids";

/**
 * A point (a belief, a figure, a branch). Branches may also say where they grew from (hub 6cd64bea, Dec 12: "show this
 * as a vertical branch/split like a family tree"): `parent` = the term of the branch it split from (none = from the
 * trunk), `when` = a short "after 451" / "from 1517" label on the twig.
 */
export type TradPoint = { term: string; text: string; parent?: string; when?: string; /** small round painting (branch tree, Dec 12) */ img?: string };
export type TradRef = { work: string; book: string; chapter: number; verse: string; why: string };
export type TradSection =
  | { id: "beliefs" | "figures" | "practice"; title: string; points: TradPoint[] }
  /** `root` names the trunk of the tree (default: the tradition's name) */
  | { id: "branches"; title: string; points: TradPoint[]; root?: string; rootImg?: string }
  | { id: "origins" | "where"; title: string; body: string }
  | { id: "canon"; title: string; body: string; shelves: string[] }
  | { id: "timeline"; title: string; events: { when: string; what: string }[] }
  | { id: "passages"; title: string; refs: TradRef[] };

export type TraditionPage = {
  id: string;
  name: string;
  tagline: string;
  glance: { label: string; value: string }[];
  intro: string;
  sections: TradSection[];
  startHere: { label: string; work: string; book: string; chapter: number; why: string }[];
  sources: string[];
};

export const TRADITION_PAGES: Record<TraditionPageId, TraditionPage> = {
  christianity: christianity as TraditionPage,
  judaism: judaism as TraditionPage,
  islam: islam as TraditionPage,
  yoga: yoga as TraditionPage,
  buddhism: buddhism as TraditionPage,
  sikhism: sikhism as TraditionPage,
  hinduism: hinduism as TraditionPage,
  jainism: jainism as TraditionPage,
  zoroastrianism: zoroastrianism as TraditionPage,
  yezidi: yezidi as TraditionPage,
  mandaean: mandaean as TraditionPage,
  bahai: bahai as TraditionPage,
  taoism: taoism as TraditionPage,
  confucianism: confucianism as TraditionPage,
  shinto: shinto as TraditionPage,
  african: african as TraditionPage,
  indigenous: indigenous as TraditionPage,
  secular: secular as TraditionPage,
  "greco-roman": grecoRoman as TraditionPage,
  european: european as TraditionPage,
  "ancient-near-east": ancientNearEast as TraditionPage,
  psychology: psychology as TraditionPage,
};
