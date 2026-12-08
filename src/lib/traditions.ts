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
import type { TraditionPageId } from "./tradition-ids";

export type TradPoint = { term: string; text: string };
export type TradRef = { work: string; book: string; chapter: number; verse: string; why: string };
export type TradSection =
  | { id: "beliefs" | "figures" | "practice" | "branches"; title: string; points: TradPoint[] }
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
};
