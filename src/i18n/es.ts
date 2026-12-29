/**
 * The interface in Spanish (neutral Latin-American; docs/i18n-es-glossary.md keeps the words consistent: "tú", plain and
 * warm, Reina-Valera 1909 book names), gathered from the areas' `es` tables (src/i18n/strings/*.ts). A key missing here
 * shows in English (scripts/test-i18n.mts reports the coverage).
 */
import type { MsgKey } from "./en";
import * as chrome from "./strings/chrome";
import * as controls from "./strings/controls";
import * as verse from "./strings/verse";
import * as search from "./strings/search";
import * as settings from "./strings/settings";
import * as home from "./strings/home";
import * as common from "./strings/common";
import * as reading from "./strings/reading";

export const es: Partial<Record<MsgKey, string>> = { ...chrome.es, ...controls.es, ...verse.es, ...search.es, ...settings.es, ...home.es, ...common.es, ...reading.es };
