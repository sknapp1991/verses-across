/**
 * The interface in Portuguese (Brazil; docs/i18n-pt-glossary.md keeps the words consistent: "você", plain and warm,
 * Bíblia Livre book names), gathered from the areas' `pt` tables (src/i18n/strings/pt/*.ts). A key missing here shows
 * in English (scripts/test-i18n.mts reports the coverage).
 */
import type { MsgKey } from "./en";
import * as chrome from "./strings/pt/chrome";
import * as controls from "./strings/pt/controls";
import * as verse from "./strings/pt/verse";
import * as search from "./strings/pt/search";
import * as settings from "./strings/pt/settings";
import * as home from "./strings/pt/home";
import * as common from "./strings/pt/common";
import * as reading from "./strings/pt/reading";

export const pt: Partial<Record<MsgKey, string>> = { ...chrome.pt, ...controls.pt, ...verse.pt, ...search.pt, ...settings.pt, ...home.pt, ...common.pt, ...reading.pt };
